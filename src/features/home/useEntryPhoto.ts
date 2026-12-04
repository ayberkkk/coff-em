import { useEffect, useState } from 'react';
import { getPhoto } from '../../db/sync';

/** Kaydın fotoğrafı için object URL (yoksa/yüklenemezse undefined). URL unmount'ta serbest bırakılır. */
export function useEntryPhoto(photoId: string | undefined): string | undefined {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    setUrl(undefined);
    if (!photoId) return;
    let alive = true;
    let objectUrl: string | undefined;
    getPhoto(photoId)
      .then((blob) => {
        if (!alive || !blob) return;
        objectUrl = URL.createObjectURL(blob);
        setUrl(objectUrl);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [photoId]);
  return url;
}
