import type { ReactNode } from 'react';

/**
 * Boş durum / hata ekranları için sıcak spot illüstrasyonlar.
 * Kalın yuvarlak kontur (ink) + düz dolgular; renkler tema CSS değişkenlerinden gelir,
 * böylece palet değişirse çizimler de uyum sağlar.
 */

export type SpotArtName = 'empty-journal' | 'taste-waiting' | 'not-found' | 'offline';
export const SPOT_ART_NAMES: readonly SpotArtName[] = ['empty-journal', 'taste-waiting', 'not-found', 'offline'];

const INK = 'var(--art-ink)';
const ACC = 'var(--art-accent)';
const CREMA = 'var(--art-crema)';
const TINT = 'var(--art-tint)';
const LATTE = 'var(--art-latte)';
const SAGE = 'var(--art-sage)';
const PAPER = 'var(--art-paper)';

const sparkle = (cx: number, cy: number, r: number) =>
  `M${cx} ${cy - r}Q${cx} ${cy} ${cx + r} ${cy}Q${cx} ${cy} ${cx} ${cy + r}Q${cx} ${cy} ${cx - r} ${cy}Q${cx} ${cy} ${cx} ${cy - r}Z`;

function Sparkle({ x, y, r, fill = CREMA }: { x: number; y: number; r: number; fill?: string }) {
  return <path d={sparkle(x, y, r)} fill={fill} strokeWidth={2} />;
}

/** Arka plan lekesi + zemin gölgesi — dört çizimde ortak. */
function Stage({ shadow = { cx: 80, rx: 52 } }: { shadow?: { cx: number; rx: number } }) {
  return (
    <>
      <path
        d="M22 62C20 34 48 14 82 16C118 18 142 36 140 64C138 94 110 108 78 106C46 104 24 90 22 62Z"
        fill={TINT}
        stroke="none"
      />
      <ellipse cx={shadow.cx} cy={104} rx={shadow.rx} ry={5} fill={LATTE} stroke="none" />
    </>
  );
}

const ART: Record<SpotArtName, ReactNode> = {
  'empty-journal': (
    <>
      <Stage />
      {/* kapak */}
      <path d="M28 36H132V98Q106 94 80 102Q54 94 28 98Z" fill={ACC} />
      {/* sayfalar */}
      <path d="M80 32Q58 24 34 28V92Q58 88 80 96Z" fill={PAPER} />
      <path d="M80 32Q102 24 126 28V92Q102 88 80 96Z" fill={PAPER} />
      {/* satırlar */}
      <g stroke={LATTE} strokeWidth={3}>
        <path d="M42 44Q58 41 72 45" />
        <path d="M42 54Q58 51 72 55" />
        <path d="M42 64Q58 61 72 65" />
        <path d="M42 74Q52 72 60 73" />
      </g>
      {/* fincan izi */}
      <circle cx={102} cy={58} r={13} fill={CREMA} fillOpacity={0.18} stroke={ACC} strokeOpacity={0.5} strokeWidth={3.5} strokeDasharray="58 5 12 6" />
      <circle cx={118} cy={42} r={2.2} fill={ACC} fillOpacity={0.45} stroke="none" />
      <circle cx={89} cy={76} r={1.6} fill={ACC} fillOpacity={0.45} stroke="none" />
      {/* kalem */}
      <g transform="translate(122 70) rotate(128)">
        <rect x={-24} y={-5} width={40} height={10} rx={4} fill={SAGE} />
        <path d="M16 -5L27 0L16 5Z" fill={PAPER} />
        <path d="M23.5 -1.6L27 0L23.5 1.6Z" fill={INK} strokeWidth={1.5} />
        <path d="M8 -5V5" />
      </g>
      <Sparkle x={38} y={20} r={6} />
      <Sparkle x={140} y={30} r={4} />
    </>
  ),

  'taste-waiting': (
    <>
      <Stage shadow={{ cx: 76, rx: 50 }} />
      {/* tabak */}
      <ellipse cx={66} cy={92} rx={34} ry={7} fill={LATTE} />
      {/* fincan */}
      <path d="M90 60H94Q100 60 100 66Q100 72 94 72H88" fill="none" />
      <path d="M42 54H90V62C90 80 80 90 66 90C52 90 42 80 42 62Z" fill={PAPER} />
      <path d="M42.4 62H89.6Q89.3 66.5 88.4 70H43.6Q42.7 66.5 42.4 62Z" fill={ACC} stroke="none" />
      <g fill={PAPER} stroke="none">
        <circle cx={52} cy={66} r={1.5} />
        <circle cx={59} cy={66} r={1.5} />
        <circle cx={66} cy={66} r={1.5} />
        <circle cx={73} cy={66} r={1.5} />
        <circle cx={80} cy={66} r={1.5} />
      </g>
      <path d="M42 54H90V62C90 80 80 90 66 90C52 90 42 80 42 62Z" fill="none" />
      <ellipse cx={66} cy={54} rx={24} ry={4.5} fill={INK} />
      <ellipse cx={64} cy={54} rx={13} ry={2} fill={CREMA} stroke="none" />
      {/* buhar */}
      <g strokeOpacity={0.35}>
        <path d="M58 44C54 38 62 34 58 28" />
        <path d="M72 44C68 38 76 34 72 28" />
      </g>
      {/* büyüteç */}
      <g transform="rotate(45 131 69)">
        <rect x={126} y={58} width={10} height={22} rx={5} fill={ACC} />
      </g>
      <circle cx={112} cy={50} r={17} fill={PAPER} />
      <circle cx={112} cy={50} r={11.5} fill={TINT} stroke="none" />
      <g transform="rotate(35 112 50)">
        <ellipse cx={112} cy={50} rx={5.5} ry={7.5} fill={ACC} strokeWidth={2.5} />
        <path d="M112 43.5C109.5 47 114.5 53 112 56.5" stroke={PAPER} strokeWidth={2} />
      </g>
      {/* radar */}
      <g stroke={SAGE} strokeWidth={3}>
        <path d="M119.5 29.3A22 22 0 0 1 132.7 42.5" />
        <path d="M121.6 23.7A28 28 0 0 1 138.3 40.4" strokeOpacity={0.5} />
      </g>
      <Sparkle x={96} y={24} r={5} />
      <Sparkle x={146} y={58} r={4} />
      <Sparkle x={30} y={42} r={4} fill={PAPER} />
    </>
  ),

  'not-found': (
    <>
      <Stage shadow={{ cx: 76, rx: 58 }} />
      {/* tabak */}
      <ellipse cx={30} cy={98} rx={14} ry={4} fill={LATTE} />
      {/* gölcük */}
      <path d="M84 96C86 90 102 88 116 90C130 92 142 91 143 96C144 101 128 103 112 102C96 101 82 101 84 96Z" fill={INK} />
      <ellipse cx={122} cy={95} rx={8} ry={1.6} fill={CREMA} fillOpacity={0.85} stroke="none" />
      <circle cx={134} cy={86} r={2} fill={INK} stroke="none" />
      <circle cx={100} cy={84} r={1.5} fill={INK} stroke="none" />
      {/* devrik fincan */}
      <g transform="translate(62 74) rotate(70)">
        <path d="M-24 -6H-28Q-34 -6 -34 0Q-34 6 -28 6H-22" fill="none" />
        <path d="M-24 -20H24V-12C24 6 14 16 0 16C-14 16 -24 6 -24 -12Z" fill={PAPER} />
        <path d="M-23.6 -12H23.6Q23.3 -7.5 22.4 -4H-22.4Q-23.3 -7.5 -23.6 -12Z" fill={ACC} stroke="none" />
        <path d="M-24 -20H24V-12C24 6 14 16 0 16C-14 16 -24 6 -24 -12Z" fill="none" />
        <ellipse cx={0} cy={-20} rx={24} ry={7} fill={INK} />
        <ellipse cx={-4} cy={-21} rx={14} ry={3} fill={ACC} fillOpacity={0.5} stroke="none" />
      </g>
      {/* soru işareti */}
      <path d="M118 30Q118 21 127 21Q136 21 136 29Q136 35 128 37.5V43" strokeWidth={4} fill="none" />
      <circle cx={128} cy={51} r={2.6} fill={INK} stroke="none" />
      <Sparkle x={100} y={30} r={4.5} />
      <Sparkle x={36} y={34} r={5} />
    </>
  ),

  offline: (
    <>
      <Stage shadow={{ cx: 64, rx: 40 }} />
      {/* buhar */}
      <g strokeOpacity={0.35}>
        <path d="M52 56C46 48 56 44 50 36" />
        <path d="M66 56C60 48 70 44 64 36" />
      </g>
      {/* kupa */}
      <path d="M84 68H88Q96 68 96 76Q96 84 88 84H83" fill="none" />
      <path d="M36 62H84V80Q84 100 64 100H56Q36 100 36 80Z" fill={ACC} />
      <path d="M36 62H84" />
      <g fill={PAPER} stroke="none">
        <path d="M60 86C52 80 54 73 58.5 74C60 74.3 60 76 60 76C60 76 60 74.3 61.5 74C66 73 68 80 60 86Z" />
      </g>
      {/* bulut */}
      <path d="M94 66H138A12 12 0 0 0 138 42A17 17 0 0 0 106 34A16 16 0 0 0 94 66Z" fill={PAPER} />
      {/* wifi */}
      <g strokeWidth={4}>
        <path d="M109.07 55A8 8 0 0 1 122.93 55" />
        <path d="M102.14 51A16 16 0 0 1 129.86 51" />
      </g>
      <circle cx={116} cy={59} r={2.8} fill={INK} stroke="none" />
      <path d="M105 40L127 62" stroke={PAPER} strokeWidth={7.5} />
      <path d="M105 40L127 62" stroke={ACC} strokeWidth={4} />
      <Sparkle x={36} y={30} r={5} />
      <Sparkle x={146} y={76} r={4} fill={PAPER} />
    </>
  ),
};

export function SpotArt({ name, className = '' }: { name: SpotArtName; className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 160 120"
      className={className}
      aria-hidden="true"
      focusable="false"
      data-spot={name}
    >
      <g fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
        {ART[name]}
      </g>
    </svg>
  );
}
