// Rehber için UI-yardımcıları: etiketler, istatistik çipleri, uzun bekleme tespiti.
// İçerik tiplerine dokunmaz; tarif verisinin özel durumlarını (espresso shot'ı, americano üstü su,
// hazır kahvede anlamsız öğütme, soğuk demlemedeki saatlik bekleme) burada yorumlar.
import type { Equipment, GrindSize, Recipe } from '../../../content/types';

export const equipmentLabels: Record<Equipment, string> = {
  cezve: 'Cezve',
  v60: 'V60',
  frenchpress: 'French Press',
  moka: 'Moka Pot',
  aeropress: 'AeroPress',
  espresso: 'Espresso',
  none: 'Ekipmansız',
};

/** Filtre çiplerinde gösterim sırası */
export const equipmentOrder: Equipment[] = ['cezve', 'v60', 'frenchpress', 'moka', 'aeropress', 'espresso', 'none'];

export const grindLabels: Record<GrindSize, string> = {
  'extra-fine': 'Çok ince öğütme',
  fine: 'İnce öğütme',
  'medium-fine': 'Orta-ince öğütme',
  medium: 'Orta öğütme',
  'medium-coarse': 'Orta-kalın öğütme',
  coarse: 'Kalın öğütme',
};

/** Öğütme bilgisi anlamlı mı? (hazır kahvede değil) */
export function showsGrind(recipe: Pick<Recipe, 'equipment'>): boolean {
  return recipe.equipment !== 'none';
}

/** Espresso makinesiyle yapılan tariflerde waterMl = shot verimi (gram). */
export function isShotBased(recipe: Pick<Recipe, 'equipment'>): boolean {
  return recipe.equipment === 'espresso';
}

/**
 * Üstüne eklenen sıcak su (americano tipi). İçerik verisinde waterMl bunu da kapsıyor;
 * burada ayrıştırıyoruz. Tanımsız ise üst su yok.
 */
const topUpWaterMl: Record<string, number> = {
  americano: 150,
  'moka-americano': 100,
};

export interface RecipeAmounts {
  coffeeG: number;
  /** Espresso tariflerinde shot verimi (gram) */
  shotG?: number;
  /** Demleme suyu (ml) — shot tabanlı tariflerde yok */
  brewWaterMl?: number;
  /** Sonradan eklenen sıcak su (ml) */
  topUpMl?: number;
  milkMl?: number;
}

/** Tarifin miktarlarını anlamlı parçalara ayırır (ölçeklemeden önce, 1 kişilik). */
export function recipeAmounts(recipe: Recipe): RecipeAmounts {
  const topUp = topUpWaterMl[recipe.id];
  const rest = topUp !== undefined ? Math.max(0, recipe.waterMl - topUp) : recipe.waterMl;
  const out: RecipeAmounts = { coffeeG: recipe.coffeeGrams };
  if (isShotBased(recipe)) out.shotG = rest;
  else out.brewWaterMl = rest;
  if (topUp !== undefined) out.topUpMl = topUp;
  if (recipe.milkMl) out.milkMl = recipe.milkMl;
  return out;
}

/** Sıcaklık çipi: düşük değerler "soğuk/oda sıcaklığı" su anlamına gelir. */
export function tempLabel(c: number): string {
  if (c <= 10) return `${c}°C · buz gibi`;
  if (c <= 25) return `${c}°C · soğuk su`;
  return `${c}°C`;
}

const longWaitRe = /(\d+(?:\s*[-–]\s*\d+)?)\s*saat/i;

/** "12-16 saat" gibi süresiz uzun bekleme adımlarını yakalar → "12-16 sa"; yoksa null. */
export function longWaitLabel(text: string): string | null {
  const m = longWaitRe.exec(text);
  return m ? `${m[1].replace(/\s+/g, '').replace('–', '-')} sa` : null;
}

/** Tarifteki ilk uzun bekleme (soğuk demleme gibi) */
export function recipeLongWait(recipe: Recipe): string | null {
  for (const s of recipe.steps) {
    if (s.seconds) continue;
    const l = longWaitLabel(s.text);
    if (l) return l;
  }
  return null;
}

/** 90 → "1:30", 40 → "0:40", 600 → "10:00" */
export function formatSeconds(totalSeconds: number): string {
  const s = Math.max(0, Math.ceil(totalSeconds));
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, '0')}`;
}

/** Adım çipi için kısa süre: 40 → "40 sn", 180 → "3 dk", 150 → "2 dk 30 sn" */
export function formatStepDuration(seconds: number): string {
  if (seconds < 60) return `${seconds} sn`;
  const m = Math.floor(seconds / 60);
  const r = seconds % 60;
  return r ? `${m} dk ${r} sn` : `${m} dk`;
}

export const difficultyLabels = { 1: 'Kolay', 2: 'Orta', 3: 'Usta işi' } as const;

/** Demleme hareketinin kısa adı (adım kicker'ı: "04 / 07 · Dökme"). 'other' → boş. */
export const stepActionLabels: Record<string, string> = {
  heat: 'Isıtma',
  grind: 'Öğütme',
  rinse: 'Islatma',
  'add-coffee': 'Kahve',
  bloom: 'Bloom',
  pour: 'Dökme',
  stir: 'Karıştırma',
  steep: 'Demlenme',
  press: 'Bastırma',
  'brew-espresso': 'Shot',
  'steam-milk': 'Süt',
  serve: 'Servis',
  'wait-long': 'Bekleme',
  other: '',
};

/**
 * Adım metnini serif başlık + gövde olarak böler: ilk cümle başlık, kalanı gövde.
 * "Bloom: 30 ml su dök. Gazı çıksın." → { title: "Bloom: 30 ml su dök.", body: "Gazı çıksın." }
 * Ondalık/kısaltma noktalarında bölmez (nokta + boşluk + büyük harf ister).
 */
export function splitStepText(text: string): { title: string; body: string } {
  const t = text.trim();
  const m = /^(.+?[.!?])\s+(?=[A-ZÇĞİÖŞÜ0-9"“])/u.exec(t);
  if (!m) return { title: t, body: '' };
  return { title: m[1], body: t.slice(m[0].length).trim() };
}
