import { useEffect, useMemo, useRef, useState } from 'react';
import type { Entry } from '../../content/types';
import { recipes } from '../../content';
import { computeBadges, type Badge, type BadgeId } from '../../engine/badges';
import { BadgeArt } from '../../art/BadgeArt';
import { Button, cx, SectionHeader } from '../../components/ui';

const dateFmt = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });

/** Rozetler: madalya ızgarası + dokununca açılan küçük alt sayfa. */
export function BadgesSection({ entries, now }: { entries: Entry[]; now?: Date }) {
  const badges = useMemo(() => computeBadges(entries, recipes, now ?? new Date()), [entries, now]);
  const unlockedCount = badges.filter((b) => b.unlocked).length;
  const [openId, setOpenId] = useState<BadgeId | null>(null);
  const open = badges.find((b) => b.id === openId) ?? null;

  return (
    <section aria-labelledby="badges-h" className="flex flex-col gap-gutter-md">
      <SectionHeader
        title={<span id="badges-h">Rozetler</span>}
        right={<span className="tabular-nums">{unlockedCount} / {badges.length} açıldı</span>}
      />

      <ul aria-labelledby="badges-h" className="grid grid-cols-4 gap-x-gutter-xs gap-y-gutter-md">
        {badges.map((b) => (
          <li key={b.id}>
            <button
              type="button"
              onClick={() => setOpenId(b.id)}
              aria-haspopup="dialog"
              aria-label={`${b.title}: ${b.unlocked ? 'açıldı' : `kilitli, ${b.progress.current}/${b.progress.target}`}`}
              className="press flex w-full flex-col items-center gap-2 rounded-[18px] p-gutter-xs hover:bg-raised"
            >
              <BadgeArt badge={b} size={56} />
              <span
                className={cx(
                  'line-clamp-2 text-center text-[12px] leading-tight',
                  b.unlocked ? 'text-on-surface' : 'text-muted',
                )}
              >
                {b.title}
              </span>
            </button>
          </li>
        ))}
      </ul>

      <BadgeSheet badge={open} onClose={() => setOpenId(null)} />
    </section>
  );
}

function BadgeSheet({ badge, onClose }: { badge: Badge | null; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (badge && !d.open) d.showModal();
    if (!badge && d.open) d.close();
  }, [badge]);

  const pct = badge ? Math.round((badge.progress.current / badge.progress.target) * 100) : 0;
  const left = badge ? badge.progress.target - badge.progress.current : 0;

  return (
    <dialog
      ref={ref}
      aria-labelledby="badge-sheet-title"
      onClose={onClose}
      onClick={(e) => {
        // Arka plana (dialog'un kendisine) dokununca kapan.
        if (e.target === e.currentTarget) onClose();
      }}
      className="mx-auto mt-auto mb-0 w-full max-w-md rounded-t-[28px] border border-b-0 border-hairline bg-raised p-0 text-on-surface backdrop:bg-black/60 open:animate-surface-enter"
    >
      {badge && (
        <div className="flex flex-col items-center gap-gutter-lg px-page-margin pt-gutter-sm pb-[calc(32px+env(safe-area-inset-bottom))] text-center">
          <span aria-hidden="true" className="h-1 w-10 rounded-full bg-line" />
          <BadgeArt badge={badge} size={112} />
          <div className="flex flex-col gap-2">
            <span className="cap text-muted">Rozet</span>
            <h3 id="badge-sheet-title" className="font-display text-[34px] leading-[1.05] text-on-surface">
              {badge.title}
            </h3>
            <p className="text-[14px] leading-[21px] text-text-2">{badge.description}</p>
          </div>

          {badge.unlocked ? (
            <p className="rounded-full border border-accent bg-accent-soft px-gutter-md py-2 text-[14px] text-on-surface">
              {badge.unlockedAt ? `${dateFmt.format(badge.unlockedAt)} tarihinde açıldı` : 'Açıldı'}
            </p>
          ) : (
            <div className="flex w-full flex-col gap-gutter-xs">
              <div className="flex items-baseline justify-between">
                <span className="cap text-muted">İlerleme</span>
                <span className="font-display text-[24px] leading-none tabular-nums text-on-surface">
                  {badge.progress.current}/{badge.progress.target}
                </span>
              </div>
              <div
                role="progressbar"
                aria-label={`${badge.title} ilerlemesi`}
                aria-valuemin={0}
                aria-valuemax={badge.progress.target}
                aria-valuenow={badge.progress.current}
                className="h-[2px] w-full rounded-full bg-hairline"
              >
                <div className="-mt-px h-1 rounded-full bg-accent" style={{ width: `${pct}%` }} />
              </div>
              <p className="text-[14px] leading-[21px] text-text-2">
                {badge.progress.current === 0
                  ? 'Henüz başlamadın, ilk adım seni bekliyor.'
                  : left <= Math.ceil(badge.progress.target / 3)
                    ? `Son ${left} adım, neredeyse oldu!`
                    : `Hedefe ${left} adım var, devam!`}
              </p>
            </div>
          )}

          <Button variant="outline" block onClick={onClose}>
            Tamam
          </Button>
        </div>
      )}
    </dialog>
  );
}
