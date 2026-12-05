import type { LineIconName } from '../components/lineIcons';
// "Mutfağında ne var?" — kullanıcının evindeki kahve, malzeme ve mutfak aletleri.
// Öneriler ve tarif listesi bununla süzülür: yalnızca gerçekten yapabileceklerini gösteririz.
import type { Recipe } from './types';

export type PantryItem =
  // Kahve
  | 'hazir-kahve' | 'turk-kahvesi' | 'filtre-kahve' | 'dibek' | 'menengic'
  // Süt ve tatlandırıcılar
  | 'sut' | 'seker' | 'bal' | 'kakao' | 'karamel' | 'yogunlastirilmis-sut' | 'krema' | 'dondurma'
  // Diğer
  | 'buz' | 'tonik' | 'muz' | 'tarcin' | 'kakule'
  // Mutfak aletleri
  | 'kavanoz' | 'blender' | 'mikser' | 'sut-kopurtucu' | 'degirmen' | 'kettle' | 'mikrodalga' | 'tarti';

export interface PantryOption {
  value: PantryItem;
  label: string;
  icon: LineIconName;
  /** Kahve bilmeyen biri için kısa açıklama */
  hint?: string;
}

export interface PantryGroup {
  id: 'kahve' | 'sut' | 'diger' | 'alet';
  title: string;
  items: PantryOption[];
}

export const PANTRY_GROUPS: PantryGroup[] = [
  {
    id: 'kahve',
    title: 'Hangi kahve var?',
    items: [
      { value: 'hazir-kahve', label: 'Hazır kahve', icon: 'package', hint: 'Granül, suda eriyen (Nescafé gibi)' },
      { value: 'turk-kahvesi', label: 'Türk kahvesi', icon: 'coffee', hint: 'Un gibi ince, cezvede pişen' },
      { value: 'filtre-kahve', label: 'Filtre / çekirdek kahve', icon: 'bean', hint: 'Öğütülmüş filtre kahve ya da çekirdek' },
      { value: 'dibek', label: 'Dibek kahvesi', icon: 'wheat' },
      { value: 'menengic', label: 'Menengiç', icon: 'nut', hint: 'Kafeinsiz, fıstıksı' },
    ],
  },
  {
    id: 'sut',
    title: 'Süt ve tatlılar',
    items: [
      { value: 'sut', label: 'Süt', icon: 'milk' },
      { value: 'seker', label: 'Şeker', icon: 'candy' },
      { value: 'bal', label: 'Bal', icon: 'droplets' },
      { value: 'kakao', label: 'Kakao / çikolata', icon: 'cookie' },
      { value: 'karamel', label: 'Karamel sos / şurup', icon: 'droplet' },
      { value: 'yogunlastirilmis-sut', label: 'Yoğunlaştırılmış süt', icon: 'cylinder' },
      { value: 'krema', label: 'Krem şanti / krema', icon: 'ice-cream-cone' },
      { value: 'dondurma', label: 'Vanilyalı dondurma', icon: 'ice-cream-bowl' },
    ],
  },
  {
    id: 'diger',
    title: 'Dolapta başka',
    items: [
      { value: 'buz', label: 'Buz', icon: 'snowflake' },
      { value: 'tonik', label: 'Tonik', icon: 'glass-water' },
      { value: 'muz', label: 'Muz', icon: 'banana' },
      { value: 'tarcin', label: 'Tarçın', icon: 'sprout' },
      { value: 'kakule', label: 'Kakule', icon: 'leaf' },
    ],
  },
  {
    id: 'alet',
    title: 'Mutfak aletleri',
    items: [
      { value: 'kavanoz', label: 'Kapaklı kavanoz', icon: 'amphora', hint: 'Frappe, soğuk demleme' },
      { value: 'blender', label: 'Blender', icon: 'blend', hint: 'Shake, buzlu kahve' },
      { value: 'mikser', label: 'Mikser / çırpma teli', icon: 'cup-soda', hint: 'Dalgona köpüğü' },
      { value: 'sut-kopurtucu', label: 'Süt köpürtücü', icon: 'milk', hint: 'Latte, cappuccino köpüğü' },
      { value: 'degirmen', label: 'Kahve değirmeni', icon: 'bean', hint: 'Çekirdeği taze çek' },
      { value: 'kettle', label: 'Kettle / su ısıtıcı', icon: 'flame', hint: 'İnce ağızlıysa V60 için ideal' },
      { value: 'mikrodalga', label: 'Mikrodalga', icon: 'microwave', hint: 'Sütü ısıt, köpüğü sabitle' },
      { value: 'tarti', label: 'Mutfak tartısı', icon: 'scale', hint: 'Gramı tutturmak için' },
    ],
  },
];

/** Demlikler/makineler: "Mutfak aletleri" grubunda malzemelerle birlikte gösterilir (ayar: equipment). */
export const BREWERS: { value: 'cezve' | 'frenchpress' | 'moka' | 'v60' | 'aeropress' | 'espresso'; label: string; hint: string }[] = [
  { value: 'cezve', label: 'Cezve', hint: 'Türk kahvesi, dibek, menengiç' },
  { value: 'frenchpress', label: 'French press', hint: 'Bas-demle; süt de köpürtür' },
  { value: 'moka', label: 'Moka pot', hint: 'Ocakta espresso benzeri' },
  { value: 'v60', label: 'V60 / filtre demlik', hint: 'Damla damla filtre kahve' },
  { value: 'aeropress', label: 'AeroPress', hint: 'Bas, çevir; seyahatte de olur' },
  { value: 'espresso', label: 'Espresso makinesi', hint: 'Latte, cappuccino, flat white' },
];

export const PANTRY_ITEMS: PantryItem[] = PANTRY_GROUPS.flatMap((g) => g.items.map((i) => i.value));
const LABELS = new Map(PANTRY_GROUPS.flatMap((g) => g.items.map((i) => [i.value, i] as const)));
export const pantryOption = (v: PantryItem) => LABELS.get(v)!;
export const isPantryItem = (v: unknown): v is PantryItem => typeof v === 'string' && LABELS.has(v as PantryItem);

/**
 * Her tarifin olmazsa olmazları (ekipman hariç; "isteğe göre" malzemeler sayılmaz).
 * Su, ocak, kupa ve kaşık herkeste var sayılır.
 */
export const RECIPE_NEEDS: Record<string, PantryItem[]> = {
  'turk-kahvesi': ['turk-kahvesi'],
  'sutlu-turk-kahvesi': ['turk-kahvesi', 'sut'],
  v60: ['filtre-kahve'],
  aeropress: ['filtre-kahve'],
  'french-press': ['filtre-kahve'],
  'soguk-demleme': ['filtre-kahve'],
  'moka-pot': ['filtre-kahve'],
  'moka-latte': ['filtre-kahve', 'sut'],
  'moka-americano': ['filtre-kahve'],
  espresso: ['filtre-kahve'],
  americano: ['filtre-kahve'],
  latte: ['filtre-kahve', 'sut'],
  cappuccino: ['filtre-kahve', 'sut'],
  'flat-white': ['filtre-kahve', 'sut'],
  mocha: ['filtre-kahve', 'sut', 'kakao'],
  'karamel-latte': ['filtre-kahve', 'sut', 'karamel'],
  'buzlu-latte': ['filtre-kahve', 'sut', 'buz'],
  'hazir-kahve': ['hazir-kahve'],
  'sutlu-hazir-kahve': ['hazir-kahve', 'sut'],
  dalgona: ['hazir-kahve', 'seker', 'sut'],
  frappe: ['hazir-kahve', 'buz', 'kavanoz'],
  'kavanoz-cold-brew': ['filtre-kahve', 'kavanoz'],
  'tencerede-kahve': ['filtre-kahve'],
  'kahveli-muz-shake': ['hazir-kahve', 'muz', 'sut', 'blender'],
  'hazir-kahve-mocha': ['hazir-kahve', 'kakao', 'sut'],
  'kavanoz-latte': ['hazir-kahve', 'sut', 'kavanoz'],
  'dibek-kahvesi': ['dibek'],
  'menengic-kahvesi': ['menengic', 'sut'],
  'kakuleli-turk-kahvesi': ['turk-kahvesi', 'kakule'],
  'french-press-latte': ['filtre-kahve', 'sut'],
  'cafe-au-lait': ['filtre-kahve', 'sut'],
  'kahve-tonik': ['filtre-kahve', 'tonik', 'buz'],
  'balli-tarcinli-kahve': ['filtre-kahve', 'bal', 'tarcin'],
  affogato: ['filtre-kahve', 'dondurma'],
  'vietnam-kahvesi': ['filtre-kahve', 'yogunlastirilmis-sut', 'buz'],
  shakerato: ['filtre-kahve', 'buz', 'kavanoz'],
  'viyana-kahvesi': ['filtre-kahve', 'krema'],
  'buzlu-americano': ['filtre-kahve', 'buz'],
};

export const recipeNeeds = (r: Pick<Recipe, 'id'>): PantryItem[] => RECIPE_NEEDS[r.id] ?? [];

/** Kilerde eksik olanlar (pantry verilmediyse hiçbir şey eksik sayılmaz). */
export function missingFor(r: Pick<Recipe, 'id'>, pantry: readonly PantryItem[] | null | undefined): PantryItem[] {
  if (!pantry) return [];
  const have = new Set(pantry);
  return recipeNeeds(r).filter((n) => !have.has(n));
}

export const hasAllFor = (r: Pick<Recipe, 'id'>, pantry: readonly PantryItem[] | null | undefined) => missingFor(r, pantry).length === 0;
