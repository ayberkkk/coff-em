// Öneri akışındaki mutfak soruları: hepsi tek seçimli (dokununca otomatik geçer).
// Web (landing/suggest.ts) ve uygulama (QuizScreen) aynı soruları ve aynı çeviriyi kullanır.
import type { PantryItem } from '../../content/pantry';
import type { Equipment } from '../../content/types';
import type { LineIconName } from '../../components/lineIcons';

export type CoffeeHave = 'hazir-kahve' | 'turk-kahvesi' | 'filtre-kahve' | 'yok';
export type ExtraHave = 'dondurma' | 'kakao' | 'bal-tarcin' | 'krema' | 'tonik' | 'yok';

export interface TileOption<T> { value: T; label: string; hint: string; icon: LineIconName }

export const GEAR_OPTIONS: TileOption<Equipment>[] = [
  { value: 'none', label: 'Hiçbiri', hint: 'Kupa, kaşık, ocak yeter', icon: 'utensils' },
  { value: 'cezve', label: 'Cezve', hint: 'Türk kahvesi', icon: 'flame' },
  { value: 'frenchpress', label: 'French press', hint: 'Bas, bekle, iç', icon: 'beaker' },
  { value: 'moka', label: 'Moka pot', hint: 'Ocakta yoğun kahve', icon: 'cooking-pot' },
  { value: 'v60', label: 'V60 / filtre', hint: 'Damla damla', icon: 'filter' },
  { value: 'espresso', label: 'Espresso makinesi', hint: 'Evde kafe', icon: 'coffee' },
];

export const COFFEE_OPTIONS: TileOption<CoffeeHave>[] = [
  { value: 'hazir-kahve', label: 'Hazır kahve', hint: 'Granül, suda eriyen', icon: 'package' },
  { value: 'turk-kahvesi', label: 'Türk kahvesi', hint: 'Un gibi ince', icon: 'coffee' },
  { value: 'filtre-kahve', label: 'Filtre / çekirdek', hint: 'Öğütülmüş ya da çekirdek', icon: 'bean' },
  { value: 'yok', label: 'Hiç kahvem yok', hint: 'Dışarıdan alırım', icon: 'shopping-bag' },
];

export const EXTRA_OPTIONS: TileOption<ExtraHave>[] = [
  { value: 'dondurma', label: 'Dondurma', hint: 'Affogato olur', icon: 'ice-cream-bowl' },
  { value: 'kakao', label: 'Kakao / çikolata', hint: 'Mocha olur', icon: 'cookie' },
  { value: 'bal-tarcin', label: 'Bal, tarçın', hint: 'Kış kupası', icon: 'droplets' },
  { value: 'krema', label: 'Krem şanti', hint: 'Viyana kahvesi', icon: 'ice-cream-cone' },
  { value: 'tonik', label: 'Tonik', hint: 'Kahve tonik', icon: 'glass-water' },
  { value: 'yok', label: 'Hiçbiri', hint: 'Sade gidelim', icon: 'circle-slash' },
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
