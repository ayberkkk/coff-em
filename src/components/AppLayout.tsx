import { useEffect, useRef } from 'react';
import { Outlet, ScrollRestoration, useLocation, useMatches } from 'react-router';
import { BottomNav, SideNav } from './BottomNav';
import { FlashToast } from '../features/auth/FlashToast';

export interface RouteHandle {
  /** Tam ekran akışlar (demleme modu, soru akışı, kahve ekle) alt menüyü gizler */
  hideNav?: boolean;
}

const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

export function AppLayout() {
  const matches = useMatches();
  const { pathname } = useLocation();
  const hideNav = matches.some((m) => (m.handle as RouteHandle | undefined)?.hideNav);
  const mainRef = useRef<HTMLElement>(null);

  // Sayfa girişi: 240ms belirip yükselir (yeniden mount etmeden; hareket azaltılmışsa yok).
  // transform yerine `top` (position: relative): transform, içerideki position:fixed çubukları kaydırırdı.
  useEffect(() => {
    const el = mainRef.current;
    if (!el || reducedMotion() || typeof el.animate !== 'function') return;
    el.animate(
      [{ opacity: 0, top: '8px' }, { opacity: 1, top: '0px' }],
      { duration: 240, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
    );
  }, [pathname]);

  return (
    // Telefon: ortada tek sütun + alt sekme çubuğu. Geniş ekran (lg+): solda yan menü, sağda daha geniş içerik.
    <div className="lg:flex lg:min-h-dvh lg:bg-surface">
      {!hideNav && <SideNav />}
      <div className={`app-col relative mx-auto flex min-h-dvh w-full max-w-md flex-col bg-surface ${hideNav ? 'lg:max-w-2xl' : 'lg:max-w-3xl lg:px-6'}`}>
        <main ref={mainRef}
          className={`relative flex flex-1 flex-col px-page-margin pt-[env(safe-area-inset-top)] ${hideNav ? 'pb-[env(safe-area-inset-bottom)]' : 'pb-[calc(var(--spacing-nav-clear)+env(safe-area-inset-bottom))] lg:pb-16'}`}>
          <Outlet />
        </main>
        {!hideNav && <BottomNav />}
        <FlashToast aboveNav={!hideNav} />
        <ScrollRestoration />
      </div>
    </div>
  );
}
