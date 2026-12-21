"""Supabase Auth/API client factory and PostgreSQL connection helpers."""

from functools import lru_cache

import httpx
import psycopg
from supabase import Client, ClientOptions, create_client

from app.core.config import PLACEHOLDER_VALUES, Settings

DEFAULT_AUTH_HTTP_TIMEOUT = httpx.Timeout(20.0, connect=10.0)


def _build_client_options() -> ClientOptions:
    """Create non-persistent Supabase ClientOptions with a resilient HTTP timeout."""
    return ClientOptions(
        auto_refresh_token=False,
        persist_session=False,
        httpx_client=httpx.Client(timeout=DEFAULT_AUTH_HTTP_TIMEOUT),
    )


def create_supabase_anon_client(settings: Settings) -> Client:
    """Create a Supabase client using the public/anon key (no session persistence)."""
    if not settings.is_supabase_configured:
        raise RuntimeError("Supabase URL and anon key are not configured.")
    return create_client(
        settings.supabase_url,
        settings.supabase_anon_key,
        options=_build_client_options(),
    )


def create_supabase_admin_client(settings: Settings) -> Client:
    """Create a server-side Supabase admin client using the service-role/secret key."""
    if (
        not settings.is_supabase_configured
        or settings.supabase_service_role_key in PLACEHOLDER_VALUES
        or not settings.supabase_service_role_key
    ):
        raise RuntimeError("Supabase service-role key is not configured.")
    return create_client(
        settings.supabase_url,
        settings.supabase_service_role_key,
        options=_build_client_options(),
    )


@lru_cache(maxsize=2)
def get_cached_supabase_anon_client(supabase_url: str, anon_key: str) -> Client:
    """Return a cached anon Supabase client keyed by credentials."""
    return create_client(
        supabase_url,
        anon_key,
        options=_build_client_options(),
    )


@lru_cache(maxsize=2)
def get_cached_supabase_admin_client(supabase_url: str, service_role_key: str) -> Client:
    """Return a cached service-role Supabase client keyed by credentials."""
    return create_client(
        supabase_url,
        service_role_key,
        options=_build_client_options(),
    )


def open_db_connection(settings: Settings) -> psycopg.Connection:
    """Open a PostgreSQL connection to Supabase PostgreSQL."""
    if not settings.is_database_configured:
        raise RuntimeError("DATABASE_URL is not configured.")
    return psycopg.connect(settings.database_url, connect_timeout=10)
