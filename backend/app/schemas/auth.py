"""Strict Pydantic schemas for member authentication, verification, and password reset."""

from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

from app.schemas.member import MemberProfileResponse


class MemberRegisterRequest(BaseModel):
    """Member registration payload (always assigned role='member' server-side)."""

    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    full_name: str = Field(..., min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=128)
    phone: str | None = Field(default=None, min_length=7, max_length=24)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: EmailStr) -> str:
        return str(value).strip().lower()

    @field_validator("password")
    @classmethod
    def validate_password_strength(cls, value: str) -> str:
        if len(value.strip()) < 8:
            raise ValueError("Password must be at least 8 characters long.")
        if not any(ch.isalpha() for ch in value) or not any(ch.isdigit() for ch in value):
            raise ValueError("Password must contain at least one letter and one number.")
        return value


class MemberLoginRequest(BaseModel):
    """Email + password sign-in payload."""

    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    email: EmailStr
    password: str = Field(..., min_length=1, max_length=128)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: EmailStr) -> str:
        return str(value).strip().lower()


class AuthSessionTokens(BaseModel):
    """JWT session tokens issued by Supabase Auth (never contains service_role keys)."""

    access_token: str
    refresh_token: str | None = None
    token_type: str = "bearer"
    expires_in: int | None = None


class MemberRegisterResponse(BaseModel):
    """Registration result (session is null if email confirmation is pending)."""

    message: str
    requires_email_verification: bool
    user: MemberProfileResponse
    session: AuthSessionTokens | None = None


class AuthSessionResponse(BaseModel):
    """Authenticated session + profile payload returned after login or OTP verification."""

    message: str
    user: MemberProfileResponse
    session: AuthSessionTokens | None = None


class EmailVerifyRequest(BaseModel):
    """Email OTP verification payload."""

    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    email: EmailStr
    token: str = Field(..., min_length=4, max_length=64)
    otp_type: Literal["signup", "email", "email_change"] = "signup"

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: EmailStr) -> str:
        return str(value).strip().lower()


class ResendVerificationRequest(BaseModel):
    """Resend verification email payload."""

    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    email: EmailStr

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: EmailStr) -> str:
        return str(value).strip().lower()


class PasswordResetRequest(BaseModel):
    """Request a password recovery link via Supabase Auth."""

    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    email: EmailStr
    redirect_to: str | None = Field(default=None, max_length=512)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: EmailStr) -> str:
        return str(value).strip().lower()


class PasswordResetConfirmRequest(BaseModel):
    """Complete password recovery using the Supabase recovery access token."""

    model_config = ConfigDict(extra="forbid")

    recovery_token: str = Field(..., min_length=16, max_length=4096)
    new_password: str = Field(..., min_length=8, max_length=128)

    @field_validator("new_password")
    @classmethod
    def validate_password_strength(cls, value: str) -> str:
        if not any(ch.isalpha() for ch in value) or not any(ch.isdigit() for ch in value):
            raise ValueError("Password must contain at least one letter and one number.")
        return value


class PasswordChangeRequest(BaseModel):
    """Authenticated password update payload."""

    model_config = ConfigDict(extra="forbid")

    current_password: str = Field(..., min_length=1, max_length=128)
    new_password: str = Field(..., min_length=8, max_length=128)

    @field_validator("new_password")
    @classmethod
    def validate_password_strength(cls, value: str) -> str:
        if not any(ch.isalpha() for ch in value) or not any(ch.isdigit() for ch in value):
            raise ValueError("Password must contain at least one letter and one number.")
        return value


class LogoutRequest(BaseModel):
    """Logout scope selector ('local', 'global', or 'others')."""

    model_config = ConfigDict(extra="forbid")

    scope: Literal["local", "global", "others"] = "local"


class MessageResponse(BaseModel):
    """Generic status message response."""

    message: str


class StaffContextSummary(BaseModel):
    """Minimal hospital staff context included in /auth/me when applicable."""

    hospital_id: UUID
    hospital_name: str | None = None
    hospital_slug: str | None = None
    staff_role: str
    approval_status: str


class AuthMeResponse(BaseModel):
    """Authenticated identity response for GET /api/v1/auth/me."""

    user: MemberProfileResponse
    staff_context: StaffContextSummary | None = None
