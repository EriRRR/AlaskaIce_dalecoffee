import { MouseEvent, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { scrollToSection } from '../lib/scroll';

const NAV_LINKS = [
  { href: '#especialidades', label: 'Especialidades' },
  { href: '#menu', label: 'Menú' },
  { href: '#novedades', label: 'Posts' },
  { href: '#nosotros', label: 'Nosotros' },
  { href: '#visitanos', label: 'Ubicación' },
];

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleAnchorClick = (
    e: MouseEvent<HTMLAnchorElement>,
    href: string,
    closeMobile = false
  ) => {
    e.preventDefault();
    if (closeMobile) {
      setMobileOpen(false);
    }
    scrollToSection(href);
  };

  return (
    <header className="sticky top-3 z-40 px-4 sm:px-6 lg:px-8 pointer-events-none">
      <div className="pointer-events-auto max-w-6xl mx-auto h-14 px-4 sm:px-6 flex items-center justify-between gap-8 rounded-2xl bg-white/75 backdrop-blur-xl border border-black/[0.08] shadow-[0_10px_32px_-10px_rgba(13,14,18,0.12)]">
        {/* Zone 1: Single-line brand wordmark */}
        <a
          href="#inicio"
          onClick={(e) => handleAnchorClick(e, '#inicio', true)}
          className="font-display text-lg font-extrabold tracking-tight text-[var(--ink-primary)] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent-cobalt)] rounded-sm"
        >
          Alaska Ice
        </a>

        {/* Zone 2: 5 concise single-line nav links */}
        <nav
          aria-label="Navegación principal"
          className="hidden md:flex items-center gap-6 lg:gap-7 text-sm font-medium text-[var(--ink-secondary)]"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={(e) => handleAnchorClick(e, link.href)}
              className="hover:text-[var(--ink-primary)] underline-offset-4 hover:underline transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent-cobalt)] rounded-sm"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: 1 primary CTA */}
        <div className="flex items-center gap-3 shrink-0">
          <a
            href="#contacto"
            onClick={(e) => handleAnchorClick(e, '#contacto', true)}
            className="inline-flex items-center justify-center px-4 py-2 min-h-[38px] text-xs font-semibold text-white bg-[var(--ink-primary)] hover:bg-[var(--accent-cobalt)] rounded-xl transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-cobalt)]"
          >
            Escríbenos
          </a>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Cerrar menú' : 'Abrir menú'}
            aria-expanded={mobileOpen}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-xl text-[var(--ink-primary)] hover:bg-black/5 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent-cobalt)]"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <nav
          aria-label="Navegación móvil"
          className="pointer-events-auto md:hidden max-w-6xl mx-auto mt-2 rounded-2xl border border-black/[0.08] bg-white/92 backdrop-blur-xl px-4 py-3 flex flex-col gap-1 shadow-xl"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={(e) => handleAnchorClick(e, link.href, true)}
              className="py-2.5 px-3 text-sm font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-black/5 rounded-xl transition-colors"
            >
              {link.label}
            </a>
          ))}
        </nav>
      )}
    </header>
  );
}
