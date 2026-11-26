"""Pytest configuration and fixtures for FastAPI recommender tests."""
import json
from pathlib import Path
from typing import Generator

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.services.model_loader import ModelLoader


@pytest.fixture(scope="session")
def model_dir() -> Path:
    """Return the model directory path."""
    return Path(__file__).parent.parent / "models"


@pytest.fixture(scope="session")
def model_loader(model_dir: Path) -> ModelLoader:
    """Create and load a ModelLoader instance."""
    loader = ModelLoader(model_dir)
    loader.load_all()
    return loader


@pytest.fixture(scope="module")
def client() -> Generator[TestClient, None, None]:
    """Create a TestClient for the FastAPI app."""
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture(scope="session")
def sample_user_ids(model_loader: ModelLoader) -> list[str]:
    """Get sample user IDs from the collaborative model."""
    if model_loader.collab_user_id_to_idx:
        return list(model_loader.collab_user_id_to_idx.keys())[:5]
    return ["693516", "829044", "1000000", "1234567", "2000000"]


@pytest.fixture(scope="session")
def sample_product_ids(model_loader: ModelLoader) -> list[str]:
    """Get sample product IDs from the content-based model."""
    if model_loader.content_item_id_to_idx:
        return list(model_loader.content_item_id_to_idx.keys())[:5]
    return ["3", "4", "6", "10", "15"]


@pytest.fixture(scope="session")
def popular_items(model_loader: ModelLoader) -> list[str]:
    """Get popular item IDs from the hybrid model."""
    if model_loader.popular_items:
        return model_loader.popular_items[:10]
    return ["461686", "5411", "257040", "187946", "309778"]
