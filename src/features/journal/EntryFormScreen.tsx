// "Kahve ekle" — adım adım sihirbaz: yeni kayıt (/gunluk/yeni) ve düzenleme (/gunluk/:id/duzenle).
// Adım URL'de (?adim=N): tarayıcı geri tuşu önceki adıma döner. Saf mantık: form.ts + wizard.ts.
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useBlocker, useLocation, useNavigate, useParams, useSearchParams } from 'react-router';
import { Button, ButtonLink, Chip, IconButton, PipScale, ScreenHeader, StarInput, Stars, cx } from '../../components/ui';
import { Icon } from '../../components/Icon';
import { KeyPhoto, Photo, drinkPhoto, photoForKey } from '../../components/Photo';
import { getDrink, getRecipe, regions } from '../../content';
import type { Entry } from '../../content/types';
import { addEntry, updateEntry } from '../../db/entries';
import { useEntries, useEntry } from '../../hooks/useEntries';
import { compressPhoto, savePhoto } from '../../lib/journal-photo';
import { MIN_TASTED_ENTRIES } from '../../engine';
import { formFromEntry, formFromQuery, toEntry, toggleFavorite, toggleNeverAgain, type EntryForm } from './form';
import {
  SUMMARY_STEP, TOTAL_STEPS, STEPS, caffeineLabel, chooseBean, chooseDrink, cupPreview, enableTaste, enterTasteStep,
  filterDrinks, initialTasteMode, nextStep, prevStep, setTasteAxis, skipTaste, stepBlocker, stepDef, stepFromQuery,
  stepOfField, type Blocker, type StepId, type TasteMode,
} from './wizard';
import { FLAVOR_TAGS, TASTE_AXES, flavorLabel, regionName, tasteWord } from './labels';
import { FieldError, TasteBars, inputCls } from './parts';
import { usePhotoUrl } from './usePhotoUrl';
import { MyBeanPicker } from '../beans/MyBeanPicker';
import { FlavorWheel } from './FlavorWheel';
import { toggleTag } from './flavorWheelGeometry';
import './wizard.css';

/** Kayıttan sonra detay ekranına giden "kupa doldu" bilgisi (EntryDetailScreen gösterir). */
export interface CupCelebration {
  before: number;
  after: number;
  max: number;
}

export function NewEntryScreen() {
  const [params] = useSearchParams();
  const recipe = params.get('recipe');
  const drink = params.get('drink');
  const initial = useMemo(() => formFromQuery({ recipe, drink }), [recipe, drink]);
  // Anahtar adımı içermez: adım değişince form durumu korunur.
  return <EntryWizard key={`${recipe ?? ''}|${drink ?? ''}`} initial={initial} />;
}

export function EditEntryScreen() {
  const { entryId } = useParams();
  const entry = useEntry(entryId);
  if (entry === undefined) return <ScreenHeader title="Düzenle" />;
  if (entry === null) return <EntryNotFound />;
  return <EntryWizard key={entry.id} initial={formFromEntry(entry)} editing={entry} />;
}

export function EntryNotFound() {
  return (
    <>
      <ScreenHeader back="/gunluk" />
      <section className="flex flex-1 flex-col items-center justify-center gap-gutter-md pb-section text-center">
        <KeyPhoto k="spot:not-found" alt="" ratio="4/5" className="w-44 rounded-[24px] border border-hairline" />
        <span className="cap mt-gutter-sm text-accent">Günlük</span>
        <h1 className="font-display text-[36px] leading-none text-on-surface">Bu kayıt <em>bulunamadı</em></h1>
        <p className="max-w-[30ch] text-[14px] leading-[1.55] text-muted">Silinmiş ya da hiç olmamış olabilir. Günlüğüne dönüp bakalım mı?</p>
        <ButtonLink to="/gunluk">Günlüğe dön</ButtonLink>
      </section>
    </>
  );
}

type NewPhoto = { blob: Blob; url: string };

const historyIdx = (): number => {
  const s = typeof window === 'undefined' ? undefined : (window.history.state as { idx?: number } | null);
  return typeof s?.idx === 'number' ? s.idx : 0;
};

function EntryWizard({ initial, editing }: { initial: EntryForm; editing?: Entry }) {
  const nav = useNavigate();
  const location = useLocation();
  const [params, setParams] = useSearchParams();
  const uid = useId();
  const [initialForm] = useState(initial);
  const [f, setF] = useState<EntryForm>(initial);
  const [tasteMode, setTasteMode] = useState<TasteMode>(() => initialTasteMode(initial, !!editing));
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string>();
  const [newPhoto, setNewPhoto] = useState<NewPhoto>();
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState<string>();
  const [reason, setReason] = useState<Blocker | null>(null);
  const existingUrl = usePhotoUrl(newPhoto ? undefined : f.photoId);
  const photoUrl = newPhoto?.url ?? existingUrl;
  const entries = useEntries();
  const tastedBefore = entries?.filter((e) => e.taste).length;

  const startIdx = useRef(historyIdx());
  // Düzenlemeye kayıt detayından gelindiyse kaydedince geri dönülür (geçmişte çift detay kalmasın).
  const fromDetail = useRef(!!(location.state as { fromDetail?: boolean } | null)?.fromDetail);
  const leaving = useRef(false);
  const pending = useRef<{ to: string; state?: unknown } | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);

  const fallback: StepId = editing ? SUMMARY_STEP : 1;
  const step = stepFromQuery(params.get('adim'), f, fallback);
  const def = stepDef(step);

  // Geçiş yönü (render sırasında önceki adımla kıyas)
  const [shown, setShown] = useState<{ step: StepId; dir: 'fwd' | 'back' }>({ step, dir: 'fwd' });
  if (shown.step !== step) setShown({ step, dir: step > shown.step ? 'fwd' : 'back' });
  // Özetten "Düzenle" ile gelindiyse (geçmiş durumu): birincil düğme özete döner.
  const returnToSummary = step !== SUMMARY_STEP && !!(location.state as { fromSummary?: boolean } | null)?.fromSummary;

  const dirty = JSON.stringify(f) !== JSON.stringify(initialForm) || !!newPhoto;

  // Kaydetmeden çıkış (× ya da tarayıcı geri ile sihirbazın dışına) → onay
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) => dirty && !leaving.current && currentLocation.pathname !== nextLocation.pathname,
  );

  // Yeni fotoğrafın önizleme URL'sini bırak
  useEffect(() => () => { if (newPhoto) URL.revokeObjectURL(newPhoto.url); }, [newPhoto]);

  // URL'deki adımı normalize et (eksik/bozuk/ileri atlanmış → geçerli adım)
  useEffect(() => {
    if (pending.current) {
      const p = pending.current;
      pending.current = null;
      nav(p.to, { replace: true, state: p.state });
      return;
    }
    if (params.get('adim') !== String(step)) {
      setParams((prev) => { const n = new URLSearchParams(prev); n.set('adim', String(step)); return n; }, { replace: true });
    }
  }, [location.key, params, step, nav, setParams]);

  // Tat adımı ilk açıldığında içeceğin profiliyle doldur (boyamadan önce: titreme yok)
  useLayoutEffect(() => {
    if (step === 3 && tasteMode === 'unset') {
      const r = enterTasteStep(f, tasteMode);
      setF(r.form);
      setTasteMode(r.mode);
    }
  }, [step, tasteMode, f]);

  // Adım değişince: başlığa odak, en üste kaydır, uyarıyı temizle
  const firstRender = useRef(true);
  useEffect(() => {
    setReason(null);
    if (firstRender.current) { firstRender.current = false; return; }
    headingRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }, [step]);

  const update = (next: EntryForm) => {
    setF(next);
    if (reason && !stepBlocker(step, next)) setReason(null);
  };
  const set = <K extends keyof EntryForm>(k: K, v: EntryForm[K]) => update({ ...f, [k]: v });
  const applyTaste = (r: { form: EntryForm; mode: TasteMode }) => { update(r.form); setTasteMode(r.mode); };

  function goTo(s: StepId, replace = false, fromSummary = false) {
    setParams((prev) => { const n = new URLSearchParams(prev); n.set('adim', String(s)); return n; },
      { replace, state: fromSummary ? { fromSummary: true } : null });
  }

  function focusField(b: Blocker) {
    const el = document.getElementById(`${uid}-${b.field}`);
    const target = b.field === 'rating' ? el?.querySelector<HTMLElement>('[role="radio"]') : el;
    target?.focus({ preventScroll: true });
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  function goNext() {
    const b = stepBlocker(step, f);
    if (b) {
      setReason(b);
      if (step === SUMMARY_STEP) goTo(stepOfField(b.field), true);
      else focusField(b);
      return;
    }
    if (step === SUMMARY_STEP) { void onSave(); return; }
    if (returnToSummary) { goTo(SUMMARY_STEP, true); return; }
    goTo(nextStep(step));
  }

  function exit() {
    const back = startIdx.current - 1 - historyIdx();
    if (startIdx.current > 0) nav(back);
    else nav(editing ? `/gunluk/${editing.id}` : '/gunluk', { replace: true });
  }

  function goBack() {
    if (returnToSummary) { goTo(SUMMARY_STEP, true); return; }
    if (step === 1) { exit(); return; }
    if (historyIdx() > startIdx.current) nav(-1);
    else goTo(prevStep(step), true);
  }

  function jump(s: StepId) {
    goTo(s, true, true);
  }

  async function onPickPhoto(input: HTMLInputElement) {
    const file = input.files?.[0];
    if (!file) return;
    setPhotoError(undefined);
    setPhotoBusy(true);
    try {
      const blob = await compressPhoto(file);
      setNewPhoto({ blob, url: URL.createObjectURL(blob) });
    } catch {
      setPhotoError('Bu fotoğrafı açamadım. Başka bir tane dener misin?');
    } finally {
      setPhotoBusy(false);
      input.value = '';
    }
  }

  function removePhoto() {
    setNewPhoto(undefined);
    set('photoId', undefined);
  }

  async function onSave() {
    setSaving(true);
    setSaveError(undefined);
    try {
      let photoId = f.photoId;
      if (newPhoto) photoId = await savePhoto(newPhoto.blob);
      const data = toEntry({ ...f, photoId });
      let id: string;
      if (editing) {
        await updateEntry(editing.id, data);
        id = editing.id;
      } else {
        id = (await addEntry(data)).id;
      }
      let state: { cup: CupCelebration } | undefined;
      if (!editing && f.tasteOn && tastedBefore != null && tastedBefore < MIN_TASTED_ENTRIES) {
        const c = cupPreview(tastedBefore, true, MIN_TASTED_ENTRIES);
        state = { cup: { before: c.before, after: c.after, max: MIN_TASTED_ENTRIES } };
      }
      leaving.current = true;
      // Sihirbaz adımlarını geçmişten düşür: detaydan geri basınca adımlara değil, geldiğin yere dönülsün.
      const pushed = historyIdx() - startIdx.current;
      if (editing && fromDetail.current && startIdx.current > 0) {
        nav(-(pushed + 1));
      } else if (pushed > 0) {
        pending.current = { to: `/gunluk/${id}`, state };
        nav(-pushed);
      } else {
        nav(`/gunluk/${id}`, { replace: true, state });
      }
    } catch {
      setSaveError('Kaydedemedim, bir daha dener misin?');
      setSaving(false);
    }
  }

  const blocked = stepBlocker(step, f);
  const primaryLabel = step === SUMMARY_STEP ? (saving ? 'Kaydediliyor…' : 'Kaydet') : returnToSummary ? 'Özete dön' : 'Devam';
  const showBack = !returnToSummary && step > 1 && !(editing && step === SUMMARY_STEP);
  const drink = f.drinkId ? getDrink(f.drinkId) : undefined;
  const kickerName = drink?.name ?? (f.name.trim() || (editing ? 'Kaydı düzenle' : 'Kahve ekle'));
  const heroSrc = photoUrl ?? drinkPhoto(f.drinkId) ?? photoForKey('misc:beans-pile');
  const cup = step === 3 && !editing && tastedBefore != null ? cupPreview(tastedBefore, f.tasteOn, MIN_TASTED_ENTRIES) : undefined;

  return (
    <>
      {/* Üst: içeceğin fotoğrafı (zemine erir) + cam vazgeç + ince ilerleme */}
      <div className="photo-fade relative -mx-page-margin -mt-[env(safe-area-inset-top)] h-[calc(230px+env(safe-area-inset-top))] shrink-0">
        <div className="absolute inset-0" aria-hidden="true">
          <Photo src={heroSrc} alt="" ratio="none" priority className="h-full w-full" />
        </div>
        <div className="over-abs inset-x-5 top-[calc(env(safe-area-inset-top)+20px)] flex items-center gap-3.5">
          <IconButton icon="close" label="Vazgeç" variant="glass" onClick={exit} />
          <StepProgress step={step} />
        </div>
      </div>

      <div className="sr-only" aria-live="polite">{`Adım ${step}/${TOTAL_STEPS}: ${def.title}`}</div>

      <form noValidate className="relative z-[2] -mt-[34px] flex flex-1 flex-col" onSubmit={(e) => { e.preventDefault(); goNext(); }}>
        <section key={step} data-dir={shown.dir} className="wz-step flex flex-1 flex-col gap-[22px] pb-gutter-lg" aria-labelledby={`${uid}-h`}>
          <div className="flex flex-col gap-2">
            <span className="cap truncate tabular-nums text-accent">{String(step).padStart(2, '0')} · {kickerName}</span>
            <h1 id={`${uid}-h`} ref={headingRef} tabIndex={-1}
              className="font-display text-[44px] leading-[0.95] tracking-[-0.01em] text-on-surface text-balance outline-none">
              {def.heading[0] && <>{def.heading[0]} </>}<em>{def.heading[1]}</em>
            </h1>
          </div>

          {step === 1 && (
            <DrinkStep uid={uid} f={f} onDrink={(id) => update(chooseDrink(f, id, tasteMode))} set={set} reason={reason} />
          )}

          {step === 2 && (
            <div className="flex flex-col items-center gap-gutter-lg pt-gutter-sm">
              <div id={`${uid}-rating`}>
                <StarInput value={f.rating} onChange={(v) => set('rating', v)} size="text-[52px]" />
              </div>
              <p className="min-h-8 text-center" aria-hidden="true">
                {f.rating
                  ? <span className="font-display text-[30px] leading-none text-accent">{RATING_WORDS[f.rating - 1]}</span>
                  : <span className="text-[13px] text-muted">Yıldıza dokun</span>}
              </p>
              <div className="grid w-full grid-cols-2 gap-2.5">
                <button type="button" aria-pressed={f.favorite} onClick={() => update(toggleFavorite(f))} className={pillCls(f.favorite)}>
                  <Icon name="favorite" filled={f.favorite} className={cx('text-xl', f.favorite && 'text-accent')} />
                  Favori
                </button>
                <button type="button" aria-pressed={f.neverAgain} onClick={() => update(toggleNeverAgain(f))} className={pillCls(f.neverAgain, 'error')}>
                  Bir daha asla
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <TasteStep f={f} mode={tasteMode}
              onAxis={(k, v) => applyTaste(setTasteAxis(f, k, v))}
              onSkip={() => applyTaste(skipTaste(f))}
              onEnable={() => applyTaste(enableTaste(f))}
              onTags={(tags) => update({ ...f, tags })} />
          )}

          {step === 4 && (
            <div className="flex flex-col gap-gutter-xl">
              <fieldset className="flex flex-col gap-3">
                <legend className="cap mb-3 text-muted">Nerede içtin?</legend>
                <div className="grid grid-cols-2 gap-2.5">
                  <ToggleBtn on={f.placeKind === 'home'} onClick={() => set('placeKind', 'home')}>Evde</ToggleBtn>
                  <ToggleBtn on={f.placeKind === 'cafe'} onClick={() => set('placeKind', 'cafe')}>Kafede</ToggleBtn>
                </div>
                {f.placeKind === 'cafe' && (
                  <Field label="Kafenin adı" htmlFor={`${uid}-cafe`}>
                    <input id={`${uid}-cafe`} className={inputCls} value={f.cafeName} maxLength={60} placeholder="Örn. Petra"
                      enterKeyHint="next" onChange={(e) => set('cafeName', e.target.value)} />
                  </Field>
                )}
              </fieldset>
              <fieldset className="flex flex-col gap-gutter-md">
                <legend className="cap mb-3 text-muted">Çekirdek · isteğe bağlı</legend>
                <MyBeanPicker id={`${uid}-mybean`} onPick={(b) => applyTaste(chooseBean(f, b, tasteMode))} />
                <Field label="Çekirdek / kavurucu" htmlFor={`${uid}-beanin`}>
                  <input id={`${uid}-beanin`} className={inputCls} value={f.bean} maxLength={80} placeholder="Örn. Yirgacheffe, açık kavrum"
                    enterKeyHint="next" onChange={(e) => set('bean', e.target.value)} />
                </Field>
                <Field label="Bölge" htmlFor={`${uid}-region`}>
                  <select id={`${uid}-region`} className={inputCls} value={f.regionId} onChange={(e) => set('regionId', e.target.value)}>
                    <option value="">Bilmiyorum / boş</option>
                    {regions.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                  </select>
                </Field>
              </fieldset>
            </div>
          )}

          {step === 5 && (
            <div className="flex flex-col gap-gutter-lg">
              {photoUrl ? (
                <div className="relative overflow-hidden rounded-[24px] border border-hairline">
                  <img src={photoUrl} alt="Seçtiğin fotoğraf" className="aspect-[4/3] w-full object-cover" />
                  <IconButton icon="close" label="Fotoğrafı kaldır" variant="glass" onClick={removePhoto} className="absolute right-3 top-3" />
                </div>
              ) : (
                <label className={cx('press flex aspect-[4/3] cursor-pointer flex-col items-center justify-center gap-2 rounded-[24px] border border-dashed border-line bg-raised text-text-2 hover:border-muted focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-focus',
                  photoBusy && 'opacity-60')}>
                  <span className="inline-flex h-14 w-14 items-center justify-center rounded-full border border-line text-on-surface">
                    <Icon name="add_a_photo" className="text-[24px]" />
                  </span>
                  <span className="mt-1 font-display text-[22px] leading-none text-on-surface">{photoBusy ? 'Hazırlanıyor…' : 'Fotoğraf ekle'}</span>
                  <span className="cap text-muted">İsteğe bağlı</span>
                  <input type="file" accept="image/*" capture="environment" className="sr-only" disabled={photoBusy}
                    onChange={(e) => void onPickPhoto(e.currentTarget)} />
                </label>
              )}
              {photoError && <p role="alert" className="text-[13px] text-error">{photoError}</p>}
              <Field label="Not (isteğe bağlı)" htmlFor={`${uid}-note`}>
                <textarea id={`${uid}-note`} rows={4} maxLength={1000} placeholder="Kısa notun…" value={f.note} onChange={(e) => set('note', e.target.value)}
                  className="field" />
              </Field>
            </div>
          )}

          {step === SUMMARY_STEP && (
            <Summary f={f} photoUrl={photoUrl} onEdit={jump} />
          )}
        </section>

        {/* Alt çubuk: başparmak bölgesi */}
        <div className="wz-bar sticky bottom-0 z-10 -mx-page-margin mt-auto flex flex-col gap-3 px-page-margin pb-[calc(env(safe-area-inset-bottom)+16px)] pt-gutter-lg">
          <div aria-live="polite" className="min-h-5 text-center text-[13px]">
            {saveError ? <span role="alert" className="text-error">{saveError}</span>
              : reason ? <span className="text-error">{reason.reason}</span>
              : blocked && step !== SUMMARY_STEP ? <span className="text-muted">{blocked.reason}</span>
              : null}
          </div>
          {cup && !cup.full && <CupLine cup={cup} />}
          <div className="flex gap-2.5">
            {showBack && (
              <IconButton icon="arrow_back" label="Geri" variant="outline" size="lg" onClick={goBack} />
            )}
            <Button type="submit" block iconRight={step === SUMMARY_STEP ? 'check' : undefined}
              aria-disabled={!!blocked || saving || photoBusy || undefined} disabled={saving || photoBusy}
              className={cx('flex-1', blocked && 'opacity-50')}>
              {primaryLabel}
            </Button>
          </div>
        </div>
      </form>

      {blocker.state === 'blocked' && (
        <LeaveConfirm onStay={() => blocker.reset()} onLeave={() => { leaving.current = true; blocker.proceed(); }} />
      )}
    </>
  );
}

const RATING_WORDS = ['Hiç olmamış', 'Eh işte', 'Fena değil', 'Güzel', 'Bayıldım'];

/** Konturlu hap seçim düğmesi: seçili → krema kenar + %14 krema dolgu (error tonu: "Bir daha asla"). */
function pillCls(on: boolean, tone: 'accent' | 'error' = 'accent') {
  return cx('press inline-flex min-h-12 items-center justify-center gap-2 rounded-full border px-gutter-md text-[15px] font-medium',
    on
      ? tone === 'error' ? 'border-error bg-error-container text-on-error-container' : 'border-accent bg-accent-soft text-on-surface'
      : tone === 'error' ? 'border-line text-error hover:border-muted' : 'border-line text-on-surface hover:border-muted');
}

/** Altı ince bölüt: geçilenler krema, şimdiki ivory, kalanlar soluk (foto üstünde). */
function StepProgress({ step }: { step: StepId }) {
  return (
    <div className="flex flex-1 items-center" role="progressbar" aria-label="İlerleme"
      aria-valuemin={1} aria-valuemax={TOTAL_STEPS} aria-valuenow={step} aria-valuetext={`Adım ${step} / ${TOTAL_STEPS}: ${stepDef(step).title}`}>
      <ol className="flex flex-1 gap-[5px]" aria-hidden="true">
        {STEPS.map((s) => (
          <li key={s.id} className={cx('wz-seg h-[3px] flex-1 rounded-full',
            s.id < step ? 'bg-accent' : s.id === step ? 'bg-on-surface' : 'bg-on-surface/25')} />
        ))}
      </ol>
    </div>
  );
}

/** "Zevk profilin ▬▬▭ 2/3": bu kayıtla kupanın nasıl dolacağı. */
function CupLine({ cup }: { cup: { before: number; after: number } }) {
  const max = MIN_TASTED_ENTRIES;
  const msg = cup.after > cup.before
    ? cup.after >= max ? 'Bu kayıtla kupan doluyor, zevkin çıkıyor!' : 'Tat notuyla kaydedince kupan dolar.'
    : 'Tat notu eklemezsen kupa dolmaz.';
  return (
    <div className="flex items-center justify-center gap-2.5 text-[12px] text-muted" title={msg}>
      <span>Zevk profilin</span>
      <span className="flex gap-1" aria-hidden="true">
        {Array.from({ length: max }, (_, i) => (
          <span key={i} className={cx('h-1 w-[18px] rounded-full', i < cup.before ? 'bg-accent' : i < cup.after ? 'bg-ivory' : 'bg-hairline')} />
        ))}
      </span>
      <span className="tabular-nums text-on-surface">{cup.after}/{max}</span>
      <span className="sr-only">{msg}</span>
    </div>
  );
}

function DrinkStep({ uid, f, onDrink, set, reason }: {
  uid: string;
  f: EntryForm;
  onDrink: (id: string) => void;
  set: <K extends keyof EntryForm>(k: K, v: EntryForm[K]) => void;
  reason: Blocker | null;
}) {
  const [q, setQ] = useState('');
  const list = filterDrinks(q);
  // "Başka bir şey": boş formda seçili görünmesin; dokununca ya da elle ad yazılınca seçili.
  const [other, setOther] = useState(false);
  const otherOn = f.drinkId === '' && (other || !!f.name.trim());
  const recipe = f.recipeId ? getRecipe(f.recipeId) : undefined;
  return (
    <div className="flex flex-col gap-gutter-lg">
      {recipe && (
        <p className="-mt-2 text-[13px] leading-[1.55] text-muted">
          <span className="text-on-surface">{recipe.name}</span> tarifinden geliyorsun; içecek hazır seçili, istersen değiştir.
        </p>
      )}
      <div className="relative">
        <label htmlFor={`${uid}-search`} className="sr-only">İçecek ara</label>
        <Icon name="search" className="pointer-events-none absolute left-gutter-md top-1/2 -translate-y-1/2 text-xl text-muted" />
        <input id={`${uid}-search`} type="search" className={cx(inputCls, 'pl-12')} placeholder="İçecek ara…" value={q}
          enterKeyHint="search" autoComplete="off"
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              if (list[0]) onDrink(list[0].id);
            }
          }} />
      </div>
      <div className="grid grid-cols-3 gap-x-3 gap-y-gutter-md" role="group" aria-label="İçecekler">
        {list.map((d) => {
          const on = f.drinkId === d.id;
          return (
            <button key={d.id} type="button" aria-pressed={on} onClick={() => onDrink(d.id)}
              className="wz-drink press flex min-w-0 flex-col gap-1.5 rounded-[18px] text-left">
              <span className={cx('relative block overflow-hidden rounded-[18px] border transition-colors duration-state-change',
                on ? 'border-accent shadow-[0_0_0_1px_var(--color-accent)]' : 'border-hairline')}>
                <Photo src={drinkPhoto(d.id)} alt="" ratio="none" className="aspect-[3/4] w-full" />
                {on && (
                  <span aria-hidden="true" className="absolute right-2 top-2 inline-flex h-6 w-6 items-center justify-center rounded-full bg-accent text-on-accent">
                    <Icon name="check" className="text-sm" />
                  </span>
                )}
              </span>
              <span className={cx('px-0.5 font-display text-[17px] leading-[1.1]', on ? 'text-accent' : 'text-on-surface')}>{d.name}</span>
              <span className="-mt-1 px-0.5 text-[11px] tabular-nums text-muted">{d.caffeineMg} mg</span>
            </button>
          );
        })}
        {(!q.trim() || list.length === 0) && (
          <button type="button" aria-pressed={otherOn} onClick={() => { setOther(true); onDrink(''); document.getElementById(`${uid}-name`)?.focus(); }}
            className="press flex min-w-0 flex-col gap-1.5 rounded-[18px] text-left">
            <span className={cx('flex aspect-[3/4] w-full flex-col items-center justify-center rounded-[18px] border border-dashed transition-colors duration-state-change',
              otherOn ? 'border-accent bg-accent-soft text-accent' : 'border-line text-text-2')}>
              <Icon name="coffee" className="text-[26px]" />
            </span>
            <span className={cx('px-0.5 font-display text-[17px] leading-[1.1]', otherOn ? 'text-accent' : 'text-on-surface')}>Başka bir şey</span>
          </button>
        )}
      </div>
      {list.length === 0 && (
        <p className="text-[13px] text-muted">“{q.trim()}” listede yok; “Başka bir şey”i seçip adını aşağıya yaz.</p>
      )}

      <Field label="Adı" htmlFor={`${uid}-name`}>
        <input id={`${uid}-name`} className={inputCls} value={f.name} maxLength={80} placeholder="Örn. Sabah V60'ı"
          enterKeyHint="next" aria-invalid={reason?.field === 'name'} aria-describedby={reason?.field === 'name' ? `${uid}-name-err` : undefined}
          onChange={(e) => set('name', e.target.value)} />
        <FieldError id={`${uid}-name-err`}>{reason?.field === 'name' ? 'Bu kahveye bir ad ver.' : undefined}</FieldError>
      </Field>
      <Field label="Kafein (içeceğe göre doldu, değiştirebilirsin)" htmlFor={`${uid}-caffeineMg`}>
        <div className="relative">
          <input id={`${uid}-caffeineMg`} className={cx(inputCls, 'pr-14 tabular-nums')} inputMode="numeric" pattern="[0-9]*"
            enterKeyHint="next" value={f.caffeineMg} placeholder="0"
            aria-invalid={reason?.field === 'caffeineMg'} aria-describedby={reason?.field === 'caffeineMg' ? `${uid}-caf-err` : undefined}
            onChange={(e) => set('caffeineMg', e.target.value.replace(/[^\d]/g, ''))} />
          <span className="pointer-events-none absolute right-gutter-md top-1/2 -translate-y-1/2 text-[13px] text-muted">mg</span>
        </div>
        <FieldError id={`${uid}-caf-err`}>{reason?.field === 'caffeineMg' ? '0–2000 arası bir sayı yaz.' : undefined}</FieldError>
      </Field>
    </div>
  );
}

function TasteStep({ f, mode, onAxis, onSkip, onEnable, onTags }: {
  f: EntryForm;
  mode: TasteMode;
  onAxis: (k: keyof EntryForm['taste'], v: number) => void;
  onSkip: () => void;
  onEnable: () => void;
  onTags: (tags: EntryForm['tags']) => void;
}) {
  const drink = f.drinkId ? getDrink(f.drinkId) : undefined;
  // Çark varsayılan kapalı; çipte olmayan bir seçim yoksa da açılabilir (aynı 6 aile).
  const [wheel, setWheel] = useState(false);
  return (
    <div className="flex flex-col gap-[22px]">
      {f.tasteOn ? (
        <>
          <p className="-mt-3.5 text-[13px] leading-[1.55] text-muted">
            {mode === 'auto'
              ? drink ? <><span className="text-text-2">{drink.name}</span> için tipik profille doldurdum; damağına göre dokun.</> : 'Ortalama bir profille başlattım; damağına göre dokun.'
              : 'Damağına göre dokun.'}
          </p>
          <div className="flex flex-col gap-gutter-md">
            {TASTE_AXES.map(({ key, label }) => (
              <PipScale key={key} label={label} value={f.taste[key]} onChange={(v) => onAxis(key, v)} valueLabel={tasteWord(key, f.taste[key])} />
            ))}
          </div>
        </>
      ) : (
        <div className="flex flex-col gap-gutter-md border-y border-hairline py-gutter-lg">
          <p className="text-[14px] leading-[1.55] text-text-2">
            Tat notu eklemiyorsun. Asidite, gövde, tatlılık ve acılığı işaretlersen zevk profilin oluşur.
          </p>
          <Button variant="outline" size="sm" icon="add" onClick={onEnable} className="self-start">Tat notu ekle</Button>
        </div>
      )}

      <div className="flex flex-col gap-3">
        <h2 className="cap text-muted">Hangi tatları aldın?</h2>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Tat notaları">
          {FLAVOR_TAGS.map((t) => (
            <Chip key={t.id} size="sm" selected={f.tags.includes(t.id)} onClick={() => onTags(toggleTag(f.tags, t.id))}>{t.label}</Chip>
          ))}
          <button type="button" aria-expanded={wheel} onClick={() => setWheel((w) => !w)}
            className="press inline-flex min-h-9 items-center rounded-full border border-dashed border-line px-[14px] text-[13px] font-medium text-text-2 hover:border-muted hover:text-on-surface">
            {wheel ? 'Çarkı gizle' : '+ Tat çarkı'}
          </button>
        </div>
        {wheel && <FlavorWheel value={f.tags} onChange={onTags} className="art-plate mx-auto mt-gutter-sm rounded-full p-gutter-xs" />}
      </div>

      {f.tasteOn && (
        <button type="button" onClick={onSkip}
          className="-mt-2 min-h-11 self-start text-[13px] text-muted underline decoration-line underline-offset-4 hover:text-on-surface">
          Tat notu ekleme
        </button>
      )}
    </div>
  );
}

function Summary({ f, photoUrl, onEdit }: { f: EntryForm; photoUrl?: string; onEdit: (s: StepId) => void }) {
  const drink = f.drinkId ? getDrink(f.drinkId) : undefined;
  const region = regionName(f.regionId || undefined);
  const place = f.placeKind === 'home' ? 'Evde' : f.cafeName.trim() ? `Kafede · ${f.cafeName.trim()}` : 'Kafede';
  return (
    <div className="hairline-list flex flex-col border-y border-hairline">
      <SummaryRow title="İçecek" step={1} onEdit={onEdit}>
        <div className="flex items-center gap-gutter-md">
          <Photo src={photoUrl ?? drinkPhoto(f.drinkId)} alt="" ratio="1/1" className="w-14 shrink-0 rounded-full border border-line" />
          <div className="min-w-0">
            <p className="truncate font-display text-[24px] leading-[1.1] text-on-surface">{f.name.trim() || '—'}</p>
            <p className="text-[13px] tabular-nums text-muted">{drink?.name ?? 'Diğer'} · {caffeineLabel(f)}</p>
          </div>
        </div>
      </SummaryRow>
      <SummaryRow title="Puan" step={2} onEdit={onEdit}>
        <div className="flex flex-wrap items-center gap-gutter-sm">
          {f.rating ? <Stars value={f.rating} size="text-[20px]" /> : <span className="text-[14px] text-error">Puan yok</span>}
          {f.favorite && <span className="rounded-full border border-accent bg-accent-soft px-2.5 py-0.5 text-[12px] text-on-surface">Favori</span>}
          {f.neverAgain && <span className="rounded-full border border-error/60 bg-error-container px-2.5 py-0.5 text-[12px] text-on-error-container">Bir daha asla</span>}
        </div>
      </SummaryRow>
      <SummaryRow title="Tat" step={3} onEdit={onEdit}>
        {f.tasteOn ? <TasteBars taste={f.taste} /> : <p className="text-[14px] text-muted">Tat notu yok</p>}
        {f.tags.length > 0 && (
          <ul className="mt-1 flex flex-wrap gap-1.5">
            {f.tags.map((t) => (
              <li key={t} className="rounded-full border border-line px-3 py-1 text-[12px] text-text-2">{flavorLabel(t)}</li>
            ))}
          </ul>
        )}
      </SummaryRow>
      <SummaryRow title="Yer ve çekirdek" step={4} onEdit={onEdit}>
        <p className="text-[15px] text-on-surface">{[place, f.bean.trim(), region].filter(Boolean).join(' · ')}</p>
      </SummaryRow>
      <SummaryRow title="Fotoğraf ve not" step={5} onEdit={onEdit}>
        <p className="line-clamp-3 whitespace-pre-line text-[15px] text-on-surface">
          {[photoUrl ? 'Fotoğraf var' : '', f.note.trim()].filter(Boolean).join(' · ') || <span className="text-muted">Boş</span>}
        </p>
      </SummaryRow>
    </div>
  );
}

function SummaryRow({ title, step, onEdit, children }: { title: string; step: StepId; onEdit: (s: StepId) => void; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 py-gutter-md">
      <div className="flex items-center justify-between gap-gutter-sm">
        <h2 className="cap text-muted">{title}</h2>
        <button type="button" onClick={() => onEdit(step)} aria-label={`${title}: düzenle`}
          className="-my-3 -mr-2 inline-flex min-h-11 items-center gap-1 rounded-full px-gutter-sm text-[13px] font-medium text-accent underline-offset-4 hover:underline">
          Düzenle
        </button>
      </div>
      {children}
    </div>
  );
}

function LeaveConfirm({ onStay, onLeave }: { onStay: () => void; onLeave: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { ref.current?.focus(); }, []);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-page-margin pb-[calc(env(safe-area-inset-bottom)+20px)] backdrop-blur-sm" onClick={onStay}>
      <div ref={ref} tabIndex={-1} role="alertdialog" aria-modal="true" aria-labelledby="wz-leave-t" aria-describedby="wz-leave-d"
        onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.key === 'Escape' && onStay()}
        className="surface-card flex w-full max-w-md flex-col gap-3 rounded-[28px] p-gutter-lg outline-none">
        <p id="wz-leave-t" className="font-display text-[30px] leading-[1.05] text-on-surface">Kaydetmeden <em>çıkılsın mı?</em></p>
        <p id="wz-leave-d" className="text-[14px] leading-[1.55] text-muted">Bu kahve için girdiklerin kaybolur.</p>
        <div className="mt-gutter-sm grid grid-cols-2 gap-2.5">
          <Button variant="outline" onClick={onStay}>Devam et</Button>
          <Button variant="danger" onClick={onLeave}>Çık</Button>
        </div>
      </div>
    </div>
  );
}

function Field({ label, htmlFor, children }: { label: string; htmlFor: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={htmlFor} className="text-[13px] font-medium text-text-2">{label}</label>
      {children}
    </div>
  );
}

function ToggleBtn({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className={pillCls(on)}>
      {children}
    </button>
  );
}
