import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Flower2,
  Gift,
  Heart,
  HelpCircle,
  Package,
  Sparkles,
} from 'lucide-react';
import { useStore } from '../../lib/store';
import { isLocalMode, api } from '../../lib/api';
import { BloomArt } from '../product/BloomArt';
import { ProductGrid } from '../product/ProductGrid';
import { Button, EmptyState, Field, Input, Select, Textarea } from '../ui';
import { faqItems } from '../../data/faq';
import { useToast } from '../../lib/toast';
import { isValidEmail, isValidIndianPhone } from '../../lib/utils';

export function ValueMarquee() {
  const values = [
    'Handmade petal by petal',
    'Flowers that never wilt',
    'Pan-India shipping',
    'Custom orders welcome',
    'Little things, big feelings',
  ];
  return (
    <div className="value-marquee" aria-hidden="true">
      <div className="value-track">
        {[...values, ...values, ...values].map((value, index) => (
          <span key={`${value}-${index}`}>
            <span className="value-star">✿</span> {value}
          </span>
        ))}
      </div>
    </div>
  );
}

const artVariantFor = (slug: string) =>
  slug === 'accessories' ? 'clips' : slug === 'seasonal-gifts' ? 'mini-tree' : 'bouquet';

export function FeaturedCollections() {
  const { homepage, categories, products } = useStore();
  const slugs = homepage?.featured_collection_slugs ?? [];
  const featured = slugs
    .map((slug) => categories.find((c) => c.slug === slug))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));
  const list = featured.length ? featured : categories.filter((c) => c.featured);

  if (!list.length) return null;

  return (
    <section className="section collections-section" aria-labelledby="collections-title">
      <div className="container">
        <div className="section-head">
          <div>
            <p className="eyebrow"><Sparkles size={14} /> Find your little something</p>
            <h2 id="collections-title" className="display-md">Three ways to keep a feeling.</h2>
          </div>
          <Link to="/shop" className="text-link">
            Shop all <ArrowRight size={15} />
          </Link>
        </div>

        <div className="collection-grid">
          {list.map((category, index) => {
            const count = products.filter((p) => p.category_id === category.id).length;
            return (
              <Link
                key={category.id}
                to={`/collections/${category.slug}`}
                className={`collection-card collection-card-${index % 3}`}
              >
                <div className="collection-art">
                  {category.banner_image_url ? (
                    <img src={category.banner_image_url} alt={category.title} loading="lazy" />
                  ) : (
                    <BloomArt
                      seed={`collection-${category.slug}`}
                      category={category.slug}
                      variant={artVariantFor(category.slug)}
                    />
                  )}
                  <span className="collection-index">0{index + 1}</span>
                </div>
                <div className="collection-info">
                  <div>
                    <span className="collection-kicker">
                      {category.slug === 'flowers' ? 'Forever flowers' : category.slug === 'accessories' ? 'Cute accessories' : 'Seasonal gifts'}
                    </span>
                    <h3>{category.title}</h3>
                    <p>{category.description}</p>
                  </div>
                  <span className="collection-meta">
                    {count > 0 ? `${count} ${count === 1 ? 'piece' : 'pieces'}` : 'New pieces soon'}
                    <span className="collection-arrow"><ArrowUpRight size={16} /></span>
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function Bestsellers() {
  const { products, homepage, settings } = useStore();
  const preferred = homepage?.featured_product_ids ?? [];
  const active = products.filter((p) => p.active);
  const sorted = [...active].sort((a, b) => {
    const ai = preferred.indexOf(a.id);
    const bi = preferred.indexOf(b.id);
    if (ai !== -1 || bi !== -1) return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
    return Number(b.bestseller) - Number(a.bestseller) || Number(b.featured) - Number(a.featured);
  });

  return (
    <section className="section bestsellers-section" aria-labelledby="bestsellers-title">
      <div className="container">
        <div className="section-head">
          <div>
            <p className="eyebrow"><Heart size={14} /> Little favourites</p>
            <h2 id="bestsellers-title" className="display-md">The blooms everyone asks for.</h2>
            <p className="section-lede">
              {sorted.length
                ? 'Handmade pieces, ready to become someone’s favourite little thing.'
                : 'The first online drop is being made by hand. Until then, the collections and custom orders are open.'}
            </p>
          </div>
          <Link to="/shop" className="text-link">
            View the shop <ArrowRight size={15} />
          </Link>
        </div>

        {sorted.length ? (
          <ProductGrid products={sorted.slice(0, 8)} />
        ) : (
          <div className="bestsellers-empty">
            <div className="bestsellers-empty-art">
              <BloomArt seed="first-bloom-drop" category="flowers" variant="bouquet" />
              <span className="floating-tag">in the making</span>
            </div>
            <div className="bestsellers-empty-copy">
              <p className="eyebrow"><Gift size={14} /> New blooms soon</p>
              <h3>Good things take a little wire and a lot of love.</h3>
              <p>
                Product photos and prices are published only when a piece is ready. Follow the
                studio on Instagram for new drops, or ask about a custom bouquet in the meantime.
              </p>
              <div className="inline-actions">
                <a
                  href={settings?.instagram_url || 'https://www.instagram.com/fuzzyblooms.21/'}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="btn btn-primary"
                >
                  Follow on Instagram <ArrowUpRight size={16} />
                </a>
                <Link to="/contact?topic=custom" className="btn btn-secondary">
                  Ask for a custom piece
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export function StorySection() {
  const { homepage } = useStore();
  const story = homepage?.story;

  return (
    <section className="section story-section" aria-labelledby="story-title">
      <div className="container story-grid">
        <div className="story-visual">
          <div className="story-card story-card-main">
            {story?.image_url ? (
              <img src={story.image_url} alt="Inside the Fuzzy Blooms studio" loading="lazy" />
            ) : (
              <BloomArt seed="handmade-petal-by-petal" category="flowers" variant="single" />
            )}
          </div>
          <div className="story-card story-card-small">
            <BloomArt seed="wrapped-with-love" category="seasonal-gifts" variant="mini-tree" />
            <span>little keepsakes</span>
          </div>
          <div className="story-stamp">
            <Flower2 size={18} />
            <span>made by hand</span>
          </div>
        </div>

        <div className="story-copy">
          <p className="eyebrow"><Sparkles size={14} /> The studio</p>
          <h2 id="story-title" className="display-md">{story?.title ?? 'Handmade petal by petal.'}</h2>
          <p className="story-body">{story?.body}</p>
          <div className="story-values">
            <div>
              <span className="story-value-icon"><Flower2 size={17} /></span>
              <strong>Shaped by hand</strong>
              <p>Every petal is twisted and formed from fuzzy wire, one piece at a time.</p>
            </div>
            <div>
              <span className="story-value-icon"><Heart size={17} /></span>
              <strong>Made to keep</strong>
              <p>No wilting, no water. A little forever thing for a desk, a shelf or a gift box.</p>
            </div>
            <div>
              <span className="story-value-icon"><Package size={17} /></span>
              <strong>Packed for gifting</strong>
              <p>Orders are packed and dispatched from the studio for pan-India delivery.</p>
            </div>
          </div>
          <Link to="/about" className="text-link">
            Read a little more <ArrowRight size={15} />
          </Link>
        </div>
      </div>
    </section>
  );
}

export function PromoBanners() {
  const { homepage } = useStore();
  const banners = homepage?.promo_banners ?? [];
  if (!banners.length) return null;

  return (
    <section className="section promo-section" aria-label="Promotions">
      <div className="container promo-grid">
        {banners.slice(0, 2).map((banner, index) => (
          <article key={banner.id} className={`promo-banner promo-${banner.tone}`}>
            <div className="promo-copy">
              <span className="promo-kicker">{index === 0 ? 'Made for your person' : 'Little seasonal things'}</span>
              <h3>{banner.title}</h3>
              <p>{banner.subtitle}</p>
              <Link to={banner.cta_href} className="btn btn-ink">
                {banner.cta_label} <ArrowRight size={16} />
              </Link>
            </div>
            <div className="promo-art" aria-hidden="true">
              {banner.image_url ? (
                <img src={banner.image_url} alt="" loading="lazy" />
              ) : (
                <BloomArt
                  seed={banner.id}
                  variant={banner.tone === 'blue' ? 'mini-tree' : 'clips'}
                  decorative
                />
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

export function CustomOrderSection() {
  const { products, settings } = useStore();
  const { toast } = useToast();
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    interest: '',
    message: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const update = (key: keyof typeof form, value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: '' }));
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (form.name.trim().length < 2) nextErrors.name = 'Please tell us your name.';
    if (!isValidEmail(form.email)) nextErrors.email = 'Please add a valid email.';
    if (!isValidIndianPhone(form.phone)) nextErrors.phone = 'Please add a valid phone number.';
    if (form.message.trim().length < 10) nextErrors.message = 'A few more details, please.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setSubmitting(true);
    try {
      await api.createEnquiry({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        type: 'custom-order',
        message: form.message.trim(),
        product_interest: form.interest || null,
      });
      setSent(true);
      toast('Your custom order enquiry has been saved.');
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not send the enquiry.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="section custom-section" aria-labelledby="custom-title">
      <div className="container custom-grid">
        <div className="custom-copy">
          <p className="eyebrow"><Gift size={14} /> Made for your person</p>
          <h2 id="custom-title" className="display-md">Tell us what you’re dreaming up.</h2>
          <p className="section-lede">
            A bouquet in their favourite colours, a desk bloom with a tiny inside joke, a tree full
            of family photos — custom pieces are where Fuzzy Blooms feels most personal.
          </p>
          <ul className="custom-list">
            <li><CheckCircle2 size={16} /> Choose colours, flowers and a gifting note</li>
            <li><CheckCircle2 size={16} /> Share reference photos or a rough idea</li>
            <li><CheckCircle2 size={16} /> We confirm the design, price and timeline before making</li>
          </ul>
          <p className="custom-note">
            Prefer DMs?{' '}
            {settings?.instagram_url ? (
              <a href={settings.instagram_url} target="_blank" rel="noreferrer noopener">
                Message @fuzzyblooms.21 <ArrowUpRight size={13} />
              </a>
            ) : (
              'Message us on Instagram.'
            )}
          </p>
        </div>

        <div className="custom-form-wrap">
          {sent ? (
            <div className="form-success" role="status">
              <span className="form-success-icon"><Flower2 size={26} /></span>
              <h3>Your little idea is with us.</h3>
              <p>
                {isLocalMode
                  ? 'This site is running in local demo mode, so the enquiry is saved in this browser only. Connect Supabase to receive enquiries in the admin panel.'
                  : 'The studio will get back to you using the contact details you shared.'}
              </p>
              <button type="button" className="btn btn-secondary" onClick={() => { setSent(false); setForm({ name: '', email: '', phone: '', interest: '', message: '' }); }}>
                Send another enquiry
              </button>
            </div>
          ) : (
            <form className="custom-form" onSubmit={submit} noValidate>
              <div className="form-row">
                <Field label="Your name" htmlFor="custom-name" error={errors.name} required>
                  <Input id="custom-name" value={form.name} onChange={(e) => update('name', e.target.value)} placeholder="Your name" autoComplete="name" />
                </Field>
                <Field label="Email" htmlFor="custom-email" error={errors.email} required>
                  <Input id="custom-email" type="email" value={form.email} onChange={(e) => update('email', e.target.value)} placeholder="you@example.com" autoComplete="email" />
                </Field>
              </div>
              <div className="form-row">
                <Field label="Phone / WhatsApp" htmlFor="custom-phone" error={errors.phone} required>
                  <Input id="custom-phone" value={form.phone} onChange={(e) => update('phone', e.target.value)} placeholder="+91" autoComplete="tel" />
                </Field>
                <Field label="What are you thinking of?" htmlFor="custom-interest">
                  <Select id="custom-interest" value={form.interest} onChange={(e) => update('interest', e.target.value)}>
                    <option value="">Pick a little something</option>
                    {products.map((product) => (
                      <option key={product.id} value={product.name}>{product.name}</option>
                    ))}
                    <option value="Something else">Something else</option>
                  </Select>
                </Field>
              </div>
              <Field label="The idea" htmlFor="custom-message" error={errors.message} required hint="Occasion, colours, names, reference links — anything that helps.">
                <Textarea id="custom-message" rows={5} value={form.message} onChange={(e) => update('message', e.target.value)} placeholder="I’d love a forever bouquet in soft pink and blue for…" />
              </Field>
              <Button type="submit" size="lg" loading={submitting} className="btn-block">
                Send custom order enquiry <ArrowRight size={17} />
              </Button>
              <p className="form-fine">
                This is an enquiry, not an order. No payment is taken and no price is confirmed until
                the studio replies.
              </p>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}

export function InstagramSection() {
  const { homepage, settings } = useStore();
  const instagram = homepage?.instagram;
  if (!instagram?.items.length) return null;

  return (
    <section className="section instagram-section" aria-labelledby="instagram-title">
      <div className="container">
        <div className="section-head instagram-head">
          <div>
            <p className="eyebrow">
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <rect x="3" y="3" width="18" height="18" rx="5.2" />
                <circle cx="12" cy="12" r="4.2" />
              </svg>
              From Instagram
            </p>
            <h2 id="instagram-title" className="display-md">{instagram.title}</h2>
            <p className="section-lede">{instagram.subtitle}</p>
          </div>
          <a
            href={settings?.instagram_url || 'https://www.instagram.com/fuzzyblooms.21/'}
            target="_blank"
            rel="noreferrer noopener"
            className="text-link"
          >
            @fuzzyblooms.21 <ArrowUpRight size={15} />
          </a>
        </div>

        <div className="instagram-grid">
          {instagram.items.map((item, index) => (
            <a
              key={item.id}
              href={item.url}
              target="_blank"
              rel="noreferrer noopener"
              className={`instagram-card instagram-card-${index % 4}`}
            >
              <div className="instagram-art">
                {item.image_url ? (
                  <img src={item.image_url} alt={item.caption} loading="lazy" />
                ) : (
                  <BloomArt
                    seed={item.id}
                    variant={index % 3 === 0 ? 'bouquet' : index % 3 === 1 ? 'clips' : 'mini-tree'}
                  />
                )}
                <span className="instagram-play" aria-hidden="true"><ArrowUpRight size={18} /></span>
              </div>
              <div className="instagram-info">
                <span>View post</span>
                <strong>{item.caption}</strong>
              </div>
            </a>
          ))}
        </div>
        <p className="instagram-note">
          Post links open on Instagram. Images are shown only when the studio has added approved
          media in the admin panel — no Instagram images are hotlinked.
        </p>
      </div>
    </section>
  );
}

export function FaqPreview() {
  const { settings } = useStore();
  const items = faqItems(settings).slice(0, 4);

  return (
    <section className="section faq-section" aria-labelledby="faq-title">
      <div className="container faq-grid">
        <div className="faq-intro">
          <p className="eyebrow"><HelpCircle size={14} /> Good to know</p>
          <h2 id="faq-title" className="display-md">Little questions, answered.</h2>
          <p className="section-lede">
            Shipping, custom orders and what happens after you place an order request.
          </p>
          <Link to="/faq" className="text-link">
            Read all FAQs <ArrowRight size={15} />
          </Link>
        </div>
        <div className="faq-list">
          {items.map((item) => (
            <details key={item.question} className="faq-item">
              <summary>
                <span>{item.question}</span>
                <span className="faq-plus" aria-hidden="true">+</span>
              </summary>
              <p>{item.answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export function FinalCta() {
  const { homepage } = useStore();
  return (
    <section className="final-cta">
      <div className="final-cta-inner container">
        <span className="final-cta-star final-cta-star-1" aria-hidden="true">✿</span>
        <span className="final-cta-star final-cta-star-2" aria-hidden="true">✿</span>
        <span className="final-cta-star final-cta-star-3" aria-hidden="true">✿</span>
        <p className="eyebrow">A little forever thing</p>
        <h2>Give something<br /><em>that stays.</em></h2>
        <p>{homepage?.footer.note}</p>
        <div className="inline-actions">
          <Link to="/shop" className="btn btn-ink btn-lg">Shop the collection <ArrowRight size={17} /></Link>
          <Link to="/contact?topic=custom" className="btn btn-light btn-lg">Start a custom order</Link>
        </div>
      </div>
    </section>
  );
}

export function BestsellersEmptyState() {
  return (
    <EmptyState
      icon={<Flower2 size={22} />}
      title="No products published yet"
      description="Publish a product with a photo and price in the admin panel, and it will appear here."
    />
  );
}
