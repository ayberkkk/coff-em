// Coff'em içerik ve alan tipleri — content/, engine/ ve db/ bu sözleşmeyi paylaşır.

export type Equipment = 'cezve' | 'frenchpress' | 'v60' | 'moka' | 'espresso' | 'aeropress' | 'none';

export type Mood = 'wake' | 'enjoy' | 'light' | 'sweet';
export type MilkPref = 'yes' | 'no' | 'any';
export type TimePref = 2 | 5 | 'relaxed';

export type FlavorTag = 'chocolatey' | 'fruity' | 'nutty' | 'floral' | 'caramel' | 'spicy';

/** 1-5 arası tat ekseni değerleri */
export interface TasteVector {
  acidity: number;
  body: number;
  sweetness: number;
  bitterness: number;
}

export type GrindSize = 'extra-fine' | 'fine' | 'medium-fine' | 'medium' | 'medium-coarse' | 'coarse';

export interface RecipeStep {
  text: string;
  /** Süreli adım ise saniye cinsinden; zamanlayıcı gösterilir */
  seconds?: number;
}

export interface Recipe {
  id: string;
  name: string;
  equipment: Equipment;
  /** Kısa, samimi bir cümle */
  summary: string;
  /** Hazırlık dahil toplam yaklaşık süre (dakika) */
  totalMinutes: number;
  difficulty: 1 | 2 | 3;
  coffeeGrams: number;
  waterMl: number;
  /** Süt gerekiyorsa ml */
  milkMl?: number;
  grind: GrindSize;
  /** Su sıcaklığı °C; soğuk demleme için oda sıcaklığı vb. */
  waterTempC: number;
  ingredients: string[];
  steps: RecipeStep[];
  tips?: string[];
}

export interface Drink {
  id: string;
  name: string;
  description: string;
  /** Yaklaşık kafein (mg, tek porsiyon) */
  caffeineMg: number;
  hasMilk: boolean;
  /** 1-5: ne kadar sert/yoğun */
  strength: number;
  profile: TasteVector;
  moods: Mood[];
  /** Bu içeceği yapan tarifler (farklı ekipmanlar) */
  recipeIds: string[];
  /** Ekipman yoksa: kafeden/hazır alınabilir mi */
  availableOutside: boolean;
  /** Ritüel/keyif değeri yüksek mi (Türk kahvesi, V60 gibi) */
  ritual?: boolean;
  emoji?: string;
}

export interface GlossaryTerm {
  id: string;
  term: string;
  /** 1-3 cümle, samimi */
  definition: string;
  related?: string[];
}

export interface Region {
  id: string;
  name: string;
  continent: string;
  /** Genel tat karakteri */
  summary: string;
  typicalNotes: string[];
  profile: TasteVector;
  processes: string[];
  funFact?: string;
}

// ---- Günlük (db) ----

export type Place = { kind: 'home' } | { kind: 'cafe'; name: string };

export interface Entry {
  id: string;
  createdAt: number;
  name: string;
  drinkId?: string;
  recipeId?: string;
  place: Place;
  bean?: string;
  regionId?: string;
  photoId?: string;
  rating: 1 | 2 | 3 | 4 | 5;
  taste?: TasteVector;
  tags: FlavorTag[];
  note?: string;
  caffeineMg: number;
  favorite: boolean;
  neverAgain: boolean;
}

// ---- Kahvelerim (kullanıcının kendi çekirdekleri, db) ----

export type RoastLevel = 'light' | 'medium' | 'dark';

export interface Bean {
  id: string;
  createdAt: number;
  name: string;
  roaster?: string;
  regionId?: string;
  /** Serbest metin: 'Yirgacheffe', 'Huila' ya da harman adı */
  origin?: string;
  process?: string;
  roast: RoastLevel;
  notes: string[];
  profile: TasteVector;
  finished: boolean;
}
