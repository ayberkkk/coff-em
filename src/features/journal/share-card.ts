// 4:5 paylaşım kartı (1080×1350) canvas çizimi. Yerleşim matematiği share-layout.ts'de.
import type { Entry } from '../../content/types';
import { cardTags, placeLabel } from './labels';
import { fullDateLabel } from './list';
import { CARD_H, CARD_W, coverCrop, layoutChips, starPoints, wrapText } from './share-layout';

const C = {
  surface: '#FAF7F2',
  lowest: '#FFFFFF',
  high: '#E6DDD2',
  highest: '#E2D8CC',
  outlineVariant: '#E2D8CC',
  primary: '#2A1C14',
  onVariant: '#6B5F56',
  secondary: '#B8461F',
  crema: '#F2B45A',
  espresso: '#3D2A1F',
};

const SERIF = '"Fraunces Variable", Georgia, serif';
const SANS = '"DM Sans Variable", system-ui, sans-serif';
const F = {
  title: `600 64px ${SERIF}`,
  meta: `500 34px ${SANS}`,
  chip: `500 32px ${SANS}`,
  wordmark: `italic 700 52px ${SERIF}`,
  by: `500 32px ${SANS}`,
};

/** Kart fontlarının yüklenmesini bekle (yoksa canvas yedek fonta düşer). */
export async function loadCardFonts(): Promise<void> {
  if (typeof document === 'undefined' || !document.fonts) return;
  await Promise.all(
    [F.title, F.wordmark, F.meta, F.chip, `600 32px ${SANS}`].map((f) => document.fonts.load(f, "Coff'em ĞŞİçöü★").catch(() => [])),
  );
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, fill: string) {
  const pts = starPoints(cx, cy, r, r * 0.48);
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.lineJoin = 'round';
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = r * 0.18;
  ctx.strokeStyle = fill;
  ctx.stroke();
}

/** Fotoğraf yoksa: sade, sıcak bir zemin ve hafif çekirdek-nokta deseni (çizim yok). */
function drawPlain(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, C.high);
  g.addColorStop(1, C.crema);
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = 'rgba(61,42,31,0.10)';
  const step = 56;
  for (let yy = y + step / 2, row = 0; yy < y + h; yy += step, row++) {
    for (let xx = x + (row % 2 ? step : step / 2); xx < x + w; xx += step) {
      ctx.beginPath();
      ctx.ellipse(xx, yy, 9, 6, row % 2 ? 0.6 : -0.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export interface CardInput {
  entry: Pick<Entry, 'name' | 'rating' | 'tags' | 'taste' | 'place' | 'createdAt'>;
  /** Kaydın fotoğrafı ya da (yoksa) içeceğin fotoğrafı. Yoksa sade zemin. */
  photo?: CanvasImageSource & { width: number; height: number };
}

export function drawShareCard(canvas: HTMLCanvasElement, { entry, photo }: CardInput): void {
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas 2d yok');

  const PAD = 72;
  const innerW = CARD_W - PAD * 2;
  ctx.fillStyle = C.surface;
  ctx.fillRect(0, 0, CARD_W, CARD_H);
  ctx.textBaseline = 'alphabetic';

  // --- Alttan yukarı yerleşim ---
  const bottom = CARD_H - PAD;
  const footerTop = bottom - 88;

  // Çipler
  const tags = cardTags(entry, 4);
  ctx.font = F.chip;
  const CHIP_H = 64;
  const CHIP_PX = 32;
  const CHIP_GAP = 14;
  const chipWidths = tags.map((t) => ctx.measureText(t).width + CHIP_PX * 2);
  const chips = layoutChips(chipWidths, innerW, CHIP_GAP, 2);
  const chipRows = chips.length ? Math.max(...chips.map((c) => c.row)) + 1 : 0;
  const chipsH = chipRows ? chipRows * CHIP_H + (chipRows - 1) * CHIP_GAP : 0;
  const chipsTop = footerTop - 32 - chipsH;

  // Yer · tarih
  const metaH = 44;
  const metaTop = (chipRows ? chipsTop - 24 : footerTop - 32) - metaH;

  // Başlık + yıldızlar
  const STAR_R = 22;
  const STAR_STEP = 50;
  const starsW = STAR_STEP * 4 + STAR_R * 2;
  ctx.font = F.title;
  const LINE_H = 76;
  const titleLines = wrapText(entry.name, innerW - starsW - 32, (s) => ctx.measureText(s).width, 2);
  const titleTop = metaTop - 16 - titleLines.length * LINE_H;

  // Fotoğraf alanı
  const photoTop = PAD;
  const photoH = titleTop - 40 - photoTop;
  ctx.save();
  roundRect(ctx, PAD, photoTop, innerW, photoH, 48);
  ctx.clip();
  if (photo && photo.width > 0) {
    const r = coverCrop(photo.width, photo.height, innerW, photoH);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(photo, r.x, r.y, r.w, r.h, PAD, photoTop, innerW, photoH);
  } else {
    drawPlain(ctx, PAD, photoTop, innerW, photoH);
  }
  ctx.restore();
  roundRect(ctx, PAD, photoTop, innerW, photoH, 48);
  ctx.strokeStyle = 'rgba(59,36,22,0.10)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Başlık
  ctx.fillStyle = C.primary;
  ctx.font = F.title;
  titleLines.forEach((line, i) => ctx.fillText(line, PAD, titleTop + 58 + i * LINE_H));

  // Yıldızlar (ilk satırla hizalı, sağda)
  const starCy = titleTop + 36;
  for (let i = 0; i < 5; i++) {
    const cx = CARD_W - PAD - starsW + STAR_R + i * STAR_STEP;
    drawStar(ctx, cx, starCy, STAR_R, i < entry.rating ? C.secondary : C.highest);
  }

  // Meta
  ctx.font = F.meta;
  ctx.fillStyle = C.onVariant;
  const meta = `${placeLabel(entry)} · ${fullDateLabel(entry.createdAt)}`;
  const metaLine = wrapText(meta, innerW, (s) => ctx.measureText(s).width, 1)[0] ?? '';
  ctx.fillText(metaLine, PAD, metaTop + 34);

  // Çipler
  ctx.font = F.chip;
  for (const c of chips) {
    const w = Math.min(chipWidths[c.index], innerW);
    const cx = PAD + c.x;
    const cy = chipsTop + c.row * (CHIP_H + CHIP_GAP);
    ctx.fillStyle = C.high;
    roundRect(ctx, cx, cy, w, CHIP_H, CHIP_H / 2);
    ctx.fill();
    ctx.fillStyle = C.primary;
    const label = wrapText(tags[c.index], w - CHIP_PX * 2, (s) => ctx.measureText(s).width, 1)[0] ?? '';
    ctx.fillText(label, cx + CHIP_PX, cy + 43);
  }

  // Alt bilgi
  ctx.strokeStyle = C.outlineVariant;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(PAD, footerTop);
  ctx.lineTo(CARD_W - PAD, footerTop);
  ctx.stroke();
  ctx.fillStyle = C.primary;
  ctx.font = F.wordmark;
  ctx.fillText("Coff'em", PAD, bottom - 10);
  ctx.font = F.by;
  ctx.fillStyle = C.onVariant;
  ctx.textAlign = 'right';
  ctx.fillText('by wutify', CARD_W - PAD, bottom - 14);
  ctx.textAlign = 'left';
}

export function canvasToPng(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((res, rej) => canvas.toBlob((b) => (b ? res(b) : rej(new Error('PNG üretilemedi'))), 'image/png'));
}

/** Aynı kökenli bir fotoğrafı (/photos/…) canvas'a çizilebilir görsel olarak yükler; olmazsa undefined. */
export function loadCardImage(src: string | undefined): Promise<HTMLImageElement | undefined> {
  if (!src) return Promise.resolve(undefined);
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img.naturalWidth > 0 ? img : undefined);
    img.onerror = () => resolve(undefined);
    img.src = src;
  });
}
