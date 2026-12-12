/**
 * Generates public/robots.txt and public/sitemap.xml before dev/build.
 *
 * - Uses VITE_SITE_URL from the environment or .env files.
 * - When Supabase is configured, published product and collection URLs are
 *   fetched with the public anon key, so Row Level Security decides what is
 *   public. No service-role key is ever used.
 * - Falls back to the local dev origin so local builds still work.
 */
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const root = process.cwd();

function loadEnvFile(file) {
  if (!existsSync(file)) return {};
  const result = {};
  for (const rawLine of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq === -1) continue;
    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    result[key] = value;
  }
  return result;
}

const env = {
  ...loadEnvFile(resolve(root, '.env')),
  ...loadEnvFile(resolve(root, '.env.local')),
  ...loadEnvFile(resolve(root, '.env.production')),
  ...process.env,
};

const siteUrl = (env.VITE_SITE_URL || '').trim().replace(/\/+$/, '');
const base = siteUrl || 'http://localhost:5193';
if (!siteUrl) {
  console.warn(
    '[seo] VITE_SITE_URL is not set — sitemap and robots use http://localhost:5193.'
  );
}

const staticRoutes = [
  { path: '/', priority: '1.0', changefreq: 'weekly' },
  { path: '/shop', priority: '0.9', changefreq: 'weekly' },
  { path: '/about', priority: '0.6', changefreq: 'monthly' },
  { path: '/contact', priority: '0.6', changefreq: 'monthly' },
  { path: '/shipping', priority: '0.5', changefreq: 'monthly' },
  { path: '/faq', priority: '0.5', changefreq: 'monthly' },
  { path: '/privacy', priority: '0.3', changefreq: 'yearly' },
  { path: '/terms', priority: '0.3', changefreq: 'yearly' },
];

const supabaseUrl = (env.VITE_SUPABASE_URL || '').trim().replace(/\/+$/, '');
const anonKey = (env.VITE_SUPABASE_ANON_KEY || '').trim();

async function fetchRows(table, select) {
  if (!supabaseUrl || !anonKey) return [];
  try {
    const response = await fetch(
      `${supabaseUrl}/rest/v1/${table}?select=${encodeURIComponent(select)}`,
      {
        headers: {
          apikey: anonKey,
          Authorization: `Bearer ${anonKey}`,
          Accept: 'application/json',
        },
      }
    );
    if (!response.ok) {
      console.warn(`[seo] ${table} request failed (${response.status}); skipping.`);
      return [];
    }
    const rows = await response.json();
    return Array.isArray(rows) ? rows : [];
  } catch (error) {
    console.warn(`[seo] Could not load ${table}: ${error.message}`);
    return [];
  }
}

function escapeXml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function urlEntry(path, { lastmod, changefreq = 'monthly', priority = '0.5' } = {}) {
  const loc = `${base}${path}`;
  return [
    '  <url>',
    `    <loc>${escapeXml(loc)}</loc>`,
    lastmod ? `    <lastmod>${escapeXml(lastmod)}</lastmod>` : null,
    `    <changefreq>${changefreq}</changefreq>`,
    `    <priority>${priority}</priority>`,
    '  </url>',
  ]
    .filter(Boolean)
    .join('\n');
}

const [products, categories] = await Promise.all([
  fetchRows('products', 'slug,updated_at'),
  fetchRows('categories', 'slug,updated_at'),
]);

const today = new Date().toISOString().slice(0, 10);
const entries = [];

for (const route of staticRoutes) {
  entries.push(
    urlEntry(route.path, {
      lastmod: today,
      changefreq: route.changefreq,
      priority: route.priority,
    })
  );
}

for (const category of categories) {
  if (!category?.slug) continue;
  entries.push(
    urlEntry(`/collections/${category.slug}`, {
      lastmod: category.updated_at?.slice(0, 10) || today,
      changefreq: 'weekly',
      priority: '0.7',
    })
  );
}

for (const product of products) {
  if (!product?.slug) continue;
  entries.push(
    urlEntry(`/products/${product.slug}`, {
      lastmod: product.updated_at?.slice(0, 10) || today,
      changefreq: 'weekly',
      priority: '0.8',
    })
  );
}

const sitemap = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...entries,
  '</urlset>',
  '',
].join('\n');

const robots = [
  'User-agent: *',
  'Allow: /',
  'Disallow: /admin',
  'Disallow: /cart',
  'Disallow: /checkout',
  'Disallow: /order-success',
  '',
  `Sitemap: ${base}/sitemap.xml`,
  '',
].join('\n');

mkdirSync(resolve(root, 'public'), { recursive: true });
writeFileSync(resolve(root, 'public', 'sitemap.xml'), sitemap, 'utf8');
writeFileSync(resolve(root, 'public', 'robots.txt'), robots, 'utf8');

const total = entries.length;
console.log(`[seo] Wrote sitemap.xml with ${total} URLs for ${base}`);
console.log(`[seo] Wrote robots.txt`);
