// apps/web/src/app/client/dashboard/page.tsx
// Client dashboard page

'use client';

import { createClient } from '@/lib/supabase';
import { useEffect, useState } from 'react';
import Link from 'next/link';

interface Product {
  id: string;
  name: string;
  description: string | null;
  price: number;
  image_url: string | null;
  category_id: string;
  stock: number;
}

interface Recommendation {
  product_id: string;
  score: number;
  algorithm: string;
}

export default function ClientDashboard() {
  const [user, setUser] = useState<{ full_name: string; email: string } | null>(null);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const supabase = createClient();
    
    const loadData = async () => {
      // Get user
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        setUser({
          full_name: user.user_metadata?.full_name || user.email?.split('@')[0] || 'User',
          email: user.email || '',
        });

        // Fetch recommendations
        try {
          const response = await fetch('/api/recommender/recommend', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ user_id: user.id, k: 5 }),
          });
          if (response.ok) {
            const data = await response.json();
            setRecommendations(data.recommendations || []);
          }
        } catch (err) {
          console.error('Failed to fetch recommendations:', err);
        }
      }

      // Fetch some products
      const { data: productsData } = await supabase
        .from('PRODUCTS')
        .select('*')
        .limit(8);
      
      if (productsData) {
        setProducts(productsData);
      }

      setLoading(false);
    };

    loadData();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        setUser({
          full_name: session.user.user_metadata?.full_name || session.user.email?.split('@')[0] || 'User',
          email: session.user.email || '',
        });
      } else {
        setUser(null);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const getRecommendedProducts = () => {
    if (recommendations.length === 0) return [];
    return recommendations.map(rec => {
      const product = products.find(p => p.id === rec.product_id);
      return { ...rec, product };
    }).filter(item => item.product);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  const recommendedProducts = getRecommendedProducts();

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-secondary-900">
          Welcome back, {user?.full_name || 'User'}!
        </h1>
        <p className="mt-1 text-secondary-600">
          Here are your personalized recommendations based on your activity.
        </p>
      </div>

      {recommendedProducts.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-secondary-900">Recommended for You</h2>
            <Link href="/client/products" className="text-sm font-medium text-primary-600 hover:text-primary-500">
              View all →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {recommendedProducts.map(({ product, score, algorithm }) => (
              <Link
                key={product?.id}
                href={`/client/products/${product?.id}`}
                className="card-hover p-4 flex flex-col"
              >
                <div className="aspect-square bg-secondary-100 rounded-lg mb-3 flex items-center justify-center overflow-hidden">
                  {product?.image_url ? (
                    <img
                      src={product.image_url}
                      alt={product.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <svg className="w-12 h-12 text-secondary-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                  )}
                </div>
                <h3 className="font-medium text-secondary-900 line-clamp-2">{product?.name}</h3>
                <p className="mt-1 text-lg font-semibold text-primary-600">${product?.price.toFixed(2)}</p>
                <div className="mt-2 flex items-center justify-between text-xs text-secondary-500">
                  <span className="px-2 py-0.5 bg-primary-50 text-primary-700 rounded">
                    {algorithm.replace('_', ' ')}
                  </span>
                  <span>{Math.round((score || 0) * 100)}% match</span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold text-secondary-900">Browse Products</h2>
          <Link href="/client/products" className="text-sm font-medium text-primary-600 hover:text-primary-500">
            View all →
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {products.slice(0, 8).map((product) => (
            <Link
              key={product.id}
              href={`/client/products/${product.id}`}
              className="card-hover p-4 flex flex-col"
            >
              <div className="aspect-square bg-secondary-100 rounded-lg mb-3 flex items-center justify-center overflow-hidden">
                {product.image_url ? (
                  <img
                    src={product.image_url}
                    alt={product.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <svg className="w-12 h-12 text-secondary-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                )}
              </div>
              <h3 className="font-medium text-secondary-900 line-clamp-2">{product.name}</h3>
              <p className="mt-1 text-lg font-semibold text-primary-600">${product.price.toFixed(2)}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Link href="/client/cart" className="card-hover p-6 text-center">
          <div className="w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center mx-auto mb-3">
            <svg className="w-6 h-6 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a2 2 0 00-2-2H6a2 2 0 00-2 2v4a2 2 0 002 2h12a2 2 0 002-2zm0 0l4 4m-4-4h-4m4 4l-4 4m4-4V7" />
            </svg>
          </div>
          <h3 className="font-semibold text-secondary-900">Your Cart</h3>
          <p className="mt-1 text-secondary-600 text-sm">View and manage your cart</p>
        </Link>
        <Link href="/client/orders" className="card-hover p-6 text-center">
          <div className="w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center mx-auto mb-3">
            <svg className="w-6 h-6 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
            </svg>
          </div>
          <h3 className="font-semibold text-secondary-900">Order History</h3>
          <p className="mt-1 text-secondary-600 text-sm">Track your past orders</p>
        </Link>
        <Link href="/client/wishlist" className="card-hover p-6 text-center">
          <div className="w-12 h-12 bg-primary-100 rounded-lg flex items-center justify-center mx-auto mb-3">
            <svg className="w-6 h-6 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
            </svg>
          </div>
          <h3 className="font-semibold text-secondary-900">Wishlist</h3>
          <p className="mt-1 text-secondary-600 text-sm">Your saved items</p>
        </Link>
      </section>
    </div>
  );
}