import { FormEvent, Suspense, lazy, useEffect, useState } from 'react';
import { User, onAuthStateChanged } from 'firebase/auth';
import { Check, Copy, Search, WifiOff, X } from 'lucide-react';
import {
  DEFAULT_SITE_CONFIG,
  DrinkSizeOption,
  INITIAL_CATEGORY_SEED,
  INITIAL_MENU_SEED,
  INITIAL_POSTS_SEED,
  MediaAsset,
  MenuCategoryGroup,
  MenuItem,
  PostItem,
  SiteConfig,
  formatHNL,
  formatItemCategoryPath,
  getAllUniqueSizes,
  getDrinkSizes,
  getMinDrinkPrice,
  getPriceForSize,
  hasSizeOption,
  mergeCategoriesWithItems,
  resolveDrinkImage,
  resolveHeroCutoutImage,
  resolveHeroProductImage,
} from './data/menu';
import { auth } from './lib/firebase';
import { ensureHeroCutoutImage } from './lib/backgroundRemover';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PWAInstallButton } from './components/PWAInstallButton';
import { ResilientImage } from './components/ResilientImage';
import { SubcategorySelect } from './components/SubcategorySelect';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import {
  StaffStatus,
  getCachedCategories,
  getCachedMenuItems,
  getCachedPosts,
  getCachedSiteConfig,
  recordOrderEvent,
  subscribeToCategories,
  subscribeToMedia,
  subscribeToMenu,
  subscribeToPosts,
  subscribeToSiteConfig,
  verifyStaffRole,
} from './services/cmsService';

const SellerMenuPanel = lazy(() =>
  import('./components/SellerMenuPanel').then((mod) => ({
    default: mod.SellerMenuPanel,
  }))
);

function buildWhatsAppUrl(phoneRaw: string, message?: string): string {
  const digits = phoneRaw.replace(/\D/g, '');
  const normalized =
    digits.length === 8 ? `504${digits}` : digits || '50498004520';
  const base = `https://wa.me/${normalized}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

function buildInstagramUrl(handleRaw: string): string {
  const cleaned = handleRaw.trim().replace(/^@+/, '').replace(/\s+/g, '');
  return `https://www.instagram.com/${cleaned || 'alaskaice.hn'}/`;
}

function normalizeSearchText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function StudioLanding() {
  const isOnline = useOnlineStatus();
  const [siteConfig, setSiteConfig] = useState<SiteConfig>(() => getCachedSiteConfig());
  const [cloudItems, setCloudItems] = useState<MenuItem[]>(
    () => getCachedMenuItems().items
  );
  const [hasCloudMenu, setHasCloudMenu] = useState<boolean>(
    () => getCachedMenuItems().fromCloud
  );
  const [cloudCategories, setCloudCategories] = useState<MenuCategoryGroup[]>(
    () => getCachedCategories().categories
  );
  const [hasCloudCategories, setHasCloudCategories] = useState<boolean>(
    () => getCachedCategories().fromCloud
  );

  const [cloudPosts, setCloudPosts] = useState<PostItem[]>(
    () => getCachedPosts().posts
  );
  const [hasCloudPosts, setHasCloudPosts] = useState<boolean>(
    () => getCachedPosts().fromCloud
  );
  const [mediaAssets, setMediaAssets] = useState<MediaAsset[]>([]);

  const [user, setUser] = useState<User | null>(auth.currentUser);
  const [authReady, setAuthReady] = useState(false);
  const [role, setRole] = useState<StaffStatus>({ isOwner: false, isStaff: false });

  const [drawerOpen, setDrawerOpen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const params = new URLSearchParams(window.location.search);
    return params.get('menu') === '1' || window.location.hash === '#menu';
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('Todas');
  const [subcategoryFilter, setSubcategoryFilter] = useState<string>('Todas');
  const [sizeFilter, setSizeFilter] = useState<string>('Todos');
  const [selectedSizeByDrink, setSelectedSizeByDrink] = useState<Record<string, string>>({});
  const [previewItem, setPreviewItem] = useState<MenuItem | null>(null);
  const [sellerPanelOpen, setSellerPanelOpen] = useState(false);
  const [sellerPanelLoaded, setSellerPanelLoaded] = useState(false);
  const [addressCopied, setAddressCopied] = useState(false);

  const [contactName, setContactName] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [contactError, setContactError] = useState('');
  const [contactSent, setContactSent] = useState(false);
  const [whatsappHref, setWhatsappHref] = useState('');

  useEffect(() => {
    const unsubSite = subscribeToSiteConfig(
      (cfg) => setSiteConfig(cfg),
      (err) => console.error(err)
    );
    const unsubMenu = subscribeToMenu(
      (items, fromCloud) => {
        setCloudItems(items);
        setHasCloudMenu(fromCloud);
      },
      (err) => console.error(err)
    );
    const unsubCategories = subscribeToCategories(
      (cats, fromCloud) => {
        setCloudCategories(cats);
        setHasCloudCategories(fromCloud);
      },
      (err) => console.error(err)
    );
    const unsubPosts = subscribeToPosts(
      (posts, fromCloud) => {
        setCloudPosts(posts);
        setHasCloudPosts(fromCloud);
      },
      (err) => console.error(err)
    );
    const unsubMedia = subscribeToMedia(
      (assets) => setMediaAssets(assets),
      (err) => console.error(err)
    );

    return () => {
      unsubSite();
      unsubMenu();
      unsubCategories();
      unsubPosts();
      unsubMedia();
    };
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (nextUser) {
        const verified = await verifyStaffRole(nextUser);
        setRole(verified);
      } else {
        setRole({ isOwner: false, isStaff: false });
      }
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!drawerOpen && !previewItem) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (previewItem) {
          setPreviewItem(null);
        } else {
          setDrawerOpen(false);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [drawerOpen, previewItem]);

  const activeMenuItems = hasCloudMenu ? cloudItems : INITIAL_MENU_SEED;
  const activeCategories = mergeCategoriesWithItems(
    hasCloudCategories ? cloudCategories : INITIAL_CATEGORY_SEED,
    activeMenuItems
  );
  const activePosts = hasCloudPosts ? cloudPosts : INITIAL_POSTS_SEED;
  const availableItems = activeMenuItems.filter((item) => item.available);
  const publishedPosts = activePosts.filter((post) => post.published);

  const drawerCategories = activeCategories
    .map((cat) => cat.name)
    .filter((catName) =>
      availableItems.some(
        (item) => item.category.toLowerCase() === catName.toLowerCase()
      )
    );

  const effectiveCategoryFilter =
    categoryFilter === 'Todas' ||
    drawerCategories.some((c) => c.toLowerCase() === categoryFilter.toLowerCase())
      ? categoryFilter
      : 'Todas';

  const itemsInSelectedCategory =
    effectiveCategoryFilter === 'Todas'
      ? availableItems
      : availableItems.filter(
          (item) =>
            item.category.toLowerCase() === effectiveCategoryFilter.toLowerCase()
        );

  const configuredSubsForSelection =
    effectiveCategoryFilter === 'Todas'
      ? activeCategories.flatMap((c) => c.subcategories)
      : (activeCategories.find(
          (c) => c.name.toLowerCase() === effectiveCategoryFilter.toLowerCase()
        )?.subcategories ?? []);

  const drawerSubcategories = Array.from(
    new Set(
      [
        ...configuredSubsForSelection,
        ...itemsInSelectedCategory.map((i) => i.subcategory),
      ].filter((sub) =>
        Boolean(sub) &&
        itemsInSelectedCategory.some(
          (item) => item.subcategory.toLowerCase() === sub.toLowerCase()
        )
      )
    )
  );

  const effectiveSubcategoryFilter =
    subcategoryFilter === 'Todas' ||
    drawerSubcategories.some(
      (s) => s.toLowerCase() === subcategoryFilter.toLowerCase()
    )
      ? subcategoryFilter
      : 'Todas';

  const allSizes = getAllUniqueSizes(availableItems);
  const effectiveSizeFilter =
    sizeFilter === 'Todos' ||
    allSizes.some((s) => s.toLowerCase() === sizeFilter.toLowerCase())
      ? sizeFilter
      : 'Todos';

  const normalizedSearch = normalizeSearchText(searchQuery);

  const filteredDrawerItems = itemsInSelectedCategory.filter((item) => {
    const matchesSub =
      effectiveSubcategoryFilter === 'Todas' ||
      item.subcategory.toLowerCase() === effectiveSubcategoryFilter.toLowerCase();
    const matchesSize =
      effectiveSizeFilter === 'Todos' || hasSizeOption(item, effectiveSizeFilter);
    const matchesSearch =
      normalizedSearch.length === 0 ||
      normalizeSearchText(
        `${item.name} ${item.description} ${item.highlightNote} ${item.category} ${item.subcategory}`
      ).includes(normalizedSearch);
    return matchesSub && matchesSize && matchesSearch;
  });

  const inStockItems = availableItems.filter((item) => !item.soldOut);
  const pricePool = inStockItems.length > 0 ? inStockItems : availableItems;
  const minPrice = pricePool.reduce(
    (min, item) => Math.min(min, getMinDrinkPrice(item)),
    Number.POSITIVE_INFINITY
  );
  const displayMinPrice = Number.isFinite(minPrice) ? formatHNL(minPrice) : 'L 85';

  const heroMainDrink =
    availableItems.find((item) => item.id === siteConfig.heroProductId) ??
    activeMenuItems.find((item) => item.id === siteConfig.heroProductId) ??
    availableItems[0] ??
    INITIAL_MENU_SEED[0];

  const heroDrinkSizes = getDrinkSizes(heroMainDrink);
  const heroMinPrice = formatHNL(getMinDrinkPrice(heroMainDrink));
  const heroPriceLabel =
    heroDrinkSizes.length > 1 ? `Desde ${heroMinPrice}` : heroMinPrice;

  const rawHeroImg =
    heroMainDrink.id === siteConfig.heroProductId && siteConfig.heroImage
      ? resolveHeroCutoutImage(siteConfig.heroImage)
      : resolveHeroProductImage(heroMainDrink);

  const [heroCutoutSrc, setHeroCutoutSrc] = useState<string>(rawHeroImg);

  useEffect(() => {
    let active = true;
    setHeroCutoutSrc(rawHeroImg);
    if (rawHeroImg.includes('-cutout.')) {
      return () => {
        active = false;
      };
    }
    void ensureHeroCutoutImage(rawHeroImg).then((cutout) => {
      if (active && cutout) {
        setHeroCutoutSrc(cutout);
      }
    });
    return () => {
      active = false;
    };
  }, [rawHeroImg]);

  const handleCopyAddress = async () => {
    try {
      await navigator.clipboard.writeText(siteConfig.address);
      setAddressCopied(true);
      window.setTimeout(() => setAddressCopied(false), 1800);
    } catch {
      setAddressCopied(false);
    }
  };

  const openSellerPanel = () => {
    setSellerPanelLoaded(true);
    setSellerPanelOpen(true);
  };

  const getActiveOptionForDrink = (drink: MenuItem): DrinkSizeOption => {
    const drinkSizes = getDrinkSizes(drink);
    if (effectiveSizeFilter !== 'Todos') {
      const matched = drinkSizes.find(
        (entry) => entry.label.toLowerCase() === effectiveSizeFilter.toLowerCase()
      );
      if (matched) return matched;
    }
    const storedLabel = selectedSizeByDrink[drink.id];
    if (storedLabel) {
      const matchedStored = drinkSizes.find(
        (entry) => entry.label.toLowerCase() === storedLabel.toLowerCase()
      );
      if (matchedStored) return matchedStored;
    }
    return drinkSizes[0];
  };

  const handleDirectWhatsAppOrder = (drink: MenuItem, option: DrinkSizeOption) => {
    void recordOrderEvent({
      itemId: drink.id,
      itemName: drink.name,
      sizeLabel: option.label,
      price: option.price,
      source: 'whatsapp',
    }).catch(() => {});

    const msg = `Hola Alaska Ice Dale Coffee, quiero pedir ${drink.name} en tamaño ${option.label} (${formatHNL(option.price)}).`;
    const anchor = document.createElement('a');
    anchor.href = buildWhatsAppUrl(siteConfig.whatsapp, msg);
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
  };

  const handleContactSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (contactName.trim().length < 2) {
      setContactError('Por favor escribe tu nombre.');
      return;
    }
    if (contactMessage.trim().length < 4) {
      setContactError('Cuéntanos qué bebida o información necesitas.');
      return;
    }
    setContactError('');

    const formattedText = [
      'Hola Alaska Ice Dale Coffee',
      `Nombre: ${contactName.trim()}`,
      `Mensaje: ${contactMessage.trim()}`,
    ].join('\n');

    const waUrl = buildWhatsAppUrl(siteConfig.whatsapp, formattedText);
    setWhatsappHref(waUrl);
    setContactSent(true);

    const anchor = document.createElement('a');
    anchor.href = waUrl;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
  };

  return (
    <div className="relative min-h-[100dvh] w-full bg-[#08090B] text-[#F5F5F7] overflow-hidden flex flex-col justify-between">
      {/* Single neutral overhead studio light from top center (no color glows) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_48%_40%_at_50%_6%,rgba(255,255,255,0.12)_0%,rgba(255,255,255,0.035)_48%,rgba(8,9,11,0)_78%)]"
      />

      {/* Top Corner Logo & Real Schedule */}
      <header className="relative z-10 w-full px-5 sm:px-8 lg:px-12 pt-5 sm:pt-7 flex items-center justify-between gap-4 font-mono text-[11px] sm:text-xs uppercase tracking-[0.14em] text-zinc-400">
        <img
          src="/assets/aistudio/alaska-ice-logo-round.webp"
          alt={`Logo Alaska Ice Dale Coffee${siteConfig.locationLabel ? ` — ${siteConfig.locationLabel}` : ''}`}
          width={56}
          height={56}
          loading="eager"
          decoding="sync"
          fetchPriority="high"
          className="w-12 h-12 sm:w-14 sm:h-14 rounded-full object-contain select-none shrink-0 drop-shadow-[0_6px_18px_rgba(0,0,0,0.75)]"
        />
        {siteConfig.showHours && (
          <span className="tabular-nums text-right">{siteConfig.hours}</span>
        )}
      </header>

      {/* Center Stage: Edge-to-Edge Monumental Sans + Floating Cutout Drink Above Letters + Studio Shadow */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-2 py-8">
        <h1 className="sr-only">
          {siteConfig.heroTitle} — Cafés fríos, frappés y sodas italianas
        </h1>

        {/* Massive edge-to-edge single thick sans title */}
        <div
          aria-hidden="true"
          className="w-full flex items-center justify-center select-none pointer-events-none"
        >
          <span className="font-display font-black uppercase text-white text-[15.4vw] sm:text-[14.8vw] leading-[0.82] tracking-[-0.055em] whitespace-nowrap text-center">
            {siteConfig.heroTitle || 'ALASKA ICE'}
          </span>
        </div>

        {/* Floating product centered OVER the title, obscuring center letters, single 5s cycle */}
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none z-20">
          <div className="studio-float aspect-square flex items-center justify-center w-[210px] sm:w-[270px] md:w-[320px] lg:w-[350px]">
            <img
              src={heroCutoutSrc || rawHeroImg}
              alt={heroMainDrink.name}
              referrerPolicy="no-referrer"
              loading="eager"
              decoding="sync"
              fetchPriority="high"
              className="w-full h-full object-contain drop-shadow-[0_28px_36px_rgba(0,0,0,0.85)]"
            />
          </div>
          {/* Soft grounded studio floor shadow beneath floating drink */}
          <div
            aria-hidden="true"
            className="studio-shadow -mt-2 w-36 sm:w-48 md:w-56 h-5 bg-[radial-gradient(ellipse_at_center,rgba(0,0,0,0.88)_0%,rgba(0,0,0,0.38)_45%,rgba(0,0,0,0)_74%)]"
          />
        </div>
      </main>

      {/* Bottom Corner Metadata + Single Frosted Glass Bar with 1 Primary Action Button */}
      <footer className="relative z-20 w-full px-5 sm:px-8 lg:px-12 pb-6 sm:pb-8 flex flex-col gap-5">
        <div className="w-full flex items-end justify-between gap-4 font-mono text-[11px] sm:text-xs uppercase tracking-[0.14em] text-zinc-400">
          <span>{allSizes.length > 0 ? allSizes.join(' / ') : '16 oz / 20 oz'}</span>
          <span className="tabular-nums text-right">Desde {displayMinPrice}</span>
        </div>

        {/* Single Frosted Glass Bottom Bar with ONE action button */}
        <div className="w-full flex flex-col items-center gap-2.5">
          {!isOnline && (
            <p className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-500/15 border border-amber-400/30 font-mono text-[11px] text-amber-200">
              <WifiOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Sin internet — Mostrando menú y precios guardados</span>
            </p>
          )}
          <div className="w-full max-w-md px-3 py-2.5 rounded-2xl bg-white/[0.08] backdrop-blur-xl border border-white/[0.14] shadow-[0_20px_50px_rgba(0,0,0,0.55)] flex items-center justify-between gap-4">
            <div className="pl-2 min-w-0">
              <p className="text-xs font-semibold text-white truncate">
                {heroMainDrink.name}
              </p>
              <p
                className={`font-mono text-[11px] tabular-nums ${
                  heroMainDrink.soldOut ? 'text-rose-300 uppercase tracking-wider' : 'text-zinc-300'
                }`}
              >
                {heroMainDrink.soldOut ? 'Agotado' : heroPriceLabel}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="px-5 py-2.5 min-h-[42px] bg-white hover:bg-zinc-200 text-[#08090B] text-xs sm:text-sm font-bold rounded-xl transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              Ver menú y pedir
            </button>
          </div>
        </div>
      </footer>

      {/* Interactive Menu, Contact & CMS Sheet (Opens only when user clicks the frosted glass dock button) */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-40 flex items-end sm:items-center justify-center sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Menú completo y pedidos de Alaska Ice"
        >
          <div
            className="drawer-backdrop-enter fixed inset-0 bg-black/75 backdrop-blur-sm"
            onClick={() => setDrawerOpen(false)}
          />

          <div className="drawer-panel-enter relative z-10 w-full max-w-3xl max-h-[90dvh] bg-[#101216] text-[#F5F5F7] border border-white/12 rounded-t-3xl sm:rounded-2xl overflow-hidden flex flex-col shadow-2xl">
            <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-lg sm:text-xl font-bold text-white">
                  Menú de barra en lempiras
                </h2>
                {siteConfig.showHours && (
                  <p className="font-mono text-xs text-zinc-400 mt-0.5">
                    {siteConfig.hours}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Cerrar menú"
                className="w-10 h-10 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-300 hover:text-white inline-flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
              {!isOnline && (
                <div className="px-3.5 py-2.5 rounded-xl bg-amber-500/12 border border-amber-400/25 flex items-center gap-2.5 text-xs text-amber-200">
                  <WifiOff className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    Modo sin conexión activo: puedes consultar todas las bebidas, precios y horarios guardados.
                  </span>
                </div>
              )}

              {/* Real-time search bar & Category / Subcategory / Size Filters */}
              <div className="space-y-3 pb-4 border-b border-white/10">
                <div className="relative">
                  <Search
                    className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Buscar bebida o ingrediente (ej. espresso, galleta, fresa)..."
                    aria-label="Buscar bebidas por nombre o ingredientes"
                    className="w-full pl-10 pr-10 py-2.5 text-xs sm:text-sm bg-white/[0.06] border border-white/12 rounded-xl text-white placeholder:text-zinc-500 focus:outline-none focus:border-white/35 transition-colors [&::-webkit-search-cancel-button]:appearance-none"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Limpiar búsqueda"
                      className="w-7 h-7 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 inline-flex items-center justify-center absolute right-2 top-1/2 -translate-y-1/2 transition-colors cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {(drawerCategories.length > 0 ||
                  drawerSubcategories.length > 0 ||
                  allSizes.length > 0) && (
                  <div className="space-y-3 pt-1">
                  {drawerCategories.length > 0 && (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-xs uppercase tracking-wider text-zinc-400">
                        Categoría
                      </span>
                      <div
                        className="inline-flex flex-wrap items-center gap-1 p-1 bg-white/[0.06] rounded-lg"
                        role="group"
                        aria-label="Filtrar por categoría"
                      >
                        {['Todas', ...drawerCategories].map((catName) => {
                          const active =
                            effectiveCategoryFilter.toLowerCase() ===
                            catName.toLowerCase();
                          return (
                            <button
                              key={catName}
                              type="button"
                              onClick={() => {
                                setCategoryFilter(catName);
                                setSubcategoryFilter('Todas');
                              }}
                              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                                active
                                  ? 'bg-white text-[#08090B]'
                                  : 'text-zinc-300 hover:text-white'
                              }`}
                            >
                              {catName}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {drawerSubcategories.length > 0 && (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-xs uppercase tracking-wider text-zinc-400">
                        Subcategoría
                      </span>
                      <SubcategorySelect
                        value={effectiveSubcategoryFilter}
                        options={[
                          { label: 'Todas', count: itemsInSelectedCategory.length },
                          ...drawerSubcategories.map((subName) => ({
                            label: subName,
                            count: itemsInSelectedCategory.filter(
                              (item) =>
                                item.subcategory.toLowerCase() === subName.toLowerCase()
                            ).length,
                          })),
                        ]}
                        onChange={(nextSub) => setSubcategoryFilter(nextSub)}
                      />
                    </div>
                  )}

                  {allSizes.length > 0 && (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-xs uppercase tracking-wider text-zinc-400">
                        Tamaño
                      </span>
                      <div
                        className="inline-flex flex-wrap items-center gap-1 p-1 bg-white/[0.06] rounded-lg"
                        role="group"
                        aria-label="Filtrar por tamaño"
                      >
                        {['Todos', ...allSizes].map((sizeLabel) => {
                          const active =
                            effectiveSizeFilter.toLowerCase() ===
                            sizeLabel.toLowerCase();
                          return (
                            <button
                              key={sizeLabel}
                              type="button"
                              onClick={() => setSizeFilter(sizeLabel)}
                              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer tabular-nums ${
                                active
                                  ? 'bg-white text-[#08090B]'
                                  : 'text-zinc-300 hover:text-white'
                              }`}
                            >
                              {sizeLabel}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                  </div>
                )}
              </div>

              {/* Drinks Ledger */}
              <div className="divide-y divide-white/10 border-b border-white/10">
                {filteredDrawerItems.length === 0 ? (
                  <div className="py-8 text-center space-y-3">
                    <p className="text-sm text-zinc-400">
                      {normalizedSearch
                        ? `No encontramos bebidas que coincidan con "${searchQuery.trim()}".`
                        : 'No hay productos disponibles con este filtro.'}
                    </p>
                    {(normalizedSearch ||
                      effectiveCategoryFilter !== 'Todas' ||
                      effectiveSubcategoryFilter !== 'Todas' ||
                      effectiveSizeFilter !== 'Todos') && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchQuery('');
                          setCategoryFilter('Todas');
                          setSubcategoryFilter('Todas');
                          setSizeFilter('Todos');
                        }}
                        className="px-3.5 py-2 text-xs font-semibold bg-white/10 hover:bg-white/15 text-white rounded-lg transition-colors cursor-pointer"
                      >
                        Limpiar búsqueda y filtros
                      </button>
                    )}
                  </div>
                ) : (
                  filteredDrawerItems.map((item) => {
                    const drinkImg = resolveDrinkImage(item);
                    const drinkSizes = getDrinkSizes(item);
                    const activeOption = getActiveOptionForDrink(item);
                    const displayPrice =
                      effectiveSizeFilter !== 'Todos'
                        ? getPriceForSize(item, effectiveSizeFilter)
                        : activeOption.price;

                    return (
                      <article
                        key={item.id}
                        className={`py-5 first:pt-0 flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-5 ${
                          item.soldOut ? 'opacity-75' : ''
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setPreviewItem(item)}
                          aria-label={`Ampliar foto de ${item.name}`}
                          className="relative w-22 h-22 sm:w-24 sm:h-24 rounded-xl overflow-hidden bg-zinc-900 shrink-0 cursor-pointer"
                        >
                          <ResilientImage
                            src={drinkImg}
                            alt={item.name}
                            fallbackLabel={item.name}
                            className={`w-full h-full object-cover transition-all ${
                              item.soldOut ? 'opacity-45 grayscale' : ''
                            }`}
                          />
                          {item.soldOut && (
                            <span className="absolute inset-x-0 bottom-0 py-0.5 bg-black/80 font-mono text-[10px] uppercase tracking-wider text-rose-300 text-center">
                              Agotado
                            </span>
                          )}
                        </button>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2 mb-1">
                            <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                              {formatItemCategoryPath(item)}
                            </p>
                            {item.soldOut && (
                              <span className="px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider bg-rose-500/15 text-rose-300 border border-rose-500/30 rounded">
                                Agotado
                              </span>
                            )}
                          </div>
                          <h3
                            className={`font-display text-lg font-bold ${
                              item.soldOut ? 'text-zinc-400' : 'text-white'
                            }`}
                          >
                            {item.name}
                          </h3>
                          <p className="text-xs sm:text-sm text-zinc-400 mt-1 leading-relaxed">
                            {item.description}
                          </p>

                          {/* Per-drink available sizes */}
                          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                            {drinkSizes.map((opt) => {
                              const isSelected =
                                opt.label.toLowerCase() ===
                                activeOption.label.toLowerCase();
                              if (
                                item.soldOut ||
                                drinkSizes.length === 1 ||
                                effectiveSizeFilter !== 'Todos'
                              ) {
                                return (
                                  <span
                                    key={opt.label}
                                    className={`px-2 py-0.5 text-[11px] font-mono rounded-md tabular-nums ${
                                      item.soldOut
                                        ? 'bg-white/[0.03] text-zinc-500'
                                        : isSelected
                                          ? 'bg-white/15 text-white'
                                          : 'bg-white/[0.04] text-zinc-400'
                                    }`}
                                  >
                                    {opt.label} {formatHNL(opt.price)}
                                  </span>
                                );
                              }
                              return (
                                <button
                                  key={opt.label}
                                  type="button"
                                  onClick={() =>
                                    setSelectedSizeByDrink((prev) => ({
                                      ...prev,
                                      [item.id]: opt.label,
                                    }))
                                  }
                                  className={`px-2.5 py-1 text-[11px] font-mono rounded-md transition-colors cursor-pointer tabular-nums ${
                                    isSelected
                                      ? 'bg-white text-[#08090B] font-semibold'
                                      : 'bg-white/[0.06] text-zinc-300 hover:bg-white/12 hover:text-white'
                                  }`}
                                >
                                  {opt.label} {formatHNL(opt.price)}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                          <div className="text-left sm:text-right">
                            <span
                              className={`font-display text-lg font-bold tabular-nums block ${
                                item.soldOut ? 'text-zinc-500 line-through' : 'text-white'
                              }`}
                            >
                              {formatHNL(displayPrice)}
                            </span>
                            <span className="font-mono text-[11px] text-zinc-400 tabular-nums">
                              {item.soldOut ? 'Agotado' : activeOption.label}
                            </span>
                          </div>
                          {item.soldOut ? (
                            <button
                              type="button"
                              disabled
                              className="px-3.5 py-2 text-xs font-semibold bg-white/[0.04] text-zinc-500 border border-white/10 rounded-lg whitespace-nowrap cursor-not-allowed"
                            >
                              Agotado
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleDirectWhatsAppOrder(item, activeOption)}
                              className="px-3.5 py-2 text-xs font-semibold bg-white/10 hover:bg-white hover:text-[#08090B] text-white rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                            >
                              Pedir por WhatsApp
                            </button>
                          )}
                        </div>
                      </article>
                    );
                  })
                )}
              </div>

              {/* Latest Posts if available */}
              {publishedPosts.length > 0 && (
                <div className="space-y-4">
                  <h3 className="font-display text-base font-bold text-white">
                    Novedades
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    {publishedPosts.map((post) => (
                      <div key={post.id} className="pt-3 border-t border-white/10">
                        <p className="font-mono text-[11px] text-zinc-400 mb-1">
                          {post.tag} / {post.publishedDate}
                        </p>
                        <p className="text-sm font-semibold text-white mb-1">
                          {post.title}
                        </p>
                        <p className="text-xs text-zinc-400 leading-relaxed">
                          {post.summary}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Location & Direct WhatsApp Message */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 border-t border-white/10">
                <div className="space-y-3">
                  <h3 className="font-display text-base font-bold text-white">
                    Visítanos en barra
                  </h3>
                  {siteConfig.locationLabel && (
                    <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-400">
                      {siteConfig.locationLabel}
                    </p>
                  )}
                  <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
                    {siteConfig.address}
                  </p>
                  {siteConfig.addressReference && (
                    <p className="text-xs text-zinc-400">
                      {siteConfig.addressReference}
                    </p>
                  )}
                  {siteConfig.showHours && (
                    <p className="font-mono text-xs text-zinc-400 tabular-nums">
                      Horario: {siteConfig.hours}
                    </p>
                  )}
                  <div className="flex flex-wrap gap-2.5 pt-1">
                    {siteConfig.mapsUrl.trim().length > 0 && (
                      <a
                        href={siteConfig.mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3.5 py-2 text-xs font-semibold bg-white text-[#08090B] rounded-lg hover:bg-zinc-200 transition-colors"
                      >
                        Google Maps
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={handleCopyAddress}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-white/10 hover:bg-white/15 text-white rounded-lg transition-colors cursor-pointer"
                    >
                      {addressCopied ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Copiada</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copiar dirección</span>
                        </>
                      )}
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-4 pt-2 text-xs text-zinc-400">
                    <a
                      href={buildWhatsAppUrl(siteConfig.whatsapp)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-white underline underline-offset-4"
                    >
                      WhatsApp {siteConfig.whatsapp}
                    </a>
                    {siteConfig.instagram.trim().length > 0 && (
                      <a
                        href={buildInstagramUrl(siteConfig.instagram)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="hover:text-white underline underline-offset-4"
                      >
                        Instagram {siteConfig.instagram}
                      </a>
                    )}
                  </div>
                </div>

                <div>
                  {contactSent ? (
                    <div className="p-4 rounded-xl bg-white/[0.04] border border-white/10 space-y-3">
                      <p className="text-sm font-semibold text-white">
                        Mensaje preparado para WhatsApp
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <a
                          href={whatsappHref || buildWhatsAppUrl(siteConfig.whatsapp)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-4 py-2 text-xs font-semibold bg-white text-[#08090B] rounded-lg"
                        >
                          Abrir WhatsApp
                        </a>
                        <button
                          type="button"
                          onClick={() => {
                            setContactSent(false);
                            setContactName('');
                            setContactMessage('');
                          }}
                          className="px-4 py-2 text-xs font-semibold bg-white/10 text-white rounded-lg cursor-pointer"
                        >
                          Nuevo mensaje
                        </button>
                      </div>
                    </div>
                  ) : (
                    <form onSubmit={handleContactSubmit} className="space-y-3">
                      <h3 className="font-display text-base font-bold text-white">
                        Consulta directa por WhatsApp
                      </h3>
                      <input
                        type="text"
                        value={contactName}
                        onChange={(e) => setContactName(e.target.value)}
                        placeholder="Tu nombre"
                        className="w-full px-3 py-2 text-xs bg-white/[0.06] border border-white/12 rounded-lg text-white placeholder:text-zinc-500 focus:outline-none focus:border-white/40"
                      />
                      <textarea
                        rows={2}
                        value={contactMessage}
                        onChange={(e) => setContactMessage(e.target.value)}
                        placeholder="Consulta sobre bebidas o eventos..."
                        className="w-full px-3 py-2 text-xs bg-white/[0.06] border border-white/12 rounded-lg text-white placeholder:text-zinc-500 focus:outline-none focus:border-white/40 resize-none"
                      />
                      {contactError && (
                        <p className="text-xs text-rose-400">{contactError}</p>
                      )}
                      <button
                        type="submit"
                        className="px-4 py-2 text-xs font-semibold bg-white hover:bg-zinc-200 text-[#08090B] rounded-lg transition-colors cursor-pointer"
                      >
                        Enviar por WhatsApp
                      </button>
                    </form>
                  )}
                </div>
              </div>
            </div>

            {(role.isStaff || !user) && (
              <div className="px-6 py-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-500">
                <span>Alaska Ice Dale Coffee</span>
                <div className="flex items-center gap-3">
                  <PWAInstallButton />
                  <button
                    type="button"
                    onClick={openSellerPanel}
                    className="hover:text-zinc-200 transition-colors cursor-pointer"
                  >
                    {role.isStaff ? 'Panel CMS' : 'Acceso equipo'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Drink Photo Lightbox */}
      {previewItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={previewItem.name}
          onClick={() => setPreviewItem(null)}
        >
          <div
            className="w-full max-w-sm bg-[#121419] border border-white/12 rounded-2xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative aspect-square w-full bg-zinc-900">
              <ResilientImage
                src={resolveDrinkImage(previewItem)}
                alt={previewItem.name}
                fallbackLabel={previewItem.name}
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                aria-label="Cerrar foto"
                className="absolute top-3 right-3 w-9 h-9 rounded-full bg-black/70 text-white inline-flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">
                  {formatItemCategoryPath(previewItem)}
                </p>
                {previewItem.soldOut && (
                  <span className="px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider bg-rose-500/15 text-rose-300 border border-rose-500/30 rounded">
                    Agotado
                  </span>
                )}
              </div>
              <h3 className="font-display text-xl font-bold text-white mb-2">
                {previewItem.name}
              </h3>
              <p className="text-xs text-zinc-400 leading-relaxed mb-4">
                {previewItem.description}
              </p>
              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/10 font-mono text-xs text-zinc-300 tabular-nums">
                {getDrinkSizes(previewItem).map((s) => (
                  <span key={s.label}>
                    {s.label} {formatHNL(s.price)}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {sellerPanelLoaded && (
        <Suspense fallback={null}>
          <SellerMenuPanel
            isOpen={sellerPanelOpen}
            onClose={() => setSellerPanelOpen(false)}
            user={user}
            authReady={authReady}
            role={role}
            items={activeMenuItems}
            hasCloudMenu={hasCloudMenu}
            categories={activeCategories}
            hasCloudCategories={hasCloudCategories}
            posts={activePosts}
            hasCloudPosts={hasCloudPosts}
            siteConfig={siteConfig}
            mediaAssets={mediaAssets}
          />
        </Suspense>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StudioLanding />
    </ErrorBoundary>
  );
}
