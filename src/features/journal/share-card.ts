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

/** Fotoğraf yoksa: üstten görünüşte latte fincanı, kalp desen ve dağınık çekirdekler. */
function drawIllustration(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, art?: CanvasImageSource) {
  const g = ctx.createRadialGradient(x + w * 0.35, y + h * 0.3, 20, x + w / 2, y + h / 2, Math.max(w, h) * 0.75);
  g.addColorStop(0, C.lowest);
  g.addColorStop(0.55, C.high);
  g.addColorStop(1, C.crema);
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);

  // Çekirdekler (sabit konumlar — her kartta aynı, sakin bir desen)
  const beans: [number, number, number][] = [
    [0.12, 0.18, -0.5], [0.85, 0.14, 0.7], [0.9, 0.78, -0.3], [0.1, 0.82, 0.9], [0.22, 0.52, 0.2], [0.8, 0.46, -1.1],
  ];
  for (const [bx, by, rot] of beans) {
    ctx.save();
    ctx.translate(x + bx * w, y + by * h);
    ctx.rotate(rot);
    ctx.fillStyle = C.espresso;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.ellipse(0, 0, 26, 36, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.strokeStyle = C.crema;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, -28);
    ctx.bezierCurveTo(-10, -8, 10, 8, 0, 28);
    ctx.stroke();
    ctx.restore();
  }

  const cx = x + w / 2;
  const cy = y + h / 2;
  const R = Math.min(w, h) * 0.36;
  // İçeceğin kendi çizimi varsa (DrinkArt) ortada büyük göster, genel fincanı çizme.
  if (art) {
    const size = Math.min(w, h) * 0.72;
    ctx.drawImage(art, x + (w - size) / 2, y + (h - size) / 2, size, size);
    return;
  }

  // Tabak
  ctx.save();
  ctx.shadowColor = 'rgba(59,36,22,0.25)';
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 16;
  ctx.fillStyle = C.lowest;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = C.outlineVariant;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, R * 0.86, 0, Math.PI * 2);
  ctx.stroke();
  // Fincan kulpu
  ctx.fillStyle = C.lowest;
  ctx.strokeStyle = C.outlineVariant;
  roundRect(ctx, cx + R * 0.62, cy - R * 0.1, R * 0.32, R * 0.2, R * 0.1);
  ctx.fill();
  ctx.stroke();
  // Fincan
  ctx.fillStyle = C.lowest;
  ctx.beginPath();
  ctx.arc(cx, cy, R * 0.68, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Kahve
  const cg = ctx.createRadialGradient(cx, cy, R * 0.1, cx, cy, R * 0.58);
  cg.addColorStop(0, '#B07444');
  cg.addColorStop(0.7, '#8A5530');
  cg.addColorStop(1, C.espresso);
  ctx.fillStyle = cg;
  ctx.beginPath();
  ctx.arc(cx, cy, R * 0.58, 0, Math.PI * 2);
  ctx.fill();
  // Kalp desen
  const s = R * 0.3;
  ctx.fillStyle = C.lowest;
  ctx.globalAlpha = 0.92;
  ctx.beginPath();
  ctx.moveTo(cx, cy + s * 0.9);
  ctx.bezierCurveTo(cx - s * 1.4, cy, cx - s * 0.9, cy - s * 1.1, cx, cy - s * 0.45);
  ctx.bezierCurveTo(cx + s * 0.9, cy - s * 1.1, cx + s * 1.4, cy, cx, cy + s * 0.9);
  ctx.fill();
  ctx.globalAlpha = 1;
}

export interface CardInput {
  entry: Pick<Entry, 'name' | 'rating' | 'tags' | 'taste' | 'place' | 'createdAt'>;
  photo?: CanvasImageSource & { width: number; height: number };
  /** Fotoğraf yoksa gösterilecek içecek çizimi (drinkArtSvgString → Image) */
  art?: CanvasImageSource;
}

export function drawShareCard(canvas: HTMLCanvasElement, { entry, photo, art }: CardInput): void {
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
    drawIllustration(ctx, PAD, photoTop, innerW, photoH, art);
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

/** İçecek çizimini canvas'a çizilebilir yüksek çözünürlüklü görsele çevirir. */
export function loadDrinkArtImage(svg: string, px = 720): Promise<HTMLImageElement | undefined> {
  const sized = svg.replace(/width="64" height="64"/, `width="${px}" height="${px}"`);
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(undefined);
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(sized);
  });
}
