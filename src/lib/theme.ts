// Görünüm tercihi (varsayılan: Koyu — Espresso Noir; Açık "Clean Roast" ve Sistem isteğe bağlı): yalnızca bu cihazda (localStorage), senkronlanmaz.
// İlk boyamadan önce app/index.html içindeki satır içi betik aynı mantıkla data-theme'i koyar.
import { useEffect, useState } from 'react';

export type ThemePref = 'dark' | 'light' | 'system';
export const THEME_KEY = 'coffem.theme';

const THEME_COLOR: Record<'dark' | 'light', string> = { dark: '#0F0D0B', light: '#F7F2EA' };

export function readThemePref(): ThemePref {
  try {
    const v = localStorage.getItem(THEME_KEY);
    return v === 'light' || v === 'system' || v === 'dark' ? v : 'dark';
  } catch {
    return 'dark';
  }
}

const systemDark = () => typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches;

export function resolveTheme(pref: ThemePref): 'dark' | 'light' {
  return pref === 'system' ? (systemDark() ? 'dark' : 'light') : pref;
}

export function applyTheme(pref: ThemePref) {
  const t = resolveTheme(pref);
  document.documentElement.dataset.theme = t;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[t]);
}

export function useThemePref(): [ThemePref, (p: ThemePref) => void] {
  const [pref, setPref] = useState<ThemePref>(readThemePref);
  useEffect(() => {
    applyTheme(pref);
    if (pref !== 'system' || typeof matchMedia !== 'function') return;
    const mq = matchMedia('(prefers-color-scheme: dark)');
    const on = () => applyTheme('system');
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [pref]);
  const set = (p: ThemePref) => {
    try {
      localStorage.setItem(THEME_KEY, p);
    } catch {
      /* gizli mod vb. — yalnızca bu oturum */
    }
    setPref(p);
  };
  return [pref, set];
}

/** Uygulama açılışında: "Sistem" seçiliyse OS değişimini izle. */
export function watchSystemTheme() {
  if (typeof matchMedia !== 'function') return;
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (readThemePref() === 'system') applyTheme('system');
  });
}
