import { SEED_CATEGORIES, SEED_HOMEPAGE, SEED_PRODUCTS, SEED_SETTINGS } from '../../data/seed';
import type {
  AdminStats,
  Category,
  Enquiry,
  HomepageContent,
  MediaAsset,
  Order,
  PlaceOrderInput,
  PlacedOrder,
  Product,
  StoreSettings,
} from '../types';
import { computeShipping, makeOrderNumber, uniqueId } from '../utils';
import type { StoreApi } from './contract';

const DB_KEY = 'fuzzy_blooms_local_db_v1';
const DB_VERSION = 1;

interface LocalDatabase {
  version: number;
  products: Product[];
  categories: Category[];
  settings: StoreSettings;
  homepage: HomepageContent;
  orders: Order[];
  media: MediaAsset[];
  enquiries: Enquiry[];
}

const sleep = (ms = 120) => new Promise((resolve) => setTimeout(resolve, ms));
const clone = <T,>(value: T): T => structuredClone(value);

function seedDatabase(): LocalDatabase {
  return {
    version: DB_VERSION,
    products: clone(SEED_PRODUCTS),
    categories: clone(SEED_CATEGORIES),
    settings: clone(SEED_SETTINGS),
    homepage: clone(SEED_HOMEPAGE),
    orders: [],
    media: [],
    enquiries: [],
  };
}

let memoryDb: LocalDatabase | null = null;

function load(): LocalDatabase {
  if (memoryDb) return memoryDb;
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as LocalDatabase;
      if (parsed.version === DB_VERSION) {
        memoryDb = parsed;
        return parsed;
      }
    }
  } catch {
    // Corrupt local data falls back to a fresh seed.
  }
  memoryDb = seedDatabase();
  save(memoryDb);
  return memoryDb;
}

function save(db: LocalDatabase): void {
  memoryDb = db;
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
  } catch (error) {
    if (error instanceof DOMException && error.name === 'QuotaExceededError') {
      throw new Error(
        'Local browser storage is full. Delete some uploaded media or connect Supabase for production storage.'
      );
    }
    throw error;
  }
}

function withCategory(db: LocalDatabase, product: Product): Product {
  return {
    ...clone(product),
    category: db.categories.find((c) => c.id === product.category_id) ?? null,
  };
}

export const localApi: StoreApi = {
  mode: 'local',

  async listProducts(options = {}) {
    await sleep(80);
    const db = load();
    return db.products
      .filter((p) => options.includeInactive || p.active)
      .map((p) => withCategory(db, p))
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  },

  async getProductBySlug(slug) {
    await sleep(80);
    const db = load();
    const product = db.products.find((p) => p.slug === slug);
    if (!product) return null;
    return withCategory(db, product);
  },

  async getProductById(id) {
    const db = load();
    const product = db.products.find((p) => p.id === id);
    return product ? withCategory(db, product) : null;
  },

  async saveProduct(product) {
    const db = load();
    const now = new Date().toISOString();
    const existingIndex = db.products.findIndex((p) => p.id === product.id);
    const images = [...(product.images ?? [])]
      .sort((a, b) => a.display_order - b.display_order)
      .map((image, index) => ({
        ...image,
        product_id: product.id,
        display_order: index,
      }));
    const variants = (product.variants ?? []).map((variant) => ({
      ...variant,
      product_id: product.id,
    }));
    const clean: Product = {
      ...clone(product),
      images,
      variants,
      updated_at: now,
      created_at:
        existingIndex >= 0 ? db.products[existingIndex].created_at : product.created_at || now,
      seo_title: product.seo_title || product.name,
      seo_description: product.seo_description || product.description.slice(0, 160),
    };
    if (existingIndex >= 0) {
      db.products[existingIndex] = clean;
    } else {
      db.products.unshift(clean);
    }
    save(db);
    return withCategory(db, clean);
  },

  async deleteProduct(id) {
    const db = load();
    db.products = db.products.filter((p) => p.id !== id);
    save(db);
  },

  async setProductActive(id, active) {
    const db = load();
    const product = db.products.find((p) => p.id === id);
    if (!product) throw new Error('Product not found');
    product.active = active;
    product.updated_at = new Date().toISOString();
    save(db);
  },

  async listCategories() {
    const db = load();
    return clone(db.categories).sort((a, b) => a.display_order - b.display_order);
  },

  async saveCategory(category) {
    const db = load();
    const now = new Date().toISOString();
    const index = db.categories.findIndex((c) => c.id === category.id);
    const clean = { ...clone(category), updated_at: now };
    if (index >= 0) {
      clean.created_at = db.categories[index].created_at;
      db.categories[index] = clean;
    } else {
      clean.created_at = now;
      db.categories.push(clean);
    }
    save(db);
    return clean;
  },

  async deleteCategory(id) {
    const db = load();
    const inUse = db.products.some((p) => p.category_id === id);
    if (inUse) throw new Error('Move or delete the products in this category first.');
    db.categories = db.categories.filter((c) => c.id !== id);
    save(db);
  },

  async listOrders() {
    const db = load();
    return clone(db.orders).sort((a, b) => b.created_at.localeCompare(a.created_at));
  },

  async getOrder(id) {
    const db = load();
    const order = db.orders.find((o) => o.id === id);
    return order ? clone(order) : null;
  },

  async updateOrder(id, patch) {
    const db = load();
    const order = db.orders.find((o) => o.id === id);
    if (!order) throw new Error('Order not found');
    Object.assign(order, patch, { updated_at: new Date().toISOString() });
    save(db);
    return clone(order);
  },

  async placeOrder(input: PlaceOrderInput): Promise<PlacedOrder> {
    await sleep(250);
    const db = load();
    if (!input.items.length) throw new Error('Your cart is empty.');
    const shipping = computeShipping(
      input.items.reduce((sum, line) => {
        const product = db.products.find((p) => p.id === line.product_id);
        if (!product || product.price === null) return sum;
        const variant = product.variants.find((v) => v.id === line.variant_id);
        return sum + (product.price + (variant?.price_delta ?? 0)) * line.quantity;
      }, 0),
      db.settings
    );

    const items = input.items.map((line) => {
      const product = db.products.find((p) => p.id === line.product_id);
      if (!product) throw new Error('One of the items is no longer available.');
      if (!product.active) throw new Error(`${product.name} is not currently available.`);
      if (product.price === null) throw new Error(`${product.name} does not have a confirmed price.`);
      const variant = product.variants.find((v) => v.id === line.variant_id);
      const stock = variant?.stock ?? product.inventory;
      if (line.quantity > stock) {
        throw new Error(`Only ${stock} of ${product.name} available.`);
      }
      const unitPrice = product.price + (variant?.price_delta ?? 0);
      return {
        product,
        variant,
        quantity: line.quantity,
        unitPrice,
        customization: line.customization?.trim() || null,
      };
    });

    const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
    const shippingFee = shipping.fee ?? 0;
    const now = new Date().toISOString();
    const orderId = uniqueId('order');
    const order: Order = {
      id: orderId,
      order_number: makeOrderNumber(),
      customer_name: input.customer.name.trim(),
      customer_email: input.customer.email.trim(),
      customer_phone: input.customer.phone.trim(),
      shipping_address: { ...input.address },
      subtotal,
      shipping_fee: shippingFee,
      total: subtotal + shippingFee,
      payment_status: 'pending',
      order_status: 'pending',
      payment_provider: db.settings.payment_provider,
      payment_reference: null,
      tracking_number: null,
      notes: input.notes?.trim() || null,
      internal_notes: null,
      created_at: now,
      updated_at: now,
      items: items.map((item) => ({
        id: uniqueId('item'),
        order_id: orderId,
        product_id: item.product.id,
        product_name: item.product.name,
        product_slug: item.product.slug,
        image_url: item.product.images[0]?.url ?? null,
        variant_label: item.variant
          ? `${item.variant.name}: ${item.variant.value}`.trim()
          : null,
        customization: item.customization,
        unit_price: item.unitPrice,
        quantity: item.quantity,
        line_total: item.unitPrice * item.quantity,
      })),
    };

    for (const line of input.items) {
      const product = db.products.find((p) => p.id === line.product_id);
      if (!product) continue;
      if (line.variant_id) {
        const variant = product.variants.find((v) => v.id === line.variant_id);
        if (variant && variant.stock !== null) {
          variant.stock = Math.max(0, variant.stock - line.quantity);
        } else {
          product.inventory = Math.max(0, product.inventory - line.quantity);
        }
      } else {
        product.inventory = Math.max(0, product.inventory - line.quantity);
      }
    }

    db.orders.unshift(order);
    save(db);

    return {
      id: order.id,
      order_number: order.order_number,
      subtotal: order.subtotal,
      shipping_fee: order.shipping_fee,
      total: order.total,
      payment_status: order.payment_status,
      order_status: order.order_status,
      payment_provider: order.payment_provider,
      shipping_pending: shipping.fee === null,
    };
  },

  async listMedia() {
    const db = load();
    return clone(db.media).sort((a, b) => b.created_at.localeCompare(a.created_at));
  },

  async addMedia(asset) {
    const db = load();
    db.media.unshift(asset);
    save(db);
    return clone(asset);
  },

  async updateMedia(id, patch) {
    const db = load();
    const asset = db.media.find((m) => m.id === id);
    if (asset) asset.alt_text = patch.alt_text;
    save(db);
  },

  async deleteMedia(id) {
    const db = load();
    const asset = db.media.find((m) => m.id === id);
    if (!asset) return;
    const usedInProducts = db.products.some((p) =>
      p.images.some((image) => image.url === asset.url)
    );
    const settings = db.settings;
    const usedInSettings = settings.logo_url === asset.url;
    const home = db.homepage;
    const usedInHomepage =
      home.hero.image_url === asset.url ||
      home.story.image_url === asset.url ||
      home.promo_banners.some((b) => b.image_url === asset.url) ||
      home.instagram.items.some((i) => i.image_url === asset.url) ||
      db.categories.some((c) => c.banner_image_url === asset.url);
    if (usedInProducts || usedInSettings || usedInHomepage) {
      throw new Error('This image is still in use. Remove it from the product or page first.');
    }
    db.media = db.media.filter((m) => m.id !== id);
    save(db);
  },

  async getSettings() {
    return clone(load().settings);
  },

  async updateSettings(patch) {
    const db = load();
    db.settings = { ...db.settings, ...clone(patch), id: 'default' };
    save(db);
    return clone(db.settings);
  },

  async getHomepage() {
    return clone(load().homepage);
  },

  async updateHomepage(content) {
    const db = load();
    db.homepage = clone(content);
    save(db);
    return clone(db.homepage);
  },

  async createEnquiry(input) {
    const db = load();
    const enquiry: Enquiry = {
      ...input,
      id: uniqueId('enquiry'),
      handled: false,
      created_at: new Date().toISOString(),
    };
    db.enquiries.unshift(enquiry);
    save(db);
  },

  async getStats() {
    const db = load();
    const totalOrders = db.orders.length;
    const pendingOrders = db.orders.filter((o) => o.order_status === 'pending').length;
    const completedOrders = db.orders.filter((o) => o.order_status === 'delivered').length;
    const activeProducts = db.products.filter((p) => p.active).length;
    const lowStockProducts = db.products.filter(
      (p) => p.active && p.inventory <= p.low_stock_threshold
    ).length;
    const recordedOrderValue = db.orders
      .filter((o) => o.order_status !== 'cancelled')
      .reduce((sum, o) => sum + o.total, 0);
    return {
      totalOrders,
      pendingOrders,
      completedOrders,
      totalProducts: db.products.length,
      activeProducts,
      lowStockProducts,
      recordedOrderValue,
    };
  },
};
