import type { ReactNode } from 'react';
import { cx } from '../../components/ui';

/** Kısa başarı/hata bildirimi (ekran okuyucuya duyurulur). */
export function Notice({ tone, children }: { tone: 'ok' | 'error'; children: ReactNode }) {
  return (
    <p
      role={tone === 'error' ? 'alert' : 'status'}
      className={cx(
        'rounded-lg px-gutter-md py-gutter-sm font-body text-body-md',
        tone === 'ok' ? 'bg-tertiary-container text-on-tertiary-container' : 'bg-error-container text-on-error-container',
      )}
    >
      {children}
    </p>
  );
}
