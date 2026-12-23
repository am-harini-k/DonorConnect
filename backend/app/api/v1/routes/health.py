"""Health check routes for service readiness and configuration status."""

from fastapi import APIRouter, Depends
import psycopg

from app.core.config import Settings, get_settings

router = APIRouter(tags=["health"])


@router.get("/health")
async def health_check(settings: Settings = Depends(get_settings)) -> dict[str, object]:
    """Return service health, configuration readiness, and live database status."""
    database_connected: bool | None = None
    if settings.app_env != "test" and settings.is_database_configured:
        try:
            with psycopg.connect(settings.database_url, connect_timeout=5) as conn:
                with conn.cursor() as cur:
                    cur.execute("SELECT 1")
                    cur.fetchone()
            database_connected = True
        except Exception:
            database_connected = False

    return {
        "status": "ok",
        "service": settings.app_name,
        "version": settings.app_version,
        "environment": settings.app_env,
        "supabase_configured": settings.is_supabase_configured,
        "database_configured": settings.is_database_configured,
        "database_connected": database_connected,
    }
