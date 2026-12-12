import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, Menu, Search, ShoppingBag, X } from 'lucide-react';
import { useCart } from '../../lib/cart';
import { useStore } from '../../lib/store';
import { BloomArt } from '../product/BloomArt';
import { formatINR } from '../../lib/utils';

function AnnouncementBar() {
  const { homepage } = useStore();
  const messages = homepage?.announcement.messages.filter(Boolean) ?? [];
  if (!homepage?.announcement.enabled || messages.length === 0) return null;
  const repeated = [...messages, ...messages, ...messages, ...messages];
  return (
    <div className="announcement" role="region" aria-label="Store announcements">
      <div className="announcement-track">
        {repeated.map((message, index) => (
          <span key={`${message}-${index}`} className="announcement-item">
            <span className="announcement-star" aria-hidden="true">✿</span>
            {message}
          </span>
        ))}
      </div>
    </div>
  );
}

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <span className={`logo ${compact ? 'logo-compact' : ''}`}>
      <svg viewBox="0 0 44 44" aria-hidden="true" className="logo-mark">
        <g transform="translate(22 23)">
          {[0, 60, 120, 180, 240, 300].map((angle) => (
            <ellipse
              key={angle}
              cx="0"
              cy="-10"
              rx="7.5"
              ry="10.5"
              fill="currentColor"
              transform={`rotate(${angle})`}
              opacity="0.82"
            />
          ))}
          <circle r="5.4" fill="#F4D58D" />
          <circle r="2.2" fill="#FFF9F7" />
        </g>
      </svg>
      <span className="logo-type">
        fuzzy <em>blooms</em>
      </span>
    </span>
  );
}

function SearchOverlay({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { products, categories } = useStore();
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    const timer = window.setTimeout(() => inputRef.current?.focus(), 60);
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose();
    document.body.classList.add('search-open');
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('keydown', onKey);
      document.body.classList.remove('search-open');
    };
  }, [open, onClose]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return { products: [], categories: [] };
    return {
      products: products
        .filter((p) => p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q))
        .slice(0, 5),
      categories: categories.filter(
        (c) => c.title.toLowerCase().includes(q) || c.description.toLowerCase().includes(q)
      ),
    };
  }, [query, products, categories]);

  if (!open) return null;

  return (
    <div className="search-overlay" role="dialog" aria-modal="true" aria-label="Search the store">
      <button type="button" className="search-backdrop" onClick={onClose} aria-label="Close search" />
      <div className="search-panel">
        <div className="search-bar">
          <Search size={20} aria-hidden="true" />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search flowers, clips, gifts…"
            aria-label="Search products"
          />
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close search">
            <X size={19} />
          </button>
        </div>

        {!query && (
          <div className="search-suggestions">
            <p className="search-kicker">Popular right now</p>
            <div className="search-chips">
              {categories.map((category) => (
                <Link key={category.id} to={`/collections/${category.slug}`} onClick={onClose} className="search-chip">
                  {category.title}
                </Link>
              ))}
              <Link to="/shop" onClick={onClose} className="search-chip">All products</Link>
            </div>
          </div>
        )}

        {query && (
          <div className="search-results">
            {results.categories.length > 0 && (
              <div className="search-group">
                <p className="search-kicker">Collections</p>
                {results.categories.map((category) => (
                  <Link
                    key={category.id}
                    to={`/collections/${category.slug}`}
                    className="search-result"
                    onClick={onClose}
                  >
                    <span>{category.title}</span>
                    <ArrowRight size={15} />
                  </Link>
                ))}
              </div>
            )}
            <div className="search-group">
              <p className="search-kicker">Products</p>
              {results.products.length === 0 ? (
                <p className="search-empty">
                  Nothing matches “{query}” yet. Try a collection, or ask us about a custom order.
                </p>
              ) : (
                results.products.map((product) => (
                  <Link
                    key={product.id}
                    to={`/products/${product.slug}`}
                    className="search-product"
                    onClick={onClose}
                  >
                    <span className="search-product-art">
                      {product.images[0]?.url ? (
                        <img src={product.images[0].url} alt={product.images[0].alt_text || product.name} />
                      ) : (
                        <BloomArt seed={product.slug} category={product.category?.slug} />
                      )}
                    </span>
                    <span className="search-product-info">
                      <strong>{product.name}</strong>
                      <small>{formatINR(product.price)}</small>
                    </span>
                    <ArrowRight size={15} />
                  </Link>
                ))
              )}
            </div>
            <Link to={`/shop?q=${encodeURIComponent(query)}`} onClick={onClose} className="search-all">
              See all results for “{query}” <ArrowRight size={15} />
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

export default function Header() {
  const { categories, settings } = useStore();
  const { count } = useCart();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  const links = [
    { label: 'Home', href: '/' },
    { label: 'Shop', href: '/shop' },
    ...categories.slice(0, 3).map((category) => ({
      label: category.slug === 'flowers' ? 'Flowers' : category.slug === 'accessories' ? 'Accessories' : category.title,
      href: `/collections/${category.slug}`,
    })),
    { label: 'About', href: '/about' },
  ];

  return (
    <>
      <AnnouncementBar />
      <header className="site-header">
        <div className="header-inner">
          <Link to="/" className="header-logo" aria-label="Fuzzy Blooms home">
            <Logo />
          </Link>

          <nav className="primary-nav" aria-label="Primary navigation">
            {links.map((link) => (
              <Link
                key={link.href}
                to={link.href}
                className={location.pathname === link.href ? 'is-active' : ''}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="header-actions">
            <button
              type="button"
              className="icon-btn header-icon"
              onClick={() => setSearchOpen(true)}
              aria-label="Search"
            >
              <Search size={19} />
            </button>
            {settings?.instagram_url && (
              <a
                href={settings.instagram_url}
                target="_blank"
                rel="noreferrer noopener"
                className="header-instagram"
                aria-label="Fuzzy Blooms on Instagram"
              >
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
                  <rect x="3" y="3" width="18" height="18" rx="5.2" />
                  <circle cx="12" cy="12" r="4.2" />
                  <circle cx="17.4" cy="6.6" r="1.1" fill="currentColor" stroke="none" />
                </svg>
              </a>
            )}
            <Link to="/cart" className="cart-link" aria-label={`Cart, ${count} items`}>
              <ShoppingBag size={19} />
              <span className="cart-count" aria-hidden="true">{count}</span>
            </Link>
            <button
              type="button"
              className="icon-btn mobile-menu-btn"
              onClick={() => setMenuOpen((value) => !value)}
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={menuOpen}
            >
              {menuOpen ? <X size={21} /> : <Menu size={21} />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <div className="mobile-nav">
            {links.map((link) => (
              <Link
                key={link.href}
                to={link.href}
                className={location.pathname === link.href ? 'is-active' : ''}
              >
                {link.label}
              </Link>
            ))}
            <Link to="/contact">Custom orders</Link>
            <Link to="/faq">FAQs</Link>
            <div className="mobile-nav-footer">
              <button type="button" onClick={() => { setMenuOpen(false); setSearchOpen(true); }}>
                <Search size={16} /> Search
              </button>
              <Link to="/cart"><ShoppingBag size={16} /> Cart ({count})</Link>
            </div>
          </div>
        )}
      </header>
      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
