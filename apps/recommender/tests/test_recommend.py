"""Tests for FastAPI /recommend endpoint."""
import pytest
from fastapi.testclient import TestClient


def test_recommend_existing_user(client: TestClient, sample_user_ids: list[str]):
    """POST /recommend with existing user ID returns hybrid recommendations."""
    user_id = sample_user_ids[0]
    response = client.post("/recommend", json={"user_id": user_id, "k": 5})
    assert response.status_code == 200
    data = response.json()
    assert data["user_id"] == user_id
    assert "recommendations" in data
    assert isinstance(data["recommendations"], list)
    assert len(data["recommendations"]) <= 5
    for rec in data["recommendations"]:
        assert "product_id" in rec
        assert "score" in rec
        assert "algorithm" in rec
        assert rec["algorithm"] in ["hybrid", "content", "collaborative", "popular", "cold_start_popular", "cold_start_category"]


def test_recommend_new_user_home(client: TestClient):
    """POST /recommend with new user ID + no context returns popular items (cold_start_popular)."""
    response = client.post("/recommend", json={"user_id": "999999999", "k": 5})
    assert response.status_code == 200
    data = response.json()
    assert data["user_id"] == "999999999"
    assert "recommendations" in data
    for rec in data["recommendations"]:
        assert rec["algorithm"] in ["popular", "cold_start_popular"]


def test_recommend_new_user_product(client: TestClient, sample_product_ids: list[str]):
    """POST /recommend with new user ID + product context returns category items (cold_start_category)."""
    product_id = sample_product_ids[0]
    response = client.post("/recommend", json={"user_id": "999999999", "product_id": product_id, "k": 5})
    assert response.status_code == 200
    data = response.json()
    assert data["user_id"] == "999999999"
    assert "recommendations" in data


def test_recommend_missing_user(client: TestClient):
    """POST /recommend with invalid user ID falls back to popular."""
    response = client.post("/recommend", json={"user_id": "invalid_user_xyz", "k": 3})
    assert response.status_code == 200
    data = response.json()
    assert "recommendations" in data


def test_recommend_validates_k(client: TestClient):
    """POST /recommend with k > 100 returns 422."""
    response = client.post("/recommend", json={"user_id": "12345", "k": 101})
    assert response.status_code == 422


def test_recommend_validates_k_zero(client: TestClient):
    """POST /recommend with k <= 0 returns 422."""
    response = client.post("/recommend", json={"user_id": "12345", "k": 0})
    assert response.status_code == 422


def test_recommend_response_schema(client: TestClient):
    """Validates response matches RecommendResponse schema."""
    response = client.post("/recommend", json={"user_id": "12345", "k": 5})
    assert response.status_code == 200
    data = response.json()
    # Required fields
    assert "user_id" in data
    assert "recommendations" in data
    assert "model" in data
    # Recommendations structure
    for rec in data["recommendations"]:
        assert "product_id" in rec
        assert isinstance(rec["product_id"], str)
        assert "score" in rec
        assert isinstance(rec["score"], (int, float))
        assert 0 <= rec["score"] <= 1
        assert "algorithm" in rec
        assert isinstance(rec["algorithm"], str)