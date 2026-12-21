"""Health check routes for service readiness and configuration status."""

from fastapi import APIRouter, Depends

from app.core.config import Settings, get_settings

router = APIRouter(tags=["health"])


@router.get("/health")
async def health_check(settings: Settings = Depends(get_settings)) -> dict[str, object]:
    """Return service health and non-sensitive configuration readiness."""
    return {
        "status": "ok",
        "service": settings.app_name,
        "version": settings.app_version,
        "environment": settings.app_env,
        "supabase_configured": settings.is_supabase_configured,
        "database_configured": settings.is_database_configured,
    }
