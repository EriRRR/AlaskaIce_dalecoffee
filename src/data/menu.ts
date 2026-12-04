export type MenuCategory = string;
export type DrinkSize = string;
export type PostTag = 'Novedad' | 'Temporada' | 'Evento' | 'Promoción';

export interface DrinkSizeOption {
  label: string;
  price: number;
}

export interface MenuCategoryGroup {
  id: string;
  name: string;
  subcategories: string[];
  sortOrder: number;
}

export interface MenuItem {
  id: string;
  name: string;
  category: MenuCategory;
  subcategory: string;
  description: string;
  price16: number;
  price20: number;
  sizes: DrinkSizeOption[];
  available: boolean;
  soldOut: boolean;
  featured: boolean;
  highlightNote: string;
  imageUrl: string;
  sortOrder: number;
}

export interface SiteConfig {
  heroKicker: string;
  heroTitle: string;
  heroSubtitle: string;
  heroImage: string;
  heroProductId: string;
  specialtiesKicker: string;
  specialtiesTitle: string;
  specialtiesSubtitle: string;
  storyKicker: string;
  storyTitle: string;
  storyImage: string;
  pillar1Title: string;
  pillar1Body: string;
  pillar2Title: string;
  pillar2Body: string;
  pillar3Title: string;
  pillar3Body: string;
  visitKicker: string;
  visitTitle: string;
  visitSubtitle: string;
  locationLabel: string;
  address: string;
  addressReference: string;
  mapsUrl: string;
  hours: string;
  showHours: boolean;
  whatsapp: string;
  instagram: string;
}

export interface PostItem {
  id: string;
  title: string;
  tag: PostTag;
  summary: string;
  imageUrl: string;
  publishedDate: string;
  published: boolean;
}

export interface MediaAsset {
  id: string;
  title: string;
  src: string;
}

export interface StaffMember {
  id: string;
  email: string;
  name: string;
  role: 'staff';
  active: boolean;
}

export type OrderSource = 'whatsapp' | 'barra';

export interface OrderEvent {
  id: string;
  itemId: string;
  itemName: string;
  sizeLabel: string;
  price: number;
  source: OrderSource;
  dayKey: string;
  createdAtMs: number;
}

export const LEGACY_BEBIDAS_SUBCATEGORIES: string[] = [
  'Cafés Fríos',
  'Frappés',
  'Sodas Italianas',
];

export const INITIAL_CATEGORY_SEED: MenuCategoryGroup[] = [
  {
    id: 'bebidas',
    name: 'Bebidas',
    subcategories: [...LEGACY_BEBIDAS_SUBCATEGORIES],
    sortOrder: 1,
  },
];

export const DEFAULT_SIZE_SUGGESTIONS: string[] = [
  '12 oz',
  '16 oz',
  '20 oz',
  '24 oz',
  'Único',
];

export const POST_TAGS: PostTag[] = ['Novedad', 'Temporada', 'Evento', 'Promoción'];

export const OPTIMIZED_IMAGE_MAP: Record<string, string> = {
  '/assets/aistudio/image_c4be6e7e.png': '/assets/aistudio/alaska-iced-latte.webp',
  '/assets/aistudio/image_f2695738.png': '/assets/aistudio/frappe-cookies-mocha.webp',
  '/assets/aistudio/image_e9bab20c.png': '/assets/aistudio/soda-italiana-perlas.webp',
  '/assets/aistudio/image_0e1f59a6.png': '/assets/aistudio/alaska-ice-letrero.webp',
  '/assets/aistudio/image_d6ad73fb.png': '/assets/aistudio/alaska-ice-logo-round.webp',
  '/src/assets/images/cold_brew_tonico_1796324377780.jpg':
    '/assets/aistudio/cold-brew-tonico.webp',
  '/src/assets/images/caramel_macchiato_ice_1796324377052.jpg':
    '/assets/aistudio/caramel-macchiato-ice.webp',
  '/src/assets/images/frappe_matcha_cream_1796324377340.jpg':
    '/assets/aistudio/frappe-matcha-cream.webp',
  '/src/assets/images/frappe_caramelo_espresso_1796324377939.jpg':
    '/assets/aistudio/frappe-caramelo-espresso.webp',
  '/src/assets/images/soda_mango_maracuya_1796324377807.jpg':
    '/assets/aistudio/soda-mango-maracuya.webp',
  '/src/assets/images/soda_mora_azul_1796324378452.jpg':
    '/assets/aistudio/soda-mora-azul.webp',
};

export const PRESET_GALLERY: Array<{ id: string; title: string; src: string }> = [
  {
    id: 'preset-iced-latte',
    title: 'Alaska Iced Latte',
    src: '/assets/aistudio/alaska-iced-latte.webp',
  },
  {
    id: 'preset-frappe-oreo',
    title: 'Frappé Cookies & Mocha',
    src: '/assets/aistudio/frappe-cookies-mocha.webp',
  },
  {
    id: 'preset-soda-perlas',
    title: 'Soda Italiana con Perlas Explosivas',
    src: '/assets/aistudio/soda-italiana-perlas.webp',
  },
  {
    id: 'preset-neon-sign',
    title: 'Letrero Luminoso Alaska Ice',
    src: '/assets/aistudio/alaska-ice-letrero.webp',
  },
];

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  heroKicker: 'Alaska Ice / Dale Coffee',
  heroTitle: 'Alaska Ice',
  heroSubtitle: 'Cafés fríos, frappés y sodas con perlas explosivas.',
  heroImage: '/assets/aistudio/alaska-iced-latte-cutout.webp',
  heroProductId: 'alaska-iced-latte',
  specialtiesKicker: 'Barra fría',
  specialtiesTitle: 'Favoritos de la casa',
  specialtiesSubtitle: 'Precios en lempiras según tamaño.',
  storyKicker: 'Sobre nosotros',
  storyTitle: 'Café hondureño frío al instante',
  storyImage: '/assets/aistudio/alaska-ice-letrero.webp',
  pillar1Title: 'Espresso recién molido',
  pillar1Body: 'Tueste medio hondureño servido sobre hielo denso.',
  pillar2Title: 'Sodas con perlas explosivas',
  pillar2Body: 'Fruta concentrada, agua mineral y perlas de sabores.',
  pillar3Title: 'Hecho en barra',
  pillar3Body: 'Bebidas frías preparadas al momento.',
  visitKicker: 'Visítanos',
  visitTitle: 'Pasa por tu bebida',
  visitSubtitle: 'Atendemos todos los días en barra y pedidos para llevar.',
  locationLabel: 'Monjarás, HN',
  address: 'Barrio El Centro, Monjarás, Choluteca, Honduras',
  addressReference: '',
  mapsUrl: '',
  hours: '09:00 — 21:00',
  showHours: true,
  whatsapp: '+504 9800-4520',
  instagram: '@alaskaice.hn',
};

export const INITIAL_MENU_SEED: MenuItem[] = [
  {
    id: 'alaska-iced-latte',
    name: 'Alaska Iced Latte',
    category: 'Bebidas',
    subcategory: 'Cafés Fríos',
    description: 'Doble espresso, leche fría, hielo y caramelo tostado.',
    price16: 85,
    price20: 105,
    sizes: [
      { label: '16 oz', price: 85 },
      { label: '20 oz', price: 105 },
    ],
    available: true,
    soldOut: false,
    featured: true,
    highlightNote: 'Más pedido',
    imageUrl: '/assets/aistudio/alaska-iced-latte.webp',
    sortOrder: 1,
  },
  {
    id: 'frappe-oreo-mocha',
    name: 'Frappé Cookies & Mocha',
    category: 'Bebidas',
    subcategory: 'Frappés',
    description: 'Espresso frío, cacao oscuro, crema batida y trozos de galleta.',
    price16: 110,
    price20: 130,
    sizes: [
      { label: '16 oz', price: 110 },
      { label: '20 oz', price: 130 },
    ],
    available: true,
    soldOut: false,
    featured: true,
    highlightNote: 'Con galleta',
    imageUrl: '/assets/aistudio/frappe-cookies-mocha.webp',
    sortOrder: 2,
  },
  {
    id: 'soda-italiana-perlas',
    name: 'Soda Italiana con Perlas Explosivas',
    category: 'Bebidas',
    subcategory: 'Sodas Italianas',
    description: 'Agua mineral con fresa y doble porción de perlas de fresa y mango.',
    price16: 95,
    price20: 115,
    sizes: [
      { label: '16 oz', price: 95 },
      { label: '20 oz', price: 115 },
    ],
    available: true,
    soldOut: false,
    featured: true,
    highlightNote: 'Sin cafeína',
    imageUrl: '/assets/aistudio/soda-italiana-perlas.webp',
    sortOrder: 3,
  },
];

export const INITIAL_POSTS_SEED: PostItem[] = [
  {
    id: 'lanzamiento-soda-perlas',
    title: 'Soda de fresa con doble perla explosiva',
    tag: 'Novedad',
    summary: 'Ya disponible en barra en 16 oz y 20 oz, bien fría y sin cafeína.',
    imageUrl: '/assets/aistudio/soda-italiana-perlas.webp',
    publishedDate: '02 Dic 2026',
    published: true,
  },
  {
    id: 'pedidos-para-llevar',
    title: 'Pedidos listos para recoger en barra',
    tag: 'Novedad',
    summary: 'Escríbenos por WhatsApp con tu tamaño favorito y pasa directo por tu vaso.',
    imageUrl: '/assets/aistudio/frappe-cookies-mocha.webp',
    publishedDate: '28 Nov 2026',
    published: true,
  },
];

export function formatHNL(amount: number): string {
  return `L ${amount.toFixed(0)}`;
}

export function getDrinkSizes(item: MenuItem): DrinkSizeOption[] {
  if (Array.isArray(item.sizes) && item.sizes.length > 0) {
    return item.sizes;
  }
  const fallback: DrinkSizeOption[] = [];
  if (item.price16 > 0) {
    fallback.push({ label: '16 oz', price: item.price16 });
  }
  if (item.price20 > 0 && item.price20 !== item.price16) {
    fallback.push({ label: '20 oz', price: item.price20 });
  } else if (fallback.length === 0) {
    fallback.push({ label: '16 oz', price: 85 });
  }
  return fallback;
}

export function getPriceForSize(item: MenuItem, size: string): number {
  const sizes = getDrinkSizes(item);
  const found = sizes.find(
    (entry) => entry.label.trim().toLowerCase() === size.trim().toLowerCase()
  );
  return found ? found.price : sizes[0].price;
}

export function hasSizeOption(item: MenuItem, size: string): boolean {
  const sizes = getDrinkSizes(item);
  return sizes.some(
    (entry) => entry.label.trim().toLowerCase() === size.trim().toLowerCase()
  );
}

export function getMinDrinkPrice(item: MenuItem): number {
  const sizes = getDrinkSizes(item);
  return sizes.reduce(
    (min, entry) => Math.min(min, entry.price),
    Number.POSITIVE_INFINITY
  );
}

export function getAllUniqueSizes(items: MenuItem[]): string[] {
  const seen = new Set<string>();
  const ordered: string[] = [];
  for (const item of items) {
    for (const entry of getDrinkSizes(item)) {
      const normalized = entry.label.trim();
      const key = normalized.toLowerCase();
      if (normalized && !seen.has(key)) {
        seen.add(key);
        ordered.push(normalized);
      }
    }
  }
  return ordered;
}

export function normalizeItemCategory(
  rawCategory: string,
  rawSubcategory?: string
): { category: string; subcategory: string } {
  const cat = rawCategory.trim();
  const sub = (rawSubcategory ?? '').trim();

  if (sub.length > 0) {
    return { category: cat || 'Bebidas', subcategory: sub };
  }

  const matchedLegacy = LEGACY_BEBIDAS_SUBCATEGORIES.find(
    (entry) => entry.toLowerCase() === cat.toLowerCase()
  );
  if (matchedLegacy) {
    return { category: 'Bebidas', subcategory: matchedLegacy };
  }

  return { category: cat || 'Bebidas', subcategory: '' };
}

export function formatItemCategoryPath(
  item: Pick<MenuItem, 'category' | 'subcategory'>
): string {
  return item.subcategory ? `${item.category} / ${item.subcategory}` : item.category;
}

export function mergeCategoriesWithItems(
  categories: MenuCategoryGroup[],
  items: MenuItem[]
): MenuCategoryGroup[] {
  const byKey = new Map<string, MenuCategoryGroup>();

  for (const cat of categories) {
    const cleanName = cat.name.trim();
    if (!cleanName) continue;
    const key = cleanName.toLowerCase();
    byKey.set(key, {
      id: cat.id,
      name: cleanName,
      subcategories: [...cat.subcategories],
      sortOrder: cat.sortOrder,
    });
  }

  for (const item of items) {
    const { category, subcategory } = normalizeItemCategory(item.category, item.subcategory);
    const key = category.toLowerCase();
    let group = byKey.get(key);
    if (!group) {
      group = {
        id: `auto-${key.replace(/[^a-z0-9]+/g, '-')}`,
        name: category,
        subcategories: [],
        sortOrder: byKey.size + 10,
      };
      byKey.set(key, group);
    }
    if (
      subcategory &&
      !group.subcategories.some((s) => s.toLowerCase() === subcategory.toLowerCase())
    ) {
      group.subcategories.push(subcategory);
    }
  }

  return Array.from(byKey.values()).sort(
    (a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name)
  );
}

const SEED_IMAGE_BY_ID: Record<string, string> = Object.fromEntries(
  INITIAL_MENU_SEED.filter((item) => Boolean(item.imageUrl)).map((item) => [
    item.id,
    item.imageUrl,
  ])
);

const CATEGORY_FALLBACK_IMAGE: Record<string, string> = {
  'Cafés Fríos': '/assets/aistudio/alaska-iced-latte.webp',
  Frappés: '/assets/aistudio/frappe-cookies-mocha.webp',
  'Sodas Italianas': '/assets/aistudio/soda-italiana-perlas.webp',
  Bebidas: '/assets/aistudio/alaska-iced-latte.webp',
};

export const HERO_CUTOUT_IMAGE_MAP: Record<string, string> = {
  '/assets/aistudio/alaska-iced-latte.webp': '/assets/aistudio/alaska-iced-latte-cutout.webp',
  '/assets/aistudio/image_c4be6e7e.png': '/assets/aistudio/alaska-iced-latte-cutout.webp',
  '/assets/aistudio/frappe-cookies-mocha.webp': '/assets/aistudio/frappe-cookies-mocha-cutout.webp',
  '/assets/aistudio/image_f2695738.png': '/assets/aistudio/frappe-cookies-mocha-cutout.webp',
  '/assets/aistudio/soda-italiana-perlas.webp': '/assets/aistudio/soda-italiana-perlas-cutout.webp',
  '/assets/aistudio/image_e9bab20c.png': '/assets/aistudio/soda-italiana-perlas-cutout.webp',
  '/assets/aistudio/caramel-macchiato-ice.webp': '/assets/aistudio/caramel-macchiato-ice-cutout.webp',
  '/src/assets/images/caramel_macchiato_ice_1796324377052.jpg':
    '/assets/aistudio/caramel-macchiato-ice-cutout.webp',
  '/assets/aistudio/cold-brew-tonico.webp': '/assets/aistudio/cold-brew-tonico-cutout.webp',
  '/src/assets/images/cold_brew_tonico_1796324377780.jpg':
    '/assets/aistudio/cold-brew-tonico-cutout.webp',
  '/assets/aistudio/frappe-caramelo-espresso.webp':
    '/assets/aistudio/frappe-caramelo-espresso-cutout.webp',
  '/src/assets/images/frappe_caramelo_espresso_1796324377939.jpg':
    '/assets/aistudio/frappe-caramelo-espresso-cutout.webp',
  '/assets/aistudio/frappe-matcha-cream.webp': '/assets/aistudio/frappe-matcha-cream-cutout.webp',
  '/src/assets/images/frappe_matcha_cream_1796324377340.jpg':
    '/assets/aistudio/frappe-matcha-cream-cutout.webp',
  '/assets/aistudio/soda-mango-maracuya.webp': '/assets/aistudio/soda-mango-maracuya-cutout.webp',
  '/src/assets/images/soda_mango_maracuya_1796324377807.jpg':
    '/assets/aistudio/soda-mango-maracuya-cutout.webp',
  '/assets/aistudio/soda-mora-azul.webp': '/assets/aistudio/soda-mora-azul-cutout.webp',
  '/src/assets/images/soda_mora_azul_1796324378452.jpg':
    '/assets/aistudio/soda-mora-azul-cutout.webp',
};

export function resolveOptimizedImage(src: string): string {
  return OPTIMIZED_IMAGE_MAP[src] ?? src;
}

export function resolveHeroCutoutImage(src: string): string {
  const trimmed = src.trim();
  if (!trimmed) return '/assets/aistudio/alaska-iced-latte-cutout.webp';
  const optimized = resolveOptimizedImage(trimmed);
  return (
    HERO_CUTOUT_IMAGE_MAP[trimmed] ??
    HERO_CUTOUT_IMAGE_MAP[optimized] ??
    optimized
  );
}

export function resolveDrinkImage(item: MenuItem): string {
  if (item.imageUrl && item.imageUrl.trim().length > 0) {
    return resolveOptimizedImage(item.imageUrl);
  }
  return (
    SEED_IMAGE_BY_ID[item.id] ??
    CATEGORY_FALLBACK_IMAGE[item.subcategory] ??
    CATEGORY_FALLBACK_IMAGE[item.category] ??
    '/assets/aistudio/alaska-iced-latte.webp'
  );
}

export function resolveHeroProductImage(item: MenuItem): string {
  const drinkImg = resolveDrinkImage(item);
  return resolveHeroCutoutImage(drinkImg);
}
