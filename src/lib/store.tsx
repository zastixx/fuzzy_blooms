import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { api } from './api';
import { SEED_HOMEPAGE } from '../data/seed';
import type { Category, HomepageContent, Product, StoreSettings } from './types';

interface StoreContextValue {
  settings: StoreSettings | null;
  categories: Category[];
  products: Product[];
  homepage: HomepageContent | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  refreshProducts: () => Promise<void>;
  refreshContent: () => Promise<void>;
  categoryBySlug: (slug: string) => Category | undefined;
  categoryById: (id: string) => Category | undefined;
}

const StoreContext = createContext<StoreContextValue | null>(null);

function mergeHomepage(value: HomepageContent | null): HomepageContent {
  if (!value) return SEED_HOMEPAGE;
  return {
    announcement: { ...SEED_HOMEPAGE.announcement, ...(value.announcement ?? {}) },
    hero: { ...SEED_HOMEPAGE.hero, ...(value.hero ?? {}) },
    featured_collection_slugs:
      value.featured_collection_slugs ?? SEED_HOMEPAGE.featured_collection_slugs,
    featured_product_ids: value.featured_product_ids ?? SEED_HOMEPAGE.featured_product_ids,
    story: { ...SEED_HOMEPAGE.story, ...(value.story ?? {}) },
    promo_banners: value.promo_banners ?? SEED_HOMEPAGE.promo_banners,
    instagram: { ...SEED_HOMEPAGE.instagram, ...(value.instagram ?? {}) },
    footer: { ...SEED_HOMEPAGE.footer, ...(value.footer ?? {}) },
  };
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [homepage, setHomepage] = useState<HomepageContent | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refreshProducts = useCallback(async () => {
    const list = await api.listProducts();
    setProducts(list);
  }, []);

  const refreshContent = useCallback(async () => {
    const [nextSettings, nextCategories, nextHomepage] = await Promise.all([
      api.getSettings(),
      api.listCategories(),
      api.getHomepage(),
    ]);
    setSettings(nextSettings);
    setCategories(nextCategories);
    setHomepage(mergeHomepage(nextHomepage));
  }, []);

  const refresh = useCallback(async () => {
    setError(null);
    try {
      const [nextSettings, nextCategories, nextProducts, nextHomepage] = await Promise.all([
        api.getSettings(),
        api.listCategories(),
        api.listProducts(),
        api.getHomepage(),
      ]);
      setSettings(nextSettings);
      setCategories(nextCategories);
      setProducts(nextProducts);
      setHomepage(mergeHomepage(nextHomepage));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load the store.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const value = useMemo(
    () => ({
      settings,
      categories,
      products,
      homepage,
      loading,
      error,
      refresh,
      refreshProducts,
      refreshContent,
      categoryBySlug: (slug: string) => categories.find((c) => c.slug === slug),
      categoryById: (id: string) => categories.find((c) => c.id === id),
    }),
    [
      settings,
      categories,
      products,
      homepage,
      loading,
      error,
      refresh,
      refreshProducts,
      refreshContent,
    ]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
