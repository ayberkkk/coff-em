import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { drinksForRecipe, getRecipe, recipes, recipesForDrink } from '../../content';
import type { Recipe } from '../../content/types';
import { ButtonLink, IconButton, SectionHeader, cx } from '../../components/ui';
import { Icon } from '../../components/Icon';
import { KeyPhoto } from '../../components/Photo';
import { RecipeHero, StepImage, stepPhoto } from './RecipeArt';
import { RecipeSwitcher } from './RecipeSwitcher';
import {
  difficultyLabels, equipmentLabels, formatStepDuration, grindLabels, longWaitLabel, recipeLongWait, showsGrind, tempLabel,
} from './lib/recipeMeta';
import { MAX_SERVINGS, MIN_SERVINGS, clampServings, formatNum, scaleAmounts, scaleText } from './lib/scale';
import './guide.css';

export function RecipeNotFound() {
  return (
    <section className="flex flex-1 flex-col items-center justify-center gap-gutter-md py-section text-center">
      <KeyPhoto k="spot:not-found" alt="" ratio="1/1" className="w-44 rounded-full border border-line" />
      <h1 className="font-display text-[44px] leading-[0.98] tracking-[-0.01em] text-on-surface">Bu tarifi <em>bulamadık</em></h1>
      <p className="max-w-xs text-[15px] leading-[1.6] text-text-2">
        Belki adı değişti ya da hiç demlenmedi. Rehberde seni bekleyen bir sürü tarif var.
      </p>
      <ButtonLink to="/rehber?tab=tarifler" arrow>Tariflere göz at</ButtonLink>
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
  const specs = recipeSpecs(recipe, servings).filter((s) => s.label !== 'Süre' && s.label !== 'Zorluk');
  const sameEquipment = recipes.filter((r) => r.equipment === recipe.equipment && r.id !== recipe.id);
  const siblings = [...new Map(drinks.flatMap((d) => recipesForDrink(d.id)).filter((r) => r.id !== recipe.id).map((r) => [r.id, r])).values()];
  const wait = recipeLongWait(recipe);
  const caffeine = drinks[0]?.caffeineMg;

  const toggle = (i: number) =>
    setChecked((s) => {
      const n = new Set(s);
      if (n.has(i)) n.delete(i);
      else n.add(i);
      return n;
    });

  const back = () => (window.history.length > 1 ? nav(-1) : nav('/rehber?tab=tarifler'));

  const meta: { label: string; value: string; unit?: string }[] = [
    { label: 'Süre', value: String(recipe.totalMinutes), unit: wait ? ` dk + ${wait}` : ' dk' },
    ...(caffeine ? [{ label: 'Kafein', value: String(Math.round(caffeine * servings)), unit: ' mg' }] : []),
    { label: 'Zorluk', value: difficultyLabels[recipe.difficulty] },
  ];

  return (
    <div className="recipe-page flex flex-1 flex-col">
      {/* Tam genişlik kapak: altı zemine erir, başlık fotoğrafın üstünde. Geniş ekranda solda yapışkan kart. */}
      <section aria-labelledby="tarif-h"
        className="recipe-cover photo-fade relative -mx-page-margin -mt-[env(safe-area-inset-top)] flex min-h-[min(560px,72dvh)] flex-col justify-end overflow-hidden">
        <div className="over-abs inset-0 !z-0">
          <RecipeHero recipe={recipe} eager className="h-full w-full rounded-none" />
        </div>
        <header className="over-abs inset-x-5 top-[calc(env(safe-area-inset-top)+14px)] flex items-center justify-between gap-gutter-sm">
          <IconButton icon="arrow_back" label="Rehbere dön" variant="glass" onClick={back} />
          <button type="button" onClick={() => setSwitching(true)}
            className="glass-chip cap press inline-flex min-h-11 items-center gap-2 rounded-full px-4">
            <Icon name="swap_horiz" className="text-base opacity-80" /> Değiştir
          </button>
        </header>
        <div className="over flex flex-col gap-3 px-page-margin pb-gutter-lg">
          <span className="cap text-accent">{equipmentLabels[recipe.equipment]}{drinks[0] && drinks[0].name !== recipe.name ? ` · ${drinks[0].name}` : ''}</span>
          <h1 id="tarif-h" className="font-display text-[54px] leading-[0.92] tracking-[-0.01em] text-on-surface text-balance">
            <HighlightLast text={recipe.name} />
          </h1>
        </div>
      </section>

      <div className="recipe-main flex flex-col gap-section pb-gutter-lg">
        <div className="flex flex-col gap-gutter-lg">
          <p className="text-[16px] leading-[1.6] text-text-2">{recipe.summary}</p>
          <dl className="hairline-y grid py-[18px]" style={{ gridTemplateColumns: `repeat(${meta.length}, minmax(0, 1fr))` }}>
            {meta.map((m, i) => (
              <div key={m.label} className={cx('flex min-w-0 flex-col gap-1', i > 0 && 'hairline-l pl-4')}>
                <dt className="cap text-muted">{m.label}</dt>
                <dd className="truncate font-display text-[26px] leading-none tabular-nums text-on-surface">
                  {m.value}{m.unit && <span className="font-sans text-[13px] text-muted">{m.unit}</span>}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        <section aria-labelledby="spec-h" className="flex flex-col gap-gutter-md">
          <SectionHeader title={<span id="spec-h">Ölçüler</span>} right={`${servings} kişilik`} />
          <dl className="recipe-specs -mt-gutter-md !border-t-0">
            {specs.map((s) => (
              <div key={s.label}>
                <dt className="cap text-muted">{s.label}</dt>
                <dd className={s.prose ? 'prose' : undefined}>{s.value}</dd>
              </div>
            ))}
          </dl>
          <ServingsScaler value={servings} onChange={setServings} />
        </section>

        <section aria-labelledby="malz-h" className="flex flex-col gap-gutter-xs">
          <SectionHeader title={<span id="malz-h">Gerekenler</span>}
            right={<span aria-live="polite" className="tabular-nums">{checked.size}/{recipe.ingredients.length} hazır</span>} />
          <ul className="hairline-list flex flex-col">
            <li className="flex min-h-12 items-center gap-gutter-md py-3 text-[15px] text-text-2">
              <span className="cap w-6 shrink-0 text-center text-accent" aria-hidden="true">·</span>
              <span>Ekipman: <span className="text-on-surface">{equipmentLabels[recipe.equipment]}</span></span>
            </li>
            {recipe.ingredients.map((ing, i) => (
              <li key={i}>
                <label className="flex min-h-12 cursor-pointer items-center gap-gutter-md py-3 text-[15px] leading-[1.5] text-on-surface">
                  <input type="checkbox" checked={checked.has(i)} onChange={() => toggle(i)}
                    className="h-5 w-5 shrink-0 accent-[var(--color-accent)]" />
                  <span className={cx('transition duration-state-change', checked.has(i) && 'text-muted line-through')}>
                    {scaleText(ing, servings)}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="adim-h" className="flex flex-col gap-gutter-xs">
          <SectionHeader title={<span id="adim-h">Adım <em>adım</em></span>} right={`${recipe.steps.length} adım`} />
          <ol className="hairline-list flex flex-col">
            {recipe.steps.map((s, i) => {
              const longWait = s.seconds ? null : longWaitLabel(s.text);
              return (
                <li key={i} className="flex items-start gap-gutter-md py-gutter-md">
                  <span className="serif-outline w-[52px] shrink-0 text-[46px] leading-[0.85]" aria-hidden="true">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col gap-2">
                    <p className="text-[15px] leading-[1.6] text-on-surface">
                      <span className="sr-only">Adım {i + 1}: </span>
                      {scaleText(s.text, servings)}
                    </p>
                    {s.seconds ? (
                      <span className="cap text-muted">{formatStepDuration(s.seconds)}</span>
                    ) : longWait ? (
                      <span className="cap text-muted">{longWait} bekleme</span>
                    ) : null}
                  </div>
                  {/* Adıma özgü fotoğraf yoksa küçük resim gösterme (kapak her adımda tekrar etmesin) */}
                  {stepPhoto(recipe, i) && (
                    <StepImage recipe={recipe} index={i} className="h-[72px] w-14 shrink-0 rounded-[14px]" />
                  )}
                </li>
              );
            })}
          </ol>
        </section>

        {recipe.tips && recipe.tips.length > 0 && (
          <section aria-labelledby="puf-h" className="surface-card flex flex-col gap-gutter-md p-gutter-lg">
            <h2 id="puf-h" className="cap text-accent">Barista notu</h2>
            <ul className="flex flex-col gap-gutter-md">
              {recipe.tips.map((t, i) => (
                <li key={i} className="font-display text-[20px] leading-[1.3] text-on-surface">{scaleText(t, servings)}</li>
              ))}
            </ul>
          </section>
        )}

        <button type="button" onClick={() => setSwitching(true)}
          className="press hairline-y flex min-h-12 items-center justify-between gap-gutter-sm py-gutter-md text-left">
          <span className="flex flex-col gap-1">
            <span className="font-display text-[24px] leading-[1.1] text-on-surface">Başka bir <em>kahve</em> seç</span>
            <span className="text-[14px] text-muted">Bu değil mi? Tüm tariflere göz at.</span>
          </span>
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line text-on-surface">
            <Icon name="swap_horiz" className="text-xl" />
          </span>
        </button>

        {siblings.length > 0 && (
          <RelatedList title="Aynı içeceğin başka yolu" items={siblings} />
        )}
        {sameEquipment.length > 0 && (
          <RelatedList title={`Aynı ekipmanla · ${equipmentLabels[recipe.equipment]}`} items={sameEquipment} />
        )}
      </div>

      <div className="recipe-cta sticky bottom-0 z-30 -mx-page-margin mt-auto bg-[linear-gradient(180deg,rgb(var(--fade-rgb)/0),var(--color-ground)_40%)] px-page-margin pt-gutter-xl pb-[calc(var(--spacing-gutter-md)+env(safe-area-inset-bottom))]">
        <ButtonLink to={brewHref} arrow block className="shadow-[0_10px_30px_rgb(212_174_134/0.18)]">Demlemeye başla</ButtonLink>
      </div>

      <RecipeSwitcher open={switching} onClose={() => setSwitching(false)} currentId={recipe.id} />
    </div>
  );
}

/** Menü listesi: serif ad ……… süre, ince çizgilerle */
function RelatedList({ title, items }: { title: string; items: Recipe[] }) {
  return (
    <section className="flex flex-col gap-gutter-xs">
      <h2 className="cap text-muted">{title}</h2>
      <ul className="hairline-list hairline-t flex flex-col">
        {items.map((r) => (
          <li key={r.id}>
            <Link to={`/rehber/tarif/${r.id}`} replace
              className="group flex min-h-14 items-center gap-gutter-md py-3">
              <RecipeHero recipe={r} alt="" className="h-11 w-11 shrink-0 rounded-full" />
              <span className="min-w-0 flex-1 truncate font-display text-[22px] leading-[1.1] text-on-surface group-hover:text-accent">{r.name}</span>
              <span className="text-[13px] text-muted tabular-nums">{recipeLongWait(r) ?? `${r.totalMinutes} dk`}</span>
              <Icon name="chevron_right" className="text-lg text-muted" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function ServingsScaler({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <div role="group" aria-label="Porsiyon" className="flex items-center justify-between gap-gutter-sm">
      <span className="text-[14px] text-muted">Miktarlar kişi sayısına göre değişir</span>
      <div className="flex shrink-0 items-center rounded-full border border-line p-0.5">
        <IconButton icon="remove" label="Bir kişi azalt" disabled={value <= MIN_SERVINGS} onClick={() => onChange(value - 1)}
          className="disabled:opacity-30" />
        <output aria-live="polite" className="min-w-16 text-center font-display text-[20px] text-on-surface tabular-nums">
          {value} kişi
        </output>
        <IconButton icon="add" label="Bir kişi artır" disabled={value >= MAX_SERVINGS} onClick={() => onChange(value + 1)}
          className="disabled:opacity-30" />
      </div>
    </div>
  );
}
