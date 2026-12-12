import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  LockKeyhole,
  ShoppingBag,
  TriangleAlert,
  Truck,
} from 'lucide-react';
import { useCart } from '../lib/cart';
import { useStore } from '../lib/store';
import { api, isLocalMode } from '../lib/api';
import { useToast } from '../lib/toast';
import { Button, EmptyState, Field, Input, Textarea } from '../components/ui';
import { computeShipping, formatINR, isValidEmail, isValidIndianPhone } from '../lib/utils';
import { usePageMeta } from '../lib/seo';
import { BloomArt } from '../components/product/BloomArt';
import type { AddressData, PlacedOrder } from '../lib/types';

const emptyAddress: AddressData = {
  name: '',
  phone: '',
  line1: '',
  line2: '',
  city: '',
  state: '',
  pincode: '',
  country: 'India',
};

export default function Checkout() {
  const { items, subtotal, count, clearCart } = useCart();
  const { settings } = useStore();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [address, setAddress] = useState<AddressData>(emptyAddress);
  const [email, setEmail] = useState('');
  const [notes, setNotes] = useState('');
  const [confirmed, setConfirmed] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  usePageMeta({
    title: 'Checkout',
    description: 'Review delivery details and place your Fuzzy Blooms order request.',
    path: '/checkout',
    noindex: true,
  });

  useEffect(() => {
    try {
      const saved = localStorage.getItem('fuzzy_blooms_checkout_details');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.address) setAddress(parsed.address);
        if (parsed.email) setEmail(parsed.email);
      }
    } catch {
      // Ignore unreadable checkout prefs.
    }
  }, []);

  const shipping = computeShipping(
    subtotal,
    settings ?? { shipping_fee: null, free_shipping_threshold: null }
  );
  const total = subtotal + (shipping.fee ?? 0);
  const paymentConfigured = settings?.payment_provider && settings.payment_provider !== 'none';

  const updateAddress = (key: keyof AddressData, value: string) => {
    setAddress((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: '' }));
  };

  const validate = () => {
    const next: Record<string, string> = {};
    if (address.name.trim().length < 2) next.name = 'Please enter the full name.';
    if (!isValidEmail(email)) next.email = 'Please enter a valid email.';
    if (!isValidIndianPhone(address.phone)) next.phone = 'Please enter a valid phone number.';
    if (address.line1.trim().length < 5) next.line1 = 'Please enter the street address.';
    if (address.city.trim().length < 2) next.city = 'Please enter the city.';
    if (address.state.trim().length < 2) next.state = 'Please enter the state.';
    if (!/^\d{5,6}$/.test(address.pincode.trim())) next.pincode = 'Enter a valid PIN code.';
    if (!confirmed) next.confirmed = 'Please acknowledge the order request step.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const placeOrder = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!validate()) return;
    if (items.length === 0) return;
    setSubmitting(true);
    try {
      const placed: PlacedOrder = await api.placeOrder({
        customer: { name: address.name.trim(), email: email.trim(), phone: address.phone.trim() },
        address: { ...address, name: address.name.trim(), country: address.country || 'India' },
        items: items.map((item) => ({
          product_id: item.product_id,
          quantity: item.quantity,
          variant_id: item.variant_id,
          variant_label: item.variant_label,
          customization: item.customization || null,
        })),
        notes,
      });
      localStorage.setItem(
        'fuzzy_blooms_checkout_details',
        JSON.stringify({ email: email.trim(), address })
      );
      sessionStorage.setItem(
        'fuzzy_blooms_last_order',
        JSON.stringify({
          order: placed,
          email: email.trim(),
          name: address.name.trim(),
          items: items.map((item) => ({ name: item.name, quantity: item.quantity, price: item.price })),
          local: isLocalMode,
        })
      );
      clearCart();
      navigate('/order-success', { replace: true });
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not place the order.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="page container">
        <EmptyState
          icon={<ShoppingBag size={26} />}
          title="Your cart is empty"
          description="Add a little handmade thing before heading to checkout."
          action={<Link to="/shop" className="btn btn-primary">Shop the collection</Link>}
        />
      </div>
    );
  }

  return (
    <div className="page checkout-page">
      <div className="container">
        <nav className="breadcrumbs" aria-label="Breadcrumb">
          <Link to="/cart">Cart</Link>
          <span aria-hidden="true">/</span>
          <span>Checkout</span>
        </nav>

        <header className="page-head">
          <div>
            <p className="eyebrow"><LockKeyhole size={14} /> Almost there</p>
            <h1 className="page-title">Checkout</h1>
            <p className="page-lede">
              Share your delivery details. Your order is saved as a request — no payment is taken
              on this website yet.
            </p>
          </div>
        </header>

        <form className="checkout-layout" onSubmit={placeOrder} noValidate>
          <div className="checkout-form">
            <section className="checkout-section" aria-labelledby="contact-title">
              <div className="checkout-section-head">
                <span className="checkout-step">01</span>
                <div>
                  <h2 id="contact-title">Contact</h2>
                  <p>We’ll use these details to confirm your order.</p>
                </div>
              </div>
              <div className="form-row">
                <Field label="Full name" htmlFor="checkout-name" error={errors.name} required>
                  <Input
                    id="checkout-name"
                    autoComplete="name"
                    value={address.name}
                    onChange={(event) => updateAddress('name', event.target.value)}
                    placeholder="Your name"
                  />
                </Field>
                <Field label="Email" htmlFor="checkout-email" error={errors.email} required>
                  <Input
                    id="checkout-email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(event) => { setEmail(event.target.value); setErrors((c) => ({ ...c, email: '' })); }}
                    placeholder="you@example.com"
                  />
                </Field>
              </div>
              <Field label="Phone / WhatsApp" htmlFor="checkout-phone" error={errors.phone} required>
                <Input
                  id="checkout-phone"
                  autoComplete="tel"
                  value={address.phone}
                  onChange={(event) => updateAddress('phone', event.target.value)}
                  placeholder="+91"
                />
              </Field>
            </section>

            <section className="checkout-section" aria-labelledby="address-title">
              <div className="checkout-section-head">
                <span className="checkout-step">02</span>
                <div>
                  <h2 id="address-title">Delivery address</h2>
                  <p>Pan-India shipping. Please use a complete address.</p>
                </div>
              </div>
              <Field label="Address line 1" htmlFor="checkout-line1" error={errors.line1} required>
                <Input
                  id="checkout-line1"
                  autoComplete="address-line1"
                  value={address.line1}
                  onChange={(event) => updateAddress('line1', event.target.value)}
                  placeholder="House / flat, street"
                />
              </Field>
              <Field label="Address line 2" htmlFor="checkout-line2">
                <Input
                  id="checkout-line2"
                  autoComplete="address-line2"
                  value={address.line2}
                  onChange={(event) => updateAddress('line2', event.target.value)}
                  placeholder="Landmark, area (optional)"
                />
              </Field>
              <div className="form-row">
                <Field label="City" htmlFor="checkout-city" error={errors.city} required>
                  <Input
                    id="checkout-city"
                    autoComplete="address-level2"
                    value={address.city}
                    onChange={(event) => updateAddress('city', event.target.value)}
                  />
                </Field>
                <Field label="State" htmlFor="checkout-state" error={errors.state} required>
                  <Input
                    id="checkout-state"
                    autoComplete="address-level1"
                    value={address.state}
                    onChange={(event) => updateAddress('state', event.target.value)}
                  />
                </Field>
              </div>
              <div className="form-row">
                <Field label="PIN code" htmlFor="checkout-pincode" error={errors.pincode} required>
                  <Input
                    id="checkout-pincode"
                    inputMode="numeric"
                    autoComplete="postal-code"
                    value={address.pincode}
                    onChange={(event) => updateAddress('pincode', event.target.value)}
                  />
                </Field>
                <Field label="Country" htmlFor="checkout-country">
                  <Input id="checkout-country" value={address.country} readOnly />
                </Field>
              </div>
            </section>

            <section className="checkout-section" aria-labelledby="payment-title">
              <div className="checkout-section-head">
                <span className="checkout-step">03</span>
                <div>
                  <h2 id="payment-title">Payment</h2>
                  <p>Online payment is not connected yet.</p>
                </div>
              </div>
              <div className="payment-notice">
                <TriangleAlert size={20} />
                <div>
                  <strong>
                    {paymentConfigured
                      ? 'Payment provider is selected, but checkout is still in request mode.'
                      : 'No payment gateway is configured.'}
                  </strong>
                  <p>
                    Placing this order will <strong>not</strong> charge you. The studio receives an
                    order request and confirms shipping, availability and payment separately.
                    {isLocalMode && ' This site is also running in local demo mode, so the order is stored in this browser only.'}
                  </p>
                </div>
              </div>
              {settings?.payment_note && <p className="payment-note">{settings.payment_note}</p>}
              <label className={`acknowledge ${errors.confirmed ? 'has-error' : ''}`}>
                <input
                  type="checkbox"
                  checked={confirmed}
                  onChange={(event) => { setConfirmed(event.target.checked); setErrors((c) => ({ ...c, confirmed: '' })); }}
                />
                <span>
                  I understand no payment is being taken now, and this is an order request.
                </span>
              </label>
              {errors.confirmed && <p className="field-error" role="alert">{errors.confirmed}</p>}
            </section>

            <section className="checkout-section" aria-labelledby="notes-title">
              <div className="checkout-section-head">
                <span className="checkout-step">04</span>
                <div>
                  <h2 id="notes-title">A note for the studio</h2>
                  <p>Optional — gifting notes, colour requests, anything helpful.</p>
                </div>
              </div>
              <Field label="Order notes" htmlFor="checkout-notes">
                <Textarea
                  id="checkout-notes"
                  rows={4}
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder="A little note to go with the gift…"
                />
              </Field>
            </section>

            <div className="checkout-back">
              <Link to="/cart" className="text-link"><ArrowLeft size={15} /> Back to cart</Link>
            </div>
          </div>

          <aside className="checkout-summary" aria-label="Order summary">
            <h2>Order summary</h2>
            <div className="checkout-items">
              {items.map((item) => (
                <div key={item.key} className="checkout-item">
                  <div className="checkout-item-art">
                    {item.image_url ? <img src={item.image_url} alt={item.name} /> : <BloomArt seed={item.slug} />}
                    <span className="checkout-qty">{item.quantity}</span>
                  </div>
                  <div>
                    <strong>{item.name}</strong>
                    {item.variant_label && <small>{item.variant_label}</small>}
                    {item.customization && <small>“{item.customization}”</small>}
                  </div>
                  <span>{formatINR(item.price * item.quantity)}</span>
                </div>
              ))}
            </div>
            <div className="summary-row">
              <span>Subtotal</span>
              <strong>{formatINR(subtotal)}</strong>
            </div>
            <div className="summary-row">
              <span>Shipping</span>
              <strong>{shipping.free ? 'Free' : shipping.fee === null ? 'To be confirmed' : formatINR(shipping.fee)}</strong>
            </div>
            <div className="summary-divider" />
            <div className="summary-total">
              <span>{shipping.fee === null ? 'Estimated total' : 'Total'}</span>
              <strong>{formatINR(total)}</strong>
            </div>
            {shipping.fee === null && (
              <p className="summary-hint">
                Shipping is confirmed with you before payment. The total shown excludes shipping.
              </p>
            )}
            <Button type="submit" size="lg" className="btn-block" loading={submitting} disabled={!confirmed}>
              Place order request <ArrowRight size={17} />
            </Button>
            <div className="summary-trust">
              <span><Truck size={14} /> Pan-India shipping</span>
              <span><CheckCircle2 size={14} /> Details saved for the studio</span>
            </div>
            <p className="summary-note">
              By placing an order request you agree to the <Link to="/terms">terms</Link> and{' '}
              <Link to="/privacy">privacy policy</Link>.
            </p>
          </aside>
        </form>
      </div>
    </div>
  );
}
