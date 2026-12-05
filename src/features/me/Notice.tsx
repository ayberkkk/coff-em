import type { ReactNode } from 'react';
import { cx } from '../../components/ui';

/** Kısa başarı/hata bildirimi (ekran okuyucuya duyurulur). */
export function Notice({ tone, children }: { tone: 'ok' | 'error'; children: ReactNode }) {
  return (
    <p
      role={tone === 'error' ? 'alert' : 'status'}
      className={cx(
        'rounded-[16px] border px-gutter-md py-3 text-[14px] leading-[21px]',
        tone === 'ok' ? 'border-hairline bg-raised text-text-2' : 'border-error/50 bg-error-container text-on-error-container',
      )}
    >
      {children}
    </p>
  );
}
