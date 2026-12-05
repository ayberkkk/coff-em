// Günlük listesi: /gunluk?f=hepsi|favoriler|asla
import { Link, useSearchParams } from 'react-router';
import { KeyPhoto } from '../../components/Photo';
import type { ImageKey } from '../../content/images';
import { ButtonLink, Chip, Stars } from '../../components/ui';
import { Icon } from '../../components/Icon';
import { useEntries } from '../../hooks/useEntries';
import type { Entry } from '../../content/types';
import { FILTERS, applyFilter, groupByDay, parseFilter, timeLabel, type JournalFilter } from './list';
import { placeLabel } from './labels';
import { EntryThumb } from './parts';

const EMPTY: Record<JournalFilter, { art: ImageKey; title: string; text: string }> = {
  hepsi: { art: 'spot:empty-journal', title: 'Günlüğün henüz boş', text: 'İlk fincanını kaydet; neyi sevdiğini zamanla birlikte keşfedelim.' },
  favoriler: { art: 'mood:sweet', title: 'Henüz favorin yok', text: 'Bayıldığın bir kahveyi kaydederken ya da sonra kaydında "Favori"ye dokun.' },
  asla: { art: 'mood:light', title: 'Listen tertemiz', text: 'Bir daha içmem dediğin kahveler burada durur. Şimdilik hiç yok, ne güzel!' },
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
      <header className="flex items-end justify-between gap-gutter-md pb-gutter-sm pt-[calc(var(--spacing-gutter-xl)+8px)]">
        <div className="flex min-w-0 flex-col gap-2">
          <span className="cap text-muted">
            {entries?.length ? <><span className="tabular-nums">{entries.length}</span> fincan · gün gün</> : 'Fincan fincan, gün gün'}
          </span>
          <h1 className="font-display text-[48px] leading-[0.95] tracking-[-0.01em] text-on-surface">Gün<em>lük</em></h1>
        </div>
        <ButtonLink to="/gunluk/yeni" variant="outline" size="sm" icon="add" className="mb-1 shrink-0">Ekle</ButtonLink>
      </header>

      <div className="flex flex-col gap-gutter-xl pb-section pt-gutter-md">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filtre">
          {FILTERS.map((f) => (
            <Chip key={f.value} size="sm" selected={filter === f.value} onClick={() => setFilter(f.value)}>{f.label}</Chip>
          ))}
        </div>

        {visible === undefined ? (
          <p className="text-[14px] text-muted" aria-busy="true">Yükleniyor…</p>
        ) : visible.length === 0 ? (
          <EmptyState filter={filter} />
        ) : (
          groups.map((g) => (
            <section key={g.key} className="flex flex-col" aria-label={g.heading}>
              <h2 className="cap border-b border-hairline pb-3 text-muted">{g.heading}</h2>
              <ul className="hairline-list flex flex-col lg:grid lg:grid-cols-2 lg:gap-x-10">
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
      className="group flex min-h-[84px] items-center gap-gutter-md py-gutter-md transition-colors duration-state-change">
      <EntryThumb entry={entry} className="h-14 w-14" />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <h3 className="flex items-center gap-2 font-display text-[22px] leading-[1.1] text-on-surface group-hover:text-accent-hi">
          <span className="truncate">{entry.name}</span>
          {entry.favorite && <Icon name="favorite" filled className="shrink-0 text-[15px] text-accent" label="Favori" />}
          {entry.neverAgain && <span className="cap shrink-0 text-error" aria-label="Bir daha asla">asla</span>}
        </h3>
        <p className="truncate text-[13px] text-muted">
          {placeLabel(entry)} · <span className="tabular-nums">{timeLabel(entry.createdAt)}</span>
        </p>
      </div>
      <Stars value={entry.rating} size="text-[13px]" />
    </Link>
  );
}

function EmptyState({ filter }: { filter: JournalFilter }) {
  const e = EMPTY[filter];
  return (
    <section className="flex flex-col items-center gap-gutter-md border-y border-hairline px-gutter-md py-section text-center">
      <KeyPhoto k={e.art} alt="" ratio="1/1" className="w-36 rounded-full border border-line" />
      <h2 className="mt-gutter-sm font-display text-[30px] leading-[1.05] text-on-surface">{e.title}</h2>
      <p className="max-w-[30ch] text-[14px] leading-[1.55] text-muted">{e.text}</p>
      {filter === 'hepsi'
        ? <ButtonLink to="/gunluk/yeni" className="mt-gutter-sm">İlk kaydını ekle</ButtonLink>
        : <ButtonLink to="/gunluk" variant="outline" className="mt-gutter-sm">Tüm kayıtlara bak</ButtonLink>}
    </section>
  );
}
