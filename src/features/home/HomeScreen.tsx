import { Link } from 'react-router';
import { KeyPhoto, Photo, drinkPhoto } from '../../components/Photo';
import type { ImageKey } from '../../content/images';
import { getRecipe, recipes, regions, type Entry } from '../../content';
import { RecipeHero } from '../guide/RecipeArt';
import { useEquipment, type OwnedEquipment } from '../../hooks/useBeans';
import { caffeineOnDay, caffeineStatus } from '../../engine';
import { useCaffeineLimit, useEntries } from '../../hooks/useEntries';
import { Icon } from '../../components/Icon';
import { ButtonLink, cx } from '../../components/ui';
import { Shelf } from '../../components/Shelf';
import { barWidth, caffeineChip, greetingFor } from './greeting';
import { useEntryPhoto } from './useEntryPhoto';

const QUICK_LINKS: { to: string; label: string; scene: ImageKey }[] = [
  { to: '/rehber/tarif/v60', label: 'V60', scene: 'equipment:v60' },
  { to: '/rehber/tarif/turk-kahvesi', label: 'Cezve', scene: 'equipment:cezve' },
  { to: '/rehber/tarif/french-press', label: 'French Press', scene: 'equipment:frenchpress' },
];

const EQUIPMENT_SHORT: Record<OwnedEquipment, string> = {
  cezve: 'Cezve',
  v60: 'V60',
  frenchpress: 'French Press',
  moka: 'Moka Pot',
  aeropress: 'Aeropress',
  espresso: 'Espresso',
};

/** Ekipmanlarım kayıtlıysa her biri için ilk tarif (en çok 3); yoksa sabit üçlü. */
function quickLinksFor(owned: OwnedEquipment[] | undefined) {
  if (!owned?.length) return QUICK_LINKS;
  const links = owned.flatMap((eq) => {
    const r = recipes.find((x) => x.equipment === eq);
    return r ? [{ to: `/rehber/tarif/${r.id}`, label: EQUIPMENT_SHORT[eq], scene: `equipment:${eq}` as ImageKey }] : [];
  });
  return links.length ? links.slice(0, 3) : QUICK_LINKS;
}

export function HomeScreen() {
  const quickLinks = quickLinksFor(useEquipment());
  const entries = useEntries();
  const limit = useCaffeineLimit();
  const now = new Date();
  const greeting = greetingFor(now);
  const todayMg = Math.round(caffeineOnDay(entries ?? [], now));
  const status = caffeineStatus(todayMg, limit);
  const chip = caffeineChip(status.level);
  const latest = entries?.[0];


  const words = greeting.title.split(' ');
  const lastWord = words.pop();

  return (
    <div className="flex flex-col gap-gutter-xl pb-gutter-lg">
      <header className="flex items-center justify-between gap-gutter-sm pt-gutter-lg">
        <div className="flex items-baseline gap-gutter-xs">
          <span className="font-display text-[26px] font-bold italic tracking-tight text-primary">Coff&apos;em</span>
          <span className="kicker">by wutify</span>
        </div>
        <Link
          to="/ben"
          aria-label={`Bugün ${todayMg} mg kafein aldın. Kafein takibine git`}
          className="press inline-flex min-h-11 rotate-2 items-center gap-gutter-xs rounded-full border-2 border-sticker-line bg-surface-container-lowest px-gutter-md py-gutter-xs shadow-[3px_3px_0_var(--color-hard-shadow)]"
        >
          <Icon name="bolt" filled className="text-lg text-crema" />
          <span className="font-mono text-mono-sm font-bold tabular-nums text-primary">{todayMg} mg</span>
        </Link>
      </header>

      <section className="flex flex-col gap-gutter-sm">
        <span className="kicker">Bugünün sayısı · No. {now.getDate()}</span>
        <h1 className="zine-title">
          {words.join(' ')} <em>{lastWord}</em>
        </h1>
        <p className="max-w-[30ch] text-body-lg text-on-surface-variant">{greeting.subtitle}</p>
      </section>

      <Link to="/oner"
        className="group relative flex -rotate-2 items-center gap-gutter-md rounded-xl border-[3px] border-ink bg-crema p-gutter-md pr-gutter-sm text-ink shadow-[6px_6px_0_var(--color-terracotta)] transition duration-state-change hover:rotate-0 active:translate-x-1 active:translate-y-1 active:shadow-[2px_2px_0_var(--color-terracotta)]">
        <div className="flex min-w-0 flex-1 flex-col gap-gutter-sm">
          <span className="font-mono text-[11.5px] font-bold uppercase tracking-[0.16em] text-[#6b2a10]">4 soru · 30 saniye</span>
          <h2 className="font-display text-[34px] font-bold italic leading-[0.95] tracking-tight">Kararsız mısın?</h2>
          <p className="text-body-md font-medium">Ruh haline, vaktine ve elindeki ekipmana göre bir fincan seçeyim.</p>
          <span className="inline-flex min-h-12 w-fit items-center gap-gutter-sm rounded-full border-[2.5px] border-ink bg-ink px-gutter-lg font-label text-label-lg font-bold text-crema">
            Ne içsek? <Icon name="arrow_forward" className="text-xl transition-transform group-hover:translate-x-1" />
          </span>
        </div>
        <KeyPhoto k="mood:enjoy" alt="" ratio="1/1" priority
          className="w-[118px] shrink-0 rotate-6 rounded-full border-[3px] border-ink shadow-[3px_3px_0_var(--color-ink)]" />
      </Link>

      <section aria-label="Bugünkü kafein" className="slab flex flex-col gap-gutter-sm rounded-lg bg-surface-container-lowest p-gutter-md">
        <div className="flex items-center justify-between gap-gutter-sm">
          <span className="flex flex-col">
            <span className="kicker">Bugünkü kafein</span>
            <span className="font-mono text-[28px] font-bold leading-9 text-primary tabular-nums">
              {todayMg} <span className="text-mono-sm font-medium text-on-surface-variant">/ {limit} mg</span>
            </span>
          </span>
          <span className={cx('rotate-2 rounded-full border-2 border-current px-gutter-sm py-gutter-xs font-label text-label-sm font-bold', chip.chipClass)}>{chip.label}</span>
        </div>
        <div
          role="progressbar"
          aria-label="Günlük kafein sınırı"
          aria-valuemin={0}
          aria-valuemax={limit}
          aria-valuenow={todayMg}
          className="h-3 w-full overflow-hidden rounded-full border-2 border-outline bg-surface-container-high"
        >
          <div className={cx('h-full rounded-full transition-[width] duration-surface-enter ease-surface-enter', chip.barClass)} style={{ width: `${barWidth(status.pct)}%` }} />
        </div>
        <p className="text-body-md text-on-surface-variant">{status.message}</p>
      </section>

      <section className="flex flex-col gap-gutter-sm">
        <div className="flex items-end justify-between">
          <h2 className="font-display text-[26px] font-semibold italic leading-8 text-primary">Son <span className="text-hl">kaydın</span></h2>
          {latest && (
            <Link to="/gunluk" className="kicker inline-flex min-h-11 items-center underline underline-offset-4">
              Tümünü gör
            </Link>
          )}
        </div>
        {entries === undefined ? (
          <div aria-hidden="true" className="h-[98px] animate-pulse rounded-lg bg-surface-container" />
        ) : latest ? (
          <LatestEntryCard entry={latest} />
        ) : (
          <EmptyJournal />
        )}
      </section>

      <section className="flex flex-col gap-gutter-xs">
        <div className="flex items-end justify-between">
          <h2 className="font-display text-[26px] font-semibold italic leading-8 text-primary">Hızlı <span className="text-hl">demle</span></h2>
          <Link to="/rehber" className="kicker inline-flex min-h-11 items-center underline underline-offset-4">
            Rehber →
          </Link>
        </div>
        <Shelf label="Hızlı demle" className="-mx-gutter-xs">
          {quickLinks.map((l, i) => {
            const r = getRecipe(l.to.split('/').pop() ?? '');
            return (
              <li key={l.to} className="w-[150px]">
                <Link to={l.to} className="group flex flex-col gap-gutter-sm pt-1">
                  {r ? (
                    <RecipeHero recipe={r} className={cx('frame aspect-[4/5] w-full', i % 2 ? 'tilt-r' : 'tilt-l')} />
                  ) : (
                    <KeyPhoto k={l.scene} alt="" ratio="4/5" className={cx('frame w-full rounded-lg', i % 2 ? 'tilt-r' : 'tilt-l')} />
                  )}
                  <span className="font-display text-[19px] font-semibold italic leading-6 text-primary group-hover:text-hl">{l.label}</span>
                  {r && <span className="spec-line -mt-1">{r.totalMinutes} dk · {r.name}</span>}
                </Link>
              </li>
            );
          })}
        </Shelf>
      </section>
    </div>
  );
}

function entrySubtitle(e: Entry): string {
  const place = e.place.kind === 'home' ? 'Evde' : e.place.name || 'Kafede';
  const region = e.regionId ? regions.find((r) => r.id === e.regionId)?.name : undefined;
  const origin = region ?? e.bean;
  return origin ? `${place} · ${origin}` : place;
}

function LatestEntryCard({ entry }: { entry: Entry }) {
  const photo = useEntryPhoto(entry.photoId);
  return (
    <Link
      to={`/gunluk/${entry.id}`}
      className="slab press flex items-center gap-gutter-md rounded-lg bg-surface-container-lowest p-gutter-sm pr-gutter-md hover:border-outline"
    >
      <Photo src={photo ?? drinkPhoto(entry.drinkId)} alt="" ratio="4/5"
        className="w-16 shrink-0 -rotate-2 rounded-md border-2 border-sticker-line" />
      <div className="flex min-w-0 flex-1 flex-col gap-gutter-xs">
        <h3 className="truncate font-display text-[20px] font-semibold italic leading-6 text-primary">{entry.name}</h3>
        <p className="truncate text-body-md text-on-surface-variant">{entrySubtitle(entry)}</p>
      </div>
      <div className="flex items-center gap-1 text-primary" aria-label={`${entry.rating} / 5 yıldız`}>
        <Icon name="star" filled className="text-base text-star" />
        <span className="font-mono text-mono-sm font-bold tabular-nums text-primary">{entry.rating.toFixed(1).replace('.', ',')}</span>
      </div>
    </Link>
  );
}

function EmptyJournal() {
  return (
    <div className="flex flex-col items-center gap-gutter-sm rounded-lg border-2 border-dashed border-outline px-gutter-md py-gutter-lg text-center">
      <KeyPhoto k="spot:empty-journal" alt="" ratio="1/1"
        className="w-40 -rotate-3 rounded-full border-[2.5px] border-sticker-line shadow-[4px_4px_0_var(--color-crema)]" />
      <p className="mt-gutter-sm font-display text-headline-md font-semibold italic text-primary">Günlüğün henüz boş</p>
      <p className="text-body-md text-on-surface-variant">İlk fincanını birlikte seçelim; içince puanlarsın, zevkini öğrenirim.</p>
      <ButtonLink to="/oner" variant="tonal" className="mt-gutter-xs">
        Bana bir kahve öner
      </ButtonLink>
    </div>
  );
}
