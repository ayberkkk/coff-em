// "Kahve ekle" sihirbazı: adım tanımları ve saf geçiş mantığı (EntryFormScreen kullanır, testli).
import type { Bean, Drink, TasteVector } from '../../content/types';
import { drinks, getDrink } from '../../content';
import { applyBeanToEntryForm } from '../beans/journal';
import { DEFAULT_TASTE, parseCaffeine, pickDrink, validate, type EntryForm } from './form';

export type StepId = 1 | 2 | 3 | 4 | 5 | 6;
export const TOTAL_STEPS = 6;
export const SUMMARY_STEP: StepId = 6;

export interface StepDef {
  id: StepId;
  /** Başlığın düz hali (duyurular, aria) */
  title: string;
  /** Başlık: [önce, vurgulu] — zine-title <em> ile */
  heading: [string, string];
  short: string;
}

export const STEPS: StepDef[] = [
  { id: 1, title: 'Ne içtin?', heading: ['Ne', 'içtin?'], short: 'İçecek' },
  { id: 2, title: 'Nasıldı?', heading: ['', 'Nasıldı?'], short: 'Puan' },
  { id: 3, title: 'Tadı nasıldı?', heading: ['Tadı', 'nasıldı?'], short: 'Tat' },
  { id: 4, title: 'Nerede, hangi çekirdek?', heading: ['Nerede, hangi', 'çekirdek?'], short: 'Yer' },
  { id: 5, title: 'Fotoğraf ve not', heading: ['Fotoğraf ve', 'not'], short: 'Not' },
  { id: 6, title: 'Her şey tamam mı?', heading: ['Her şey', 'tamam mı?'], short: 'Özet' },
];

export const stepDef = (s: StepId): StepDef => STEPS[s - 1]!;

export type Blocker = { field: 'name' | 'caffeineMg' | 'rating'; reason: string };

/** Bu adımdan ileri geçilebilir mi? Geçilemiyorsa ilk eksik alan ve nedeni. */
export function stepBlocker(step: StepId, f: EntryForm): Blocker | null {
  const e = validate(f);
  if (step === 1) {
    if (e.name) return { field: 'name', reason: 'Önce bir içecek seç ya da adını yaz.' };
    if (e.caffeineMg) return { field: 'caffeineMg', reason: `Kafein: ${e.caffeineMg}` };
  }
  if (step === 2 && e.rating) return { field: 'rating', reason: 'Önce kaç yıldız verdiğini seç.' };
  if (step === SUMMARY_STEP) {
    for (const s of [1, 2] as const) {
      const b = stepBlocker(s, f);
      if (b) return b;
    }
  }
  return null;
}

export function canAdvance(step: StepId, f: EntryForm): boolean {
  return stepBlocker(step, f) === null;
}

/** Eksik alanın bulunduğu adım. */
export function stepOfField(field: Blocker['field']): StepId {
  return field === 'rating' ? 2 : 1;
}

/**
 * URL'deki ?adim= değerini geçerli adıma çevirir. Tanımsız/bozuksa `fallback`;
 * önündeki bir adım eksikse (ör. puan yokken ?adim=5) o eksik adıma çekilir.
 */
export function stepFromQuery(raw: string | null, f: EntryForm, fallback: StepId = 1): StepId {
  const n = raw != null && /^\d+$/.test(raw) ? Number(raw) : NaN;
  const want = (Number.isInteger(n) && n >= 1 && n <= TOTAL_STEPS ? n : fallback) as StepId;
  for (let s = 1 as StepId; s < want; s = (s + 1) as StepId) {
    if (!canAdvance(s, f)) return s;
  }
  return want;
}

export const nextStep = (s: StepId): StepId => Math.min(TOTAL_STEPS, s + 1) as StepId;
export const prevStep = (s: StepId): StepId => Math.max(1, s - 1) as StepId;

// ——— Tat adımı ———

/**
 * Tat değerlerinin kaynağı: unset = henüz tat adımına gelinmedi; auto = içecek/çekirdekten
 * dolduruldu (dokunulmadı); user = kullanıcı oynadı; off = "tat notu ekleme" dedi.
 */
export type TasteMode = 'unset' | 'auto' | 'user' | 'off';

export function initialTasteMode(f: EntryForm, editing: boolean): TasteMode {
  if (editing) return f.tasteOn ? 'user' : 'off';
  return f.tasteOn ? 'user' : 'unset';
}

/** İçeceğin tipik tat profili; içecek yoksa ortalama. */
export function tasteFromDrink(drinkId: string): TasteVector {
  const d = drinkId ? getDrink(drinkId) : undefined;
  return { ...(d?.profile ?? DEFAULT_TASTE) };
}

/** Tat adımı açılırken: henüz karar yoksa içeceğin profiliyle doldur ve aç. */
export function enterTasteStep(f: EntryForm, mode: TasteMode): { form: EntryForm; mode: TasteMode } {
  if (mode !== 'unset') return { form: f, mode };
  if (f.tasteOn) return { form: f, mode: 'user' };
  return { form: { ...f, tasteOn: true, taste: tasteFromDrink(f.drinkId) }, mode: 'auto' };
}

/** "Tat notu ekle": içeceğin profiliyle yeniden aç. */
export function enableTaste(f: EntryForm): { form: EntryForm; mode: TasteMode } {
  return { form: { ...f, tasteOn: true, taste: tasteFromDrink(f.drinkId) }, mode: 'auto' };
}

/** "Tat notu ekleme": tat kaydedilmez. */
export function skipTaste(f: EntryForm): { form: EntryForm; mode: TasteMode } {
  return { form: { ...f, tasteOn: false, taste: { ...DEFAULT_TASTE } }, mode: 'off' };
}

export function setTasteAxis(f: EntryForm, k: keyof TasteVector, v: number): { form: EntryForm; mode: TasteMode } {
  return { form: { ...f, tasteOn: true, taste: { ...f.taste, [k]: v } }, mode: 'user' };
}

/** İçecek seçimi; tat otomatik dolduysa yeni içeceğin profiline geçer. */
export function chooseDrink(f: EntryForm, drinkId: string, mode: TasteMode): EntryForm {
  const next = pickDrink(f, drinkId);
  if (mode === 'auto') next.taste = tasteFromDrink(next.drinkId);
  return next;
}

/** Kahvelerimden seçim; tat otomatikse çekirdeğin profili gelir, "ekleme" dendiyse tat kapalı kalır. */
export function chooseBean(f: EntryForm, b: Bean, mode: TasteMode): { form: EntryForm; mode: TasteMode } {
  if (mode === 'off') {
    const applied = applyBeanToEntryForm(f, b);
    return { form: { ...applied, tasteOn: false, taste: f.taste }, mode };
  }
  if (mode === 'user') return { form: applyBeanToEntryForm(f, b), mode };
  return { form: applyBeanToEntryForm({ ...f, tasteOn: false }, b), mode: 'auto' };
}

// ——— İçecek arama ———

const fold = (s: string) =>
  s
    .toLocaleLowerCase('tr')
    .replace(/ı/g, 'i')
    .replace(/ş/g, 's')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .trim();

/** Ada göre (Türkçe karakterlere duyarsız) içecek süzme. */
export function filterDrinks(q: string, list: Drink[] = drinks): Drink[] {
  const t = fold(q);
  if (!t) return list;
  return list.filter((d) => fold(d.name).includes(t));
}

// ——— Zevk profili kupası ———

/** Kupa önizlemesi: bu kayıt kaydedilince tadı işaretli kayıt sayısı nasıl değişir. */
export function cupPreview(tastedBefore: number, tasteOn: boolean, min: number): { before: number; after: number; full: boolean } {
  const before = Math.min(min, tastedBefore);
  const after = Math.min(min, tastedBefore + (tasteOn ? 1 : 0));
  return { before, after, full: tastedBefore >= min };
}

/** Kaydetme özeti için kafein metni */
export function caffeineLabel(f: EntryForm): string {
  const n = parseCaffeine(f.caffeineMg);
  return n == null ? '—' : `${n} mg`;
}
