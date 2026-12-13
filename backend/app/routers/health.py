"""Health check router."""

from fastapi import APIRouter, Depends, Request

from app.config import Settings, get_settings
from app.schemas.health import HealthResponse

router = APIRouter(prefix="/api", tags=["health"])


def get_app_settings(request: Request) -> Settings:
    """Return app-scoped settings if set on app.state, else global settings."""
    return getattr(request.app.state, "settings", get_settings())


@router.get("/health", response_model=HealthResponse)
def read_health(settings: Settings = Depends(get_app_settings)) -> HealthResponse:
    """Return service readiness metadata."""
    return HealthResponse(
        status="ok",
        service=settings.service_name,
        version=settings.app_version,
        environment=settings.environment,
    )
