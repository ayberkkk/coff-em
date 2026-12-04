import { useEffect, useMemo, useRef, useState } from 'react';
import type { Entry } from '../../content/types';
import { recipes } from '../../content';
import { computeBadges, type Badge, type BadgeId } from '../../engine/badges';
import { BadgeArt } from '../../art/BadgeArt';
import { Button, Card, cx } from '../../components/ui';

const dateFmt = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });

/** Rozetler: madalya ızgarası + dokununca açılan küçük alt sayfa. */
export function BadgesSection({ entries, now }: { entries: Entry[]; now?: Date }) {
  const badges = useMemo(() => computeBadges(entries, recipes, now ?? new Date()), [entries, now]);
  const unlockedCount = badges.filter((b) => b.unlocked).length;
  const [openId, setOpenId] = useState<BadgeId | null>(null);
  const open = badges.find((b) => b.id === openId) ?? null;

  return (
    <Card as="section" className="flex flex-col gap-gutter-md">
      <div className="flex items-baseline justify-between gap-gutter-sm">
        <h2 id="badges-h" className="font-display text-[24px] font-semibold italic leading-7 text-primary">
          Rozetler
        </h2>
        <span className="font-mono text-mono-sm tabular-nums text-on-surface-variant">
          {unlockedCount}/{badges.length} açıldı
        </span>
      </div>

      <ul aria-labelledby="badges-h" className="grid grid-cols-4 gap-x-gutter-xs gap-y-gutter-md">
        {badges.map((b) => (
          <li key={b.id}>
            <button
              type="button"
              onClick={() => setOpenId(b.id)}
              aria-haspopup="dialog"
              aria-label={`${b.title}: ${b.unlocked ? 'açıldı' : `kilitli, ${b.progress.current}/${b.progress.target}`}`}
              className="flex w-full flex-col items-center gap-gutter-xs rounded-lg p-gutter-xs transition duration-state-change hover:bg-surface-container-low focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-secondary"
            >
              <BadgeArt badge={b} size={64} />
              <span
                className={cx(
                  'line-clamp-2 text-center font-label text-label-sm leading-tight',
                  b.unlocked ? 'text-primary' : 'text-on-surface-variant',
                )}
              >
                {b.title}
              </span>
            </button>
          </li>
        ))}
      </ul>

      <BadgeSheet badge={open} onClose={() => setOpenId(null)} />
    </Card>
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
      className="mx-auto mt-auto mb-0 w-full max-w-md rounded-t-xl border border-b-0 border-sticker-line bg-surface-container-lowest p-0 text-on-surface backdrop:bg-black/60 open:animate-surface-enter"
    >
      {badge && (
        <div className="flex flex-col items-center gap-gutter-md px-page-margin pt-gutter-sm pb-gutter-xl text-center">
          <span aria-hidden="true" className="h-1 w-10 rounded-full bg-surface-container-high" />
          <BadgeArt badge={badge} size={112} />
          <div className="flex flex-col gap-gutter-xs">
            <h3 id="badge-sheet-title" className="font-headline text-headline-md text-primary">
              {badge.title}
            </h3>
            <p className="font-body text-body-md text-on-surface-variant">{badge.description}</p>
          </div>

          {badge.unlocked ? (
            <p className="rounded-full bg-secondary-container px-gutter-md py-gutter-xs font-label text-label-lg text-on-secondary-container">
              {badge.unlockedAt ? `${dateFmt.format(badge.unlockedAt)} tarihinde açıldı` : 'Açıldı'}
            </p>
          ) : (
            <div className="flex w-full flex-col gap-gutter-xs">
              <div className="flex items-baseline justify-between font-label text-label-sm text-on-surface-variant">
                <span>İlerleme</span>
                <span className="font-mono text-mono-sm tabular-nums text-primary">
                  {badge.progress.current}/{badge.progress.target}
                </span>
              </div>
              <div
                role="progressbar"
                aria-label={`${badge.title} ilerlemesi`}
                aria-valuemin={0}
                aria-valuemax={badge.progress.target}
                aria-valuenow={badge.progress.current}
                className="h-2 w-full overflow-hidden rounded-full bg-surface-container-high"
              >
                <div className="h-full rounded-full bg-secondary" style={{ width: `${pct}%` }} />
              </div>
              <p className="font-body text-body-md text-on-surface-variant">
                {badge.progress.current === 0
                  ? 'Henüz başlamadın, ilk adım seni bekliyor.'
                  : left <= Math.ceil(badge.progress.target / 3)
                    ? `Son ${left} adım, neredeyse oldu!`
                    : `Hedefe ${left} adım var, devam!`}
              </p>
            </div>
          )}

          <Button variant="tonal" block onClick={onClose}>
            Tamam
          </Button>
        </div>
      )}
    </dialog>
  );
}
