import { useEffect, useId, useRef, type ReactNode } from 'react';
import { IconButton } from '../../components/ui';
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
      className="auth-sheet auth-scope"
    >
      <div className="flex flex-col gap-gutter-lg px-page-margin pb-[calc(24px+env(safe-area-inset-bottom))] pt-gutter-md">
        <div className="mx-auto h-1 w-10 rounded-full bg-line" aria-hidden />
        <header className="flex items-start gap-gutter-sm">
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            {kicker && <span className="cap text-muted">{kicker}</span>}
            <h2 id={titleId} className="font-display text-[32px] leading-[1.05] text-on-surface">
              {title}
            </h2>
          </div>
          <IconButton icon="close" label="Kapat" variant="outline" onClick={onClose} />
        </header>
        {children}
      </div>
    </dialog>
  );
}
