"""Phase 1 tests: project setup, config security, JWT verification, and SQL migrations."""

from datetime import datetime, timedelta, timezone
from pathlib import Path

import jwt
import pytest
from pydantic import ValidationError

from app.core.config import Settings
from app.core.security import (
    JWTVerificationError,
    generate_invite_token,
    verify_supabase_jwt,
    verify_token_hash,
)
from app.models.enums import (
    BloodGroup,
    HospitalStaffRole,
    InvitationStatus,
    StaffApprovalStatus,
    UserRole,
)

BACKEND_ROOT = Path(__file__).resolve().parent.parent
MIGRATIONS_DIR = BACKEND_ROOT / "migrations"


def test_health_endpoint_works_without_supabase(client):
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    payload = response.json()
    assert payload["status"] == "ok"
    assert payload["service"] == "BloodFlow API"
    assert payload["environment"] == "test"
    assert payload["supabase_configured"] is False
    assert payload["database_configured"] is False

    # Security headers must be present on API responses
    assert response.headers["x-content-type-options"] == "nosniff"
    assert response.headers["x-frame-options"] == "DENY"
    assert response.headers["referrer-policy"] == "strict-origin-when-cross-origin"
    assert response.headers["cache-control"] == "no-store"


def test_settings_rejects_wildcard_cors():
    with pytest.raises(ValidationError, match="Wildcard"):
        Settings(app_env="development", cors_origins="*")


def test_settings_requires_real_secrets_in_production():
    with pytest.raises(ValidationError, match="SUPABASE_URL"):
        Settings(
            app_env="production",
            cors_origins="https://bloodflow.example.com",
            supabase_url="https://your-project-ref.supabase.co",
            supabase_anon_key="your-supabase-anon-key",
        )


def test_jwt_verification_accepts_valid_token(test_settings: Settings):
    now = datetime.now(timezone.utc)
    token = jwt.encode(
        {
            "sub": "11111111-1111-1111-1111-111111111111",
            "aud": "authenticated",
            "iss": "https://test-project.supabase.co/auth/v1",
            "exp": now + timedelta(minutes=15),
            "iat": now,
            "email": "member@example.org",
        },
        test_settings.supabase_jwt_secret,
        algorithm="HS256",
    )

    claims = verify_supabase_jwt(token, test_settings)
    assert claims["sub"] == "11111111-1111-1111-1111-111111111111"
    assert claims["email"] == "member@example.org"


def test_jwt_verification_rejects_expired_token(test_settings: Settings):
    now = datetime.now(timezone.utc)
    token = jwt.encode(
        {
            "sub": "11111111-1111-1111-1111-111111111111",
            "aud": "authenticated",
            "iss": "https://test-project.supabase.co/auth/v1",
            "exp": now - timedelta(minutes=1),
        },
        test_settings.supabase_jwt_secret,
        algorithm="HS256",
    )

    with pytest.raises(JWTVerificationError, match="Invalid or expired"):
        verify_supabase_jwt(token, test_settings)


def test_jwt_verification_rejects_wrong_secret_and_audience(test_settings: Settings):
    now = datetime.now(timezone.utc)
    wrong_secret_token = jwt.encode(
        {
            "sub": "11111111-1111-1111-1111-111111111111",
            "aud": "authenticated",
            "iss": "https://test-project.supabase.co/auth/v1",
            "exp": now + timedelta(minutes=10),
        },
        "completely-different-secret-key-123456",
        algorithm="HS256",
    )
    with pytest.raises(JWTVerificationError):
        verify_supabase_jwt(wrong_secret_token, test_settings)

    wrong_aud_token = jwt.encode(
        {
            "sub": "11111111-1111-1111-1111-111111111111",
            "aud": "anon",
            "iss": "https://test-project.supabase.co/auth/v1",
            "exp": now + timedelta(minutes=10),
        },
        test_settings.supabase_jwt_secret,
        algorithm="HS256",
    )
    with pytest.raises(JWTVerificationError):
        verify_supabase_jwt(wrong_aud_token, test_settings)


def test_jwt_verification_rejects_alg_none(test_settings: Settings):
    alg_none_token = jwt.encode(
        {
            "sub": "11111111-1111-1111-1111-111111111111",
            "aud": "authenticated",
            "exp": datetime.now(timezone.utc) + timedelta(minutes=10),
        },
        key="",
        algorithm="none",
    )
    with pytest.raises(JWTVerificationError, match="Unsupported"):
        verify_supabase_jwt(alg_none_token, test_settings)


def test_invite_token_hashing_and_verification():
    raw_token, token_hash = generate_invite_token()
    assert raw_token != token_hash
    assert len(token_hash) == 64
    assert verify_token_hash(raw_token, token_hash) is True
    assert verify_token_hash(raw_token + "tamper", token_hash) is False


def test_sql_migrations_present_and_complete():
    expected_files = [
        "001_extensions_and_enums.sql",
        "002_profiles_hospitals_staff.sql",
        "003_rls_policies.sql",
        "004_seed_dev_hospitals.sql",
    ]
    for filename in expected_files:
        path = MIGRATIONS_DIR / filename
        assert path.exists(), f"Missing migration file: {filename}"
        assert path.stat().st_size > 0

    sql_001 = (MIGRATIONS_DIR / "001_extensions_and_enums.sql").read_text(encoding="utf-8")
    assert "CREATE EXTENSION IF NOT EXISTS postgis" in sql_001
    assert "t.typnamespace = 'public'::regnamespace" in sql_001
    assert "user_role" in sql_001
    assert "staff_approval_status" in sql_001
    assert sql_001.count("END;\n$$;") == 5

    sql_002 = (MIGRATIONS_DIR / "002_profiles_hospitals_staff.sql").read_text(encoding="utf-8")
    for table in ("user_profiles", "hospitals", "hospital_staff", "staff_invitations", "audit_logs"):
        assert f"CREATE TABLE IF NOT EXISTS public.{table}" in sql_002
    assert "GEOGRAPHY(Point, 4326)" in sql_002
    assert "USING GIST (location)" in sql_002
    assert "protect_sensitive_profile_columns" in sql_002
    assert "SET search_path = pg_catalog, public" in sql_002
    assert "NEW.email IS DISTINCT FROM OLD.email" in sql_002
    assert "idx_user_profiles_email_lower" in sql_002
    assert "idx_staff_invitations_one_pending_per_email" in sql_002
    assert "chk_hospital_staff_no_self_approval" in sql_002
    assert "FROM PUBLIC, anon, authenticated;" in sql_002
    assert "TO service_role;" in sql_002

    sql_003 = (MIGRATIONS_DIR / "003_rls_policies.sql").read_text(encoding="utf-8")
    for table in ("user_profiles", "hospitals", "hospital_staff", "staff_invitations", "audit_logs"):
        assert f"ALTER TABLE public.{table} ENABLE ROW LEVEL SECURITY" in sql_003
    assert "FOR ALL" not in sql_003
    assert "is_approved_hospital_admin(hospital_id)" in sql_003
    assert "Approved hospital admins can view their hospital audit logs" in sql_003
    assert "REVOKE ALL ON public.staff_invitations FROM PUBLIC, anon, authenticated;" in sql_003


def test_backend_folder_structure_and_enums():
    expected_dirs = [
        BACKEND_ROOT / "app" / "core",
        BACKEND_ROOT / "app" / "models",
        BACKEND_ROOT / "app" / "schemas",
        BACKEND_ROOT / "app" / "services",
        BACKEND_ROOT / "app" / "api",
        BACKEND_ROOT / "migrations",
        BACKEND_ROOT / "tests",
    ]
    for directory in expected_dirs:
        assert directory.is_dir(), f"Missing expected directory: {directory}"

    assert (BACKEND_ROOT / "requirements.txt").is_file()
    assert (BACKEND_ROOT / ".env.example").is_file()

    assert UserRole.MEMBER.value == "member"
    assert HospitalStaffRole.HOSPITAL_ADMIN.value == "hospital_admin"
    assert StaffApprovalStatus.APPROVED.value == "approved"
    assert InvitationStatus.PENDING.value == "pending"
    assert BloodGroup.O_NEG.value == "O-"


def test_derived_supabase_jwks_and_issuer():
    cfg = Settings(
        app_env="test",
        supabase_url="https://exampleproject.supabase.co/",
        supabase_anon_key="dummy-publishable-key",
    )
    assert cfg.is_supabase_configured is True
    assert cfg.effective_jwks_url == "https://exampleproject.supabase.co/auth/v1/.well-known/jwks.json"
    assert cfg.effective_jwt_issuer == "https://exampleproject.supabase.co/auth/v1"
