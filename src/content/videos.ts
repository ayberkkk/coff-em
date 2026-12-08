// Tarif ve Günlük yazısı videoları (YouTube). Sayfada önce kapak görseli görünür; ziyaretçi
// "oynat"a basana kadar YouTube'a hiçbir istek gitmez (youtube-nocookie, tıklayınca yüklenir).
// Sayfaya schema.org VideoObject (tarifte Recipe.video) eklenir.
//
// Eklemek için: anahtar `tarif:<tarif id>` ya da `gunluk:<yazı slug>`.
//   'tarif:v60': { youtubeId: 'XXXXXXXXXXX', title: 'V60 ile filtre kahve', uploadDate: '2026-12-10', duration: 'PT2M30S' },
// Sonra src/content/dates.ts → `updated`'a (tarif için) ya da yazının `updated` alanına tarihi yaz.

export interface Video {
  /** youtube.com/watch?v=<bu> */
  youtubeId: string;
  title: string;
  /** Videonun YouTube'a yüklendiği gün (YYYY-AA-GG) */
  uploadDate: string;
  /** ISO 8601 süre, örn. PT2M30S */
  duration?: string;
  /** Kısa açıklama; yoksa sayfanın açıklaması kullanılır */
  description?: string;
}

export const videos: Record<string, Video> = {};

export const recipeVideo = (id: string): Video | undefined => videos[`tarif:${id}`];
export const articleVideo = (slug: string): Video | undefined => videos[`gunluk:${slug}`];
