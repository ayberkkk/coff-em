// /ben ekranı için saf biçimlendirme ve yardımcılar.
import type { Entry, FlavorTag } from '../../content/types';
import { heatmap, type HeatmapCell, type Method } from '../../engine';
import { SyncError } from '../../db/sync';

export const METHOD_LABELS: Record<Method, string> = {
  cezve: 'Cezve',
  frenchpress: 'French press',
  v60: 'V60',
  moka: 'Moka pot',
  espresso: 'Espresso makinesi',
  aeropress: 'Aeropress',
  instant: 'Hazır kahve',
  cafe: 'Kafede',
};

export const TAG_LABELS: Record<FlavorTag, string> = {
  chocolatey: 'Çikolata',
  fruity: 'Meyve',
  nutty: 'Fındık',
  floral: 'Çiçek',
  caramel: 'Karamel',
  spicy: 'Baharat',
};

const oneDecimal = new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
export const formatOneDecimal = (n: number) => oneDecimal.format(n);

export const MONTHS_TR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
/** Pazartesiden başlayarak */
export const WEEKDAYS_TR = ['Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar'];
export const WEEKDAY_INITIALS_TR = ['P', 'S', 'Ç', 'P', 'C', 'C', 'P'];

/** 'YYYY-MM-DD' → '3 Aralık' */
export function dayLabel(dateKey: string): string {
  const [, m, d] = dateKey.split('-').map(Number);
  return `${d} ${MONTHS_TR[m - 1]}`;
}

/** Pazartesi = 0 … Pazar = 6 */
export const mondayIndex = (d: Date) => (d.getDay() + 6) % 7;

/** 0 → krem, 4+ → espresso */
export function heatLevel(count: number): 0 | 1 | 2 | 3 | 4 {
  return Math.max(0, Math.min(4, Math.floor(count))) as 0 | 1 | 2 | 3 | 4;
}

export interface HeatGridCell extends HeatmapCell {
  level: 0 | 1 | 2 | 3 | 4;
  title: string;
}

export interface HeatGrid {
  /** Sütun sütun (her sütun Pzt→Paz bir hafta); gelecekteki günler null */
  columns: (HeatGridCell | null)[][];
  /** Her sütun için, ay o sütunda başlıyorsa kısa ay adı */
  monthLabels: (string | null)[];
  total: number;
}

/** Pazartesiyle başlayan `weeks` haftalık takvim; son sütun bu hafta. */
export function buildHeatGrid(entries: Entry[], today: Date, weeks = 12): HeatGrid {
  const daysThisWeek = mondayIndex(today) + 1;
  const need = (weeks - 1) * 7 + daysThisWeek;
  const cells = heatmap(entries, today, weeks + 1).slice(-need);
  const columns: (HeatGridCell | null)[][] = [];
  const monthLabels: (string | null)[] = [];
  let total = 0;
  for (let w = 0; w < weeks; w++) {
    const col: (HeatGridCell | null)[] = [];
    for (let i = 0; i < 7; i++) {
      const c = cells[w * 7 + i];
      if (!c) {
        col.push(null);
        continue;
      }
      total += c.count;
      col.push({ ...c, level: heatLevel(c.count), title: `${dayLabel(c.date)}: ${c.count ? `${c.count} kahve` : 'kahve yok'}` });
    }
    columns.push(col);
    // İlk sütun ve ayın 1'ini içeren sütunlar ay adını taşır.
    const anchor = col.find((c) => c && Number(c.date.slice(8)) === 1) ?? (w === 0 ? col[0] : null);
    monthLabels.push(anchor ? MONTHS_TR[Number(anchor.date.slice(5, 7)) - 1].slice(0, 3) : null);
  }
  return { columns, monthLabels, total };
}

/** "az önce", "5 dk önce", "2 saat önce", "dün", "3 gün önce" */
export function relativeTimeTr(then: number, now: number): string {
  const s = Math.max(0, Math.round((now - then) / 1000));
  if (s < 60) return 'az önce';
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} dk önce`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} saat önce`;
  const d = Math.floor(h / 24);
  if (d === 1) return 'dün';
  if (d < 30) return `${d} gün önce`;
  const dt = new Date(then);
  return `${dt.getDate()} ${MONTHS_TR[dt.getMonth()]}`;
}

/** Kalan süre → '09:41' */
export function countdown(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export const SYNC_MSG = {
  badCode: 'Kod geçersiz ya da süresi dolmuş.',
  offline: 'İnternet yok gibi, sonra tekrar dene.',
  generic: 'Bir şeyler ters gitti, birazdan tekrar dene.',
  accountDevice: 'Bu cihaz hesabına bağlı. Diğer cihazda hesabınla giriş yapman yeterli.',
} as const;

export function syncErrorMessage(err: unknown, online = true): string {
  if (err instanceof SyncError) {
    if (err.code === 'account_device') return SYNC_MSG.accountDevice;
    if (err.status === 400 || err.status === 404 || err.status === 410) return SYNC_MSG.badCode;
    return SYNC_MSG.generic;
  }
  // fetch ağ hatasında TypeError atar
  if (!online || err instanceof TypeError) return SYNC_MSG.offline;
  return SYNC_MSG.generic;
}

/** Elle yazılan kodu normalize eder: büyük harf, boşlukları at. */
export function normalizeCode(raw: string): string {
  return raw.toUpperCase().replace(/\s+/g, '');
}

// ---------- Ben başlığı ve özet ----------

const BACK_VOWELS = 'aıou';
const VOWELS = 'aeıioöuü';

/** Türkçe tamlayan eki: "Ayberk" → "Ayberk'in", "Ayşe" → "Ayşe'nin", "Oğuz" → "Oğuz'un". */
export function possessive(name: string): string {
  const n = name.trim();
  if (!n) return n;
  const lower = n.toLocaleLowerCase('tr-TR');
  const last = [...lower].reverse().find((ch) => VOWELS.includes(ch));
  const v = !last ? 'i' : BACK_VOWELS.includes(last) ? (last === 'a' || last === 'ı' ? 'ı' : 'u') : last === 'e' || last === 'i' ? 'i' : 'ü';
  const endsWithVowel = VOWELS.includes(lower[lower.length - 1]);
  return `${n}'${endsWithVowel ? 'n' : ''}${v}n`;
}

const dayNumber = (t: number | Date) => {
  const d = new Date(t);
  return Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000);
};

/** Bugün (ya da bugün henüz kayıt yoksa dün) biten ardışık gün serisi. */
export function currentStreak(entries: Entry[], now: Date): number {
  const days = new Set(entries.map((e) => dayNumber(e.createdAt)));
  let d = dayNumber(now);
  if (!days.has(d)) d -= 1;
  let run = 0;
  while (days.has(d)) {
    run++;
    d--;
  }
  return run;
}

/** Farklı kahve sayısı: içecek kimliği, yoksa ad (büyük/küçük harf duyarsız). */
export function distinctCoffees(entries: Entry[]): number {
  return new Set(entries.map((e) => e.drinkId ?? e.name.trim().toLocaleLowerCase('tr-TR'))).size;
}

/** Bölge başına fincan sayısı, çoktan aza (eşitlikte ilk görülen önce). */
export function regionTally(entries: Entry[]): { id: string; count: number }[] {
  const m = new Map<string, number>();
  for (const e of entries) if (e.regionId) m.set(e.regionId, (m.get(e.regionId) ?? 0) + 1);
  return [...m].map(([id, count]) => ({ id, count })).sort((a, b) => b.count - a.count);
}
