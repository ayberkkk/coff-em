// "Ben" ekranındaki Kahvelerim bölümü: kendi çekirdeklerin, bitenler ayrı.
import { Link } from 'react-router';
import { KeyPhoto } from '../../components/Photo';
import { ButtonLink, cx } from '../../components/ui';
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
    <section className="flex flex-col gap-gutter-md" aria-labelledby="beans-h">
      <div className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-gutter-sm border-b border-hairline pb-3">
          <h2 id="beans-h" className="font-display text-[28px] leading-[1.1] text-on-surface">Kahve<em>lerim</em></h2>
          {beans && active.length > 0 && <span className="shrink-0 text-[13px] text-muted"><span className="tabular-nums">{active.length}</span> açık paket</span>}
        </div>
        <p className="text-[13px] leading-[1.55] text-muted">Evdeki çekirdeklerin; günlüğe eklerken tek dokunuşla seçersin.</p>
      </div>

      {beans === undefined ? (
        <div aria-busy="true" aria-label="Yükleniyor" className="h-24 rounded-[24px] bg-raised motion-safe:animate-pulse" />
      ) : active.length === 0 ? (
        <div className="flex items-center gap-gutter-md border-y border-hairline py-gutter-md">
          <KeyPhoto k="misc:beans-pile" alt="" ratio="1/1" className="w-16 shrink-0 rounded-full border border-line" />
          <p className="text-[14px] leading-[1.55] text-text-2">
            {finished.length ? 'Açık paket kalmamış. Yenisini aldıysan ekle.' : 'Henüz kahve eklemedin. Kenya mı, Etiyopya mı? Bölgeyi seç, gerisini ben doldurayım.'}
          </p>
        </div>
      ) : (
        <ul className="hairline-list flex flex-col border-b border-hairline">
          {active.map((b) => (
            <li key={b.id}>
              <BeanCard bean={b} />
            </li>
          ))}
        </ul>
      )}

      <ButtonLink to="/ben/kahve/yeni" variant="outline" icon="add" block>
        Kahve ekle
      </ButtonLink>

      {finished.length > 0 && (
        <details className="group border-y border-hairline">
          <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-gutter-sm text-[15px] text-on-surface [&::-webkit-details-marker]:hidden">
            <span>
              Bitenler <span className="tabular-nums text-muted">({finished.length})</span>
            </span>
            <Icon name="chevron_right" className="text-xl text-muted transition-transform group-open:rotate-90 motion-reduce:transition-none" />
          </summary>
          <ul className="hairline-list flex flex-col border-t border-hairline">
            {finished.map((b) => (
              <li key={b.id}>
                <BeanCard bean={b} />
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}

function BeanCard({ bean: b }: { bean: Bean }) {
  const meta = beanMeta(b);
  return (
    <article className="flex flex-col gap-3 py-gutter-md">
      <div className="flex items-center gap-gutter-md">
        <KeyPhoto k="misc:bag" alt="" ratio="1/1"
          className={cx('w-12 shrink-0 rounded-full border border-line', b.finished && 'opacity-50 grayscale')} />
        <Link to={`/ben/kahve/${b.id}`} className="group flex min-w-0 flex-1 flex-col gap-0.5 rounded-[12px]">
          <h3 className={cx('truncate font-display text-[22px] leading-[1.1] group-hover:text-accent-hi',
            b.finished ? 'text-muted line-through decoration-1' : 'text-on-surface')}>{b.name}</h3>
          {(b.roaster || meta) && (
            <span className="line-clamp-2 text-[13px] text-muted">{[b.roaster, meta].filter(Boolean).join(' · ')}</span>
          )}
        </Link>
        <button
          type="button"
          aria-pressed={b.finished}
          onClick={() => void updateBean(b.id, { finished: !b.finished })}
          aria-label={b.finished ? `${b.name}: bitti işaretini kaldır` : `${b.name}: bitti olarak işaretle`}
          className={cx(
            'press inline-flex min-h-11 shrink-0 items-center rounded-full border px-4 text-[13px] font-medium',
            b.finished ? 'border-accent bg-accent-soft text-on-surface' : 'border-line text-on-surface hover:border-muted',
          )}
        >
          {b.finished ? 'Geri al' : 'Bitti'}
        </button>
      </div>

      {b.notes.length > 0 && (
        <ul className="flex flex-wrap gap-1.5" aria-label="Notalar">
          {b.notes.map((n) => (
            <li key={n} className="rounded-full border border-line px-3 py-1 text-[12px] text-text-2">
              {n}
            </li>
          ))}
        </ul>
      )}

      <TasteBars profile={b.profile} />
    </article>
  );
}

/** Dört eksen yan yana: küçük etiket + beş ince bölüt (krema dolu). */
export function TasteBars({ profile }: { profile: TasteVector }) {
  return (
    <dl className="grid grid-cols-4 gap-3">
      {TASTE_LABELS.map(({ key, label }) => (
        <div key={key} className="flex flex-col gap-1.5">
          <dt className="truncate text-[11px] text-muted">{label}</dt>
          <dd className="flex gap-0.5" aria-label={`${profile[key]} / 5`}>
            {[1, 2, 3, 4, 5].map((i) => (
              <span key={i} className={cx('h-[3px] flex-1 rounded-full', i <= profile[key] ? 'bg-accent' : 'bg-hairline')} />
            ))}
          </dd>
        </div>
      ))}
    </dl>
  );
}
