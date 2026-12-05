import { useMemo } from 'react';
import type { Entry } from '../../content/types';
import { recipes } from '../../content';
import { localDateKey, monthStats } from '../../engine';
import { cx } from '../../components/ui';
import { buildHeatGrid, formatOneDecimal, METHOD_LABELS, MONTHS_TR, WEEKDAY_INITIALS_TR, WEEKDAYS_TR } from './format';

const LEVEL_BG = ['bg-hairline', 'bg-accent/25', 'bg-accent/50', 'bg-accent/80', 'bg-accent-hi'] as const;
const LEVEL_LABEL = ['Hiç', '1 kahve', '2 kahve', '3 kahve', '4+ kahve'];

function Stat({ value, label, first }: { value: string; label: string; first?: boolean }) {
  return (
    <div className={cx('flex min-w-0 flex-col gap-1 py-gutter-md', !first && 'border-l border-hairline pl-gutter-md')}>
      <span className="truncate font-display text-[26px] leading-none tabular-nums text-on-surface">{value}</span>
      <span className="text-[12px] text-muted">{label}</span>
    </div>
  );
}

/** Bu ayın özeti + 12 haftalık takvim (başlık dıştaki satırda). */
export function StatsSection({ entries, today }: { entries: Entry[]; today: Date }) {
  const stats = useMemo(() => monthStats(entries, today, recipes), [entries, today]);
  const grid = useMemo(() => buildHeatGrid(entries, today, 12), [entries, today]);
  const todayKey = localDateKey(today);

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="grid grid-cols-3 border-y border-hairline">
        <Stat first value={String(stats.count)} label={`${MONTHS_TR[today.getMonth()]} ayında`} />
        <Stat value={stats.topMethod ? METHOD_LABELS[stats.topMethod] : '—'} label="En çok" />
        <Stat value={stats.avgRating != null ? `${formatOneDecimal(stats.avgRating)}★` : '—'} label="Ort. puan" />
      </div>

      <div className="flex flex-col gap-gutter-sm">
        <div className="flex items-baseline justify-between gap-gutter-sm">
          <h3 className="cap text-muted">12 haftalık takvim</h3>
          <span className="text-[13px] tabular-nums text-muted">{grid.total} kahve</span>
        </div>

        <div
          role="group"
          aria-label="Son 12 haftada gün gün içtiğin kahveler"
          className="grid gap-[3px]"
          style={{ gridTemplateColumns: `auto repeat(${grid.columns.length}, minmax(0, 1fr))` }}
        >
          <span aria-hidden="true" />
          {grid.monthLabels.map((m, w) => (
            <span key={`m${w}`} aria-hidden="true" className="overflow-visible whitespace-nowrap text-[10px] leading-4 text-muted">
              {m ?? ''}
            </span>
          ))}
          {WEEKDAY_INITIALS_TR.map((d, row) => (
            <Row key={row} row={row} initial={d} columns={grid.columns} todayKey={todayKey} />
          ))}
        </div>

        <div className="flex items-center justify-end gap-1.5 text-[12px] text-muted">
          <span>Az</span>
          {LEVEL_BG.map((bg, i) => (
            <span key={bg} className={cx('h-2.5 w-2.5 rounded-[3px]', bg)} title={LEVEL_LABEL[i]} aria-hidden="true" />
          ))}
          <span>Çok</span>
        </div>
      </div>
    </div>
  );
}

function Row({ row, initial, columns, todayKey }: { row: number; initial: string; columns: ReturnType<typeof buildHeatGrid>['columns']; todayKey: string }) {
  return (
    <>
      <span className="self-center pr-gutter-xs text-center text-[10px] leading-none text-muted" title={WEEKDAYS_TR[row]} aria-hidden="true">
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
            className={cx('aspect-square rounded-[3px]', LEVEL_BG[c.level], c.date === todayKey && 'ring-1 ring-ivory ring-offset-1 ring-offset-ground')}
          />
        );
      })}
    </>
  );
}
