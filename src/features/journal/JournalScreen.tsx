// Günlük listesi: /gunluk?f=hepsi|favoriler|asla
import { Link, useSearchParams } from 'react-router';
import type { ReactNode } from 'react';
import { SpotArt } from '../../art/SpotArt';
import { SceneArt } from '../../art/SceneArt';
import { ButtonLink, Chip } from '../../components/ui';
import { Icon } from '../../components/Icon';
import { useEntries } from '../../hooks/useEntries';
import type { Entry } from '../../content/types';
import { FILTERS, applyFilter, groupByDay, parseFilter, timeLabel, type JournalFilter } from './list';
import { placeLabel } from './labels';
import { EntryThumb } from './parts';

const EMPTY: Record<JournalFilter, { art: ReactNode; title: string; text: string }> = {
  hepsi: { art: <SpotArt name="empty-journal" className="w-44" />, title: 'Günlüğün henüz boş', text: 'İlk fincanını kaydet; neyi sevdiğini zamanla birlikte keşfedelim.' },
  favoriler: { art: <SceneArt id="milk:yes" size={128} />, title: 'Henüz favorin yok', text: 'Bayıldığın bir kahveyi kaydederken ya da sonra kaydında "Favori"ye dokun.' },
  asla: { art: <SceneArt id="mood:light" size={128} />, title: 'Listen tertemiz', text: 'Bir daha içmem dediğin kahveler burada durur. Şimdilik hiç yok, ne güzel!' },
};

export function JournalScreen() {
  const [params, setParams] = useSearchParams();
  const filter = parseFilter(params.get('f'));
  const entries = useEntries();
  const visible = entries ? applyFilter(entries, filter) : undefined;
  const groups = visible ? groupByDay(visible) : [];

  const setFilter = (f: JournalFilter) => {
    const next = new URLSearchParams(params);
    if (f === 'hepsi') next.delete('f');
    else next.set('f', f);
    setParams(next, { replace: true });
  };

  return (
    <>
      <header className="flex items-center justify-between gap-gutter-sm pb-gutter-sm pt-gutter-lg">
        <div className="flex items-baseline gap-gutter-xs">
          <span className="font-display text-headline-md font-bold text-primary">Coff'em</span>
          <span className="kicker">by wutify</span>
        </div>
        <Link to="/gunluk/yeni"
          className="press inline-flex min-h-11 items-center gap-gutter-xs rounded-full border border-sticker-line bg-action px-gutter-md text-on-action ">
          <Icon name="add" className="text-xl" />
          <span className="font-label text-label-lg font-bold">Kayıt ekle</span>
        </Link>
      </header>

      <div className="flex flex-col gap-gutter-lg pb-section pt-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <span className="kicker">Fincan fincan, gün gün</span>
          <h1 className="zine-title">Kahve günlüğü</h1>
        </div>

        <div className="flex flex-wrap gap-gutter-xs" role="group" aria-label="Filtre">
          {FILTERS.map((f) => (
            <Chip key={f.value} selected={filter === f.value} onClick={() => setFilter(f.value)}>{f.label}</Chip>
          ))}
        </div>

        {visible === undefined ? (
          <p className="text-body-md text-on-surface-variant" aria-busy="true">Yükleniyor…</p>
        ) : visible.length === 0 ? (
          <EmptyState filter={filter} />
        ) : (
          groups.map((g) => (
            <section key={g.key} className="flex flex-col gap-gutter-sm" aria-label={g.heading}>
              <h2 className="kicker flex items-center gap-gutter-sm after:h-0.5 after:flex-1 after:rounded-full after:bg-outline-variant">{g.heading}</h2>
              <ul className="flex flex-col gap-gutter-sm">
                {g.entries.map((e) => <li key={e.id}><EntryRow entry={e} /></li>)}
              </ul>
            </section>
          ))
        )}
      </div>
    </>
  );
}

function EntryRow({ entry }: { entry: Entry }) {
  return (
    <Link to={`/gunluk/${entry.id}`}
      className="slab press flex items-center gap-gutter-md rounded-lg bg-surface-container-lowest p-gutter-md hover:bg-surface-container-low">
      <EntryThumb entry={entry} className="h-16 w-16 " />
      <div className="flex min-w-0 flex-1 flex-col gap-gutter-xs">
        <h3 className="flex items-center gap-gutter-xs font-title text-title-md text-primary">
          <span className="truncate">{entry.name}</span>
          {entry.favorite && <span className="tag shrink-0"><Icon name="favorite" filled className="text-sm" />favori</span>}
          {entry.neverAgain && <span className="shrink-0 rounded-full bg-error-container px-gutter-sm py-0.5 font-label text-label-sm text-on-error-container" aria-label="Bir daha asla">asla</span>}
        </h3>
        <p className="truncate font-body text-body-md text-on-surface-variant">
          {placeLabel(entry)} · <span className="tabular-nums">{timeLabel(entry.createdAt)}</span>
        </p>
      </div>
      <span className="inline-flex shrink-0 items-center gap-0.5 font-mono text-mono-sm tabular-nums text-primary" aria-label={`${entry.rating} / 5 yıldız`}>
        {entry.rating}.0 <Icon name="star" filled className="text-base text-star" />
      </span>
    </Link>
  );
}

function EmptyState({ filter }: { filter: JournalFilter }) {
  const e = EMPTY[filter];
  return (
    <section className="flex flex-col items-center gap-gutter-md rounded-xl border border-dashed border-outline px-gutter-lg py-section text-center">
      <span aria-hidden="true" className="art-plate flex items-center justify-center rounded-lg p-gutter-sm ">{e.art}</span>
      <h2 className="font-display text-headline-md text-primary">{e.title}</h2>
      <p className="text-body-md text-on-surface-variant">{e.text}</p>
      {filter === 'hepsi'
        ? <ButtonLink to="/gunluk/yeni">İlk kaydını ekle</ButtonLink>
        : <ButtonLink to="/gunluk" variant="tonal">Tüm kayıtlara bak</ButtonLink>}
    </section>
  );
}
