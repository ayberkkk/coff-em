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

const items: { to: string; label: string; short: string; icon: keyof typeof ICONS; end?: boolean; center?: boolean }[] = [
  { to: '/', label: 'Bugün', short: 'Bugün', icon: 'home', end: true },
  { to: '/rehber', label: 'Rehber', short: 'Rehber', icon: 'guide' },
  { to: '/gunluk/yeni', label: 'Kahve ekle', short: 'Ekle', icon: 'add', center: true },
  { to: '/gunluk', label: 'Günlük', short: 'Günlük', icon: 'journal' },
  { to: '/ben', label: 'Ben', short: 'Ben', icon: 'me' },
];

/**
 * Yüzen cam sekme çubuğu (Espresso Noir): ikon + altında kısa etiket. Etkin sekmede ikon ince bir hapın
 * içinde, etiket fildişi ve kalın; ortadaki krema "Ekle" dairesi çubuktan hafifçe taşar.
 */
export function BottomNav() {
  return (
    <nav aria-label="Ana gezinme"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-30 mx-auto w-full max-w-md px-4 pb-[calc(20px+env(safe-area-inset-bottom))]">
      <div className="glass pointer-events-auto grid h-[70px] grid-cols-5 items-center rounded-[35px] px-1">
        {items.map((it) =>
          it.center ? (
            <NavLink key={it.to} to={it.to} aria-label={it.label} title={it.label}
              className="press group flex flex-col items-center gap-1">
              <span className="-mt-6 inline-flex h-[52px] w-[52px] items-center justify-center rounded-full border-4 border-ground bg-accent text-on-accent shadow-glow transition-colors group-hover:bg-accent-hi">
                {ICONS[it.icon]}
              </span>
              <span aria-hidden="true" className="text-[11px] font-medium leading-none text-accent">{it.short}</span>
            </NavLink>
          ) : (
            <NavLink key={it.to} to={it.to} end={it.end} aria-label={it.label} title={it.label}
              className={({ isActive }) =>
                `press group flex flex-col items-center gap-1 transition-colors duration-state-change ${
                  isActive ? 'text-on-surface' : 'text-muted hover:text-on-surface'}`}>
              {({ isActive }) => (
                <>
                  <span className={`inline-flex h-8 w-14 items-center justify-center rounded-full transition-colors duration-state-change ${isActive ? 'bg-on-surface/10' : ''}`}>
                    {ICONS[it.icon]}
                  </span>
                  <span aria-hidden="true" className={`text-[11px] leading-none ${isActive ? 'font-semibold' : 'font-medium'}`}>{it.short}</span>
                </>
              )}
            </NavLink>
          ),
        )}
      </div>
    </nav>
  );
}
