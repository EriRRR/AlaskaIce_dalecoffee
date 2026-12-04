export type MenuCategory = 'Cafés Fríos' | 'Frappés' | 'Sodas Italianas';
export type DrinkSize = string;
export type PostTag = 'Novedad' | 'Temporada' | 'Evento' | 'Promoción';

export interface DrinkSizeOption {
  label: string;
  price: number;
}

export interface MenuItem {
  id: string;
  name: string;
  category: MenuCategory;
  description: string;
  price16: number;
  price20: number;
  sizes: DrinkSizeOption[];
  available: boolean;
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

export const MENU_CATEGORIES: MenuCategory[] = [
  'Cafés Fríos',
  'Frappés',
  'Sodas Italianas',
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
  heroSubtitle:
    'Cafés fríos con carácter, frappés cremosos de galleta y sodas italianas con perlas explosivas.',
  heroImage: '/assets/aistudio/alaska-iced-latte-cutout.webp',
  specialtiesKicker: 'Lo más pedido en barra',
  specialtiesTitle: 'Tres bebidas que definen nuestra barra fría',
  specialtiesSubtitle:
    'Elige el tamaño disponible para ver el precio exacto en lempiras antes de visitarnos.',
  storyKicker: 'Nuestro emprendimiento',
  storyTitle: 'Nacimos combinando café hondureño con el frío que despierta',
  storyImage: '/assets/aistudio/alaska-ice-letrero.webp',
  pillar1Title: 'Café de altura preparado al instante',
  pillar1Body:
    'Usamos tueste medio de origen hondureño, extraído al momento y servido sobre hielo denso para conservar el cuerpo dulce del espresso sin que se agüe.',
  pillar2Title: 'Perlas explosivas y mezclas reales',
  pillar2Body:
    'Nuestras sodas italianas llevan concentrados frutales con perlas que estallan en boca, y cada frappé se bate con galleta troceada y crema fresca.',
  pillar3Title: 'Un espacio cercano, sin poses',
  pillar3Body:
    'Alaska Ice Dale Coffee nació para compartir buenas bebidas frías a precio justo, con un ambiente directo donde siempre eres bienvenido.',
  visitKicker: 'Visítanos',
  visitTitle: 'Pasa por tu vaso o cotiza tu evento',
  visitSubtitle:
    'Te esperamos todos los días en nuestra barra. También llevamos Alaska Ice a celebraciones, cumpleaños y reuniones de oficina.',
  locationLabel: 'Tegucigalpa, HN',
  address: 'Boulevard Morazán, Plaza Glacial, Local 4, Tegucigalpa, Honduras',
  addressReference: 'Referencia: Frente a la rotonda principal, con área de estacionamiento.',
  mapsUrl:
    'https://www.google.com/maps/search/?api=1&query=Boulevard+Morazan+Tegucigalpa+Honduras',
  hours: '09:00 — 21:00',
  showHours: true,
  whatsapp: '+504 9800-4520',
  instagram: '@alaskaice.hn',
};

export const INITIAL_MENU_SEED: MenuItem[] = [
  {
    id: 'alaska-iced-latte',
    name: 'Alaska Iced Latte',
    category: 'Cafés Fríos',
    description:
      'Doble carga de espresso arábica sobre hielo cristalino, leche cremosa y un toque sutil de caramelo tostado.',
    price16: 85,
    price20: 105,
    sizes: [
      { label: '16 oz', price: 85 },
      { label: '20 oz', price: 105 },
    ],
    available: true,
    featured: true,
    highlightNote: 'Favorito de la barra',
    imageUrl: '/assets/aistudio/alaska-iced-latte.webp',
    sortOrder: 1,
  },
  {
    id: 'frappe-oreo-mocha',
    name: 'Frappé Cookies & Mocha',
    category: 'Frappés',
    description:
      'Base helada de espresso y cacao oscuro, jarabe de chocolate en vaso, crema batida y trozos crujientes de galleta.',
    price16: 110,
    price20: 130,
    sizes: [
      { label: '16 oz', price: 110 },
      { label: '20 oz', price: 130 },
    ],
    available: true,
    featured: true,
    highlightNote: 'Textura cremosa',
    imageUrl: '/assets/aistudio/frappe-cookies-mocha.webp',
    sortOrder: 2,
  },
  {
    id: 'soda-italiana-perlas',
    name: 'Soda Italiana con Perlas Explosivas',
    category: 'Sodas Italianas',
    description:
      'Agua mineral gasificada con concentrado natural de fresa silvestre y doble porción de perlas explosivas de fresa y mango.',
    price16: 95,
    price20: 115,
    sizes: [
      { label: '16 oz', price: 95 },
      { label: '20 oz', price: 115 },
    ],
    available: true,
    featured: true,
    highlightNote: 'Sin cafeína / Refrescante',
    imageUrl: '/assets/aistudio/soda-italiana-perlas.webp',
    sortOrder: 3,
  },
];

export const INITIAL_POSTS_SEED: PostItem[] = [
  {
    id: 'lanzamiento-soda-perlas',
    title: 'Nueva combinación: Fresa Silvestre con doble perla explosiva',
    tag: 'Novedad',
    summary:
      'Ya disponible en nuestra barra de Boulevard Morazán. Sin cafeína, bien fría y preparada al instante.',
    imageUrl: '/assets/aistudio/soda-italiana-perlas.webp',
    publishedDate: '02 Dic 2026',
    published: true,
  },
  {
    id: 'barra-movil-eventos',
    title: 'Lleva la barra fría de Alaska Ice a tu próximo evento',
    tag: 'Evento',
    summary:
      'Armamos estaciones móviles de iced lattes, frappés y sodas italianas para reuniones de oficina, graduaciones y cumpleaños.',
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

const SEED_IMAGE_BY_ID: Record<string, string> = Object.fromEntries(
  INITIAL_MENU_SEED.filter((item) => Boolean(item.imageUrl)).map((item) => [
    item.id,
    item.imageUrl,
  ])
);

const CATEGORY_FALLBACK_IMAGE: Record<MenuCategory, string> = {
  'Cafés Fríos': '/assets/aistudio/alaska-iced-latte.webp',
  Frappés: '/assets/aistudio/frappe-cookies-mocha.webp',
  'Sodas Italianas': '/assets/aistudio/soda-italiana-perlas.webp',
};

export function resolveOptimizedImage(src: string): string {
  return OPTIMIZED_IMAGE_MAP[src] ?? src;
}

export function resolveDrinkImage(item: MenuItem): string {
  if (item.imageUrl && item.imageUrl.trim().length > 0) {
    return resolveOptimizedImage(item.imageUrl);
  }
  return SEED_IMAGE_BY_ID[item.id] ?? CATEGORY_FALLBACK_IMAGE[item.category];
}
