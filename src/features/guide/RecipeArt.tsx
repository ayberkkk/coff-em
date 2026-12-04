// Tarif görselleri: önce gerçek fotoğraf (src/content/photos.ts), yoksa krem tabak üstünde çizim.
// Çerçeve (kalın kenar + sert gölge, kapaklarda hafif eğiklik) çağıranın className'inde: `frame`, `tilt-l`.
import { useState, type ReactNode } from 'react';
import type { Recipe } from '../../content/types';
import { drinksForRecipe } from '../../content';
import { recipePhotos } from '../../content/photos';
import { DrinkArt } from '../../art/DrinkArt';
import { BrewStepArt, classifyStep, stepEquipment } from '../../art/BrewSteps';
import { cx } from '../../components/ui';
import { longWaitLabel } from './lib/recipeMeta';

/** Çağıran köşe yuvarlaklığı vermediyse varsayılan. */
const round = (c?: string) => (c && /(^| )rounded-/.test(c) ? undefined : 'rounded-lg');

/** Tarifin görseli: o tarifle yapılan içeceğin çizimi (tarifle aynı adı taşıyan içecek öncelikli). */
export function artIdForRecipe(recipe: Pick<Recipe, 'id'>): string {
  const ds = drinksForRecipe(recipe.id);
  return (ds.find((d) => d.id === recipe.id) ?? ds.find((d) => d.recipeIds[0] === recipe.id) ?? ds[0])?.id ?? '';
}

export function isIced(recipe: Pick<Recipe, 'name'>): boolean {
  return /buzlu|soğuk/i.test(recipe.name);
}

/** Çizim yedeği: krem tabak, ortada içecek çizimi; sütlü/buzlu küçük çıkartmalar. */
export function RecipeArt({ recipe, className, badges = true }: { recipe: Recipe; className?: string; badges?: boolean }) {
  return (
    <div className={cx('art-plate relative flex items-center justify-center overflow-hidden', round(className), className)} aria-hidden="true">
      <DrinkArt id={artIdForRecipe(recipe)} size="62%" className="max-h-[70%]" />
      {badges && (recipe.milkMl || isIced(recipe)) && (
        <span className="absolute left-gutter-sm top-gutter-sm flex gap-gutter-xs">
          {recipe.milkMl ? <span className="tag !bg-[#fce6da] !text-[#7a2b10]">sütlü</span> : null}
          {isIced(recipe) && <span className="tag !bg-[#dff0e5] !text-[#1f4a33]">buzlu</span>}
        </span>
      )}
    </div>
  );
}

/** Fotoğraf; yüklenemezse (henüz üretilmemiş/çevrimdışı) yedeğe düşer. */
function Photo({ src, alt, className, eager, fallback }: { src?: string; alt: string; className?: string; eager?: boolean; fallback: ReactNode }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) return <>{fallback}</>;
  return (
    <img src={src} alt={alt} width={800} height={1000} loading={eager ? 'eager' : 'lazy'} decoding="async"
      onError={() => setFailed(true)}
      className={cx('block bg-surface-container object-cover', className)} />
  );
}

/** Tarif kapağı: hero fotoğrafı (4:5) ya da içecek çizimi. */
export function RecipeHero({ recipe, className, eager, badges }: { recipe: Recipe; className?: string; eager?: boolean; badges?: boolean }) {
  const { hero } = recipePhotos(recipe.id);
  return (
    <Photo key={recipe.id} src={hero} alt={recipe.name} eager={eager} className={cx(round(className), className)}
      fallback={<RecipeArt recipe={recipe} className={className} badges={badges} />} />
  );
}

/** Adım fotoğrafı (4:5) ya da adımın çizimi. */
export function StepImage({ recipe, index, className, eager, playing = false }: { recipe: Recipe; index: number; className?: string; eager?: boolean; playing?: boolean }) {
  const src = recipePhotos(recipe.id).steps[index];
  const step = recipe.steps[index];
  const raw = classifyStep(step.text, recipe.equipment);
  const action = raw === 'other' && !step.seconds && longWaitLabel(step.text) ? 'wait-long' : raw;
  const eq = stepEquipment(step.text, recipe.equipment);
  return (
    <Photo key={`${recipe.id}-${index}`} src={src} alt={`Adım ${index + 1}`} eager={eager} className={cx(round(className), className)}
      fallback={
        <div className={cx('art-plate flex items-center justify-center overflow-hidden', round(className), className)} aria-hidden="true">
          <BrewStepArt action={action} equipment={eq} playing={playing} className="h-[78%] max-h-64 w-[78%] max-w-64" />
        </div>
      } />
  );
}
