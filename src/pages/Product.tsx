import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  Flower2,
  Heart,
  Package,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Truck,
} from 'lucide-react';
import { api } from '../lib/api';
import { useStore } from '../lib/store';
import { useCart } from '../lib/cart';
import { useToast } from '../lib/toast';
import { usePageMeta } from '../lib/seo';
import type { Product } from '../lib/types';
import { formatINR, productAvailability } from '../lib/utils';
import { siteUrl } from '../lib/supabase';
import { BloomArt } from '../components/product/BloomArt';
import { QuantityStepper } from '../components/product/QuantityStepper';
import { ProductGrid } from '../components/product/ProductGrid';
import { Button, EmptyState, Skeleton, Textarea } from '../components/ui';
import { classNames } from '../lib/utils';

export default function ProductPage() {
  const { slug = '' } = useParams();
  const { settings, products, loading: storeLoading } = useStore();
  const { addItem } = useCart();
  const { toast } = useToast();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [imageIndex, setImageIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [variantId, setVariantId] = useState<string | null>(null);
  const [customization, setCustomization] = useState('');
  const [customError, setCustomError] = useState('');
  const [added, setAdded] = useState(false);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setProduct(null);
    setImageIndex(0);
    setQuantity(1);
    setVariantId(null);
    setCustomization('');
    setAdded(false);
    api
      .getProductBySlug(slug)
      .then((result) => {
        if (!mounted) return;
        setProduct(result && result.active ? result : null);
      })
      .catch(() => mounted && setProduct(null))
      .finally(() => mounted && setLoading(false));
    return () => {
      mounted = false;
    };
  }, [slug]);

  useEffect(() => {
    if (product?.variants.length) {
      const firstInStock = product.variants.find(
        (variant) => (variant.stock ?? product.inventory) > 0
      );
      setVariantId((firstInStock ?? product.variants[0]).id);
    }
  }, [product]);

  const selectedVariant = product?.variants.find((variant) => variant.id === variantId) ?? null;
  const stock = selectedVariant?.stock ?? product?.inventory ?? 0;
  const unitPrice =
    product?.price === null || product?.price === undefined
      ? null
      : product.price + (selectedVariant?.price_delta ?? 0);
  const availability = product ? productAvailability({ ...product, inventory: stock }) : null;
  const canBuy = Boolean(product?.active && unitPrice !== null && stock > 0);

  const related = useMemo(() => {
    if (!product) return [];
    return products
      .filter((item) => item.id !== product.id && item.category_id === product.category_id)
      .slice(0, 4);
  }, [product, products]);

  const jsonLd = useMemo(() => {
    if (!product || unitPrice === null) return null;
    return {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: product.name,
      description: product.description,
      sku: product.sku || undefined,
      image: product.images.map((image) =>
        image.url.startsWith('http') || image.url.startsWith('data:')
          ? image.url
          : `${siteUrl}${image.url}`
      ),
      brand: { '@type': 'Brand', name: settings?.store_name || 'Fuzzy Blooms' },
      offers: {
        '@type': 'Offer',
        priceCurrency: 'INR',
        price: unitPrice,
        availability: stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
        url: `${siteUrl}/products/${product.slug}`,
      },
    };
  }, [product, unitPrice, stock, settings]);

  usePageMeta({
    title: product ? product.seo_title || product.name : 'Product not found',
    description:
      product?.seo_description ||
      product?.description ||
      'This handmade Fuzzy Blooms piece is not available.',
    path: `/products/${slug}`,
    type: 'product',
    image: product?.images[0]?.url ?? null,
    noindex: !product,
    jsonLd,
  });

  if (loading || storeLoading) {
    return (
      <div className="page container product-page">
        <div className="product-layout">
          <Skeleton className="skeleton-product-image" />
          <div className="product-info">
            <Skeleton className="skeleton-line short" />
            <Skeleton className="skeleton-line" />
            <Skeleton className="skeleton-line" />
            <Skeleton className="skeleton-line short" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="page container">
        <EmptyState
          icon={<Flower2 size={26} />}
          title="This bloom isn’t here"
          description="The piece may have sold out, been renamed, or not published yet. Explore the rest of the little shop or ask us about a custom order."
          action={
            <div className="inline-actions">
              <Link to="/shop" className="btn btn-primary">Back to the shop</Link>
              <Link to="/contact?topic=custom" className="btn btn-secondary">Start a custom order</Link>
            </div>
          }
        />
      </div>
    );
  }

  const images = product.images;
  const activeImage = images[imageIndex];
  const displayPrice = unitPrice ?? product.price;
  const compareAt =
    product.compare_at_price !== null && displayPrice !== null && product.compare_at_price > displayPrice
      ? product.compare_at_price
      : null;

  const addToCart = () => {
    if (!canBuy || unitPrice === null) return;
    if (product.customization_enabled && customization.trim().length < 3) {
      setCustomError('Add a note for your customisation (at least a few words).');
      return;
    }
    setCustomError('');
    addItem({
      product_id: product.id,
      name: product.name,
      slug: product.slug,
      price: unitPrice,
      image_url: images[0]?.url ?? null,
      quantity,
      variant_id: selectedVariant?.id ?? null,
      variant_label: selectedVariant
        ? `${selectedVariant.name}: ${selectedVariant.value}`
        : null,
      customization,
      inventory: stock,
    });
    setAdded(true);
    toast(`${product.name} added to your cart`);
    window.setTimeout(() => setAdded(false), 2400);
  };

  return (
    <div className="page product-page">
      <div className="container">
        <nav className="breadcrumbs" aria-label="Breadcrumb">
          <Link to="/">Home</Link>
          <span aria-hidden="true">/</span>
          <Link to="/shop">Shop</Link>
          {product.category && (
            <>
              <span aria-hidden="true">/</span>
              <Link to={`/collections/${product.category.slug}`}>{product.category.title}</Link>
            </>
          )}
          <span aria-hidden="true">/</span>
          <span>{product.name}</span>
        </nav>

        <div className="product-layout">
          <div className="product-gallery">
            <div className="product-main-image">
              {activeImage ? (
                <img
                  key={activeImage.id}
                  src={activeImage.url}
                  alt={activeImage.alt_text || product.name}
                  className="product-main-img"
                />
              ) : (
                <>
                  <BloomArt seed={product.slug} category={product.category?.slug} />
                  <span className="art-preview-tag">Art preview — studio photos coming soon</span>
                </>
              )}
              {compareAt && <span className="pill pill-rose product-sale-pill">Little save</span>}
            </div>

            {images.length > 1 && (
              <div className="product-thumbs" role="group" aria-label="Product images">
                {images.map((image, index) => (
                  <button
                    key={image.id}
                    type="button"
                    aria-pressed={imageIndex === index}
                    aria-label={`View image ${index + 1}: ${image.alt_text || product.name}`}
                    className={classNames('product-thumb', imageIndex === index && 'is-active')}
                    onClick={() => setImageIndex(index)}
                  >
                    <img src={image.url} alt="" loading="lazy" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="product-info">
            <p className="product-kicker">
              {product.category && (
                <Link to={`/collections/${product.category.slug}`}>{product.category.title}</Link>
              )}
              {availability && (
                <span className={`availability availability-${availability.tone}`}>{availability.label}</span>
              )}
            </p>
            <h1 className="product-title">{product.name}</h1>
            <div className="product-price-row">
              <strong className="product-price-main">{formatINR(displayPrice)}</strong>
              {compareAt && <s>{formatINR(compareAt)}</s>}
              {product.customization_enabled && <span className="pill pill-cream">Made to personalise</span>}
            </div>
            <p className="product-description">{product.description}</p>

            {product.variants.length > 0 && (
              <div className="product-variants">
                <span className="option-label">Choose an option</span>
                <div className="variant-options">
                  {product.variants.map((variant) => {
                    const variantStock = variant.stock ?? product.inventory;
                    return (
                      <button
                        key={variant.id}
                        type="button"
                        className={classNames('variant-option', variantId === variant.id && 'is-selected')}
                        onClick={() => setVariantId(variant.id)}
                        disabled={variantStock <= 0}
                      >
                        <span>{variant.name}: {variant.value}</span>
                        {variant.price_delta !== 0 && (
                          <small>{variant.price_delta > 0 ? '+' : ''}{formatINR(variant.price_delta)}</small>
                        )}
                        {variantStock <= 0 && <small>Sold out</small>}
                        {variantId === variant.id && <Check size={14} />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {product.customization_enabled && (
              <div className="product-customization">
                <label htmlFor="customization" className="option-label">
                  {product.customization_label || 'Customisation notes'}
                </label>
                <Textarea
                  id="customization"
                  rows={3}
                  value={customization}
                  onChange={(event) => {
                    setCustomization(event.target.value);
                    if (event.target.value.trim().length >= 3) setCustomError('');
                  }}
                  placeholder="Colours, names, the occasion — anything we should know."
                />
                {customError && <p className="field-error" role="alert">{customError}</p>}
              </div>
            )}

            <div className="product-buy">
              {canBuy ? (
                <>
                  <QuantityStepper value={quantity} onChange={setQuantity} max={stock} />
                  <Button type="button" size="lg" className="product-add-btn" onClick={addToCart}>
                    {added ? <><Check size={18} /> Added to cart</> : <><ShoppingBag size={18} /> Add to cart · {formatINR((displayPrice ?? 0) * quantity)}</>}
                  </Button>
                </>
              ) : (
                <div className="product-unavailable">
                  <p>
                    {availability?.label === 'Sold out'
                      ? 'This piece is currently sold out.'
                      : 'This piece isn’t available to buy online yet.'}
                  </p>
                  <Link to="/contact?topic=custom" className="btn btn-primary">
                    Ask about a custom piece <ArrowRight size={16} />
                  </Link>
                </div>
              )}
            </div>

            <div className="product-trust">
              <div><Truck size={17} /><span>Pan-India shipping</span></div>
              <div><Package size={17} /><span>Packed by the studio</span></div>
              <div><Heart size={17} /><span>Handmade to keep</span></div>
            </div>

            <div className="product-accordions">
              <details open>
                <summary><span>Shipping &amp; delivery</span><ChevronDown size={16} /></summary>
                <p>{settings?.shipping_message || 'Pan-India shipping. Shipping charges are confirmed before payment is taken.'}</p>
                <p>
                  {settings?.shipping_fee !== null && settings?.shipping_fee !== undefined
                    ? `Shipping fee: ${formatINR(settings.shipping_fee)}${settings.free_shipping_threshold ? ` · free over ${formatINR(settings.free_shipping_threshold)}` : ''}.`
                    : 'Shipping charges are confirmed with you before any payment is taken.'}
                </p>
              </details>
              <details>
                <summary><span>Customisation &amp; gifting</span><ChevronDown size={16} /></summary>
                <p>
                  {product.customization_enabled
                    ? 'This piece can be personalised. Share your colours, names or occasion above and we’ll confirm the details with you.'
                    : 'Want a different colour or a personalised note? Send a custom order enquiry and we’ll see what’s possible.'}
                </p>
              </details>
              <details>
                <summary><span>Care &amp; keepsakes</span><ChevronDown size={16} /></summary>
                <p>
                  These are decorative handmade pieces, not living plants. Keep them away from water
                  and harsh sunlight, and handle with clean, dry hands. We don’t publish care claims
                  beyond that — ask us if you need guidance for a specific piece.
                </p>
              </details>
            </div>

            <div className="product-enquire">
              <ShieldCheck size={18} />
              <p>
                Not quite right? <Link to="/contact?topic=custom">Ask for a custom version</Link> — no
                payment is taken until the design, price and timeline are confirmed.
              </p>
            </div>
          </div>
        </div>

        {related.length > 0 && (
          <section className="section related-section" aria-labelledby="related-title">
            <div className="section-head">
              <div>
                <p className="eyebrow"><Sparkles size={14} /> Keep looking</p>
                <h2 id="related-title" className="display-sm">More little things to love.</h2>
              </div>
              {product.category && (
                <Link to={`/collections/${product.category.slug}`} className="text-link">
                  All {product.category.title} <ArrowRight size={15} />
                </Link>
              )}
            </div>
            <ProductGrid products={related} />
          </section>
        )}

        <div className="product-back">
          <Link to="/shop" className="text-link"><ArrowLeft size={15} /> Back to the shop</Link>
        </div>
      </div>

      {canBuy && (
        <div className="sticky-buy">
          <div>
            <span>{product.name}</span>
            <strong>{formatINR((displayPrice ?? 0) * quantity)}</strong>
          </div>
          <Button type="button" onClick={addToCart} size="md">
            {added ? <><Check size={16} /> Added</> : <><ShoppingBag size={16} /> Add to cart</>}
          </Button>
        </div>
      )}
    </div>
  );
}
