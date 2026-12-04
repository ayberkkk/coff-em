import { useEffect, useId, useRef, type ReactNode } from 'react';
import { AuthIcon } from './AuthIcon';
import './auth.css';

/** Alttan açılan modal (yerel <dialog>: odak hapsi, Esc ve arka plan tıklamasıyla kapanır). */
export function Sheet({ open, onClose, kicker, title, children }: { open: boolean; onClose: () => void; kicker?: string; title: ReactNode; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    else if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby={titleId}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="auth-sheet auth-scope zine-paper"
    >
      <div className="flex flex-col gap-gutter-md px-page-margin pb-[calc(24px+env(safe-area-inset-bottom))] pt-gutter-md">
        <div className="mx-auto h-1.5 w-12 rounded-full bg-outline-variant" aria-hidden />
        <header className="flex items-start gap-gutter-sm">
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            {kicker && <span className="kicker">{kicker}</span>}
            <h2 id={titleId} className="font-display text-[28px] font-semibold italic leading-8 text-primary">
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="press inline-flex h-11 w-11 shrink-0 rotate-6 items-center justify-center rounded-full border-2 border-sticker-line bg-surface-container-lowest text-[22px] text-primary shadow-[2px_2px_0_var(--color-hard-shadow)]"
          >
            <AuthIcon name="close" />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
