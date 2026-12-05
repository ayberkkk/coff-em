// Öneri akışındaki mutfak soruları: hepsi tek seçimli (dokununca otomatik geçer).
// Web (landing/suggest.ts) ve uygulama (QuizScreen) aynı soruları ve aynı çeviriyi kullanır.
import type { PantryItem } from '../../content/pantry';
import type { Equipment } from '../../content/types';

export type CoffeeHave = 'hazir-kahve' | 'turk-kahvesi' | 'filtre-kahve' | 'yok';
export type ExtraHave = 'dondurma' | 'kakao' | 'bal-tarcin' | 'krema' | 'tonik' | 'yok';

export interface TileOption<T> { value: T; label: string; hint: string; emoji: string }

export const GEAR_OPTIONS: TileOption<Equipment>[] = [
  { value: 'none', label: 'Hiçbiri', hint: 'Kupa, kaşık, ocak yeter', emoji: '☕' },
  { value: 'cezve', label: 'Cezve', hint: 'Türk kahvesi', emoji: '🫖' },
  { value: 'frenchpress', label: 'French press', hint: 'Bas, bekle, iç', emoji: '🧋' },
  { value: 'moka', label: 'Moka pot', hint: 'Ocakta yoğun kahve', emoji: '🌋' },
  { value: 'v60', label: 'V60 / filtre', hint: 'Damla damla', emoji: '💧' },
  { value: 'espresso', label: 'Espresso makinesi', hint: 'Evde kafe', emoji: '⚙️' },
];

export const COFFEE_OPTIONS: TileOption<CoffeeHave>[] = [
  { value: 'hazir-kahve', label: 'Hazır kahve', hint: 'Granül, suda eriyen', emoji: '🫙' },
  { value: 'turk-kahvesi', label: 'Türk kahvesi', hint: 'Un gibi ince', emoji: '☕' },
  { value: 'filtre-kahve', label: 'Filtre / çekirdek', hint: 'Öğütülmüş ya da çekirdek', emoji: '🫘' },
  { value: 'yok', label: 'Hiç kahvem yok', hint: 'Dışarıdan alırım', emoji: '🛍️' },
];

export const EXTRA_OPTIONS: TileOption<ExtraHave>[] = [
  { value: 'dondurma', label: 'Dondurma', hint: 'Affogato olur', emoji: '🍨' },
  { value: 'kakao', label: 'Kakao / çikolata', hint: 'Mocha olur', emoji: '🍫' },
  { value: 'bal-tarcin', label: 'Bal, tarçın', hint: 'Kış kupası', emoji: '🍯' },
  { value: 'krema', label: 'Krem şanti', hint: 'Viyana kahvesi', emoji: '🍦' },
  { value: 'tonik', label: 'Tonik', hint: 'Kahve tonik', emoji: '🫧' },
  { value: 'yok', label: 'Hiçbiri', hint: 'Sade gidelim', emoji: '🙂' },
];

/** Neredeyse her evde olanlar: ayrıca sormuyoruz. */
const STAPLES: PantryItem[] = ['sut', 'seker', 'buz', 'kavanoz'];
const EXTRA_ITEMS: Record<ExtraHave, PantryItem[]> = {
  dondurma: ['dondurma'], kakao: ['kakao'], 'bal-tarcin': ['bal', 'tarcin'], krema: ['krema'], tonik: ['tonik'], yok: [],
};

/** Üç tek seçimli cevaptan kiler listesi. */
export function pantryFrom(coffee: CoffeeHave, extra: ExtraHave): PantryItem[] {
  return [...(coffee === 'yok' ? [] : [coffee]), ...STAPLES, ...EXTRA_ITEMS[extra]];
}

/** V60 seçen AeroPress tariflerini de görebilsin. */
export const gearList = (g: Equipment): Equipment[] => (g === 'v60' ? ['v60', 'aeropress'] : [g]);
