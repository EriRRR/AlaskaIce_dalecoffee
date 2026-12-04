import { ChangeEvent, FormEvent, useEffect, useRef, useState } from 'react';
import { User, signInWithPopup, signOut } from 'firebase/auth';
import {
  Check,
  Database,
  Eye,
  EyeOff,
  Image as ImageIcon,
  LogOut,
  Pencil,
  Plus,
  QrCode,
  ShieldAlert,
  ShieldCheck,
  Star,
  Trash2,
  Upload,
  UserCheck,
  UserX,
  X,
} from 'lucide-react';
import {
  DEFAULT_SIZE_SUGGESTIONS,
  DrinkSizeOption,
  INITIAL_MENU_SEED,
  MediaAsset,
  MenuCategoryGroup,
  MenuItem,
  OrderEvent,
  POST_TAGS,
  PRESET_GALLERY,
  PostItem,
  PostTag,
  SiteConfig,
  StaffMember,
  formatHNL,
  formatItemCategoryPath,
  getDrinkSizes,
  resolveDrinkImage,
  resolveHeroCutoutImage,
  resolveHeroProductImage,
} from '../data/menu';
import { ensureHeroCutoutImage } from '../lib/backgroundRemover';
import { auth, googleProvider } from '../lib/firebase';
import {
  compressImageFileDetailed,
  formatBytes,
  optimizeImageFromUrl,
} from '../lib/imageCompressor';
import {
  MenuItemInput,
  PostItemInput,
  StaffStatus,
  addStaffMember,
  clearOrderEvents,
  createMenuCategory,
  createMenuItem,
  createPostItem,
  deleteMediaAsset,
  deleteMenuCategory,
  deleteMenuItem,
  deleteOrderEvent,
  deletePostItem,
  recordOrderEvent,
  removeStaffMember,
  resetMenuToBaseSeed,
  saveSiteConfig,
  seedInitialCategories,
  seedInitialMenu,
  seedInitialPosts,
  subscribeToOrderEvents,
  subscribeToStaff,
  toggleMenuItemSoldOut,
  toggleStaffActive,
  updateMenuCategory,
  updateMenuItem,
  updatePostItem,
  uploadMediaAsset,
} from '../services/cmsService';
import { ImagePickerField } from './ImagePickerField';
import { MenuQrModal } from './MenuQrModal';
import { ResilientImage } from './ResilientImage';
import { WeeklyOrdersChart } from './WeeklyOrdersChart';

type AdminTab = 'menu' | 'stats' | 'categories' | 'posts' | 'web' | 'media' | 'staff';

interface SellerMenuPanelProps {
  isOpen: boolean;
  onClose: () => void;
  user: User | null;
  authReady: boolean;
  role: StaffStatus;
  items: MenuItem[];
  hasCloudMenu: boolean;
  categories: MenuCategoryGroup[];
  hasCloudCategories: boolean;
  posts: PostItem[];
  hasCloudPosts: boolean;
  siteConfig: SiteConfig;
  mediaAssets: MediaAsset[];
}

const EMPTY_MENU_FORM: MenuItemInput = {
  name: '',
  category: 'Bebidas',
  subcategory: 'Cafés Fríos',
  description: '',
  sizes: [
    { label: '16 oz', price: 85 },
    { label: '20 oz', price: 105 },
  ],
  available: true,
  soldOut: false,
  featured: false,
  highlightNote: '',
  imageUrl: '',
  sortOrder: 10,
};

const EMPTY_POST_FORM: PostItemInput = {
  title: '',
  tag: 'Novedad',
  summary: '',
  imageUrl: '',
  publishedDate: new Date().toLocaleDateString('es-HN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }),
  published: true,
};

export function SellerMenuPanel({
  isOpen,
  onClose,
  user,
  authReady,
  role,
  items,
  hasCloudMenu,
  categories,
  hasCloudCategories,
  posts,
  hasCloudPosts,
  siteConfig,
  mediaAssets,
}: SellerMenuPanelProps) {
  const [authError, setAuthError] = useState('');

  const [activeTab, setActiveTab] = useState<AdminTab>('menu');
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [panelError, setPanelError] = useState('');

  // Menu form state
  const [editingMenuId, setEditingMenuId] = useState<string | null>(null);
  const [showMenuForm, setShowMenuForm] = useState(false);
  const [menuForm, setMenuForm] = useState<MenuItemInput>(EMPTY_MENU_FORM);
  const [confirmDeleteMenuId, setConfirmDeleteMenuId] = useState<string | null>(null);
  const [showQuickNewCategory, setShowQuickNewCategory] = useState(false);
  const [quickNewCategoryName, setQuickNewCategoryName] = useState('');
  const [showQuickNewSubcategory, setShowQuickNewSubcategory] = useState(false);
  const [quickNewSubcategoryName, setQuickNewSubcategoryName] = useState('');
  const [optimisticSoldOut, setOptimisticSoldOut] = useState<Record<string, boolean>>({});

  // Categories manager state
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryFirstSub, setNewCategoryFirstSub] = useState('');
  const [subDraftByCatId, setSubDraftByCatId] = useState<Record<string, string>>({});
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [editingCategoryName, setEditingCategoryName] = useState('');
  const [confirmDeleteCategoryId, setConfirmDeleteCategoryId] = useState<string | null>(null);

  // Posts form state
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [showPostForm, setShowPostForm] = useState(false);
  const [postForm, setPostForm] = useState<PostItemInput>(EMPTY_POST_FORM);
  const [confirmDeletePostId, setConfirmDeletePostId] = useState<string | null>(null);

  // Site Config form state
  const [webForm, setWebForm] = useState<SiteConfig>(siteConfig);

  // Media tab state
  const mediaFileRef = useRef<HTMLInputElement | null>(null);
  const [mediaTitle, setMediaTitle] = useState('');
  const [mediaUrlInput, setMediaUrlInput] = useState('');

  // Staff tab state (Owner only)
  const [staffList, setStaffList] = useState<StaffMember[]>([]);
  const [newStaffEmail, setNewStaffEmail] = useState('');
  const [newStaffName, setNewStaffName] = useState('');

  // Weekly order analytics state (Staff)
  const [orderEvents, setOrderEvents] = useState<OrderEvent[]>([]);
  const [qrModalOpen, setQrModalOpen] = useState(false);

  useEffect(() => {
    setWebForm(siteConfig);
  }, [siteConfig]);

  useEffect(() => {
    setOptimisticSoldOut((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const item of items) {
        if (item.id in next && next[item.id] === item.soldOut) {
          delete next[item.id];
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [items]);

  useEffect(() => {
    if (!role.isOwner || !isOpen) return;
    const unsubscribe = subscribeToStaff(
      (list) => setStaffList(list),
      (err) => setPanelError(err.message)
    );
    return () => unsubscribe();
  }, [role.isOwner, isOpen]);

  useEffect(() => {
    if (!role.isStaff || !isOpen) return;
    const unsubscribe = subscribeToOrderEvents(
      (events) => setOrderEvents(events),
      (err) => setPanelError(err.message)
    );
    return () => unsubscribe();
  }, [role.isStaff, isOpen]);

  if (!isOpen) return null;

  const notify = (msg: string) => {
    setPanelError('');
    setStatusMessage(msg);
    window.setTimeout(() => {
      setStatusMessage((curr) => (curr === msg ? '' : curr));
    }, 3800);
  };

  const handleGoogleSignIn = async () => {
    setAuthError('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'No se pudo completar el inicio de sesión con Google.'
      );
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setShowMenuForm(false);
    setShowPostForm(false);
  };

  /* ---------------- MENU HANDLERS ---------------- */

  const handleSeedMenu = async () => {
    if (!user) return;
    setSaving(true);
    setPanelError('');
    try {
      await seedInitialMenu(user.uid);
      notify('Menú base de 3 bebidas guardado en la nube.');
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : 'Error al guardar menú.');
    } finally {
      setSaving(false);
    }
  };

  const handleResetToThreeDrinks = async () => {
    if (!user) return;
    setSaving(true);
    setPanelError('');
    try {
      await resetMenuToBaseSeed(
        user.uid,
        items.map((item) => item.id)
      );
      notify('Menú actualizado a solo las 3 bebidas base.');
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : 'Error al actualizar menú.');
    } finally {
      setSaving(false);
    }
  };

  const baseSeedIds = new Set(INITIAL_MENU_SEED.map((item) => item.id));
  const hasExtraCloudItems =
    hasCloudMenu &&
    (items.length !== INITIAL_MENU_SEED.length ||
      items.some((item) => !baseSeedIds.has(item.id)));

  const openCreateMenu = () => {
    const firstCat = categories[0];
    setEditingMenuId(null);
    setMenuForm({
      ...EMPTY_MENU_FORM,
      category: firstCat?.name ?? 'Bebidas',
      subcategory: firstCat?.subcategories[0] ?? '',
      sizes: EMPTY_MENU_FORM.sizes.map((s) => ({ ...s })),
      sortOrder: items.length + 1,
    });
    setShowQuickNewCategory(false);
    setQuickNewCategoryName('');
    setShowQuickNewSubcategory(false);
    setQuickNewSubcategoryName('');
    setPanelError('');
    setShowMenuForm(true);
  };

  const openEditMenu = (item: MenuItem) => {
    setEditingMenuId(item.id);
    setMenuForm({
      name: item.name,
      category: item.category,
      subcategory: item.subcategory,
      description: item.description,
      sizes: getDrinkSizes(item).map((s) => ({ ...s })),
      available: item.available,
      soldOut: item.soldOut,
      featured: item.featured,
      highlightNote: item.highlightNote,
      imageUrl: item.imageUrl,
      sortOrder: item.sortOrder,
    });
    setShowQuickNewCategory(false);
    setQuickNewCategoryName('');
    setShowQuickNewSubcategory(false);
    setQuickNewSubcategoryName('');
    setPanelError('');
    setShowMenuForm(true);
  };

  const handleAddDrinkSize = (presetLabel?: string) => {
    if (menuForm.sizes.length >= 6) return;
    const lastPrice = menuForm.sizes[menuForm.sizes.length - 1]?.price ?? 85;
    setMenuForm({
      ...menuForm,
      sizes: [
        ...menuForm.sizes,
        {
          label: presetLabel ?? '',
          price: Math.min(2000, lastPrice + 15),
        },
      ],
    });
  };

  const handleUpdateDrinkSize = (
    index: number,
    patch: Partial<DrinkSizeOption>
  ) => {
    setMenuForm({
      ...menuForm,
      sizes: menuForm.sizes.map((row, idx) =>
        idx === index ? { ...row, ...patch } : row
      ),
    });
  };

  const handleRemoveDrinkSize = (index: number) => {
    if (menuForm.sizes.length <= 1) return;
    setMenuForm({
      ...menuForm,
      sizes: menuForm.sizes.filter((_, idx) => idx !== index),
    });
  };

  const handleSubmitMenu = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    setPanelError('');
    try {
      if (!hasCloudMenu) await seedInitialMenu(user.uid);
      if (editingMenuId) {
        await updateMenuItem(editingMenuId, menuForm, user.uid);
        if (editingMenuId === siteConfig.heroProductId) {
          const baseHeroImg = resolveHeroProductImage({
            id: editingMenuId,
            name: menuForm.name,
            category: menuForm.category,
            subcategory: menuForm.subcategory,
            description: menuForm.description,
            price16: menuForm.sizes[0]?.price ?? 85,
            price20: menuForm.sizes[1]?.price ?? menuForm.sizes[0]?.price ?? 105,
            sizes: menuForm.sizes,
            available: menuForm.available,
            soldOut: menuForm.soldOut,
            featured: menuForm.featured,
            highlightNote: menuForm.highlightNote,
            imageUrl: menuForm.imageUrl,
            sortOrder: menuForm.sortOrder,
          });
          const previewHeroImg = await ensureHeroCutoutImage(baseHeroImg);
          await saveSiteConfig(
            {
              ...siteConfig,
              heroProductId: editingMenuId,
              heroImage: previewHeroImg,
            },
            user.uid
          );
        }
        notify(`"${menuForm.name.trim()}" actualizado.`);
      } else {
        await createMenuItem(menuForm, user.uid);
        notify(`"${menuForm.name.trim()}" agregado al menú.`);
      }
      setShowMenuForm(false);
      setEditingMenuId(null);
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : 'No se pudo guardar.');
    } finally {
      setSaving(false);
    }
  };

  const handleSetHeroProduct = async (item: MenuItem) => {
    if (!user) return;
    setSaving(true);
    setPanelError('');
    try {
      if (!hasCloudMenu) await seedInitialMenu(user.uid);
      const nextHeroImage = await ensureHeroCutoutImage(resolveHeroProductImage(item));
      await saveSiteConfig(
        {
          ...siteConfig,
          heroProductId: item.id,
          heroImage: nextHeroImage,
        },
        user.uid
      );
      notify(`"${item.name}" ahora flota sin fondo en la página principal.`);
    } catch (err) {
      setPanelError(
        err instanceof Error ? err.message : 'No se pudo cambiar el producto principal.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleToggleMenuVisible = async (item: MenuItem) => {
    if (!user) return;
    setSaving(true);
    try {
      if (!hasCloudMenu) await seedInitialMenu(user.uid);
      await updateMenuItem(
        item.id,
        {
          name: item.name,
          category: item.category,
          subcategory: item.subcategory,
          description: item.description,
          sizes: getDrinkSizes(item),
          available: !item.available,
          soldOut: item.soldOut,
          featured: item.featured,
          highlightNote: item.highlightNote,
          imageUrl: item.imageUrl,
          sortOrder: item.sortOrder,
        },
        user.uid
      );
      notify(!item.available ? `"${item.name}" visible.` : `"${item.name}" oculto.`);
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : 'Error al actualizar.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleMenuSoldOut = async (item: MenuItem) => {
    if (!user) return;
    const currentSoldOut = optimisticSoldOut[item.id] ?? item.soldOut;
    const nextSoldOut = !currentSoldOut;
    setOptimisticSoldOut((prev) => ({ ...prev, [item.id]: nextSoldOut }));
    setPanelError('');
    try {
      if (!hasCloudMenu) await seedInitialMenu(user.uid);
      await toggleMenuItemSoldOut(item.id, nextSoldOut, user.uid);
      notify(
        nextSoldOut
          ? `"${item.name}" marcado como Agotado.`
          : `"${item.name}" disponible nuevamente.`
      );
    } catch (err) {
      setOptimisticSoldOut((prev) => {
        const next = { ...prev };
        delete next[item.id];
        return next;
      });
      setPanelError(err instanceof Error ? err.message : 'Error al actualizar disponibilidad.');
    }
  };

  const handleDeleteMenu = async (item: MenuItem) => {
    if (!user) return;
    setSaving(true);
    try {
      if (!hasCloudMenu) await seedInitialMenu(user.uid);
      await deleteMenuItem(item.id);
      setConfirmDeleteMenuId(null);
      notify(`"${item.name}" eliminado.`);
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : 'Error al eliminar.');
    } finally {
      setSaving(false);
    }
  };

  /* ---------------- CATEGORIES & SUBCATEGORIES HANDLERS ---------------- */

  const ensureCloudCategoriesSeeded = async () => {
    if (!user || hasCloudCategories) return;
    await seedInitialCategories(user.uid);
  };

  const handleCreateCategory = async (
    nameRaw: string,
    firstSubRaw: string,
    selectInMenuForm = false
  ) => {
    if (!user) return;
    const cleanName = nameRaw.trim().slice(0, 60);
    const cleanSub = firstSubRaw.trim().slice(0, 60);
    if (cleanName.length < 2) {
      setPanelError('El nombre de la categoría debe tener al menos 2 caracteres.');
      return;
    }
    if (categories.some((c) => c.name.toLowerCase() === cleanName.toLowerCase())) {
      setPanelError(`La categoría "${cleanName}" ya existe.`);
      return;
    }
    setSaving(true);
    setPanelError('');
    try {
      await ensureCloudCategoriesSeeded();
      await createMenuCategory(
        cleanName,
        cleanSub ? [cleanSub] : [],
        categories.length + 1,
        user.uid
      );
      setNewCategoryName('');
      setNewCategoryFirstSub('');
      if (selectInMenuForm) {
        setMenuForm((prev) => ({
          ...prev,
          category: cleanName,
          subcategory: cleanSub,
        }));
        setShowQuickNewCategory(false);
        setQuickNewCategoryName('');
      }
      notify(`Categoría "${cleanName}" creada.`);
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : 'Error al crear categoría.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveCategoryRename = async (cat: MenuCategoryGroup) => {
    if (!user) return;
    const cleanName = editingCategoryName.trim().slice(0, 60);
    if (cleanName.length < 2) {
      setPanelError('El nombre de la categoría debe tener al menos 2 caracteres.');
      return;
    }
    setSaving(true);
    setPanelError('');
    try {
      await ensureCloudCategoriesSeeded();
      if (cat.id.startsWith('auto-')) {
        await createMenuCategory(cleanName, cat.subcategories, cat.sortOrder, user.uid);
      } else {
        await updateMenuCategory(
          cat.id,
          cleanName,
          cat.subcategories,
          cat.sortOrder,
          user.uid
        );
      }
      setEditingCategoryId(null);
      setEditingCategoryName('');
      notify(`Categoría actualizada a "${cleanName}".`);
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : 'Error al renombrar.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddSubcategoryToGroup = async (
    cat: MenuCategoryGroup,
    subRaw: string,
    selectInMenuForm = false
  ) => {
    if (!user) return;
    const cleanSub = subRaw.trim().slice(0, 60);
    if (!cleanSub) {
      setPanelError('Escribe un nombre para la subcategoría.');
      return;
    }
    if (cat.subcategories.some((s) => s.toLowerCase() === cleanSub.toLowerCase())) {
      setPanelError(`La subcategoría "${cleanSub}" ya existe en ${cat.name}.`);
      return;
    }
    setSaving(true);
    setPanelError('');
    try {
      await ensureCloudCategoriesSeeded();
      const nextSubs = [...cat.subcategories, cleanSub];
      if (cat.id.startsWith('auto-')) {
        await createMenuCategory(cat.name, nextSubs, cat.sortOrder, user.uid);
      } else {
        await updateMenuCategory(
          cat.id,
          cat.name,
          nextSubs,
          cat.sortOrder,
          user.uid
        );
      }
      setSubDraftByCatId((prev) => ({ ...prev, [cat.id]: '' }));
      if (selectInMenuForm) {
        setMenuForm((prev) => ({ ...prev, subcategory: cleanSub }));
        setShowQuickNewSubcategory(false);
        setQuickNewSubcategoryName('');
      }
      notify(`Subcategoría "${cleanSub}" agregada a ${cat.name}.`);
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : 'Error al agregar subcategoría.');
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveSubcategoryFromGroup = async (
    cat: MenuCategoryGroup,
    subToRemove: string
  ) => {
    if (!user) return;
    setSaving(true);
    setPanelError('');
    try {
      await ensureCloudCategoriesSeeded();
      const nextSubs = cat.subcategories.filter((s) => s !== subToRemove);
      if (cat.id.startsWith('auto-')) {
        await createMenuCategory(cat.name, nextSubs, cat.sortOrder, user.uid);
      } else {
        await updateMenuCategory(
          cat.id,
          cat.name,
          nextSubs,
          cat.sortOrder,
          user.uid
        );
      }
      notify(`Subcategoría "${subToRemove}" eliminada.`);
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : 'Error al eliminar subcategoría.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCategoryGroup = async (cat: MenuCategoryGroup) => {
    if (!user) return;
    if (categories.length <= 1) {
      setPanelError('Debe existir al menos una categoría principal.');
      return;
    }
    setSaving(true);
    setPanelError('');
    try {
      await ensureCloudCategoriesSeeded();
      if (!cat.id.startsWith('auto-')) {
        await deleteMenuCategory(cat.id);
      }
      setConfirmDeleteCategoryId(null);
      notify(`Categoría "${cat.name}" eliminada.`);
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : 'Error al eliminar categoría.');
    } finally {
      setSaving(false);
    }
  };

  /* ---------------- POSTS HANDLERS ---------------- */

  const handleSeedPosts = async () => {
    if (!user) return;
    setSaving(true);
    try {
      await seedInitialPosts(user.uid);
      notify('Publicaciones iniciales guardadas.');
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : 'Error al cargar posts.');
    } finally {
      setSaving(false);
    }
  };

  const openCreatePost = () => {
    setEditingPostId(null);
    setPostForm(EMPTY_POST_FORM);
    setPanelError('');
    setShowPostForm(true);
  };

  const openEditPost = (post: PostItem) => {
    setEditingPostId(post.id);
    setPostForm({
      title: post.title,
      tag: post.tag,
      summary: post.summary,
      imageUrl: post.imageUrl,
      publishedDate: post.publishedDate,
      published: post.published,
    });
    setPanelError('');
    setShowPostForm(true);
  };

  const handleSubmitPost = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    setPanelError('');
    try {
      if (!hasCloudPosts) await seedInitialPosts(user.uid);
      if (editingPostId) {
        await updatePostItem(editingPostId, postForm, user.uid);
        notify('Publicación actualizada.');
      } else {
        await createPostItem(postForm, user.uid);
        notify('Nueva publicación creada.');
      }
      setShowPostForm(false);
      setEditingPostId(null);
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : 'No se pudo guardar el post.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeletePost = async (post: PostItem) => {
    if (!user) return;
    setSaving(true);
    try {
      if (!hasCloudPosts) await seedInitialPosts(user.uid);
      await deletePostItem(post.id);
      setConfirmDeletePostId(null);
      notify('Publicación eliminada.');
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : 'Error al eliminar post.');
    } finally {
      setSaving(false);
    }
  };

  /* ---------------- SITE CONFIG HANDLER ---------------- */

  const handleSaveWeb = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    setPanelError('');
    try {
      const cleanedHeroImg = await ensureHeroCutoutImage(
        resolveHeroCutoutImage(webForm.heroImage)
      );
      const nextConfig: SiteConfig = {
        ...webForm,
        heroImage: cleanedHeroImg,
      };
      setWebForm(nextConfig);
      await saveSiteConfig(nextConfig, user.uid);
      notify('Textos e imágenes de la web actualizados en vivo.');
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : 'Error al guardar la web.');
    } finally {
      setSaving(false);
    }
  };

  /* ---------------- MEDIA HANDLERS ---------------- */

  const handleMediaFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;
    setSaving(true);
    setPanelError('');
    try {
      const result = await compressImageFileDetailed(file, 'gallery');
      const title =
        mediaTitle.trim() ||
        file.name.replace(/\.[^/.]+$/, '').slice(0, 60) ||
        'Foto cafetería';
      await uploadMediaAsset(title, result.dataUrl, user.uid);
      setMediaTitle('');
      notify(
        `Imagen "${title}" optimizada a ${result.format.toUpperCase()} (${formatBytes(result.originalBytes)} → ${formatBytes(result.optimizedBytes)}).`
      );
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : 'Error al subir imagen.');
    } finally {
      setSaving(false);
      if (mediaFileRef.current) mediaFileRef.current.value = '';
    }
  };

  const handleMediaUrlAdd = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    setPanelError('');
    try {
      const outcome = await optimizeImageFromUrl(mediaUrlInput, 'gallery');
      const title = mediaTitle.trim() || 'Imagen web';
      await uploadMediaAsset(title, outcome.src, user.uid);
      setMediaTitle('');
      setMediaUrlInput('');
      notify(
        outcome.optimized && outcome.summary
          ? `Imagen agregada (${outcome.summary}).`
          : 'Imagen agregada a galería.'
      );
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : 'Error al guardar URL.');
    } finally {
      setSaving(false);
    }
  };

  /* ---------------- STAFF HANDLERS ---------------- */

  const handleAddStaff = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !role.isOwner) return;
    setSaving(true);
    setPanelError('');
    try {
      await addStaffMember(newStaffEmail, newStaffName, user.uid);
      setNewStaffEmail('');
      setNewStaffName('');
      notify('Colaborador autorizado agregado.');
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : 'Error al agregar colaborador.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStaffMember = async (member: StaffMember) => {
    if (!user || !role.isOwner) return;
    setSaving(true);
    setPanelError('');
    try {
      await toggleStaffActive(member);
      notify(
        member.active
          ? `Acceso de "${member.name}" pausado.`
          : `Acceso de "${member.name}" reactivado.`
      );
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : 'No se pudo actualizar el acceso.');
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveStaffMember = async (member: StaffMember) => {
    if (!user || !role.isOwner) return;
    setSaving(true);
    setPanelError('');
    try {
      await removeStaffMember(member.id);
      notify(`"${member.name}" quitado del equipo.`);
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : 'No se pudo quitar al colaborador.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteMediaAsset = async (asset: MediaAsset) => {
    if (!user) return;
    setSaving(true);
    setPanelError('');
    try {
      await deleteMediaAsset(asset.id);
      notify(`Imagen "${asset.title}" eliminada de la galería.`);
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : 'Error al eliminar imagen.');
    } finally {
      setSaving(false);
    }
  };

  /* ---------------- WEEKLY ORDER ANALYTICS HANDLERS ---------------- */

  const handleLogCounterOrder = async (item: MenuItem, size: DrinkSizeOption) => {
    if (!user) return;
    setSaving(true);
    setPanelError('');
    try {
      await recordOrderEvent({
        itemId: item.id,
        itemName: item.name,
        sizeLabel: size.label,
        price: size.price,
        source: 'barra',
      });
      notify(`Venta registrada: ${item.name} (${size.label}).`);
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : 'No se pudo registrar el pedido.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteOrderEvent = async (id: string) => {
    if (!user) return;
    setSaving(true);
    setPanelError('');
    try {
      await deleteOrderEvent(id);
      notify('Registro eliminado.');
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : 'No se pudo eliminar.');
    } finally {
      setSaving(false);
    }
  };

  const handleClearAllOrders = async () => {
    if (!user || orderEvents.length === 0) return;
    setSaving(true);
    setPanelError('');
    try {
      await clearOrderEvents(orderEvents.map((evt) => evt.id));
      notify('Historial semanal vaciado.');
    } catch (err) {
      setPanelError(err instanceof Error ? err.message : 'No se pudo vaciar el historial.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Panel de administración de la cafetería"
    >
      <div
        className="fixed inset-0 bg-black/75 backdrop-blur-sm"
        onClick={onClose}
      />

      <div className="relative z-10 w-full max-w-2xl [--bg-canvas:#151820] [--surface-card:#101216] [--surface-subtle:#1B1F28] [--ink-primary:#F5F5F7] [--ink-secondary:#A1A1AA] [--ink-muted:#71717A] [--border-hairline:rgba(255,255,255,0.11)] [--accent-cobalt:#2563EB] [--accent-cobalt-hover:#1D4ED8] bg-[var(--surface-card)] text-[var(--ink-primary)] h-full flex flex-col border-l border-[var(--border-hairline)] shadow-[0_24px_80px_rgba(0,0,0,0.8)]">
        {/* Header: hide CMS details unless authorized */}
        <div className="px-5 sm:px-6 py-4 border-b border-[var(--border-hairline)] flex items-center justify-between gap-4 bg-[var(--bg-canvas)]">
          <div>
            <h2 className="font-display text-xl font-bold text-[var(--ink-primary)]">
              {role.isStaff ? 'Administrar local' : 'Acceso equipo'}
            </h2>
            <p className="text-xs text-[var(--ink-secondary)] mt-0.5">
              {role.isStaff
                ? 'Menú, portada y datos del local'
                : 'Inicia sesión con una cuenta de Google autorizada'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar panel"
            className="w-10 h-10 inline-flex items-center justify-center rounded-lg text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 sm:px-6 py-5">
          {!authReady ? (
            <p className="text-sm text-[var(--ink-secondary)] py-12 text-center">
              Verificando sesión...
            </p>
          ) : !user ? (
            <div className="py-10 max-w-sm mx-auto text-center">
              <ShieldCheck
                className="w-10 h-10 text-blue-400 mx-auto mb-3"
                aria-hidden="true"
              />
              <h3 className="font-display text-2xl font-bold text-[var(--ink-primary)] mb-2">
                Acceso del equipo
              </h3>
              <p className="text-sm text-[var(--ink-secondary)] leading-relaxed mb-6">
                Inicia sesión con una cuenta de Google autorizada para editar el menú.
              </p>
              {authError && (
                <p
                  role="alert"
                  className="text-xs text-rose-300 bg-rose-500/15 border border-rose-500/30 rounded-lg px-3 py-2 mb-4"
                >
                  {authError}
                </p>
              )}
              <button
                type="button"
                onClick={handleGoogleSignIn}
                className="w-full py-3 px-5 min-h-[44px] bg-[var(--accent-cobalt)] hover:bg-[var(--accent-cobalt-hover)] text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
              >
                Iniciar sesión con Google
              </button>
            </div>
          ) : !role.isStaff ? (
            <div className="py-10 max-w-sm mx-auto text-center">
              <ShieldAlert
                className="w-10 h-10 text-amber-400 mx-auto mb-3"
                aria-hidden="true"
              />
              <h3 className="font-display text-xl font-bold text-[var(--ink-primary)] mb-2">
                Acceso restringido
              </h3>
              <p className="text-sm text-[var(--ink-secondary)] leading-relaxed mb-6">
                El correo{' '}
                <span className="font-semibold text-[var(--ink-primary)]">
                  {user.email}
                </span>{' '}
                no tiene permisos para editar este sitio.
              </p>
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[42px] bg-white hover:bg-zinc-200 text-[#08090B] text-sm font-bold rounded-lg transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                <span>Cerrar sesión</span>
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Active Staff Identity + Tabs */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--border-hairline)]">
                <div className="min-w-0">
                  <p className="text-xs text-[var(--ink-muted)]">
                    {role.isOwner ? 'Dueño principal' : 'Personal autorizado'}
                  </p>
                  <p className="text-sm font-semibold text-[var(--ink-primary)] truncate">
                    {user.email}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] bg-[var(--surface-subtle)] hover:bg-[var(--border-hairline)] text-[var(--ink-primary)] text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Salir</span>
                </button>
              </div>

              {/* Navigation Tabs */}
              <div
                className="flex flex-wrap gap-1.5 p-1 bg-[var(--surface-subtle)] rounded-xl"
                role="tablist"
                aria-label="Secciones editables"
              >
                {(
                  [
                    { id: 'menu', label: 'Menú' },
                    { id: 'stats', label: 'Más pedidos' },
                    { id: 'categories', label: 'Categorías' },
                    { id: 'web', label: 'Ubicación y Web' },
                    { id: 'posts', label: 'Posts' },
                    { id: 'media', label: 'Imágenes' },
                    { id: 'staff', label: 'Equipo' },
                  ] as Array<{ id: AdminTab; label: string }>
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={activeTab === tab.id}
                    onClick={() => {
                      setActiveTab(tab.id);
                      setPanelError('');
                    }}
                    className={`flex-1 min-w-[72px] px-3 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                      activeTab === tab.id
                        ? 'bg-[#101216] text-white border border-white/10 shadow-sm'
                        : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {statusMessage && (
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 rounded-lg px-3.5 py-2.5">
                  <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{statusMessage}</span>
                </div>
              )}

              {panelError && (
                <p
                  role="alert"
                  className="text-xs font-medium text-rose-300 bg-rose-500/15 border border-rose-500/30 rounded-lg px-3.5 py-2.5"
                >
                  {panelError}
                </p>
              )}

              {/* ==================== TAB: MENU ==================== */}
              {activeTab === 'menu' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs text-[var(--ink-secondary)]">
                      {items.length} bebidas en catálogo
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setQrModalOpen(true)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] bg-[var(--surface-subtle)] hover:bg-[var(--border-hairline)] text-[var(--ink-primary)] text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                      >
                        <QrCode className="w-4 h-4" aria-hidden="true" />
                        <span>QR del menú</span>
                      </button>
                      <button
                        type="button"
                        onClick={openCreateMenu}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] bg-[var(--accent-cobalt)] hover:bg-[var(--accent-cobalt-hover)] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                      >
                        <Plus className="w-4 h-4" aria-hidden="true" />
                        <span>Nueva bebida</span>
                      </button>
                    </div>
                  </div>

                  {!hasCloudMenu && (
                    <div className="p-4 bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <p className="text-xs text-[var(--ink-secondary)]">
                        Guarda las 3 bebidas base en la nube para activar ediciones permanentes.
                      </p>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={handleSeedMenu}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-zinc-200 text-[#08090B] text-xs font-bold rounded-lg cursor-pointer shrink-0 transition-colors"
                      >
                        <Database className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Publicar menú base</span>
                      </button>
                    </div>
                  )}

                  {hasExtraCloudItems && (
                    <div className="p-4 bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <p className="text-xs text-[var(--ink-secondary)]">
                        Hay bebidas adicionales guardadas en la nube. Puedes restaurar las 3 iniciales si lo necesitas.
                      </p>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={handleResetToThreeDrinks}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-zinc-200 text-[#08090B] text-xs font-bold rounded-lg cursor-pointer shrink-0 transition-colors"
                      >
                        <Database className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Dejar solo 3 bebidas</span>
                      </button>
                    </div>
                  )}

                  {showMenuForm && (
                    <form
                      onSubmit={handleSubmitMenu}
                      className="p-5 bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-2xl space-y-4"
                    >
                      <div className="flex items-center justify-between">
                        <h3 className="font-display text-lg font-bold">
                          {editingMenuId ? 'Editar bebida' : 'Nueva bebida'}
                        </h3>
                        <button
                          type="button"
                          onClick={() => setShowMenuForm(false)}
                          className="text-xs font-semibold text-[var(--ink-secondary)] cursor-pointer"
                        >
                          Cancelar
                        </button>
                      </div>

                      <div className="space-y-3">
                        <div>
                          <label className="block text-xs font-semibold mb-1">Nombre</label>
                          <input
                            type="text"
                            maxLength={80}
                            value={menuForm.name}
                            onChange={(e) =>
                              setMenuForm({ ...menuForm, name: e.target.value })
                            }
                            className="w-full px-3 py-2 text-sm bg-[#1A1E26] text-white placeholder:text-zinc-500 border border-[var(--border-hairline)] rounded-lg"
                          />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <div className="flex items-center justify-between gap-2 mb-1">
                              <label className="block text-xs font-semibold">
                                Categoría
                              </label>
                              <button
                                type="button"
                                onClick={() => setShowQuickNewCategory((prev) => !prev)}
                                className="text-[11px] font-semibold text-blue-400 hover:underline cursor-pointer"
                              >
                                {showQuickNewCategory ? 'Cerrar' : '+ Nueva'}
                              </button>
                            </div>
                            <select
                              value={menuForm.category}
                              onChange={(e) => {
                                const nextCategory = e.target.value;
                                const matchedGroup = categories.find(
                                  (c) => c.name === nextCategory
                                );
                                setMenuForm({
                                  ...menuForm,
                                  category: nextCategory,
                                  subcategory: matchedGroup?.subcategories[0] ?? '',
                                });
                              }}
                              className="w-full px-3 py-2 text-sm bg-[#1A1E26] text-white border border-[var(--border-hairline)] rounded-lg"
                            >
                              {categories.map((cat) => (
                                <option key={cat.id} value={cat.name}>
                                  {cat.name}
                                </option>
                              ))}
                              {!categories.some((c) => c.name === menuForm.category) &&
                                menuForm.category && (
                                  <option value={menuForm.category}>
                                    {menuForm.category}
                                  </option>
                                )}
                            </select>

                            {showQuickNewCategory && (
                              <div className="mt-2 flex items-center gap-1.5">
                                <input
                                  type="text"
                                  maxLength={60}
                                  value={quickNewCategoryName}
                                  onChange={(e) =>
                                    setQuickNewCategoryName(e.target.value)
                                  }
                                  placeholder="Nombre de categoría"
                                  className="flex-1 min-w-0 px-2.5 py-1.5 text-xs bg-[#1A1E26] text-white placeholder:text-zinc-500 border border-[var(--border-hairline)] rounded-lg"
                                />
                                <button
                                  type="button"
                                  disabled={saving}
                                  onClick={() =>
                                    handleCreateCategory(quickNewCategoryName, '', true)
                                  }
                                  className="px-2.5 py-1.5 text-xs font-bold bg-white hover:bg-zinc-200 text-[#08090B] rounded-lg cursor-pointer shrink-0 transition-colors"
                                >
                                  Crear
                                </button>
                              </div>
                            )}
                          </div>

                          <div>
                            <div className="flex items-center justify-between gap-2 mb-1">
                              <label className="block text-xs font-semibold">
                                Subcategoría
                              </label>
                              <button
                                type="button"
                                onClick={() => setShowQuickNewSubcategory((prev) => !prev)}
                                className="text-[11px] font-semibold text-blue-400 hover:underline cursor-pointer"
                              >
                                {showQuickNewSubcategory ? 'Cerrar' : '+ Nueva'}
                              </button>
                            </div>
                            {(() => {
                              const currentGroup = categories.find(
                                (c) =>
                                  c.name.toLowerCase() ===
                                  menuForm.category.trim().toLowerCase()
                              );
                              const subOptions = currentGroup?.subcategories ?? [];
                              return (
                                <>
                                  <select
                                    value={menuForm.subcategory}
                                    onChange={(e) =>
                                      setMenuForm({
                                        ...menuForm,
                                        subcategory: e.target.value,
                                      })
                                    }
                                    className="w-full px-3 py-2 text-sm bg-[#1A1E26] text-white border border-[var(--border-hairline)] rounded-lg"
                                  >
                                    <option value="">Sin subcategoría (general)</option>
                                    {subOptions.map((sub) => (
                                      <option key={sub} value={sub}>
                                        {sub}
                                      </option>
                                    ))}
                                    {menuForm.subcategory &&
                                      !subOptions.some(
                                        (s) =>
                                          s.toLowerCase() ===
                                          menuForm.subcategory.trim().toLowerCase()
                                      ) && (
                                        <option value={menuForm.subcategory}>
                                          {menuForm.subcategory}
                                        </option>
                                      )}
                                  </select>

                                  {showQuickNewSubcategory && currentGroup && (
                                    <div className="mt-2 flex items-center gap-1.5">
                                      <input
                                        type="text"
                                        maxLength={60}
                                        value={quickNewSubcategoryName}
                                        onChange={(e) =>
                                          setQuickNewSubcategoryName(e.target.value)
                                        }
                                        placeholder={`Nueva en ${currentGroup.name}`}
                                        className="flex-1 min-w-0 px-2.5 py-1.5 text-xs bg-[#1A1E26] text-white placeholder:text-zinc-500 border border-[var(--border-hairline)] rounded-lg"
                                      />
                                      <button
                                        type="button"
                                        disabled={saving}
                                        onClick={() =>
                                          handleAddSubcategoryToGroup(
                                            currentGroup,
                                            quickNewSubcategoryName,
                                            true
                                          )
                                        }
                                        className="px-2.5 py-1.5 text-xs font-bold bg-white hover:bg-zinc-200 text-[#08090B] rounded-lg cursor-pointer shrink-0 transition-colors"
                                      >
                                        Agregar
                                      </button>
                                    </div>
                                  )}
                                </>
                              );
                            })()}
                          </div>
                        </div>
                      </div>

                      <div className="space-y-3 p-3.5 bg-[#101216] border border-[var(--border-hairline)] rounded-xl">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="text-xs font-semibold text-[var(--ink-primary)]">
                              Tamaños y precios
                            </p>
                            <p className="text-[11px] text-[var(--ink-muted)]">
                              Mínimo 1, máximo 6 tamaños por bebida.
                            </p>
                          </div>
                          {menuForm.sizes.length < 6 && (
                            <button
                              type="button"
                              onClick={() => handleAddDrinkSize('')}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold bg-[var(--surface-subtle)] hover:bg-white/15 text-[var(--ink-primary)] rounded-lg cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Agregar tamaño</span>
                            </button>
                          )}
                        </div>

                        <div className="space-y-2">
                          {menuForm.sizes.map((sizeRow, idx) => (
                            <div
                              key={idx}
                              className="flex items-center gap-2"
                            >
                              <input
                                type="text"
                                maxLength={30}
                                value={sizeRow.label}
                                onChange={(e) =>
                                  handleUpdateDrinkSize(idx, { label: e.target.value })
                                }
                                placeholder="16 oz"
                                className="flex-1 min-w-0 px-3 py-2 text-xs sm:text-sm bg-[#1A1E26] text-white placeholder:text-zinc-500 border border-[var(--border-hairline)] rounded-lg"
                              />
                              <div className="relative w-28 shrink-0">
                                <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-[var(--ink-muted)]">
                                  L
                                </span>
                                <input
                                  type="number"
                                  min={1}
                                  max={2000}
                                  value={sizeRow.price}
                                  onChange={(e) =>
                                    handleUpdateDrinkSize(idx, {
                                      price: Number(e.target.value),
                                    })
                                  }
                                  aria-label="Precio en lempiras"
                                  className="w-full pl-6 pr-2.5 py-2 text-xs sm:text-sm bg-[#1A1E26] text-white border border-[var(--border-hairline)] rounded-lg tabular-nums"
                                />
                              </div>
                              <button
                                type="button"
                                disabled={menuForm.sizes.length <= 1}
                                onClick={() => handleRemoveDrinkSize(idx)}
                                title={
                                  menuForm.sizes.length <= 1
                                    ? 'Debe quedar al menos un tamaño'
                                    : 'Quitar tamaño'
                                }
                                className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:text-rose-400 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed shrink-0"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          ))}
                        </div>

                        {menuForm.sizes.length < 6 && (
                          <div className="flex flex-wrap items-center gap-1.5 pt-1">
                            {DEFAULT_SIZE_SUGGESTIONS.filter(
                              (s) =>
                                !menuForm.sizes.some(
                                  (row) => row.label.trim().toLowerCase() === s.toLowerCase()
                                )
                            ).map((suggestion) => (
                              <button
                                key={suggestion}
                                type="button"
                                onClick={() => handleAddDrinkSize(suggestion)}
                                className="px-2.5 py-1 text-[11px] font-semibold bg-[var(--surface-subtle)] hover:bg-white/15 text-[var(--ink-secondary)] rounded-md cursor-pointer"
                              >
                                + {suggestion}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      <div>
                        <label className="block text-xs font-semibold mb-1">
                          Orden en catálogo
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={999}
                          value={menuForm.sortOrder}
                          onChange={(e) =>
                            setMenuForm({
                              ...menuForm,
                              sortOrder: Number(e.target.value),
                            })
                          }
                          className="w-28 px-3 py-2 text-sm bg-[#1A1E26] text-white border border-[var(--border-hairline)] rounded-lg tabular-nums"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold mb-1">
                          Descripción
                        </label>
                        <textarea
                          rows={2}
                          maxLength={240}
                          value={menuForm.description}
                          onChange={(e) =>
                            setMenuForm({ ...menuForm, description: e.target.value })
                          }
                          className="w-full px-3 py-2 text-sm bg-[#1A1E26] text-white placeholder:text-zinc-500 border border-[var(--border-hairline)] rounded-lg resize-none"
                        />
                      </div>

                      <ImagePickerField
                        label="Imagen de la bebida"
                        value={menuForm.imageUrl}
                        onChange={(nextUrl) =>
                          setMenuForm({ ...menuForm, imageUrl: nextUrl })
                        }
                        mediaAssets={mediaAssets}
                        uid={user.uid}
                        profile="drink"
                      />

                      <div>
                        <label className="block text-xs font-semibold mb-1">
                          Nota breve (opcional)
                        </label>
                        <input
                          type="text"
                          maxLength={60}
                          value={menuForm.highlightNote}
                          onChange={(e) =>
                            setMenuForm({ ...menuForm, highlightNote: e.target.value })
                          }
                          placeholder="Recomendado de la barra"
                          className="w-full px-3 py-2 text-sm bg-[#1A1E26] text-white placeholder:text-zinc-500 border border-[var(--border-hairline)] rounded-lg"
                        />
                      </div>

                      <div className="flex flex-wrap gap-5">
                        <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                          <input
                            type="checkbox"
                            checked={menuForm.available}
                            onChange={(e) =>
                              setMenuForm({ ...menuForm, available: e.target.checked })
                            }
                            className="w-4 h-4 accent-[var(--accent-cobalt)]"
                          />
                          <span>Visible en el menú</span>
                        </label>
                        <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                          <input
                            type="checkbox"
                            checked={menuForm.soldOut}
                            onChange={(e) =>
                              setMenuForm({ ...menuForm, soldOut: e.target.checked })
                            }
                            className="w-4 h-4 accent-rose-600"
                          />
                          <span>Marcar como agotado</span>
                        </label>
                        <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                          <input
                            type="checkbox"
                            checked={menuForm.featured}
                            onChange={(e) =>
                              setMenuForm({ ...menuForm, featured: e.target.checked })
                            }
                            className="w-4 h-4 accent-[var(--accent-cobalt)]"
                          />
                          <span>Destacar arriba</span>
                        </label>
                      </div>

                      <button
                        type="submit"
                        disabled={saving}
                        className="w-full py-2.5 bg-[var(--accent-cobalt)] hover:bg-[var(--accent-cobalt-hover)] text-white text-sm font-semibold rounded-lg cursor-pointer disabled:opacity-50"
                      >
                        {saving ? 'Guardando...' : 'Guardar bebida'}
                      </button>
                    </form>
                  )}

                  <div className="divide-y divide-[var(--border-hairline)] border border-[var(--border-hairline)] rounded-2xl">
                    {items.map((item) => {
                      const isSoldOut = optimisticSoldOut[item.id] ?? item.soldOut;
                      return (
                        <div
                          key={item.id}
                          className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            <div
                              className={`w-11 h-11 rounded-lg overflow-hidden bg-[var(--surface-subtle)] border border-[var(--border-hairline)] shrink-0 transition-opacity ${
                                isSoldOut ? 'opacity-50 grayscale' : ''
                              }`}
                            >
                              <ResilientImage
                                src={resolveDrinkImage(item)}
                                alt={item.name}
                                fallbackLabel={item.name}
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-xs text-[var(--ink-muted)] tabular-nums truncate">
                                {formatItemCategoryPath(item)} /{' '}
                                {getDrinkSizes(item)
                                  .map((s) => `${s.label} ${formatHNL(s.price)}`)
                                  .join(', ')}
                                {item.id === siteConfig.heroProductId && ' / En portada'}
                                {!item.available && ' (Oculto)'}
                              </p>
                              <div className="flex items-center gap-2 min-w-0">
                                <p
                                  className={`font-display text-base font-bold truncate ${
                                    isSoldOut ? 'text-[var(--ink-muted)] line-through' : ''
                                  }`}
                                >
                                  {item.name}
                                </p>
                                {isSoldOut && (
                                  <span className="px-1.5 py-0.5 text-[10px] font-mono uppercase tracking-wider bg-rose-500/20 text-rose-300 border border-rose-500/30 rounded shrink-0">
                                    Agotado
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
                            <button
                              type="button"
                              role="switch"
                              aria-checked={isSoldOut}
                              aria-label={
                                isSoldOut
                                  ? `Quitar agotado a ${item.name}`
                                  : `Marcar ${item.name} como agotado`
                              }
                              title={
                                isSoldOut
                                  ? 'Disponible en un clic'
                                  : 'Marcar como Agotado en un clic'
                              }
                              onClick={() => handleToggleMenuSoldOut(item)}
                              className={`h-9 px-2.5 inline-flex items-center gap-2 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                                isSoldOut
                                  ? 'bg-rose-500/15 border-rose-500/35 text-rose-300 hover:bg-rose-500/25'
                                  : 'bg-[var(--bg-canvas)] border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]'
                              }`}
                            >
                              <span
                                aria-hidden="true"
                                className={`relative inline-flex h-4 w-7 shrink-0 items-center rounded-full transition-colors ${
                                  isSoldOut ? 'bg-rose-500' : 'bg-white/20'
                                }`}
                              >
                                <span
                                  className={`inline-block h-3 w-3 rounded-full bg-white shadow-xs transition-transform ${
                                    isSoldOut ? 'translate-x-3.5' : 'translate-x-0.5'
                                  }`}
                                />
                              </span>
                              <span>{isSoldOut ? 'Agotado' : 'Disponible'}</span>
                            </button>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                disabled={saving}
                                onClick={() => handleSetHeroProduct(item)}
                                title={
                                  item.id === siteConfig.heroProductId
                                    ? 'Producto actual en página principal'
                                    : 'Poner en página principal'
                                }
                                aria-label={`Poner ${item.name} en página principal`}
                                className={`w-9 h-9 inline-flex items-center justify-center rounded-lg border cursor-pointer ${
                                  item.id === siteConfig.heroProductId
                                    ? 'border-blue-500/50 bg-blue-500/15 text-blue-400'
                                    : 'border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                                }`}
                              >
                                <Star
                                  className={`w-4 h-4 ${
                                    item.id === siteConfig.heroProductId ? 'fill-current' : ''
                                  }`}
                                />
                              </button>
                              <button
                                type="button"
                                disabled={saving}
                                onClick={() => handleToggleMenuVisible(item)}
                                title={item.available ? 'Ocultar' : 'Mostrar'}
                                className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-[var(--border-hairline)] cursor-pointer"
                              >
                                {item.available ? (
                                  <Eye className="w-4 h-4" />
                                ) : (
                                  <EyeOff className="w-4 h-4 text-amber-400" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditMenu(item)}
                                title="Editar"
                                className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-[var(--border-hairline)] cursor-pointer"
                              >
                                <Pencil className="w-4 h-4" />
                              </button>
                              {confirmDeleteMenuId === item.id ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteMenu(item)}
                                    className="px-2.5 h-9 text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white rounded-lg cursor-pointer"
                                  >
                                    Sí
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteMenuId(null)}
                                    className="px-2 h-9 text-xs font-semibold bg-[var(--surface-subtle)] rounded-lg cursor-pointer"
                                  >
                                    No
                                  </button>
                                </>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteMenuId(item.id)}
                                  title="Eliminar"
                                  className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-[var(--border-hairline)] hover:text-rose-400 cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* ==================== TAB: CATEGORÍAS Y SUBCATEGORÍAS ==================== */}
              {activeTab === 'categories' && (
                <div className="space-y-5">
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      handleCreateCategory(newCategoryName, newCategoryFirstSub, false);
                    }}
                    className="p-4 bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-2xl space-y-3"
                  >
                    <div>
                      <h3 className="font-display text-base font-bold">
                        Nueva categoría
                      </h3>
                      <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                        Organiza tu menú por categorías y subcategorías.
                      </p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold mb-1">
                          Nombre de la categoría
                        </label>
                        <input
                          type="text"
                          maxLength={60}
                          value={newCategoryName}
                          onChange={(e) => setNewCategoryName(e.target.value)}
                          placeholder="Postres, Snacks..."
                          className="w-full px-3 py-2 text-sm bg-[#1A1E26] text-white placeholder:text-zinc-500 border border-[var(--border-hairline)] rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold mb-1">
                          Primera subcategoría (opcional)
                        </label>
                        <input
                          type="text"
                          maxLength={60}
                          value={newCategoryFirstSub}
                          onChange={(e) => setNewCategoryFirstSub(e.target.value)}
                          placeholder="Subcategoría inicial"
                          className="w-full px-3 py-2 text-sm bg-[#1A1E26] text-white placeholder:text-zinc-500 border border-[var(--border-hairline)] rounded-lg"
                        />
                      </div>
                    </div>
                    <button
                      type="submit"
                      disabled={saving}
                      className="inline-flex items-center gap-1.5 px-4 py-2 bg-[var(--accent-cobalt)] hover:bg-[var(--accent-cobalt-hover)] text-white text-xs font-semibold rounded-lg cursor-pointer disabled:opacity-50"
                    >
                      <Plus className="w-4 h-4" aria-hidden="true" />
                      <span>Crear categoría</span>
                    </button>
                  </form>

                  <div className="space-y-3">
                    {categories.map((cat) => (
                      <div
                        key={cat.id}
                        className="p-4 bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-2xl space-y-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          {editingCategoryId === cat.id ? (
                            <div className="flex-1 flex items-center gap-2">
                              <input
                                type="text"
                                maxLength={60}
                                value={editingCategoryName}
                                onChange={(e) => setEditingCategoryName(e.target.value)}
                                className="flex-1 min-w-0 px-3 py-1.5 text-sm bg-[#1A1E26] text-white border border-[var(--border-hairline)] rounded-lg"
                              />
                              <button
                                type="button"
                                disabled={saving}
                                onClick={() => handleSaveCategoryRename(cat)}
                                className="px-3 py-1.5 text-xs font-semibold bg-[var(--accent-cobalt)] text-white rounded-lg cursor-pointer"
                              >
                                Guardar
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingCategoryId(null)}
                                className="px-2.5 py-1.5 text-xs font-semibold bg-[var(--surface-subtle)] rounded-lg cursor-pointer"
                              >
                                Cancelar
                              </button>
                            </div>
                          ) : (
                            <>
                              <div>
                                <h4 className="font-display text-base font-bold text-[var(--ink-primary)]">
                                  {cat.name}
                                </h4>
                                <p className="text-[11px] text-[var(--ink-muted)]">
                                  {cat.subcategories.length} subcategorías
                                </p>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingCategoryId(cat.id);
                                    setEditingCategoryName(cat.name);
                                  }}
                                  title="Renombrar categoría"
                                  className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[#1B1F28] text-zinc-300 hover:text-white cursor-pointer"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                {confirmDeleteCategoryId === cat.id ? (
                                  <>
                                    <button
                                      type="button"
                                      disabled={saving}
                                      onClick={() => handleDeleteCategoryGroup(cat)}
                                      className="px-2.5 h-8 text-xs font-semibold bg-rose-600 text-white rounded-lg cursor-pointer"
                                    >
                                      Sí
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteCategoryId(null)}
                                      className="px-2 h-8 text-xs font-semibold bg-[var(--surface-subtle)] rounded-lg cursor-pointer"
                                    >
                                      No
                                    </button>
                                  </>
                                ) : (
                                  <button
                                    type="button"
                                    disabled={categories.length <= 1}
                                    onClick={() => setConfirmDeleteCategoryId(cat.id)}
                                    title={
                                      categories.length <= 1
                                        ? 'Debe quedar al menos una categoría'
                                        : 'Eliminar categoría'
                                    }
                                    className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[#1B1F28] text-zinc-300 hover:text-rose-400 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </>
                          )}
                        </div>

                        {/* Subcategories inside this category */}
                        <div className="flex flex-wrap gap-1.5">
                          {cat.subcategories.length === 0 ? (
                            <span className="text-xs text-[var(--ink-muted)]">
                              Sin subcategorías todavía.
                            </span>
                          ) : (
                            cat.subcategories.map((sub) => (
                              <span
                                key={sub}
                                className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 text-xs font-medium bg-[#1B1F28] border border-[var(--border-hairline)] rounded-lg text-zinc-200"
                              >
                                <span>{sub}</span>
                                <button
                                  type="button"
                                  disabled={saving}
                                  onClick={() => handleRemoveSubcategoryFromGroup(cat, sub)}
                                  aria-label={`Quitar subcategoría ${sub}`}
                                  className="w-5 h-5 inline-flex items-center justify-center rounded text-zinc-400 hover:text-rose-400 hover:bg-white/10 cursor-pointer"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </span>
                            ))
                          )}
                        </div>

                        <div className="flex items-center gap-2 pt-1">
                          <input
                            type="text"
                            maxLength={60}
                            value={subDraftByCatId[cat.id] ?? ''}
                            onChange={(e) =>
                              setSubDraftByCatId((prev) => ({
                                ...prev,
                                [cat.id]: e.target.value,
                              }))
                            }
                            placeholder={`Nueva subcategoría dentro de ${cat.name}...`}
                            className="flex-1 min-w-0 px-3 py-1.5 text-xs bg-[#1A1E26] text-white placeholder:text-zinc-500 border border-[var(--border-hairline)] rounded-lg"
                          />
                          <button
                            type="button"
                            disabled={saving}
                            onClick={() =>
                              handleAddSubcategoryToGroup(
                                cat,
                                subDraftByCatId[cat.id] ?? '',
                                false
                              )
                            }
                            className="px-3 py-1.5 text-xs font-bold bg-white hover:bg-zinc-200 text-[#08090B] rounded-lg cursor-pointer shrink-0 transition-colors"
                          >
                            Agregar subcategoría
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ==================== TAB: POSTS ==================== */}
              {activeTab === 'posts' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-xs text-[var(--ink-secondary)]">
                      Publicaciones visibles en el inicio
                    </p>
                    <button
                      type="button"
                      onClick={openCreatePost}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] bg-[var(--accent-cobalt)] hover:bg-[var(--accent-cobalt-hover)] text-white text-xs font-semibold rounded-lg cursor-pointer"
                    >
                      <Plus className="w-4 h-4" aria-hidden="true" />
                      <span>Nuevo post</span>
                    </button>
                  </div>

                  {!hasCloudPosts && (
                    <div className="p-4 bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <p className="text-xs text-[var(--ink-secondary)]">
                        Guarda los avisos iniciales en la nube para editarlos.
                      </p>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={handleSeedPosts}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-zinc-200 text-[#08090B] text-xs font-bold rounded-lg cursor-pointer shrink-0 transition-colors"
                      >
                        <Database className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Publicar posts base</span>
                      </button>
                    </div>
                  )}

                  {showPostForm && (
                    <form
                      onSubmit={handleSubmitPost}
                      className="p-5 bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-2xl space-y-4"
                    >
                      <div className="flex items-center justify-between">
                        <h3 className="font-display text-lg font-bold">
                          {editingPostId ? 'Editar post' : 'Crear nuevo post'}
                        </h3>
                        <button
                          type="button"
                          onClick={() => setShowPostForm(false)}
                          className="text-xs font-semibold text-[var(--ink-secondary)] cursor-pointer"
                        >
                          Cancelar
                        </button>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold mb-1">Título</label>
                        <input
                          type="text"
                          maxLength={100}
                          value={postForm.title}
                          onChange={(e) =>
                            setPostForm({ ...postForm, title: e.target.value })
                          }
                          placeholder="2x1 en Sodas Italianas este viernes"
                          className="w-full px-3 py-2 text-sm bg-[#1A1E26] text-white placeholder:text-zinc-500 border border-[var(--border-hairline)] rounded-lg"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-semibold mb-1">Tipo</label>
                          <select
                            value={postForm.tag}
                            onChange={(e) =>
                              setPostForm({
                                ...postForm,
                                tag: e.target.value as PostTag,
                              })
                            }
                            className="w-full px-3 py-2 text-sm bg-[#1A1E26] text-white border border-[var(--border-hairline)] rounded-lg"
                          >
                            {POST_TAGS.map((tag) => (
                              <option key={tag} value={tag}>
                                {tag}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-semibold mb-1">Fecha</label>
                          <input
                            type="text"
                            maxLength={40}
                            value={postForm.publishedDate}
                            onChange={(e) =>
                              setPostForm({
                                ...postForm,
                                publishedDate: e.target.value,
                              })
                            }
                            className="w-full px-3 py-2 text-sm bg-[#1A1E26] text-white border border-[var(--border-hairline)] rounded-lg"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold mb-1">
                          Contenido
                        </label>
                        <textarea
                          rows={3}
                          maxLength={400}
                          value={postForm.summary}
                          onChange={(e) =>
                            setPostForm({ ...postForm, summary: e.target.value })
                          }
                          className="w-full px-3 py-2 text-sm bg-[#1A1E26] text-white placeholder:text-zinc-500 border border-[var(--border-hairline)] rounded-lg resize-none"
                        />
                      </div>

                      <ImagePickerField
                        label="Imagen del post (opcional)"
                        value={postForm.imageUrl}
                        onChange={(nextUrl) =>
                          setPostForm({ ...postForm, imageUrl: nextUrl })
                        }
                        mediaAssets={mediaAssets}
                        uid={user.uid}
                        profile="post"
                      />

                      <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={postForm.published}
                          onChange={(e) =>
                            setPostForm({ ...postForm, published: e.target.checked })
                          }
                          className="w-4 h-4 accent-[var(--accent-cobalt)]"
                        />
                        <span>Publicado en la página principal</span>
                      </label>

                      <button
                        type="submit"
                        disabled={saving}
                        className="w-full py-2.5 bg-[var(--accent-cobalt)] hover:bg-[var(--accent-cobalt-hover)] text-white text-sm font-semibold rounded-lg cursor-pointer"
                      >
                        {saving ? 'Guardando...' : 'Guardar publicación'}
                      </button>
                    </form>
                  )}

                  <div className="divide-y divide-[var(--border-hairline)] border border-[var(--border-hairline)] rounded-2xl">
                    {posts.map((post) => (
                      <div
                        key={post.id}
                        className="p-3.5 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="text-xs text-[var(--ink-muted)]">
                            {post.tag} / {post.publishedDate}
                            {!post.published && ' (Borrador)'}
                          </p>
                          <p className="font-display text-base font-bold truncate">
                            {post.title}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => openEditPost(post)}
                            title="Editar post"
                            className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-[var(--border-hairline)] cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          {confirmDeletePostId === post.id ? (
                            <>
                              <button
                                type="button"
                                onClick={() => handleDeletePost(post)}
                                className="px-2.5 h-9 text-xs font-semibold bg-rose-600 text-white rounded-lg cursor-pointer"
                              >
                                Sí
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeletePostId(null)}
                                className="px-2 h-9 text-xs font-semibold bg-[var(--surface-subtle)] rounded-lg cursor-pointer"
                              >
                                No
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeletePostId(post.id)}
                              title="Eliminar post"
                              className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-[var(--border-hairline)] hover:text-rose-400 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ==================== TAB: UBICACIÓN, HORARIOS Y WEB ==================== */}
              {activeTab === 'web' && (
                <form onSubmit={handleSaveWeb} className="space-y-6">
                  {/* Location, Hours & Contacts Block (First for quick editing) */}
                  <div className="p-4 bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-2xl space-y-3.5">
                    <h3 className="font-display text-base font-bold">
                      Ubicación, horarios y contactos
                    </h3>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold mb-1">
                          Ciudad / Ubicación corta
                        </label>
                        <input
                          type="text"
                          maxLength={60}
                          value={webForm.locationLabel}
                          onChange={(e) =>
                            setWebForm({ ...webForm, locationLabel: e.target.value })
                          }
                          placeholder="Monjarás, HN"
                          className="w-full px-3 py-2 text-sm bg-[#1A1E26] text-white placeholder:text-zinc-500 border border-[var(--border-hairline)] rounded-lg"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold mb-1">
                          Horario de atención
                        </label>
                        <input
                          type="text"
                          maxLength={100}
                          value={webForm.hours}
                          onChange={(e) =>
                            setWebForm({ ...webForm, hours: e.target.value })
                          }
                          placeholder="09:00 — 21:00"
                          className="w-full px-3 py-2 text-sm bg-[#1A1E26] text-white placeholder:text-zinc-500 border border-[var(--border-hairline)] rounded-lg"
                        />
                      </div>
                    </div>

                    <label className="flex items-center justify-between gap-3 p-3 bg-[#101216] border border-[var(--border-hairline)] rounded-xl cursor-pointer">
                      <div>
                        <span className="block text-xs font-semibold text-[var(--ink-primary)]">
                          Mostrar horario al público
                        </span>
                        <span className="block text-[11px] text-[var(--ink-muted)]">
                          Ocultarlo lo quita de la portada y del menú.
                        </span>
                      </div>
                      <input
                        type="checkbox"
                        checked={webForm.showHours}
                        onChange={(e) =>
                          setWebForm({ ...webForm, showHours: e.target.checked })
                        }
                        className="w-4 h-4 accent-[var(--accent-cobalt)] shrink-0"
                      />
                    </label>

                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Dirección exacta
                      </label>
                      <input
                        type="text"
                        maxLength={180}
                        value={webForm.address}
                        onChange={(e) =>
                          setWebForm({ ...webForm, address: e.target.value })
                        }
                        className="w-full px-3 py-2 text-sm bg-[#1A1E26] text-white placeholder:text-zinc-500 border border-[var(--border-hairline)] rounded-lg"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Referencia de ubicación (opcional)
                      </label>
                      <input
                        type="text"
                        maxLength={180}
                        value={webForm.addressReference}
                        onChange={(e) =>
                          setWebForm({ ...webForm, addressReference: e.target.value })
                        }
                        placeholder="Frente al parque o rotonda"
                        className="w-full px-3 py-2 text-sm bg-[#1A1E26] text-white placeholder:text-zinc-500 border border-[var(--border-hairline)] rounded-lg"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Enlace Google Maps (opcional)
                      </label>
                      <input
                        type="url"
                        maxLength={400}
                        value={webForm.mapsUrl}
                        onChange={(e) =>
                          setWebForm({ ...webForm, mapsUrl: e.target.value })
                        }
                        placeholder="https://maps.google.com/..."
                        className="w-full px-3 py-2 text-sm bg-[#1A1E26] text-white placeholder:text-zinc-500 border border-[var(--border-hairline)] rounded-lg"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold mb-1">
                          WhatsApp
                        </label>
                        <input
                          type="text"
                          maxLength={60}
                          value={webForm.whatsapp}
                          onChange={(e) =>
                            setWebForm({ ...webForm, whatsapp: e.target.value })
                          }
                          className="w-full px-3 py-2 text-sm bg-[#1A1E26] text-white placeholder:text-zinc-500 border border-[var(--border-hairline)] rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold mb-1">
                          Instagram (opcional)
                        </label>
                        <input
                          type="text"
                          maxLength={60}
                          value={webForm.instagram}
                          onChange={(e) =>
                            setWebForm({ ...webForm, instagram: e.target.value })
                          }
                          placeholder="@alaskaice.hn"
                          className="w-full px-3 py-2 text-sm bg-[#1A1E26] text-white placeholder:text-zinc-500 border border-[var(--border-hairline)] rounded-lg"
                        />
                      </div>
                    </div>

                    <div className="pt-2 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-3">
                      <p className="text-[11px] text-[var(--ink-muted)]">
                        Código QR permanente del menú para imprimir en mesa o mostrador.
                      </p>
                      <button
                        type="button"
                        onClick={() => setQrModalOpen(true)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-zinc-200 text-[#08090B] text-xs font-bold rounded-lg cursor-pointer shrink-0 transition-colors"
                      >
                        <QrCode className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Generar QR del menú</span>
                      </button>
                    </div>
                  </div>

                  {/* Hero Block */}
                  <div className="p-4 bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-2xl space-y-3">
                    <h3 className="font-display text-base font-bold">
                      Portada principal
                    </h3>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Producto destacado en la portada
                      </label>
                      <select
                        value={webForm.heroProductId}
                        onChange={(e) => {
                          const nextId = e.target.value;
                          const matched = items.find((i) => i.id === nextId);
                          const immediateHero = matched
                            ? resolveHeroProductImage(matched)
                            : resolveHeroCutoutImage(webForm.heroImage);
                          setWebForm((prev) => ({
                            ...prev,
                            heroProductId: nextId,
                            heroImage: immediateHero,
                          }));
                          if (matched && !immediateHero.includes('-cutout.')) {
                            void ensureHeroCutoutImage(immediateHero).then((cutout) => {
                              setWebForm((prev) =>
                                prev.heroProductId === nextId
                                  ? { ...prev, heroImage: cutout }
                                  : prev
                              );
                            });
                          }
                        }}
                        className="w-full px-3 py-2 text-sm bg-[#1A1E26] text-white border border-[var(--border-hairline)] rounded-lg"
                      >
                        {items.map((item) => {
                          const isSoldOut = optimisticSoldOut[item.id] ?? item.soldOut;
                          return (
                            <option key={item.id} value={item.id}>
                              {item.name} ({formatItemCategoryPath(item)})
                              {isSoldOut ? ' - Agotado' : ''}
                              {!item.available ? ' - Oculto' : ''}
                            </option>
                          );
                        })}
                      </select>
                      <p className="text-[11px] text-[var(--ink-muted)] mt-1">
                        Cambia la bebida principal de la portada, su foto, tamaños y precio.
                      </p>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Titular principal
                      </label>
                      <input
                        type="text"
                        maxLength={120}
                        value={webForm.heroTitle}
                        onChange={(e) =>
                          setWebForm({ ...webForm, heroTitle: e.target.value })
                        }
                        className="w-full px-3 py-2 text-sm bg-[#1A1E26] text-white border border-[var(--border-hairline)] rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Descripción
                      </label>
                      <textarea
                        rows={2}
                        maxLength={320}
                        value={webForm.heroSubtitle}
                        onChange={(e) =>
                          setWebForm({ ...webForm, heroSubtitle: e.target.value })
                        }
                        className="w-full px-3 py-2 text-sm bg-[#1A1E26] text-white border border-[var(--border-hairline)] rounded-lg resize-none"
                      />
                    </div>
                    <ImagePickerField
                      label="Foto principal de portada"
                      value={webForm.heroImage}
                      onChange={(nextUrl) =>
                        setWebForm({ ...webForm, heroImage: nextUrl })
                      }
                      mediaAssets={mediaAssets}
                      uid={user.uid}
                      allowEmpty={false}
                      profile="banner"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={saving}
                    className="w-full py-3 bg-[var(--accent-cobalt)] hover:bg-[var(--accent-cobalt-hover)] text-white text-sm font-semibold rounded-lg cursor-pointer disabled:opacity-50"
                  >
                    {saving ? 'Guardando cambios...' : 'Guardar ubicación, horarios y web'}
                  </button>
                </form>
              )}

              {/* ==================== TAB: IMÁGENES ==================== */}
              {activeTab === 'media' && (
                <div className="space-y-5">
                  <div className="p-4 bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-2xl space-y-3">
                    <h3 className="font-display text-base font-bold flex items-center gap-2">
                      <ImageIcon className="w-4 h-4" aria-hidden="true" />
                      <span>Agregar imagen a la galería</span>
                    </h3>
                    <input
                      type="text"
                      maxLength={80}
                      value={mediaTitle}
                      onChange={(e) => setMediaTitle(e.target.value)}
                      placeholder="Nombre de la foto"
                      className="w-full px-3 py-2 text-sm bg-[#1A1E26] text-white placeholder:text-zinc-500 border border-[var(--border-hairline)] rounded-lg"
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        ref={mediaFileRef}
                        type="file"
                        accept="image/*"
                        onChange={handleMediaFileUpload}
                        className="hidden"
                      />
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => mediaFileRef.current?.click()}
                        className="inline-flex items-center gap-2 px-4 py-2.5 bg-[var(--accent-cobalt)] hover:bg-[var(--accent-cobalt-hover)] text-white text-xs font-semibold rounded-lg cursor-pointer"
                      >
                        <Upload className="w-4 h-4" aria-hidden="true" />
                        <span>Subir desde dispositivo</span>
                      </button>
                    </div>
                    <form
                      onSubmit={handleMediaUrlAdd}
                      className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-[var(--border-hairline)]"
                    >
                      <input
                        type="url"
                        value={mediaUrlInput}
                        onChange={(e) => setMediaUrlInput(e.target.value)}
                        placeholder="O pega un enlace https://..."
                        className="flex-1 px-3 py-2 text-xs bg-[#1A1E26] text-white placeholder:text-zinc-500 border border-[var(--border-hairline)] rounded-lg"
                      />
                      <button
                        type="submit"
                        disabled={saving}
                        className="px-4 py-2 bg-white hover:bg-zinc-200 text-[#08090B] text-xs font-bold rounded-lg cursor-pointer transition-colors"
                      >
                        Guardar URL
                      </button>
                    </form>
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-[var(--ink-muted)] mb-2.5">
                      Imágenes subidas por tu equipo ({mediaAssets.length})
                    </p>
                    {mediaAssets.length === 0 ? (
                      <p className="text-xs text-[var(--ink-secondary)]">
                        Aún no hay fotos subidas aquí. Arriba puedes subir imágenes nuevas o usar las {PRESET_GALLERY.length} incluidas.
                      </p>
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        {mediaAssets.map((asset) => (
                          <div
                            key={asset.id}
                            className="border border-[var(--border-hairline)] rounded-xl overflow-hidden bg-[#101216]"
                          >
                            <div className="aspect-[4/3] bg-[var(--surface-subtle)]">
                              <ResilientImage
                                src={asset.src}
                                alt={asset.title}
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <div className="p-2.5 flex items-center justify-between gap-2">
                              <span className="text-xs font-medium truncate">
                                {asset.title}
                              </span>
                              <button
                                type="button"
                                disabled={saving}
                                onClick={() => handleDeleteMediaAsset(asset)}
                                title="Eliminar de galería"
                                className="text-[var(--ink-muted)] hover:text-rose-400 cursor-pointer shrink-0"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* ==================== TAB: EQUIPO (STAFF) ==================== */}
              {activeTab === 'staff' && (
                <div className="space-y-5">
                  <div className="p-4 bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-2xl space-y-1.5">
                    <h3 className="font-display text-base font-bold">
                      Permisos del equipo
                    </h3>
                    <p className="text-xs sm:text-sm text-[var(--ink-secondary)] leading-relaxed">
                      Solo el dueño puede autorizar o pausar cuentas de Google para editar el menú y la portada.
                    </p>
                  </div>

                  {!role.isOwner ? (
                    <p className="text-xs text-[var(--ink-secondary)]">
                      Has iniciado sesión como colaborador autorizado. Solo el dueño principal puede gestionar el equipo.
                    </p>
                  ) : (
                    <>
                      <form
                        onSubmit={handleAddStaff}
                        className="p-4 bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-2xl space-y-3"
                      >
                        <h4 className="text-xs font-semibold text-[var(--ink-primary)]">
                          Autorizar colaborador (cuenta Google)
                        </h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <input
                            type="text"
                            maxLength={80}
                            value={newStaffName}
                            onChange={(e) => setNewStaffName(e.target.value)}
                            placeholder="Nombre del colaborador"
                            className="px-3 py-2 text-sm bg-[#1A1E26] text-white placeholder:text-zinc-500 border border-[var(--border-hairline)] rounded-lg"
                          />
                          <input
                            type="email"
                            maxLength={120}
                            value={newStaffEmail}
                            onChange={(e) => setNewStaffEmail(e.target.value)}
                            placeholder="correo@gmail.com"
                            className="px-3 py-2 text-sm bg-[#1A1E26] text-white placeholder:text-zinc-500 border border-[var(--border-hairline)] rounded-lg"
                          />
                        </div>
                        <button
                          type="submit"
                          disabled={saving}
                          className="px-4 py-2.5 bg-[var(--accent-cobalt)] hover:bg-[var(--accent-cobalt-hover)] text-white text-xs font-semibold rounded-lg cursor-pointer"
                        >
                          Autorizar colaborador
                        </button>
                      </form>

                      <div className="divide-y divide-[var(--border-hairline)] border border-[var(--border-hairline)] rounded-2xl">
                        {staffList.length === 0 ? (
                          <p className="p-4 text-xs text-[var(--ink-secondary)]">
                            Aún no hay colaboradores agregados; actualmente solo tú puedes editar.
                          </p>
                        ) : (
                          staffList.map((member) => (
                            <div
                              key={member.id}
                              className="p-3.5 flex items-center justify-between gap-3"
                            >
                              <div className="min-w-0">
                                <p className="text-sm font-semibold text-[var(--ink-primary)] truncate">
                                  {member.name}
                                </p>
                                <p className="text-xs text-[var(--ink-muted)] truncate">
                                  {member.email} /{' '}
                                  {member.active ? 'Activo' : 'Suspendido'}
                                </p>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  type="button"
                                  disabled={saving}
                                  onClick={() => handleToggleStaffMember(member)}
                                  title={
                                    member.active ? 'Pausar acceso' : 'Reactivar acceso'
                                  }
                                  className="px-2.5 h-9 inline-flex items-center gap-1 text-xs font-semibold rounded-lg border border-[var(--border-hairline)] cursor-pointer"
                                >
                                  {member.active ? (
                                    <>
                                      <UserX className="w-3.5 h-3.5 text-amber-400" />
                                      <span>Pausar</span>
                                    </>
                                  ) : (
                                    <>
                                      <UserCheck className="w-3.5 h-3.5 text-emerald-400" />
                                      <span>Activar</span>
                                    </>
                                  )}
                                </button>
                                <button
                                  type="button"
                                  disabled={saving}
                                  onClick={() => handleRemoveStaffMember(member)}
                                  title="Quitar del equipo"
                                  className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-[var(--border-hairline)] hover:text-rose-400 cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* ==================== TAB: MÁS PEDIDOS (RECHARTS) ==================== */}
              {activeTab === 'stats' && (
                <WeeklyOrdersChart
                  items={items}
                  orderEvents={orderEvents}
                  saving={saving}
                  onLogCounterOrder={handleLogCounterOrder}
                  onDeleteOrderEvent={handleDeleteOrderEvent}
                  onClearAllOrders={handleClearAllOrders}
                />
              )}
            </div>
          )}
        </div>
      </div>

      <MenuQrModal
        isOpen={qrModalOpen}
        onClose={() => setQrModalOpen(false)}
        brandTitle={webForm.heroTitle || siteConfig.heroTitle}
      />

      {statusMessage && (
        <div
          role="status"
          aria-live="polite"
          className="drawer-panel-enter fixed bottom-5 right-5 sm:right-6 z-[75] max-w-sm flex items-center gap-2.5 px-4 py-3 rounded-xl bg-[#101216] text-white border border-white/15 shadow-[0_18px_40px_rgba(0,0,0,0.65)] text-xs font-semibold"
        >
          <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 inline-flex items-center justify-center shrink-0">
            <Check className="w-3.5 h-3.5" aria-hidden="true" />
          </span>
          <span className="leading-snug">{statusMessage}</span>
          <button
            type="button"
            onClick={() => setStatusMessage('')}
            aria-label="Cerrar notificación"
            className="ml-1 w-6 h-6 rounded-md text-zinc-400 hover:text-white hover:bg-white/10 inline-flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
