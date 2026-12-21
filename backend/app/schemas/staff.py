"""Strict Pydantic schemas for hospital staff invitations, onboarding, approval, and RBAC."""

from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

from app.models.enums import HospitalStaffRole, InvitationStatus, StaffApprovalStatus
from app.schemas.member import MemberProfileResponse


class StaffLoginRequest(BaseModel):
    """Hospital staff sign-in payload."""

    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    email: EmailStr
    password: str = Field(..., min_length=1, max_length=128)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: EmailStr) -> str:
        return str(value).strip().lower()


class StaffInvitationCreateRequest(BaseModel):
    """Create a hospital staff invitation.

    Hospital Admins may omit hospital_id (defaults to their own hospital) or must
    pass their own hospital_id. Super Admins must specify target hospital_id.
    """

    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    email: EmailStr
    full_name: str = Field(..., min_length=2, max_length=120)
    staff_role: HospitalStaffRole = HospitalStaffRole.DONATION_DESK
    hospital_id: UUID | None = None
    expires_in_hours: int = Field(default=72, ge=1, le=336)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: EmailStr) -> str:
        return str(value).strip().lower()


class StaffInvitationResponse(BaseModel):
    """Sanitized invitation details (never exposes token_hash)."""

    id: UUID
    hospital_id: UUID
    hospital_name: str | None = None
    hospital_slug: str | None = None
    email: EmailStr
    full_name: str | None = None
    staff_role: HospitalStaffRole
    status: InvitationStatus
    invited_by: UUID | None = None
    expires_at: datetime
    accepted_at: datetime | None = None
    created_at: datetime | None = None


class StaffInvitationCreateResponse(BaseModel):
    """Returned once upon creation; includes raw one-time invitation token for delivery."""

    message: str
    invitation: StaffInvitationResponse
    invitation_token: str


class StaffInvitationValidateRequest(BaseModel):
    """Validate an invitation token via POST body (avoids leaking tokens in URLs)."""

    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    token: str = Field(..., min_length=16, max_length=512)


class StaffInvitationValidationResponse(BaseModel):
    """Public metadata preview for a valid pending invitation (no secret hashes)."""

    valid: bool
    hospital_id: UUID
    hospital_name: str | None = None
    email: EmailStr
    full_name: str | None = None
    staff_role: HospitalStaffRole
    expires_at: datetime


class StaffInvitationAcceptRequest(BaseModel):
    """Accept an invitation and register the staff account via Supabase Auth."""

    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    token: str = Field(..., min_length=16, max_length=512)
    full_name: str = Field(..., min_length=2, max_length=120)
    password: str = Field(..., min_length=8, max_length=128)
    phone: str | None = Field(default=None, min_length=7, max_length=24)

    @field_validator("password")
    @classmethod
    def validate_password_strength(cls, value: str) -> str:
        if len(value.strip()) < 8:
            raise ValueError("Password must be at least 8 characters long.")
        if not any(ch.isalpha() for ch in value) or not any(ch.isdigit() for ch in value):
            raise ValueError("Password must contain at least one letter and one number.")
        return value

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, value: str | None) -> str | None:
        if value is None:
            return None
        digits = [ch for ch in value if ch.isdigit()]
        if len(digits) < 7 or len(digits) > 15:
            raise ValueError("Phone number must contain between 7 and 15 digits.")
        return value


class HospitalStaffMembershipResponse(BaseModel):
    """Hospital staff membership and approval status."""

    id: UUID
    user_id: UUID
    hospital_id: UUID
    hospital_name: str | None = None
    hospital_slug: str | None = None
    staff_role: HospitalStaffRole
    approval_status: StaffApprovalStatus
    invited_by: UUID | None = None
    approved_by: UUID | None = None
    approved_at: datetime | None = None
    rejection_reason: str | None = None
    created_at: datetime | None = None
    updated_at: datetime | None = None
    full_name: str | None = None
    email: EmailStr | None = None
    phone: str | None = None
    is_active: bool = True


class StaffAcceptInviteResponse(BaseModel):
    """Response after accepting a staff invitation."""

    message: str
    requires_email_verification: bool
    user: MemberProfileResponse
    membership: HospitalStaffMembershipResponse


class StaffProfileResponse(BaseModel):
    """Authenticated staff profile + hospital membership summary."""

    user: MemberProfileResponse
    membership: HospitalStaffMembershipResponse


class StaffListResponse(BaseModel):
    """Hospital-scoped staff roster response."""

    hospital_id: UUID | None = None
    total: int
    items: list[HospitalStaffMembershipResponse]


class StaffApprovalRequest(BaseModel):
    """Optional note when approving a pending staff member."""

    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    note: str | None = Field(default=None, max_length=300)


class StaffRejectionRequest(BaseModel):
    """Reason required when rejecting a pending staff member."""

    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    reason: str = Field(..., min_length=3, max_length=500)


class StaffRoleUpdateRequest(BaseModel):
    """Update an approved staff member's hospital role."""

    model_config = ConfigDict(extra="forbid")

    staff_role: HospitalStaffRole
