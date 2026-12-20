"""Phase 4 tests: protected hospital APIs, approval status checks, role authorization, and isolation."""

from datetime import datetime, timedelta, timezone
from uuid import UUID

from tests.test_phase3_staff_rbac import _onboard_staff_via_invite, phase3_env  # noqa: F401


def test_pending_rejected_and_inactive_staff_denied_protected_hospital_apis(phase3_env):
    client = phase3_env.client

    # Invite and accept two staff applicants at Hospital A
    pending_token, pending_mem, _ = _onboard_staff_via_invite(
        phase3_env,
        inviter_token=phase3_env.super_token,
        hospital_id=phase3_env.hosp_a.id,
        email="pending@bayview.org",
        full_name="Pending Admin",
        staff_role="hospital_admin",
    )

    # Pending staff can query /staff/me/status and sees can_access_hospital_portal=False
    status_res = client.get(
        "/api/v1/staff/me/status",
        headers={"Authorization": f"Bearer {pending_token}"},
    )
    assert status_res.status_code == 200
    status_body = status_res.json()
    assert status_body["approval_status"] == "pending_approval"
    assert status_body["can_access_hospital_portal"] is False
    assert status_body["hospital_id"] == str(phase3_env.hosp_a.id)

    # Pending staff MUST be denied (403) on ALL protected /hospital/* endpoints
    protected_paths = [
        "/api/v1/hospital/me",
        "/api/v1/hospital/details",
        "/api/v1/hospital/directory",
        "/api/v1/hospital/dashboard",
        "/api/v1/hospital/staff",
        "/api/v1/hospital/audit-logs",
    ]
    for path in protected_paths:
        res = client.get(path, headers={"Authorization": f"Bearer {pending_token}"})
        assert res.status_code == 403, f"Expected 403 on {path} for pending staff, got {res.status_code}"

    # Super Admin rejects pending_mem -> status becomes rejected
    rej_res = client.post(
        f"/api/v1/hospital/staff/{pending_mem['id']}/reject",
        headers={"Authorization": f"Bearer {phase3_env.super_token}"},
        json={"reason": "Verification failed"},
    )
    assert rej_res.status_code == 200

    # Rejected staff status reflects rejection_reason and denied portal access
    rej_status = client.get(
        "/api/v1/staff/me/status",
        headers={"Authorization": f"Bearer {pending_token}"},
    )
    assert rej_status.status_code == 200
    assert rej_status.json()["approval_status"] == "rejected"
    assert rej_status.json()["rejection_reason"] == "Verification failed"
    assert rej_status.json()["can_access_hospital_portal"] is False

    # Rejected staff MUST be denied (403) on ALL protected /hospital/* endpoints
    for path in protected_paths:
        res = client.get(path, headers={"Authorization": f"Bearer {pending_token}"})
        assert res.status_code == 403, f"Expected 403 on {path} for rejected staff, got {res.status_code}"

    # Inactive staff account MUST be denied (403) even on /staff/me/status and /hospital/*
    phase3_env.profile_repo.profiles[UUID(pending_mem["user_id"])].is_active = False
    assert (
        client.get("/api/v1/staff/me/status", headers={"Authorization": f"Bearer {pending_token}"}).status_code
        == 403
    )
    for path in protected_paths:
        assert client.get(path, headers={"Authorization": f"Bearer {pending_token}"}).status_code == 403


def test_missing_and_invalid_jwt_and_member_access_denied(phase3_env):
    client = phase3_env.client

    protected_paths = [
        "/api/v1/staff/me/status",
        "/api/v1/hospital/me",
        "/api/v1/hospital/details",
        "/api/v1/hospital/directory",
        "/api/v1/hospital/dashboard",
        "/api/v1/hospital/audit-logs",
    ]

    # Missing authentication -> 401
    for path in protected_paths:
        assert client.get(path).status_code == 401

    # Invalid JWT -> 401
    for path in protected_paths:
        assert client.get(path, headers={"Authorization": "Bearer malformed.jwt.value"}).status_code == 401

    # Member account -> 403 on all staff and hospital endpoints
    client.post(
        "/api/v1/auth/member/register",
        json={"full_name": "Donor Member", "email": "donor@example.org", "password": "Password123"},
    )
    ver = client.post(
        "/api/v1/auth/verify-email",
        json={"email": "donor@example.org", "token": "482910"},
    )
    member_token = ver.json()["session"]["access_token"]

    for path in protected_paths:
        res = client.get(path, headers={"Authorization": f"Bearer {member_token}"})
        assert res.status_code == 403, f"Expected 403 for member on {path}, got {res.status_code}"


def test_approved_staff_and_hospital_admin_protected_hospital_apis(phase3_env):
    client = phase3_env.client

    # 1. Bootstrap approved Hospital Admin at Hospital A
    admin_token, admin_mem, _ = _onboard_staff_via_invite(
        phase3_env,
        inviter_token=phase3_env.super_token,
        hospital_id=phase3_env.hosp_a.id,
        email="admin@bayview.org",
        full_name="Priya S.",
        staff_role="hospital_admin",
    )
    assert (
        client.post(
            f"/api/v1/hospital/staff/{admin_mem['id']}/approve",
            headers={"Authorization": f"Bearer {phase3_env.super_token}"},
            json={},
        ).status_code
        == 200
    )

    # 2. Admin invites two more staff at Hospital A:
    # - Desk Officer (approved by Super Admin)
    # - Pending Nurse (remains pending_approval + unexpired invite for dashboard counts)
    desk_token, desk_mem, _ = _onboard_staff_via_invite(
        phase3_env,
        inviter_token=admin_token,
        hospital_id=phase3_env.hosp_a.id,
        email="desk@bayview.org",
        full_name="Anitha M.",
        staff_role="donation_desk",
    )
    assert (
        client.post(
            f"/api/v1/hospital/staff/{desk_mem['id']}/approve",
            headers={"Authorization": f"Bearer {phase3_env.super_token}"},
            json={},
        ).status_code
        == 200
    )

    # Create one extra unexpired pending invitation at Hospital A
    inv_pending = client.post(
        "/api/v1/hospital/staff/invitations",
        headers={"Authorization": f"Bearer {admin_token}"},
        json={
            "email": "officer@bayview.org",
            "full_name": "Dr. Karthik",
            "staff_role": "verification_officer",
        },
    )
    assert inv_pending.status_code == 201

    # Check approved staff status
    desk_status = client.get(
        "/api/v1/staff/me/status",
        headers={"Authorization": f"Bearer {desk_token}"},
    )
    assert desk_status.status_code == 200
    assert desk_status.json()["can_access_hospital_portal"] is True
    assert desk_status.json()["approval_status"] == "approved"

    # Approved non-admin staff can access /hospital/me, /hospital/details, /hospital/directory, /hospital/dashboard
    me_res = client.get("/api/v1/hospital/me", headers={"Authorization": f"Bearer {desk_token}"})
    assert me_res.status_code == 200
    assert me_res.json()["user"]["email"] == "desk@bayview.org"
    assert me_res.json()["hospital"]["slug"] == "bayview-hospital"
    assert me_res.json()["membership"]["staff_role"] == "donation_desk"

    details_res = client.get("/api/v1/hospital/details", headers={"Authorization": f"Bearer {desk_token}"})
    assert details_res.status_code == 200
    assert details_res.json()["id"] == str(phase3_env.hosp_a.id)
    assert details_res.json()["name"] == "Bayview Hospital"

    dir_res = client.get("/api/v1/hospital/directory", headers={"Authorization": f"Bearer {desk_token}"})
    assert dir_res.status_code == 200
    assert dir_res.json()["total"] == 2

    # Non-admin staff gets dashboard counts, but recent_audit_events is empty (admin-only)
    desk_dash = client.get("/api/v1/hospital/dashboard", headers={"Authorization": f"Bearer {desk_token}"})
    assert desk_dash.status_code == 200
    assert desk_dash.json()["staff_counts"]["approved_staff"] == 2
    assert desk_dash.json()["invitation_counts"]["pending_invitations"] == 1
    assert desk_dash.json()["recent_audit_events"] == []

    # Non-admin staff MUST be denied (403) on /hospital/audit-logs
    assert (
        client.get("/api/v1/hospital/audit-logs", headers={"Authorization": f"Bearer {desk_token}"}).status_code
        == 403
    )

    # Approved Hospital Admin sees audit events on dashboard AND /hospital/audit-logs
    admin_dash = client.get("/api/v1/hospital/dashboard", headers={"Authorization": f"Bearer {admin_token}"})
    assert admin_dash.status_code == 200
    assert len(admin_dash.json()["recent_audit_events"]) >= 1

    audit_res = client.get("/api/v1/hospital/audit-logs", headers={"Authorization": f"Bearer {admin_token}"})
    assert audit_res.status_code == 200
    assert audit_res.json()["hospital_id"] == str(phase3_env.hosp_a.id)
    assert audit_res.json()["total"] >= 1
    assert "ip_address" not in audit_res.text


def test_cross_hospital_isolation_and_platform_admin_hospital_queries(phase3_env):
    client = phase3_env.client

    # Bootstrap approved Hospital A Admin
    admin_a_token, admin_a_mem, _ = _onboard_staff_via_invite(
        phase3_env,
        inviter_token=phase3_env.super_token,
        hospital_id=phase3_env.hosp_a.id,
        email="admina@bayview.org",
        full_name="Admin A",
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

    # Hospital A Admin CANNOT access Hospital B via ?hospital_id=... -> 403
    hosp_b_id = str(phase3_env.hosp_b.id)
    assert (
        client.get(
            f"/api/v1/hospital/details?hospital_id={hosp_b_id}",
            headers={"Authorization": f"Bearer {admin_a_token}"},
        ).status_code
        == 403
    )
    assert (
        client.get(
            f"/api/v1/hospital/dashboard?hospital_id={hosp_b_id}",
            headers={"Authorization": f"Bearer {admin_a_token}"},
        ).status_code
        == 403
    )
    assert (
        client.get(
            f"/api/v1/hospital/audit-logs?hospital_id={hosp_b_id}",
            headers={"Authorization": f"Bearer {admin_a_token}"},
        ).status_code
        == 403
    )

    # Platform Admin must supply hospital_id for single-hospital endpoints (422 if omitted)
    assert (
        client.get("/api/v1/hospital/details", headers={"Authorization": f"Bearer {phase3_env.super_token}"}).status_code
        == 422
    )
    assert (
        client.get(
            "/api/v1/hospital/dashboard",
            headers={"Authorization": f"Bearer {phase3_env.super_token}"},
        ).status_code
        == 422
    )

    # Platform Admin specifying Hospital B's UUID succeeds
    super_b = client.get(
        f"/api/v1/hospital/dashboard?hospital_id={hosp_b_id}",
        headers={"Authorization": f"Bearer {phase3_env.super_token}"},
    )
    assert super_b.status_code == 200
    assert super_b.json()["hospital"]["slug"] == "city-medical-centre"

    # Platform Admin without hospital_staff membership cannot access /hospital/me -> 403
    assert (
        client.get("/api/v1/hospital/me", headers={"Authorization": f"Bearer {phase3_env.super_token}"}).status_code
        == 403
    )


def test_invalid_and_expired_invitation_rejection_phase4_regression(phase3_env):
    client = phase3_env.client

    # Invalid token -> 404
    assert (
        client.post(
            "/api/v1/staff/invitations/validate",
            json={"token": "invalid-token-should-fail-validation"},
        ).status_code
        == 404
    )

    # Create and expire an invitation -> 410
    inv = client.post(
        "/api/v1/hospital/staff/invitations",
        headers={"Authorization": f"Bearer {phase3_env.super_token}"},
        json={
            "hospital_id": str(phase3_env.hosp_a.id),
            "email": "stale@bayview.org",
            "full_name": "Stale Invite",
            "staff_role": "donation_desk",
        },
    )
    assert inv.status_code == 201
    inv_id = UUID(inv.json()["invitation"]["id"])
    raw_token = inv.json()["invitation_token"]
    phase3_env.staff_repo.invitations[inv_id].expires_at = datetime.now(timezone.utc) - timedelta(seconds=5)

    assert client.post("/api/v1/staff/invitations/validate", json={"token": raw_token}).status_code == 410
    assert (
        client.post(
            "/api/v1/staff/invitations/accept",
            json={"token": raw_token, "full_name": "Stale Invite", "password": "Password123"},
        ).status_code
        == 410
    )


def test_phase4_openapi_routes_and_no_secret_exposure(phase3_env):
    schema = phase3_env.client.get("/openapi.json").json()
    paths = schema["paths"]
    operations = sum(len(methods) for methods in paths.values())
    assert len(paths) == 31
    assert operations == 32

    present_operations = {
        (path, method)
        for path, methods in paths.items()
        for method in methods
    }
    expected_phase4_operations = {
        ("/api/v1/staff/me/status", "get"),
        ("/api/v1/hospital/me", "get"),
        ("/api/v1/hospital/details", "get"),
        ("/api/v1/hospital/directory", "get"),
        ("/api/v1/hospital/dashboard", "get"),
        ("/api/v1/hospital/audit-logs", "get"),
    }
    assert expected_phase4_operations.issubset(present_operations)
    assert "super-secret-service-role-key-never-leak" not in str(schema)
