import { useId, type ReactNode } from 'react';

/**
 * Coff'em kahve ikon seti.
 *
 * Material Symbols Outlined (400, 24px grid) ile yan yana durmak için çizildi:
 * 24×24 viewBox, 2px iç boşluk (canlı alan 2–22), 1.75 çizgi, yuvarlak uç/birleşim,
 * renk `currentColor`. Duotone katmanı aynı rengin %18 opaklıkta dolgusu — metin rengiyle
 * birlikte yeniden renklenir. Boyut font-size ile (text-2xl vb.), tıpkı <Icon> gibi.
 */

export const COFFEE_ICON_NAMES = [
  // Ekipman
  'cezve',
  'frenchpress',
  'v60',
  'moka',
  'espresso',
  'aeropress',
  'kettle',
  'grinder',
  'takeaway',
  'instant',
  // Ruh hali (quiz)
  'wake',
  'enjoy',
  'light',
  'sweet',
  // Aroma notaları
  'chocolatey',
  'fruity',
  'nutty',
  'floral',
  'caramel',
  'spicy',
  // Tat eksenleri
  'acidity',
  'body',
  'sweetness',
  'bitterness',
  // Marka / çeşitli
  'bean',
  'cup',
  'beans-bag',
  'heart-cup',
  'never',
  'caffeine',
  'timer-drop',
  'map-pin-bean',
] as const;

export type CoffeeIconName = (typeof COFFEE_ICON_NAMES)[number];

type IconDef = {
  /** Duotone dolgu: currentColor @ 0.18 */
  tone?: ReactNode;
  /** Ana çizgi katmanı: stroke currentColor */
  line: ReactNode;
  /** Küçük tam dolu detaylar (nokta, şimşek, kalp) */
  solid?: ReactNode;
};

const r2 = (n: number) => Math.round(n * 100) / 100;

/** Çiçek: n yapraklı, dışa taşan yaylarla kapalı kontur. */
function petalPath(cx: number, cy: number, n: number, r: number, pr: number) {
  const pts = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2 + Math.PI / n;
    return [r2(cx + r * Math.cos(a)), r2(cy + r * Math.sin(a))];
  });
  return `M${pts[0][0]} ${pts[0][1]}` + pts.map((_, i) => {
    const [x, y] = pts[(i + 1) % n];
    return ` A${pr} ${pr} 0 1 1 ${x} ${y}`;
  }).join('') + 'Z';
}

/** Yıldız (anason): n kollu, iç/dış yarıçap. */
function starPath(cx: number, cy: number, n: number, ro: number, ri: number, rot = -90) {
  const pts: string[] = [];
  for (let i = 0; i < n * 2; i++) {
    const a = ((rot + (i * 180) / n) * Math.PI) / 180;
    const r = i % 2 === 0 ? ro : ri;
    pts.push(`${r2(cx + r * Math.cos(a))} ${r2(cy + r * Math.sin(a))}`);
  }
  return `M${pts.join(' L')}Z`;
}

/** Fincan/kupa gövdesi: üst kenar `t`, taban y=20. */
const mugBody = (t: number) => `M4.5 ${t}H16.5V15.5Q16.5 20 12 20H9Q4.5 20 4.5 15.5Z`;
const mugHandle = (t: number) =>
  `M16.5 ${t + 1.5}H17.5Q20 ${t + 1.5} 20 ${t + 4}Q20 ${t + 6.5} 17.5 ${t + 6.5}H16.4`;

/** Çekirdek: dönmüş elips + S dikiş. */
function Bean({ cx, cy, rx, ry, rot, seam = true }: { cx: number; cy: number; rx: number; ry: number; rot: number; seam?: boolean }) {
  const k = ry * 0.62;
  return (
    <g transform={`rotate(${rot} ${cx} ${cy})`}>
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} />
      {seam && <path d={`M${cx} ${r2(cy - ry + 0.6)}C${r2(cx - rx * 0.55)} ${r2(cy - k * 0.5)} ${r2(cx + rx * 0.55)} ${r2(cy + k * 0.5)} ${cx} ${r2(cy + ry - 0.6)}`} />}
    </g>
  );
}

const heart = (cx: number, top: number, s: number) => {
  // s: yarım genişlik
  const b = r2(top + s * 1.75);
  return `M${cx} ${b}C${r2(cx - s * 2.1)} ${r2(top + s * 0.75)} ${r2(cx - s * 1.1)} ${r2(top - s * 0.25)} ${cx} ${r2(top + s * 0.45)}C${r2(cx + s * 1.1)} ${r2(top - s * 0.25)} ${r2(cx + s * 2.1)} ${r2(top + s * 0.75)} ${cx} ${b}Z`;
};

const drop = (cx: number, top: number, r: number) =>
  `M${cx} ${top}C${cx} ${top} ${r2(cx - r)} ${r2(top + r * 1.35)} ${r2(cx - r)} ${r2(top + r * 2)}A${r} ${r} 0 0 0 ${r2(cx + r)} ${r2(top + r * 2)}C${r2(cx + r)} ${r2(top + r * 1.35)} ${cx} ${top} ${cx} ${top}Z`;

// --- Geometri sabitleri ---
const CEZVE = 'M4 6.5H16L15.1 9C15.6 12 17 14.4 17 17.4Q17 20.5 14 20.5H9Q6 20.5 6 17.4C6 14.4 7.4 12 7.9 9Q7.3 7.2 4 6.5Z';
const MOKA = 'M5.2 4.5H15.8L13.9 12L15.8 20.5H6.2L8.1 12L6.9 6Z';
const CUP_FINCAN = 'M5 10H17V12.5C17 16.8 14.6 19 11 19C7.4 19 5 16.8 5 12.5Z';
const PIN = 'M12 21.5C12 21.5 5 15 5 9.5A7 7 0 0 1 19 9.5C19 15 12 21.5 12 21.5Z';
const DROP_BODY = drop(12, 2.8, 7);

const ICONS: Record<CoffeeIconName, IconDef | ((uid: string) => IconDef)> = {
  // ───────── Ekipman ─────────
  cezve: {
    tone: <path d={CEZVE} />,
    line: (
      <>
        <path d={CEZVE} />
        <path d="M16.4 10.6L21 6" />
      </>
    ),
  },
  frenchpress: {
    tone: <path d="M6.5 12.5H15.5V19Q15.5 20.5 14 20.5H8Q6.5 20.5 6.5 19Z" />,
    line: (
      <>
        <path d="M6.5 7V19Q6.5 20.5 8 20.5H14Q15.5 20.5 15.5 19V7" />
        <path d="M5.5 7H16.5M7.5 7V5.5H14.5V7" />
        <path d="M11 5.5V2.75M9.5 2.75H12.5" />
        <path d="M6.5 12.5H15.5" />
        <path d="M15.5 9H17.5Q19 9 19 10.5V15.5Q19 17 17.5 17H15.5" />
      </>
    ),
  },
  v60: {
    tone: <path d="M6.5 16.5H17.5V17.5Q17.5 20.5 14.5 20.5H9.5Q6.5 20.5 6.5 17.5Z" />,
    line: (
      <>
        <path d="M4.5 4.5H19.5L14.5 12.5H9.5Z" />
        <path d="M6.5 12.5H17.5V17.5Q17.5 20.5 14.5 20.5H9.5Q6.5 20.5 6.5 17.5Z" />
        <path d="M18.25 6.5H19.6Q21 6.5 20.6 7.9L20.2 9.3Q19.9 10.5 18.7 10.5H16" />
      </>
    ),
  },
  moka: {
    tone: <path d="M8.1 12H13.9L15.8 20.5H6.2Z" />,
    line: (
      <>
        <path d={MOKA} />
        <path d="M8.1 12H13.9" />
        <path d="M9.4 3H12" />
        <path d="M15.6 5.8H18Q19.2 5.8 19 7L18.3 10.6Q18.1 11.5 17.2 11.5H14.1" />
      </>
    ),
  },
  espresso: {
    tone: <path d="M4 5Q4 3.5 5.5 3.5H18.5Q20 3.5 20 5V8.5H8V18H20V20.5H4Z" />,
    line: (
      <>
        <path d="M4 5Q4 3.5 5.5 3.5H18.5Q20 3.5 20 5V8.5H8V18H20V20.5H4Z" />
        <path d="M11 8.5V10Q11 11 12 11H15Q16 11 16 10V8.5M16 9.75H20.5" />
        <path d="M11.5 13.5H15.5V15.5Q15.5 18 13.5 18Q11.5 18 11.5 15.5Z" />
      </>
    ),
    solid: <circle cx="16.5" cy="6" r="1" />,
  },
  aeropress: {
    tone: <path d="M7.5 12.5H16.5V18Q16.5 19 15.5 19H8.5Q7.5 19 7.5 18Z" />,
    line: (
      <>
        <path d="M5.5 9H18.5" />
        <path d="M7.5 9V18Q7.5 19 8.5 19H15.5Q16.5 19 16.5 18V9" />
        <path d="M9.5 9V3.5M14.5 9V3.5M8 3.5H16" />
        <path d="M8.5 12.5H15.5" />
        <path d="M6.5 19H17.5L16.5 21H7.5Z" />
      </>
    ),
  },
  kettle: {
    tone: <path d="M9 10.5H16Q17 10.5 17.3 11.5L18.5 19Q18.7 20.5 17.2 20.5H7.8Q6.3 20.5 6.5 19L7.7 11.5Q8 10.5 9 10.5Z" />,
    line: (
      <>
        <path d="M9 10.5H16Q17 10.5 17.3 11.5L18.5 19Q18.7 20.5 17.2 20.5H7.8Q6.3 20.5 6.5 19L7.7 11.5Q8 10.5 9 10.5Z" />
        <path d="M10 10.5Q12.5 8 15 10.5M12.5 8.4V7.4" />
        <path d="M17 11.5C20.5 10 22 15 18.4 17.5" />
        <path d="M7 17.2C4.2 16.8 4.2 13 4.2 10.2Q4.2 7.8 2.4 7.2" />
      </>
    ),
  },
  grinder: {
    tone: <rect x="5.5" y="11" width="13" height="9.5" rx="1.5" />,
    line: (
      <>
        <rect x="5.5" y="11" width="13" height="9.5" rx="1.5" />
        <path d="M5.5 15.5H18.5" />
        <path d="M7.5 11L9 8H15L16.5 11" />
        <path d="M12 8V5.5Q15 3.5 18.5 4" />
      </>
    ),
    solid: (
      <>
        <circle cx="12" cy="18" r="1" />
        <circle cx="19" cy="3.8" r="1.4" />
      </>
    ),
  },
  takeaway: {
    tone: <path d="M7.4 12H16.6L16.2 16.5H7.8Z" />,
    line: (
      <>
        <rect x="5.5" y="6.5" width="13" height="2.5" rx="1" />
        <path d="M7 6.5L8 3.5H16L17 6.5" />
        <path d="M7 9L8.3 19.6Q8.45 21 9.6 21H14.4Q15.55 21 15.7 19.6L17 9" />
        <path d="M7.4 12H16.6M7.8 16.5H16.2" />
      </>
    ),
  },
  instant: {
    tone: <rect x="8" y="11" width="8" height="6" rx="1" />,
    line: (
      <>
        <rect x="7" y="3" width="10" height="3.5" rx="1" />
        <path d="M8 7.5H16Q18.5 7.5 18.5 10V18.5Q18.5 20.5 16.5 20.5H7.5Q5.5 20.5 5.5 18.5V10Q5.5 7.5 8 7.5Z" />
        <rect x="8" y="11" width="8" height="6" rx="1" />
      </>
    ),
    solid: <ellipse cx="12" cy="14" rx="1.5" ry="2.1" transform="rotate(35 12 14)" />,
  },

  // ───────── Ruh hali ─────────
  wake: {
    tone: (
      <>
        <path d="M7 11.5A3.5 3.5 0 0 1 14 11.5Z" />
        <path d={mugBody(12.5)} />
      </>
    ),
    line: (
      <>
        <path d={mugBody(12.5)} />
        <path d={mugHandle(12.5)} />
        <path d="M7 11.5A3.5 3.5 0 0 1 14 11.5" />
        <path d="M10.5 3.5V5.5M4.8 6.2L6.2 7.6M16.2 6.2L14.8 7.6M3 11.5H4.5M16.5 11.5H18" />
      </>
    ),
  },
  enjoy: {
    tone: <path d={mugBody(11)} />,
    line: (
      <>
        <path d={mugBody(11)} />
        <path d={mugHandle(11)} />
        <path d={heart(10.5, 4, 2.2)} />
      </>
    ),
  },
  light: {
    tone: <path d="M11.5 11.5C11 7.5 13.5 4 18.5 3.5C19 8 16.5 11.5 11.5 11.5Z" />,
    line: (
      <>
        <path d="M5.5 13H16V14.5Q16 18.5 12 18.5H9.5Q5.5 18.5 5.5 14.5Z" />
        <path d="M16 14H17Q19 14 19 15.5Q19 17 17 17H15.6" />
        <path d="M3.5 20.5H18" />
        <path d="M11.5 11.5C11 7.5 13.5 4 18.5 3.5C19 8 16.5 11.5 11.5 11.5Z" />
        <path d="M10.5 13Q12 10 15.5 7" />
      </>
    ),
  },
  sweet: {
    tone: <rect x="8" y="10.5" width="8" height="10.5" rx="3.5" transform="rotate(45 12 12)" />,
    line: (
      <>
        <g transform="rotate(45 12 12)">
          <rect x="8" y="10.5" width="8" height="10.5" rx="3.5" />
          <path d="M8 14H16M8 17.5H16" />
          <path d="M12 2V10.5" />
        </g>
      </>
    ),
    solid: <path d={drop(5, 18.3, 1.3)} />,
  },

  // ───────── Aroma ─────────
  chocolatey: {
    tone: (
      <>
        <rect x="4.5" y="9.5" width="5" height="5" />
        <rect x="9.5" y="14.5" width="5" height="5" />
        <rect x="14.5" y="9.5" width="5" height="5" />
      </>
    ),
    line: (
      <>
        <path d="M6.5 4.5H15.5A2 2 0 0 0 17.5 6.5A2 2 0 0 0 19.5 8.5V17.5Q19.5 19.5 17.5 19.5H6.5Q4.5 19.5 4.5 17.5V6.5Q4.5 4.5 6.5 4.5Z" />
        <path d="M9.5 4.5V19.5M14.5 4.5V19.5M4.5 9.5H19.5M4.5 14.5H19.5" />
      </>
    ),
  },
  fruity: {
    tone: (
      <>
        <circle cx="7.5" cy="16.5" r="3.5" />
        <circle cx="16" cy="17" r="3.5" />
      </>
    ),
    line: (
      <>
        <circle cx="7.5" cy="16.5" r="3.5" />
        <circle cx="16" cy="17" r="3.5" />
        <path d="M7.5 13Q9 8 13.5 4.5M16 13.5Q15.5 8 13.5 4.5" />
        <path d="M13.5 4.5Q16.5 2.5 19.5 4.5Q16.5 6.8 13.5 4.5Z" />
      </>
    ),
  },
  nutty: {
    tone: <path d="M5.6 16.6Q12 13.8 18.4 16.6C17.2 19.2 14.8 20.5 12 20.5C9.2 20.5 6.8 19.2 5.6 16.6Z" />,
    line: (
      <>
        <path d="M12 3C15.2 5.6 19.5 9.2 19.5 13.5C19.5 17.8 16.2 20.5 12 20.5C7.8 20.5 4.5 17.8 4.5 13.5C4.5 9.2 8.8 5.6 12 3Z" />
        <path d="M5.6 16.6Q12 13.8 18.4 16.6" />
        <path d="M8.4 9.6Q9.4 7.8 10.8 6.8" />
      </>
    ),
  },
  floral: {
    tone: <path d={petalPath(12, 9, 5, 3.4, 2.3)} />,
    line: (
      <>
        <path d={petalPath(12, 9, 5, 3.4, 2.3)} />
        <circle cx="12" cy="9" r="1.6" />
        <path d="M12 14.4V21" />
        <path d="M12 19Q12.5 16 16 15.8Q15.5 18.8 12 19Z" />
      </>
    ),
  },
  caramel: {
    tone: <rect x="7.5" y="8" width="9" height="8" rx="3" transform="rotate(-30 12 12)" />,
    line: (
      <g transform="rotate(-30 12 12)">
        <rect x="7.5" y="8" width="9" height="8" rx="3" />
        <path d="M7.5 12L3.5 9V15Z" />
        <path d="M16.5 12L20.5 9V15Z" />
        <path d="M10.5 8.2L13.5 15.8" />
      </g>
    ),
  },
  spicy: {
    tone: <path d={starPath(16.5, 16, 8, 4.8, 2)} />,
    line: (
      <>
        <g transform="rotate(-45 9 10)">
          <rect x="2" y="8" width="14" height="4" rx="2" />
          <path d="M4 8A2 2 0 0 1 4 12" />
        </g>
        <path d={starPath(16.5, 16, 8, 4.8, 2)} />
      </>
    ),
    solid: <circle cx="16.5" cy="16" r=".9" />,
  },

  // ───────── Tat eksenleri ─────────
  acidity: {
    tone: <circle cx="12" cy="12" r="6.25" />,
    line: (
      <>
        <circle cx="12" cy="12" r="8.75" />
        <circle cx="12" cy="12" r="6.25" />
        <path d="M12 7.5V16.5M8.1 9.75L15.9 14.25M8.1 14.25L15.9 9.75" />
      </>
    ),
  },
  body: {
    tone: <path d="M5.02 15A7 7 0 0 0 18.98 15Z" />,
    line: (
      <>
        <path d={DROP_BODY} />
        <path d="M5.4 15H18.6M7.6 11.5H16.4" />
      </>
    ),
  },
  sweetness: {
    tone: <path d="M12 3.5L19.5 7.5L12 11.5L4.5 7.5Z" />,
    line: (
      <>
        <path d="M12 3.5L19.5 7.5V16.5L12 20.5L4.5 16.5V7.5Z" />
        <path d="M4.5 7.5L12 11.5L19.5 7.5M12 11.5V20.5" />
      </>
    ),
    solid: (
      <>
        <circle cx="7.3" cy="12.5" r=".7" />
        <circle cx="9" cy="15.8" r=".7" />
        <circle cx="15.5" cy="14.5" r=".7" />
      </>
    ),
  },
  bitterness: {
    line: <Bean cx={12} cy={12} rx={6.25} ry={8.75} rot={40} seam={false} />,
    solid: (
      <g transform="rotate(40 12 12)">
        <path
          fillRule="evenodd"
          d="M5.75 12A6.25 8.75 0 1 0 18.25 12A6.25 8.75 0 1 0 5.75 12ZM12 4.2C9.4 8.5 14.9 15 12 19.8C13.8 15 8.4 8.6 12 4.2Z"
        />
      </g>
    ),
  },

  // ───────── Marka ─────────
  bean: {
    tone: <ellipse cx="12" cy="12" rx="6.25" ry="8.75" transform="rotate(40 12 12)" />,
    line: <Bean cx={12} cy={12} rx={6.25} ry={8.75} rot={40} />,
  },
  cup: {
    tone: <path d="M5.3 13.5H16.7C16.2 17.1 14 19 11 19C8 19 5.8 17.1 5.3 13.5Z" />,
    line: (
      <>
        <path d={CUP_FINCAN} />
        <path d="M5.4 13.5H16.6" />
        <path d="M17 11.2H18Q20.5 11.2 20.5 13.3Q20.5 15.4 18 15.4H16.2" />
        <path d="M3.5 21H18.5" />
        <path d="M9 7.5C8 6.2 10 5 9 3M13 7.5C12 6.2 14 5 13 3" />
      </>
    ),
  },
  'beans-bag': {
    tone: <path d="M6.5 7L5.5 19.5Q5.5 21 7 21H17Q18.5 21 18.5 19.5L17.5 7Z" />,
    line: (
      <>
        <path d="M6.5 7L5.5 19.5Q5.5 21 7 21H17Q18.5 21 18.5 19.5L17.5 7" />
        <rect x="5.5" y="3" width="13" height="4" rx="1" />
        <Bean cx={12} cy={14} rx={2.5} ry={3.5} rot={30} />
      </>
    ),
  },
  'heart-cup': {
    tone: <path d={mugBody(9)} />,
    line: (
      <>
        <path d={mugBody(9)} />
        <path d={mugHandle(9)} />
        <path d="M8.5 6.5C7.8 5.5 9.2 4.6 8.5 3.5M12.5 6.5C11.8 5.5 13.2 4.6 12.5 3.5" />
      </>
    ),
    solid: <path d={heart(10.5, 12, 1.9)} />,
  },
  never: (uid) => ({
    line: (
      <>
        <mask id={`${uid}-never`} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
          <rect width="24" height="24" fill="#fff" />
          <path d="M3 3L21 21" stroke="#000" strokeWidth="4.5" />
        </mask>
        <g mask={`url(#${uid}-never)`}>
          <path d={mugBody(9)} />
          <path d={mugHandle(9)} />
          <path d="M8.5 6.5C7.8 5.5 9.2 4.6 8.5 3.5M12.5 6.5C11.8 5.5 13.2 4.6 12.5 3.5" />
        </g>
        <path d="M3 3L21 21" />
      </>
    ),
  }),
  caffeine: {
    tone: <ellipse cx="12" cy="12" rx="6.5" ry="8.75" transform="rotate(20 12 12)" />,
    line: <ellipse cx="12" cy="12" rx="6.5" ry="8.75" transform="rotate(20 12 12)" />,
    solid: <path strokeLinejoin="round" d="M13.6 5.5L9 12.8H12.1L10.6 18.5L15.2 11.2H12.1Z" />,
  },
  'timer-drop': {
    tone: <path d="M8.5 6.5H15.5Q15 9 12 11.5Q9 9 8.5 6.5Z" />,
    line: (
      <>
        <path d="M6 3H18M6 21H18" />
        <path d="M7.5 3V5.5Q7.5 9 12 12Q16.5 9 16.5 5.5V3M7.5 21V18.5Q7.5 15 12 12Q16.5 15 16.5 18.5V21" />
      </>
    ),
    solid: <path d={drop(12, 14.6, 1.6)} />,
  },
  'map-pin-bean': {
    tone: <path d={PIN} />,
    line: (
      <>
        <path d={PIN} />
        <Bean cx={12} cy={9.5} rx={2.5} ry={3.5} rot={35} />
      </>
    ),
  },
};

export function CoffeeIcon({
  name,
  className = '',
  label,
  duotone = true,
}: {
  name: CoffeeIconName;
  className?: string;
  label?: string;
  duotone?: boolean;
}) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const raw = ICONS[name];
  const def = typeof raw === 'function' ? raw(`ci${uid}`) : raw;
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="1em"
      height="1em"
      viewBox="0 0 24 24"
      className={`inline-block shrink-0 ${className}`.trim()}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
      data-icon={name}
    >
      {label && <title>{label}</title>}
      {duotone && def.tone && (
        <g fill="currentColor" fillOpacity={0.18} stroke="none">
          {def.tone}
        </g>
      )}
      <g fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round">
        {def.line}
      </g>
      {def.solid && (
        <g fill="currentColor" stroke="none">
          {def.solid}
        </g>
      )}
    </svg>
  );
}
