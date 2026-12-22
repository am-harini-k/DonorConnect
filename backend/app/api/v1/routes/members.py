"""Member self-service profile, availability, and security settings routes."""

from uuid import UUID

from fastapi import APIRouter, Depends, status

from app.api.deps import get_client_ip, get_current_user, get_member_service
from app.models.domain import UserProfile
from app.schemas.member import (
    MemberAvailabilityUpdateRequest,
    MemberProfileResponse,
    MemberProfileUpdateRequest,
    MemberSecurityUpdateRequest,
)
from app.services.member_service import MemberService

router = APIRouter(prefix="/members", tags=["members"])


@router.get(
    "/me",
    response_model=MemberProfileResponse,
    status_code=status.HTTP_200_OK,
)
def get_my_profile(
    current_user: UserProfile = Depends(get_current_user),
) -> MemberProfileResponse:
    """Fetch the authenticated member's own profile."""
    return MemberService.get_own_profile(current_user)


@router.patch(
    "/me",
    response_model=MemberProfileResponse,
    status_code=status.HTTP_200_OK,
)
def update_my_profile(
    payload: MemberProfileUpdateRequest,
    current_user: UserProfile = Depends(get_current_user),
    member_service: MemberService = Depends(get_member_service),
    client_ip: str | None = Depends(get_client_ip),
) -> MemberProfileResponse:
    """Update the authenticated member's personal details and general area/coordinates."""
    return member_service.update_own_profile(
        current_user=current_user,
        payload=payload,
        client_ip=client_ip,
    )


@router.patch(
    "/me/availability",
    response_model=MemberProfileResponse,
    status_code=status.HTTP_200_OK,
)
def update_my_availability(
    payload: MemberAvailabilityUpdateRequest,
    current_user: UserProfile = Depends(get_current_user),
    member_service: MemberService = Depends(get_member_service),
    client_ip: str | None = Depends(get_client_ip),
) -> MemberProfileResponse:
    """Update the authenticated member's blood group, donor availability, and alert preferences."""
    return member_service.update_own_availability(
        current_user=current_user,
        payload=payload,
        client_ip=client_ip,
    )


@router.patch(
    "/me/security",
    response_model=MemberProfileResponse,
    status_code=status.HTTP_200_OK,
)
def update_my_security_settings(
    payload: MemberSecurityUpdateRequest,
    current_user: UserProfile = Depends(get_current_user),
    member_service: MemberService = Depends(get_member_service),
    client_ip: str | None = Depends(get_client_ip),
) -> MemberProfileResponse:
    """Update the authenticated member's account security preferences."""
    return member_service.update_own_security(
        current_user=current_user,
        payload=payload,
        client_ip=client_ip,
    )


@router.get(
    "/{member_id}",
    response_model=MemberProfileResponse,
    status_code=status.HTTP_200_OK,
)
def get_member_profile_by_id(
    member_id: UUID,
    current_user: UserProfile = Depends(get_current_user),
) -> MemberProfileResponse:
    """Self-only member lookup; strictly rejects cross-user access attempts (403)."""
    return MemberService.get_member_by_id(
        current_user=current_user,
        requested_member_id=member_id,
    )
