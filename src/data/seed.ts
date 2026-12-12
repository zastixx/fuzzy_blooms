import type {
  Category,
  HomepageContent,
  Product,
  StoreSettings,
} from '../lib/types';

const CREATED = '2026-12-11T09:00:00.000Z';

export const SEED_CATEGORIES: Category[] = [
  {
    id: 'cat_flowers',
    slug: 'flowers',
    title: 'Forever Flowers',
    description:
      'Handmade fuzzy-wire blooms, single stems and customised bouquets made to keep.',
    banner_image_url: null,
    featured: true,
    display_order: 1,
    created_at: CREATED,
    updated_at: CREATED,
  },
  {
    id: 'cat_accessories',
    slug: 'accessories',
    title: 'Cute Accessories',
    description:
      'Fuzzy floral hair clips, handmade phone covers and little wearable blooms.',
    banner_image_url: null,
    featured: true,
    display_order: 2,
    created_at: CREATED,
    updated_at: CREATED,
  },
  {
    id: 'cat_seasonal',
    slug: 'seasonal-gifts',
    title: 'Seasonal Gifts',
    description:
      'Personalised Christmas trees, mini decorations and handmade seasonal gifting.',
    banner_image_url: null,
    featured: true,
    display_order: 3,
    created_at: CREATED,
    updated_at: CREATED,
  },
];

type SeedProduct = Pick<
  Product,
  | 'name'
  | 'slug'
  | 'category_id'
  | 'description'
  | 'instagram_source_url'
  | 'customization_enabled'
  | 'customization_label'
>;

const productSeeds: SeedProduct[] = [
  {
    name: 'Forever Flower Single Stem',
    slug: 'forever-flower-single-stem',
    category_id: 'cat_flowers',
    description: 'A handmade fuzzy-wire flower designed to last.',
    instagram_source_url: 'https://www.instagram.com/p/DYxJHK1PTDM/',
    customization_enabled: false,
    customization_label: '',
  },
  {
    name: 'Custom Forever Bouquet',
    slug: 'custom-forever-bouquet',
    category_id: 'cat_flowers',
    description: 'A customised handmade bouquet for memorable gifting.',
    instagram_source_url: 'https://www.instagram.com/p/DgpmDGWggS0/',
    customization_enabled: true,
    customization_label: 'Tell us your colours, flowers and gifting note',
  },
  {
    name: 'Forever Flower Desk Buddy',
    slug: 'forever-flower-desk-buddy',
    category_id: 'cat_flowers',
    description: 'A cute handmade floral addition to a desk or room.',
    instagram_source_url: 'https://www.instagram.com/p/DYxJHK1PTDM/',
    customization_enabled: false,
    customization_label: '',
  },
  {
    name: 'Fuzzy Floral Hair Clips',
    slug: 'fuzzy-floral-hair-clips',
    category_id: 'cat_accessories',
    description: 'Handmade fuzzy floral hair accessories.',
    instagram_source_url: 'https://www.instagram.com/p/Dgu3DlOAvZM/',
    customization_enabled: false,
    customization_label: '',
  },
  {
    name: 'Handmade Fuzzy Phone Cover',
    slug: 'handmade-fuzzy-phone-cover',
    category_id: 'cat_accessories',
    description: 'A handmade fuzzy-wire phone cover.',
    instagram_source_url: 'https://www.instagram.com/p/DgsYce_ksnK/',
    customization_enabled: true,
    customization_label: 'Tell us your phone model and colour palette',
  },
  {
    name: 'Personalised Photo Christmas Tree',
    slug: 'personalised-photo-christmas-tree',
    category_id: 'cat_seasonal',
    description: 'A personalised handmade Christmas tree featuring photos.',
    instagram_source_url: 'https://www.instagram.com/p/Dgz5OjgBAna/',
    customization_enabled: true,
    customization_label: 'Share the photos and names to include',
  },
  {
    name: 'Mini Fuzzy Christmas Tree',
    slug: 'mini-fuzzy-christmas-tree',
    category_id: 'cat_seasonal',
    description:
      'A handmade mini Christmas decoration for gifting or desk decor.',
    instagram_source_url: 'https://www.instagram.com/p/Dgm5gq5o5JQ/',
    customization_enabled: false,
    customization_label: '',
  },
];

export const SEED_PRODUCTS: Product[] = productSeeds.map((p, i) => ({
  id: `prod_${i + 1}`,
  name: p.name,
  slug: p.slug,
  description: p.description,
  category_id: p.category_id,
  price: null,
  compare_at_price: null,
  sku: '',
  inventory: 0,
  low_stock_threshold: 3,
  active: false,
  featured: false,
  bestseller: false,
  seo_title: '',
  seo_description: '',
  instagram_source_url: p.instagram_source_url,
  customization_enabled: p.customization_enabled,
  customization_label: p.customization_label,
  created_at: CREATED,
  updated_at: CREATED,
  images: [],
  variants: [],
}));

export const SEED_SETTINGS: StoreSettings = {
  id: 'default',
  store_name: 'Fuzzy Blooms',
  logo_url: null,
  contact_email: null,
  whatsapp_number: null,
  instagram_url: 'https://www.instagram.com/fuzzyblooms.21/',
  shipping_fee: null,
  free_shipping_threshold: null,
  shipping_message:
    'Pan-India shipping. Shipping charges are confirmed before payment is taken.',
  currency: 'INR',
  payment_provider: 'none',
  payment_note:
    'Online payment is not configured yet. Orders placed on this site are saved as order requests — no money is charged.',
  return_policy: '',
  cancellation_policy: '',
};

export const SEED_HOMEPAGE: HomepageContent = {
  announcement: {
    enabled: true,
    messages: [
      'Handmade with love',
      'Pan-India shipping',
      'Custom orders welcome',
      'Flowers that never wilt',
    ],
  },
  hero: {
    eyebrow: 'Handmade fuzzy-wire flowers',
    title: 'Flowers that never wilt.',
    subtitle: 'Little handmade things. Big forever feelings.',
    primary_cta_label: 'Shop Forever Flowers',
    primary_cta_href: '/collections/flowers',
    secondary_cta_label: 'Explore Gifts',
    secondary_cta_href: '/shop',
    image_url: null,
    badge: 'Handmade petal by petal',
  },
  featured_collection_slugs: ['flowers', 'accessories', 'seasonal-gifts'],
  featured_product_ids: [],
  story: {
    title: 'Handmade petal by petal.',
    body: 'Fuzzy Blooms began with a simple idea: gifting something that stays. Every bloom is shaped by hand from fuzzy wire — petal by petal, stem by stem — then turned into bouquets, hair clips and little seasonal keepsakes. No two pieces are quite the same, and that is the point.',
    image_url: null,
  },
  promo_banners: [
    {
      id: 'promo_custom',
      title: 'Made for your person.',
      subtitle:
        'Customised bouquets, colours and gifting notes for the moments you want to keep.',
      cta_label: 'Start a custom order',
      cta_href: '/contact?topic=custom',
      image_url: null,
      tone: 'pink',
    },
    {
      id: 'promo_seasonal',
      title: 'Little seasonal keepsakes.',
      subtitle:
        'Personalised trees, mini decorations and tiny handmade gifts for the festive corner.',
      cta_label: 'Explore seasonal gifts',
      cta_href: '/collections/seasonal-gifts',
      image_url: null,
      tone: 'blue',
    },
  ],
  instagram: {
    title: 'From the Fuzzy Blooms feed',
    subtitle: 'New little blooms, studio peeks and custom pieces, straight from Instagram.',
    items: [
      {
        id: 'ig_1',
        caption: 'Forever flowers',
        url: 'https://www.instagram.com/p/DYxJHK1PTDM/',
        image_url: null,
      },
      {
        id: 'ig_2',
        caption: 'Fuzzy floral hair clips',
        url: 'https://www.instagram.com/p/Dgu3DlOAvZM/',
        image_url: null,
      },
      {
        id: 'ig_3',
        caption: 'Personalised photo Christmas tree',
        url: 'https://www.instagram.com/p/Dgz5OjgBAna/',
        image_url: null,
      },
      {
        id: 'ig_4',
        caption: 'Mini fuzzy Christmas trees',
        url: 'https://www.instagram.com/p/Dgm5gq5o5JQ/',
        image_url: null,
      },
    ],
  },
  footer: {
    note: 'Handmade fuzzy-wire flowers, accessories and little gifts. Made in India.',
    signature: 'Fuzzy Blooms',
  },
};
