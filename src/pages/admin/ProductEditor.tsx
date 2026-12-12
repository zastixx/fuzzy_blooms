import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  CircleAlert,
  CircleCheck,
  Images,
  Plus,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { api } from '../../lib/api';
import { useStore } from '../../lib/store';
import { useToast } from '../../lib/toast';
import type { Product, ProductImage, ProductVariant } from '../../lib/types';
import { formatINR, slugify, uniqueId } from '../../lib/utils';
import { AdminPageHeader, MediaLibrary } from '../../components/admin/MediaPicker';
import {
  Button,
  Field,
  Input,
  Select,
  Skeleton,
  Textarea,
  Toggle,
} from '../../components/ui';

function blankProduct(categoryId: string): Product {
  const now = new Date().toISOString();
  return {
    id: uniqueId('prod'),
    name: '',
    slug: '',
    description: '',
    category_id: categoryId,
    price: null,
    compare_at_price: null,
    sku: '',
    inventory: 0,
    low_stock_threshold: 3,
    active: false,
    featured: false,
    bestseller: false,
    seo_title: '',
    seo_description: '',
    instagram_source_url: null,
    customization_enabled: false,
    customization_label: '',
    created_at: now,
    updated_at: now,
    images: [],
    variants: [],
  };
}

export default function ProductEditor() {
  const { id } = useParams();
  const isNew = !id || id === 'new';
  const navigate = useNavigate();
  const { categories, refreshProducts } = useStore();
  const { toast } = useToast();

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [priceInput, setPriceInput] = useState('');
  const [compareInput, setCompareInput] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [pickerOpen, setPickerOpen] = useState(false);
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const requestRef = useRef(0);

  useEffect(() => {
    if (isNew) {
      setProduct(blankProduct(categories[0]?.id ?? ''));
      setPriceInput('');
      setCompareInput('');
      setLoading(false);
      return;
    }
    let mounted = true;
    const request = ++requestRef.current;
    setLoading(true);
    api
      .getProductById(id as string)
      .then((result) => {
        if (!mounted || request !== requestRef.current) return;
        if (!result) {
          toast('That product could not be found.', 'error');
          navigate('/admin/products', { replace: true });
          return;
        }
        setProduct(result);
        setPriceInput(result.price === null ? '' : String(result.price));
        setCompareInput(result.compare_at_price === null ? '' : String(result.compare_at_price));
      })
      .catch((error) => {
        if (mounted) toast(error instanceof Error ? error.message : 'Could not load the product.', 'error');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [id, isNew, navigate, toast, categories]);

  const update = <K extends keyof Product>(key: K, value: Product[K]) => {
    setProduct((current) => (current ? { ...current, [key]: value } : current));
    setErrors((current) => ({ ...current, [key]: '' }));
  };

  const setPrice = (value: string) => {
    setPriceInput(value);
    update('price', value.trim() === '' ? null : Number(value));
  };

  const setCompare = (value: string) => {
    setCompareInput(value);
    update('compare_at_price', value.trim() === '' ? null : Number(value));
  };

  const addImage = (url: string) => {
    if (!product) return;
    if (product.images.some((image) => image.url === url)) {
      toast('That image is already in this product.', 'info');
      return;
    }
    const image: ProductImage = {
      id: uniqueId('img'),
      product_id: product.id,
      url,
      alt_text: product.name,
      display_order: product.images.length,
    };
    update('images', [...product.images, image]);
  };

  const moveImage = (index: number, direction: -1 | 1) => {
    if (!product) return;
    const next = [...product.images];
    const target = index + direction;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    update('images', next.map((image, order) => ({ ...image, display_order: order })));
  };

  const removeImage = (imageId: string) => {
    if (!product) return;
    update('images', product.images.filter((image) => image.id !== imageId));
  };

  const setImageAlt = (imageId: string, alt: string) => {
    if (!product) return;
    update(
      'images',
      product.images.map((image) => (image.id === imageId ? { ...image, alt_text: alt } : image))
    );
  };

  const addVariant = () => {
    if (!product) return;
    const variant: ProductVariant = {
      id: uniqueId('var'),
      product_id: product.id,
      name: 'Colour',
      value: '',
      price_delta: 0,
      stock: product.inventory,
      sku: '',
    };
    update('variants', [...product.variants, variant]);
  };

  const setVariant = (variantId: string, patch: Partial<ProductVariant>) => {
    if (!product) return;
    update(
      'variants',
      product.variants.map((variant) =>
        variant.id === variantId ? { ...variant, ...patch } : variant
      )
    );
  };

  const removeVariant = (variantId: string) => {
    if (!product) return;
    update('variants', product.variants.filter((variant) => variant.id !== variantId));
  };

  const validate = (): boolean => {
    if (!product) return false;
    const next: Record<string, string> = {};
    if (product.name.trim().length < 2) next.name = 'Give the product a name.';
    if (!product.category_id) next.category_id = 'Choose a collection.';
    if (product.price !== null && (!Number.isFinite(product.price) || product.price < 0)) {
      next.price = 'Enter a valid price or leave it empty.';
    }
    if (product.compare_at_price !== null && (!Number.isFinite(product.compare_at_price) || product.compare_at_price < 0)) {
      next.compare_at_price = 'Enter a valid compare-at price or leave it empty.';
    }
    if (product.inventory < 0 || !Number.isFinite(product.inventory)) {
      next.inventory = 'Stock must be zero or more.';
    }
    if (product.active && product.price === null) next.price = 'A live product needs a confirmed price.';
    if (product.active && product.images.length === 0) next.images = 'A live product needs at least one image.';
    if (product.active && product.inventory <= 0) next.inventory = 'A live product needs stock greater than zero.';
    if (product.customization_enabled && !product.customization_label.trim()) {
      next.customization_label = 'Add a short label so customers know what to share.';
    }
    setErrors(next);
    if (next.images) {
      document.getElementById('product-images')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    return Object.keys(next).length === 0;
  };

  const save = async () => {
    if (!product) return;
    if (!validate()) {
      toast('Please fix the highlighted fields.', 'error');
      return;
    }
    setSaving(true);
    try {
      const slug = slugify(product.slug || product.name);
      const saved = await api.saveProduct({
        ...product,
        slug,
        name: product.name.trim(),
        sku: product.sku.trim(),
        seo_title: product.seo_title.trim() || product.name.trim(),
        seo_description: product.seo_description.trim() || product.description.slice(0, 160),
      });
      await refreshProducts();
      toast(saved.active ? `${saved.name} is live` : `${saved.name} saved as a draft`);
      navigate('/admin/products', { replace: true });
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not save the product.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const publishChecklist = useMemo(() => {
    if (!product) return [];
    return [
      { label: 'Product name', done: product.name.trim().length > 1 },
      { label: 'Collection', done: Boolean(product.category_id) },
      { label: 'At least one image', done: product.images.length > 0 },
      { label: 'Confirmed price', done: product.price !== null },
      { label: 'Stock available', done: product.inventory > 0 },
    ];
  }, [product]);

  if (loading || !product) {
    return (
      <div className="admin-page">
        <AdminPageHeader title="Loading product…" />
        <div className="admin-card admin-card-pad">
          <Skeleton className="skeleton-line" />
          <Skeleton className="skeleton-line" />
          <Skeleton className="skeleton-line short" />
        </div>
      </div>
    );
  }

  const readyToPublish = publishChecklist.every((item) => item.done);

  return (
    <div className="admin-page product-editor">
      <AdminPageHeader
        title={isNew ? 'New product' : product.name || 'Untitled product'}
        description={isNew ? 'Create a piece. It stays in draft until you publish it with a photo and price.' : 'Everything about this piece, including how it appears in the shop.'}
        actions={
          <>
            <Link to="/admin/products" className="btn btn-secondary btn-sm">
              <ArrowLeft size={15} /> Back
            </Link>
            <Button onClick={() => void save()} loading={saving} size="sm">
              <Save size={15} /> Save product
            </Button>
          </>
        }
      />

      <div className="editor-grid">
        <div className="editor-main">
          <section className="admin-card admin-card-pad">
            <h2 className="admin-section-title">The basics</h2>
            <div className="form-row">
              <Field label="Product name" htmlFor="p-name" error={errors.name} required>
                <Input
                  id="p-name"
                  value={product.name}
                  onChange={(event) => {
                    const name = event.target.value;
                    setProduct((current) =>
                      current
                        ? {
                            ...current,
                            name,
                            slug: slugTouched ? current.slug : slugify(name),
                          }
                        : current
                    );
                    setErrors((current) => ({ ...current, name: '' }));
                  }}
                  placeholder="Forever Flower Single Stem"
                />
              </Field>
              <Field
                label="URL slug"
                htmlFor="p-slug"
                hint="Lowercase words, separated by hyphens."
              >
                <Input
                  id="p-slug"
                  value={product.slug}
                  onChange={(event) => {
                    setSlugTouched(true);
                    update('slug', slugify(event.target.value));
                  }}
                  placeholder="forever-flower-single-stem"
                />
              </Field>
            </div>
            <Field
              label="Description"
              htmlFor="p-description"
              hint="Describe the piece honestly. Avoid claims about delivery times you cannot keep."
            >
              <Textarea
                id="p-description"
                rows={5}
                value={product.description}
                onChange={(event) => update('description', event.target.value)}
                placeholder="What it is, how it is made, and anything a buyer should know."
              />
            </Field>
            <div className="form-row">
              <Field label="Collection" htmlFor="p-category" error={errors.category_id} required>
                <Select
                  id="p-category"
                  value={product.category_id}
                  onChange={(event) => update('category_id', event.target.value)}
                >
                  <option value="">Choose a collection</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>{category.title}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Instagram source" htmlFor="p-instagram" hint="Optional link to the original post. Images are not hotlinked.">
                <Input
                  id="p-instagram"
                  value={product.instagram_source_url ?? ''}
                  onChange={(event) => update('instagram_source_url', event.target.value.trim() || null)}
                  placeholder="https://www.instagram.com/p/…"
                />
              </Field>
            </div>
          </section>

          <section className="admin-card admin-card-pad" id="product-images">
            <div className="admin-section-head">
              <div>
                <h2 className="admin-section-title">Images</h2>
                <p className="admin-section-lede">
                  First image is the cover. Drag order with the arrows. Add meaningful alt text for every image.
                </p>
              </div>
              <Button type="button" variant="secondary" size="sm" onClick={() => setPickerOpen(true)}>
                <Images size={15} /> Add image
              </Button>
            </div>
            {errors.images && <p className="field-error" role="alert">{errors.images}</p>}

            {product.images.length === 0 ? (
              <button type="button" className="image-drop" onClick={() => setPickerOpen(true)}>
                <Images size={22} />
                <strong>No images yet</strong>
                <span>A live product needs at least one photo. Add one from the media library.</span>
              </button>
            ) : (
              <div className="editor-images">
                {product.images.map((image, index) => (
                  <div key={image.id} className="editor-image-row">
                    <span className="editor-image-index">{index + 1}</span>
                    <span className="editor-image-thumb">
                      <img src={image.url} alt={image.alt_text || product.name} />
                    </span>
                    <div className="editor-image-fields">
                      <Input
                        value={image.alt_text}
                        onChange={(event) => setImageAlt(image.id, event.target.value)}
                        placeholder="Alt text — describe the photo"
                        aria-label={`Alt text for image ${index + 1}`}
                      />
                      <small>{index === 0 ? 'Cover image · shown first in the shop' : `Position ${index + 1}`}</small>
                    </div>
                    <div className="editor-image-actions">
                      <button type="button" className="icon-btn" onClick={() => moveImage(index, -1)} disabled={index === 0} aria-label="Move image up">
                        <ArrowUp size={15} />
                      </button>
                      <button type="button" className="icon-btn" onClick={() => moveImage(index, 1)} disabled={index === product.images.length - 1} aria-label="Move image down">
                        <ArrowDown size={15} />
                      </button>
                      <button type="button" className="icon-btn icon-btn-danger" onClick={() => removeImage(image.id)} aria-label="Remove image">
                        <X size={15} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="admin-card admin-card-pad">
            <div className="admin-section-head">
              <div>
                <h2 className="admin-section-title">Variants</h2>
                <p className="admin-section-lede">
                  Optional. Use variants for colours or sizes. Leave stock empty for “same as product stock”.
                </p>
              </div>
              <Button type="button" variant="secondary" size="sm" onClick={addVariant}>
                <Plus size={15} /> Add variant
              </Button>
            </div>

            {product.variants.length === 0 ? (
              <p className="admin-empty-inline">No variants. The product is sold as a single option.</p>
            ) : (
              <div className="variant-editor">
                <div className="variant-editor-head">
                  <span>Option</span>
                  <span>Value</span>
                  <span>Price delta (₹)</span>
                  <span>Stock</span>
                  <span>SKU</span>
                  <span />
                </div>
                {product.variants.map((variant) => (
                  <div key={variant.id} className="variant-editor-row">
                    <Input
                      value={variant.name}
                      onChange={(event) => setVariant(variant.id, { name: event.target.value })}
                      aria-label="Variant option name"
                      placeholder="Colour"
                    />
                    <Input
                      value={variant.value}
                      onChange={(event) => setVariant(variant.id, { value: event.target.value })}
                      aria-label="Variant value"
                      placeholder="Blush pink"
                    />
                    <Input
                      type="number"
                      value={variant.price_delta}
                      onChange={(event) => setVariant(variant.id, { price_delta: Number(event.target.value) || 0 })}
                      aria-label="Variant price delta"
                    />
                    <Input
                      type="number"
                      min={0}
                      value={variant.stock ?? ''}
                      onChange={(event) =>
                        setVariant(variant.id, {
                          stock: event.target.value === '' ? null : Math.max(0, Number(event.target.value)),
                        })
                      }
                      aria-label="Variant stock"
                      placeholder="Same"
                    />
                    <Input
                      value={variant.sku}
                      onChange={(event) => setVariant(variant.id, { sku: event.target.value })}
                      aria-label="Variant SKU"
                      placeholder="Optional"
                    />
                    <button type="button" className="icon-btn icon-btn-danger" onClick={() => removeVariant(variant.id)} aria-label="Remove variant">
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="admin-card admin-card-pad">
            <h2 className="admin-section-title">SEO</h2>
            <Field label="SEO title" htmlFor="p-seo-title" hint="Falls back to the product name.">
              <Input
                id="p-seo-title"
                value={product.seo_title}
                onChange={(event) => update('seo_title', event.target.value)}
                placeholder={product.name || 'Product name'}
              />
            </Field>
            <Field label="SEO description" htmlFor="p-seo-desc" hint="Around 150–160 characters works best.">
              <Textarea
                id="p-seo-desc"
                rows={3}
                value={product.seo_description}
                onChange={(event) => update('seo_description', event.target.value.slice(0, 180))}
                placeholder={product.description.slice(0, 160)}
              />
            </Field>
            <p className="admin-counter">{product.seo_description.length}/180 characters</p>
          </section>
        </div>

        <aside className="editor-side">
          <section className="admin-card admin-card-pad">
            <h2 className="admin-section-title">Publishing</h2>
            <Toggle
              checked={product.active}
              onChange={(checked) => update('active', checked)}
              label="Live in the shop"
              description="Only publish when the photo and price are confirmed."
            />
            <div className="publish-checklist">
              {publishChecklist.map((item) => (
                <span key={item.label} className={item.done ? 'is-done' : ''}>
                  {item.done ? <CircleCheck size={15} /> : <CircleAlert size={15} />}
                  {item.label}
                </span>
              ))}
            </div>
            {!readyToPublish && product.active && (
              <p className="admin-inline-warning">
                This product cannot go live until every check passes. Saving will show what is missing.
              </p>
            )}
            <div className="editor-save-row">
              <Button onClick={() => void save()} loading={saving} className="btn-block">
                <Save size={16} /> Save product
              </Button>
            </div>
          </section>

          <section className="admin-card admin-card-pad">
            <h2 className="admin-section-title">Pricing &amp; stock</h2>
            <Field
              label="Price (₹)"
              htmlFor="p-price"
              error={errors.price}
              hint="Leave empty if the price is not confirmed yet. The product cannot be published without it."
            >
              <Input
                id="p-price"
                type="number"
                inputMode="numeric"
                min={0}
                value={priceInput}
                onChange={(event) => setPrice(event.target.value)}
                placeholder="Not confirmed"
              />
            </Field>
            <Field label="Compare-at price (₹)" htmlFor="p-compare" error={errors.compare_at_price} hint="Optional. Only use if the higher price was genuinely offered.">
              <Input
                id="p-compare"
                type="number"
                inputMode="numeric"
                min={0}
                value={compareInput}
                onChange={(event) => setCompare(event.target.value)}
                placeholder="Optional"
              />
            </Field>
            <Field label="SKU" htmlFor="p-sku">
              <Input id="p-sku" value={product.sku} onChange={(event) => update('sku', event.target.value)} placeholder="Optional" />
            </Field>
            <div className="form-row">
              <Field label="Stock" htmlFor="p-inventory" error={errors.inventory} required>
                <Input
                  id="p-inventory"
                  type="number"
                  min={0}
                  value={product.inventory}
                  onChange={(event) => update('inventory', Math.max(0, Number(event.target.value) || 0))}
                />
              </Field>
              <Field label="Low-stock alert at" htmlFor="p-low">
                <Input
                  id="p-low"
                  type="number"
                  min={0}
                  value={product.low_stock_threshold}
                  onChange={(event) => update('low_stock_threshold', Math.max(0, Number(event.target.value) || 0))}
                />
              </Field>
            </div>
            {product.price !== null && <p className="admin-price-preview">Storefront price: <strong>{formatINR(product.price)}</strong></p>}
          </section>

          <section className="admin-card admin-card-pad">
            <h2 className="admin-section-title">Merchandising</h2>
            <Toggle checked={product.featured} onChange={(checked) => update('featured', checked)} label="Feature this product" description="May appear in homepage picks and galleries." />
            <Toggle checked={product.bestseller} onChange={(checked) => update('bestseller', checked)} label="Mark as bestseller" description="Only if it genuinely is one of your most requested pieces." />
            <Toggle
              checked={product.customization_enabled}
              onChange={(checked) => update('customization_enabled', checked)}
              label="Allow customisation notes"
              description="Customers can add colours, names or an occasion before adding to cart."
            />
            {product.customization_enabled && (
              <Field label="Customisation prompt" htmlFor="p-custom-label" error={errors.customization_label}>
                <Input
                  id="p-custom-label"
                  value={product.customization_label}
                  onChange={(event) => update('customization_label', event.target.value)}
                  placeholder="Tell us your colours, flowers and gifting note"
                />
              </Field>
            )}
          </section>
        </aside>
      </div>

      <MediaLibrary open={pickerOpen} onClose={() => setPickerOpen(false)} onSelect={addImage} />
    </div>
  );
}
