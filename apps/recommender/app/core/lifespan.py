"""Application lifespan manager for startup and shutdown."""
import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI

from app.services.model_loader import load_models, unload_models

logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Manage application lifespan: load models on startup, cleanup on shutdown."""
    # Startup
    logger.info("Starting up recommender service...")
    await load_models(app)
    logger.info("Startup complete")
    
    yield
    
    # Shutdown
    logger.info("Shutting down recommender service...")
    await unload_models(app)
    logger.info("Shutdown complete")