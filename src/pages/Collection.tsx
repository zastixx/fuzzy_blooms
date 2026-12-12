import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Flower2 } from 'lucide-react';
import { useStore } from '../lib/store';
import { ProductGrid } from '../components/product/ProductGrid';
import { BloomArt } from '../components/product/BloomArt';
import { EmptyState, Select } from '../components/ui';
import { usePageMeta } from '../lib/seo';
import { formatINR } from '../lib/utils';

export default function Collection() {
  const { slug = '' } = useParams();
  const { categories, products, loading } = useStore();
  const [sort, setSort] = useState('featured');
  const category = categories.find((item) => item.slug === slug);

  usePageMeta({
    title: category ? `${category.title} — Handmade by Fuzzy Blooms` : 'Collection',
    description:
      category?.description ||
      'Explore handmade fuzzy-wire flowers, accessories and gifts from Fuzzy Blooms.',
    path: `/collections/${slug}`,
    noindex: !category && !loading,
  });

  const list = useMemo(() => {
    const scoped = products.filter((p) => p.category?.slug === slug);
    return [...scoped].sort((a, b) => {
      if (sort === 'price-asc') return (a.price ?? Infinity) - (b.price ?? Infinity);
      if (sort === 'price-desc') return (b.price ?? -1) - (a.price ?? -1);
      if (sort === 'newest') return b.created_at.localeCompare(a.created_at);
      return Number(b.bestseller) - Number(a.bestseller) || Number(b.featured) - Number(a.featured);
    });
  }, [products, slug, sort]);

  if (!loading && !category) {
    return (
      <div className="page container">
        <EmptyState
          icon={<Flower2 size={26} />}
          title="This collection doesn’t exist"
          description="The link may be old, or the collection may have been renamed. Browse the shop instead."
          action={<Link to="/shop" className="btn btn-primary">Back to the shop</Link>}
        />
      </div>
    );
  }

  const variant = slug === 'accessories' ? 'clips' : slug === 'seasonal-gifts' ? 'mini-tree' : 'bouquet';
  const lowestPrice = list.reduce<number | null>((lowest, product) => {
    if (product.price === null) return lowest;
    if (lowest === null) return product.price;
    return Math.min(lowest, product.price);
  }, null);

  return (
    <div className="page collection-page">
      <div className="container">
        <nav className="breadcrumbs" aria-label="Breadcrumb">
          <Link to="/">Home</Link>
          <span aria-hidden="true">/</span>
          <Link to="/shop">Shop</Link>
          <span aria-hidden="true">/</span>
          <span>{category?.title ?? 'Collection'}</span>
        </nav>

        <header className="collection-hero">
          <div className="collection-hero-copy">
            <p className="eyebrow"><Flower2 size={14} /> A Fuzzy Blooms collection</p>
            <h1 className="page-title">{category?.title ?? 'Collection'}</h1>
            <p className="page-lede">{category?.description}</p>
            <div className="collection-hero-meta">
              <span>{loading ? 'Loading…' : `${list.length} ${list.length === 1 ? 'piece' : 'pieces'}`}</span>
              {lowestPrice !== null && <span>From {formatINR(lowestPrice)}</span>}
              <span>Handmade to order</span>
            </div>
            <Link to="/contact?topic=custom" className="text-link">
              Want it customised? Start here <ArrowRight size={15} />
            </Link>
          </div>
          <div className="collection-hero-art">
            {category?.banner_image_url ? (
              <img src={category.banner_image_url} alt={category.title} />
            ) : (
              <BloomArt seed={`collection-hero-${slug}`} category={slug} variant={variant} />
            )}
            <span className="collection-hero-stamp">fuzzy blooms · handmade</span>
          </div>
        </header>

        <div className="collection-toolbar">
          <p className="results-caption">Every piece is shaped by hand, so no two are exactly alike.</p>
          <label className="sort-control">
            <span>Sort</span>
            <Select value={sort} onChange={(event) => setSort(event.target.value)} aria-label="Sort collection">
              <option value="featured">Featured</option>
              <option value="newest">Newest</option>
              <option value="price-asc">Price: low to high</option>
              <option value="price-desc">Price: high to low</option>
            </Select>
          </label>
        </div>

        <ProductGrid
          products={list}
          loading={loading}
          skeletonCount={6}
          empty={
            <EmptyState
              icon={<Flower2 size={26} />}
              title="This collection is still being made"
              description="New pieces are added once photos and prices are ready. Follow the studio on Instagram or ask about a custom order in this collection."
              action={
                <div className="inline-actions">
                  <Link to="/contact?topic=custom" className="btn btn-primary">Start a custom order</Link>
                  <Link to="/shop" className="btn btn-secondary">Shop all</Link>
                </div>
              }
            />
          }
        />

        <div className="collection-footer-nav">
          <Link to="/shop" className="text-link"><ArrowLeft size={15} /> Back to the full shop</Link>
          <Link to="/contact?topic=custom" className="btn btn-secondary">Ask about a custom piece</Link>
        </div>
      </div>
    </div>
  );
}
