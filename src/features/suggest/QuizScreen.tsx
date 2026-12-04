import { useEffect, useRef, useState, type CSSProperties, type ReactNode, type Ref } from 'react';
import { useNavigate, useNavigationType } from 'react-router';
import type { Equipment, MilkPref, Mood, TimePref } from '../../content/types';
import { dayPart } from '../../engine';
import { Icon } from '../../components/Icon';
import { KeyPhoto } from '../../components/Photo';
import { EQUIPMENT_OPTIONS, EQUIPMENT_STORAGE_KEY, MILK_OPTIONS, MOOD_OPTIONS, QUIZ_DRAFT_KEY, TIME_OPTIONS, type QuizOption } from './labels';
import { parseEquipmentList, parseSuggestQuery, serializeSuggestQuery, toggleEquipment } from './query';
import { useEquipment } from '../../hooks/useBeans';
import './quiz.css';

const TOTAL = 4;

/** Tek seçimli sorularda seçim işaretinden sonra ilerleme gecikmesi (ms). */
const STAMP_MS = 260;
const STAMP_MS_REDUCED = 140;

interface Draft {
  step: number;
  mood?: Mood;
  milk?: MilkPref;
  time?: TimePref;
  equipment: Equipment[];
}

function readStorage(store: Storage | undefined, key: string): string | null {
  try {
    return store?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

function writeStorage(store: Storage | undefined, key: string, value: string) {
  try {
    store?.setItem(key, value);
  } catch {
    /* gizli mod / kota: hatırlamasak da olur */
  }
}

const local = () => (typeof window === 'undefined' ? undefined : window.localStorage);
const session = () => (typeof window === 'undefined' ? undefined : window.sessionStorage);

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Sonuçtan geri gelindiyse (POP) son cevapları geri yükle; değilse kayıtlı ekipmanla taze başla. */
function initialDraft(restore: boolean): Draft {
  if (restore) {
    const saved = readStorage(session(), QUIZ_DRAFT_KEY);
    const input = saved ? parseSuggestQuery(new URLSearchParams(saved)) : null;
    if (input) return { step: TOTAL - 1, ...input };
  }
  return { step: 0, equipment: parseEquipmentList(readStorage(local(), EQUIPMENT_STORAGE_KEY)) ?? [] };
}

export function QuizScreen() {
  const navigate = useNavigate();
  const navType = useNavigationType();
  const [draft, setDraft] = useState<Draft>(() => initialDraft(navType === 'POP'));
  // Damga anı: seçilen kart "basılırken" diğer dokunuşları yut, sonra ilerle.
  const [stamping, setStamping] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  // Ben → Ekipmanlarım kayıtlıysa ve bu cihazda henüz seçim yoksa onları hazır getir.
  const owned = useEquipment();
  const ownedApplied = useRef(false);
  useEffect(() => {
    if (ownedApplied.current || !owned) return;
    ownedApplied.current = true;
    if (owned.length && readStorage(local(), EQUIPMENT_STORAGE_KEY) == null) {
      setDraft((d) => (d.equipment.length ? d : { ...d, equipment: [...owned] }));
    }
  }, [owned]);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);
  const evening = dayPart(new Date()) === 'evening';
  const { step } = draft;

  // Soru değişince odağı başlığa taşı (ekran okuyucu yeni soruyu okusun).
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    headingRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [step]);

  /** Cevabı hemen işaretle (damga görünsün), kısa bir an sonra sonraki soruya geç. */
  const answer = (patch: Partial<Draft>) => {
    if (stamping) return;
    setDraft((d) => ({ ...d, ...patch }));
    setStamping(true);
    timer.current = window.setTimeout(
      () => {
        setStamping(false);
        setDraft((d) => ({ ...d, step: Math.min(d.step + 1, TOTAL - 1) }));
      },
      prefersReducedMotion() ? STAMP_MS_REDUCED : STAMP_MS,
    );
  };

  const back = () => {
    window.clearTimeout(timer.current);
    setStamping(false);
    if (step > 0) setDraft((d) => ({ ...d, step: d.step - 1 }));
    else if (window.history.state?.idx > 0) navigate(-1);
    else navigate('/');
  };

  const submit = () => {
    if (!draft.mood || !draft.milk || draft.time == null || draft.equipment.length === 0) return;
    const query = serializeSuggestQuery({ mood: draft.mood, milk: draft.milk, time: draft.time, equipment: draft.equipment });
    writeStorage(local(), EQUIPMENT_STORAGE_KEY, draft.equipment.join(','));
    writeStorage(session(), QUIZ_DRAFT_KEY, query);
    navigate(`/oner/sonuc?${query}`);
  };

  const picked = draft.equipment.length;
  const world = step + 1;

  return (
    <div className="qz-poster" data-world={world}>
      <span className="qz-bignum" aria-hidden="true">{String(world).padStart(2, '0')}</span>

      <header className="qz-head">
        <button type="button" onClick={back} aria-label={step > 0 ? 'Önceki soru' : 'Geri dön'} className="qz-back">
          <Icon name="arrow_back" className="text-2xl" />
        </button>
        <CupProgress step={step} />
      </header>

      <div key={step} className="qz-enter flex flex-1 flex-col">
        {step === 0 && (
          <Question n={1} lines={['Bugün neye', <>ihtiyacın <em>var?</em></>]} headingRef={headingRef}>
            {evening && <p className="qz-note">Akşam oldu; düşük kafeinli öneriler öne çıkacak.</p>}
            <div className="qz-grid">
              {MOOD_OPTIONS.map((o, i) => (
                <Sticker key={o.value} i={i} option={o} selected={draft.mood === o.value} busy={stamping} onPick={() => answer({ mood: o.value })} />
              ))}
            </div>
          </Question>
        )}

        {step === 1 && (
          <Question n={2} big lines={['Sütlü', <>mü <em>olsun?</em></>]} headingRef={headingRef}>
            <div className="qz-zigzag">
              {MILK_OPTIONS.map((o, i) => (
                <Sticker key={o.value} i={i} option={o} selected={draft.milk === o.value} busy={stamping} onPick={() => answer({ milk: o.value })} />
              ))}
            </div>
          </Question>
        )}

        {step === 2 && (
          <Question n={3} lines={['Ne kadar', <>vaktin <em>var?</em></>]} headingRef={headingRef}>
            <div className="qz-zigzag">
              {TIME_OPTIONS.map((o, i) => (
                <Sticker key={String(o.value)} i={i} option={o} selected={draft.time === o.value} busy={stamping} onPick={() => answer({ time: o.value })} />
              ))}
            </div>
          </Question>
        )}

        {step === 3 && (
          <Question n={4} big lines={['Elinde', <>ne <em>var?</em></>]} hint="Birden fazla seçebilirsin. Dışarıdaysan “Hiçbiri”." headingRef={headingRef}>
            <div className="qz-grid qz-grid-eq" role="group" aria-label="Ekipman">
              {EQUIPMENT_OPTIONS.map((o, i) => (
                <Sticker
                  key={o.value}
                  i={i}
                  option={o}
                  selected={draft.equipment.includes(o.value)}
                  onPick={() => setDraft((d) => ({ ...d, equipment: toggleEquipment(d.equipment, o.value) }))}
                />
              ))}
            </div>
          </Question>
        )}
      </div>

      {step === 3 ? (
        <div className="qz-bar">
          <button type="button" onClick={submit} disabled={picked === 0} className="qz-go">
            {picked === 0 ? (
              <span className="w-full text-center">Önce bir şey seç</span>
            ) : (
              <>
                <span>Öner bana</span>
                <span className="flex items-center gap-gutter-sm">
                  <span className="qz-go-count tabular-nums">{draft.equipment.includes('none') ? 'DIŞARIDA' : `${picked} SEÇİLİ`}</span>
                  <Icon name="arrow_forward" className="text-2xl" />
                </span>
              </>
            )}
          </button>
        </div>
      ) : (
        <div className="qz-marquee" aria-hidden="true">
          <span>{MARQUEE}{MARQUEE}</span>
        </div>
      )}
    </div>
  );
}

const MARQUEE = 'taze demlendi ✦ kendi fincanın ✦ bugün ne içsek? ✦ ';
const TILTS = [-2, 1.5, -1, 2, -1.5, 1, 0.5];

function Question({ n, lines, hint, big, headingRef, children }: { n: number; lines: ReactNode[]; hint?: string; big?: boolean; headingRef: Ref<HTMLHeadingElement>; children: ReactNode }) {
  return (
    <section className="flex flex-1 flex-col gap-gutter-md">
      <div className="flex flex-col gap-gutter-sm">
        <span className="qz-kicker tabular-nums">
          Soru {n}/{TOTAL} · Bugün ne içsek?
        </span>
        <h1 ref={headingRef} tabIndex={-1} className={big ? 'qz-title qz-title-big' : 'qz-title'}>
          {lines.map((l, i) => (
            <span key={i} className={i === 1 ? 'qz-line2' : 'qz-line'}>{l}</span>
          ))}
        </h1>
        {hint && <p className="qz-sub">{hint}</p>}
      </div>
      <div className="qz-answers">{children}</div>
    </section>
  );
}

function Sticker<T>({ option, i, selected, busy, onPick }: { option: QuizOption<T>; i: number; selected: boolean; busy?: boolean; onPick: () => void }) {
  return (
    <button type="button" aria-pressed={selected} onClick={busy ? undefined : onPick} aria-disabled={busy || undefined}
      className="qz-option" style={{ '--tilt': `${TILTS[i % TILTS.length]}deg` } as CSSProperties}>
      <KeyPhoto k={option.art} alt="" ratio="1/1" className="qz-art" />
      <span className="qz-text">
        <span className="qz-label">{option.label}</span>
        <span className="qz-hint">{option.hint}</span>
      </span>
      {selected && (
        <span aria-hidden="true" className="qz-check">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
        </span>
      )}
    </button>
  );
}

/** Dolan küçük fincan (%25/50/75/100) + "2/4". */
function CupProgress({ step }: { step: number }) {
  const pct = (step + 1) / TOTAL;
  const fillTop = 26 - 18 * pct; // iç yükseklik 8..26
  return (
    <div className="qz-progress" role="progressbar" aria-label="İlerleme" aria-valuemin={1} aria-valuemax={TOTAL} aria-valuenow={step + 1} aria-valuetext={`Soru ${step + 1} / ${TOTAL}`}>
      <svg viewBox="0 0 40 32" width="40" height="32" aria-hidden="true">
        <defs>
          <clipPath id="qz-cup-in"><path d="M7 8h22l-2.2 15.5a4 4 0 0 1-4 3.5H13.2a4 4 0 0 1-4-3.5z" /></clipPath>
        </defs>
        <rect x="0" y={fillTop} width="40" height="32" clipPath="url(#qz-cup-in)" className="qz-cup-fill" />
        <path d="M7 8h22l-2.2 15.5a4 4 0 0 1-4 3.5H13.2a4 4 0 0 1-4-3.5z" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinejoin="round" />
        <path d="M29 12h2.5a3.5 3.5 0 0 1 0 7H28" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
      </svg>
      <span className="font-mono text-[15px] font-bold tabular-nums">{step + 1}/{TOTAL}</span>
    </div>
  );
}
