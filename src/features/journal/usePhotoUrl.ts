// Fotoğraf id'si → object URL. Aynı fotoğrafı kullanan bileşenler URL'yi paylaşır;
// son kullanıcı ayrılınca URL revoke edilir.
import { useEffect, useState } from 'react';
import { getPhoto } from '../../db/sync';

interface Slot {
  refs: number;
  url?: string;
  promise: Promise<string | undefined>;
  timer?: ReturnType<typeof setTimeout>;
}

const cache = new Map<string, Slot>();

function acquire(id: string): Slot {
  let slot = cache.get(id);
  if (!slot) {
    const s: Slot = {
      refs: 0,
      promise: getPhoto(id).then((blob) => {
        if (!blob) {
          cache.delete(id);
          return undefined;
        }
        s.url = URL.createObjectURL(blob);
        return s.url;
      }).catch(() => {
        cache.delete(id);
        return undefined;
      }),
    };
    slot = s;
    cache.set(id, s);
  }
  if (slot.timer) {
    clearTimeout(slot.timer);
    slot.timer = undefined;
  }
  slot.refs += 1;
  return slot;
}

function release(id: string, slot: Slot) {
  slot.refs -= 1;
  if (slot.refs > 0) return;
  // Kısa gecikme: liste ↔ detay geçişinde aynı fotoğrafı yeniden çözmeyelim
  slot.timer = setTimeout(() => {
    if (slot.refs > 0) return;
    if (cache.get(id) === slot) cache.delete(id);
    void slot.promise.then((url) => url && URL.revokeObjectURL(url));
  }, 5_000);
}

/** undefined = yok/yükleniyor */
export function usePhotoUrl(photoId: string | undefined): string | undefined {
  const [url, setUrl] = useState<string | undefined>(() => (photoId ? cache.get(photoId)?.url : undefined));
  useEffect(() => {
    if (!photoId) {
      setUrl(undefined);
      return;
    }
    let alive = true;
    const slot = acquire(photoId);
    setUrl(slot.url);
    void slot.promise.then((u) => alive && setUrl(u));
    return () => {
      alive = false;
      release(photoId, slot);
    };
  }, [photoId]);
  return url;
}

/** Ham blob (paylaşım kartı çizimi için). */
export function loadPhotoBlob(photoId: string | undefined): Promise<Blob | undefined> {
  return photoId ? getPhoto(photoId).catch(() => undefined) : Promise.resolve(undefined);
}
