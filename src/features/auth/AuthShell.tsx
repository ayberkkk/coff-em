import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { Photo } from '../../components/Photo';
import { IconButton } from '../../components/ui';
import type { AuthLocationState } from './fields';
import './auth.css';

type Mode = 'login' | 'signup';

/**
 * Giriş/kayıt iskeleti: üstte erime efektli tam genişlik fotoğraf (cam geri düğmesi, wordmark),
 * fotoğrafın üstüne binen başlık, giriş ↔ kayıt anahtarı, ardından form.
 * Sayfa normal kayar (klavye açılınca düğme gizlenmez).
 */
export function AuthShell({
  kicker,
  title,
  lede,
  children,
  back = true,
  photo,
  mode,
  switchState,
}: {
  kicker: string;
  title: ReactNode;
  lede?: ReactNode;
  children: ReactNode;
  back?: boolean | string;
  photo: { src?: string; alt: string };
  mode?: Mode;
  switchState?: AuthLocationState;
}) {
  const nav = useNavigate();
  return (
    <div className="auth-scope -mx-page-margin flex flex-1 flex-col">
      <div className="photo-fade relative -mt-[env(safe-area-inset-top)] h-[calc(230px+env(safe-area-inset-top))] shrink-0 overflow-hidden">
        <div className="auth-hero absolute inset-0">
          <Photo src={photo.src} alt={photo.alt} ratio="none" priority sizes="(max-width: 448px) 100vw, 448px" className="h-full w-full" />
        </div>
        <div className="over-abs inset-x-page-margin top-[calc(env(safe-area-inset-top)+16px)] flex items-center justify-between">
          {back ? (
            <IconButton
              icon="arrow_back"
              label="Geri"
              variant="glass"
              onClick={() => (typeof back === 'string' ? nav(back) : window.history.length > 1 ? nav(-1) : nav('/'))}
            />
          ) : (
            <span />
          )}
          <span className="serif text-[24px] leading-none text-ivory">Coff'em</span>
        </div>
      </div>

      <div className="auth-stagger relative z-[2] -mt-20 flex flex-1 flex-col gap-gutter-md px-page-margin pb-[calc(32px+env(safe-area-inset-bottom))]">
        <div className="flex flex-col gap-gutter-sm">
          <span className="cap text-accent">{kicker}</span>
          <h1 className="font-display text-[46px] leading-[0.95] tracking-[-0.01em] text-on-surface">{title}</h1>
          {lede && <p className="max-w-[36ch] pt-1 text-[15px] leading-[23px] text-text-2">{lede}</p>}
        </div>

        {mode && (
          <nav aria-label="Hesap" className="auth-switch" data-mode={mode}>
            <span className="auth-switch-thumb" aria-hidden />
            <Link to="/giris" replace state={switchState} aria-current={mode === 'login' ? 'page' : undefined}>
              Giriş yap
            </Link>
            <Link to="/kayit" replace state={switchState} aria-current={mode === 'signup' ? 'page' : undefined}>
              Hesap oluştur
            </Link>
          </nav>
        )}

        {children}
      </div>
    </div>
  );
}
