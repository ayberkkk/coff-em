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
          <span className="font-display text-headline-md font-bold text-primary">Coff'em</span>
          <span className="kicker">by wutify</span>
        </div>
        <span className="kicker">Cihazda saklanır</span>
      </header>

      <div className="flex flex-col gap-gutter-lg py-gutter-md pb-section">
        <div className="flex flex-col gap-gutter-xs">
          <span className="kicker">Senin sayfan</span>
          <h1 className="zine-title">Ben &amp; zevkim</h1>
        </div>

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

        <SyncSection />

        <Card as="section" className="flex flex-col gap-gutter-xs">
          <h2 className="font-display text-[22px] font-normal leading-7 text-primary">Hakkında</h2>
          <p className="font-body text-body-md text-on-surface">
            <span className="font-display ">Coff'em</span>{' '}
            <span className="font-mono text-mono-sm tabular-nums text-on-surface-variant">v{APP_VERSION}</span> · by wutify
          </p>
          <p className="font-body text-body-md text-on-surface-variant">Veriler cihazında ve sana özel anonim hesabında; giriş yok.</p>
        </Card>
      </div>
    </div>
  );
}
