import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const STORAGE_KEY = 'cellpredict-anonymous-user-id';

/**
 * Get or create a persistent anonymous user ID.
 * Stored in localStorage so it survives page reloads but not browser data clears.
 */
export function getAnonymousUserId(): string {
  let userId = localStorage.getItem(STORAGE_KEY);
  if (!userId) {
    userId = crypto.randomUUID();
    localStorage.setItem(STORAGE_KEY, userId);
  }
  return userId;
}

/**
 * Check whether Supabase environment variables are configured.
 */
export function isSupabaseConfigured(): boolean {
  const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;
  return Boolean(url && key);
}

let _client: SupabaseClient | null = null;

/**
 * Get the singleton Supabase client.
 * Includes the anonymous user ID in every request header for RLS.
 * Returns null if Supabase is not configured.
 */
export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  if (_client) return _client;

  const url = import.meta.env.VITE_SUPABASE_URL as string;
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

  _client = createClient(url, key, {
    global: {
      headers: {
        'x-anonymous-user-id': getAnonymousUserId(),
      },
    },
  });

  return _client;
}
