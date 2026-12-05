// Dolan fincan: sakin, ince çizgili ilerleme göstergesi (1.5px ivory kontur, krema köpüklü kahve).
// value 0..1 → kahve seviyesi; yumuşak yükselme + hafif dalga (prefers-reduced-motion'da kapalı, global kural).
// 0'da boş fincan ve kesik "buraya kadar" çizgisi; 1'de ince buhar çizgileri.
import { useId, type ReactNode } from 'react';
import { cx } from './ui';

const LINE = 'var(--color-ivory, #f5efe6)';
const MUTED = 'var(--color-muted, #9c8f82)';
const CREMA = 'var(--color-accent, #d4ae86)';
const COFFEE = '#4a2c1a';
const COFFEE_DEEP = '#2e1b10';

// Fincan iç boşluğu (viewBox 0 0 200 200)
const IN_L = 46;
const IN_R = 148;
const IN_BOTTOM = 160;
const FULL_Y = 74; // dolu seviye (ağzın biraz altı)

const BODY = 'M46 62H148V112C148 140 128 160 100 160H94C66 160 46 140 46 112Z';
const HANDLE = 'M148 80C170 80 176 90 176 102C176 116 166 124 147 126';
const SAUCER = 'M28 174H166';
// Dalga: yarım periyot 22.5, toplam genişlik 200 → -45 kaydırınca kesintisiz döner (global .fillcup-wave).
const WAVE = (() => {
  let d = `M0 0`;
  for (let x = 0; x < 200; x += 45) d += ` q11.25 -3.5 22.5 0 t22.5 0`;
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
  /** Fincanın altında gösterilecek metin (ör. "1/3") */
  children?: ReactNode;
  className?: string;
}

export function FillCup({ value, size = 172, label, now, max, children, className }: FillCupProps) {
  const id = useId().replace(/:/g, '');
  const v = Math.max(0, Math.min(1, value));
  const full = v >= 1;
  const level = IN_BOTTOM - (IN_BOTTOM - FULL_Y) * v; // sıvı üst y
  const hasMax = typeof max === 'number';
  const stroke = { stroke: LINE, strokeWidth: 1.5, vectorEffect: 'non-scaling-stroke' as const, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <div
      className={cx('flex flex-col items-center gap-gutter-sm', className)}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={hasMax ? max : 100}
      aria-valuenow={hasMax ? (now ?? Math.round(v * max)) : Math.round(v * 100)}
      aria-valuetext={hasMax ? `${now ?? Math.round(v * max)} / ${max}` : undefined}
    >
      <svg viewBox="0 0 200 200" width={size} height={size} aria-hidden="true" focusable="false" className="fillcup overflow-visible">
        <defs>
          <clipPath id={`fc-in-${id}`}>
            <path d={BODY} />
          </clipPath>
        </defs>

        {/* buhar (yalnızca doluyken) */}
        {full && (
          <g {...stroke} opacity={0.45}>
            <path className="fillcup-steam" d="M82 50c-6 -7 6 -12 0 -19s6 -12 0 -19" />
            <path className="fillcup-steam fillcup-steam-2" d="M97 48c-6 -7 6 -12 0 -19s6 -12 0 -19" />
            <path className="fillcup-steam fillcup-steam-3" d="M112 50c-6 -7 6 -12 0 -19s6 -12 0 -19" />
          </g>
        )}

        {/* sıvı: koyu kahve + üstte ince krema şeridi */}
        <g clipPath={`url(#fc-in-${id})`}>
          <g className="fillcup-liquid" style={{ transform: `translateY(${level}px)` }}>
            {v > 0 && (
              <>
                <g className="fillcup-wave fillcup-wave-2" opacity={0.7}>
                  <path d={WAVE} transform={`translate(${IN_L - 67.5} -2)`} fill={COFFEE_DEEP} />
                </g>
                <g className="fillcup-wave">
                  <path d={WAVE} transform={`translate(${IN_L - 45} 0)`} fill={CREMA} />
                  <path d={WAVE} transform={`translate(${IN_L - 45} 5)`} fill={COFFEE} />
                </g>
              </>
            )}
          </g>
        </g>

        {/* boşken: hedef çizgisi */}
        {v === 0 && (
          <line x1={IN_L + 10} x2={IN_R - 10} y1={FULL_Y} y2={FULL_Y} stroke={MUTED} strokeOpacity={0.7} strokeWidth={1} vectorEffect="non-scaling-stroke" strokeDasharray="3 5" strokeLinecap="round" />
        )}

        {/* çizgi fincan: gövde, kulp, tabak */}
        <path d={BODY} {...stroke} />
        <path d={HANDLE} {...stroke} />
        <path d={SAUCER} {...stroke} opacity={0.55} />
        {/* ince parlama */}
        <path d="M58 82V112" {...stroke} opacity={0.22} />
      </svg>
      {children}
    </div>
  );
}
