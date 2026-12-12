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

export interface SaveProductInput extends Product {}

export interface StoreApi {
  mode: 'local' | 'supabase';
  listProducts(options?: { includeInactive?: boolean }): Promise<Product[]>;
  getProductBySlug(slug: string): Promise<Product | null>;
  getProductById(id: string): Promise<Product | null>;
  saveProduct(product: SaveProductInput): Promise<Product>;
  deleteProduct(id: string): Promise<void>;
  setProductActive(id: string, active: boolean): Promise<void>;
  listCategories(): Promise<Category[]>;
  saveCategory(category: Category): Promise<Category>;
  deleteCategory(id: string): Promise<void>;
  listOrders(): Promise<Order[]>;
  getOrder(id: string): Promise<Order | null>;
  updateOrder(
    id: string,
    patch: Partial<
      Pick<
        Order,
        | 'order_status'
        | 'payment_status'
        | 'tracking_number'
        | 'internal_notes'
        | 'payment_reference'
      >
    >
  ): Promise<Order>;
  placeOrder(input: PlaceOrderInput): Promise<PlacedOrder>;
  listMedia(): Promise<MediaAsset[]>;
  addMedia(asset: MediaAsset): Promise<MediaAsset>;
  updateMedia(id: string, patch: Pick<MediaAsset, 'alt_text'>): Promise<void>;
  deleteMedia(id: string): Promise<void>;
  getSettings(): Promise<StoreSettings>;
  updateSettings(patch: Partial<StoreSettings>): Promise<StoreSettings>;
  getHomepage(): Promise<HomepageContent>;
  updateHomepage(content: HomepageContent): Promise<HomepageContent>;
  createEnquiry(input: Omit<Enquiry, 'id' | 'created_at' | 'handled'>): Promise<void>;
  getStats(): Promise<AdminStats>;
}
