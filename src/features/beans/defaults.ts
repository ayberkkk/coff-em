// Kahvelerim: bölge + kavrumdan varsayılan tat profili, notalardan aroma etiketleri. Saf, test edilir.
import { regions } from '../../content/regions';
import type { FlavorTag, Region, RoastLevel, TasteVector } from '../../content/types';

export const ROAST_LABELS: Record<RoastLevel, string> = {
  light: 'Açık kavrum',
  medium: 'Orta kavrum',
  dark: 'Koyu kavrum',
};

export const ROAST_SHORT: Record<RoastLevel, string> = { light: 'Açık', medium: 'Orta', dark: 'Koyu' };

/** Bölgeden bağımsız yaygın işlemler. */
export const COMMON_PROCESSES = ['Yıkanmış', 'Natural', 'Honey'];

export const NEUTRAL_PROFILE: TasteVector = { acidity: 3, body: 3, sweetness: 3, bitterness: 3 };

export function getRegion(id: string | undefined): Region | undefined {
  return id ? regions.find((r) => r.id === id) : undefined;
}

const clamp = (n: number) => Math.max(1, Math.min(5, Math.round(n)));

/** Kavrum etkisi: açık → asidite +1, acılık −1; koyu → asidite −1, gövde +1, acılık +2, tatlılık −1. */
export function adjustForRoast(p: TasteVector, roast: RoastLevel): TasteVector {
  const d =
    roast === 'light'
      ? { acidity: 1, body: 0, sweetness: 0, bitterness: -1 }
      : roast === 'dark'
        ? { acidity: -1, body: 1, sweetness: -1, bitterness: 2 }
        : { acidity: 0, body: 0, sweetness: 0, bitterness: 0 };
  return {
    acidity: clamp(p.acidity + d.acidity),
    body: clamp(p.body + d.body),
    sweetness: clamp(p.sweetness + d.sweetness),
    bitterness: clamp(p.bitterness + d.bitterness),
  };
}

export interface BeanDefaults {
  profile: TasteVector;
  notes: string[];
  process?: string;
}

/** Bölgenin standart profili (kavruma göre ayarlı), tipik notaları ve ilk işlem yöntemi. Bölge yoksa nötr 3'ler. */
export function beanDefaultsForRegion(regionId: string | undefined, roast: RoastLevel): BeanDefaults {
  const r = getRegion(regionId);
  if (!r) return { profile: adjustForRoast(NEUTRAL_PROFILE, roast), notes: [] };
  return { profile: adjustForRoast(r.profile, roast), notes: [...r.typicalNotes], process: r.processes[0] };
}

/** Form için işlem seçenekleri: bölgenin yöntemleri + yaygın olanlar (tekrarsız, sıra korunur). */
export function processOptions(regionId: string | undefined): string[] {
  return [...new Set([...(getRegion(regionId)?.processes ?? []), ...COMMON_PROCESSES])];
}

const FLAVOR_KEYWORDS: [FlavorTag, string[]][] = [
  ['chocolatey', ['çikolata', 'kakao']],
  ['fruity', ['meyve', 'berry', 'üzüm', 'elma', 'şeftali', 'limon', 'greyfurt', 'mersini', 'böğürtlen', 'portakal', 'kiraz']],
  // Gövdeler: 'fındığı', 'fıstığı' gibi ünsüz yumuşamalı halleri de yakalasın.
  ['nutty', ['fındı', 'fıstı', 'badem', 'ceviz']],
  ['floral', ['yasemin', 'çiçek', 'bergamot']],
  ['caramel', ['karamel', 'şeker']],
  ['spicy', ['baharat', 'tarçın', 'karanfil']],
];

/** Serbest metin notalarını uygulamanın aroma etiketlerine eşler (sabit sırada, tekrarsız). */
export function flavorTagsForNotes(notes: string[]): FlavorTag[] {
  const text = notes.map((n) => n.toLocaleLowerCase('tr')).join(' | ');
  return FLAVOR_KEYWORDS.filter(([, words]) => words.some((w) => text.includes(w))).map(([tag]) => tag);
}
