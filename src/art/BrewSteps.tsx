/**
 * Demleme adımı animasyonları — DrinkArt / CoffeeIcons ile aynı dil:
 * kalın yuvarlak mürekkep kontur, düz dolgular, tema CSS değişkenleri.
 *
 * Kurallar: 96×96 viewBox, zemin y≈88. Animasyon yalnızca iç <g>'lerde CSS keyframes ile;
 * animasyonsuz hâl (prefers-reduced-motion ya da duraklatılmış) her zaman anlamlı bir kare.
 * `playing=false` → animation-play-state: paused.
 */
import type { CSSProperties, ReactNode } from 'react';
import type { Equipment } from '../content/types';
import type { BrewAction } from './brewStepClassify';

export { BREW_ACTIONS, classifyStep, stepEquipment } from './brewStepClassify';
export type { BrewAction } from './brewStepClassify';

const K = {
  ink: 'var(--art-ink, #2A1C14)',
  accent: 'var(--art-accent, #B8461F)',
  crema: 'var(--art-crema, #F2B45A)',
  latte: 'var(--art-latte, #E6DDD2)',
  paper: 'var(--art-paper, #FFFFFF)',
  tint: 'var(--art-tint, #FCE6DA)',
  sage: 'var(--art-sage, #2F6B4B)',
  coffee: '#6B3A1E',
  milky: '#A8693D',
  dark: '#3A1E0E',
  wood: '#C99A6B',
  steel: '#D9D2C9',
  water: '#9CC7D4',
  milk: '#F1E8DC',
};

const SW = 2.5;

const CSS = `
.bsa g[class]{transform-box:fill-box}
.bsa g.bsa-vb{transform-box:view-box}
.bsa-paused,.bsa-paused *{animation-play-state:paused!important}
.bsa-flick{animation:bsa-flick .45s ease-in-out infinite alternate;transform-origin:50% 100%}
.bsa-rise{animation:bsa-rise 2.4s ease-out infinite}
.bsa-fall{animation:bsa-fall 1.1s ease-in infinite}
.bsa-flow{animation:bsa-flow .5s linear infinite}
.bsa-tilt{animation:bsa-tilt 3.2s ease-in-out infinite}
.bsa-spin{animation:bsa-spin 2.2s linear infinite}
.bsa-swell{animation:bsa-swell 3.2s ease-in-out infinite;transform-origin:50% 100%}
.bsa-fill{animation:bsa-fill 4s ease-out infinite;transform-origin:50% 100%}
.bsa-press{animation:bsa-press 3.6s ease-in-out infinite}
.bsa-pump{animation:bsa-pump .8s ease-in-out infinite}
.bsa-stir{animation:bsa-stir 1.4s ease-in-out infinite}
.bsa-dark{animation:bsa-dark 3.5s ease-in-out infinite alternate}
.bsa-twinkle{animation:bsa-twinkle 2.2s ease-in-out infinite;transform-origin:50% 50%}
.bsa-heart{animation:bsa-heart 4s ease-out infinite;transform-origin:50% 100%}
.bsa-bob{animation:bsa-bob 2.6s ease-in-out infinite}
.bsa-foam{animation:bsa-foam 3s ease-in-out infinite;transform-origin:50% 100%}
.bsa-nudge{animation:bsa-nudge 1.2s ease-in-out infinite}
@keyframes bsa-flick{to{transform:scaleY(.72) scaleX(1.06)}}
@keyframes bsa-rise{0%{transform:translateY(4px);opacity:0}25%{opacity:.9}100%{transform:translateY(var(--ry,-14px));opacity:0}}
@keyframes bsa-fall{0%{transform:translateY(-4px);opacity:0}15%,80%{opacity:1}100%{transform:translateY(var(--fy,14px));opacity:0}}
@keyframes bsa-flow{to{stroke-dashoffset:-18}}
@keyframes bsa-tilt{0%,100%{transform:rotate(0)}50%{transform:rotate(var(--tilt,-4deg))}}
@keyframes bsa-spin{to{transform:rotate(360deg)}}
@keyframes bsa-swell{0%,100%{transform:scaleY(.55)}55%{transform:scaleY(1.08)}}
@keyframes bsa-fill{0%{transform:scaleY(.08)}65%,100%{transform:scaleY(1)}}
@keyframes bsa-press{0%,12%{transform:translateY(0)}68%,88%{transform:translateY(var(--d,24px))}100%{transform:translateY(0)}}
@keyframes bsa-pump{0%,100%{transform:translateY(0)}50%{transform:translateY(var(--d,12px))}}
@keyframes bsa-stir{0%,100%{transform:translateX(-6px) rotate(-5deg)}50%{transform:translateX(6px) rotate(5deg)}}
@keyframes bsa-dark{from{opacity:0}to{opacity:.62}}
@keyframes bsa-twinkle{0%,100%{opacity:1;transform:scale(1)}50%{opacity:.3;transform:scale(.55)}}
@keyframes bsa-heart{0%,50%{opacity:0;transform:translateY(6px) scale(.4)}66%{opacity:1;transform:scale(1.15)}78%,100%{opacity:1;transform:scale(1)}}
@keyframes bsa-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-3px)}}
@keyframes bsa-foam{0%,100%{transform:scaleY(.5)}55%{transform:scaleY(1)}}
@keyframes bsa-nudge{0%,100%{transform:translateY(-2px);opacity:.5}50%{transform:translateY(3px);opacity:1}}
`;

/* ------------------------------------------------------------------ */
/* İlkel parçalar                                                      */
/* ------------------------------------------------------------------ */

type Anim = { cls: string; style?: CSSProperties };
const anim = (name: string, style?: Record<string, string | number>): Anim => ({
  cls: `bsa-${name}`,
  style: style as CSSProperties,
});
/** Animasyonlu sarmalayıcı. */
function A({ a, vb, origin, children }: { a: Anim; vb?: boolean; origin?: string; children: ReactNode }) {
  return (
    <g className={vb ? `${a.cls} bsa-vb` : a.cls} style={origin ? { ...a.style, transformOrigin: origin } : a.style}>
      {children}
    </g>
  );
}

function P({ d, fill = 'none', w = SW, ...rest }: { d: string; fill?: string; w?: number; opacity?: number; strokeOpacity?: number }) {
  return <path d={d} fill={fill} stroke={K.ink} strokeWidth={w} {...rest} />;
}
const F = ({ d, fill, opacity }: { d: string; fill: string; opacity?: number }) => <path d={d} fill={fill} opacity={opacity} />;

const Shadow = ({ cx = 48, rx = 24 }: { cx?: number; rx?: number }) => <ellipse cx={cx} cy={89} rx={rx} ry={2.6} fill={K.latte} />;

/** Konturlu akış (su/kahve/süt) + akan parlama çizgileri. */
function Stream({ d, color = K.water, width = 3.2, glint = K.paper }: { d: string; color?: string; width?: number; glint?: string }) {
  return (
    <g>
      <path d={d} stroke={K.ink} strokeWidth={width + 2.6} fill="none" />
      <path d={d} stroke={color} strokeWidth={width} fill="none" />
      <path d={d} stroke={glint} strokeWidth={1.1} strokeDasharray="2.5 6.5" strokeOpacity={0.9} fill="none" className="bsa-flow" />
    </g>
  );
}

/** Buhar kıvrımı, yükselerek kaybolur. */
function Steam({ x, y, delay = 0, s = 1 }: { x: number; y: number; delay?: number; s?: number }) {
  return (
    <A a={anim('rise', { animationDelay: `${delay}s` })}>
      <path
        d={`M${x} ${y}c${-2.4 * s} ${-2.2 * s} ${2.4 * s} ${-3.6 * s} 0 ${-5.8 * s}c${-2.4 * s} ${-2.2 * s} ${2.4 * s} ${-3.6 * s} 0 ${-5.8 * s}`}
        stroke={K.ink}
        strokeOpacity={0.45}
        strokeWidth={2}
        fill="none"
      />
    </A>
  );
}

function Drop({ x, y, color = K.coffee, delay = 0, fy = 12, r = 1.6 }: { x: number; y: number; color?: string; delay?: number; fy?: number; r?: number }) {
  return (
    <A a={anim('fall', { animationDelay: `${delay}s`, '--fy': `${fy}px` })}>
      <circle cx={x} cy={y} r={r} fill={color} stroke={K.ink} strokeWidth={1.1} />
    </A>
  );
}

function Sparkle({ x, y, r = 4, delay = 0, fill = K.crema }: { x: number; y: number; r?: number; delay?: number; fill?: string }) {
  const q = r * 0.28;
  return (
    <A a={anim('twinkle', { animationDelay: `${delay}s` })}>
      <path
        d={`M${x} ${y - r}Q${x + q} ${y - q} ${x + r} ${y}Q${x + q} ${y + q} ${x} ${y + r}Q${x - q} ${y + q} ${x - r} ${y}Q${x - q} ${y - q} ${x} ${y - r}Z`}
        fill={fill}
        stroke={K.ink}
        strokeWidth={1.3}
      />
    </A>
  );
}

const heartPath = (cx: number, top: number, s: number) => {
  const b = top + s * 1.75;
  return `M${cx} ${b}C${cx - s * 2.1} ${top + s * 0.75} ${cx - s * 1.1} ${top - s * 0.25} ${cx} ${top + s * 0.45}C${cx + s * 1.1} ${top - s * 0.25} ${cx + s * 2.1} ${top + s * 0.75} ${cx} ${b}Z`;
};

/** Ocak gözü + titreyen alevler. Kap tabanı base-8 civarına oturur. */
function Burner({ cx = 48, base = 84 }: { cx?: number; base?: number }) {
  const flame = (x: number, h: number, w: number) =>
    `M${x} ${base - h}C${x - 1} ${base - h * 0.62} ${x - w} ${base - h * 0.45} ${x - w} ${base - h * 0.22}Q${x - w} ${base} ${x} ${base}Q${x + w} ${base} ${x + w} ${base - h * 0.22}C${x + w} ${base - h * 0.45} ${x + 1} ${base - h * 0.62} ${x} ${base - h}Z`;
  return (
    <g>
      {[-10, 0, 10].map((dx, i) => (
        <A key={dx} a={anim('flick', { animationDelay: `${i * 0.15}s` })}>
          <path d={flame(cx + dx, 12, 4.6)} fill={K.accent} stroke={K.ink} strokeWidth={1.6} />
          <path d={flame(cx + dx, 6.5, 2.2)} fill={K.crema} />
        </A>
      ))}
      <rect x={cx - 24} y={base} width={48} height={4.5} rx={2.25} fill={K.ink} />
    </g>
  );
}

function Clock({ cx, cy, r = 10 }: { cx: number; cy: number; r?: number }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill={K.paper} stroke={K.ink} strokeWidth={2.2} />
      {[0, 90, 180, 270].map((a) => (
        <path key={a} d={`M${cx} ${cy - r + 2.4}v2`} stroke={K.ink} strokeWidth={1.6} transform={`rotate(${a} ${cx} ${cy})`} />
      ))}
      <path d={`M${cx} ${cy}h${r * 0.42}`} stroke={K.ink} strokeWidth={2} />
      <A a={anim('spin', { animationDuration: '4s' })} vb origin={`${cx}px ${cy}px`}>
        <path d={`M${cx} ${cy}V${cy - r + 3}`} stroke={K.accent} strokeWidth={2.2} />
      </A>
      <circle cx={cx} cy={cy} r={1.5} fill={K.ink} />
    </g>
  );
}

/** Aşağı ok (basma ipucu). */
const DownHint = ({ x, y }: { x: number; y: number }) => (
  <A a={anim('nudge')}>
    <path d={`M${x} ${y}v8m-4 -4l4 4l4 -4`} stroke={K.accent} strokeWidth={2.4} fill="none" />
  </A>
);

/* ------------------------------------------------------------------ */
/* Kaplar                                                              */
/* ------------------------------------------------------------------ */

interface Liquid {
  /** Sıvı üst yüzeyi (y) */
  level?: number;
  color?: string;
  /** Sıvı seviyesi aşağıdan yükselsin */
  rising?: boolean;
  /** Koyulaşan üst katman */
  darken?: boolean;
}

function liquidLayer(d: string, l: Liquid, darkD = d) {
  const body = <F d={d} fill={l.color ?? K.coffee} />;
  return (
    <>
      {l.rising ? <A a={anim('fill')}>{body}</A> : body}
      {l.darken && (
        <g className="bsa-dark" opacity={0.35}>
          <F d={darkD} fill={K.dark} />
        </g>
      )}
    </>
  );
}

/** Düz kupa: duvarlar x=cx±13, ağız y=top, taban 87. */
function Mug({ cx = 48, top = 60, liquid }: { cx?: number; top?: number; liquid?: Liquid }) {
  const b = 87;
  const body = `M${cx - 13} ${top}V${b - 5}Q${cx - 13} ${b} ${cx - 8} ${b}H${cx + 8}Q${cx + 13} ${b} ${cx + 13} ${b - 5}V${top}Z`;
  const hTop = top + (b - top) * 0.18;
  const hBot = b - (b - top) * 0.28;
  const lv = liquid?.level ?? top + 5;
  const liq = `M${cx - 13} ${lv}H${cx + 13}V${b - 5}Q${cx + 13} ${b} ${cx + 8} ${b}H${cx - 8}Q${cx - 13} ${b} ${cx - 13} ${b - 5}Z`;
  return (
    <g>
      <Shadow cx={cx + 3} rx={19} />
      <P d={`M${cx + 13} ${hTop}h3q5 0 5 5v${Math.max(0, hBot - hTop - 10)}q0 5 -5 5h-3`} />
      <P d={body} fill={K.paper} />
      {liquid && liquidLayer(liq, liquid)}
      <F d={`M${cx - 13} ${top + 9}H${cx + 13}V${top + 13}H${cx - 13}Z`} fill={K.accent} opacity={liquid ? 0 : 1} />
      <P d={body} />
    </g>
  );
}

/** Türk kahvesi fincanı + tabak. */
function Fincan({ cx = 48, liquid, foam }: { cx?: number; liquid?: Liquid; foam?: boolean }) {
  const top = 62;
  const body = `M${cx - 13} ${top}L${cx - 10.6} 79Q${cx - 9.8} 85 ${cx - 4} 85H${cx + 4}Q${cx + 9.8} 85 ${cx + 10.6} 79L${cx + 13} ${top}Z`;
  const lv = liquid?.level ?? top + 3;
  const xAt = (y: number) => 13 - ((y - top) * 2.4) / 17;
  const liq = `M${cx - xAt(lv)} ${lv}H${cx + xAt(lv)}L${cx + 10.6} 79Q${cx + 9.8} 85 ${cx + 4} 85H${cx - 4}Q${cx - 9.8} 85 ${cx - 10.6} 79Z`;
  return (
    <g>
      <ellipse cx={cx} cy={86.5} rx={22} ry={3.4} fill={K.latte} stroke={K.ink} strokeWidth={SW} />
      <P d={`M${cx + 12.3} 66c5 -1 7.2 1.6 6.1 4.4c-0.9 2.3 -3.5 3.4 -6.8 3.4`} />
      <P d={body} fill={K.paper} />
      {liquid && liquidLayer(liq, liquid)}
      <F d={`M${cx - xAt(67)} 67H${cx + xAt(67)}L${cx + xAt(71.5)} 71.5H${cx - xAt(71.5)}Z`} fill={K.accent} />
      <P d={body} />
      {foam && <ellipse cx={cx} cy={top} rx={12.6} ry={2.4} fill={K.milky} stroke={K.ink} strokeWidth={SW} />}
    </g>
  );
}

/** V60 + cam sürahi. Koni ağzı y=48. */
function V60({ cx = 48, bed, liner, drip, carafe }: { cx?: number; bed?: boolean; liner?: boolean; drip?: boolean; carafe?: Liquid }) {
  const cone = `M${cx - 17} 48H${cx + 17}L${cx + 8} 63H${cx - 8}Z`;
  const car = `M${cx - 11} 67H${cx + 11}Q${cx + 18} 76 ${cx + 15.5} 83Q${cx + 14.5} 87 ${cx + 10} 87H${cx - 10}Q${cx - 14.5} 87 ${cx - 15.5} 83Q${cx - 18} 76 ${cx - 11} 67Z`;
  const lv = carafe?.level ?? 80;
  const carLiq = `M${cx - 17} ${lv}H${cx + 17}V87H${cx - 17}Z`;
  return (
    <g>
      <Shadow cx={cx} rx={19} />
      <P d={car} fill={K.paper} />
      {carafe && (
        <g>
          {liquidLayer(
            `M${cx - 16.6} ${lv}H${cx + 16.6}Q${cx + 16.4} ${Math.max(lv, 80)} ${cx + 15.5} 83Q${cx + 14.5} 87 ${cx + 10} 87H${cx - 10}Q${cx - 14.5} 87 ${cx - 15.5} 83Q${cx - 16.4} ${Math.max(lv, 80)} ${cx - 16.6} ${lv}Z`,
            carafe,
            carLiq,
          )}
        </g>
      )}
      <path d={`M${cx - 10} 72q-2 3.5 -1.2 7`} stroke={K.paper} strokeWidth={1.8} fill="none" />
      <P d={car} />
      <P d={`M${cx - 6} 62V67H${cx + 6}V62`} fill={K.accent} />
      <P d={cone} fill={K.accent} />
      {liner && (
        <P
          d={`M${cx - 16} 45.5l2 1.6l2 -1.6l2 1.6l2 -1.6l2 1.6l2 -1.6l2 1.6l2 -1.6l2 1.6l2 -1.6l2 1.6l2 -1.6l2 1.6l2 -1.6l2 1.6l2 -1.6L${cx + 7.4} 61.4H${cx - 7.4}Z`}
          fill={K.paper}
          w={1.8}
        />
      )}
      {bed && <P d={`M${cx - 12.4} 54Q${cx} 50.6 ${cx + 12.4} 54L${cx + 7.6} 61.5H${cx - 7.6}Z`} fill={K.coffee} w={1.8} />}
      {!liner && !bed && (
        <path d={`M${cx - 6} 51.5l2.4 7.6M${cx} 51.5v7.6M${cx + 6} 51.5l-2.4 7.6`} stroke={K.paper} strokeOpacity={0.7} strokeWidth={1.6} />
      )}
      <P d={`M${cx - 19} 48H${cx + 19}`} w={3} />
      {drip && (
        <>
          <Drop x={cx} y={69.5} fy={9} delay={0} />
          <Drop x={cx} y={69.5} fy={9} delay={0.55} />
        </>
      )}
    </g>
  );
}

/** French press. Cam y=44..84. `plunger`: false → kapak/piston yok. */
function FrenchPress({
  cx = 48,
  liquid,
  plunger = 'up',
  plungerAnim,
  inner,
}: {
  cx?: number;
  liquid?: Liquid;
  plunger?: 'up' | false;
  plungerAnim?: Anim;
  /** Sıvının üstüne, camın içine çizilecek ek katman (ör. süt köpüğü) */
  inner?: ReactNode;
}) {
  const glass = `M${cx - 13} 44H${cx + 13}V84H${cx - 13}Z`;
  const lv = liquid?.level ?? 54;
  const plungerG = (
    <g>
      <path d={`M${cx} 23V50`} stroke={K.ink} strokeWidth={2.4} />
      <rect x={cx - 12.4} y={48.6} width={24.8} height={3} rx={1.2} fill={K.steel} stroke={K.ink} strokeWidth={1.6} />
      <circle cx={cx} cy={20.5} r={3.6} fill={K.accent} stroke={K.ink} strokeWidth={SW} />
    </g>
  );
  return (
    <g>
      <Shadow cx={cx + 2} rx={20} />
      <P d={`M${cx + 13} 50h4.5q3.5 0 3.5 3.5v17q0 3.5 -3.5 3.5h-4.5`} />
      <P d={glass} fill={K.paper} />
      {liquid &&
        liquidLayer(`M${cx - 13} ${lv}H${cx + 13}V84H${cx - 13}Z`, liquid, `M${cx - 13} ${lv}H${cx + 13}V84H${cx - 13}Z`)}
      {liquid && liquid.color !== K.milk && <F d={`M${cx - 13} ${lv}H${cx + 13}v2.4H${cx - 13}Z`} fill={K.crema} />}
      {inner}
      <path d={`M${cx - 9} 58v18`} stroke={K.paper} strokeWidth={2} strokeOpacity={0.85} />
      <P d={glass} />
      <rect x={cx - 15} y={84} width={30} height={4} rx={1.2} fill={K.ink} />
      {plunger && (
        <>
          {plungerAnim ? <A a={plungerAnim}>{plungerG}</A> : plungerG}
          <P d={`M${cx - 14} 44V41.6Q${cx - 14} 39 ${cx - 11.4} 39H${cx + 11.4}Q${cx + 14} 39 ${cx + 14} 41.6V44Z`} fill={K.ink} />
        </>
      )}
    </g>
  );
}

/** Cezve. Taban y=b, gövde cx±13; ağzı b-33.6; sap sağa. */
function Cezve({ cx = 48, b = 76, foam, foamAnim }: { cx?: number; b?: number; foam?: boolean; foamAnim?: boolean }) {
  const y = (v: number) => b + (v - 20.5) * 2.4;
  const x = (v: number) => cx + (v - 11.5) * 2.4;
  const body = `M${x(4)} ${y(6.5)}H${x(16)}L${x(15.1)} ${y(9)}C${x(15.6)} ${y(12)} ${x(17)} ${y(14.4)} ${x(17)} ${y(17.4)}Q${x(17)} ${y(20.5)} ${x(14)} ${y(20.5)}H${x(9)}Q${x(6)} ${y(20.5)} ${x(6)} ${y(17.4)}C${x(6)} ${y(14.4)} ${x(7.4)} ${y(12)} ${x(7.9)} ${y(9)}Q${x(7.3)} ${y(7.2)} ${x(4)} ${y(6.5)}Z`;
  const foamD = `M${x(6.4)} ${y(6.9)}Q${cx + 1} ${y(3.2)} ${x(15.6)} ${y(6.9)}Z`;
  const foamEl = <P d={foamD} fill={K.milky} w={2} />;
  return (
    <g>
      {foam && (foamAnim ? <A a={anim('foam')}>{foamEl}</A> : foamEl)}
      <path d={`M${x(15.5)} ${y(8.4)}L${cx + 34} ${y(5)}`} stroke={K.ink} strokeWidth={6.4} />
      <path d={`M${x(15.5) + 4} ${y(8.0)}L${cx + 33} ${y(5.1)}`} stroke={K.wood} strokeWidth={2.6} />
      <P d={body} fill={K.accent} />
      <path d={`M${x(6.5)} ${y(15.6)}H${x(16.5)}`} stroke={K.crema} strokeWidth={2.2} />
      <P d={body} />
    </g>
  );
}

/** Moka pot. Taban y=b. */
function Moka({ cx = 48, b = 76, lowerOnly }: { cx?: number; b?: number; lowerOnly?: boolean }) {
  const lower = `M${cx - 7} ${b - 22}H${cx + 7}L${cx + 12} ${b}H${cx - 12}Z`;
  const upper = `M${cx - 12} ${b - 42}H${cx + 12}L${cx + 7} ${b - 23}H${cx - 7}Z`;
  return (
    <g>
      {!lowerOnly && (
        <>
          <P d={`M${cx + 10} ${b - 38}H${cx + 18}Q${cx + 21.5} ${b - 38} ${cx + 21} ${b - 34.5}L${cx + 19.5} ${b - 26}Q${cx + 19} ${b - 23.5} ${cx + 16} ${b - 24.5}L${cx + 8.5} ${b - 27}`} fill={K.ink} />
          <P d={`M${cx - 12} ${b - 42}L${cx - 18.5} ${b - 45.5}L${cx - 10.6} ${b - 36.5}`} fill={K.steel} />
          <P d={upper} fill={K.steel} />
          <F d={`M${cx - 12} ${b - 42}H${cx - 6}L${cx - 3.5} ${b - 23}H${cx - 7}Z`} fill={K.paper} opacity={0.6} />
          <P d={upper} />
          <P d={`M${cx - 3} ${b - 42}V${b - 45.5}H${cx + 3}V${b - 42}`} fill={K.ink} />
        </>
      )}
      <P d={lower} fill={K.steel} />
      <F d={`M${cx - 7} ${b - 22}H${cx - 3}L${cx - 5} ${b}H${cx - 12}Z`} fill={K.paper} opacity={0.6} />
      <P d={lower} />
      <circle cx={cx + 5} cy={b - 12} r={1.8} fill={K.accent} stroke={K.ink} strokeWidth={1.3} />
      <path d={`M${cx - 9} ${b - 22.5}H${cx + 9}`} stroke={K.ink} strokeWidth={4} />
    </g>
  );
}

/** AeroPress kupanın üstünde. Hazne y=42..72. */
function AeroPress({
  cx = 48,
  liquid,
  plunger,
  plungerAnim,
  stream,
}: {
  cx?: number;
  liquid?: Liquid;
  plunger?: boolean;
  plungerAnim?: Anim;
  stream?: boolean;
}) {
  const ch = `M${cx - 9} 42H${cx + 9}V72H${cx - 9}Z`;
  const lv = liquid?.level ?? 54;
  const pl = (
    <g>
      <P d={`M${cx - 7.4} 28H${cx + 7.4}V52H${cx - 7.4}Z`} fill={K.latte} />
      <P d={`M${cx - 10.5} 26H${cx + 10.5}V29.5H${cx - 10.5}Z`} fill={K.ink} />
      <rect x={cx - 7.4} y={49.6} width={14.8} height={2.6} fill={K.ink} />
    </g>
  );
  return (
    <g>
      <Mug cx={cx} top={76} liquid={stream ? { level: 80, rising: true } : undefined} />
      {stream && <Stream d={`M${cx} 75V81`} color={K.coffee} width={2.2} glint={K.crema} />}
      <P d={ch} fill={K.paper} />
      {liquid && liquidLayer(`M${cx - 9} ${lv}H${cx + 9}V72H${cx - 9}Z`, liquid)}
      <path d={`M${cx + 4} 50h3M${cx + 4} 56h3M${cx + 4} 62h3`} stroke={K.ink} strokeOpacity={0.5} strokeWidth={1.4} />
      <P d={ch} />
      <P d={`M${cx - 14} 72H${cx + 14}V75H${cx - 14}Z`} fill={K.ink} w={1.6} />
      <rect x={cx - 8} y={75} width={16} height={2.2} fill={K.ink} />
      {plunger && (plungerAnim ? <A a={plungerAnim}>{pl}</A> : pl)}
    </g>
  );
}

/** Süt potu (pitcher), ağzı solda. */
function Pitcher({ cx = 48, b = 86, milk, shadow = true }: { cx?: number; b?: number; milk?: boolean; shadow?: boolean }) {
  const body = `M${cx - 11} ${b - 34}H${cx + 9}L${cx + 12} ${b - 4}Q${cx + 12.2} ${b} ${cx + 8} ${b}H${cx - 10}Q${cx - 14.2} ${b} ${cx - 14} ${b - 4}Z`;
  return (
    <g>
      {shadow && <Shadow cx={cx} rx={18} />}
      <P d={`M${cx + 9.4} ${b - 29}Q${cx + 20} ${b - 29} ${cx + 18.5} ${b - 18}Q${cx + 17.5} ${b - 11} ${cx + 11.5} ${b - 11}`} />
      <P d={`M${cx - 11} ${b - 34}L${cx - 17} ${b - 37.5}L${cx - 12.4} ${b - 27}`} fill={K.steel} />
      <P d={body} fill={K.steel} />
      <path d={`M${cx - 7} ${b - 26}l-1.4 16`} stroke={K.paper} strokeWidth={2.2} strokeOpacity={0.8} />
      {milk && <ellipse cx={cx - 1} cy={b - 33.6} rx={9.4} ry={1.8} fill={K.milk} />}
      <P d={body} />
    </g>
  );
}

/** Espresso fincanı + tabak. */
function EspressoCup({ cx = 48, liquid, big }: { cx?: number; liquid?: Liquid; big?: boolean }) {
  const w = big ? 14 : 11;
  const top = big ? 62 : 68;
  const b = 85;
  const body = `M${cx - w} ${top}V${b - 6}Q${cx - w} ${b} ${cx - w + 6} ${b}H${cx + w - 6}Q${cx + w} ${b} ${cx + w} ${b - 6}V${top}Z`;
  const lv = liquid?.level ?? top + 3;
  return (
    <g>
      <ellipse cx={cx} cy={86.5} rx={w + 9} ry={3.2} fill={K.latte} stroke={K.ink} strokeWidth={SW} />
      <P d={`M${cx + w} ${top + 3.5}h3q4 0 4 4.5t-4 4.5h-3`} />
      <P d={body} fill={K.paper} />
      {liquid &&
        liquidLayer(
          `M${cx - w} ${lv}H${cx + w}V${b - 6}Q${cx + w} ${b} ${cx + w - 6} ${b}H${cx - w + 6}Q${cx - w} ${b} ${cx - w} ${b - 6}Z`,
          liquid,
        )}
      <P d={body} />
    </g>
  );
}

/** Espresso makinesi başlığı + portafiltre (üstte). */
function GroupHead() {
  return (
    <g>
      <P d="M10 4H86V18Q86 21 83 21H13Q10 21 10 18Z" fill={K.steel} />
      <path d="M16 9H58" stroke={K.paper} strokeWidth={2} strokeOpacity={0.8} />
      <P d="M36 21H60V27H36Z" fill={K.ink} />
      <path d="M58 30L88 35" stroke={K.ink} strokeWidth={7} />
      <path d="M64 31.2L87 35" stroke={K.wood} strokeWidth={3} />
      <P d="M34 27H62L59 37H37Z" fill={K.steel} />
      <P d="M43 37V41M53 37V41" w={3.4} />
    </g>
  );
}

/** Portafiltre tezgâhta (yan görünüş). */
function Portafilter({ cx = 44 }: { cx?: number }) {
  return (
    <g>
      <Shadow cx={cx + 10} rx={30} />
      <path d={`M${cx + 15} 76L${cx + 42} 83`} stroke={K.ink} strokeWidth={7} />
      <path d={`M${cx + 21} 77.6L${cx + 41} 82.8`} stroke={K.wood} strokeWidth={3} />
      <P d={`M${cx - 17} 70H${cx + 17}L${cx + 14} 82Q${cx + 13} 85 ${cx + 10} 85H${cx - 10}Q${cx - 13} 85 ${cx - 14} 82Z`} fill={K.steel} />
      <P d={`M${cx - 15} 70H${cx + 15}V73.4H${cx - 15}Z`} fill={K.coffee} w={1.8} />
      <P d={`M${cx - 4} 85V88M${cx + 4} 85V88`} w={2.4} />
    </g>
  );
}

/** Pre-rotated gooseneck kettle; ucu `tip` noktasında. */
const KETTLE_PIVOT: [number, number] = [74, 60];
const KETTLE_ANGLE = -18;
function rot([x, y]: [number, number], [cx, cy]: [number, number], deg: number): [number, number] {
  const a = (deg * Math.PI) / 180;
  const dx = x - cx;
  const dy = y - cy;
  return [cx + dx * Math.cos(a) - dy * Math.sin(a), cy + dx * Math.sin(a) + dy * Math.cos(a)];
}
const KETTLE_TIP = rot([40, 31], KETTLE_PIVOT, KETTLE_ANGLE).map((v) => Math.round(v * 10) / 10) as [number, number];

function GooseneckKettle() {
  const [px, py] = KETTLE_PIVOT;
  return (
    <A a={anim('tilt', { '--tilt': '-3deg' })} vb origin={`${px}px ${py}px`}>
      <g transform={`rotate(${KETTLE_ANGLE} ${px} ${py})`}>
        <path d="M61 54C49 54 52 34 40 31" stroke={K.ink} strokeWidth={5.6} fill="none" />
        <path d="M61 54C49 54 52 34 40 31" stroke={K.steel} strokeWidth={2.4} fill="none" />
        <P d="M86 38Q96 38 94.5 47Q93.5 54 87 55.5" w={3.4} />
        <P d="M64 34H84Q86 34 86.4 36L89 56Q89.4 60 85 60H63Q58.6 60 59 56L61.6 36Q62 34 64 34Z" fill={K.steel} />
        <path d="M65 40L63.4 54" stroke={K.paper} strokeWidth={2.2} strokeOpacity={0.85} />
        <P d="M64 34Q74 26 84 34Z" fill={K.ink} w={2} />
        <circle cx={74} cy={28.6} r={2.4} fill={K.accent} stroke={K.ink} strokeWidth={1.8} />
      </g>
    </A>
  );
}

/** Eğik süt potu (döküş). */
const PITCHER_PIVOT: [number, number] = [72, 42];
const PITCHER_ANGLE = -40;
const PITCHER_TIP = rot([72 - 17, 60 - 37.5], PITCHER_PIVOT, PITCHER_ANGLE).map((v) => Math.round(v * 10) / 10) as [number, number];
function PouringPitcher() {
  const [px, py] = PITCHER_PIVOT;
  return (
    <A a={anim('tilt', { '--tilt': '-4deg' })} vb origin={`${px}px ${py}px`}>
      <g transform={`rotate(${PITCHER_ANGLE} ${px} ${py})`}>
        <Pitcher cx={72} b={60} shadow={false} />
      </g>
    </A>
  );
}

/** Ocakta su ısıtıcısı (kettle). */
function Kettle({ cx = 48, b = 76 }: { cx?: number; b?: number }) {
  return (
    <g>
      <P d={`M${cx - 16} ${b - 13}L${cx - 27} ${b - 25}L${cx - 23.5} ${b - 27}L${cx - 13} ${b - 19}`} fill={K.accent} />
      <P d={`M${cx - 10} ${b - 29}Q${cx} ${b - 46} ${cx + 10} ${b - 29}`} w={3.6} />
      <P d={`M${cx - 16} ${b}Q${cx - 20.5} ${b} ${cx - 19.5} ${b - 5}L${cx - 14} ${b - 26}Q${cx - 13} ${b - 30} ${cx - 9} ${b - 30}H${cx + 9}Q${cx + 13} ${b - 30} ${cx + 14} ${b - 26}L${cx + 19.5} ${b - 5}Q${cx + 20.5} ${b} ${cx + 16} ${b}Z`} fill={K.accent} />
      <path d={`M${cx - 11} ${b - 23}L${cx - 14} ${b - 8}`} stroke={K.paper} strokeWidth={2.2} strokeOpacity={0.7} />
      <path d={`M${cx - 16.6} ${b - 12}H${cx + 16.6}`} stroke={K.crema} strokeWidth={2.4} />
      <ellipse cx={cx} cy={b - 31.5} rx={5} ry={2} fill={K.ink} />
    </g>
  );
}

/* ------------------------------------------------------------------ */
/* Sahneler                                                            */
/* ------------------------------------------------------------------ */

type SceneProps = { eq: Equipment };

function HeatScene({ eq }: SceneProps) {
  if (eq === 'espresso') {
    // Fincan ısıtma
    return (
      <g>
        <EspressoCup cx={48} big />
        <Steam x={40} y={56} />
        <Steam x={48} y={54} delay={0.8} />
        <Steam x={56} y={56} delay={1.6} />
      </g>
    );
  }
  const vessel =
    eq === 'cezve' ? (
      <Cezve cx={46} b={76} foam foamAnim />
    ) : eq === 'moka' ? (
      <Moka cx={48} b={76} />
    ) : (
      <Kettle cx={50} b={76} />
    );
  const puff: [number, number] = eq === 'cezve' ? [36, 40] : eq === 'moka' ? [30, 30] : [24, 47];
  return (
    <g>
      <Burner />
      {vessel}
      <Steam x={puff[0]} y={puff[1]} />
      <Steam x={puff[0] + 6} y={puff[1] - 2} delay={1.2} />
    </g>
  );
}

function GrindScene() {
  const shaft: [number, number] = [48, 36];
  return (
    <g>
      <Shadow rx={22} />
      <P d="M32 52H64V84Q64 87 61 87H35Q32 87 32 84Z" fill={K.wood} />
      <P d="M36 66H60V80H36Z" fill={K.milky} w={2} />
      <circle cx={48} cy={73} r={2.2} fill={K.ink} />
      <P d="M34 52Q34 40 48 40Q62 40 62 52Z" fill={K.steel} />
      <path d="M39 49q1 -5 6 -6.4" stroke={K.paper} strokeWidth={2} fill="none" />
      <P d="M46 36H50V41H46Z" fill={K.ink} w={1.6} />
      <A a={anim('spin', { animationDuration: '1.6s' })} vb origin={`${shaft[0]}px ${shaft[1]}px`}>
        <path d="M48 36L70 30" stroke={K.ink} strokeWidth={3.6} />
        <circle cx={48} cy={36} r={3} fill={K.ink} />
        <path d="M70 30V22" stroke={K.ink} strokeWidth={2.4} />
        <ellipse cx={70} cy={20} rx={3.6} ry={4.2} fill={K.accent} stroke={K.ink} strokeWidth={2.2} />
      </A>
      {[
        [26, 26, 0],
        [22, 40, 0.5],
        [74, 48, 1],
      ].map(([x, y, d]) => (
        <A key={x} a={anim('bob', { animationDelay: `${d}s` })}>
          <g transform={`rotate(30 ${x} ${y})`}>
            <ellipse cx={x} cy={y} rx={3.2} ry={4.4} fill={K.coffee} stroke={K.ink} strokeWidth={1.6} />
            <path d={`M${x} ${y - 3.4}q-1.6 3.4 0 6.8`} stroke={K.crema} strokeWidth={1.1} fill="none" />
          </g>
        </A>
      ))}
    </g>
  );
}

function pourTarget(eq: Equipment, cx: number, opts: { rinse?: boolean }) {
  switch (eq) {
    case 'frenchpress':
      return <FrenchPress cx={cx} plunger={false} liquid={{ level: 60, rising: true }} />;
    case 'aeropress':
      return <AeroPress cx={cx} liquid={opts.rinse ? undefined : { level: 52, rising: true }} />;
    case 'cezve':
      return <Cezve cx={cx + 2} b={87} />;
    case 'moka':
      return (
        <g>
          <Shadow cx={cx} rx={16} />
          <Moka cx={cx} b={87} lowerOnly />
        </g>
      );
    case 'espresso':
      return <EspressoCup cx={cx} big liquid={{ level: 66, color: K.milky, rising: true }} />;
    case 'none':
      return <Mug cx={cx} top={58} liquid={{ level: 64, rising: true }} />;
    default:
      return <V60 cx={cx} liner={opts.rinse} bed={!opts.rinse} drip carafe={{ level: 80, rising: true }} />;
  }
}

/** Hedef kabın ağzı (akışın bittiği y). */
function targetTop(eq: Equipment, rinse?: boolean): number {
  switch (eq) {
    case 'frenchpress':
      return 60;
    case 'aeropress':
      return rinse ? 70 : 52;
    case 'cezve':
      return 58;
    case 'moka':
      return 68;
    case 'espresso':
      return 66;
    case 'none':
      return 64;
    default:
      return rinse ? 58 : 53;
  }
}

function PourScene({ eq, rinse }: SceneProps & { rinse?: boolean }) {
  if (eq === 'espresso' && !rinse) {
    const end = targetTop(eq);
    return (
      <g>
        {pourTarget(eq, 36, {})}
        <Stream d={`M${PITCHER_TIP[0]} ${PITCHER_TIP[1]}Q${PITCHER_TIP[0] - 3} ${PITCHER_TIP[1] + 2} ${PITCHER_TIP[0] - 4} ${PITCHER_TIP[1] + 7}V${end}`} color={K.milk} glint={K.latte} />
        <PouringPitcher />
      </g>
    );
  }
  const [tx, ty] = KETTLE_TIP;
  const end = targetTop(eq, rinse);
  const cx = tx + 3;
  return (
    <g>
      {pourTarget(eq, cx, { rinse })}
      <Stream d={`M${tx} ${ty}Q${tx - 2} ${ty + 3} ${tx - 1.5} ${ty + 7}V${end}`} />
      <GooseneckKettle />
    </g>
  );
}

function AddCoffeeScene({ eq }: SceneProps) {
  const cx = 40;
  const target =
    eq === 'frenchpress' ? (
      <FrenchPress cx={cx} plunger={false} liquid={{ level: 78, color: K.coffee }} />
    ) : eq === 'moka' ? (
      <g>
        <Shadow cx={cx} rx={16} />
        <Moka cx={cx} b={87} lowerOnly />
        <P d={`M${cx - 9} 64.5Q${cx} 54 ${cx + 9} 64.5Z`} fill={K.coffee} w={2} />
      </g>
    ) : eq === 'cezve' ? (
      <Cezve cx={cx + 2} b={87} />
    ) : eq === 'aeropress' ? (
      <AeroPress cx={cx} liquid={{ level: 66 }} />
    ) : eq === 'espresso' ? (
      <Portafilter cx={cx} />
    ) : eq === 'none' ? (
      <Mug cx={cx} top={58} />
    ) : (
      <V60 cx={cx} bed />
    );
  return (
    <g>
      {target}
      {[
        [42, 0],
        [45, 0.25],
        [43.5, 0.5],
        [46, 0.75],
        [41.5, 0.95],
      ].map(([x, d]) => (
        <A key={`${x}-${d}`} a={anim('fall', { animationDelay: `${d}s`, '--fy': '18px' })}>
          <circle cx={x} cy={33 + d * 7} r={1.5} fill={K.coffee} />
        </A>
      ))}
      <A a={anim('tilt', { '--tilt': '-6deg' })} vb origin="62px 28px">
        <g transform="rotate(-28 60 28)">
          <P d="M46 22Q46 35 58 35Q70 35 70 22Z" fill={K.steel} />
          <P d="M47.5 22Q58 17 68.5 22" fill={K.coffee} w={2} />
          <path d="M70 24L90 18" stroke={K.ink} strokeWidth={5.4} />
          <path d="M72 23.4L89 18.3" stroke={K.wood} strokeWidth={2.2} />
        </g>
      </A>
    </g>
  );
}

function BloomScene() {
  return (
    <g>
      <P d="M36 76V82H60V76" fill={K.accent} />
      <P d="M28 97Q26 88 36 83H60Q70 88 68 97" fill={K.paper} />
      <P d="M12 30H84L62 76H34Z" fill={K.accent} />
      <P d="M16 26l3 2.4l3 -2.4l3 2.4l3 -2.4l3 2.4l3 -2.4l3 2.4l3 -2.4l3 2.4l3 -2.4l3 2.4l3 -2.4l3 2.4l3 -2.4l3 2.4l3 -2.4l3 2.4l3 -2.4l3 2.4l3 -2.4l3 2.4l3 -2.4l3 2.4l2 -1.6L61 74H35Z" fill={K.paper} w={2} />
      <P d="M23 50Q48 47 73 50L60.6 73H35.4Z" fill={K.coffee} w={2} />
      <A a={anim('swell')}>
        <P d="M24 51Q48 26 72 51Z" fill={K.coffee} w={2.2} />
        <circle cx={38} cy={44} r={1} fill={K.crema} />
        <circle cx={55} cy={41} r={1.2} fill={K.crema} />
        <circle cx={47} cy={46.5} r={0.9} fill={K.crema} />
      </A>
      {[
        [40, 40, 0],
        [50, 37, 0.7],
        [58, 42, 1.4],
        [45, 43, 2],
      ].map(([x, y, d]) => (
        <A key={x} a={anim('rise', { animationDelay: `${d}s`, '--ry': '-10px' })}>
          <circle cx={x} cy={y} r={2} fill={K.paper} stroke={K.ink} strokeWidth={1.3} />
        </A>
      ))}
      <P d="M10 30H86" w={3} />
    </g>
  );
}

function StirScene({ eq }: SceneProps) {
  const cx = eq === 'cezve' ? 46 : 48;
  const vessel =
    eq === 'cezve' ? (
      <Cezve cx={cx} b={87} />
    ) : eq === 'frenchpress' ? (
      <FrenchPress cx={cx} plunger={false} liquid={{ level: 50 }} />
    ) : eq === 'aeropress' ? (
      <AeroPress cx={cx} liquid={{ level: 46 }} />
    ) : (
      <Mug cx={cx} top={54} liquid={{ level: 58, color: eq === 'espresso' ? K.milky : K.coffee }} />
    );
  const rim = eq === 'cezve' ? 53.4 : eq === 'frenchpress' ? 44 : eq === 'aeropress' ? 42 : 54;
  const rx = eq === 'aeropress' ? 7.5 : 11.5;
  return (
    <g>
      {vessel}
      <ellipse cx={cx} cy={rim} rx={rx} ry={2.6} fill={eq === 'espresso' ? K.milky : K.coffee} stroke={K.ink} strokeWidth={2} />
      <g transform={`translate(${cx} ${rim}) scale(1 0.24)`}>
        <A a={anim('spin', { animationDuration: '1.4s' })} vb origin="0px 0px">
          <path d={`M${-rx * 0.6} 0A${rx * 0.6} ${rx * 0.6} 0 0 1 ${rx * 0.6} 0`} stroke={K.crema} strokeWidth={6} fill="none" />
        </A>
      </g>
      <A a={anim('stir')}>
        <path d={`M${cx + 2} ${rim + 1}L${cx + 14} ${rim - 34}`} stroke={K.ink} strokeWidth={5.6} />
        <path d={`M${cx + 3} ${rim - 2}L${cx + 13.6} ${rim - 33}`} stroke={K.steel} strokeWidth={2.4} />
      </A>
    </g>
  );
}

function SteepScene({ eq }: SceneProps) {
  if (eq === 'v60') {
    return <V60 cx={44} bed drip carafe={{ level: 76, rising: true }} />;
  }
  const vessel =
    eq === 'aeropress' ? (
      <AeroPress cx={44} plunger liquid={{ level: 52, darken: true }} />
    ) : eq === 'frenchpress' ? (
      <FrenchPress cx={42} liquid={{ level: 54, darken: true }} />
    ) : eq === 'cezve' ? (
      <Fincan cx={44} liquid={{ level: 64, darken: true }} foam />
    ) : (
      <Mug cx={42} top={58} liquid={{ level: 62, darken: true }} />
    );
  return (
    <g>
      {vessel}
      <Clock cx={75} cy={24} />
    </g>
  );
}

function PressScene({ eq }: SceneProps) {
  if (eq === 'espresso') {
    return (
      <g>
        <Portafilter cx={40} />
        <A a={anim('press', { '--d': '14px' })}>
          <P d="M33 26Q33 16 40 16Q47 16 47 26L45 42H35Z" fill={K.wood} />
          <P d="M28 42H52V50Q52 52 50 52H30Q28 52 28 50Z" fill={K.steel} />
        </A>
        <DownHint x={66} y={32} />
      </g>
    );
  }
  if (eq === 'aeropress') {
    return (
      <g>
        <AeroPress cx={44} plunger liquid={{ level: 54 }} plungerAnim={anim('press', { '--d': '16px' })} stream />
        <DownHint x={72} y={30} />
      </g>
    );
  }
  return (
    <g>
      <FrenchPress cx={44} liquid={{ level: 52 }} plungerAnim={anim('press', { '--d': '28px' })} />
      <DownHint x={76} y={34} />
    </g>
  );
}

function EspressoScene() {
  return (
    <g>
      <EspressoCup cx={48} big liquid={{ level: 66, rising: true }} />
      <Stream d="M43 41V70" color={K.coffee} width={2.2} glint={K.crema} />
      <Stream d="M53 41V70" color={K.coffee} width={2.2} glint={K.crema} />
      <GroupHead />
    </g>
  );
}

function SteamMilkScene({ eq }: SceneProps) {
  if (eq === 'frenchpress' || eq === 'moka') {
    return (
      <g>
        <FrenchPress
          cx={48}
          liquid={{ level: 66, color: K.milk }}
          plungerAnim={anim('pump', { '--d': '14px' })}
          inner={
            <A a={anim('foam')}>
              <path d="M35 66V56Q41 52 48 55Q55 52 61 56V66Z" fill={K.paper} stroke={K.ink} strokeWidth={1.4} strokeOpacity={0.4} />
              <circle cx={40} cy={60} r={1.5} fill={K.latte} />
              <circle cx={47} cy={62} r={1.2} fill={K.latte} />
              <circle cx={55} cy={59.5} r={1.6} fill={K.latte} />
            </A>
          }
        />
      </g>
    );
  }
  return (
    <g>
      <Pitcher cx={46} b={87} milk />
      <path d="M78 4L52 60" stroke={K.ink} strokeWidth={5} />
      <path d="M77.4 6L52.6 59" stroke={K.steel} strokeWidth={2.2} />
      <g transform="translate(45 53.4) scale(1 0.2)">
        <A a={anim('spin', { animationDuration: '0.9s' })} vb origin="0px 0px">
          <path d="M-6 0A6 6 0 0 1 6 0" stroke={K.latte} strokeWidth={8} fill="none" />
        </A>
      </g>
      <Steam x={36} y={48} />
      <Steam x={44} y={46} delay={0.8} s={1.2} />
      <Steam x={30} y={50} delay={1.6} s={0.8} />
    </g>
  );
}

function ServeScene({ eq }: SceneProps) {
  const color = eq === 'espresso' ? K.milky : K.coffee;
  const cup =
    eq === 'cezve' ? (
      <Fincan cx={46} liquid={{ level: 63.5, rising: true }} foam={false} />
    ) : (
      <Mug cx={46} top={58} liquid={{ level: 62, color, rising: true }} />
    );
  return (
    <g>
      {cup}
      <Steam x={42} y={52} delay={0.4} />
      <Steam x={50} y={50} delay={1.4} />
      <A a={anim('heart')}>
        <path d={heartPath(48, 22, 7)} fill={K.accent} stroke={K.ink} strokeWidth={2.2} />
      </A>
      <Sparkle x={26} y={28} r={4} delay={0.3} />
      <Sparkle x={72} y={20} r={3.2} delay={1.1} />
    </g>
  );
}

function WaitLongScene() {
  return (
    <g>
      <path d="M22 10a12 12 0 1 0 14 16a10 10 0 1 1 -14 -16Z" fill={K.crema} stroke={K.ink} strokeWidth={2.2} />
      <Sparkle x={56} y={12} r={3.6} />
      <Sparkle x={72} y={26} r={4.4} delay={0.7} />
      <Sparkle x={86} y={10} r={3} delay={1.4} />
      <Shadow rx={22} />
      <P d="M34 40Q31 40 31 44V82Q31 87 36 87H60Q65 87 65 82V44Q65 40 62 40Z" fill={K.paper} />
      <g className="bsa-dark" opacity={0.35}>
        <F d="M31 52H65V82Q65 87 60 87H36Q31 87 31 82Z" fill={K.dark} />
      </g>
      <F d="M31 52H65V82Q65 87 60 87H36Q31 87 31 82Z" fill={K.coffee} opacity={0.75} />
      <path d="M36 58V78" stroke={K.paper} strokeWidth={2.2} strokeOpacity={0.8} />
      <P d="M34 40Q31 40 31 44V82Q31 87 36 87H60Q65 87 65 82V44Q65 40 62 40Z" />
      <P d="M32 33H64V40H32Z" fill={K.accent} />
      <P d="M40 64H56V74H40Z" fill={K.latte} w={1.8} />
      <path d="M43 67.6h10M43 70.6h6" stroke={K.ink} strokeWidth={1.4} />
    </g>
  );
}

function OtherScene({ eq }: SceneProps) {
  const hero =
    eq === 'cezve' ? (
      <g>
        <Shadow cx={48} rx={20} />
        <Cezve cx={44} b={87} />
      </g>
    ) : eq === 'moka' ? (
      <g>
        <Shadow cx={48} rx={18} />
        <Moka cx={46} b={87} />
        <path d="M24 64a24 6 0 0 0 44 0" stroke={K.accent} strokeWidth={2.4} fill="none" />
        <path d="M66.5 60.5l2 3.6l-4 1.2" stroke={K.accent} strokeWidth={2.4} fill="none" />
      </g>
    ) : eq === 'frenchpress' ? (
      <FrenchPress cx={46} liquid={{ level: 54 }} />
    ) : eq === 'aeropress' ? (
      <AeroPress cx={48} plunger liquid={{ level: 56 }} />
    ) : eq === 'espresso' ? (
      <EspressoCup cx={48} big liquid={{ level: 66 }} />
    ) : eq === 'v60' ? (
      <V60 cx={48} bed carafe={{ level: 78 }} />
    ) : (
      <Mug cx={46} top={58} liquid={{ level: 62 }} />
    );
  return (
    <g>
      <A a={anim('bob')}>{hero}</A>
      <Sparkle x={20} y={30} delay={0.2} />
      <Sparkle x={78} y={22} r={3.2} delay={1} />
    </g>
  );
}

function Scene({ action, eq }: { action: BrewAction; eq: Equipment }) {
  switch (action) {
    case 'heat':
      return <HeatScene eq={eq} />;
    case 'grind':
      return <GrindScene />;
    case 'rinse':
      return <PourScene eq={eq === 'aeropress' ? 'aeropress' : 'v60'} rinse />;
    case 'add-coffee':
      return <AddCoffeeScene eq={eq} />;
    case 'bloom':
      return <BloomScene />;
    case 'pour':
      return <PourScene eq={eq} />;
    case 'stir':
      return <StirScene eq={eq} />;
    case 'steep':
      return <SteepScene eq={eq} />;
    case 'press':
      return <PressScene eq={eq} />;
    case 'brew-espresso':
      return <EspressoScene />;
    case 'steam-milk':
      return <SteamMilkScene eq={eq} />;
    case 'serve':
      return <ServeScene eq={eq} />;
    case 'wait-long':
      return <WaitLongScene />;
    default:
      return <OtherScene eq={eq} />;
  }
}

export interface BrewStepArtProps {
  action: BrewAction;
  equipment: Equipment;
  /** false → animasyon donar (sayaç duraklatıldığında). */
  playing?: boolean;
  className?: string;
  /** Verilirse role="img" + <title>; yoksa dekoratif (aria-hidden). */
  title?: string;
}

/** Demleme adımı için döngüsel illüstrasyon (~200px). */
export function BrewStepArt({ action, equipment, playing = true, className, title }: BrewStepArtProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 96 96"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`bsa${playing ? '' : ' bsa-paused'}${className ? ` ${className}` : ''}`}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      focusable="false"
      data-action={action}
    >
      {title && <title>{title}</title>}
      <style>{CSS}</style>
      <Scene action={action} eq={equipment} />
    </svg>
  );
}
