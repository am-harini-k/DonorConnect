"""FastAPI dependency providers for JWT authentication, RBAC, repositories, and services."""

from typing import Any
from uuid import UUID

from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.core.config import Settings, get_settings
from app.core.security import JWTVerificationError, is_recovery_jwt, verify_supabase_jwt
from app.models.domain import UserProfile
from app.models.enums import HospitalStaffRole, StaffApprovalStatus, UserRole
from app.repositories.interfaces import AuthGateway, ProfileRepository, StaffRepository
from app.repositories.staff_repo import PostgresStaffRepository
from app.repositories.supabase_repo import PostgresProfileRepository, SupabaseAuthGateway
from app.services.auth_service import AuthService
from app.services.hospital_service import HospitalService
from app.services.member_service import MemberService
from app.services.staff_service import StaffService

bearer_scheme = HTTPBearer(auto_error=False)


def get_auth_gateway(settings: Settings = Depends(get_settings)) -> AuthGateway:
    """Return Supabase Auth gateway instance."""
    return SupabaseAuthGateway(settings)


def get_profile_repo(settings: Settings = Depends(get_settings)) -> ProfileRepository:
    """Return PostgreSQL profile repository instance."""
    return PostgresProfileRepository(settings)


def get_staff_repo(settings: Settings = Depends(get_settings)) -> StaffRepository:
    """Return PostgreSQL hospital staff repository instance."""
    return PostgresStaffRepository(settings)


def get_auth_service(
    settings: Settings = Depends(get_settings),
    auth_gateway: AuthGateway = Depends(get_auth_gateway),
    profile_repo: ProfileRepository = Depends(get_profile_repo),
) -> AuthService:
    """Construct AuthService for the current request."""
    return AuthService(
        settings=settings,
        auth_gateway=auth_gateway,
        profile_repo=profile_repo,
    )


def get_member_service(
    profile_repo: ProfileRepository = Depends(get_profile_repo),
) -> MemberService:
    """Construct MemberService for the current request."""
    return MemberService(profile_repo=profile_repo)


def get_staff_service(
    auth_gateway: AuthGateway = Depends(get_auth_gateway),
    profile_repo: ProfileRepository = Depends(get_profile_repo),
    staff_repo: StaffRepository = Depends(get_staff_repo),
) -> StaffService:
    """Construct StaffService for the current request."""
    return StaffService(
        auth_gateway=auth_gateway,
        profile_repo=profile_repo,
        staff_repo=staff_repo,
    )


def get_hospital_service(
    staff_repo: StaffRepository = Depends(get_staff_repo),
) -> HospitalService:
    """Construct HospitalService for the current request."""
    return HospitalService(staff_repo=staff_repo)


def get_bearer_token(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> str:
    """Extract and require a Bearer JWT from the Authorization header."""
    if credentials is None or credentials.scheme.lower() != "bearer" or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication credentials were not provided.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return credentials.credentials


def get_current_claims(
    token: str = Depends(get_bearer_token),
    settings: Settings = Depends(get_settings),
) -> dict[str, Any]:
    """Verify the Bearer JWT via Supabase JWKS / configured JWT settings."""
    try:
        claims = verify_supabase_jwt(token, settings)
    except JWTVerificationError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=str(exc),
            headers={"WWW-Authenticate": "Bearer"},
        ) from exc

    if is_recovery_jwt(claims):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Password recovery tokens cannot be used for general API access.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return claims


def get_current_user(
    claims: dict[str, Any] = Depends(get_current_claims),
    profile_repo: ProfileRepository = Depends(get_profile_repo),
) -> UserProfile:
    """Resolve authenticated user profile strictly from verified JWT 'sub' claim."""
    try:
        user_id = UUID(str(claims["sub"]))
    except (KeyError, ValueError) as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token subject claim.",
            headers={"WWW-Authenticate": "Bearer"},
        ) from exc

    profile = profile_repo.get_by_id(user_id)
    if profile is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authenticated user profile was not found.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    if not profile.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This account has been deactivated.",
        )
    return profile


def require_authenticated_staff(
    current_user: UserProfile = Depends(get_current_user),
) -> UserProfile:
    """Require an authenticated active user with a hospital_staff membership."""
    if (
        current_user.role not in (UserRole.HOSPITAL_STAFF, UserRole.HOSPITAL_ADMIN)
        or current_user.staff_membership is None
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Hospital staff membership is required.",
        )
    return current_user


def require_approved_staff(
    current_user: UserProfile = Depends(require_authenticated_staff),
) -> UserProfile:
    """Require an authenticated hospital staff user whose approval_status is 'approved'."""
    assert current_user.staff_membership is not None
    if current_user.staff_membership.approval_status != StaffApprovalStatus.APPROVED:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Hospital staff access denied (status: {current_user.staff_membership.approval_status.value}).",
        )
    return current_user


def require_hospital_admin(
    current_user: UserProfile = Depends(require_approved_staff),
) -> UserProfile:
    """Require an approved Hospital Admin."""
    assert current_user.staff_membership is not None
    if (
        current_user.role != UserRole.HOSPITAL_ADMIN
        or current_user.staff_membership.staff_role != HospitalStaffRole.HOSPITAL_ADMIN
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Approved Hospital Admin privileges are required.",
        )
    return current_user


def require_super_admin(
    current_user: UserProfile = Depends(get_current_user),
) -> UserProfile:
    """Require a Super Admin (platform_admin)."""
    if current_user.role != UserRole.PLATFORM_ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Super Admin privileges are required.",
        )
    return current_user


def require_approved_staff_or_super_admin(
    current_user: UserProfile = Depends(get_current_user),
) -> UserProfile:
    """Allow approved hospital staff (scoped to own hospital) or Super Admin."""
    if current_user.role == UserRole.PLATFORM_ADMIN:
        return current_user
    staff_user = require_authenticated_staff(current_user)
    return require_approved_staff(staff_user)


def require_hospital_admin_or_super_admin(
    current_user: UserProfile = Depends(get_current_user),
) -> UserProfile:
    """Allow approved Hospital Admin (scoped to own hospital) or Super Admin."""
    if current_user.role == UserRole.PLATFORM_ADMIN:
        return current_user
    staff_user = require_authenticated_staff(current_user)
    approved_staff = require_approved_staff(staff_user)
    return require_hospital_admin(approved_staff)


def get_client_ip(request: Request) -> str | None:
    """Extract client IP address for audit logging."""
    return request.client.host if request.client else None
