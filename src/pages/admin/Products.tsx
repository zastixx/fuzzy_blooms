import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  CircleAlert,
  Eye,
  Flower2,
  PackagePlus,
  Pencil,
  Search,
  Trash2,
} from 'lucide-react';
import { api } from '../../lib/api';
import { useStore } from '../../lib/store';
import { useToast } from '../../lib/toast';
import type { Product } from '../../lib/types';
import { formatINR, productAvailability } from '../../lib/utils';
import { AdminPageHeader } from '../../components/admin/MediaPicker';
import { BloomArt } from '../../components/product/BloomArt';
import { Button, EmptyState, Input, Modal, Select, StatusBadge } from '../../components/ui';
import { classNames } from '../../lib/utils';

type Filter = 'all' | 'live' | 'draft' | 'needs-work';

export default function AdminProducts() {
  const { refreshProducts } = useStore();
  const { toast } = useToast();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [blocked, setBlocked] = useState<Product | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      setProducts(await api.listProducts({ includeInactive: true }));
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not load products.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return products.filter((product) => {
      if (needle && !`${product.name} ${product.sku}`.toLowerCase().includes(needle)) return false;
      if (filter === 'live') return product.active;
      if (filter === 'draft') return !product.active;
      if (filter === 'needs-work') {
        return product.price === null || product.images.length === 0;
      }
      return true;
    });
  }, [products, query, filter]);

  const canPublish = (product: Product) =>
    product.price !== null && product.images.length > 0 && product.inventory > 0;

  const toggleActive = async (product: Product) => {
    if (!product.active && !canPublish(product)) {
      setBlocked(product);
      return;
    }
    setBusyId(product.id);
    try {
      await api.setProductActive(product.id, !product.active);
      await load();
      await refreshProducts();
      toast(product.active ? `${product.name} moved to draft` : `${product.name} is now live`);
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not update the product.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.deleteProduct(deleteTarget.id);
      toast(`${deleteTarget.name} deleted`);
      setDeleteTarget(null);
      await load();
      await refreshProducts();
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not delete the product.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="admin-page">
      <AdminPageHeader
        title="Products"
        description="Publish a piece only when it has a real photo and a confirmed price. Drafts stay hidden from the shop."
        actions={
          <Link to="/admin/products/new" className="btn btn-primary btn-sm">
            <PackagePlus size={15} /> Add product
          </Link>
        }
      />

      <div className="admin-toolbar">
        <div className="admin-search">
          <Search size={16} />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search products or SKU…"
            aria-label="Search products"
          />
        </div>
        <Select value={filter} onChange={(event) => setFilter(event.target.value as Filter)} aria-label="Filter products">
          <option value="all">All products ({products.length})</option>
          <option value="live">Live ({products.filter((p) => p.active).length})</option>
          <option value="draft">Drafts ({products.filter((p) => !p.active).length})</option>
          <option value="needs-work">Needs photo or price ({products.filter((p) => p.price === null || p.images.length === 0).length})</option>
        </Select>
      </div>

      {loading ? (
        <div className="admin-card"><div className="admin-table-loading">Loading products…</div></div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={<Flower2 size={26} />}
          title={products.length === 0 ? 'No products yet' : 'Nothing matches that view'}
          description={
            products.length === 0
              ? 'Add your first piece, then upload a photo and confirm its price before publishing.'
              : 'Try another search or switch the filter back to all products.'
          }
          action={<Link to="/admin/products/new" className="btn btn-primary">Add a product</Link>}
        />
      ) : (
        <div className="admin-card">
          <div className="admin-table-wrap">
            <table className="admin-table admin-table-products">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Collection</th>
                  <th>Price</th>
                  <th>Stock</th>
                  <th>Images</th>
                  <th>Status</th>
                  <th className="align-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((product) => {
                  const availability = productAvailability(product);
                  const missing = product.price === null || product.images.length === 0;
                  return (
                    <tr key={product.id}>
                      <td>
                        <div className="admin-product-cell">
                          <span className="admin-product-thumb">
                            {product.images[0]?.url ? (
                              <img src={product.images[0].url} alt={product.images[0].alt_text || product.name} />
                            ) : (
                              <BloomArt seed={product.slug} category={product.category?.slug} />
                            )}
                          </span>
                          <div>
                            <strong>{product.name}</strong>
                            <small>{product.sku || 'No SKU'}</small>
                          </div>
                        </div>
                      </td>
                      <td>{product.category?.title ?? '—'}</td>
                      <td>
                        {product.price === null ? (
                          <span className="tone-warn">Not set</span>
                        ) : (
                          formatINR(product.price)
                        )}
                      </td>
                      <td>{product.inventory}</td>
                      <td>{product.images.length}</td>
                      <td>
                        <div className="admin-status-stack">
                          <StatusBadge
                            label={product.active ? 'Live' : 'Draft'}
                            tone={product.active ? 'ok' : 'draft'}
                          />
                          <StatusBadge
                            label={availability.label}
                            tone={
                              availability.tone === 'low'
                                ? 'warn'
                                : availability.tone === 'out'
                                  ? 'danger'
                                  : availability.tone
                            }
                          />
                        </div>
                      </td>
                      <td>
                        <div className="admin-row-actions">
                          <Link to={`/admin/products/${product.id}`} className="icon-btn" title="Edit product" aria-label={`Edit ${product.name}`}>
                            <Pencil size={15} />
                          </Link>
                          {product.active && (
                            <Link to={`/products/${product.slug}`} className="icon-btn" title="View on storefront" aria-label={`View ${product.name}`}>
                              <Eye size={15} />
                            </Link>
                          )}
                          <button
                            type="button"
                            className={classNames('admin-toggle', product.active && 'is-on')}
                            onClick={() => void toggleActive(product)}
                            disabled={busyId === product.id}
                            title={product.active ? 'Move to draft' : 'Publish product'}
                            aria-label={product.active ? `Unpublish ${product.name}` : `Publish ${product.name}`}
                          >
                            <span />
                          </button>
                          <button
                            type="button"
                            className="icon-btn icon-btn-danger"
                            onClick={() => setDeleteTarget(product)}
                            title="Delete product"
                            aria-label={`Delete ${product.name}`}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                        {missing && !product.active && (
                          <span className="admin-row-hint">
                            <CircleAlert size={12} /> Needs photo + price
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete this product?"
        description="This removes the product, its images and variants. Orders that already reference it keep their own record."
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeleteTarget(null)}>Cancel</Button>
            <Button variant="danger" loading={deleting} onClick={() => void confirmDelete()}>
              <Trash2 size={15} /> Delete product
            </Button>
          </>
        }
      >
        {deleteTarget && (
          <div className="confirm-product">
            <span className="admin-product-thumb">
              {deleteTarget.images[0]?.url ? (
                <img src={deleteTarget.images[0].url} alt="" />
              ) : (
                <BloomArt seed={deleteTarget.slug} />
              )}
            </span>
            <div>
              <strong>{deleteTarget.name}</strong>
              <p>{deleteTarget.price === null ? 'No price set' : formatINR(deleteTarget.price)} · {deleteTarget.active ? 'Live' : 'Draft'}</p>
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(blocked)}
        onClose={() => setBlocked(null)}
        title="This piece is not ready to publish"
        description="A product needs a confirmed price, at least one image and stock before it can go live."
        footer={
          <>
            <Button variant="secondary" onClick={() => setBlocked(null)}>Keep as draft</Button>
            {blocked && (
              <Link to={`/admin/products/${blocked.id}`} className="btn btn-primary" onClick={() => setBlocked(null)}>
                Complete the listing <ArrowUpRight size={15} />
              </Link>
            )}
          </>
        }
      >
        {blocked && (
          <ul className="blocked-list">
            <li className={blocked.images.length ? 'is-done' : ''}>{blocked.images.length ? '✓' : '•'} At least one product image</li>
            <li className={blocked.price !== null ? 'is-done' : ''}>{blocked.price !== null ? '✓' : '•'} Confirmed price</li>
            <li className={blocked.inventory > 0 ? 'is-done' : ''}>{blocked.inventory > 0 ? '✓' : '•'} Stock greater than zero</li>
          </ul>
        )}
      </Modal>
    </div>
  );
}
