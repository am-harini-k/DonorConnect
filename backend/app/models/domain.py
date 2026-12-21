"""Domain dataclasses mirroring Phase 1 PostgreSQL tables."""

from dataclasses import dataclass
from datetime import datetime
from uuid import UUID

from app.models.enums import (
    BloodGroup,
    HospitalStaffRole,
    InvitationStatus,
    StaffApprovalStatus,
    UserRole,
)


@dataclass(slots=True)
class Hospital:
    """Verified partner hospital from public.hospitals."""

    id: UUID
    slug: str
    name: str
    address: str
    area: str
    default_gate: str | None = None
    latitude: float | None = None
    longitude: float | None = None
    default_search_radius_km: int = 5
    is_verified_partner: bool = True
    created_at: datetime | None = None
    updated_at: datetime | None = None


@dataclass(slots=True)
class AuditLogEntry:
    """Sanitized audit log record from public.audit_logs."""

    id: UUID
    actor_user_id: UUID | None
    hospital_id: UUID | None
    action: str
    target_type: str
    target_id: str | None
    metadata: dict
    created_at: datetime


@dataclass(slots=True)
class HospitalStaffMembership:
    """Hospital staff membership and approval state from public.hospital_staff."""

    id: UUID
    user_id: UUID
    hospital_id: UUID
    hospital_name: str | None
    hospital_slug: str | None
    staff_role: HospitalStaffRole
    approval_status: StaffApprovalStatus
    invited_by: UUID | None = None
    approved_by: UUID | None = None
    approved_at: datetime | None = None
    rejection_reason: str | None = None
    created_at: datetime | None = None
    updated_at: datetime | None = None
    user_full_name: str | None = None
    user_email: str | None = None
    user_phone: str | None = None
    user_is_active: bool = True


@dataclass(slots=True)
class StaffInvitation:
    """Staff invitation record from public.staff_invitations."""

    id: UUID
    hospital_id: UUID
    email: str
    full_name: str | None
    staff_role: HospitalStaffRole
    token_hash: str
    status: InvitationStatus
    invited_by: UUID | None
    expires_at: datetime
    accepted_at: datetime | None = None
    created_at: datetime | None = None
    hospital_name: str | None = None
    hospital_slug: str | None = None


@dataclass(slots=True)
class UserProfile:
    """User profile row from public.user_profiles."""

    id: UUID
    full_name: str
    email: str
    phone: str | None = None
    email_verified: bool = False
    phone_verified: bool = False
    role: UserRole = UserRole.MEMBER
    area_name: str | None = None
    latitude: float | None = None
    longitude: float | None = None
    alert_radius_km: int = 5
    blood_group: BloodGroup | None = None
    available_to_donate: bool = False
    alerts_enabled: bool = True
    donor_profile_completed: bool = False
    last_donation_at: datetime | None = None
    sign_in_alerts: bool = True
    two_step_method: str = "sms"
    is_active: bool = True
    created_at: datetime | None = None
    updated_at: datetime | None = None
    staff_membership: HospitalStaffMembership | None = None
