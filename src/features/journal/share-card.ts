// 4:5 paylaşım kartı (1080×1350) canvas çizimi. Yerleşim matematiği share-layout.ts'de.
import type { Entry } from '../../content/types';
import { cardTags, placeLabel } from './labels';
import { fullDateLabel } from './list';
import { CARD_H, CARD_W, coverCrop, layoutChips, starPoints, wrapText } from './share-layout';

// Espresso Noir paleti (temadan bağımsız: kart her zaman koyu).
const C = {
  ground: '#0F0D0B',
  raised: '#1E1915',
  hairline: '#241E19',
  line: '#3A3029',
  ivory: '#F5EFE6',
  text2: '#CFC3B5',
  muted: '#9C8F82',
  accent: '#D4AE86',
};

const SERIF = '"Instrument Serif", Georgia, serif';
const SANS = '"Inter Variable", Inter, system-ui, sans-serif';
const F = {
  title: `400 104px ${SERIF}`,
  word: `italic 400 44px ${SERIF}`,
  kicker: `500 24px ${SANS}`,
  chip: `500 28px ${SANS}`,
  wordmark: `400 46px ${SERIF}`,
  by: `500 20px ${SANS}`,
};

const RATING_WORDS = ['Hiç olmamış', 'Eh işte', 'Fena değil', 'Güzel', 'Bayıldım'];

/** Kart fontlarının yüklenmesini bekle (yoksa canvas yedek fonta düşer). */
export async function loadCardFonts(): Promise<void> {
  if (typeof document === 'undefined' || !document.fonts) return;
  const sample = "Coff'em ĞŞİçöü★ 0123456789";
  await Promise.all(Object.values(F).map((f) => document.fonts.load(f, sample).catch(() => [])));
  await document.fonts.ready.catch(() => undefined);
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/** Destekleyen tarayıcılarda harf aralığı (.cap etiketleri için). */
function setTracking(ctx: CanvasRenderingContext2D, px: number) {
  if ('letterSpacing' in ctx) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${px}px`;
}

function drawStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, fill: string | null, stroke: string) {
  const pts = starPoints(cx, cy, r, r * 0.46);
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.lineJoin = 'round';
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  ctx.lineWidth = 2;
  ctx.strokeStyle = stroke;
  ctx.stroke();
}

/** Fotoğraf yoksa: sıcak, koyu bir zemin ve hafif krema ışıltısı (çizim yok). */
function drawPlain(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = C.raised;
  ctx.fillRect(0, 0, w, h);
  const g = ctx.createRadialGradient(w * 0.75, h * 0.2, 0, w * 0.75, h * 0.2, w * 0.9);
  g.addColorStop(0, 'rgba(212,174,134,0.22)');
  g.addColorStop(1, 'rgba(212,174,134,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

export interface CardInput {
  entry: Pick<Entry, 'name' | 'rating' | 'tags' | 'taste' | 'place' | 'createdAt'>;
  /** Kaydın fotoğrafı ya da (yoksa) içeceğin fotoğrafı. Yoksa sade zemin. */
  photo?: CanvasImageSource & { width: number; height: number };
}

/**
 * Espresso Noir kartı: üstte tam genişlik fotoğraf (zemine erir), krema .cap üst etiket,
 * büyük serif ad, krema yıldızlar + italik puan kelimesi, konturlu çipler, ince çizgi ve küçük "Coff'em" imzası.
 */
export function drawShareCard(canvas: HTMLCanvasElement, { entry, photo }: CardInput): void {
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas 2d yok');

  const PAD = 80;
  const innerW = CARD_W - PAD * 2;
  ctx.fillStyle = C.ground;
  ctx.fillRect(0, 0, CARD_W, CARD_H);
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';

  // --- Alttan yukarı yerleşim ---
  const bottom = CARD_H - 72;
  const footerY = bottom - 72;

  // Çipler (konturlu haplar)
  const tags = cardTags(entry, 4);
  ctx.font = F.chip;
  setTracking(ctx, 0);
  const CHIP_H = 62;
  const CHIP_PX = 28;
  const CHIP_GAP = 12;
  const chipWidths = tags.map((t) => ctx.measureText(t).width + CHIP_PX * 2);
  const chips = layoutChips(chipWidths, innerW, CHIP_GAP, 2);
  const chipRows = chips.length ? Math.max(...chips.map((c) => c.row)) + 1 : 0;
  const chipsH = chipRows ? chipRows * CHIP_H + (chipRows - 1) * CHIP_GAP : 0;
  const chipsTop = footerY - 56 - chipsH;

  // Yıldızlar + puan kelimesi
  const STAR_R = 21;
  const STAR_STEP = 54;
  const starsH = STAR_R * 2;
  const starsTop = (chipRows ? chipsTop - 52 : footerY - 64) - starsH;

  // Başlık
  ctx.font = F.title;
  const LINE_H = 100;
  const titleLines = wrapText(entry.name, innerW, (s) => ctx.measureText(s).width, 2);
  const titleTop = starsTop - 36 - titleLines.length * LINE_H;

  // Üst etiket (yer · tarih)
  const kickerBase = titleTop - 18;

  // Fotoğraf: üstten, yazının arkasına kadar uzanır ve zemine erir
  const photoH = Math.min(Math.round(CARD_H * 0.74), kickerBase + 150);
  if (photo && photo.width > 0) {
    const r = coverCrop(photo.width, photo.height, CARD_W, photoH);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(photo, r.x, r.y, r.w, r.h, 0, 0, CARD_W, photoH);
  } else {
    drawPlain(ctx, CARD_W, photoH);
  }
  const fade = ctx.createLinearGradient(0, 0, 0, photoH);
  const fadeStart = Math.max(0.25, (photoH - 620) / photoH);
  fade.addColorStop(0, 'rgba(15,13,11,0.55)');
  fade.addColorStop(0.18, 'rgba(15,13,11,0)');
  fade.addColorStop(fadeStart, 'rgba(15,13,11,0)');
  fade.addColorStop(fadeStart + (1 - fadeStart) * 0.6, 'rgba(15,13,11,0.82)');
  fade.addColorStop(1, C.ground);
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, CARD_W, photoH);

  // Üst köşe: küçük imza (foto üstünde)
  ctx.fillStyle = C.ivory;
  ctx.font = F.wordmark;
  ctx.fillText("Coff'em", PAD, PAD + 30);

  // Üst etiket
  ctx.font = F.kicker;
  setTracking(ctx, 5);
  ctx.fillStyle = C.accent;
  const kicker = `${placeLabel(entry)} · ${fullDateLabel(entry.createdAt)}`.toLocaleUpperCase('tr-TR');
  const kickerLine = wrapText(kicker, innerW, (s) => ctx.measureText(s).width, 1)[0] ?? '';
  ctx.fillText(kickerLine, PAD, kickerBase);
  setTracking(ctx, 0);

  // Başlık (serif, ivory)
  ctx.fillStyle = C.ivory;
  ctx.font = F.title;
  titleLines.forEach((line, i) => ctx.fillText(line, PAD - 4, titleTop + 86 + i * LINE_H));

  // Yıldızlar: dolu krema, boş ince kontur
  const starCy = starsTop + STAR_R;
  for (let i = 0; i < 5; i++) {
    const cx = PAD + STAR_R + i * STAR_STEP;
    const on = i < Math.round(entry.rating);
    drawStar(ctx, cx, starCy, STAR_R, on ? C.accent : null, on ? C.accent : C.line);
  }
  const word = RATING_WORDS[Math.round(entry.rating) - 1];
  if (word) {
    const wx = PAD + STAR_STEP * 4 + STAR_R * 2 + 28;
    ctx.fillStyle = C.line;
    ctx.fillRect(wx, starCy - 16, 2, 32);
    ctx.fillStyle = C.accent;
    ctx.font = F.word;
    ctx.fillText(word, wx + 28, starCy + 14);
  }

  // Çipler
  ctx.font = F.chip;
  for (const c of chips) {
    const w = Math.min(chipWidths[c.index], innerW);
    const x = PAD + c.x;
    const y = chipsTop + c.row * (CHIP_H + CHIP_GAP);
    roundRect(ctx, x + 1, y + 1, w - 2, CHIP_H - 2, CHIP_H / 2);
    ctx.strokeStyle = C.line;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = C.text2;
    const label = wrapText(tags[c.index], w - CHIP_PX * 2, (s) => ctx.measureText(s).width, 1)[0] ?? '';
    ctx.fillText(label, x + CHIP_PX, y + 41);
  }

  // Alt bilgi: ince çizgi + imza
  ctx.fillStyle = C.hairline;
  ctx.fillRect(PAD, footerY, innerW, 2);
  ctx.font = F.by;
  setTracking(ctx, 4);
  ctx.fillStyle = C.muted;
  ctx.fillText('KAHVE GÜNLÜĞÜ', PAD, bottom - 12);
  ctx.textAlign = 'right';
  ctx.fillText('BY WUTIFY', CARD_W - PAD, bottom - 12);
  ctx.textAlign = 'left';
  setTracking(ctx, 0);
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
