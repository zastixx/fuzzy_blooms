import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim();
const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim();

export const isSupabaseConfigured = Boolean(url && anonKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(url as string, anonKey as string, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export const cloudinaryConfig = {
  cloudName: (import.meta.env.VITE_CLOUDINARY_CLOUD_NAME as string | undefined)?.trim(),
  uploadPreset: (import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET as string | undefined)?.trim(),
};

export const hasCloudinary = Boolean(
  cloudinaryConfig.cloudName && cloudinaryConfig.uploadPreset
);

export const siteUrl =
  ((import.meta.env.VITE_SITE_URL as string | undefined)?.trim() ||
    (typeof window !== 'undefined' ? window.location.origin : '')).replace(/\/$/, '');
