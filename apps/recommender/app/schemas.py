# apps/recommender/app/schemas.py
# Pydantic schemas for ShopSense AI recommender API

from typing import Optional, Dict, Any, List
from pydantic import BaseModel, Field


class RecommendationItem(BaseModel):
    """Single recommendation item"""
    product_id: str = Field(..., description="Supabase product ID")
    score: float = Field(..., description="Recommendation score")
    algorithm: str = Field(..., description="Algorithm used: hybrid, content, collaborative, popular, category")


class RecommendationRequest(BaseModel):
    """Request for personalized recommendations"""
    user_id: str = Field(..., description="User ID (Supabase auth ID or RetailRocket visitor ID)")
    k: int = Field(default=10, ge=1, le=50, description="Number of recommendations to return")
    context: Optional[Dict[str, Any]] = Field(default=None, description="Context: home, product detail, etc.")


class RecommendationResponse(BaseModel):
    """Response with personalized recommendations"""
    recommendations: List[RecommendationItem] = Field(..., description="List of recommended products")
    user_id: str = Field(..., description="Requested user ID")
    model: str = Field(..., description="Model used: hybrid, cold_start_popular, cold_start_category")


class SimilarProductsRequest(BaseModel):
    """Request for similar products"""
    product_id: str = Field(..., description="Product ID (RetailRocket item ID)")
    k: int = Field(default=10, ge=1, le=50, description="Number of similar products to return")


class SimilarProductItem(BaseModel):
    """Single similar product item"""
    product_id: str = Field(..., description="RetailRocket item ID")
    score: float = Field(..., description="Similarity score")
    algorithm: str = Field(default="content_based", description="Algorithm used")


class SimilarProductsResponse(BaseModel):
    """Response with similar products"""
    similar_products: List[SimilarProductItem] = Field(..., description="List of similar products")
    product_id: str = Field(..., description="Requested product ID")


class HealthResponse(BaseModel):
    """Health check response"""
    status: str = Field(..., description="Service status")
    version: str = Field(default="1.0.0", description="API version")


class ModelInfoResponse(BaseModel):
    """Model loading status"""
    content_based_loaded: bool = Field(..., description="Content-based model loaded")
    collaborative_loaded: bool = Field(..., description="Collaborative model loaded")
    hybrid_loaded: bool = Field(..., description="Hybrid model loaded")
    model_version: str = Field(default="1.0.0", description="Model version")