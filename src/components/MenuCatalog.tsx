import { useEffect, useState } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
import {
  MenuItem,
  formatHNL,
  formatItemCategoryPath,
  getAllUniqueSizes,
  getDrinkSizes,
  getPriceForSize,
  hasSizeOption,
  resolveDrinkImage,
} from '../data/menu';
import { ResilientImage } from './ResilientImage';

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
  const [activeCategory, setActiveCategory] = useState<string>('Todos');
  const [activeSubcategory, setActiveSubcategory] = useState<string>('Todas');
  const [sizeFilter, setSizeFilter] = useState<string>('Todos');
  const [previewItem, setPreviewItem] = useState<MenuItem | null>(null);

  const availableItems = items.filter((item) => item.available);
  const categoryList = Array.from(
    new Set(availableItems.map((i) => i.category).filter(Boolean))
  );
  const subcategoryList = Array.from(
    new Set(
      availableItems
        .filter((i) => activeCategory === 'Todos' || i.category === activeCategory)
        .map((i) => i.subcategory)
        .filter(Boolean)
    )
  );
  const allSizes = getAllUniqueSizes(availableItems);

  useEffect(() => {
    if (sizeFilter !== 'Todos' && !allSizes.includes(sizeFilter)) {
      setSizeFilter('Todos');
    }
  }, [allSizes, sizeFilter]);

  useEffect(() => {
    if (activeSubcategory !== 'Todas' && !subcategoryList.includes(activeSubcategory)) {
      setActiveSubcategory('Todas');
    }
  }, [subcategoryList, activeSubcategory]);

  useEffect(() => {
    if (!previewItem) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPreviewItem(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [previewItem]);

  const visibleItems = availableItems.filter((item) => {
    const matchesCategory =
      activeCategory === 'Todos' || item.category === activeCategory;
    const matchesSubcategory =
      activeSubcategory === 'Todas' || item.subcategory === activeSubcategory;
    const matchesSize =
      sizeFilter === 'Todos' || hasSizeOption(item, sizeFilter);
    return matchesCategory && matchesSubcategory && matchesSize;
  });

  return (
    <section
      id="menu"
      className="py-16 sm:py-24 bg-[var(--bg-canvas)] border-t border-[var(--border-hairline)]"
    >
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          <div className="lg:col-span-4 lg:sticky lg:top-24 space-y-6">
            <div>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[var(--ink-primary)] tracking-tight text-balance mb-3">
                Menú de barra
              </h2>
              <p className="text-sm sm:text-base text-[var(--ink-secondary)] leading-relaxed">
                Filtra por categoría, subcategoría o tamaño disponible y consulta precios en lempiras.
              </p>
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-mono uppercase tracking-wider text-[var(--ink-muted)]">
                Categoría
              </span>
              <div
                className="flex flex-wrap gap-2"
                role="tablist"
                aria-label="Filtrar productos por categoría"
              >
                {['Todos', ...categoryList].map((category) => (
                  <button
                    key={category}
                    type="button"
                    role="tab"
                    aria-selected={activeCategory === category}
                    onClick={() => {
                      setActiveCategory(category);
                      setActiveSubcategory('Todas');
                    }}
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

            {subcategoryList.length > 0 && (
              <div className="space-y-2 pt-4 border-t border-[var(--border-hairline)]">
                <span className="block text-xs font-mono uppercase tracking-wider text-[var(--ink-muted)]">
                  Subcategoría
                </span>
                <div
                  className="flex flex-wrap gap-2"
                  role="tablist"
                  aria-label="Filtrar por subcategoría"
                >
                  {['Todas', ...subcategoryList].map((sub) => (
                    <button
                      key={sub}
                      type="button"
                      role="tab"
                      aria-selected={activeSubcategory === sub}
                      onClick={() => setActiveSubcategory(sub)}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors duration-150 whitespace-nowrap cursor-pointer ${
                        activeSubcategory === sub
                          ? 'bg-[var(--ink-primary)] border-[var(--ink-primary)] text-white'
                          : 'bg-[var(--surface-card)] border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                      }`}
                    >
                      {sub}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {allSizes.length > 0 && (
              <div className="space-y-2 pt-4 border-t border-[var(--border-hairline)]">
                <span className="block text-xs font-mono uppercase tracking-wider text-[var(--ink-muted)]">
                  Tamaño
                </span>
                <div
                  className="inline-flex flex-wrap items-center gap-1 p-1 bg-[var(--surface-subtle)] rounded-lg"
                  role="group"
                  aria-label="Filtrar por tamaño de vaso"
                >
                  {['Todos', ...allSizes].map((size) => (
                    <button
                      key={size}
                      type="button"
                      onClick={() => setSizeFilter(size)}
                      className={`px-3.5 py-2 min-h-[38px] text-xs font-semibold rounded-md transition-colors duration-150 whitespace-nowrap cursor-pointer tabular-nums ${
                        sizeFilter === size
                          ? 'bg-[var(--accent-cobalt)] text-white shadow-sm'
                          : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                      }`}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {isAuthorized && (
              <div className="pt-4 border-t border-[var(--border-hairline)]">
                <button
                  type="button"
                  onClick={onOpenSellerPanel}
                  className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[40px] text-xs font-semibold text-[var(--ink-primary)] bg-[var(--surface-subtle)] hover:bg-[var(--border-hairline)] rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Administrar menú</span>
                </button>
              </div>
            )}
          </div>

          <div className="lg:col-span-8">
            <div className="border-t border-b border-[var(--border-hairline)] divide-y divide-[var(--border-hairline)]">
              {loading ? (
                <div className="py-12 text-center text-sm text-[var(--ink-secondary)]">
                  Cargando menú de la barra...
                </div>
              ) : visibleItems.length === 0 ? (
                <div className="py-12 text-center text-sm text-[var(--ink-secondary)]">
                  No hay bebidas disponibles con ese filtro por el momento.
                </div>
              ) : (
                visibleItems.map((item) => {
                  const drinkImg = resolveDrinkImage(item);
                  const drinkSizes = getDrinkSizes(item);
                  const activeSize =
                    sizeFilter !== 'Todos' ? sizeFilter : drinkSizes[0].label;

                  return (
                    <article
                      key={item.id}
                      className="group py-6 flex items-start sm:items-center gap-5 sm:gap-6"
                    >
                      <button
                        type="button"
                        onClick={() => setPreviewItem(item)}
                        aria-label={`Ampliar foto de ${item.name}`}
                        className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-lg overflow-hidden bg-[var(--surface-subtle)] shadow-[0_14px_28px_-12px_rgba(13,14,18,0.22)] shrink-0 cursor-pointer"
                      >
                        <ResilientImage
                          src={drinkImg}
                          alt={item.name}
                          fallbackLabel={item.name}
                          className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04]"
                        />
                      </button>

                      <div className="min-w-0 flex-1 flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-6">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-[var(--ink-muted)] mb-1">
                            <span className="uppercase tracking-wider">
                              {formatItemCategoryPath(item)}
                            </span>
                            {item.highlightNote && (
                              <span className="font-sans font-medium text-[var(--accent-cobalt)]">
                                {item.highlightNote}
                              </span>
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
                          <span className="font-display text-xl font-bold text-[var(--ink-primary)] tabular-nums whitespace-nowrap">
                            {formatHNL(getPriceForSize(item, activeSize))}
                          </span>
                          <span className="text-xs font-mono text-[var(--ink-muted)] tabular-nums whitespace-nowrap">
                            {drinkSizes
                              .map((s) => `${s.label} ${formatHNL(s.price)}`)
                              .join(' / ')}
                          </span>
                        </div>
                      </div>
                    </article>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </div>

      {previewItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label={`Vista previa de ${previewItem.name}`}
          onClick={() => setPreviewItem(null)}
        >
          <div
            className="w-full max-w-md bg-[var(--surface-card)] rounded-2xl overflow-hidden shadow-2xl"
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
                className="absolute top-3 right-3 w-10 h-10 rounded-full bg-black/65 hover:bg-black/85 text-white inline-flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <div className="p-6">
              <p className="text-xs font-mono uppercase tracking-wider text-[var(--ink-muted)] mb-1.5">
                {formatItemCategoryPath(previewItem)}
              </p>
              <h3 className="font-display text-2xl font-bold text-[var(--ink-primary)] tracking-tight mb-2">
                {previewItem.name}
              </h3>
              <p className="text-sm text-[var(--ink-secondary)] leading-relaxed mb-4">
                {previewItem.description}
              </p>
              <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-[var(--border-hairline)] text-sm tabular-nums">
                {getDrinkSizes(previewItem).map((s) => (
                  <div key={s.label}>
                    <span className="text-xs font-mono text-[var(--ink-muted)] block">
                      {s.label}
                    </span>
                    <span className="font-display text-lg font-bold text-[var(--ink-primary)]">
                      {formatHNL(s.price)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
