// Günlük fotoğrafları: istemcide küçült (en uzun kenar 1280px, JPEG ~0.82) ve db.photos'a yaz.
// Yükleme (uploaded: 0 → 1) senkron motorunun işidir.
import { db, type CoffemDB } from '../db/db';

export const PHOTO_MAX_EDGE = 1280;
export const PHOTO_QUALITY = 0.82;

/** En uzun kenarı `max`'ı geçmeyecek şekilde ölçekler (büyütmez). */
export function fitWithin(w: number, h: number, max: number): { w: number; h: number } {
  const s = Math.min(1, max / Math.max(w, h));
  return { w: Math.max(1, Math.round(w * s)), h: Math.max(1, Math.round(h * s)) };
}

async function decode(file: Blob): Promise<{ src: CanvasImageSource; w: number; h: number; close: () => void }> {
  if (typeof createImageBitmap === 'function') {
    try {
      // EXIF yönünü uygular (iOS/Android dikey fotoğraflar)
      const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
      return { src: bmp, w: bmp.width, h: bmp.height, close: () => bmp.close() };
    } catch {
      /* <img> yoluna düş */
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    await img.decode();
    return { src: img, w: img.naturalWidth, h: img.naturalHeight, close: () => URL.revokeObjectURL(url) };
  } catch (e) {
    URL.revokeObjectURL(url);
    throw e;
  }
}

/** Seçilen görseli küçültüp JPEG blob'a çevirir. */
export async function compressPhoto(file: Blob, max = PHOTO_MAX_EDGE, quality = PHOTO_QUALITY): Promise<Blob> {
  const img = await decode(file);
  try {
    const { w, h } = fitWithin(img.w, img.h, max);
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('canvas 2d yok');
    // JPEG şeffaflığı siyaha çevirmesin
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, w, h);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img.src, 0, 0, w, h);
    const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/jpeg', quality));
    if (!blob) throw new Error('JPEG üretilemedi');
    return blob;
  } finally {
    img.close();
  }
}

/** Fotoğrafı yerel veritabanına yazar, id döner. */
export async function savePhoto(blob: Blob, d: CoffemDB = db): Promise<string> {
  const id = crypto.randomUUID();
  await d.photos.put({ id, blob, createdAt: Date.now(), uploaded: 0 });
  return id;
}
