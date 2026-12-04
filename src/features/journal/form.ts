// "Nasıl oldu?" formunun saf durumu: sorgudan varsayılanlar, kayda dönüştürme, doğrulama.
import type { Entry, FlavorTag, TasteVector } from '../../content/types';
import { drinksForRecipe, getDrink, getRecipe } from '../../content';
import type { NewEntry } from '../../db/entries';

export type Rating = 0 | 1 | 2 | 3 | 4 | 5;

export interface EntryForm {
  /** 0 = henüz seçilmedi */
  rating: Rating;
  /** Kullanıcı tat kaydırıcılarını açtı/dokundu mu — yalnızca o zaman `taste` kaydedilir */
  tasteOn: boolean;
  taste: TasteVector;
  tags: FlavorTag[];
  name: string;
  /** '' = Diğer (katalog dışı) */
  drinkId: string;
  recipeId?: string;
  /** Metin olarak tutulur (input değeri) */
  caffeineMg: string;
  placeKind: 'home' | 'cafe';
  cafeName: string;
  bean: string;
  regionId: string;
  photoId?: string;
  note: string;
  favorite: boolean;
  neverAgain: boolean;
}

export const DEFAULT_TASTE: TasteVector = { acidity: 3, body: 3, sweetness: 3, bitterness: 3 };

export function emptyForm(): EntryForm {
  return {
    rating: 0,
    tasteOn: false,
    taste: { ...DEFAULT_TASTE },
    tags: [],
    name: '',
    drinkId: '',
    caffeineMg: '',
    placeKind: 'home',
    cafeName: '',
    bean: '',
    regionId: '',
    note: '',
    favorite: false,
    neverAgain: false,
  };
}

/** /gunluk/yeni?recipe=&drink= sorgusundan başlangıç değerleri. Bilinmeyen id'ler yok sayılır. */
export function formFromQuery(q: { recipe?: string | null; drink?: string | null }): EntryForm {
  const f = emptyForm();
  const recipe = q.recipe ? getRecipe(q.recipe) : undefined;
  let drink = q.drink ? getDrink(q.drink) : undefined;
  if (!drink && recipe) drink = drinksForRecipe(recipe.id)[0];
  if (recipe) {
    f.recipeId = recipe.id;
    f.placeKind = 'home';
  }
  if (drink) {
    f.drinkId = drink.id;
    f.caffeineMg = String(drink.caffeineMg);
    f.name = drink.name;
  } else if (recipe) {
    f.name = recipe.name;
  }
  return f;
}

export function formFromEntry(e: Entry): EntryForm {
  return {
    rating: e.rating,
    tasteOn: !!e.taste,
    taste: e.taste ? { ...e.taste } : { ...DEFAULT_TASTE },
    tags: [...e.tags],
    name: e.name,
    drinkId: e.drinkId ?? '',
    recipeId: e.recipeId,
    caffeineMg: String(e.caffeineMg),
    placeKind: e.place.kind,
    cafeName: e.place.kind === 'cafe' ? e.place.name : '',
    bean: e.bean ?? '',
    regionId: e.regionId ?? '',
    photoId: e.photoId,
    note: e.note ?? '',
    favorite: e.favorite,
    neverAgain: e.neverAgain,
  };
}

/** İçecek seçilince adı (boşsa ya da önceki içeceğin adıysa) ve kafeini doldurur. */
export function pickDrink(f: EntryForm, drinkId: string): EntryForm {
  const prev = f.drinkId ? getDrink(f.drinkId) : undefined;
  const next = drinkId ? getDrink(drinkId) : undefined;
  const nameIsAuto = !f.name.trim() || (prev && f.name === prev.name);
  return {
    ...f,
    drinkId: next ? next.id : '',
    name: next && nameIsAuto ? next.name : f.name,
    caffeineMg: next ? String(next.caffeineMg) : f.caffeineMg,
  };
}

/** Favori ve "bir daha asla" birbirini dışlar. */
export function toggleFavorite(f: EntryForm): EntryForm {
  return { ...f, favorite: !f.favorite, neverAgain: f.favorite ? f.neverAgain : false };
}
export function toggleNeverAgain(f: EntryForm): EntryForm {
  return { ...f, neverAgain: !f.neverAgain, favorite: f.neverAgain ? f.favorite : false };
}

export function toggleTag(f: EntryForm, tag: FlavorTag): EntryForm {
  return { ...f, tags: f.tags.includes(tag) ? f.tags.filter((t) => t !== tag) : [...f.tags, tag] };
}

export type FormErrors = Partial<Record<'rating' | 'name' | 'caffeineMg', string>>;

export function parseCaffeine(s: string): number | null {
  const t = s.trim();
  if (!t) return 0;
  if (!/^\d+$/.test(t)) return null;
  const n = Number(t);
  return n <= 2000 ? n : null;
}

export function validate(f: EntryForm): FormErrors {
  const e: FormErrors = {};
  if (f.rating < 1) e.rating = 'Kaç yıldız verirsin? Bir puan seç.';
  if (!f.name.trim()) e.name = 'Bu kahveye bir ad ver.';
  if (parseCaffeine(f.caffeineMg) === null) e.caffeineMg = '0–2000 arası bir sayı yaz.';
  return e;
}

export function isValid(f: EntryForm): boolean {
  return Object.keys(validate(f)).length === 0;
}

const opt = (s: string) => (s.trim() ? s.trim() : undefined);

/**
 * Formu kayda çevirir. Boş isteğe bağlı alanlar açıkça `undefined` olur ki
 * düzenlemede (updateEntry) eski değer temizlensin. Çağırmadan önce validate et.
 */
export function toEntry(f: EntryForm): NewEntry {
  const rating = f.rating;
  if (rating === 0) throw new Error('rating required');
  return {
    name: f.name.trim(),
    drinkId: f.drinkId || undefined,
    recipeId: f.recipeId,
    place: f.placeKind === 'home' ? { kind: 'home' } : { kind: 'cafe', name: f.cafeName.trim() },
    bean: opt(f.bean),
    regionId: f.regionId || undefined,
    photoId: f.photoId,
    rating,
    taste: f.tasteOn ? { ...f.taste } : undefined,
    tags: [...f.tags],
    note: opt(f.note),
    caffeineMg: parseCaffeine(f.caffeineMg) ?? 0,
    favorite: f.favorite,
    neverAgain: f.neverAgain && !f.favorite,
  };
}
