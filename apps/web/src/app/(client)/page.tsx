export const dynamic = 'force-dynamic';

// apps/web/src/app/(client)/page.tsx
// Home page with personalized recommendations

import { createServerSupabaseClient } from '@/lib/supabase-server';
import { RecommendationCarousel } from '@/components/RecommendationCarousel';
import { ProductGrid } from '@/components/ProductGrid';
import type { Products } from '@/lib/supabase';
import Link from 'next/link';

async function getPopularProducts(limit = 8): Promise<Products[]> {
  const supabase = createServerSupabaseClient();
  const { data: inStockProducts } = await supabase
    .from('PRODUCTS')
    .select('*')
    .gt('stock', 0)
    .order('created_at', { ascending: false })
    .limit(limit);

  return inStockProducts || [];
}

async function getCategories() {
  const supabase = createServerSupabaseClient();
  const { data, error } = await supabase
    .from('CATEGORIES')
    .select('*')
    .order('name');
  return data || [];
}

export default async function HomePage() {
  const [popularProducts, categories] = await Promise.all([
    getPopularProducts(8),
    getCategories(),
  ]);

  return (
    <div className="space-y-12">
      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-primary-600 via-primary-700 to-primary-900 rounded-2xl p-8 sm:p-12 lg:p-16 text-white overflow-hidden">
        <div className="absolute inset-0 bg-[url('/grid-pattern.svg')] opacity-10" aria-hidden="true" />
        <div className="relative max-w-3xl">
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight mb-6">
            Discover Products
            <br />
            <span className="text-primary-200">Tailored for You</span>
          </h1>
          <p className="text-lg sm:text-xl text-primary-100 mb-8 max-w-2xl">
            ShopSense AI uses hybrid recommendation algorithms to show you products you'll love, 
            based on your browsing history and preferences.
          </p>
          <div className="flex flex-wrap gap-4">
            <Link
              href="/client/catalog"
              className="inline-flex items-center px-6 py-3 text-base font-semibold text-primary-700 bg-white rounded-lg hover:bg-primary-50 transition-colors"
            >
              Browse Catalog
              <svg className="ml-2 w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
              </svg>
            </Link>
            <Link
              href="/client/account"
              className="inline-flex items-center px-6 py-3 text-base font-semibold text-white bg-primary-500/20 border border-primary-300 rounded-lg hover:bg-primary-500/30 transition-colors"
            >
              View Recommendations
            </Link>
          </div>
        </div>
        
        {/* Decorative elements */}
        <div className="absolute right-0 top-0 h-full w-1/2 hidden lg:block" aria-hidden="true">
          <div className="absolute right-10 top-1/4 w-48 h-48 bg-primary-400/20 rounded-full blur-3xl" />
          <div className="absolute right-20 bottom-1/4 w-64 h-64 bg-primary-300/20 rounded-full blur-3xl" />
        </div>
      </section>

      {/* Categories */}
      {categories.length > 0 && (
        <section aria-label="Shop by category">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-secondary-900">Shop by Category</h2>
            <Link href="/client/catalog" className="text-sm font-medium text-primary-600 hover:text-primary-500">
              View all →
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {categories.slice(0, 10).map((category) => (
              <Link
                key={category.id}
                href={`/client/catalog?category=${category.id}`}
                className="card-hover p-6 text-center group"
              >
                <div className="w-16 h-16 bg-primary-100 rounded-xl flex items-center justify-center mx-auto mb-3 group-hover:bg-primary-200 transition-colors">
                  <svg className="w-8 h-8 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                  </svg>
                </div>
                <h3 className="font-medium text-secondary-900">{category.name}</h3>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Personalized Recommendations */}
      <RecommendationCarousel
        title="Recommended for You"
        k={10}
        fallbackProducts={popularProducts}
      />

      {/* Trending Products */}
      {popularProducts.length > 0 && (
        <section aria-label="Trending products">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-secondary-900">Trending Now</h2>
            <Link href="/client/catalog?sort=popular" className="text-sm font-medium text-primary-600 hover:text-primary-500">
              View all →
            </Link>
          </div>
          <ProductGrid products={popularProducts} />
        </section>
      )}

      {/* Features */}
      <section className="border-t border-secondary-200 pt-12" aria-label="Features">
        <h2 className="text-2xl font-bold text-secondary-900 text-center mb-12">Why ShopSense AI?</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {[
            {
              icon: (
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                </svg>
              ),
              title: 'Smart Recommendations',
              description: 'Hybrid AI algorithms combine collaborative and content-based filtering for personalized suggestions.',
            },
            {
              icon: (
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              ),
              title: 'Fast Delivery',
              description: 'Lightning-fast shipping with real-time tracking on all orders.',
            },
            {
              icon: (
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
              ),
              title: 'Secure Checkout',
              description: 'Bank-grade encryption and secure payment processing for peace of mind.',
            },
          ].map((feature, index) => (
            <div key={index} className="text-center p-6 card-hover">
              <div className="w-14 h-14 bg-primary-100 rounded-xl flex items-center justify-center mx-auto mb-4 text-primary-600">
                {feature.icon}
              </div>
              <h3 className="text-lg font-semibold text-secondary-900 mb-2">{feature.title}</h3>
              <p className="text-secondary-600">{feature.description}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}