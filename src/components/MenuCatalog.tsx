import { useState } from 'react';
import { SlidersHorizontal } from 'lucide-react';
import {
  DrinkSize,
  MENU_CATEGORIES,
  MenuCategory,
  MenuItem,
  formatHNL,
  getPriceForSize,
} from '../data/menu';
import { FadeInUp } from './FadeInUp';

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
                Filtra por categoría y compara precios entre vaso mediano de 16 oz o grande de 20 oz.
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

          {/* Editorial Hairline Menu List */}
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
                visibleItems.map((item) => (
                  <div
                    key={item.id}
                    className="px-5 sm:px-7 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-6 hover:bg-[var(--bg-canvas)]/60 transition-colors duration-150 first:rounded-t-2xl last:rounded-b-2xl"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 text-xs font-medium text-[var(--ink-muted)] mb-1">
                        <span>{item.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{selectedSize}</span>
                      </div>
                      <h3 className="font-display text-lg sm:text-xl font-bold text-[var(--ink-primary)] tracking-tight">
                        {item.name}
                      </h3>
                      <p className="text-sm text-[var(--ink-secondary)] mt-1 max-w-xl leading-relaxed">
                        {item.description}
                      </p>
                    </div>

                    <div className="flex items-baseline sm:flex-col sm:items-end justify-between gap-1 shrink-0 pt-1 sm:pt-0">
                      <span className="font-display text-xl font-bold text-[var(--ink-primary)] tabular-nums whitespace-nowrap">
                        {formatHNL(getPriceForSize(item, selectedSize))}
                      </span>
                      <span className="text-xs text-[var(--ink-muted)] tabular-nums whitespace-nowrap">
                        {selectedSize === '16 oz'
                          ? `20 oz: ${formatHNL(item.price20)}`
                          : `16 oz: ${formatHNL(item.price16)}`}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </FadeInUp>
        </div>
      </div>
    </section>
  );
}
