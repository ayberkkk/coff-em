import { useEffect } from 'react';
import { dismissFlash, useFlash } from './flash';
import './auth.css';

/** Ekranın altında beliren, kendiliğinden kaybolan bildirim. Ekran okuyucuya duyurulur. */
export function FlashToast({ aboveNav }: { aboveNav: boolean }) {
  const msg = useFlash();
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => dismissFlash(msg.id), 4200);
    return () => clearTimeout(t);
  }, [msg]);

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 z-40 mx-auto flex w-full max-w-md justify-center px-page-margin"
      style={{ bottom: `calc(${aboveNav ? 104 : 20}px + env(safe-area-inset-bottom))` }}
    >
      {msg && (
        <button
          key={msg.id}
          type="button"
          onClick={() => dismissFlash(msg.id)}
          className="auth-toast pointer-events-auto press min-h-11 rounded-full px-gutter-lg py-gutter-sm font-label text-label-lg font-bold"
        >
          {msg.text}
        </button>
      )}
    </div>
  );
}
