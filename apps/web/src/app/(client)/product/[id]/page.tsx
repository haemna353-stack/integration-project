export const dynamic = 'force-dynamic';

// apps/web/src/app/(client)/product/[id]/page.tsx
// Product detail page with similar products recommendations

import { createServerSupabaseClient } from '@/lib/supabase-server';
import { RecommendationCarousel } from '@/components/RecommendationCarousel';
import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ProductDetailClient } from './ProductDetailClient';
import type { Products } from '@/lib/supabase';

interface ProductPageProps {
  params: Promise<{ id: string }>;
}

export interface ProductWithCategory extends Products {
  category: {
    id: string;
    name: string;
    description: string | null;
    created_at: string;
  } | null;
}

async function getProduct(id: string): Promise<ProductWithCategory | null> {
  const supabase = createServerSupabaseClient();
  const { data, error } = await supabase
    .from('PRODUCTS')
    .select(`
      *,
      category:CATEGORIES(*)
    `)
    .eq('id', id)
    .single();

  if (error || !data) return null;
  return data as ProductWithCategory;
}

async function getPopularProducts(limit = 8): Promise<Products[]> {
  const supabase = createServerSupabaseClient();
  const { data, error } = await supabase
    .from('PRODUCTS')
    .select('*')
    .gt('stock', 0)
    .order('created_at', { ascending: false })
    .limit(limit);
  return data || [];
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const resolvedParams = await params;
  const product = await getProduct(resolvedParams.id);
  
  if (!product) {
    return { title: 'Product Not Found' };
  }

  return {
    title: product.name,
    description: product.description || `Shop ${product.name} at ShopSense AI`,
    openGraph: {
      title: product.name,
      description: product.description || `Shop ${product.name} at ShopSense AI`,
      images: product.image_url ? [product.image_url] : [],
      type: 'website',
    },
  };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const resolvedParams = await params;
  const product = await getProduct(resolvedParams.id);
  const popularProducts = await getPopularProducts(8);

  if (!product) {
    notFound();
  }

  return (
    <div className="space-y-12">
      <ProductDetailClient product={product} category={product.category} />
      
      {/* Similar Products */}
      <RecommendationCarousel
        title="You May Also Like"
        productId={product.id}
        k={10}
        fallbackProducts={popularProducts}
      />
    </div>
  );
}