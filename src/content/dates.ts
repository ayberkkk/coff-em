// Rehber sayfalarının yayın / güncelleme tarihleri (schema.org datePublished/dateModified ve sitemap lastmod).
// Derleme tarihi kullanılmaz: her derlemede "bugün" demek arama motorlarına yanlış sinyal verir.
//
// Bir tarifin ya da bölgenin içeriğini anlamlı biçimde değiştirdiğinde `updated`'a id'sini ve
// tarihi (YYYY-AA-GG) ekle. Yeni eklenen içerik için `published`'a id'sini yaz.

/** Rehberin ilk yayın tarihi; ayrıca belirtilmeyen her sayfa için yayın tarihi. */
export const GUIDE_PUBLISHED = '2026-12-05';

/** Varsayılandan farklı yayın tarihi olan sayfalar (tarif / bölge id'si → tarih). */
const published: Record<string, string> = {};

/** Yayından sonra içeriği güncellenen sayfalar (tarif / bölge id'si → tarih). */
const updated: Record<string, string> = {};

export function contentDates(id: string): { published: string; modified: string } {
  const p = published[id] ?? GUIDE_PUBLISHED;
  const u = updated[id];
  return { published: p, modified: u && u > p ? u : p };
}

/** Bir sayfa listesinin en yeni güncelleme tarihi (liste sayfaları ve ana sayfa için). */
export const latestDate = (ids: string[]) =>
  ids.reduce((max, id) => { const m = contentDates(id).modified; return m > max ? m : max; }, GUIDE_PUBLISHED);
