"""Tests for FastAPI health endpoints."""
import pytest
from fastapi.testclient import TestClient


def test_health_ok(client: TestClient):
    """GET /health returns 200 with models_loaded=true."""
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "healthy"
    assert data["models_loaded"] is True
    assert "version" in data


def test_model_info(client: TestClient):
    """GET /model-info returns correct model loading status."""
    response = client.get("/model-info")
    assert response.status_code == 200
    data = response.json()
    assert "content_based_loaded" in data
    assert "collaborative_loaded" in data
    assert "hybrid_loaded" in data
    assert "model_version" in data
    assert data["content_based_loaded"] is True
    assert data["collaborative_loaded"] is True
    assert data["hybrid_loaded"] is True