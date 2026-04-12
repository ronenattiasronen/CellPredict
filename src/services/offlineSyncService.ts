/**
 * Offline sync service — listens for online events and flushes
 * any pending Supabase writes that fell back to IndexedDB.
 *
 * The SupabaseStrategy already handles fallback (save to IndexedDB on failure).
 * This service ensures data gets synced back to Supabase when connectivity returns.
 */

import { isSupabaseConfigured } from './supabaseClient.js';

let initialized = false;
let flushCallback: (() => Promise<void>) | null = null;

/**
 * Register a callback that re-saves current project data to Supabase.
 * Typically called from ProjectWorkspace with its save function.
 */
export function registerSyncCallback(callback: () => Promise<void>): void {
  flushCallback = callback;
}

/**
 * Clear the sync callback (e.g., on unmount).
 */
export function unregisterSyncCallback(): void {
  flushCallback = null;
}

/**
 * Initialize the online event listener. Idempotent — safe to call multiple times.
 */
export function initOfflineSync(): void {
  if (initialized || !isSupabaseConfigured()) return;
  initialized = true;

  window.addEventListener('online', () => {
    if (flushCallback) {
      flushCallback().catch((err) => {
        console.warn('Offline sync flush failed:', err);
      });
    }
  });
}
