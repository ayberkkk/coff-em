// Kahve kuşağı haritasının saf geometrisi (React'siz) — uygulama ve web rehberi ortak kullanır.
// Eşdikdörtgen izdüşüm: x = boylam + 180, y = 90 − enlem (1 birim = 1°).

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
export const MASK_TOP = 10; // 80°K
export const TROPIC = 23.5;

/** Bölgelerin yaklaşık merkezleri (enlem, boylam; K ve D pozitif). */
export const REGION_COORDS: Record<string, { lat: number; lon: number }> = {
  etiyopya: { lat: 9, lon: 39 },
  kolombiya: { lat: 4, lon: -74 },
  brezilya: { lat: -14, lon: -51 },
  kenya: { lat: 0, lon: 37 },
  guatemala: { lat: 15, lon: -90 },
  endonezya: { lat: -2, lon: 118 },
  yemen: { lat: 15, lon: 44 },
  tanzanya: { lat: -6, lon: 35 },
  ruanda: { lat: -2, lon: 30 },
  burundi: { lat: -3.4, lon: 30 },
  uganda: { lat: 1.4, lon: 32.4 },
  'kosta-rika': { lat: 9.8, lon: -84 },
  panama: { lat: 8.6, lon: -80.4 },
  honduras: { lat: 14.8, lon: -86.6 },
  'el-salvador': { lat: 13.8, lon: -88.9 },
  nikaragua: { lat: 12.9, lon: -85.2 },
  meksika: { lat: 19, lon: -99 },
  peru: { lat: -9, lon: -75 },
  bolivya: { lat: -16.5, lon: -65 },
  ekvador: { lat: -1.6, lon: -78.4 },
  jamaika: { lat: 18.1, lon: -77.3 },
  hindistan: { lat: 13, lon: 76 },
  vietnam: { lat: 13, lon: 108 },
  'papua-yeni-gine': { lat: -6.3, lon: 145 },
};

/** Bölge → ülke (ISO 3166 sayısal; worldPaths.ts ile eşleşir). */
export const REGION_ISO: Record<string, string> = {
  etiyopya: '231', kenya: '404', kolombiya: '170', brezilya: '076', guatemala: '320', endonezya: '360',
  yemen: '887', tanzanya: '834', ruanda: '646', burundi: '108', uganda: '800', 'kosta-rika': '188',
  panama: '591', honduras: '340', 'el-salvador': '222', nikaragua: '558', meksika: '484', peru: '604',
  bolivya: '068', ekvador: '218', jamaika: '388', hindistan: '356', vietnam: '704', 'papua-yeni-gine': '598',
};

export const project = (lat: number, lon: number) => ({ x: lon + 180, y: 90 - lat });

/** Tüm noktalar tek <path>: sıfır uzunluklu alt yollar + yuvarlak uç = nokta. Kuşak içi/dışı ayrı. */
export const MAP_DOTS = (() => {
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


/** "Senin fincanın": haritada yolculuğun bittiği yer (Türkiye). */
export const HOME = { lat: 39, lon: 35 };

/** Bölgeden eve kavisli rota (SVG path, harita koordinatlarında). */
export function routePath(from: { x: number; y: number }, to: { x: number; y: number }): string {
  const mx = (from.x + to.x) / 2;
  const my = Math.min(from.y, to.y) - Math.max(18, Math.abs(to.x - from.x) * 0.22);
  return `M${from.x.toFixed(1)} ${from.y.toFixed(1)}Q${mx.toFixed(1)} ${my.toFixed(1)} ${to.x.toFixed(1)} ${to.y.toFixed(1)}`;
}
