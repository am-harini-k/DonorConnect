"""Phase 3 tests: hospital staff invitations, onboarding, Maker-Checker approval, RBAC, and audit logs."""

from datetime import datetime, timedelta, timezone
from types import SimpleNamespace
from uuid import UUID, uuid4

import pytest
from cryptography.hazmat.primitives.asymmetric import rsa
from fastapi.testclient import TestClient

from app.api.deps import get_auth_gateway, get_profile_repo, get_staff_repo
from app.core.config import Settings
from app.core.security import get_jwk_client
from app.main import create_app
from app.models.domain import (
    AuditLogEntry,
    Hospital,
    HospitalStaffMembership,
    StaffInvitation,
    UserProfile,
)
from app.models.enums import (
    HospitalStaffRole,
    InvitationStatus,
    StaffApprovalStatus,
    UserRole,
)
from app.services.exceptions import ConflictError
from tests.test_phase2_member_auth import FakeAuthGateway, FakeProfileRepository


class FakeStaffRepository:
    """In-memory StaffRepository simulating hospitals, staff_invitations, and hospital_staff."""

    def __init__(self, profile_repo: FakeProfileRepository) -> None:
        self._profiles = profile_repo
        self.hospitals: dict[UUID, Hospital] = {}
        self.invitations: dict[UUID, StaffInvitation] = {}
        self.staff: dict[UUID, HospitalStaffMembership] = {}

    def seed_hospital(self, *, slug: str, name: str, area: str = "Puducherry") -> Hospital:
        hosp = Hospital(
            id=uuid4(),
            slug=slug,
            name=name,
            address=f"{name} Road, {area}",
            area=area,
            default_gate="Main Gate",
            latitude=11.9338,
            longitude=79.8336,
            default_search_radius_km=5,
            is_verified_partner=True,
            created_at=datetime.now(timezone.utc),
            updated_at=datetime.now(timezone.utc),
        )
        self.hospitals[hosp.id] = hosp
        return hosp

    def get_hospital_by_id(self, hospital_id: UUID) -> Hospital | None:
        return self.hospitals.get(hospital_id)

    def get_pending_invitation_by_hospital_and_email(
        self, *, hospital_id: UUID, email: str
    ) -> StaffInvitation | None:
        lowered = email.lower()
        for inv in self.invitations.values():
            if (
                inv.hospital_id == hospital_id
                and inv.email.lower() == lowered
                and inv.status == InvitationStatus.PENDING
            ):
                return inv
        return None

    def get_invitation_by_token_hash(self, token_hash: str) -> StaffInvitation | None:
        for inv in self.invitations.values():
            if inv.token_hash == token_hash:
                return inv
        return None

    def create_invitation(
        self,
        *,
        hospital_id: UUID,
        email: str,
        full_name: str,
        staff_role: HospitalStaffRole,
        token_hash: str,
        invited_by: UUID,
        expires_at: datetime,
    ) -> StaffInvitation:
        if self.get_pending_invitation_by_hospital_and_email(hospital_id=hospital_id, email=email):
            raise ConflictError("An active pending invitation already exists for this email at this hospital.")
        hosp = self.hospitals[hospital_id]
        inv = StaffInvitation(
            id=uuid4(),
            hospital_id=hospital_id,
            email=email.lower(),
            full_name=full_name,
            staff_role=staff_role,
            token_hash=token_hash,
            status=InvitationStatus.PENDING,
            invited_by=invited_by,
            expires_at=expires_at,
            created_at=datetime.now(timezone.utc),
            hospital_name=hosp.name,
            hospital_slug=hosp.slug,
        )
        self.invitations[inv.id] = inv
        return inv

    def mark_invitation_expired(self, invitation_id: UUID) -> None:
        inv = self.invitations.get(invitation_id)
        if inv and inv.status == InvitationStatus.PENDING:
            inv.status = InvitationStatus.EXPIRED

    def accept_invitation_and_create_staff(
        self,
        *,
        invitation_id: UUID,
        user_id: UUID,
        full_name: str,
        email: str,
        phone: str | None,
        email_verified: bool,
        user_role: UserRole,
        hospital_id: UUID,
        staff_role: HospitalStaffRole,
        invited_by: UUID | None,
    ) -> tuple[UserProfile, HospitalStaffMembership]:
        inv = self.invitations.get(invitation_id)
        now = datetime.now(timezone.utc)
        if inv is None or inv.status != InvitationStatus.PENDING or inv.expires_at <= now:
            raise ConflictError("Invitation has already been used, revoked, or expired.")

        inv.status = InvitationStatus.ACCEPTED
        inv.accepted_at = now

        hosp = self.hospitals[hospital_id]
        membership = HospitalStaffMembership(
            id=uuid4(),
            user_id=user_id,
            hospital_id=hospital_id,
            hospital_name=hosp.name,
            hospital_slug=hosp.slug,
            staff_role=staff_role,
            approval_status=StaffApprovalStatus.PENDING_APPROVAL,
            invited_by=invited_by,
            created_at=now,
            updated_at=now,
            user_full_name=full_name,
            user_email=email.lower(),
            user_phone=phone,
            user_is_active=True,
        )
        profile = UserProfile(
            id=user_id,
            full_name=full_name,
            email=email.lower(),
            phone=phone,
            email_verified=email_verified,
            role=user_role,
            created_at=now,
            updated_at=now,
            staff_membership=membership,
        )
        self._profiles.profiles[user_id] = profile
        self.staff[membership.id] = membership
        return profile, membership

    def _hydrate(self, m: HospitalStaffMembership) -> HospitalStaffMembership:
        profile = self._profiles.profiles.get(m.user_id)
        if profile is not None:
            m.user_full_name = profile.full_name
            m.user_email = profile.email
            m.user_phone = profile.phone
            m.user_is_active = profile.is_active
        return m

    def get_staff_by_id(self, staff_id: UUID) -> HospitalStaffMembership | None:
        m = self.staff.get(staff_id)
        return self._hydrate(m) if m else None

    def list_staff(
        self,
        *,
        hospital_id: UUID | None = None,
        approval_status: StaffApprovalStatus | None = None,
    ) -> list[HospitalStaffMembership]:
        results = []
        for m in self.staff.values():
            if hospital_id is not None and m.hospital_id != hospital_id:
                continue
            if approval_status is not None and m.approval_status != approval_status:
                continue
            results.append(self._hydrate(m))
        return results

    def count_approved_hospital_admins(self, hospital_id: UUID) -> int:
        return sum(
            1
            for m in self.staff.values()
            if m.hospital_id == hospital_id
            and m.staff_role == HospitalStaffRole.HOSPITAL_ADMIN
            and m.approval_status == StaffApprovalStatus.APPROVED
        )

    def approve_staff(
        self,
        *,
        staff_id: UUID,
        approved_by: UUID,
        approved_at: datetime,
    ) -> HospitalStaffMembership | None:
        m = self.staff.get(staff_id)
        if m is None:
            return None
        if m.approval_status not in (StaffApprovalStatus.PENDING_APPROVAL, StaffApprovalStatus.INVITED):
            raise ConflictError("Staff member is no longer eligible for approval.")
        m.approval_status = StaffApprovalStatus.APPROVED
        m.approved_by = approved_by
        m.approved_at = approved_at
        m.rejection_reason = None
        m.updated_at = approved_at
        return self._hydrate(m)

    def reject_staff(
        self,
        *,
        staff_id: UUID,
        reason: str,
    ) -> HospitalStaffMembership | None:
        m = self.staff.get(staff_id)
        if m is None:
            return None
        if m.approval_status not in (StaffApprovalStatus.PENDING_APPROVAL, StaffApprovalStatus.INVITED):
            raise ConflictError("Staff member is no longer eligible for rejection.")
        m.approval_status = StaffApprovalStatus.REJECTED
        m.rejection_reason = reason
        m.approved_by = None
        m.approved_at = None
        m.updated_at = datetime.now(timezone.utc)
        return self._hydrate(m)

    def update_staff_role(
        self,
        *,
        staff_id: UUID,
        new_staff_role: HospitalStaffRole,
        new_user_role: UserRole,
    ) -> HospitalStaffMembership | None:
        m = self.staff.get(staff_id)
        if m is None:
            return None
        if m.approval_status != StaffApprovalStatus.APPROVED:
            raise ConflictError("Only approved staff members can have their role updated.")
        m.staff_role = new_staff_role
        m.updated_at = datetime.now(timezone.utc)
        profile = self._profiles.profiles.get(m.user_id)
        if profile is not None:
            profile.role = new_user_role
        return self._hydrate(m)

    def list_verified_hospitals(self) -> list[Hospital]:
        return [h for h in self.hospitals.values() if h.is_verified_partner]

    def count_pending_invitations(self, hospital_id: UUID) -> int:
        now = datetime.now(timezone.utc)
        return sum(
            1
            for inv in self.invitations.values()
            if inv.hospital_id == hospital_id
            and inv.status == InvitationStatus.PENDING
            and inv.expires_at > now
        )

    def list_hospital_audit_logs(
        self,
        *,
        hospital_id: UUID,
        limit: int = 20,
    ) -> list[AuditLogEntry]:
        matching = [
            AuditLogEntry(
                id=uuid4(),
                actor_user_id=log["actor_user_id"],
                hospital_id=log["hospital_id"],
                action=log["action"],
                target_type=log["target_type"],
                target_id=log["target_id"],
                metadata=log["metadata"],
                created_at=datetime.now(timezone.utc),
            )
            for log in reversed(self._profiles.audit_logs)
            if log["hospital_id"] == hospital_id
        ]
        return matching[:limit]


@pytest.fixture
def phase3_env(monkeypatch):
    private_key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    public_key = private_key.public_key()

    jwks_url = "https://donorconnect-test.supabase.co/auth/v1/.well-known/jwks.json"
    issuer = "https://donorconnect-test.supabase.co/auth/v1"

    settings = Settings(
        app_env="test",
        cors_origins="http://localhost:5173",
        supabase_url="https://donorconnect-test.supabase.co",
        supabase_anon_key="test-publishable-key",
        supabase_service_role_key="super-secret-service-role-key-never-leak",
        supabase_jwks_url=jwks_url,
        supabase_jwt_audience="authenticated",
        supabase_jwt_issuer=issuer,
    )

    class StubJWKClient:
        def get_signing_key_from_jwt(self, token: str):
            return SimpleNamespace(key=public_key)

    get_jwk_client.cache_clear()
    monkeypatch.setattr("app.core.security.get_jwk_client", lambda url: StubJWKClient())

    auth_gw = FakeAuthGateway(private_key=private_key, issuer=issuer)
    profile_repo = FakeProfileRepository()
    staff_repo = FakeStaffRepository(profile_repo)

    hosp_a = staff_repo.seed_hospital(slug="bayview-hospital", name="Bayview Hospital")
    hosp_b = staff_repo.seed_hospital(slug="city-medical-centre", name="City Medical Centre")

    # Seed Super Admin (platform_admin) directly in Auth + DB
    super_id = uuid4()
    super_email = "superadmin@bloodflow.org"
    auth_gw.users_by_email[super_email] = {
        "id": super_id,
        "email": super_email,
        "password": "SuperPassword123",
        "full_name": "Platform Super Admin",
        "email_verified": True,
    }
    auth_gw.users_by_id[super_id] = auth_gw.users_by_email[super_email]
    profile_repo.profiles[super_id] = UserProfile(
        id=super_id,
        full_name="Platform Super Admin",
        email=super_email,
        email_verified=True,
        role=UserRole.PLATFORM_ADMIN,
        is_active=True,
    )
    super_token = auth_gw.issue_jwt(user_id=super_id, email=super_email)

    app = create_app(custom_settings=settings)
    app.dependency_overrides[get_auth_gateway] = lambda: auth_gw
    app.dependency_overrides[get_profile_repo] = lambda: profile_repo
    app.dependency_overrides[get_staff_repo] = lambda: staff_repo

    with TestClient(app) as client:
        yield SimpleNamespace(
            client=client,
            auth_gw=auth_gw,
            profile_repo=profile_repo,
            staff_repo=staff_repo,
            hosp_a=hosp_a,
            hosp_b=hosp_b,
            super_id=super_id,
            super_token=super_token,
        )


def _onboard_staff_via_invite(
    env,
    *,
    inviter_token: str,
    hospital_id: UUID | None,
    email: str,
    full_name: str,
    staff_role: str,
    password: str = "StaffPass123",
) -> tuple[str, dict, dict]:
    payload = {
        "email": email,
        "full_name": full_name,
        "staff_role": staff_role,
    }
    if hospital_id is not None:
        payload["hospital_id"] = str(hospital_id)

    inv_res = env.client.post(
        "/api/v1/hospital/staff/invitations",
        headers={"Authorization": f"Bearer {inviter_token}"},
        json=payload,
    )
    assert inv_res.status_code == 201, inv_res.text
    raw_token = inv_res.json()["invitation_token"]

    acc_res = env.client.post(
        "/api/v1/staff/invitations/accept",
        json={"token": raw_token, "full_name": full_name, "password": password},
    )
    assert acc_res.status_code == 201, acc_res.text

    # Confirm email OTP (simulating email confirmation)
    ver_res = env.client.post(
        "/api/v1/auth/verify-email",
        json={"email": email, "token": "482910", "otp_type": "signup"},
    )
    assert ver_res.status_code == 200
    jwt_token = ver_res.json()["session"]["access_token"]
    return jwt_token, acc_res.json()["membership"], inv_res.json()["invitation"]


def test_invitation_validation_expiry_reuse_and_duplicates(phase3_env):
    client = phase3_env.client

    # Invalid invitation token -> 404
    bad_val = client.post(
        "/api/v1/staff/invitations/validate",
        json={"token": "nonexistent-invitation-token-12345"},
    )
    assert bad_val.status_code == 404

    # Super Admin invites initial Hospital Admin for Hospital A
    inv_res = client.post(
        "/api/v1/hospital/staff/invitations",
        headers={"Authorization": f"Bearer {phase3_env.super_token}"},
        json={
            "hospital_id": str(phase3_env.hosp_a.id),
            "email": "priya@bayview.org",
            "full_name": "Priya S.",
            "staff_role": "hospital_admin",
            "expires_in_hours": 48,
        },
    )
    assert inv_res.status_code == 201
    inv_data = inv_res.json()
    raw_token = inv_data["invitation_token"]
    assert "token_hash" not in inv_res.text
    assert "super-secret-service-role-key" not in inv_res.text

    # Duplicate active invitation blocked (409)
    dup_res = client.post(
        "/api/v1/hospital/staff/invitations",
        headers={"Authorization": f"Bearer {phase3_env.super_token}"},
        json={
            "hospital_id": str(phase3_env.hosp_a.id),
            "email": "PRIYA@bayview.org",
            "full_name": "Priya S.",
            "staff_role": "hospital_admin",
        },
    )
    assert dup_res.status_code == 409

    # Valid token passes validate endpoint
    val_res = client.post(
        "/api/v1/staff/invitations/validate",
        json={"token": raw_token},
    )
    assert val_res.status_code == 200
    assert val_res.json()["valid"] is True
    assert val_res.json()["hospital_id"] == str(phase3_env.hosp_a.id)
    assert val_res.json()["staff_role"] == "hospital_admin"

    # Accept cannot take untrusted hospital_id or role fields (extra="forbid" -> 422)
    spoof_accept = client.post(
        "/api/v1/staff/invitations/accept",
        json={
            "token": raw_token,
            "full_name": "Priya S.",
            "password": "Password123",
            "hospital_id": str(phase3_env.hosp_b.id),
        },
    )
    assert spoof_accept.status_code == 422

    # Accept succeeds cleanly and associates with Hospital A
    acc_res = client.post(
        "/api/v1/staff/invitations/accept",
        json={
            "token": raw_token,
            "full_name": "Priya S.",
            "password": "Password123",
            "phone": "+91 98765 11111",
        },
    )
    assert acc_res.status_code == 201
    assert acc_res.json()["membership"]["hospital_id"] == str(phase3_env.hosp_a.id)
    assert acc_res.json()["membership"]["approval_status"] == "pending_approval"
    assert acc_res.json()["user"]["role"] == "hospital_admin"

    # Reused invitation token blocked (409)
    reuse_res = client.post(
        "/api/v1/staff/invitations/accept",
        json={"token": raw_token, "full_name": "Another", "password": "Password123"},
    )
    assert reuse_res.status_code == 409

    # Expired invitation rejected (410)
    inv_exp = client.post(
        "/api/v1/hospital/staff/invitations",
        headers={"Authorization": f"Bearer {phase3_env.super_token}"},
        json={
            "hospital_id": str(phase3_env.hosp_b.id),
            "email": "expired@citymed.org",
            "full_name": "Expired User",
            "staff_role": "donation_desk",
        },
    )
    assert inv_exp.status_code == 201
    exp_id = UUID(inv_exp.json()["invitation"]["id"])
    exp_token = inv_exp.json()["invitation_token"]
    phase3_env.staff_repo.invitations[exp_id].expires_at = datetime.now(timezone.utc) - timedelta(minutes=1)

    exp_val = client.post("/api/v1/staff/invitations/validate", json={"token": exp_token})
    assert exp_val.status_code == 410
    exp_acc = client.post(
        "/api/v1/staff/invitations/accept",
        json={"token": exp_token, "full_name": "Expired User", "password": "Password123"},
    )
    assert exp_acc.status_code == 410


def test_unauthorized_invitation_creation_and_member_blocking(phase3_env):
    client = phase3_env.client

    # Register & verify a normal member
    client.post(
        "/api/v1/auth/member/register",
        json={"full_name": "Regular Member", "email": "member@example.org", "password": "Password123"},
    )
    ver = client.post(
        "/api/v1/auth/verify-email",
        json={"email": "member@example.org", "token": "482910"},
    )
    member_token = ver.json()["session"]["access_token"]

    # Member cannot login on staff portal -> 403
    staff_login_member = client.post(
        "/api/v1/auth/staff/login",
        json={"email": "member@example.org", "password": "Password123"},
    )
    assert staff_login_member.status_code == 403

    # Member cannot access /staff/me, /hospital/staff, or create invitations -> 403
    assert client.get("/api/v1/staff/me", headers={"Authorization": f"Bearer {member_token}"}).status_code == 403
    assert client.get("/api/v1/hospital/staff", headers={"Authorization": f"Bearer {member_token}"}).status_code == 403
    assert (
        client.post(
            "/api/v1/hospital/staff/invitations",
            headers={"Authorization": f"Bearer {member_token}"},
            json={
                "hospital_id": str(phase3_env.hosp_a.id),
                "email": "fake@bayview.org",
                "full_name": "Fake Staff",
                "staff_role": "donation_desk",
            },
        ).status_code
        == 403
    )

    # Unauthenticated cannot access staff endpoints -> 401
    assert client.get("/api/v1/staff/me").status_code == 401
    assert client.get("/api/v1/hospital/staff").status_code == 401


def test_maker_checker_approval_rejection_and_staff_login(phase3_env):
    client = phase3_env.client

    # 1. Super Admin invites Admin A1 for Hospital A
    admin_a1_token, admin_a1_mem, _ = _onboard_staff_via_invite(
        phase3_env,
        inviter_token=phase3_env.super_token,
        hospital_id=phase3_env.hosp_a.id,
        email="admin1@bayview.org",
        full_name="Admin One",
        staff_role="hospital_admin",
    )

    # Pending staff cannot login to staff portal -> 403
    assert (
        client.post(
            "/api/v1/auth/staff/login",
            json={"email": "admin1@bayview.org", "password": "StaffPass123"},
        ).status_code
        == 403
    )

    # Pending staff CAN check /staff/me and /staff/me/membership, but CANNOT access /hospital/staff -> 403
    assert (
        client.get("/api/v1/staff/me/membership", headers={"Authorization": f"Bearer {admin_a1_token}"}).json()[
            "approval_status"
        ]
        == "pending_approval"
    )
    assert (
        client.get("/api/v1/hospital/staff", headers={"Authorization": f"Bearer {admin_a1_token}"}).status_code
        == 403
    )

    # Self-approval MUST fail (403)
    assert (
        client.post(
            f"/api/v1/hospital/staff/{admin_a1_mem['id']}/approve",
            headers={"Authorization": f"Bearer {admin_a1_token}"},
            json={},
        ).status_code
        == 403
    )

    # Super Admin approves initial Hospital Admin A1 (bootstrap allowed when 0 approved admins exist)
    app_a1 = client.post(
        f"/api/v1/hospital/staff/{admin_a1_mem['id']}/approve",
        headers={"Authorization": f"Bearer {phase3_env.super_token}"},
        json={"note": "Initial hospital admin verified"},
    )
    assert app_a1.status_code == 200
    assert app_a1.json()["approval_status"] == "approved"

    # Now Admin A1 can log in on /auth/staff/login -> 200
    login_a1 = client.post(
        "/api/v1/auth/staff/login",
        json={"email": "admin1@bayview.org", "password": "StaffPass123"},
    )
    assert login_a1.status_code == 200

    # 2. Admin A1 invites Admin A2 for Hospital A, and Super Admin (different user) approves Admin A2
    admin_a2_token, admin_a2_mem, _ = _onboard_staff_via_invite(
        phase3_env,
        inviter_token=admin_a1_token,
        hospital_id=None,  # defaults to Admin A1's own hospital
        email="admin2@bayview.org",
        full_name="Admin Two",
        staff_role="hospital_admin",
    )
    # Maker-Checker: Admin A1 (who invited Admin A2) CANNOT approve Admin A2 -> 403!
    assert (
        client.post(
            f"/api/v1/hospital/staff/{admin_a2_mem['id']}/approve",
            headers={"Authorization": f"Bearer {admin_a1_token}"},
            json={},
        ).status_code
        == 403
    )
    # Super Admin (did not invite Admin A2) approves Admin A2 -> 200
    assert (
        client.post(
            f"/api/v1/hospital/staff/{admin_a2_mem['id']}/approve",
            headers={"Authorization": f"Bearer {phase3_env.super_token}"},
            json={},
        ).status_code
        == 200
    )

    # 3. Admin A1 invites Staff S1 (donation_desk); Admin A2 approves Staff S1
    staff_s1_token, staff_s1_mem, _ = _onboard_staff_via_invite(
        phase3_env,
        inviter_token=admin_a1_token,
        hospital_id=phase3_env.hosp_a.id,
        email="desk@bayview.org",
        full_name="Desk Officer",
        staff_role="donation_desk",
    )
    assert (
        client.post(
            f"/api/v1/hospital/staff/{staff_s1_mem['id']}/approve",
            headers={"Authorization": f"Bearer {admin_a1_token}"},
            json={},
        ).status_code
        == 403
    )
    app_s1 = client.post(
        f"/api/v1/hospital/staff/{staff_s1_mem['id']}/approve",
        headers={"Authorization": f"Bearer {admin_a2_token}"},
        json={},
    )
    assert app_s1.status_code == 200

    # Approved non-admin staff can list & view staff in Hospital A, but CANNOT invite/approve/reject/change role
    assert (
        client.get("/api/v1/hospital/staff", headers={"Authorization": f"Bearer {staff_s1_token}"}).status_code
        == 200
    )
    assert (
        client.get(
            f"/api/v1/hospital/staff/{admin_a1_mem['id']}",
            headers={"Authorization": f"Bearer {staff_s1_token}"},
        ).status_code
        == 200
    )
    assert (
        client.post(
            "/api/v1/hospital/staff/invitations",
            headers={"Authorization": f"Bearer {staff_s1_token}"},
            json={"email": "x@bayview.org", "full_name": "X", "staff_role": "donation_desk"},
        ).status_code
        == 403
    )

    # 4. Admin A1 invites Staff S2; Admin A2 rejects Staff S2
    staff_s2_token, staff_s2_mem, _ = _onboard_staff_via_invite(
        phase3_env,
        inviter_token=admin_a1_token,
        hospital_id=phase3_env.hosp_a.id,
        email="rejected@bayview.org",
        full_name="Rejected Applicant",
        staff_role="verification_officer",
    )
    rej = client.post(
        f"/api/v1/hospital/staff/{staff_s2_mem['id']}/reject",
        headers={"Authorization": f"Bearer {admin_a2_token}"},
        json={"reason": "Hospital authorization could not be confirmed."},
    )
    assert rej.status_code == 200
    assert rej.json()["approval_status"] == "rejected"

    # Rejected staff blocked from staff login & protected hospital endpoints -> 403
    assert (
        client.post(
            "/api/v1/auth/staff/login",
            json={"email": "rejected@bayview.org", "password": "StaffPass123"},
        ).status_code
        == 403
    )
    assert (
        client.get("/api/v1/hospital/staff", headers={"Authorization": f"Bearer {staff_s2_token}"}).status_code
        == 403
    )

    # 5. Role update by Admin A2 on Staff S1 + audit log verification
    role_upd = client.patch(
        f"/api/v1/hospital/staff/{staff_s1_mem['id']}/role",
        headers={"Authorization": f"Bearer {admin_a2_token}"},
        json={"staff_role": "verification_officer"},
    )
    assert role_upd.status_code == 200
    assert role_upd.json()["staff_role"] == "verification_officer"

    # Verify audit logs recorded key events without exposing secrets
    actions = {log["action"] for log in phase3_env.profile_repo.audit_logs}
    assert {
        "staff.invitation_created",
        "staff.invitation_accepted",
        "staff.approved",
        "staff.rejected",
        "staff.role_updated",
        "staff.login",
    }.issubset(actions)
    serialized_logs = str(phase3_env.profile_repo.audit_logs)
    assert "StaffPass123" not in serialized_logs
    assert "super-secret-service-role-key" not in serialized_logs


def test_hospital_isolation_and_inactive_staff_rejection(phase3_env):
    client = phase3_env.client

    # Setup Hospital A Admin (approved)
    admin_a_token, admin_a_mem, _ = _onboard_staff_via_invite(
        phase3_env,
        inviter_token=phase3_env.super_token,
        hospital_id=phase3_env.hosp_a.id,
        email="admin@hosp-a.org",
        full_name="Hospital A Admin",
        staff_role="hospital_admin",
    )
    assert (
        client.post(
            f"/api/v1/hospital/staff/{admin_a_mem['id']}/approve",
            headers={"Authorization": f"Bearer {phase3_env.super_token}"},
            json={},
        ).status_code
        == 200
    )

    # Setup Hospital B Admin (pending & approved)
    admin_b_token, admin_b_mem, _ = _onboard_staff_via_invite(
        phase3_env,
        inviter_token=phase3_env.super_token,
        hospital_id=phase3_env.hosp_b.id,
        email="admin@hosp-b.org",
        full_name="Hospital B Admin",
        staff_role="hospital_admin",
    )

    # Hospital A Admin CANNOT invite into Hospital B -> 403
    cross_invite = client.post(
        "/api/v1/hospital/staff/invitations",
        headers={"Authorization": f"Bearer {admin_a_token}"},
        json={
            "hospital_id": str(phase3_env.hosp_b.id),
            "email": "intruder@hosp-b.org",
            "full_name": "Intruder",
            "staff_role": "donation_desk",
        },
    )
    assert cross_invite.status_code == 403

    # Hospital A Admin CANNOT list Hospital B staff -> 403
    cross_list = client.get(
        f"/api/v1/hospital/staff?hospital_id={phase3_env.hosp_b.id}",
        headers={"Authorization": f"Bearer {admin_a_token}"},
    )
    assert cross_list.status_code == 403

    # Hospital A Admin CANNOT view Hospital B staff detail -> 403
    assert (
        client.get(
            f"/api/v1/hospital/staff/{admin_b_mem['id']}",
            headers={"Authorization": f"Bearer {admin_a_token}"},
        ).status_code
        == 403
    )

    # Hospital A Admin CANNOT approve or reject Hospital B staff -> 403
    assert (
        client.post(
            f"/api/v1/hospital/staff/{admin_b_mem['id']}/approve",
            headers={"Authorization": f"Bearer {admin_a_token}"},
            json={},
        ).status_code
        == 403
    )
    assert (
        client.post(
            f"/api/v1/hospital/staff/{admin_b_mem['id']}/reject",
            headers={"Authorization": f"Bearer {admin_a_token}"},
            json={"reason": "Cross-hospital test"},
        ).status_code
        == 403
    )

    # Super Admin CAN list across both hospitals
    super_list = client.get(
        "/api/v1/hospital/staff",
        headers={"Authorization": f"Bearer {phase3_env.super_token}"},
    )
    assert super_list.status_code == 200
    assert super_list.json()["total"] == 2

    # Inactive staff user rejected by JWT dependency & login -> 403
    phase3_env.profile_repo.profiles[UUID(admin_a_mem["user_id"])].is_active = False
    assert (
        client.get("/api/v1/hospital/staff", headers={"Authorization": f"Bearer {admin_a_token}"}).status_code
        == 403
    )
    assert (
        client.post(
            "/api/v1/auth/staff/login",
            json={"email": "admin@hosp-a.org", "password": "StaffPass123"},
        ).status_code
        == 403
    )


def test_phase3_openapi_routes_registered(phase3_env):
    schema = phase3_env.client.get("/openapi.json").json()
    paths = schema["paths"]
    present_operations = {
        (path, method)
        for path, methods in paths.items()
        for method in methods
    }
    expected_phase3_operations = {
        ("/api/v1/auth/staff/login", "post"),
        ("/api/v1/staff/invitations/validate", "post"),
        ("/api/v1/staff/invitations/accept", "post"),
        ("/api/v1/staff/me", "get"),
        ("/api/v1/staff/me/membership", "get"),
        ("/api/v1/hospital/staff/invitations", "post"),
        ("/api/v1/hospital/staff", "get"),
        ("/api/v1/hospital/staff/{staff_id}", "get"),
        ("/api/v1/hospital/staff/{staff_id}/approve", "post"),
        ("/api/v1/hospital/staff/{staff_id}/reject", "post"),
        ("/api/v1/hospital/staff/{staff_id}/role", "patch"),
    }
    assert expected_phase3_operations.issubset(present_operations)


def test_platform_admin_login_boundaries_and_non_bootstrap_maker_checker(phase3_env):
    client = phase3_env.client

    # platform_admin can authenticate via /auth/member/login and read /auth/me
    sa_login = client.post(
        "/api/v1/auth/member/login",
        json={"email": "superadmin@bloodflow.org", "password": "SuperPassword123"},
    )
    assert sa_login.status_code == 200
    sa_token = sa_login.json()["session"]["access_token"]
    assert sa_login.json()["user"]["role"] == "platform_admin"

    me = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {sa_token}"})
    assert me.status_code == 200
    assert me.json()["user"]["role"] == "platform_admin"

    # platform_admin cannot use /auth/staff/login or /staff/me without hospital membership -> 403
    assert (
        client.post(
            "/api/v1/auth/staff/login",
            json={"email": "superadmin@bloodflow.org", "password": "SuperPassword123"},
        ).status_code
        == 403
    )
    assert (
        client.get("/api/v1/staff/me", headers={"Authorization": f"Bearer {sa_token}"}).status_code
        == 403
    )

    # Bootstrap first Hospital Admin for Hospital A
    _, admin1_mem, _ = _onboard_staff_via_invite(
        phase3_env,
        inviter_token=sa_token,
        hospital_id=phase3_env.hosp_a.id,
        email="firstadmin@bayview.org",
        full_name="First Admin",
        staff_role="hospital_admin",
    )
    assert (
        client.post(
            f"/api/v1/hospital/staff/{admin1_mem['id']}/approve",
            headers={"Authorization": f"Bearer {sa_token}"},
            json={},
        ).status_code
        == 200
    )

    # Once Hospital A already has an approved hospital_admin, even platform_admin
    # CANNOT approve a subsequent staff member that platform_admin itself invited (Maker-Checker)
    _, staff2_mem, _ = _onboard_staff_via_invite(
        phase3_env,
        inviter_token=sa_token,
        hospital_id=phase3_env.hosp_a.id,
        email="second@bayview.org",
        full_name="Second Staff",
        staff_role="hospital_admin",
    )
    assert (
        client.post(
            f"/api/v1/hospital/staff/{staff2_mem['id']}/approve",
            headers={"Authorization": f"Bearer {sa_token}"},
            json={},
        ).status_code
        == 403
    )
