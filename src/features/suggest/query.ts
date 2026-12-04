// "Bugün ne içsek?" girdisinin URL ile gidiş-dönüşü. URL tek doğruluk kaynağı: geri/yenile çalışsın.
import type { Equipment, MilkPref, Mood, TimePref } from '../../content/types';
import type { SuggestInput } from '../../engine';

export const MOODS: readonly Mood[] = ['wake', 'enjoy', 'light', 'sweet'];
export const MILKS: readonly MilkPref[] = ['yes', 'no', 'any'];
export const TIMES: readonly TimePref[] = [2, 5, 'relaxed'];
/** 'none' hariç gerçek ekipmanlar, soru ekranındaki sırayla */
export const EQUIPMENT: readonly Exclude<Equipment, 'none'>[] = ['cezve', 'frenchpress', 'v60', 'moka', 'espresso', 'aeropress'];

const isMood = (v: unknown): v is Mood => MOODS.includes(v as Mood);
const isMilk = (v: unknown): v is MilkPref => MILKS.includes(v as MilkPref);
const isEquipment = (v: string): v is Equipment => v === 'none' || EQUIPMENT.includes(v as Exclude<Equipment, 'none'>);

export function parseTime(v: string | null): TimePref | null {
  if (v === '2') return 2;
  if (v === '5') return 5;
  if (v === 'relaxed') return 'relaxed';
  return null;
}

/**
 * "v60,cezve" → ['cezve','v60'] (kanonik sırada, tekrarsız). Bilinmeyen değer varsa null.
 * 'none' tek başına geçerlidir; başka ekipmanla birlikteyse 'none' yok sayılır.
 * Boş dize/null → [] (çağıran 'hiç seçilmedi' olarak yorumlar).
 */
export function parseEquipmentList(v: string | null | undefined): Equipment[] | null {
  if (v == null) return [];
  const parts = v.split(',').map((s) => s.trim()).filter(Boolean);
  if (!parts.every(isEquipment)) return null;
  const set = new Set(parts as Equipment[]);
  const real = EQUIPMENT.filter((e) => set.has(e));
  if (real.length) return real;
  return set.has('none') ? ['none'] : [];
}

/** Sorgu dizesinden girdi; eksik/geçersizse null. */
export function parseSuggestQuery(params: URLSearchParams): SuggestInput | null {
  const mood = params.get('mood');
  const milk = params.get('milk');
  const time = parseTime(params.get('time'));
  const equipment = parseEquipmentList(params.get('eq'));
  if (!isMood(mood) || !isMilk(milk) || time == null || equipment == null || equipment.length === 0) return null;
  return { mood, milk, time, equipment };
}

export function serializeSuggestQuery(input: SuggestInput): string {
  const eq = parseEquipmentList(input.equipment.join(',')) ?? [];
  const p = new URLSearchParams({
    mood: input.mood,
    milk: input.milk,
    time: String(input.time),
    eq: (eq.length ? eq : ['none']).join(','),
  });
  // virgülü okunur bırak: /oner/sonuc?...&eq=v60,cezve
  return p.toString().replace(/%2C/g, ',');
}

/** Ekipman çipine dokunma: "Hiçbiri" diğerleriyle birlikte seçilemez. */
export function toggleEquipment(current: Equipment[], tapped: Equipment): Equipment[] {
  if (tapped === 'none') return current.includes('none') ? [] : ['none'];
  const withoutNone = current.filter((e) => e !== 'none');
  const next = withoutNone.includes(tapped) ? withoutNone.filter((e) => e !== tapped) : [...withoutNone, tapped];
  return EQUIPMENT.filter((e) => next.includes(e));
}
