"""Top-level v1 API router."""

from fastapi import APIRouter

from app.api.v1.routes.auth import router as auth_router
from app.api.v1.routes.health import router as health_router
from app.api.v1.routes.hospital import router as hospital_router
from app.api.v1.routes.hospital_staff import router as hospital_staff_router
from app.api.v1.routes.members import router as members_router
from app.api.v1.routes.staff import router as staff_router

api_router = APIRouter()
api_router.include_router(health_router)
api_router.include_router(auth_router)
api_router.include_router(members_router)
api_router.include_router(staff_router)
api_router.include_router(hospital_router)
api_router.include_router(hospital_staff_router)
