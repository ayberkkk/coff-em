import { Link } from 'react-router';
import { SpotArt } from '../../art/SpotArt';
import { SceneArt, type SceneId } from '../../art/SceneArt';
import { DrinkArt } from '../../art/DrinkArt';
import { getRecipe, recipes, regions, type Entry } from '../../content';
import { RecipeHero } from '../guide/RecipeArt';
import { useEquipment, type OwnedEquipment } from '../../hooks/useBeans';
import { caffeineOnDay, caffeineStatus } from '../../engine';
import { useCaffeineLimit, useEntries } from '../../hooks/useEntries';
import { Icon } from '../../components/Icon';
import { ButtonLink, cx } from '../../components/ui';
import { barWidth, caffeineChip, greetingFor } from './greeting';
import { useEntryPhoto } from './useEntryPhoto';

const QUICK_LINKS: { to: string; label: string; scene: SceneId }[] = [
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
    return r ? [{ to: `/rehber/tarif/${r.id}`, label: EQUIPMENT_SHORT[eq], scene: `equipment:${eq}` as SceneId }] : [];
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


  return (
    <div className="flex flex-col gap-gutter-lg pb-gutter-lg">
      <header className="flex items-center justify-between gap-gutter-sm pt-gutter-lg">
        <div className="flex items-baseline gap-gutter-xs">
          <span className="font-display text-[22px] font-medium tracking-tight text-primary">Coff&apos;em</span>
          <span className="kicker">Ev kahvecisi</span>
        </div>
        <Link
          to="/ben"
          aria-label={`Bugün ${todayMg} mg kafein aldın. Kafein takibine git`}
          className="inline-flex min-h-11 items-center gap-gutter-xs rounded-full border border-outline-variant px-gutter-md py-gutter-xs hover:border-primary"
        >
          <Icon name="bolt" className="text-lg text-primary" />
          <span className="font-mono text-mono-sm font-semibold tabular-nums text-primary">{todayMg} mg</span>
        </Link>
      </header>

      <section className="flex flex-col gap-gutter-sm">
        <span className="spec-line">{now.toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' })}</span>
        <h1 className="zine-title">{greeting.title}</h1>
        <p className="max-w-[30ch] text-body-lg text-on-surface-variant">{greeting.subtitle}</p>
      </section>

      <Link to="/oner" className="group flex items-stretch gap-gutter-md border-y border-primary py-gutter-md">
        <div className="flex min-w-0 flex-1 flex-col justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <span className="kicker">Barista soruyor · 4 soru</span>
            <h2 className="font-display text-[30px] leading-[1.08] tracking-tight text-primary">Bugün ne içsek?</h2>
            <p className="text-body-md text-on-surface-variant">Ruh haline, vaktine ve elindeki ekipmana göre bir fincan önereyim.</p>
          </div>
          <span className="inline-flex min-h-12 w-fit items-center gap-gutter-sm rounded-full bg-action px-gutter-lg font-label text-label-lg font-semibold text-on-action group-hover:opacity-90">
            Başla <Icon name="arrow_forward" className="text-xl" />
          </span>
        </div>
        <span aria-hidden="true" className="art-plate flex w-[112px] shrink-0 items-center justify-center rounded-sm">
          <SceneArt id="mood:enjoy" size={84} />
        </span>
      </Link>

      <section aria-label="Bugünkü kafein" className="flex flex-col gap-gutter-sm">
        <div className="flex items-center justify-between gap-gutter-sm">
          <span className="flex flex-col">
            <span className="kicker">Bugünkü kafein</span>
            <span className="font-mono text-[26px] font-medium leading-8 text-primary tabular-nums">
              {todayMg} <span className="text-mono-sm font-medium text-on-surface-variant">/ {limit} mg</span>
            </span>
          </span>
          <span className={cx('rounded-full px-gutter-sm py-gutter-xs font-label text-label-sm font-bold', chip.chipClass)}>{chip.label}</span>
        </div>
        <div
          role="progressbar"
          aria-label="Günlük kafein sınırı"
          aria-valuemin={0}
          aria-valuemax={limit}
          aria-valuenow={todayMg}
          className="h-1 w-full overflow-hidden rounded-full bg-outline-variant"
        >
          <div className={cx('h-full rounded-full transition-[width] duration-surface-enter ease-surface-enter', chip.barClass)} style={{ width: `${barWidth(status.pct)}%` }} />
        </div>
        <p className="text-body-md text-on-surface-variant">{status.message}</p>
      </section>

      <section className="flex flex-col gap-gutter-sm">
        <div className="flex items-end justify-between">
          <h2 className="font-display text-headline-md text-primary">Son kaydın</h2>
          {latest && (
            <Link to="/gunluk" className="kicker inline-flex min-h-11 items-center text-primary underline underline-offset-4">
              Tümünü gör
            </Link>
          )}
        </div>
        {entries === undefined ? (
          <div aria-hidden="true" className="h-[98px] animate-pulse rounded-xl bg-surface-container" />
        ) : latest ? (
          <LatestEntryCard entry={latest} />
        ) : (
          <EmptyJournal />
        )}
      </section>

      <section className="flex flex-col gap-gutter-sm">
        <div className="flex items-end justify-between">
          <h2 className="font-display text-headline-md text-primary">Hızlı demle</h2>
          <Link to="/rehber" className="kicker inline-flex min-h-11 items-center text-primary underline underline-offset-4">
            Rehber →
          </Link>
        </div>
        <ul className="grid grid-cols-3 gap-gutter-sm">
          {quickLinks.map((l) => {
            const r = getRecipe(l.to.split('/').pop() ?? '');
            return (
              <li key={l.to}>
                <Link to={l.to} className="group flex flex-col gap-gutter-xs">
                  {r ? (
                    <RecipeHero recipe={r} badges={false} className="aspect-[4/5] w-full group-hover:opacity-90" />
                  ) : (
                    <span className="art-plate flex aspect-[4/5] items-center justify-center rounded-sm"><SceneArt id={l.scene} size={64} /></span>
                  )}
                  <span className="font-label text-label-lg font-semibold text-primary">{l.label}</span>
                  {r && <span className="spec-line -mt-1">{r.totalMinutes} dk</span>}
                </Link>
              </li>
            );
          })}
        </ul>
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
      className="flex items-center gap-gutter-md border-y border-outline-variant py-gutter-md hover:bg-surface-container-low"
    >
      {photo ? (
        <img src={photo} alt="" className="h-20 w-16 shrink-0 rounded-sm object-cover" />
      ) : (
        <span aria-hidden="true" className="art-plate flex h-20 w-16 shrink-0 items-center justify-center rounded-sm">
          <DrinkArt id={entry.drinkId ?? ''} size={52} />
        </span>
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-gutter-xs">
        <h3 className="truncate font-display text-[19px] leading-6 text-primary">{entry.name}</h3>
        <p className="truncate text-body-md text-on-surface-variant">{entrySubtitle(entry)}</p>
      </div>
      <div className="flex items-center gap-1 text-primary" aria-label={`${entry.rating} / 5 yıldız`}>
        <Icon name="star" filled className="text-base text-star" />
        <span className="font-mono text-mono-sm tabular-nums text-primary">{entry.rating.toFixed(1).replace('.', ',')}</span>
      </div>
    </Link>
  );
}

function EmptyJournal() {
  return (
    <div className="flex flex-col items-center gap-gutter-sm border-y border-outline-variant py-gutter-lg text-center">
      <span className="art-plate flex items-center justify-center rounded-full p-gutter-sm">
        <SpotArt name="empty-journal" className="w-40" />
      </span>
      <p className="mt-gutter-sm font-display text-headline-md text-primary">Günlüğün henüz boş</p>
      <p className="text-body-md text-on-surface-variant">İlk fincanını birlikte seçelim; içince puanlarsın, zevkini öğrenirim.</p>
      <ButtonLink to="/oner" variant="tonal" className="mt-gutter-xs">
        Bana bir kahve öner
      </ButtonLink>
    </div>
  );
}
