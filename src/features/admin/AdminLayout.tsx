// Yönetim paneli düzeni: uygulamadan ayrı bir "konsol". Açık tema (data-theme="light" yalnızca bu alt ağaçta),
// kendi yan menüsü ve üst başlığı; uygulamanın alt menüsü / "Kahve ekle" düğmesi burada yok.
import { Link, NavLink, Outlet, ScrollRestoration, useMatches } from 'react-router';
import { useAccount } from '../../hooks/useAccount';
import { Icon } from '../../components/Icon';
import type { IconName } from '../../components/icons';
import { FlashToast } from '../auth/FlashToast';
import { markAppChosen } from './adminHome';

export interface AdminHandle {
  /** Üst başlıkta görünen sayfa adı */
  title?: string;
}

const NAV: { to: string; label: string; icon: IconName; end?: boolean }[] = [
  { to: '/yonetim', label: 'Genel bakış', icon: 'bolt', end: true },
  { to: '/yonetim/uyeler', label: 'Üyeler', icon: 'person' },
  { to: '/yonetim/kayit', label: 'İşlem kaydı', icon: 'schedule' },
];

export function AdminLayout() {
  const matches = useMatches();
  const title = [...matches].reverse().map((m) => (m.handle as AdminHandle | undefined)?.title).find(Boolean) ?? 'Yönetim';
  const { account } = useAccount();
  const today = new Date().toLocaleDateString('tr', { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <div data-theme="light" className="admin-console min-h-dvh bg-ground text-on-surface lg:flex">
      {/* Geniş ekran: sabit yan menü */}
      <aside aria-label="Yönetim menüsü"
        className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-hairline bg-raised px-4 py-6 lg:flex">
        <div className="mb-8 flex flex-col gap-2 px-3">
          <span className="serif text-[28px] leading-none text-on-surface">Coff&apos;em</span>
          <span className="cap w-fit rounded-full bg-accent px-2.5 py-1 text-[10px] text-on-accent">Yönetim paneli</span>
        </div>
        <nav className="flex flex-col gap-1">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end}
              className={({ isActive }) =>
                `flex h-11 items-center gap-3 rounded-[12px] px-3 text-[14px] transition-colors duration-state-change ${
                  isActive ? 'bg-accent-soft font-semibold text-on-surface shadow-[inset_3px_0_0_var(--color-accent)]' : 'font-medium text-muted hover:bg-on-surface/5 hover:text-on-surface'}`}>
              <Icon name={n.icon} className="text-[20px]" />
              {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto flex flex-col gap-3 border-t border-hairline px-3 pt-5">
          {account && (
            <div className="flex min-w-0 flex-col">
              <span className="cap text-muted">Giriş yapan</span>
              <span className="truncate text-[13px] text-on-surface">{account.email}</span>
            </div>
          )}
          <Link to="/" onClick={markAppChosen}
            className="press flex h-10 items-center justify-center gap-2 rounded-full border border-line text-[13px] font-medium text-on-surface hover:border-muted">
            <Icon name="coffee" className="text-[18px]" />
            Uygulamaya geç
          </Link>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Üst başlık: telefonda menü burada (yatay), geniş ekranda sayfa adı + tarih */}
        <header className="sticky top-0 z-20 border-b border-hairline bg-ground/90 pt-[env(safe-area-inset-top)] backdrop-blur">
          <div className="mx-auto flex w-full max-w-6xl items-center gap-3 px-page-margin py-3 lg:px-8 lg:py-5">
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="cap text-muted lg:hidden">Coff&apos;em · Yönetim paneli</span>
              <span className="hidden text-[13px] capitalize text-muted lg:block">{today}</span>
              <h1 className="font-display text-[28px] leading-tight text-on-surface lg:text-[34px]">{title}</h1>
            </div>
            <Link to="/" onClick={markAppChosen} aria-label="Uygulamaya geç"
              className="press inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border border-line px-3 text-[13px] font-medium text-on-surface lg:hidden">
              <Icon name="coffee" className="text-[18px]" />
              Uygulama
            </Link>
          </div>
          <nav aria-label="Yönetim menüsü" className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-page-margin pb-2 lg:hidden">
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} end={n.end}
                className={({ isActive }) =>
                  `inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[13px] font-medium transition-colors ${
                    isActive ? 'bg-accent text-on-accent' : 'text-muted hover:text-on-surface'}`}>
                <Icon name={n.icon} className="text-[17px]" />
                {n.label}
              </NavLink>
            ))}
          </nav>
        </header>

        <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-gutter-lg px-page-margin pb-section pt-gutter-lg lg:px-8">
          <Outlet />
        </main>
      </div>
      <FlashToast aboveNav={false} />
      <ScrollRestoration />
    </div>
  );
}
