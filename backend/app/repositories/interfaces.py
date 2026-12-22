"""Repository and Auth gateway protocol interfaces for clean dependency injection."""

from dataclasses import dataclass
from datetime import datetime
from typing import Any, Protocol
from uuid import UUID

from app.models.domain import (
    AuditLogEntry,
    Hospital,
    HospitalStaffMembership,
    StaffInvitation,
    UserProfile,
)
from app.models.enums import (
    BloodGroup,
    HospitalStaffRole,
    StaffApprovalStatus,
    UserRole,
)


@dataclass(slots=True)
class AuthGatewayResult:
    """Normalized auth result returned by Supabase Auth operations."""

    user_id: UUID
    email: str
    email_verified: bool
    access_token: str | None = None
    refresh_token: str | None = None
    expires_in: int | None = None


class AuthGateway(Protocol):
    """Abstraction over Supabase Auth operations."""

    def sign_up_member(self, *, email: str, password: str, full_name: str) -> AuthGatewayResult:
        ...

    def sign_in_with_password(self, *, email: str, password: str) -> AuthGatewayResult:
        ...

    def verify_email_otp(self, *, email: str, token: str, otp_type: str) -> AuthGatewayResult:
        ...

    def resend_verification_email(self, *, email: str) -> None:
        ...

    def send_password_reset_email(self, *, email: str, redirect_to: str | None = None) -> None:
        ...

    def update_user_password(self, *, user_id: UUID, new_password: str) -> None:
        ...

    def sign_out(self, *, access_token: str, scope: str = "local") -> None:
        ...

    def delete_auth_user(self, *, user_id: UUID) -> None:
        ...


class ProfileRepository(Protocol):
    """Abstraction over PostgreSQL persistence for user profiles and audit logs."""

    def get_by_id(self, user_id: UUID) -> UserProfile | None:
        ...

    def get_by_email(self, email: str) -> UserProfile | None:
        ...

    def create_member_profile(
        self,
        *,
        user_id: UUID,
        full_name: str,
        email: str,
        phone: str | None,
        email_verified: bool,
    ) -> UserProfile:
        ...

    def mark_email_verified(self, user_id: UUID, *, verified_email: str | None = None) -> UserProfile | None:
        ...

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
        ...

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
        ...

    def update_member_security(
        self,
        *,
        user_id: UUID,
        sign_in_alerts: bool | None = None,
        two_step_method: str | None = None,
    ) -> UserProfile | None:
        ...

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
        ...


class StaffRepository(Protocol):
    """Abstraction over hospitals, staff invitations, and staff membership/approval persistence."""

    def get_hospital_by_id(self, hospital_id: UUID) -> Hospital | None:
        ...

    def get_pending_invitation_by_hospital_and_email(
        self, *, hospital_id: UUID, email: str
    ) -> StaffInvitation | None:
        ...

    def get_invitation_by_token_hash(self, token_hash: str) -> StaffInvitation | None:
        ...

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
        ...

    def mark_invitation_expired(self, invitation_id: UUID) -> None:
        ...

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
        ...

    def get_staff_by_id(self, staff_id: UUID) -> HospitalStaffMembership | None:
        ...

    def list_staff(
        self,
        *,
        hospital_id: UUID | None = None,
        approval_status: StaffApprovalStatus | None = None,
    ) -> list[HospitalStaffMembership]:
        ...

    def count_approved_hospital_admins(self, hospital_id: UUID) -> int:
        ...

    def approve_staff(
        self,
        *,
        staff_id: UUID,
        approved_by: UUID,
        approved_at: datetime,
    ) -> HospitalStaffMembership | None:
        ...

    def reject_staff(
        self,
        *,
        staff_id: UUID,
        reason: str,
    ) -> HospitalStaffMembership | None:
        ...

    def update_staff_role(
        self,
        *,
        staff_id: UUID,
        new_staff_role: HospitalStaffRole,
        new_user_role: UserRole,
    ) -> HospitalStaffMembership | None:
        ...

    def list_verified_hospitals(self) -> list[Hospital]:
        ...

    def count_pending_invitations(self, hospital_id: UUID) -> int:
        ...

    def list_hospital_audit_logs(
        self,
        *,
        hospital_id: UUID,
        limit: int = 20,
    ) -> list[AuditLogEntry]:
        ...
