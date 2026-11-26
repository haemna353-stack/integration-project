# FastAPI Recommender Service API Documentation

This document describes all endpoints in the ShopSense AI FastAPI recommender service.

## Base URL
- **Development**: `http://localhost:8000`
- **Production**: `https://shopsense-recommender.onrender.com`

## Endpoints

### `GET /health`
Health check endpoint with model loading status.

**Response (200):**
```json
{
  "status": "healthy",
  "version": "1.0.0",
  "models_loaded": true
}
```

**Response (503) - Models not loaded:**
```json
{
  "status": "degraded",
  "version": "1.0.0",
  "models_loaded": false
}
```

---

### `GET /model-info`
Detailed model loading status and metadata.

**Response (200):**
```json
{
  "models_loaded": true,
  "content_based": {
    "loaded": true,
    "n_items": 185246,
    "embedding_dim": 5000
  },
  "collaborative": {
    "loaded": true,
    "n_users": 1123766,
    "n_items": 212915,
    "matrix_shape": [1123766, 212915]
  },
  "hybrid": {
    "loaded": true,
    "alpha": 0.0,
    "popular_items": 50
  }
}
```

---

### `POST /recommend`
Get personalized recommendations for a user with hybrid algorithm and cold-start handling.

**Request Body:**
```json
{
  "user_id": "string (required)",
  "product_id": "string (optional) - for cold-start category recommendations",
  "k": "integer (1-50, default: 10)"
}
```

**Response (200):**
```json
{
  "user_id": "string",
  "recommendations": [
    {
      "product_id": "string",
      "score": "number (0-1)",
      "algorithm": "hybrid|content|collaborative|popular|cold_start_popular|cold_start_category"
    }
  ],
  "model": "hybrid|cold_start_popular|cold_start_category"
}
```

**Recommendation Logic:**

1. **Existing User (in collaborative model)**:
   - Uses hybrid: `α * collaborative + (1-α) * content`
   - `α = 0.0` (calibrated) → pure content-based for now
   - Falls back to collaborative if content fails
   - Falls back to popular if both fail

2. **New User, No Product Context**:
   - Returns top popular items globally
   - `model`: `"cold_start_popular"`
   - `algorithm`: `"popular"` for each item

3. **New User, With Product Context**:
   - Returns top items from product's category
   - `model`: `"cold_start_category"`
   - `algorithm`: `"popular"` for each item

4. **Invalid User ID**:
   - Falls back to popular items
   - `model`: `"cold_start_popular"`

**Example Requests:**

```bash
# Existing user
curl -X POST http://localhost:8000/recommend \
  -H "Content-Type: application/json" \
  -d '{"user_id": "1000000", "k": 5}'

# New user (cold start - popular)
curl -X POST http://localhost:8000/recommend \
  -H "Content-Type: application/json" \
  -d '{"user_id": "999999999", "k": 5}'

# New user with product context (cold start - category)
curl -X POST http://localhost:8000/recommend \
  -H "Content-Type: application/json" \
  -d '{"user_id": "999999999", "product_id": "12345", "k": 5}'
```

**Error Responses:**

- `422` - Validation error (k > 50 or k < 1)
- `503` - Models not loaded

---

### `POST /similar`
Get content-based similar products for a given product.

**Request Body:**
```json
{
  "product_id": "string (required)",
  "k": "integer (1-50, default: 10)"
}
```

**Response (200):**
```json
{
  "product_id": "string",
  "similar_products": [
    {
      "product_id": "string",
      "score": "number (0-1)",
      "algorithm": "content"
    }
  ]
}
```

**Behavior:**
- Uses TF-IDF + cosine similarity from content-based model
- Returns top-k most similar products by content features
- If product not in model, returns empty `similar_products` array
- Scores are cosine similarity values (0-1)

**Example Request:**
```bash
curl -X POST http://localhost:8000/similar \
  -H "Content-Type: application/json" \
  -d '{"product_id": "12345", "k": 5}'
```

**Error Responses:**
- `422` - Validation error (k > 50 or k < 1)
- `503` - Models not loaded

---

## Pydantic Schemas

### RecommendRequest
```python
class RecommendRequest(BaseModel):
    user_id: str
    product_id: Optional[str] = None
    k: int = Field(default=10, ge=1, le=50)
```

### RecommendResponse
```python
class RecommendationItem(BaseModel):
    product_id: str
    score: float = Field(ge=0, le=1)
    algorithm: str

class RecommendResponse(BaseModel):
    user_id: str
    recommendations: List[RecommendationItem]
    model: str
```

### SimilarRequest
```python
class SimilarRequest(BaseModel):
    product_id: str
    k: int = Field(default=10, ge=1, le=50)
```

### SimilarResponse
```python
class SimilarResponse(BaseModel):
    product_id: str
    similar_products: List[RecommendationItem]
```

### HealthResponse
```python
class HealthResponse(BaseModel):
    status: str
    version: str
    models_loaded: bool
```

### ModelInfoResponse
```python
class ModelInfoResponse(BaseModel):
    models_loaded: bool
    content_based: Dict[str, Any]
    collaborative: Dict[str, Any]
    hybrid: Dict[str, Any]
```

---

## Model Details

### Content-Based Model
- **Algorithm**: TF-IDF vectorization + cosine similarity
- **Features**: Product name, description, category, brand
- **Items**: 185,246 products
- **Similarity Matrix**: (185246, 185246) sparse matrix
- **Embedding Dim**: 5000 (TF-IDF vocabulary)

### Collaborative Filtering Model
- **Algorithm**: Item-based collaborative filtering (weighted cosine)
- **Users**: 1,123,766
- **Items**: 212,915
- **User-Item Matrix**: (1123766, 212915) sparse matrix
- **Similarity Matrix**: (212915, 212915) sparse matrix

### Hybrid Fusion
- **Method**: Weighted linear combination: `score = α * collab_score + (1-α) * content_score`
- **Alpha (α)**: 0.0 (calibrated on validation set)
- **Current Behavior**: Pure content-based (α=0)
- **Popular Fallback**: Top 50 globally popular items
- **Category Fallback**: Top items per category (1,123 categories)

---

## Cold-Start Strategy

| Scenario | Strategy | Algorithm Label |
|----------|----------|-----------------|
| Existing user, has interactions | Hybrid (content + collaborative) | `hybrid` |
| Existing user, no interactions | Content-based from history | `content` |
| New user, no context | Global popular items | `popular` (`cold_start_popular`) |
| New user, viewing product | Category top items | `popular` (`cold_start_category`) |
| User not in any model | Global popular items | `popular` |

---

## Performance

- **Model Loading**: ~12 seconds at startup (185K content + 213K collab items)
- **Recommendation Latency**: <50ms (p99)
- **Similarity Latency**: <30ms (p99)
- **Memory**: ~2.5GB (sparse matrices + mappings)

---

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `MODEL_DIR` | `/app/models` | Path to model artifacts |
| `ALPHA` | `0.0` | Hybrid fusion weight |
| `CORS_ORIGINS` | `*` | Allowed CORS origins |
| `LOG_LEVEL` | `info` | Logging level |
| `SUPABASE_URL` | - | Supabase project URL (optional) |
| `SUPABASE_SERVICE_KEY` | - | Supabase service role key (optional) |

---

## Deployment

### Docker
```bash
docker build -t shopsense-recommender .
docker run -p 8000:8000 -e MODEL_DIR=/app/models shopsense-recommender
```

### Render
Configured via `render.yaml` - uses Docker runtime with health check on `/health`.

### Health Check
```bash
curl http://localhost:8000/health
# Returns 200 if models loaded, 503 if not
```
