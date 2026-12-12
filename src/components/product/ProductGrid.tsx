import type { ReactNode } from 'react';
import type { Product } from '../../lib/types';
import { ProductCard } from './ProductCard';
import { Skeleton } from '../ui';

export function ProductGrid({
  products,
  loading = false,
  skeletonCount = 8,
  empty,
}: {
  products: Product[];
  loading?: boolean;
  skeletonCount?: number;
  empty?: ReactNode;
}) {
  if (loading) {
    return (
      <div className="product-grid" aria-busy="true" aria-label="Loading products">
        {Array.from({ length: skeletonCount }).map((_, index) => (
          <div key={index} className="product-card skeleton-card">
            <Skeleton className="skeleton-image" />
            <div className="skeleton-lines">
              <Skeleton className="skeleton-line short" />
              <Skeleton className="skeleton-line" />
              <Skeleton className="skeleton-line tiny" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (products.length === 0) return <>{empty}</>;

  return (
    <div className="product-grid">
      {products.map((product, index) => (
        <ProductCard key={product.id} product={product} priority={index < 4} />
      ))}
    </div>
  );
}
