import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Clock3,
  Copy,
  Flower2,
  Package,
  ShoppingBag,
  TriangleAlert,
} from 'lucide-react';
import { useState } from 'react';
import { usePageMeta } from '../lib/seo';
import { formatINR } from '../lib/utils';
import { useToast } from '../lib/toast';
import { useStore } from '../lib/store';
import { EmptyState } from '../components/ui';

interface LastOrder {
  order: {
    id: string;
    order_number: string;
    subtotal: number;
    shipping_fee: number;
    total: number;
    payment_status: string;
    order_status: string;
    payment_provider: string;
    shipping_pending: boolean;
  };
  email: string;
  name: string;
  items: Array<{ name: string; quantity: number; price: number }>;
  local: boolean;
}

export default function OrderSuccess() {
  const { settings } = useStore();
  const { toast } = useToast();
  const [last] = useState<LastOrder | null>(() => {
    try {
      const raw = sessionStorage.getItem('fuzzy_blooms_last_order');
      return raw ? (JSON.parse(raw) as LastOrder) : null;
    } catch {
      return null;
    }
  });

  usePageMeta({
    title: last ? `Order request ${last.order.order_number}` : 'Order confirmation',
    description: 'Your Fuzzy Blooms order request details.',
    path: '/order-success',
    noindex: true,
  });

  if (!last) {
    return (
      <div className="page container">
        <EmptyState
          icon={<ShoppingBag size={26} />}
          title="No recent order found"
          description="This page shows the order request you just placed. If you refreshed or cleared the session, head back to the shop or contact us with your order number."
          action={
            <div className="inline-actions">
              <Link to="/shop" className="btn btn-primary">Back to the shop</Link>
              <Link to="/contact" className="btn btn-secondary">Contact the studio</Link>
            </div>
          }
        />
      </div>
    );
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(last.order.order_number);
      toast('Order number copied');
    } catch {
      toast('Could not copy the order number.', 'error');
    }
  };

  return (
    <div className="page order-success-page">
      <div className="container order-success-inner">
        <div className="order-success-mark" aria-hidden="true">
          <span className="order-success-flower">✿</span>
          <span className="order-success-ring" />
        </div>
        <p className="eyebrow"><Flower2 size={14} /> Order request received</p>
        <h1 className="page-title">Your little thing<br /><em>is in the works.</em></h1>
        <p className="page-lede">
          Thank you, {last.name.split(' ')[0] || 'friend'}. Your order request has been saved.
          <strong> No payment has been taken.</strong>
        </p>

        <div className="order-success-card">
          <div className="order-success-card-head">
            <div>
              <span>Order number</span>
              <strong>{last.order.order_number}</strong>
            </div>
            <button type="button" className="icon-btn" onClick={copy} aria-label="Copy order number">
              <Copy size={16} />
            </button>
          </div>
          <div className="order-success-rows">
            {last.items.map((item, index) => (
              <div key={`${item.name}-${index}`} className="order-success-row">
                <span>{item.name} × {item.quantity}</span>
                <span>{formatINR(item.price * item.quantity)}</span>
              </div>
            ))}
            <div className="order-success-row">
              <span>Subtotal</span>
              <span>{formatINR(last.order.subtotal)}</span>
            </div>
            <div className="order-success-row">
              <span>Shipping</span>
              <span>
                {last.order.shipping_pending || last.order.shipping_fee === 0
                  ? last.order.shipping_pending
                    ? 'To be confirmed'
                    : 'Free'
                  : formatINR(last.order.shipping_fee)}
              </span>
            </div>
            <div className="order-success-row is-total">
              <span>{last.order.shipping_pending ? 'Estimated total' : 'Total'}</span>
              <strong>{formatINR(last.order.total)}</strong>
            </div>
          </div>
          <div className="order-success-statuses">
            <span className="badge badge-warn">Payment pending</span>
            <span className="badge badge-neutral">Order status: {last.order.order_status}</span>
          </div>
        </div>

        <div className="order-next">
          <h2>What happens next</h2>
          <div className="order-next-grid">
            <div>
              <span className="order-next-icon"><Clock3 size={18} /></span>
              <h3>1. The studio reviews your request</h3>
              <p>Availability, shipping and any customisation details are checked by hand.</p>
            </div>
            <div>
              <span className="order-next-icon"><Package size={18} /></span>
              <h3>2. You receive the details</h3>
              <p>
                We’ll confirm the final amount and how to pay. Nothing is charged until you agree.
              </p>
            </div>
            <div>
              <span className="order-next-icon"><Flower2 size={18} /></span>
              <h3>3. Your piece is made</h3>
              <p>Once everything is confirmed, your handmade piece is made and packed.</p>
            </div>
          </div>
        </div>

        {last.local && (
          <div className="local-mode-notice">
            <TriangleAlert size={19} />
            <p>
              <strong>Demo mode:</strong> this order was saved in your browser only. Connect
              Supabase and sign in as an admin to receive real orders.
            </p>
          </div>
        )}

        <div className="order-success-footer">
          <p>
            Keep your order number handy. If you need to reach the studio, send a DM on Instagram or
            use the contact page.
          </p>
          <div className="inline-actions">
            <Link to="/shop" className="btn btn-primary">Continue shopping <ArrowRight size={16} /></Link>
            {settings?.instagram_url && (
              <a href={settings.instagram_url} target="_blank" rel="noreferrer noopener" className="btn btn-secondary">
                DM the studio
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
