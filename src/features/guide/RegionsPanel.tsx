import { useState } from 'react';
import { regions } from '../../content';
import type { Region, TasteVector } from '../../content/types';
import { cx } from '../../components/ui';
import { RegionMap } from '../../art/RegionMap';
import { KeyPhoto } from '../../components/Photo';
import type { ImageKey } from '../../content/images';
import './guide.css';

const axes: { key: keyof TasteVector; label: string }[] = [
  { key: 'acidity', label: 'Asidite' },
  { key: 'body', label: 'Gövde' },
  { key: 'sweetness', label: 'Tatlılık' },
  { key: 'bitterness', label: 'Acılık' },
];

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export function RegionsPanel() {
  const [selected, setSelected] = useState<string | undefined>();

  const goTo = (id: string) => {
    setSelected(id);
    const card = document.getElementById(`bolge-${id}`);
    if (!card) return;
    card.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
    card.focus({ preventScroll: true });
  };

  return (
    <div className="flex flex-col gap-gutter-md">
      <figure className="flex flex-col gap-gutter-sm overflow-hidden">
        <RegionMap regions={regions} highlight={selected} onSelect={goTo} />
        <figcaption className="text-[15px] leading-[1.6] text-text-2">
          Kahve, dönenceler arasındaki sıcak <em className="font-display text-[18px] text-accent">kahve kuşağında</em> yetişir. Bir iğneye dokun, o bölgeye git.
        </figcaption>
      </figure>

      <ul className="flex flex-col">
        {regions.map((r) => (
          <li key={r.id}>
            <RegionCard region={r} active={r.id === selected} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function RegionCard({ region, active }: { region: Region; active: boolean }) {
  return (
    <article
      id={`bolge-${region.id}`}
      tabIndex={-1}
      aria-labelledby={`bolge-${region.id}-h`}
      className={cx(
        'hairline-t flex scroll-mt-gutter-md flex-col gap-gutter-md pt-gutter-lg pb-gutter-xl outline-none transition duration-state-change',
        active && 'rounded-[24px] bg-raised -mx-gutter-md px-gutter-md',
      )}
    >
      <header className="flex items-start gap-gutter-md">
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="cap text-accent">Menşe · {region.continent}</span>
          <h3 id={`bolge-${region.id}-h`} className="font-display text-[36px] leading-[1] text-on-surface">{region.name}</h3>
        </div>
        <RegionMap regions={regions} highlight={region.id} compact className="art-plate w-28 shrink-0 overflow-hidden rounded-[14px]" />
      </header>
      <KeyPhoto k={`region:${region.id}` as ImageKey} alt={`${region.name}: kahve bölgesinden bir görüntü`} ratio="16/9"
        label={region.name} className="rounded-[22px]" />
      <p className="text-[15px] leading-[1.6] text-text-2">{region.summary}</p>

      {/* paket etiketi bilgi bloğu */}
      <dl className="recipe-specs">
        <div>
          <dt className="cap text-muted">Bölge</dt>
          <dd>{region.name}</dd>
        </div>
        <div>
          <dt className="cap text-muted">Kıta</dt>
          <dd>{region.continent}</dd>
        </div>
        <div className="col-span-2 !border-l-0 !pl-0">
          <dt className="cap text-muted">İşlem</dt>
          <dd className="prose">{region.processes.join(' · ')}</dd>
        </div>
        <div className="col-span-2 !border-l-0 !pl-0">
          <dt className="cap text-muted">Notalar</dt>
          <dd className="prose">{region.typicalNotes.join(', ')}</dd>
        </div>
      </dl>

      <TasteBars profile={region.profile} />

      {region.funFact && (
        <aside className="border-l border-accent pl-gutter-md">
          <p className="font-display text-[20px] leading-[1.3] text-on-surface">
            <span className="cap block pb-2 font-sans text-accent">Biliyor muydun?</span>
            {region.funFact}
          </p>
        </aside>
      )}
    </article>
  );
}

export function TasteBars({ profile }: { profile: TasteVector }) {
  return (
    <dl className="grid grid-cols-[auto_1fr] items-center gap-x-gutter-md gap-y-gutter-xs">
      {axes.map(({ key, label }) => {
        const v = Math.max(0, Math.min(5, Math.round(profile[key])));
        return (
          <div key={key} className="contents">
            <dt className="cap text-muted">{label}</dt>
            <dd className="flex gap-1" role="img" aria-label={`${label}: ${v}/5`}>
              {[1, 2, 3, 4, 5].map((i) => (
                <span key={i} className={cx('h-1 flex-1 rounded-full', i <= v ? 'bg-accent' : 'bg-hairline')} />
              ))}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
