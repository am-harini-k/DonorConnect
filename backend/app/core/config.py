"""Application configuration loaded from environment variables."""

from functools import lru_cache
from typing import Literal

from pydantic import Field, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


PLACEHOLDER_VALUES = {
    "",
    "your-supabase-anon-key",
    "your-supabase-anon-or-publishable-key",
    "your-supabase-service-role-key",
    "your-supabase-service-role-or-secret-key",
    "replace-with-at-least-32-char-supabase-jwt-secret",
    "https://your-project-ref.supabase.co",
}


class Settings(BaseSettings):
    """Typed environment settings for BloodFlow backend."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    app_env: Literal["development", "test", "production"] = "development"
    app_name: str = "BloodFlow API"
    app_version: str = "0.1.0"
    debug: bool = False

    host: str = "0.0.0.0"
    port: int = 8000
    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    supabase_url: str = Field(default="")
    supabase_anon_key: str = Field(default="")
    supabase_service_role_key: str = Field(default="")

    supabase_jwt_secret: str = Field(default="")
    supabase_jwks_url: str = Field(default="")
    supabase_jwt_audience: str = "authenticated"
    supabase_jwt_issuer: str = Field(default="")

    database_url: str = Field(default="")

    @property
    def cors_origins_list(self) -> list[str]:
        """Return parsed, non-empty CORS origin URLs."""
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    @property
    def is_supabase_configured(self) -> bool:
        """True only when non-placeholder Supabase URL and anon key are set."""
        return (
            self.supabase_url not in PLACEHOLDER_VALUES
            and self.supabase_anon_key not in PLACEHOLDER_VALUES
            and self.supabase_url.startswith("https://")
        )

    @property
    def is_database_configured(self) -> bool:
        """True when a non-placeholder database URL is provided."""
        return bool(self.database_url) and "your-project-ref" not in self.database_url

    @property
    def effective_jwks_url(self) -> str:
        """Return explicit JWKS URL or derive it from SUPABASE_URL."""
        if self.supabase_jwks_url and "your-project-ref" not in self.supabase_jwks_url:
            return self.supabase_jwks_url
        if self.supabase_url and self.supabase_url not in PLACEHOLDER_VALUES:
            return f"{self.supabase_url.rstrip('/')}/auth/v1/.well-known/jwks.json"
        return ""

    @property
    def effective_jwt_issuer(self) -> str:
        """Return explicit JWT issuer or derive it from SUPABASE_URL."""
        if self.supabase_jwt_issuer and "your-project-ref" not in self.supabase_jwt_issuer:
            return self.supabase_jwt_issuer
        if self.supabase_url and self.supabase_url not in PLACEHOLDER_VALUES:
            return f"{self.supabase_url.rstrip('/')}/auth/v1"
        return ""

    @model_validator(mode="after")
    def validate_production_security(self) -> "Settings":
        """Enforce strict security invariants when running in production."""
        origins = self.cors_origins_list
        if "*" in origins:
            raise ValueError("Wildcard '*' CORS origin is not allowed with credentials.")

        if self.app_env == "production":
            if self.debug:
                raise ValueError("DEBUG must be false in production.")
            if not self.is_supabase_configured:
                raise ValueError("Valid SUPABASE_URL and SUPABASE_ANON_KEY are required in production.")
            if self.supabase_service_role_key in PLACEHOLDER_VALUES:
                raise ValueError("Valid SUPABASE_SERVICE_ROLE_KEY is required in production.")
            has_hs256 = self.supabase_jwt_secret not in PLACEHOLDER_VALUES and len(self.supabase_jwt_secret) >= 32
            has_jwks = bool(self.effective_jwks_url)
            if not (has_hs256 or has_jwks):
                raise ValueError("Production requires SUPABASE_JWT_SECRET (>=32 chars) or SUPABASE_JWKS_URL.")
            if not origins:
                raise ValueError("CORS_ORIGINS must specify at least one origin in production.")

        return self


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Return cached application settings instance."""
    return Settings()
