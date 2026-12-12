import { useMemo } from 'react';
import Hero from '../components/home/Hero';
import {
  Bestsellers,
  CustomOrderSection,
  FaqPreview,
  FeaturedCollections,
  FinalCta,
  InstagramSection,
  PromoBanners,
  StorySection,
  ValueMarquee,
} from '../components/home/HomeSections';
import type { GalleryItem } from '../components/home/galleryTypes';
import { useStore } from '../lib/store';
import { usePageMeta } from '../lib/seo';
import { formatINR } from '../lib/utils';
import { siteUrl } from '../lib/supabase';

const CATEGORY_VARIANTS: Record<string, string> = {
  flowers: 'bouquet',
  accessories: 'clips',
  'seasonal-gifts': 'mini-tree',
};

export default function Home() {
  const { products, categories, homepage, settings } = useStore();

  usePageMeta({
    title: 'Fuzzy Blooms — Flowers that never wilt',
    description:
      'Handmade fuzzy-wire flowers, accessories and seasonal gifts. Customised bouquets, made petal by petal and shipped across India.',
    path: '/',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: settings?.store_name || 'Fuzzy Blooms',
      url: siteUrl || undefined,
      sameAs: settings?.instagram_url ? [settings.instagram_url] : undefined,
      description:
        'Handmade fuzzy-wire flowers, accessories and seasonal gifts made in India.',
    },
  });

  const featuredProducts = useMemo(
    () =>
      products
        .filter((p) => p.active && p.featured)
        .concat(products.filter((p) => p.active && !p.featured))
        .slice(0, 4),
    [products]
  );

  const heroItems = useMemo<GalleryItem[]>(() => {
    const productItems: GalleryItem[] = featuredProducts.slice(0, 4).map((product) => ({
      id: `product-${product.id}`,
      title: product.name,
      subtitle: product.price === null ? 'Price on request' : formatINR(product.price),
      image: product.images[0]?.url ?? null,
      accent: product.category?.slug === 'seasonal-gifts' ? '#F7E9D7' : '#F9D9E1',
      href: `/products/${product.slug}`,
      kicker: product.category?.title ?? 'Handmade',
    }));

    const featuredSlugs = homepage?.featured_collection_slugs ?? [];
    const ordered = [
      ...featuredSlugs
        .map((slug) => categories.find((category) => category.slug === slug))
        .filter((c): c is NonNullable<typeof c> => Boolean(c)),
      ...categories.filter((c) => !featuredSlugs.includes(c.slug)),
    ];
    const categoryItems: GalleryItem[] = ordered.map((category) => ({
      id: `category-${category.id}`,
      title: category.title,
      subtitle: category.description,
      image: category.banner_image_url,
      accent:
        category.slug === 'accessories'
          ? '#DDEFF7'
          : category.slug === 'seasonal-gifts'
            ? '#F7E9D7'
            : '#F9D9E1',
      href: `/collections/${category.slug}`,
      kicker: 'Collection',
    }));

    const all = [...productItems, ...categoryItems];
    return all.slice(0, 6);
  }, [featuredProducts, categories, homepage]);

  return (
    <>
      <Hero items={heroItems} />
      <ValueMarquee />
      <FeaturedCollections />
      <Bestsellers />
      <PromoBanners />
      <StorySection />
      <CustomOrderSection />
      <InstagramSection />
      <FaqPreview />
      <FinalCta />
    </>
  );
}
