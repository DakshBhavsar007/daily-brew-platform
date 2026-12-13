"""Health check response schema."""

from pydantic import BaseModel


class HealthResponse(BaseModel):
    """Response shape for GET /api/health."""

    status: str
    service: str
    version: str
    environment: str
