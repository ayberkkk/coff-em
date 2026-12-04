import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { drinksForRecipe, getRecipe, recipes, recipesForDrink } from '../../content';
import type { Recipe } from '../../content/types';
import { ButtonLink, IconButton, cx } from '../../components/ui';
import { Icon } from '../../components/Icon';
import { KeyPhoto } from '../../components/Photo';
import { RecipeHero, StepImage, stepPhoto } from './RecipeArt';
import { RecipeSwitcher, recipeSpecLine } from './RecipeSwitcher';
import {
  difficultyLabels, equipmentLabels, formatStepDuration, grindLabels, longWaitLabel, recipeLongWait, showsGrind, tempLabel,
} from './lib/recipeMeta';
import { MAX_SERVINGS, MIN_SERVINGS, clampServings, formatNum, scaleAmounts, scaleText } from './lib/scale';
export function RecipeNotFound() {
  return (
    <section className="flex flex-1 flex-col items-center justify-center gap-gutter-md py-section text-center">
      <KeyPhoto k="spot:not-found" alt="" ratio="1/1" className="frame w-44 rounded-full" />
      <h1 className="zine-title">Bu tarifi <em>bulamadık</em></h1>
      <p className="max-w-xs font-body text-body-md text-on-surface-variant">
        Belki adı değişti ya da hiç demlenmedi. Rehberde seni bekleyen bir sürü tarif var.
      </p>
      <ButtonLink to="/rehber?tab=tarifler">Tariflere göz at</ButtonLink>
    </section>
  );
}

/** "Türk Kahvesi" → "Türk *Kahvesi*" (son kelime vurgulu; tek kelimede vurgu yok). */
export function HighlightLast({ text }: { text: string }) {
  const i = text.lastIndexOf(' ');
  if (i < 0) return <>{text}</>;
  return <>{text.slice(0, i)} <em>{text.slice(i + 1)}</em></>;
}

/** ?kisi=2 → URL'de tutulan porsiyon (demleme moduna da taşınır) */
export function useServings(): [number, (n: number) => void] {
  const [params, setParams] = useSearchParams();
  const servings = clampServings(params.get('kisi'));
  const set = (n: number) =>
    setParams((p) => {
      const next = new URLSearchParams(p);
      const v = clampServings(n);
      if (v === 1) next.delete('kisi');
      else next.set('kisi', String(v));
      return next;
    }, { replace: true });
  return [servings, set];
}

export function RecipeDetailScreen() {
  const { recipeId } = useParams();
  const recipe = recipeId ? getRecipe(recipeId) : undefined;
  if (!recipe) return <RecipeNotFound />;
  return <RecipeDetail key={recipe.id} recipe={recipe} />;
}

/** Paket etiketi bilgi satırları (ölçeklenmiş miktarlarla). */
export function recipeSpecs(recipe: Recipe, servings: number): { label: string; value: string; prose?: boolean }[] {
  const amounts = scaleAmounts(recipe, servings);
  const wait = recipeLongWait(recipe);
  const liquid = amounts.brewWaterMl ?? amounts.shotG;
  const out: { label: string; value: string; prose?: boolean }[] = [{ label: 'Kahve', value: `${formatNum(amounts.coffeeG)} g` }];
  if (amounts.shotG !== undefined) out.push({ label: 'Shot', value: `${formatNum(amounts.shotG)} g` });
  if (amounts.brewWaterMl !== undefined) out.push({ label: 'Su', value: `${amounts.brewWaterMl} ml` });
  if (amounts.topUpMl !== undefined) out.push({ label: 'Sıcak su', value: `+${amounts.topUpMl} ml` });
  if (amounts.milkMl !== undefined) out.push({ label: 'Süt', value: `${amounts.milkMl} ml` });
  if (liquid && amounts.coffeeG > 0) {
    // kavurucu kartlarındaki gibi: 1:16, 1:10; espresso gibi küçük oranlarda bir ondalık (1:2)
    const r = liquid / amounts.coffeeG;
    out.push({ label: 'Oran', value: `1:${formatNum(r >= 5 ? Math.round(r) : Math.round(r * 10) / 10)}` });
  }
  out.push({ label: 'Su °C', value: tempLabel(recipe.waterTempC) });
  if (showsGrind(recipe)) out.push({ label: 'Öğütüm', value: grindLabels[recipe.grind].replace(/ öğütme$/, ''), prose: true });
  out.push({ label: 'Süre', value: wait ? `${recipe.totalMinutes} dk + ${wait}` : `${recipe.totalMinutes} dk` });
  out.push({ label: 'Zorluk', value: difficultyLabels[recipe.difficulty], prose: true });
  return out;
}

function RecipeDetail({ recipe }: { recipe: Recipe }) {
  const nav = useNavigate();
  const [servings, setServings] = useServings();
  const [checked, setChecked] = useState<Set<number>>(() => new Set());
  const [switching, setSwitching] = useState(false);
  const drinks = drinksForRecipe(recipe.id);
  const brewHref = `/rehber/tarif/${recipe.id}/demle${servings > 1 ? `?kisi=${servings}` : ''}`;
  const specs = recipeSpecs(recipe, servings);
  const sameEquipment = recipes.filter((r) => r.equipment === recipe.equipment && r.id !== recipe.id);
  const siblings = [...new Map(drinks.flatMap((d) => recipesForDrink(d.id)).filter((r) => r.id !== recipe.id).map((r) => [r.id, r])).values()];

  const toggle = (i: number) =>
    setChecked((s) => {
      const n = new Set(s);
      if (n.has(i)) n.delete(i);
      else n.add(i);
      return n;
    });

  const back = () => (window.history.length > 1 ? nav(-1) : nav('/rehber?tab=tarifler'));

  return (
    <div className="flex flex-1 flex-col">
      <header className="sticky top-0 z-20 -mx-page-margin flex items-center gap-gutter-sm border-b-2 border-outline-variant bg-surface/95 px-page-margin py-gutter-sm backdrop-blur">
        <IconButton icon="arrow_back" label="Rehbere dön" onClick={back}
          className="-ml-gutter-xs -rotate-6 border-2 border-sticker-line bg-surface-container-lowest shadow-[2px_2px_0_var(--color-hard-shadow)]" />
        <span className="min-w-0 flex-1 truncate font-display text-[18px] font-semibold italic text-primary">{recipe.name}</span>
        <button type="button" onClick={() => setSwitching(true)}
          className="press inline-flex min-h-11 rotate-1 items-center gap-1 rounded-full border-2 border-sticker-line bg-surface-container-lowest px-gutter-md font-label text-label-sm font-bold text-primary shadow-[2px_2px_0_var(--color-hard-shadow)]">
          <Icon name="swap_horiz" className="text-lg" /> Değiştir
        </button>
      </header>

      <div className="flex flex-col gap-gutter-xl py-gutter-md animate-surface-enter">
        <div className="flex flex-col gap-gutter-md">
          <RecipeHero recipe={recipe} eager className="frame tilt-l mx-1 aspect-[4/5] rounded-xl" />
          <div className="flex flex-col gap-gutter-sm">
            <span className="spec-line">{recipeSpecLine(recipe)}</span>
            <h1 className="zine-title"><HighlightLast text={recipe.name} /></h1>
            <p className="font-body text-body-lg text-on-surface">{recipe.summary}</p>
          </div>
          <button type="button" onClick={() => setSwitching(true)}
            className="slab press flex min-h-12 items-center justify-between gap-gutter-sm rounded-lg bg-surface-container-lowest p-gutter-md text-left hover:border-outline">
            <span className="flex flex-col">
              <span className="font-display text-[19px] font-semibold italic text-primary">Başka bir kahve seç</span>
              <span className="font-body text-body-md text-on-surface-variant">Bu değil mi? Tüm tariflere göz at.</span>
            </span>
            <span className="inline-flex h-11 w-11 shrink-0 rotate-6 items-center justify-center rounded-full border-2 border-action-line bg-action text-on-action">
              <Icon name="swap_horiz" className="text-2xl" />
            </span>
          </button>
        </div>

        <section aria-labelledby="spec-h" className="flex flex-col gap-gutter-md">
          <h2 id="spec-h" className="kicker">Tarif · {servings} kişilik</h2>
          <dl className="spec-block">
            {specs.map((s) => (
              <div key={s.label}>
                <dt>{s.label}</dt>
                <dd className={s.prose ? 'prose' : undefined}>{s.value}</dd>
              </div>
            ))}
          </dl>
          <ServingsScaler value={servings} onChange={setServings} />
        </section>

        <section aria-labelledby="malz-h" className="slab flex flex-col rounded-lg bg-surface-container-lowest p-gutter-md">
          <div className="flex items-baseline justify-between pb-gutter-xs">
            <h2 id="malz-h" className="font-display text-[26px] font-semibold italic text-primary">Malze<span className="text-hl">meler</span></h2>
            <span className="rotate-2 rounded-full border-2 border-outline px-gutter-sm font-mono text-mono-sm font-bold text-primary tabular-nums" aria-live="polite">
              {checked.size}/{recipe.ingredients.length}
            </span>
          </div>
          <ul className="flex flex-col">
            {recipe.ingredients.map((ing, i) => (
              <li key={i} className="border-b-2 border-dashed border-outline-variant last:border-b-0">
                <label className="flex min-h-12 cursor-pointer items-center gap-gutter-md py-gutter-xs font-body text-body-lg text-on-surface">
                  <input type="checkbox" checked={checked.has(i)} onChange={() => toggle(i)}
                    className="h-6 w-6 shrink-0 accent-[var(--color-crema)]" />
                  <span className={cx('transition duration-state-change', checked.has(i) && 'text-on-surface-variant line-through')}>
                    {scaleText(ing, servings)}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="adim-h" className="flex flex-col">
          <div className="flex items-baseline justify-between pb-gutter-xs">
            <h2 id="adim-h" className="font-display text-[26px] font-semibold italic text-primary">Adım <span className="text-hl">adım</span></h2>
            <span className="spec-line">{recipe.steps.length} adım</span>
          </div>
          <ol className="flex flex-col">
            {recipe.steps.map((s, i) => {
              const longWait = s.seconds ? null : longWaitLabel(s.text);
              return (
                <li key={i} className="flex items-start gap-gutter-md border-b-2 border-dashed border-outline-variant py-gutter-md last:border-b-0">
                  <span className="inline-flex h-10 w-10 shrink-0 -rotate-6 items-center justify-center rounded-full border-2 border-action-line bg-action font-display text-[18px] font-bold italic text-on-action tabular-nums" aria-hidden="true">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col gap-gutter-xs">
                    <p className="font-body text-body-lg text-on-surface">
                      <span className="sr-only">Adım {i + 1}: </span>
                      {scaleText(s.text, servings)}
                    </p>
                    {s.seconds ? (
                      <span className="tag w-fit">{formatStepDuration(s.seconds)}</span>
                    ) : longWait ? (
                      <span className="tag w-fit">{longWait} bekleme</span>
                    ) : null}
                  </div>
                  {/* Adıma özgü fotoğraf yoksa küçük resim gösterme (kapak her adımda tekrar etmesin) */}
                  {stepPhoto(recipe, i) && (
                    <StepImage recipe={recipe} index={i} className={cx('h-20 w-16 shrink-0 rounded-md border-2 border-sticker-line', i % 2 ? 'rotate-2' : '-rotate-2')} />
                  )}
                </li>
              );
            })}
          </ol>
        </section>

        {recipe.tips && recipe.tips.length > 0 && (
          <section aria-labelledby="puf-h" className="tape mx-1 flex rotate-1 flex-col gap-gutter-sm rounded-md bg-cream p-gutter-md pt-gutter-lg text-ink shadow-[4px_4px_0_rgb(0_0_0/0.35)]">
            <h2 id="puf-h" className="font-mono text-[11.5px] font-bold uppercase tracking-[0.16em] text-[#6b2a10]">Barista notu</h2>
            <ul className="flex flex-col gap-gutter-sm font-body text-body-md font-medium">
              {recipe.tips.map((t, i) => <li key={i} className="border-l-4 border-[#b8461f] pl-gutter-sm">{scaleText(t, servings)}</li>)}
            </ul>
          </section>
        )}

        {siblings.length > 0 && (
          <RelatedList title="Aynı içeceğin başka yolu" items={siblings} />
        )}
        {sameEquipment.length > 0 && (
          <RelatedList title={`Aynı ekipmanla · ${equipmentLabels[recipe.equipment]}`} items={sameEquipment} />
        )}
      </div>

      <div className="sticky bottom-0 z-30 -mx-page-margin mt-auto border-t-2 border-outline-variant bg-surface/95 px-page-margin pt-gutter-sm pb-[calc(var(--spacing-gutter-md)+env(safe-area-inset-bottom))] backdrop-blur">
        <ButtonLink to={brewHref} iconRight="arrow_forward" block className="min-h-[58px] text-[17px]">Adım adım başla</ButtonLink>
      </div>

      <RecipeSwitcher open={switching} onClose={() => setSwitching(false)} currentId={recipe.id} />
    </div>
  );
}

/** Menü panosu listesi: ad ……… süre */
function RelatedList({ title, items }: { title: string; items: Recipe[] }) {
  return (
    <section className="flex flex-col">
      <h2 className="kicker pb-gutter-xs">{title}</h2>
      <ul className="slab rounded-lg bg-surface-container-lowest px-gutter-md">
        {items.map((r) => (
          <li key={r.id} className="border-b-2 border-dashed border-outline-variant last:border-b-0">
            <Link to={`/rehber/tarif/${r.id}`} replace
              className="menu-row group min-h-12 py-gutter-sm">
              <span className="font-display text-[18px] font-semibold italic text-primary group-hover:text-hl">{r.name}</span>
              <span className="menu-dots" aria-hidden="true" />
              <span className="font-mono text-mono-sm text-on-surface-variant tabular-nums">{recipeLongWait(r) ?? `${r.totalMinutes} dk`}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function ServingsScaler({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <div role="group" aria-label="Porsiyon" className="flex items-center justify-between gap-gutter-sm pt-gutter-xs">
      <span className="font-body text-body-md text-on-surface-variant">Miktarlar kişi sayısına göre değişir</span>
      <div className="flex shrink-0 items-center rounded-full border-[2.5px] border-sticker-line bg-surface-container-lowest shadow-[3px_3px_0_var(--color-hard-shadow)]">
        <IconButton icon="remove" label="Bir kişi azalt" disabled={value <= MIN_SERVINGS} onClick={() => onChange(value - 1)}
          className="h-11 w-11 disabled:opacity-30" />
        <output aria-live="polite" className="min-w-14 text-center font-mono text-mono-sm font-bold text-primary tabular-nums">
          {value} kişi
        </output>
        <IconButton icon="add" label="Bir kişi artır" disabled={value >= MAX_SERVINGS} onClick={() => onChange(value + 1)}
          className="h-11 w-11 disabled:opacity-30" />
      </div>
    </div>
  );
}
