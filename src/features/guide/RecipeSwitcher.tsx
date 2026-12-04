// "Başka bir kahve seç": tüm tarifler, ekipmana göre gruplu; şu anki işaretli. Seçince o tarife geçer
// (geçmişi değiştirerek — geri tuşu eski tarifin demleme ekranına dönmez).
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { recipes } from '../../content';
import type { Recipe } from '../../content/types';
import { Icon } from '../../components/Icon';
import { cx } from '../../components/ui';
import { RecipeHero } from './RecipeArt';
import { Shelf } from '../../components/Shelf';
import { KeyPhoto } from '../../components/Photo';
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
  const listRef = useRef<HTMLDivElement>(null);
  const nav = useNavigate();
  const currentEq = recipes.find((r) => r.id === currentId)?.equipment;
  const [activeEq, setActiveEq] = useState(currentEq);

  /** Ekipman kartı: listeyi o gruba kaydır */
  const jump = (eq: string) => {
    setActiveEq(eq as typeof currentEq);
    const list = listRef.current;
    const sec = list?.querySelector<HTMLElement>(`#sw-sec-${eq}`);
    if (list && sec) list.scrollTo({ top: sec.offsetTop - 8, behavior: 'smooth' });
  };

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
      className="zine-paper m-0 mx-auto mt-auto h-[88dvh] max-h-[88dvh] w-full max-w-md rounded-t-xl border-[2.5px] border-b-0 border-sticker-line p-0 text-on-surface backdrop:bg-black/60">
      <div className="flex h-full flex-col">
        <header className="flex flex-col gap-gutter-xs border-b-2 border-outline-variant px-page-margin pt-gutter-md">
          <div className="flex items-center gap-gutter-sm">
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="kicker">Tarifi değiştir</span>
              <h2 id="switcher-h" className="font-display text-[28px] font-semibold italic leading-8 text-primary">Başka bir <span className="text-hl">kahve</span> seç</h2>
            </div>
            <button type="button" onClick={onClose} aria-label="Kapat"
              className="press inline-flex h-11 w-11 rotate-6 items-center justify-center rounded-full border-2 border-sticker-line bg-surface-container-lowest text-primary shadow-[2px_2px_0_var(--color-hard-shadow)]">
              <Icon name="close" className="text-2xl" />
            </button>
          </div>
          <Shelf label="Ekipmana atla" className="-mx-gutter-xs">
            {groups.map((g) => (
              <li key={g.eq}>
                <button type="button" onClick={() => jump(g.eq)} aria-current={activeEq === g.eq ? 'true' : undefined}
                  aria-label={`${equipmentLabels[g.eq]}: ${g.list.length} tarif`} className="shelf-card press !w-[96px] !py-gutter-sm">
                  <KeyPhoto k={`equipment:${g.eq}`} alt="" ratio="1/1" className="shelf-card-photo !h-12 !w-12" />
                  <span className="shelf-card-label !text-[15px]">{equipmentLabels[g.eq]}</span>
                  <span className="shelf-card-count tabular-nums">{g.list.length}</span>
                </button>
              </li>
            ))}
          </Shelf>
        </header>
        <div ref={listRef} className="relative flex-1 overflow-y-auto px-page-margin pb-[calc(24px+env(safe-area-inset-bottom))]">
          {groups.map((g) => (
            <section key={g.eq} id={`sw-sec-${g.eq}`} aria-labelledby={`sw-${g.eq}`} className="pt-gutter-lg">
              <h3 id={`sw-${g.eq}`} className="kicker flex items-center gap-gutter-sm pb-gutter-xs after:h-0.5 after:flex-1 after:rounded-full after:bg-outline-variant">{equipmentLabels[g.eq]}</h3>
              <ul className="flex flex-col gap-gutter-sm">
                {g.list.map((r) => {
                  const current = r.id === currentId;
                  return (
                    <li key={r.id}>
                      <button type="button" onClick={() => pick(r.id)} aria-current={current ? 'true' : undefined}
                        className={cx('press flex min-h-[72px] w-full items-center gap-gutter-md rounded-lg border-2 p-gutter-sm text-left',
                          current ? 'border-action-line bg-action text-on-action shadow-[3px_3px_0_var(--color-pop-shadow)]' : 'border-outline-variant bg-surface-container-lowest hover:border-outline')}>
                        <RecipeHero recipe={r} alt="" className="h-14 w-11 shrink-0 -rotate-3 rounded-md border-2 border-sticker-line" />
                        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                          <span className={cx('font-display text-[19px] font-semibold italic leading-6', current ? 'text-on-action' : 'text-primary')}>{r.name}</span>
                          <span className={cx('spec-line', current && '!text-on-action opacity-80')}>{recipeSpecLine(r)}</span>
                        </span>
                        {current ? (
                          <span className="tag shrink-0 rotate-3 !border-ink !bg-cream !text-ink">Şu an</span>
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
