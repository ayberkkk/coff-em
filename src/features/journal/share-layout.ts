// Paylaşım kartının saf yerleşim hesapları (canvas'tan bağımsız, test edilebilir).

export const CARD_W = 1080;
export const CARD_H = 1350;

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** object-fit: cover gibi: kaynak görselden hedef oranında, ortalanmış kırpma alanı. */
export function coverCrop(srcW: number, srcH: number, dstW: number, dstH: number): Rect {
  if (srcW <= 0 || srcH <= 0 || dstW <= 0 || dstH <= 0) return { x: 0, y: 0, w: Math.max(srcW, 0), h: Math.max(srcH, 0) };
  const srcRatio = srcW / srcH;
  const dstRatio = dstW / dstH;
  if (srcRatio > dstRatio) {
    const w = srcH * dstRatio;
    return { x: (srcW - w) / 2, y: 0, w, h: srcH };
  }
  const h = srcW / dstRatio;
  return { x: 0, y: (srcH - h) / 2, w: srcW, h };
}

/**
 * Metni `maxWidth`'e sığacak satırlara böler; `maxLines` aşılırsa son satır "…" ile kısaltılır.
 * Tek başına sığmayan uzun kelimeler harf harf bölünür.
 */
export function wrapText(text: string, maxWidth: number, measure: (s: string) => number, maxLines = Infinity): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  const pushWord = (word: string) => {
    const candidate = line ? `${line} ${word}` : word;
    if (measure(candidate) <= maxWidth) {
      line = candidate;
      return;
    }
    if (line) lines.push(line);
    line = '';
    if (measure(word) <= maxWidth) {
      line = word;
      return;
    }
    // Kelime tek başına sığmıyor: harf harf böl
    let chunk = '';
    for (const ch of word) {
      if (measure(chunk + ch) > maxWidth && chunk) {
        lines.push(chunk);
        chunk = ch;
      } else chunk += ch;
    }
    line = chunk;
  };
  for (const w of words) pushWord(w);
  if (line) lines.push(line);

  if (lines.length <= maxLines) return lines;
  const kept = lines.slice(0, maxLines);
  let last = kept[maxLines - 1];
  while (last && measure(`${last}…`) > maxWidth) last = last.slice(0, -1).trimEnd();
  kept[maxLines - 1] = `${last}…`;
  return kept;
}

export interface ChipPos {
  index: number;
  x: number;
  row: number;
}

/** Soldan sağa akan çipler; sığmayan alt satıra iner, `maxRows`'u aşanlar atılır. */
export function layoutChips(widths: number[], maxWidth: number, gap: number, maxRows = 2): ChipPos[] {
  const out: ChipPos[] = [];
  let x = 0;
  let row = 0;
  widths.forEach((w, index) => {
    const width = Math.min(w, maxWidth);
    if (x > 0 && x + width > maxWidth) {
      row += 1;
      x = 0;
    }
    if (row >= maxRows) return;
    out.push({ index, x, row });
    x += width + gap;
  });
  return out;
}

/** 5 köşeli yıldızın köşe noktaları (tepe yukarıda). */
export function starPoints(cx: number, cy: number, outer: number, inner = outer * 0.5): [number, number][] {
  const pts: [number, number][] = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  return pts;
}

const TR_MAP: Record<string, string> = { ç: 'c', ğ: 'g', ı: 'i', i̇: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' };

/** Dosya adı için Türkçe uyumlu slug: "Sabah Flat White'ı" → "sabah-flat-white-i". */
export function slugify(s: string): string {
  const slug = s
    .toLocaleLowerCase('tr-TR')
    .replace(/[çğıöşüâîû]|i̇/g, (c) => TR_MAP[c] ?? c)
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)
    .replace(/-+$/g, '');
  return slug || 'kahve';
}
