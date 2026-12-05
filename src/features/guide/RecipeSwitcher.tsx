// "Başka bir kahve seç": tüm tarifler, ekipmana göre gruplu; şu anki işaretli. Seçince o tarife geçer
// (geçmişi değiştirerek — geri tuşu eski tarifin demleme ekranına dönmez).
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { recipes } from '../../content';
import type { Recipe } from '../../content/types';
import { Icon } from '../../components/Icon';
import { IconButton, cx } from '../../components/ui';
import { RecipeHero } from './RecipeArt';
import { Shelf } from '../../components/Shelf';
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
      className="m-0 mx-auto mt-auto h-[88dvh] max-h-[88dvh] w-full max-w-md rounded-t-[28px] border border-b-0 border-hairline bg-ground p-0 text-on-surface backdrop:bg-black/60 backdrop:backdrop-blur-sm">
      <div className="flex h-full flex-col">
        <header className="hairline-b flex flex-col gap-gutter-md pt-gutter-md">
          <span className="mx-auto h-1 w-10 rounded-full bg-line" aria-hidden="true" />
          <div className="flex items-start gap-gutter-sm px-page-margin">
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <span className="cap text-accent">Tarifi değiştir</span>
              <h2 id="switcher-h" className="font-display text-[34px] leading-[1] text-on-surface">Başka bir <em>kahve</em> seç</h2>
            </div>
            <IconButton icon="close" label="Kapat" variant="outline" onClick={onClose} />
          </div>
          <Shelf label="Ekipmana atla" trackClassName="!gap-2 !px-page-margin !pt-0 !pb-gutter-md [scroll-padding-inline:var(--spacing-page-margin)]">
            {groups.map((g) => {
              const on = activeEq === g.eq;
              return (
                <li key={g.eq}>
                  <button type="button" onClick={() => jump(g.eq)} aria-current={on ? 'true' : undefined}
                    aria-label={`${equipmentLabels[g.eq]}: ${g.list.length} tarif`}
                    className={cx('press inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-full border px-[18px] text-[14px] font-medium transition-colors duration-state-change',
                      on ? 'border-accent bg-accent-soft text-on-surface' : 'border-line text-text-2 hover:border-muted hover:text-on-surface')}>
                    {equipmentLabels[g.eq]}
                    <span className={cx('text-[12px] tabular-nums', on ? 'text-accent' : 'text-muted')}>{g.list.length}</span>
                  </button>
                </li>
              );
            })}
          </Shelf>
        </header>
        <div ref={listRef} className="relative flex-1 overflow-y-auto px-page-margin pb-[calc(24px+env(safe-area-inset-bottom))]">
          {groups.map((g) => (
            <section key={g.eq} id={`sw-sec-${g.eq}`} aria-labelledby={`sw-${g.eq}`} className="pt-gutter-lg">
              <h3 id={`sw-${g.eq}`} className="cap hairline-b pb-3 text-muted">{equipmentLabels[g.eq]}</h3>
              <ul className="hairline-list flex flex-col">
                {g.list.map((r) => {
                  const current = r.id === currentId;
                  return (
                    <li key={r.id}>
                      <button type="button" onClick={() => pick(r.id)} aria-current={current ? 'true' : undefined}
                        className="press group flex min-h-[76px] w-full items-center gap-gutter-md py-3 text-left">
                        <RecipeHero recipe={r} alt="" className={cx('h-14 w-14 shrink-0 rounded-full', current && 'ring-1 ring-accent ring-offset-2 ring-offset-ground')} />
                        <span className="flex min-w-0 flex-1 flex-col gap-1">
                          <span className={cx('font-display text-[22px] leading-[1.05]', current ? 'text-accent' : 'text-on-surface group-hover:text-accent')}>{r.name}</span>
                          <span className="text-[12px] text-muted">{recipeSpecLine(r)}</span>
                        </span>
                        {current ? (
                          <span className="cap shrink-0 text-accent">Şu an</span>
                        ) : (
                          <Icon name="chevron_right" className="shrink-0 text-lg text-muted" />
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
