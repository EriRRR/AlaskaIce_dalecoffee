export type MenuCategory = 'Cafés Fríos' | 'Frappés' | 'Sodas Italianas';
export type DrinkSize = '16 oz' | '20 oz';
export type PostTag = 'Novedad' | 'Temporada' | 'Evento' | 'Promoción';

export interface MenuItem {
  id: string;
  name: string;
  category: MenuCategory;
  description: string;
  price16: number;
  price20: number;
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
  address: string;
  addressReference: string;
  mapsUrl: string;
  hours: string;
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

export const POST_TAGS: PostTag[] = ['Novedad', 'Temporada', 'Evento', 'Promoción'];

export const PRESET_GALLERY: Array<{ id: string; title: string; src: string }> = [
  {
    id: 'preset-iced-latte',
    title: 'Alaska Iced Latte (Vaso clásico)',
    src: '/assets/aistudio/image_c4be6e7e.png',
  },
  {
    id: 'preset-frappe-oreo',
    title: 'Frappé Cookies & Mocha',
    src: '/assets/aistudio/image_f2695738.png',
  },
  {
    id: 'preset-soda-perlas',
    title: 'Soda Italiana con Perlas Explosivas',
    src: '/assets/aistudio/image_e9bab20c.png',
  },
  {
    id: 'preset-neon-sign',
    title: 'Letrero Luminoso Alaska Ice',
    src: '/assets/aistudio/image_0e1f59a6.png',
  },
];

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  heroKicker: 'Alaska Ice · Dale Coffee',
  heroTitle: 'Más que café, es actitud bajo cero.',
  heroSubtitle:
    'Cafés fríos con carácter, frappés cremosos de galleta y sodas italianas con perlas explosivas. Un emprendimiento hecho para refrescar tu día en nuestra barra.',
  heroImage: '/assets/aistudio/image_c4be6e7e.png',
  specialtiesKicker: 'Lo más pedido en barra',
  specialtiesTitle: 'Tres bebidas que definen nuestra barra fría',
  specialtiesSubtitle:
    'Cambia entre 16 oz y 20 oz para ver el precio exacto en lempiras antes de visitarnos.',
  storyKicker: 'Nuestro emprendimiento',
  storyTitle: 'Nacimos combinando café hondureño con el frío que despierta',
  storyImage: '/assets/aistudio/image_0e1f59a6.png',
  pillar1Title: 'Café de altura preparado al instante',
  pillar1Body:
    'Usamos tueste medio de origen hondureño, extraído al momento y servido sobre hielo denso para conservar el cuerpo dulce del espresso sin que se agüe.',
  pillar2Title: 'Perlas explosivas y mezclas reales',
  pillar2Body:
    'Nuestras sodas italianas llevan concentrados frutales con perlas que estallan en boca, y cada frappé se bate con galleta troceada y crema fresca.',
  pillar3Title: 'Un espacio cercano, sin poses',
  pillar3Body:
    'Alaska Ice · Dale Coffee nació para compartir buenas bebidas frías a precio justo, con un ambiente directo donde siempre eres bienvenido.',
  visitKicker: 'Visítanos',
  visitTitle: 'Pasa por tu vaso o cotiza tu evento',
  visitSubtitle:
    'Te esperamos todos los días en nuestra barra. También llevamos Alaska Ice a celebraciones, cumpleaños y reuniones de oficina.',
  address: 'Boulevard Morazán, Plaza Glacial, Local 4, Tegucigalpa, Honduras',
  addressReference: 'Referencia: Frente a la rotonda principal, con área de estacionamiento.',
  mapsUrl:
    'https://www.google.com/maps/search/?api=1&query=Boulevard+Morazan+Tegucigalpa+Honduras',
  hours: 'Lunes a domingo · 09:00 a 21:00 hrs',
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
    available: true,
    featured: true,
    highlightNote: 'Favorito de la barra',
    imageUrl: '/assets/aistudio/image_c4be6e7e.png',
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
    available: true,
    featured: true,
    highlightNote: 'Textura cremosa',
    imageUrl: '/assets/aistudio/image_f2695738.png',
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
    available: true,
    featured: true,
    highlightNote: 'Sin cafeína · Refrescante',
    imageUrl: '/assets/aistudio/image_e9bab20c.png',
    sortOrder: 3,
  },
  {
    id: 'cold-brew-tonico',
    name: 'Cold Brew Tónico Cítrico',
    category: 'Cafés Fríos',
    description:
      'Extracción en frío de 16 horas servida con agua tónica premium y piel fresca de naranja.',
    price16: 95,
    price20: 115,
    available: true,
    featured: false,
    highlightNote: '',
    imageUrl: '',
    sortOrder: 4,
  },
  {
    id: 'americano-glacial',
    name: 'Americano Glacial',
    category: 'Cafés Fríos',
    description:
      'Espresso doble de tueste medio servido al instante sobre cubos de hielo de fusión lenta.',
    price16: 70,
    price20: 85,
    available: true,
    featured: false,
    highlightNote: '',
    imageUrl: '',
    sortOrder: 5,
  },
  {
    id: 'caramel-macchiato-ice',
    name: 'Caramel Macchiato Ice',
    category: 'Cafés Fríos',
    description:
      'Leche fría texturizada, vainilla natural, espresso en capas y caramelo salado.',
    price16: 95,
    price20: 115,
    available: true,
    featured: false,
    highlightNote: '',
    imageUrl: '',
    sortOrder: 6,
  },
  {
    id: 'frappe-matcha-cream',
    name: 'Frappé Matcha Cream',
    category: 'Frappés',
    description:
      'Té verde matcha ceremonial batido con hielo fino, leche sedosa y corona de crema batida.',
    price16: 115,
    price20: 135,
    available: true,
    featured: false,
    highlightNote: '',
    imageUrl: '',
    sortOrder: 7,
  },
  {
    id: 'frappe-caramelo-espresso',
    name: 'Frappé Caramelo & Espresso',
    category: 'Frappés',
    description:
      'Mezcla cremosa de café tostado, toffee artesanal y crema batida ligera.',
    price16: 105,
    price20: 125,
    available: true,
    featured: false,
    highlightNote: '',
    imageUrl: '',
    sortOrder: 8,
  },
  {
    id: 'soda-mango-maracuya',
    name: 'Soda de Mango & Maracuyá',
    category: 'Sodas Italianas',
    description:
      'Pulpa tropical burbujeante sobre hielo picado con perlas explosivas de lichi.',
    price16: 95,
    price20: 115,
    available: true,
    featured: false,
    highlightNote: '',
    imageUrl: '',
    sortOrder: 9,
  },
  {
    id: 'soda-mora-azul',
    name: 'Soda Mora Azul Glacial',
    category: 'Sodas Italianas',
    description:
      'Notas cítricas de mora azul y limón amarillo con perlas explosivas de manzana verde.',
    price16: 95,
    price20: 115,
    available: true,
    featured: false,
    highlightNote: '',
    imageUrl: '',
    sortOrder: 10,
  },
];

export const INITIAL_POSTS_SEED: PostItem[] = [
  {
    id: 'lanzamiento-soda-perlas',
    title: 'Nueva combinación: Fresa Silvestre con doble perla explosiva',
    tag: 'Novedad',
    summary:
      'Ya disponible en nuestra barra de Boulevard Morazán en vasos de 16 oz y 20 oz. Sin cafeína, bien fría y preparada al instante.',
    imageUrl: '/assets/aistudio/image_e9bab20c.png',
    publishedDate: '02 Dic 2026',
    published: true,
  },
  {
    id: 'barra-movil-eventos',
    title: 'Lleva la barra fría de Alaska Ice a tu próximo evento',
    tag: 'Evento',
    summary:
      'Armamos estaciones móviles de iced lattes, frappés y sodas italianas para reuniones de oficina, graduaciones y cumpleaños.',
    imageUrl: '/assets/aistudio/image_f2695738.png',
    publishedDate: '28 Nov 2026',
    published: true,
  },
];

export function formatHNL(amount: number): string {
  return `L ${amount.toFixed(0)}`;
}

export function getPriceForSize(item: MenuItem, size: DrinkSize): number {
  return size === '16 oz' ? item.price16 : item.price20;
}
