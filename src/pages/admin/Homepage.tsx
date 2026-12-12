import { useEffect, useState } from 'react';
import { ArrowUpRight, Eye, Plus, Save, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '../../lib/api';
import { useStore } from '../../lib/store';
import { useToast } from '../../lib/toast';
import type { HomepageContent, InstagramItem, PromoBanner } from '../../lib/types';
import { uniqueId } from '../../lib/utils';
import { AdminPageHeader, ImageField } from '../../components/admin/MediaPicker';
import { Button, Field, Input, Select, Skeleton, Textarea, Toggle } from '../../components/ui';

const clone = <T,>(value: T): T => structuredClone(value);

export default function AdminHomepage() {
  const { homepage, categories, products, refreshContent } = useStore();
  const { toast } = useToast();
  const [draft, setDraft] = useState<HomepageContent | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (homepage) setDraft(clone(homepage));
  }, [homepage]);

  if (!draft) {
    return (
      <div className="admin-page">
        <AdminPageHeader title="Homepage" description="Loading page content…" />
        <div className="admin-card admin-card-pad">
          <Skeleton className="skeleton-line" />
          <Skeleton className="skeleton-line" />
          <Skeleton className="skeleton-line short" />
        </div>
      </div>
    );
  }

  const update = <K extends keyof HomepageContent>(key: K, value: HomepageContent[K]) => {
    setDraft((current) => (current ? { ...current, [key]: value } : current));
  };

  const updateHero = (patch: Partial<HomepageContent['hero']>) =>
    update('hero', { ...draft.hero, ...patch });

  const updateStory = (patch: Partial<HomepageContent['story']>) =>
    update('story', { ...draft.story, ...patch });

  const updateInstagram = (patch: Partial<HomepageContent['instagram']>) =>
    update('instagram', { ...draft.instagram, ...patch });

  const updateFooter = (patch: Partial<HomepageContent['footer']>) =>
    update('footer', { ...draft.footer, ...patch });

  const updateBanner = (id: string, patch: Partial<PromoBanner>) =>
    update(
      'promo_banners',
      draft.promo_banners.map((banner) => (banner.id === id ? { ...banner, ...patch } : banner))
    );

  const updateInstagramItem = (id: string, patch: Partial<InstagramItem>) =>
    updateInstagram({
      items: draft.instagram.items.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    });

  const toggleSlug = (slug: string) => {
    const current = draft.featured_collection_slugs;
    update(
      'featured_collection_slugs',
      current.includes(slug) ? current.filter((item) => item !== slug) : [...current, slug]
    );
  };

  const toggleProduct = (id: string) => {
    const current = draft.featured_product_ids;
    update(
      'featured_product_ids',
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id]
    );
  };

  const addBanner = () => {
    update('promo_banners', [
      ...draft.promo_banners,
      {
        id: uniqueId('promo'),
        title: '',
        subtitle: '',
        cta_label: 'Explore',
        cta_href: '/shop',
        image_url: null,
        tone: 'cream',
      },
    ]);
  };

  const addInstagramItem = () => {
    updateInstagram({
      items: [
        ...draft.instagram.items,
        { id: uniqueId('ig'), caption: '', url: '', image_url: null },
      ],
    });
  };

  const save = async () => {
    setSaving(true);
    setError('');
    try {
      await api.updateHomepage(draft);
      await refreshContent();
      toast('Homepage saved');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the homepage.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="admin-page">
      <AdminPageHeader
        title="Homepage"
        description="Edit the words and imagery customers see first. Keep every claim honest and specific to what the studio really offers."
        actions={
          <>
            <Link to="/" target="_blank" className="btn btn-secondary btn-sm">
              <Eye size={15} /> Preview
            </Link>
            <Button size="sm" loading={saving} onClick={() => void save()}>
              <Save size={15} /> Save homepage
            </Button>
          </>
        }
      />

      {error && <p className="form-error" role="alert">{error}</p>}

      <div className="admin-form-stack">
        <section className="admin-card admin-card-pad">
          <h2 className="admin-section-title">Announcement bar</h2>
          <Toggle
            checked={draft.announcement.enabled}
            onChange={(checked) => update('announcement', { ...draft.announcement, enabled: checked })}
            label="Show the scrolling announcement"
            description="Short, true messages only. One per line."
          />
          <Field label="Messages" htmlFor="home-announcement" hint="One message per line. These scroll across the top of the store.">
            <Textarea
              id="home-announcement"
              rows={4}
              value={draft.announcement.messages.join('\n')}
              onChange={(event) =>
                update('announcement', {
                  ...draft.announcement,
                  messages: event.target.value.split('\n'),
                })
              }
            />
          </Field>
        </section>

        <section className="admin-card admin-card-pad">
          <h2 className="admin-section-title">Hero</h2>
          <p className="admin-section-lede">
            These fields sit over the immersive 3D bloom studio on desktop. Customers can drag sideways,
            shift-scroll or use the arrow controls to browse the featured pieces behind them.
          </p>
          <div className="form-row">
            <Field label="Eyebrow" htmlFor="hero-eyebrow">
              <Input id="hero-eyebrow" value={draft.hero.eyebrow} onChange={(event) => updateHero({ eyebrow: event.target.value })} />
            </Field>
            <Field label="Badge" htmlFor="hero-badge">
              <Input id="hero-badge" value={draft.hero.badge} onChange={(event) => updateHero({ badge: event.target.value })} />
            </Field>
          </div>
          <Field label="Headline" htmlFor="hero-title" hint="The first line customers read. The design animates each word and renders it in uppercase over the studio.">
            <Input id="hero-title" value={draft.hero.title} onChange={(event) => updateHero({ title: event.target.value })} />
          </Field>
          <Field label="Subheadline" htmlFor="hero-subtitle">
            <Input id="hero-subtitle" value={draft.hero.subtitle} onChange={(event) => updateHero({ subtitle: event.target.value })} />
          </Field>
          <div className="form-row">
            <Field label="Primary button label" htmlFor="hero-primary-label">
              <Input id="hero-primary-label" value={draft.hero.primary_cta_label} onChange={(event) => updateHero({ primary_cta_label: event.target.value })} />
            </Field>
            <Field label="Primary button link" htmlFor="hero-primary-href">
              <Input id="hero-primary-href" value={draft.hero.primary_cta_href} onChange={(event) => updateHero({ primary_cta_href: event.target.value })} placeholder="/collections/flowers" />
            </Field>
          </div>
          <div className="form-row">
            <Field label="Secondary button label" htmlFor="hero-secondary-label">
              <Input id="hero-secondary-label" value={draft.hero.secondary_cta_label} onChange={(event) => updateHero({ secondary_cta_label: event.target.value })} />
            </Field>
            <Field label="Secondary button link" htmlFor="hero-secondary-href">
              <Input id="hero-secondary-href" value={draft.hero.secondary_cta_href} onChange={(event) => updateHero({ secondary_cta_href: event.target.value })} placeholder="/shop" />
            </Field>
          </div>
          <ImageField
            value={draft.hero.image_url}
            onChange={(url) => updateHero({ image_url: url })}
            label="Hero image"
            hint="Optional. Used as the static backdrop on small screens, in reduced motion, or when WebGL is unavailable. The 3D studio uses featured product and collection images instead."
          />
        </section>

        <section className="admin-card admin-card-pad">
          <h2 className="admin-section-title">Featured collections</h2>
          <p className="admin-section-lede">Choose the collections shown in the homepage grid, in this order.</p>
          <div className="check-grid">
            {categories.map((category) => (
              <label key={category.id} className="check-card">
                <input
                  type="checkbox"
                  checked={draft.featured_collection_slugs.includes(category.slug)}
                  onChange={() => toggleSlug(category.slug)}
                />
                <span>
                  <strong>{category.title}</strong>
                  <small>/{category.slug}</small>
                </span>
              </label>
            ))}
          </div>
        </section>

        <section className="admin-card admin-card-pad">
          <h2 className="admin-section-title">Featured products</h2>
          <p className="admin-section-lede">
            Optional. Pick pieces to surface first in the homepage favourites. Only live products should be selected.
          </p>
          {products.length === 0 ? (
            <p className="admin-empty-inline">No products yet. Add and publish one first.</p>
          ) : (
            <div className="check-grid check-grid-products">
              {products.map((product) => (
                <label key={product.id} className="check-card">
                  <input
                    type="checkbox"
                    checked={draft.featured_product_ids.includes(product.id)}
                    onChange={() => toggleProduct(product.id)}
                  />
                  <span>
                    <strong>{product.name}</strong>
                    <small>{product.active ? 'Live' : 'Draft'}</small>
                  </span>
                </label>
              ))}
            </div>
          )}
        </section>

        <section className="admin-card admin-card-pad">
          <h2 className="admin-section-title">Studio story</h2>
          <Field label="Title" htmlFor="story-title">
            <Input id="story-title" value={draft.story.title} onChange={(event) => updateStory({ title: event.target.value })} />
          </Field>
          <Field label="Body" htmlFor="story-body">
            <Textarea id="story-body" rows={5} value={draft.story.body} onChange={(event) => updateStory({ body: event.target.value })} />
          </Field>
          <ImageField value={draft.story.image_url} onChange={(url) => updateStory({ image_url: url })} label="Story image" />
        </section>

        <section className="admin-card admin-card-pad">
          <div className="admin-section-head">
            <div>
              <h2 className="admin-section-title">Promo banners</h2>
              <p className="admin-section-lede">Two calm banners. No fake discounts or countdowns.</p>
            </div>
            <Button variant="secondary" size="sm" onClick={addBanner}>
              <Plus size={15} /> Add banner
            </Button>
          </div>
          <div className="admin-form-stack">
            {draft.promo_banners.map((banner, index) => (
              <div key={banner.id} className="sub-editor">
                <div className="sub-editor-head">
                  <strong>Banner {index + 1}</strong>
                  <button
                    type="button"
                    className="icon-btn icon-btn-danger"
                    onClick={() => update('promo_banners', draft.promo_banners.filter((item) => item.id !== banner.id))}
                    aria-label="Remove banner"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
                <div className="form-row">
                  <Field label="Title" htmlFor={`banner-title-${banner.id}`}>
                    <Input id={`banner-title-${banner.id}`} value={banner.title} onChange={(event) => updateBanner(banner.id, { title: event.target.value })} />
                  </Field>
                  <Field label="Tone" htmlFor={`banner-tone-${banner.id}`}>
                    <Select
                      id={`banner-tone-${banner.id}`}
                      value={banner.tone}
                      onChange={(event) => updateBanner(banner.id, { tone: event.target.value as PromoBanner['tone'] })}
                    >
                      <option value="pink">Pink</option>
                      <option value="blue">Blue</option>
                      <option value="cream">Cream</option>
                    </Select>
                  </Field>
                </div>
                <Field label="Subtitle" htmlFor={`banner-sub-${banner.id}`}>
                  <Textarea id={`banner-sub-${banner.id}`} rows={2} value={banner.subtitle} onChange={(event) => updateBanner(banner.id, { subtitle: event.target.value })} />
                </Field>
                <div className="form-row">
                  <Field label="Button label" htmlFor={`banner-label-${banner.id}`}>
                    <Input id={`banner-label-${banner.id}`} value={banner.cta_label} onChange={(event) => updateBanner(banner.id, { cta_label: event.target.value })} />
                  </Field>
                  <Field label="Button link" htmlFor={`banner-href-${banner.id}`}>
                    <Input id={`banner-href-${banner.id}`} value={banner.cta_href} onChange={(event) => updateBanner(banner.id, { cta_href: event.target.value })} />
                  </Field>
                </div>
                <ImageField value={banner.image_url} onChange={(url) => updateBanner(banner.id, { image_url: url })} label="Banner image" />
              </div>
            ))}
          </div>
        </section>

        <section className="admin-card admin-card-pad">
          <h2 className="admin-section-title">Instagram section</h2>
          <Field label="Title" htmlFor="ig-title">
            <Input id="ig-title" value={draft.instagram.title} onChange={(event) => updateInstagram({ title: event.target.value })} />
          </Field>
          <Field label="Subtitle" htmlFor="ig-subtitle">
            <Input id="ig-subtitle" value={draft.instagram.subtitle} onChange={(event) => updateInstagram({ subtitle: event.target.value })} />
          </Field>
          <div className="admin-form-stack">
            {draft.instagram.items.map((item, index) => (
              <div key={item.id} className="sub-editor">
                <div className="sub-editor-head">
                  <strong>Post {index + 1}</strong>
                  <button
                    type="button"
                    className="icon-btn icon-btn-danger"
                    onClick={() => updateInstagram({ items: draft.instagram.items.filter((entry) => entry.id !== item.id) })}
                    aria-label="Remove Instagram post"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
                <div className="form-row">
                  <Field label="Caption" htmlFor={`ig-caption-${item.id}`}>
                    <Input id={`ig-caption-${item.id}`} value={item.caption} onChange={(event) => updateInstagramItem(item.id, { caption: event.target.value })} />
                  </Field>
                  <Field label="Post URL" htmlFor={`ig-url-${item.id}`}>
                    <Input id={`ig-url-${item.id}`} value={item.url} onChange={(event) => updateInstagramItem(item.id, { url: event.target.value })} placeholder="https://www.instagram.com/p/…" />
                  </Field>
                </div>
                <ImageField
                  value={item.image_url}
                  onChange={(url) => updateInstagramItem(item.id, { image_url: url })}
                  label="Optional image"
                  hint="Only use images the studio owns or has permission to use. Never hotlink Instagram."
                />
              </div>
            ))}
          </div>
          <Button variant="secondary" size="sm" onClick={addInstagramItem} className="mt-2">
            <Plus size={15} /> Add Instagram post
          </Button>
          <a
            href="https://www.instagram.com/fuzzyblooms.21/"
            target="_blank"
            rel="noreferrer noopener"
            className="admin-link-inline"
          >
            Open the studio Instagram <ArrowUpRight size={13} />
          </a>
        </section>

        <section className="admin-card admin-card-pad">
          <h2 className="admin-section-title">Footer</h2>
          <Field label="Footer note" htmlFor="footer-note">
            <Input id="footer-note" value={draft.footer.note} onChange={(event) => updateFooter({ note: event.target.value })} />
          </Field>
          <Field label="Signature" htmlFor="footer-signature">
            <Input id="footer-signature" value={draft.footer.signature} onChange={(event) => updateFooter({ signature: event.target.value })} />
          </Field>
        </section>
      </div>

      <div className="admin-save-bar">
        <span>Unsaved changes stay on this screen until you save.</span>
        <Button loading={saving} onClick={() => void save()}>
          <Save size={16} /> Save homepage
        </Button>
      </div>
    </div>
  );
}
