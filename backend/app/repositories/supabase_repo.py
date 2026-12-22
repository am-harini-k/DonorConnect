"""Concrete Supabase Auth gateway and PostgreSQL/PostGIS profile repository."""

import logging
from typing import Any
from uuid import UUID

import psycopg
from psycopg.errors import UniqueViolation
from psycopg.types.json import Jsonb
from supabase_auth.errors import AuthApiError, AuthError, AuthRetryableError, AuthWeakPasswordError

from app.core.config import Settings
from app.core.supabase_client import (
    get_cached_supabase_admin_client,
    get_cached_supabase_anon_client,
    open_db_connection,
)
from app.models.domain import HospitalStaffMembership, UserProfile
from app.models.enums import (
    BloodGroup,
    HospitalStaffRole,
    StaffApprovalStatus,
    UserRole,
)
from app.repositories.interfaces import AuthGatewayResult
from app.services.exceptions import (
    AuthenticationError,
    ConflictError,
    ExternalServiceError,
    ForbiddenError,
    ValidationDomainError,
)

logger = logging.getLogger(__name__)


class SupabaseAuthGateway:
    """Supabase Auth implementation backed by supabase-py anon and admin clients."""

    def __init__(self, settings: Settings) -> None:
        self._settings = settings

    @property
    def _anon(self):
        return get_cached_supabase_anon_client(
            self._settings.supabase_url,
            self._settings.supabase_anon_key,
        )

    @property
    def _admin(self):
        return get_cached_supabase_admin_client(
            self._settings.supabase_url,
            self._settings.supabase_service_role_key,
        )

    @staticmethod
    def _extract_result(response: Any) -> AuthGatewayResult:
        user = getattr(response, "user", None)
        session = getattr(response, "session", None)
        if user is None or not getattr(user, "id", None):
            raise ExternalServiceError("Authentication provider returned an incomplete user response.")

        email_confirmed_at = getattr(user, "email_confirmed_at", None) or getattr(user, "confirmed_at", None)
        return AuthGatewayResult(
            user_id=UUID(str(user.id)),
            email=str(getattr(user, "email", "")).lower(),
            email_verified=bool(email_confirmed_at),
            access_token=getattr(session, "access_token", None) if session else None,
            refresh_token=getattr(session, "refresh_token", None) if session else None,
            expires_in=getattr(session, "expires_in", None) if session else None,
        )

    def sign_up_member(self, *, email: str, password: str, full_name: str) -> AuthGatewayResult:
        try:
            response = self._anon.auth.sign_up(
                {
                    "email": email,
                    "password": password,
                    "options": {"data": {"full_name": full_name}},
                }
            )
        except AuthWeakPasswordError as exc:
            raise ValidationDomainError(exc.message or "Password does not meet security requirements.") from exc
        except AuthApiError as exc:
            msg = (exc.message or "").lower()
            if "already registered" in msg or "already exists" in msg:
                raise ConflictError("An account with this email already exists.") from exc
            if "password" in msg:
                raise ValidationDomainError("Password does not meet security requirements.") from exc
            logger.warning("Supabase sign_up API error: status=%s", getattr(exc, "status", None))
            raise ExternalServiceError("Unable to register account at this time.") from exc
        except AuthRetryableError as exc:
            status_code = getattr(exc, "status", None)
            logger.warning("Supabase sign_up retryable error: status=%s", status_code)
            if status_code == 429:
                raise ExternalServiceError(
                    "Authentication rate limit reached. Please wait a minute and try again.",
                    status_code=429,
                ) from exc
            raise ExternalServiceError(
                "Authentication service timed out or was temporarily unavailable. Please try again."
            ) from exc
        except AuthError as exc:
            logger.warning("Supabase sign_up error: %s", type(exc).__name__)
            raise ExternalServiceError("Authentication service error during registration.") from exc

        user = getattr(response, "user", None)
        # Supabase returns an empty identities list when email already exists and confirmation is enabled
        identities = getattr(user, "identities", None)
        if user is not None and isinstance(identities, list) and len(identities) == 0:
            raise ConflictError("An account with this email already exists.")

        return self._extract_result(response)

    def sign_in_with_password(self, *, email: str, password: str) -> AuthGatewayResult:
        try:
            response = self._anon.auth.sign_in_with_password(
                {"email": email, "password": password}
            )
        except AuthApiError as exc:
            msg = (exc.message or "").lower()
            if "email not confirmed" in msg:
                raise ForbiddenError("Please verify your email address before signing in.") from exc
            if "invalid login credentials" in msg or getattr(exc, "status", None) in (400, 401):
                raise AuthenticationError("Invalid email or password.") from exc
            logger.warning("Supabase sign_in error: status=%s", getattr(exc, "status", None))
            raise ExternalServiceError("Unable to complete sign in right now.") from exc
        except AuthError as exc:
            logger.warning("Supabase sign_in error: %s", type(exc).__name__)
            raise ExternalServiceError("Authentication service error during sign in.") from exc

        result = self._extract_result(response)
        if not result.access_token:
            raise AuthenticationError("Authentication provider did not issue an access token.")
        return result

    def verify_email_otp(self, *, email: str, token: str, otp_type: str) -> AuthGatewayResult:
        try:
            response = self._anon.auth.verify_otp(
                {"email": email, "token": token, "type": otp_type}
            )
        except AuthApiError as exc:
            msg = (exc.message or "").lower()
            if "expired" in msg or "invalid" in msg or "token" in msg:
                raise AuthenticationError("Invalid or expired verification code.") from exc
            raise ExternalServiceError("Unable to verify email code.") from exc
        except AuthError as exc:
            logger.warning("Supabase verify_otp error: %s", type(exc).__name__)
            raise ExternalServiceError("Authentication service error during email verification.") from exc

        return self._extract_result(response)

    def resend_verification_email(self, *, email: str) -> None:
        try:
            self._anon.auth.resend({"type": "signup", "email": email})
        except AuthApiError as exc:
            logger.warning("Supabase resend error: status=%s", getattr(exc, "status", None))
            raise ExternalServiceError("Unable to resend verification email right now.") from exc
        except AuthError as exc:
            logger.warning("Supabase resend error: %s", type(exc).__name__)
            raise ExternalServiceError("Authentication service error while resending verification.") from exc

    def send_password_reset_email(self, *, email: str, redirect_to: str | None = None) -> None:
        options = {"redirect_to": redirect_to} if redirect_to else None
        try:
            self._anon.auth.reset_password_for_email(email, options=options)
        except AuthError as exc:
            # Log internally, but caller always returns a generic non-enumerating message
            logger.warning("Supabase password reset request error: %s", type(exc).__name__)

    def update_user_password(self, *, user_id: UUID, new_password: str) -> None:
        try:
            self._admin.auth.admin.update_user_by_id(
                str(user_id),
                {"password": new_password},
            )
        except AuthWeakPasswordError as exc:
            raise ValidationDomainError(exc.message or "Password does not meet security requirements.") from exc
        except AuthApiError as exc:
            logger.warning("Supabase admin password update error: status=%s", getattr(exc, "status", None))
            raise ExternalServiceError("Unable to update password right now.") from exc
        except AuthError as exc:
            logger.warning("Supabase admin password update error: %s", type(exc).__name__)
            raise ExternalServiceError("Authentication service error updating password.") from exc

    def sign_out(self, *, access_token: str, scope: str = "local") -> None:
        try:
            self._admin.auth.admin.sign_out(access_token, scope=scope)  # type: ignore[arg-type]
        except AuthError as exc:
            logger.warning("Supabase sign_out error: %s", type(exc).__name__)
            raise ExternalServiceError("Unable to complete sign out.") from exc

    def delete_auth_user(self, *, user_id: UUID) -> None:
        try:
            self._admin.auth.admin.delete_user(str(user_id))
        except Exception:
            logger.exception("Failed to roll back Supabase auth user %s", user_id)


class PostgresProfileRepository:
    """PostgreSQL + PostGIS repository backed by psycopg and parameterized SQL."""

    _PROFILE_SELECT = """
        SELECT
            up.id,
            up.full_name,
            up.email,
            up.phone,
            up.email_verified,
            up.phone_verified,
            up.role::text,
            up.area_name,
            CASE WHEN up.location IS NOT NULL THEN extensions.ST_Y(up.location::extensions.geometry) END AS latitude,
            CASE WHEN up.location IS NOT NULL THEN extensions.ST_X(up.location::extensions.geometry) END AS longitude,
            up.alert_radius_km,
            up.blood_group::text,
            up.available_to_donate,
            up.alerts_enabled,
            up.donor_profile_completed,
            up.last_donation_at,
            up.sign_in_alerts,
            up.two_step_method,
            up.is_active,
            up.created_at,
            up.updated_at,
            hs.id AS staff_id,
            hs.hospital_id,
            h.name AS hospital_name,
            h.slug AS hospital_slug,
            hs.staff_role::text,
            hs.approval_status::text,
            hs.approved_at,
            hs.invited_by,
            hs.approved_by,
            hs.rejection_reason,
            hs.created_at AS staff_created_at,
            hs.updated_at AS staff_updated_at
        FROM public.user_profiles up
        LEFT JOIN public.hospital_staff hs ON hs.user_id = up.id
        LEFT JOIN public.hospitals h ON h.id = hs.hospital_id
    """

    def __init__(self, settings: Settings) -> None:
        self._settings = settings

    @staticmethod
    def _row_to_profile(row: tuple[Any, ...] | None) -> UserProfile | None:
        if row is None:
            return None

        staff_membership: HospitalStaffMembership | None = None
        if row[21] is not None:
            staff_membership = HospitalStaffMembership(
                id=row[21],
                user_id=row[0],
                hospital_id=row[22],
                hospital_name=row[23],
                hospital_slug=row[24],
                staff_role=HospitalStaffRole(row[25]),
                approval_status=StaffApprovalStatus(row[26]),
                approved_at=row[27],
                invited_by=row[28],
                approved_by=row[29],
                rejection_reason=row[30],
                created_at=row[31],
                updated_at=row[32],
                user_full_name=row[1],
                user_email=row[2],
                user_phone=row[3],
                user_is_active=row[18],
            )

        return UserProfile(
            id=row[0],
            full_name=row[1],
            email=row[2],
            phone=row[3],
            email_verified=row[4],
            phone_verified=row[5],
            role=UserRole(row[6]),
            area_name=row[7],
            latitude=row[8],
            longitude=row[9],
            alert_radius_km=row[10],
            blood_group=BloodGroup(row[11]) if row[11] else None,
            available_to_donate=row[12],
            alerts_enabled=row[13],
            donor_profile_completed=row[14],
            last_donation_at=row[15],
            sign_in_alerts=row[16],
            two_step_method=row[17],
            is_active=row[18],
            created_at=row[19],
            updated_at=row[20],
            staff_membership=staff_membership,
        )

    def get_by_id(self, user_id: UUID) -> UserProfile | None:
        with open_db_connection(self._settings) as conn:
            with conn.cursor() as cur:
                cur.execute(f"{self._PROFILE_SELECT} WHERE up.id = %s;", (user_id,))
                return self._row_to_profile(cur.fetchone())

    def get_by_email(self, email: str) -> UserProfile | None:
        with open_db_connection(self._settings) as conn:
            with conn.cursor() as cur:
                cur.execute(f"{self._PROFILE_SELECT} WHERE lower(up.email) = lower(%s);", (email,))
                return self._row_to_profile(cur.fetchone())

    def create_member_profile(
        self,
        *,
        user_id: UUID,
        full_name: str,
        email: str,
        phone: str | None,
        email_verified: bool,
    ) -> UserProfile:
        try:
            with open_db_connection(self._settings) as conn:
                with conn.cursor() as cur:
                    cur.execute(
                        """
                        INSERT INTO public.user_profiles (
                            id, full_name, email, phone, email_verified, role
                        )
                        VALUES (%s, %s, %s, %s, %s, 'member')
                        ON CONFLICT (id) DO UPDATE
                        SET full_name = EXCLUDED.full_name,
                            phone = COALESCE(EXCLUDED.phone, public.user_profiles.phone),
                            email_verified = public.user_profiles.email_verified OR EXCLUDED.email_verified;
                        """,
                        (user_id, full_name, email.lower(), phone, email_verified),
                    )
                conn.commit()
        except UniqueViolation as exc:
            raise ConflictError("An account with this email already exists.") from exc

        profile = self.get_by_id(user_id)
        if profile is None:
            raise ExternalServiceError("Failed to retrieve newly created member profile.")
        return profile

    def mark_email_verified(self, user_id: UUID, *, verified_email: str | None = None) -> UserProfile | None:
        with open_db_connection(self._settings) as conn:
            with conn.cursor() as cur:
                if verified_email:
                    cur.execute(
                        """
                        UPDATE public.user_profiles
                        SET email_verified = TRUE,
                            email = lower(%s)
                        WHERE id = %s;
                        """,
                        (verified_email, user_id),
                    )
                else:
                    cur.execute(
                        """
                        UPDATE public.user_profiles
                        SET email_verified = TRUE
                        WHERE id = %s;
                        """,
                        (user_id,),
                    )
            conn.commit()
        return self.get_by_id(user_id)

    def update_member_profile(
        self,
        *,
        user_id: UUID,
        full_name: str | None = None,
        phone: str | None = None,
        area_name: str | None = None,
        latitude: float | None = None,
        longitude: float | None = None,
        alert_radius_km: int | None = None,
    ) -> UserProfile | None:
        assignments: list[str] = []
        params: list[Any] = []

        if full_name is not None:
            assignments.append("full_name = %s")
            params.append(full_name)
        if phone is not None:
            assignments.append("phone = %s")
            params.append(phone)
        if area_name is not None:
            assignments.append("area_name = %s")
            params.append(area_name)
        if latitude is not None and longitude is not None:
            assignments.append(
                "location = extensions.ST_SetSRID(extensions.ST_MakePoint(%s, %s), 4326)::extensions.geography"
            )
            params.extend([longitude, latitude])
        if alert_radius_km is not None:
            assignments.append("alert_radius_km = %s")
            params.append(alert_radius_km)

        if assignments:
            params.append(user_id)
            sql = f"UPDATE public.user_profiles SET {', '.join(assignments)} WHERE id = %s;"
            with open_db_connection(self._settings) as conn:
                with conn.cursor() as cur:
                    cur.execute(sql, tuple(params))
                conn.commit()

        return self.get_by_id(user_id)

    def update_member_availability(
        self,
        *,
        user_id: UUID,
        blood_group: BloodGroup | None = None,
        blood_group_provided: bool = False,
        available_to_donate: bool | None = None,
        alerts_enabled: bool | None = None,
        alert_radius_km: int | None = None,
    ) -> UserProfile | None:
        assignments: list[str] = []
        params: list[Any] = []

        if blood_group_provided:
            assignments.append("blood_group = %s")
            params.append(blood_group.value if blood_group is not None else None)
            assignments.append("donor_profile_completed = %s")
            params.append(blood_group is not None)
        if available_to_donate is not None:
            assignments.append("available_to_donate = %s")
            params.append(available_to_donate)
        if alerts_enabled is not None:
            assignments.append("alerts_enabled = %s")
            params.append(alerts_enabled)
        if alert_radius_km is not None:
            assignments.append("alert_radius_km = %s")
            params.append(alert_radius_km)

        if assignments:
            params.append(user_id)
            sql = f"UPDATE public.user_profiles SET {', '.join(assignments)} WHERE id = %s;"
            with open_db_connection(self._settings) as conn:
                with conn.cursor() as cur:
                    cur.execute(sql, tuple(params))
                conn.commit()

        return self.get_by_id(user_id)

    def update_member_security(
        self,
        *,
        user_id: UUID,
        sign_in_alerts: bool | None = None,
        two_step_method: str | None = None,
    ) -> UserProfile | None:
        assignments: list[str] = []
        params: list[Any] = []

        if sign_in_alerts is not None:
            assignments.append("sign_in_alerts = %s")
            params.append(sign_in_alerts)
        if two_step_method is not None:
            assignments.append("two_step_method = %s")
            params.append(two_step_method)

        if assignments:
            params.append(user_id)
            sql = f"UPDATE public.user_profiles SET {', '.join(assignments)} WHERE id = %s;"
            with open_db_connection(self._settings) as conn:
                with conn.cursor() as cur:
                    cur.execute(sql, tuple(params))
                conn.commit()

        return self.get_by_id(user_id)

    def write_audit_log(
        self,
        *,
        actor_user_id: UUID | None,
        hospital_id: UUID | None,
        action: str,
        target_type: str,
        target_id: str | None = None,
        metadata: dict[str, Any] | None = None,
        ip_address: str | None = None,
    ) -> None:
        try:
            with open_db_connection(self._settings) as conn:
                with conn.cursor() as cur:
                    cur.execute(
                        """
                        INSERT INTO public.audit_logs (
                            actor_user_id, hospital_id, action, target_type, target_id, metadata, ip_address
                        )
                        VALUES (%s, %s, %s, %s, %s, %s, %s);
                        """,
                        (
                            actor_user_id,
                            hospital_id,
                            action,
                            target_type,
                            target_id,
                            Jsonb(metadata or {}),
                            ip_address,
                        ),
                    )
                conn.commit()
        except psycopg.Error:
            logger.exception("Failed to write audit log action=%s", action)
