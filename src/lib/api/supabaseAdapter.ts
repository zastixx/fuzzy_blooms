import { supabase } from '../supabase';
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
import type { StoreApi } from './contract';

function db() {
  if (!supabase) throw new Error('Supabase is not configured.');
  return supabase;
}

function fail(error: { message: string } | null, fallback: string): never {
  throw new Error(error?.message || fallback);
}

const PRODUCT_SELECT =
  '*, category:categories(*), images:product_images(*), variants:product_variants(*), inventory:inventory(quantity, low_stock_threshold)';

function mapProduct(row: any): Product {
  const inventoryRow = Array.isArray(row.inventory) ? row.inventory[0] : row.inventory;
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description ?? '',
    category_id: row.category_id,
    price: row.price === null ? null : Number(row.price),
    compare_at_price:
      row.compare_at_price === null ? null : Number(row.compare_at_price),
    sku: row.sku ?? '',
    inventory: inventoryRow?.quantity ?? 0,
    low_stock_threshold: inventoryRow?.low_stock_threshold ?? 3,
    active: row.active,
    featured: row.featured,
    bestseller: row.bestseller,
    seo_title: row.seo_title ?? '',
    seo_description: row.seo_description ?? '',
    instagram_source_url: row.instagram_source_url ?? null,
    customization_enabled: row.customization_enabled ?? false,
    customization_label: row.customization_label ?? '',
    created_at: row.created_at,
    updated_at: row.updated_at,
    images: [...(row.images ?? [])]
      .map((image: any) => ({
        id: image.id,
        product_id: image.product_id,
        url: image.url,
        alt_text: image.alt_text ?? '',
        display_order: image.display_order ?? 0,
      }))
      .sort((a, b) => a.display_order - b.display_order),
    variants: (row.variants ?? []).map((variant: any) => ({
      id: variant.id,
      product_id: variant.product_id,
      name: variant.name,
      value: variant.value,
      price_delta: Number(variant.price_delta ?? 0),
      stock: variant.stock === null ? null : Number(variant.stock),
      sku: variant.sku ?? '',
    })),
    category: row.category ?? null,
  };
}

function mapOrder(row: any): Order {
  return {
    id: row.id,
    order_number: row.order_number,
    customer_name: row.customer_name,
    customer_email: row.customer_email,
    customer_phone: row.customer_phone,
    shipping_address: row.shipping_address,
    subtotal: Number(row.subtotal),
    shipping_fee: Number(row.shipping_fee),
    total: Number(row.total),
    payment_status: row.payment_status,
    order_status: row.order_status,
    payment_provider: row.payment_provider ?? 'none',
    payment_reference: row.payment_reference ?? null,
    tracking_number: row.tracking_number ?? null,
    notes: row.notes ?? null,
    internal_notes: row.internal_notes ?? null,
    created_at: row.created_at,
    updated_at: row.updated_at,
    items: (row.order_items ?? []).map((item: any) => ({
      id: item.id,
      order_id: item.order_id,
      product_id: item.product_id,
      product_name: item.product_name,
      product_slug: item.product_slug,
      image_url: item.image_url ?? null,
      variant_label: item.variant_label ?? null,
      customization: item.customization ?? null,
      unit_price: Number(item.unit_price),
      quantity: Number(item.quantity),
      line_total: Number(item.line_total),
    })),
  };
}

export const supabaseApi: StoreApi = {
  mode: 'supabase',

  async listProducts(options = {}) {
    let query = db().from('products').select(PRODUCT_SELECT).order('created_at', {
      ascending: false,
    });
    if (!options.includeInactive) query = query.eq('active', true);
    const { data, error } = await query;
    if (error) fail(error, 'Could not load products.');
    return (data ?? []).map(mapProduct);
  },

  async getProductBySlug(slug) {
    const { data, error } = await db()
      .from('products')
      .select(PRODUCT_SELECT)
      .eq('slug', slug)
      .maybeSingle();
    if (error) fail(error, 'Could not load this product.');
    return data ? mapProduct(data) : null;
  },

  async getProductById(id) {
    const { data, error } = await db()
      .from('products')
      .select(PRODUCT_SELECT)
      .eq('id', id)
      .maybeSingle();
    if (error) fail(error, 'Could not load this product.');
    return data ? mapProduct(data) : null;
  },

  async saveProduct(product) {
    const now = new Date().toISOString();
    const row = {
      id: product.id,
      name: product.name,
      slug: product.slug,
      description: product.description,
      category_id: product.category_id,
      price: product.price,
      compare_at_price: product.compare_at_price,
      sku: product.sku,
      active: product.active,
      featured: product.featured,
      bestseller: product.bestseller,
      seo_title: product.seo_title,
      seo_description: product.seo_description,
      instagram_source_url: product.instagram_source_url,
      customization_enabled: product.customization_enabled,
      customization_label: product.customization_label,
      updated_at: now,
    };
    const client = db();
    const { error } = await client.from('products').upsert(row, { onConflict: 'id' });
    if (error) fail(error, 'Could not save the product.');

    const { error: inventoryError } = await client.from('inventory').upsert(
      {
        product_id: product.id,
        quantity: product.inventory,
        low_stock_threshold: product.low_stock_threshold,
      },
      { onConflict: 'product_id' }
    );
    if (inventoryError) fail(inventoryError, 'Could not save inventory.');

    await client.from('product_images').delete().eq('product_id', product.id);
    if (product.images.length) {
      const { error: imageError } = await client.from('product_images').insert(
        product.images.map((image, index) => ({
          id: image.id,
          product_id: product.id,
          url: image.url,
          alt_text: image.alt_text,
          display_order: index,
        }))
      );
      if (imageError) fail(imageError, 'Could not save product images.');
    }

    await client.from('product_variants').delete().eq('product_id', product.id);
    if (product.variants.length) {
      const { error: variantError } = await client.from('product_variants').insert(
        product.variants.map((variant) => ({
          id: variant.id,
          product_id: product.id,
          name: variant.name,
          value: variant.value,
          price_delta: variant.price_delta,
          stock: variant.stock,
          sku: variant.sku,
        }))
      );
      if (variantError) fail(variantError, 'Could not save product variants.');
    }

    const saved = await this.getProductById(product.id);
    if (!saved) throw new Error('The product was saved but could not be reloaded.');
    return saved;
  },

  async deleteProduct(id) {
    const { error } = await db().from('products').delete().eq('id', id);
    if (error) fail(error, 'Could not delete the product.');
  },

  async setProductActive(id, active) {
    const { error } = await db()
      .from('products')
      .update({ active, updated_at: new Date().toISOString() })
      .eq('id', id);
    if (error) fail(error, 'Could not update product status.');
  },

  async listCategories() {
    const { data, error } = await db()
      .from('categories')
      .select('*')
      .order('display_order', { ascending: true });
    if (error) fail(error, 'Could not load categories.');
    return (data ?? []) as Category[];
  },

  async saveCategory(category) {
    const payload = { ...category, updated_at: new Date().toISOString() };
    const { data, error } = await db()
      .from('categories')
      .upsert(payload, { onConflict: 'id' })
      .select('*')
      .single();
    if (error) fail(error, 'Could not save the category.');
    return data as Category;
  },

  async deleteCategory(id) {
    const { count, error: countError } = await db()
      .from('products')
      .select('id', { count: 'exact', head: true })
      .eq('category_id', id);
    if (countError) fail(countError, 'Could not check this category.');
    if ((count ?? 0) > 0) throw new Error('Move or delete the products in this category first.');
    const { error } = await db().from('categories').delete().eq('id', id);
    if (error) fail(error, 'Could not delete the category.');
  },

  async listOrders() {
    const { data, error } = await db()
      .from('orders')
      .select('*, order_items(*)')
      .order('created_at', { ascending: false });
    if (error) fail(error, 'Could not load orders.');
    return (data ?? []).map(mapOrder);
  },

  async getOrder(id) {
    const { data, error } = await db()
      .from('orders')
      .select('*, order_items(*)')
      .eq('id', id)
      .maybeSingle();
    if (error) fail(error, 'Could not load the order.');
    return data ? mapOrder(data) : null;
  },

  async updateOrder(id, patch) {
    const { error } = await db()
      .from('orders')
      .update({ ...patch, updated_at: new Date().toISOString() })
      .eq('id', id);
    if (error) fail(error, 'Could not update the order.');
    const order = await this.getOrder(id);
    if (!order) throw new Error('Order not found.');
    return order;
  },

  async placeOrder(input: PlaceOrderInput): Promise<PlacedOrder> {
    const { data, error } = await db().rpc('place_order', {
      p_items: input.items,
      p_customer: input.customer,
      p_address: input.address,
      p_notes: input.notes ?? null,
    });
    if (error) fail(error, 'Could not place the order.');
    const result = data as any;
    return {
      id: result.id,
      order_number: result.order_number,
      subtotal: Number(result.subtotal),
      shipping_fee: Number(result.shipping_fee),
      total: Number(result.total),
      payment_status: result.payment_status,
      order_status: result.order_status,
      payment_provider: result.payment_provider,
      shipping_pending: Boolean(result.shipping_pending),
    };
  },

  async listMedia() {
    const { data, error } = await db()
      .from('media_assets')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) fail(error, 'Could not load the media library.');
    return (data ?? []) as MediaAsset[];
  },

  async addMedia(asset) {
    const { error } = await db().from('media_assets').insert(asset);
    if (error) fail(error, 'Could not save this media item.');
    return asset;
  },

  async updateMedia(id, patch) {
    const { error } = await db().from('media_assets').update(patch).eq('id', id);
    if (error) fail(error, 'Could not update this media item.');
  },

  async deleteMedia(id) {
    const { data, error } = await db()
      .from('media_assets')
      .select('url')
      .eq('id', id)
      .maybeSingle();
    const { error: deleteError } = await db().from('media_assets').delete().eq('id', id);
    if (deleteError) fail(deleteError, 'Could not delete this media item.');
    const publicMarker = '/storage/v1/object/public/media/';
    if (data?.url?.includes(publicMarker)) {
      const path = data.url.split(publicMarker)[1];
      if (path) await db().storage.from('media').remove([decodeURIComponent(path)]);
    }
  },

  async getSettings() {
    const { data, error } = await db()
      .from('store_settings')
      .select('*')
      .eq('id', 'default')
      .maybeSingle();
    if (error) fail(error, 'Could not load store settings.');
    if (!data) throw new Error('Store settings are missing. Run the Supabase schema seed.');
    return data as StoreSettings;
  },

  async updateSettings(patch) {
    const { data, error } = await db()
      .from('store_settings')
      .update(patch)
      .eq('id', 'default')
      .select('*')
      .single();
    if (error) fail(error, 'Could not save store settings.');
    return data as StoreSettings;
  },

  async getHomepage() {
    const { data, error } = await db().from('homepage_sections').select('*');
    if (error) fail(error, 'Could not load homepage content.');
    const content: Record<string, unknown> = {};
    for (const row of data ?? []) content[row.key] = row.content;
    return content as unknown as HomepageContent;
  },

  async updateHomepage(content) {
    const rows = Object.entries(content).map(([key, value]) => ({
      key,
      content: value,
      updated_at: new Date().toISOString(),
    }));
    const { error } = await db()
      .from('homepage_sections')
      .upsert(rows, { onConflict: 'key' });
    if (error) fail(error, 'Could not save homepage content.');
    return content;
  },

  async createEnquiry(input) {
    const { error } = await db().from('enquiries').insert(input);
    if (error) fail(error, 'Could not send your enquiry.');
  },

  async getStats(): Promise<AdminStats> {
    const client = db();
    const [ordersResult, productsResult] = await Promise.all([
      client.from('orders').select('order_status, total'),
      client.from('products').select('id, active, inventory(quantity, low_stock_threshold)'),
    ]);
    if (ordersResult.error) fail(ordersResult.error, 'Could not load order stats.');
    if (productsResult.error) fail(productsResult.error, 'Could not load product stats.');
    const orders = ordersResult.data ?? [];
    const products = productsResult.data ?? [];
    return {
      totalOrders: orders.length,
      pendingOrders: orders.filter((o) => o.order_status === 'pending').length,
      completedOrders: orders.filter((o) => o.order_status === 'delivered').length,
      totalProducts: products.length,
      activeProducts: products.filter((p) => p.active).length,
      lowStockProducts: products.filter((p: any) => {
        const inv = Array.isArray(p.inventory) ? p.inventory[0] : p.inventory;
        return p.active && (inv?.quantity ?? 0) <= (inv?.low_stock_threshold ?? 3);
      }).length,
      recordedOrderValue: orders
        .filter((o) => o.order_status !== 'cancelled')
        .reduce((sum, o) => sum + Number(o.total), 0),
    };
  },
};
