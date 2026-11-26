"""FastAPI application entry point for ShopSense AI Recommender Service."""
import logging
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.core.lifespan import lifespan
from app.models.schemas import HealthResponse, ModelInfoResponse

# Configure logging
logging.basicConfig(
    level=getattr(logging, settings.LOG_LEVEL.upper()),
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)
logger = logging.getLogger(__name__)

# Create FastAPI app with lifespan
app = FastAPI(
    title="ShopSense AI Recommender",
    description="Recommendation service for ShopSense AI e-commerce platform",
    version="1.0.0",
    lifespan=lifespan,
)

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, restrict to specific origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health", response_model=HealthResponse, tags=["Health"])
async def health_check() -> HealthResponse:
    """Health check endpoint."""
    models_loaded = getattr(app.state, "models_loaded", False)
    return HealthResponse(
        status="healthy" if models_loaded else "degraded",
        version="1.0.0",
        models_loaded=models_loaded,
    )


@app.get("/model-info", response_model=ModelInfoResponse, tags=["Health"])
async def model_info() -> ModelInfoResponse:
    """Get model loading status."""
    loader = getattr(app.state, "model_loader", None)
    if loader is None:
        return ModelInfoResponse(
            content_based_loaded=False,
            collaborative_loaded=False,
            hybrid_loaded=False,
            model_version="1.0.0",
        )
    
    return ModelInfoResponse(
        content_based_loaded=loader.content_based_loaded,
        collaborative_loaded=loader.collaborative_loaded,
        hybrid_loaded=loader.hybrid_loaded,
        model_version="1.0.0",
    )


# Import and include recommendation routers
from app.api.recommend import router as recommend_router
from app.api.similar import router as similar_router

app.include_router(recommend_router, prefix="/recommend", tags=["Recommendations"])
app.include_router(similar_router, prefix="/similar", tags=["Similar Products"])


@app.get("/", tags=["Root"])
async def root() -> dict:
    """Root endpoint."""
    return {
        "service": "ShopSense AI Recommender",
        "version": "1.0.0",
        "docs": "/docs",
        "health": "/health",
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "app.main:app",
        host=settings.HOST,
        port=settings.PORT,
        log_level=settings.LOG_LEVEL.lower(),
        reload=False,
    )