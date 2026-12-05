// "Ne içsem?" öneri motoru. Saf ve deterministik: katalog, günlük ve "şimdi" parametre olarak gelir.
import type { Drink, Entry, Equipment, MilkPref, Mood, Recipe, TimePref } from '../content/types';
import { computeTasteProfile, similarity, type TasteProfile } from './tasteProfile';
import { hasAllFor, type PantryItem } from '../content/pantry';

export interface SuggestInput {
  mood: Mood;
  milk: MilkPref;
  time: TimePref;
  /** 'none' (ya da boş liste) = ekipman yok / dışarıdayım */
  equipment: Equipment[];
  /** Evdeki malzemeler ("Mutfağın"). Verilmezse malzeme süzgeci uygulanmaz. */
  pantry?: readonly PantryItem[] | null;
}

export interface Suggestion {
  drink: Drink;
  /** Kullanıcının ekipmanına en uygun tarif; dışarıdan alınacaksa undefined */
  recipe?: Recipe;
  score: number;
  /** Kısa Türkçe gerekçeler */
  reasons: string[];
  relaxed?: 'time' | 'equipment';
}

export interface SuggestResult {
  main: Suggestion;
  /** En fazla 2 */
  alternatives: Suggestion[];
  hint?: string;
}

export interface RecommendContext {
  drinks: Drink[];
  recipes: Recipe[];
  entries: Entry[];
  now: Date;
}

// ---------------------------------------------------------------------------
// Skor ağırlıkları
// ---------------------------------------------------------------------------

/** Aday sayısı bunun altındaysa filtreler gevşetilir (önce süre, sonra ekipman) */
export const MIN_CANDIDATES = 3;

/** Süre tercihi → izin verilen en uzun tarif süresi (dk) */
export const TIME_LIMITS: Record<Exclude<TimePref, 'relaxed'>, number> = { 2: 3, 5: 6 };

/** İçeceğin moods listesinde seçilen ruh hali varsa */
export const W_MOOD_TAG = 3;
/** Kafein bu değerde (mg) "tam" sayılır; normalizasyon için */
export const CAFFEINE_REF_MG = 150;
/** wake: kafein (0..1 normalize) ve sertlik ((strength-3)/2) katkısı */
export const W_WAKE_CAFFEINE = 2;
export const W_WAKE_STRENGTH = 1;
/** light: düşük gövde ((3-body)/2) ve düşük kafein (1 - normalize) katkısı */
export const W_LIGHT_BODY = 1.5;
export const W_LIGHT_CAFFEINE = 1;
/** sweet: tatlılık ((sweetness-3)/2) ve sütlü olma katkısı */
export const W_SWEET_SWEETNESS = 1.5;
export const W_SWEET_MILK = 1;
/** enjoy: ritüel içecek ve zengin profil (((body+sweetness)/2-3)/2) katkısı */
export const W_ENJOY_RITUAL = 1.5;
export const W_ENJOY_RICHNESS = 1;
/** Geçmiş: (içeceğin ortalama puanı - 3) * W */
export const W_HISTORY_RATING = 1.2;
/** Tat profili benzerliği: (sim - 0.5) * 2 * W  → [-W, +W] */
export const W_TASTE_SIMILARITY = 2;
/** İçecek için favori işaretli kayıt varsa */
export const W_FAVORITE = 1.5;
/** Son 48 saatte içildiyse çeşitlilik cezası */
export const VARIETY_PENALTY = 0.75;
export const VARIETY_WINDOW_MS = 48 * 60 * 60 * 1000;
/** Akşam (18:00-04:59): mg başına ceza */
export const EVENING_CAFFEINE_PENALTY_PER_MG = 0.02;
/** Öğleden sonra (15:00-17:59): mg başına hafif ceza */
export const AFTERNOON_CAFFEINE_PENALTY_PER_MG = 0.006;
/** Sabah (05:00-10:59): mg başına küçük bonus */
export const MORNING_CAFFEINE_BOOST_PER_MG = 0.005;
/**
 * Sıralama katmanı: gevşetilmiş adaylar skorları ne olursa olsun sıkı eşleşmelerin
 * arkasında kalır (önce sıkı, sonra süre-gevşek, sonra ekipman-gevşek).
 */
export const RELAX_TIER: Record<'strict' | 'time' | 'equipment', number> = { strict: 0, time: 1, equipment: 2 };

export const EVENING_HINT = 'Akşam oldu — düşük kafeinli bir şey ya da koffeinsiz çekirdek iyi gider.';

const MAX_CORE_REASONS = 3;

// ---------------------------------------------------------------------------

type DayPart = 'morning' | 'midday' | 'afternoon' | 'evening';

export function dayPart(now: Date): DayPart {
  const h = now.getHours();
  if (h >= 18 || h < 5) return 'evening';
  if (h >= 15) return 'afternoon';
  if (h < 11) return 'morning';
  return 'midday';
}

interface Candidate {
  drink: Drink;
  recipe?: Recipe;
  relaxed?: 'time' | 'equipment';
}

const byShortest = (a: Recipe, b: Recipe) => a.totalMinutes - b.totalMinutes || a.id.localeCompare(b.id);

/** Kullanıcının yapabildiği tarifler arasından: önce süre sınırına uyanlar, sonra en kısası. */
export function pickRecipe(makeable: Recipe[], limitMinutes: number): Recipe | undefined {
  const within = makeable.filter((r) => r.totalMinutes <= limitMinutes).sort(byShortest);
  if (within.length) return within[0];
  return [...makeable].sort(byShortest)[0];
}

function buildCandidates(input: SuggestInput, ctx: RecommendContext): Candidate[] {
  const recipesById = new Map(ctx.recipes.map((r) => [r.id, r]));
  const banned = new Set(ctx.entries.filter((e) => e.neverAgain && e.drinkId).map((e) => e.drinkId as string));
  const owned = new Set(input.equipment.filter((e) => e !== 'none'));
  const outsideMode = owned.size === 0;
  const limit = input.time === 'relaxed' ? Infinity : TIME_LIMITS[input.time];

  // Sert filtreler: asla gevşetilmez.
  const pool = ctx.drinks.filter((d) => {
    if (banned.has(d.id)) return false;
    if (input.milk === 'yes' && !d.hasMilk) return false;
    if (input.milk === 'no' && d.hasMilk) return false;
    return true;
  });

  const makeableOf = (d: Drink): Recipe[] =>
    d.recipeIds
      .map((id) => recipesById.get(id))
      .filter((r): r is Recipe => r != null && (r.equipment === 'none' || owned.has(r.equipment)) && hasAllFor(r, input.pantry));

  const picked = new Map<string, Candidate>();

  // 1) Sıkı: ekipman + süre
  for (const d of pool) {
    const makeable = makeableOf(d);
    const within = makeable.filter((r) => r.totalMinutes <= limit);
    if (within.length) picked.set(d.id, { drink: d, recipe: pickRecipe(within, limit) });
    // dışarıda süre uygulanmaz. Mutfak biliniyorsa (pantry) evde yapılabilenler önce: kafe seçeneği yalnızca gevşetmede.
    else if (outsideMode && d.availableOutside && !input.pantry) picked.set(d.id, { drink: d });
  }

  // 2) Süreyi gevşet
  if (picked.size < MIN_CANDIDATES) {
    for (const d of pool) {
      if (picked.has(d.id)) continue;
      const makeable = makeableOf(d);
      if (makeable.length) picked.set(d.id, { drink: d, recipe: pickRecipe(makeable, limit), relaxed: 'time' });
    }
  }

  // 3) Ekipmanı gevşet: kafeden alınabilenler
  if (picked.size < MIN_CANDIDATES) {
    for (const d of pool) {
      if (picked.has(d.id)) continue;
      if (d.availableOutside) picked.set(d.id, { drink: d, relaxed: 'equipment' });
    }
  }

  return [...picked.values()];
}

const caffeineNorm = (mg: number) => Math.min(Math.max(mg, 0) / CAFFEINE_REF_MG, 1);
const fmt1 = (n: number) => n.toFixed(1).replace('.', ',');

interface History {
  avgRating: Map<string, number>;
  favorites: Set<string>;
  recent: Set<string>;
}

function buildHistory(entries: Entry[], now: Date): History {
  const sums = new Map<string, { sum: number; n: number }>();
  const favorites = new Set<string>();
  const recent = new Set<string>();
  const t = now.getTime();
  for (const e of entries) {
    if (!e.drinkId) continue;
    const s = sums.get(e.drinkId) ?? { sum: 0, n: 0 };
    s.sum += e.rating;
    s.n += 1;
    sums.set(e.drinkId, s);
    if (e.favorite) favorites.add(e.drinkId);
    if (e.createdAt <= t && t - e.createdAt <= VARIETY_WINDOW_MS) recent.add(e.drinkId);
  }
  const avgRating = new Map([...sums.entries()].map(([id, s]) => [id, s.sum / s.n]));
  return { avgRating, favorites, recent };
}

function score(
  c: Candidate,
  input: SuggestInput,
  history: History,
  profile: TasteProfile | null,
  part: DayPart,
): Suggestion {
  const d = c.drink;
  const caf = caffeineNorm(d.caffeineMg);
  let s = 0;
  const reasons: string[] = [];
  const moodTagged = d.moods.includes(input.mood);
  if (moodTagged) s += W_MOOD_TAG;

  switch (input.mood) {
    case 'wake':
      s += W_WAKE_CAFFEINE * caf + W_WAKE_STRENGTH * ((d.strength - 3) / 2);
      if (d.caffeineMg >= 60) reasons.push(`Uyanmana yardım eder: ~${Math.round(d.caffeineMg)} mg kafein`);
      break;
    case 'light':
      s += W_LIGHT_BODY * ((3 - d.profile.body) / 2) + W_LIGHT_CAFFEINE * (1 - caf);
      if (d.profile.body <= 2.5 || d.caffeineMg <= 40) reasons.push('Hafif içimli, yormaz');
      break;
    case 'sweet':
      s += W_SWEET_SWEETNESS * ((d.profile.sweetness - 3) / 2) + (d.hasMilk ? W_SWEET_MILK : 0);
      if (d.profile.sweetness >= 3.5 || d.hasMilk) reasons.push(d.hasMilk ? 'Sütlü ve tatlı, tam canının çektiği' : 'Doğal tatlılığı yüksek');
      break;
    case 'enjoy':
      s += (d.ritual ? W_ENJOY_RITUAL : 0) + W_ENJOY_RICHNESS * (((d.profile.body + d.profile.sweetness) / 2 - 3) / 2);
      if (d.ritual) reasons.push('Keyifle demlenecek bir ritüel');
      break;
  }
  if (moodTagged && reasons.length === 0) reasons.push('Ruh haline çok uygun');

  const avg = history.avgRating.get(d.id);
  if (avg != null) {
    s += (avg - 3) * W_HISTORY_RATING;
    if (avg >= 4) reasons.push(`Daha önce sevdin (ort. ${fmt1(avg)}★)`);
  }
  if (history.favorites.has(d.id)) {
    s += W_FAVORITE;
    reasons.push('Favorilerinden');
  }
  if (profile) {
    const sim = similarity(d.profile, profile.vector);
    s += (sim - 0.5) * 2 * W_TASTE_SIMILARITY;
    if (sim >= 0.8) reasons.push('Damak zevkine çok uygun');
  }
  if (history.recent.has(d.id)) s -= VARIETY_PENALTY;

  if (part === 'evening') {
    s -= EVENING_CAFFEINE_PENALTY_PER_MG * d.caffeineMg;
    if (d.caffeineMg <= 30) reasons.push('Akşam için ideal: düşük kafein');
  } else if (part === 'afternoon') {
    s -= AFTERNOON_CAFFEINE_PENALTY_PER_MG * d.caffeineMg;
  } else if (part === 'morning') {
    s += MORNING_CAFFEINE_BOOST_PER_MG * d.caffeineMg;
  }

  const out = reasons.slice(0, MAX_CORE_REASONS);
  if (c.relaxed === 'time') {
    out.push('Biraz daha uzun sürer ama değer');
  } else if (c.relaxed === 'equipment') {
    out.push('Bunu kafeden alabilirsin');
  } else if (!c.recipe) {
    out.push('Kafeden kolayca alabilirsin');
  }

  const suggestion: Suggestion = { drink: d, score: Math.round(s * 1000) / 1000, reasons: out };
  if (c.recipe) suggestion.recipe = c.recipe;
  if (c.relaxed) suggestion.relaxed = c.relaxed;
  return suggestion;
}

/**
 * Filtre + gevşetme sonrası tüm adaylar. Sıralama: gevşetme katmanı (sıkı önce),
 * sonra skor azalan, eşitlikte drink.id artan.
 */
export function rankSuggestions(input: SuggestInput, ctx: RecommendContext): Suggestion[] {
  const candidates = buildCandidates(input, ctx);
  if (candidates.length === 0) return [];

  const history = buildHistory(ctx.entries, ctx.now);
  const profile = computeTasteProfile(ctx.entries);
  const part = dayPart(ctx.now);

  return candidates
    .map((c) => score(c, input, history, profile, part))
    .sort(
      (a, b) =>
        RELAX_TIER[a.relaxed ?? 'strict'] - RELAX_TIER[b.relaxed ?? 'strict'] ||
        b.score - a.score ||
        (a.drink.id < b.drink.id ? -1 : a.drink.id > b.drink.id ? 1 : 0),
    );
}

export function recommend(input: SuggestInput, ctx: RecommendContext): SuggestResult | null {
  const ranked = rankSuggestions(input, ctx);
  if (ranked.length === 0) return null;

  const result: SuggestResult = { main: ranked[0], alternatives: ranked.slice(1, 3) };
  if (dayPart(ctx.now) === 'evening') result.hint = EVENING_HINT;
  return result;
}
