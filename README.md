# Fuzzy Blooms

A production-ready storefront and private admin panel for **Fuzzy Blooms** — handmade fuzzy-wire flowers, accessories and seasonal gifts.

Built with React 19, TypeScript, Vite, React Router and Three.js. The catalogue and storefront run on either **Supabase** (production) or a fully functional **local demo backend** (no keys required). The public site never receives a service-role key, and order totals are always recalculated on the server.

- Storefront: `/`, `/shop`, `/collections/:slug`, `/products/:slug`, `/cart`, `/checkout`, `/about`, `/contact`, `/shipping`, `/faq`, `/privacy`, `/terms`, `/order-success`
- Private admin: `/admin` — dashboard, products, categories, orders, media, homepage, settings
- Admin login: `/admin/login`

---

## Quick start (local demo)

```bash
npm install
npm run dev
```

Open <http://127.0.0.1:5193>.

With no environment variables, the app uses a localStorage demo backend. Everything works: products, cart, checkout, order requests, media uploads and the admin panel.

Demo admin credentials (development only):

```text
Email:    admin@fuzzyblooms.local
Password: fuzzyblooms
```

These can be changed with `VITE_DEMO_ADMIN_EMAIL` and `VITE_DEMO_ADMIN_PASSWORD`. The demo backend is **not** a security boundary and must not be used to store real orders or customer data.

### Demo data

The seed contains only the seven real Fuzzy Blooms products, all **inactive** with `price = null` and no images. They appear in the admin panel as drafts and are not readable by the public storefront. Nothing is invented: no prices, reviews, delivery promises, discounts, phone numbers or addresses.

---

## Production setup with Supabase

### 1. Create the project

Create a project at [supabase.com](https://supabase.com). From **Project Settings → API**, copy:

- Project URL → `VITE_SUPABASE_URL`
- `anon` / public key → `VITE_SUPABASE_ANON_KEY`

Never use the `service_role` key in this app.

### 2. Run the schema

Open **SQL Editor** and run [`supabase/schema.sql`](supabase/schema.sql). It:

- creates `profiles`, `categories`, `products`, `product_images`, `product_variants`, `inventory`, `orders`, `order_items`, `store_settings`, `homepage_sections`, `media_assets` and `enquiries`
- enables Row Level Security on every table
- creates the public `media` Storage bucket with admin-only writes
- creates the `place_order` database function
- seeds the three collections, the seven draft products, settings and homepage content

The file is safe to re-run.

### 3. Create the admin user

1. In **Authentication → Users**, add your admin email and password.
2. Promote that account once in the SQL editor:

```sql
update public.profiles
set role = 'admin'
where email = 'you@example.com';
```

There is no public sign-up. A trigger creates a `customer` profile for every new auth user; only a SQL role change grants admin access. To revoke access, set the role back to `customer` and/or delete the auth user.

### 4. Configure the environment

Copy `.env.example` to `.env.local`:

```bash
# .env.local
VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_PUBLIC_ANON_KEY
VITE_SITE_URL=https://your-real-domain.com
```

Restart `npm run dev`. The app detects Supabase automatically and stops using the demo backend.

### 5. Publish real products

In `/admin/products`, open a draft, then:

1. Add at least one real product image (the first image is the cover; order the rest).
2. Enter the confirmed price.
3. Set stock above zero.
4. Tick **Live** and save.

Publishing is gated in both the UI and the database:

- the `products` table rejects `active = true` with a null price;
- public RLS only exposes active, priced products that have at least one image;
- `place_order` re-checks availability, price and stock at checkout.

Homepage bestsellers and the immersive hero studio only use published products. Until then they show an honest “drop in the making” state.

---

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | Production | Supabase project URL |
| `VITE_SUPABASE_ANON_KEY` | Production | Public anon key (safe for the browser) |
| `VITE_SITE_URL` | Production | Canonical origin for canonical tags, OG URLs, `robots.txt`, `sitemap.xml` |
| `VITE_CLOUDINARY_CLOUD_NAME` | Optional | Upload media to Cloudinary instead of Supabase Storage |
| `VITE_CLOUDINARY_UPLOAD_PRESET` | Optional | Unsigned Cloudinary upload preset |
| `VITE_DEMO_ADMIN_EMAIL` | Demo only | Local demo admin email |
| `VITE_DEMO_ADMIN_PASSWORD` | Demo only | Local demo admin password |

`VITE_*` values are compiled into the browser bundle. Never put a Supabase service-role key, database password or Cloudinary API secret in any `VITE_*` variable.

---

## Payments

Payments are intentionally **not implemented**. `store_settings.payment_provider` defaults to `none`, and every order request is saved with:

- `payment_status = 'pending'`
- `order_status = 'pending'`
- `payment_provider` copied from settings

No success screen is faked. Shipping is also honest: when `shipping_fee` is `null`, the order is saved with a pending shipping flag and the UI says shipping is confirmed before payment.

To add Razorpay/Stripe later:

1. Keep the provider secret on a server (Supabase Edge Function or your backend).
2. Create the payment intent/order on the server, then return only the public key/order id to the browser.
3. Verify the signature server-side and update `payment_status` only after verification.
4. Keep `place_order` as the source of truth for line prices, stock and totals.

Never trust client-submitted prices or mark an order paid from the browser.

---

## Security model

- **RLS everywhere.** Anonymous users can read only published products, public product media, categories, settings and homepage content.
- **No public order reads.** Orders and enquiries are readable/updatable only by admins (`profiles.role = 'admin'`).
- **Server-side totals.** `place_order` is a `SECURITY DEFINER` function that locks product/inventory rows, validates variants and stock, reads prices from the database, computes shipping and writes the order and line items in one transaction.
- **Admin writes are role-gated.** All catalogue, settings, homepage, media and order updates require `public.is_admin()`.
- **Storage writes are admin-only.** The `media` bucket is public-read so product images render, but inserts/updates/deletes require an admin.
- **Enquiries are insert-only for visitors.** The public can submit a contact/custom-order form but cannot read or edit enquiries.
- **No secrets in the client.** Only the anon key is shipped.

For a high-traffic launch, also add rate limiting / a CAPTCHA in front of `place_order` and the enquiry form, and keep the Supabase project’s auth settings locked down.

---

## Scripts

```bash
npm run dev        # generate SEO files, start Vite on 127.0.0.1:5193
npm run build      # generate SEO files, typecheck, production build
npm run preview    # preview the production build on 127.0.0.1:4173
npm run typecheck  # TypeScript only
npm run seo        # regenerate public/robots.txt and public/sitemap.xml
```

`scripts/build-seo.mjs` reads `VITE_SITE_URL` and, when Supabase is configured, fetches published product and collection slugs with the public anon key (RLS applies). No service-role key is used.

---

## Deployment

The app is a static SPA with client-side routes. Deep links such as `/products/forever-flower-single-stem` must fall back to `index.html`.

- **Netlify:** `public/_redirects` is included:
  ```text
  /*  /index.html  200
  ```
- **Vercel:** `vercel.json` rewrites all routes to `/index.html`.
- **Any static host:** add the equivalent SPA rewrite and serve `dist/`.

Set `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` and `VITE_SITE_URL` in the hosting provider before building, then run `npm run build` and deploy `dist/`.

---

## Project structure

```text
src/
  components/        layout, home, product, cart, ui primitives
  data/              seed catalogue, FAQ, homepage defaults
  lib/
    api/             StoreApi contract, Supabase adapter, local demo adapter
    auth.tsx         Supabase/local admin auth
    cart.tsx         cart state and persistence
    store.tsx        settings, categories, products, homepage
    media.ts         image compression and upload
    seo.ts           per-page meta, canonical, Open Graph, JSON-LD
    supabase.ts      client and env detection
  pages/             storefront pages
  pages/admin/       dashboard, products, categories, orders, media, homepage, settings
supabase/schema.sql  tables, RLS, storage policies, place_order, seeds
scripts/build-seo.mjs
public/brand/        favicon and Open Graph image
```

### Media uploads

With Supabase configured, uploads go to the `media` Storage bucket and are compressed client-side to a max edge of 1800 px. With Cloudinary configured, uploads use your unsigned preset instead. In local demo mode, images are stored as data URLs in localStorage (keep them small).

---

## Accessibility and performance

- The homepage hero is an immersive Three.js gallery on capable desktops (≥900 px, WebGL, ≥4 GB memory, motion allowed). Everyone else gets a static blossom collage, and every featured piece is always reachable from the hero controls and from a keyboard-revealed “Featured pieces” link panel.
- `prefers-reduced-motion` disables the 3D studio, marquees, float animations and hover transforms.
- Keyboard focus styles, labels, `aria-live` toasts, dialog semantics and a skip link are included.
- Routes are code-split with `React.lazy`; the Three.js bundle is isolated from first paint.
- Mobile layouts include an off-canvas shop filter drawer, a mobile nav, a sticky product buy bar and an admin sidebar drawer.

---

## Template credit and license

The motion/Three.js foundation was adapted from the **Maison Lune — Forms of Light** template by Talizen, used under the MIT license. See [`LICENSE`](LICENSE).

Fuzzy Blooms branding, copy, data model and application code are original to this project.

MIT © Talizen (template) and Fuzzy Blooms.
