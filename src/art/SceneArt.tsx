/**
 * Coff'em sahne illüstrasyonları — DrinkArt ile aynı stil, aynı renk tesisatı.
 *
 * Her çizim bir `Pen` alır ve SVG iç işaretlemesi (string) döndürür. Aynı fonksiyon hem
 * React bileşeninde (CSS değişkenli renkler, temayı takip eder) hem de `sceneArtSvgString`
 * ile (düz hex renkler, <canvas> için) kullanılır.
 *
 * Stil kuralları: 96×96 viewBox (DrinkArt'ın 64'lük ızgarasının 1.5 katı), kalın yuvarlak
 * mürekkep kontur 3.4 (= 2.25 @64), düz duotone dolgular, zemin y≈81, yumuşak latte gölge,
 * %50 opak buhar kıvrımları, beyaz cam parlamaları.
 */

import { ART_HEX_COLORS, type ArtColors } from './DrinkArt';

type EquipmentId = 'cezve' | 'frenchpress' | 'v60' | 'moka' | 'espresso' | 'aeropress' | 'none' | 'kettle' | 'grinder';
type MoodId = 'wake' | 'enjoy' | 'light' | 'sweet';
type MilkId = 'yes' | 'no' | 'any';
type TimeId = 'quick' | 'medium' | 'relaxed';
type MiscId = 'beans-pile' | 'bag' | 'map-cup';

export type SceneId =
  | `equipment:${EquipmentId}`
  | `mood:${MoodId}`
  | `milk:${MilkId}`
  | `time:${TimeId}`
  | `misc:${MiscId}`;

/** DrinkArt ile aynı eşleme: tema değişkeni + hex yedek. */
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

/** Kraft kağıt (kahve paketi) — tema dışı sabit renk. */
const KRAFT = '#C9A27A';

/* ------------------------------------------------------------------ */
/* Kalem: 96 ızgarasında DrinkArt ölçülerine denk çizgi kalınlıkları    */
/* ------------------------------------------------------------------ */

/** Ana kontur (2.25 @64). */
const SW = 3.4;
/** İkincil çizgi (1.9 @64): buhar, parlama, ince parçalar. */
const S2 = 2.85;
/** Detay konturu (1.5 @64). */
const S3 = 2.25;
/** İnce detay (1.2 @64). */
const S4 = 1.8;

const r2 = (n: number) => Math.round(n * 100) / 100;

/** Yol dizgesindeki tüm sayıları ölçekler (yay komutu içermeyen yollar için). */
const sc = (d: string, k = 1.5) => d.replace(/-?(?:\d+\.?\d*|\.\d+)/g, (n) => String(r2(parseFloat(n) * k)));
/** 64 ızgarasından 96 ızgarasına. */
const S = (d: string) => sc(d, 1.5);

type Pt = [number, number, number?];

function pen(c: ArtColors, k = 1) {
  const w = (n: number) => r2(n * k);
  const st = (n: number, col = c.ink) => ` stroke="${col}" stroke-width="${w(n)}"`;
  const o = (d: string, fill = 'none', sw = SW) => `<path d="${d}" fill="${fill}"${st(sw)}/>`;
  const oe = (cx: number, cy: number, rx: number, ry: number, fill = 'none', sw = SW) =>
    `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}"${st(sw)}/>`;
  const oc = (cx: number, cy: number, r: number, fill = 'none', sw = SW) =>
    `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"${st(sw)}/>`;
  const orr = (x: number, y: number, wd: number, h: number, rx: number, fill = 'none', sw = SW) =>
    `<rect x="${x}" y="${y}" width="${wd}" height="${h}" rx="${rx}" fill="${fill}"${st(sw)}/>`;
  const f = (d: string, fill: string, extra = '') => `<path d="${d}" fill="${fill}"${extra}/>`;
  const dot = (x: number, y: number, r: number, fill: string, extra = '') =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"${extra}/>`;
  const dots = (pts: Pt[], fill: string) => pts.map(([x, y, r]) => dot(x, y, r ?? 1.2, fill)).join('');
  const ln = (d: string, sw = SW, col = c.ink, extra = '') => `<path d="${d}" fill="none"${st(sw, col)}${extra}/>`;
  const HALF = ' stroke-opacity="0.5"';

  /** Buhar kıvrımı (alt uçtan yukarı), DrinkArt'ın 1.5 katı. */
  const steam = (x: number, y: number, s = 1) => {
    const a = 1.5 * s;
    return ln(
      `M${x} ${y}c${-2.2 * a} ${-2 * a} ${2.2 * a} ${-3.4 * a} 0 ${-5.4 * a}c${-2.2 * a} ${-2 * a} ${2.2 * a} ${-3.4 * a} 0 ${-5.4 * a}`,
      S2,
      c.ink,
      HALF,
    );
  };
  /** Cam parlaması. */
  const glint = (d: string) => ln(d, S2, c.paper, ' stroke-opacity="0.85"');
  /** Opak yüzeyde hafif parlama. */
  const sheen = (d: string) => ln(d, S2, c.paper, ' stroke-opacity="0.35"');
  /** Zemin gölgesi. */
  const shadow = (cx = 48, rx = 26, cy = 82.8) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="3.9" fill="${c.latte}"/>`;
  /** Fincan tabağı. */
  const saucer = (cx = 48, rx = 31, cy = 77.4) => oe(cx, cy, rx, 5.1, c.latte);
  /** Sağ kulp. */
  const handle = (x: number, y1: number, y2: number, wd = 9) => {
    const h = y2 - y1;
    return o(`M${x} ${y1 + 0.9}h${wd * 0.45}a${wd * 0.55} ${h / 2 - 0.9} 0 0 1 0 ${h - 1.8}h${-wd * 0.45}`);
  };
  /** Konturlu kalın çubuk (pipet tekniği). */
  const straw = (d: string, col: string, outer = 8.1, inner = 3.6) => ln(d, outer) + ln(d, inner, col);
  /** Kahve çekirdeği. */
  const bean = (x: number, y: number, rot: number, s = 1) =>
    `<g transform="rotate(${rot} ${x} ${y})">` +
    oe(x, y, 4.8 * s, 3.3 * s, c.coffee, S3) +
    ln(`M${x - 3.3 * s} ${y + 0.5 * s}C${x - 1.2 * s} ${y - 1.5 * s} ${x + 1.2 * s} ${y + 1.5 * s} ${x + 3.3 * s} ${y - 0.5 * s}`, 1.7, c.crema) +
    `</g>`;
  /** Kalp yolu. */
  const heartD = (cx: number, cy: number, s: number) =>
    `M${cx} ${cy + 3.6 * s}C${cx - 5 * s} ${cy + 1 * s} ${cx - 6.4 * s} ${cy - 1.2 * s} ${cx - 4.6 * s} ${cy - 2.6 * s}` +
    `C${cx - 3.1 * s} ${cy - 3.7 * s} ${cx - 1 * s} ${cy - 3 * s} ${cx} ${cy - 1.4 * s}` +
    `C${cx + 1 * s} ${cy - 3 * s} ${cx + 3.1 * s} ${cy - 3.7 * s} ${cx + 4.6 * s} ${cy - 2.6 * s}` +
    `C${cx + 6.4 * s} ${cy - 1.2 * s} ${cx + 5 * s} ${cy + 1 * s} ${cx} ${cy + 3.6 * s}Z`;
  /** Dört köşeli parıltı. */
  const sparkle = (x: number, y: number, r: number, fill = c.crema) =>
    o(`M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z`, fill, S4);
  /** Yaprak (sapı x,y'de, rot yönünde). */
  const leaf = (x: number, y: number, rot: number, len: number, fill = c.sage) =>
    `<g transform="translate(${x} ${y}) rotate(${rot})">` +
    o(`M0 0Q${len / 2} ${-len * 0.4} ${len} 0Q${len / 2} ${len * 0.4} 0 0Z`, fill, S3) +
    ln(`M2 0H${len - 2.5}`, S4, c.paper, ' stroke-opacity="0.6"') +
    `</g>`;
  /** Damla (ucu yukarıda). */
  const dropD = (x: number, y: number, r: number) =>
    `M${x} ${y - 2.1 * r}C${x + 0.5 * r} ${y - 1.1 * r} ${x + r} ${y - 0.5 * r} ${x + r} ${y}A${r} ${r} 0 0 1 ${x - r} ${y}C${x - r} ${y - 0.5 * r} ${x - 0.5 * r} ${y - 1.1 * r} ${x} ${y - 2.1 * r}Z`;

  return { c, o, oe, oc, orr, f, dot, dots, ln, HALF, steam, glint, sheen, shadow, saucer, handle, straw, bean, heartD, sparkle, leaf, dropD };
}

type Pen = ReturnType<typeof pen>;
type Draw = (p: Pen) => string;

const g = (transform: string, body: string) => `<g transform="${transform}">${body}</g>`;
/** Alt çizimi küçültüp yerleştirir; çizgi kalınlığı sabit kalsın diye kalem 1/s ile çizer. */
const placed = (p: Pen, s: number, tx: number, ty: number, draw: Draw) =>
  g(`translate(${tx} ${ty}) scale(${s})`, draw(pen(p.c, 1 / s)));

/* ------------------------------------------------------------------ */
/* Ortak kaplar                                                        */
/* ------------------------------------------------------------------ */

/** Yuvarlak dipli fincan gövdesi. */
const cupD = (cx: number, top: number, hw: number, h: number) =>
  `M${cx - hw} ${top}H${cx + hw}V${top + h * 0.53}Q${cx + hw} ${top + h} ${cx + hw * 0.25} ${top + h}H${cx - hw * 0.25}Q${cx - hw} ${top + h} ${cx - hw} ${top + h * 0.53}Z`;

/** Düz kupa gövdesi. */
const mugD = (x1: number, x2: number, top: number, bottom = 81, r = 6) =>
  `M${x1} ${top}V${bottom - r}Q${x1} ${bottom} ${x1 + r} ${bottom}H${x2 - r}Q${x2} ${bottom} ${x2} ${bottom - r}V${top}Z`;

/** Uzun bardak (hafif daralan). */
function tallGlass(top: number, xt1: number, xt2: number, xb1: number, xb2: number, bottom = 81) {
  return `M${xt1} ${top}L${xb1} ${bottom - 3.75}Q${xb1 + 0.3} ${bottom} ${xb1 + 3.9} ${bottom}H${xb2 - 3.9}Q${xb2 - 0.3} ${bottom} ${xb2} ${bottom - 3.75}L${xt2} ${top}`;
}
function glassFill(y1: number, y2: number, top: number, xt1: number, xt2: number, xb1: number, xb2: number, bottom = 81) {
  const lerp = (a: number, b: number, y: number) => a + ((b - a) * (y - top)) / (bottom - top);
  const l1 = lerp(xt1, xb1, y1);
  const rr1 = lerp(xt2, xb2, y1);
  const l2 = lerp(xt1, xb1, Math.min(y2, bottom - 3.75));
  const rr2 = lerp(xt2, xb2, Math.min(y2, bottom - 3.75));
  if (y2 >= bottom) {
    return `M${l1} ${y1}H${rr1}L${rr2} ${bottom - 3.75}Q${xb2 - 0.3} ${bottom} ${xb2 - 3.9} ${bottom}H${xb1 + 3.9}Q${xb1 + 0.3} ${bottom} ${l2} ${bottom - 3.75}Z`;
  }
  return `M${l1} ${y1}H${rr1}L${rr2} ${y2}H${l2}Z`;
}

/* ------------------------------------------------------------------ */
/* Ekipman                                                             */
/* ------------------------------------------------------------------ */

const cezve: Draw = (p) => {
  const { c } = p;
  const body = 'M27 42Q33 46 33 51Q33 58 26.5 67Q22.5 73 24 78Q25 81 29 81H57Q61 81 62 78Q63.5 73 59.5 67Q53 58 53 51Q53 46 59 42Z';
  return (
    p.shadow(47, 27) +
    g(
      'translate(-3 0)',
      // uzun sap (gövdenin arkasında) + pirinç bilezik
      p.o('M52 53L84.5 38.5Q88.5 37 89.6 40Q90.4 43 86.8 44.8L54.5 60Z', c.dark) +
        p.o('M50.6 52.4L56.2 50L58.8 56.6L53.2 59Z', c.crema, S3) +
        // döküm ağzı
        p.o('M29.6 40.6Q24 39.4 19.2 36.4Q17.4 35.6 17.8 37.6Q19.6 42.4 26.4 45.6', c.accent) +
        p.o(body, c.accent) +
        p.sheen('M30.6 61Q26.4 69.5 28 76') +
        p.ln('M26.4 70.6Q43 74.6 59.6 70.6', S3, c.crema) +
        p.dots([[33, 76.4, 1.3], [43, 77.4, 1.3], [53, 76.4, 1.3]], c.crema) +
        p.o(body) +
        // taşan köpük
        p.o('M28.6 42C30.6 34.4 55.4 34.4 57.4 42', c.latteLayer) +
        p.oe(43, 42, 16, 3.2, c.latteLayer) +
        p.dots([[37, 38.8, 1.1], [44.5, 37.4, 0.95], [50.5, 39.6, 1.1], [40.6, 41.4, 0.9], [47.6, 41.8, 0.85]], c.coffee) +
        p.steam(43, 32.5, 0.85),
    )
  );
};

/** French press gövdesi (gölgesiz, çekirdeksiz) — başka sahnelerde de kullanılır. */
const pressCore: Draw = (p) => {
  const { c } = p;
  const glass = 'M37 34H63V75.5Q63 78 60.5 78H39.5Q37 78 37 75.5Z';
  return (
    p.o('M63 40H69.5Q73 40 73 43.5V64.5Q73 68 69.5 68H63') +
    p.o(glass, c.paper) +
    p.f('M37 46H63V75.5Q63 78 60.5 78H39.5Q37 78 37 75.5Z', c.coffee) +
    p.f('M37 46H63V49.6H37Z', c.crema) +
    p.ln('M50 25V46', S2) +
    p.ln('M39.2 46H60.8', S2) +
    p.glint('M41.5 53.5V69') +
    p.o(glass) +
    p.orr(34.8, 75, 30.4, 6, 1.5, c.ink, S3) +
    p.o('M34.8 28.6Q34.8 25 38.4 25H61.6Q65.2 25 65.2 28.6V34H34.8Z', c.ink) +
    p.ln('M50 14.6V25') +
    p.oc(50, 12.4, 3.9, c.accent)
  );
};

const frenchpress: Draw = (p) =>
  p.shadow(46, 30) + p.bean(23.5, 73, 4) + p.bean(19, 78.6, -14) + p.bean(28.6, 79.2, 18) + pressCore(p);

/** V60 + cam sürahi (DrinkArt filtre çiziminin 1.5 katı, kağıt filtre kenarı ile). */
const v60Core: Draw = (p) => {
  const { c } = p;
  const body = S('M23 34H41Q47.5 43 45 50.5Q43.4 54 39 54H25Q20.6 54 19 50.5Q16.5 43 23 34Z');
  const coffee = S('M18.3 44.5H45.7Q46.4 48.2 45 50.5Q43.4 54 39 54H25Q20.6 54 19 50.5Q17.6 48.2 18.3 44.5Z');
  return (
    p.o(S('M44.6 37.6c4.6 0.4 5.4 6.4 1.3 9.4')) +
    p.o(body, c.paper) +
    p.f(coffee, c.coffee) +
    p.f(p.dropD(48, 58.4, 1.6), c.coffee) +
    p.f(p.dropD(48, 63.6, 1.2), c.coffee) +
    p.glint(S('M21.6 40.5q-1.2 2.6-0.9 5')) +
    p.o(body) +
    p.o(S('M26 30.5H38V34.6H26Z'), c.accent) +
    // kağıt filtre kenarı
    p.o('M28 27.5V21.6L33 24.2L38 20.8L43 24.2L48 20.8L53 24.2L58 20.8L63 24.2L68 21.6V27.5Z', c.paper, S3) +
    p.o(S('M16.5 18H47.5L39.5 30.5H24.5Z'), c.accent) +
    p.ln(S('M27 21.2L29.6 28M32 21.2V28M37 21.2L34.4 28'), S3, c.paper, ' stroke-opacity="0.7"') +
    p.o('M23.2 27H72.8')
  );
};

const v60: Draw = (p) => p.shadow(48, 25.5) + v60Core(p);

const moka: Draw = (p) => {
  const { c } = p;
  const lower = S('M24 37.5H40L44 54H20Z');
  const upper = S('M25.5 35.5H38.5L43 19H21Z');
  return (
    p.shadow(48, 24) +
    p.o(S('M42.4 21.4H47.6Q50 21.4 49.7 24L48.6 32.4Q48.3 34.6 46 34.4L41.2 33.4'), c.ink) +
    p.o(S('M22.2 22.4L15.6 17.6L21.4 17.4Z'), c.paper) +
    p.o(lower, c.paper) +
    p.f(S('M24 37.5H27.8L25.6 54H20Z'), c.latte) +
    p.f(S('M36.2 37.5H40L44 54H38.4Z'), c.latte) +
    p.ln(S('M27.8 37.5L25.6 54M36.2 37.5L38.4 54'), 2.1) +
    p.o(lower) +
    p.oc(48, 68.25, 2.55, c.accent, 2.1) +
    p.o(S('M24.6 35.4H39.4V37.8H24.6Z'), c.ink, 2.1) +
    p.o(upper, c.paper) +
    p.f(S('M25.5 35.5H28.8L26.2 19H21Z'), c.latte) +
    p.f(S('M35.2 35.5H38.5L43 19H37.8Z'), c.latte) +
    p.ln(S('M28.8 35.5L26.2 19M35.2 35.5L37.8 19'), 2.1) +
    p.o(upper) +
    p.o(S('M21 19Q32 12.6 43 19Z'), c.paper) +
    p.o(S('M30 13.8Q30 11.6 32 11.6Q34 11.6 34 13.8Z'), c.ink, 2.4) +
    p.steam(24.9, 21.9, 0.7)
  );
};

const espresso: Draw = (p) => {
  const { c } = p;
  return (
    p.shadow(48, 31) +
    // buhar çubuğu
    p.ln('M74 36H79Q81 36 81 38V60', S2) +
    p.ln('M81 60V64', SW) +
    // gövde
    p.orr(19, 15, 56, 66, 7, c.accent) +
    p.sheen('M23.5 22V31') +
    p.orr(26, 10.6, 42, 4.4, 2.2, c.ink, S3) +
    // manometre + düğme
    p.oc(34, 26.5, 6, c.paper) +
    p.ln('M34 26.5L37.4 23.2', S4) +
    p.dot(34, 26.5, 1.3, c.ink) +
    p.oc(60, 26.5, 3.6, c.crema) +
    // fincan boşluğu
    p.orr(26, 37, 42, 37, 5, c.dark) +
    p.orr(39, 37, 16, 5, 1, c.ink, S3) +
    // damlama ızgarası
    p.orr(29, 70.5, 36, 3.6, 1.6, c.latte, S3) +
    // fincan
    p.handle(56.4, 57, 65.6, 7.4) +
    p.o(cupD(47, 55.4, 9.4, 15), c.paper) +
    p.f('M37.6 59.4H56.4V62H37.6Z', c.crema) +
    p.o(cupD(47, 55.4, 9.4, 15)) +
    // akan kahve
    p.ln('M44.4 50.4V55M49.6 50.4V55', 1.6, c.crema) +
    // portafiltre
    p.o('M37.6 42H56.4V45.6Q56.4 48.6 53.4 48.6H40.6Q37.6 48.6 37.6 45.6Z', c.latte, S3) +
    p.ln('M44.4 48.6V50.4M49.6 48.6V50.4', S3) +
    p.o('M38 43.4L15.2 44.6Q11.6 44.9 11.7 47.1Q11.9 49.2 15.2 49.4L38 47.4Z', c.ink, S3)
  );
};

const aeropress: Draw = (p) => {
  const { c } = p;
  const chamber = S('M24 17H40V36H24Z');
  const mug = mugD(28.5, 64.5, 58.5);
  return (
    p.shadow(46.5, 25.5) +
    p.handle(64.5, 62.2, 75.8, 9.8) +
    p.o(mug, c.paper) +
    p.f('M28.5 58.5H64.5V62.2H28.5Z', c.tint) +
    p.o(mug) +
    p.o(chamber, c.paper) +
    p.f(S('M24 25H40V36H24Z'), c.coffee) +
    p.f(S('M24 25H40V26.8H24Z'), c.crema) +
    p.ln(S('M36.5 28.5H40M37.8 31.5H40'), 1.95, c.paper, ' stroke-opacity="0.8"') +
    p.o(chamber) +
    p.o(S('M26 8.2H38V17H26Z'), c.latte) +
    p.o(S('M22.8 5.6H41.2V8.6H22.8Z'), c.ink, 2.4) +
    p.o(S('M23 36H41V38.6H23Z'), c.ink, 2.4) +
    p.o(S('M18.6 38.6H45.4'))
  );
};

const takeaway: Draw = (p) => {
  const { c } = p;
  const body = 'M33 32L37.5 78Q37.8 81 40.8 81H55.2Q58.2 81 58.5 78L63 32Z';
  return (
    p.shadow(48, 19) +
    p.o(body, c.paper) +
    p.glint('M37.4 38L38 44.5M39 67L39.4 73') +
    p.o('M34.4 46H61.6L59.9 64H36.1Z', c.latteLayer, S3) +
    p.f(p.heartD(48, 55.4, 1.15), c.paper) +
    p.o(body) +
    // kapak
    p.o('M33.5 29.4Q34.4 21.4 40.6 21H55.4Q61.6 21.4 62.5 29.4Z', c.latte) +
    p.orr(30, 29, 36, 5, 2.4, c.latte) +
    p.ln('M50.5 25H56', S2) +
    p.steam(53.4, 17.4, 0.75)
  );
};

const kettle: Draw = (p) => {
  const { c } = p;
  const body = 'M34 44Q30 44 29.5 48L27.5 74Q27 80.6 33.5 80.6H66.5Q73 80.6 72.5 74L70.5 48Q70 44 66 44Z';
  return (
    p.shadow(50, 27) +
    // kuğu boynu ağız
    p.straw('M31 70C21.5 66 20 56 20 46C20 40.5 17.5 36.5 11 35.4', c.sage, 7.4, 2.8) +
    // sap
    p.straw('M70.6 50H75.6Q83 50 83 57.4V65Q83 72.4 75.6 72.4H72', c.dark, 7.4, 2.8) +
    p.o(body, c.sage) +
    p.sheen('M34 52L32.8 70') +
    p.ln('M28.8 62H71.2', S3, c.paper, ' stroke-opacity="0.35"') +
    p.o(body) +
    // kapak + topuz
    p.o('M37 44Q37 37 50 37Q63 37 63 44Z', c.sage) +
    p.o('M46.8 37.4V34.6Q46.8 32 50 32Q53.2 32 53.2 34.6V37.4', c.dark, S3) +
    p.steam(10.4, 30.4, 0.7)
  );
};

const grinder: Draw = (p) => {
  const { c } = p;
  return (
    p.shadow(48, 26) +
    // ahşap kutu
    p.orr(28, 50, 40, 31, 3, c.latteLayer) +
    p.sheen('M32 56V76') +
    p.orr(36.5, 61, 23, 13, 2, c.milky, S3) +
    p.dot(48, 67.5, 1.8, c.ink) +
    p.orr(25.5, 47, 45, 5.4, 2, c.milky, S3) +
    // pirinç hazne
    p.oe(48, 40.6, 17, 3.6, c.dark) +
    p.bean(42, 39.2, -10, 0.75) +
    p.bean(51.6, 39.4, 20, 0.75) +
    p.o('M31 40.6A17 3.6 0 0 0 65 40.6L61.4 47.2H34.6Z', c.crema) +
    p.sheen('M35.4 44.4L36.6 46') +
    // mil + kol + tutamak
    p.ln('M48 40V27', SW) +
    p.straw('M48 27L71 20.6', c.crema, 7.2, 2.8) +
    p.oc(48, 27, 3, c.ink, S3) +
    p.orr(68, 9.6, 6.6, 11, 3.3, c.accent)
  );
};

/* ------------------------------------------------------------------ */
/* Ruh hali                                                            */
/* ------------------------------------------------------------------ */

const wake: Draw = (p) => {
  const { c } = p;
  let rays = '';
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * (1 + i / 8);
    const ra = 31;
    const rb = i % 2 ? 37 : 41.5;
    rays += `M${48 + ra * Math.cos(a)} ${64 + ra * Math.sin(a)}L${48 + rb * Math.cos(a)} ${64 + rb * Math.sin(a)}`;
  }
  const mug = mugD(36, 60, 55);
  return (
    p.ln(rays, SW, c.accent) +
    p.o('M22 64A26 26 0 0 1 74 64Z', c.crema) +
    p.ln('M8 64H88', S2) +
    p.shadow(50, 20) +
    p.handle(60, 59, 72, 8.6) +
    p.o(mug, c.paper) +
    p.f('M36 62H60V66H36Z', c.accent) +
    p.o(mug) +
    p.oe(48, 55, 12, 2.8, c.dark) +
    p.steam(44, 50, 0.9) +
    p.steam(52, 49, 0.9) +
    p.sparkle(14.6, 26, 4.6) +
    p.sparkle(82, 30.6, 3.6, c.tint)
  );
};

const enjoy: Draw = (p) => {
  const { c } = p;
  const blanket = 'M5 77Q14 69 26 72Q40 75 52 71Q66 67 79 71Q89 74 91 79Q91 86 85 86H11Q5 86 5 80Z';
  return (
    p.o(blanket, c.tint) +
    p.ln('M10 79Q18 74.4 26 76.4Q40 79.4 52 75.4Q66 71.4 79 75.4Q85 77.4 86.4 80.4', S3, c.accent, ' stroke-dasharray="0.1 5" stroke-opacity="0.8"') +
    // kitap yığını
    p.orr(9, 63.6, 34, 9, 2, c.sage) +
    p.f('M35 66.4H40.2V69.8H35Z', c.paper) +
    p.ln('M15 63.6V72.6', S3, c.paper, ' stroke-opacity="0.5"') +
    p.orr(12, 54.6, 29, 9, 2, c.accent) +
    p.f('M14.6 57.4H19.4V60.8H14.6Z', c.paper) +
    p.ln('M36.4 54.6V63.6', S3, c.paper, ' stroke-opacity="0.5"') +
    // fincan + tabak
    p.saucer(62, 22, 75.6) +
    p.handle(75.5, 53.8, 64.6, 8) +
    p.o(cupD(62, 51.6, 14, 21.4), c.paper) +
    p.f('M48 56.4H76V59.6H48Z', c.accent) +
    p.o(cupD(62, 51.6, 14, 21.4)) +
    p.oe(62, 51.6, 14, 3.1, c.coffee) +
    // kalp buhar
    p.steam(62, 46.6, 0.55) +
    p.o(p.heartD(62, 30.6, 1.35), 'none', S2).replace('/>', ' stroke-opacity="0.5"/>') +
    p.f(p.heartD(73.6, 24.6, 0.75), c.accent, ' fill-opacity="0.8"')
  );
};

const light: Draw = (p) => {
  const { c } = p;
  const t = 24;
  const [a, b, d, e] = [32, 64, 35.5, 60.5];
  return (
    p.shadow(48, 19) +
    // hava kabarcıkları
    p.oc(20.6, 30, 3.6, 'none', S3).replace('/>', ' stroke-opacity="0.45"/>') +
    p.oc(16.4, 46, 2.2, 'none', S3).replace('/>', ' stroke-opacity="0.45"/>') +
    p.oc(77.6, 44.4, 2.8, 'none', S3).replace('/>', ' stroke-opacity="0.45"/>') +
    p.oc(80.4, 60.4, 1.8, 'none', S3).replace('/>', ' stroke-opacity="0.45"/>') +
    p.f(tallGlass(t, a, b, d, e) + 'Z', c.paper) +
    p.f(glassFill(36, 81, t, a, b, d, e), c.latte) +
    p.f(glassFill(36, 47, t, a, b, d, e), c.latteLayer) +
    p.f('M33 46Q38 50 43 47.4T53 47.6T63 46.8V45H33Z', c.latteLayer) +
    p.dots([[42, 58, 1.3], [53, 64, 1.1], [45.6, 70.6, 1], [56, 74, 1.2]], c.paper) +
    p.ln('M53 46L57.65 24', 2.8, c.sage, ' stroke-opacity="0.55"') +
    p.glint('M37.4 54V70') +
    p.o(tallGlass(t, a, b, d, e)) +
    p.ln('M30.6 24H65.4') +
    // nane dalı
    p.straw('M57.65 24L60.4 11', c.sage, 5.6, 2.2) +
    p.leaf(57.6, 23.4, -150, 13) +
    p.leaf(58.8, 17.6, -28, 12) +
    p.leaf(60.4, 11.4, -88, 9.6)
  );
};

const sweet: Draw = (p) => {
  const { c } = p;
  return (
    p.saucer(44, 30, 77.4) +
    // kurabiye
    p.oc(78, 68.6, 10.4, c.latteLayer) +
    p.dots([[74, 64.6, 1.6], [81.6, 66.4, 1.5], [76.4, 72.4, 1.6], [83, 72.4, 1.2], [71.4, 70.4, 1.1]], c.dark) +
    p.dots([[63, 80.4, 0.9], [67.4, 81.6, 0.7]], c.latteLayer) +
    // fincan
    p.handle(56.6, 51, 64, 9) +
    p.o(cupD(40, 48, 17, 26), c.paper) +
    p.o(cupD(40, 48, 17, 26)) +
    p.oe(40, 48, 17, 3.6, c.milky) +
    // karamel akıntısı
    p.o('M27.6 50.6V56.6Q27.6 59.4 30.3 59.4Q33 59.4 33 56.6V51.4', c.crema, S3) +
    p.o('M43.4 51.6V60.2Q43.4 63.2 46.1 63.2Q48.8 63.2 48.8 60.2V51', c.crema, S3) +
    p.ln('M23 48A17 3.6 0 0 0 57 48', 4.4, c.crema) +
    p.ln('M23 48A17 3.6 0 0 0 57 48', S3) +
    // bal kaşığı
    p.straw('M54.6 31.2L79 11', c.latteLayer, 6.8, 2.6) +
    `<g transform="rotate(-40 50 35)">` +
    p.oe(50, 35, 7.6, 5.2, c.crema, S3) +
    p.ln('M46.6 30.8V39.2M50 30V40M53.4 30.8V39.2', S4) +
    `</g>` +
    p.o(p.dropD(46, 44.2, 1.7), c.crema, S4)
  );
};

/* ------------------------------------------------------------------ */
/* Süt                                                                 */
/* ------------------------------------------------------------------ */

const milkYes: Draw = (p) => {
  const { c } = p;
  const cup = S('M18.5 33H45.5Q45 43.5 39.5 47.6Q36.5 50 32 50Q27.5 50 24.5 47.6Q19 43.5 18.5 33Z');
  const jug = 'M67 56L64.6 77.6Q64.4 81 67.8 81H80.2Q83.6 81 83.4 77.6L81 56Z';
  return (
    g(
      'translate(-10 0)',
      p.saucer(48, 31.5) +
        p.handle(66.9, 53.1, 63.9, 8.7) +
        p.o(cup, c.paper) +
        p.o(cup) +
        p.oe(48, 49.5, 20.25, 7.8, c.milky) +
        `<ellipse cx="48" cy="49.5" rx="16.8" ry="5.55" fill="none" stroke="${c.latteLayer}" stroke-width="1.8"/>` +
        p.f(p.heartD(48, 49.6, 1.3), c.paper) +
        p.ln('M48 47.8V53.8', 1.5, c.milky),
    ) +
    // süt potu
    p.shadow(74, 12, 82.6) +
    p.o('M81.4 60H85Q88.6 60 88.6 63.6V70Q88.6 73.6 85 73.6H82.4') +
    p.o(jug, c.latte) +
    p.glint('M69.6 61L68.6 74') +
    p.o('M67.4 55.2L60.6 51.6Q59.4 51.2 60.4 52.8L65 58.4', c.latte, S3) +
    p.orr(66, 53.6, 16, 3.4, 1.7, c.latte, S3) +
    p.f(p.dropD(58.6, 58.6, 1.5), c.paper, ` stroke="${c.ink}" stroke-width="1.8"`)
  );
};

const milkNo: Draw = (p) => {
  const { c } = p;
  const cup = S('M18.5 33H45.5Q45 43.5 39.5 47.6Q36.5 50 32 50Q27.5 50 24.5 47.6Q19 43.5 18.5 33Z');
  return (
    p.saucer(48, 31.5) +
    p.bean(77.6, 77.2, -16, 0.9) +
    p.handle(66.9, 53.1, 63.9, 8.7) +
    p.o(cup, c.dark) +
    p.sheen('M33.4 58Q36.6 66 43 70') +
    p.o(cup) +
    p.oe(48, 49.5, 20.25, 7.8, c.ink) +
    p.oe(48, 49.5, 17.4, 5.8, c.dark, 0.01) +
    // parlama
    p.ln('M36.4 47.4Q40.6 45 46 44.6', S2, c.paper, ' stroke-opacity="0.9"') +
    p.dot(52, 44.6, 1.4, c.paper, ' fill-opacity="0.9"') +
    p.sparkle(75.4, 33, 5.4) +
    p.sparkle(20.4, 36, 3.4, c.paper) +
    p.steam(43, 36, 0.8) +
    p.steam(52, 35, 0.8)
  );
};

const milkAny: Draw = (p) => {
  const { c } = p;
  const mug = mugD(30, 66, 40);
  return (
    p.shadow(50, 23) +
    p.handle(66, 45, 69, 11) +
    // çapraz bölünmüş gövde
    p.f('M30 40H56L39 81H36Q30 81 30 75Z', c.dark) +
    p.f('M56 40H66V75Q66 81 60 81H39Z', c.latte) +
    p.ln('M56 40L39 81', S2) +
    p.f(p.heartD(56.4, 65.6, 0.95), c.milky) +
    p.sheen('M34 47V57') +
    p.o(mug) +
    // yüzey: yarı siyah yarı sütlü
    p.oe(48, 40, 18, 4, c.latteLayer) +
    p.f('M30 40A18 4 0 0 1 52.6 36.15L47.4 43.98A18 4 0 0 1 30 40Z', c.coffee) +
    p.ln('M52.6 36.2L47.4 44', S3) +
    p.oe(48, 40, 18, 4) +
    p.steam(41, 35, 0.8) +
    p.o(p.heartD(57, 26.6, 0.9), 'none', S2).replace('/>', ' stroke-opacity="0.5"/>') +
    p.sparkle(19, 26, 4) +
    p.sparkle(79.6, 36, 3.2, c.tint)
  );
};

/* ------------------------------------------------------------------ */
/* Zaman                                                               */
/* ------------------------------------------------------------------ */

const quick: Draw = (p) => {
  const { c } = p;
  const cup = S('M23.5 35.5H40.5V43Q40.5 49.6 34 49.6H30Q23.5 49.6 23.5 43Z');
  // kronometre: tepe 12 yönünde, kama ~ 110°
  const cx = 25;
  const cy = 30;
  const r = 13;
  const ang = (-90 + 110) * (Math.PI / 180);
  const ex = cx + (r - 3.2) * Math.cos(ang);
  const ey = cy + (r - 3.2) * Math.sin(ang);
  return (
    g(
      'translate(12 0)',
      p.saucer(48, 27) +
        p.handle(60, 56.1, 66.6, 7.8) +
        p.o(cup, c.paper) +
        p.f(S('M23.5 39.2H40.5V40.9H23.5Z'), c.accent) +
        p.o(cup) +
        p.oe(48, 53.25, 12.75, 3, c.crema) +
        p.f('M39.75 53.4Q48 50.85 56.25 53.4', 'none', ` stroke="${c.milky}" stroke-width="1.8" stroke-linecap="round"`) +
        p.steam(44.4, 46.6, 0.7) +
        p.steam(52, 46, 0.7),
    ) +
    // hız çizgileri
    p.ln('M12 58H28M7 65.6H27M14 73.2H29', S2, c.ink, p.HALF) +
    // kronometre
    p.ln(`M${cx + 9.6} ${cy - 9.6}L${cx + 12} ${cy - 12}`, SW) +
    p.orr(cx - 3.2, cy - r - 5.8, 6.4, 4, 1.6, c.ink, S3) +
    p.ln(`M${cx} ${cy - r - 1.8}V${cy - r}`, SW) +
    p.oc(cx, cy, r, c.paper) +
    p.f(`M${cx} ${cy}L${cx} ${cy - r + 3.2}A${r - 3.2} ${r - 3.2} 0 0 1 ${ex} ${ey}Z`, c.crema) +
    p.ln(`M${cx} ${cy}L${ex} ${ey}`, S3) +
    p.ln(`M${cx} ${cy - r + 2}v1.6M${cx + r - 2} ${cy}h-1.6M${cx} ${cy + r - 2}v-1.6M${cx - r + 2} ${cy}h1.6`, S4) +
    p.dot(cx, cy, 1.6, c.ink)
  );
};

const medium: Draw = (p) => {
  const { c } = p;
  return (
    p.shadow(40, 20) +
    placed(p, 0.84, -3, 13, v60Core) +
    // kum saati
    p.shadow(77, 10.5) +
    p.o('M69 44Q69 55 77 60.6Q69 66.2 69 77H85Q85 66.2 77 60.6Q85 55 85 44Z', c.paper, S3) +
    p.f('M70.8 52H83.2Q82 57 77 60Q72 57 70.8 52Z', c.crema) +
    p.f('M70.2 76.6Q72 69.8 77 68.6Q82 69.8 83.8 76.6Z', c.crema) +
    p.ln('M77 60.6V68.6', 1.6, c.crema) +
    p.o('M69 44Q69 55 77 60.6Q69 66.2 69 77H85Q85 66.2 77 60.6Q85 55 85 44Z', 'none', S3) +
    p.ln('M68 44V77M86 44V77', S3) +
    p.orr(65.6, 40.2, 22.8, 4.4, 2, c.latteLayer, S3) +
    p.orr(65.6, 76.6, 22.8, 4.4, 2, c.latteLayer, S3)
  );
};

const relaxed: Draw = (p) => {
  const { c } = p;
  return (
    p.shadow(38, 33) +
    // koltuk
    p.o('M18 32Q18 20 30 20H46Q58 20 58 32V60H18Z', c.sage) +
    p.sheen('M23 30V52') +
    p.dots([[30, 34, 1.5], [46, 34, 1.5], [38, 44, 1.5]], c.paper) +
    p.o('M20 58Q20 54 24 54H52Q56 54 56 58V65H20Z', c.tint) +
    p.orr(20, 64, 36, 12, 2, c.sage) +
    p.o('M8 50Q8 42 15 42Q22 42 22 50V76H8Z', c.sage) +
    p.o('M54 50Q54 42 61 42Q68 42 68 50V76H54Z', c.sage) +
    p.oc(15, 49.4, 3.2, 'none', S3).replace('/>', ' stroke-opacity="0.55"/>') +
    p.oc(61, 49.4, 3.2, 'none', S3).replace('/>', ' stroke-opacity="0.55"/>') +
    // yastık
    g('rotate(-12 40 47)', p.o('M30 40Q30 37 33 37.4Q40 38.6 47 37.4Q50 37 50 40Q49 47 50 54Q50 57 47 56.6Q40 55.4 33 56.6Q30 57 30 54Q31 47 30 40Z', c.accent, S3) +
      p.dot(40, 47, 1.5, c.paper)) +
    p.ln('M12 76.4L11 81M64 76.4L65 81', SW) +
    // french press
    p.shadow(82, 11) +
    placed(p, 0.5, 57, 40.5, pressCore) +
    // ay + yıldız
    p.o('M79.7 9A9 9 0 1 0 87.8 22.5A8 8 0 0 1 79.7 9Z', c.crema, S3) +
    p.sparkle(68.4, 12, 3) +
    p.sparkle(90, 34, 2.4, c.tint)
  );
};

/* ------------------------------------------------------------------ */
/* Çeşitli                                                             */
/* ------------------------------------------------------------------ */

const beansPile: Draw = (p) => {
  const { c } = p;
  const rows: [number, number, number][][] = [
    [[38, 48.6, 10]],
    [[32.6, 55, -22], [43.6, 55.2, 18]],
    [[27, 61.6, 14], [38, 61.8, -8], [49, 62, 26]],
    [[21.6, 68.6, -16], [32.6, 68.8, 24], [43.6, 68.4, -12], [54.6, 69, 8]],
    [[16, 75.8, 6], [27, 76, -20], [38, 75.6, 16], [49, 76.2, -6], [60, 76, 22]],
  ];
  return (
    p.shadow(44, 38) +
    rows.map((row) => row.map(([x, y, r]) => p.bean(x, y, r, 1.15)).join('')).join('') +
    // kepçe
    p.straw('M86.4 70L90.6 63.4', c.latteLayer, 7.4, 2.8) +
    p.oe(76, 70, 12, 2.8, c.dark, S3) +
    p.bean(71.6, 68, -14, 0.8) +
    p.bean(79.4, 68.2, 18, 0.8) +
    p.o('M64 70A12 2.8 0 0 0 88 70Q87 80.6 76 80.6Q65 80.6 64 70Z', c.latteLayer) +
    p.sheen('M67.4 73.4Q69 77.6 73 78.6')
  );
};

const bag: Draw = (p) => {
  const { c } = p;
  const body = 'M28 28L26 77Q26 81 30 81H66Q70 81 70 77L68 28Z';
  return (
    p.shadow(50, 30) +
    p.bean(80.4, 79, 20, 0.95) +
    p.bean(88, 76.4, -34, 0.95) +
    g(
      'translate(-4 0)',
      p.o(body, KRAFT) +
        p.f('M61 28H68L70 77Q70 81 66 81H63.6Z', c.latteLayer, ' fill-opacity="0.7"') +
        p.o(body) +
        // kıvrık üst
        p.o('M27 18.6H69V28H27Z', KRAFT) +
        p.ln('M31 21.6V25M35 21.6V25M39 21.6V25M43 21.6V25M47 21.6V25M51 21.6V25M55 21.6V25M59 21.6V25M63 21.6V25', S4, c.ink, ' stroke-opacity="0.35"') +
        // valf
        p.oc(48, 34.4, 2.4, c.paper, S3) +
        // etiket
        p.orr(35, 41, 26, 25, 3, c.paper) +
        p.bean(48, 49.6, -20, 1.05) +
        p.ln('M40.6 57.6H55.4', S3, c.ink, ' stroke-opacity="0.75"') +
        p.ln('M42.8 61.6H53.2', S3, c.ink, ' stroke-opacity="0.45"') +
        // bölge etiketi (ipli)
        p.ln('M30 22.4Q22 28 22.6 37.4', S4) +
        g(
          'rotate(12 22 47)',
          p.o('M16.4 41.4L22 36.6L27.6 41.4V57Q27.6 58.4 26.2 58.4H17.8Q16.4 58.4 16.4 57Z', c.sage, S3) +
            p.oc(22, 41.6, 1.4, c.paper, S4) +
            p.f('M17.8 54.4L21 48.4L23 51.2L24.2 49.6L26.4 54.4Z', c.paper, ' fill-opacity="0.9"'),
        ),
    )
  );
};

const mapCup: Draw = (p) => {
  const { c } = p;
  return (
    p.shadow(48, 44, 83.6) +
    // katlanmış harita
    p.o('M14 62H36.7L34 82H6Z', c.paper, S3) +
    p.o('M36.7 62H59.3L62 82H34Z', c.latte, S3) +
    p.o('M59.3 62H82L90 82H62Z', c.paper, S3) +
    p.f('M66 72.4Q70 68 76 69.4Q81.6 70.8 80 74.6Q76 77.6 70 76.4Q65 75.4 66 72.4Z', c.sage, ' fill-opacity="0.55"') +
    p.ln('M40 79Q44 72 39.6 65.6', S3, c.sage, ' stroke-opacity="0.45"') +
    p.ln('M11 79Q20 70 30 73.4T52 70.4T84 66', S3, c.accent, ' stroke-dasharray="0.1 4.6"') +
    p.o('M14 62H82L90 82H6Z', 'none') +
    // fincan
    p.oe(62, 71.6, 18, 3.8, c.latte) +
    p.handle(74, 51.6, 61.4, 8) +
    p.o(cupD(62, 49.4, 12.6, 19.2), c.paper) +
    p.f('M49.4 53.6H74.6V56.6H49.4Z', c.sage) +
    p.o(cupD(62, 49.4, 12.6, 19.2)) +
    p.oe(62, 49.4, 12.6, 2.9, c.coffee) +
    p.steam(58.4, 44.4, 0.8) +
    p.steam(65.6, 43.6, 0.8) +
    // iğne
    `<ellipse cx="24" cy="74.6" rx="4.4" ry="1.4" fill="${c.ink}" fill-opacity="0.2"/>` +
    p.o('M24 74C20.6 67 15.6 62.4 15.6 54.6A8.4 8.4 0 0 1 32.4 54.6C32.4 62.4 27.4 67 24 74Z', c.accent) +
    p.oc(24, 54.6, 3.1, c.paper, S3)
  );
};

/* ------------------------------------------------------------------ */
/* Kayıt                                                               */
/* ------------------------------------------------------------------ */

const DRAWINGS: Record<SceneId, Draw> = {
  'equipment:cezve': cezve,
  'equipment:frenchpress': frenchpress,
  'equipment:v60': v60,
  'equipment:moka': moka,
  'equipment:espresso': espresso,
  'equipment:aeropress': aeropress,
  'equipment:none': takeaway,
  'equipment:kettle': kettle,
  'equipment:grinder': grinder,
  'mood:wake': wake,
  'mood:enjoy': enjoy,
  'mood:light': light,
  'mood:sweet': sweet,
  'milk:yes': milkYes,
  'milk:no': milkNo,
  'milk:any': milkAny,
  'time:quick': quick,
  'time:medium': medium,
  'time:relaxed': relaxed,
  'misc:beans-pile': beansPile,
  'misc:bag': bag,
  'misc:map-cup': mapCup,
};

export const SCENE_IDS: readonly SceneId[] = Object.freeze(Object.keys(DRAWINGS) as SceneId[]);

const SVG_ATTRS = 'viewBox="0 0 96 96" fill="none" stroke-linecap="round" stroke-linejoin="round"';

function inner(id: SceneId, colors: ArtColors) {
  const draw = DRAWINGS[id] ?? DRAWINGS['misc:beans-pile'];
  // Kayan nokta gürültüsünü kırp (ör. 43.919999999 → 43.92).
  return draw(pen(colors)).replace(/\d+\.\d{3,}/g, (m) => String(r2(parseFloat(m))));
}

/** Bağımsız SVG dizgesi (düz hex renkler) — canvas'a Image + data URL ile çizmek için. */
export function sceneArtSvgString(id: SceneId, colors?: Partial<ArtColors>): string {
  const c = { ...ART_HEX_COLORS, ...colors };
  return `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" ${SVG_ATTRS}>${inner(id, c)}</svg>`;
}

const markupCache = new Map<SceneId, string>();

/** Sahne illüstrasyonu. Renkler tema CSS değişkenlerini takip eder. */
export function SceneArt({
  id,
  size = 96,
  className,
  title,
}: {
  id: SceneId;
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
      viewBox="0 0 96 96"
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
