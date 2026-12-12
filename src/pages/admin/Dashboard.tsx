import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CircleAlert,
  CircleCheck,
  Flower2,
  IndianRupee,
  Images,
  PackagePlus,
  ShoppingCart,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { api } from '../../lib/api';
import { useStore } from '../../lib/store';
import type { AdminStats, Order } from '../../lib/types';
import { formatDateTime, formatINR } from '../../lib/utils';
import { AdminPageHeader } from '../../components/admin/MediaPicker';
import { EmptyState, Skeleton, StatusBadge } from '../../components/ui';
import { orderTone, paymentTone } from './orderStatus';

export default function Dashboard() {
  const { products, settings } = useStore();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const [nextStats, nextOrders] = await Promise.all([api.getStats(), api.listOrders()]);
        if (!mounted) return;
        setStats(nextStats);
        setOrders(nextOrders.slice(0, 6));
      } catch (err) {
        if (mounted) setError(err instanceof Error ? err.message : 'Could not load the dashboard.');
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const drafts = products.filter(
    (product) => !product.active || product.price === null || product.images.length === 0
  );
  const readyToPublish = products.filter(
    (product) => product.active || (product.price !== null && product.images.length > 0)
  );

  return (
    <div className="admin-page">
      <AdminPageHeader
        title="Studio overview"
        description="A quick look at what is live, what is selling and what still needs attention."
        actions={
          <>
            <Link to="/admin/products/new" className="btn btn-primary btn-sm">
              <PackagePlus size={15} /> Add product
            </Link>
            <Link to="/admin/orders" className="btn btn-secondary btn-sm">
              View orders
            </Link>
          </>
        }
      />

      {error && <p className="form-error" role="alert">{error}</p>}

      <div className="stat-grid">
        {loading || !stats ? (
          Array.from({ length: 4 }).map((_, index) => <Skeleton key={index} className="stat-skeleton" />)
        ) : (
          <>
            <div className="stat-card">
              <span className="stat-icon stat-icon-pink"><ShoppingCart size={18} /></span>
              <div>
                <span className="stat-label">Order requests</span>
                <strong>{stats.totalOrders}</strong>
                <small>{stats.pendingOrders} awaiting review</small>
              </div>
            </div>
            <div className="stat-card">
              <span className="stat-icon stat-icon-blue"><TrendingUp size={18} /></span>
              <div>
                <span className="stat-label">Recorded order value</span>
                <strong>{formatINR(stats.recordedOrderValue)}</strong>
                <small>Requests only — no payment collected</small>
              </div>
            </div>
            <div className="stat-card">
              <span className="stat-icon stat-icon-cream"><Flower2 size={18} /></span>
              <div>
                <span className="stat-label">Products live</span>
                <strong>{stats.activeProducts}</strong>
                <small>{stats.totalProducts} total · {stats.totalProducts - stats.activeProducts} in draft</small>
              </div>
            </div>
            <div className="stat-card">
              <span className="stat-icon stat-icon-lilac"><CircleAlert size={18} /></span>
              <div>
                <span className="stat-label">Low stock</span>
                <strong>{stats.lowStockProducts}</strong>
                <small>At or below the low-stock threshold</small>
              </div>
            </div>
          </>
        )}
      </div>

      <div className="admin-grid-2">
        <section className="admin-card">
          <div className="admin-card-head">
            <div>
              <h2>Recent order requests</h2>
              <p>Newest first. Orders are saved without taking payment.</p>
            </div>
            <Link to="/admin/orders" className="text-link">All orders <ArrowRight size={14} /></Link>
          </div>

          {loading ? (
            <div className="admin-card-body">
              <Skeleton className="skeleton-line" />
              <Skeleton className="skeleton-line" />
              <Skeleton className="skeleton-line short" />
            </div>
          ) : orders.length === 0 ? (
            <EmptyState
              tone="soft"
              icon={<ShoppingCart size={22} />}
              title="No order requests yet"
              description="Once a customer submits checkout, their request will appear here for review."
              action={<Link to="/admin/products" className="btn btn-secondary btn-sm">Prepare products</Link>}
            />
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Order</th>
                    <th>Customer</th>
                    <th>Total</th>
                    <th>Status</th>
                    <th>Payment</th>
                    <th>Placed</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => (
                    <tr key={order.id}>
                      <td><Link to={`/admin/orders?order=${order.id}`} className="mono">{order.order_number}</Link></td>
                      <td>
                        <strong>{order.customer_name}</strong>
                        <small>{order.customer_phone}</small>
                      </td>
                      <td>{formatINR(order.total)}</td>
                      <td><StatusBadge label={order.order_status} tone={orderTone(order.order_status)} /></td>
                      <td><StatusBadge label={order.payment_status} tone={paymentTone(order.payment_status)} /></td>
                      <td><small>{formatDateTime(order.created_at)}</small></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <div className="admin-stack">
          <section className="admin-card">
            <div className="admin-card-head">
              <div>
                <h2>Publish readiness</h2>
                <p>A product goes live only with an image and a confirmed price.</p>
              </div>
            </div>
            <div className="readiness-list">
              <div className="readiness-row">
                <CircleCheck size={18} className={readyToPublish.length ? 'tone-ok' : 'tone-muted'} />
                <div>
                  <strong>{products.filter((p) => p.active).length} products live</strong>
                  <p>{products.filter((p) => p.active).length === 0 ? 'The shop is showing its honest “drop in the making” state.' : 'Visible on the storefront and in collections.'}</p>
                </div>
              </div>
              <div className="readiness-row">
                <CircleAlert size={18} className={drafts.length ? 'tone-warn' : 'tone-ok'} />
                <div>
                  <strong>{drafts.length} products not live</strong>
                  <p>{drafts.length ? 'Add a photo and confirm a price before publishing.' : 'Everything in the catalogue is published.'}</p>
                </div>
              </div>
              <div className="readiness-row">
                <IndianRupee size={18} className={settings?.shipping_fee === null ? 'tone-warn' : 'tone-ok'} />
                <div>
                  <strong>Shipping {settings?.shipping_fee === null ? 'not configured' : 'configured'}</strong>
                  <p>{settings?.shipping_fee === null ? 'Checkout shows shipping as “confirmed before payment”.' : 'Shipping is calculated from store settings.'}</p>
                </div>
              </div>
              <div className="readiness-row">
                <Images size={18} className={drafts.some((p) => p.images.length === 0) ? 'tone-warn' : 'tone-ok'} />
                <div>
                  <strong>{products.reduce((sum, p) => sum + p.images.length, 0)} product images</strong>
                  <p>Every image needs meaningful alt text for accessibility and SEO.</p>
                </div>
              </div>
            </div>
            <div className="admin-card-foot">
              <Link to="/admin/products" className="btn btn-primary btn-sm">
                <Sparkles size={15} /> Review catalogue
              </Link>
            </div>
          </section>

          <section className="admin-card">
            <div className="admin-card-head">
              <div>
                <h2>Quick actions</h2>
                <p>Keep the store honest and up to date.</p>
              </div>
            </div>
            <div className="quick-actions">
              <Link to="/admin/products"><Flower2 size={16} /> Add or publish products</Link>
              <Link to="/admin/homepage"><Images size={16} /> Edit homepage content</Link>
              <Link to="/admin/settings"><CircleAlert size={16} /> Configure shipping &amp; policies</Link>
              <Link to="/admin/media"><Images size={16} /> Organise media</Link>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
