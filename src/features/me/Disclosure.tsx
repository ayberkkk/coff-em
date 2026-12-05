import type { ReactNode } from 'react';

/**
 * Ben ekranındaki ince çizgili liste satırı: "Ekipmanlarım ……… 6 →". Dokununca altında açılır
 * (yerel <details>: klavye/ekran okuyucu desteği hazır). Bir .hairline-list içinde kullanılır.
 */
export function Disclosure({ id, labelId, label, value, defaultOpen, children }:
  { id?: string; labelId?: string; label: ReactNode; value?: ReactNode; defaultOpen?: boolean; children: ReactNode }) {
  return (
    <details id={id} open={defaultOpen} className="group scroll-mt-6">
      <summary className="flex min-h-[58px] cursor-pointer list-none items-center justify-between gap-gutter-md text-[15px] text-on-surface transition-colors duration-state-change hover:text-accent-hi [&::-webkit-details-marker]:hidden">
        <span id={labelId} className="shrink-0">{label}</span>
        <span className="flex min-w-0 items-center gap-2 text-[13px] text-muted tabular-nums">
          <span className="min-w-0 truncate">{value}</span>
          <span aria-hidden="true" className="inline-block transition-transform duration-state-change group-open:rotate-90">→</span>
        </span>
      </summary>
      <div className="flex flex-col gap-gutter-md pb-gutter-lg pt-1">{children}</div>
    </details>
  );
}
