// Tıklayınca yüklenen YouTube kutusu (tarif ve Günlük sayfaları) ve VideoObject.
// Oynat'a basılana kadar sayfa YouTube'a bağlanmaz; oynatma guide.ts'te (data-yt).
import type { Video } from '../src/content/videos';
import { esc } from './guideViews';

/** Tıklayınca yüklenen YouTube kutusu; o ana kadar sayfa YouTube'a bağlanmaz. */
export function videoView(v: Video | undefined, poster: string): string {
  if (!v) return '';
  return `
    <figure class="wrap g-video">
      <button type="button" class="g-video__play" data-yt="${esc(v.youtubeId)}" data-yt-title="${esc(v.title)}" aria-label="Videoyu oynat: ${esc(v.title)}">
        <img src="${poster}" alt="" width="1000" height="1250" loading="lazy" decoding="async" />
        <span class="g-video__icon" aria-hidden="true">▶</span>
      </button>
      <figcaption class="g-video__cap"><span class="serif">${esc(v.title)}</span> <span>Oynatınca YouTube'dan yüklenir.</span></figcaption>
    </figure>`;
}

export function videoLd(v: Video, fallbackDescription: string) {
  return {
    '@type': 'VideoObject',
    name: v.title,
    description: v.description ?? fallbackDescription,
    thumbnailUrl: [`https://i.ytimg.com/vi/${v.youtubeId}/hqdefault.jpg`],
    uploadDate: v.uploadDate,
    ...(v.duration ? { duration: v.duration } : {}),
    embedUrl: `https://www.youtube-nocookie.com/embed/${v.youtubeId}`,
    contentUrl: `https://www.youtube.com/watch?v=${v.youtubeId}`,
  };
}

