import { Outlet, ScrollRestoration, useMatches } from 'react-router';
import { BottomNav } from './BottomNav';
import { FlashToast } from '../features/auth/FlashToast';

export interface RouteHandle {
  /** Tam ekran akışlar (demleme modu, soru akışı) alt menüyü gizler */
  hideNav?: boolean;
}

export function AppLayout() {
  const matches = useMatches();
  const hideNav = matches.some((m) => (m.handle as RouteHandle | undefined)?.hideNav);
  return (
    <div className="zine-paper relative mx-auto flex min-h-dvh w-full max-w-md flex-col">
      <main className={`flex flex-1 flex-col px-page-margin pt-[env(safe-area-inset-top)] ${hideNav ? 'pb-[env(safe-area-inset-bottom)]' : 'pb-[calc(104px+env(safe-area-inset-bottom))]'}`}>
        <Outlet />
      </main>
      {!hideNav && <BottomNav />}
      <FlashToast aboveNav={!hideNav} />
      <ScrollRestoration />
    </div>
  );
}
