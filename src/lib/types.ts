export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'processing'
  | 'packed'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded';

export type ProductCategorySlug = string;

export interface Category {
  id: string;
  slug: string;
  title: string;
  description: string;
  banner_image_url: string | null;
  featured: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface ProductImage {
  id: string;
  product_id: string;
  url: string;
  alt_text: string;
  display_order: number;
}

export interface ProductVariant {
  id: string;
  product_id: string;
  name: string;
  value: string;
  price_delta: number;
  stock: number | null;
  sku: string;
}

export interface Product {
  id: string;
  name: string;
  slug: string;
  description: string;
  category_id: string;
  price: number | null;
  compare_at_price: number | null;
  sku: string;
  inventory: number;
  low_stock_threshold: number;
  active: boolean;
  featured: boolean;
  bestseller: boolean;
  seo_title: string;
  seo_description: string;
  instagram_source_url: string | null;
  customization_enabled: boolean;
  customization_label: string;
  created_at: string;
  updated_at: string;
  images: ProductImage[];
  variants: ProductVariant[];
  category?: Category | null;
}

export interface AddressData {
  name: string;
  phone: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
}

export interface OrderItem {
  id: string;
  order_id: string | null;
  product_id: string | null;
  product_name: string;
  product_slug: string;
  image_url: string | null;
  variant_label: string | null;
  customization: string | null;
  unit_price: number;
  quantity: number;
  line_total: number;
}

export interface Order {
  id: string;
  order_number: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  shipping_address: AddressData;
  subtotal: number;
  shipping_fee: number;
  total: number;
  payment_status: PaymentStatus;
  order_status: OrderStatus;
  payment_provider: string;
  payment_reference: string | null;
  tracking_number: string | null;
  notes: string | null;
  internal_notes: string | null;
  created_at: string;
  updated_at: string;
  items: OrderItem[];
}

export interface StoreSettings {
  id: string;
  store_name: string;
  logo_url: string | null;
  contact_email: string | null;
  whatsapp_number: string | null;
  instagram_url: string | null;
  shipping_fee: number | null;
  free_shipping_threshold: number | null;
  shipping_message: string;
  currency: 'INR';
  payment_provider: 'none' | 'razorpay' | 'stripe';
  payment_note: string;
  return_policy: string;
  cancellation_policy: string;
}

export interface InstagramItem {
  id: string;
  caption: string;
  url: string;
  image_url: string | null;
}

export interface PromoBanner {
  id: string;
  title: string;
  subtitle: string;
  cta_label: string;
  cta_href: string;
  image_url: string | null;
  tone: 'pink' | 'blue' | 'cream';
}

export interface HomepageContent {
  announcement: {
    enabled: boolean;
    messages: string[];
  };
  hero: {
    eyebrow: string;
    title: string;
    subtitle: string;
    primary_cta_label: string;
    primary_cta_href: string;
    secondary_cta_label: string;
    secondary_cta_href: string;
    image_url: string | null;
    badge: string;
  };
  featured_collection_slugs: string[];
  featured_product_ids: string[];
  story: {
    title: string;
    body: string;
    image_url: string | null;
  };
  promo_banners: PromoBanner[];
  instagram: {
    title: string;
    subtitle: string;
    items: InstagramItem[];
  };
  footer: {
    note: string;
    signature: string;
  };
}

export interface MediaAsset {
  id: string;
  url: string;
  alt_text: string;
  created_at: string;
}

export interface Enquiry {
  id: string;
  name: string;
  email: string;
  phone: string;
  type: 'custom-order' | 'contact';
  message: string;
  product_interest: string | null;
  handled: boolean;
  created_at: string;
}

export interface Profile {
  id: string;
  email: string;
  role: 'admin' | 'customer';
  display_name: string | null;
  created_at: string;
}

export interface CartLine {
  key: string;
  product_id: string;
  name: string;
  slug: string;
  price: number;
  image_url: string | null;
  quantity: number;
  variant_id: string | null;
  variant_label: string | null;
  customization: string;
  inventory: number;
  max_quantity: number;
}

export interface PlaceOrderInput {
  customer: {
    name: string;
    email: string;
    phone: string;
  };
  address: AddressData;
  items: Array<{
    product_id: string;
    quantity: number;
    variant_id?: string | null;
    variant_label?: string | null;
    customization?: string | null;
  }>;
  notes?: string;
}

export interface PlacedOrder {
  id: string;
  order_number: string;
  subtotal: number;
  shipping_fee: number;
  total: number;
  payment_status: PaymentStatus;
  order_status: OrderStatus;
  payment_provider: string;
  shipping_pending: boolean;
}

export interface AuthUser {
  id: string;
  email: string;
  role: 'admin' | 'customer';
  display_name?: string | null;
}

export interface AdminStats {
  totalOrders: number;
  pendingOrders: number;
  completedOrders: number;
  totalProducts: number;
  activeProducts: number;
  lowStockProducts: number;
  recordedOrderValue: number;
}
