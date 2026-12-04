import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  DEFAULT_SITE_CONFIG,
  DrinkSizeOption,
  INITIAL_MENU_SEED,
  INITIAL_POSTS_SEED,
  MediaAsset,
  MenuCategory,
  MenuItem,
  PostItem,
  PostTag,
  SiteConfig,
  StaffMember,
} from '../data/menu';
import {
  OperationType,
  db,
  handleFirestoreError,
  isAuthorizedEmail,
} from '../lib/firebase';

export interface StaffStatus {
  isOwner: boolean;
  isStaff: boolean;
}

export interface MenuItemInput {
  name: string;
  category: MenuCategory;
  description: string;
  sizes: DrinkSizeOption[];
  available: boolean;
  featured: boolean;
  highlightNote: string;
  imageUrl: string;
  sortOrder: number;
}

export interface PostItemInput {
  title: string;
  tag: PostTag;
  summary: string;
  imageUrl: string;
  publishedDate: string;
  published: boolean;
}

export function emailToDocId(email: string): string {
  return email
    .trim()
    .toLowerCase()
    .replace(/@/g, '__at__')
    .replace(/\./g, '_');
}

function slugifyId(text: string, fallback = 'item'): string {
  const base = text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  const suffix = Math.random().toString(36).slice(2, 6);
  return `${base || fallback}-${suffix}`;
}

export function validateImageUrlOrEmpty(val: string): string {
  const trimmed = val.trim();
  if (!trimmed) return '';
  const validLocal =
    /^\/assets\/aistudio\/[a-zA-Z0-9_\-]+\.(png|jpg|jpeg|webp)$/.test(trimmed) ||
    /^\/src\/assets\/images\/[a-zA-Z0-9_\-]+\.(png|jpg|jpeg|webp)$/.test(trimmed);
  const validHttps = /^https:\/\/[^\s]+$/.test(trimmed);
  const validData = /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(trimmed);
  if (!validLocal && !validHttps && !validData) {
    throw new Error(
      'La imagen debe ser una foto subida, una imagen del catálogo o una URL https:// válida.'
    );
  }
  if (trimmed.length > 400000) {
    throw new Error('La imagen supera el límite permitido.');
  }
  return trimmed;
}

export async function verifyStaffRole(user: User | null): Promise<StaffStatus> {
  if (!user || !user.emailVerified || !user.email) {
    return { isOwner: false, isStaff: false };
  }
  const normalized = user.email.trim().toLowerCase();
  if (isAuthorizedEmail(normalized)) {
    return { isOwner: true, isStaff: true };
  }
  try {
    const snap = await getDoc(doc(db, 'staff', emailToDocId(normalized)));
    if (snap.exists() && snap.data()?.active === true) {
      return { isOwner: false, isStaff: true };
    }
    return { isOwner: false, isStaff: false };
  } catch {
    return { isOwner: false, isStaff: false };
  }
}

/* ---------------- SITE CONFIG ---------------- */

export function subscribeToSiteConfig(
  onData: (config: SiteConfig, fromCloud: boolean) => void,
  onError: (err: Error) => void
): () => void {
  return onSnapshot(
    doc(db, 'siteConfig', 'main'),
    (snap) => {
      if (!snap.exists()) {
        onData(DEFAULT_SITE_CONFIG, false);
        return;
      }
      const d = snap.data();
      onData(
        {
          heroKicker: String(d.heroKicker ?? DEFAULT_SITE_CONFIG.heroKicker),
          heroTitle: String(d.heroTitle ?? DEFAULT_SITE_CONFIG.heroTitle),
          heroSubtitle: String(d.heroSubtitle ?? DEFAULT_SITE_CONFIG.heroSubtitle),
          heroImage: String(d.heroImage ?? DEFAULT_SITE_CONFIG.heroImage),
          specialtiesKicker: String(d.specialtiesKicker ?? DEFAULT_SITE_CONFIG.specialtiesKicker),
          specialtiesTitle: String(d.specialtiesTitle ?? DEFAULT_SITE_CONFIG.specialtiesTitle),
          specialtiesSubtitle: String(
            d.specialtiesSubtitle ?? DEFAULT_SITE_CONFIG.specialtiesSubtitle
          ),
          storyKicker: String(d.storyKicker ?? DEFAULT_SITE_CONFIG.storyKicker),
          storyTitle: String(d.storyTitle ?? DEFAULT_SITE_CONFIG.storyTitle),
          storyImage: String(d.storyImage ?? DEFAULT_SITE_CONFIG.storyImage),
          pillar1Title: String(d.pillar1Title ?? DEFAULT_SITE_CONFIG.pillar1Title),
          pillar1Body: String(d.pillar1Body ?? DEFAULT_SITE_CONFIG.pillar1Body),
          pillar2Title: String(d.pillar2Title ?? DEFAULT_SITE_CONFIG.pillar2Title),
          pillar2Body: String(d.pillar2Body ?? DEFAULT_SITE_CONFIG.pillar2Body),
          pillar3Title: String(d.pillar3Title ?? DEFAULT_SITE_CONFIG.pillar3Title),
          pillar3Body: String(d.pillar3Body ?? DEFAULT_SITE_CONFIG.pillar3Body),
          visitKicker: String(d.visitKicker ?? DEFAULT_SITE_CONFIG.visitKicker),
          visitTitle: String(d.visitTitle ?? DEFAULT_SITE_CONFIG.visitTitle),
          visitSubtitle: String(d.visitSubtitle ?? DEFAULT_SITE_CONFIG.visitSubtitle),
          locationLabel: String(d.locationLabel ?? DEFAULT_SITE_CONFIG.locationLabel),
          address: String(d.address ?? DEFAULT_SITE_CONFIG.address),
          addressReference: String(
            d.addressReference ?? DEFAULT_SITE_CONFIG.addressReference
          ),
          mapsUrl: String(d.mapsUrl ?? DEFAULT_SITE_CONFIG.mapsUrl),
          hours: String(d.hours ?? DEFAULT_SITE_CONFIG.hours),
          showHours:
            d.showHours !== undefined
              ? Boolean(d.showHours)
              : DEFAULT_SITE_CONFIG.showHours,
          whatsapp: String(d.whatsapp ?? DEFAULT_SITE_CONFIG.whatsapp),
          instagram: String(d.instagram ?? DEFAULT_SITE_CONFIG.instagram),
        },
        true
      );
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, 'siteConfig/main');
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function saveSiteConfig(
  input: SiteConfig,
  uid: string
): Promise<void> {
  const payload: SiteConfig = {
    heroKicker: input.heroKicker.trim().slice(0, 80) || DEFAULT_SITE_CONFIG.heroKicker,
    heroTitle: input.heroTitle.trim().slice(0, 120) || DEFAULT_SITE_CONFIG.heroTitle,
    heroSubtitle: input.heroSubtitle.trim().slice(0, 320) || DEFAULT_SITE_CONFIG.heroSubtitle,
    heroImage: validateImageUrlOrEmpty(input.heroImage) || DEFAULT_SITE_CONFIG.heroImage,
    specialtiesKicker:
      input.specialtiesKicker.trim().slice(0, 80) || DEFAULT_SITE_CONFIG.specialtiesKicker,
    specialtiesTitle:
      input.specialtiesTitle.trim().slice(0, 120) || DEFAULT_SITE_CONFIG.specialtiesTitle,
    specialtiesSubtitle:
      input.specialtiesSubtitle.trim().slice(0, 240) ||
      DEFAULT_SITE_CONFIG.specialtiesSubtitle,
    storyKicker: input.storyKicker.trim().slice(0, 80) || DEFAULT_SITE_CONFIG.storyKicker,
    storyTitle: input.storyTitle.trim().slice(0, 140) || DEFAULT_SITE_CONFIG.storyTitle,
    storyImage: validateImageUrlOrEmpty(input.storyImage) || DEFAULT_SITE_CONFIG.storyImage,
    pillar1Title: input.pillar1Title.trim().slice(0, 100) || DEFAULT_SITE_CONFIG.pillar1Title,
    pillar1Body: input.pillar1Body.trim().slice(0, 280) || DEFAULT_SITE_CONFIG.pillar1Body,
    pillar2Title: input.pillar2Title.trim().slice(0, 100) || DEFAULT_SITE_CONFIG.pillar2Title,
    pillar2Body: input.pillar2Body.trim().slice(0, 280) || DEFAULT_SITE_CONFIG.pillar2Body,
    pillar3Title: input.pillar3Title.trim().slice(0, 100) || DEFAULT_SITE_CONFIG.pillar3Title,
    pillar3Body: input.pillar3Body.trim().slice(0, 280) || DEFAULT_SITE_CONFIG.pillar3Body,
    visitKicker: input.visitKicker.trim().slice(0, 80) || DEFAULT_SITE_CONFIG.visitKicker,
    visitTitle: input.visitTitle.trim().slice(0, 120) || DEFAULT_SITE_CONFIG.visitTitle,
    visitSubtitle:
      input.visitSubtitle.trim().slice(0, 260) || DEFAULT_SITE_CONFIG.visitSubtitle,
    locationLabel: input.locationLabel.trim().slice(0, 60),
    address: input.address.trim().slice(0, 180),
    addressReference: input.addressReference.trim().slice(0, 180),
    mapsUrl: input.mapsUrl.trim().slice(0, 400),
    hours: input.hours.trim().slice(0, 100),
    showHours: Boolean(input.showHours),
    whatsapp: input.whatsapp.trim().slice(0, 60),
    instagram: input.instagram.trim().slice(0, 60),
  };

  if (payload.locationLabel.length < 2) {
    throw new Error('La etiqueta corta de ubicación debe tener al menos 2 caracteres.');
  }
  if (payload.address.length < 4) {
    throw new Error('La dirección debe tener al menos 4 caracteres.');
  }
  if (!payload.mapsUrl.startsWith('https://')) {
    throw new Error('El enlace de Google Maps debe empezar con https://');
  }
  if (payload.hours.length < 4) {
    throw new Error('El horario debe tener al menos 4 caracteres.');
  }
  if (payload.whatsapp.length < 4) {
    throw new Error('El WhatsApp debe tener al menos 4 caracteres.');
  }
  if (payload.instagram.length < 2) {
    throw new Error('El usuario de Instagram debe tener al menos 2 caracteres.');
  }

  try {
    await setDoc(doc(db, 'siteConfig', 'main'), {
      ...payload,
      updatedBy: uid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'siteConfig/main');
  }
}

/* ---------------- MENU ITEMS ---------------- */

function parseStoredSizes(data: Record<string, unknown>): DrinkSizeOption[] {
  if (Array.isArray(data.sizes) && data.sizes.length > 0) {
    const parsed = data.sizes
      .map((entry) => {
        if (!entry || typeof entry !== 'object') return null;
        const row = entry as Record<string, unknown>;
        const label = String(row.label ?? '').trim().slice(0, 30);
        const price = Math.round(Number(row.price ?? 0));
        if (!label || !Number.isFinite(price) || price <= 0) return null;
        return { label, price };
      })
      .filter((entry): entry is DrinkSizeOption => entry !== null)
      .slice(0, 6);
    if (parsed.length > 0) {
      return parsed;
    }
  }

  const fallback: DrinkSizeOption[] = [];
  const p16 = Math.round(Number(data.price16 ?? 0));
  const p20 = Math.round(Number(data.price20 ?? 0));
  if (p16 > 0) fallback.push({ label: '16 oz', price: p16 });
  if (p20 > 0 && p20 !== p16) fallback.push({ label: '20 oz', price: p20 });
  return fallback.length > 0 ? fallback : [{ label: '16 oz', price: 85 }];
}

export function subscribeToMenu(
  onData: (items: MenuItem[], fromCloud: boolean) => void,
  onError: (err: Error) => void
): () => void {
  return onSnapshot(
    collection(db, 'menuItems'),
    (snapshot) => {
      if (snapshot.empty) {
        onData([], false);
        return;
      }
      const items: MenuItem[] = snapshot.docs
        .map((d) => {
          const data = d.data();
          const sizes = parseStoredSizes(data);
          return {
            id: d.id,
            name: String(data.name ?? ''),
            category: data.category as MenuCategory,
            description: String(data.description ?? ''),
            price16: Number(data.price16 ?? sizes[0].price),
            price20: Number(data.price20 ?? sizes[1]?.price ?? sizes[0].price),
            sizes,
            available: Boolean(data.available),
            featured: Boolean(data.featured),
            highlightNote: String(data.highlightNote ?? ''),
            imageUrl: String(data.imageUrl ?? ''),
            sortOrder: Number(data.sortOrder ?? 99),
          };
        })
        .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
      onData(items, true);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, 'menuItems');
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

interface SanitizedMenuPayload {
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

function sanitizeMenuInput(input: MenuItemInput): SanitizedMenuPayload {
  const name = input.name.trim().slice(0, 80);
  const description = input.description.trim().slice(0, 240);
  const highlightNote = input.highlightNote.trim().slice(0, 60);
  const imageUrl = validateImageUrlOrEmpty(input.imageUrl);
  const sortOrder = Math.min(999, Math.max(0, Math.round(Number(input.sortOrder) || 0)));

  if (name.length < 2) throw new Error('El nombre debe tener al menos 2 caracteres.');
  if (description.length < 4) {
    throw new Error('La descripción debe tener al menos 4 caracteres.');
  }

  const seenLabels = new Set<string>();
  const cleanSizes: DrinkSizeOption[] = [];
  for (const raw of input.sizes.slice(0, 6)) {
    const label = raw.label.trim().slice(0, 30);
    const key = label.toLowerCase();
    const price = Math.min(2000, Math.max(1, Math.round(Number(raw.price) || 0)));
    if (!label) {
      throw new Error('Cada tamaño agregado debe tener un nombre (ej. 12 oz, 16 oz, 24 oz).');
    }
    if (seenLabels.has(key)) {
      throw new Error(`El tamaño "${label}" está repetido en esta bebida.`);
    }
    seenLabels.add(key);
    cleanSizes.push({ label, price });
  }

  if (cleanSizes.length === 0) {
    throw new Error('Agrega al menos un tamaño y precio para esta bebida.');
  }

  const price16 = cleanSizes[0].price;
  const price20 = cleanSizes[1]?.price ?? cleanSizes[0].price;

  return {
    name,
    category: input.category,
    description,
    price16,
    price20,
    sizes: cleanSizes,
    available: Boolean(input.available),
    featured: Boolean(input.featured),
    highlightNote,
    imageUrl,
    sortOrder,
  };
}

export async function createMenuItem(input: MenuItemInput, uid: string): Promise<string> {
  const clean = sanitizeMenuInput(input);
  const id = slugifyId(clean.name, 'bebida');
  try {
    await setDoc(doc(db, 'menuItems', id), {
      ...clean,
      updatedBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `menuItems/${id}`);
  }
}

export async function updateMenuItem(
  id: string,
  input: MenuItemInput,
  uid: string
): Promise<void> {
  const clean = sanitizeMenuInput(input);
  try {
    await updateDoc(doc(db, 'menuItems', id), {
      ...clean,
      updatedBy: uid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `menuItems/${id}`);
  }
}

export async function deleteMenuItem(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'menuItems', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `menuItems/${id}`);
  }
}

export async function seedInitialMenu(uid: string): Promise<void> {
  try {
    const batch = writeBatch(db);
    for (const item of INITIAL_MENU_SEED) {
      batch.set(doc(db, 'menuItems', item.id), {
        name: item.name,
        category: item.category,
        description: item.description,
        price16: item.price16,
        price20: item.price20,
        sizes: item.sizes,
        available: item.available,
        featured: item.featured,
        highlightNote: item.highlightNote,
        imageUrl: item.imageUrl,
        sortOrder: item.sortOrder,
        updatedBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'menuItems');
  }
}

export async function resetMenuToBaseSeed(
  uid: string,
  existingIds: string[]
): Promise<void> {
  try {
    const batch = writeBatch(db);
    const keepIds = new Set(INITIAL_MENU_SEED.map((item) => item.id));
    for (const id of existingIds) {
      if (!keepIds.has(id)) {
        batch.delete(doc(db, 'menuItems', id));
      }
    }
    for (const item of INITIAL_MENU_SEED) {
      batch.set(doc(db, 'menuItems', item.id), {
        name: item.name,
        category: item.category,
        description: item.description,
        price16: item.price16,
        price20: item.price20,
        sizes: item.sizes,
        available: item.available,
        featured: item.featured,
        highlightNote: item.highlightNote,
        imageUrl: item.imageUrl,
        sortOrder: item.sortOrder,
        updatedBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'menuItems');
  }
}

/* ---------------- POSTS / NOVEDADES ---------------- */

export function subscribeToPosts(
  onData: (posts: PostItem[], fromCloud: boolean) => void,
  onError: (err: Error) => void
): () => void {
  return onSnapshot(
    collection(db, 'posts'),
    (snapshot) => {
      if (snapshot.empty) {
        onData([], false);
        return;
      }
      const posts: PostItem[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          title: String(data.title ?? ''),
          tag: data.tag as PostTag,
          summary: String(data.summary ?? ''),
          imageUrl: String(data.imageUrl ?? ''),
          publishedDate: String(data.publishedDate ?? ''),
          published: Boolean(data.published),
        };
      });
      onData(posts, true);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, 'posts');
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

function sanitizePostInput(input: PostItemInput): PostItemInput {
  const title = input.title.trim().slice(0, 100);
  const summary = input.summary.trim().slice(0, 400);
  const publishedDate = input.publishedDate.trim().slice(0, 40);
  const imageUrl = validateImageUrlOrEmpty(input.imageUrl);

  if (title.length < 2) throw new Error('El título del post es muy corto.');
  if (summary.length < 4) throw new Error('El contenido del post es muy corto.');
  if (publishedDate.length < 4) throw new Error('Indica una fecha para la publicación.');

  return {
    title,
    tag: input.tag,
    summary,
    imageUrl,
    publishedDate,
    published: Boolean(input.published),
  };
}

export async function createPostItem(input: PostItemInput, uid: string): Promise<string> {
  const clean = sanitizePostInput(input);
  const id = slugifyId(clean.title, 'post');
  try {
    await setDoc(doc(db, 'posts', id), {
      ...clean,
      updatedBy: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `posts/${id}`);
  }
}

export async function updatePostItem(
  id: string,
  input: PostItemInput,
  uid: string
): Promise<void> {
  const clean = sanitizePostInput(input);
  try {
    await updateDoc(doc(db, 'posts', id), {
      ...clean,
      updatedBy: uid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `posts/${id}`);
  }
}

export async function deletePostItem(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'posts', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `posts/${id}`);
  }
}

export async function seedInitialPosts(uid: string): Promise<void> {
  try {
    const batch = writeBatch(db);
    for (const post of INITIAL_POSTS_SEED) {
      batch.set(doc(db, 'posts', post.id), {
        title: post.title,
        tag: post.tag,
        summary: post.summary,
        imageUrl: post.imageUrl,
        publishedDate: post.publishedDate,
        published: post.published,
        updatedBy: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'posts');
  }
}

/* ---------------- MEDIA GALLERY ---------------- */

export function subscribeToMedia(
  onData: (assets: MediaAsset[]) => void,
  onError: (err: Error) => void
): () => void {
  return onSnapshot(
    collection(db, 'mediaAssets'),
    (snapshot) => {
      const assets: MediaAsset[] = snapshot.docs.map((d) => ({
        id: d.id,
        title: String(d.data().title ?? ''),
        src: String(d.data().src ?? ''),
      }));
      onData(assets);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, 'mediaAssets');
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function uploadMediaAsset(
  title: string,
  src: string,
  uid: string
): Promise<string> {
  const cleanTitle = title.trim().slice(0, 80);
  if (cleanTitle.length < 2) {
    throw new Error('Escribe un nombre descriptivo para la imagen.');
  }
  const cleanSrc = validateImageUrlOrEmpty(src);
  if (!cleanSrc || cleanSrc.length < 5 || cleanSrc.length > 360000) {
    throw new Error('La imagen no cumple con el tamaño o formato permitido.');
  }
  const id = slugifyId(cleanTitle, 'img');
  try {
    await setDoc(doc(db, 'mediaAssets', id), {
      title: cleanTitle,
      src: cleanSrc,
      uploadedBy: uid,
      createdAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `mediaAssets/${id}`);
  }
}

export async function deleteMediaAsset(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'mediaAssets', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `mediaAssets/${id}`);
  }
}

/* ---------------- STAFF ALLOWLIST (OWNER ONLY) ---------------- */

export function subscribeToStaff(
  onData: (members: StaffMember[]) => void,
  onError: (err: Error) => void
): () => void {
  return onSnapshot(
    collection(db, 'staff'),
    (snapshot) => {
      const list: StaffMember[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          id: d.id,
          email: String(data.email ?? ''),
          name: String(data.name ?? ''),
          role: 'staff',
          active: Boolean(data.active),
        };
      });
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, 'staff');
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function addStaffMember(
  email: string,
  name: string,
  ownerUid: string
): Promise<void> {
  const cleanEmail = email.trim().toLowerCase();
  const cleanName = name.trim().slice(0, 80);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || cleanEmail.length > 120) {
    throw new Error('Ingresa un correo de Google válido.');
  }
  if (cleanName.length < 2) {
    throw new Error('Ingresa el nombre del colaborador.');
  }
  if (isAuthorizedEmail(cleanEmail)) {
    throw new Error('Ese correo ya tiene autorización principal de administrador.');
  }
  const id = emailToDocId(cleanEmail);
  try {
    await setDoc(doc(db, 'staff', id), {
      email: cleanEmail,
      name: cleanName,
      role: 'staff',
      active: true,
      addedBy: ownerUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `staff/${id}`);
  }
}

export async function toggleStaffActive(member: StaffMember): Promise<void> {
  try {
    await updateDoc(doc(db, 'staff', member.id), {
      name: member.name,
      active: !member.active,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `staff/${member.id}`);
  }
}

export async function removeStaffMember(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'staff', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `staff/${id}`);
  }
}
