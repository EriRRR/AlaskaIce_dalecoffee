import { useEffect, useState } from 'react';
import { SlidersHorizontal, X, ZoomIn } from 'lucide-react';
import {
  DrinkSize,
  MENU_CATEGORIES,
  MenuCategory,
  MenuItem,
  formatHNL,
  getPriceForSize,
  resolveDrinkImage,
} from '../data/menu';
import { FadeInUp } from './FadeInUp';
import { ResilientImage } from './ResilientImage';

const CATEGORIES: Array<'Todos' | MenuCategory> = ['Todos', ...MENU_CATEGORIES];

interface MenuCatalogProps {
  items: MenuItem[];
  loading: boolean;
  isAuthorized: boolean;
  onOpenSellerPanel: () => void;
}

export function MenuCatalog({
  items,
  loading,
  isAuthorized,
  onOpenSellerPanel,
}: MenuCatalogProps) {
  const [activeCategory, setActiveCategory] = useState<'Todos' | MenuCategory>('Todos');
  const [selectedSize, setSelectedSize] = useState<DrinkSize>('16 oz');
  const [previewItem, setPreviewItem] = useState<MenuItem | null>(null);

  useEffect(() => {
    if (!previewItem) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPreviewItem(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [previewItem]);

  const availableItems = items.filter((item) => item.available);
  const visibleItems =
    activeCategory === 'Todos'
      ? availableItems
      : availableItems.filter((item) => item.category === activeCategory);

  return (
    <section
      id="menu"
      className="py-16 sm:py-24 bg-[var(--bg-canvas)] border-t border-[var(--border-hairline)]"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Sticky Editorial Sidebar on Desktop */}
          <FadeInUp className="lg:col-span-4 lg:sticky lg:top-24 space-y-6">
            <div>
              <p className="text-sm font-semibold text-[var(--accent-cobalt)] mb-2">
                Tablero de barra
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[var(--ink-primary)] tracking-tight text-balance mb-3">
                El menú completo en lempiras
              </h2>
              <p className="text-sm sm:text-base text-[var(--ink-secondary)] leading-relaxed">
                Filtra por categoría, mira la presentación de cada bebida y compara precios entre 16 oz y 20 oz.
              </p>
            </div>

            {/* Category filter segmented buttons */}
            <div className="space-y-2">
              <span className="block text-xs font-semibold text-[var(--ink-muted)]">
                Categoría
              </span>
              <div
                className="flex flex-wrap gap-2"
                role="tablist"
                aria-label="Filtrar bebidas por categoría"
              >
                {CATEGORIES.map((category) => (
                  <button
                    key={category}
                    type="button"
                    role="tab"
                    aria-selected={activeCategory === category}
                    onClick={() => setActiveCategory(category)}
                    className={`px-3.5 py-2 min-h-[40px] text-xs font-semibold rounded-lg border transition-colors duration-150 whitespace-nowrap cursor-pointer ${
                      activeCategory === category
                        ? 'bg-[var(--ink-primary)] border-[var(--ink-primary)] text-white'
                        : 'bg-[var(--surface-card)] border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:border-[var(--ink-muted)]'
                    }`}
                  >
                    {category}
                  </button>
                ))}
              </div>
            </div>

            {/* Size switch */}
            <div className="space-y-2 pt-2 border-t border-[var(--border-hairline)]">
              <span className="block text-xs font-semibold text-[var(--ink-muted)]">
                Tamaño mostrado
              </span>
              <div
                className="inline-flex items-center gap-1 p-1 bg-[var(--surface-subtle)] rounded-lg"
                role="group"
                aria-label="Seleccionar tamaño de vaso"
              >
                {(['16 oz', '20 oz'] as DrinkSize[]).map((size) => (
                  <button
                    key={size}
                    type="button"
                    onClick={() => setSelectedSize(size)}
                    className={`px-4 py-2 min-h-[38px] text-xs font-semibold rounded-md transition-colors duration-150 whitespace-nowrap cursor-pointer tabular-nums ${
                      selectedSize === size
                        ? 'bg-[var(--accent-cobalt)] text-white shadow-sm'
                        : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>

            {/* Seller panel trigger: ONLY visible to authenticated authorized users */}
            {isAuthorized && (
              <div className="pt-4 border-t border-[var(--border-hairline)]">
                <button
                  type="button"
                  onClick={onOpenSellerPanel}
                  className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[40px] text-xs font-semibold text-[var(--ink-primary)] bg-[var(--surface-card)] hover:bg-[var(--surface-subtle)] border border-[var(--border-hairline)] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Administrar menú</span>
                </button>
              </div>
            )}
          </FadeInUp>

          {/* Editorial Hairline Visual Menu List */}
          <FadeInUp delay={0.08} className="lg:col-span-8">
            <div className="bg-[var(--surface-card)] border border-[var(--border-hairline)] rounded-2xl divide-y divide-[var(--border-hairline)]">
              {loading ? (
                <div className="px-6 py-12 text-center text-sm text-[var(--ink-secondary)]">
                  Cargando menú de la barra...
                </div>
              ) : visibleItems.length === 0 ? (
                <div className="px-6 py-12 text-center text-sm text-[var(--ink-secondary)]">
                  No hay bebidas disponibles en esta categoría por el momento.
                </div>
              ) : (
                visibleItems.map((item) => {
                  const drinkImg = resolveDrinkImage(item);
                  return (
                    <article
                      key={item.id}
                      className="group px-4 sm:px-6 py-4 sm:py-5 flex items-start sm:items-center gap-4 sm:gap-5 hover:bg-[var(--bg-canvas)]/60 transition-colors duration-150 first:rounded-t-2xl last:rounded-b-2xl"
                    >
                      {/* Drink Thumbnail */}
                      <button
                        type="button"
                        onClick={() => setPreviewItem(item)}
                        aria-label={`Ampliar foto de ${item.name}`}
                        className="relative w-22 h-22 sm:w-28 sm:h-28 rounded-xl overflow-hidden bg-[var(--surface-subtle)] border border-[var(--border-hairline)] shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-cobalt)]"
                      >
                        <ResilientImage
                          src={drinkImg}
                          alt={item.name}
                          fallbackLabel={item.name}
                          className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-105"
                        />
                        <span
                          aria-hidden="true"
                          className="absolute bottom-1.5 right-1.5 w-6 h-6 rounded-md bg-black/55 text-white inline-flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-150"
                        >
                          <ZoomIn className="w-3.5 h-3.5" />
                        </span>
                      </button>

                      {/* Drink Copy & Price */}
                      <div className="min-w-0 flex-1 flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-5">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[var(--ink-muted)] mb-1">
                            <span>{item.category}</span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">{selectedSize}</span>
                            {item.highlightNote && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-[var(--accent-cobalt)] font-semibold">
                                  {item.highlightNote}
                                </span>
                              </>
                            )}
                          </div>
                          <h3 className="font-display text-lg sm:text-xl font-bold text-[var(--ink-primary)] tracking-tight leading-snug">
                            {item.name}
                          </h3>
                          <p className="text-xs sm:text-sm text-[var(--ink-secondary)] mt-1 max-w-xl leading-relaxed line-clamp-2 sm:line-clamp-none">
                            {item.description}
                          </p>
                        </div>

                        <div className="flex items-baseline sm:flex-col sm:items-end justify-between gap-1 shrink-0 pt-1 sm:pt-0">
                          <span className="font-display text-lg sm:text-xl font-bold text-[var(--ink-primary)] tabular-nums whitespace-nowrap">
                            {formatHNL(getPriceForSize(item, selectedSize))}
                          </span>
                          <span className="text-xs text-[var(--ink-muted)] tabular-nums whitespace-nowrap">
                            {selectedSize === '16 oz'
                              ? `20 oz: ${formatHNL(item.price20)}`
                              : `16 oz: ${formatHNL(item.price16)}`}
                          </span>
                        </div>
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </FadeInUp>
        </div>
      </div>

      {/* Drink Photo Lightbox Modal (Showcase Only) */}
      {previewItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label={`Vista previa de ${previewItem.name}`}
          onClick={() => setPreviewItem(null)}
        >
          <div
            className="w-full max-w-md bg-[var(--surface-card)] border border-[var(--border-hairline)] rounded-2xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative aspect-square w-full bg-[var(--surface-subtle)]">
              <ResilientImage
                src={resolveDrinkImage(previewItem)}
                alt={previewItem.name}
                fallbackLabel={previewItem.name}
                className="w-full h-full object-cover"
              />
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                aria-label="Cerrar vista previa"
                className="absolute top-3 right-3 w-10 h-10 rounded-full bg-black/60 hover:bg-black/80 text-white inline-flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <div className="p-5 sm:p-6">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--accent-cobalt)] mb-1.5">
                <span>{previewItem.category}</span>
                {previewItem.highlightNote && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{previewItem.highlightNote}</span>
                  </>
                )}
              </div>
              <h3 className="font-display text-2xl font-bold text-[var(--ink-primary)] tracking-tight mb-2">
                {previewItem.name}
              </h3>
              <p className="text-sm text-[var(--ink-secondary)] leading-relaxed mb-4">
                {previewItem.description}
              </p>
              <div className="flex items-center justify-between pt-3 border-t border-[var(--border-hairline)] text-sm tabular-nums">
                <div>
                  <span className="text-xs text-[var(--ink-muted)] block">Vaso 16 oz</span>
                  <span className="font-display text-lg font-bold text-[var(--ink-primary)]">
                    {formatHNL(previewItem.price16)}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-xs text-[var(--ink-muted)] block">Vaso 20 oz</span>
                  <span className="font-display text-lg font-bold text-[var(--ink-primary)]">
                    {formatHNL(previewItem.price20)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
