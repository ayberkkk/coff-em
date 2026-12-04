import type { ReactNode } from 'react';
import { ScreenHeader } from '../../components/ui';
import './auth.css';

/** Giriş/kayıt sayfası iskeleti: geri, kicker + zine başlığı, kısa açıklama, içerik. Sayfa normal kayar (klavye açılınca düğme gizlenmez). */
export function AuthShell({ kicker, title, lede, children, back = true }: { kicker: string; title: ReactNode; lede?: ReactNode; children: ReactNode; back?: boolean | string }) {
  return (
    <div className="auth-scope flex flex-1 flex-col pb-gutter-xl">
      <ScreenHeader back={back} />
      <div className="auth-stagger flex flex-col gap-gutter-lg pt-gutter-sm">
        <div className="flex flex-col gap-gutter-sm">
          <span className="kicker">{kicker}</span>
          <h1 className="zine-title">{title}</h1>
          {lede && <p className="max-w-[34ch] font-body text-body-lg text-on-surface-variant">{lede}</p>}
        </div>
        {children}
      </div>
    </div>
  );
}
