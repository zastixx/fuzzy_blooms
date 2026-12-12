import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ChevronDown, Flower2, Search, SlidersHorizontal, X } from 'lucide-react';
import { useStore } from '../lib/store';
import { ProductGrid } from '../components/product/ProductGrid';
import { Button, EmptyState, Field, Input, Select } from '../components/ui';
import { usePageMeta } from '../lib/seo';
import { classNames, formatINR } from '../lib/utils';
import type { Product } from '../lib/types';

type SortKey = 'featured' | 'newest' | 'price-asc' | 'price-desc';

const PRICE_BANDS = [
  { label: 'Under ₹500', min: 0, max: 500 },
  { label: '₹500 – ₹1,000', min: 500, max: 1000 },
  { label: '₹1,000 – ₹2,000', min: 1000, max: 2000 },
  { label: '₹2,000+', min: 2000, max: 100000 },
];

export default function Shop() {
  const { products, categories, loading } = useStore();
  const [params, setParams] = useSearchParams();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const q = params.get('q') ?? '';
  const [searchValue, setSearchValue] = useState(q);

  usePageMeta({
    title: 'Shop handmade flowers, accessories & gifts',
    description:
      'Shop Fuzzy Blooms handmade fuzzy-wire flowers, hair clips, phone covers and seasonal gifts. Filter by collection, price and availability.',
    path: '/shop',
  });

  useEffect(() => setSearchValue(q), [q]);

  useEffect(() => {
    if (!filtersOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setFiltersOpen(false);
    };
    document.addEventListener('keydown', onKey);
    const previousOverflow = document.body.style.overflow;
    if (window.matchMedia('(max-width: 980px)').matches) {
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [filtersOpen]);

  const category = params.get('category') ?? 'all';
  const availability = params.get('availability') ?? 'all';
  const sort = (params.get('sort') as SortKey) || 'featured';
  const minParam = params.get('min');
  const maxParam = params.get('max');
  const min = minParam ? Number(minParam) : null;
  const max = maxParam ? Number(maxParam) : null;

  const setParam = (key: string, value: string | null) => {
    const next = new URLSearchParams(params);
    if (!value || value === 'all') next.delete(key);
    else next.set(key, value);
    setParams(next, { replace: true });
  };

  const clearPrice = () => {
    const next = new URLSearchParams(params);
    next.delete('min');
    next.delete('max');
    setParams(next, { replace: true });
  };

  const clearAll = () => {
    setParams(new URLSearchParams(), { replace: true });
    setSearchValue('');
  };

  const categoryTitle =
    category === 'all'
      ? 'All little things'
      : categories.find((c) => c.slug === category)?.title ?? 'Shop';

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    let list = products.filter((product) => {
      if (category !== 'all' && product.category?.slug !== category) return false;
      if (availability === 'in-stock' && product.inventory <= 0) return false;
      if (availability === 'sold-out' && product.inventory > 0) return false;
      if (availability === 'preorder') return false;
      const price = product.price ?? 0;
      if (min !== null && price < min) return false;
      if (max !== null && price > max) return false;
      if (
        needle &&
        !`${product.name} ${product.description} ${product.category?.title ?? ''}`
          .toLowerCase()
          .includes(needle)
      )
        return false;
      return true;
    });

    list = [...list].sort((a, b) => {
      if (sort === 'newest') return b.created_at.localeCompare(a.created_at);
      if (sort === 'price-asc') return (a.price ?? Number.MAX_SAFE_INTEGER) - (b.price ?? Number.MAX_SAFE_INTEGER);
      if (sort === 'price-desc') return (b.price ?? -1) - (a.price ?? -1);
      return (
        Number(b.bestseller) - Number(a.bestseller) ||
        Number(b.featured) - Number(a.featured) ||
        b.created_at.localeCompare(a.created_at)
      );
    });
    return list;
  }, [products, category, availability, min, max, q, sort]);

  const activeFilterCount = [
    category !== 'all',
    availability !== 'all',
    minParam !== null,
    maxParam !== null,
    Boolean(q),
  ].filter(Boolean).length;

  const priceLabel =
    min !== null && max !== null
      ? `${formatINR(min)} – ${formatINR(max)}`
      : min !== null
        ? `From ${formatINR(min)}`
        : max !== null
          ? `Up to ${formatINR(max)}`
          : '';

  const productCardCount = loading ? 8 : filtered.length;

  return (
    <div className="page shop-page">
      <div className="container">
        <nav className="breadcrumbs" aria-label="Breadcrumb">
          <Link to="/">Home</Link>
          <span aria-hidden="true">/</span>
          <span>Shop</span>
        </nav>

        <header className="shop-head">
          <div>
            <p className="eyebrow"><Flower2 size={14} /> The little shop</p>
            <h1 className="page-title">{categoryTitle}</h1>
            <p className="page-lede">
              Handmade fuzzy-wire flowers, accessories and keepsakes. Every piece is made by hand,
              so small variations are part of the charm.
            </p>
          </div>
          <div className="shop-head-note">
            <span>{loading ? 'Gathering blooms…' : `${filtered.length} ${filtered.length === 1 ? 'piece' : 'pieces'}`}</span>
            <a
              href="https://www.instagram.com/fuzzyblooms.21/"
              target="_blank"
              rel="noreferrer noopener"
            >
              Follow new drops
            </a>
          </div>
        </header>

        <div className="shop-toolbar">
          <div className="shop-search">
            <Search size={17} />
            <input
              value={searchValue}
              onChange={(event) => {
                setSearchValue(event.target.value);
                setParam('q', event.target.value || null);
              }}
              placeholder="Search the shop…"
              aria-label="Search products"
            />
            {searchValue && (
              <button type="button" onClick={() => { setSearchValue(''); setParam('q', null); }} aria-label="Clear search">
                <X size={15} />
              </button>
            )}
          </div>

          <div className="shop-toolbar-actions">
            <button
              type="button"
              className={classNames('filter-toggle', filtersOpen && 'is-open')}
              onClick={() => setFiltersOpen((value) => !value)}
              aria-expanded={filtersOpen}
              aria-controls="shop-filters"
            >
              <SlidersHorizontal size={16} /> Filters
              {activeFilterCount > 0 && <span className="filter-count">{activeFilterCount}</span>}
            </button>
            <label className="sort-control">
              <span>Sort</span>
              <Select
                value={sort}
                onChange={(event) => setParam('sort', event.target.value)}
                aria-label="Sort products"
              >
                <option value="featured">Featured</option>
                <option value="newest">Newest</option>
                <option value="price-asc">Price: low to high</option>
                <option value="price-desc">Price: high to low</option>
              </Select>
              <ChevronDown size={14} className="sort-chevron" aria-hidden="true" />
            </label>
          </div>
        </div>

        <div className="shop-layout">
          {filtersOpen && (
            <button
              type="button"
              className="filter-backdrop"
              onClick={() => setFiltersOpen(false)}
              aria-label="Close filters"
            />
          )}
          <aside
            id="shop-filters"
            className={classNames('shop-filters', filtersOpen && 'is-open')}
            aria-label="Product filters"
            role={filtersOpen ? 'dialog' : undefined}
            aria-modal={filtersOpen || undefined}
          >
            <div className="filter-head">
              <h2>Filters</h2>
              <button type="button" className="filter-close" onClick={() => setFiltersOpen(false)} aria-label="Close filters">
                <X size={18} />
              </button>
            </div>

            <div className="filter-group">
              <h3>Collection</h3>
              <div className="filter-options">
                <button type="button" className={category === 'all' ? 'is-active' : ''} aria-pressed={category === 'all'} onClick={() => setParam('category', null)}>
                  All collections
                </button>
                {categories.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={category === item.slug ? 'is-active' : ''}
                    aria-pressed={category === item.slug}
                    onClick={() => setParam('category', item.slug)}
                  >
                    {item.title}
                  </button>
                ))}
              </div>
            </div>

            <div className="filter-group">
              <h3>Price</h3>
              <div className="filter-options">
                <button type="button" className={minParam === null && maxParam === null ? 'is-active' : ''} aria-pressed={minParam === null && maxParam === null} onClick={clearPrice}>
                  Any price
                </button>
                {PRICE_BANDS.map((band) => (
                  <button
                    key={band.label}
                    type="button"
                    className={Number(minParam) === band.min && Number(maxParam) === band.max ? 'is-active' : ''}
                    aria-pressed={Number(minParam) === band.min && Number(maxParam) === band.max}
                    onClick={() => {
                      const next = new URLSearchParams(params);
                      next.set('min', String(band.min));
                      next.set('max', String(band.max));
                      setParams(next, { replace: true });
                    }}
                  >
                    {band.label}
                  </button>
                ))}
              </div>
              <div className="price-inputs">
                <Input
                  type="number"
                  inputMode="numeric"
                  placeholder="Min"
                  aria-label="Minimum price"
                  value={minParam ?? ''}
                  onChange={(event) => setParam('min', event.target.value || null)}
                />
                <span>–</span>
                <Input
                  type="number"
                  inputMode="numeric"
                  placeholder="Max"
                  aria-label="Maximum price"
                  value={maxParam ?? ''}
                  onChange={(event) => setParam('max', event.target.value || null)}
                />
              </div>
            </div>

            <div className="filter-group">
              <h3>Availability</h3>
              <div className="filter-options">
                <button type="button" className={availability === 'all' ? 'is-active' : ''} aria-pressed={availability === 'all'} onClick={() => setParam('availability', null)}>All</button>
                <button type="button" className={availability === 'in-stock' ? 'is-active' : ''} aria-pressed={availability === 'in-stock'} onClick={() => setParam('availability', 'in-stock')}>In stock</button>
                <button type="button" className={availability === 'sold-out' ? 'is-active' : ''} aria-pressed={availability === 'sold-out'} onClick={() => setParam('availability', 'sold-out')}>Sold out</button>
              </div>
            </div>

            <Button variant="secondary" className="btn-block filter-clear" onClick={clearAll}>
              Clear all filters
            </Button>
          </aside>

          <div className="shop-results">
            {(activeFilterCount > 0 || priceLabel) && (
              <div className="active-filters">
                {category !== 'all' && (
                  <button type="button" onClick={() => setParam('category', null)}>
                    {categories.find((c) => c.slug === category)?.title ?? category} <X size={13} />
                  </button>
                )}
                {priceLabel && (
                  <button type="button" onClick={clearPrice}>
                    {priceLabel} <X size={13} />
                  </button>
                )}
                {availability !== 'all' && (
                  <button type="button" onClick={() => setParam('availability', null)}>
                    {availability === 'in-stock' ? 'In stock' : 'Sold out'} <X size={13} />
                  </button>
                )}
                {q && (
                  <button type="button" onClick={() => { setSearchValue(''); setParam('q', null); }}>
                    “{q}” <X size={13} />
                  </button>
                )}
                <button type="button" className="active-filters-clear" onClick={clearAll}>Clear all</button>
              </div>
            )}

            {!loading && filtered.length > 0 && (
              <p className="results-caption">
                Showing {filtered.length} of {products.length} handmade {products.length === 1 ? 'piece' : 'pieces'}
              </p>
            )}

            <ProductGrid
              products={filtered}
              loading={loading}
              skeletonCount={productCardCount}
              empty={
                <EmptyState
                  icon={<Flower2 size={26} />}
                  title={products.length === 0 ? 'The shop is being made' : 'No little things match those filters'}
                  description={
                    products.length === 0
                      ? 'No products are published yet. New handmade pieces will appear here once photos and prices are ready. You can still ask for a custom order.'
                      : 'Try widening the price range or clearing a filter. Custom orders are always open.'
                  }
                  action={
                    products.length === 0 ? (
                      <div className="inline-actions">
                        <Link to="/contact?topic=custom" className="btn btn-primary">Ask for a custom piece</Link>
                        <Link to="/about" className="btn btn-secondary">About the studio</Link>
                      </div>
                    ) : (
                      <div className="inline-actions">
                        <Button variant="primary" onClick={clearAll}>Clear filters</Button>
                        <Link to="/contact?topic=custom" className="btn btn-secondary">Custom order</Link>
                      </div>
                    )
                  }
                />
              }
            />
          </div>
        </div>
      </div>
    </div>
  );
}
