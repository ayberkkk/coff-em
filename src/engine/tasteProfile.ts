// Kullanıcının günlüğünden öğrenilen tat profili. Saf fonksiyonlar; veri parametre olarak gelir.
import type { Entry, FlavorTag, TasteVector } from '../content/types';

export interface TasteProfile {
  /** Puan ağırlıklı, 1-5 arasına sıkıştırılmış tat vektörü */
  vector: TasteVector;
  /** Puanla ağırlıklandırılmış en sevilen notlar (en fazla 3) */
  topTags: FlavorTag[];
  /** Favori işaretlenen içecekler (en sık olandan başlayarak) */
  favoriteDrinkIds: string[];
  /** Tüm kayıtların ortalama puanı */
  avgRating: number;
  /** Toplam kayıt sayısı */
  count: number;
  /** Profilin hesaplandığı, tat bilgisi olan kayıt sayısı */
  tastedCount: number;
}

/** Profil çıkarmak için gereken en az tat bilgili kayıt sayısı */
export const MIN_TASTED_ENTRIES = 3;
/** Ağırlık = puan - RATING_PIVOT → 1-2 puan profili ters yöne iter */
export const RATING_PIVOT = 2.5;
/** Tat ekseninin nötr orta noktası */
const NEUTRAL = 3;
const AXES = ['acidity', 'body', 'sweetness', 'bitterness'] as const;
/** İki 1-5 vektörü arasındaki en büyük öklid mesafesi: sqrt(4 * 4²) */
const MAX_DISTANCE = Math.sqrt(AXES.length * 16);

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const round2 = (v: number) => Math.round(v * 100) / 100;

export function computeTasteProfile(entries: Entry[]): TasteProfile | null {
  const tasted = entries.filter((e): e is Entry & { taste: TasteVector } => e.taste != null);
  if (tasted.length < MIN_TASTED_ENTRIES) return null;

  // Nötrden sapmaların ağırlıklı ortalaması: yüksek puan o yöne çeker, düşük puan uzaklaştırır.
  let weightSum = 0;
  const acc: TasteVector = { acidity: 0, body: 0, sweetness: 0, bitterness: 0 };
  for (const e of tasted) {
    const w = e.rating - RATING_PIVOT;
    weightSum += Math.abs(w);
    for (const axis of AXES) acc[axis] += w * (e.taste[axis] - NEUTRAL);
  }
  const vector = {} as TasteVector;
  for (const axis of AXES) vector[axis] = round2(clamp(NEUTRAL + acc[axis] / weightSum, 1, 5));

  const tagScore = new Map<FlavorTag, number>();
  for (const e of entries) {
    for (const tag of new Set(e.tags)) {
      tagScore.set(tag, (tagScore.get(tag) ?? 0) + (e.rating - RATING_PIVOT));
    }
  }
  const topTags = [...tagScore.entries()]
    .filter(([, s]) => s > 0)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 3)
    .map(([t]) => t);

  const favCount = new Map<string, number>();
  for (const e of entries) {
    if (e.favorite && e.drinkId) favCount.set(e.drinkId, (favCount.get(e.drinkId) ?? 0) + 1);
  }
  const favoriteDrinkIds = [...favCount.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([id]) => id);

  const avgRating = round2(entries.reduce((s, e) => s + e.rating, 0) / entries.length);

  return { vector, topTags, favoriteDrinkIds, avgRating, count: entries.length, tastedCount: tasted.length };
}

/** 1 = aynı, 0 = tam zıt (öklid mesafesine göre) */
export function similarity(a: TasteVector, b: TasteVector): number {
  let sq = 0;
  for (const axis of AXES) sq += (a[axis] - b[axis]) ** 2;
  return clamp(1 - Math.sqrt(sq) / MAX_DISTANCE, 0, 1);
}

const TAG_ADJ: Record<FlavorTag, string> = {
  chocolatey: 'çikolatamsı',
  fruity: 'meyvemsi',
  nutty: 'fındıksı',
  floral: 'çiçeksi',
  caramel: 'karamelimsi',
  spicy: 'baharatlı',
};

const HIGH = 3.5;
const LOW = 2.5;

const capitalize = (s: string) => s.charAt(0).toLocaleUpperCase('tr-TR') + s.slice(1);

/** Profili kısa, doğal Türkçe cümlelere çevirir. */
export function summarizeProfile(p: TasteProfile): string[] {
  const { acidity, body, sweetness, bitterness } = p.vector;
  const out: string[] = [];

  if (body >= HIGH && acidity <= LOW) out.push('Gövdeli, düşük asiditeli kahveleri seviyorsun.');
  else if (body >= HIGH && acidity >= HIGH) out.push('Gövdeli ama canlı asiditeli kahveler tam sana göre.');
  else if (body <= LOW && acidity >= HIGH) out.push('Hafif gövdeli, parlak asiditeli kahveleri seviyorsun.');
  else if (body <= LOW && acidity <= LOW) out.push('Hafif ve yumuşak içimli kahveleri tercih ediyorsun.');
  else if (body >= HIGH) out.push('Gövdeli, dolgun kahveleri seviyorsun.');
  else if (body <= LOW) out.push('Hafif gövdeli kahveleri tercih ediyorsun.');
  else if (acidity >= HIGH) out.push('Canlı, meyvemsi asiditeye bayılıyorsun.');
  else if (acidity <= LOW) out.push('Asiditesi düşük, yumuşak kahveler sana iyi geliyor.');

  if (p.topTags.length === 1) {
    out.push(`${capitalize(TAG_ADJ[p.topTags[0]])} notlara bayılıyorsun.`);
  } else if (p.topTags.length >= 2) {
    out.push(`${capitalize(TAG_ADJ[p.topTags[0]])} ve ${TAG_ADJ[p.topTags[1]]} notlara bayılıyorsun.`);
  }

  if (sweetness >= HIGH) out.push('Tatlı tarafın ağır basıyor.');
  if (bitterness >= HIGH) out.push('Acılıktan korkmuyorsun; sert içimler sana göre.');
  else if (bitterness <= 2) out.push('Acılığı pek sevmiyorsun.');

  if (p.avgRating >= 4) out.push('Kahvelerinden genelde çok memnunsun.');

  if (out.length === 0) out.push('Damak zevkin dengeli; her şeye açıksın.');
  return out;
}
