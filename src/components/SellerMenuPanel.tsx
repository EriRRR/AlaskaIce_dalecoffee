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
  ShieldAlert,
  ShieldCheck,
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
  MENU_CATEGORIES,
  MediaAsset,
  MenuCategory,
  MenuItem,
  POST_TAGS,
  PRESET_GALLERY,
  PostItem,
  PostTag,
  SiteConfig,
  StaffMember,
  formatHNL,
  getDrinkSizes,
  resolveDrinkImage,
} from '../data/menu';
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
  createMenuItem,
  createPostItem,
  deleteMediaAsset,
  deleteMenuItem,
  deletePostItem,
  removeStaffMember,
  resetMenuToBaseSeed,
  saveSiteConfig,
  seedInitialMenu,
  seedInitialPosts,
  subscribeToStaff,
  toggleStaffActive,
  updateMenuItem,
  updatePostItem,
  uploadMediaAsset,
} from '../services/cmsService';
import { ImagePickerField } from './ImagePickerField';
import { ResilientImage } from './ResilientImage';

type AdminTab = 'menu' | 'posts' | 'web' | 'media' | 'staff';

interface SellerMenuPanelProps {
  isOpen: boolean;
  onClose: () => void;
  user: User | null;
  authReady: boolean;
  role: StaffStatus;
  items: MenuItem[];
  hasCloudMenu: boolean;
  posts: PostItem[];
  hasCloudPosts: boolean;
  siteConfig: SiteConfig;
  mediaAssets: MediaAsset[];
}

const EMPTY_MENU_FORM: MenuItemInput = {
  name: '',
  category: 'Cafés Fríos',
  description: '',
  sizes: [
    { label: '16 oz', price: 85 },
    { label: '20 oz', price: 105 },
  ],
  available: true,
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

  useEffect(() => {
    setWebForm(siteConfig);
  }, [siteConfig]);

  useEffect(() => {
    if (!role.isOwner || !isOpen) return;
    const unsubscribe = subscribeToStaff(
      (list) => setStaffList(list),
      (err) => setPanelError(err.message)
    );
    return () => unsubscribe();
  }, [role.isOwner, isOpen]);

  if (!isOpen) return null;

  const notify = (msg: string) => {
    setPanelError('');
    setStatusMessage(msg);
    window.setTimeout(() => {
      setStatusMessage((curr) => (curr === msg ? '' : curr));
    }, 2600);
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
    setEditingMenuId(null);
    setMenuForm({
      ...EMPTY_MENU_FORM,
      sizes: EMPTY_MENU_FORM.sizes.map((s) => ({ ...s })),
      sortOrder: items.length + 1,
    });
    setPanelError('');
    setShowMenuForm(true);
  };

  const openEditMenu = (item: MenuItem) => {
    setEditingMenuId(item.id);
    setMenuForm({
      name: item.name,
      category: item.category,
      description: item.description,
      sizes: getDrinkSizes(item).map((s) => ({ ...s })),
      available: item.available,
      featured: item.featured,
      highlightNote: item.highlightNote,
      imageUrl: item.imageUrl,
      sortOrder: item.sortOrder,
    });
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
          description: item.description,
          sizes: getDrinkSizes(item),
          available: !item.available,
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
      await saveSiteConfig(webForm, user.uid);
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

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Panel de administración de la cafetería"
    >
      <div
        className="fixed inset-0 bg-[#151210]/55 backdrop-blur-[2px]"
        onClick={onClose}
      />

      <div className="relative z-10 w-full max-w-2xl [--bg-canvas:#FFFFFF] [--surface-card:#FFFFFF] [--surface-subtle:#F4F5F7] [--ink-primary:#0D0E12] [--ink-secondary:#4B5563] [--ink-muted:#71717A] [--border-hairline:#E4E4E7] [--accent-cobalt:#1447C6] [--accent-cobalt-hover:#0F379E] bg-[var(--surface-card)] text-[var(--ink-primary)] h-full flex flex-col border-l border-[var(--border-hairline)] shadow-2xl">
        {/* Header: hide CMS details unless authorized */}
        <div className="px-5 sm:px-6 py-4 border-b border-[var(--border-hairline)] flex items-center justify-between gap-4 bg-[var(--bg-canvas)]">
          <div>
            <h2 className="font-display text-xl font-bold text-[var(--ink-primary)]">
              {role.isStaff ? 'Panel de Administración' : 'Acceso autorizado'}
            </h2>
            <p className="text-xs text-[var(--ink-secondary)] mt-0.5">
              {role.isStaff
                ? 'Edita toda la web, menú, posts, imágenes y personal autorizado'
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
                className="w-10 h-10 text-[var(--accent-cobalt)] mx-auto mb-3"
                aria-hidden="true"
              />
              <h3 className="font-display text-2xl font-bold text-[var(--ink-primary)] mb-2">
                Acceso exclusivo del equipo
              </h3>
              <p className="text-sm text-[var(--ink-secondary)] leading-relaxed mb-6">
                Esta área es privada. Inicia sesión con una cuenta autorizada de la cafetería para acceder al panel de edición.
              </p>
              {authError && (
                <p
                  role="alert"
                  className="text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2 mb-4"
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
                className="w-10 h-10 text-amber-700 mx-auto mb-3"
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
                no está autorizado para realizar cambios en el sitio. El panel permanece oculto para visitantes no autorizados.
              </p>
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[42px] bg-[var(--ink-primary)] text-white text-sm font-semibold rounded-lg cursor-pointer"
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
                        ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-sm'
                        : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {statusMessage && (
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3.5 py-2.5">
                  <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{statusMessage}</span>
                </div>
              )}

              {panelError && (
                <p
                  role="alert"
                  className="text-xs font-medium text-rose-800 bg-rose-50 border border-rose-200 rounded-lg px-3.5 py-2.5"
                >
                  {panelError}
                </p>
              )}

              {/* ==================== TAB: MENU ==================== */}
              {activeTab === 'menu' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-xs text-[var(--ink-secondary)]">
                      {items.length} bebidas en catálogo
                    </p>
                    <button
                      type="button"
                      onClick={openCreateMenu}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] bg-[var(--accent-cobalt)] hover:bg-[var(--accent-cobalt-hover)] text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                    >
                      <Plus className="w-4 h-4" aria-hidden="true" />
                      <span>Nueva bebida</span>
                    </button>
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
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[var(--ink-primary)] text-white text-xs font-semibold rounded-lg cursor-pointer shrink-0"
                      >
                        <Database className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Publicar menú base</span>
                      </button>
                    </div>
                  )}

                  {hasExtraCloudItems && (
                    <div className="p-4 bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <p className="text-xs text-[var(--ink-secondary)]">
                        Tienes bebidas anteriores guardadas en la nube. Puedes dejar solo las 3 bebidas principales con un clic.
                      </p>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={handleResetToThreeDrinks}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[var(--ink-primary)] text-white text-xs font-semibold rounded-lg cursor-pointer shrink-0"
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

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-semibold mb-1">Nombre</label>
                          <input
                            type="text"
                            maxLength={80}
                            value={menuForm.name}
                            onChange={(e) =>
                              setMenuForm({ ...menuForm, name: e.target.value })
                            }
                            className="w-full px-3 py-2 text-sm bg-white border border-[var(--border-hairline)] rounded-lg"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold mb-1">
                            Categoría
                          </label>
                          <select
                            value={menuForm.category}
                            onChange={(e) =>
                              setMenuForm({
                                ...menuForm,
                                category: e.target.value as MenuCategory,
                              })
                            }
                            className="w-full px-3 py-2 text-sm bg-white border border-[var(--border-hairline)] rounded-lg"
                          >
                            {MENU_CATEGORIES.map((cat) => (
                              <option key={cat} value={cat}>
                                {cat}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="space-y-3 p-3.5 bg-white border border-[var(--border-hairline)] rounded-xl">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="text-xs font-semibold text-[var(--ink-primary)]">
                              Tamaños y precios de esta bebida
                            </p>
                            <p className="text-[11px] text-[var(--ink-muted)]">
                              Deja solo los tamaños disponibles para esta bebida (mín. 1, máx. 6).
                            </p>
                          </div>
                          {menuForm.sizes.length < 6 && (
                            <button
                              type="button"
                              onClick={() => handleAddDrinkSize('')}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold bg-[var(--surface-subtle)] hover:bg-[var(--border-hairline)] text-[var(--ink-primary)] rounded-lg cursor-pointer"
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
                                placeholder="Ej. 12 oz, 16 oz, 24 oz"
                                className="flex-1 min-w-0 px-3 py-2 text-xs sm:text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-lg"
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
                                  className="w-full pl-6 pr-2.5 py-2 text-xs sm:text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-lg tabular-nums"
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
                                className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:text-rose-700 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed shrink-0"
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
                                className="px-2.5 py-1 text-[11px] font-semibold bg-[var(--surface-subtle)] hover:bg-[var(--border-hairline)] text-[var(--ink-secondary)] rounded-md cursor-pointer"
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
                          className="w-28 px-3 py-2 text-sm bg-white border border-[var(--border-hairline)] rounded-lg tabular-nums"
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
                          className="w-full px-3 py-2 text-sm bg-white border border-[var(--border-hairline)] rounded-lg resize-none"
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
                          placeholder="Ej. Favorito de la barra"
                          className="w-full px-3 py-2 text-sm bg-white border border-[var(--border-hairline)] rounded-lg"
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
                    {items.map((item) => (
                      <div
                        key={item.id}
                        className="p-3.5 flex items-center justify-between gap-3"
                      >
                        <div className="w-11 h-11 rounded-lg overflow-hidden bg-[var(--surface-subtle)] border border-[var(--border-hairline)] shrink-0">
                          <ResilientImage
                            src={resolveDrinkImage(item)}
                            alt={item.name}
                            fallbackLabel={item.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs text-[var(--ink-muted)] tabular-nums truncate">
                            {item.category} /{' '}
                            {getDrinkSizes(item)
                              .map((s) => `${s.label} ${formatHNL(s.price)}`)
                              .join(', ')}
                            {!item.available && ' (Oculto)'}
                          </p>
                          <p className="font-display text-base font-bold truncate">
                            {item.name}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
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
                              <EyeOff className="w-4 h-4 text-amber-700" />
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
                                className="px-2.5 h-9 text-xs font-semibold bg-rose-700 text-white rounded-lg cursor-pointer"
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
                              className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-[var(--border-hairline)] hover:text-rose-700 cursor-pointer"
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

              {/* ==================== TAB: POSTS ==================== */}
              {activeTab === 'posts' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-xs text-[var(--ink-secondary)]">
                      Publicaciones visibles en la sección Novedades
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
                        Guarda los posts base en la nube para editarlos o crear nuevos.
                      </p>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={handleSeedPosts}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[var(--ink-primary)] text-white text-xs font-semibold rounded-lg cursor-pointer shrink-0"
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
                          placeholder="Ej. 2x1 en Sodas Italianas este viernes"
                          className="w-full px-3 py-2 text-sm bg-white border border-[var(--border-hairline)] rounded-lg"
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
                            className="w-full px-3 py-2 text-sm bg-white border border-[var(--border-hairline)] rounded-lg"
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
                            className="w-full px-3 py-2 text-sm bg-white border border-[var(--border-hairline)] rounded-lg"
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
                          className="w-full px-3 py-2 text-sm bg-white border border-[var(--border-hairline)] rounded-lg resize-none"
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
                                className="px-2.5 h-9 text-xs font-semibold bg-rose-700 text-white rounded-lg cursor-pointer"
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
                              className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-[var(--border-hairline)] hover:text-rose-700 cursor-pointer"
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
                          Ciudad / Etiqueta corta (portada)
                        </label>
                        <input
                          type="text"
                          maxLength={60}
                          value={webForm.locationLabel}
                          onChange={(e) =>
                            setWebForm({ ...webForm, locationLabel: e.target.value })
                          }
                          placeholder="Ej. Tegucigalpa, HN"
                          className="w-full px-3 py-2 text-sm bg-white border border-[var(--border-hairline)] rounded-lg"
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
                          placeholder="Ej. 09:00 — 21:00"
                          className="w-full px-3 py-2 text-sm bg-white border border-[var(--border-hairline)] rounded-lg"
                        />
                      </div>
                    </div>

                    <label className="flex items-center justify-between gap-3 p-3 bg-white border border-[var(--border-hairline)] rounded-xl cursor-pointer">
                      <div>
                        <span className="block text-xs font-semibold text-[var(--ink-primary)]">
                          Mostrar horario al público
                        </span>
                        <span className="block text-[11px] text-[var(--ink-muted)]">
                          Desactívalo si prefieres ocultar el horario en la portada y en el menú.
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
                        className="w-full px-3 py-2 text-sm bg-white border border-[var(--border-hairline)] rounded-lg"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Referencia de ubicación
                      </label>
                      <input
                        type="text"
                        maxLength={180}
                        value={webForm.addressReference}
                        onChange={(e) =>
                          setWebForm({ ...webForm, addressReference: e.target.value })
                        }
                        className="w-full px-3 py-2 text-sm bg-white border border-[var(--border-hairline)] rounded-lg"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold mb-1">
                        Enlace Google Maps (https://)
                      </label>
                      <input
                        type="url"
                        maxLength={400}
                        value={webForm.mapsUrl}
                        onChange={(e) =>
                          setWebForm({ ...webForm, mapsUrl: e.target.value })
                        }
                        className="w-full px-3 py-2 text-sm bg-white border border-[var(--border-hairline)] rounded-lg"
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
                          className="w-full px-3 py-2 text-sm bg-white border border-[var(--border-hairline)] rounded-lg"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold mb-1">
                          Instagram
                        </label>
                        <input
                          type="text"
                          maxLength={60}
                          value={webForm.instagram}
                          onChange={(e) =>
                            setWebForm({ ...webForm, instagram: e.target.value })
                          }
                          className="w-full px-3 py-2 text-sm bg-white border border-[var(--border-hairline)] rounded-lg"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Hero Block */}
                  <div className="p-4 bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-2xl space-y-3">
                    <h3 className="font-display text-base font-bold">
                      Portada principal
                    </h3>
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
                        className="w-full px-3 py-2 text-sm bg-white border border-[var(--border-hairline)] rounded-lg"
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
                        className="w-full px-3 py-2 text-sm bg-white border border-[var(--border-hairline)] rounded-lg resize-none"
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
                      placeholder="Nombre de la foto (ej. Frappé de Caramelo)"
                      className="w-full px-3 py-2 text-sm bg-white border border-[var(--border-hairline)] rounded-lg"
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
                        className="flex-1 px-3 py-2 text-xs bg-white border border-[var(--border-hairline)] rounded-lg"
                      />
                      <button
                        type="submit"
                        disabled={saving}
                        className="px-4 py-2 bg-[var(--ink-primary)] text-white text-xs font-semibold rounded-lg cursor-pointer"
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
                        Aún no suben imágenes nuevas; arriba puedes subir fotos o usar las {PRESET_GALLERY.length} fotografías originales incluidas.
                      </p>
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        {mediaAssets.map((asset) => (
                          <div
                            key={asset.id}
                            className="border border-[var(--border-hairline)] rounded-xl overflow-hidden bg-white"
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
                                onClick={() => deleteMediaAsset(asset.id)}
                                title="Eliminar de galería"
                                className="text-[var(--ink-muted)] hover:text-rose-700 cursor-pointer shrink-0"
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
                  <div className="p-4 bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-2xl space-y-2">
                    <h3 className="font-display text-base font-bold">
                      ¿Cómo verificamos quién trabaja en la cafetería?
                    </h3>
                    <p className="text-xs sm:text-sm text-[var(--ink-secondary)] leading-relaxed">
                      Cada guardado pasa por una validación en el servidor de Firebase: la cuenta debe iniciar sesión con Google, tener correo verificado y estar registrada como activa en esta lista autorizada únicamente por el dueño. Cualquier otra persona recibe acceso denegado automáticamente.
                    </p>
                  </div>

                  {!role.isOwner ? (
                    <p className="text-xs text-[var(--ink-secondary)]">
                      Has iniciado sesión como colaborador autorizado. Solo el dueño principal puede agregar o suspender cuentas del equipo.
                    </p>
                  ) : (
                    <>
                      <form
                        onSubmit={handleAddStaff}
                        className="p-4 bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-2xl space-y-3"
                      >
                        <h4 className="text-xs font-semibold text-[var(--ink-primary)]">
                          Autorizar nuevo trabajador (cuenta Google)
                        </h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <input
                            type="text"
                            maxLength={80}
                            value={newStaffName}
                            onChange={(e) => setNewStaffName(e.target.value)}
                            placeholder="Nombre (ej. Carlos Barista)"
                            className="px-3 py-2 text-sm bg-white border border-[var(--border-hairline)] rounded-lg"
                          />
                          <input
                            type="email"
                            maxLength={120}
                            value={newStaffEmail}
                            onChange={(e) => setNewStaffEmail(e.target.value)}
                            placeholder="correo@gmail.com"
                            className="px-3 py-2 text-sm bg-white border border-[var(--border-hairline)] rounded-lg"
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
                            Aún no has agregado colaboradores adicionales. Actualmente solo tú como dueño puedes editar.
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
                                  onClick={() => toggleStaffActive(member)}
                                  title={
                                    member.active ? 'Pausar acceso' : 'Reactivar acceso'
                                  }
                                  className="px-2.5 h-9 inline-flex items-center gap-1 text-xs font-semibold rounded-lg border border-[var(--border-hairline)] cursor-pointer"
                                >
                                  {member.active ? (
                                    <>
                                      <UserX className="w-3.5 h-3.5 text-amber-700" />
                                      <span>Pausar</span>
                                    </>
                                  ) : (
                                    <>
                                      <UserCheck className="w-3.5 h-3.5 text-emerald-700" />
                                      <span>Activar</span>
                                    </>
                                  )}
                                </button>
                                <button
                                  type="button"
                                  disabled={saving}
                                  onClick={() => removeStaffMember(member.id)}
                                  title="Quitar del equipo"
                                  className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-[var(--border-hairline)] hover:text-rose-700 cursor-pointer"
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
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
