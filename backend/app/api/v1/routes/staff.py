"""Hospital staff invitation validation/acceptance and self-profile routes."""

from fastapi import APIRouter, Depends, status

from app.api.deps import (
    get_client_ip,
    get_staff_service,
    require_authenticated_staff,
)
from app.models.domain import UserProfile
from app.schemas.hospital import StaffStatusResponse
from app.schemas.staff import (
    HospitalStaffMembershipResponse,
    StaffAcceptInviteResponse,
    StaffInvitationAcceptRequest,
    StaffInvitationValidateRequest,
    StaffInvitationValidationResponse,
    StaffProfileResponse,
)
from app.services.hospital_service import HospitalService
from app.services.staff_service import StaffService

router = APIRouter(prefix="/staff", tags=["staff"])


@router.post(
    "/invitations/validate",
    response_model=StaffInvitationValidationResponse,
    status_code=status.HTTP_200_OK,
)
def validate_invitation(
    payload: StaffInvitationValidateRequest,
    staff_service: StaffService = Depends(get_staff_service),
) -> StaffInvitationValidationResponse:
    """Validate an invitation token and return hospital/role preview."""
    return staff_service.validate_invitation(payload)


@router.post(
    "/invitations/accept",
    response_model=StaffAcceptInviteResponse,
    status_code=status.HTTP_201_CREATED,
)
def accept_invitation(
    payload: StaffInvitationAcceptRequest,
    staff_service: StaffService = Depends(get_staff_service),
    client_ip: str | None = Depends(get_client_ip),
) -> StaffAcceptInviteResponse:
    """Accept a valid one-time staff invitation and register via Supabase Auth."""
    return staff_service.accept_invitation(payload, client_ip=client_ip)


@router.get(
    "/me",
    response_model=StaffProfileResponse,
    status_code=status.HTTP_200_OK,
)
def get_authenticated_staff_profile(
    current_staff: UserProfile = Depends(require_authenticated_staff),
) -> StaffProfileResponse:
    """Get the authenticated staff user's profile and membership."""
    return StaffService.get_own_staff_profile(current_staff)


@router.get(
    "/me/membership",
    response_model=HospitalStaffMembershipResponse,
    status_code=status.HTTP_200_OK,
)
def get_authenticated_staff_membership(
    current_staff: UserProfile = Depends(require_authenticated_staff),
) -> HospitalStaffMembershipResponse:
    """Get the authenticated staff user's hospital membership and approval status."""
    return StaffService.get_own_membership(current_staff)


@router.get(
    "/me/status",
    response_model=StaffStatusResponse,
    status_code=status.HTTP_200_OK,
)
def get_authenticated_staff_status(
    current_staff: UserProfile = Depends(require_authenticated_staff),
) -> StaffStatusResponse:
    """Check authenticated staff approval, account activity, and portal eligibility."""
    return HospitalService.get_staff_status(current_staff)
