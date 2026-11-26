// apps/web/src/lib/supabase.ts
// ShopSense AI - Supabase client configuration for browser and server
// Uses environment variables for project URL and keys

import { createBrowserClient, isBrowser } from '@supabase/ssr'

// Browser client type for singleton pattern
type BrowserClient = ReturnType<typeof createBrowserClient>

/**
 * Gets Supabase environment variables with validation
 * Throws only when called, not at module load
 */
function getEnvVars() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error('Missing Supabase environment variables. Please set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY')
  }

  return { supabaseUrl, supabaseAnonKey, supabaseServiceKey }
}

/**
 * Creates a Supabase client for use in the browser (client components)
 * Uses the anon key for public access with RLS enforcement
 */
export function createClient() {
  const { supabaseUrl, supabaseAnonKey } = getEnvVars()
  return createBrowserClient(supabaseUrl, supabaseAnonKey)
}

/**
 * Singleton browser client for client components
 * Use this in 'use client' components
 */
let browserClient: BrowserClient | null = null

export function getBrowserClient() {
  if (!isBrowser()) {
    throw new Error('getBrowserClient() can only be called in browser context')
  }
  
  if (!browserClient) {
    browserClient = createClient()
  }
  
  return browserClient
}

// Type-safe database interface (generated from supabase/types.ts)
import type { Database } from '@/types/database'
export type { Database }

// Table type helpers
export type Users = Database['public']['Tables']['USERS']['Row']
export type Categories = Database['public']['Tables']['CATEGORIES']['Row']
export type Products = Database['public']['Tables']['PRODUCTS']['Row']
export type Carts = Database['public']['Tables']['CARTS']['Row']
export type CartItems = Database['public']['Tables']['CART_ITEMS']['Row']
export type Orders = Database['public']['Tables']['ORDERS']['Row']
export type OrderItems = Database['public']['Tables']['ORDER_ITEMS']['Row']
export type Interactions = Database['public']['Tables']['INTERACTIONS']['Row']
export type Recommendations = Database['public']['Tables']['RECOMMENDATIONS']['Row']

// Insert type helpers
export type UsersInsert = Database['public']['Tables']['USERS']['Insert']
export type CategoriesInsert = Database['public']['Tables']['CATEGORIES']['Insert']
export type ProductsInsert = Database['public']['Tables']['PRODUCTS']['Insert']
export type CartsInsert = Database['public']['Tables']['CARTS']['Insert']
export type CartItemsInsert = Database['public']['Tables']['CART_ITEMS']['Insert']
export type OrdersInsert = Database['public']['Tables']['ORDERS']['Insert']
export type OrderItemsInsert = Database['public']['Tables']['ORDER_ITEMS']['Insert']
export type InteractionsInsert = Database['public']['Tables']['INTERACTIONS']['Insert']
export type RecommendationsInsert = Database['public']['Tables']['RECOMMENDATIONS']['Insert']

// Update type helpers
export type UsersUpdate = Database['public']['Tables']['USERS']['Update']
export type CategoriesUpdate = Database['public']['Tables']['CATEGORIES']['Update']
export type ProductsUpdate = Database['public']['Tables']['PRODUCTS']['Update']
export type CartsUpdate = Database['public']['Tables']['CARTS']['Update']
export type CartItemsUpdate = Database['public']['Tables']['CART_ITEMS']['Update']
export type OrdersUpdate = Database['public']['Tables']['ORDERS']['Update']
export type OrderItemsUpdate = Database['public']['Tables']['ORDER_ITEMS']['Update']
export type InteractionsUpdate = Database['public']['Tables']['INTERACTIONS']['Update']
export type RecommendationsUpdate = Database['public']['Tables']['RECOMMENDATIONS']['Update']