import { useEffect, useState } from 'react';
import {
  MenuItem,
  formatHNL,
  formatItemCategoryPath,
  getDrinkSizes,
  getPriceForSize,
  resolveDrinkImage,
} from '../data/menu';
import { ResilientImage } from './ResilientImage';

function SizePriceRow({ item }: { item: MenuItem }) {
  const sizes = getDrinkSizes(item);
  const [selectedSize, setSelectedSize] = useState<string>(sizes[0]?.label ?? '16 oz');

  useEffect(() => {
    if (!sizes.some((s) => s.label === selectedSize)) {
      setSelectedSize(sizes[0]?.label ?? '16 oz');
    }
  }, [sizes, selectedSize]);

  return (
    <div className="flex items-center justify-between gap-4 pt-4 mt-auto border-t border-[var(--border-hairline)]">
      <div
        className="inline-flex flex-wrap items-center gap-1 p-1 bg-[var(--surface-subtle)] rounded-lg"
        role="group"
        aria-label={`Tamaño para ${item.name}`}
      >
        {sizes.map((option) => (
          <button
            key={option.label}
            type="button"
            onClick={() => setSelectedSize(option.label)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors duration-150 whitespace-nowrap cursor-pointer tabular-nums ${
              selectedSize === option.label
                ? 'bg-[var(--ink-primary)] text-white'
                : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            }`}
          >
            {option.label}
          </button>
        ))}
      </div>

      <span className="font-display text-2xl font-bold text-[var(--ink-primary)] tabular-nums whitespace-nowrap">
        {formatHNL(getPriceForSize(item, selectedSize))}
      </span>
    </div>
  );
}

interface SpecialtyShowcaseProps {
  items: MenuItem[];
}

export function SpecialtyShowcase({ items }: SpecialtyShowcaseProps) {
  const featured = items.filter((item) => item.available && item.featured);
  const displayList =
    featured.length > 0 ? featured : items.filter((item) => item.available).slice(0, 3);

  if (displayList.length === 0) {
    return (
      <p className="text-sm text-[var(--ink-secondary)]">
        Aún no hay bebidas visibles en especialidades.
      </p>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-10 items-stretch">
      {displayList.map((item) => {
        const resolved = resolveDrinkImage(item);
        return (
          <article key={item.id} className="group flex flex-col">
            <div className="relative aspect-square w-full mb-5 rounded-lg overflow-hidden bg-[var(--surface-subtle)] shadow-[0_24px_44px_-18px_rgba(13,14,18,0.22)]">
              <ResilientImage
                src={resolved}
                alt={item.name}
                fallbackLabel={item.name}
                className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.02]"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-[var(--ink-muted)] mb-2">
              <span className="uppercase tracking-wider">
                {formatItemCategoryPath(item)}
              </span>
              {item.highlightNote && (
                <span className="text-[var(--accent-cobalt)] font-sans font-medium">
                  {item.highlightNote}
                </span>
              )}
            </div>

            <h3 className="font-display text-2xl font-bold text-[var(--ink-primary)] tracking-tight mb-2">
              {item.name}
            </h3>

            <p className="text-sm text-[var(--ink-secondary)] leading-relaxed mb-5">
              {item.description}
            </p>

            <SizePriceRow item={item} />
          </article>
        );
      })}
    </div>
  );
}
