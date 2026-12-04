// Kahve formunun saf durumu: bölge/kavrum değişince standart profili uygula (elle değiştirilmediyse).
import type { Bean, RoastLevel, TasteVector } from '../../content/types';
import type { NewBean } from '../../db/beans';
import { beanDefaultsForRegion, getRegion, ROAST_LABELS } from './defaults';

export interface BeanForm {
  name: string;
  roaster: string;
  /** '' = Harman / Diğer */
  regionId: string;
  origin: string;
  process: string;
  roast: RoastLevel;
  notes: string[];
  profile: TasteVector;
  finished: boolean;
  /** Kullanıcı elle değiştirdi mi — değiştirdiyse bölge/kavrum değişimi ezmez */
  touched: { profile: boolean; notes: boolean; process: boolean };
}

export const MAX_NOTES = 30;
export const MAX_NOTE_LEN = 60;

export function emptyBeanForm(): BeanForm {
  const d = beanDefaultsForRegion(undefined, 'medium');
  return {
    name: '',
    roaster: '',
    regionId: '',
    origin: '',
    process: '',
    roast: 'medium',
    notes: d.notes,
    profile: d.profile,
    finished: false,
    touched: { profile: false, notes: false, process: false },
  };
}

const sameProfile = (a: TasteVector, b: TasteVector) =>
  a.acidity === b.acidity && a.body === b.body && a.sweetness === b.sweetness && a.bitterness === b.bitterness;
const sameList = (a: string[], b: string[]) => a.length === b.length && a.every((x, i) => x === b[i]);

/** Kayıtlı kahveden form; değerler bölge varsayılanlarından farklıysa "elle değiştirilmiş" sayılır. */
export function beanFormFromBean(b: Bean): BeanForm {
  const d = beanDefaultsForRegion(b.regionId, b.roast);
  return {
    name: b.name,
    roaster: b.roaster ?? '',
    regionId: b.regionId ?? '',
    origin: b.origin ?? '',
    process: b.process ?? '',
    roast: b.roast,
    notes: [...b.notes],
    profile: { ...b.profile },
    finished: b.finished,
    touched: {
      profile: !sameProfile(b.profile, d.profile),
      notes: !sameList(b.notes, d.notes),
      process: (b.process ?? '') !== (d.process ?? ''),
    },
  };
}

/** Bölge ya da kavrum değişti: dokunulmamış alanlara standart değerleri yükle. */
export function applyRegionRoast(f: BeanForm, regionId: string, roast: RoastLevel): { form: BeanForm; applied: boolean } {
  const d = beanDefaultsForRegion(regionId || undefined, roast);
  const next: BeanForm = { ...f, regionId, roast };
  let applied = false;
  if (!f.touched.profile) {
    next.profile = d.profile;
    applied = true;
  }
  if (!f.touched.notes && regionId !== f.regionId) next.notes = d.notes;
  if (!f.touched.process && regionId !== f.regionId) next.process = d.process ?? '';
  return { form: next, applied };
}

export function addNote(f: BeanForm, raw: string): BeanForm {
  const note = raw.trim().slice(0, MAX_NOTE_LEN);
  if (!note || f.notes.length >= MAX_NOTES) return f;
  if (f.notes.some((n) => n.toLocaleLowerCase('tr') === note.toLocaleLowerCase('tr'))) return f;
  return { ...f, notes: [...f.notes, note], touched: { ...f.touched, notes: true } };
}

export function removeNote(f: BeanForm, note: string): BeanForm {
  return { ...f, notes: f.notes.filter((n) => n !== note), touched: { ...f.touched, notes: true } };
}

export function setAxis(f: BeanForm, key: keyof TasteVector, v: number): BeanForm {
  return { ...f, profile: { ...f.profile, [key]: v }, touched: { ...f.touched, profile: true } };
}

export function validateBean(f: BeanForm): { name?: string } {
  return f.name.trim() ? {} : { name: 'Kahvene bir ad ver (örn. paketin üstündeki isim).' };
}

export function toBean(f: BeanForm): NewBean {
  const opt = (s: string) => s.trim() || undefined;
  return {
    name: f.name.trim(),
    roaster: opt(f.roaster),
    regionId: f.regionId || undefined,
    origin: opt(f.origin),
    process: opt(f.process),
    roast: f.roast,
    notes: f.notes,
    profile: f.profile,
    finished: f.finished,
  };
}

/** Türkçe tamlayan eki: "Kenya'nın", "Peru'nun", "Kolombiya'nın", "Mısır'ın". */
export function genitive(name: string): string {
  const lower = name.toLocaleLowerCase('tr');
  const vowels = [...lower].filter((c) => 'aeıioöuü'.includes(c));
  const last = vowels[vowels.length - 1] ?? 'a';
  const v = 'aı'.includes(last) ? 'ı' : 'ei'.includes(last) ? 'i' : 'ou'.includes(last) ? 'u' : 'ü';
  const endsWithVowel = 'aeıioöuü'.includes(lower[lower.length - 1] ?? '');
  return `${name}'${endsWithVowel ? 'n' : ''}${v}n`;
}

/** "Kenya'nın standart profili yüklendi (açık kavrum) — istersen değiştir." */
export function defaultsNotice(regionId: string, roast: RoastLevel): string {
  const r = getRegion(regionId || undefined);
  const roastText = ROAST_LABELS[roast].toLocaleLowerCase('tr');
  return r
    ? `${genitive(r.name)} standart profili yüklendi (${roastText}) — istersen değiştir.`
    : `Dengeli bir başlangıç profili yüklendi (${roastText}) — istersen değiştir.`;
}
