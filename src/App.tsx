import { FormEvent, MouseEvent, Suspense, lazy, useEffect, useState } from 'react';
import { User, onAuthStateChanged } from 'firebase/auth';
import { motion, MotionConfig } from 'motion/react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  MapPin,
  MessageCircle,
  Phone,
} from 'lucide-react';
import {
  DEFAULT_SITE_CONFIG,
  INITIAL_MENU_SEED,
  INITIAL_POSTS_SEED,
  MediaAsset,
  MenuItem,
  PostItem,
  SiteConfig,
  formatHNL,
} from './data/menu';
import { auth } from './lib/firebase';
import { scrollToSection } from './lib/scroll';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FadeInUp } from './components/FadeInUp';
import { MenuCatalog } from './components/MenuCatalog';
import { Navbar } from './components/Navbar';
import { PostsSection } from './components/PostsSection';
import { ResilientImage } from './components/ResilientImage';
import { SpecialtyShowcase } from './components/SpecialtyShowcase';
import {
  StaffStatus,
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

function LandingPage() {
  const [siteConfig, setSiteConfig] = useState<SiteConfig>(DEFAULT_SITE_CONFIG);
  const [cloudItems, setCloudItems] = useState<MenuItem[]>([]);
  const [hasCloudMenu, setHasCloudMenu] = useState(false);
  const [menuLoading, setMenuLoading] = useState(true);

  const [cloudPosts, setCloudPosts] = useState<PostItem[]>([]);
  const [hasCloudPosts, setHasCloudPosts] = useState(false);
  const [mediaAssets, setMediaAssets] = useState<MediaAsset[]>([]);

  const [user, setUser] = useState<User | null>(auth.currentUser);
  const [authReady, setAuthReady] = useState(false);
  const [role, setRole] = useState<StaffStatus>({ isOwner: false, isStaff: false });

  const [sellerPanelOpen, setSellerPanelOpen] = useState(false);
  const [sellerPanelLoaded, setSellerPanelLoaded] = useState(false);
  const [addressCopied, setAddressCopied] = useState(false);

  const [contactName, setContactName] = useState('');
  const [contactInfo, setContactInfo] = useState('');
  const [inquiryType, setInquiryType] = useState<
    'Barra para eventos' | 'Información del menú' | 'Consulta general'
  >('Barra para eventos');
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
        setMenuLoading(false);
      },
      (err) => {
        console.error(err);
        setMenuLoading(false);
      }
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

  const handleSmoothAnchor = (e: MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    scrollToSection(href);
  };

  const activeMenuItems = hasCloudMenu ? cloudItems : INITIAL_MENU_SEED;
  const activePosts = hasCloudPosts ? cloudPosts : INITIAL_POSTS_SEED;

  const availableCount = activeMenuItems.filter((item) => item.available).length;
  const minPrice = activeMenuItems
    .filter((item) => item.available)
    .reduce((min, item) => Math.min(min, item.price16), Number.POSITIVE_INFINITY);

  const heroMetrics = [
    { value: '100%', label: 'Grano Arábica hondureño de altura' },
    { value: '-4 °C', label: 'Choque térmico sobre hielo cristal' },
    {
      value: `${availableCount} ${availableCount === 1 ? 'bebida' : 'bebidas'}`,
      label: 'Cafés fríos, frappés y sodas',
    },
    {
      value: Number.isFinite(minPrice) ? `Desde ${formatHNL(minPrice)}` : 'Desde L 85',
      label: 'Precios claros en barra',
    },
  ];

  const craftPillars = [
    {
      index: '01',
      title: siteConfig.pillar1Title,
      body: siteConfig.pillar1Body,
    },
    {
      index: '02',
      title: siteConfig.pillar2Title,
      body: siteConfig.pillar2Body,
    },
    {
      index: '03',
      title: siteConfig.pillar3Title,
      body: siteConfig.pillar3Body,
    },
  ];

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

  const handleContactSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (contactName.trim().length < 2) {
      setContactError('Por favor escribe tu nombre.');
      return;
    }
    if (contactInfo.trim().length < 6) {
      setContactError('Ingresa tu WhatsApp o correo para poder responderte.');
      return;
    }
    if (contactMessage.trim().length < 6) {
      setContactError('Cuéntanos brevemente tu duda o los detalles de tu evento.');
      return;
    }
    setContactError('');

    const formattedText = [
      `Hola Alaska Ice · Dale Coffee`,
      `Motivo: ${inquiryType}`,
      `Nombre: ${contactName.trim()}`,
      `Contacto: ${contactInfo.trim()}`,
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
    <MotionConfig reducedMotion="never">
      <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--ink-primary)] overflow-x-clip">
        <Navbar />

        <main className="flex-1">
          {/* Section 1: Asymmetric Editorial Hero */}
          <section
            id="inicio"
            className="pt-8 pb-14 sm:pt-12 sm:pb-20 bg-[var(--bg-canvas)] border-b border-[var(--border-hairline)]"
          >
            <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
                {/* Left Copy Column (7 cols) */}
                <motion.div
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                  className="lg:col-span-7 flex flex-col justify-center py-2"
                >
                  <p className="text-sm font-semibold text-[var(--accent-cobalt)] mb-4">
                    {siteConfig.heroKicker}
                  </p>

                  <h1 className="font-display text-[clamp(2.35rem,4.8vw,4.25rem)] font-bold tracking-tight leading-[1.04] text-[var(--ink-primary)] text-balance mb-6">
                    {siteConfig.heroTitle}
                  </h1>

                  <p className="text-base sm:text-lg text-[var(--ink-secondary)] leading-relaxed max-w-xl mb-8">
                    {siteConfig.heroSubtitle}
                  </p>

                  <div className="flex flex-wrap items-center gap-4">
                    <a
                      href="#menu"
                      onClick={(e) => handleSmoothAnchor(e, '#menu')}
                      className="inline-flex items-center gap-2 px-6 py-3.5 min-h-[44px] bg-[var(--accent-cobalt)] hover:bg-[var(--accent-cobalt-hover)] text-white text-sm font-semibold rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-cobalt)]"
                    >
                      <span>Explorar el menú</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </a>

                    <a
                      href="#visitanos"
                      onClick={(e) => handleSmoothAnchor(e, '#visitanos')}
                      className="inline-flex items-center px-3 py-3 min-h-[44px] text-sm font-semibold text-[var(--ink-primary)] hover:text-[var(--accent-cobalt)] underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
                    >
                      Dónde estamos
                    </a>
                  </div>
                </motion.div>

                {/* Right Focal Visual Column (5 cols) */}
                <motion.div
                  initial={{ opacity: 0, y: 22 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                  className="lg:col-span-5 flex flex-col"
                >
                  <div className="flex-1 min-h-[340px] sm:min-h-[430px] rounded-2xl overflow-hidden bg-[var(--surface-subtle)] border border-[var(--border-hairline)]">
                    <ResilientImage
                      priority
                      src={siteConfig.heroImage}
                      alt={siteConfig.heroTitle}
                      fallbackLabel="Alaska Ice · Dale Coffee"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-4 pt-3 text-xs text-[var(--ink-muted)]">
                    <span>{activeMenuItems[0]?.name ?? 'Alaska Iced Latte'} · 16 oz / 20 oz</span>
                    <span className="tabular-nums font-medium text-[var(--ink-secondary)]">
                      {formatHNL(activeMenuItems[0]?.price16 ?? 85)}
                    </span>
                  </div>
                </motion.div>
              </div>

              {/* 4-column typographic anchor strip */}
              <FadeInUp delay={0.1}>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8 border-t border-[var(--border-hairline)] pt-8 mt-12">
                  {heroMetrics.map((metric) => (
                    <div key={metric.label}>
                      <p className="font-display text-2xl sm:text-3xl font-bold text-[var(--ink-primary)] tracking-tight tabular-nums">
                        {metric.value}
                      </p>
                      <p className="text-xs sm:text-sm text-[var(--ink-secondary)] mt-1">
                        {metric.label}
                      </p>
                    </div>
                  ))}
                </div>
              </FadeInUp>
            </div>
          </section>

          {/* Section 2: Asymmetric Specialties Showcase */}
          <section id="especialidades" className="py-16 sm:py-24 bg-[var(--surface-card)]">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
              <FadeInUp>
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12 lg:mb-14">
                  <div className="max-w-xl">
                    <p className="text-sm font-semibold text-[var(--accent-cobalt)] mb-2">
                      {siteConfig.specialtiesKicker}
                    </p>
                    <h2 className="font-display text-3xl sm:text-4xl font-bold text-[var(--ink-primary)] tracking-tight text-balance">
                      {siteConfig.specialtiesTitle}
                    </h2>
                  </div>
                  <p className="text-sm text-[var(--ink-secondary)] max-w-sm leading-relaxed">
                    {siteConfig.specialtiesSubtitle}
                  </p>
                </div>
              </FadeInUp>

              <SpecialtyShowcase items={activeMenuItems} />
            </div>
          </section>

          {/* Section 3: Interactive Sticky-Sidebar Menu Board */}
          <MenuCatalog
            items={activeMenuItems}
            loading={menuLoading}
            isAuthorized={role.isStaff}
            onOpenSellerPanel={openSellerPanel}
          />

          {/* Section 4: Posts / Novedades */}
          <PostsSection posts={activePosts} />

          {/* Section 5: Brand Story in Warm Roasted Espresso */}
          <section
            id="nosotros"
            className="py-16 sm:py-24 bg-[var(--ink-primary)] text-[#F7F6F2]"
          >
            <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-stretch">
                <div className="lg:col-span-7 lg:order-1 flex flex-col justify-center">
                  <FadeInUp>
                    <p className="text-sm font-medium text-[#D6D3CD] tracking-[0.01em] mb-3">
                      {siteConfig.storyKicker}
                    </p>
                    <h2 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight text-balance mb-8">
                      {siteConfig.storyTitle}
                    </h2>
                  </FadeInUp>

                  <div className="divide-y divide-white/15 border-t border-b border-white/15">
                    {craftPillars.map((pillar, index) => (
                      <FadeInUp key={pillar.index} delay={index * 0.08}>
                        <div className="py-6">
                          <div className="flex items-baseline gap-3 mb-2">
                            <span className="font-display text-sm font-bold text-[#93C5FD] tabular-nums">
                              {pillar.index}
                            </span>
                            <h3 className="font-display text-lg sm:text-xl font-semibold text-white tracking-[0.01em]">
                              {pillar.title}
                            </h3>
                          </div>
                          <p className="text-sm sm:text-base text-[#D6D3CD] leading-relaxed pl-7">
                            {pillar.body}
                          </p>
                        </div>
                      </FadeInUp>
                    ))}
                  </div>
                </div>

                <FadeInUp delay={0.1} className="lg:col-span-5 lg:order-2">
                  <div className="h-full min-h-[320px] sm:min-h-[400px] rounded-2xl overflow-hidden bg-[#221D1A] border border-white/10">
                    <ResilientImage
                      src={siteConfig.storyImage}
                      alt={siteConfig.storyTitle}
                      fallbackLabel="Alaska Ice · Dale Coffee"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </FadeInUp>
              </div>
            </div>
          </section>

          {/* Section 6: Visit Us, Location & Direct Contact */}
          <section
            id="visitanos"
            className="py-16 sm:py-24 bg-[var(--surface-card)] border-t border-[var(--border-hairline)]"
          >
            <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
                <FadeInUp className="lg:col-span-5 space-y-8">
                  <div>
                    <p className="text-sm font-semibold text-[var(--accent-cobalt)] mb-2">
                      {siteConfig.visitKicker}
                    </p>
                    <h2 className="font-display text-3xl sm:text-4xl font-bold text-[var(--ink-primary)] tracking-tight text-balance mb-4">
                      {siteConfig.visitTitle}
                    </h2>
                    <p className="text-base text-[var(--ink-secondary)] leading-relaxed">
                      {siteConfig.visitSubtitle}
                    </p>
                  </div>

                  <div className="space-y-6 pt-6 border-t border-[var(--border-hairline)]">
                    <div className="flex items-start gap-3.5">
                      <MapPin
                        className="w-5 h-5 text-[var(--accent-cobalt)] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <div className="flex-1">
                        <p className="text-sm font-semibold text-[var(--ink-primary)]">
                          Dirección y ubicación
                        </p>
                        <p className="text-sm text-[var(--ink-secondary)] mt-1 leading-relaxed">
                          {siteConfig.address}
                        </p>
                        {siteConfig.addressReference && (
                          <p className="text-xs text-[var(--ink-muted)] mt-1">
                            {siteConfig.addressReference}
                          </p>
                        )}
                        <div className="flex flex-wrap items-center gap-3 mt-4">
                          <a
                            href={siteConfig.mapsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[42px] text-xs font-semibold text-white bg-[var(--ink-primary)] hover:bg-[var(--accent-cobalt)] rounded-lg transition-colors whitespace-nowrap"
                          >
                            <span>Abrir en Google Maps</span>
                            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                          </a>
                          <button
                            type="button"
                            onClick={handleCopyAddress}
                            className="inline-flex items-center gap-1.5 px-4 py-2.5 min-h-[42px] text-xs font-semibold text-[var(--ink-primary)] bg-[var(--surface-subtle)] hover:bg-[var(--border-hairline)] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                          >
                            {addressCopied ? (
                              <>
                                <Check
                                  className="w-3.5 h-3.5 text-emerald-700"
                                  aria-hidden="true"
                                />
                                <span className="text-emerald-700">Dirección copiada</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Copiar dirección</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-start gap-3.5">
                      <Clock
                        className="w-5 h-5 text-[var(--accent-cobalt)] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <div>
                        <p className="text-sm font-semibold text-[var(--ink-primary)]">
                          Horario de atención
                        </p>
                        <p className="text-sm text-[var(--ink-secondary)] mt-0.5 tabular-nums">
                          {siteConfig.hours}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3.5">
                      <Phone
                        className="w-5 h-5 text-[var(--accent-cobalt)] shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <div>
                        <p className="text-sm font-semibold text-[var(--ink-primary)]">
                          Contacto directo
                        </p>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[var(--ink-secondary)] mt-0.5 tabular-nums">
                          <a
                            href={buildWhatsAppUrl(siteConfig.whatsapp)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover:text-[var(--accent-cobalt)] underline underline-offset-4 transition-colors"
                          >
                            WhatsApp: {siteConfig.whatsapp}
                          </a>
                          <span aria-hidden="true">·</span>
                          <a
                            href={buildInstagramUrl(siteConfig.instagram)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover:text-[var(--accent-cobalt)] underline underline-offset-4 transition-colors"
                          >
                            Instagram: {siteConfig.instagram}
                          </a>
                        </div>
                      </div>
                    </div>
                  </div>
                </FadeInUp>

                <FadeInUp
                  delay={0.1}
                  className="lg:col-span-7 bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-2xl p-6 sm:p-8"
                >
                  <div id="contacto">
                    {contactSent ? (
                      <div className="py-10 text-center flex flex-col items-center">
                        <CheckCircle2
                          className="w-11 h-11 text-emerald-700 mb-4"
                          aria-hidden="true"
                        />
                        <h3 className="font-display text-2xl font-bold text-[var(--ink-primary)] mb-2">
                          Tu mensaje está listo para WhatsApp, {contactName}
                        </h3>
                        <p className="text-sm text-[var(--ink-secondary)] max-w-md mb-6 leading-relaxed">
                          Preparamos tu consulta sobre{' '}
                          <span className="font-semibold text-[var(--ink-primary)]">
                            {inquiryType}
                          </span>
                          . Si no se abrió automáticamente, haz clic abajo para enviarlo directo a nuestra barra.
                        </p>
                        <div className="flex flex-wrap items-center justify-center gap-3">
                          <a
                            href={whatsappHref || buildWhatsAppUrl(siteConfig.whatsapp)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 px-5 py-2.5 min-h-[42px] bg-[var(--accent-cobalt)] hover:bg-[var(--accent-cobalt-hover)] text-white text-sm font-semibold rounded-lg transition-colors"
                          >
                            <MessageCircle className="w-4 h-4" aria-hidden="true" />
                            <span>Abrir en WhatsApp</span>
                          </a>
                          <button
                            type="button"
                            onClick={() => {
                              setContactSent(false);
                              setContactName('');
                              setContactInfo('');
                              setContactMessage('');
                              setWhatsappHref('');
                            }}
                            className="px-5 py-2.5 min-h-[42px] bg-[var(--surface-card)] hover:bg-[var(--surface-subtle)] border border-[var(--border-hairline)] text-[var(--ink-primary)] text-sm font-semibold rounded-lg transition-colors cursor-pointer"
                          >
                            Escribir otro mensaje
                          </button>
                        </div>
                      </div>
                    ) : (
                      <form onSubmit={handleContactSubmit} className="space-y-5">
                        <div>
                          <h3 className="font-display text-2xl font-bold text-[var(--ink-primary)]">
                            Escríbenos directamente por WhatsApp
                          </h3>
                          <p className="text-sm text-[var(--ink-secondary)] mt-1">
                            Pregúntanos por horarios, ingredientes o cotiza nuestra barra para tu próximo evento.
                          </p>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label
                              htmlFor="contact-name"
                              className="block text-xs font-semibold text-[var(--ink-primary)] mb-1.5"
                            >
                              Tu nombre
                            </label>
                            <input
                              id="contact-name"
                              type="text"
                              value={contactName}
                              onChange={(e) => setContactName(e.target.value)}
                              placeholder="Ej. Andrea Mejía"
                              className="w-full px-3.5 py-2.5 text-sm bg-[var(--surface-card)] border border-[var(--border-hairline)] rounded-lg text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--accent-cobalt)] transition-colors"
                            />
                          </div>

                          <div>
                            <label
                              htmlFor="contact-info"
                              className="block text-xs font-semibold text-[var(--ink-primary)] mb-1.5"
                            >
                              WhatsApp o correo
                            </label>
                            <input
                              id="contact-info"
                              type="text"
                              value={contactInfo}
                              onChange={(e) => setContactInfo(e.target.value)}
                              placeholder="9800-0000 / correo@ejemplo.com"
                              className="w-full px-3.5 py-2.5 text-sm bg-[var(--surface-card)] border border-[var(--border-hairline)] rounded-lg text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--accent-cobalt)] transition-colors"
                            />
                          </div>
                        </div>

                        <div>
                          <span className="block text-xs font-semibold text-[var(--ink-primary)] mb-1.5">
                            Motivo
                          </span>
                          <div className="flex flex-wrap gap-2">
                            {(
                              [
                                'Barra para eventos',
                                'Información del menú',
                                'Consulta general',
                              ] as const
                            ).map((type) => (
                              <button
                                key={type}
                                type="button"
                                onClick={() => setInquiryType(type)}
                                className={`px-3.5 py-2 min-h-[38px] text-xs font-semibold rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
                                  inquiryType === type
                                    ? 'bg-[var(--ink-primary)] border-[var(--ink-primary)] text-white'
                                    : 'bg-[var(--surface-card)] border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:border-[var(--ink-muted)]'
                                }`}
                              >
                                {type}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div>
                          <label
                            htmlFor="contact-message"
                            className="block text-xs font-semibold text-[var(--ink-primary)] mb-1.5"
                          >
                            Mensaje
                          </label>
                          <textarea
                            id="contact-message"
                            rows={3}
                            value={contactMessage}
                            onChange={(e) => setContactMessage(e.target.value)}
                            placeholder="Cuéntanos qué te gustaría saber o la fecha de tu evento..."
                            className="w-full px-3.5 py-2.5 text-sm bg-[var(--surface-card)] border border-[var(--border-hairline)] rounded-lg text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--accent-cobalt)] transition-colors resize-none"
                          />
                        </div>

                        {contactError && (
                          <p
                            role="alert"
                            className="text-xs font-medium text-rose-800 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2"
                          >
                            {contactError}
                          </p>
                        )}

                        <button
                          type="submit"
                          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[44px] bg-[var(--accent-cobalt)] hover:bg-[var(--accent-cobalt-hover)] text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
                        >
                          <MessageCircle className="w-4 h-4" aria-hidden="true" />
                          <span>Enviar por WhatsApp</span>
                        </button>
                      </form>
                    )}
                  </div>
                </FadeInUp>
              </div>
            </div>
          </section>
        </main>

        {/* Quiet Editorial Footer */}
        <footer className="bg-[var(--bg-canvas)] border-t border-[var(--border-hairline)] py-10">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div>
              <p className="font-display text-lg font-bold text-[var(--ink-primary)]">
                Alaska Ice · Dale Coffee
              </p>
              <p className="text-xs text-[var(--ink-muted)] mt-1">
                Más que café, es actitud · © {new Date().getFullYear()} Todos los derechos reservados.
              </p>
            </div>

            <nav
              aria-label="Navegación pie de página"
              className="flex flex-wrap items-center gap-6 text-sm text-[var(--ink-secondary)]"
            >
              <a
                href="#especialidades"
                onClick={(e) => handleSmoothAnchor(e, '#especialidades')}
                className="hover:text-[var(--ink-primary)] transition-colors whitespace-nowrap"
              >
                Especialidades
              </a>
              <a
                href="#menu"
                onClick={(e) => handleSmoothAnchor(e, '#menu')}
                className="hover:text-[var(--ink-primary)] transition-colors whitespace-nowrap"
              >
                Menú
              </a>
              <a
                href="#novedades"
                onClick={(e) => handleSmoothAnchor(e, '#novedades')}
                className="hover:text-[var(--ink-primary)] transition-colors whitespace-nowrap"
              >
                Posts
              </a>
              <a
                href="#nosotros"
                onClick={(e) => handleSmoothAnchor(e, '#nosotros')}
                className="hover:text-[var(--ink-primary)] transition-colors whitespace-nowrap"
              >
                Nosotros
              </a>
              <a
                href="#visitanos"
                onClick={(e) => handleSmoothAnchor(e, '#visitanos')}
                className="hover:text-[var(--ink-primary)] transition-colors whitespace-nowrap"
              >
                Ubicación
              </a>
              {(role.isStaff || !user) && (
                <button
                  type="button"
                  onClick={openSellerPanel}
                  className="hover:text-[var(--accent-cobalt)] text-[var(--ink-muted)] text-xs font-medium transition-colors whitespace-nowrap cursor-pointer"
                >
                  {role.isStaff ? 'Panel CMS' : 'Acceso equipo'}
                </button>
              )}
            </nav>
          </div>
        </footer>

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
              posts={activePosts}
              hasCloudPosts={hasCloudPosts}
              siteConfig={siteConfig}
              mediaAssets={mediaAssets}
            />
          </Suspense>
        )}
      </div>
    </MotionConfig>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <LandingPage />
    </ErrorBoundary>
  );
}
