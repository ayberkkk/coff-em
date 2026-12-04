// Günlük ekranlarının paylaştığı küçük parçalar.
import type { ReactNode } from 'react';
import type { Entry, TasteVector } from '../../content/types';
import { cx } from '../../components/ui';
import { TASTE_AXES } from './labels';
import { Photo, drinkPhoto } from '../../components/Photo';
import { usePhotoUrl } from './usePhotoUrl';

export const inputCls =
  'w-full min-h-12 rounded-lg border-2 border-outline bg-surface-container-lowest px-gutter-md py-gutter-sm font-body text-body-lg text-on-surface placeholder:text-on-surface-variant/80 focus:border-sticker-line focus:outline-none ';

/** Kaydın kendi fotoğrafı, yoksa içeceğin fotoğrafı. */
export function EntryThumb({ entry, className }: { entry: Pick<Entry, 'photoId' | 'drinkId' | 'name'>; className?: string }) {
  const url = usePhotoUrl(entry.photoId);
  return (
    <Photo src={url ?? drinkPhoto(entry.drinkId)} alt="" ratio="1/1"
      className={cx('shrink-0 rounded border-2 border-sticker-line', className)} />
  );
}

export function TasteBars({ taste }: { taste: TasteVector }) {
  return (
    <dl className="flex flex-col gap-gutter-sm">
      {TASTE_AXES.map(({ key, label }) => (
        <div key={key} className="grid grid-cols-[88px_1fr_32px] items-center gap-gutter-sm">
          <dt className="font-label text-label-sm text-primary">{label}</dt>
          <dd className="h-2 overflow-hidden rounded-full bg-surface-container" aria-hidden="true">
            <span className="block h-full rounded-full bg-crema" style={{ width: `${(taste[key] / 5) * 100}%` }} />
          </dd>
          <dd className="text-right font-mono text-mono-sm tabular-nums text-on-surface-variant">
            <span className="sr-only">{label}: </span>{taste[key]}/5
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function SectionTitle({ children, id }: { children: ReactNode; id?: string }) {
  return <h2 id={id} className="font-display text-headline-md text-primary">{children}</h2>;
}

export function FieldError({ id, children }: { id: string; children?: string }) {
  if (!children) return null;
  return <p id={id} role="alert" className="font-label text-label-sm text-error">{children}</p>;
}
