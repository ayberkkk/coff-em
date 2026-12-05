import type { Badge, BadgeIcon } from '../engine/badges';
import { icons } from '../components/icons';

/**
 * Rozet madalyası — sakin, ince çizgili (Espresso Noir).
 * Açık: krema ince halka + hafif krema dolgu, ortada krema ikon.
 * Kilitli: ince ray üzerinde hedefe doğru dolan krema yay, soluk ikon.
 * Renkler tema değişkenlerinden (koyu/açık temada kendiliğinden uyar).
 */

const ACC = 'var(--color-accent, #D4AE86)';
const SOFT = 'var(--color-accent-soft, rgba(212,174,134,.14))';
const TRACK = 'var(--color-line, #3A3029)';
const HAIR = 'var(--color-hairline, #241E19)';
const MUTED = 'var(--color-muted, #9C8F82)';

const CX = 36;
const CY = 36;
const R_OUT = 30;
const R_IN = 25;
const ICON = 24;

/** Material Symbols SVG'sinin iç öğeleri (path'ler), viewBox "0 -960 960 960". */
const inner = new Map<string, string>();
function iconInner(name: BadgeIcon): string {
  let out = inner.get(name);
  if (out === undefined) {
    const raw = icons[name][1];
    out = raw.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
    inner.set(name, out);
  }
  return out;
}

/** İkonu madalyanın ortasına yerleştirir; renk fill ile gelir. */
function Emblem({ icon, color, opacity = 1 }: { icon: BadgeIcon; color: string; opacity?: number }) {
  const x = CX - ICON / 2;
  const y = CY - ICON / 2;
  return (
    <svg x={x} y={y} width={ICON} height={ICON} viewBox="0 -960 960 960" fill={color} opacity={opacity}
      dangerouslySetInnerHTML={{ __html: iconInner(icon) }} />
  );
}

function Unlocked({ icon }: { icon: BadgeIcon }) {
  return (
    <>
      <circle cx={CX} cy={CY} r={R_OUT} fill={SOFT} stroke={ACC} strokeWidth={1.25} />
      <circle cx={CX} cy={CY} r={R_IN} fill="none" stroke={ACC} strokeOpacity={0.35} strokeWidth={0.75} />
      <Emblem icon={icon} color={ACC} />
    </>
  );
}

function Locked({ icon, current, target }: { icon: BadgeIcon; current: number; target: number }) {
  const circ = 2 * Math.PI * R_OUT;
  const frac = target > 0 ? Math.max(0, Math.min(1, current / target)) : 0;
  const dash = frac * circ;
  return (
    <>
      <circle cx={CX} cy={CY} r={R_OUT} fill="none" stroke={TRACK} strokeWidth={1.25} />
      {frac > 0 && (
        <circle
          cx={CX}
          cy={CY}
          r={R_OUT}
          fill="none"
          stroke={ACC}
          strokeWidth={1.75}
          strokeLinecap="round"
          strokeDasharray={`${Math.max(dash, 0.01).toFixed(2)} ${circ.toFixed(2)}`}
          transform={`rotate(-90 ${CX} ${CY})`}
        />
      )}
      <circle cx={CX} cy={CY} r={R_IN} fill="none" stroke={HAIR} strokeWidth={0.75} />
      <Emblem icon={icon} color={MUTED} opacity={0.5} />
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
