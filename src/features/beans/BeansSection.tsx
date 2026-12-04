// "Ben" ekranındaki Kahvelerim bölümü: kendi çekirdeklerin, bitenler ayrı.
import { Link } from 'react-router';
import { SceneArt } from '../../art/SceneArt';
import { ButtonLink, Card, cx } from '../../components/ui';
import { Icon } from '../../components/Icon';
import type { Bean, TasteVector } from '../../content/types';
import { updateBean } from '../../db/beans';
import { useBeans } from '../../hooks/useBeans';
import { getRegion, ROAST_LABELS } from './defaults';

export const TASTE_LABELS: { key: keyof TasteVector; label: string }[] = [
  { key: 'acidity', label: 'Asidite' },
  { key: 'body', label: 'Gövde' },
  { key: 'sweetness', label: 'Tatlılık' },
  { key: 'bitterness', label: 'Acılık' },
];

export function beanMeta(b: Bean): string {
  const region = getRegion(b.regionId)?.name ?? (b.regionId ? undefined : b.origin ? undefined : 'Harman / Diğer');
  return [region, b.origin, b.process, ROAST_LABELS[b.roast]].filter(Boolean).join(' · ');
}

export function BeansSection() {
  const beans = useBeans();
  const active = beans?.filter((b) => !b.finished) ?? [];
  const finished = beans?.filter((b) => b.finished) ?? [];

  return (
    <Card as="section" className="flex flex-col gap-gutter-md">
      <div className="flex items-start justify-between gap-gutter-sm">
        <div className="flex flex-col gap-gutter-xs">
          <h2 className="font-display text-[22px] font-normal leading-7 text-primary">Kahvelerim</h2>
          <p className="font-body text-body-md text-on-surface-variant">Evdeki çekirdeklerin; günlüğe eklerken tek dokunuşla seçersin.</p>
        </div>
      </div>

      {beans === undefined ? (
        <div aria-busy="true" aria-label="Yükleniyor" className="h-24 animate-pulse rounded-lg bg-surface-container" />
      ) : active.length === 0 ? (
        <div className="flex flex-col items-center gap-gutter-sm rounded-lg border border-dashed border-outline p-gutter-md text-center">
          <span className="art-plate flex h-[120px] w-[120px] items-center justify-center rounded-full ">
            <SceneArt id="misc:beans-pile" size={100} />
          </span>
          <p className="font-body text-body-md text-on-surface-variant">
            {finished.length ? 'Açık paket kalmamış. Yenisini aldıysan ekle.' : 'Henüz kahve eklemedin. Kenya mı, Etiyopya mı? Bölgeyi seç, gerisini ben doldurayım.'}
          </p>
        </div>
      ) : (
        <ul className="flex flex-col gap-gutter-sm">
          {active.map((b) => (
            <li key={b.id}>
              <BeanCard bean={b} />
            </li>
          ))}
        </ul>
      )}

      <ButtonLink to="/ben/kahve/yeni" variant="tonal" block>
        Kahve ekle
      </ButtonLink>

      {finished.length > 0 && (
        <details className="group rounded-lg border border-outline-variant">
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-gutter-sm px-gutter-md font-label text-label-lg text-primary [&::-webkit-details-marker]:hidden">
            <span>
              Bitenler <span className="font-mono tabular-nums text-on-surface-variant">({finished.length})</span>
            </span>
            <Icon name="chevron_right" className="text-xl text-on-surface-variant transition-transform group-open:rotate-90" />
          </summary>
          <ul className="flex flex-col gap-gutter-sm p-gutter-sm pt-0">
            {finished.map((b) => (
              <li key={b.id}>
                <BeanCard bean={b} />
              </li>
            ))}
          </ul>
        </details>
      )}
    </Card>
  );
}

function BeanCard({ bean: b }: { bean: Bean }) {
  const meta = beanMeta(b);
  return (
    <article
      className={cx(
        'slab flex flex-col gap-gutter-sm rounded-lg p-gutter-md',
        b.finished ? 'bg-surface-container-low' : 'bg-surface-container-lowest',
      )}
    >
      <div className="flex items-start gap-gutter-sm">
        <span className={cx('art-plate flex h-14 w-14 shrink-0 items-center justify-center rounded-full', b.finished && 'opacity-50 grayscale')}>
          <SceneArt id="misc:bag" size={48} />
        </span>
        <Link to={`/ben/kahve/${b.id}`} className="flex min-w-0 flex-1 flex-col rounded focus-visible:outline-2 focus-visible:outline-secondary">
          <h3 className={cx('truncate font-title text-title-md', b.finished ? 'text-on-surface-variant line-through decoration-1' : 'text-primary')}>{b.name}</h3>
          {b.roaster && <span className="truncate font-label text-label-sm text-on-surface-variant">{b.roaster}</span>}
          {meta && <span className="font-body text-body-md text-on-surface-variant">{meta}</span>}
        </Link>
        <button
          type="button"
          aria-pressed={b.finished}
          onClick={() => void updateBean(b.id, { finished: !b.finished })}
          aria-label={b.finished ? `${b.name}: bitti işaretini kaldır` : `${b.name}: bitti olarak işaretle`}
          className={cx(
            'inline-flex min-h-11 shrink-0 items-center rounded-full border px-gutter-md font-label text-label-sm transition duration-state-change',
            b.finished ? 'border-primary bg-primary text-on-primary' : 'border-outline text-primary hover:bg-surface-container-low',
          )}
        >
          {b.finished ? 'Geri al' : 'Bitti'}
        </button>
      </div>

      {b.notes.length > 0 && (
        <ul className="flex flex-wrap gap-gutter-xs" aria-label="Notalar">
          {b.notes.map((n) => (
            <li key={n} className="rounded-full bg-surface-container px-gutter-sm py-0.5 font-label text-label-sm text-primary">
              {n}
            </li>
          ))}
        </ul>
      )}

      <TasteBars profile={b.profile} />
    </article>
  );
}

export function TasteBars({ profile }: { profile: TasteVector }) {
  return (
    <dl className="grid grid-cols-4 gap-gutter-sm">
      {TASTE_LABELS.map(({ key, label }) => (
        <div key={key} className="flex flex-col gap-1">
          <dt className="truncate font-label text-label-sm text-on-surface-variant">{label}</dt>
          <dd className="flex gap-0.5" aria-label={`${profile[key]} / 5`}>
            {[1, 2, 3, 4, 5].map((i) => (
              <span key={i} className={cx('h-1.5 flex-1 rounded-full', i <= profile[key] ? 'bg-secondary' : 'bg-surface-container-high')} />
            ))}
          </dd>
        </div>
      ))}
    </dl>
  );
}
