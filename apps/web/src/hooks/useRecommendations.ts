'use client';

import { api, type RecommendationResponse, type SimilarProductsResponse } from '@/lib/api';
import { useEffect, useState, useCallback } from 'react';
import { useAuth } from './useAuth';
import { createClient } from '@/lib/supabase';

export interface RecommendationItem {
  product_id: string;
  score: number;
  algorithm: string;
}

export function useRecommendations(userId?: string, k: number = 10) {
  const { user } = useAuth();
  const [recommendations, setRecommendations] = useState<RecommendationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchRecommendations = useCallback(async () => {
    const targetUserId = userId || user?.id;
    
    if (!targetUserId) {
      setRecommendations([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const response = await api.recommend(targetUserId, k);
      setRecommendations(response.recommendations || []);
      setError(null);
    } catch (err) {
      console.error('Failed to fetch recommendations:', err);
      setError('Failed to load recommendations');
      setRecommendations([]);
    } finally {
      setLoading(false);
    }
  }, [userId, user?.id, k]);

  useEffect(() => {
    fetchRecommendations();
  }, [fetchRecommendations]);

  return {
    recommendations,
    loading,
    error,
    refresh: fetchRecommendations,
  };
}

export function useSimilarProducts(productId?: string, k: number = 10) {
  const [similarProducts, setSimilarProducts] = useState<RecommendationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchSimilarProducts = useCallback(async () => {
    if (!productId) {
      setSimilarProducts([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const response = await api.similar(productId, k);
      setSimilarProducts(response.similar_products || []);
      setError(null);
    } catch (err) {
      console.error('Failed to fetch similar products:', err);
      setError('Failed to load similar products');
      setSimilarProducts([]);
    } finally {
      setLoading(false);
    }
  }, [productId, k]);

  useEffect(() => {
    fetchSimilarProducts();
  }, [fetchSimilarProducts]);

  return {
    similarProducts,
    loading,
    error,
    refresh: fetchSimilarProducts,
  };
}

export function usePopularProducts(k: number = 10) {
  const [products, setProducts] = useState<RecommendationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchPopularProducts = useCallback(async () => {
    try {
      setLoading(true);
      // For anonymous users, we'll use a generic user ID or fetch from a different endpoint
      // This is a fallback - in production you'd have a dedicated popular products endpoint
      const response = await api.recommend('anonymous', k);
      setProducts(response.recommendations || []);
      setError(null);
    } catch (err) {
      console.error('Failed to fetch popular products:', err);
      setError('Failed to load popular products');
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, [k]);

  useEffect(() => {
    fetchPopularProducts();
  }, [fetchPopularProducts]);

  return {
    products,
    loading,
    error,
    refresh: fetchPopularProducts,
  };
}

/**
 * Record a product view interaction
 */
export function useRecordView() {
  const { user } = useAuth();

  const recordView = useCallback(async (productId: string) => {
    if (!user) return;
    
    try {
      const supabase = createClient();
      await supabase.from('INTERACTIONS').insert({
        user_id: user.id,
        product_id: productId,
        interaction_type: 'view',
      });
    } catch (err) {
      console.error('Failed to record view interaction:', err);
    }
  }, [user]);

  return { recordView };
}
