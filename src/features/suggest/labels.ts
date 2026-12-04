import type { Equipment, MilkPref, Mood, TimePref } from '../../content/types';
import type { ImageKey } from '../../content/images';

/** Bir cevap seçeneği: fotoğraf (images.ts anahtarı), etiket ve kısa, esprili bir alt satır. */
export interface QuizOption<T> {
  value: T;
  art: ImageKey;
  label: string;
  hint: string;
}

export const MOOD_OPTIONS: QuizOption<Mood>[] = [
  { value: 'wake', art: 'mood:wake', label: 'Uyanmam lazım', hint: 'Gözlerim açılsın, hemen.' },
  { value: 'enjoy', art: 'mood:enjoy', label: 'Keyif', hint: 'Acele yok, yudum yudum.' },
  { value: 'light', art: 'mood:light', label: 'Hafif bir şey', hint: 'Yormasın, okşasın.' },
  { value: 'sweet', art: 'mood:sweet', label: 'Tatlı bir şey', hint: 'Canım tatlı çekti, itiraf.' },
];

export const MILK_OPTIONS: QuizOption<MilkPref>[] = [
  { value: 'yes', art: 'milk:yes', label: 'Evet', hint: 'Yumuşak olsun, kremamsı.' },
  { value: 'no', art: 'milk:no', label: 'Hayır', hint: 'Saf, sade, dürüst.' },
  { value: 'any', art: 'milk:any', label: 'Fark etmez', hint: 'Sürpriz yap.' },
];

export const TIME_OPTIONS: QuizOption<TimePref>[] = [
  { value: 2, art: 'time:quick', label: '2 dk', hint: 'Kapıdayım, koş!' },
  { value: 5, art: 'time:medium', label: '5 dk', hint: 'Bir nefeslik mola.' },
  { value: 'relaxed', art: 'time:relaxed', label: 'Acelem yok', hint: 'Ritüel zamanı.' },
];

export const EQUIPMENT_OPTIONS: QuizOption<Equipment>[] = [
  { value: 'cezve', art: 'equipment:cezve', label: 'Cezve', hint: 'Köpüğü bol olsun.' },
  { value: 'frenchpress', art: 'equipment:frenchpress', label: 'French press', hint: 'Bas, bekle, iç.' },
  { value: 'v60', art: 'equipment:v60', label: 'V60', hint: 'Damla damla sabır.' },
  { value: 'moka', art: 'equipment:moka', label: 'Moka pot', hint: 'Fokur fokur İtalya.' },
  { value: 'espresso', art: 'equipment:espresso', label: 'Espresso makinesi', hint: 'Evde bar keyfi.' },
  { value: 'aeropress', art: 'equipment:aeropress', label: 'Aeropress', hint: 'Bas, çevir, şak.' },
  { value: 'none', art: 'equipment:none', label: 'Hiçbiri', hint: 'Dışarıdayım, kafeden alırım.' },
];

export const EQUIPMENT_STORAGE_KEY = 'coffem.equipment';
export const QUIZ_DRAFT_KEY = 'coffem.quizDraft';
