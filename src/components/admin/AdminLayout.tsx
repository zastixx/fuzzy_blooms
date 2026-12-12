import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  ExternalLink,
  Flower2,
  FolderTree,
  Home,
  Images,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  ShoppingCart,
  Store,
  X,
} from 'lucide-react';
import { useAuth } from '../../lib/auth';
import { isLocalMode } from '../../lib/api';
import { usePageMeta } from '../../lib/seo';
import { Logo } from '../layout/Header';
import { classNames } from '../../lib/utils';

const NAV = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/products', label: 'Products', icon: Flower2 },
  { to: '/admin/categories', label: 'Collections', icon: FolderTree },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingCart },
  { to: '/admin/media', label: 'Media', icon: Images },
  { to: '/admin/homepage', label: 'Homepage', icon: Home },
  { to: '/admin/settings', label: 'Settings', icon: Settings },
];

export default function AdminLayout() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleSignOut = async () => {
    await signOut();
    navigate('/admin/login', { replace: true });
  };

  const close = () => setMenuOpen(false);

  const sectionLabel =
    NAV.find((item) =>
      item.end ? location.pathname === item.to : location.pathname.startsWith(item.to)
    )?.label ?? 'Studio admin';

  usePageMeta({
    title: `${sectionLabel} · Studio admin`,
    description: 'Private Fuzzy Blooms studio administration.',
    path: location.pathname,
    noindex: true,
  });

  return (
    <div className="admin-shell">
      <aside className={classNames('admin-sidebar', menuOpen && 'is-open')}>
        <div className="admin-brand">
          <Link to="/admin" aria-label="Admin dashboard" onClick={close}>
            <Logo compact />
          </Link>
          <span className="admin-brand-tag">Studio admin</span>
          <button
            type="button"
            className="icon-btn admin-menu-close"
            onClick={close}
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="admin-nav" aria-label="Admin navigation">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={close}
              className={({ isActive }) => classNames('admin-nav-link', isActive && 'is-active')}
            >
              <item.icon size={18} />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="admin-sidebar-foot">
          <Link to="/" className="admin-nav-link" onClick={close}>
            <Store size={18} />
            <span>View storefront</span>
            <ExternalLink size={13} className="push-right" />
          </Link>
          <button type="button" className="admin-nav-link" onClick={handleSignOut}>
            <LogOut size={18} />
            <span>Sign out</span>
          </button>
          <div className="admin-user">
            <span className="admin-avatar">
              {(user?.display_name || user?.email || 'A').slice(0, 1).toUpperCase()}
            </span>
            <div>
              <strong>{user?.display_name || 'Store admin'}</strong>
              <small>{user?.email}</small>
            </div>
          </div>
        </div>
      </aside>

      {menuOpen && <button type="button" className="admin-scrim" onClick={close} aria-label="Close menu" />}

      <div className="admin-main">
        <header className="admin-topbar">
          <button
            type="button"
            className="icon-btn admin-menu-btn"
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
          >
            <Menu size={20} />
          </button>
          <div className="admin-topbar-title">
            <span className="admin-topbar-kicker">{sectionLabel}</span>
          </div>
          <div className="admin-topbar-actions">
            {isLocalMode && (
              <span className="badge badge-draft" title="Data is stored in this browser only">
                Local demo mode
              </span>
            )}
            <Link to="/" className="btn btn-secondary btn-sm">
              Storefront <ExternalLink size={14} />
            </Link>
          </div>
        </header>

        <main className="admin-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
