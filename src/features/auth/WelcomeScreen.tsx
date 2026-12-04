import { useEffect } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { markWelcomed } from '../../db/auth';
import { useAccount } from '../../hooks/useAccount';
import { Photo, recipeHeroPhoto } from '../../components/Photo';
import { ButtonLink } from '../../components/ui';
import type { AuthLocationState } from './fields';
import './auth.css';

const BENEFITS = [
  { title: 'Her fincanı puanla', body: 'Birkaç dokunuşla kaydet; zevk profilin kendiliğinden çıksın.' },
  { title: 'Ruh haline göre öneri', body: 'Ne içeceğini bilemediğinde üç soruda doğru kahve.' },
  { title: 'Kayıtların güvende', body: 'Hesap açarsan telefon değişse de kaybolmaz. İstersen sonra.' },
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
    <div className="auth-scope flex flex-1 flex-col pb-gutter-lg pt-gutter-lg">
      <div className="auth-stagger flex flex-1 flex-col gap-gutter-lg">
        <div className="flex items-baseline justify-between">
          <span className="font-display text-[22px] font-bold italic text-primary">Coff'em</span>
          <span className="kicker">Hoş geldin</span>
        </div>

        <div className="relative px-gutter-sm">
          <Photo
            src={recipeHeroPhoto('latte')}
            alt="Ahşap masada latte art'lı bir fincan latte"
            ratio="4/3"
            priority
            sizes="(max-width: 448px) 90vw, 400px"
            className="auth-hero frame rounded-lg"
          />
          <span className="sticker-pop absolute -bottom-3 right-1 rotate-6 rounded-full bg-action px-gutter-md py-1 font-label text-label-lg font-bold text-on-action">
            kişisel kahve defterin
          </span>
        </div>

        <h1 className="zine-title pt-gutter-sm">
          Kahveni <em>tanıyalım</em>
        </h1>

        <ul className="flex flex-col gap-gutter-md">
          {BENEFITS.map((b, i) => (
            <li key={b.title} className="flex items-start gap-gutter-md">
              <span className="auth-badge" aria-hidden>
                {i + 1}
              </span>
              <span className="flex flex-col">
                <span className="font-label text-title-md font-bold text-primary">{b.title}</span>
                <span className="font-body text-body-md text-on-surface-variant">{b.body}</span>
              </span>
            </li>
          ))}
        </ul>

        <div className="mt-auto flex flex-col gap-gutter-sm pt-gutter-sm">
          <ButtonLink to="/kayit" state={state} variant="primary" block className="min-h-14 text-[17px]">
            Hesap oluştur
          </ButtonLink>
          <ButtonLink to="/giris" state={state} variant="secondary" block>
            Giriş yap
          </ButtonLink>
          <button
            type="button"
            onClick={() => nav('/', { replace: true })}
            className="mx-auto inline-flex min-h-11 items-center px-gutter-md font-label text-label-lg font-semibold text-on-surface-variant underline decoration-outline underline-offset-4 hover:text-primary"
          >
            Şimdilik atla
          </button>
        </div>
      </div>
    </div>
  );
}
