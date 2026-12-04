// Gerçek fotoğraflar (public/photos, bkz. src/content/images.ts ve photos.ts).
// Sabit en-boy kutusu → yüklenirken kayma yok. Fotoğraf yoksa/yüklenemezse
// nötr, dokulu bir yer tutucu (koyu zemin + CSS ile kahve çekirdeği deseni) görünür.
// Çerçeve (kalın kenar, sert gölge, eğiklik, köşe) çağıranın className'inde: `frame`, `tilt-l`, `rounded-lg`.
import { useState, type CSSProperties } from 'react';
import { drinksForRecipe, getDrink, recipes } from '../content';
import { imageFor, type ImageKey } from '../content/images';
import { recipePhotos } from '../content/photos';
import { cx } from './ui';

export type PhotoRatio = '4/5' | '1/1' | '4/3' | '3/2' | '16/9' | 'none';

const DIMS: Record<Exclude<PhotoRatio, 'none'>, [number, number]> = {
  '4/5': [800, 1000],
  '1/1': [800, 800],
  '4/3': [1200, 900],
  '3/2': [1200, 800],
  '16/9': [1280, 720],
};

export interface PhotoProps {
  src?: string;
  /** Türkçe açıklama; süs fotoğraflarında "" */
  alt: string;
  className?: string;
  /** Kutunun en-boy oranı. 'none' → boyutu çağıran verir (h-…/w-… ya da aspect-[…]). */
  ratio?: PhotoRatio;
  sizes?: string;
  /** Ekranın ilk görselleri: eager + yüksek öncelik */
  priority?: boolean;
  /** Yer tutucuda küçük etiket */
  label?: string;
  style?: CSSProperties;
}

/** Fotoğraf kutusu. Kök öğe her zaman aynı boyutta durur; img onu doldurur (object-cover). */
export function Photo({ src, alt, className, ratio = '4/5', sizes, priority, label, style }: PhotoProps) {
  const [failedSrc, setFailedSrc] = useState<string>();
  const ok = !!src && failedSrc !== src;
  const [w, h] = ratio === 'none' ? [800, 1000] : DIMS[ratio];
  const decorative = alt === '';
  return (
    <div
      className={cx('photo-box relative isolate overflow-hidden', className)}
      style={ratio === 'none' ? style : { aspectRatio: ratio, ...style }}
      role={!ok && !decorative ? 'img' : undefined}
      aria-label={!ok && !decorative ? alt : undefined}
      aria-hidden={!ok && decorative ? true : undefined}
    >
      {ok ? (
        <img
          src={src}
          alt={alt}
          width={w}
          height={h}
          sizes={sizes}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : undefined}
          decoding="async"
          draggable={false}
          onError={() => setFailedSrc(src)}
          className="absolute inset-0 block h-full w-full object-cover"
        />
      ) : (
        label && <span className="photo-ph-label">{label}</span>
      )}
    </div>
  );
}

/**
 * images.ts'te karşılığı henüz olmayan anahtarlar için en yakın tarif fotoğrafı
 * (ör. equipment:v60 → V60 tarifi). Böylece eksik fotoğraf boş kalmaz.
 */
const KEY_FALLBACK_RECIPE: Partial<Record<ImageKey, string>> = {
  'mood:wake': 'espresso',
  'mood:enjoy': 'turk-kahvesi',
  'mood:light': 'v60',
  'mood:sweet': 'karamel-latte',
  'milk:yes': 'latte',
  'milk:no': 'americano',
  'milk:any': 'cappuccino',
  'time:quick': 'hazir-kahve',
  'time:medium': 'aeropress',
  'time:relaxed': 'soguk-demleme',
  'equipment:kettle': 'v60',
  'equipment:none': 'buzlu-latte',
  'misc:map-cup': 'turk-kahvesi',
  'misc:beans-pile': 'moka-pot',
  'misc:bag': 'french-press',
  'spot:not-found': 'espresso',
  'spot:empty-journal': 'turk-kahvesi',
  'spot:taste-waiting': 'cappuccino',
  'spot:offline': 'americano',
};

/** Anahtarın fotoğrafı; yoksa (içecek/ekipman/soru seçenekleri için) en yakın tarif fotoğrafı. */
export function photoForKey(k: ImageKey): string | undefined {
  const own = imageFor(k);
  if (own) return own;
  const [group, id] = k.split(':') as [string, string];
  if (group === 'drink') return drinkPhoto(id);
  const rid = KEY_FALLBACK_RECIPE[k] ?? (group === 'equipment' ? recipes.find((r) => r.equipment === id)?.id : undefined);
  return rid ? recipeHeroPhoto(rid) : undefined;
}

/** images.ts anahtarıyla fotoğraf (yedekli, bkz. photoForKey). */
export function KeyPhoto({ k, ...rest }: Omit<PhotoProps, 'src'> & { k: ImageKey }) {
  return <Photo src={photoForKey(k)} {...rest} />;
}

/** İçeceğin fotoğrafı: drink:* → yoksa içeceği yapan tariflerin kapak fotoğrafı. */
export function drinkPhoto(drinkId: string | undefined): string | undefined {
  if (!drinkId) return undefined;
  const own = imageFor(`drink:${drinkId}` as ImageKey);
  if (own) return own;
  const d = getDrink(drinkId);
  for (const rid of d?.recipeIds ?? []) {
    const hero = recipePhotos(rid).hero;
    if (hero) return hero;
  }
  return undefined;
}

/** Tarif kapağı: tarifin hero'su → o tarifle yapılan içeceğin fotoğrafı (aynı adlı içecek öncelikli). */
export function recipeHeroPhoto(recipeId: string): string | undefined {
  const hero = recipePhotos(recipeId).hero;
  if (hero) return hero;
  const ds = drinksForRecipe(recipeId);
  const ordered = [...ds.filter((d) => d.id === recipeId), ...ds.filter((d) => d.recipeIds[0] === recipeId), ...ds];
  for (const d of ordered) {
    const own = imageFor(`drink:${d.id}` as ImageKey);
    if (own) return own;
  }
  for (const d of ordered) {
    for (const rid of d.recipeIds) {
      const h = recipePhotos(rid).hero;
      if (h) return h;
    }
  }
  return undefined;
}
