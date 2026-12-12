import { useEffect, useState } from 'react';
import { ArrowUpRight, FolderTree, Pencil, Plus, Trash2 } from 'lucide-react';
import { api } from '../../lib/api';
import { useStore } from '../../lib/store';
import { useToast } from '../../lib/toast';
import type { Category } from '../../lib/types';
import { slugify, uniqueId } from '../../lib/utils';
import { AdminPageHeader, ImageField } from '../../components/admin/MediaPicker';
import { BloomArt } from '../../components/product/BloomArt';
import { Button, EmptyState, Field, Input, Modal, Textarea, Toggle } from '../../components/ui';

function blankCategory(order: number): Category {
  const now = new Date().toISOString();
  return {
    id: uniqueId('cat'),
    slug: '',
    title: '',
    description: '',
    banner_image_url: null,
    featured: true,
    display_order: order,
    created_at: now,
    updated_at: now,
  };
}

export default function AdminCategories() {
  const { categories, products, refreshContent, refreshProducts } = useStore();
  const { toast } = useToast();
  const [editing, setEditing] = useState<Category | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);

  useEffect(() => {
    if (editing) setSlugTouched(editing.slug.length > 0);
  }, [editing]);

  const openNew = () => {
    setError('');
    setEditing(blankCategory(categories.length + 1));
  };

  const save = async () => {
    if (!editing) return;
    if (editing.title.trim().length < 2) {
      setError('Give the collection a title.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await api.saveCategory({
        ...editing,
        title: editing.title.trim(),
        slug: slugify(editing.slug || editing.title),
        description: editing.description.trim(),
      });
      await Promise.all([refreshContent(), refreshProducts()]);
      toast('Collection saved');
      setEditing(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the collection.');
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.deleteCategory(deleteTarget.id);
      await Promise.all([refreshContent(), refreshProducts()]);
      toast('Collection deleted');
      setDeleteTarget(null);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Could not delete the collection.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="admin-page">
      <AdminPageHeader
        title="Collections"
        description="Collections group the catalogue in the shop and on the homepage. Keep titles and descriptions honest and useful."
        actions={
          <Button size="sm" onClick={openNew}>
            <Plus size={15} /> Add collection
          </Button>
        }
      />

      {categories.length === 0 ? (
        <EmptyState
          icon={<FolderTree size={26} />}
          title="No collections yet"
          description="Create a collection before adding products so every piece has a home."
          action={<Button onClick={openNew}>Add collection</Button>}
        />
      ) : (
        <div className="category-admin-grid">
          {[...categories]
            .sort((a, b) => a.display_order - b.display_order)
            .map((category) => {
              const count = products.filter((product) => product.category_id === category.id).length;
              return (
                <article key={category.id} className="category-admin-card">
                  <div className="category-admin-art">
                    {category.banner_image_url ? (
                      <img src={category.banner_image_url} alt="" />
                    ) : (
                      <BloomArt seed={`collection-${category.slug}`} category={category.slug} />
                    )}
                    <span className="category-admin-count">{count} {count === 1 ? 'piece' : 'pieces'}</span>
                  </div>
                  <div className="category-admin-body">
                    <div className="category-admin-order">Order {category.display_order}</div>
                    <h2>{category.title}</h2>
                    <p>{category.description || 'No description yet.'}</p>
                    <code>/{category.slug}</code>
                    <div className="category-admin-actions">
                      <Button variant="secondary" size="sm" onClick={() => { setError(''); setEditing({ ...category }); }}>
                        <Pencil size={14} /> Edit
                      </Button>
                      <a href={`/collections/${category.slug}`} target="_blank" rel="noreferrer noopener" className="btn btn-ghost btn-sm">
                        View <ArrowUpRight size={14} />
                      </a>
                      <button
                        type="button"
                        className="icon-btn icon-btn-danger"
                        onClick={() => setDeleteTarget(category)}
                        aria-label={`Delete ${category.title}`}
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
        </div>
      )}

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={categories.some((category) => category.id === editing?.id) ? 'Edit collection' : 'New collection'}
        description="This appears in navigation, the shop filters and the homepage collection cards."
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button>
            <Button onClick={() => void save()} loading={saving}>Save collection</Button>
          </>
        }
      >
        {editing && (
          <div className="admin-form-stack">
            <div className="form-row">
              <Field label="Title" htmlFor="cat-title" required>
                <Input
                  id="cat-title"
                  value={editing.title}
                  onChange={(event) => {
                    const title = event.target.value;
                    setEditing((current) =>
                      current
                        ? { ...current, title, slug: slugTouched ? current.slug : slugify(title) }
                        : current
                    );
                  }}
                  placeholder="Forever Flowers"
                />
              </Field>
              <Field label="URL slug" htmlFor="cat-slug" hint="Changing this breaks old links.">
                <Input
                  id="cat-slug"
                  value={editing.slug}
                  onChange={(event) => {
                    setSlugTouched(true);
                    setEditing({ ...editing, slug: slugify(event.target.value) });
                  }}
                  placeholder="flowers"
                />
              </Field>
            </div>
            <Field label="Description" htmlFor="cat-desc">
              <Textarea
                id="cat-desc"
                rows={3}
                value={editing.description}
                onChange={(event) => setEditing({ ...editing, description: event.target.value })}
                placeholder="A short, honest description of what belongs here."
              />
            </Field>
            <div className="form-row">
              <Field label="Display order" htmlFor="cat-order" hint="Lower numbers appear first.">
                <Input
                  id="cat-order"
                  type="number"
                  min={0}
                  value={editing.display_order}
                  onChange={(event) => setEditing({ ...editing, display_order: Number(event.target.value) || 0 })}
                />
              </Field>
              <div className="field">
                <span className="field-label">Homepage</span>
                <Toggle
                  checked={editing.featured}
                  onChange={(checked) => setEditing({ ...editing, featured: checked })}
                  label="Suggest on homepage"
                  description="Used when no featured collections are chosen."
                />
              </div>
            </div>
            <ImageField
              value={editing.banner_image_url}
              onChange={(url) => setEditing({ ...editing, banner_image_url: url })}
              label="Banner image"
              hint="Optional. Without one, the shop shows a hand-drawn art preview."
            />
            {error && <p className="form-error" role="alert">{error}</p>}
          </div>
        )}
      </Modal>

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete this collection?"
        description="Collections with products cannot be deleted. Move those products to another collection first."
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeleteTarget(null)}>Cancel</Button>
            <Button variant="danger" loading={deleting} onClick={() => void remove()}>
              <Trash2 size={15} /> Delete collection
            </Button>
          </>
        }
      >
        {deleteTarget && (
          <p className="confirm-copy">
            <strong>{deleteTarget.title}</strong> contains{' '}
            {products.filter((product) => product.category_id === deleteTarget.id).length} products.
          </p>
        )}
      </Modal>
    </div>
  );
}
