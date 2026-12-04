// Tat çarkı için saf geometri ve veri (SVG'den bağımsız, test edilebilir).
import type { FlavorTag } from '../../content/types';

const r2 = (n: number) => Math.round(n * 100) / 100;

/** Açı derece cinsinden; 0° = saat 12, saat yönünde artar. */
export function polar(cx: number, cy: number, r: number, deg: number): [number, number] {
  const a = (deg * Math.PI) / 180;
  return [r2(cx + r * Math.sin(a)), r2(cy - r * Math.cos(a))];
}

/** Halka dilimi (annular sector): r0 iç, r1 dış yarıçap; a0 → a1 saat yönünde. */
export function annularSector(cx: number, cy: number, r0: number, r1: number, a0: number, a1: number): string {
  const sweep = a1 - a0;
  if (sweep <= 0) throw new Error('a1 > a0 olmalı');
  if (sweep >= 360) {
    // Tam halka: iki yarım yay + iç delik (evenodd).
    const ring = (r: number) => {
      const [x0, y0] = polar(cx, cy, r, 0);
      const [x1, y1] = polar(cx, cy, r, 180);
      return `M${x0} ${y0}A${r} ${r} 0 1 1 ${x1} ${y1}A${r} ${r} 0 1 1 ${x0} ${y0}Z`;
    };
    return ring(r1) + ring(r0);
  }
  const large = sweep > 180 ? 1 : 0;
  const [ox0, oy0] = polar(cx, cy, r1, a0);
  const [ox1, oy1] = polar(cx, cy, r1, a1);
  const [ix1, iy1] = polar(cx, cy, r0, a1);
  const [ix0, iy0] = polar(cx, cy, r0, a0);
  return (
    `M${ox0} ${oy0}A${r1} ${r1} 0 ${large} 1 ${ox1} ${oy1}` +
    `L${ix1} ${iy1}A${r0} ${r0} 0 ${large} 0 ${ix0} ${iy0}Z`
  );
}

/**
 * Metin yolu için yay. Alt yarıdaki yaylar ters yönde çizilir ki yazı baş aşağı durmasın
 * (soldan sağa okunur).
 */
export function textArc(cx: number, cy: number, r: number, a0: number, a1: number): string {
  const flip = isBottom((a0 + a1) / 2);
  const large = a1 - a0 > 180 ? 1 : 0;
  const [sx, sy] = polar(cx, cy, r, flip ? a1 : a0);
  const [ex, ey] = polar(cx, cy, r, flip ? a0 : a1);
  return `M${sx} ${sy}A${r} ${r} 0 ${large} ${flip ? 0 : 1} ${ex} ${ey}`;
}

/** Açı (0=üst) çemberin alt yarısında mı? (90°–270° arası, uçlar hariç) */
export function isBottom(deg: number): boolean {
  const d = ((deg % 360) + 360) % 360;
  return d > 90 && d < 270;
}

export interface Slice {
  index: number;
  a0: number;
  a1: number;
  mid: number;
}

/**
 * n eşit dilim; aralarında `gap` derece boşluk. İlk dilimin ortası `start` açısında
 * (varsayılan 0 = tam üst).
 */
export function slices(n: number, gap = 0, start = 0): Slice[] {
  const step = 360 / n;
  return Array.from({ length: n }, (_, i) => {
    const mid = start + i * step;
    return { index: i, a0: mid - step / 2 + gap / 2, a1: mid + step / 2 - gap / 2, mid };
  });
}

/** Bir dilimi k alt dilime böler (alt notalar halkası için). */
export function subdivide(a0: number, a1: number, k: number, gap = 0): { a0: number; a1: number; mid: number }[] {
  const step = (a1 - a0) / k;
  return Array.from({ length: k }, (_, i) => {
    const s = a0 + i * step;
    return { a0: s + gap / 2, a1: s + step - gap / 2, mid: s + step / 2 };
  });
}

/** Seçimi aç/kapa; sıra çarktaki sırayı korur. */
export function toggleTag(value: FlavorTag[], tag: FlavorTag): FlavorTag[] {
  const set = new Set(value);
  if (set.has(tag)) set.delete(tag);
  else set.add(tag);
  return FLAVOR_FAMILIES.map((f) => f.id).filter((id) => set.has(id));
}

export function centerLabel(count: number): string {
  return count > 0 ? `${count} nota` : 'Dokun, seç';
}

export interface FlavorFamily {
  id: FlavorTag;
  label: string;
  /** Seçili dolgu */
  hue: string;
  /** Seçili değilken soluk dolgu */
  tint: string;
  /** Seçiliyken metin/ikon rengi */
  onHue: string;
  /** Dekoratif alt notalar (yalnızca gösterim) */
  notes: string[];
}

/** Çark sırası: komşu renkler birbirinden ayrışsın (berry → crema → kiremit → kakao → adaçayı → mürdüm). */
export const FLAVOR_FAMILIES: FlavorFamily[] = [
  { id: 'fruity', label: 'Meyvemsi', hue: '#B4393F', tint: '#F6DEDD', onHue: '#FFFFFF', notes: ['çilek', 'limon', 'elma'] },
  { id: 'caramel', label: 'Karamel', hue: '#F2B45A', tint: '#FCEFD9', onHue: '#2A1C14', notes: ['bal', 'şeker kamışı'] },
  { id: 'spicy', label: 'Baharatlı', hue: '#B8461F', tint: '#FCE6DA', onHue: '#FFFFFF', notes: ['tarçın', 'karabiber'] },
  { id: 'chocolatey', label: 'Çikolatamsı', hue: '#6B3A1E', tint: '#EBDDD2', onHue: '#FFFFFF', notes: ['kakao', 'bitter'] },
  { id: 'nutty', label: 'Fındıksı', hue: '#2F6B4B', tint: '#DFF0E5', onHue: '#FFFFFF', notes: ['fındık', 'badem'] },
  { id: 'floral', label: 'Çiçeksi', hue: '#8A5A83', tint: '#EFE3EC', onHue: '#FFFFFF', notes: ['yasemin', 'gül'] },
];
