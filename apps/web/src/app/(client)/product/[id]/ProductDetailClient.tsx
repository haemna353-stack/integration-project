'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState, useEffect } from 'react';
import { useCart } from '@/hooks/useCart';
import { useAuth } from '@/hooks/useAuth';
import { useRecordView } from '@/hooks/useRecommendations';
import type { ProductWithCategory } from './page';

interface ProductDetailClientProps {
  product: ProductWithCategory;
  category: ProductWithCategory['category'];
}

export function ProductDetailClient({ product, category }: ProductDetailClientProps) {
  const { addItem } = useCart();
  const { isAuthenticated } = useAuth();
  const { recordView } = useRecordView();
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);

  // Record view interaction on mount
  useEffect(() => {
    recordView(product.id);
  }, [product.id, recordView]);

  const handleAddToCart = async () => {
    if (!isAuthenticated) {
      window.location.href = `/login?redirect=/client/product/${product.id}`;
      return;
    }

    setAdding(true);
    try {
      await addItem(product.id, quantity);
      setAdded(true);
      setTimeout(() => setAdded(false), 3000);
    } catch (err) {
      console.error('Failed to add to cart:', err);
    } finally {
      setAdding(false);
    }
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(price);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
      {/* Product Image */}
      <div className="space-y-4">
        <div className="aspect-square bg-secondary-100 rounded-xl overflow-hidden relative">
          {product.image_url ? (
            <Image
              src={product.image_url}
              alt={product.name}
              fill
              className="object-cover"
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
            />
          ) : (
            <div className="flex items-center justify-center h-full">
              <svg className="w-24 h-24 text-secondary-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
          )}
          {product.stock === 0 && (
            <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
              <span className="px-4 py-2 bg-red-600 text-white text-lg font-medium rounded">Out of Stock</span>
            </div>
          )}
        </div>
      </div>

      {/* Product Info */}
      <div className="space-y-6">
        {/* Breadcrumb */}
        <nav className="flex items-center space-x-2 text-sm text-secondary-500" aria-label="Breadcrumb">
          <Link href="/client" className="hover:text-secondary-700">Home</Link>
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7"/></svg>
          <Link href="/client/catalog" className="hover:text-secondary-700">Catalog</Link>
          {category && (
            <>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7"/></svg>
              <Link href={`/client/catalog?category=${category.id}`} className="hover:text-secondary-700">{category.name}</Link>
            </>
          )}
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7"/></svg>
          <span className="text-secondary-900 truncate max-w-[200px]" aria-current="page">{product.name}</span>
        </nav>

        <div>
          <h1 className="text-3xl font-bold text-secondary-900 mb-2">{product.name}</h1>
          <p className="text-lg text-secondary-600">{product.description || 'No description available.'}</p>
        </div>

        {/* Price & Stock */}
        <div className="flex items-center gap-4 pt-4 border-t border-secondary-200">
          <div className="text-3xl font-bold text-primary-600">{formatPrice(product.price)}</div>
          <div className={`flex items-center gap-2 px-3 py-1 rounded-full text-sm font-medium ${
            product.stock > 10 
              ? 'bg-green-100 text-green-800' 
              : product.stock > 0 
                ? 'bg-yellow-100 text-yellow-800' 
                : 'bg-red-100 text-red-800'
          }`}>
            {product.stock > 10 ? 'In Stock' : product.stock > 0 ? `Only ${product.stock} left` : 'Out of Stock'}
          </div>
        </div>

        {/* Add to Cart */}
        <div className="space-y-4 pt-4 border-t border-secondary-200">
          <div className="flex items-center gap-4">
            <label htmlFor="quantity" className="text-sm font-medium text-secondary-700">Quantity:</label>
            <div className="flex items-center border border-secondary-300 rounded-lg overflow-hidden">
              <button
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
                disabled={quantity <= 1 || adding}
                className="px-4 py-2 text-secondary-600 hover:bg-secondary-50 disabled:opacity-50 transition-colors"
                aria-label="Decrease quantity"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
                </svg>
              </button>
              <input
                type="number"
                id="quantity"
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                min={1}
                max={product.stock}
                className="w-16 text-center border-x border-secondary-300 focus:outline-none"
                disabled={adding}
              />
              <button
                onClick={() => setQuantity(Math.min(product.stock, quantity + 1))}
                disabled={quantity >= product.stock || adding}
                className="px-4 py-2 text-secondary-600 hover:bg-secondary-50 disabled:opacity-50 transition-colors"
                aria-label="Increase quantity"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
              </button>
            </div>
          </div>

          <button
            onClick={handleAddToCart}
            disabled={adding || product.stock === 0 || !isAuthenticated}
            className="w-full py-3 px-6 text-lg font-semibold text-white bg-primary-600 rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
          >
            {adding ? (
              <>
                <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Adding...
              </>
            ) : added ? (
              <>
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
                Added to Cart!
              </>
            ) : (
              <>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a2 2 0 00-2-2H6a2 2 0 00-2 2v4a2 2 0 002 2h12a2 2 0 002-2zm0 0l4 4m-4-4h-4m4 4l-4 4m4-4V7" />
                </svg>
                Add to Cart
              </>
            )}
          </button>

          {!isAuthenticated && (
            <p className="text-center text-sm text-secondary-600">
              <Link href={`/login?redirect=/client/product/${product.id}`} className="text-primary-600 hover:text-primary-500 font-medium">Sign in</Link> to add items to your cart
            </p>
          )}
        </div>

        {/* Product Meta */}
        <div className="pt-6 border-t border-secondary-200 space-y-3 text-sm text-secondary-600">
          <div className="flex gap-2">
            <span className="font-medium text-secondary-900">Category:</span>
            <Link href={`/client/catalog?category=${category?.id}`} className="hover:text-primary-600">{category?.name}</Link>
          </div>
          <div className="flex gap-2">
            <span className="font-medium text-secondary-900">Product ID:</span>
            <span className="font-mono">{product.id}</span>
          </div>
        </div>
      </div>
    </div>
  );
}