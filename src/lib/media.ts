import { api } from './api';
import { cloudinaryConfig, hasCloudinary, isSupabaseConfigured, supabase } from './supabase';
import type { MediaAsset } from './types';
import { slugify, uniqueId } from './utils';

const MAX_UPLOAD_BYTES = 12 * 1024 * 1024;

async function compressImage(file: File): Promise<Blob> {
  if (!file.type.startsWith('image/') || file.type === 'image/gif' || file.type === 'image/svg+xml') {
    return file;
  }
  try {
    const bitmap = await createImageBitmap(file);
    const maxEdge = 1800;
    const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
    const width = Math.round(bitmap.width * scale);
    const height = Math.round(bitmap.height * scale);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', 0.84)
    );
    return blob ?? file;
  } catch {
    return file;
  }
}

async function uploadToCloudinary(file: File): Promise<string> {
  const body = new FormData();
  body.append('file', file);
  body.append('upload_preset', cloudinaryConfig.uploadPreset as string);
  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${cloudinaryConfig.cloudName}/image/upload`,
    { method: 'POST', body }
  );
  if (!response.ok) {
    const payload = await response.json().catch(() => null);
    throw new Error(payload?.error?.message || 'Cloudinary upload failed.');
  }
  const payload = (await response.json()) as { secure_url?: string };
  if (!payload.secure_url) throw new Error('Cloudinary did not return an image URL.');
  return payload.secure_url;
}

async function uploadToSupabase(file: File, fileName: string): Promise<string> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const path = `${Date.now()}-${slugify(fileName.replace(/\.[^.]+$/, ''))}.jpg`;
  const { error } = await supabase.storage.from('media').upload(path, file, {
    contentType: file.type || 'image/jpeg',
    upsert: false,
  });
  if (error) throw new Error(error.message);
  const { data } = supabase.storage.from('media').getPublicUrl(path);
  return data.publicUrl;
}

async function readAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read the selected file.'));
    reader.readAsDataURL(blob);
  });
}

export async function uploadMediaFile(
  file: File,
  altText = ''
): Promise<MediaAsset> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose an image file.');
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error('Images must be smaller than 12 MB.');
  }

  const compressed = await compressImage(file);
  let url: string;

  if (hasCloudinary) {
    url = await uploadToCloudinary(
      new File([compressed], file.name, { type: compressed.type || file.type })
    );
  } else if (isSupabaseConfigured) {
    url = await uploadToSupabase(
      new File([compressed], file.name, { type: compressed.type || file.type }),
      file.name
    );
  } else {
    url = await readAsDataUrl(compressed);
  }

  const asset: MediaAsset = {
    id: uniqueId('media'),
    url,
    alt_text: altText,
    created_at: new Date().toISOString(),
  };
  return api.addMedia(asset);
}

export { MAX_UPLOAD_BYTES };
