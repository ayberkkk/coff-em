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
const TINT = 'var(--color-accent-soft, rgba(212,174,134,.14))';
const LAND = 'var(--color-line, #3A3029)';
const RAISED = 'var(--color-raised-2, #1A1612)';
const MUTED = 'var(--color-muted, #9C8F82)';

/** 5°'lik hücreler, 72 sütun (180°B → 180°D), 80°K'den 55°G'ye 27 satır. '#' = kara. */
const LAND_MASK = [
  '............#########.##########.......................##...............',
  '............########.....#######.................#################......',
  '...#################.....######.#.....##################################',
  '...#################.....###...##....###################################',
  '....#...##########..####...........#..###############################...',
  '..........###############.........##############################...#....',
  '...........#############...........#############################........',
  '...........###########............#############################.#.......',
  '...........##########.............##.#..####################.#.#........',
  '............########..............######...#################..#.........',
  '.............#####.#.............###########################............',
  '..............###...#............###############..#########.............',
  '................###.............###############...###..###..#...........',
  '..................##..#..........#############.....#...###..#...........',
  '....................#####........#############..............#...........',
  '....................######...........########..........##.##............',
  '....................########..........######............#.##..##........',
  '....................#########.........######.............##....###......',
  '....................#########.........######.#...............##.#.......',
  '.....................#######..........########..............#####.......',
  '.....................#######..........#####.##.............#######......',
  '.....................#####.............####...............#########.....',
  '.....................#####.............###................#########.....',
  '.....................####.......................................##....#.',
  '.....................##...............................................#.',
  '.....................##.................................................',
  '.....................#..................................................',
];

const CELL = 5;
const MASK_TOP = 10; // 80°K
const TROPIC = 23.5;

/** Bölgelerin yaklaşık merkezleri (enlem, boylam; K ve D pozitif). */
export const REGION_COORDS: Record<string, { lat: number; lon: number }> = {
  etiyopya: { lat: 9, lon: 39 },
  kolombiya: { lat: 4, lon: -74 },
  brezilya: { lat: -14, lon: -51 },
  kenya: { lat: 0, lon: 37 },
  guatemala: { lat: 15, lon: -90 },
  endonezya: { lat: -2, lon: 118 },
};

export const project = (lat: number, lon: number) => ({ x: lon + 180, y: 90 - lat });

/** Tüm noktalar tek <path>: sıfır uzunluklu alt yollar + yuvarlak uç = nokta. Kuşak içi/dışı ayrı. */
const DOTS = (() => {
  let inBelt = '';
  let outBelt = '';
  LAND_MASK.forEach((row, r) => {
    const y = MASK_TOP + r * CELL + CELL / 2;
    const lat = 90 - y;
    for (let c = 0; c < row.length; c++) {
      if (row[c] !== '#') continue;
      const seg = `M${c * CELL + CELL / 2} ${y}h0`;
      if (Math.abs(lat) <= TROPIC + 1) inBelt += seg;
      else outBelt += seg;
    }
  });
  return { inBelt, outBelt };
})();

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
}

const PIN = 'M0 0C0 0 -6 -6.2 -6 -10.6A6 6 0 0 1 6 -10.6C6 -6.2 0 0 0 0Z';

export function RegionMap({ regions, highlight, className = '', compact = false, onSelect }: Props) {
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
      {/* kahve kuşağı bandı */}
      <rect x={0} y={90 - TROPIC} width={360} height={TROPIC * 2} fill={TINT} />
      <g stroke={ACC} strokeOpacity={0.3} strokeWidth={compact ? 1 : 0.5} strokeDasharray={compact ? '3 5' : '1.5 3'}>
        <path d={`M0 ${90 - TROPIC}H360M0 ${90 + TROPIC}H360`} />
      </g>
      {/* kara noktaları */}
      <g fill="none" strokeLinecap="round">
        <path d={DOTS.outBelt} stroke={LAND} strokeWidth={3.1} />
        <path d={DOTS.inBelt} stroke={ACC} strokeOpacity={0.75} strokeWidth={3.1} />
      </g>
      {!compact && (
        <text x={4} y={90 - TROPIC + 8} fontSize={6} fontWeight={500} fill={MUTED} fontFamily="'Inter Variable', system-ui, sans-serif" letterSpacing={1.2}>
          KAHVE KUŞAĞI
        </text>
      )}

      {/* vurgulu bölge: büyük iğne (komşu küçük iğneler üstünde kalsın diye önce çizilir) */}
      {hlGeo && hl && (
        <g {...pinProps(hl)}>
          <g transform={`translate(${hlGeo.x} ${hlGeo.y})`}>
            {interactive && <circle cy={-10} r={14} fill="transparent" />}
            {interactive && <circle className="ring" opacity={0} cy={-11} r={12} fill="none" stroke={LINE} strokeWidth={1} />}
            <ellipse rx={4 * hlGeo.s} ry={1.4 * hlGeo.s} fill={ACC} opacity={0.25} />
            <path d={PIN} transform={`scale(${hlGeo.s})`} fill={ACC} stroke={GROUND} strokeWidth={(1 / hlGeo.s) * (compact ? 1.4 : 1)} strokeLinejoin="round" />
            <circle cy={-10.6 * hlGeo.s} r={2.2 * hlGeo.s} fill={GROUND} />
          </g>
        </g>
      )}

      {/* diğer bölgeler: küçük iğneler */}
      {others.map((r) => {
        const p = project(r.c.lat, r.c.lon);
        return (
          <g key={r.id} transform={`translate(${p.x} ${p.y})`} {...pinProps(r)}>
            {interactive && <circle r={11} fill="transparent" />}
            {interactive && <circle className="ring" opacity={0} r={8} fill="none" stroke={LINE} strokeWidth={1} />}
            <circle r={3.2 * k} fill={GROUND} stroke={ACC} strokeWidth={0.8 * k} />
            <circle r={1.2 * k} fill={ACC} />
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
