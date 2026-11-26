export const dynamic = 'force-dynamic';

// apps/web/src/app/(client)/checkout/page.tsx
// Checkout page with simulated payment

import { createServerSupabaseClient } from '@/lib/supabase-server';
import { Metadata } from 'next';
import { CheckoutClient } from './CheckoutClient';
import type { CheckoutItem } from './CheckoutClient';

export const metadata: Metadata = {
  title: 'Checkout',
  description: 'Complete your purchase securely',
};

async function getCartItems(userId: string): Promise<CheckoutItem[]> {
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
      quantity,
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

  // Transform the data to match CheckoutItem type (product is an array due to Supabase join)
  return (items || []).map(item => ({
    ...item,
    product: item.product[0],
  })) as CheckoutItem[];
}

export default async function CheckoutPage() {
  const supabase = createServerSupabaseClient();
  
  const { data: { user } } = await supabase.auth.getUser();
  
  if (!user) {
    return (
      <div className="text-center py-16">
        <svg className="w-16 h-16 text-secondary-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
        </svg>
        <h1 className="text-2xl font-bold text-secondary-900 mb-2">Please sign in to checkout</h1>
        <p className="text-secondary-600 mb-6">You need to be signed in to complete your purchase.</p>
        <a href={`/login?redirect=/client/checkout`} className="px-6 py-3 text-lg font-semibold text-white bg-primary-600 rounded-lg hover:bg-primary-700 transition-colors inline-block">
          Sign In
        </a>
      </div>
    );
  }

  const items = await getCartItems(user.id);

  if (items.length === 0) {
    return (
      <div className="text-center py-16">
        <svg className="w-16 h-16 text-secondary-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 11V7a2 2 0 00-2-2H6a2 2 0 00-2 2v4a2 2 0 002 2h12a2 2 0 002-2zm0 0l4 4m-4-4h-4m4 4l-4 4m4-4V7" />
        </svg>
        <h1 className="text-2xl font-bold text-secondary-900 mb-2">Your cart is empty</h1>
        <p className="text-secondary-600 mb-6">Add some products before checking out.</p>
        <a href="/client/catalog" className="px-6 py-3 text-lg font-semibold text-white bg-primary-600 rounded-lg hover:bg-primary-700 transition-colors inline-block">
          Continue Shopping
        </a>
      </div>
    );
  }

  // Get user profile for pre-filling
  const { data: profile } = await supabase
    .from('USERS')
    .select('full_name, email')
    .eq('id', user.id)
    .single();

  return (
    <CheckoutClient 
      initialItems={items} 
      userId={user.id}
      userEmail={user.email || ''}
      userName={profile?.full_name || ''}
    />
  );
}