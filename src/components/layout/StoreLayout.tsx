import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Header from './Header';
import Footer from './Footer';

function ScrollToTop() {
  const { pathname, search } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname, search]);
  return null;
}

export default function StoreLayout() {
  return (
    <div className="store-shell">
      <a href="#main-content" className="skip-link">Skip to content</a>
      <div className="announcement-header-wrap">
        <Header />
      </div>
      <main id="main-content" className="store-main">
        <Outlet />
      </main>
      <Footer />
      <ScrollToTop />
    </div>
  );
}
