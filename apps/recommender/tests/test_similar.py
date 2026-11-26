"""Tests for FastAPI /similar endpoint."""
import pytest
from fastapi.testclient import TestClient


def test_similar_existing_product(client: TestClient, sample_product_ids: list[str]):
    """POST /similar with existing product ID returns content-based similar."""
    product_id = sample_product_ids[0]
    response = client.post("/similar", json={"product_id": product_id, "k": 5})
    assert response.status_code == 200
    data = response.json()
    assert data["product_id"] == product_id
    assert "similar_products" in data
    assert isinstance(data["similar_products"], list)
    assert len(data["similar_products"]) <= 5
    for rec in data["similar_products"]:
        assert "product_id" in rec
        assert "score" in rec
        assert "algorithm" in rec
        assert rec["algorithm"] == "content"


def test_similar_missing_product(client: TestClient):
    """POST /similar with missing product ID returns empty list."""
    response = client.post("/similar", json={"product_id": "nonexistent_product_xyz", "k": 5})
    assert response.status_code == 200
    data = response.json()
    assert data["product_id"] == "nonexistent_product_xyz"
    assert "similar_products" in data
    assert data["similar_products"] == []


def test_similar_validates_k(client: TestClient):
    """POST /similar with k > 50 returns 422."""
    response = client.post("/similar", json={"product_id": "12345", "k": 100})
    assert response.status_code == 422


def test_similar_validates_k_zero(client: TestClient):
    """POST /similar with k <= 0 returns 422."""
    response = client.post("/similar", json={"product_id": "12345", "k": 0})
    assert response.status_code == 422


def test_similar_response_schema(client: TestClient, sample_product_ids: list[str]):
    """Validates response matches SimilarResponse schema."""
    product_id = sample_product_ids[0]
    response = client.post("/similar", json={"product_id": product_id, "k": 5})
    assert response.status_code == 200
    data = response.json()
    assert "product_id" in data
    assert "similar_products" in data
    for rec in data["similar_products"]:
        assert "product_id" in rec
        assert isinstance(rec["product_id"], str)
        assert "score" in rec
        assert isinstance(rec["score"], (int, float))
        assert 0 <= rec["score"] <= 1
        assert "algorithm" in rec
        assert rec["algorithm"] == "content"
