// apps/web/src/lib/supabase-server.ts
// ShopSense AI - Server-side Supabase client configuration
// Uses environment variables for project URL and keys

import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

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
 * Creates a Supabase client for use on the server (server components, API routes)
 * Uses the anon key by default, or service role key for admin operations
 */
export function createServerSupabaseClient(options?: { useServiceRole?: boolean }) {
  const { supabaseUrl, supabaseAnonKey, supabaseServiceKey } = getEnvVars()
  
  const key = options?.useServiceRole ? (supabaseServiceKey ?? supabaseAnonKey) : supabaseAnonKey
  
  if (options?.useServiceRole && !supabaseServiceKey) {
    throw new Error('SUPABASE_SERVICE_ROLE_KEY is required for admin operations')
  }

  const cookieStore = cookies()
  
  return createServerClient(supabaseUrl, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll(cookiesToSet: Array<{ name: string; value: string; options?: Record<string, unknown> }>) {
        cookiesToSet.forEach(({ name, value, options }) => {
          cookieStore.set(name, value, options)
        })
      },
    },
  })
}

/**
 * Creates a Supabase client with service role key for admin operations
 * Should only be used in trusted server contexts (API routes, server actions)
 * Bypasses RLS policies - use with caution
 */
export function createAdminClient() {
  const { supabaseUrl, supabaseServiceKey } = getEnvVars()
  
  if (!supabaseServiceKey) {
    throw new Error('SUPABASE_SERVICE_ROLE_KEY is required for admin client')
  }
  
  const cookieStore = cookies()
  
  return createServerClient(supabaseUrl, supabaseServiceKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll(cookiesToSet: Array<{ name: string; value: string; options?: Record<string, unknown> }>) {
        cookiesToSet.forEach(({ name, value, options }) => {
          cookieStore.set(name, value, options)
        })
      },
    },
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })
}