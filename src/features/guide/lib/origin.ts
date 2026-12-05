// "Kahve nereden gelir?" — uygulama (React) ve web rehberi (vanilla) için ortak, saf içerik + yardımcılar.
import type { TasteVector } from '../../../content/types';
import { lineIconSvg, type LineIconName } from '../../../components/lineIcons';

/** Kahvenin kirazdan fincana yolculuğu: ne olduğunu anlatan dört durak. */
export interface JourneyStop {
  id: 'kiraz' | 'isleme' | 'kavurma' | 'fincan';
  kicker: string;
  title: string;
  body: string;
}

export const journey: JourneyStop[] = [
  {
    id: 'kiraz',
    kicker: '01 · Meyve',
    title: 'Kahve bir meyvedir',
    body: 'Kahve ağacının kırmızı "kiraz"ının içinde iki çekirdek saklıdır. Fincandaki tadın temeli bu meyvenin yetiştiği toprak, rakım ve iklimdir.',
  },
  {
    id: 'isleme',
    kicker: '02 · İşleme',
    title: 'Kabuğundan ayrılır',
    body: 'Çekirdek meyve etinden yıkanarak (temiz, parlak) ya da meyveyle birlikte kurutularak (tatlı, meyvemsi) ayrılır. Bu seçim tadı baştan değiştirir.',
  },
  {
    id: 'kavurma',
    kicker: '03 · Kavurma',
    title: 'Yeşilden kahverengiye',
    body: 'Yeşil çekirdek kavrulunca aromalar uyanır. Açık kavrum bölgenin meyvesini, koyu kavrum çikolata ve karamelini öne çıkarır.',
  },
  {
    id: 'fincan',
    kicker: '04 · Fincan',
    title: 'Ve senin fincanın',
    body: 'Binlerce kilometrelik yolculuğun sonunda o bölgenin karakteri fincanında: asidite, gövde, tatlılık ve acılık.',
  },
];

/** İşleme yöntemlerinin tada etkisi (bölge kartında çipin açıklaması). */
export const processInfo: Record<string, string> = {
  'Yıkanmış': 'Meyve eti yıkanarak ayrılır: temiz, berrak, parlak asidite.',
  'Natural': 'Meyveyle birlikte güneşte kurur: tatlı, meyvemsi, şarabımsı.',
  'Honey': 'Meyve etinin bir kısmı üstünde kurur: bal gibi tatlı, yuvarlak.',
  'Pulped Natural': 'Kabuk soyulur, yapışkan katman kalır: tatlı ve gövdeli.',
  'Wet-hulled (Giling Basah)': 'Yarı nemliyken kabuğundan ayrılır: topraksı, ağır gövde.',
  'Monsooned': 'Muson rüzgârına açık bekletilir: yumuşak, düşük asiditeli, baharatlı.',
};

/** Tat notalarına küçük görsel ipuçları. */
const noteIcon: Record<string, LineIconName> = {
  yasemin: 'flower', bergamot: 'citrus', limon: 'citrus', 'yaban mersini': 'grape', şeftali: 'apple',
  karamel: 'droplet', 'kırmızı elma': 'apple', kakao: 'cookie', fındık: 'nut', 'kırmızı meyve': 'cherry',
  'sütlü çikolata': 'cookie', 'yer fıstığı': 'nut', 'frenk üzümü': 'grape', greyfurt: 'citrus', domates: 'cherry',
  böğürtlen: 'grape', 'bitter çikolata': 'cookie', 'kahverengi şeker': 'candy', portakal: 'citrus', baharat: 'flame',
  toprak: 'mountain', sedir: 'tree-pine', tütün: 'leaf',
  'kuru üzüm': 'grape', hurma: 'tree-palm', 'kara frenk üzümü': 'grape', çay: 'leaf', 'kırmızı erik': 'cherry', bal: 'droplets',
  hibiskus: 'flower-2', şarap: 'wine', vanilya: 'flower', 'kavrulmuş fındık': 'nut', 'tropik meyve': 'citrus', çiçek: 'flower-2',
};
/** Tat notası için çizgisel ikon (SVG dizesi). */
export const noteIconSvg = (note: string) => lineIconSvg(noteIcon[note.toLocaleLowerCase('tr')] ?? 'coffee');

export const tasteAxes: { key: keyof TasteVector; label: string }[] = [
  { key: 'acidity', label: 'Asidite' },
  { key: 'body', label: 'Gövde' },
  { key: 'sweetness', label: 'Tatlılık' },
  { key: 'bitterness', label: 'Acılık' },
];

/** Tat radarının köşeleri (merkez 0,0; yarıçap r; değerler 0–5). Üst, sağ, alt, sol. */
export function radarPoints(p: TasteVector, r: number): [number, number][] {
  return tasteAxes.map(({ key }, i) => {
    const v = Math.max(0.4, Math.min(5, p[key])) / 5;
    const a = -Math.PI / 2 + (i * Math.PI) / 2;
    return [Math.cos(a) * r * v, Math.sin(a) * r * v];
  });
}

export const pointsAttr = (pts: [number, number][]) => pts.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(' ');

/** İki radar arasında doğrusal geçiş (0–1). */
export const lerpPoints = (a: [number, number][], b: [number, number][], t: number): [number, number][] =>
  a.map(([x, y], i) => [x + (b[i][0] - x) * t, y + (b[i][1] - y) * t]);

export { HOME, routePath } from '../../../art/regionGeo';

/* ---- Yolculuk ikonları: hem uygulama (React) hem web (vanilla) aynı SVG'yi kullanır; animasyon origin.css'te. ---- */
const BEAN = (cls: string, x = 0, y = 0, r = 0) =>
  `<g class="o-bean ${cls}" transform="translate(${x} ${y}) rotate(${r})"><ellipse rx="7" ry="10" class="o-bean__body"/><path d="M0 -8C-3.4 -3 3.4 3 0 8" class="o-bean__crease"/></g>`;

const ICONS: Record<JourneyStop['id'], string> = {
  kiraz: `<path d="M-20 -22Q-2 -26 6 -14" class="o-stem"/><path d="M-4 -21q6 -8 14 -5q-6 6 -14 5z" class="o-leaf"/>
    ${BEAN('o-bean--l', -1, 6, -12)}${BEAN('o-bean--r', 1, 6, 12)}
    <circle cx="0" cy="6" r="15" class="o-cherry"/><circle cx="-5" cy="0" r="3.4" class="o-shine"/>`,
  isleme: `<g class="o-sun" transform="translate(14 -14)"><circle r="6"/><path d="M0 -11v3M0 8v3M-11 0h3M8 0h3M-8 -8l2 2M6 6l2 2M-8 8l2 -2M6 -6l2 -2"/></g>
    <path d="M-24 20h48" class="o-bed"/><g class="o-dry">${BEAN('', -10, 10, 80)}${BEAN('', 6, 11, 100)}</g>
    <path d="M-16 -6q2 -4 0 -8M-6 -2q2 -4 0 -8" class="o-vapor"/>`,
  kavurma: `${BEAN('o-roast', 0, -4, 20).replace('<g class="o-bean o-roast"', '<g class="o-bean o-roast" style="transform-box:fill-box"')}
    <g class="o-flame" transform="translate(0 18)"><path d="M0 -10C6 -4 6 2 0 4C-6 2 -6 -4 0 -10Z"/><path d="M0 -4C3 -1 3 2 0 3C-3 2 -3 -1 0 -4Z" class="o-flame__in"/></g>`,
  fincan: `<path d="M-14 -4h26v10a13 13 0 0 1 -26 0z" class="o-cup"/><path d="M12 0a5 5 0 0 1 0 9" class="o-cup__handle"/>
    <path d="M-20 22h36" class="o-saucer"/><ellipse cx="-1" cy="-4" rx="13" ry="2.4" class="o-coffee"/>
    <path d="M-7 -10q-3 -5 0 -9t0 -9M-1 -10q-3 -5 0 -9t0 -9M5 -10q-3 -5 0 -9t0 -9" class="o-steam"/>`,
};

export const journeyIcon = (id: JourneyStop['id']) =>
  `<svg viewBox="-30 -30 60 60" class="o-icon o-icon--${id}" aria-hidden="true" focusable="false">${ICONS[id]}</svg>`;

/* ---- Haritadaki küçük bölge kartı (ortak HTML) ---- */
const escHtml = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
export function miniCard(r: { id: string; name: string; continent: string; typicalNotes: string[]; profile: TasteVector }): string {
  const bars = tasteAxes.map(({ key, label }) => {
    const v = Math.max(0, Math.min(5, Math.round(r.profile[key])));
    return `<span class="wmc__bar"><em>${label}</em><i style="--v:${v / 5}"></i></span>`;
  }).join('');
  return `<p class="wmc__cap">${escHtml(r.continent)}</p>
    <p class="wmc__name">${escHtml(r.name)}</p>
    <p class="wmc__notes">${r.typicalNotes.slice(0, 3).map((n) => `<span>${noteIconSvg(n)}${escHtml(n)}</span>`).join('')}</p>
    <div class="wmc__bars">${bars}</div>
    <button type="button" class="wmc__more" data-card-more="${r.id}">Detaylar →</button>`;
}
