import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, LockKeyhole, ShoppingBag, Trash2, Truck } from 'lucide-react';
import { useCart } from '../lib/cart';
import { useStore } from '../lib/store';
import { BloomArt } from '../components/product/BloomArt';
import { QuantityStepper } from '../components/product/QuantityStepper';
import { EmptyState } from '../components/ui';
import { computeShipping, formatINR } from '../lib/utils';
import { usePageMeta } from '../lib/seo';

export default function Cart() {
  const { items, subtotal, count, updateQuantity, removeItem } = useCart();
  const { settings } = useStore();

  usePageMeta({
    title: 'Your cart',
    description: 'Review your handmade Fuzzy Blooms picks before checkout.',
    path: '/cart',
    noindex: true,
  });

  const shipping = computeShipping(
    subtotal,
    settings ?? { shipping_fee: null, free_shipping_threshold: null }
  );
  const total = subtotal + (shipping.fee ?? 0);
  const remainingForFree =
    settings?.free_shipping_threshold !== null &&
    settings?.free_shipping_threshold !== undefined &&
    shipping.fee !== 0
      ? Math.max(0, settings.free_shipping_threshold - subtotal)
      : null;

  return (
    <div className="page cart-page">
      <div className="container">
        <nav className="breadcrumbs" aria-label="Breadcrumb">
          <Link to="/">Home</Link>
          <span aria-hidden="true">/</span>
          <span>Cart</span>
        </nav>

        <header className="page-head cart-head">
          <div>
            <p className="eyebrow"><ShoppingBag size={14} /> Your little collection</p>
            <h1 className="page-title">Your cart</h1>
            <p className="page-lede">
              {count === 0
                ? 'Nothing here yet — the little things are waiting.'
                : `${count} handmade ${count === 1 ? 'piece' : 'pieces'}, ready when you are.`}
            </p>
          </div>
        </header>

        {items.length === 0 ? (
          <EmptyState
            icon={<ShoppingBag size={26} />}
            title="Your cart is empty"
            description="Start with a forever flower, a fuzzy clip or a personalised seasonal keepsake. Or tell us what you’re dreaming up."
            action={
              <div className="inline-actions">
                <Link to="/shop" className="btn btn-primary">Shop the collection <ArrowRight size={16} /></Link>
                <Link to="/contact?topic=custom" className="btn btn-secondary">Start a custom order</Link>
              </div>
            }
          />
        ) : (
          <div className="cart-layout">
            <div className="cart-items">
              {items.map((item) => (
                <article key={item.key} className="cart-item">
                  <Link to={`/products/${item.slug}`} className="cart-item-art">
                    {item.image_url ? (
                      <img src={item.image_url} alt={item.name} />
                    ) : (
                      <BloomArt seed={item.slug} />
                    )}
                  </Link>
                  <div className="cart-item-info">
                    <div className="cart-item-top">
                      <div>
                        <Link to={`/products/${item.slug}`} className="cart-item-name">{item.name}</Link>
                        {item.variant_label && <p className="cart-item-variant">{item.variant_label}</p>}
                        {item.customization && <p className="cart-item-variant">Customisation: {item.customization}</p>}
                      </div>
                      <button
                        type="button"
                        className="cart-remove"
                        onClick={() => removeItem(item.key)}
                        aria-label={`Remove ${item.name}`}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                    <div className="cart-item-bottom">
                      <QuantityStepper
                        value={item.quantity}
                        onChange={(value) => updateQuantity(item.key, value)}
                        max={item.max_quantity}
                        label={`Quantity for ${item.name}`}
                      />
                      <strong>{formatINR(item.price * item.quantity)}</strong>
                    </div>
                  </div>
                </article>
              ))}

              <Link to="/shop" className="text-link cart-continue">
                <ArrowLeft size={15} /> Continue shopping
              </Link>
            </div>

            <aside className="cart-summary" aria-label="Order summary">
              <h2>Order summary</h2>
              <div className="summary-row">
                <span>Subtotal</span>
                <strong>{formatINR(subtotal)}</strong>
              </div>
              <div className="summary-row">
                <span>Shipping</span>
                <strong>
                  {shipping.free ? 'Free' : shipping.fee === null ? 'Confirmed before payment' : formatINR(shipping.fee)}
                </strong>
              </div>
              {remainingForFree !== null && remainingForFree > 0 && (
                <p className="summary-hint">
                  Add {formatINR(remainingForFree)} more for free shipping.
                </p>
              )}
              <div className="summary-divider" />
              <div className="summary-total">
                <span>{shipping.fee === null ? 'Estimated total' : 'Total'}</span>
                <strong>{formatINR(total)}</strong>
              </div>
              {shipping.fee === null && (
                <p className="summary-hint">
                  Shipping hasn’t been configured yet, so it will be confirmed with you before any
                  payment is taken.
                </p>
              )}
              <Link to="/checkout" className="btn btn-primary btn-lg btn-block">
                Continue to checkout <ArrowRight size={17} />
              </Link>
              <div className="summary-trust">
                <span><Truck size={14} /> Pan-India shipping</span>
                <span><LockKeyhole size={14} /> No payment taken online yet</span>
              </div>
              <p className="summary-note">
                Your details stay with Fuzzy Blooms. We never add fake discounts or countdown
                timers — the price you see is the studio price.
              </p>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}
