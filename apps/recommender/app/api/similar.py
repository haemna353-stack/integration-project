"""Similar products API endpoints."""
import logging
from typing import List
from fastapi import APIRouter, HTTPException, Request
import numpy as np

from app.models.schemas import SimilarRequest, SimilarResponse, SimilarProductItem

logger = logging.getLogger(__name__)

router = APIRouter()


def get_content_based_similar(
    loader, product_id: str, k: int
) -> List[SimilarProductItem]:
    """Get similar products using content-based similarity."""
    try:
        if product_id not in loader.content_item_id_to_idx:
            return []
        
        if loader.content_item_similarity is None:
            return []
        
        item_idx = loader.content_item_id_to_idx[product_id]
        
        if item_idx >= loader.content_item_similarity.shape[0]:
            return []
        
        # Get similarity row
        sim_row = loader.content_item_similarity[item_idx].toarray().flatten()
        
        # Set self-similarity to -1 to exclude
        sim_row[item_idx] = -1
        
        # Get top-k
        top_indices = np.argpartition(sim_row, -k)[-k:]
        top_indices = top_indices[np.argsort(sim_row[top_indices])][::-1]
        
        similar = []
        for idx in top_indices:
            if sim_row[idx] > 0 and idx in loader.content_idx_to_item_id:
                similar.append(SimilarProductItem(
                    product_id=loader.content_idx_to_item_id[idx],
                    score=float(sim_row[idx]),
                    algorithm="content"
                ))
        return similar
    except Exception as e:
        logger.warning(f"Content-based similar failed for product {product_id}: {e}")
        return []


def get_collaborative_similar(
    loader, product_id: str, k: int
) -> List[SimilarProductItem]:
    """Get similar products using collaborative filtering similarity."""
    try:
        if product_id not in loader.collab_item_id_to_idx:
            return []
        
        if loader.collab_item_similarity is None:
            return []
        
        item_idx = loader.collab_item_id_to_idx[product_id]
        
        if item_idx >= loader.collab_item_similarity.shape[0]:
            return []
        
        # Get similarity row
        sim_row = loader.collab_item_similarity[item_idx].toarray().flatten()
        
        # Set self-similarity to -1 to exclude
        sim_row[item_idx] = -1
        
        # Get top-k
        top_indices = np.argpartition(sim_row, -k)[-k:]
        top_indices = top_indices[np.argsort(sim_row[top_indices])][::-1]
        
        similar = []
        for idx in top_indices:
            if sim_row[idx] > 0 and idx in loader.collab_idx_to_item_id:
                similar.append(SimilarProductItem(
                    product_id=loader.collab_idx_to_item_id[idx],
                    score=float(sim_row[idx]),
                    algorithm="collaborative"
                ))
        return similar
    except Exception as e:
        logger.warning(f"Collaborative similar failed for product {product_id}: {e}")
        return []


def get_hybrid_similar(
    loader, product_id: str, k: int, alpha: float
) -> List[SimilarProductItem]:
    """Get similar products using hybrid approach."""
    content_similar = get_content_based_similar(loader, product_id, k * 2)
    collab_similar = get_collaborative_similar(loader, product_id, k * 2)
    
    # Combine scores
    combined_scores = {}
    
    for sim in content_similar:
        combined_scores[sim.product_id] = combined_scores.get(sim.product_id, 0) + (1 - alpha) * sim.score
    
    for sim in collab_similar:
        combined_scores[sim.product_id] = combined_scores.get(sim.product_id, 0) + alpha * sim.score
    
    # Sort and get top-k
    sorted_items = sorted(combined_scores.items(), key=lambda x: x[1], reverse=True)[:k]
    
    return [
        SimilarProductItem(product_id=pid, score=score, algorithm="hybrid")
        for pid, score in sorted_items
    ]


@router.post("", response_model=SimilarResponse)
async def similar(request: SimilarRequest, http_request: Request) -> SimilarResponse:
    """Get similar products for a given product using content-based similarity only."""
    loader = http_request.app.state.model_loader
    
    if loader is None or not http_request.app.state.models_loaded:
        raise HTTPException(status_code=503, detail="Models not loaded")
    
    product_id = request.product_id
    k = request.k
    
    logger.info(f"Finding similar products for {product_id}, k={k}")
    
    # Use content-based similarity only (as specified in requirements)
    similar_products = get_content_based_similar(loader, product_id, k)
    
    logger.info(f"Returning {len(similar_products)} similar products for {product_id}")
    return SimilarResponse(similar_products=similar_products[:k], product_id=product_id)