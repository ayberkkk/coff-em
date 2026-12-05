// Günlük ekranlarının paylaştığı küçük parçalar (Espresso Noir).
import type { ReactNode } from 'react';
import type { Entry, TasteVector } from '../../content/types';
import { cx } from '../../components/ui';
import { TASTE_AXES } from './labels';
import { Photo, drinkPhoto } from '../../components/Photo';
import { usePhotoUrl } from './usePhotoUrl';

/** Espresso Noir girdi kutusu — bkz. .field (src/styles/global.css) */
export const inputCls = 'field';

/** Kaydın kendi fotoğrafı, yoksa içeceğin fotoğrafı. Varsayılan: yuvarlak, ince kontur. */
export function EntryThumb({ entry, className }: { entry: Pick<Entry, 'photoId' | 'drinkId' | 'name'>; className?: string }) {
  const url = usePhotoUrl(entry.photoId);
  return (
    <Photo src={url ?? drinkPhoto(entry.drinkId)} alt="" ratio="1/1"
      className={cx('shrink-0 rounded-full border border-line', className)} />
  );
}

/** İnce tat çubukları (Ben ekranındaki gibi): ad · 2px ray + krema dolgu · serif değer. */
export function TasteBars({ taste }: { taste: TasteVector }) {
  return (
    <dl className="flex flex-col gap-3">
      {TASTE_AXES.map(({ key, label }) => (
        <div key={key} className="grid grid-cols-[72px_1fr_28px] items-center gap-3 text-[13px]">
          <dt className="text-text-2">{label}</dt>
          <dd className="relative h-[2px] rounded-full bg-hairline" aria-hidden="true">
            <span className="absolute -top-px left-0 h-1 rounded-full bg-accent" style={{ width: `${(taste[key] / 5) * 100}%` }} />
          </dd>
          <dd className="text-right font-display text-[17px] leading-none tabular-nums text-on-surface">
            <span className="sr-only">{label}: </span>{taste[key]}<span className="sr-only"> / 5</span>
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function SectionTitle({ children, id }: { children: ReactNode; id?: string }) {
  return (
    <h2 id={id} className="border-b border-hairline pb-3 font-display text-[28px] leading-[1.1] text-on-surface">{children}</h2>
  );
}

export function FieldError({ id, children }: { id: string; children?: string }) {
  if (!children) return null;
  return <p id={id} role="alert" className="text-[13px] text-error">{children}</p>;
}
