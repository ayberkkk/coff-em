import { useEffect, useMemo, useRef, useState, type ReactNode, type Ref } from 'react';
import { useNavigate, useNavigationType, useSearchParams } from 'react-router';
import type { Equipment, MilkPref, Mood, TimePref } from '../../content/types';
import { dayPart } from '../../engine';
import { IconButton } from '../../components/ui';
import { KeyPhoto } from '../../components/Photo';
import { EQUIPMENT_OPTIONS, EQUIPMENT_STORAGE_KEY, MILK_OPTIONS, MOOD_OPTIONS, QUIZ_DRAFT_KEY, TIME_OPTIONS, type QuizOption } from './labels';
import { MOODS, parseSuggestQuery, serializeSuggestQuery } from './query';
import { COFFEE_OPTIONS, EXTRA_OPTIONS, GEAR_OPTIONS, gearList, pantryFrom, type CoffeeHave, type ExtraHave, type TileOption } from './kitchenQuiz';
import { savePantry, saveEquipment, useEquipment, usePantry, type OwnedEquipment } from '../../hooks/useBeans';
import type { PantryItem } from '../../content/pantry';
import './quiz.css';
import { LineIcon } from '../../components/LineIcon';

/** Seçimden sonra sonraki soruya geçiş gecikmesi (ms): seçim işareti görünsün. */
const STAMP_MS = 280;
const STAMP_MS_REDUCED = 140;

type StepKey = 'gear' | 'coffee' | 'mood' | 'milk' | 'extra' | 'time';
const KITCHEN_STEPS: StepKey[] = ['gear', 'coffee', 'mood', 'milk', 'extra', 'time'];
const SHORT_STEPS: StepKey[] = ['mood', 'milk', 'time'];
const TOPIC: Record<StepKey, string> = { gear: 'Ekipman', coffee: 'Kahve', mood: 'Ruh hali', milk: 'Süt', extra: 'Dolap', time: 'Vakit' };

interface Answers { gear?: Equipment; coffee?: CoffeeHave; extra?: ExtraHave; mood?: Mood; milk?: MilkPref; time?: TimePref }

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

const OWNED: OwnedEquipment[] = ['cezve', 'v60', 'frenchpress', 'moka', 'aeropress', 'espresso'];
const GEAR_PHOTO = new Map(EQUIPMENT_OPTIONS.map((o) => [o.value, o.art]));

/**
 * "Bugün ne içsem?" — her soru tek dokunuş, seçince kendiliğinden geçer.
 * Mutfak (ekipman + evdeki kahve + dolap) henüz bilinmiyorsa onları da sorar ve kaydeder;
 * biliniyorsa yalnızca ruh hali / süt / vakit.
 */
export function QuizScreen() {
  const pantry = usePantry();
  const owned = useEquipment();
  if (pantry === undefined || owned === undefined) return <div className="qz-screen" aria-busy="true" />;
  return <Quiz askKitchen={pantry === null} owned={owned} pantry={pantry ?? []} />;
}

/** Kayıtlı mutfaktan tek seçimli cevaplara (geri dönünce işaretli gelsin). */
function kitchenAnswers(owned: OwnedEquipment[], pantry: PantryItem[]): Answers {
  const coffee = COFFEE_OPTIONS.find((o) => o.value !== 'yok' && pantry.includes(o.value as PantryItem))?.value ?? 'yok';
  const extra = (['dondurma', 'kakao', 'krema', 'tonik'] as const).find((e) => pantry.includes(e)) ?? (pantry.includes('bal') ? 'bal-tarcin' : 'yok');
  return { gear: owned[0] ?? 'none', coffee, extra };
}

function Quiz({ askKitchen, owned, pantry }: { askKitchen: boolean; owned: OwnedEquipment[]; pantry: PantryItem[] }) {
  const pantryCount = pantry.length;
  const navigate = useNavigate();
  const navType = useNavigationType();
  const [params] = useSearchParams();
  // Mutfak biliniyorsa kısa akış; ilk sorudan geri gelince mutfak soruları açılır.
  const [kitchenMode, setKitchenMode] = useState(askKitchen);
  const steps = kitchenMode ? KITCHEN_STEPS : SHORT_STEPS;
  const total = steps.length;

  const [a, setA] = useState<Answers>(() => {
    // Sonuçtan geri gelindiyse son cevaplar seçili görünsün
    if (navType === 'POP') {
      const saved = session()?.getItem(QUIZ_DRAFT_KEY);
      const input = saved ? parseSuggestQuery(new URLSearchParams(saved)) : null;
      if (input) return { mood: input.mood, milk: input.milk, time: input.time };
    }
    const m = params.get('mood');
    return isMood(m) ? { mood: m } : {};
  });
  const [step, setStep] = useState(() => {
    if (navType === 'POP' && a.time != null) return total - 1;
    return a.mood && !askKitchen ? 1 : 0;
  });
  const [stamping, setStamping] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const headingRef = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) { firstRender.current = false; return; }
    headingRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [step]);

  const evening = dayPart(new Date()) === 'evening';
  const key = steps[step];

  const submit = async (ans: Answers) => {
    let equipment: Equipment[];
    if (kitchenMode) {
      const g = ans.gear ?? 'none';
      const list = gearList(g).filter((e): e is OwnedEquipment => OWNED.includes(e as OwnedEquipment));
      await saveEquipment(list);
      await savePantry(pantryFrom(ans.coffee ?? 'yok', ans.extra ?? 'yok'));
      equipment = list.length ? list : ['none'];
    } else {
      equipment = owned.length ? owned : ['none'];
    }
    const query = serializeSuggestQuery({ mood: ans.mood!, milk: ans.milk!, time: ans.time!, equipment });
    writeStorage(local(), EQUIPMENT_STORAGE_KEY, equipment.join(','));
    writeStorage(session(), QUIZ_DRAFT_KEY, query);
    navigate(`/oner/sonuc?${query}`);
  };

  /** Cevabı hemen işaretle, kısa bir an sonra sonraki soruya geç (son soruda sonuca). */
  const answer = (patch: Answers) => {
    if (stamping) return;
    const next = { ...a, ...patch };
    setA(next);
    setStamping(true);
    timer.current = window.setTimeout(() => {
      setStamping(false);
      if (step >= total - 1) void submit(next);
      else setStep(step + 1);
    }, prefersReducedMotion() ? STAMP_MS_REDUCED : STAMP_MS);
  };

  const back = () => {
    window.clearTimeout(timer.current);
    setStamping(false);
    if (step > 0) setStep(step - 1);
    else if (!kitchenMode) openKitchen(KITCHEN_STEPS.indexOf('coffee'));
    else if (window.history.state?.idx > 0) navigate(-1);
    else navigate('/');
  };
  /** Kısa akıştan mutfak sorularına geç (eski cevaplar işaretli). */
  const openKitchen = (at: number) => {
    setA((cur) => ({ ...kitchenAnswers(owned, pantry), ...cur }));
    setKitchenMode(true);
    setStep(at);
  };
  const close = () => {
    window.clearTimeout(timer.current);
    if (window.history.state?.idx > 0) navigate(-1);
    else navigate('/');
  };

  const gearOptions = useMemo<QuizOption<Equipment>[]>(
    () => GEAR_OPTIONS.map((o) => ({ value: o.value, label: o.label, hint: o.hint, art: GEAR_PHOTO.get(o.value) ?? 'equipment:none' })),
    [],
  );

  return (
    <div className="qz-screen">
      <header className="qz-head">
        {step > 0 || !kitchenMode ? (
          <IconButton icon="arrow_back" label={step > 0 ? 'Önceki soru' : 'Mutfağa dön'} variant="outline" onClick={back} />
        ) : (
          <span className="h-11 w-11 shrink-0" aria-hidden="true" />
        )}
        <div className="qz-progress" role="progressbar" aria-label="İlerleme" aria-valuemin={1} aria-valuemax={total} aria-valuenow={step + 1} aria-valuetext={`Soru ${step + 1} / ${total}`}>
          {steps.map((s, i) => <span key={s} className="qz-seg" data-on={i <= step || undefined} />)}
        </div>
        <IconButton icon="close" label="Kapat" variant="glass" onClick={close} />
      </header>

      <div key={key} className="qz-enter flex flex-1 flex-col">
        {key === 'gear' && (
          <Question n={step + 1} total={total} topic={TOPIC.gear} title={<>Kahveyi neyle <em>yaparsın?</em></>} headingRef={headingRef}
            hint="En çok kullandığını seç. Hiçbir şeyin yoksa “Hiçbiri”: kupa ve kaşıkla yapılan bir sürü tarif var.">
            <div className="qz-grid">
              {gearOptions.map((o) => (
                <OptionCard key={o.value} option={o} selected={a.gear === o.value} busy={stamping} onPick={() => answer({ gear: o.value })} />
              ))}
            </div>
          </Question>
        )}

        {key === 'coffee' && (
          <Question n={step + 1} total={total} topic={TOPIC.coffee} title={<>Evde hangi kahve <em>var?</em></>} headingRef={headingRef}
            hint="Paketin üstünde “granül” yazıyorsa hazır kahvedir.">
            <Tiles options={COFFEE_OPTIONS} selected={a.coffee} busy={stamping} onPick={(v) => answer({ coffee: v })} />
          </Question>
        )}

        {key === 'mood' && (
          <Question n={step + 1} total={total} topic={TOPIC.mood} title={<>Bugün neye ihtiyacın <em>var?</em></>} headingRef={headingRef}
            hint={evening ? 'Akşam oldu; düşük kafeinli öneriler öne çıkacak.' : undefined}>
            {!kitchenMode && (
              <button type="button" onClick={() => openKitchen(0)} className="qz-kitchen press">
                <LineIcon name="shopping-basket" className="qz-kitchen__ico" />
                <span>Mutfağın: <b>{owned.length ? `${owned.length} ekipman` : 'ekipmansız'}</b> · {pantryCount} malzeme</span>
                <span className="qz-kitchen__edit">Düzenle</span>
              </button>
            )}
            <div className="qz-grid qz-grid-tall">
              {MOOD_OPTIONS.map((o) => (
                <OptionCard key={o.value} option={o} selected={a.mood === o.value} busy={stamping} onPick={() => answer({ mood: o.value })} />
              ))}
            </div>
          </Question>
        )}

        {key === 'milk' && (
          <Question n={step + 1} total={total} topic={TOPIC.milk} title={<>Sütlü mü <em>olsun?</em></>} headingRef={headingRef}>
            <div className="qz-stack">
              {MILK_OPTIONS.map((o) => (
                <OptionCard key={o.value} wide option={o} selected={a.milk === o.value} busy={stamping} onPick={() => answer({ milk: o.value })} />
              ))}
            </div>
          </Question>
        )}

        {key === 'extra' && (
          <Question n={step + 1} total={total} topic={TOPIC.extra} title={<>Dolapta bunlardan biri <em>var mı?</em></>} headingRef={headingRef}
            hint="Varsa daha eğlenceli şeyler önerebiliriz. Süt, şeker ve buzu zaten var sayıyoruz.">
            <Tiles options={EXTRA_OPTIONS} selected={a.extra} busy={stamping} onPick={(v) => answer({ extra: v })} />
          </Question>
        )}

        {key === 'time' && (
          <Question n={step + 1} total={total} topic={TOPIC.time} title={<>Ne kadar vaktin <em>var?</em></>} headingRef={headingRef}>
            <div className="qz-stack">
              {TIME_OPTIONS.map((o) => (
                <OptionCard key={String(o.value)} wide option={o} selected={a.time === o.value} busy={stamping} onPick={() => answer({ time: o.value })} />
              ))}
            </div>
          </Question>
        )}
      </div>
    </div>
  );
}

function Question({ n, total, topic, title, hint, headingRef, children }: { n: number; total: number; topic: string; title: ReactNode; hint?: string; headingRef: Ref<HTMLHeadingElement>; children: ReactNode }) {
  return (
    <section className="flex flex-1 flex-col gap-gutter-lg">
      <div className="flex flex-col gap-3">
        <div className="flex items-end gap-[14px]">
          <span aria-hidden="true" className="serif-outline text-[88px] leading-[0.75]">{String(n).padStart(2, '0')}</span>
          <span className="cap pb-1 text-muted tabular-nums">
            <span className="sr-only">Soru {n} / {total}: </span>
            <span aria-hidden="true">/ {String(total).padStart(2, '0')} · </span>{topic}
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

/** Emoji kutuları (kahve, dolap): fotoğraf kartlarından farklı, hafif bir soru tipi. */
function Tiles<T extends string>({ options, selected, busy, onPick }: { options: TileOption<T>[]; selected?: T; busy: boolean; onPick: (v: T) => void }) {
  return (
    <div className="qz-tiles">
      {options.map((o, i) => (
        <button key={o.value} type="button" aria-pressed={selected === o.value} aria-disabled={busy || undefined}
          onClick={busy ? undefined : () => onPick(o.value)} className="qz-tile press" style={{ ['--i' as string]: i }}>
          <LineIcon name={o.icon} className="qz-tile__emoji" />
          <span className="qz-tile__label">{o.label}</span>
          <span className="qz-tile__hint">{o.hint}</span>
        </button>
      ))}
    </div>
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
