"""Model loading service for the recommender."""
import json
import logging
from pathlib import Path
from typing import Any, Dict, Optional

import joblib
import numpy as np
import scipy.sparse as sp
from fastapi import FastAPI

from app.core.config import settings

logger = logging.getLogger(__name__)


class ModelLoader:
    """Handles loading and managing all recommender models."""

    def __init__(self, model_dir: Path):
        self.model_dir = model_dir
        self.content_based_loaded = False
        self.collaborative_loaded = False
        self.hybrid_loaded = False
        
        # Content-based models
        self.tfidf_vectorizer: Optional[Any] = None
        self.content_item_similarity: Optional[sp.csr_matrix] = None
        self.content_item_id_to_idx: Dict[str, int] = {}
        self.content_idx_to_item_id: Dict[int, str] = {}
        
        # Collaborative models
        self.collab_item_similarity: Optional[sp.csr_matrix] = None
        self.collab_user_id_to_idx: Dict[str, int] = {}
        self.collab_idx_to_user_id: Dict[int, str] = {}
        self.collab_item_id_to_idx: Dict[str, int] = {}
        self.collab_idx_to_item_id: Dict[int, str] = {}
        self.user_item_matrix: Optional[sp.csr_matrix] = None
        
        # Hybrid models
        self.alpha: float = 0.0
        self.popular_items: list = []
        self.category_top_items: Dict[str, list] = {}

    def _load_json(self, filepath: Path) -> Any:
        """Load JSON file."""
        with open(filepath, "r", encoding="utf-8") as f:
            return json.load(f)

    def load_content_based(self) -> bool:
        """Load content-based model artifacts."""
        try:
            content_dir = self.model_dir / "content_based"
            
            # Load TF-IDF vectorizer
            tfidf_path = content_dir / settings.TFIDF_VECTORIZER_FILE
            if tfidf_path.exists():
                self.tfidf_vectorizer = joblib.load(tfidf_path)
                logger.info("Loaded TF-IDF vectorizer")
            else:
                logger.warning(f"TF-IDF vectorizer not found at {tfidf_path}")
                return False
            
            # Load content-based item similarity matrix
            sim_path = content_dir / settings.CONTENT_SIM_FILE
            if sim_path.exists():
                self.content_item_similarity = sp.load_npz(sim_path)
                logger.info(f"Loaded content item similarity: {self.content_item_similarity.shape}")
            else:
                logger.warning(f"Content similarity not found at {sim_path}")
                return False
            
            # Load item ID to index mapping
            idx_path = content_dir / settings.CONTENT_ITEM_IDX_FILE
            if idx_path.exists():
                self.content_item_id_to_idx = self._load_json(idx_path)
                self.content_idx_to_item_id = {v: k for k, v in self.content_item_id_to_idx.items()}
                logger.info(f"Loaded content item ID mapping: {len(self.content_item_id_to_idx)} items")
            else:
                logger.warning(f"Content item ID mapping not found at {idx_path}")
                return False
            
            self.content_based_loaded = True
            return True
        except Exception as e:
            logger.error(f"Failed to load content-based models: {e}")
            return False

    def load_collaborative(self) -> bool:
        """Load collaborative filtering model artifacts."""
        try:
            collab_dir = self.model_dir / "collaborative"
            
            # Load collaborative item similarity matrix
            sim_path = collab_dir / settings.COLLAB_SIM_FILE
            if sim_path.exists():
                self.collab_item_similarity = sp.load_npz(sim_path)
                logger.info(f"Loaded collaborative item similarity: {self.collab_item_similarity.shape}")
            else:
                logger.warning(f"Collaborative similarity not found at {sim_path}")
                return False
            
            # Load user ID to index mapping
            user_idx_path = collab_dir / settings.COLLAB_USER_IDX_FILE
            if user_idx_path.exists():
                self.collab_user_id_to_idx = self._load_json(user_idx_path)
                self.collab_idx_to_user_id = {v: k for k, v in self.collab_user_id_to_idx.items()}
                logger.info(f"Loaded collaborative user ID mapping: {len(self.collab_user_id_to_idx)} users")
            else:
                logger.warning(f"Collaborative user ID mapping not found at {user_idx_path}")
                return False
            
            # Load item ID to index mapping
            item_idx_path = collab_dir / settings.COLLAB_ITEM_IDX_FILE
            if item_idx_path.exists():
                self.collab_item_id_to_idx = self._load_json(item_idx_path)
                self.collab_idx_to_item_id = {v: k for k, v in self.collab_item_id_to_idx.items()}
                logger.info(f"Loaded collaborative item ID mapping: {len(self.collab_item_id_to_idx)} items")
            else:
                logger.warning(f"Collaborative item ID mapping not found at {item_idx_path}")
                return False
            
            # Load user-item interaction matrix
            matrix_path = collab_dir / settings.USER_ITEM_MATRIX_FILE
            if matrix_path.exists():
                self.user_item_matrix = sp.load_npz(matrix_path)
                logger.info(f"Loaded user-item matrix: {self.user_item_matrix.shape}")
            else:
                logger.warning(f"User-item matrix not found at {matrix_path}")
                return False
            
            self.collaborative_loaded = True
            return True
        except Exception as e:
            logger.error(f"Failed to load collaborative models: {e}")
            return False

    def load_hybrid(self) -> bool:
        """Load hybrid model artifacts."""
        try:
            hybrid_dir = self.model_dir / "hybrid"
            
            # Load alpha
            alpha_path = hybrid_dir / settings.ALPHA_FILE
            if alpha_path.exists():
                alpha_data = self._load_json(alpha_path)
                self.alpha = alpha_data.get("alpha", 0.0)
                logger.info(f"Loaded hybrid alpha: {self.alpha}")
            else:
                logger.warning(f"Alpha file not found at {alpha_path}")
                return False
            
            # Load popular items
            popular_path = hybrid_dir / settings.POPULAR_ITEMS_FILE
            if popular_path.exists():
                self.popular_items = self._load_json(popular_path)
                logger.info(f"Loaded popular items: {len(self.popular_items)} items")
            else:
                logger.warning(f"Popular items not found at {popular_path}")
                return False
            
            # Load category top items
            category_path = hybrid_dir / settings.CATEGORY_TOP_ITEMS_FILE
            if category_path.exists():
                self.category_top_items = self._load_json(category_path)
                logger.info(f"Loaded category top items: {len(self.category_top_items)} categories")
            else:
                logger.warning(f"Category top items not found at {category_path}")
                return False
            
            self.hybrid_loaded = True
            return True
        except Exception as e:
            logger.error(f"Failed to load hybrid models: {e}")
            return False

    def load_all(self) -> bool:
        """Load all model artifacts."""
        logger.info(f"Loading models from {self.model_dir}")
        
        content_ok = self.load_content_based()
        collab_ok = self.load_collaborative()
        hybrid_ok = self.load_hybrid()
        
        all_loaded = content_ok and collab_ok and hybrid_ok
        
        if all_loaded:
            logger.info("All models loaded successfully")
        else:
            logger.warning(
                f"Models loaded: content={content_ok}, collab={collab_ok}, hybrid={hybrid_ok}"
            )
        
        return all_loaded


_model_loader: Optional[ModelLoader] = None


def get_model_loader() -> ModelLoader:
    """Get the global model loader instance."""
    global _model_loader
    if _model_loader is None:
        _model_loader = ModelLoader(settings.MODEL_DIR)
    return _model_loader


async def load_models(app: FastAPI) -> None:
    """Load models at startup and store in app.state."""
    loader = get_model_loader()
    success = loader.load_all()
    
    app.state.model_loader = loader
    app.state.models_loaded = success
    
    if not success:
        logger.error("Failed to load all models")
    else:
        logger.info("Models loaded and stored in app.state")


async def unload_models(app: FastAPI) -> None:
    """Cleanup models at shutdown."""
    logger.info("Unloading models")
    app.state.model_loader = None
    app.state.models_loaded = False