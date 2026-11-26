export const dynamic = 'force-dynamic';

// apps/web/src/app/(client)/cart/page.tsx
// Cart page with item management

import { createServerSupabaseClient } from '@/lib/supabase-server';
import { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { CartClient } from './CartClient';
import type { CartItem } from '@/hooks/useCart';

export const metadata: Metadata = {
  title: 'Shopping Cart',
  description: 'Review and manage your shopping cart',
};

async function getCartItems(userId: string): Promise<CartItem[]> {
  const supabase = createServerSupabaseClient();
  
  const { data: cart } = await supabase
    .from('CARTS')
    .select('id')
    .eq('user_id', userId)
    .single();

  if (!cart) return [];

  const { data: items, error } = await supabase
    .from('CART_ITEMS')
    .select(`
      id,
      product_id,
      quantity,
      created_at,
      product:PRODUCTS!inner (
        id,
        name,
        price,
        image_url,
        stock
      )
    `)
    .eq('cart_id', cart.id);

  if (error) throw error;

  // Transform the data to match CartItem type (product is an array due to Supabase join)
  return (items || []).map(item => ({
    ...item,
    product: item.product[0],
  })) as CartItem[];
}

export default async function CartPage() {
  const supabase = createServerSupabaseClient();
  
  const { data: { user } } = await supabase.auth.getUser();
  
  if (!user) {
    return (
      <div className="text-center py-16">
        <svg className="w-16 h-16 text-secondary-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 11V7a2 2 0 00-2-2H6a2 2 0 00-2 2v4a2 2 0 002 2h12a2 2 0 002-2zm0 0l4 4m-4-4h-4m4 4l-4 4m4-4V7" />
        </svg>
        <h1 className="text-2xl font-bold text-secondary-900 mb-2">Please sign in to view your cart</h1>
        <p className="text-secondary-600 mb-6">Your cart is saved to your account. Sign in to access it.</p>
        <Link href={`/login?redirect=/client/cart`} className="px-6 py-3 text-lg font-semibold text-white bg-primary-600 rounded-lg hover:bg-primary-700 transition-colors inline-block">
          Sign In
        </Link>
      </div>
    );
  }

  const items = await getCartItems(user.id);

  return (
    <CartClient initialItems={items} userId={user.id} />
  );
}