import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { CartLine } from './types';

const CART_KEY = 'fuzzy_blooms_cart_v1';

interface AddToCartInput {
  product_id: string;
  name: string;
  slug: string;
  price: number;
  image_url: string | null;
  quantity?: number;
  variant_id?: string | null;
  variant_label?: string | null;
  customization?: string;
  inventory: number;
}

interface CartContextValue {
  items: CartLine[];
  count: number;
  subtotal: number;
  addItem: (input: AddToCartInput) => void;
  updateQuantity: (key: string, quantity: number) => void;
  removeItem: (key: string) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

function readCart(): CartLine[] {
  try {
    const raw = localStorage.getItem(CART_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartLine[]>(readCart);

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(items));
    } catch {
      // Cart persistence is best effort; in-memory cart still works.
    }
  }, [items]);

  const addItem = useCallback((input: AddToCartInput) => {
    const quantity = Math.max(1, input.quantity ?? 1);
    const key = `${input.product_id}::${input.variant_id ?? 'base'}::${(
      input.customization ?? ''
    ).trim()}`;
    setItems((current) => {
      const existing = current.find((item) => item.key === key);
      if (existing) {
        return current.map((item) =>
          item.key === key
            ? {
                ...item,
                quantity: Math.min(item.max_quantity, item.quantity + quantity),
              }
            : item
        );
      }
      return [
        ...current,
        {
          key,
          product_id: input.product_id,
          name: input.name,
          slug: input.slug,
          price: input.price,
          image_url: input.image_url,
          quantity: Math.min(input.inventory, quantity),
          variant_id: input.variant_id ?? null,
          variant_label: input.variant_label ?? null,
          customization: (input.customization ?? '').trim(),
          inventory: input.inventory,
          max_quantity: input.inventory,
        },
      ];
    });
  }, []);

  const updateQuantity = useCallback((key: string, quantity: number) => {
    setItems((current) =>
      current.map((item) =>
        item.key === key
          ? { ...item, quantity: Math.max(1, Math.min(item.max_quantity, quantity)) }
          : item
      )
    );
  }, []);

  const removeItem = useCallback((key: string) => {
    setItems((current) => current.filter((item) => item.key !== key));
  }, []);

  const clearCart = useCallback(() => setItems([]), []);

  const value = useMemo(() => {
    const count = items.reduce((sum, item) => sum + item.quantity, 0);
    const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    return { items, count, subtotal, addItem, updateQuantity, removeItem, clearCart };
  }, [items, addItem, updateQuantity, removeItem, clearCart]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
