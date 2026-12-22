"""Member authentication, email verification, password reset, and /auth/me routes."""

from fastapi import APIRouter, Depends, status

from app.api.deps import (
    get_auth_service,
    get_bearer_token,
    get_client_ip,
    get_current_user,
)
from app.models.domain import UserProfile
from app.schemas.auth import (
    AuthMeResponse,
    AuthSessionResponse,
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
)
from app.schemas.staff import StaffLoginRequest
from app.services.auth_service import AuthService

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post(
    "/member/register",
    response_model=MemberRegisterResponse,
    status_code=status.HTTP_201_CREATED,
)
def register_member(
    payload: MemberRegisterRequest,
    auth_service: AuthService = Depends(get_auth_service),
    client_ip: str | None = Depends(get_client_ip),
) -> MemberRegisterResponse:
    """Register a new member (donor/requester) using Supabase Auth."""
    return auth_service.register_member(payload, client_ip=client_ip)


@router.post(
    "/member/login",
    response_model=AuthSessionResponse,
    status_code=status.HTTP_200_OK,
)
def login_member(
    payload: MemberLoginRequest,
    auth_service: AuthService = Depends(get_auth_service),
    client_ip: str | None = Depends(get_client_ip),
) -> AuthSessionResponse:
    """Authenticate a member with email and password."""
    return auth_service.login_member(payload, client_ip=client_ip)


@router.post(
    "/staff/login",
    response_model=AuthSessionResponse,
    status_code=status.HTTP_200_OK,
)
def login_staff(
    payload: StaffLoginRequest,
    auth_service: AuthService = Depends(get_auth_service),
    client_ip: str | None = Depends(get_client_ip),
) -> AuthSessionResponse:
    """Authenticate an approved hospital staff or hospital admin account."""
    return auth_service.login_staff(payload, client_ip=client_ip)


@router.post(
    "/verify-email",
    response_model=AuthSessionResponse,
    status_code=status.HTTP_200_OK,
)
def verify_email(
    payload: EmailVerifyRequest,
    auth_service: AuthService = Depends(get_auth_service),
    client_ip: str | None = Depends(get_client_ip),
) -> AuthSessionResponse:
    """Verify a member's email OTP token via Supabase Auth."""
    return auth_service.verify_email(payload, client_ip=client_ip)


@router.post(
    "/verify-email/resend",
    response_model=MessageResponse,
    status_code=status.HTTP_200_OK,
)
def resend_verification(
    payload: ResendVerificationRequest,
    auth_service: AuthService = Depends(get_auth_service),
) -> MessageResponse:
    """Resend email verification message if account is unverified."""
    return auth_service.resend_verification(payload)


@router.post(
    "/password-reset/request",
    response_model=MessageResponse,
    status_code=status.HTTP_200_OK,
)
def request_password_reset(
    payload: PasswordResetRequest,
    auth_service: AuthService = Depends(get_auth_service),
) -> MessageResponse:
    """Send password recovery instructions via Supabase Auth."""
    return auth_service.request_password_reset(payload)


@router.post(
    "/password-reset/confirm",
    response_model=MessageResponse,
    status_code=status.HTTP_200_OK,
)
def confirm_password_reset(
    payload: PasswordResetConfirmRequest,
    auth_service: AuthService = Depends(get_auth_service),
    client_ip: str | None = Depends(get_client_ip),
) -> MessageResponse:
    """Reset password using a verified Supabase recovery JWT."""
    return auth_service.confirm_password_reset(payload, client_ip=client_ip)


@router.post(
    "/password/change",
    response_model=MessageResponse,
    status_code=status.HTTP_200_OK,
)
def change_password(
    payload: PasswordChangeRequest,
    current_user: UserProfile = Depends(get_current_user),
    auth_service: AuthService = Depends(get_auth_service),
    client_ip: str | None = Depends(get_client_ip),
) -> MessageResponse:
    """Change password for the currently authenticated user."""
    return auth_service.change_password(
        current_user=current_user,
        payload=payload,
        client_ip=client_ip,
    )


@router.post(
    "/logout",
    response_model=MessageResponse,
    status_code=status.HTTP_200_OK,
)
def logout(
    payload: LogoutRequest = LogoutRequest(),
    access_token: str = Depends(get_bearer_token),
    current_user: UserProfile = Depends(get_current_user),
    auth_service: AuthService = Depends(get_auth_service),
    client_ip: str | None = Depends(get_client_ip),
) -> MessageResponse:
    """Sign out current or other active sessions via Supabase Auth."""
    return auth_service.logout(
        current_user=current_user,
        access_token=access_token,
        payload=payload,
        client_ip=client_ip,
    )


@router.get(
    "/me",
    response_model=AuthMeResponse,
    status_code=status.HTTP_200_OK,
)
def get_me(
    current_user: UserProfile = Depends(get_current_user),
) -> AuthMeResponse:
    """Return authenticated user profile and staff context derived from verified JWT."""
    return AuthService.get_me(current_user)
