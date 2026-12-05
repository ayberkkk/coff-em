import { NavLink } from 'react-router';
import type { ReactNode } from 'react';

// İnce çizgili (1.6) ikonlar — v2 tasarımındaki sekme çubuğundan.
const svg = (children: ReactNode, strokeWidth = 1.6) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth}
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    {children}
  </svg>
);
const ICONS = {
  home: svg(<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />),
  guide: svg(<path d="M4 5h16l-5 8v6l-6 2v-8z" />),
  add: svg(<path d="M12 5v14M5 12h14" />, 2.2),
  journal: svg(<path d="M6 3h12v18l-6-4-6 4z" />),
  me: svg(<><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></>),
};

const items: { to: string; label: string; icon: keyof typeof ICONS; end?: boolean; center?: boolean }[] = [
  { to: '/', label: 'Bugün', icon: 'home', end: true },
  { to: '/rehber', label: 'Rehber', icon: 'guide' },
  { to: '/gunluk/yeni', label: 'Kahve ekle', icon: 'add', center: true },
  { to: '/gunluk', label: 'Günlük', icon: 'journal' },
  { to: '/ben', label: 'Ben', icon: 'me' },
];

/**
 * Yüzen cam sekme çubuğu (Espresso Noir): yalnız ikon, 52px dokunma alanı; etkin sekme hafif ivory daire,
 * ortada krema "Kahve ekle" dairesi. Etiketler aria-label + title (ipucu).
 */
export function BottomNav() {
  return (
    <nav aria-label="Ana gezinme"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-30 mx-auto w-full max-w-md px-5 pb-[calc(24px+env(safe-area-inset-bottom))]">
      <div className="glass pointer-events-auto flex h-[66px] items-center justify-around rounded-[33px] px-1.5">
        {items.map((it) =>
          it.center ? (
            <NavLink key={it.to} to={it.to} aria-label={it.label} title={it.label}
              className="press inline-flex h-[52px] w-[52px] items-center justify-center rounded-full bg-accent text-on-accent shadow-glow hover:bg-accent-hi">
              {ICONS[it.icon]}
            </NavLink>
          ) : (
            <NavLink key={it.to} to={it.to} end={it.end} aria-label={it.label} title={it.label}
              className={({ isActive }) =>
                `press inline-flex h-[52px] w-[52px] items-center justify-center rounded-full transition-colors duration-state-change ${
                  isActive ? 'bg-on-surface/10 text-on-surface' : 'text-muted hover:text-on-surface'}`}>
              {ICONS[it.icon]}
            </NavLink>
          ),
        )}
      </div>
    </nav>
  );
}
