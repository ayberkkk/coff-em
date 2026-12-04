import { useMemo } from 'react';
import type { Entry } from '../../content/types';
import { recipes } from '../../content';
import { localDateKey, monthStats } from '../../engine';
import { cx } from '../../components/ui';
import { buildHeatGrid, formatOneDecimal, METHOD_LABELS, MONTHS_TR, WEEKDAY_INITIALS_TR, WEEKDAYS_TR } from './format';

const LEVEL_BG = ['bg-surface-container', 'bg-secondary/35', 'bg-secondary/65', 'bg-secondary', 'bg-primary'] as const;
const LEVEL_LABEL = ['Hiç', '1 kahve', '2 kahve', '3 kahve', '4+ kahve'];

function Tile({ value, label, mono = true }: { value: string; label: string; mono?: boolean }) {
  return (
    <div className="flex min-w-0 flex-col gap-gutter-xs slab rounded-lg bg-surface-container-lowest p-gutter-md">
      <span className={cx('truncate text-primary', mono ? 'font-mono text-title-lg tabular-nums' : 'font-title text-title-md')}>{value}</span>
      <span className="font-label text-label-sm text-on-surface-variant">{label}</span>
    </div>
  );
}

export function StatsSection({ entries, today }: { entries: Entry[]; today: Date }) {
  const stats = useMemo(() => monthStats(entries, today, recipes), [entries, today]);
  const grid = useMemo(() => buildHeatGrid(entries, today, 12), [entries, today]);
  const todayKey = localDateKey(today);

  return (
    <section aria-labelledby="stats-h" className="flex flex-col gap-gutter-sm">
      <h2 id="stats-h" className="sr-only">
        İstatistikler
      </h2>
      <div className="grid grid-cols-3 gap-gutter-sm">
        <Tile value={String(stats.count)} label={`${MONTHS_TR[today.getMonth()]} ayında`} />
        <Tile value={stats.topMethod ? METHOD_LABELS[stats.topMethod] : '—'} label="En çok" mono={false} />
        <Tile value={stats.avgRating != null ? `${formatOneDecimal(stats.avgRating)}★` : '—'} label="Ort. puan" />
      </div>

      <div className="flex flex-col gap-gutter-sm slab rounded-lg bg-surface-container-lowest p-gutter-md">
        <div className="flex items-baseline justify-between gap-gutter-sm">
          <h3 className="font-title text-title-md text-primary">12 haftalık kahve takvimi</h3>
          <span className="font-mono text-mono-sm tabular-nums text-on-surface-variant">{grid.total} kahve</span>
        </div>

        <div
          role="group"
          aria-label="Son 12 haftada gün gün içtiğin kahveler"
          className="grid gap-[3px]"
          style={{ gridTemplateColumns: `auto repeat(${grid.columns.length}, minmax(0, 1fr))` }}
        >
          <span aria-hidden="true" />
          {grid.monthLabels.map((m, w) => (
            <span key={`m${w}`} aria-hidden="true" className="overflow-visible whitespace-nowrap font-label text-[10px] leading-4 text-on-surface-variant">
              {m ?? ''}
            </span>
          ))}
          {WEEKDAY_INITIALS_TR.map((d, row) => (
            <Row key={row} row={row} initial={d} columns={grid.columns} todayKey={todayKey} />
          ))}
        </div>

        <div className="flex items-center justify-end gap-gutter-xs font-label text-label-sm text-on-surface-variant">
          <span>Az</span>
          {LEVEL_BG.map((bg, i) => (
            <span key={bg} className={cx('h-3 w-3 rounded-[3px]', bg)} title={LEVEL_LABEL[i]} aria-hidden="true" />
          ))}
          <span>Çok</span>
        </div>
      </div>
    </section>
  );
}

function Row({ row, initial, columns, todayKey }: { row: number; initial: string; columns: ReturnType<typeof buildHeatGrid>['columns']; todayKey: string }) {
  return (
    <>
      <span className="pr-gutter-xs text-center font-label text-[10px] leading-none text-on-surface-variant self-center" title={WEEKDAYS_TR[row]} aria-hidden="true">
        {initial}
      </span>
      {columns.map((col, w) => {
        const c = col[row];
        if (!c) return <span key={w} className="aspect-square" aria-hidden="true" />;
        return (
          <span
            key={w}
            role="img"
            title={c.title}
            aria-label={c.title}
            className={cx('aspect-square rounded-[4px]', LEVEL_BG[c.level], c.date === todayKey && 'ring-2 ring-secondary ring-offset-1 ring-offset-surface-container-lowest')}
          />
        );
      })}
    </>
  );
}
