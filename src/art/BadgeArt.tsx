import type { ReactNode } from 'react';
import type { Badge, BadgeGlyph, BadgeIcon } from '../engine/badges';
import { CoffeeIcon, COFFEE_ICON_NAMES, type CoffeeIconName } from './CoffeeIcons';

/**
 * Rozet madalyası. Açık: crema halka + kiremit kurdele + ortada kahve ikonu.
 * Kilitli: soluk disk, hedefe doğru dolan ilerleme halkası ve küçük kilit.
 * Stil DrinkArt/SpotArt ile aynı: kalın yuvarlak mürekkep kontur, düz dolgular, tema değişkenleri.
 */

const INK = 'var(--art-ink, #2A1C14)';
const ACC = 'var(--art-accent, #B8461F)';
const CREMA = 'var(--art-crema, #F2B45A)';
const TINT = 'var(--art-tint, #FCE6DA)';
const PAPER = 'var(--art-paper, #FFFFFF)';
const LOW = 'var(--art-low, #F5F0E9)';
const TRACK = 'var(--art-track, #E6DDD2)';
const MUTED = 'var(--art-muted, #6B5F56)';
const DEEP = 'var(--art-deep, #7A2B10)';

const CX = 36;
const CY = 31;
const R_OUT = 24;
const R_IN = 16.5;
const ICON = 23;

/** CoffeeIcon setinde olmayan rozet sembolleri — aynı 24'lük ızgara ve 1.75 çizgi. */
const GLYPHS: Record<BadgeGlyph, { tone: ReactNode; line: ReactNode; solid?: ReactNode }> = {
  moon: {
    tone: <path d="M14.5 3.8A8.6 8.6 0 1 0 20.3 15.6A7 7 0 0 1 14.5 3.8Z" />,
    line: <path d="M14.5 3.8A8.6 8.6 0 1 0 20.3 15.6A7 7 0 0 1 14.5 3.8Z" />,
    solid: (
      <>
        <path d="M18.5 4.2L19.1 5.7L20.6 6.3L19.1 6.9L18.5 8.4L17.9 6.9L16.4 6.3L17.9 5.7Z" />
        <circle cx={21} cy={10.5} r={0.9} />
      </>
    ),
  },
};

const isCoffeeIcon = (n: BadgeIcon): n is CoffeeIconName => (COFFEE_ICON_NAMES as readonly string[]).includes(n);

/** İkonu madalyanın ortasına yerleştirir; renk currentColor ile gelir. */
function Emblem({ icon, color, opacity = 1 }: { icon: BadgeIcon; color: string; opacity?: number }) {
  const x = CX - ICON / 2;
  const y = CY - ICON / 2;
  if (isCoffeeIcon(icon)) {
    // CoffeeIcon 1em boyutunda: font-size ile ölçeklenir.
    return (
      <g transform={`translate(${x} ${y})`} fontSize={ICON} style={{ color }} opacity={opacity}>
        <CoffeeIcon name={icon} />
      </g>
    );
  }
  const g = GLYPHS[icon];
  return (
    <svg x={x} y={y} width={ICON} height={ICON} viewBox="0 0 24 24" style={{ color }} opacity={opacity} overflow="visible">
      <g fill="currentColor" fillOpacity={0.18}>{g.tone}</g>
      <g fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round">{g.line}</g>
      {g.solid && <g fill="currentColor">{g.solid}</g>}
    </svg>
  );
}

/** Halkadaki küçük çentikler (madeni para kenarı hissi). */
const TICKS = Array.from({ length: 24 }, (_, i) => {
  const a = (i / 24) * Math.PI * 2;
  const r1 = R_OUT - 2.6;
  const r2 = R_OUT - 4.6;
  const p = (r: number) => `${(CX + r * Math.cos(a)).toFixed(2)} ${(CY + r * Math.sin(a)).toFixed(2)}`;
  return `M${p(r1)}L${p(r2)}`;
}).join('');

function Unlocked({ icon }: { icon: BadgeIcon }) {
  return (
    <>
      {/* kurdele */}
      <g stroke={INK} strokeWidth={2.25} strokeLinejoin="round">
        <path d="M27.5 47L21.5 67L27 63.5L31 68.5L36.5 50Z" fill={ACC} />
        <path d="M44.5 47L50.5 67L45 63.5L41 68.5L35.5 50Z" fill={DEEP} />
      </g>
      {/* madalya */}
      <circle cx={CX} cy={CY} r={R_OUT} fill={CREMA} stroke={INK} strokeWidth={2.25} />
      <path d={TICKS} stroke={INK} strokeOpacity={0.35} strokeWidth={1.4} strokeLinecap="round" />
      <circle cx={CX} cy={CY} r={R_IN} fill={TINT} stroke={INK} strokeWidth={2} />
      <Emblem icon={icon} color={INK} />
      {/* parıltı */}
      <path d="M56 8Q56 12 60 12Q56 12 56 16Q56 12 52 12Q56 12 56 8Z" fill={CREMA} stroke={INK} strokeWidth={1.5} strokeLinejoin="round" />
      <circle cx={14} cy={12} r={1.6} fill={ACC} />
    </>
  );
}

function Locked({ icon, current, target }: { icon: BadgeIcon; current: number; target: number }) {
  const rRing = R_OUT - 1;
  const circ = 2 * Math.PI * rRing;
  const frac = target > 0 ? Math.max(0, Math.min(1, current / target)) : 0;
  const dash = frac * circ;
  return (
    <>
      <circle cx={CX} cy={CY} r={R_OUT + 1.5} fill={LOW} />
      <circle cx={CX} cy={CY} r={rRing} fill="none" stroke={TRACK} strokeWidth={4.5} />
      {frac > 0 && (
        <circle
          cx={CX}
          cy={CY}
          r={rRing}
          fill="none"
          stroke={ACC}
          strokeWidth={4.5}
          strokeLinecap="round"
          strokeDasharray={`${Math.max(dash, 0.01).toFixed(2)} ${circ.toFixed(2)}`}
          transform={`rotate(-90 ${CX} ${CY})`}
        />
      )}
      <circle cx={CX} cy={CY} r={R_IN} fill={PAPER} stroke={MUTED} strokeOpacity={0.5} strokeWidth={1.5} strokeDasharray="3 3" />
      <Emblem icon={icon} color={MUTED} opacity={0.55} />
      {/* kilit */}
      <g transform={`translate(${CX} 58)`}>
        <rect x={-10} y={-8.5} width={20} height={17} rx={8.5} fill={PAPER} stroke={INK} strokeWidth={1.75} />
        <path d="M-2.6 -1V-3.2A2.6 2.6 0 0 1 2.6 -3.2V-1" fill="none" stroke={INK} strokeWidth={1.6} strokeLinecap="round" />
        <rect x={-4} y={-1.2} width={8} height={6.2} rx={1.4} fill={INK} />
      </g>
    </>
  );
}

export function BadgeArt({
  badge,
  size = 72,
  className = '',
  label,
}: {
  badge: Pick<Badge, 'icon' | 'unlocked' | 'progress'>;
  size?: number;
  className?: string;
  /** Verilirse role="img" + aria-label; yoksa dekoratif. */
  label?: string;
}) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 72 72"
      width={size}
      height={size}
      className={`inline-block shrink-0 ${className}`.trim()}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
    >
      {label && <title>{label}</title>}
      {badge.unlocked ? (
        <Unlocked icon={badge.icon} />
      ) : (
        <Locked icon={badge.icon} current={badge.progress.current} target={badge.progress.target} />
      )}
    </svg>
  );
}
