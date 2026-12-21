"""PostgreSQL repository for hospitals, staff invitations, and staff memberships."""

from datetime import datetime
from typing import Any
from uuid import UUID

from psycopg.errors import UniqueViolation

from app.core.config import Settings
from app.core.supabase_client import open_db_connection
from app.models.domain import (
    AuditLogEntry,
    Hospital,
    HospitalStaffMembership,
    StaffInvitation,
    UserProfile,
)
from app.models.enums import (
    HospitalStaffRole,
    InvitationStatus,
    StaffApprovalStatus,
    UserRole,
)
from app.repositories.supabase_repo import PostgresProfileRepository
from app.services.exceptions import ConflictError, ExternalServiceError


class PostgresStaffRepository:
    """PostgreSQL persistence for Phase 3 hospital staff invitations and RBAC."""

    _INVITATION_SELECT = """
        SELECT
            si.id,
            si.hospital_id,
            si.email,
            si.full_name,
            si.staff_role::text,
            si.token_hash,
            si.status::text,
            si.invited_by,
            si.expires_at,
            si.accepted_at,
            si.created_at,
            h.name AS hospital_name,
            h.slug AS hospital_slug
        FROM public.staff_invitations si
        JOIN public.hospitals h ON h.id = si.hospital_id
    """

    _STAFF_SELECT = """
        SELECT
            hs.id,
            hs.user_id,
            hs.hospital_id,
            h.name AS hospital_name,
            h.slug AS hospital_slug,
            hs.staff_role::text,
            hs.approval_status::text,
            hs.invited_by,
            hs.approved_by,
            hs.approved_at,
            hs.rejection_reason,
            hs.created_at,
            hs.updated_at,
            up.full_name,
            up.email,
            up.phone,
            up.is_active
        FROM public.hospital_staff hs
        JOIN public.hospitals h ON h.id = hs.hospital_id
        JOIN public.user_profiles up ON up.id = hs.user_id
    """

    def __init__(self, settings: Settings) -> None:
        self._settings = settings
        self._profiles = PostgresProfileRepository(settings)

    @staticmethod
    def _row_to_invitation(row: tuple[Any, ...] | None) -> StaffInvitation | None:
        if row is None:
            return None
        return StaffInvitation(
            id=row[0],
            hospital_id=row[1],
            email=row[2],
            full_name=row[3],
            staff_role=HospitalStaffRole(row[4]),
            token_hash=row[5],
            status=InvitationStatus(row[6]),
            invited_by=row[7],
            expires_at=row[8],
            accepted_at=row[9],
            created_at=row[10],
            hospital_name=row[11],
            hospital_slug=row[12],
        )

    @staticmethod
    def _row_to_staff(row: tuple[Any, ...] | None) -> HospitalStaffMembership | None:
        if row is None:
            return None
        return HospitalStaffMembership(
            id=row[0],
            user_id=row[1],
            hospital_id=row[2],
            hospital_name=row[3],
            hospital_slug=row[4],
            staff_role=HospitalStaffRole(row[5]),
            approval_status=StaffApprovalStatus(row[6]),
            invited_by=row[7],
            approved_by=row[8],
            approved_at=row[9],
            rejection_reason=row[10],
            created_at=row[11],
            updated_at=row[12],
            user_full_name=row[13],
            user_email=row[14],
            user_phone=row[15],
            user_is_active=row[16],
        )

    _HOSPITAL_SELECT = """
        SELECT
            id,
            slug,
            name,
            address,
            area,
            default_gate,
            CASE WHEN location IS NOT NULL THEN extensions.ST_Y(location::extensions.geometry) END AS latitude,
            CASE WHEN location IS NOT NULL THEN extensions.ST_X(location::extensions.geometry) END AS longitude,
            default_search_radius_km,
            is_verified_partner,
            created_at,
            updated_at
        FROM public.hospitals
    """

    @staticmethod
    def _row_to_hospital(row: tuple[Any, ...] | None) -> Hospital | None:
        if row is None:
            return None
        return Hospital(
            id=row[0],
            slug=row[1],
            name=row[2],
            address=row[3],
            area=row[4],
            default_gate=row[5],
            latitude=row[6],
            longitude=row[7],
            default_search_radius_km=row[8],
            is_verified_partner=row[9],
            created_at=row[10],
            updated_at=row[11],
        )

    def get_hospital_by_id(self, hospital_id: UUID) -> Hospital | None:
        with open_db_connection(self._settings) as conn:
            with conn.cursor() as cur:
                cur.execute(
                    f"{self._HOSPITAL_SELECT} WHERE id = %s;",
                    (hospital_id,),
                )
                return self._row_to_hospital(cur.fetchone())

    def list_verified_hospitals(self) -> list[Hospital]:
        with open_db_connection(self._settings) as conn:
            with conn.cursor() as cur:
                cur.execute(
                    f"{self._HOSPITAL_SELECT} WHERE is_verified_partner = TRUE ORDER BY name ASC;"
                )
                return [
                    item
                    for item in (self._row_to_hospital(row) for row in cur.fetchall())
                    if item is not None
                ]

    def get_pending_invitation_by_hospital_and_email(
        self, *, hospital_id: UUID, email: str
    ) -> StaffInvitation | None:
        with open_db_connection(self._settings) as conn:
            with conn.cursor() as cur:
                cur.execute(
                    f"""
                    {self._INVITATION_SELECT}
                    WHERE si.hospital_id = %s
                      AND lower(si.email) = lower(%s)
                      AND si.status = 'pending';
                    """,
                    (hospital_id, email),
                )
                return self._row_to_invitation(cur.fetchone())

    def get_invitation_by_token_hash(self, token_hash: str) -> StaffInvitation | None:
        with open_db_connection(self._settings) as conn:
            with conn.cursor() as cur:
                cur.execute(
                    f"{self._INVITATION_SELECT} WHERE si.token_hash = %s;",
                    (token_hash,),
                )
                return self._row_to_invitation(cur.fetchone())

    def create_invitation(
        self,
        *,
        hospital_id: UUID,
        email: str,
        full_name: str,
        staff_role: HospitalStaffRole,
        token_hash: str,
        invited_by: UUID,
        expires_at: datetime,
    ) -> StaffInvitation:
        try:
            with open_db_connection(self._settings) as conn:
                with conn.cursor() as cur:
                    cur.execute(
                        """
                        INSERT INTO public.staff_invitations (
                            hospital_id, email, full_name, staff_role, token_hash, status, invited_by, expires_at
                        )
                        VALUES (%s, lower(%s), %s, %s, %s, 'pending', %s, %s)
                        RETURNING id;
                        """,
                        (hospital_id, email, full_name, staff_role.value, token_hash, invited_by, expires_at),
                    )
                    inv_id = cur.fetchone()[0]
                conn.commit()
        except UniqueViolation as exc:
            raise ConflictError("An active pending invitation already exists for this email at this hospital.") from exc

        inv = self.get_invitation_by_token_hash(token_hash)
        if inv is None or inv.id != inv_id:
            raise ExternalServiceError("Failed to retrieve created staff invitation.")
        return inv

    def mark_invitation_expired(self, invitation_id: UUID) -> None:
        with open_db_connection(self._settings) as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    UPDATE public.staff_invitations
                    SET status = 'expired'
                    WHERE id = %s AND status = 'pending';
                    """,
                    (invitation_id,),
                )
            conn.commit()

    def accept_invitation_and_create_staff(
        self,
        *,
        invitation_id: UUID,
        user_id: UUID,
        full_name: str,
        email: str,
        phone: str | None,
        email_verified: bool,
        user_role: UserRole,
        hospital_id: UUID,
        staff_role: HospitalStaffRole,
        invited_by: UUID | None,
    ) -> tuple[UserProfile, HospitalStaffMembership]:
        try:
            with open_db_connection(self._settings) as conn:
                with conn.cursor() as cur:
                    # Atomic one-time-use claim
                    cur.execute(
                        """
                        UPDATE public.staff_invitations
                        SET status = 'accepted',
                            accepted_at = NOW()
                        WHERE id = %s
                          AND status = 'pending'
                          AND expires_at > NOW()
                        RETURNING id;
                        """,
                        (invitation_id,),
                    )
                    if cur.fetchone() is None:
                        conn.rollback()
                        raise ConflictError("Invitation has already been used, revoked, or expired.")

                    cur.execute(
                        """
                        INSERT INTO public.user_profiles (
                            id, full_name, email, phone, email_verified, role
                        )
                        VALUES (%s, %s, lower(%s), %s, %s, %s::public.user_role);
                        """,
                        (user_id, full_name, email, phone, email_verified, user_role.value),
                    )

                    cur.execute(
                        """
                        INSERT INTO public.hospital_staff (
                            user_id, hospital_id, staff_role, approval_status, invited_by
                        )
                        VALUES (%s, %s, %s::public.hospital_staff_role, 'pending_approval', %s)
                        RETURNING id;
                        """,
                        (user_id, hospital_id, staff_role.value, invited_by),
                    )
                    staff_id = cur.fetchone()[0]
                conn.commit()
        except UniqueViolation as exc:
            raise ConflictError("An account with this email already exists.") from exc

        profile = self._profiles.get_by_id(user_id)
        staff = self.get_staff_by_id(staff_id)
        if profile is None or staff is None:
            raise ExternalServiceError("Failed to retrieve newly created staff profile.")
        return profile, staff

    def get_staff_by_id(self, staff_id: UUID) -> HospitalStaffMembership | None:
        with open_db_connection(self._settings) as conn:
            with conn.cursor() as cur:
                cur.execute(f"{self._STAFF_SELECT} WHERE hs.id = %s;", (staff_id,))
                return self._row_to_staff(cur.fetchone())

    def list_staff(
        self,
        *,
        hospital_id: UUID | None = None,
        approval_status: StaffApprovalStatus | None = None,
    ) -> list[HospitalStaffMembership]:
        clauses: list[str] = []
        params: list[Any] = []
        if hospital_id is not None:
            clauses.append("hs.hospital_id = %s")
            params.append(hospital_id)
        if approval_status is not None:
            clauses.append("hs.approval_status = %s")
            params.append(approval_status.value)

        where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""
        sql = f"{self._STAFF_SELECT} {where_sql} ORDER BY hs.created_at DESC;"

        with open_db_connection(self._settings) as conn:
            with conn.cursor() as cur:
                cur.execute(sql, tuple(params))
                return [
                    item
                    for item in (self._row_to_staff(row) for row in cur.fetchall())
                    if item is not None
                ]

    def count_approved_hospital_admins(self, hospital_id: UUID) -> int:
        with open_db_connection(self._settings) as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    SELECT COUNT(*)
                    FROM public.hospital_staff
                    WHERE hospital_id = %s
                      AND staff_role = 'hospital_admin'
                      AND approval_status = 'approved';
                    """,
                    (hospital_id,),
                )
                return int(cur.fetchone()[0])

    def approve_staff(
        self,
        *,
        staff_id: UUID,
        approved_by: UUID,
        approved_at: datetime,
    ) -> HospitalStaffMembership | None:
        with open_db_connection(self._settings) as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    UPDATE public.hospital_staff
                    SET approval_status = 'approved',
                        approved_by = %s,
                        approved_at = %s,
                        rejection_reason = NULL
                    WHERE id = %s
                      AND approval_status IN ('pending_approval', 'invited')
                    RETURNING id;
                    """,
                    (approved_by, approved_at, staff_id),
                )
                if cur.fetchone() is None:
                    conn.rollback()
                    raise ConflictError("Staff member is no longer eligible for approval.")
            conn.commit()
        return self.get_staff_by_id(staff_id)

    def reject_staff(
        self,
        *,
        staff_id: UUID,
        reason: str,
    ) -> HospitalStaffMembership | None:
        with open_db_connection(self._settings) as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    UPDATE public.hospital_staff
                    SET approval_status = 'rejected',
                        rejection_reason = %s,
                        approved_by = NULL,
                        approved_at = NULL
                    WHERE id = %s
                      AND approval_status IN ('pending_approval', 'invited')
                    RETURNING id;
                    """,
                    (reason, staff_id),
                )
                if cur.fetchone() is None:
                    conn.rollback()
                    raise ConflictError("Staff member is no longer eligible for rejection.")
            conn.commit()
        return self.get_staff_by_id(staff_id)

    def update_staff_role(
        self,
        *,
        staff_id: UUID,
        new_staff_role: HospitalStaffRole,
        new_user_role: UserRole,
    ) -> HospitalStaffMembership | None:
        with open_db_connection(self._settings) as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    UPDATE public.hospital_staff
                    SET staff_role = %s::public.hospital_staff_role
                    WHERE id = %s
                      AND approval_status = 'approved'
                    RETURNING user_id;
                    """,
                    (new_staff_role.value, staff_id),
                )
                row = cur.fetchone()
                if row is None:
                    conn.rollback()
                    raise ConflictError("Only approved staff members can have their role updated.")
                user_id = row[0]
                cur.execute(
                    """
                    UPDATE public.user_profiles
                    SET role = %s::public.user_role
                    WHERE id = %s;
                    """,
                    (new_user_role.value, user_id),
                )
            conn.commit()
        return self.get_staff_by_id(staff_id)

    def count_pending_invitations(self, hospital_id: UUID) -> int:
        with open_db_connection(self._settings) as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    SELECT COUNT(*)
                    FROM public.staff_invitations
                    WHERE hospital_id = %s
                      AND status = 'pending'
                      AND expires_at > NOW();
                    """,
                    (hospital_id,),
                )
                return int(cur.fetchone()[0])

    def list_hospital_audit_logs(
        self,
        *,
        hospital_id: UUID,
        limit: int = 20,
    ) -> list[AuditLogEntry]:
        safe_limit = max(1, min(limit, 100))
        with open_db_connection(self._settings) as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    SELECT
                        id,
                        actor_user_id,
                        hospital_id,
                        action,
                        target_type,
                        target_id,
                        metadata,
                        created_at
                    FROM public.audit_logs
                    WHERE hospital_id = %s
                    ORDER BY created_at DESC
                    LIMIT %s;
                    """,
                    (hospital_id, safe_limit),
                )
                return [
                    AuditLogEntry(
                        id=row[0],
                        actor_user_id=row[1],
                        hospital_id=row[2],
                        action=row[3],
                        target_type=row[4],
                        target_id=row[5],
                        metadata=row[6] or {},
                        created_at=row[7],
                    )
                    for row in cur.fetchall()
                ]
