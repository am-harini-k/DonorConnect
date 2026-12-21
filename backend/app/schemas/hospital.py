"""Strict Pydantic schemas for protected hospital details, staff status, dashboard, and audit logs."""

from datetime import datetime
from typing import Any
from uuid import UUID

from pydantic import BaseModel

from app.models.enums import HospitalStaffRole, StaffApprovalStatus, UserRole
from app.schemas.member import MemberProfileResponse
from app.schemas.staff import HospitalStaffMembershipResponse


class HospitalDetailResponse(BaseModel):
    """Verified partner hospital metadata."""

    id: UUID
    slug: str
    name: str
    address: str
    area: str
    default_gate: str | None = None
    latitude: float | None = None
    longitude: float | None = None
    default_search_radius_km: int
    is_verified_partner: bool
    created_at: datetime | None = None
    updated_at: datetime | None = None


class HospitalDirectoryResponse(BaseModel):
    """List of verified partner hospitals."""

    total: int
    items: list[HospitalDetailResponse]


class StaffStatusResponse(BaseModel):
    """Account, role, and hospital approval status check for authenticated staff."""

    user_id: UUID
    role: UserRole
    is_active: bool
    email_verified: bool
    hospital_id: UUID
    hospital_name: str | None = None
    hospital_slug: str | None = None
    staff_role: HospitalStaffRole
    approval_status: StaffApprovalStatus
    approved_at: datetime | None = None
    rejection_reason: str | None = None
    can_access_hospital_portal: bool


class ApprovedHospitalStaffProfileResponse(BaseModel):
    """Authenticated approved hospital staff profile with associated hospital details."""

    user: MemberProfileResponse
    membership: HospitalStaffMembershipResponse
    hospital: HospitalDetailResponse


class HospitalStaffCounts(BaseModel):
    """Hospital-scoped staff counts derived from public.hospital_staff."""

    total_staff: int
    approved_staff: int
    pending_approval_staff: int
    invited_staff: int
    rejected_staff: int
    suspended_staff: int


class HospitalInvitationCounts(BaseModel):
    """Hospital-scoped active pending invitation count from public.staff_invitations."""

    pending_invitations: int


class HospitalAuditLogItem(BaseModel):
    """Sanitized hospital audit event (never exposes ip_address or secret tokens)."""

    id: UUID
    actor_user_id: UUID | None = None
    action: str
    target_type: str
    target_id: str | None = None
    metadata: dict[str, Any]
    created_at: datetime


class HospitalAuditLogListResponse(BaseModel):
    """Hospital-scoped audit log list response."""

    hospital_id: UUID
    total: int
    items: list[HospitalAuditLogItem]


class HospitalDashboardResponse(BaseModel):
    """Protected hospital dashboard summary derived from Phase 1 database tables."""

    hospital: HospitalDetailResponse
    current_staff: HospitalStaffMembershipResponse | None = None
    staff_counts: HospitalStaffCounts
    invitation_counts: HospitalInvitationCounts
    recent_audit_events: list[HospitalAuditLogItem]
