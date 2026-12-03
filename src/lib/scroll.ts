export function scrollToSection(href: string): void {
  if (!href.startsWith('#')) return;
  const id = href.slice(1);
  const target = document.getElementById(id);
  if (!target) return;

  const header = document.querySelector('header');
  const headerHeight = header ? header.getBoundingClientRect().height : 64;
  const extraPadding = 18;
  const targetTop =
    target.getBoundingClientRect().top + window.scrollY - headerHeight - extraPadding;

  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  window.scrollTo({
    top: Math.max(0, targetTop),
    behavior: prefersReduced ? 'auto' : 'smooth',
  });

  if (window.history && window.history.replaceState) {
    window.history.replaceState(null, '', href);
  }
}
