// Tarif adımı metninden demleme hareketi çıkarımı — saf, Türkçe anahtar kelime tabanlı.
import type { Equipment } from '../content/types';

export const BREW_ACTIONS = [
  'heat',
  'grind',
  'rinse',
  'add-coffee',
  'bloom',
  'pour',
  'stir',
  'steep',
  'press',
  'brew-espresso',
  'steam-milk',
  'serve',
  'wait-long',
  'other',
] as const;

export type BrewAction = (typeof BREW_ACTIONS)[number];

const L = '\\p{L}';
/** Tam kelime (Türkçe harfler dahil) */
const word = (w: string) => new RegExp(`(?<!${L})${w}(?!${L})`, 'u');

type Rule = [BrewAction, (t: string) => boolean];

const has = (re: RegExp) => (t: string) => re.test(t);

/**
 * Sıra önemli: ilk eşleşen kazanır. Bir adımda birden çok fiil olduğunda
 * görsel olarak en belirleyici olanı (ör. "kahveyi ekle ve karıştır" → stir) seçilir.
 */
const RULES: Rule[] = [
  ['wait-long', has(/saat|gece|buzdolab/)],
  ['brew-espresso', has(/shot|ristretto|espresso alınca|demlemeyi başlat/)],
  [
    'serve',
    (t) =>
      /servis|afiyet|keyfini|kahven hazır|paylaştır|fincana|fincanın kenar|bardağa/.test(t) || word('iç').test(t),
  ],
  ['steam-milk', (t) => /köpürt|buhar(?!lan)/.test(t) || (/(pitcher'ı|tezgâha|tezgaha)[^.]*vur/.test(t) && !/dök/.test(t))],
  ['press', has(/bastır(?!ma)|tamp/)],
  ['rinse', has(/(filtre|kâğıt|kağıt)\p{L}*[^.]*ısla|durula/u)],
  ['bloom', has(/bloom|gazı/)],
  // "Hazneyi önceden ısıtılmış suyla doldur" bir döküştür, ocak sonraki cümlede anılsa da.
  ['pour', has(/hazneyi [^.]*doldur/)],
  ['heat', has(/ateş|ocağ|ocak|kaynat(?!ma)|ısıt(?!ılm)|ılıt/)],
  ['grind', has(/öğüt|taze çek|kahveyi çek/)],
  ['stir', has(/karıştır(?!ma)|kabuğu/)],
  ['steep', has(/demlen|süzülmesini|dinlendir|telve çök/)],
  ['add-coffee', has(/huni/)],
  ['pour', has(/dök|doldur|gezdir|tamamla/)],
  ['add-coffee', has(/kahve\p{L}* [^.]*(koy|ekle)/u)],
  ['pour', has(/koy|ekle/)],
  // Ev tarifleri (dalgona, frappe, shake…): yukarıdakilerin hiçbiri tutmazsa
  ['heat', has(/demle(?!n)/)],
  ['stir', has(/çırp|çalkala|pompala|blender|pürüzsüz|erit/)],
  ['serve', has(/serp|süsle/)],
  ['pour', has(/yerleştir/)],
];

export function normalizeStepText(text: string): string {
  return text.toLocaleLowerCase('tr-TR').replace(/[’`]/g, "'");
}

/** Adım metnini bir demleme hareketine eşler. Eşleşme yoksa 'other'. */
export function classifyStep(text: string, _equipment?: Equipment): BrewAction {
  const t = normalizeStepText(text);
  for (const [action, test] of RULES) if (test(t)) return action;
  return 'other';
}

/**
 * Adımda başka bir kap anılıyorsa çizimde onu kullan (ör. moka tarifinde
 * "sütü cezvede ısıt" → cezve; "french press'e dök" → french press; "kupaya" → kupa).
 */
export function stepEquipment(text: string, equipment: Equipment): Equipment {
  const t = normalizeStepText(text);
  if (/cezve/.test(t)) return 'cezve';
  if (/french press/.test(t)) return 'frenchpress';
  if (/kettle|kupaya|kupanın/.test(t) && equipment !== 'aeropress') return 'none';
  return equipment;
}
