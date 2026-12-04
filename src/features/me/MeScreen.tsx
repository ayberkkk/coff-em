import { PHOTO_CREDITS } from '../../content/photos';
import { IMAGE_CREDITS, type ImageCredit } from '../../content/images';
import { useMemo } from 'react';
import { useEntries } from '../../hooks/useEntries';
import { localDateKey } from '../../engine';
import { Card } from '../../components/ui';
import { TasteSection } from './TasteSection';
import { StatsSection } from './StatsSection';
import { CaffeineSection } from './CaffeineSection';
import { SyncSection } from './SyncSection';
import { EquipmentSection } from './EquipmentSection';
import { BeansSection } from '../beans/BeansSection';
import { BadgesSection } from './BadgesSection';
import { AppearanceSection } from './AppearanceSection';
import { useNow } from './useNow';
import { AccountCard } from '../auth/AccountCard';

const APP_VERSION = '0.1.0';

export function MeScreen() {
  const entries = useEntries();
  // Gün değişince (gece yarısı) istatistikler yenilensin; dakikada bir yeterli.
  const now = useNow(60_000);
  const dayKey = localDateKey(new Date(now));
  const today = useMemo(() => {
    const [y, m, d] = dayKey.split('-').map(Number);
    return new Date(y, m - 1, d, 12);
  }, [dayKey]);

  return (
    <div className="flex flex-col">
      <header className="flex items-center justify-between gap-gutter-sm pt-gutter-lg pb-gutter-sm">
        <div className="flex items-baseline gap-gutter-xs">
          <span className="font-display text-[26px] font-bold italic text-primary">Coff'em</span>
          <span className="kicker">by wutify</span>
        </div>
        <span className="kicker">Cihazda saklanır</span>
      </header>

      <div className="flex flex-col gap-gutter-lg py-gutter-md pb-section">
        <div className="flex flex-col gap-gutter-xs">
          <span className="kicker">Senin sayfan</span>
          <h1 className="zine-title">Ben &amp; <em>zevkim</em></h1>
        </div>

        <AccountCard />

        {entries === undefined ? (
          <div className="flex flex-col gap-gutter-lg" aria-busy="true" aria-label="Yükleniyor">
            <div className="h-48 animate-pulse rounded-xl bg-surface-container" />
            <div className="h-24 animate-pulse rounded-lg bg-surface-container" />
          </div>
        ) : (
          <>
            <TasteSection entries={entries} />
            <EquipmentSection />
            <BeansSection />
            <StatsSection entries={entries} today={today} />
            <BadgesSection entries={entries} />
            <CaffeineSection entries={entries} today={today} />
          </>
        )}

        <AppearanceSection />

        <div id="cihazlar" className="scroll-mt-4">
          <SyncSection />
        </div>

        <Card as="section" className="flex flex-col gap-gutter-xs">
          <h2 className="font-display text-[24px] font-semibold italic leading-7 text-primary">Hakkında</h2>
          <p className="font-body text-body-md text-on-surface">
            <span className="font-display ">Coff'em</span>{' '}
            <span className="font-mono text-mono-sm tabular-nums text-on-surface-variant">v{APP_VERSION}</span> · by wutify
          </p>
          <p className="font-body text-body-md text-on-surface-variant">Veriler cihazında ve hesabında; hesap açmak isteğe bağlı.</p>
          <details className="font-body text-body-md text-on-surface-variant">
            <summary className="cursor-pointer py-2 text-on-surface">Fotoğraflar</summary>
            <div className="flex flex-col gap-gutter-sm pt-1">
              {photoCreditGroups().map(([source, list]) => (
                <section key={source} className="flex flex-col gap-1">
                  <h3 className="font-label text-label-sm font-bold text-primary">{source}</h3>
                  <ul className="flex flex-col gap-1">
                    {list.map((c) => (
                      <li key={c.url}>
                        <a href={c.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">{c.title}</a> — {c.author}
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          </details>
        </Card>
      </div>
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
