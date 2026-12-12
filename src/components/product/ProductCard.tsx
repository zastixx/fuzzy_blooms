import { Link } from 'react-router-dom';
import { ArrowUpRight, ShoppingBag } from 'lucide-react';
import type { Product } from '../../lib/types';
import { formatINR, productAvailability } from '../../lib/utils';
import { useCart } from '../../lib/cart';
import { useToast } from '../../lib/toast';
import { BloomArt } from './BloomArt';

export function ProductCard({ product, priority = false }: { product: Product; priority?: boolean }) {
  const { addItem } = useCart();
  const { toast } = useToast();
  const availability = productAvailability(product);
  const image = product.images[0];
  const canQuickAdd =
    product.active &&
    product.price !== null &&
    product.inventory > 0 &&
    !product.customization_enabled &&
    product.variants.length === 0;

  const handleQuickAdd = (event: React.MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    if (product.price === null) return;
    addItem({
      product_id: product.id,
      name: product.name,
      slug: product.slug,
      price: product.price,
      image_url: image?.url ?? null,
      quantity: 1,
      inventory: product.inventory,
    });
    toast(`${product.name} added to your cart`);
  };

  return (
    <article className="product-card">
      <Link to={`/products/${product.slug}`} className="product-card-media" aria-label={product.name}>
        <div className="product-card-image">
          {image ? (
            <img
              src={image.url}
              alt={image.alt_text || product.name}
              loading={priority ? 'eager' : 'lazy'}
              decoding="async"
            />
          ) : (
            <>
              <BloomArt seed={product.slug} category={product.category?.slug} />
              <span className="art-preview-tag">Art preview</span>
            </>
          )}
        </div>
        <div className="product-card-badges">
          {product.bestseller && <span className="pill pill-cream">Bestseller</span>}
          {product.featured && !product.bestseller && <span className="pill pill-blue">Loved</span>}
          {availability.tone === 'out' && <span className="pill pill-muted">Sold out</span>}
        </div>
        <span className="product-card-arrow" aria-hidden="true"><ArrowUpRight size={16} /></span>
      </Link>

      <div className="product-card-body">
        <div className="product-card-top">
          <p className="product-card-category">{product.category?.title ?? 'Handmade'}</p>
          <span className={`availability availability-${availability.tone}`}>
            {availability.tone === 'ok' ? '' : availability.label}
          </span>
        </div>
        <h3 className="product-card-name">
          <Link to={`/products/${product.slug}`}>{product.name}</Link>
        </h3>
        <div className="product-card-bottom">
          <div className="product-price">
            <strong>{formatINR(product.price)}</strong>
            {product.compare_at_price !== null && product.price !== null && product.compare_at_price > product.price && (
              <s>{formatINR(product.compare_at_price)}</s>
            )}
          </div>
          {canQuickAdd ? (
            <button type="button" className="quick-add" onClick={handleQuickAdd}>
              <ShoppingBag size={14} /> Quick add
            </button>
          ) : (
            <Link to={`/products/${product.slug}`} className="quick-add quick-add-link">
              {product.inventory === 0 && product.price !== null ? 'View' : 'Choose'}
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
