import { Fragment, useMemo, useState } from 'react';
import { Link, Navigate } from 'react-router';
import { KeyPhoto, Photo, drinkPhoto, recipeHeroPhoto } from '../../components/Photo';
import type { ImageKey } from '../../content/images';
import type { Entry, Mood } from '../../content/types';
import { drinks, getRecipe, recipes } from '../../content';
import { useEquipment, usePantry, type OwnedEquipment } from '../../hooks/useBeans';
import { KITCHEN_LATER_KEY, shouldAskKitchen } from '../kitchen/kitchen';
import { useAccount, accountName } from '../../hooks/useAccount';
import { caffeineOnDay, caffeineStatus, rankSuggestions, type Suggestion } from '../../engine';
import { useCaffeineLimit, useEntries } from '../../hooks/useEntries';
import { Icon } from '../../components/Icon';
import { ButtonLink, IconButton, SectionHeader } from '../../components/ui';
import { Shelf } from '../../components/Shelf';
import { EQUIPMENT_STORAGE_KEY } from '../suggest/labels';
import { parseEquipmentList } from '../suggest/query';
import { brewLink, durationLabel, equipmentLabel, logLink } from '../suggest/links';
import { clock, dayLabel, matchPct, todayInput, todaysEntries } from './today';
import { useEntryPhoto } from './useEntryPhoto';
import './home.css';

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

const MOOD_TILES: { mood: Mood; title: string; hint: string }[] = [
  { mood: 'wake', title: 'Uyan', hint: 'Sert ve kısa' },
  { mood: 'enjoy', title: 'Keyif', hint: 'Yavaş, yudum yudum' },
  { mood: 'light', title: 'Ferah', hint: 'Hafif, yormaz' },
  { mood: 'sweet', title: 'Tatlı', hint: 'Yumuşak, kremsi' },
];

/** Önerilerde dolaşılacak en fazla aday ("başka öneri"). */
const MAX_PICKS = 5;

function lastPickedEquipment() {
  try {
    const v = typeof window === 'undefined' ? null : window.localStorage.getItem(EQUIPMENT_STORAGE_KEY);
    return v == null ? null : parseEquipmentList(v);
  } catch {
    return null;
  }
}

function kitchenLater() {
  try {
    return window.sessionStorage.getItem(KITCHEN_LATER_KEY);
  } catch {
    return '1';
  }
}

export function HomeScreen() {
  const owned = useEquipment();
  const pantry = usePantry();
  const quickLinks = quickLinksFor(owned);
  const entries = useEntries();
  const limit = useCaffeineLimit();
  const now = new Date();
  const todayMg = Math.round(caffeineOnDay(entries ?? [], now));
  const status = caffeineStatus(todayMg, limit);
  const today = entries ? todaysEntries(entries, now) : [];

  // Günün önerisi: soru sormadan, saate ve ekipmana göre. Ekipman ve günlük yüklenince hesaplanır.
  const hourKey = now.getHours();
  const picks = useMemo<Suggestion[] | undefined>(() => {
    if (!entries || owned === undefined || pantry === undefined) return undefined;
    const t = new Date();
    const ranked = rankSuggestions(todayInput(t, owned, lastPickedEquipment(), pantry), { drinks, recipes, entries, now: t });
    const strict = ranked.filter((s) => !s.relaxed);
    return (strict.length >= 2 ? strict : ranked).slice(0, MAX_PICKS);
  }, [entries, owned, pantry, hourKey]); // hourKey: saat değişince yeniden hesapla
  const [shift, setShift] = useState(0);
  const pick = picks?.length ? picks[shift % picks.length] : picks === undefined ? undefined : null;

  // Mutfak hiç sorulmadıysa (hesap şart değil) önce onu soralım: öneriler buna göre.
  if (shouldAskKitchen(pantry, kitchenLater())) return <Navigate to="/mutfak" replace state={{ from: '/' }} />;

  return (
    <div className="flex flex-col pb-gutter-lg">
      <div className="home-top">
      <TodayHero pick={pick} now={now} />

      <div className="home-body home-side flex flex-col gap-9 pt-1.5">
        {/* Yalnızca geniş ekranda: kartın üstünde sorulu öneriye geçiş */}
        <Link to="/oner" className="home-side-ask group hidden flex-col gap-2 lg:flex">
          <span className="cap text-accent">Canın başka bir şey mi çekiyor?</span>
          <span className="font-display text-[34px] leading-[1.02] text-on-surface">Altı soruda <em>sana göre</em> bir fincan.</span>
          <span className="text-[14px] text-text-2 group-hover:text-on-surface">Sorularla öneri al →</span>
        </Link>
        <div className="flex items-center gap-[10px]">
          {pick ? (
            <ButtonLink to={brewLink(pick) ?? logLink(pick)} iconRight="arrow_forward" className="home-cta flex-1">
              {pick.recipe ? 'Demlemeye başla' : 'İçtim, kaydet'}
            </ButtonLink>
          ) : (
            <ButtonLink to="/oner" iconRight="arrow_forward" className="home-cta flex-1">
              Bana bir kahve öner
            </ButtonLink>
          )}
          <IconButton icon="sync" label="Başka öneri" variant="outline" size="lg"
            disabled={!picks || picks.length < 2} onClick={() => setShift((s) => s + 1)} className="disabled:opacity-40" />
        </div>

        <section aria-label="Bugünkü ritüelin" className="flex flex-col gap-gutter-md">
          <SectionHeader
            title="Ritüelin"
            right={
              <>
                Bugün <span className="font-display text-[18px] text-on-surface tabular-nums">{today.length}</span> fincan · <span className="tabular-nums">{todayMg} mg</span>
              </>
            }
          />
          {entries === undefined ? (
            <div aria-hidden="true" className="h-[86px] animate-pulse rounded-full bg-raised" />
          ) : (
            <RitualRow today={today} />
          )}
          {status.level !== 'ok' && <p className="text-[13px] leading-5 text-accent">{status.message}</p>}
        </section>
      </div>
      </div>

      <div className="home-body home-rest flex flex-col gap-9 pt-9">

        <section aria-label="Ruh haline göre" className="flex flex-col gap-gutter-md">
          <SectionHeader title="Ruh haline göre" right={<Link to="/oner" className="inline-flex min-h-11 items-center text-accent hover:text-accent-hi">Tümü</Link>} />
          <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {MOOD_TILES.map((m) => (
              <li key={m.mood}>
                <Link to={`/oner?mood=${m.mood}`} aria-label={`${m.title}: ${m.hint}. Sorularla öneri al`}
                  className="press photo-fade-bottom block h-[170px] overflow-hidden rounded-[22px]">
                  <KeyPhoto k={`mood:${m.mood}`} alt="" ratio="none" className="!absolute inset-0 h-full w-full" />
                  <span className="over-abs bottom-3 left-[14px] right-3 flex flex-col">
                    <span className="font-display text-[22px] leading-7 text-on-surface">{m.title}</span>
                    <span className="text-[11px] leading-4 text-text-2">{m.hint}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section aria-label="Hızlı demle" className="flex flex-col gap-gutter-md">
          <SectionHeader title="Hızlı demle" right={<Link to="/rehber" className="inline-flex min-h-11 items-center text-accent hover:text-accent-hi">Rehber</Link>} />
          <Shelf label="Hızlı demle" className="-mx-gutter-xs">
            {quickLinks.map((l) => {
              const r = getRecipe(l.to.split('/').pop() ?? '');
              return (
                <li key={l.to} className="w-[150px]">
                  <Link to={l.to} className="group flex flex-col gap-2 pt-1">
                    {r ? (
                      <Photo src={recipeHeroPhoto(r.id)} alt="" ratio="4/5" label={r.name} className="w-full rounded-[20px]" />
                    ) : (
                      <KeyPhoto k={l.scene} alt="" ratio="4/5" className="w-full rounded-[20px]" />
                    )}
                    <span className="font-display text-[20px] leading-6 text-on-surface group-hover:text-accent">{l.label}</span>
                    {r && <span className="-mt-1 text-[12px] leading-4 text-muted tabular-nums">{r.totalMinutes} dk · {r.name}</span>}
                  </Link>
                </li>
              );
            })}
          </Shelf>
        </section>
      </div>
    </div>
  );
}

/** Tam genişlik foto başlık: günün önerisi, wordmark ve profil. */
function TodayHero({ pick, now }: { pick: Suggestion | null | undefined; now: Date }) {
  const { account } = useAccount();
  const initial = account ? accountName(account).charAt(0).toLocaleUpperCase('tr') : '';
  const src = pick ? drinkPhoto(pick.drink.id) ?? (pick.recipe ? recipeHeroPhoto(pick.recipe.id) : undefined) : undefined;

  return (
    <section aria-label="Bugünün önerisi" aria-busy={pick === undefined || undefined} className="home-hero photo-fade">
      {pick ? (
        <Photo key={pick.drink.id} src={src} alt={pick.drink.name} ratio="none" priority className="home-hero-photo !absolute inset-0 h-full w-full" />
      ) : (
        <KeyPhoto k="mood:enjoy" alt="" ratio="none" priority className="home-hero-photo !absolute inset-0 h-full w-full" />
      )}

      <header className="over-abs home-hero-top left-page-margin right-page-margin flex items-center justify-between">
        <span className="font-display text-[26px] leading-none tracking-[0.01em] text-on-surface lg:invisible">Coff&apos;em</span>
        <Link to="/ben" aria-label="Profil"
          className="press flex h-11 w-11 items-center justify-center overflow-hidden rounded-full border border-on-surface/35 bg-ground/30 text-on-surface backdrop-blur-md">
          {initial ? <span className="font-display text-[20px] leading-none">{initial}</span> : <Icon name="person" className="text-[22px]" />}
        </Link>
      </header>

      <div className="over-abs bottom-7 left-page-margin right-page-margin flex flex-col gap-[14px]">
        <span className="cap text-accent">{dayLabel(now)} · senin için</span>
        <h1 aria-live="polite" className="home-hero-title font-display text-on-surface">
          {pick ? (
            <>Bir <em>{pick.drink.name}</em><br />zamanı.</>
          ) : (
            <>Bugün ne<br /><em>içsek?</em></>
          )}
        </h1>
        {pick && (
          <div className="flex flex-wrap items-center gap-3 text-[13px] text-text-2">
            <span>{durationLabel(pick)}</span>
            <span aria-hidden="true" className="h-3 w-px bg-on-surface/25" />
            <span>{pick.recipe ? equipmentLabel(pick.recipe.equipment) : 'Kafede'}</span>
            <span aria-hidden="true" className="h-3 w-px bg-on-surface/25" />
            <span className="text-on-surface tabular-nums">%{matchPct(pick.score)} uyum</span>
          </div>
        )}
        {pick === null && <p className="max-w-[30ch] text-[14px] leading-5 text-text-2">Dört kısa soruyla sana uygun fincanı bulalım.</p>}
      </div>
    </section>
  );
}

/** Bugünün fincanları: çizgi üstünde yuvarlak fotoğraflar + saat; sonda kesik çizgili "ekle". */
function RitualRow({ today }: { today: Entry[] }) {
  const shown = today.slice(-3);
  const add = (
    <Link to="/gunluk/yeni" aria-label="Fincan ekle" className="press flex shrink-0 flex-col items-center gap-2 text-accent">
      <span className="flex h-[60px] w-[60px] items-center justify-center rounded-full border border-dashed border-accent">
        <Icon name="add" className="text-[22px]" />
      </span>
      <span className="text-[11px] leading-4">Ekle</span>
    </Link>
  );
  if (shown.length === 0) {
    return (
      <div className="flex items-center gap-[14px]">
        {add}
        <p className="pb-6 text-[14px] leading-5 text-muted">Bugün henüz fincan yok. İlk yudumu kaydet.</p>
      </div>
    );
  }
  return (
    <ol className="flex items-start gap-[14px]" aria-label="Bugünün fincanları">
      {shown.map((e, i) => (
        <Fragment key={e.id}>
          {i > 0 && <li aria-hidden="true" className="ritual-line mt-[30px] h-px flex-1" />}
          <li className="shrink-0"><RitualCup entry={e} /></li>
        </Fragment>
      ))}
      <li aria-hidden="true" className="mt-[30px] h-px flex-1 border-t border-dashed border-line" />
      <li className="shrink-0">{add}</li>
    </ol>
  );
}

function RitualCup({ entry }: { entry: Entry }) {
  const photo = useEntryPhoto(entry.photoId);
  const time = clock(entry.createdAt);
  return (
    <Link to={`/gunluk/${entry.id}`} aria-label={`${entry.name}, ${time}`} className="press flex flex-col items-center gap-2">
      <Photo src={photo ?? drinkPhoto(entry.drinkId)} alt="" ratio="1/1" className="h-[60px] w-[60px] rounded-full border border-line" />
      <span className="text-[11px] leading-4 text-muted tabular-nums">{time}</span>
    </Link>
  );
}
