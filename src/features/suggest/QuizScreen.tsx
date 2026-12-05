import { useEffect, useRef, useState, type ReactNode, type Ref } from 'react';
import { useNavigate, useNavigationType, useSearchParams } from 'react-router';
import type { Equipment, MilkPref, Mood, TimePref } from '../../content/types';
import { dayPart } from '../../engine';
import { Button, IconButton } from '../../components/ui';
import { KeyPhoto } from '../../components/Photo';
import { EQUIPMENT_OPTIONS, EQUIPMENT_STORAGE_KEY, MILK_OPTIONS, MOOD_OPTIONS, QUIZ_DRAFT_KEY, TIME_OPTIONS, type QuizOption } from './labels';
import { MOODS, parseEquipmentList, parseSuggestQuery, serializeSuggestQuery, toggleEquipment } from './query';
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

const isMood = (v: string | null): v is Mood => MOODS.includes(v as Mood);

/**
 * Sonuçtan geri gelindiyse (POP) son cevapları geri yükle; değilse kayıtlı ekipmanla taze başla.
 * ?mood=wake ile gelindiyse (Bugün → "Ruh haline göre") ilk soru cevaplı, ikinciden başla.
 */
function initialDraft(restore: boolean, mood: string | null): Draft {
  if (restore) {
    const saved = readStorage(session(), QUIZ_DRAFT_KEY);
    const input = saved ? parseSuggestQuery(new URLSearchParams(saved)) : null;
    if (input) return { step: TOTAL - 1, ...input };
  }
  const equipment = parseEquipmentList(readStorage(local(), EQUIPMENT_STORAGE_KEY)) ?? [];
  if (isMood(mood)) return { step: 1, mood, equipment };
  return { step: 0, equipment };
}

export function QuizScreen() {
  const navigate = useNavigate();
  const navType = useNavigationType();
  const [params] = useSearchParams();
  const [draft, setDraft] = useState<Draft>(() => initialDraft(navType === 'POP', params.get('mood')));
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
  /** Akıştan çık: geldiğin yere (yoksa Bugün'e). */
  const close = () => {
    window.clearTimeout(timer.current);
    if (window.history.state?.idx > 0) navigate(-1);
    else navigate('/');
  };

  return (
    <div className="qz-screen">
      <header className="qz-head">
        {step > 0 ? (
          <IconButton icon="arrow_back" label="Önceki soru" variant="outline" onClick={back} />
        ) : (
          <span className="h-11 w-11 shrink-0" aria-hidden="true" />
        )}
        <Progress step={step} />
        <IconButton icon="close" label="Kapat" variant="glass" onClick={close} />
      </header>

      <div key={step} className="qz-enter flex flex-1 flex-col">
        {step === 0 && (
          <Question n={1} topic="Ruh hali" title={<>Bugün neye ihtiyacın <em>var?</em></>} headingRef={headingRef}
            hint={evening ? 'Akşam oldu; düşük kafeinli öneriler öne çıkacak.' : undefined}>
            <div className="qz-grid qz-grid-tall">
              {MOOD_OPTIONS.map((o) => (
                <OptionCard key={o.value} option={o} selected={draft.mood === o.value} busy={stamping} onPick={() => answer({ mood: o.value })} />
              ))}
            </div>
          </Question>
        )}

        {step === 1 && (
          <Question n={2} topic="Süt" title={<>Sütlü mü <em>olsun?</em></>} headingRef={headingRef}>
            <div className="qz-stack">
              {MILK_OPTIONS.map((o) => (
                <OptionCard key={o.value} wide option={o} selected={draft.milk === o.value} busy={stamping} onPick={() => answer({ milk: o.value })} />
              ))}
            </div>
          </Question>
        )}

        {step === 2 && (
          <Question n={3} topic="Vakit" title={<>Ne kadar vaktin <em>var?</em></>} headingRef={headingRef}>
            <div className="qz-stack">
              {TIME_OPTIONS.map((o) => (
                <OptionCard key={String(o.value)} wide option={o} selected={draft.time === o.value} busy={stamping} onPick={() => answer({ time: o.value })} />
              ))}
            </div>
          </Question>
        )}

        {step === 3 && (
          <Question n={4} topic="Ekipman" title={<>Elinde ne <em>var?</em></>} hint="Birden fazla seçebilirsin. Dışarıdaysan “Hiçbiri”." headingRef={headingRef}>
            <div className="qz-grid" role="group" aria-label="Ekipman">
              {EQUIPMENT_OPTIONS.map((o) => (
                <OptionCard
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
          <Button onClick={submit} disabled={picked === 0} arrow={picked > 0} block>
            {picked === 0 ? (
              'Önce bir şey seç'
            ) : (
              <span className="flex items-baseline gap-2">
                Öner bana
                <span className="cap text-on-ivory/60 tabular-nums">{draft.equipment.includes('none') ? 'Dışarıda' : `${picked} seçili`}</span>
              </span>
            )}
          </Button>
        </div>
      )}
    </div>
  );
}

function Question({ n, topic, title, hint, headingRef, children }: { n: number; topic: string; title: ReactNode; hint?: string; headingRef: Ref<HTMLHeadingElement>; children: ReactNode }) {
  return (
    <section className="flex flex-1 flex-col gap-gutter-lg">
      <div className="flex flex-col gap-3">
        <div className="flex items-end gap-[14px]">
          <span aria-hidden="true" className="serif-outline text-[88px] leading-[0.75]">{String(n).padStart(2, '0')}</span>
          <span className="cap pb-1 text-muted tabular-nums">
            <span className="sr-only">Soru {n} / {TOTAL}: </span>
            <span aria-hidden="true">/ {String(TOTAL).padStart(2, '0')} · </span>{topic}
          </span>
        </div>
        <h1 ref={headingRef} tabIndex={-1} className="qz-title">
          {title}
        </h1>
        {hint && <p className="text-[15px] leading-6 text-text-2">{hint}</p>}
      </div>
      <div className="qz-answers">{children}</div>
    </section>
  );
}

export function OptionCard<T>({ option, selected, busy, wide, onPick }: { option: QuizOption<T>; selected: boolean; busy?: boolean; wide?: boolean; onPick: () => void }) {
  return (
    <button type="button" aria-pressed={selected} onClick={busy ? undefined : onPick} aria-disabled={busy || undefined}
      className={wide ? 'qz-option qz-option-wide photo-fade-bottom' : 'qz-option photo-fade-bottom'}>
      <KeyPhoto k={option.art} alt="" ratio="none" className="qz-art" />
      <span className="over-abs qz-text">
        <span className="qz-label">{option.label}</span>
        <span className="qz-hint">{option.hint}</span>
      </span>
      <span aria-hidden="true" className="over-abs qz-check">
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
      </span>
    </button>
  );
}

/** İnce ilerleme parçaları (4 soru). */
function Progress({ step }: { step: number }) {
  return (
    <div className="qz-progress" role="progressbar" aria-label="İlerleme" aria-valuemin={1} aria-valuemax={TOTAL} aria-valuenow={step + 1} aria-valuetext={`Soru ${step + 1} / ${TOTAL}`}>
      {Array.from({ length: TOTAL }, (_, i) => (
        <span key={i} className="qz-seg" data-on={i <= step || undefined} />
      ))}
    </div>
  );
}
