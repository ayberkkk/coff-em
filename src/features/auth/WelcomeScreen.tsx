import { useEffect } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { markWelcomed } from '../../db/auth';
import { useAccount } from '../../hooks/useAccount';
import { Photo, recipeHeroPhoto } from '../../components/Photo';
import { ButtonLink } from '../../components/ui';
import type { AuthLocationState } from './fields';
import './auth.css';

const BENEFITS = [
  { title: 'Puanla', body: 'Her fincanı birkaç dokunuşla' },
  { title: 'Keşfet', body: 'Ruh haline göre öneri' },
  { title: 'Sakla', body: 'Telefon değişse de seninle' },
];

/** İlk açılışta bir kez: hesap aç / giriş yap / şimdilik atla. */
export function WelcomeScreen() {
  const nav = useNavigate();
  const { account } = useAccount();
  // Bir kez gösterilir: buraya gelindiyse bir daha ana sayfadan yönlendirilmez.
  useEffect(markWelcomed, []);

  if (account) return <Navigate to="/" replace />;
  const state: AuthLocationState = { from: '/' };

  return (
    <div className="auth-scope auth-welcome relative -mx-page-margin -mt-[env(safe-area-inset-top)] flex min-h-dvh flex-1 flex-col overflow-hidden">
      {/* ekranı kaplayan fotoğraf; alttan zemine koyulaşır */}
      <div className="auth-hero absolute inset-0" aria-hidden={false}>
        <Photo
          src={recipeHeroPhoto('latte')}
          alt="Ahşap masada latte art'lı bir fincan latte"
          ratio="none"
          priority
          sizes="(max-width: 448px) 100vw, 448px"
          className="h-full w-full"
        />
      </div>
      <div className="auth-welcome-shade absolute inset-0" aria-hidden />

      <div className="relative z-[2] flex items-center justify-between px-page-margin pt-[calc(env(safe-area-inset-top)+20px)]">
        <span className="serif text-[26px] leading-none text-ivory">Coff'em</span>
        <span className="cap text-ivory/80">by wutify</span>
      </div>

      <div className="auth-stagger relative z-[2] mt-auto flex flex-col gap-gutter-lg px-page-margin pb-[calc(24px+env(safe-area-inset-bottom))]">
        <div className="flex flex-col gap-gutter-sm">
          <span className="cap text-accent">Kişisel kahve defterin</span>
          <h1 className="font-display text-[clamp(52px,15vw,64px)] leading-[0.92] tracking-[-0.015em] text-ivory">
            Kahveni
            <br />
            <em>tanıyalım.</em>
          </h1>
        </div>

        <ul className="grid grid-cols-3 border-y border-white/15">
          {BENEFITS.map((b, i) => (
            <li key={b.title} className={`flex flex-col gap-1 py-gutter-md ${i ? 'border-l border-white/15 pl-gutter-sm' : 'pr-gutter-sm'}`}>
              <span className="serif-outline text-[30px] leading-[0.9]" aria-hidden>
                0{i + 1}
              </span>
              <span className="serif text-[19px] leading-[1.1] text-ivory">{b.title}</span>
              <span className="text-[12px] leading-[16px] text-ivory/70">{b.body}</span>
            </li>
          ))}
        </ul>

        <div className="flex flex-col gap-gutter-sm">
          <ButtonLink to="/kayit" state={state} variant="primary" block arrow>
            Hesap oluştur
          </ButtonLink>
          <ButtonLink to="/giris" state={state} variant="outline" block className="auth-welcome-outline">
            Zaten hesabım var
          </ButtonLink>
          <button
            type="button"
            onClick={() => nav('/', { replace: true })}
            className="mx-auto inline-flex min-h-11 items-center px-gutter-md text-[14px] text-ivory/70 underline decoration-white/30 underline-offset-4 hover:text-ivory"
          >
            Hesapsız devam et
          </button>
        </div>
      </div>
    </div>
  );
}
