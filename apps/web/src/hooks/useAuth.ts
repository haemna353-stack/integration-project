'use client';

import { createClient } from '@/lib/supabase';
import { useEffect, useState } from 'react';
import type { User } from '@supabase/supabase-js';

interface AuthState {
  user: User | null;
  loading: boolean;
}

export function useAuth() {
  const [state, setState] = useState<AuthState>({
    user: null,
    loading: true,
  });

  useEffect(() => {
    const supabase = createClient();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setState({
        user: session?.user ?? null,
        loading: false,
      });
    });

    supabase.auth.getUser().then(({ data: { user } }) => {
      setState({
        user,
        loading: false,
      });
    });

    return () => subscription.unsubscribe();
  }, []);

  const signOut = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
  };

  return {
    user: state.user,
    loading: state.loading,
    signOut,
    isAuthenticated: !!state.user,
  };
}

export function useUserProfile() {
  const { user, loading } = useAuth();
  const [profile, setProfile] = useState<{ full_name: string; email: string; role: string } | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setProfile(null);
      setProfileLoading(false);
      return;
    }

    const supabase = createClient();
    
    supabase
      .from('USERS')
      .select('full_name, email, role')
      .eq('id', user.id)
      .single()
      .then(({ data, error }) => {
        if (!error && data) {
          setProfile(data);
        }
        setProfileLoading(false);
      });
  }, [user]);

  return {
    profile,
    loading: loading || profileLoading,
  };
}