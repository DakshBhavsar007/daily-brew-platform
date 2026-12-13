"""Tests for the health check endpoint and CORS configuration."""

from fastapi.testclient import TestClient

from app.config import Settings
from app.main import create_app


def test_health_endpoint_returns_ok() -> None:
    app = create_app(Settings(environment="test"))
    client = TestClient(app)

    response = client.get("/api/health")

    assert response.status_code == 200
    assert response.json() == {
        "status": "ok",
        "service": "daily-brew-api",
        "version": "0.1.0",
        "environment": "test",
    }


def test_cors_allows_configured_local_frontend_origin() -> None:
    app = create_app(Settings(cors_origins="http://localhost:5173"))
    client = TestClient(app)

    response = client.get(
        "/api/health",
        headers={"Origin": "http://localhost:5173"},
    )

    assert response.status_code == 200
    assert response.headers.get("access-control-allow-origin") == "http://localhost:5173"


def test_cors_blocks_unconfigured_origin() -> None:
    app = create_app(Settings(cors_origins="http://localhost:5173"))
    client = TestClient(app)

    response = client.get(
        "/api/health",
        headers={"Origin": "https://example.com"},
    )

    assert response.status_code == 200
    assert response.headers.get("access-control-allow-origin") is None
