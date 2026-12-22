"""Protected hospital details, staff status, dashboard summary, and audit log service."""

from uuid import UUID

from app.models.domain import AuditLogEntry, Hospital, UserProfile
from app.models.enums import HospitalStaffRole, StaffApprovalStatus, UserRole
from app.repositories.interfaces import StaffRepository
from app.schemas.hospital import (
    ApprovedHospitalStaffProfileResponse,
    HospitalAuditLogItem,
    HospitalAuditLogListResponse,
    HospitalDashboardResponse,
    HospitalDetailResponse,
    HospitalDirectoryResponse,
    HospitalInvitationCounts,
    HospitalStaffCounts,
    StaffStatusResponse,
)
from app.services.auth_service import to_member_response
from app.services.exceptions import (
    ForbiddenError,
    NotFoundError,
    ValidationDomainError,
)
from app.services.staff_service import to_staff_membership_response


def to_hospital_response(hospital: Hospital) -> HospitalDetailResponse:
    """Serialize Hospital domain object."""
    return HospitalDetailResponse(
        id=hospital.id,
        slug=hospital.slug,
        name=hospital.name,
        address=hospital.address,
        area=hospital.area,
        default_gate=hospital.default_gate,
        latitude=hospital.latitude,
        longitude=hospital.longitude,
        default_search_radius_km=hospital.default_search_radius_km,
        is_verified_partner=hospital.is_verified_partner,
        created_at=hospital.created_at,
        updated_at=hospital.updated_at,
    )


def to_audit_item(entry: AuditLogEntry) -> HospitalAuditLogItem:
    """Serialize sanitized AuditLogEntry."""
    return HospitalAuditLogItem(
        id=entry.id,
        actor_user_id=entry.actor_user_id,
        action=entry.action,
        target_type=entry.target_type,
        target_id=entry.target_id,
        metadata=entry.metadata,
        created_at=entry.created_at,
    )


class HospitalService:
    """Enforces hospital-level isolation and approval checks for protected hospital APIs."""

    def __init__(self, *, staff_repo: StaffRepository) -> None:
        self._staff = staff_repo

    @staticmethod
    def _resolve_hospital_id(
        *,
        actor: UserProfile,
        requested_hospital_id: UUID | None,
    ) -> UUID:
        """Resolve authorized hospital_id strictly from JWT-backed actor profile."""
        if actor.role == UserRole.PLATFORM_ADMIN:
            if requested_hospital_id is None:
                raise ValidationDomainError("Super Admin must specify hospital_id.")
            return requested_hospital_id

        if (
            actor.staff_membership is None
            or actor.staff_membership.approval_status != StaffApprovalStatus.APPROVED
        ):
            raise ForbiddenError("Approved hospital staff membership is required.")

        own_hospital_id = actor.staff_membership.hospital_id
        if requested_hospital_id is not None and requested_hospital_id != own_hospital_id:
            raise ForbiddenError("Cross-hospital access is forbidden.")
        return own_hospital_id

    @staticmethod
    def get_staff_status(current_user: UserProfile) -> StaffStatusResponse:
        """Return authenticated staff member's approval and portal eligibility status."""
        if (
            current_user.role not in (UserRole.HOSPITAL_STAFF, UserRole.HOSPITAL_ADMIN)
            or current_user.staff_membership is None
        ):
            raise ForbiddenError("Hospital staff membership is required.")

        sm = current_user.staff_membership
        can_access = (
            current_user.is_active
            and sm.approval_status == StaffApprovalStatus.APPROVED
        )
        return StaffStatusResponse(
            user_id=current_user.id,
            role=current_user.role,
            is_active=current_user.is_active,
            email_verified=current_user.email_verified,
            hospital_id=sm.hospital_id,
            hospital_name=sm.hospital_name,
            hospital_slug=sm.hospital_slug,
            staff_role=sm.staff_role,
            approval_status=sm.approval_status,
            approved_at=sm.approved_at,
            rejection_reason=sm.rejection_reason,
            can_access_hospital_portal=can_access,
        )

    def get_approved_staff_profile(
        self,
        *,
        current_staff: UserProfile,
    ) -> ApprovedHospitalStaffProfileResponse:
        """Return approved hospital staff profile together with associated hospital details."""
        if (
            current_staff.staff_membership is None
            or current_staff.staff_membership.approval_status != StaffApprovalStatus.APPROVED
        ):
            raise ForbiddenError("Approved hospital staff membership is required.")

        hospital = self._staff.get_hospital_by_id(current_staff.staff_membership.hospital_id)
        if hospital is None or not hospital.is_verified_partner:
            raise NotFoundError("Associated hospital was not found.")

        return ApprovedHospitalStaffProfileResponse(
            user=to_member_response(current_staff),
            membership=to_staff_membership_response(current_staff.staff_membership),
            hospital=to_hospital_response(hospital),
        )

    def get_hospital_details(
        self,
        *,
        actor: UserProfile,
        requested_hospital_id: UUID | None = None,
    ) -> HospitalDetailResponse:
        """Return verified hospital details strictly within authorized hospital scope."""
        target_hospital_id = self._resolve_hospital_id(
            actor=actor,
            requested_hospital_id=requested_hospital_id,
        )
        hospital = self._staff.get_hospital_by_id(target_hospital_id)
        if hospital is None or not hospital.is_verified_partner:
            raise NotFoundError("Verified partner hospital was not found.")
        return to_hospital_response(hospital)

    def list_partner_hospitals(self) -> HospitalDirectoryResponse:
        """Return verified partner hospital directory for authorized staff or Super Admin."""
        hospitals = self._staff.list_verified_hospitals()
        return HospitalDirectoryResponse(
            total=len(hospitals),
            items=[to_hospital_response(h) for h in hospitals],
        )

    def get_dashboard_summary(
        self,
        *,
        actor: UserProfile,
        requested_hospital_id: UUID | None = None,
    ) -> HospitalDashboardResponse:
        """Aggregate hospital dashboard counts from existing Phase 1 database tables."""
        target_hospital_id = self._resolve_hospital_id(
            actor=actor,
            requested_hospital_id=requested_hospital_id,
        )
        hospital = self._staff.get_hospital_by_id(target_hospital_id)
        if hospital is None or not hospital.is_verified_partner:
            raise NotFoundError("Verified partner hospital was not found.")

        staff_list = self._staff.list_staff(hospital_id=target_hospital_id)
        counts = HospitalStaffCounts(
            total_staff=len(staff_list),
            approved_staff=sum(
                1 for s in staff_list if s.approval_status == StaffApprovalStatus.APPROVED
            ),
            pending_approval_staff=sum(
                1 for s in staff_list if s.approval_status == StaffApprovalStatus.PENDING_APPROVAL
            ),
            invited_staff=sum(
                1 for s in staff_list if s.approval_status == StaffApprovalStatus.INVITED
            ),
            rejected_staff=sum(
                1 for s in staff_list if s.approval_status == StaffApprovalStatus.REJECTED
            ),
            suspended_staff=sum(
                1 for s in staff_list if s.approval_status == StaffApprovalStatus.SUSPENDED
            ),
        )
        pending_invites = self._staff.count_pending_invitations(target_hospital_id)

        # Match Phase 1 RLS policy: only approved Hospital Admin or Platform Admin sees audit logs
        is_admin_viewer = actor.role == UserRole.PLATFORM_ADMIN or (
            actor.role == UserRole.HOSPITAL_ADMIN
            and actor.staff_membership is not None
            and actor.staff_membership.staff_role == HospitalStaffRole.HOSPITAL_ADMIN
            and actor.staff_membership.approval_status == StaffApprovalStatus.APPROVED
        )
        recent_audit = (
            [
                to_audit_item(entry)
                for entry in self._staff.list_hospital_audit_logs(
                    hospital_id=target_hospital_id,
                    limit=10,
                )
            ]
            if is_admin_viewer
            else []
        )

        return HospitalDashboardResponse(
            hospital=to_hospital_response(hospital),
            current_staff=(
                to_staff_membership_response(actor.staff_membership)
                if actor.staff_membership is not None
                else None
            ),
            staff_counts=counts,
            invitation_counts=HospitalInvitationCounts(pending_invitations=pending_invites),
            recent_audit_events=recent_audit,
        )

    def list_audit_logs(
        self,
        *,
        actor: UserProfile,
        requested_hospital_id: UUID | None = None,
        limit: int = 20,
    ) -> HospitalAuditLogListResponse:
        """Return hospital-isolated audit events for approved Hospital Admins or Super Admin."""
        target_hospital_id = self._resolve_hospital_id(
            actor=actor,
            requested_hospital_id=requested_hospital_id,
        )
        hospital = self._staff.get_hospital_by_id(target_hospital_id)
        if hospital is None or not hospital.is_verified_partner:
            raise NotFoundError("Verified partner hospital was not found.")

        entries = self._staff.list_hospital_audit_logs(
            hospital_id=target_hospital_id,
            limit=limit,
        )
        items = [to_audit_item(e) for e in entries]
        return HospitalAuditLogListResponse(
            hospital_id=target_hospital_id,
            total=len(items),
            items=items,
        )
