// "Başka bir kahve seç": tüm tarifler, ekipmana göre gruplu; şu anki işaretli. Seçince o tarife geçer
// (geçmişi değiştirerek — geri tuşu eski tarifin demleme ekranına dönmez).
import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router';
import { recipes } from '../../content';
import type { Recipe } from '../../content/types';
import { Icon } from '../../components/Icon';
import { cx } from '../../components/ui';
import { RecipeHero } from './RecipeArt';
import { difficultyLabels, equipmentLabels, equipmentOrder, recipeLongWait } from './lib/recipeMeta';

const groups = equipmentOrder
  .map((eq) => ({ eq, list: recipes.filter((r) => r.equipment === eq) }))
  .filter((g) => g.list.length > 0);

export function recipeSpecLine(r: Recipe): string {
  const wait = recipeLongWait(r);
  return [equipmentLabels[r.equipment], wait ? `${r.totalMinutes} dk + ${wait}` : `${r.totalMinutes} dk`, difficultyLabels[r.difficulty]].join(' · ');
}

export function RecipeSwitcher({
  open,
  onClose,
  currentId,
  confirmMessage,
}: {
  open: boolean;
  onClose: () => void;
  currentId: string;
  /** Doluysa (ör. sayaç çalışıyor) geçmeden önce sorulur */
  confirmMessage?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const nav = useNavigate();

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      d.querySelector<HTMLElement>('[aria-current="true"]')?.scrollIntoView({ block: 'center' });
    } else if (!open && d.open) d.close();
  }, [open]);

  const pick = (id: string) => {
    if (id === currentId) return onClose();
    if (confirmMessage && !window.confirm(confirmMessage)) return;
    onClose();
    nav(`/rehber/tarif/${id}`, { replace: true });
  };

  return (
    <dialog ref={ref} onClose={onClose} aria-labelledby="switcher-h"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      className="m-0 mx-auto mt-auto h-[88dvh] max-h-[88dvh] w-full max-w-md rounded-t-lg border-t border-outline-variant bg-surface p-0 text-on-surface backdrop:bg-black/50">
      <div className="flex h-full flex-col">
        <header className="flex items-center gap-gutter-sm border-b border-outline-variant px-page-margin py-gutter-sm">
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="kicker">Tarifi değiştir</span>
            <h2 id="switcher-h" className="font-display text-headline-md text-primary">Başka bir kahve seç</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Kapat"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full text-primary hover:bg-surface-container-low">
            <Icon name="close" className="text-2xl" />
          </button>
        </header>
        <div className="flex-1 overflow-y-auto px-page-margin pb-[calc(24px+env(safe-area-inset-bottom))]">
          {groups.map((g) => (
            <section key={g.eq} aria-labelledby={`sw-${g.eq}`} className="pt-gutter-lg">
              <h3 id={`sw-${g.eq}`} className="kicker border-b border-primary pb-gutter-xs">{equipmentLabels[g.eq]}</h3>
              <ul>
                {g.list.map((r) => {
                  const current = r.id === currentId;
                  return (
                    <li key={r.id} className="border-b border-outline-variant">
                      <button type="button" onClick={() => pick(r.id)} aria-current={current ? 'true' : undefined}
                        className={cx('flex min-h-[64px] w-full items-center gap-gutter-md py-gutter-sm text-left transition duration-state-change',
                          current ? '' : 'hover:bg-surface-container-low')}>
                        <RecipeHero recipe={r} badges={false} className="h-14 w-11 shrink-0" />
                        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                          <span className="font-display text-[19px] leading-6 text-primary">{r.name}</span>
                          <span className="spec-line">{recipeSpecLine(r)}</span>
                        </span>
                        {current ? (
                          <span className="tag shrink-0">Şu an</span>
                        ) : (
                          <Icon name="chevron_right" className="shrink-0 text-xl text-on-surface-variant" />
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </dialog>
  );
}
