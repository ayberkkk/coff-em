import type { KeyboardEvent } from 'react';
import type { FlavorTag } from '../../content/types';
import { CoffeeIcon } from '../../art/CoffeeIcons';
import { FLAVOR_ICON } from '../../art/semantic';
import {
  FLAVOR_FAMILIES,
  annularSector,
  centerLabel,
  isBottom,
  polar,
  slices,
  subdivide,
  textArc,
  toggleTag,
} from './flavorWheelGeometry';

/**
 * Tat çarkı — SCA tadım çarkından esinlenen, dokunulabilir SVG halka.
 * İç halka: 6 aroma ailesi (seçilebilir). Dış ince halka: dekoratif alt notalar.
 */

const VB = 320;
const C = VB / 2;
const R_HOLE = 52;
const R_IN = 55;
const R_OUT = 122;
const R_NOTE_IN = 126;
const R_NOTE_OUT = 156;
const INK = 'var(--art-ink, #2A1C14)'; // çark bir "çıkartma": temadan bağımsız mürekkep
const PAPER = 'var(--art-paper, #FFFFFF)';
const FOCUS = 'var(--color-secondary, #B8461F)';

const SLICES = slices(FLAVOR_FAMILIES.length, 1.6);

const CSS = `
.fw-seg{cursor:pointer;outline:none;-webkit-tap-highlight-color:transparent}
.fw-seg .fw-fill{transition:fill .18s ease,stroke-width .18s ease}
.fw-seg .fw-focus{transition:opacity .12s ease}
.fw-seg:focus-visible .fw-focus{opacity:1}
.fw-seg:active .fw-fill{filter:brightness(.96)}
@media (hover:hover){.fw-seg:hover .fw-fill{filter:brightness(.97)}}
`;

export interface FlavorWheelProps {
  value: FlavorTag[];
  onChange: (next: FlavorTag[]) => void;
  /** Azami genişlik (px); genişlik %100'dür. Varsayılan 320. */
  size?: number;
  className?: string;
}

export function FlavorWheel({ value, onChange, size = 320, className }: FlavorWheelProps) {
  const selected = new Set(value);
  const toggle = (tag: FlavorTag) => onChange(toggleTag(value, tag));
  const onKey = (tag: FlavorTag) => (e: KeyboardEvent) => {
    if (e.key === ' ' || e.key === 'Enter') {
      e.preventDefault();
      toggle(tag);
    }
  };
  const count = value.length;

  return (
    <svg
      viewBox={`0 0 ${VB} ${VB}`}
      role="group"
      aria-label={`Tat çarkı: aroma notalarını seç (${count > 0 ? `${count} seçili` : 'seçim yok'})`}
      className={className}
      style={{ width: '100%', maxWidth: size, height: 'auto', display: 'block', marginInline: 'auto', overflow: 'visible' }}
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <style>{CSS}</style>

      {/* Dış halka: alt notalar (yalnızca süs) */}
      <g aria-hidden="true">
        {FLAVOR_FAMILIES.map((fam, i) => {
          const s = SLICES[i];
          const on = selected.has(fam.id);
          return subdivide(s.a0, s.a1, fam.notes.length, 1).map((sub, j) => {
            const id = `fw-n-${fam.id}-${j}`;
            return (
              <g key={id}>
                <path
                  d={annularSector(C, C, R_NOTE_IN, R_NOTE_OUT, sub.a0, sub.a1)}
                  fill={on ? fam.hue : fam.tint}
                  fillOpacity={on ? 0.85 : 0.7}
                  stroke={INK}
                  strokeOpacity={on ? 0.9 : 0.25}
                  strokeWidth={on ? 1.6 : 1}
                  style={{ transition: 'fill .18s ease' }}
                />
                <path id={id} d={textArc(C, C, (R_NOTE_IN + R_NOTE_OUT) / 2 - 3.2, sub.a0, sub.a1)} fill="none" />
                <text
                  fontSize="9.5"
                  fontWeight={on ? 700 : 500}
                  fill={on ? fam.onHue : INK}
                  fillOpacity={on ? 1 : 0.72}
                  style={{ fontFamily: 'var(--font-label, system-ui, sans-serif)' }}
                >
                  <textPath href={`#${id}`} startOffset="50%" textAnchor="middle">
                    {fam.notes[j]}
                  </textPath>
                </text>
              </g>
            );
          });
        })}
      </g>

      {/* İç halka: seçilebilir aileler */}
      {FLAVOR_FAMILIES.map((fam, i) => {
        const s = SLICES[i];
        const on = selected.has(fam.id);
        const d = annularSector(C, C, R_IN, R_OUT, s.a0, s.a1);
        // İkon ve etiket dikey yığın, dilimin ortasında; ikon her zaman dış kenara yakın.
        const [mx, my] = polar(C, C, 90, s.mid);
        const flip = isBottom(s.mid);
        const ix = mx;
        const iy = flip ? my + 12 : my - 11;
        const lx = mx;
        const ly = flip ? my - 11 : my + 13;
        return (
          <g
            key={fam.id}
            className="fw-seg"
            role="checkbox"
            aria-checked={on}
            aria-label={fam.label}
            tabIndex={0}
            onClick={() => toggle(fam.id)}
            onKeyDown={onKey(fam.id)}
          >
            <path d={d} className="fw-focus" opacity={0} fill="none" stroke={FOCUS} strokeWidth={9} strokeOpacity={0.45} />
            <path
              d={d}
              className="fw-fill"
              fill={on ? fam.hue : fam.tint}
              stroke={INK}
              strokeWidth={on ? 2.75 : 1.25}
              strokeOpacity={on ? 1 : 0.35}
            />
            <g transform={`translate(${ix - 12} ${iy - 12})`} style={{ fontSize: 24, color: on ? fam.onHue : fam.hue }}>
              <CoffeeIcon name={FLAVOR_ICON[fam.id]} duotone={!on} />
            </g>
            <text
              x={lx}
              y={ly}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize="11.5"
              fontWeight={700}
              fill={on ? fam.onHue : INK}
              style={{ fontFamily: 'var(--font-label, system-ui, sans-serif)', pointerEvents: 'none' }}
            >
              {fam.label}
            </text>
            {on && (
              <g transform={`translate(${polar(C, C, 114, s.a1 - 6.5).join(' ')})`} aria-hidden="true">
                <circle r="6" fill={PAPER} stroke={INK} strokeWidth="1.6" />
                <path d="M-2.6 0.2L-0.8 2L2.8-1.8" fill="none" stroke={INK} strokeWidth="1.8" />
              </g>
            )}
          </g>
        );
      })}

      {/* Merkez */}
      <g aria-hidden="true">
        <circle cx={C} cy={C} r={R_HOLE} fill={PAPER} stroke={INK} strokeWidth={2.25} />
        {count > 0 ? (
          <>
            <text x={C} y={C - 4} textAnchor="middle" fontSize="30" fontWeight={700} fill={INK}
              style={{ fontFamily: 'var(--font-display, Georgia, serif)', fontVariantNumeric: 'tabular-nums' }}>
              {count}
            </text>
            <text x={C} y={C + 17} textAnchor="middle" fontSize="11" fontWeight={600} fill={INK} fillOpacity={0.7}
              style={{ fontFamily: 'var(--font-label, system-ui, sans-serif)' }}>
              nota
            </text>
          </>
        ) : (
          <>
            <text x={C} y={C + 4} textAnchor="middle" fontSize="12" fontWeight={700} fill={INK} fillOpacity={0.75}
              style={{ fontFamily: 'var(--font-label, system-ui, sans-serif)' }}>
              {centerLabel(0)}
            </text>
          </>
        )}
      </g>
    </svg>
  );
}
