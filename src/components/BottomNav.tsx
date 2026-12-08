import { Link, NavLink } from 'react-router';
import type { ReactNode } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { AccountInfo } from '../../shared/sync';
import { META_ACCOUNT } from '../db/auth';
import { db } from '../db/db';
import { Icon } from './Icon';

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
      className="pointer-events-none fixed inset-x-0 bottom-0 z-30 mx-auto w-full max-w-md px-4 lg:hidden pb-[calc(20px+env(safe-area-inset-bottom))]">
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

/**
 * Geniş ekran (lg+): soldaki sabit yan menü. Alt sekme çubuğuyla aynı hedefler; "Kahve ekle" öne çıkan düğme.
 * Telefonda gizli (orada BottomNav var).
 */
export function SideNav() {
  // Ham hesap kaydı: isAdmin yalnızca sunucu admin dediyse true (sunucu yine de her istekte denetler).
  const isAdmin = useLiveQuery(async () => !!((await db.meta.get(META_ACCOUNT))?.value as AccountInfo | undefined)?.isAdmin, []);
  return (
    <nav aria-label="Ana gezinme"
      className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-1 border-r border-hairline px-5 py-8 lg:flex">
      <Link to="/" className="serif mb-8 px-4 text-[32px] leading-none text-on-surface">Coff&apos;em</Link>
      {items.filter((it) => it.center).map((it) => (
        <NavLink key={it.to} to={it.to}
          className="press mb-5 flex h-12 items-center gap-3 rounded-full bg-accent px-5 text-[15px] font-semibold text-on-accent shadow-glow transition-colors hover:bg-accent-hi">
          {ICONS[it.icon]}
          {it.label}
        </NavLink>
      ))}
      {items.filter((it) => !it.center).map((it) => (
        <NavLink key={it.to} to={it.to} end={it.end}
          className={({ isActive }) =>
            `flex h-12 items-center gap-3 rounded-full px-4 text-[15px] transition-colors duration-state-change ${
              isActive ? 'bg-on-surface/10 font-semibold text-on-surface' : 'font-medium text-muted hover:bg-on-surface/5 hover:text-on-surface'}`}>
          {ICONS[it.icon]}
          {it.label}
        </NavLink>
      ))}
      {isAdmin && (
        <NavLink to="/yonetim"
          className={({ isActive }) =>
            `mt-4 flex h-12 items-center gap-3 rounded-full border border-hairline px-4 text-[15px] transition-colors duration-state-change ${
              isActive ? 'bg-on-surface/10 font-semibold text-on-surface' : 'font-medium text-muted hover:bg-on-surface/5 hover:text-on-surface'}`}>
          <Icon name="bolt" className="text-[22px]" />
          Yönetim paneli
        </NavLink>
      )}
      <a href="/" className="mt-auto px-4 text-[13px] text-muted transition-colors hover:text-on-surface">← coffem.wutify.com</a>
    </nav>
  );
}
