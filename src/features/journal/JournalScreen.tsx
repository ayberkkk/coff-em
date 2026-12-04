// Günlük listesi: /gunluk?f=hepsi|favoriler|asla
import { Link, useSearchParams } from 'react-router';
import { KeyPhoto } from '../../components/Photo';
import type { ImageKey } from '../../content/images';
import { ButtonLink, Chip } from '../../components/ui';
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
      <header className="flex items-center justify-between gap-gutter-sm pb-gutter-sm pt-gutter-lg">
        <div className="flex items-baseline gap-gutter-xs">
          <span className="font-display text-[26px] font-bold italic text-primary">Coff'em</span>
          <span className="kicker">by wutify</span>
        </div>
        <Link to="/gunluk/yeni"
          className="press inline-flex min-h-11 rotate-2 items-center gap-gutter-xs rounded-full border-[2.5px] border-action-line bg-action px-gutter-md text-on-action shadow-[3px_3px_0_var(--color-pop-shadow)]">
          <Icon name="add" className="text-xl" />
          <span className="font-label text-label-lg font-bold">Kayıt ekle</span>
        </Link>
      </header>

      <div className="flex flex-col gap-gutter-lg pb-section pt-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <span className="kicker">Fincan fincan, gün gün</span>
          <h1 className="zine-title">Kahve <em>günlüğü</em></h1>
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
        <h3 className="flex items-center gap-gutter-xs font-display text-[19px] font-semibold italic leading-6 text-primary">
          <span className="truncate">{entry.name}</span>
          {entry.favorite && <span className="tag shrink-0 -rotate-3 !border-ink !bg-berry !text-ink"><Icon name="favorite" filled className="text-sm" />favori</span>}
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
      <KeyPhoto k={e.art} alt="" ratio="1/1"
        className="w-40 -rotate-3 rounded-full border-[2.5px] border-sticker-line shadow-[4px_4px_0_var(--color-crema)]" />
      <h2 className="font-display text-headline-md font-semibold italic text-primary">{e.title}</h2>
      <p className="text-body-md text-on-surface-variant">{e.text}</p>
      {filter === 'hepsi'
        ? <ButtonLink to="/gunluk/yeni">İlk kaydını ekle</ButtonLink>
        : <ButtonLink to="/gunluk" variant="tonal">Tüm kayıtlara bak</ButtonLink>}
    </section>
  );
}
