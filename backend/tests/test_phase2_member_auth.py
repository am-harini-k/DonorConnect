"""Phase 2 tests: member auth, RS256 JWKS JWT verification, profile/availability, password reset, and RBAC/IDOR."""

from datetime import datetime, timedelta, timezone
from types import SimpleNamespace
from typing import Any
from uuid import UUID, uuid4

import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric import rsa
from fastapi.testclient import TestClient

from app.api.deps import get_auth_gateway, get_profile_repo
from app.core.config import Settings
from app.core.security import get_jwk_client
from app.models.domain import UserProfile
from app.models.enums import BloodGroup, UserRole
from app.repositories.interfaces import AuthGatewayResult
from app.services.exceptions import AuthenticationError, ConflictError, ForbiddenError
from app.main import create_app


class FakeAuthGateway:
    """In-memory AuthGateway simulating Supabase Auth + RS256 JWT issuance."""

    def __init__(self, private_key: Any, issuer: str) -> None:
        self._private_key = private_key
        self._issuer = issuer
        self.users_by_email: dict[str, dict[str, Any]] = {}
        self.users_by_id: dict[UUID, dict[str, Any]] = {}
        self.valid_otps: dict[str, str] = {}
        self.reset_requests: list[str] = []
        self.signed_out_tokens: list[tuple[str, str]] = []

    def issue_jwt(
        self,
        *,
        user_id: UUID,
        email: str,
        expires_delta: timedelta = timedelta(minutes=15),
        audience: str = "authenticated",
        issuer: str | None = None,
        amr_method: str | None = "password",
    ) -> str:
        now = datetime.now(timezone.utc)
        claims: dict[str, Any] = {
            "sub": str(user_id),
            "email": email,
            "aud": audience,
            "iss": issuer or self._issuer,
            "iat": now,
            "exp": now + expires_delta,
        }
        if amr_method is not None:
            claims["amr"] = [{"method": amr_method, "timestamp": int(now.timestamp())}]
        return jwt.encode(
            claims,
            self._private_key,
            algorithm="RS256",
            headers={"kid": "test-rsa-key-1"},
        )

    def sign_up_member(self, *, email: str, password: str, full_name: str) -> AuthGatewayResult:
        if email in self.users_by_email:
            raise ConflictError("An account with this email already exists.")
        uid = uuid4()
        record = {
            "id": uid,
            "email": email,
            "password": password,
            "full_name": full_name,
            "email_verified": False,
        }
        self.users_by_email[email] = record
        self.users_by_id[uid] = record
        self.valid_otps[email] = "482910"
        return AuthGatewayResult(
            user_id=uid,
            email=email,
            email_verified=False,
            access_token=None,
            refresh_token=None,
            expires_in=None,
        )

    def sign_in_with_password(self, *, email: str, password: str) -> AuthGatewayResult:
        record = self.users_by_email.get(email)
        if record is None or record["password"] != password:
            raise AuthenticationError("Invalid email or password.")
        if not record["email_verified"]:
            raise ForbiddenError("Please verify your email address before signing in.")
        token = self.issue_jwt(user_id=record["id"], email=email)
        return AuthGatewayResult(
            user_id=record["id"],
            email=email,
            email_verified=True,
            access_token=token,
            refresh_token="fake-refresh-token",
            expires_in=3600,
        )

    def verify_email_otp(self, *, email: str, token: str, otp_type: str) -> AuthGatewayResult:
        record = self.users_by_email.get(email)
        expected = self.valid_otps.get(email)
        if record is None or expected is None or token != expected:
            raise AuthenticationError("Invalid or expired verification code.")
        record["email_verified"] = True
        self.valid_otps.pop(email, None)
        jwt_token = self.issue_jwt(user_id=record["id"], email=email)
        return AuthGatewayResult(
            user_id=record["id"],
            email=email,
            email_verified=True,
            access_token=jwt_token,
            refresh_token="fake-refresh-token",
            expires_in=3600,
        )

    def resend_verification_email(self, *, email: str) -> None:
        if email in self.users_by_email:
            self.valid_otps[email] = "482910"

    def send_password_reset_email(self, *, email: str, redirect_to: str | None = None) -> None:
        self.reset_requests.append(email)

    def update_user_password(self, *, user_id: UUID, new_password: str) -> None:
        record = self.users_by_id.get(user_id)
        if record is not None:
            record["password"] = new_password

    def sign_out(self, *, access_token: str, scope: str = "local") -> None:
        self.signed_out_tokens.append((access_token, scope))

    def delete_auth_user(self, *, user_id: UUID) -> None:
        record = self.users_by_id.pop(user_id, None)
        if record is not None:
            self.users_by_email.pop(record["email"], None)


class FakeProfileRepository:
    """In-memory ProfileRepository simulating public.user_profiles and public.audit_logs."""

    def __init__(self) -> None:
        self.profiles: dict[UUID, UserProfile] = {}
        self.audit_logs: list[dict[str, Any]] = []
        self.fail_next_create = False

    def get_by_id(self, user_id: UUID) -> UserProfile | None:
        return self.profiles.get(user_id)

    def get_by_email(self, email: str) -> UserProfile | None:
        lowered = email.lower()
        for profile in self.profiles.values():
            if profile.email.lower() == lowered:
                return profile
        return None

    def create_member_profile(
        self,
        *,
        user_id: UUID,
        full_name: str,
        email: str,
        phone: str | None,
        email_verified: bool,
    ) -> UserProfile:
        if self.fail_next_create:
            self.fail_next_create = False
            raise RuntimeError("Simulated DB error")
        now = datetime.now(timezone.utc)
        profile = UserProfile(
            id=user_id,
            full_name=full_name,
            email=email.lower(),
            phone=phone,
            email_verified=email_verified,
            role=UserRole.MEMBER,
            created_at=now,
            updated_at=now,
        )
        self.profiles[user_id] = profile
        return profile

    def mark_email_verified(self, user_id: UUID, *, verified_email: str | None = None) -> UserProfile | None:
        profile = self.profiles.get(user_id)
        if profile is None:
            return None
        profile.email_verified = True
        if verified_email:
            profile.email = verified_email.lower()
        profile.updated_at = datetime.now(timezone.utc)
        return profile

    def update_member_profile(
        self,
        *,
        user_id: UUID,
        full_name: str | None = None,
        phone: str | None = None,
        area_name: str | None = None,
        latitude: float | None = None,
        longitude: float | None = None,
        alert_radius_km: int | None = None,
    ) -> UserProfile | None:
        profile = self.profiles.get(user_id)
        if profile is None:
            return None
        if full_name is not None:
            profile.full_name = full_name
        if phone is not None:
            profile.phone = phone
        if area_name is not None:
            profile.area_name = area_name
        if latitude is not None and longitude is not None:
            profile.latitude = latitude
            profile.longitude = longitude
        if alert_radius_km is not None:
            profile.alert_radius_km = alert_radius_km
        profile.updated_at = datetime.now(timezone.utc)
        return profile

    def update_member_availability(
        self,
        *,
        user_id: UUID,
        blood_group: BloodGroup | None = None,
        blood_group_provided: bool = False,
        available_to_donate: bool | None = None,
        alerts_enabled: bool | None = None,
        alert_radius_km: int | None = None,
    ) -> UserProfile | None:
        profile = self.profiles.get(user_id)
        if profile is None:
            return None
        if blood_group_provided:
            profile.blood_group = blood_group
            profile.donor_profile_completed = blood_group is not None
        if available_to_donate is not None:
            profile.available_to_donate = available_to_donate
        if alerts_enabled is not None:
            profile.alerts_enabled = alerts_enabled
        if alert_radius_km is not None:
            profile.alert_radius_km = alert_radius_km
        profile.updated_at = datetime.now(timezone.utc)
        return profile

    def update_member_security(
        self,
        *,
        user_id: UUID,
        sign_in_alerts: bool | None = None,
        two_step_method: str | None = None,
    ) -> UserProfile | None:
        profile = self.profiles.get(user_id)
        if profile is None:
            return None
        if sign_in_alerts is not None:
            profile.sign_in_alerts = sign_in_alerts
        if two_step_method is not None:
            profile.two_step_method = two_step_method
        profile.updated_at = datetime.now(timezone.utc)
        return profile

    def write_audit_log(
        self,
        *,
        actor_user_id: UUID | None,
        hospital_id: UUID | None,
        action: str,
        target_type: str,
        target_id: str | None = None,
        metadata: dict[str, Any] | None = None,
        ip_address: str | None = None,
    ) -> None:
        self.audit_logs.append(
            {
                "actor_user_id": actor_user_id,
                "hospital_id": hospital_id,
                "action": action,
                "target_type": target_type,
                "target_id": target_id,
                "metadata": metadata or {},
                "ip_address": ip_address,
            }
        )


@pytest.fixture
def rsa_keys():
    private_key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    public_key = private_key.public_key()
    return private_key, public_key


@pytest.fixture
def phase2_env(monkeypatch, rsa_keys):
    private_key, public_key = rsa_keys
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

    app = create_app(custom_settings=settings)
    app.dependency_overrides[get_auth_gateway] = lambda: auth_gw
    app.dependency_overrides[get_profile_repo] = lambda: profile_repo

    with TestClient(app) as client:
        yield SimpleNamespace(
            client=client,
            settings=settings,
            auth_gw=auth_gw,
            profile_repo=profile_repo,
        )


def _register_and_verify(client: TestClient, *, email: str, password: str, full_name: str) -> tuple[str, dict[str, Any]]:
    reg = client.post(
        "/api/v1/auth/member/register",
        json={"full_name": full_name, "email": email, "password": password},
    )
    assert reg.status_code == 201
    ver = client.post(
        "/api/v1/auth/verify-email",
        json={"email": email, "token": "482910", "otp_type": "signup"},
    )
    assert ver.status_code == 200
    body = ver.json()
    return body["session"]["access_token"], body["user"]


def test_member_registration_and_duplicate_rejection(phase2_env):
    client = phase2_env.client

    res = client.post(
        "/api/v1/auth/member/register",
        json={
            "full_name": "Alex Kumar",
            "email": "Alex.Kumar@Example.org",
            "password": "Password123",
            "phone": "+91 98765 43210",
        },
    )
    assert res.status_code == 201
    data = res.json()
    assert data["requires_email_verification"] is True
    assert data["user"]["email"] == "alex.kumar@example.org"
    assert data["user"]["role"] == "member"
    assert data["user"]["email_verified"] is False
    assert "super-secret-service-role-key-never-leak" not in res.text
    assert "Password123" not in res.text

    # Duplicate email rejected (case-insensitive)
    dup = client.post(
        "/api/v1/auth/member/register",
        json={
            "full_name": "Alex Duplicate",
            "email": "alex.kumar@example.org",
            "password": "Password123",
        },
    )
    assert dup.status_code == 409


def test_registration_rejects_client_supplied_role_or_id_and_weak_password(phase2_env):
    client = phase2_env.client

    role_spoof = client.post(
        "/api/v1/auth/member/register",
        json={
            "full_name": "Attacker",
            "email": "attacker@example.org",
            "password": "Password123",
            "role": "hospital_admin",
        },
    )
    assert role_spoof.status_code == 422

    weak_pw = client.post(
        "/api/v1/auth/member/register",
        json={
            "full_name": "Weak Pass",
            "email": "weak@example.org",
            "password": "onlyletters",
        },
    )
    assert weak_pw.status_code == 422


def test_registration_rolls_back_auth_user_if_db_fails(phase2_env):
    phase2_env.profile_repo.fail_next_create = True
    with pytest.raises(RuntimeError, match="Simulated DB error"):
        phase2_env.client.post(
            "/api/v1/auth/member/register",
            json={
                "full_name": "Rollback User",
                "email": "rollback@example.org",
                "password": "Password123",
            },
        )
    assert "rollback@example.org" not in phase2_env.auth_gw.users_by_email


def test_email_verification_and_login_flows(phase2_env):
    client = phase2_env.client
    client.post(
        "/api/v1/auth/member/register",
        json={
            "full_name": "Meera S.",
            "email": "meera@example.org",
            "password": "Password123",
        },
    )

    # Unverified login blocked
    unverified_login = client.post(
        "/api/v1/auth/member/login",
        json={"email": "meera@example.org", "password": "Password123"},
    )
    assert unverified_login.status_code == 403

    # Wrong OTP rejected
    bad_otp = client.post(
        "/api/v1/auth/verify-email",
        json={"email": "meera@example.org", "token": "000000"},
    )
    assert bad_otp.status_code == 401

    # Resend returns generic 200 even for unknown email (no enumeration)
    resend_unknown = client.post(
        "/api/v1/auth/verify-email/resend",
        json={"email": "nobody@example.org"},
    )
    assert resend_unknown.status_code == 200

    # Valid OTP verifies email and returns RS256 session token
    ver = client.post(
        "/api/v1/auth/verify-email",
        json={"email": "meera@example.org", "token": "482910"},
    )
    assert ver.status_code == 200
    assert ver.json()["user"]["email_verified"] is True
    assert ver.json()["session"]["access_token"]

    # Wrong password rejected
    bad_login = client.post(
        "/api/v1/auth/member/login",
        json={"email": "meera@example.org", "password": "WrongPassword9"},
    )
    assert bad_login.status_code == 401

    # Valid login succeeds
    good_login = client.post(
        "/api/v1/auth/member/login",
        json={"email": "meera@example.org", "password": "Password123"},
    )
    assert good_login.status_code == 200
    token = good_login.json()["session"]["access_token"]

    # Protected /auth/me with RS256 JWKS token succeeds
    me = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200
    assert me.json()["user"]["email"] == "meera@example.org"
    assert me.json()["user"]["role"] == "member"
    assert me.json()["staff_context"] is None


def test_unauthorized_and_invalid_jwt_access_rejected(phase2_env):
    client = phase2_env.client
    token, user = _register_and_verify(
        client, email="ravi@example.org", password="Password123", full_name="Ravi P."
    )

    # Missing token
    assert client.get("/api/v1/auth/me").status_code == 401
    assert client.get("/api/v1/members/me").status_code == 401
    assert client.patch("/api/v1/members/me", json={"full_name": "X"}).status_code == 401

    # Malformed token
    assert (
        client.get("/api/v1/auth/me", headers={"Authorization": "Bearer not-a-jwt"}).status_code
        == 401
    )

    # Expired RS256 token
    expired_jwt = phase2_env.auth_gw.issue_jwt(
        user_id=UUID(user["id"]),
        email=user["email"],
        expires_delta=timedelta(minutes=-5),
    )
    assert (
        client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {expired_jwt}"}).status_code
        == 401
    )

    # Wrong issuer RS256 token
    wrong_iss_jwt = phase2_env.auth_gw.issue_jwt(
        user_id=UUID(user["id"]),
        email=user["email"],
        issuer="https://evil.supabase.co/auth/v1",
    )
    assert (
        client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {wrong_iss_jwt}"}).status_code
        == 401
    )

    # Deactivated account rejected with 403
    phase2_env.profile_repo.profiles[UUID(user["id"])].is_active = False
    assert (
        client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {token}"}).status_code
        == 403
    )


def test_member_self_profile_availability_and_cross_user_isolation(phase2_env):
    client = phase2_env.client
    token_a, user_a = _register_and_verify(
        client, email="usera@example.org", password="Password123", full_name="User A"
    )
    token_b, user_b = _register_and_verify(
        client, email="userb@example.org", password="Password123", full_name="User B"
    )

    # Cross-user IDOR attempt: User A tries to read User B's profile by ID -> 403 Forbidden
    idor = client.get(
        f"/api/v1/members/{user_b['id']}",
        headers={"Authorization": f"Bearer {token_a}"},
    )
    assert idor.status_code == 403

    # Self lookup by ID allowed
    self_lookup = client.get(
        f"/api/v1/members/{user_a['id']}",
        headers={"Authorization": f"Bearer {token_a}"},
    )
    assert self_lookup.status_code == 200
    assert self_lookup.json()["id"] == user_a["id"]

    # Mass-assignment / role escalation attempt on PATCH /members/me -> 422 rejected
    escalate = client.patch(
        "/api/v1/members/me",
        headers={"Authorization": f"Bearer {token_a}"},
        json={"role": "hospital_admin", "email_verified": True},
    )
    assert escalate.status_code == 422

    # Valid profile update updates User A only
    upd = client.patch(
        "/api/v1/members/me",
        headers={"Authorization": f"Bearer {token_a}"},
        json={
            "full_name": "Arun Kumar",
            "phone": "+91 98765 00001",
            "area_name": "White Town, Puducherry",
            "latitude": 11.9338,
            "longitude": 79.8336,
            "alert_radius_km": 10,
        },
    )
    assert upd.status_code == 200
    assert upd.json()["full_name"] == "Arun Kumar"
    assert upd.json()["latitude"] == pytest.approx(11.9338)
    assert upd.json()["longitude"] == pytest.approx(79.8336)
    assert upd.json()["alert_radius_km"] == 10

    # User B remains completely untouched
    b_me = client.get("/api/v1/members/me", headers={"Authorization": f"Bearer {token_b}"})
    assert b_me.status_code == 200
    assert b_me.json()["full_name"] == "User B"
    assert b_me.json()["area_name"] is None

    # Availability update normalizes frontend Unicode minus ('O−') to 'O-'
    avail = client.patch(
        "/api/v1/members/me/availability",
        headers={"Authorization": f"Bearer {token_a}"},
        json={
            "blood_group": "O\u2212",
            "available_to_donate": True,
            "alerts_enabled": True,
            "alert_radius_km": 15,
        },
    )
    assert avail.status_code == 200
    assert avail.json()["blood_group"] == "O-"
    assert avail.json()["donor_profile_completed"] is True
    assert avail.json()["available_to_donate"] is True
    assert avail.json()["alert_radius_km"] == 15

    # Invalid radius rejected
    bad_radius = client.patch(
        "/api/v1/members/me/availability",
        headers={"Authorization": f"Bearer {token_a}"},
        json={"alert_radius_km": 99},
    )
    assert bad_radius.status_code == 422

    # Security preferences update
    sec = client.patch(
        "/api/v1/members/me/security",
        headers={"Authorization": f"Bearer {token_a}"},
        json={"sign_in_alerts": False, "two_step_method": "email"},
    )
    assert sec.status_code == 200
    assert sec.json()["sign_in_alerts"] is False
    assert sec.json()["two_step_method"] == "email"


def test_password_reset_change_and_logout(phase2_env):
    client = phase2_env.client
    token, user = _register_and_verify(
        client, email="priya@example.org", password="Password123", full_name="Priya M."
    )

    # Password reset request returns identical generic response for registered & unknown emails
    req1 = client.post("/api/v1/auth/password-reset/request", json={"email": "priya@example.org"})
    req2 = client.post("/api/v1/auth/password-reset/request", json={"email": "unknown@example.org"})
    assert req1.status_code == 200
    assert req2.status_code == 200
    assert req1.json()["message"] == req2.json()["message"]

    # Confirm reset with invalid token fails (401)
    bad_confirm = client.post(
        "/api/v1/auth/password-reset/confirm",
        json={"recovery_token": "invalid.recovery.token.value", "new_password": "NewPassword1"},
    )
    assert bad_confirm.status_code == 401

    # Normal login access token MUST NOT be accepted as a password recovery token (401)
    normal_access_as_recovery = client.post(
        "/api/v1/auth/password-reset/confirm",
        json={"recovery_token": token, "new_password": "NewPassword1"},
    )
    assert normal_access_as_recovery.status_code == 401

    # Token without amr recovery claim MUST NOT be accepted (401)
    no_amr_jwt = phase2_env.auth_gw.issue_jwt(
        user_id=UUID(user["id"]), email=user["email"], amr_method=None
    )
    assert (
        client.post(
            "/api/v1/auth/password-reset/confirm",
            json={"recovery_token": no_amr_jwt, "new_password": "NewPassword1"},
        ).status_code
        == 401
    )

    # Confirm reset with valid RS256 recovery token updates password
    recovery_jwt = phase2_env.auth_gw.issue_jwt(
        user_id=UUID(user["id"]), email=user["email"], amr_method="recovery"
    )
    # Recovery token MUST NOT be accepted for general authenticated API access
    assert (
        client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {recovery_jwt}"}).status_code
        == 401
    )
    assert (
        client.get("/api/v1/members/me", headers={"Authorization": f"Bearer {recovery_jwt}"}).status_code
        == 401
    )

    good_confirm = client.post(
        "/api/v1/auth/password-reset/confirm",
        json={"recovery_token": recovery_jwt, "new_password": "NewPassword1"},
    )
    assert good_confirm.status_code == 200

    # Login with new password works; old password rejected
    assert (
        client.post(
            "/api/v1/auth/member/login",
            json={"email": "priya@example.org", "password": "Password123"},
        ).status_code
        == 401
    )
    login2 = client.post(
        "/api/v1/auth/member/login",
        json={"email": "priya@example.org", "password": "NewPassword1"},
    )
    assert login2.status_code == 200
    new_token = login2.json()["session"]["access_token"]

    # Authenticated password change rejects wrong current password
    bad_change = client.post(
        "/api/v1/auth/password/change",
        headers={"Authorization": f"Bearer {new_token}"},
        json={"current_password": "WrongPassword1", "new_password": "FinalPassword2"},
    )
    assert bad_change.status_code == 401

    # Valid password change succeeds
    good_change = client.post(
        "/api/v1/auth/password/change",
        headers={"Authorization": f"Bearer {new_token}"},
        json={"current_password": "NewPassword1", "new_password": "FinalPassword2"},
    )
    assert good_change.status_code == 200

    # Logout succeeds
    logout_res = client.post(
        "/api/v1/auth/logout",
        headers={"Authorization": f"Bearer {new_token}"},
        json={"scope": "others"},
    )
    assert logout_res.status_code == 200
    assert (new_token, "others") in phase2_env.auth_gw.signed_out_tokens


def test_openapi_endpoint_count_and_no_secret_exposure(phase2_env):
    schema = phase2_env.client.get("/openapi.json").json()
    paths = schema["paths"]

    expected_phase2_operations = {
        ("/api/v1/health", "get"),
        ("/api/v1/auth/member/register", "post"),
        ("/api/v1/auth/member/login", "post"),
        ("/api/v1/auth/verify-email", "post"),
        ("/api/v1/auth/verify-email/resend", "post"),
        ("/api/v1/auth/password-reset/request", "post"),
        ("/api/v1/auth/password-reset/confirm", "post"),
        ("/api/v1/auth/password/change", "post"),
        ("/api/v1/auth/logout", "post"),
        ("/api/v1/auth/me", "get"),
        ("/api/v1/members/me", "get"),
        ("/api/v1/members/me", "patch"),
        ("/api/v1/members/me/availability", "patch"),
        ("/api/v1/members/me/security", "patch"),
        ("/api/v1/members/{member_id}", "get"),
    }
    present_operations = {
        (path, method)
        for path, methods in paths.items()
        for method in methods
    }
    assert expected_phase2_operations.issubset(present_operations)

    serialized = str(schema)
    assert "super-secret-service-role-key-never-leak" not in serialized
