import { useEffect, useRef, useState, type ReactNode, type Ref } from 'react';
import { useNavigate, useNavigationType } from 'react-router';
import type { Equipment, MilkPref, Mood, TimePref } from '../../content/types';
import { dayPart } from '../../engine';
import { Icon } from '../../components/Icon';
import { SceneArt } from '../../art/SceneArt';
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

  return (
    <div className="qz-poster">
      <header className="flex flex-col gap-gutter-sm pt-gutter-md pb-gutter-sm">
        <div className="flex items-center justify-between gap-gutter-sm">
          <button type="button" onClick={back} aria-label={step > 0 ? 'Önceki soru' : 'Geri dön'} className="qz-back">
            <Icon name="arrow_back" className="text-2xl" />
          </button>
          <span className="spec-line">Barista soruyor</span>
          <span className="w-11" aria-hidden="true" />
        </div>
        <ProgressLine step={step} />
      </header>

      <div key={step} className="qz-enter flex flex-1 flex-col gap-gutter-lg pt-gutter-sm pb-section">
        {step === 0 && (
          <Question n={1} lines={['Bugün neye ihtiyacın var?']} headingRef={headingRef}>
            {evening && <p className="qz-note">Akşam oldu; düşük kafeinli öneriler öne çıkacak.</p>}
            <div className="qz-tiles">
              {MOOD_OPTIONS.map((o) => (
                <Sticker key={o.value} option={o} selected={draft.mood === o.value} busy={stamping} onPick={() => answer({ mood: o.value })} />
              ))}
            </div>
          </Question>
        )}

        {step === 1 && (
          <Question n={2} lines={['Sütlü mü olsun?']} headingRef={headingRef}>
            <div className="qz-rows">
              {MILK_OPTIONS.map((o) => (
                <Sticker key={o.value} option={o} selected={draft.milk === o.value} busy={stamping} onPick={() => answer({ milk: o.value })} />
              ))}
            </div>
          </Question>
        )}

        {step === 2 && (
          <Question n={3} lines={['Ne kadar vaktin var?']} headingRef={headingRef}>
            <div className="qz-rows">
              {TIME_OPTIONS.map((o) => (
                <Sticker key={String(o.value)} option={o} selected={draft.time === o.value} busy={stamping} onPick={() => answer({ time: o.value })} />
              ))}
            </div>
          </Question>
        )}

        {step === 3 && (
          <Question n={4} lines={['Elinde ne var?']} hint="Birden fazla seçebilirsin. Dışarıdaysan “Hiçbiri”." headingRef={headingRef}>
            <div className="qz-tiles" role="group" aria-label="Ekipman">
              {EQUIPMENT_OPTIONS.map((o) => (
                <Sticker
                  key={o.value}
                  option={o}
                  selected={draft.equipment.includes(o.value)}
                  onPick={() => setDraft((d) => ({ ...d, equipment: toggleEquipment(d.equipment, o.value) }))}
                />
              ))}
            </div>
          </Question>
        )}
      </div>

      {step === 3 && (
        <div className="qz-bar">
          <button type="button" onClick={submit} disabled={picked === 0} className="qz-go">
            {picked === 0 ? (
              <span className="w-full text-center not-italic">Önce bir şey seç</span>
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
      )}
    </div>
  );
}

function Question({ n, lines, hint, headingRef, children }: { n: number; lines: ReactNode[]; hint?: string; headingRef: Ref<HTMLHeadingElement>; children: ReactNode }) {
  return (
    <section className="flex flex-1 flex-col gap-gutter-lg">
      <div className="flex flex-col gap-gutter-sm">
        <span className="kicker tabular-nums">
          Soru {String(n).padStart(2, '0')} / {String(TOTAL).padStart(2, '0')}
        </span>
        <h1 ref={headingRef} tabIndex={-1} className="qz-title">
          {lines}
        </h1>
        {hint && <p className="qz-sub">{hint}</p>}
      </div>
      <div className="qz-answers">{children}</div>
    </section>
  );
}

function Sticker<T>({ option, selected, busy, onPick }: { option: QuizOption<T>; selected: boolean; busy?: boolean; onPick: () => void }) {
  return (
    <button type="button" aria-pressed={selected} onClick={busy ? undefined : onPick} aria-disabled={busy || undefined} className="qz-option">
      <span className="qz-art" aria-hidden="true">
        <SceneArt id={option.art} size={52} />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="qz-label">{option.label}</span>
        <span className="qz-hint">{option.hint}</span>
      </span>
      <span aria-hidden="true" className="qz-check">
        {selected && (
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
        )}
      </span>
    </button>
  );
}

/** İnce ilerleme çizgisi + "01 / 04". */
function ProgressLine({ step }: { step: number }) {
  return (
    <div className="flex items-center gap-gutter-md" role="progressbar" aria-label="İlerleme" aria-valuemin={1} aria-valuemax={TOTAL} aria-valuenow={step + 1} aria-valuetext={`Soru ${step + 1} / ${TOTAL}`}>
      <span className="relative h-px flex-1 bg-outline-variant">
        <span className="absolute inset-y-[-0.5px] left-0 bg-primary transition-[width] duration-surface-enter" style={{ width: `${((step + 1) / TOTAL) * 100}%`, height: 2 }} />
      </span>
      <span className="font-mono text-mono-sm text-primary tabular-nums">
        {String(step + 1).padStart(2, '0')} / {String(TOTAL).padStart(2, '0')}
      </span>
    </div>
  );
}
