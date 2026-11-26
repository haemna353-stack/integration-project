'use client';

import { ProductCard } from './ProductCard';
import { useRecommendations, useSimilarProducts, type RecommendationItem } from '@/hooks/useRecommendations';
import { createClient } from '@/lib/supabase';
import type { Products } from '@/lib/supabase';
import { useEffect, useState } from 'react';

interface RecommendationCarouselProps {
  title: string;
  userId?: string;
  productId?: string;
  k?: number;
  fallbackProducts?: Products[];
  className?: string;
}

export function RecommendationCarousel({ 
  title, 
  userId, 
  productId, 
  k = 10, 
  fallbackProducts = [],
  className = ''
}: RecommendationCarouselProps) {
  const { recommendations, loading, error, refresh } = useRecommendations(userId, k);
  const { similarProducts, loading: similarLoading, error: similarError, refresh: refreshSimilar } = useSimilarProducts(productId, k);
  
  const [products, setProducts] = useState<Products[]>([]);
  const [productsLoading, setProductsLoading] = useState(true);
  const [scoreMap, setScoreMap] = useState<Map<string, { score: number; algorithm: string }>>(new Map());

  const isLoading = loading || similarLoading || productsLoading;
  const isError = error || similarError;
  const items = productId ? similarProducts : recommendations;

  useEffect(() => {
    if (items.length === 0) {
      if (fallbackProducts.length > 0) {
        setProducts(fallbackProducts);
        setProductsLoading(false);
      }
      return;
    }

    const supabase = createClient();
    
    const fetchProducts = async () => {
      setProductsLoading(true);
      try {
        const productIds = items.map(item => item.product_id);
        const { data, error } = await supabase
          .from('PRODUCTS')
          .select('*')
          .in('id', productIds);

        if (error) throw error;

        // Maintain order from recommendations
        const productMap = new Map((data || []).map(p => [p.id, p]));
        const orderedProducts = productIds
          .map(id => productMap.get(id))
          .filter((p): p is Products => p !== undefined);
        
        setProducts(orderedProducts);
        
        // Build score map
        const newScoreMap = new Map<string, { score: number; algorithm: string }>();
        items.forEach(item => {
          newScoreMap.set(item.product_id, { score: item.score, algorithm: item.algorithm });
        });
        setScoreMap(newScoreMap);
      } catch (err) {
        console.error('Failed to fetch recommendation products:', err);
        if (fallbackProducts.length > 0) {
          setProducts(fallbackProducts);
        }
      } finally {
        setProductsLoading(false);
      }
    };

    fetchProducts();
  }, [items, fallbackProducts, productId]);

  if (isLoading) {
    return (
      <section className={className} aria-label={title}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold text-secondary-900">{title}</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="p-4 flex flex-col">
              <div className="aspect-square bg-secondary-100 rounded-lg mb-3 animate-pulse"></div>
              <div className="h-4 bg-secondary-100 rounded w-3/4 animate-pulse mb-2"></div>
              <div className="h-4 bg-secondary-100 rounded w-1/2 animate-pulse"></div>
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (isError || products.length === 0) {
    if (fallbackProducts.length > 0) {
      return (
        <section className={className} aria-label={title}>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-secondary-900">{title}</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-4">
            {fallbackProducts.slice(0, k).map(product => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      );
    }

    return (
      <section className={className} aria-label={title}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold text-secondary-900">{title}</h2>
        </div>
        <div className="text-center py-12">
          <svg className="w-16 h-16 text-secondary-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p className="text-secondary-600">No recommendations available at the moment.</p>
        </div>
      </section>
    );
  }

  return (
    <section className={className} aria-label={title}>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-semibold text-secondary-900">{title}</h2>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-4">
        {products.map(product => (
          <ProductCard
            key={product.id}
            product={product}
            showScore
            score={scoreMap.get(product.id)?.score}
            algorithm={scoreMap.get(product.id)?.algorithm}
          />
        ))}
      </div>
    </section>
  );
}