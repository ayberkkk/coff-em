import { Fragment, useMemo, type ReactNode } from 'react';
import { FillCup } from '../../components/FillCup';
import type { Entry, TasteVector } from '../../content/types';
import { computeTasteProfile, MIN_TASTED_ENTRIES, summarizeProfile } from '../../engine';
import { ButtonLink } from '../../components/ui';
import { formatOneDecimal, TAG_LABELS } from './format';

/** Tasarımdaki sıra: Gövde, Acılık, Tatlılık, Asidite. */
const AXES: { key: keyof TasteVector; label: string }[] = [
  { key: 'body', label: 'Gövde' },
  { key: 'bitterness', label: 'Acılık' },
  { key: 'sweetness', label: 'Tatlılık' },
  { key: 'acidity', label: 'Asidite' },
];

/** Cümledeki son anahtar sıfatı italik kremaya çevirir ("Gövdeli, <em>düşük asiditeli</em> …"). */
const KEYWORDS = /(düşük asiditeli|parlak asiditeli|canlı asiditeli|canlı, meyvemsi|asiditesi düşük|hafif ve yumuşak|hafif gövdeli|gövdeli|dolgun|dengeli|tatlı|sert)/gi;
function emphasize(sentence: string): ReactNode {
  const m = [...sentence.matchAll(KEYWORDS)].at(-1);
  if (!m) return sentence;
  const i = m.index;
  return (
    <>
      {sentence.slice(0, i)}
      <em>{m[0]}</em>
      {sentence.slice(i + m[0].length)}
    </>
  );
}

export function TasteSection({ entries }: { entries: Entry[] }) {
  const profile = useMemo(() => computeTasteProfile(entries), [entries]);
  const sentences = useMemo(() => (profile ? summarizeProfile(profile) : []), [profile]);

  if (!profile) {
    const tasted = Math.min(MIN_TASTED_ENTRIES, entries.filter((e) => e.taste).length);
    const left = MIN_TASTED_ENTRIES - tasted;
    return (
      <section aria-labelledby="taste-h" className="flex flex-col items-center gap-gutter-lg text-center">
        <div className="flex flex-col items-center gap-2">
          <span className="cap text-muted">Zevk profilin</span>
          <h2 id="taste-h" className="font-display text-[30px] leading-[1.1] text-on-surface text-balance">
            {tasted === 0 ? <>Damağın <em>henüz</em> sır</> : <>Zevkin <em>demleniyor</em></>}
          </h2>
        </div>
        <FillCup
          value={tasted / MIN_TASTED_ENTRIES}
          now={tasted}
          max={MIN_TASTED_ENTRIES}
          label="Zevk profili için tadı işaretli kayıt"
          size={168}
        >
          <span className="font-display text-[44px] leading-none tabular-nums text-on-surface">
            {tasted}<span className="text-muted">/{MIN_TASTED_ENTRIES}</span>
          </span>
          <span className="cap text-muted">tadı işaretli kayıt</span>
        </FillCup>
        <p className="max-w-[32ch] text-[15px] leading-[23px] text-text-2 text-pretty">
          {tasted === 0 ? `${left} kayıt sonra zevkini çıkarmaya başlıyorum.` : `${left} kayıt daha, zevkin çıkıyor.`}{' '}
          Kahve eklerken tat çubuklarını doldurman yeter; gerisini ben hallederim.
        </p>
        <ButtonLink to="/gunluk/yeni" variant="outline" size="sm" className="px-gutter-lg">
          Kahve ekle
        </ButtonLink>
      </section>
    );
  }

  const [lead, ...rest] = sentences;
  const v = profile.vector;
  return (
    <section aria-labelledby="taste-h" className="flex flex-col gap-gutter-md">
      <div className="flex items-baseline justify-between gap-gutter-sm">
        <h2 id="taste-h" className="cap text-muted">Zevk profilin</h2>
        <span className="text-[12px] tabular-nums text-muted">{profile.tastedCount} kayıttan</span>
      </div>
      <p className="serif text-[28px] leading-[1.15] text-on-surface text-pretty">{emphasize(lead)}</p>
      {rest.length > 0 && (
        <p className="text-[14px] leading-[21px] text-text-2 text-pretty">
          {rest.map((s, i) => (
            <Fragment key={s}>{i > 0 && ' '}{s}</Fragment>
          ))}
        </p>
      )}
      <dl className="flex flex-col gap-3 pt-1" aria-label="Tat profili (5 üzerinden)">
        {AXES.map(({ key, label }) => (
          <div key={key} className="grid grid-cols-[72px_1fr_32px] items-center gap-3 text-[13px]">
            <dt className="text-text-2">{label}</dt>
            <dd className="relative h-[2px] rounded-full bg-hairline" aria-hidden="true">
              <span className="absolute left-0 top-[-1px] h-1 rounded-full bg-accent" style={{ width: `${(Math.max(0, Math.min(5, v[key])) / 5) * 100}%` }} />
            </dd>
            <dd className="text-right font-display text-[17px] leading-none tabular-nums text-on-surface">
              <span className="sr-only">{label}: </span>{formatOneDecimal(v[key])}<span className="sr-only"> / 5</span>
            </dd>
          </div>
        ))}
      </dl>
      {profile.topTags.length > 0 && (
        <p className="text-[13px] text-muted">
          En sevdiğin notlar:{' '}
          <span className="text-on-surface">{profile.topTags.map((t) => TAG_LABELS[t]).join(' · ')}</span>
        </p>
      )}
    </section>
  );
}
