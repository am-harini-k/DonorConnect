"""Strict Pydantic schemas for member profile, availability, and security settings."""

from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator, model_validator

from app.models.enums import BloodGroup


def normalize_blood_group(value: str | BloodGroup | None) -> BloodGroup | None:
    """Normalize frontend Unicode minus ('−') to ASCII '-' and validate BloodGroup."""
    if value is None or value == "":
        return None
    if isinstance(value, BloodGroup):
        return value
    cleaned = value.strip().upper().replace("\u2212", "-")
    return BloodGroup(cleaned)


class MemberProfileResponse(BaseModel):
    """Sanitized member profile returned to the authenticated owner."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID
    full_name: str
    email: EmailStr
    phone: str | None = None
    email_verified: bool
    phone_verified: bool
    role: str
    area_name: str | None = None
    latitude: float | None = None
    longitude: float | None = None
    alert_radius_km: int
    blood_group: BloodGroup | None = None
    available_to_donate: bool
    alerts_enabled: bool
    donor_profile_completed: bool
    last_donation_at: datetime | None = None
    sign_in_alerts: bool
    two_step_method: str
    is_active: bool
    created_at: datetime | None = None
    updated_at: datetime | None = None


class MemberProfileUpdateRequest(BaseModel):
    """Allowed self-service fields on PATCH /api/v1/members/me.

    extra='forbid' rejects client attempts to inject role, id, user_id, email,
    email_verified, phone_verified, or is_active.
    """

    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    full_name: str | None = Field(default=None, min_length=2, max_length=120)
    phone: str | None = Field(default=None, min_length=7, max_length=24)
    area_name: str | None = Field(default=None, min_length=2, max_length=160)
    latitude: float | None = Field(default=None, ge=-90.0, le=90.0)
    longitude: float | None = Field(default=None, ge=-180.0, le=180.0)
    alert_radius_km: Literal[5, 10, 15] | None = None

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, value: str | None) -> str | None:
        if value is None:
            return None
        digits = [ch for ch in value if ch.isdigit()]
        if len(digits) < 7 or len(digits) > 15:
            raise ValueError("Phone number must contain between 7 and 15 digits.")
        return value

    @model_validator(mode="after")
    def validate_coordinates_pair(self) -> "MemberProfileUpdateRequest":
        if (self.latitude is None) != (self.longitude is None):
            raise ValueError("Both latitude and longitude must be provided together.")
        return self


class MemberAvailabilityUpdateRequest(BaseModel):
    """Donor availability and alert preferences on PATCH /api/v1/members/me/availability."""

    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    blood_group: BloodGroup | None = None
    available_to_donate: bool | None = None
    alerts_enabled: bool | None = None
    alert_radius_km: Literal[5, 10, 15] | None = None

    @field_validator("blood_group", mode="before")
    @classmethod
    def parse_blood_group(cls, value: object) -> BloodGroup | None:
        if value is None or isinstance(value, (str, BloodGroup)):
            return normalize_blood_group(value)
        raise ValueError("Invalid blood group format.")


class MemberSecurityUpdateRequest(BaseModel):
    """Account security settings on PATCH /api/v1/members/me/security."""

    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    sign_in_alerts: bool | None = None
    two_step_method: Literal["sms", "email", "none"] | None = None
