// apps/web/src/lib/api.ts
// FastAPI client for ShopSense AI recommender service

const FASTAPI_URL = process.env.NEXT_PUBLIC_FASTAPI_URL || 'http://localhost:8000';

export interface RecommendationRequest {
  user_id: string;
  k?: number;
  context?: Record<string, unknown>;
}

export interface RecommendationResponse {
  recommendations: Array<{
    product_id: string;
    score: number;
    algorithm: string;
  }>;
}

export interface SimilarProductsRequest {
  product_id: string;
  k?: number;
}

export interface SimilarProductsResponse {
  similar_products: Array<{
    product_id: string;
    score: number;
    algorithm: string;
  }>;
}

export interface HealthResponse {
  status: string;
  version: string;
}

export interface ModelInfoResponse {
  content_based_loaded: boolean;
  collaborative_loaded: boolean;
  hybrid_loaded: boolean;
  model_version: string;
}

class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public data?: unknown
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function fetchApi<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${FASTAPI_URL}${endpoint}`;
  
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new ApiError(
      errorData.detail || `API error: ${response.statusText}`,
      response.status,
      errorData
    );
  }

  return response.json();
}

export const api = {
  /**
   * Get personalized recommendations for a user
   */
  async recommend(
    userId: string,
    k: number = 10,
    context?: Record<string, unknown>
  ): Promise<RecommendationResponse> {
    return fetchApi<RecommendationResponse>('/recommend', {
      method: 'POST',
      body: JSON.stringify({ user_id: userId, k, context } as RecommendationRequest),
    });
  },

  /**
   * Get similar products for a given product
   */
  async similar(
    productId: string,
    k: number = 10
  ): Promise<SimilarProductsResponse> {
    return fetchApi<SimilarProductsResponse>('/similar', {
      method: 'POST',
      body: JSON.stringify({ product_id: productId, k } as SimilarProductsRequest),
    });
  },

  /**
   * Check health of recommender service
   */
  async health(): Promise<HealthResponse> {
    return fetchApi<HealthResponse>('/health');
  },

  /**
   * Get model info
   */
  async modelInfo(): Promise<ModelInfoResponse> {
    return fetchApi<ModelInfoResponse>('/model-info');
  },
};

export { ApiError };
export default api;