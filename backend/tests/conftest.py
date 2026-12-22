"""Shared pytest fixtures for BloodFlow backend tests."""

import pytest
from fastapi.testclient import TestClient

from app.core.config import Settings
from app.main import create_app


@pytest.fixture
def test_settings() -> Settings:
    """Return isolated test settings that do not require real Supabase credentials."""
    return Settings(
        app_env="test",
        debug=False,
        cors_origins="http://localhost:5173",
        supabase_url="",
        supabase_anon_key="",
        supabase_service_role_key="",
        supabase_jwt_secret="test-jwt-secret-at-least-32-characters-long",
        supabase_jwt_audience="authenticated",
        supabase_jwt_issuer="https://test-project.supabase.co/auth/v1",
        database_url="",
    )


@pytest.fixture
def client(test_settings: Settings) -> TestClient:
    """Return a FastAPI TestClient wired with test settings."""
    app = create_app(custom_settings=test_settings)
    with TestClient(app) as test_client:
        yield test_client
