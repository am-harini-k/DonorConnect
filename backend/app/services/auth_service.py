"""Authentication, email verification, and password recovery business logic."""

from uuid import UUID

from app.core.config import Settings
from app.core.security import JWTVerificationError, is_recovery_jwt, verify_supabase_jwt
from app.models.domain import UserProfile
from app.models.enums import StaffApprovalStatus, UserRole
from app.repositories.interfaces import AuthGateway, AuthGatewayResult, ProfileRepository
from app.schemas.auth import (
    AuthMeResponse,
    AuthSessionResponse,
    AuthSessionTokens,
    EmailVerifyRequest,
    LogoutRequest,
    MemberLoginRequest,
    MemberRegisterRequest,
    MemberRegisterResponse,
    MessageResponse,
    PasswordChangeRequest,
    PasswordResetConfirmRequest,
    PasswordResetRequest,
    ResendVerificationRequest,
    StaffContextSummary,
)
from app.schemas.member import MemberProfileResponse
from app.schemas.staff import StaffLoginRequest
from app.services.exceptions import (
    AuthenticationError,
    ConflictError,
    ForbiddenError,
    NotFoundError,
)


def to_member_response(profile: UserProfile) -> MemberProfileResponse:
    """Convert internal UserProfile domain object into sanitized response schema."""
    return MemberProfileResponse(
        id=profile.id,
        full_name=profile.full_name,
        email=profile.email,
        phone=profile.phone,
        email_verified=profile.email_verified,
        phone_verified=profile.phone_verified,
        role=profile.role.value,
        area_name=profile.area_name,
        latitude=profile.latitude,
        longitude=profile.longitude,
        alert_radius_km=profile.alert_radius_km,
        blood_group=profile.blood_group,
        available_to_donate=profile.available_to_donate,
        alerts_enabled=profile.alerts_enabled,
        donor_profile_completed=profile.donor_profile_completed,
        last_donation_at=profile.last_donation_at,
        sign_in_alerts=profile.sign_in_alerts,
        two_step_method=profile.two_step_method,
        is_active=profile.is_active,
        created_at=profile.created_at,
        updated_at=profile.updated_at,
    )


def _to_session_tokens(result: AuthGatewayResult) -> AuthSessionTokens | None:
    if not result.access_token:
        return None
    return AuthSessionTokens(
        access_token=result.access_token,
        refresh_token=result.refresh_token,
        token_type="bearer",
        expires_in=result.expires_in,
    )


class AuthService:
    """Coordinates Supabase Auth flows and PostgreSQL user profile persistence."""

    def __init__(
        self,
        *,
        settings: Settings,
        auth_gateway: AuthGateway,
        profile_repo: ProfileRepository,
    ) -> None:
        self._settings = settings
        self._auth = auth_gateway
        self._profiles = profile_repo

    def register_member(
        self,
        payload: MemberRegisterRequest,
        *,
        client_ip: str | None = None,
    ) -> MemberRegisterResponse:
        existing = self._profiles.get_by_email(payload.email)
        if existing is not None:
            raise ConflictError("An account with this email already exists.")

        auth_result = self._auth.sign_up_member(
            email=payload.email,
            password=payload.password,
            full_name=payload.full_name,
        )

        try:
            profile = self._profiles.create_member_profile(
                user_id=auth_result.user_id,
                full_name=payload.full_name,
                email=payload.email,
                phone=payload.phone,
                email_verified=auth_result.email_verified,
            )
        except Exception:
            self._auth.delete_auth_user(user_id=auth_result.user_id)
            raise

        self._profiles.write_audit_log(
            actor_user_id=profile.id,
            hospital_id=None,
            action="member.registered",
            target_type="user_profile",
            target_id=str(profile.id),
            metadata={"email_verified": profile.email_verified},
            ip_address=client_ip,
        )

        requires_verification = not auth_result.email_verified
        message = (
            "Account created. Please verify your email address to activate sign in."
            if requires_verification
            else "Member account created successfully."
        )
        return MemberRegisterResponse(
            message=message,
            requires_email_verification=requires_verification,
            user=to_member_response(profile),
            session=_to_session_tokens(auth_result),
        )

    def login_member(
        self,
        payload: MemberLoginRequest,
        *,
        client_ip: str | None = None,
    ) -> AuthSessionResponse:
        auth_result = self._auth.sign_in_with_password(
            email=payload.email,
            password=payload.password,
        )

        profile = self._profiles.get_by_id(auth_result.user_id)
        if profile is None:
            raise AuthenticationError("User profile is not initialized for this account.")
        if not profile.is_active:
            raise ForbiddenError("This account has been deactivated.")

        if auth_result.email_verified and not profile.email_verified:
            updated = self._profiles.mark_email_verified(profile.id)
            if updated is not None:
                profile = updated

        self._profiles.write_audit_log(
            actor_user_id=profile.id,
            hospital_id=None,
            action="member.login",
            target_type="user_profile",
            target_id=str(profile.id),
            ip_address=client_ip,
        )

        return AuthSessionResponse(
            message="Signed in successfully.",
            user=to_member_response(profile),
            session=_to_session_tokens(auth_result),
        )

    def login_staff(
        self,
        payload: StaffLoginRequest,
        *,
        client_ip: str | None = None,
    ) -> AuthSessionResponse:
        """Authenticate an approved hospital staff or hospital admin account."""
        auth_result = self._auth.sign_in_with_password(
            email=payload.email,
            password=payload.password,
        )

        profile = self._profiles.get_by_id(auth_result.user_id)
        if profile is None:
            raise AuthenticationError("User profile is not initialized for this account.")
        if not profile.is_active:
            raise ForbiddenError("This account has been deactivated.")

        if profile.role not in (UserRole.HOSPITAL_STAFF, UserRole.HOSPITAL_ADMIN) or profile.staff_membership is None:
            raise ForbiddenError("This account is not authorized for hospital staff sign in.")

        status = profile.staff_membership.approval_status
        if status == StaffApprovalStatus.PENDING_APPROVAL or status == StaffApprovalStatus.INVITED:
            raise ForbiddenError("Your hospital staff account is pending approval.")
        if status == StaffApprovalStatus.REJECTED:
            raise ForbiddenError("Your hospital staff membership was rejected.")
        if status == StaffApprovalStatus.SUSPENDED:
            raise ForbiddenError("Your hospital staff membership has been suspended.")
        if status != StaffApprovalStatus.APPROVED:
            raise ForbiddenError("Hospital staff access is not approved.")

        if auth_result.email_verified and not profile.email_verified:
            updated = self._profiles.mark_email_verified(profile.id)
            if updated is not None:
                profile = updated

        self._profiles.write_audit_log(
            actor_user_id=profile.id,
            hospital_id=profile.staff_membership.hospital_id,
            action="staff.login",
            target_type="hospital_staff",
            target_id=str(profile.staff_membership.id),
            metadata={"staff_role": profile.staff_membership.staff_role.value},
            ip_address=client_ip,
        )

        return AuthSessionResponse(
            message="Hospital staff signed in successfully.",
            user=to_member_response(profile),
            session=_to_session_tokens(auth_result),
        )

    def verify_email(
        self,
        payload: EmailVerifyRequest,
        *,
        client_ip: str | None = None,
    ) -> AuthSessionResponse:
        auth_result = self._auth.verify_email_otp(
            email=payload.email,
            token=payload.token,
            otp_type=payload.otp_type,
        )
        if not auth_result.email_verified:
            raise AuthenticationError("Email verification was not completed.")

        profile = self._profiles.mark_email_verified(
            auth_result.user_id,
            verified_email=auth_result.email or payload.email,
        )
        if profile is None:
            raise NotFoundError("Member profile was not found.")
        if not profile.is_active:
            raise ForbiddenError("This account has been deactivated.")

        self._profiles.write_audit_log(
            actor_user_id=profile.id,
            hospital_id=None,
            action="member.email_verified",
            target_type="user_profile",
            target_id=str(profile.id),
            ip_address=client_ip,
        )

        return AuthSessionResponse(
            message="Email address verified successfully.",
            user=to_member_response(profile),
            session=_to_session_tokens(auth_result),
        )

    def resend_verification(self, payload: ResendVerificationRequest) -> MessageResponse:
        profile = self._profiles.get_by_email(payload.email)
        if profile is not None and not profile.email_verified and profile.is_active:
            self._auth.resend_verification_email(email=payload.email)
        return MessageResponse(
            message="If an unverified account exists for that email, a verification email has been sent."
        )

    def request_password_reset(self, payload: PasswordResetRequest) -> MessageResponse:
        # Always send generic response to prevent email enumeration
        self._auth.send_password_reset_email(
            email=payload.email,
            redirect_to=payload.redirect_to,
        )
        return MessageResponse(
            message="If an account exists for that email, a password reset link has been sent."
        )

    def confirm_password_reset(
        self,
        payload: PasswordResetConfirmRequest,
        *,
        client_ip: str | None = None,
    ) -> MessageResponse:
        try:
            claims = verify_supabase_jwt(payload.recovery_token, self._settings)
        except JWTVerificationError as exc:
            raise AuthenticationError("Invalid or expired password recovery token.") from exc

        if not is_recovery_jwt(claims):
            raise AuthenticationError("Token is not a valid password recovery token.")

        try:
            user_id = UUID(str(claims["sub"]))
        except ValueError as exc:
            raise AuthenticationError("Invalid password recovery token subject.") from exc

        profile = self._profiles.get_by_id(user_id)
        if profile is None:
            raise AuthenticationError("User account not found.")
        if not profile.is_active:
            raise ForbiddenError("This account has been deactivated.")

        self._auth.update_user_password(user_id=user_id, new_password=payload.new_password)
        self._profiles.write_audit_log(
            actor_user_id=user_id,
            hospital_id=None,
            action="member.password_reset",
            target_type="user_profile",
            target_id=str(user_id),
            ip_address=client_ip,
        )
        return MessageResponse(message="Password has been reset successfully.")

    def change_password(
        self,
        *,
        current_user: UserProfile,
        payload: PasswordChangeRequest,
        client_ip: str | None = None,
    ) -> MessageResponse:
        try:
            self._auth.sign_in_with_password(
                email=current_user.email,
                password=payload.current_password,
            )
        except AuthenticationError as exc:
            raise AuthenticationError("Current password is incorrect.") from exc

        self._auth.update_user_password(
            user_id=current_user.id,
            new_password=payload.new_password,
        )
        self._profiles.write_audit_log(
            actor_user_id=current_user.id,
            hospital_id=None,
            action="member.password_changed",
            target_type="user_profile",
            target_id=str(current_user.id),
            ip_address=client_ip,
        )
        return MessageResponse(message="Password updated successfully.")

    def logout(
        self,
        *,
        current_user: UserProfile,
        access_token: str,
        payload: LogoutRequest,
        client_ip: str | None = None,
    ) -> MessageResponse:
        self._auth.sign_out(access_token=access_token, scope=payload.scope)
        self._profiles.write_audit_log(
            actor_user_id=current_user.id,
            hospital_id=None,
            action="member.logout",
            target_type="user_profile",
            target_id=str(current_user.id),
            metadata={"scope": payload.scope},
            ip_address=client_ip,
        )
        return MessageResponse(message="Signed out successfully.")

    @staticmethod
    def get_me(current_user: UserProfile) -> AuthMeResponse:
        staff_ctx: StaffContextSummary | None = None
        if current_user.staff_membership is not None:
            sm = current_user.staff_membership
            staff_ctx = StaffContextSummary(
                hospital_id=sm.hospital_id,
                hospital_name=sm.hospital_name,
                hospital_slug=sm.hospital_slug,
                staff_role=sm.staff_role.value,
                approval_status=sm.approval_status.value,
            )
        return AuthMeResponse(
            user=to_member_response(current_user),
            staff_context=staff_ctx,
        )
