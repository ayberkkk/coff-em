// Günlük listesi: filtre ve güne göre gruplama (saf).
import type { Entry } from '../../content/types';

export type JournalFilter = 'hepsi' | 'favoriler' | 'asla';

export const FILTERS: { value: JournalFilter; label: string }[] = [
  { value: 'hepsi', label: 'Hepsi' },
  { value: 'favoriler', label: 'Favoriler' },
  { value: 'asla', label: 'Bir daha asla' },
];

export function parseFilter(v: string | null | undefined): JournalFilter {
  return v === 'favoriler' || v === 'asla' ? v : 'hepsi';
}

export function applyFilter<T extends Pick<Entry, 'favorite' | 'neverAgain'>>(entries: T[], f: JournalFilter): T[] {
  if (f === 'favoriler') return entries.filter((e) => e.favorite);
  if (f === 'asla') return entries.filter((e) => e.neverAgain);
  return entries;
}

function dayKey(ts: number): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

function startOfDay(ts: number): number {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** "Bugün", "Dün", aksi halde "3 Aralık Çarşamba" (farklı yılsa "3 Aralık 2025 Çarşamba"). */
export function dayHeading(ts: number, now: number = Date.now()): string {
  const today = startOfDay(now);
  const day = startOfDay(ts);
  // Gün farkı (DST'ye dayanıklı yuvarlama)
  const diff = Math.round((today - day) / 86_400_000);
  if (diff === 0) return 'Bugün';
  if (diff === 1) return 'Dün';
  const d = new Date(ts);
  const sameYear = d.getFullYear() === new Date(now).getFullYear();
  const parts = new Intl.DateTimeFormat('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: sameYear ? undefined : 'numeric',
    weekday: 'long',
  }).formatToParts(d);
  const get = (t: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === t)?.value;
  return [get('day'), get('month'), get('year'), get('weekday')].filter(Boolean).join(' ');
}

export function timeLabel(ts: number): string {
  return new Intl.DateTimeFormat('tr-TR', { hour: '2-digit', minute: '2-digit' }).format(ts);
}

export function fullDateLabel(ts: number): string {
  return new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }).format(ts);
}

export interface DayGroup<T> {
  key: string;
  heading: string;
  entries: T[];
}

/** Kayıtları (yeniden eskiye sıralı varsayılır) günlere böler; sıra korunur. */
export function groupByDay<T extends Pick<Entry, 'createdAt'>>(entries: T[], now: number = Date.now()): DayGroup<T>[] {
  const groups: DayGroup<T>[] = [];
  let cur: DayGroup<T> | undefined;
  for (const e of entries) {
    const key = dayKey(e.createdAt);
    if (!cur || cur.key !== key) {
      cur = { key, heading: dayHeading(e.createdAt, now), entries: [] };
      groups.push(cur);
    }
    cur.entries.push(e);
  }
  return groups;
}
