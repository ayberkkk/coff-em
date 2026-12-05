import type { KeyboardEvent } from 'react';

/**
 * Kahve kuşağı haritası — bilerek soyut, nokta matrisli bir dünya.
 *
 * Eşdikdörtgen (equirectangular) izdüşüm: x = boylam + 180, y = 90 − enlem (1 birim = 1°).
 * Kıtalar indirilmiş bir harita değil; aşağıdaki 5°'lik elle yazılmış kara maskesinden
 * üretilen noktalar. Dönenceler (≈23,5°K – 23,5°G) arası "kahve kuşağı" yumuşak bir bant.
 * Espresso Noir: saydam zemin, tema renkleri (koyu/açık temada kendiliğinden uyar), ince çizgiler.
 */

const LINE = 'var(--color-ivory, #F5EFE6)';
const ACC = 'var(--color-accent, #D4AE86)';
const GROUND = 'var(--color-ground, #0F0D0B)';
const LAND = 'var(--color-line, #3A3029)';
const RAISED = 'var(--color-raised-2, #1A1612)';

import { HOME, MAP_DOTS, MASK_TOP, project, REGION_COORDS, routePath } from './regionGeo';

export { REGION_COORDS, project } from './regionGeo';

export interface RegionMapRegion {
  id: string;
  name: string;
}

interface Props {
  regions: readonly RegionMapRegion[];
  /** Vurgulanan bölge id'si: büyük iğne + etiket. */
  highlight?: string;
  className?: string;
  /** Küçük kart haritası: daha dar kadraj, etiketsiz, iri iğne. */
  compact?: boolean;
  /** Verilirse iğneler dokunulabilir/odaklanabilir olur. */
  onSelect?: (id: string) => void;
  /** Vurgulu bölgeden "senin fincanına" (Türkiye) animasyonlu rota çiz. */
  route?: boolean;
}

const PIN = 'M0 0C0 0 -6 -6.2 -6 -10.6A6 6 0 0 1 6 -10.6C6 -6.2 0 0 0 0Z';

export function RegionMap({ regions, highlight, className = '', compact = false, onSelect, route = false }: Props) {
  const placed = regions
    .map((r) => ({ ...r, c: REGION_COORDS[r.id] }))
    .filter((r): r is RegionMapRegion & { c: { lat: number; lon: number } } => !!r.c);
  const hl = placed.find((r) => r.id === highlight);
  // Kompakt (kart içi) haritada yalnızca vurgulu bölge gösterilir.
  const others = compact ? [] : placed.filter((r) => r.id !== highlight);

  // Kadraj: tam görünümde 80°K–55°G; kompaktta kuşağa yakın 62°K–48°G.
  const vb = compact ? { x: 0, y: 28, w: 360, h: 110 } : { x: 0, y: MASK_TOP, w: 360, h: 135 };
  const label = hl ? `Kahve kuşağı haritası: ${hl.name} vurgulu` : 'Kahve kuşağı haritası';
  const interactive = !!onSelect && !compact;
  const k = 1.25; // küçük iğne ölçeği

  const hlGeo = hl
    ? (() => {
        const { x, y } = project(hl.c.lat, hl.c.lon);
        const tw = hl.name.length * 5.4 + 12;
        const lx = x + 10 + tw > 356 ? x - 10 - tw : x + 10;
        return { x, y, s: compact ? 2.6 : 1.2, tw, lx, ly: y - 21 };
      })()
    : undefined;

  const keyHandler = (id: string) => (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onSelect?.(id);
    }
  };

  const pinProps = (r: RegionMapRegion) =>
    interactive
      ? {
          role: 'button',
          tabIndex: 0,
          'aria-label': r.name,
          'aria-pressed': r.id === highlight,
          onClick: () => onSelect?.(r.id),
          onKeyDown: keyHandler(r.id),
          style: { cursor: 'pointer' },
          className: 'outline-none [&:focus-visible>.ring]:opacity-100',
        }
      : {};

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`}
      className={`block h-auto ${/(^|\s)w-/.test(className) ? className : `w-full ${className}`}`.trim()}
      role={interactive ? 'group' : 'img'}
      aria-label={label}
    >
      <title>{label}</title>
      {/* kara noktaları */}
      <g fill="none" strokeLinecap="round">
        <path d={MAP_DOTS.outBelt} stroke={LAND} strokeWidth={3.1} />
        <path d={MAP_DOTS.inBelt} stroke={ACC} strokeOpacity={0.75} strokeWidth={3.1} />
      </g>

      {/* kahvenin yolculuğu: bölgeden fincanına */}
      {route && hlGeo && hl && !compact && (() => {
        const home = project(HOME.lat, HOME.lon);
        const d = routePath(hlGeo, home);
        return (
          <g key={`route-${hl.id}`} className="map-route" aria-hidden="true" pointerEvents="none">
            <path d={d} fill="none" stroke={ACC} strokeOpacity={0.35} strokeWidth={0.7} strokeDasharray="1.5 2.5" />
            <path className="map-route__draw" d={d} pathLength={1} fill="none" stroke={ACC} strokeWidth={1.1} strokeLinecap="round" />
            <g className="map-route__runner">
              <ellipse rx={2.6} ry={1.8} fill={LINE} stroke={GROUND} strokeWidth={0.5} />
              <path d="M-2 0Q0 -0.9 2 0" fill="none" stroke={GROUND} strokeWidth={0.45} />
              <animateMotion dur="2.6s" begin="0.9s" repeatCount="indefinite" path={d} rotate="auto" />
            </g>
            <g transform={`translate(${home.x} ${home.y})`} className="map-home">
              <circle r={6} fill={ACC} opacity={0.18} className="map-home__pulse" />
              <circle r={2.4} fill={LINE} stroke={ACC} strokeWidth={0.8} />
              <text x={0} y={-6} textAnchor="middle" fontSize={7} fontWeight={600} fill={LINE} fontFamily="'Inter Variable', system-ui, sans-serif">Fincanın ☕</text>
            </g>
          </g>
        );
      })()}

      {/* vurgulu bölge: büyük iğne (komşu küçük iğneler üstünde kalsın diye önce çizilir) */}
      {hlGeo && hl && (
        <g key={`hl-${hl.id}`} {...pinProps(hl)}>
          <g transform={`translate(${hlGeo.x} ${hlGeo.y})`}>
           <g className={compact ? undefined : 'map-drop'}>
            {interactive && <circle cy={-10} r={14} fill="transparent" />}
            {interactive && <circle className="ring" opacity={0} cy={-11} r={12} fill="none" stroke={LINE} strokeWidth={1} />}
            <ellipse rx={4 * hlGeo.s} ry={1.4 * hlGeo.s} fill={ACC} opacity={0.25} />
            <path d={PIN} transform={`scale(${hlGeo.s})`} fill={ACC} stroke={GROUND} strokeWidth={(1 / hlGeo.s) * (compact ? 1.4 : 1)} strokeLinejoin="round" />
            <circle cy={-10.6 * hlGeo.s} r={2.2 * hlGeo.s} fill={GROUND} />
           </g>
          </g>
        </g>
      )}

      {/* diğer bölgeler: küçük iğneler */}
      {others.map((r, i) => {
        const p = project(r.c.lat, r.c.lon);
        return (
          <g key={r.id} transform={`translate(${p.x} ${p.y})`} {...pinProps(r)}>
            {interactive && <circle r={11} fill="transparent" />}
            {interactive && <circle className="ring" opacity={0} r={8} fill="none" stroke={LINE} strokeWidth={1} />}
            <g className="map-pin" style={{ ['--i' as string]: i }}>
              <circle className="map-pin__wave" r={3.2 * k} fill="none" stroke={ACC} strokeWidth={0.6} />
              <circle r={3.2 * k} fill={GROUND} stroke={ACC} strokeWidth={0.8 * k} />
              <circle r={1.2 * k} fill={ACC} />
            </g>
          </g>
        );
      })}

      {/* etiket en üstte */}
      {hlGeo && hl && !compact && (
        <g aria-hidden="true" pointerEvents="none">
          <rect x={hlGeo.lx} y={hlGeo.ly} width={hlGeo.tw} height={15} rx={7.5} fill={RAISED} stroke={LAND} strokeWidth={0.6} />
          <text x={hlGeo.lx + hlGeo.tw / 2} y={hlGeo.ly + 10.6} textAnchor="middle" fontSize={9} fontWeight={500} fill={LINE} fontFamily="'Inter Variable', system-ui, sans-serif">
            {hl.name}
          </text>
        </g>
      )}
    </svg>
  );
}
