import { useState } from 'react';
import {
  DrinkSize,
  MenuItem,
  formatHNL,
  getPriceForSize,
  resolveDrinkImage,
} from '../data/menu';
import { FadeInUp } from './FadeInUp';
import { ResilientImage } from './ResilientImage';

function SizePriceSwitch({
  item,
  align = 'between',
}: {
  item: MenuItem;
  align?: 'between' | 'start';
}) {
  const [size, setSize] = useState<DrinkSize>('16 oz');

  return (
    <div
      className={`flex flex-wrap items-center gap-4 pt-5 border-t border-[var(--border-hairline)] ${
        align === 'between' ? 'justify-between' : 'justify-start'
      }`}
    >
      <div
        className="inline-flex items-center gap-1 p-1 bg-[var(--surface-subtle)] rounded-lg"
        role="group"
        aria-label={`Tamaño para ${item.name}`}
      >
        {(['16 oz', '20 oz'] as DrinkSize[]).map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => setSize(option)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors duration-150 whitespace-nowrap cursor-pointer ${
              size === option
                ? 'bg-[var(--surface-card)] text-[var(--ink-primary)] shadow-sm'
                : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
            }`}
          >
            {option}
          </button>
        ))}
      </div>

      <span className="font-display text-2xl font-bold text-[var(--ink-primary)] tabular-nums whitespace-nowrap">
        {formatHNL(getPriceForSize(item, size))}
      </span>
    </div>
  );
}

function DrinkVisual({
  item,
  className = '',
}: {
  item: MenuItem;
  className?: string;
}) {
  const resolved = resolveDrinkImage(item);
  if (!resolved) {
    return (
      <div
        className={`flex flex-col justify-between p-8 bg-[var(--surface-subtle)] text-[var(--ink-primary)] ${className}`}
      >
        <span className="text-xs font-semibold text-[var(--accent-cobalt)]">
          {item.category}
        </span>
        <p className="font-display text-3xl font-bold tracking-tight leading-tight text-balance">
          {item.name}
        </p>
      </div>
    );
  }

  return (
    <ResilientImage
      src={resolved}
      alt={item.name}
      fallbackLabel={item.name}
      className={className}
    />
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

  const [leadDrink, secondDrink, thirdDrink, ...restDrinks] = displayList;

  return (
    <div className="space-y-12 lg:space-y-16">
      {/* Row 1: Asymmetric Lead Spotlight */}
      <FadeInUp>
        <article className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-2xl overflow-hidden">
          <div className="lg:col-span-7 aspect-[4/3] lg:aspect-[16/11] w-full bg-[var(--surface-subtle)] overflow-hidden">
            <DrinkVisual
              item={leadDrink}
              className="w-full h-full object-cover transition-transform duration-500 ease-out hover:scale-[1.03]"
            />
          </div>

          <div className="lg:col-span-5 px-6 pb-8 lg:py-10 lg:pr-10 lg:pl-0 flex flex-col justify-center">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[var(--accent-cobalt)] mb-3">
              <span>01</span>
              <span aria-hidden="true">·</span>
              <span>{leadDrink.category}</span>
              {leadDrink.highlightNote && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{leadDrink.highlightNote}</span>
                </>
              )}
            </div>

            <h3 className="font-display text-2xl sm:text-3xl font-bold text-[var(--ink-primary)] tracking-tight mb-3 text-balance">
              {leadDrink.name}
            </h3>

            <p className="text-sm sm:text-base text-[var(--ink-secondary)] leading-relaxed mb-7">
              {leadDrink.description}
            </p>

            <SizePriceSwitch item={leadDrink} />
          </div>
        </article>
      </FadeInUp>

      {/* Row 2: Staggered Editorial Duo */}
      {(secondDrink || thirdDrink) && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 lg:gap-10 items-start">
          {secondDrink && (
            <FadeInUp
              delay={0.06}
              className={thirdDrink ? 'md:col-span-6 lg:col-span-5' : 'md:col-span-12'}
            >
              <article className="group flex flex-col">
                <div className="aspect-[4/3] w-full rounded-2xl overflow-hidden bg-[var(--surface-subtle)] border border-[var(--border-hairline)] mb-5">
                  <DrinkVisual
                    item={secondDrink}
                    className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[var(--ink-secondary)] mb-2">
                  <span className="text-[var(--accent-cobalt)]">02</span>
                  <span aria-hidden="true">·</span>
                  <span>{secondDrink.category}</span>
                  {secondDrink.highlightNote && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{secondDrink.highlightNote}</span>
                    </>
                  )}
                </div>

                <h3 className="font-display text-2xl font-bold text-[var(--ink-primary)] tracking-tight mb-2">
                  {secondDrink.name}
                </h3>

                <p className="text-sm sm:text-base text-[var(--ink-secondary)] leading-relaxed mb-5">
                  {secondDrink.description}
                </p>

                <SizePriceSwitch item={secondDrink} />
              </article>
            </FadeInUp>
          )}

          {thirdDrink && (
            <FadeInUp
              delay={0.14}
              className="md:col-span-6 lg:col-span-7 md:mt-12"
            >
              <article className="group flex flex-col">
                <div className="aspect-[4/3] md:aspect-[16/11] w-full rounded-2xl overflow-hidden bg-[var(--surface-subtle)] border border-[var(--border-hairline)] mb-5">
                  <DrinkVisual
                    item={thirdDrink}
                    className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[var(--ink-secondary)] mb-2">
                  <span className="text-[var(--accent-cobalt)]">03</span>
                  <span aria-hidden="true">·</span>
                  <span>{thirdDrink.category}</span>
                  {thirdDrink.highlightNote && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>{thirdDrink.highlightNote}</span>
                    </>
                  )}
                </div>

                <h3 className="font-display text-2xl font-bold text-[var(--ink-primary)] tracking-tight mb-2">
                  {thirdDrink.name}
                </h3>

                <p className="text-sm sm:text-base text-[var(--ink-secondary)] leading-relaxed mb-5 max-w-xl">
                  {thirdDrink.description}
                </p>

                <SizePriceSwitch item={thirdDrink} />
              </article>
            </FadeInUp>
          )}
        </div>
      )}

      {/* Additional Featured Items if staff highlights more than 3 */}
      {restDrinks.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-4">
          {restDrinks.map((extra, idx) => (
            <FadeInUp key={extra.id} delay={idx * 0.06}>
              <article className="p-6 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] flex flex-col justify-between h-full">
                <div>
                  <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ink-secondary)] mb-2">
                    <span className="text-[var(--accent-cobalt)]">
                      {String(idx + 4).padStart(2, '0')}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{extra.category}</span>
                  </div>
                  <h3 className="font-display text-2xl font-bold text-[var(--ink-primary)] mb-2">
                    {extra.name}
                  </h3>
                  <p className="text-sm text-[var(--ink-secondary)] leading-relaxed mb-5">
                    {extra.description}
                  </p>
                </div>
                <SizePriceSwitch item={extra} />
              </article>
            </FadeInUp>
          ))}
        </div>
      )}
    </div>
  );
}
