import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  Copy,
  Eye,
  Mail,
  MapPin,
  Package,
  Search,
  ShoppingCart,
  Truck,
} from 'lucide-react';
import { api, isLocalMode } from '../../lib/api';
import { useToast } from '../../lib/toast';
import type { Order, OrderStatus, PaymentStatus } from '../../lib/types';
import { formatDateTime, formatINR } from '../../lib/utils';
import { AdminPageHeader } from '../../components/admin/MediaPicker';
import { BloomArt } from '../../components/product/BloomArt';
import {
  Button,
  EmptyState,
  Field,
  Input,
  Modal,
  Select,
  StatusBadge,
  Textarea,
} from '../../components/ui';
import { orderTone, paymentTone } from './orderStatus';

const ORDER_STATUSES: OrderStatus[] = [
  'pending',
  'confirmed',
  'processing',
  'packed',
  'shipped',
  'delivered',
  'cancelled',
];

const PAYMENT_STATUSES: PaymentStatus[] = ['pending', 'paid', 'failed', 'refunded'];

export default function AdminOrders() {
  const { toast } = useToast();
  const [params, setParams] = useSearchParams();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [detailOpen, setDetailOpen] = useState(false);
  const [detail, setDetail] = useState<Order | null>(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      setOrders(await api.listOrders());
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not load orders.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openOrder = (order: Order) => {
    setDetail({ ...order });
    setDetailOpen(true);
  };

  useEffect(() => {
    const id = params.get('order');
    if (!id || loading) return;
    const found = orders.find((order) => order.id === id);
    if (found) openOrder(found);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params, orders, loading]);

  const closeDetail = () => {
    setDetailOpen(false);
    setDetail(null);
    if (params.get('order')) {
      const next = new URLSearchParams(params);
      next.delete('order');
      setParams(next, { replace: true });
    }
  };

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return orders.filter((order) => {
      if (statusFilter !== 'all' && order.order_status !== statusFilter) return false;
      if (!needle) return true;
      return `${order.order_number} ${order.customer_name} ${order.customer_email} ${order.customer_phone}`
        .toLowerCase()
        .includes(needle);
    });
  }, [orders, query, statusFilter]);

  const saveDetail = async () => {
    if (!detail) return;
    setSaving(true);
    try {
      const saved = await api.updateOrder(detail.id, {
        order_status: detail.order_status,
        payment_status: detail.payment_status,
        tracking_number: detail.tracking_number,
        internal_notes: detail.internal_notes,
        payment_reference: detail.payment_reference,
      });
      setDetail(saved);
      setOrders((current) => current.map((order) => (order.id === saved.id ? saved : order)));
      toast(`Order ${saved.order_number} updated`);
      closeDetail();
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not update the order.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const copy = async (value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      toast('Copied');
    } catch {
      toast('Could not copy.', 'error');
    }
  };

  return (
    <div className="admin-page">
      <AdminPageHeader
        title="Order requests"
        description="Orders arrive as requests. Confirm details with the customer before you mark anything paid or shipped."
        actions={
          <Button variant="secondary" size="sm" onClick={() => void load()}>
            Refresh
          </Button>
        }
      />

      {isLocalMode && (
        <div className="admin-inline-note">
          <Package size={17} />
          <p>
            Local demo mode: order requests are stored in this browser only. They are not visible to
            customers or sent anywhere.
          </p>
        </div>
      )}

      <div className="admin-toolbar">
        <div className="admin-search">
          <Search size={16} />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search order number, name, email or phone…"
            aria-label="Search orders"
          />
        </div>
        <Select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
          aria-label="Filter by order status"
        >
          <option value="all">All statuses ({orders.length})</option>
          {ORDER_STATUSES.map((status) => (
            <option key={status} value={status}>
              {status} ({orders.filter((order) => order.order_status === status).length})
            </option>
          ))}
        </Select>
      </div>

      {loading ? (
        <div className="admin-card"><div className="admin-table-loading">Loading orders…</div></div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<ShoppingCart size={26} />}
          title={orders.length === 0 ? 'No order requests yet' : 'No orders match that view'}
          description={
            orders.length === 0
              ? 'When a customer submits checkout, the request will appear here with their delivery details.'
              : 'Try a different status or clear the search.'
          }
          action={orders.length > 0 ? <Button variant="secondary" onClick={() => { setQuery(''); setStatusFilter('all'); }}>Clear filters</Button> : undefined}
        />
      ) : (
        <div className="admin-card">
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Order status</th>
                  <th>Payment</th>
                  <th>Placed</th>
                  <th className="align-right">View</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((order) => (
                  <tr key={order.id}>
                    <td>
                      <button type="button" className="link-button mono" onClick={() => openOrder(order)}>
                        {order.order_number}
                      </button>
                    </td>
                    <td>
                      <strong>{order.customer_name}</strong>
                      <small>{order.shipping_address.city}, {order.shipping_address.state}</small>
                    </td>
                    <td>{order.items.reduce((sum, item) => sum + item.quantity, 0)}</td>
                    <td>
                      {formatINR(order.total)}
                      {order.shipping_fee === 0 && <small className="tone-muted">Shipping TBC</small>}
                    </td>
                    <td><StatusBadge label={order.order_status} tone={orderTone(order.order_status)} /></td>
                    <td><StatusBadge label={order.payment_status} tone={paymentTone(order.payment_status)} /></td>
                    <td><small>{formatDateTime(order.created_at)}</small></td>
                    <td>
                      <div className="admin-row-actions">
                        <button type="button" className="icon-btn" onClick={() => openOrder(order)} aria-label={`View ${order.order_number}`}>
                          <Eye size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={detailOpen}
        onClose={closeDetail}
        wide
        title={detail ? `Order ${detail.order_number}` : 'Order'}
        description={detail ? `Placed ${formatDateTime(detail.created_at)}` : undefined}
        footer={
          <>
            <Button variant="secondary" onClick={closeDetail}>Close</Button>
            <Button onClick={() => void saveDetail()} loading={saving}>Save updates</Button>
          </>
        }
      >
        {detail && (
          <div className="order-detail">
            <div className="order-detail-grid">
              <section className="order-detail-card">
                <h3><Mail size={15} /> Customer</h3>
                <p><strong>{detail.customer_name}</strong></p>
                <p>{detail.customer_email}</p>
                <p>{detail.customer_phone}</p>
                {detail.notes && (
                  <div className="order-note">
                    <span>Customer note</span>
                    <p>{detail.notes}</p>
                  </div>
                )}
              </section>
              <section className="order-detail-card">
                <h3><MapPin size={15} /> Delivery address</h3>
                <p>{detail.shipping_address.name}</p>
                <p>{detail.shipping_address.line1}</p>
                {detail.shipping_address.line2 && <p>{detail.shipping_address.line2}</p>}
                <p>{detail.shipping_address.city}, {detail.shipping_address.state} {detail.shipping_address.pincode}</p>
                <p>{detail.shipping_address.country}</p>
              </section>
            </div>

            <section className="order-detail-card">
              <h3><Package size={15} /> Items</h3>
              <div className="order-items">
                {detail.items.map((item) => (
                  <div key={item.id} className="order-line">
                    <span className="order-line-art">
                      {item.image_url ? <img src={item.image_url} alt="" /> : <BloomArt seed={item.product_slug} />}
                    </span>
                    <div>
                      <strong>{item.product_name}</strong>
                      {item.variant_label && <small>{item.variant_label}</small>}
                      {item.customization && <small>Customisation: {item.customization}</small>}
                      <small>{formatINR(item.unit_price)} × {item.quantity}</small>
                    </div>
                    <strong>{formatINR(item.line_total)}</strong>
                  </div>
                ))}
              </div>
              <div className="order-totals">
                <div><span>Subtotal</span><strong>{formatINR(detail.subtotal)}</strong></div>
                <div><span>Shipping</span><strong>{detail.shipping_fee === 0 && detail.total === detail.subtotal ? 'To be confirmed' : formatINR(detail.shipping_fee)}</strong></div>
                <div className="is-total"><span>Total</span><strong>{formatINR(detail.total)}</strong></div>
              </div>
              <p className="admin-fineprint">
                Totals were validated by the backend when the order was placed. Do not edit them by hand.
              </p>
            </section>

            <div className="order-detail-grid">
              <section className="order-detail-card">
                <h3><Truck size={15} /> Fulfilment</h3>
                <Field label="Order status" htmlFor="order-status">
                  <Select
                    id="order-status"
                    value={detail.order_status}
                    onChange={(event) => setDetail({ ...detail, order_status: event.target.value as OrderStatus })}
                  >
                    {ORDER_STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
                  </Select>
                </Field>
                <Field label="Tracking number" htmlFor="order-tracking" hint="Add only once a real tracking number exists.">
                  <Input
                    id="order-tracking"
                    value={detail.tracking_number ?? ''}
                    onChange={(event) => setDetail({ ...detail, tracking_number: event.target.value.trim() || null })}
                    placeholder="Optional"
                  />
                </Field>
                <p className="admin-fineprint">
                  Moving an order to “shipped” should only happen after it has actually been handed to a courier.
                </p>
              </section>
              <section className="order-detail-card">
                <h3><CheckCircle2 size={15} /> Payment</h3>
                <Field label="Payment status" htmlFor="payment-status">
                  <Select
                    id="payment-status"
                    value={detail.payment_status}
                    onChange={(event) => setDetail({ ...detail, payment_status: event.target.value as PaymentStatus })}
                  >
                    {PAYMENT_STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
                  </Select>
                </Field>
                <Field label="Payment reference" htmlFor="payment-reference" hint="A real UPI/payment reference, once received.">
                  <Input
                    id="payment-reference"
                    value={detail.payment_reference ?? ''}
                    onChange={(event) => setDetail({ ...detail, payment_reference: event.target.value.trim() || null })}
                    placeholder="Optional"
                  />
                </Field>
                <p className="admin-fineprint">
                  Never mark a payment as received until the money is actually in the studio account.
                </p>
              </section>
            </div>

            <section className="order-detail-card">
              <h3>Internal notes</h3>
              <Textarea
                rows={3}
                value={detail.internal_notes ?? ''}
                onChange={(event) => setDetail({ ...detail, internal_notes: event.target.value })}
                placeholder="Only visible to admins — packing notes, agreed shipping, customisation decisions…"
              />
              <div className="order-meta">
                <span>Payment provider: <strong>{detail.payment_provider}</strong></span>
                <span>Last updated: {formatDateTime(detail.updated_at)}</span>
                <button type="button" className="text-button" onClick={() => void copy(detail.order_number)}>
                  <Copy size={13} /> Copy order number
                </button>
              </div>
            </section>

            <p className="admin-fineprint">
              Need to send the customer an update? Use the contact details above. This build has no email
              automation, so nothing is sent automatically.
            </p>
            <Link to={`/admin/products`} className="admin-link-inline">
              Manage products before confirming new order requests
            </Link>
          </div>
        )}
      </Modal>
    </div>
  );
}
