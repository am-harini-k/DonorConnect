"""Member self-service profile, availability, and security settings business logic."""

from uuid import UUID

from app.models.domain import UserProfile
from app.repositories.interfaces import ProfileRepository
from app.schemas.member import (
    MemberAvailabilityUpdateRequest,
    MemberProfileResponse,
    MemberProfileUpdateRequest,
    MemberSecurityUpdateRequest,
)
from app.services.auth_service import to_member_response
from app.services.exceptions import ForbiddenError, NotFoundError


class MemberService:
    """Enforces self-only access for member profile and availability management."""

    def __init__(self, *, profile_repo: ProfileRepository) -> None:
        self._profiles = profile_repo

    @staticmethod
    def get_own_profile(current_user: UserProfile) -> MemberProfileResponse:
        return to_member_response(current_user)

    @staticmethod
    def get_member_by_id(
        *,
        current_user: UserProfile,
        requested_member_id: UUID,
    ) -> MemberProfileResponse:
        if requested_member_id != current_user.id:
            raise ForbiddenError("You can only access your own member profile.")
        return to_member_response(current_user)

    def update_own_profile(
        self,
        *,
        current_user: UserProfile,
        payload: MemberProfileUpdateRequest,
        client_ip: str | None = None,
    ) -> MemberProfileResponse:
        updated = self._profiles.update_member_profile(
            user_id=current_user.id,
            full_name=payload.full_name,
            phone=payload.phone,
            area_name=payload.area_name,
            latitude=payload.latitude,
            longitude=payload.longitude,
            alert_radius_km=payload.alert_radius_km,
        )
        if updated is None:
            raise NotFoundError("Member profile was not found.")

        self._profiles.write_audit_log(
            actor_user_id=current_user.id,
            hospital_id=None,
            action="member.profile_updated",
            target_type="user_profile",
            target_id=str(current_user.id),
            ip_address=client_ip,
        )
        return to_member_response(updated)

    def update_own_availability(
        self,
        *,
        current_user: UserProfile,
        payload: MemberAvailabilityUpdateRequest,
        client_ip: str | None = None,
    ) -> MemberProfileResponse:
        blood_group_provided = "blood_group" in payload.model_fields_set
        updated = self._profiles.update_member_availability(
            user_id=current_user.id,
            blood_group=payload.blood_group,
            blood_group_provided=blood_group_provided,
            available_to_donate=payload.available_to_donate,
            alerts_enabled=payload.alerts_enabled,
            alert_radius_km=payload.alert_radius_km,
        )
        if updated is None:
            raise NotFoundError("Member profile was not found.")

        self._profiles.write_audit_log(
            actor_user_id=current_user.id,
            hospital_id=None,
            action="member.availability_updated",
            target_type="user_profile",
            target_id=str(current_user.id),
            metadata={
                "available_to_donate": updated.available_to_donate,
                "alert_radius_km": updated.alert_radius_km,
            },
            ip_address=client_ip,
        )
        return to_member_response(updated)

    def update_own_security(
        self,
        *,
        current_user: UserProfile,
        payload: MemberSecurityUpdateRequest,
        client_ip: str | None = None,
    ) -> MemberProfileResponse:
        updated = self._profiles.update_member_security(
            user_id=current_user.id,
            sign_in_alerts=payload.sign_in_alerts,
            two_step_method=payload.two_step_method,
        )
        if updated is None:
            raise NotFoundError("Member profile was not found.")

        self._profiles.write_audit_log(
            actor_user_id=current_user.id,
            hospital_id=None,
            action="member.security_updated",
            target_type="user_profile",
            target_id=str(current_user.id),
            ip_address=client_ip,
        )
        return to_member_response(updated)
