export const dynamic = 'force-dynamic';

// apps/web/src/app/(client)/catalog/page.tsx
// Catalog page with search, filters, and product grid

import { createServerSupabaseClient } from '@/lib/supabase-server';
import { ProductGrid } from '@/components/ProductGrid';
import { Metadata } from 'next';
import Link from 'next/link';

interface CatalogPageProps {
  searchParams: Promise<{
    q?: string;
    category?: string;
    min_price?: string;
    max_price?: string;
    sort?: string;
    page?: string;
  }>;
}

export const metadata: Metadata = {
  title: 'Product Catalog',
  description: 'Browse our full product catalog with advanced filtering and search',
};

const PRODUCTS_PER_PAGE = 20;

async function getProducts(params: {
  query?: string;
  categoryId?: string;
  minPrice?: number;
  maxPrice?: number;
  sort?: string;
  page?: number;
  limit?: number;
}) {
  const supabase = createServerSupabaseClient();
  
  let query = supabase
    .from('PRODUCTS')
    .select('*', { count: 'exact' })
    .gt('stock', 0);

  if (params.query) {
    query = query.ilike('name', `%${params.query}%`);
  }

  if (params.categoryId) {
    query = query.eq('category_id', params.categoryId);
  }

  if (params.minPrice !== undefined) {
    query = query.gte('price', params.minPrice);
  }

  if (params.maxPrice !== undefined) {
    query = query.lte('price', params.maxPrice);
  }

  // Apply sorting
  switch (params.sort) {
    case 'price_asc':
      query = query.order('price', { ascending: true });
      break;
    case 'price_desc':
      query = query.order('price', { ascending: false });
      break;
    case 'newest':
      query = query.order('created_at', { ascending: false });
      break;
    case 'popular':
      query = query.order('created_at', { ascending: false }); // Fallback - would need view count
      break;
    default:
      query = query.order('created_at', { ascending: false });
  }

  // Apply pagination
  const page = params.page || 1;
  const limit = params.limit || PRODUCTS_PER_PAGE;
  const from = (page - 1) * limit;
  const to = from + limit - 1;

  query = query.range(from, to);

  const { data, error, count } = await query;

  if (error) throw error;

  return {
    products: data || [],
    totalCount: count || 0,
    totalPages: Math.ceil((count || 0) / limit),
    currentPage: page,
  };
}

async function getCategories() {
  const supabase = createServerSupabaseClient();
  const { data, error } = await supabase
    .from('CATEGORIES')
    .select('*')
    .order('name');
  return data || [];
}

export default async function CatalogPage({ searchParams }: CatalogPageProps) {
  const resolvedParams = await searchParams;
  
  const query = resolvedParams.q || '';
  const categoryId = resolvedParams.category || '';
  const minPrice = resolvedParams.min_price ? parseFloat(resolvedParams.min_price) : undefined;
  const maxPrice = resolvedParams.max_price ? parseFloat(resolvedParams.max_price) : undefined;
  const sort = resolvedParams.sort || 'newest';
  const page = resolvedParams.page ? parseInt(resolvedParams.page, 10) : 1;

  const [result, categories] = await Promise.all([
    getProducts({
      query: query || undefined,
      categoryId: categoryId || undefined,
      minPrice,
      maxPrice,
      sort,
      page,
    }),
    getCategories(),
  ]);

  const { products, totalCount, totalPages, currentPage } = result;

  // Generate pagination URLs
  const createPageUrl = (pageNum: number) => {
    const params = new URLSearchParams();
    if (query) params.set('q', query);
    if (categoryId) params.set('category', categoryId);
    if (minPrice !== undefined) params.set('min_price', minPrice.toString());
    if (maxPrice !== undefined) params.set('max_price', maxPrice.toString());
    if (sort !== 'newest') params.set('sort', sort);
    if (pageNum > 1) params.set('page', pageNum.toString());
    return `/client/catalog?${params.toString()}`;
  };

  const hasFilters = query || categoryId || minPrice !== undefined || maxPrice !== undefined;

  return (
    <div className="flex flex-col lg:flex-row gap-8">
      {/* Sidebar Filters */}
      <aside className="lg:w-64 flex-shrink-0 hidden lg:block">
        <div className="sticky top-24 space-y-6">
          {/* Search */}
          <form action="/client/catalog" method="GET" className="space-y-4">
            <div>
              <label htmlFor="search" className="block text-sm font-medium text-secondary-700 mb-1">
                Search
              </label>
              <input
                type="search"
                id="search"
                name="q"
                value={query}
                placeholder="Search products..."
                className="w-full px-3 py-2 text-sm border border-secondary-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>

            {/* Category Filter */}
            <div>
              <label htmlFor="category" className="block text-sm font-medium text-secondary-700 mb-1">
                Category
              </label>
              <select
                id="category"
                name="category"
                value={categoryId}
                onChange={(e) => {
                  const params = new URLSearchParams(window.location.search);
                  if (e.target.value) {
                    params.set('category', e.target.value);
                  } else {
                    params.delete('category');
                  }
                  params.delete('page');
                  window.location.href = `/client/catalog?${params.toString()}`;
                }}
                className="w-full px-3 py-2 text-sm border border-secondary-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-white"
              >
                <option value="">All Categories</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
            </div>

            {/* Price Range */}
            <div>
              <label className="block text-sm font-medium text-secondary-700 mb-1">
                Price Range
              </label>
              <div className="flex items-center space-x-2">
                <input
                  type="number"
                  name="min_price"
                  value={minPrice || ''}
                  placeholder="Min"
                  min="0"
                  step="0.01"
                  className="flex-1 px-3 py-2 text-sm border border-secondary-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
                <span className="text-secondary-400">-</span>
                <input
                  type="number"
                  name="max_price"
                  value={maxPrice || ''}
                  placeholder="Max"
                  min="0"
                  step="0.01"
                  className="flex-1 px-3 py-2 text-sm border border-secondary-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                />
              </div>
            </div>

            {/* Sort */}
            <div>
              <label htmlFor="sort" className="block text-sm font-medium text-secondary-700 mb-1">
                Sort By
              </label>
              <select
                id="sort"
                name="sort"
                value={sort}
                onChange={(e) => {
                  const params = new URLSearchParams(window.location.search);
                  if (e.target.value !== 'newest') {
                    params.set('sort', e.target.value);
                  } else {
                    params.delete('sort');
                  }
                  params.delete('page');
                  window.location.href = `/client/catalog?${params.toString()}`;
                }}
                className="w-full px-3 py-2 text-sm border border-secondary-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-white"
              >
                <option value="newest">Newest First</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="popular">Most Popular</option>
              </select>
            </div>

            {hasFilters && (
              <button
                type="button"
                onClick={() => window.location.href = '/client/catalog'}
                className="w-full px-4 py-2 text-sm font-medium text-secondary-600 hover:text-secondary-900 transition-colors"
              >
                Clear All Filters
              </button>
            )}
          </form>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0">
        {/* Results Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-secondary-900">
              {query ? `Search results for "${query}"` : categoryId ? categories.find(c => c.id === categoryId)?.name || 'Category' : 'All Products'}
            </h1>
            <p className="mt-1 text-secondary-600">
              {totalCount} product{totalCount !== 1 ? 's' : ''} found
            </p>
          </div>

          {/* Mobile filter toggle */}
          <div className="lg:hidden">
            <button className="px-4 py-2 text-sm font-medium text-secondary-600 bg-white border border-secondary-300 rounded-lg hover:bg-secondary-50 transition-colors flex items-center gap-2">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 12a1 1 0 011-1h12a1 1 0 011 1v2a1 1 0 01-1 1H6a1 1 0 01-1-1v-2z" />
              </svg>
              Filters
            </button>
          </div>
        </div>

        {/* Product Grid */}
        {products.length > 0 ? (
          <>
            <ProductGrid products={products} />
            
            {/* Pagination */}
            {totalPages > 1 && (
              <nav className="mt-8 flex items-center justify-center gap-2" aria-label="Pagination">
                {currentPage > 1 && (
                  <Link
                    href={createPageUrl(currentPage - 1)}
                    className="px-4 py-2 text-sm font-medium text-secondary-600 bg-white border border-secondary-300 rounded-lg hover:bg-secondary-50 transition-colors"
                  >
                    Previous
                  </Link>
                )}
                
                <div className="flex items-center gap-1">
                  {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                    let pageNum: number;
                    if (totalPages <= 5) {
                      pageNum = i + 1;
                    } else if (currentPage <= 3) {
                      pageNum = i + 1;
                    } else if (currentPage >= totalPages - 2) {
                      pageNum = totalPages - 4 + i;
                    } else {
                      pageNum = currentPage - 2 + i;
                    }
                    
                    return (
                      <Link
                        key={pageNum}
                        href={createPageUrl(pageNum)}
                        className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
                          pageNum === currentPage
                            ? 'bg-primary-600 text-white'
                            : 'text-secondary-600 bg-white border border-secondary-300 hover:bg-secondary-50'
                        }`}
                      >
                        {pageNum}
                      </Link>
                    );
                  })}
                </div>

                {currentPage < totalPages && (
                  <Link
                    href={createPageUrl(currentPage + 1)}
                    className="px-4 py-2 text-sm font-medium text-secondary-600 bg-white border border-secondary-300 rounded-lg hover:bg-secondary-50 transition-colors"
                  >
                    Next
                  </Link>
                )}
              </nav>
            )}
          </>
        ) : (
          <div className="text-center py-16">
            <svg className="w-16 h-16 text-secondary-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <h2 className="text-xl font-semibold text-secondary-900 mb-2">No products found</h2>
            <p className="text-secondary-600 mb-6">
              {hasFilters 
                ? 'Try adjusting your filters or search terms.'
                : 'We don\'t have any products in stock at the moment.'
              }
            </p>
            {hasFilters && (
              <button
                onClick={() => window.location.href = '/client/catalog'}
                className="px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 transition-colors"
              >
                Clear Filters
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}