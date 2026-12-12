import { useEffect, useState } from 'react';
import { CircleAlert, Save, ShieldCheck, Truck } from 'lucide-react';
import { api, isLocalMode } from '../../lib/api';
import { useStore } from '../../lib/store';
import { useToast } from '../../lib/toast';
import type { StoreSettings } from '../../lib/types';
import { AdminPageHeader, ImageField } from '../../components/admin/MediaPicker';
import { Button, Field, Input, Select, Skeleton, Textarea } from '../../components/ui';

const clone = <T,>(value: T): T => structuredClone(value);

function toNullableNumber(value: string): number | null {
  if (value.trim() === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

export default function AdminSettings() {
  const { settings, refreshContent } = useStore();
  const { toast } = useToast();
  const [draft, setDraft] = useState<StoreSettings | null>(null);
  const [shippingFee, setShippingFee] = useState('');
  const [freeThreshold, setFreeThreshold] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!settings) return;
    setDraft(clone(settings));
    setShippingFee(settings.shipping_fee === null ? '' : String(settings.shipping_fee));
    setFreeThreshold(settings.free_shipping_threshold === null ? '' : String(settings.free_shipping_threshold));
  }, [settings]);

  if (!draft) {
    return (
      <div className="admin-page">
        <AdminPageHeader title="Settings" description="Loading store settings…" />
        <div className="admin-card admin-card-pad">
          <Skeleton className="skeleton-line" />
          <Skeleton className="skeleton-line short" />
        </div>
      </div>
    );
  }

  const update = <K extends keyof StoreSettings>(key: K, value: StoreSettings[K]) =>
    setDraft((current) => (current ? { ...current, [key]: value } : current));

  const save = async () => {
    setSaving(true);
    setError('');
    try {
      const saved = await api.updateSettings({
        ...draft,
        store_name: draft.store_name.trim() || 'Fuzzy Blooms',
        contact_email: draft.contact_email?.trim() || null,
        whatsapp_number: draft.whatsapp_number?.trim() || null,
        instagram_url: draft.instagram_url?.trim() || null,
        shipping_fee: toNullableNumber(shippingFee),
        free_shipping_threshold: toNullableNumber(freeThreshold),
      });
      setDraft(clone(saved));
      await refreshContent();
      toast('Store settings saved');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the settings.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="admin-page">
      <AdminPageHeader
        title="Store settings"
        description="Contact details, shipping, payment messaging and policies. Empty fields stay empty — nothing is invented for you."
        actions={
          <Button size="sm" loading={saving} onClick={() => void save()}>
            <Save size={15} /> Save settings
          </Button>
        }
      />

      {error && <p className="form-error" role="alert">{error}</p>}

      <div className="admin-form-stack">
        <section className="admin-card admin-card-pad">
          <h2 className="admin-section-title">Store identity</h2>
          <div className="form-row">
            <Field label="Store name" htmlFor="set-name" required>
              <Input id="set-name" value={draft.store_name} onChange={(event) => update('store_name', event.target.value)} />
            </Field>
            <Field label="Currency" htmlFor="set-currency" hint="This build is priced in Indian Rupees.">
              <Input id="set-currency" value="INR" readOnly />
            </Field>
          </div>
          <ImageField
            value={draft.logo_url}
            onChange={(url) => update('logo_url', url)}
            label="Logo"
            hint="Optional. The built-in Fuzzy Blooms wordmark is used when no logo is set."
          />
        </section>

        <section className="admin-card admin-card-pad">
          <h2 className="admin-section-title">Contact details</h2>
          <div className="form-row">
            <Field label="Contact email" htmlFor="set-email" hint="Leave empty until a real inbox is ready to publish.">
              <Input id="set-email" type="email" value={draft.contact_email ?? ''} onChange={(event) => update('contact_email', event.target.value)} placeholder="Not published" />
            </Field>
            <Field label="WhatsApp number" htmlFor="set-whatsapp" hint="Include country code. Leave empty if not in use.">
              <Input id="set-whatsapp" value={draft.whatsapp_number ?? ''} onChange={(event) => update('whatsapp_number', event.target.value)} placeholder="Not published" />
            </Field>
          </div>
          <Field label="Instagram URL" htmlFor="set-instagram">
            <Input id="set-instagram" value={draft.instagram_url ?? ''} onChange={(event) => update('instagram_url', event.target.value)} placeholder="https://www.instagram.com/fuzzyblooms.21/" />
          </Field>
          <p className="admin-fineprint">
            Only publish contact details that are real and monitored. The store hides empty fields instead of showing placeholders.
          </p>
        </section>

        <section className="admin-card admin-card-pad">
          <h2 className="admin-section-title"><Truck size={18} /> Shipping</h2>
          <div className="form-row">
            <Field
              label="Flat shipping fee (₹)"
              htmlFor="set-shipping"
              hint="Leave empty while shipping is confirmed per order. The store will say “confirmed before payment”."
            >
              <Input
                id="set-shipping"
                type="number"
                min={0}
                inputMode="numeric"
                value={shippingFee}
                onChange={(event) => {
                  setShippingFee(event.target.value);
                  update('shipping_fee', toNullableNumber(event.target.value));
                }}
                placeholder="Not configured"
              />
            </Field>
            <Field
              label="Free shipping over (₹)"
              htmlFor="set-free"
              hint="Optional. Leave empty to disable free shipping."
            >
              <Input
                id="set-free"
                type="number"
                min={0}
                inputMode="numeric"
                value={freeThreshold}
                onChange={(event) => {
                  setFreeThreshold(event.target.value);
                  update('free_shipping_threshold', toNullableNumber(event.target.value));
                }}
                placeholder="Disabled"
              />
            </Field>
          </div>
          <Field label="Shipping message" htmlFor="set-shipping-message" hint="Shown on product pages, cart, checkout and shipping page.">
            <Textarea
              id="set-shipping-message"
              rows={3}
              value={draft.shipping_message}
              onChange={(event) => update('shipping_message', event.target.value)}
            />
          </Field>
        </section>

        <section className="admin-card admin-card-pad">
          <h2 className="admin-section-title">Payments</h2>
          <div className="form-row">
            <Field
              label="Payment provider"
              htmlFor="set-provider"
              hint="Selecting a provider does not connect it. Checkout stays in request mode until real integration is added."
            >
              <Select
                id="set-provider"
                value={draft.payment_provider}
                onChange={(event) => update('payment_provider', event.target.value as StoreSettings['payment_provider'])}
              >
                <option value="none">None — order requests only</option>
                <option value="razorpay">Razorpay (not integrated)</option>
                <option value="stripe">Stripe (not integrated)</option>
              </Select>
            </Field>
          </div>
          <Field label="Payment note" htmlFor="set-payment-note" hint="Shown at checkout so customers know no money is taken.">
            <Textarea
              id="set-payment-note"
              rows={3}
              value={draft.payment_note}
              onChange={(event) => update('payment_note', event.target.value)}
            />
          </Field>
          <div className="admin-warning">
            <CircleAlert size={18} />
            <p>
              This project never simulates a successful payment. Keep the provider as “None” until a
              real, server-validated payment integration is in place. No card details are ever handled
              by this admin panel.
            </p>
          </div>
        </section>

        <section className="admin-card admin-card-pad">
          <h2 className="admin-section-title">Policies</h2>
          <Field label="Returns policy" htmlFor="set-returns" hint="Leave empty until a real policy is ready. The store shows an honest “not published” note.">
            <Textarea id="set-returns" rows={4} value={draft.return_policy} onChange={(event) => update('return_policy', event.target.value)} />
          </Field>
          <Field label="Cancellation policy" htmlFor="set-cancellation">
            <Textarea id="set-cancellation" rows={4} value={draft.cancellation_policy} onChange={(event) => update('cancellation_policy', event.target.value)} />
          </Field>
        </section>

        <section className="admin-card admin-card-pad">
          <h2 className="admin-section-title"><ShieldCheck size={18} /> Security notes</h2>
          <ul className="admin-notes-list">
            <li>Admin access is protected by Supabase Auth and a role check against the <code>profiles</code> table.</li>
            <li>Row Level Security only lets admins read orders, enquiries and unpublished products.</li>
            <li>Order totals are recalculated inside a database function — never trusted from the browser.</li>
            <li>The service-role key must never be placed in the Vite client environment.</li>
            {isLocalMode && <li>This browser-local demo has no real security. Do not use it for live customer data.</li>}
          </ul>
        </section>
      </div>

      <div className="admin-save-bar">
        <span>Settings are applied across the storefront immediately after saving.</span>
        <Button loading={saving} onClick={() => void save()}>
          <Save size={16} /> Save settings
        </Button>
      </div>
    </div>
  );
}
