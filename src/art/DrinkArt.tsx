/**
 * Coff'em içecek illüstrasyonları — tek stil, tek kaynak.
 *
 * Her çizim `ArtColors` alan ve SVG iç işaretlemesi (string) döndüren bir fonksiyon.
 * Aynı fonksiyon hem React bileşeninde (CSS değişkenli renklerle, temayı takip eder)
 * hem de `drinkArtSvgString` ile (düz hex renklerle, <canvas> paylaşım kartı için) kullanılır.
 *
 * Stil kuralları: 64×64 viewBox, yan görünüm, kalın yuvarlak mürekkep kontur (2.25),
 * düz duotone dolgular, zemin çizgisi y≈54 (fincanlarda tabak), çizim başına ~5 renk.
 */

export interface ArtColors {
  /** Kontur / mürekkep — --color-primary */
  ink: string;
  /** Kiremit vurgu — --color-secondary */
  accent: string;
  /** Crema / karamel — --color-crema */
  crema: string;
  /** Süt köpüğü / tabak — --color-latte */
  latte: string;
  /** Kağıt / beyaz porselen — --color-surface-container-lowest */
  paper: string;
  /** Yumuşak vurgu yüzeyi — --color-secondary-container */
  tint: string;
  /** Adaçayı — --color-tertiary */
  sage: string;
  /** Kahve sıvısı */
  coffee: string;
  /** Sütlü kahve */
  milky: string;
  /** Latte katmanı */
  latteLayer: string;
  /** Koyu kahve / çikolata */
  dark: string;
}

export const ART_HEX_COLORS: ArtColors = {
  ink: '#2A1C14',
  accent: '#B8461F',
  crema: '#F2B45A',
  latte: '#E6DDD2',
  paper: '#FFFFFF',
  tint: '#FCE6DA',
  sage: '#2F6B4B',
  coffee: '#6B3A1E',
  milky: '#A8693D',
  latteLayer: '#C99A6B',
  dark: '#3A1E0E',
};

const ART_VAR_COLORS: ArtColors = {
  ink: `var(--art-ink, ${ART_HEX_COLORS.ink})`,
  accent: `var(--art-accent, ${ART_HEX_COLORS.accent})`,
  crema: `var(--art-crema, ${ART_HEX_COLORS.crema})`,
  latte: `var(--art-latte, ${ART_HEX_COLORS.latte})`,
  paper: `var(--art-paper, ${ART_HEX_COLORS.paper})`,
  tint: `var(--art-tint, ${ART_HEX_COLORS.tint})`,
  sage: `var(--art-sage, ${ART_HEX_COLORS.sage})`,
  coffee: ART_HEX_COLORS.coffee,
  milky: ART_HEX_COLORS.milky,
  latteLayer: ART_HEX_COLORS.latteLayer,
  dark: ART_HEX_COLORS.dark,
};

/* ------------------------------------------------------------------ */
/* Küçük yardımcılar                                                   */
/* ------------------------------------------------------------------ */

type Draw = (c: ArtColors) => string;

const SW = 2.25;

/** Konturlu yol. */
const o = (c: ArtColors, d: string, fill = 'none', w = SW) =>
  `<path d="${d}" fill="${fill}" stroke="${c.ink}" stroke-width="${w}"/>`;
/** Konturlu elips. */
const oe = (c: ArtColors, cx: number, cy: number, rx: number, ry: number, fill = 'none', w = SW) =>
  `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${c.ink}" stroke-width="${w}"/>`;
/** Sadece dolgu yol. */
const f = (d: string, fill: string, extra = '') => `<path d="${d}" fill="${fill}"${extra}/>`;
/** Nokta. */
const dot = (x: number, y: number, r: number, fill: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
/** Konturlu çizgi. */
const ln = (c: ArtColors, d: string, w = SW, color = c.ink, extra = '') =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}"${extra}/>`;

/** Zemin gölgesi (tabaksız kaplar için). */
const shadow = (c: ArtColors, cx = 32, rx = 17) => `<ellipse cx="${cx}" cy="55.2" rx="${rx}" ry="2.6" fill="${c.latte}"/>`;

/** Fincan tabağı. */
const saucer = (c: ArtColors, cx = 32, rx = 21, cy = 51.6) => oe(c, cx, cy, rx, 3.4, c.latte);

/** Buhar kıvrımı (alt uçtan yukarı). */
const steam = (c: ArtColors, x: number, y: number, s = 1) =>
  ln(
    c,
    `M${x} ${y}c${-2.2 * s} ${-2 * s} ${2.2 * s} ${-3.4 * s} 0 ${-5.4 * s}c${-2.2 * s} ${-2 * s} ${2.2 * s} ${-3.4 * s} 0 ${-5.4 * s}`,
    1.9,
    c.ink,
    ' stroke-opacity="0.5"',
  );

/** Buz küpü (eğik yuvarlatılmış kare). */
const ice = (c: ArtColors, x: number, y: number, rot: number, s = 6) =>
  `<rect x="${x - s / 2}" y="${y - s / 2}" width="${s}" height="${s}" rx="1.4" transform="rotate(${rot} ${x} ${y})" fill="${c.paper}" fill-opacity="0.72" stroke="${c.ink}" stroke-width="1.5"/>` +
  ln(c, `M${x - s / 2 + 1.6} ${y - s / 2 + 1.4}h1.8`, 1.2, c.paper, ` transform="rotate(${rot} ${x} ${y})"`);

/** Pipet: kalın mürekkep alt çizgi + renkli üst çizgi = konturlu pipet. */
const straw = (c: ArtColors, d: string, color: string) => ln(c, d, 5.4) + ln(c, d, 2.4, color);

/** Kulp (sağ). */
const handle = (c: ArtColors, x: number, y1: number, y2: number, w = 6) => {
  const h = y2 - y1;
  return o(c, `M${x} ${y1 + 0.6}h${w * 0.45}a${w * 0.55} ${h / 2 - 0.6} 0 0 1 0 ${h - 1.2}h${-w * 0.45}`);
};

/** Kabarcık / köpük noktaları. */
const dots = (pts: [number, number, number?][], fill: string) => pts.map(([x, y, r]) => dot(x, y, r ?? 0.8, fill)).join('');

/* ------------------------------------------------------------------ */
/* Ortak kaplar                                                        */
/* ------------------------------------------------------------------ */

/** Türk kahvesi fincanı (bant süslemeli, küçük kulplu). */
function fincan(c: ArtColors, cx: number, band: string, foam: string, foamDome: boolean) {
  const top = 30;
  const body = `M${cx - 11.5} ${top}L${cx - 9.4} 44Q${cx - 8.8} 50 ${cx - 3.5} 50H${cx + 3.5}Q${cx + 8.8} 50 ${cx + 9.4} 44L${cx + 11.5} ${top}Z`;
  const xAt = (y: number) => 11.5 - ((y - top) * 2.1) / 14;
  const b1 = 33.6;
  const b2 = 38.2;
  const bandD = `M${cx - xAt(b1)} ${b1}H${cx + xAt(b1)}L${cx + xAt(b2)} ${b2}H${cx - xAt(b2)}Z`;
  const ym = (b1 + b2) / 2;
  const diamonds = [-7, -2.4, 2.4, 7]
    .map((dx) => f(`M${cx + dx - 1.4} ${ym}L${cx + dx} ${ym - 1.4}L${cx + dx + 1.4} ${ym}L${cx + dx} ${ym + 1.4}Z`, c.crema))
    .join('');
  const surface = foamDome
    ? o(c, `M${cx - 11.5} ${top}C${cx - 10} ${top - 5.5} ${cx + 10} ${top - 5.5} ${cx + 11.5} ${top}`, foam) +
      oe(c, cx, top, 11.5, 2.3, foam) +
      dots([[cx - 4, top - 2.6, 0.7], [cx + 2, top - 3.2, 0.6], [cx + 5.5, top - 1.6, 0.7], [cx - 1, top - 0.8, 0.6]], c.latteLayer)
    : oe(c, cx, top, 11.5, 2.4, foam) +
      dots([[cx - 5, top - 0.3, 0.75], [cx - 1.5, top + 0.6, 0.6], [cx + 3, top - 0.5, 0.8], [cx + 6.5, top + 0.4, 0.55]], c.coffee);
  return (
    o(c, `M${cx + 10.9} 33.2c4.6-0.9 6.6 1.4 5.6 4c-0.8 2.1-3.2 3.1-6.2 3.1`) +
    o(c, body, c.paper) +
    f(bandD, band) +
    diamonds +
    o(c, body) +
    surface
  );
}

/** Lokum küpü (pudra şekerli). */
function lokum(c: ArtColors, x: number, y: number) {
  // x,y: ön yüzün sol-alt köşesi
  const w = 8.4;
  const h = 7.6;
  const dx = 2.8;
  const dy = 2.6;
  const front = `M${x} ${y - h}H${x + w}V${y}H${x}Z`;
  const topF = `M${x} ${y - h}L${x + dx} ${y - h - dy}H${x + w + dx}L${x + w} ${y - h}Z`;
  const side = `M${x + w} ${y - h}L${x + w + dx} ${y - h - dy}V${y - dy}L${x + w} ${y}Z`;
  return (
    o(c, front, c.tint, 1.9) +
    o(c, side, c.accent, 1.9) +
    o(c, topF, c.paper, 1.9) +
    dots([[x + 2.4, y - 4.8, 0.6], [x + 5.6, y - 2.4, 0.6], [x + 1.8, y - 1.6, 0.5], [x + 6, y - 5.6, 0.5]], c.paper)
  );
}

/** Yuvarlak dipli düz kupa (kulplu). Dönüş: kupa gövde yolu. */
function mugBody(x1: number, x2: number, top: number, bottom = 54) {
  return `M${x1} ${top}V${bottom - 4}Q${x1} ${bottom} ${x1 + 4} ${bottom}H${x2 - 4}Q${x2} ${bottom} ${x2} ${bottom - 4}V${top}Z`;
}

/** Uzun bardak gövdesi (hafif daralan). */
function tallGlass(top: number, xt1: number, xt2: number, xb1: number, xb2: number, bottom = 54) {
  return `M${xt1} ${top}L${xb1} ${bottom - 2.5}Q${xb1 + 0.2} ${bottom} ${xb1 + 2.6} ${bottom}H${xb2 - 2.6}Q${xb2 - 0.2} ${bottom} ${xb2} ${bottom - 2.5}L${xt2} ${top}`;
}

/** Bardak iç dolgu yolu: y1..y2 arası, kenarlar doğrusal enterpolasyon. */
function glassFill(y1: number, y2: number, top: number, xt1: number, xt2: number, xb1: number, xb2: number, bottom = 54) {
  const lerp = (a: number, b: number, y: number) => a + ((b - a) * (y - top)) / (bottom - top);
  const l1 = lerp(xt1, xb1, y1);
  const r1 = lerp(xt2, xb2, y1);
  const l2 = lerp(xt1, xb1, Math.min(y2, bottom - 2.5));
  const r2 = lerp(xt2, xb2, Math.min(y2, bottom - 2.5));
  if (y2 >= bottom) {
    return `M${l1} ${y1}H${r1}L${r2} ${bottom - 2.5}Q${xb2 - 0.2} ${bottom} ${xb2 - 2.6} ${bottom}H${xb1 + 2.6}Q${xb1 + 0.2} ${bottom} ${l2} ${bottom - 2.5}Z`;
  }
  return `M${l1} ${y1}H${r1}L${r2} ${y2}H${l2}Z`;
}

/** Cam parlaması. */
const glint = (c: ArtColors, d: string) => ln(c, d, 1.9, c.paper, ' stroke-opacity="0.85"');

/* ------------------------------------------------------------------ */
/* Çizimler                                                            */
/* ------------------------------------------------------------------ */

const turkKahvesi: Draw = (c) => saucer(c, 32, 22) + lokum(c, 9.6, 51) + fincan(c, 36, c.accent, c.milky, false);

const sutluTurkKahvesi: Draw = (c) =>
  saucer(c, 32, 21) + fincan(c, 31, c.sage, c.latte, true) + steam(c, 27, 22, 0.8) + steam(c, 34.5, 21, 0.8);

const filtre: Draw = (c) => {
  // Cam sürahi + üstünde V60
  const body = 'M23 34H41Q47.5 43 45 50.5Q43.4 54 39 54H25Q20.6 54 19 50.5Q16.5 43 23 34Z';
  const coffee = 'M18.3 44.5H45.7Q46.4 48.2 45 50.5Q43.4 54 39 54H25Q20.6 54 19 50.5Q17.6 48.2 18.3 44.5Z';
  return (
    shadow(c, 32, 17) +
    o(c, 'M44.6 37.6c4.6 0.4 5.4 6.4 1.3 9.4') +
    o(c, body, c.paper) +
    f(coffee, c.coffee) +
    glint(c, 'M21.6 40.5q-1.2 2.6-0.9 5') +
    o(c, body) +
    // V60 boynu + konisi
    o(c, 'M26 30.5H38V34.6H26Z', c.accent) +
    o(c, 'M16.5 18H47.5L39.5 30.5H24.5Z', c.accent) +
    ln(c, 'M27 21.2L29.6 28M32 21.2V28M37 21.2L34.4 28', 1.5, c.paper, ' stroke-opacity="0.7"') +
    o(c, 'M15.5 18H48.5', 'none') +
    steam(c, 28, 13.5, 0.75) +
    steam(c, 36, 13, 0.75)
  );
};

const frenchPress: Draw = (c) => {
  const glass = 'M21 23H41V50.5Q41 52 39.5 52H22.5Q21 52 21 50.5Z';
  return (
    shadow(c, 31, 15) +
    // kulp
    o(c, 'M41 27H45.5Q48 27 48 29.5V43.5Q48 46 45.5 46H41', 'none') +
    o(c, glass, c.paper) +
    f('M21 30.5H41V50.5Q41 52 39.5 52H22.5Q21 52 21 50.5Z', c.coffee) +
    f('M21 30.5H41V33H21Z', c.crema) +
    // piston çubuğu ve filtre
    ln(c, 'M31 17V30.5', 1.9) +
    ln(c, 'M22.5 30.5H39.5', 1.9) +
    glint(c, 'M24 36V46') +
    o(c, glass) +
    // metal kafes + ayaklar
    o(c, 'M19.5 50H42.5V54H19.5Z', c.ink, 1.5) +
    // kapak
    o(c, 'M19.5 19.2Q19.5 17 21.7 17H40.3Q42.5 17 42.5 19.2V23H19.5Z', c.ink) +
    ln(c, 'M31 9.6V17', SW) +
    `<circle cx="31" cy="8.6" r="2.6" fill="${c.accent}" stroke="${c.ink}" stroke-width="${SW}"/>`
  );
};

const moka: Draw = (c) => {
  const lower = 'M24 37.5H40L44 54H20Z';
  const upper = 'M25.5 35.5H38.5L43 19H21Z';
  return (
    shadow(c, 32, 16) +
    // sap (bakalit)
    o(c, 'M42.4 21.4H47.6Q50 21.4 49.7 24L48.6 32.4Q48.3 34.6 46 34.4L41.2 33.4', c.ink) +
    // gaga
    o(c, 'M22.2 22.4L15.6 17.6L21.4 17.4Z', c.paper) +
    // alt hazne: yüzeyler
    o(c, lower, c.paper) +
    f('M24 37.5H27.8L25.6 54H20Z', c.latte) +
    f('M36.2 37.5H40L44 54H38.4Z', c.latte) +
    ln(c, 'M27.8 37.5L25.6 54M36.2 37.5L38.4 54', 1.4) +
    o(c, lower) +
    // emniyet valfi
    `<circle cx="32" cy="45.5" r="1.7" fill="${c.accent}" stroke="${c.ink}" stroke-width="1.4"/>` +
    // bel
    o(c, 'M24.6 35.4H39.4V37.8H24.6Z', c.ink, 1.4) +
    // üst hazne
    o(c, upper, c.paper) +
    f('M25.5 35.5H28.8L26.2 19H21Z', c.latte) +
    f('M35.2 35.5H38.5L43 19H37.8Z', c.latte) +
    ln(c, 'M28.8 35.5L26.2 19M35.2 35.5L37.8 19', 1.4) +
    o(c, upper) +
    // kapak + topuz
    o(c, 'M21 19Q32 12.6 43 19Z', c.paper) +
    o(c, 'M30 13.8Q30 11.6 32 11.6Q34 11.6 34 13.8Z', c.ink, 1.6) +
    steam(c, 16.6, 14.6, 0.7)
  );
};

const aeropress: Draw = (c) => {
  const chamber = 'M24 17H40V36H24Z';
  return (
    shadow(c, 31, 17) +
    // kupa
    handle(c, 43, 41.5, 50.5, 6.5) +
    o(c, mugBody(19, 43, 39), c.paper) +
    f('M19 39H43V41.5H19Z', c.tint) +
    o(c, mugBody(19, 43, 39)) +
    // hazne
    o(c, chamber, c.paper) +
    f('M24 25H40V36H24Z', c.coffee) +
    f('M24 25H40V26.8H24Z', c.crema) +
    ln(c, 'M36.5 28.5H40M37.8 31.5H40', 1.3, c.paper, ' stroke-opacity="0.8"') +
    o(c, chamber) +
    // piston
    o(c, 'M26 8.2H38V17H26Z', c.latte) +
    o(c, 'M22.8 5.6H41.2V8.6H22.8Z', c.ink, 1.6) +
    // filtre kapağı + flanş
    o(c, 'M23 36H41V38.6H23Z', c.ink, 1.6) +
    o(c, 'M18.6 38.6H45.4', 'none')
  );
};

const coldBrew: Draw = (c) => {
  const t = 15;
  const [a, b, d, e] = [21.5, 42.5, 23.5, 40.5];
  return (
    shadow(c, 32, 14) +
    straw(c, 'M35 40L39.5 14L46 6.5', c.sage) +
    f(tallGlass(t, a, b, d, e) + 'Z', c.paper) +
    f(glassFill(21, 54, t, a, b, d, e), c.dark) +
    ice(c, 27.6, 25, 14, 7.4) +
    ice(c, 36, 24.4, -10, 7.4) +
    ice(c, 31.6, 32.4, 30, 6.8) +
    // pipetin cam içindeki kısmı (sıvı içinden görünür)
    ln(c, 'M35 40L37.4 26', 2.4, c.sage, ' stroke-opacity="0.55"') +
    glint(c, 'M25.4 36V48') +
    o(c, tallGlass(t, a, b, d, e)) +
    ln(c, 'M20.6 15H43.4', SW)
  );
};

const espresso: Draw = (c) => {
  const cup = 'M23.5 35.5H40.5V43Q40.5 49.6 34 49.6H30Q23.5 49.6 23.5 43Z';
  return (
    saucer(c, 32, 18) +
    // kahve çekirdeği
    `<ellipse cx="17.6" cy="50.2" rx="3.1" ry="2.1" transform="rotate(-18 17.6 50.2)" fill="${c.coffee}" stroke="${c.ink}" stroke-width="1.5"/>` +
    ln(c, 'M15.2 50.9Q17.4 51 19.9 49.4', 1.1, c.crema) +
    handle(c, 40, 37.4, 44.4, 5.2) +
    o(c, cup, c.paper) +
    f('M23.5 39.2H40.5V40.9H23.5Z', c.accent) +
    o(c, cup) +
    oe(c, 32, 35.5, 8.5, 2, c.crema) +
    f('M26.5 35.6Q32 33.9 37.5 35.6', 'none', ` stroke="${c.milky}" stroke-width="1.2" stroke-linecap="round"`) +
    steam(c, 29, 29.5, 0.75) +
    steam(c, 35, 29, 0.75)
  );
};

const latte: Draw = (c) => {
  const t = 14;
  const [a, b, d, e] = [22, 42, 23.5, 40.5];
  return (
    shadow(c, 32, 14) +
    f(tallGlass(t, a, b, d, e) + 'Z', c.paper) +
    f(glassFill(37, 54, t, a, b, d, e), c.latte) +
    f(glassFill(26.5, 37, t, a, b, d, e), c.milky) +
    f(glassFill(33.5, 37.6, t, a, b, d, e), c.latteLayer) +
    // köpük
    f(glassFill(17.5, 26.5, t, a, b, d, e), c.paper) +
    ln(c, 'M22.8 26.5Q27 25 32 26.5T41.2 26.5', 1.4, c.latteLayer) +
    // uzun kaşık
    ln(c, 'M36 31L42.5 8.5', 1.9) +
    `<ellipse cx="43" cy="7.2" rx="1.3" ry="2.2" transform="rotate(16 43 7.2)" fill="${c.paper}" stroke="${c.ink}" stroke-width="1.6"/>` +
    glint(c, 'M25.6 38V48') +
    o(c, tallGlass(t, a, b, d, e)) +
    // taşan köpük kubbesi
    o(c, 'M22 14Q22 8.4 32 8.4Q42 8.4 42 14', c.paper) +
    ln(c, 'M21 14H43', SW) +
    dots([[28, 11.6, 0.7], [34, 10.8, 0.6], [31, 12.6, 0.5]], c.latte)
  );
};

const cappuccino: Draw = (c) => {
  const cup = 'M15.5 35H48.5Q48 44 42 48.4Q38.6 50.6 32 50.6Q25.4 50.6 22 48.4Q16 44 15.5 35Z';
  return (
    saucer(c, 32, 23, 51.8) +
    handle(c, 47.2, 37.2, 45, 6.2) +
    o(c, cup, c.paper) +
    ln(c, 'M21.4 42.4Q24 46.6 29 47.6', 1.9, c.latte) +
    // köpük kubbesi (alt kenarı fincan ağzının ön kavisi)
    o(c, 'M15.5 35C16 26.6 23 25 32 25C41 25 48 26.6 48.5 35Q32 39.6 15.5 35Z', c.latte) +
    // kakao tozu
    dots(
      [
        [26.4, 28.2, 0.75], [30.4, 27.2, 0.7], [34.6, 27.6, 0.8], [38.6, 28.8, 0.7], [22.6, 31, 0.65],
        [28.2, 30.6, 0.6], [32.6, 30, 0.75], [37, 31.6, 0.6], [41.6, 31.6, 0.7], [19.6, 33.8, 0.55], [44.4, 33.8, 0.55],
        [30.4, 33.6, 0.55], [35.2, 34.4, 0.5], [25.4, 34, 0.5],
      ],
      c.coffee,
    )
  );
};

const flatWhite: Draw = (c) => {
  const cup = 'M18.5 33H45.5Q45 43.5 39.5 47.6Q36.5 50 32 50Q27.5 50 24.5 47.6Q19 43.5 18.5 33Z';
  return (
    saucer(c, 32, 21) +
    handle(c, 44.6, 35.4, 42.6, 5.8) +
    o(c, cup, c.paper) +
    o(c, cup) +
    // eğik üstten görünüm: geniş yüzey + latte art kalbi
    oe(c, 32, 33, 13.5, 5.2, c.milky) +
    `<ellipse cx="32" cy="33" rx="11.2" ry="3.7" fill="none" stroke="${c.latteLayer}" stroke-width="1.2"/>` +
    f('M32 36.4C27 33.8 25.6 31.6 27.4 30.2C28.9 29.1 31 29.8 32 31.4C33 29.8 35.1 29.1 36.6 30.2C38.4 31.6 37 33.8 32 36.4Z', c.paper) +
    ln(c, 'M32 31.6V36', 1, c.milky)
  );
};

const americano: Draw = (c) => {
  const body = mugBody(19, 42, 26);
  return (
    shadow(c, 31, 16) +
    handle(c, 42, 30, 44, 8) +
    o(c, body, c.accent) +
    ln(c, 'M23 31V47', 1.9, c.paper, ' stroke-opacity="0.35"') +
    o(c, body) +
    oe(c, 30.5, 26, 11.5, 2.6, c.dark) +
    steam(c, 25.5, 19.5) +
    steam(c, 31, 18.5) +
    steam(c, 36.5, 19.5)
  );
};

const mocha: Draw = (c) => {
  const body = 'M20 27V49.6Q20 54 24.4 54H37.6Q42 54 42 49.6V27';
  return (
    shadow(c, 31, 16) +
    handle(c, 42, 31, 46, 8) +
    f(body + 'Z', c.paper) +
    f('M20 44H42V49.6Q42 54 37.6 54H24.4Q20 54 20 49.6Z', c.dark) +
    f('M20 31.5H42V44H20Z', c.milky) +
    // çikolata akıntısı cam içinde
    f('M20 31.5H42V33.4Q39 36.6 37.5 33.4Q35 37.8 32.6 33.6Q30 36.4 28 33.4Q25 37.8 22.6 33.4Q21.2 35.6 20 33.4Z', c.dark) +
    glint(c, 'M23.4 37V43') +
    o(c, body) +
    // krema
    o(
      c,
      'M18.6 27.6Q17 22.6 22.4 22.2Q22.6 17.6 27.6 18.4Q29.6 13.6 34.4 16.6Q38.8 15.4 39.6 20.4Q44.8 21.2 43.4 27.6Z',
      c.paper,
    ) +
    ln(c, 'M24.4 23.4Q28 21 31.4 23.2Q35 21 38.2 23.6', 1.9, c.dark) +
    ln(c, 'M27.6 19.6Q31.2 17.4 35 19.8', 1.6, c.dark) +
    dots([[26, 25.6, 0.6], [34.8, 25.8, 0.6], [30.6, 26.4, 0.5]], c.latte)
  );
};

const karamelLatte: Draw = (c) => {
  const t = 22;
  const [a, b, d, e] = [19.5, 44.5, 23.5, 40.5];
  return (
    shadow(c, 32, 15) +
    f(tallGlass(t, a, b, d, e) + 'Z', c.paper) +
    f(glassFill(31, 54, t, a, b, d, e), c.latteLayer) +
    f(glassFill(47.6, 54, t, a, b, d, e), c.crema) +
    ln(c, 'M23 47.6Q26 46.4 29 47.6T35 47.6T41 47.6', 1.4, c.accent) +
    glint(c, 'M23.2 34L24.6 44') +
    o(c, tallGlass(t, a, b, d, e)) +
    // köpük kubbesi
    o(c, 'M19.5 22Q19.5 13.6 32 13.6Q44.5 13.6 44.5 22Z', c.paper) +
    ln(c, 'M18.6 22H45.4', SW) +
    // karamel sosu (köpük üstünde zikzak) + kenardan damla
    ln(c, 'M23 19.6L27 16.4L29.6 20L33.6 15.6L36 19.8L40.2 16.6L41.6 19.4', 2, c.accent) +
    o(c, 'M33.4 21.2V26.4Q33.4 28.4 35.2 28.4Q37 28.4 37 26.4V21.2', c.crema, 1.6) +
    o(c, 'M24.6 21.2V23.8Q24.6 25.4 26.1 25.4Q27.6 25.4 27.6 23.8V21.2', c.crema, 1.6) +
    f('M23.6 22H38', 'none', ` stroke="${c.crema}" stroke-width="1.6"`)
  );
};

const buzluLatte: Draw = (c) => {
  const t = 15;
  const [a, b, d, e] = [21.5, 42.5, 23.5, 40.5];
  return (
    shadow(c, 32, 14) +
    straw(c, 'M28 40L25 14L19 6.5', c.accent) +
    f(tallGlass(t, a, b, d, e) + 'Z', c.paper) +
    f(glassFill(21, 54, t, a, b, d, e), c.latte) +
    f(glassFill(21, 31, t, a, b, d, e), c.milky) +
    // kahve süte karışıyor: dalgalı sınır
    f('M22.3 32Q25 35.4 28 32.6T34 33.4T41.7 32.4V30H22.3Z', c.milky) +
    ln(c, 'M22.8 39Q26 37.8 29 39T35 39.2', 1.3, c.latteLayer) +
    ice(c, 27.8, 24.6, -12, 7.4) +
    ice(c, 36.2, 25.2, 18, 7.4) +
    ice(c, 32, 31.8, 40, 6.6) +
    ln(c, 'M28 40L26.6 28', 2.4, c.accent, ' stroke-opacity="0.5"') +
    glint(c, 'M38.8 40V48') +
    o(c, tallGlass(t, a, b, d, e)) +
    ln(c, 'M20.6 15H43.4', SW)
  );
};

const hazirKahve: Draw = (c) => {
  const body = mugBody(13, 35, 28);
  return (
    shadow(c, 32, 21) +
    handle(c, 35, 32, 45, 7) +
    o(c, body, c.sage) +
    ln(c, 'M17 33V47', 1.9, c.paper, ' stroke-opacity="0.35"') +
    o(c, body) +
    oe(c, 24, 28, 11, 2.5, c.coffee) +
    steam(c, 21, 22) +
    steam(c, 27, 21.2) +
    // hazır kahve kavanozu
    o(c, 'M41 38.6Q41 37 42.6 37H51.4Q53 37 53 38.6V52.6Q53 54 51.6 54H42.4Q41 54 41 52.6Z', c.paper, 1.9) +
    f('M41 44.4H53V52.6Q53 54 51.6 54H42.4Q41 54 41 52.6Z', c.coffee) +
    dots([[43.6, 46.4, 0.55], [47, 47.6, 0.6], [50.4, 46, 0.55], [45, 50.4, 0.6], [49.2, 51.4, 0.55]], c.latteLayer) +
    o(c, 'M42.6 41H51.4V44.4H42.6Z', c.crema, 1.4) +
    o(c, 'M41 38.6Q41 37 42.6 37H51.4Q53 37 53 38.6V52.6Q53 54 51.6 54H42.4Q41 54 41 52.6Z', 'none', 1.9) +
    o(c, 'M40.2 32.6Q40.2 31.6 41.2 31.6H52.8Q53.8 31.6 53.8 32.6V37H40.2Z', c.accent, 1.9)
  );
};

const sutluHazirKahve: Draw = (c) => {
  const body = mugBody(19, 42, 27);
  return (
    shadow(c, 31, 16) +
    handle(c, 42, 31, 45, 8) +
    // kaşık (fincanın arkasında kalan sap)
    ln(c, 'M33.5 27L43.5 13', 2.6) +
    ln(c, 'M33.5 27L43.5 13', 0.9, c.latte) +
    o(c, body, c.tint) +
    dots([[24, 34, 1.1], [29.6, 38.4, 1.1], [24.6, 44, 1.1], [35.6, 33.8, 1.1], [35.4, 44.6, 1.1], [30, 48.8, 1.1]], c.accent) +
    o(c, body) +
    oe(c, 30.5, 27, 11.5, 2.6, c.latteLayer) +
    ln(c, 'M23.6 27.4Q27.6 25.8 31 27.4T37.4 27', 1.2, c.paper) +
    ln(c, 'M33.5 27L36.4 22.9', 2.6) +
    steam(c, 27, 21) +
    steam(c, 21.8, 20.4, 0.75)
  );
};

const genericCup: Draw = (c) => {
  const cup = 'M19 31H43V41Q43 50 34 50H28Q19 50 19 41Z';
  return (
    saucer(c, 31, 20) +
    handle(c, 42.6, 33.4, 43, 6.6) +
    o(c, cup, c.paper) +
    o(c, cup) +
    oe(c, 31, 31, 12, 2.6, c.coffee) +
    steam(c, 27.5, 25) +
    steam(c, 34, 24.2)
  );
};

const DRAWINGS: Record<string, Draw> = {
  'turk-kahvesi': turkKahvesi,
  'sutlu-turk-kahvesi': sutluTurkKahvesi,
  filtre,
  'french-press': frenchPress,
  moka,
  aeropress,
  'cold-brew': coldBrew,
  espresso,
  latte,
  cappuccino,
  'flat-white': flatWhite,
  americano,
  mocha,
  'karamel-latte': karamelLatte,
  'buzlu-latte': buzluLatte,
  'hazir-kahve': hazirKahve,
  'sutlu-hazir-kahve': sutluHazirKahve,
};

export const DRINK_ART_IDS: readonly string[] = Object.freeze(Object.keys(DRAWINGS));

const SVG_ATTRS = 'viewBox="0 0 64 64" fill="none" stroke-linecap="round" stroke-linejoin="round"';

function inner(id: string, colors: ArtColors) {
  return (DRAWINGS[id] ?? genericCup)(colors);
}

/** Bağımsız SVG dizgesi (düz hex renkler) — canvas'a Image + data URL ile çizmek için. */
export function drinkArtSvgString(id: string, colors?: Partial<ArtColors>): string {
  const c = { ...ART_HEX_COLORS, ...colors };
  return `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" ${SVG_ATTRS}>${inner(id, c)}</svg>`;
}

const markupCache = new Map<string, string>();

/** İçecek illüstrasyonu. Renkler tema CSS değişkenlerini takip eder. */
export function DrinkArt({
  id,
  size = 64,
  className,
  title,
}: {
  id: string;
  size?: number | string;
  className?: string;
  title?: string;
}) {
  let markup = markupCache.get(id);
  if (markup === undefined) {
    markup = inner(id, ART_VAR_COLORS);
    markupCache.set(id, markup);
  }
  const html = title ? `<title>${escapeXml(title)}</title>${markup}` : markup;
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      width={size}
      height={size}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      focusable="false"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

function escapeXml(s: string) {
  return s.replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[ch]!);
}
