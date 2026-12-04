import { useEffect, useState } from 'react';
import type { Entry } from '../../content/types';
import { setSetting } from '../../db/db';
import { caffeineOnDay, caffeineStatus, type CaffeineLevel } from '../../engine';
import { useCaffeineLimit } from '../../hooks/useEntries';
import { Card, cx } from '../../components/ui';
import { Icon } from '../../components/Icon';

export const LIMIT_MIN = 100;
export const LIMIT_MAX = 600;
export const LIMIT_STEP = 25;

const BAR: Record<CaffeineLevel, string> = { ok: 'bg-tertiary', near: 'bg-secondary', over: 'bg-error' };
const MSG: Record<CaffeineLevel, string> = { ok: 'text-on-surface-variant', near: 'text-primary', over: 'text-error' };

const clampLimit = (v: number) => Math.min(LIMIT_MAX, Math.max(LIMIT_MIN, Math.round(v / LIMIT_STEP) * LIMIT_STEP));

export function CaffeineSection({ entries, today }: { entries: Entry[]; today: Date }) {
  const limit = useCaffeineLimit();
  // Kaydırırken akıcı olsun diye yerel kopya; Dexie'den gelen değişince eşitlenir.
  const [draft, setDraft] = useState(limit);
  useEffect(() => setDraft(limit), [limit]);

  const total = caffeineOnDay(entries, today);
  const status = caffeineStatus(total, draft);

  const commit = (v: number) => {
    const next = clampLimit(v);
    setDraft(next);
    if (next !== limit) void setSetting('caffeineLimitMg', next);
  };

  return (
    <Card as="section" className="flex flex-col gap-gutter-md">
      <h2 className="font-display text-[24px] font-semibold italic leading-7 text-primary">Bugünkü kafein</h2>

      <div className="flex flex-col gap-gutter-xs">
        <div className="flex items-baseline justify-between">
          <span className="font-mono text-mono-lg tabular-nums text-primary">
            {Math.round(total)} <span className="text-mono-sm text-on-surface-variant">/ {draft} mg</span>
          </span>
          <span className="font-mono text-mono-sm tabular-nums text-on-surface-variant">%{status.pct}</span>
        </div>
        <div
          className="h-3 overflow-hidden rounded-full bg-surface-container"
          role="meter"
          aria-label="Günlük kafein sınırına göre"
          aria-valuemin={0}
          aria-valuemax={draft}
          aria-valuenow={Math.min(Math.round(total), draft)}
          aria-valuetext={`${Math.round(total)} / ${draft} mg`}
        >
          <div className={cx('h-full rounded-full transition-[width] duration-surface-enter', BAR[status.level])} style={{ width: `${Math.min(100, status.pct)}%` }} />
        </div>
        <p className={cx('font-body text-body-md', MSG[status.level])} aria-live="polite">
          {status.message}
        </p>
      </div>

      <hr className="border-outline-variant" />

      <div className="flex items-center justify-between gap-gutter-sm">
        <div>
          <h3 className="font-title text-title-md text-primary" id="limit-h">
            Günlük kafein sınırı
          </h3>
          <p className="font-body text-body-md text-on-surface-variant">Aşınca nazikçe uyarırım</p>
        </div>
        <span className="rounded-full bg-surface-container-high px-gutter-md py-gutter-xs font-mono text-mono-sm tabular-nums text-primary">
          {draft} mg
        </span>
      </div>

      <div className="flex items-center gap-gutter-sm">
        <button
          type="button"
          onClick={() => commit(draft - LIMIT_STEP)}
          disabled={draft <= LIMIT_MIN}
          aria-label={`Sınırı ${LIMIT_STEP} mg azalt`}
          className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 border-outline text-primary transition duration-state-change hover:bg-surface-container disabled:opacity-40"
        >
          <Icon name="remove" className="text-2xl" />
        </button>
        <input
          type="range"
          min={LIMIT_MIN}
          max={LIMIT_MAX}
          step={LIMIT_STEP}
          value={draft}
          aria-labelledby="limit-h"
          aria-valuetext={`${draft} mg`}
          onChange={(e) => setDraft(Number(e.target.value))}
          onPointerUp={(e) => commit(Number(e.currentTarget.value))}
          onKeyUp={(e) => commit(Number(e.currentTarget.value))}
          onBlur={(e) => commit(Number(e.currentTarget.value))}
          className="h-12 min-w-0 flex-1 cursor-pointer accent-secondary"
        />
        <button
          type="button"
          onClick={() => commit(draft + LIMIT_STEP)}
          disabled={draft >= LIMIT_MAX}
          aria-label={`Sınırı ${LIMIT_STEP} mg artır`}
          className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 border-outline text-primary transition duration-state-change hover:bg-surface-container disabled:opacity-40"
        >
          <Icon name="add" className="text-2xl" />
        </button>
      </div>
      <p className="font-label text-label-sm text-on-surface-variant">
        Sağlıklı yetişkinler için genel öneri günde 400 mg'a kadar. Hamilelikte 200 mg civarı önerilir.
      </p>
    </Card>
  );
}
