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
    <div className="auth-scope auth-full relative -mx-page-margin -mt-[env(safe-area-inset-top)] flex min-h-dvh flex-1 flex-col">
      {/* ekranı kaplayan fotoğraf; kaydırınca yerinde kalır, alttan zemine koyulaşır */}
      <div className="auth-full-bg" aria-hidden={false}>
        <div className="auth-hero absolute inset-0">
          <Photo src={photo.src} alt={photo.alt} ratio="none" priority sizes="(max-width: 448px) 100vw, 448px" className="h-full w-full" />
        </div>
        <div className="auth-full-shade absolute inset-0" aria-hidden />
        {/* Yalnızca geniş ekranda: fotoğraf panelinin üstünde siteye dönüş ve kısa söz */}
        <div className="auth-aside">
          <a href="/" className="serif text-[28px] leading-none text-ivory">Coff'em</a>
          <p className="auth-aside-quote">Evde kahve, <em>kendi elinle.</em></p>
          <p className="auth-aside-note">38 tarif · 24 bölge · sana göre öneri</p>
        </div>
      </div>

      <div className="auth-bar relative z-[2] flex items-center justify-between px-page-margin pt-[calc(env(safe-area-inset-top)+16px)]">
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
        <span className="auth-bar-mark serif text-[24px] leading-none text-ivory">Coff'em</span>
      </div>

      <div className="auth-body auth-stagger relative z-[2] mt-auto flex flex-col gap-gutter-md px-page-margin pt-[min(14dvh,120px)] pb-[calc(28px+env(safe-area-inset-bottom))]">
        <div className="flex flex-col gap-gutter-sm">
          <span className="cap text-accent">{kicker}</span>
          <h1 className="font-display text-[48px] leading-[0.95] tracking-[-0.01em] text-ivory">{title}</h1>
          {lede && <p className="max-w-[36ch] pt-1 text-[15px] leading-[23px] text-ivory/75">{lede}</p>}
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
