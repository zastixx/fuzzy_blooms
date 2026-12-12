import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Flower2,
  Gift,
  Heart,
  HelpCircle,
  Mail,
  MessageCircle,
  Package,
  Sparkles,
  Truck,
} from 'lucide-react';
import { useStore } from '../lib/store';
import { api, isLocalMode } from '../lib/api';
import { useToast } from '../lib/toast';
import { BloomArt } from '../components/product/BloomArt';
import { Button, Field, Input, Select, Textarea } from '../components/ui';
import { faqItems } from '../data/faq';
import { usePageMeta } from '../lib/seo';
import { formatINR, isValidEmail, isValidIndianPhone } from '../lib/utils';

export function About() {
  const { settings } = useStore();
  usePageMeta({
    title: 'About Fuzzy Blooms',
    description:
      'Fuzzy Blooms makes handmade fuzzy-wire flowers, accessories and seasonal gifts that never wilt. Made petal by petal in India.',
    path: '/about',
  });

  return (
    <div className="page about-page">
      <div className="container">
        <nav className="breadcrumbs" aria-label="Breadcrumb">
          <Link to="/">Home</Link><span aria-hidden="true">/</span><span>About</span>
        </nav>

        <header className="about-hero">
          <div className="about-hero-copy">
            <p className="eyebrow"><Sparkles size={14} /> The little studio</p>
            <h1 className="page-title">Little handmade things.<br /><em>Big forever feelings.</em></h1>
            <p className="page-lede">
              Fuzzy Blooms is a handmade gifting brand built around one small idea: flowers that
              never wilt. Fuzzy-wire blooms, accessories and seasonal keepsakes, shaped by hand and
              made to be kept.
            </p>
            <div className="about-hero-actions">
              <Link to="/shop" className="btn btn-primary">Shop little things <ArrowRight size={16} /></Link>
              <Link to="/contact?topic=custom" className="btn btn-secondary">Start a custom order</Link>
            </div>
          </div>
          <div className="about-hero-art">
            <BloomArt seed="about-fuzzy-blooms" category="flowers" variant="bouquet" />
            <span className="about-art-caption">Illustrated preview · studio photos live in the shop</span>
          </div>
        </header>

        <section className="about-manifesto">
          <p className="about-manifesto-kicker">Handmade petal by petal</p>
          <p className="about-manifesto-text">
            The name says it all: fuzzy texture, soft colours, and blooms that stay exactly where
            you put them. Every piece starts as fuzzy wire and becomes something you can clip in
            your hair, keep on your desk, or wrap up for someone you love.
          </p>
        </section>

        <section className="about-values">
          <article>
            <span className="about-value-icon"><Flower2 size={20} /></span>
            <h2>Made by hand</h2>
            <p>
              Petals and stems are twisted and shaped by hand. Small differences between pieces
              aren’t flaws — they’re the fingerprint of something handmade.
            </p>
          </article>
          <article>
            <span className="about-value-icon"><Heart size={20} /></span>
            <h2>Made to stay</h2>
            <p>
              No water, no wilting. A fuzzy bloom is a decorative keepsake, a tiny forever thing for
              a desk, a shelf or a gift box.
            </p>
          </article>
          <article>
            <span className="about-value-icon"><Gift size={20} /></span>
            <h2>Made personal</h2>
            <p>
              Customised bouquets, colours, names and seasonal pieces are part of the studio’s
              everyday work. Tell us the person, the occasion, the feeling.
            </p>
          </article>
          <article>
            <span className="about-value-icon"><Truck size={20} /></span>
            <h2>Made to travel</h2>
            <p>
              Fuzzy Blooms ships across India. Orders are packed and dispatched from the studio, with
              shipping details confirmed before payment.
            </p>
          </article>
        </section>

        <section className="about-links">
          <div>
            <p className="eyebrow"><Sparkles size={14} /> Keep wandering</p>
            <h2 className="display-sm">There’s always a little more.</h2>
          </div>
          <div className="about-link-grid">
            <Link to="/collections/flowers"><Flower2 size={18} /> Forever Flowers <ArrowRight size={15} /></Link>
            <Link to="/collections/accessories"><Sparkles size={18} /> Cute Accessories <ArrowRight size={15} /></Link>
            <Link to="/collections/seasonal-gifts"><Gift size={18} /> Seasonal Gifts <ArrowRight size={15} /></Link>
            <a href={settings?.instagram_url || 'https://www.instagram.com/fuzzyblooms.21/'} target="_blank" rel="noreferrer noopener">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
                <rect x="3" y="3" width="18" height="18" rx="5.2" /><circle cx="12" cy="12" r="4.2" /><circle cx="17.4" cy="6.6" r="1.1" fill="currentColor" stroke="none" />
              </svg>
              Instagram <ArrowUpRight size={15} />
            </a>
          </div>
        </section>
      </div>
    </div>
  );
}

export function Contact() {
  const { settings, products } = useStore();
  const { toast } = useToast();
  const [params] = useSearchParams();
  const isCustom = params.get('topic') === 'custom';
  const [form, setForm] = useState({ name: '', email: '', phone: '', interest: '', message: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  usePageMeta({
    title: isCustom ? 'Start a custom order' : 'Contact',
    description:
      'Ask Fuzzy Blooms about a custom bouquet, personalised gift, or an existing order. Reach the studio on Instagram or through the contact form.',
    path: '/contact',
  });

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const next: Record<string, string> = {};
    if (form.name.trim().length < 2) next.name = 'Please tell us your name.';
    if (!isValidEmail(form.email)) next.email = 'Please add a valid email.';
    if (!isValidIndianPhone(form.phone)) next.phone = 'Please add a valid phone number.';
    if (form.message.trim().length < 10) next.message = 'A little more detail, please.';
    setErrors(next);
    if (Object.keys(next).length) return;
    setSubmitting(true);
    try {
      await api.createEnquiry({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        type: isCustom ? 'custom-order' : 'contact',
        message: form.message.trim(),
        product_interest: form.interest || null,
      });
      setSent(true);
      toast('Your message has been saved for the studio.');
    } catch (error) {
      toast(error instanceof Error ? error.message : 'Could not send your message.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page contact-page">
      <div className="container contact-grid">
        <div className="contact-copy">
          <p className="eyebrow"><Sparkles size={14} /> Say hello</p>
          <h1 className="page-title">{isCustom ? <>Let’s make<br /><em>something yours.</em></> : <>Let’s talk<br /><em>little things.</em></>}</h1>
          <p className="page-lede">
            {isCustom
              ? 'Tell us the person, the occasion, the colours — or just a feeling. Custom bouquets, personalised trees, phone covers and gifting notes all start here.'
              : 'Questions about a piece, a custom order, shipping or something you’ve already asked for? Send a note and we’ll get back to you.'}
          </p>

          <div className="contact-methods">
            {settings?.instagram_url && (
              <a href={settings.instagram_url} target="_blank" rel="noreferrer noopener">
                <span className="contact-method-icon">
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
                    <rect x="3" y="3" width="18" height="18" rx="5.2" /><circle cx="12" cy="12" r="4.2" /><circle cx="17.4" cy="6.6" r="1.1" fill="currentColor" stroke="none" />
                  </svg>
                </span>
                <span><strong>Instagram DM</strong><small>@fuzzyblooms.21</small></span>
                <ArrowUpRight size={15} />
              </a>
            )}
            {settings?.contact_email && (
              <a href={`mailto:${settings.contact_email}`}>
                <span className="contact-method-icon"><Mail size={18} /></span>
                <span><strong>Email</strong><small>{settings.contact_email}</small></span>
                <ArrowUpRight size={15} />
              </a>
            )}
            {settings?.whatsapp_number && (
              <a href={`https://wa.me/${settings.whatsapp_number.replace(/\D/g, '')}`} target="_blank" rel="noreferrer noopener">
                <span className="contact-method-icon"><MessageCircle size={18} /></span>
                <span><strong>WhatsApp</strong><small>{settings.whatsapp_number}</small></span>
                <ArrowUpRight size={15} />
              </a>
            )}
            {!settings?.contact_email && !settings?.whatsapp_number && (
              <div className="contact-methods-note">
                <HelpCircle size={16} />
                <p>Email and WhatsApp are not configured yet. Instagram DMs and this form are the best ways to reach the studio.</p>
              </div>
            )}
          </div>

          <div className="contact-smallprint">
            <Package size={16} />
            <p>For order questions, include your order number if you have one.</p>
          </div>
        </div>

        <div className="contact-form-wrap">
          {sent ? (
            <div className="form-success" role="status">
              <span className="form-success-icon"><CheckCircle2 size={28} /></span>
              <h2>Message saved.</h2>
              <p>
                {isLocalMode
                  ? 'This site is in local demo mode, so the message is stored in this browser only. Connect Supabase to receive real enquiries.'
                  : 'The studio can now see your message in the admin panel. If you shared a phone or email, expect a reply there.'}
              </p>
              <button type="button" className="btn btn-secondary" onClick={() => { setSent(false); setForm({ name: '', email: '', phone: '', interest: '', message: '' }); }}>
                Send another message
              </button>
            </div>
          ) : (
            <form className="contact-form" onSubmit={submit} noValidate>
              <div className="form-row">
                <Field label="Your name" htmlFor="contact-name" error={errors.name} required>
                  <Input id="contact-name" value={form.name} onChange={(e) => { setForm({ ...form, name: e.target.value }); setErrors({ ...errors, name: '' }); }} autoComplete="name" />
                </Field>
                <Field label="Email" htmlFor="contact-email" error={errors.email} required>
                  <Input id="contact-email" type="email" value={form.email} onChange={(e) => { setForm({ ...form, email: e.target.value }); setErrors({ ...errors, email: '' }); }} autoComplete="email" />
                </Field>
              </div>
              <div className="form-row">
                <Field label="Phone / WhatsApp" htmlFor="contact-phone" error={errors.phone} required>
                  <Input id="contact-phone" value={form.phone} onChange={(e) => { setForm({ ...form, phone: e.target.value }); setErrors({ ...errors, phone: '' }); }} autoComplete="tel" />
                </Field>
                <Field label="About" htmlFor="contact-interest">
                  <Select id="contact-interest" value={form.interest} onChange={(e) => setForm({ ...form, interest: e.target.value })}>
                    <option value="">Choose a topic</option>
                    {isCustom && <option value="Custom order">Custom order</option>}
                    {products.map((product) => <option key={product.id} value={product.name}>{product.name}</option>)}
                    <option value="Existing order">Existing order</option>
                    <option value="Shipping">Shipping</option>
                    <option value="Something else">Something else</option>
                  </Select>
                </Field>
              </div>
              <Field label="Message" htmlFor="contact-message" error={errors.message} required>
                <Textarea id="contact-message" rows={6} value={form.message} onChange={(e) => { setForm({ ...form, message: e.target.value }); setErrors({ ...errors, message: '' }); }} placeholder={isCustom ? 'I’m thinking of a bouquet in soft pink and baby blue for…' : 'A little note for the studio…'} />
              </Field>
              <Button type="submit" size="lg" loading={submitting} className="btn-block">
                Send message <ArrowRight size={17} />
              </Button>
              <p className="form-fine">
                No payment is taken through this form. Enquiries are stored securely for the studio to
                review.
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export function Shipping() {
  const { settings } = useStore();
  usePageMeta({
    title: 'Shipping, returns & cancellations',
    description:
      'How Fuzzy Blooms handles pan-India shipping, shipping charges, returns and cancellations.',
    path: '/shipping',
  });

  const feeText =
    settings?.shipping_fee !== null && settings?.shipping_fee !== undefined
      ? `${formatINR(settings.shipping_fee)}${settings.free_shipping_threshold ? ` · free over ${formatINR(settings.free_shipping_threshold)}` : ''}`
      : 'Confirmed with you before payment';

  return (
    <div className="page info-page">
      <div className="container info-container">
        <nav className="breadcrumbs" aria-label="Breadcrumb">
          <Link to="/">Home</Link><span aria-hidden="true">/</span><span>Shipping</span>
        </nav>
        <header className="info-head">
          <p className="eyebrow"><Truck size={14} /> Delivery</p>
          <h1 className="page-title">Shipping,<br /><em>packing &amp; returns.</em></h1>
          <p className="page-lede">
            Everything you need to know about getting a little handmade thing to your door.
          </p>
        </header>

        <div className="info-grid">
          <div className="info-section">
            <h2>Pan-India shipping</h2>
            <p>
              Fuzzy Blooms ships across India. Every order is packed by the studio and handed over
              for delivery once your order details and payment step are confirmed.
            </p>
            <div className="info-facts">
              <div><span>Shipping fee</span><strong>{feeText}</strong></div>
              <div><span>Free shipping threshold</span><strong>{settings?.free_shipping_threshold ? formatINR(settings.free_shipping_threshold) : 'Not configured'}</strong></div>
              <div><span>Delivery timeline</span><strong>Confirmed when your order is accepted</strong></div>
            </div>
            <p className="info-muted">
              We don’t publish delivery estimates that we can’t stand behind. If timing matters for a
              gift, tell us before ordering and we’ll confirm what’s possible.
            </p>
          </div>

          <div className="info-section">
            <h2>Shipping message</h2>
            <p>{settings?.shipping_message || 'Shipping charges are confirmed before any payment is taken.'}</p>
            <p>
              No payment is currently collected on this website. Placing an order saves a request;
              the studio will confirm shipping charges and the payment step with you directly.
            </p>
          </div>

          <div className="info-section">
            <h2>Returns &amp; cancellations</h2>
            {settings?.return_policy ? <p>{settings.return_policy}</p> : (
              <p className="info-empty">
                A returns policy has not been published yet. If you need to cancel or have a concern
                about an order, contact the studio before ordering or as soon as possible after
                placing a request.
              </p>
            )}
            {settings?.cancellation_policy && (
              <>
                <h3>Cancellations</h3>
                <p>{settings.cancellation_policy}</p>
              </>
            )}
          </div>

          <div className="info-section">
            <h2>Handmade, not identical</h2>
            <p>
              Each piece is shaped by hand. Slight differences in petal placement, colour and size are
              part of the process. If you need an exact match to a reference, tell us before ordering
              and we’ll confirm what can be replicated.
            </p>
          </div>
        </div>

        <div className="info-cta">
          <div>
            <h2>Still have a question?</h2>
            <p>Send the studio a note or a DM — we’d rather answer than have you guess.</p>
          </div>
          <div className="inline-actions">
            <Link to="/contact" className="btn btn-primary">Contact the studio</Link>
            <Link to="/faq" className="btn btn-secondary">Read the FAQs</Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export function Faq() {
  const { settings } = useStore();
  const items = useMemo(() => faqItems(settings), [settings]);
  usePageMeta({
    title: 'Frequently asked questions',
    description:
      'Answers about Fuzzy Blooms handmade flowers, custom orders, shipping, payment and returns.',
    path: '/faq',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: items.map((item) => ({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: { '@type': 'Answer', text: item.answer },
      })),
    },
  });

  return (
    <div className="page info-page faq-page">
      <div className="container info-container">
        <nav className="breadcrumbs" aria-label="Breadcrumb">
          <Link to="/">Home</Link><span aria-hidden="true">/</span><span>FAQ</span>
        </nav>
        <header className="info-head">
          <p className="eyebrow"><HelpCircle size={14} /> Good to know</p>
          <h1 className="page-title">Little questions,<br /><em>answered.</em></h1>
          <p className="page-lede">
            Honest answers only — no made-up delivery promises or hidden steps.
          </p>
        </header>

        <div className="faq-list faq-list-full">
          {items.map((item) => (
            <details key={item.question} className="faq-item">
              <summary><span>{item.question}</span><span className="faq-plus" aria-hidden="true">+</span></summary>
              <p>{item.answer}</p>
            </details>
          ))}
        </div>

        <div className="info-cta">
          <div>
            <h2>Didn’t find it?</h2>
            <p>Ask us directly. Real answers from a real studio beat a generic help page.</p>
          </div>
          <Link to="/contact" className="btn btn-primary">Contact us <ArrowRight size={16} /></Link>
        </div>
      </div>
    </div>
  );
}

export function Privacy() {
  const { settings } = useStore();
  usePageMeta({
    title: 'Privacy policy',
    description: 'How Fuzzy Blooms collects, uses and stores customer information.',
    path: '/privacy',
  });
  return (
    <div className="page info-page legal-page">
      <div className="container info-container">
        <nav className="breadcrumbs" aria-label="Breadcrumb">
          <Link to="/">Home</Link><span aria-hidden="true">/</span><span>Privacy</span>
        </nav>
        <header className="info-head">
          <p className="eyebrow">Legal</p>
          <h1 className="page-title">Privacy policy</h1>
          <p className="page-lede">Plain language, because policies should be readable.</p>
          <p className="legal-date">Last updated: December 2026</p>
        </header>

        <div className="legal-body">
          <h2>What we collect</h2>
          <p>
            When you place an order request or send an enquiry, we collect the details you choose to
            share: your name, email, phone number, delivery address, order notes and, where relevant,
            customisation details. We also store the products you selected and the order total.
          </p>
          <p>
            This website keeps your cart and local admin session in your browser’s local storage. It
            does not set advertising cookies or run third-party tracking pixels.
          </p>

          <h2>How we use it</h2>
          <ul>
            <li>To review, confirm and fulfil your order request.</li>
            <li>To reply to custom order and contact enquiries.</li>
            <li>To calculate shipping and keep a record of your order.</li>
            <li>To keep the store secure and prevent misuse of admin features.</li>
          </ul>
          <p>We do not sell your information, and we do not use it for unrelated marketing.</p>

          <h2>Where it is stored</h2>
          <p>
            In production, store data is held in Supabase (PostgreSQL, authentication and storage)
            and media may be stored with Cloudinary. Those providers process data on the studio’s
            behalf. In local review mode, data you enter is stored only in this browser and is not
            sent to a server.
          </p>

          <h2>Who can see it</h2>
          <p>
            Order and enquiry data is visible only to authorised store administrators. Row Level
            Security policies restrict customers to their own records. Public pages only expose
            published products and store content.
          </p>

          <h2>How long we keep it</h2>
          <p>
            Order and enquiry records are kept for as long as needed to handle the request and meet
            the studio’s record-keeping needs. You can ask us to delete your enquiry or account data
            where there is no outstanding order.
          </p>

          <h2>Your choices</h2>
          <p>
            You can ask to access, correct or delete the personal information you shared. Use the
            contact form or {settings?.contact_email ? <a href={`mailto:${settings.contact_email}`}>{settings.contact_email}</a> : 'Instagram DM'} to make a request. We may need to
            verify that the request belongs to you.
          </p>

          <h2>Contact</h2>
          <p>
            For privacy questions, use the <Link to="/contact">contact form</Link>
            {settings?.instagram_url && <> or message <a href={settings.instagram_url} target="_blank" rel="noreferrer noopener">@fuzzyblooms.21</a></>}.
          </p>
        </div>
      </div>
    </div>
  );
}

export function Terms() {
  const { settings } = useStore();
  usePageMeta({
    title: 'Terms of service',
    description: 'The terms that apply when you browse or place an order request with Fuzzy Blooms.',
    path: '/terms',
  });
  return (
    <div className="page info-page legal-page">
      <div className="container info-container">
        <nav className="breadcrumbs" aria-label="Breadcrumb">
          <Link to="/">Home</Link><span aria-hidden="true">/</span><span>Terms</span>
        </nav>
        <header className="info-head">
          <p className="eyebrow">Legal</p>
          <h1 className="page-title">Terms of service</h1>
          <p className="page-lede">The simple ground rules for shopping with the studio.</p>
          <p className="legal-date">Last updated: December 2026</p>
        </header>

        <div className="legal-body">
          <h2>About this store</h2>
          <p>
            This website is operated for Fuzzy Blooms, a handmade gifting brand selling fuzzy-wire
            flowers, accessories and seasonal gifts. Prices are listed in Indian Rupees (INR).
          </p>

          <h2>Order requests, not payments</h2>
          <p>
            Online payment is not currently configured. When you submit checkout, your order is
            recorded as a request and <strong>no payment is collected</strong>. The studio will
            confirm availability, shipping, the final amount and how to pay. An order is only
            accepted once the studio confirms it with you.
          </p>

          <h2>Products and availability</h2>
          <p>
            Products are handmade and may vary slightly in colour, shape and size. We publish
            products only when they have a photo and a confirmed price. Stock counts are updated by
            the studio; if an item becomes unavailable after your request, we will tell you before
            accepting payment.
          </p>

          <h2>Custom orders</h2>
          <p>
            Custom order enquiries are not orders. Design, price and timeline are confirmed by the
            studio before any work begins. Once a custom piece is confirmed, cancellation may be
            limited because the piece is made specifically for you.
          </p>

          <h2>Shipping and returns</h2>
          <p>
            Pan-India shipping is available. Shipping charges and timelines are confirmed with you.
            {settings?.return_policy ? ` Returns: ${settings.return_policy}` : ' A returns policy has not yet been published; please ask before ordering if you need to know the position.'}
          </p>

          <h2>Using the website</h2>
          <p>
            You agree not to misuse the website, attempt to access admin areas without authorisation,
            scrape content, or submit false orders or enquiries. Product photography, illustrations
            and brand content remain the property of their respective owners and may not be reused
            without permission.
          </p>

          <h2>Liability</h2>
          <p>
            We take care to describe products accurately, but handmade items can differ from
            photographs or illustrations. Nothing in these terms limits rights you have under
            applicable consumer law.
          </p>

          <h2>Contact</h2>
          <p>
            Questions about these terms? Use the <Link to="/contact">contact form</Link>
            {settings?.contact_email && <> or email {settings.contact_email}</>}.
          </p>
        </div>
      </div>
    </div>
  );
}

export function NotFound() {
  usePageMeta({
    title: 'Page not found',
    description: 'This page has wandered off. Browse the Fuzzy Blooms shop instead.',
    path: '/404',
    noindex: true,
  });
  return (
    <div className="page not-found-page">
      <div className="container">
        <div className="not-found-art" aria-hidden="true"><span>✿</span><span>✿</span><span>✿</span></div>
        <p className="eyebrow">404 · a little lost</p>
        <h1 className="page-title">This bloom<br /><em>wandered off.</em></h1>
        <p className="page-lede">
          The page you’re looking for isn’t here. The shop, collections and custom orders are still
          right where you left them.
        </p>
        <div className="inline-actions">
          <Link to="/" className="btn btn-primary">Back home</Link>
          <Link to="/shop" className="btn btn-secondary">Shop little things</Link>
        </div>
      </div>
    </div>
  );
}
