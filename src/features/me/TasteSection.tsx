import { useMemo } from 'react';
import { SpotArt } from '../../art/SpotArt';
import type { Entry, TasteVector } from '../../content/types';
import { computeTasteProfile, MIN_TASTED_ENTRIES, summarizeProfile } from '../../engine';
import { ButtonLink, Card } from '../../components/ui';
import { formatOneDecimal, TAG_LABELS } from './format';

const C = 60;
const R = 38;

function radarPoints(v: TasteVector, scale = R) {
  const r = (x: number) => (scale * Math.max(0, Math.min(5, x))) / 5;
  return [
    [C, C - r(v.acidity)],
    [C + r(v.body), C],
    [C, C + r(v.sweetness)],
    [C - r(v.bitterness), C],
  ]
    .map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`)
    .join(' ');
}

function Radar({ v }: { v: TasteVector }) {
  const ring = (n: number) => radarPoints({ acidity: n, body: n, sweetness: n, bitterness: n });
  const label = `Tat profili: asidite ${formatOneDecimal(v.acidity)}, gövde ${formatOneDecimal(v.body)}, tatlılık ${formatOneDecimal(
    v.sweetness,
  )}, acılık ${formatOneDecimal(v.bitterness)} (5 üzerinden)`;
  return (
    <svg viewBox="0 0 120 120" className="h-32 w-32 shrink-0" role="img" aria-label={label}>
      <polygon points={ring(5)} className="fill-surface-container-low stroke-outline-variant" strokeWidth="1" />
      {[2, 3, 4].map((n) => (
        <polygon key={n} points={ring(n)} className="fill-none stroke-surface-container-high" strokeWidth="1" />
      ))}
      <line x1={C} y1={C - R} x2={C} y2={C + R} className="stroke-outline-variant" strokeWidth="1" />
      <line x1={C - R} y1={C} x2={C + R} y2={C} className="stroke-outline-variant" strokeWidth="1" />
      <polygon points={radarPoints(v)} className="fill-secondary/35 stroke-secondary" strokeWidth="2" strokeLinejoin="round" />
      <g className="fill-on-surface-variant" fontSize="8.5" aria-hidden="true">
        <text x={C} y="12" textAnchor="middle">Asidite</text>
        <text x="120" y="63" textAnchor="end">Gövde</text>
        <text x={C} y="117" textAnchor="middle">Tatlılık</text>
        <text x="0" y="63" textAnchor="start">Acılık</text>
      </g>
    </svg>
  );
}

export function TasteSection({ entries }: { entries: Entry[] }) {
  const profile = useMemo(() => computeTasteProfile(entries), [entries]);
  const sentences = useMemo(() => (profile ? summarizeProfile(profile) : []), [profile]);

  if (!profile) {
    const tasted = Math.min(MIN_TASTED_ENTRIES, entries.filter((e) => e.taste).length);
    const left = MIN_TASTED_ENTRIES - tasted;
    return (
      <Card as="section" className="flex flex-col gap-gutter-md p-gutter-lg">
        <h2 className="font-display text-[22px] font-normal leading-7 text-primary">Zevk profilin</h2>
        <SpotArt name="taste-waiting" className="art-plate mx-auto w-44 rounded-lg p-gutter-xs " />
        <p className="font-title text-title-md text-pretty text-primary">
          {left} kayıt sonra zevkini çıkarmaya başlıyorum.
        </p>
        <p className="font-body text-body-md text-on-surface-variant">
          Kahve eklerken tat çubuklarını (asidite, gövde, tatlılık, acılık) doldurman yeter; gerisini ben hallederim.
        </p>
        <div className="flex flex-col gap-gutter-xs">
          <div
            className="flex gap-gutter-xs"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={MIN_TASTED_ENTRIES}
            aria-valuenow={tasted}
            aria-label="Tat bilgili kayıtlar"
          >
            {Array.from({ length: MIN_TASTED_ENTRIES }, (_, i) => (
              <span key={i} className={`h-2 flex-1 rounded-full ${i < tasted ? 'bg-secondary' : 'bg-surface-container-high'}`} />
            ))}
          </div>
          <span className="font-mono text-mono-sm tabular-nums text-on-surface-variant">
            {tasted}/{MIN_TASTED_ENTRIES} tadı işaretli kayıt
          </span>
        </div>
        <ButtonLink to="/gunluk/yeni" variant="tonal" block>
          Kahve ekle
        </ButtonLink>
      </Card>
    );
  }

  const [lead, ...rest] = sentences;
  return (
    <Card as="section" className="flex flex-col gap-gutter-md p-gutter-lg">
      <div className="flex items-center justify-between gap-gutter-sm">
        <h2 className="font-display text-[22px] font-normal leading-7 text-primary">Zevk profilin</h2>
        <span className="font-label text-label-sm text-on-surface-variant">{profile.tastedCount} kayıttan</span>
      </div>
      <div className="flex items-center justify-between gap-gutter-md">
        <div className="flex flex-1 flex-col gap-gutter-xs">
          <p className="font-title text-title-md text-pretty text-primary">{lead}</p>
          {rest.map((s) => (
            <p key={s} className="font-body text-body-md text-pretty text-on-surface-variant">
              {s}
            </p>
          ))}
        </div>
        <Radar v={profile.vector} />
      </div>
      {profile.topTags.length > 0 && (
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-sm text-on-surface-variant">En sevdiğin notlar</span>
          <ul className="flex flex-wrap gap-gutter-xs">
            {profile.topTags.map((t) => (
              <li key={t} className="rounded-full bg-surface-container px-gutter-md py-gutter-xs font-label text-label-lg text-primary">
                {TAG_LABELS[t]}
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}
