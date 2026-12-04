// "Oranı ayarla": tarifi 1-3 kişiye (fincana) ölçekleyen saf fonksiyonlar.
import type { Recipe } from '../../../content/types';
import { recipeAmounts, type RecipeAmounts } from './recipeMeta';

export const MIN_SERVINGS = 1;
export const MAX_SERVINGS = 3;

export function clampServings(n: unknown): number {
  const v = typeof n === 'string' ? Number.parseInt(n, 10) : typeof n === 'number' ? Math.round(n) : NaN;
  if (!Number.isFinite(v)) return MIN_SERVINGS;
  return Math.min(MAX_SERVINGS, Math.max(MIN_SERVINGS, v));
}

/** Gram: tam sayı (10 g altı için 0,5 hassasiyet) */
export function roundGrams(g: number): number {
  return g < 10 ? Math.round(g * 2) / 2 : Math.round(g);
}

/** ml: 50 ve üstünde 5'in katına, altında tam sayıya */
export function roundMl(ml: number): number {
  return ml >= 50 ? Math.round(ml / 5) * 5 : Math.round(ml);
}

/** Kaşık/fincan gibi sayılar: 0,5 hassasiyet */
export function roundCount(n: number): number {
  return Math.round(n * 2) / 2;
}

/** Türkçe ondalık: 1.5 → "1,5" */
export function formatNum(n: number): string {
  return Number.isInteger(n) ? String(n) : n.toFixed(1).replace('.', ',');
}

export function scaleAmounts(recipe: Recipe, servings: number): RecipeAmounts {
  const k = clampServings(servings);
  const a = recipeAmounts(recipe);
  return {
    coffeeG: roundGrams(a.coffeeG * k),
    shotG: a.shotG !== undefined ? roundGrams(a.shotG * k) : undefined,
    brewWaterMl: a.brewWaterMl !== undefined ? roundMl(a.brewWaterMl * k) : undefined,
    topUpMl: a.topUpMl !== undefined ? roundMl(a.topUpMl * k) : undefined,
    milkMl: a.milkMl !== undefined ? roundMl(a.milkMl * k) : undefined,
  };
}

type UnitKind = 'g' | 'ml' | 'count';
const units: [string, UnitKind][] = [
  ['ml', 'ml'],
  ['gr', 'g'],
  ['g', 'g'],
  ['tepeleme tatlı kaşığı', 'count'],
  ['tatlı kaşığı', 'count'],
  ['yemek kaşığı', 'count'],
  ['çay kaşığı', 'count'],
  ['fincan', 'count'],
];
const num = String.raw`\d+(?:[.,]\d+)?`;
// Birimden sonra harf gelmemeli (Türkçe harfler dahil) — "2 gece" gibi eşleşmeleri engeller.
const scaleRe = new RegExp(
  String.raw`(${num})(?:\s*[-–]\s*(${num}))?(\s*)(${units.map(([u]) => u).join('|')})(?![A-Za-zÇĞİÖŞÜçğıöşü])`,
  'g',
);

const parse = (s: string) => Number.parseFloat(s.replace(',', '.'));

function scaleOne(v: number, kind: UnitKind, k: number): string {
  const x = v * k;
  return formatNum(kind === 'g' ? roundGrams(x) : kind === 'ml' ? roundMl(x) : roundCount(x));
}

/**
 * Metin içindeki "15 g", "250 ml'ye", "80-150 ml", "1 tatlı kaşığı" gibi miktarları ölçekler.
 * Süre, sıcaklık ve santimetre gibi değerlere dokunmaz.
 */
export function scaleText(text: string, servings: number): string {
  const k = clampServings(servings);
  if (k === 1) return text;
  return text.replace(scaleRe, (_m, a: string, b: string | undefined, sp: string, unit: string) => {
    const kind = units.find(([u]) => u === unit)![1];
    const first = scaleOne(parse(a), kind, k);
    const second = b !== undefined ? `-${scaleOne(parse(b), kind, k)}` : '';
    return `${first}${second}${sp}${unit}`;
  });
}
