"""Recommendation API endpoints."""
import logging
from typing import List, Optional
import numpy as np
from fastapi import APIRouter, HTTPException, Request
from scipy.sparse import csr_matrix

from app.models.schemas import RecommendRequest, RecommendResponse, RecommendationItem

logger = logging.getLogger(__name__)

router = APIRouter()


def get_content_based_recommendations(
    loader, user_id: str, k: int
) -> List[RecommendationItem]:
    """Get content-based recommendations for a user."""
    # For content-based, we'd typically use user's interaction history
    # Since we don't have user profile in content-based, return popular items as fallback
    # This is a simplified implementation
    try:
        # Get user's interaction history from user_item_matrix
        if loader.user_item_matrix is not None and user_id in loader.collab_user_id_to_idx:
            user_idx = loader.collab_user_id_to_idx[user_id]
            user_interactions = loader.user_item_matrix[user_idx].toarray().flatten()
            interacted_items = user_interactions.nonzero()[0]
            
            if len(interacted_items) > 0 and loader.content_item_similarity is not None:
                # Aggregate similarity from interacted items
                scores = np.zeros(loader.content_item_similarity.shape[0])
                for item_idx in interacted_items:
                    if item_idx < loader.content_item_similarity.shape[0]:
                        sim_row = loader.content_item_similarity[item_idx].toarray().flatten()
                        scores += sim_row
                
                # Remove already interacted items
                scores[interacted_items] = -1
                
                # Get top-k
                top_indices = np.argpartition(scores, -k)[-k:]
                top_indices = top_indices[np.argsort(scores[top_indices])][::-1]
                
                recommendations = []
                for idx in top_indices:
                    if scores[idx] > 0 and idx in loader.content_idx_to_item_id:
                        recommendations.append(RecommendationItem(
                            product_id=loader.content_idx_to_item_id[idx],
                            score=float(scores[idx]),
                            algorithm="content"
                        ))
                return recommendations
    except Exception as e:
        logger.warning(f"Content-based recommendation failed for user {user_id}: {e}")
    
    # Fallback to popular items
    return get_popular_recommendations(loader, k)


def get_collaborative_recommendations(
    loader, user_id: str, k: int
) -> List[RecommendationItem]:
    """Get collaborative filtering recommendations for a user."""
    try:
        if user_id not in loader.collab_user_id_to_idx:
            return []
        
        user_idx = loader.collab_user_id_to_idx[user_id]
        
        if loader.user_item_matrix is None or loader.collab_item_similarity is None:
            return []
        
        # Get user's interactions
        user_interactions = loader.user_item_matrix[user_idx].toarray().flatten()
        interacted_items = user_interactions.nonzero()[0]
        
        if len(interacted_items) == 0:
            return []
        
        # Compute scores using item similarity
        scores = np.zeros(loader.collab_item_similarity.shape[0])
        for item_idx in interacted_items:
            if item_idx < loader.collab_item_similarity.shape[0]:
                sim_row = loader.collab_item_similarity[item_idx].toarray().flatten()
                scores += sim_row * user_interactions[item_idx]
        
        # Remove already interacted items
        scores[interacted_items] = -1
        
        # Get top-k
        top_indices = np.argpartition(scores, -k)[-k:]
        top_indices = top_indices[np.argsort(scores[top_indices])][::-1]
        
        recommendations = []
        for idx in top_indices:
            if scores[idx] > 0 and idx in loader.collab_idx_to_item_id:
                recommendations.append(RecommendationItem(
                    product_id=loader.collab_idx_to_item_id[idx],
                    score=float(scores[idx]),
                    algorithm="collaborative"
                ))
        return recommendations
    except Exception as e:
        logger.warning(f"Collaborative recommendation failed for user {user_id}: {e}")
        return []


def get_hybrid_recommendations(
    loader, user_id: str, k: int, alpha: float
) -> List[RecommendationItem]:
    """Get hybrid recommendations combining content-based and collaborative."""
    content_recs = get_content_based_recommendations(loader, user_id, k * 2)
    collab_recs = get_collaborative_recommendations(loader, user_id, k * 2)
    
    # Combine scores
    combined_scores = {}
    
    for rec in content_recs:
        combined_scores[rec.product_id] = combined_scores.get(rec.product_id, 0) + (1 - alpha) * rec.score
    
    for rec in collab_recs:
        combined_scores[rec.product_id] = combined_scores.get(rec.product_id, 0) + alpha * rec.score
    
    # Sort and get top-k
    sorted_items = sorted(combined_scores.items(), key=lambda x: x[1], reverse=True)[:k]
    
    return [
        RecommendationItem(product_id=pid, score=score, algorithm="hybrid")
        for pid, score in sorted_items
    ]


def get_popular_recommendations(loader, k: int) -> List[RecommendationItem]:
    """Get popular items as fallback."""
    recommendations = []
    for item in loader.popular_items[:k]:
        if isinstance(item, dict):
            recommendations.append(RecommendationItem(
                product_id=item.get("product_id", item.get("item_id", "")),
                score=item.get("score", item.get("popularity", 1.0)),
                algorithm="popular"
            ))
        elif isinstance(item, str):
            recommendations.append(RecommendationItem(
                product_id=item,
                score=1.0,
                algorithm="popular"
            ))
        elif isinstance(item, (int, float)):
            recommendations.append(RecommendationItem(
                product_id=str(item),
                score=1.0,
                algorithm="popular"
            ))
    return recommendations


def get_category_recommendations(loader, category: str, k: int) -> List[RecommendationItem]:
    """Get top items for a category (product detail context)."""
    recommendations = []
    if category and loader.category_top_items:
        cat_items = loader.category_top_items.get(category, [])
        for item in cat_items[:k]:
            if isinstance(item, (int, float)):
                recommendations.append(RecommendationItem(
                    product_id=str(item),
                    score=1.0,
                    algorithm="category"
                ))
            elif isinstance(item, str):
                recommendations.append(RecommendationItem(
                    product_id=item,
                    score=1.0,
                    algorithm="category"
                ))
            elif isinstance(item, dict):
                recommendations.append(RecommendationItem(
                    product_id=item.get("product_id", item.get("item_id", "")),
                    score=item.get("score", item.get("popularity", 1.0)),
                    algorithm="category"
                ))
    return recommendations


@router.post("", response_model=RecommendResponse)
async def recommend(request: RecommendRequest, http_request: Request) -> RecommendResponse:
    """Get personalized recommendations for a user."""
    loader = http_request.app.state.model_loader
    
    if loader is None or not http_request.app.state.models_loaded:
        raise HTTPException(status_code=503, detail="Models not loaded")
    
    user_id = request.user_id
    k = request.k
    alpha = loader.alpha
    context = request.context
    
    logger.info(f"Generating recommendations for user {user_id}, k={k}, context={context}")
    
    # Check if user exists in collaborative model (existing user)
    is_existing_user = user_id in loader.collab_user_id_to_idx
    
    if is_existing_user:
        # Existing user - use hybrid
        if loader.hybrid_loaded and loader.content_based_loaded and loader.collaborative_loaded:
            recommendations = get_hybrid_recommendations(loader, user_id, k, alpha)
            model_used = "hybrid"
        elif loader.collaborative_loaded:
            recommendations = get_collaborative_recommendations(loader, user_id, k)
            model_used = "collaborative"
        elif loader.content_based_loaded:
            recommendations = get_content_based_recommendations(loader, user_id, k)
            model_used = "content"
        else:
            recommendations = get_popular_recommendations(loader, k)
            model_used = "popular"
    else:
        # Cold start - new user
        if context and isinstance(context, dict) and context.get("type") == "product":
            # Product detail page - use category-based recommendations
            category = context.get("category", "0")
            recommendations = get_category_recommendations(loader, category, k)
            model_used = "cold_start_category"
            logger.info(f"Cold start (product context): using category {category} top items")
        else:
            # Home page - use popular items
            recommendations = get_popular_recommendations(loader, k)
            model_used = "cold_start_popular"
            logger.info("Cold start (home context): using popular items")
    
    # If no recommendations, fallback to popular
    if not recommendations:
        recommendations = get_popular_recommendations(loader, k)
        model_used = "popular"
    
    logger.info(f"Returning {len(recommendations)} recommendations for user {user_id}")
    return RecommendResponse(
        recommendations=recommendations[:k],
        user_id=user_id,
        model=model_used
    )