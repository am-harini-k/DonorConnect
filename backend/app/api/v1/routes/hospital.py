"""Protected hospital portal routes enforcing approval status, RBAC, and hospital isolation."""

from uuid import UUID

from fastapi import APIRouter, Depends, Query, status

from app.api.deps import (
    get_hospital_service,
    require_approved_staff,
    require_approved_staff_or_super_admin,
    require_hospital_admin_or_super_admin,
)
from app.models.domain import UserProfile
from app.schemas.hospital import (
    ApprovedHospitalStaffProfileResponse,
    HospitalAuditLogListResponse,
    HospitalDashboardResponse,
    HospitalDetailResponse,
    HospitalDirectoryResponse,
)
from app.services.hospital_service import HospitalService

router = APIRouter(prefix="/hospital", tags=["hospital"])


@router.get(
    "/me",
    response_model=ApprovedHospitalStaffProfileResponse,
    status_code=status.HTTP_200_OK,
)
def get_approved_hospital_staff_profile(
    current_staff: UserProfile = Depends(require_approved_staff),
    hospital_service: HospitalService = Depends(get_hospital_service),
) -> ApprovedHospitalStaffProfileResponse:
    """Get authenticated, approved hospital staff profile and associated hospital details."""
    return hospital_service.get_approved_staff_profile(current_staff=current_staff)


@router.get(
    "/details",
    response_model=HospitalDetailResponse,
    status_code=status.HTTP_200_OK,
)
def get_hospital_details(
    hospital_id: UUID | None = Query(default=None),
    actor: UserProfile = Depends(require_approved_staff_or_super_admin),
    hospital_service: HospitalService = Depends(get_hospital_service),
) -> HospitalDetailResponse:
    """Get associated hospital details within authorized hospital scope."""
    return hospital_service.get_hospital_details(
        actor=actor,
        requested_hospital_id=hospital_id,
    )


@router.get(
    "/directory",
    response_model=HospitalDirectoryResponse,
    status_code=status.HTTP_200_OK,
)
def list_partner_hospitals(
    actor: UserProfile = Depends(require_approved_staff_or_super_admin),
    hospital_service: HospitalService = Depends(get_hospital_service),
) -> HospitalDirectoryResponse:
    """List verified partner hospitals (for authorized hospital staff or Super Admin)."""
    return hospital_service.list_partner_hospitals()


@router.get(
    "/dashboard",
    response_model=HospitalDashboardResponse,
    status_code=status.HTTP_200_OK,
)
def get_hospital_dashboard(
    hospital_id: UUID | None = Query(default=None),
    actor: UserProfile = Depends(require_approved_staff_or_super_admin),
    hospital_service: HospitalService = Depends(get_hospital_service),
) -> HospitalDashboardResponse:
    """Return protected hospital dashboard summary backed by Phase 1 database tables."""
    return hospital_service.get_dashboard_summary(
        actor=actor,
        requested_hospital_id=hospital_id,
    )


@router.get(
    "/audit-logs",
    response_model=HospitalAuditLogListResponse,
    status_code=status.HTTP_200_OK,
)
def get_hospital_audit_logs(
    hospital_id: UUID | None = Query(default=None),
    limit: int = Query(default=20, ge=1, le=100),
    actor: UserProfile = Depends(require_hospital_admin_or_super_admin),
    hospital_service: HospitalService = Depends(get_hospital_service),
) -> HospitalAuditLogListResponse:
    """Return hospital-scoped audit log entries for approved Hospital Admins or Super Admin."""
    return hospital_service.list_audit_logs(
        actor=actor,
        requested_hospital_id=hospital_id,
        limit=limit,
    )
