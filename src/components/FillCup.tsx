// Dolan kupa: büyük, fanzin tarzı ilerleme göstergesi (kalın mürekkep kontur, krem kupa, kahve sıvı).
// value 0..1 → kahve seviyesi; yumuşak yükselme + hafif dalga (prefers-reduced-motion'da kapalı, global kural).
// 0'da boş kupa ve kesik "buraya kadar" çizgisi; 1'de krema, latte-art kalp ve buhar.
import { useId, type ReactNode } from 'react';
import { cx } from './ui';

const INK = 'var(--art-ink, #2a1c14)';
const CREAM = 'var(--art-plate, #f3e9dc)';
const COFFEE = '#6b3d22';
const COFFEE_DEEP = '#4a2814';
const CREMA = '#d9a066';
const MILK = '#f7eedf';
const SHADOW = 'var(--color-crema, #f2b45a)';

// Kupa iç boşluğu (viewBox 0 0 200 200)
const IN_L = 46;
const IN_R = 144;
const IN_TOP = 64;
const IN_BOTTOM = 164;
const FULL_Y = 78; // dolu seviye (ağzın biraz altı)

const BODY = 'M38 56H152V140Q152 176 116 176H74Q38 176 38 140Z';
const INNER = `M${IN_L} ${IN_TOP}H${IN_R}V140Q${IN_R} 168 114 168H76Q${IN_L} 168 ${IN_L} 140Z`;
const HANDLE = 'M152 80Q182 80 182 108Q182 136 152 136';
// Dalga: yarım periyot 22.5, toplam genişlik 200 → -45 kaydırınca kesintisiz döner.
const WAVE = (() => {
  let d = `M0 0`;
  for (let x = 0; x < 200; x += 45) d += ` q11.25 -5 22.5 0 t22.5 0`;
  return `${d} V140 H0 Z`;
})();

export interface FillCupProps {
  /** 0..1 */
  value: number;
  /** px, kare */
  size?: number;
  /** Erişilebilir ad (role="progressbar") */
  label: string;
  /** aria-valuenow/max için adım sayısı (ör. 1/3); verilmezse yüzde. */
  now?: number;
  max?: number;
  /** Kupanın altında gösterilecek metin (ör. "1/3") */
  children?: ReactNode;
  className?: string;
}

export function FillCup({ value, size = 172, label, now, max, children, className }: FillCupProps) {
  const id = useId().replace(/:/g, '');
  const v = Math.max(0, Math.min(1, value));
  const full = v >= 1;
  const level = IN_BOTTOM - (IN_BOTTOM - FULL_Y) * v; // sıvı üst y
  const hasMax = typeof max === 'number';
  return (
    <div
      className={cx('flex flex-col items-center gap-gutter-xs', className)}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={hasMax ? max : 100}
      aria-valuenow={hasMax ? (now ?? Math.round(v * max)) : Math.round(v * 100)}
      aria-valuetext={hasMax ? `${now ?? Math.round(v * max)} / ${max}` : undefined}
    >
      <svg viewBox="0 0 200 200" width={size} height={size} aria-hidden="true" focusable="false" className="fillcup -rotate-3 overflow-visible">
        <defs>
          <clipPath id={`fc-in-${id}`}>
            <path d={INNER} />
          </clipPath>
        </defs>

        {/* buhar (yalnızca doluyken) */}
        {full && (
          <g fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" opacity={0.55}>
            <path className="fillcup-steam" d="M78 42q-8 -10 0 -20t0 -20" />
            <path className="fillcup-steam fillcup-steam-2" d="M98 40q-8 -10 0 -20t0 -20" />
            <path className="fillcup-steam fillcup-steam-3" d="M118 42q-8 -10 0 -20t0 -20" />
          </g>
        )}

        {/* sert gölge */}
        <g transform="translate(7 7)" fill={SHADOW}>
          <path d={BODY} />
          <path d={HANDLE} fill="none" stroke={SHADOW} strokeWidth={14} strokeLinecap="round" />
        </g>

        {/* koyu zeminde okunsun diye krem "sticker" kenarı */}
        <path d={HANDLE} fill="none" stroke={CREAM} strokeWidth={24} strokeLinecap="round" />
        <path d={BODY} fill={CREAM} stroke={CREAM} strokeWidth={13} strokeLinejoin="round" />

        {/* kulp */}
        <path d={HANDLE} fill="none" stroke={INK} strokeWidth={16} strokeLinecap="round" />
        <path d={HANDLE} fill="none" stroke={CREAM} strokeWidth={7} strokeLinecap="round" />

        {/* gövde */}
        <path d={BODY} fill={CREAM} stroke={INK} strokeWidth={5} strokeLinejoin="round" />
        <path d={INNER} fill="#e6d8c6" />

        {/* sıvı */}
        <g clipPath={`url(#fc-in-${id})`}>
          <g className="fillcup-liquid" style={{ transform: `translateY(${level}px)` }}>
            {v > 0 && (
              <>
                <g className="fillcup-wave" opacity={0.55}>
                  <path d={WAVE} transform={`translate(${IN_L - 45} 2)`} fill={COFFEE_DEEP} />
                </g>
                <g className="fillcup-wave fillcup-wave-2">
                  <path d={WAVE} transform={`translate(${IN_L - 45} 0)`} fill={full ? CREMA : COFFEE} />
                </g>
                {full && <rect x={IN_L} y={10} width={IN_R - IN_L} height={140} fill={COFFEE} />}
              </>
            )}
          </g>
        </g>

        {/* latte-art kalp (dolu) */}
        {full && (
          <path
            d="M95 86q-12 -10 -20 -3q-7 7 3 15l17 13l17 -13q10 -8 3 -15q-8 -7 -20 3Z"
            fill={MILK}
            stroke={COFFEE}
            strokeWidth={1.5}
            className="fillcup-heart"
          />
        )}

        {/* boşken: hedef çizgisi */}
        {v === 0 && (
          <line x1={IN_L + 6} x2={IN_R - 6} y1={FULL_Y} y2={FULL_Y} stroke={INK} strokeOpacity={0.35} strokeWidth={3} strokeDasharray="7 7" strokeLinecap="round" />
        )}

        {/* ağız kenarı */}
        <path d={`M38 56H152`} stroke={INK} strokeWidth={5} strokeLinecap="round" />
        {/* parlama */}
        <path d="M54 82V128" stroke="#fff" strokeOpacity={0.55} strokeWidth={6} strokeLinecap="round" />
      </svg>
      {children}
    </div>
  );
}
