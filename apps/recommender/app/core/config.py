"""Configuration settings for the recommender service."""
from pathlib import Path
from typing import Literal

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    # Model directory path
    MODEL_DIR: Path = Field(default=Path("models"), description="Directory containing model artifacts")

    # Hybrid model alpha weight (content-based vs collaborative)
    ALPHA: float = Field(default=0.0, ge=0.0, le=1.0, description="Weight for content-based in hybrid")

    # Default top-k for recommendations
    TOP_K_DEFAULT: int = Field(default=20, ge=1, le=100, description="Default number of recommendations")

    # Service settings
    HOST: str = Field(default="0.0.0.0", description="Host to bind")
    PORT: int = Field(default=8000, description="Port to bind")
    LOG_LEVEL: str = Field(default="info", description="Logging level")

    # Model file names
    TFIDF_VECTORIZER_FILE: str = Field(default="tfidf_vectorizer.pkl", description="TF-IDF vectorizer file")
    CONTENT_SIM_FILE: str = Field(default="item_similarity.npz", description="Content-based item similarity file")
    CONTENT_ITEM_IDX_FILE: str = Field(default="item_id_to_idx.json", description="Content-based item ID to index map")
    COLLAB_SIM_FILE: str = Field(default="item_similarity.npz", description="Collaborative item similarity file")
    COLLAB_USER_IDX_FILE: str = Field(default="user_id_to_idx.json", description="Collaborative user ID to index map")
    COLLAB_ITEM_IDX_FILE: str = Field(default="item_id_to_idx.json", description="Collaborative item ID to index map")
    USER_ITEM_MATRIX_FILE: str = Field(default="user_item_matrix.npz", description="User-item interaction matrix")
    ALPHA_FILE: str = Field(default="alpha.json", description="Hybrid alpha weight file")
    POPULAR_ITEMS_FILE: str = Field(default="popular_items.json", description="Popular items file")
    CATEGORY_TOP_ITEMS_FILE: str = Field(default="category_top_items.json", description="Category top items file")


settings = Settings()