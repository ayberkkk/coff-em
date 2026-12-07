import { PHOTO_CREDITS } from '../../content/photos';
import { IMAGE_CREDITS, type ImageCredit, type ImageKey } from '../../content/images';
import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router';
import { useCaffeineLimit, useEntries } from '../../hooks/useEntries';
import { useBeans, useEquipment, usePantry } from '../../hooks/useBeans';
import { PantrySection } from '../kitchen/PantrySection';
import { accountName, useAccount } from '../../hooks/useAccount';
import { caffeineOnDay, localDateKey, monthStats } from '../../engine';
import { recipes, regions } from '../../content';
import type { Entry } from '../../content/types';
import { KeyPhoto } from '../../components/Photo';
import { useThemePref } from '../../lib/theme';
import { TasteSection } from './TasteSection';
import { StatsSection } from './StatsSection';
import { CaffeineSection } from './CaffeineSection';
import { PairSheet, type PairMode } from './PairSheet';
import { EquipmentSection, OWNED_EQUIPMENT } from './EquipmentSection';
import { BeansSection } from '../beans/BeansSection';
import { BadgesSection } from './BadgesSection';
import { AppearanceSection, THEME_OPTIONS } from './AppearanceSection';
import { Disclosure } from './Disclosure';
import { currentStreak, distinctCoffees, possessive, regionTally } from './format';
import { useNow } from './useNow';
import { AccountCard } from '../auth/AccountCard';
import { AuthIcon } from '../auth/AuthIcon';
import { ButtonLink } from '../../components/ui';
import './me.css';

const APP_VERSION = '0.1.0';

export function MeScreen() {
  const entries = useEntries();
  const { account } = useAccount();
  const { hash } = useLocation();
  const [themePref, setThemePref] = useThemePref();
  // Gün değişince (gece yarısı) istatistikler yenilensin; dakikada bir yeterli.
  const now = useNow(60_000);
  const dayKey = localDateKey(new Date(now));
  const today = useMemo(() => {
    const [y, m, d] = dayKey.split('-').map(Number);
    return new Date(y, m - 1, d, 12);
  }, [dayKey]);

  // /ben#cihazlar gibi bağlantılar: ilgili satır açık gelir; içerik yüklenince hedefe kaydır.
  const target = hash ? decodeURIComponent(hash.slice(1)) : '';
  const [pair, setPair] = useState<PairMode | null>(null);
  // /ben#cihazlar (giriş ekranındaki "Eşleştirme koduyla bağlan"): kod yazma sayfası açılır.
  useEffect(() => {
    if (target !== 'cihazlar') return;
    setPair(account ? 'give' : 'take');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target]);
  useEffect(() => {
    if (!target) return;
    const t = setTimeout(() => document.getElementById(target === 'cihazlar' ? 'hesap' : target)?.scrollIntoView({ block: 'start' }), 350);
    return () => clearTimeout(t);
  }, [target]);

  const name = account ? accountName(account) : '';

  const goToSettings = () => {
    const el = document.getElementById('hesap');
    if (!el) return;
    const reduce = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    document.getElementById('hesap-h')?.focus({ preventScroll: true });
  };
  const count = entries?.length ?? 0;

  return (
    <div className="me-screen flex flex-col gap-[30px] pt-gutter-xl pb-gutter-lg">
      <header className="flex items-start justify-between gap-gutter-md">
        <div className="flex min-w-0 flex-col gap-2">
          <span className="cap text-muted">
            Kahve defteri · No. <span className="tabular-nums">{count}</span>
          </span>
          <h1 className="font-display text-[48px] leading-[0.95] tracking-[-0.01em] text-on-surface text-balance break-words">
            {name ? <>{possessive(name)}<br /><em>damağı</em></> : <>Senin<br /><em>damağın</em></>}
          </h1>
        </div>
        <button type="button" aria-label={account ? `Hesap: ${name}` : 'Hesap ve ayarlar'} title="Hesap" onClick={goToSettings}
          className={account
            ? 'auth-avatar acct-avatar press !h-11 !w-11 shrink-0 !text-[20px]'
            : 'press inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line text-on-surface hover:border-muted'}>
          {account ? name.slice(0, 1).toLocaleUpperCase('tr') : <AuthIcon name="person" className="text-[22px]" />}
        </button>
      </header>

      {entries === undefined ? (
        <div className="flex flex-col gap-gutter-lg" aria-busy="true" aria-label="Yükleniyor">
          <div className="h-[86px] animate-pulse border-y border-hairline" />
          <div className="h-40 animate-pulse rounded-[24px] bg-raised" />
          <div className="h-[292px] animate-pulse rounded-[24px] bg-raised" />
        </div>
      ) : (
        <>
          <HeadlineStats entries={entries} today={today} />
        </>
      )}

      {/* Telefonda tek akış (contents); geniş ekranda iki sütun */}
      <div className="contents lg:grid lg:grid-cols-2 lg:items-start lg:gap-12">
      <div className="contents lg:flex lg:flex-col lg:gap-section">
      {entries !== undefined && (
        <>
          <TasteSection entries={entries} />
          <RegionTiles entries={entries} />
          <BadgesSection entries={entries} />
        </>
      )}
      </div>
      <div className="contents lg:flex lg:flex-col lg:gap-section">
      {entries !== undefined && <Notebook entries={entries} today={today} />}

      <section id="hesap" aria-labelledby="hesap-h" className="flex scroll-mt-6 flex-col gap-gutter-sm">
        <h2 id="hesap-h" tabIndex={-1} className="cap text-muted outline-none">Hesap</h2>
        <AccountCard onPair={(m) => setPair(m)} />
        {account?.isAdmin && (
          <ButtonLink to="/yonetim" variant="outline" arrow>
            Yönetim: üyeleri gör
          </ButtonLink>
        )}
      </section>

      <section id="ayarlar" aria-labelledby="ayarlar-h" className="flex scroll-mt-6 flex-col gap-gutter-sm">
        <h2 id="ayarlar-h" tabIndex={-1} className="cap text-muted outline-none">Ayarlar</h2>
        <div className="hairline-list flex flex-col border-y border-hairline">
          <Disclosure label="Görünüm" labelId="gorunum-h" value={THEME_OPTIONS.find((o) => o.value === themePref)?.label}>
            <AppearanceSection pref={themePref} onChange={setThemePref} labelId="gorunum-h" />
          </Disclosure>
          <Disclosure label="Hakkında" value={`v${APP_VERSION}`}>
            <About />
          </Disclosure>
        </div>
      </section>
      </div>
      </div>

      <PairSheet open={pair !== null} initial={pair ?? 'give'} onClose={() => setPair(null)} />
    </div>
  );
}

/** Fincan · farklı kahve · gün seri — iki ince çizgi arasında büyük serif rakamlar. */
function HeadlineStats({ entries, today }: { entries: Entry[]; today: Date }) {
  const streak = useMemo(() => currentStreak(entries, today), [entries, today]);
  const distinct = useMemo(() => distinctCoffees(entries), [entries]);
  return (
    <dl className="grid grid-cols-3 border-y border-hairline">
      <div className="flex flex-col-reverse gap-1 py-gutter-md">
        <dt className="text-[12px] text-muted">fincan</dt>
        <dd className="font-display text-[36px] leading-none tabular-nums text-on-surface">{entries.length}</dd>
      </div>
      <div className="flex flex-col-reverse gap-1 border-l border-hairline py-gutter-md pl-gutter-md">
        <dt className="text-[12px] text-muted">farklı kahve</dt>
        <dd className="font-display text-[36px] leading-none tabular-nums text-on-surface">{distinct}</dd>
      </div>
      <div className="flex flex-col-reverse gap-1 border-l border-hairline py-gutter-md pl-gutter-md">
        <dt className="text-[12px] text-muted">seri</dt>
        <dd className="font-display text-[36px] leading-none tabular-nums text-on-surface">
          {streak}<span className="text-[18px] text-accent"> gün</span>
        </dd>
      </div>
    </dl>
  );
}

const MAP_LINK = '/rehber?tab=bolgeler';

/** Kahve haritası: en çok içilen bölge büyük foto kart, ikincisi küçük, yanında "4 / 6 bölge". */
function RegionTiles({ entries }: { entries: Entry[] }) {
  const tally = useMemo(() => regionTally(entries).filter((r) => regions.some((g) => g.id === r.id)), [entries]);
  const nameOf = (id: string) => regions.find((r) => r.id === id)?.name ?? id;
  const [top, second] = tally;

  if (!top) {
    return (
      <section aria-label="Kahve haritan">
        <Link to={MAP_LINK} className="photo-fade-bottom relative block h-[180px] overflow-hidden rounded-[24px] text-ivory">
          <TilePhoto k="misc:map-cup" />
          <span className="over-abs inset-x-4 bottom-4 flex flex-col gap-1">
            <span className="cap text-accent">Kahve haritan</span>
            <span className="serif text-[26px] leading-[1.1]">Henüz <em className="text-accent">yolculuk</em> başlamadı</span>
            <span className="text-[12px] text-text-2">0 / {regions.length} bölge · Kahve eklerken bölgesini seç →</span>
          </span>
        </Link>
      </section>
    );
  }

  return (
    <section aria-label="Kahve haritan" className="grid grid-cols-2 grid-rows-[140px_140px] gap-3">
      <Link to={MAP_LINK} className="photo-fade-bottom relative row-span-2 overflow-hidden rounded-[24px] text-ivory">
        <TilePhoto k={`region:${top.id}` as ImageKey} />
        <span className="over-abs inset-x-[14px] bottom-[14px] flex flex-col gap-0.5">
          <span className="cap text-accent">En sevdiğin</span>
          <span className="serif text-[26px] leading-[1.1]">{nameOf(top.id)}</span>
          <span className="text-[12px] tabular-nums text-text-2">{top.count} fincan</span>
        </span>
      </Link>
      {second && (
        <Link to={MAP_LINK} className="photo-fade-bottom relative overflow-hidden rounded-[24px] text-ivory">
          <TilePhoto k={`region:${second.id}` as ImageKey} />
          <span className="over-abs bottom-[10px] left-3 right-3 flex flex-col">
            <span className="serif text-[20px] leading-[1.1]">{nameOf(second.id)}</span>
            <span className="text-[11px] tabular-nums text-text-2">{second.count} fincan</span>
          </span>
        </Link>
      )}
      <Link to={MAP_LINK} aria-label={`Harita: ${tally.length} / ${regions.length} bölge`}
        className={`press flex flex-col justify-between rounded-[24px] border border-hairline p-[14px] text-on-surface hover:border-line ${second ? '' : 'row-span-2'}`}>
        <span className="cap text-muted">Harita</span>
        <span className="font-display text-[30px] leading-none tabular-nums">
          {tally.length} <span className="text-[16px] text-muted">/ {regions.length} bölge</span>
        </span>
      </Link>
    </section>
  );
}

function TilePhoto({ k }: { k: ImageKey }) {
  return (
    <span className="absolute inset-0" aria-hidden="true">
      <KeyPhoto k={k} alt="" ratio="none" sizes="(max-width: 448px) 50vw, 220px" className="h-full w-full" />
    </span>
  );
}

/** Defter: ekipman, kahveler, takvim, kafein — ince çizgili, açılır satırlar. */
function Notebook({ entries, today }: { entries: Entry[]; today: Date }) {
  const owned = useEquipment();
  const beans = useBeans();
  const limit = useCaffeineLimit();
  const month = useMemo(() => monthStats(entries, today, recipes), [entries, today]);
  const caffeine = Math.round(caffeineOnDay(entries, today));
  const pantry = usePantry();
  const activeBeans = beans?.filter((b) => !b.finished).length;

  return (
    <section aria-labelledby="defter-h" className="flex flex-col gap-gutter-sm">
      <h2 id="defter-h" className="cap text-muted">Defter</h2>
      <div className="hairline-list flex flex-col border-y border-hairline">
        <Disclosure label="Ekipmanlarım" labelId="me-equipment" value={owned ? `${owned.length} / ${OWNED_EQUIPMENT.length}` : undefined}>
          <EquipmentSection labelId="me-equipment" />
        </Disclosure>
        <Disclosure id="mutfak" label="Mutfağım" value={pantry ? `${pantry.length} malzeme` : 'Sorulmadı'}>
          <PantrySection />
        </Disclosure>
        <Disclosure label="Kahvelerim" value={activeBeans}>
          <div className="me-beans">
            <BeansSection />
          </div>
        </Disclosure>
        <Disclosure label="Kahve takvimi" value={`${month.count} bu ay`}>
          <StatsSection entries={entries} today={today} />
        </Disclosure>
        <Disclosure label="Bugünkü kafein" value={`${caffeine} / ${limit} mg`}>
          <CaffeineSection entries={entries} today={today} />
        </Disclosure>
      </div>
    </section>
  );
}

function About() {
  return (
    <div className="flex flex-col gap-gutter-sm text-[14px] leading-[21px] text-text-2">
      <p>
        <span className="serif text-[20px] text-on-surface">Coff'em</span>{' '}
        <span className="tabular-nums text-muted">v{APP_VERSION}</span> · by wutify
      </p>
      <p>Veriler cihazında ve hesabında; hesap açmak isteğe bağlı.</p>
      <details className="group/credits">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between text-on-surface [&::-webkit-details-marker]:hidden">
          Fotoğraflar
          <span aria-hidden="true" className="text-muted transition-transform duration-state-change group-open/credits:rotate-90">→</span>
        </summary>
        <div className="flex flex-col gap-gutter-md pt-1">
          {photoCreditGroups().map(([source, list]) => (
            <section key={source} className="flex flex-col gap-1">
              <h3 className="cap text-muted">{source}</h3>
              <ul className="flex flex-col gap-1">
                {list.map((c) => (
                  <li key={c.url}>
                    <a href={c.url} target="_blank" rel="noopener noreferrer" className="underline decoration-line underline-offset-2 hover:text-on-surface">{c.title}</a> — {c.author}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </details>
    </div>
  );
}

type CreditRow = { title: string; author: string; url: string };
const SOURCES: ImageCredit['source'][] = ['Freepik', 'Pexels', 'Unsplash'];

/** Tarif (PHOTO_CREDITS) + diğer (IMAGE_CREDITS) atıfları, kaynağa göre gruplu, url'e göre tekil. */
function photoCreditGroups(): [ImageCredit['source'], CreditRow[]][] {
  const seen = new Set<string>();
  const groups = new Map<ImageCredit['source'], CreditRow[]>(SOURCES.map((s) => [s, []]));
  const add = (source: ImageCredit['source'], c: CreditRow) => {
    if (seen.has(c.url)) return;
    seen.add(c.url);
    (groups.get(source) ?? groups.set(source, []).get(source)!).push(c);
  };
  for (const c of PHOTO_CREDITS) add(c.source ?? 'Freepik', c);
  for (const c of IMAGE_CREDITS) add(c.source, c);
  return [...groups].filter(([, list]) => list.length > 0);
}
