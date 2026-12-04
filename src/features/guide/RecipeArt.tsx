// Tarif görselleri: gerçek fotoğraflar (src/content/photos.ts + images.ts).
// Çerçeve (kalın kenar + sert gölge, kapaklarda hafif eğiklik) ve boyut çağıranın className'inde: `frame`, `tilt-l`, `aspect-[4/5]`/`h-…`.
import type { Recipe } from '../../content/types';
import { recipePhotos } from '../../content/photos';
import { imageFor } from '../../content/images';
import { classifyStep } from '../../art/brewStepClassify';
import { Photo, recipeHeroPhoto } from '../../components/Photo';
import { cx } from '../../components/ui';
import { longWaitLabel } from './lib/recipeMeta';

/** Çağıran köşe yuvarlaklığı vermediyse varsayılan. */
const round = (c?: string) => (c && /(^| )rounded-/.test(c) ? undefined : 'rounded-lg');

/** Tarif kapağı: tarifin fotoğrafı, yoksa o tarifle yapılan içeceğin fotoğrafı. */
export function RecipeHero({ recipe, className, eager, alt }: { recipe: Recipe; className?: string; eager?: boolean; alt?: string }) {
  return (
    <Photo key={recipe.id} src={recipeHeroPhoto(recipe.id)} alt={alt ?? recipe.name} ratio="none" priority={eager}
      label={recipe.name} className={cx(round(className), className)} />
  );
}

/** Adıma özgü fotoğraf: tarife özel adım fotoğrafı → adım hareketinin fotoğrafı (step:*). Yoksa undefined. */
export function stepPhoto(recipe: Recipe, index: number): string | undefined {
  const step = recipe.steps[index];
  const raw = classifyStep(step.text, recipe.equipment);
  const action = raw === 'other' && !step.seconds && longWaitLabel(step.text) ? 'wait-long' : raw;
  return recipePhotos(recipe.id).steps[index] ?? imageFor(`step:${action}`);
}

/** Adım fotoğrafı; adıma özgü fotoğraf yoksa tarif kapağı (demleme ekranında boş kalmasın). */
export function StepImage({ recipe, index, className, eager }: { recipe: Recipe; index: number; className?: string; eager?: boolean }) {
  const src = stepPhoto(recipe, index) ?? recipeHeroPhoto(recipe.id);
  return (
    <Photo key={`${recipe.id}-${index}`} src={src} alt="" ratio="none" priority={eager}
      className={cx(round(className), className)} />
  );
}
