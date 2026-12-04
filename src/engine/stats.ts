// Günlük istatistikleri: aylık özet ve ısı haritası. Tarihler yerel saate göre.
import type { Entry, Equipment, Recipe } from '../content/types';

export type Method = Exclude<Equipment, 'none'> | 'instant' | 'cafe';

export interface MonthStats {
  count: number;
  /** En sık yöntem: tarifin ekipmanı ('none' → 'instant') ya da kafe; veri yoksa null */
  topMethod: Method | null;
  /** Ortalama puan (2 ondalık); kayıt yoksa null */
  avgRating: number | null;
}

export interface HeatmapCell {
  /** Yerel tarih, 'YYYY-MM-DD' */
  date: string;
  count: number;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** Yerel saate göre 'YYYY-MM-DD' */
export function localDateKey(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function methodOf(entry: Entry, recipesById: Map<string, Recipe>): Method | null {
  if (entry.place.kind === 'cafe') return 'cafe';
  const recipe = entry.recipeId ? recipesById.get(entry.recipeId) : undefined;
  if (!recipe) return null;
  return recipe.equipment === 'none' ? 'instant' : recipe.equipment;
}

/** monthDate'in düştüğü yerel takvim ayının özeti. Tarifler ekipmanı çözmek için verilir. */
export function monthStats(entries: Entry[], monthDate: Date, recipes: Recipe[] = []): MonthStats {
  const y = monthDate.getFullYear();
  const m = monthDate.getMonth();
  const inMonth = entries.filter((e) => {
    const d = new Date(e.createdAt);
    return d.getFullYear() === y && d.getMonth() === m;
  });
  if (inMonth.length === 0) return { count: 0, topMethod: null, avgRating: null };

  const recipesById = new Map(recipes.map((r) => [r.id, r]));
  const counts = new Map<Method, number>();
  for (const e of inMonth) {
    const method = methodOf(e, recipesById);
    if (method) counts.set(method, (counts.get(method) ?? 0) + 1);
  }
  const top = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0];
  const avg = inMonth.reduce((s, e) => s + e.rating, 0) / inMonth.length;

  return { count: inMonth.length, topMethod: top ? top[0] : null, avgRating: Math.round(avg * 100) / 100 };
}

/** endDate dahil geriye doğru weeks*7 gün; eskiden yeniye sıralı. */
export function heatmap(entries: Entry[], endDate: Date, weeks = 12): HeatmapCell[] {
  const byDay = new Map<string, number>();
  for (const e of entries) {
    const key = localDateKey(new Date(e.createdAt));
    byDay.set(key, (byDay.get(key) ?? 0) + 1);
  }
  const days = Math.max(0, Math.floor(weeks * 7));
  const cells: HeatmapCell[] = [];
  for (let i = days - 1; i >= 0; i--) {
    // Yerel takvimle gün çıkarmak DST geçişlerinde de doğru kalır.
    const d = new Date(endDate.getFullYear(), endDate.getMonth(), endDate.getDate() - i);
    const key = localDateKey(d);
    cells.push({ date: key, count: byDay.get(key) ?? 0 });
  }
  return cells;
}
