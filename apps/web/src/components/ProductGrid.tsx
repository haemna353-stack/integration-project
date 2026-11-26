'use client';

import { ProductCard } from './ProductCard';
import type { Products } from '@/lib/supabase';

interface ProductGridProps {
  products: Products[];
  showScore?: boolean;
  scores?: Map<string, { score: number; algorithm: string }>;
  className?: string;
  emptyMessage?: string;
}

export function ProductGrid({ 
  products, 
  showScore = false, 
  scores, 
  className = '',
  emptyMessage = 'No products found'
}: ProductGridProps) {
  if (products.length === 0) {
    return (
      <div className="text-center py-12">
        <svg className="w-16 h-16 text-secondary-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
        </svg>
        <p className="text-secondary-600 text-lg">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-4 ${className}`}>
      {products.map((product) => {
        const scoreData = scores?.get(product.id);
        return (
          <ProductCard
            key={product.id}
            product={product}
            showScore={showScore}
            score={scoreData?.score}
            algorithm={scoreData?.algorithm}
          />
        );
      })}
    </div>
  );
}