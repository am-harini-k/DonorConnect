"""Hospital-scoped staff management, invitation creation, and Maker-Checker approval routes."""

from uuid import UUID

from fastapi import APIRouter, Depends, Query, status

from app.api.deps import (
    get_client_ip,
    get_staff_service,
    require_approved_staff_or_super_admin,
    require_hospital_admin_or_super_admin,
)
from app.models.domain import UserProfile
from app.models.enums import StaffApprovalStatus
from app.schemas.staff import (
    HospitalStaffMembershipResponse,
    StaffApprovalRequest,
    StaffInvitationCreateRequest,
    StaffInvitationCreateResponse,
    StaffListResponse,
    StaffRejectionRequest,
    StaffRoleUpdateRequest,
)
from app.services.staff_service import StaffService

router = APIRouter(prefix="/hospital/staff", tags=["hospital-staff"])


@router.post(
    "/invitations",
    response_model=StaffInvitationCreateResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_staff_invitation(
    payload: StaffInvitationCreateRequest,
    actor: UserProfile = Depends(require_hospital_admin_or_super_admin),
    staff_service: StaffService = Depends(get_staff_service),
    client_ip: str | None = Depends(get_client_ip),
) -> StaffInvitationCreateResponse:
    """Invite hospital staff (Hospital Admin for own hospital; Super Admin for any hospital)."""
    return staff_service.create_invitation(
        actor=actor,
        payload=payload,
        client_ip=client_ip,
    )


@router.get(
    "",
    response_model=StaffListResponse,
    status_code=status.HTTP_200_OK,
)
def list_hospital_staff(
    hospital_id: UUID | None = Query(default=None),
    approval_status: StaffApprovalStatus | None = Query(default=None),
    actor: UserProfile = Depends(require_approved_staff_or_super_admin),
    staff_service: StaffService = Depends(get_staff_service),
) -> StaffListResponse:
    """List hospital staff within authorized hospital scope."""
    return staff_service.list_hospital_staff(
        actor=actor,
        requested_hospital_id=hospital_id,
        approval_status=approval_status,
    )


@router.get(
    "/{staff_id}",
    response_model=HospitalStaffMembershipResponse,
    status_code=status.HTTP_200_OK,
)
def get_hospital_staff_detail(
    staff_id: UUID,
    actor: UserProfile = Depends(require_approved_staff_or_super_admin),
    staff_service: StaffService = Depends(get_staff_service),
) -> HospitalStaffMembershipResponse:
    """Get a single staff member's details within authorized hospital scope."""
    return staff_service.get_staff_detail(actor=actor, staff_id=staff_id)


@router.post(
    "/{staff_id}/approve",
    response_model=HospitalStaffMembershipResponse,
    status_code=status.HTTP_200_OK,
)
def approve_hospital_staff(
    staff_id: UUID,
    payload: StaffApprovalRequest = StaffApprovalRequest(),
    actor: UserProfile = Depends(require_hospital_admin_or_super_admin),
    staff_service: StaffService = Depends(get_staff_service),
    client_ip: str | None = Depends(get_client_ip),
) -> HospitalStaffMembershipResponse:
    """Approve an eligible pending staff member enforcing Maker-Checker rules."""
    return staff_service.approve_staff(
        actor=actor,
        staff_id=staff_id,
        payload=payload,
        client_ip=client_ip,
    )


@router.post(
    "/{staff_id}/reject",
    response_model=HospitalStaffMembershipResponse,
    status_code=status.HTTP_200_OK,
)
def reject_hospital_staff(
    staff_id: UUID,
    payload: StaffRejectionRequest,
    actor: UserProfile = Depends(require_hospital_admin_or_super_admin),
    staff_service: StaffService = Depends(get_staff_service),
    client_ip: str | None = Depends(get_client_ip),
) -> HospitalStaffMembershipResponse:
    """Reject a pending hospital staff member with a required reason."""
    return staff_service.reject_staff(
        actor=actor,
        staff_id=staff_id,
        payload=payload,
        client_ip=client_ip,
    )


@router.patch(
    "/{staff_id}/role",
    response_model=HospitalStaffMembershipResponse,
    status_code=status.HTTP_200_OK,
)
def update_hospital_staff_role(
    staff_id: UUID,
    payload: StaffRoleUpdateRequest,
    actor: UserProfile = Depends(require_hospital_admin_or_super_admin),
    staff_service: StaffService = Depends(get_staff_service),
    client_ip: str | None = Depends(get_client_ip),
) -> HospitalStaffMembershipResponse:
    """Update an approved staff member's role within authorized hospital scope."""
    return staff_service.update_staff_role(
        actor=actor,
        staff_id=staff_id,
        payload=payload,
        client_ip=client_ip,
    )
