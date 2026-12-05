// Günlük için Türkçe etiketler ve küçük, saf yardımcılar.
import type { Entry, FlavorTag, TasteVector } from '../../content/types';
import { getDrink, regions } from '../../content';

export const FLAVOR_TAGS: { id: FlavorTag; label: string }[] = [
  { id: 'chocolatey', label: 'Çikolatamsı' },
  { id: 'fruity', label: 'Meyvemsi' },
  { id: 'nutty', label: 'Fındıksı' },
  { id: 'floral', label: 'Çiçeksi' },
  { id: 'caramel', label: 'Karamel' },
  { id: 'spicy', label: 'Baharatlı' },
];

const tagLabel = new Map(FLAVOR_TAGS.map((t) => [t.id, t.label]));
export function flavorLabel(tag: FlavorTag): string {
  return tagLabel.get(tag) ?? tag;
}

export const TASTE_AXES: { key: keyof TasteVector; label: string }[] = [
  { key: 'acidity', label: 'Asidite' },
  { key: 'body', label: 'Gövde' },
  { key: 'sweetness', label: 'Tatlılık' },
  { key: 'bitterness', label: 'Acılık' },
];

/** Belirgin tat eksenlerinden kısa sıfatlar (paylaşım kartı için): 4+ olanlar. */
export function tasteAdjectives(t: TasteVector | undefined): string[] {
  if (!t) return [];
  const out: string[] = [];
  if (t.body >= 4) out.push('Gövdeli');
  if (t.sweetness >= 4) out.push('Tatlı');
  if (t.acidity >= 4) out.push('Canlı asidite');
  if (t.bitterness >= 4) out.push('Sert');
  return out;
}

/** Kartta görünecek etiketler: önce tat notaları, sonra tat sıfatları; en fazla `max`. */
export function cardTags(entry: Pick<Entry, 'tags' | 'taste'>, max = 4): string[] {
  const all = [...entry.tags.map(flavorLabel), ...tasteAdjectives(entry.taste)];
  return [...new Set(all)].slice(0, max);
}

export function placeLabel(entry: Pick<Entry, 'place'>): string {
  if (entry.place.kind === 'home') return 'Evde';
  return entry.place.name.trim() || 'Kafede';
}

export function regionName(id: string | undefined): string | undefined {
  return id ? regions.find((r) => r.id === id)?.name : undefined;
}

export function entryEmoji(entry: Pick<Entry, 'drinkId'>): string {
  return (entry.drinkId && getDrink(entry.drinkId)?.emoji) || '☕';
}

/** Tat ekseninin 1–5 değeri için kısa, serif yazılan kelime ("Hafif", "Dolgun", "Belirgin"). */
const TASTE_WORDS: Record<keyof TasteVector, readonly string[]> = {
  acidity: ['Düz', 'Hafif', 'Dengeli', 'Canlı', 'Parlak'],
  body: ['Su gibi', 'Hafif', 'Orta', 'Yoğun', 'Dolgun'],
  sweetness: ['Yok', 'Az', 'Orta', 'Tatlı', 'Çok tatlı'],
  bitterness: ['Yok', 'Hafif', 'Orta', 'Belirgin', 'Sert'],
};
export function tasteWord(key: keyof TasteVector, v: number): string {
  const i = Math.min(5, Math.max(1, Math.round(v))) - 1;
  return TASTE_WORDS[key][i] ?? '';
}
