import { useEffect, useState } from 'react';
import type { Entry } from '../../content/types';
import { setSetting } from '../../db/db';
import { caffeineOnDay, caffeineStatus, type CaffeineLevel } from '../../engine';
import { useCaffeineLimit } from '../../hooks/useEntries';
import { cx } from '../../components/ui';
import { Icon } from '../../components/Icon';

export const LIMIT_MIN = 100;
export const LIMIT_MAX = 600;
export const LIMIT_STEP = 25;

const BAR: Record<CaffeineLevel, string> = { ok: 'bg-accent', near: 'bg-accent-hi', over: 'bg-error' };
const MSG: Record<CaffeineLevel, string> = { ok: 'text-text-2', near: 'text-on-surface', over: 'text-error' };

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

  const pct = ((draft - LIMIT_MIN) / (LIMIT_MAX - LIMIT_MIN)) * 100;
  const stepBtn = 'press inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line text-on-surface hover:border-muted disabled:opacity-40';

  return (
    <div className="flex flex-col gap-gutter-lg">
      <div className="flex flex-col gap-gutter-sm">
        <div className="flex items-baseline justify-between">
          <span className="font-display text-[40px] leading-none tabular-nums text-on-surface">
            {Math.round(total)} <span className="text-[18px] text-muted">/ {draft} mg</span>
          </span>
          <span className="text-[13px] tabular-nums text-muted">%{status.pct}</span>
        </div>
        <div
          className="h-[2px] overflow-visible rounded-full bg-hairline"
          role="meter"
          aria-label="Günlük kafein sınırına göre"
          aria-valuemin={0}
          aria-valuemax={draft}
          aria-valuenow={Math.min(Math.round(total), draft)}
          aria-valuetext={`${Math.round(total)} / ${draft} mg`}
        >
          <div className={cx('-mt-px h-1 rounded-full transition-[width] duration-surface-enter', BAR[status.level])} style={{ width: `${Math.min(100, status.pct)}%` }} />
        </div>
        <p className={cx('text-[14px] leading-[21px]', MSG[status.level])} aria-live="polite">
          {status.message}
        </p>
      </div>

      <div className="flex flex-col gap-gutter-sm border-t border-hairline pt-gutter-md">
        <div className="flex items-center justify-between gap-gutter-sm">
          <div>
            <h3 className="text-[15px] text-on-surface" id="limit-h">
              Günlük kafein sınırı
            </h3>
            <p className="text-[13px] text-muted">Aşınca nazikçe uyarırım</p>
          </div>
          <span className="font-display text-[24px] leading-none tabular-nums text-on-surface">
            {draft} <span className="text-[14px] text-muted">mg</span>
          </span>
        </div>

        <div className="flex items-center gap-gutter-sm">
          <button type="button" onClick={() => commit(draft - LIMIT_STEP)} disabled={draft <= LIMIT_MIN} aria-label={`Sınırı ${LIMIT_STEP} mg azalt`} className={stepBtn}>
            <Icon name="remove" className="text-xl" />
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
            style={{ ['--range-pct' as string]: `${pct}%` }}
            className="h-11 min-w-0 flex-1"
          />
          <button type="button" onClick={() => commit(draft + LIMIT_STEP)} disabled={draft >= LIMIT_MAX} aria-label={`Sınırı ${LIMIT_STEP} mg artır`} className={stepBtn}>
            <Icon name="add" className="text-xl" />
          </button>
        </div>
        <p className="text-[12px] leading-[18px] text-muted">
          Sağlıklı yetişkinler için genel öneri günde 400 mg'a kadar. Hamilelikte 200 mg civarı önerilir.
        </p>
      </div>
    </div>
  );
}
