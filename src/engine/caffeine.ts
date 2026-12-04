// Günlük kafein takibi. Gün sınırları yerel saate göre.
import type { Entry } from '../content/types';

export type CaffeineLevel = 'ok' | 'near' | 'over';

export interface CaffeineStatus {
  /** Sınırın yüzde kaçı (aşağı yuvarlanmış) */
  pct: number;
  level: CaffeineLevel;
  message: string;
}

/** Bu oranın (dahil) üstü "sınıra yakın" sayılır */
export const NEAR_THRESHOLD = 0.75;

export function isSameLocalDay(a: Date, b: Date): boolean {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

/** Verilen yerel günde içilen toplam kafein (mg) */
export function caffeineOnDay(entries: Entry[], day: Date): number {
  return entries.reduce((sum, e) => (isSameLocalDay(new Date(e.createdAt), day) ? sum + e.caffeineMg : sum), 0);
}

export function caffeineStatus(totalMg: number, limitMg: number): CaffeineStatus {
  const total = Math.max(0, Math.round(totalMg));
  const limit = Math.max(0, Math.round(limitMg));
  const ratio = limit > 0 ? total / limit : total > 0 ? Infinity : 0;
  const pct = Number.isFinite(ratio) ? Math.floor(ratio * 100) : 100;

  if (ratio > 1) {
    return {
      pct,
      level: 'over',
      message: `Bugünlük sınırı aştın (${total} / ${limit} mg). Biraz su ve koffeinsiz bir şeye ne dersin?`,
    };
  }
  if (ratio >= NEAR_THRESHOLD) {
    return {
      pct,
      level: 'near',
      message: `Sınıra yaklaşıyorsun: ${total} / ${limit} mg. Sıradaki kahve koffeinsiz olabilir.`,
    };
  }
  return {
    pct,
    level: 'ok',
    message: total === 0 ? 'Bugün henüz kafein almadın.' : `Gayet iyi gidiyorsun: ${total} / ${limit} mg.`,
  };
}
