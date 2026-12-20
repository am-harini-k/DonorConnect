"""Hospital staff invitation, onboarding, Maker-Checker approval, and RBAC service."""

from datetime import datetime, timedelta, timezone
from uuid import UUID

from app.core.security import generate_invite_token, hash_token
from app.models.domain import HospitalStaffMembership, StaffInvitation, UserProfile
from app.models.enums import (
    HospitalStaffRole,
    InvitationStatus,
    StaffApprovalStatus,
    UserRole,
)
from app.repositories.interfaces import (
    AuthGateway,
    ProfileRepository,
    StaffRepository,
)
from app.schemas.staff import (
    HospitalStaffMembershipResponse,
    StaffAcceptInviteResponse,
    StaffApprovalRequest,
    StaffInvitationAcceptRequest,
    StaffInvitationCreateRequest,
    StaffInvitationCreateResponse,
    StaffInvitationResponse,
    StaffInvitationValidateRequest,
    StaffInvitationValidationResponse,
    StaffListResponse,
    StaffProfileResponse,
    StaffRejectionRequest,
    StaffRoleUpdateRequest,
)
from app.services.auth_service import to_member_response
from app.services.exceptions import (
    ConflictError,
    ForbiddenError,
    NotFoundError,
    ValidationDomainError,
)


def to_invitation_response(inv: StaffInvitation) -> StaffInvitationResponse:
    """Serialize StaffInvitation without exposing token_hash."""
    return StaffInvitationResponse(
        id=inv.id,
        hospital_id=inv.hospital_id,
        hospital_name=inv.hospital_name,
        hospital_slug=inv.hospital_slug,
        email=inv.email,
        full_name=inv.full_name,
        staff_role=inv.staff_role,
        status=inv.status,
        invited_by=inv.invited_by,
        expires_at=inv.expires_at,
        accepted_at=inv.accepted_at,
        created_at=inv.created_at,
    )


def to_staff_membership_response(staff: HospitalStaffMembership) -> HospitalStaffMembershipResponse:
    """Serialize HospitalStaffMembership for authorized staff/admin responses."""
    return HospitalStaffMembershipResponse(
        id=staff.id,
        user_id=staff.user_id,
        hospital_id=staff.hospital_id,
        hospital_name=staff.hospital_name,
        hospital_slug=staff.hospital_slug,
        staff_role=staff.staff_role,
        approval_status=staff.approval_status,
        invited_by=staff.invited_by,
        approved_by=staff.approved_by,
        approved_at=staff.approved_at,
        rejection_reason=staff.rejection_reason,
        created_at=staff.created_at,
        updated_at=staff.updated_at,
        full_name=staff.user_full_name,
        email=staff.user_email,
        phone=staff.user_phone,
        is_active=staff.user_is_active,
    )


class StaffService:
    """Coordinates invitation-only staff onboarding, Maker-Checker approval, and hospital isolation."""

    def __init__(
        self,
        *,
        auth_gateway: AuthGateway,
        profile_repo: ProfileRepository,
        staff_repo: StaffRepository,
    ) -> None:
        self._auth = auth_gateway
        self._profiles = profile_repo
        self._staff = staff_repo

    @staticmethod
    def _resolve_target_hospital_id(
        *,
        actor: UserProfile,
        requested_hospital_id: UUID | None,
    ) -> UUID:
        """Determine authorized hospital_id from actor role; never trust untrusted client hospital_id."""
        if actor.role == UserRole.PLATFORM_ADMIN:
            if requested_hospital_id is None:
                raise ValidationDomainError("Super Admin must specify hospital_id.")
            return requested_hospital_id

        if actor.staff_membership is None:
            raise ForbiddenError("Hospital staff membership is required.")

        own_hospital_id = actor.staff_membership.hospital_id
        if requested_hospital_id is not None and requested_hospital_id != own_hospital_id:
            raise ForbiddenError("You are not authorized to manage another hospital.")
        return own_hospital_id

    @staticmethod
    def _ensure_hospital_scope(*, actor: UserProfile, target_hospital_id: UUID) -> None:
        if actor.role == UserRole.PLATFORM_ADMIN:
            return
        if actor.staff_membership is None or actor.staff_membership.hospital_id != target_hospital_id:
            raise ForbiddenError("Cross-hospital access is forbidden.")

    def create_invitation(
        self,
        *,
        actor: UserProfile,
        payload: StaffInvitationCreateRequest,
        client_ip: str | None = None,
    ) -> StaffInvitationCreateResponse:
        target_hospital_id = self._resolve_target_hospital_id(
            actor=actor,
            requested_hospital_id=payload.hospital_id,
        )

        # Only Super Admin or an approved Hospital Admin can invite
        if actor.role == UserRole.HOSPITAL_ADMIN:
            if (
                actor.staff_membership is None
                or actor.staff_membership.approval_status != StaffApprovalStatus.APPROVED
                or actor.staff_membership.staff_role != HospitalStaffRole.HOSPITAL_ADMIN
            ):
                raise ForbiddenError("Approved Hospital Admin privileges are required.")
        elif actor.role != UserRole.PLATFORM_ADMIN:
            raise ForbiddenError("Insufficient privileges to invite hospital staff.")

        hospital = self._staff.get_hospital_by_id(target_hospital_id)
        if hospital is None or not hospital.is_verified_partner:
            raise NotFoundError("Verified partner hospital was not found.")

        existing_user = self._profiles.get_by_email(payload.email)
        if existing_user is not None:
            raise ConflictError("An account with this email is already registered.")

        existing_invite = self._staff.get_pending_invitation_by_hospital_and_email(
            hospital_id=target_hospital_id,
            email=payload.email,
        )
        if existing_invite is not None:
            now = datetime.now(timezone.utc)
            if existing_invite.expires_at > now:
                raise ConflictError("An active invitation already exists for this email at this hospital.")
            self._staff.mark_invitation_expired(existing_invite.id)

        raw_token, token_hash = generate_invite_token()
        expires_at = datetime.now(timezone.utc) + timedelta(hours=payload.expires_in_hours)

        invitation = self._staff.create_invitation(
            hospital_id=target_hospital_id,
            email=payload.email,
            full_name=payload.full_name,
            staff_role=payload.staff_role,
            token_hash=token_hash,
            invited_by=actor.id,
            expires_at=expires_at,
        )

        self._profiles.write_audit_log(
            actor_user_id=actor.id,
            hospital_id=target_hospital_id,
            action="staff.invitation_created",
            target_type="staff_invitation",
            target_id=str(invitation.id),
            metadata={
                "invited_email": invitation.email,
                "staff_role": invitation.staff_role.value,
                "expires_at": invitation.expires_at.isoformat(),
            },
            ip_address=client_ip,
        )

        return StaffInvitationCreateResponse(
            message="Staff invitation created successfully.",
            invitation=to_invitation_response(invitation),
            invitation_token=raw_token,
        )

    def _get_usable_invitation(self, raw_token: str) -> StaffInvitation:
        token_hash = hash_token(raw_token)
        invitation = self._staff.get_invitation_by_token_hash(token_hash)
        if invitation is None:
            raise NotFoundError("Invitation token is invalid.")

        if invitation.status == InvitationStatus.ACCEPTED:
            raise ConflictError("Invitation has already been accepted.")
        if invitation.status == InvitationStatus.REVOKED:
            raise ConflictError("Invitation has been revoked.")

        now = datetime.now(timezone.utc)
        if invitation.status == InvitationStatus.EXPIRED or invitation.expires_at <= now:
            if invitation.status == InvitationStatus.PENDING:
                self._staff.mark_invitation_expired(invitation.id)
            raise ValidationDomainError("Invitation has expired.", status_code=410)

        return invitation

    def validate_invitation(
        self,
        payload: StaffInvitationValidateRequest,
    ) -> StaffInvitationValidationResponse:
        invitation = self._get_usable_invitation(payload.token)
        return StaffInvitationValidationResponse(
            valid=True,
            hospital_id=invitation.hospital_id,
            hospital_name=invitation.hospital_name,
            email=invitation.email,
            full_name=invitation.full_name,
            staff_role=invitation.staff_role,
            expires_at=invitation.expires_at,
        )

    def accept_invitation(
        self,
        payload: StaffInvitationAcceptRequest,
        *,
        client_ip: str | None = None,
    ) -> StaffAcceptInviteResponse:
        invitation = self._get_usable_invitation(payload.token)

        existing_user = self._profiles.get_by_email(invitation.email)
        if existing_user is not None:
            raise ConflictError("An account with this email already exists.")

        # Always derive role and hospital_id from the validated invitation, never from client input
        assigned_user_role = (
            UserRole.HOSPITAL_ADMIN
            if invitation.staff_role == HospitalStaffRole.HOSPITAL_ADMIN
            else UserRole.HOSPITAL_STAFF
        )

        auth_result = self._auth.sign_up_member(
            email=invitation.email,
            password=payload.password,
            full_name=payload.full_name,
        )

        try:
            profile, membership = self._staff.accept_invitation_and_create_staff(
                invitation_id=invitation.id,
                user_id=auth_result.user_id,
                full_name=payload.full_name,
                email=invitation.email,
                phone=payload.phone,
                email_verified=auth_result.email_verified,
                user_role=assigned_user_role,
                hospital_id=invitation.hospital_id,
                staff_role=invitation.staff_role,
                invited_by=invitation.invited_by,
            )
        except Exception:
            self._auth.delete_auth_user(user_id=auth_result.user_id)
            raise

        self._profiles.write_audit_log(
            actor_user_id=profile.id,
            hospital_id=membership.hospital_id,
            action="staff.invitation_accepted",
            target_type="hospital_staff",
            target_id=str(membership.id),
            metadata={
                "invitation_id": str(invitation.id),
                "staff_role": membership.staff_role.value,
                "approval_status": membership.approval_status.value,
            },
            ip_address=client_ip,
        )

        return StaffAcceptInviteResponse(
            message="Invitation accepted. Your hospital staff membership is pending approval.",
            requires_email_verification=not auth_result.email_verified,
            user=to_member_response(profile),
            membership=to_staff_membership_response(membership),
        )

    @staticmethod
    def get_own_staff_profile(current_user: UserProfile) -> StaffProfileResponse:
        if current_user.staff_membership is None:
            raise ForbiddenError("No hospital staff membership found for this account.")
        return StaffProfileResponse(
            user=to_member_response(current_user),
            membership=to_staff_membership_response(current_user.staff_membership),
        )

    @staticmethod
    def get_own_membership(current_user: UserProfile) -> HospitalStaffMembershipResponse:
        if current_user.staff_membership is None:
            raise ForbiddenError("No hospital staff membership found for this account.")
        return to_staff_membership_response(current_user.staff_membership)

    def list_hospital_staff(
        self,
        *,
        actor: UserProfile,
        requested_hospital_id: UUID | None = None,
        approval_status: StaffApprovalStatus | None = None,
    ) -> StaffListResponse:
        if actor.role == UserRole.PLATFORM_ADMIN:
            target_hospital_id = requested_hospital_id
        else:
            if actor.staff_membership is None:
                raise ForbiddenError("Hospital staff membership is required.")
            own_hospital_id = actor.staff_membership.hospital_id
            if requested_hospital_id is not None and requested_hospital_id != own_hospital_id:
                raise ForbiddenError("Cross-hospital staff listing is forbidden.")
            target_hospital_id = own_hospital_id

        items = self._staff.list_staff(
            hospital_id=target_hospital_id,
            approval_status=approval_status,
        )
        return StaffListResponse(
            hospital_id=target_hospital_id,
            total=len(items),
            items=[to_staff_membership_response(s) for s in items],
        )

    def get_staff_detail(
        self,
        *,
        actor: UserProfile,
        staff_id: UUID,
    ) -> HospitalStaffMembershipResponse:
        target = self._staff.get_staff_by_id(staff_id)
        if target is None:
            raise NotFoundError("Hospital staff member was not found.")
        self._ensure_hospital_scope(actor=actor, target_hospital_id=target.hospital_id)
        return to_staff_membership_response(target)

    def _validate_maker_checker(
        self,
        *,
        actor: UserProfile,
        target: HospitalStaffMembership,
    ) -> None:
        self._ensure_hospital_scope(actor=actor, target_hospital_id=target.hospital_id)

        if target.user_id == actor.id:
            raise ForbiddenError("Maker-checker violation: you cannot approve or reject your own membership.")

        if target.invited_by == actor.id:
            # Allow Super Admin bootstrap ONLY for the very first Hospital Admin of a hospital
            is_initial_admin_bootstrap = (
                actor.role == UserRole.PLATFORM_ADMIN
                and target.staff_role == HospitalStaffRole.HOSPITAL_ADMIN
                and self._staff.count_approved_hospital_admins(target.hospital_id) == 0
            )
            if not is_initial_admin_bootstrap:
                raise ForbiddenError(
                    "Maker-checker violation: the user who invited this staff member cannot approve or reject them."
                )

    def approve_staff(
        self,
        *,
        actor: UserProfile,
        staff_id: UUID,
        payload: StaffApprovalRequest,
        client_ip: str | None = None,
    ) -> HospitalStaffMembershipResponse:
        target = self._staff.get_staff_by_id(staff_id)
        if target is None:
            raise NotFoundError("Hospital staff member was not found.")

        self._validate_maker_checker(actor=actor, target=target)

        if target.approval_status == StaffApprovalStatus.APPROVED:
            raise ConflictError("Staff member is already approved.")
        if target.approval_status not in (
            StaffApprovalStatus.PENDING_APPROVAL,
            StaffApprovalStatus.INVITED,
        ):
            raise ConflictError(
                f"Cannot approve staff member with status '{target.approval_status.value}'."
            )

        approved = self._staff.approve_staff(
            staff_id=staff_id,
            approved_by=actor.id,
            approved_at=datetime.now(timezone.utc),
        )
        if approved is None:
            raise NotFoundError("Hospital staff member was not found.")

        self._profiles.write_audit_log(
            actor_user_id=actor.id,
            hospital_id=approved.hospital_id,
            action="staff.approved",
            target_type="hospital_staff",
            target_id=str(approved.id),
            metadata={
                "staff_user_id": str(approved.user_id),
                "staff_role": approved.staff_role.value,
                "note": payload.note,
            },
            ip_address=client_ip,
        )
        return to_staff_membership_response(approved)

    def reject_staff(
        self,
        *,
        actor: UserProfile,
        staff_id: UUID,
        payload: StaffRejectionRequest,
        client_ip: str | None = None,
    ) -> HospitalStaffMembershipResponse:
        target = self._staff.get_staff_by_id(staff_id)
        if target is None:
            raise NotFoundError("Hospital staff member was not found.")

        self._validate_maker_checker(actor=actor, target=target)

        if target.approval_status == StaffApprovalStatus.REJECTED:
            raise ConflictError("Staff member is already rejected.")
        if target.approval_status not in (
            StaffApprovalStatus.PENDING_APPROVAL,
            StaffApprovalStatus.INVITED,
        ):
            raise ConflictError(
                f"Cannot reject staff member with status '{target.approval_status.value}'."
            )

        rejected = self._staff.reject_staff(staff_id=staff_id, reason=payload.reason)
        if rejected is None:
            raise NotFoundError("Hospital staff member was not found.")

        self._profiles.write_audit_log(
            actor_user_id=actor.id,
            hospital_id=rejected.hospital_id,
            action="staff.rejected",
            target_type="hospital_staff",
            target_id=str(rejected.id),
            metadata={
                "staff_user_id": str(rejected.user_id),
                "reason": payload.reason,
            },
            ip_address=client_ip,
        )
        return to_staff_membership_response(rejected)

    def update_staff_role(
        self,
        *,
        actor: UserProfile,
        staff_id: UUID,
        payload: StaffRoleUpdateRequest,
        client_ip: str | None = None,
    ) -> HospitalStaffMembershipResponse:
        target = self._staff.get_staff_by_id(staff_id)
        if target is None:
            raise NotFoundError("Hospital staff member was not found.")

        self._ensure_hospital_scope(actor=actor, target_hospital_id=target.hospital_id)

        if target.user_id == actor.id:
            raise ForbiddenError("You cannot modify your own staff role.")
        if target.approval_status != StaffApprovalStatus.APPROVED:
            raise ConflictError("Only approved staff members can have their role updated.")

        previous_role = target.staff_role.value
        new_user_role = (
            UserRole.HOSPITAL_ADMIN
            if payload.staff_role == HospitalStaffRole.HOSPITAL_ADMIN
            else UserRole.HOSPITAL_STAFF
        )
        updated = self._staff.update_staff_role(
            staff_id=staff_id,
            new_staff_role=payload.staff_role,
            new_user_role=new_user_role,
        )
        if updated is None:
            raise NotFoundError("Hospital staff member was not found.")

        self._profiles.write_audit_log(
            actor_user_id=actor.id,
            hospital_id=updated.hospital_id,
            action="staff.role_updated",
            target_type="hospital_staff",
            target_id=str(updated.id),
            metadata={
                "staff_user_id": str(updated.user_id),
                "previous_role": previous_role,
                "new_role": updated.staff_role.value,
            },
            ip_address=client_ip,
        )
        return to_staff_membership_response(updated)
