'use client';

import Link from 'next/link';
import Image from 'next/image';
import type { Products } from '@/lib/supabase';

interface ProductCardProps {
  product: Products;
  showScore?: boolean;
  score?: number;
  algorithm?: string;
  className?: string;
}

export function ProductCard({ 
  product, 
  showScore = false, 
  score, 
  algorithm, 
  className = '' 
}: ProductCardProps) {
  return (
    <Link
      href={`/client/products/${product.id}`}
      className={`card-hover group p-4 flex flex-col h-full ${className}`}
    >
      <div className="aspect-square bg-secondary-100 rounded-lg mb-3 flex items-center justify-center overflow-hidden relative">
        {product.image_url ? (
          <Image
            src={product.image_url}
            alt={product.name}
            fill
            className="object-cover transition-transform duration-300 group-hover:scale-105"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
          />
        ) : (
          <svg className="w-12 h-12 text-secondary-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
        )}
        {product.stock === 0 && (
          <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
            <span className="px-3 py-1 bg-red-600 text-white text-sm font-medium rounded">Out of Stock</span>
          </div>
        )}
      </div>
      
      <h3 className="font-medium text-secondary-900 line-clamp-2 group-hover:text-primary-600 transition-colors">
        {product.name}
      </h3>
      
      <p className="mt-1 text-lg font-semibold text-primary-600">
        ${product.price.toFixed(2)}
      </p>
      
      {showScore && score !== undefined && (
        <div className="mt-2 flex items-center justify-between text-xs text-secondary-500">
          {algorithm && (
            <span className="px-2 py-0.5 bg-primary-50 text-primary-700 rounded">
              {algorithm.replace('_', ' ')}
            </span>
          )}
          <span>{Math.round(score * 100)}% match</span>
        </div>
      )}
    </Link>
  );
}