import { isSupabaseConfigured } from '../supabase';
import type { StoreApi } from './contract';
import { localApi } from './local';
import { supabaseApi } from './supabaseAdapter';

/**
 * The storefront runs against Supabase when VITE_SUPABASE_URL and
 * VITE_SUPABASE_ANON_KEY are present. Otherwise it uses a fully working
 * browser-local store so the project can be reviewed without credentials.
 *
 * Local mode is a development/demo adapter — it is not a secure backend and
 * must never be used in production for real orders.
 */
export const api: StoreApi = isSupabaseConfigured ? supabaseApi : localApi;
export const isLocalMode = api.mode === 'local';
export type { StoreApi };
