import { useCallback, useEffect, useState } from 'react';
import { formatSupabaseError, supabase, supabaseConfig } from '../lib/supabaseClient.js';

export function useAuth() {
  const [session, setSession] = useState(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState(null);

  useEffect(() => {
    if (!supabaseConfig.isConfigured || !supabase) {
      setLoading(false);
      return undefined;
    }

    let isMounted = true;

    async function initAuth() {
      try {
        const { data, error } = await supabase.auth.getSession();
        if (!isMounted) return;
        if (error) {
          setAuthError(formatSupabaseError(error, 'Failed to restore session.'));
        } else {
          setSession(data?.session ?? null);
          setUser(data?.session?.user ?? null);
        }
      } catch (err) {
        if (isMounted) {
          setAuthError(err.message || 'Authentication initialization failed.');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    initAuth();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!isMounted) return;
      setSession(nextSession ?? null);
      setUser(nextSession?.user ?? null);
      setAuthError(null);
      setLoading(false);
    });

    return () => {
      isMounted = false;
      subscription?.unsubscribe();
    };
  }, []);

  const signIn = useCallback(async (email, password) => {
    if (!supabase) {
      throw new Error('Supabase is not configured.');
    }
    setAuthError(null);
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) {
      const msg = formatSupabaseError(error, 'Sign in failed.');
      setAuthError(msg);
      throw new Error(msg);
    }
    return data;
  }, []);

  const signUp = useCallback(async (email, password) => {
    if (!supabase) {
      throw new Error('Supabase is not configured.');
    }
    setAuthError(null);
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
    });
    if (error) {
      const msg = formatSupabaseError(error, 'Account creation failed.');
      setAuthError(msg);
      throw new Error(msg);
    }
    return data;
  }, []);

  const signOut = useCallback(async () => {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) {
      throw new Error(formatSupabaseError(error, 'Sign out failed.'));
    }
  }, []);

  return {
    session,
    user,
    loading,
    authError,
    isConfigured: supabaseConfig.isConfigured,
    signIn,
    signUp,
    signOut,
  };
}
