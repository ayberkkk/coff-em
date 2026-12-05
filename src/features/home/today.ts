// "Bugün" ekranı için saf yardımcılar: günün önerisi girdisi, uyum yüzdesi, üst etiket.
import type { Entry, Equipment, Mood } from '../../content/types';
import { dayPart, isSameLocalDay, type SuggestInput } from '../../engine';
import { EQUIPMENT } from '../suggest/query';
import type { PantryItem } from '../../content/pantry';

/** Günün saatine göre varsayılan ruh hali: sabah uyan, gün içi keyif, akşam hafif. */
export function moodFor(now: Date): Mood {
  const part = dayPart(now);
  if (part === 'morning') return 'wake';
  if (part === 'evening') return 'light';
  return 'enjoy';
}

/**
 * Soru sormadan günün önerisi için girdi. Ekipman: kayıtlı → bu cihazda son seçilen → hepsi.
 * Süt serbest; sabah 5 dk, diğer saatlerde acele yok.
 */
export function todayInput(
  now: Date,
  owned: readonly Equipment[] | undefined,
  lastPicked: readonly Equipment[] | null,
  pantry?: readonly PantryItem[] | null,
): SuggestInput {
  // Mutfak soruldaysa (pantry != null) ekipman listesi kesindir: boşsa "ekipmansız".
  const equipment = owned?.length ? [...owned] : pantry ? ['none' as const] : lastPicked?.length ? [...lastPicked] : [...EQUIPMENT];
  return {
    pantry,
    mood: moodFor(now),
    milk: 'any',
    time: dayPart(now) === 'morning' ? 5 : 'relaxed',
    equipment,
  };
}

/** Motor skorunu okunur bir "uyum" yüzdesine çevirir (monoton, 50–99). */
export function matchPct(score: number): number {
  const p = 100 / (1 + Math.exp(-score / 2.5));
  return Math.min(99, Math.max(50, Math.round(p)));
}

const WEEKDAYS = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];

/** "Cumartesi sabahı" — gün + günün bölümü. */
export function dayLabel(now: Date): string {
  const h = now.getHours();
  const part = h >= 5 && h < 11 ? 'sabahı' : h >= 11 && h < 15 ? 'öğlesi' : h >= 15 && h < 18 ? 'öğleden sonrası' : h >= 18 && h < 23 ? 'akşamı' : 'gecesi';
  // 00-05 arası hâlâ önceki günün gecesi sayılır
  const day = h < 5 ? (now.getDay() + 6) % 7 : now.getDay();
  return `${WEEKDAYS[day]} ${part}`;
}

/** Bugünün kayıtları, eskiden yeniye. */
export function todaysEntries(entries: readonly Entry[], now: Date): Entry[] {
  return entries.filter((e) => isSameLocalDay(new Date(e.createdAt), now)).sort((a, b) => a.createdAt - b.createdAt);
}

/** "07:40" */
export const clock = (t: number) => {
  const d = new Date(t);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};
