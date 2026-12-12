import { Link } from 'react-router-dom';
import { ArrowUpRight, Mail, MessageCircle } from 'lucide-react';
import { useStore } from '../../lib/store';
import { isLocalMode } from '../../lib/api';
import { Logo } from './Header';

export default function Footer() {
  const { settings, categories, homepage } = useStore();
  const year = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <div className="footer-top">
        <div className="footer-brand">
          <Link to="/" aria-label="Fuzzy Blooms home"><Logo /></Link>
          <p className="footer-tagline">{homepage?.footer.note}</p>
          <div className="footer-socials">
            {settings?.instagram_url && (
              <a href={settings.instagram_url} target="_blank" rel="noreferrer noopener">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
                  <rect x="3" y="3" width="18" height="18" rx="5.2" />
                  <circle cx="12" cy="12" r="4.2" />
                  <circle cx="17.4" cy="6.6" r="1.1" fill="currentColor" stroke="none" />
                </svg>
                Instagram
              </a>
            )}
            {settings?.contact_email && (
              <a href={`mailto:${settings.contact_email}`}>
                <Mail size={16} /> Email
              </a>
            )}
            {settings?.whatsapp_number && (
              <a href={`https://wa.me/${settings.whatsapp_number.replace(/\D/g, '')}`} target="_blank" rel="noreferrer noopener">
                <MessageCircle size={16} /> WhatsApp
              </a>
            )}
          </div>
        </div>

        <div className="footer-column">
          <h3>Shop</h3>
          <Link to="/shop">All products</Link>
          {categories.map((category) => (
            <Link key={category.id} to={`/collections/${category.slug}`}>{category.title}</Link>
          ))}
        </div>

        <div className="footer-column">
          <h3>Little things</h3>
          <Link to="/about">Our story</Link>
          <Link to="/contact?topic=custom">Custom orders</Link>
          <Link to="/shipping">Shipping</Link>
          <Link to="/faq">FAQs</Link>
          <Link to="/contact">Contact</Link>
        </div>

        <div className="footer-column">
          <h3>Policies</h3>
          <Link to="/privacy">Privacy</Link>
          <Link to="/terms">Terms</Link>
          <Link to="/shipping">Returns &amp; cancellations</Link>
          <a href={settings?.instagram_url || 'https://www.instagram.com/fuzzyblooms.21/'} target="_blank" rel="noreferrer noopener">
            DM us on Instagram <ArrowUpRight size={13} />
          </a>
        </div>
      </div>

      <div className="footer-bottom">
        <p>© {year} {settings?.store_name || 'Fuzzy Blooms'}. Handmade with love in India.</p>
        <div className="footer-bottom-links">
          <Link to="/admin">{isLocalMode ? 'Store admin (local mode)' : 'Store admin'}</Link>
        </div>
      </div>
      <div className="footer-flower" aria-hidden="true">✿</div>
    </footer>
  );
}
