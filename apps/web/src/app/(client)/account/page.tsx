export const dynamic = 'force-dynamic';

// apps/web/src/app/(client)/account/page.tsx
// Account page with profile and order history

import { createServerSupabaseClient } from '@/lib/supabase-server';
import { Metadata } from 'next';
import { AccountClient } from './AccountClient';

export const metadata: Metadata = {
  title: 'My Account',
  description: 'Manage your profile and view order history',
};

async function getUserProfile(userId: string) {
  const supabase = createServerSupabaseClient();
  const { data, error } = await supabase
    .from('USERS')
    .select('full_name, email, role, created_at')
    .eq('id', userId)
    .single();

  if (error) throw error;
  return data;
}

async function getOrders(userId: string) {
  const supabase = createServerSupabaseClient();
  const { data, error } = await supabase
    .from('ORDERS')
    .select(`
      *,
      items:ORDER_ITEMS (
        *,
        product:PRODUCTS (
          id,
          name,
          image_url,
          price
        )
      )
    `)
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

export default async function AccountPage() {
  const supabase = createServerSupabaseClient();
  
  const { data: { user } } = await supabase.auth.getUser();
  
  if (!user) {
    return (
      <div className="text-center py-16">
        <svg className="w-16 h-16 text-secondary-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
        </svg>
        <h1 className="text-2xl font-bold text-secondary-900 mb-2">Please sign in to view your account</h1>
        <p className="text-secondary-600 mb-6">Sign in to manage your profile and view order history.</p>
        <a href={`/login?redirect=/client/account`} className="px-6 py-3 text-lg font-semibold text-white bg-primary-600 rounded-lg hover:bg-primary-700 transition-colors inline-block">
          Sign In
        </a>
      </div>
    );
  }

  const [profile, orders] = await Promise.all([
    getUserProfile(user.id),
    getOrders(user.id),
  ]);

  return (
    <AccountClient 
      user={user}
      profile={profile}
      initialOrders={orders}
    />
  );
}