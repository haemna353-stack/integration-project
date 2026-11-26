"""Pydantic schemas for API requests and responses."""
from typing import List, Literal, Optional
from pydantic import BaseModel, Field, ConfigDict


class RecommendRequest(BaseModel):
    """Request model for personalized recommendations."""
    user_id: str = Field(..., description="User ID to get recommendations for")
    k: int = Field(default=20, ge=1, le=100, description="Number of recommendations to return")
    context: Optional[dict] = Field(default=None, description="Context for recommendations: home or product with category")

class SimilarRequest(BaseModel):
    """Request model for similar products."""
    product_id: str = Field(..., description="Product ID to find similar items for")
    k: int = Field(default=10, ge=1, le=50, description="Number of similar products to return")


class RecommendationItem(BaseModel):
    """Single recommendation item."""
    product_id: str = Field(..., description="Product ID")
    score: float = Field(..., description="Recommendation score")
    algorithm: str = Field(..., description="Algorithm used for this recommendation")


class RecommendResponse(BaseModel):
    """Response model for recommendations."""
    recommendations: List[RecommendationItem] = Field(default_factory=list, description="List of recommendations")
    user_id: str = Field(default="", description="Requested user ID")
    model: str = Field(default="hybrid", description="Model used: hybrid, cold_start_popular, cold_start_category")


class SimilarProductItem(BaseModel):
    """Single similar product item."""
    product_id: str = Field(..., description="Product ID")
    score: float = Field(..., description="Similarity score")
    algorithm: str = Field(default="content", description="Algorithm used")


class SimilarResponse(BaseModel):
    """Response model for similar products."""
    similar_products: List[SimilarProductItem] = Field(default_factory=list, description="List of similar products")
    product_id: str = Field(default="", description="Requested product ID")

class HealthResponse(BaseModel):
    """Health check response."""
    status: str = Field(..., description="Service status")
    version: str = Field(default="1.0.0", description="API version")
    models_loaded: bool = Field(default=False, description="Whether models are loaded")


class ModelInfoResponse(BaseModel):
    """Model info response."""
    content_based_loaded: bool = Field(..., description="Whether content-based model is loaded")
    collaborative_loaded: bool = Field(..., description="Whether collaborative model is loaded")
    hybrid_loaded: bool = Field(..., description="Whether hybrid model is loaded")
    model_version: str = Field(default="1.0.0", description="Model version")


class ErrorResponse(BaseModel):
    """Error response model."""
    detail: str = Field(..., description="Error message")
    model_config = ConfigDict(extra="allow")