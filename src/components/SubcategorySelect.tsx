import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';

interface SubcategoryOption {
  label: string;
  count: number;
}

interface SubcategorySelectProps {
  value: string;
  options: SubcategoryOption[];
  onChange: (nextValue: string) => void;
}

export function SubcategorySelect({
  value,
  options,
  onChange,
}: SubcategorySelectProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      if (
        containerRef.current &&
        e.target instanceof Node &&
        !containerRef.current.contains(e.target)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [open]);

  const activeOption =
    options.find((opt) => opt.label.toLowerCase() === value.toLowerCase()) ??
    options[0];

  return (
    <div ref={containerRef} className="relative w-56 sm:w-64">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Seleccionar subcategoría"
        onClick={() => setOpen((prev) => !prev)}
        className={`w-full px-3.5 py-2 rounded-xl border flex items-center justify-between gap-3 text-xs transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/60 ${
          open
            ? 'bg-white/[0.09] border-white/28 text-white shadow-[0_0_0_1px_rgba(255,255,255,0.08)]'
            : 'bg-white/[0.04] hover:bg-white/[0.07] border-white/12 text-zinc-100'
        }`}
      >
        <span className="font-medium tracking-tight truncate">
          {activeOption?.label ?? value}
        </span>
        <span className="flex items-center gap-2 shrink-0">
          {activeOption && (
            <span className="font-mono text-[11px] text-zinc-500 tabular-nums">
              {activeOption.count}
            </span>
          )}
          <ChevronDown
            className={`w-3.5 h-3.5 text-zinc-400 transition-transform duration-200 ${
              open ? 'rotate-180 text-white' : ''
            }`}
            aria-hidden="true"
          />
        </span>
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="Subcategorías disponibles"
          className="drawer-panel-enter absolute right-0 mt-1.5 w-full min-w-[220px] z-30 p-1 rounded-xl bg-[#14171D]/95 backdrop-blur-2xl border border-white/14 shadow-[0_24px_48px_rgba(0,0,0,0.72)]"
        >
          {options.map((opt) => {
            const isSelected =
              opt.label.toLowerCase() === value.toLowerCase();
            return (
              <button
                key={opt.label}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  onChange(opt.label);
                  setOpen(false);
                }}
                className={`w-full px-3 py-2 rounded-lg flex items-center justify-between gap-3 text-left text-xs transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-white/[0.11] text-white font-semibold'
                    : 'text-zinc-300 hover:bg-white/[0.06] hover:text-white'
                }`}
              >
                <span className="truncate">{opt.label}</span>
                <span className="flex items-center gap-2 shrink-0">
                  <span
                    className={`font-mono text-[11px] tabular-nums ${
                      isSelected ? 'text-zinc-300' : 'text-zinc-500'
                    }`}
                  >
                    {opt.count}
                  </span>
                  <Check
                    className={`w-3.5 h-3.5 transition-opacity ${
                      isSelected ? 'opacity-100 text-white' : 'opacity-0'
                    }`}
                    aria-hidden="true"
                  />
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
