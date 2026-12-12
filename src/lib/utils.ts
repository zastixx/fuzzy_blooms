import type { StoreSettings } from './types';

export function formatINR(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) {
    return 'Price on request';
  }
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/['’"]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function classNames(...values: Array<string | false | null | undefined>): string {
  return values.filter(Boolean).join(' ');
}

export function uniqueId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
}

export function makeOrderNumber(): string {
  const date = new Date();
  const stamp = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(
    date.getDate()
  ).padStart(2, '0')}`;
  const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `FB-${stamp}-${suffix}`;
}

export function computeShipping(
  subtotal: number,
  settings: Pick<StoreSettings, 'shipping_fee' | 'free_shipping_threshold'>
): { fee: number | null; free: boolean } {
  if (
    settings.free_shipping_threshold !== null &&
    settings.free_shipping_threshold > 0 &&
    subtotal >= settings.free_shipping_threshold
  ) {
    return { fee: 0, free: true };
  }
  if (settings.shipping_fee === null) {
    return { fee: null, free: false };
  }
  return { fee: settings.shipping_fee, free: settings.shipping_fee === 0 };
}

export function productAvailability(product: {
  inventory: number;
  price: number | null;
  active: boolean;
}): { label: string; tone: 'ok' | 'low' | 'out' | 'draft' } {
  if (!product.active) return { label: 'Draft', tone: 'draft' };
  if (product.price === null) return { label: 'Price on request', tone: 'draft' };
  if (product.inventory <= 0) return { label: 'Sold out', tone: 'out' };
  if (product.inventory <= 3) return { label: 'Only a few left', tone: 'low' };
  return { label: 'Available', tone: 'ok' };
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function isValidIndianPhone(phone: string): boolean {
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 13;
}

export function formatDate(value: string): string {
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(value));
}

export function formatDateTime(value: string): string {
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(value));
}

export function getInitials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}
