// "Kahve ekle" — adım adım sihirbaz: yeni kayıt (/gunluk/yeni) ve düzenleme (/gunluk/:id/duzenle).
// Adım URL'de (?adim=N): tarayıcı geri tuşu önceki adıma döner. Saf mantık: form.ts + wizard.ts.
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useBlocker, useLocation, useNavigate, useParams, useSearchParams } from 'react-router';
import { Button, ButtonLink, Card, IconButton, ScreenHeader, StarInput, Stars, cx } from '../../components/ui';
import { Icon } from '../../components/Icon';
import { KeyPhoto, Photo, drinkPhoto } from '../../components/Photo';
import { FillCup } from '../../components/FillCup';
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
import { TASTE_AXES, flavorLabel, regionName } from './labels';
import { FieldError, TasteBars, inputCls } from './parts';
import { usePhotoUrl } from './usePhotoUrl';
import { MyBeanPicker } from '../beans/MyBeanPicker';
import { FlavorWheel } from './FlavorWheel';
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
        <KeyPhoto k="spot:not-found" alt="" ratio="4/5" className="frame tilt-l w-44 rounded-lg" />
        <h1 className="font-headline text-headline-md text-primary">Bu kayıt bulunamadı</h1>
        <p className="text-body-md text-on-surface-variant">Silinmiş ya da hiç olmamış olabilir. Günlüğüne dönüp bakalım mı?</p>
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
  const primaryLabel = step === SUMMARY_STEP ? (saving ? 'Kaydediliyor…' : 'Kaydet') : returnToSummary ? 'Özete dön' : 'İleri';
  const showBack = !returnToSummary && step > 1 && !(editing && step === SUMMARY_STEP);

  return (
    <>
      {/* Üst: vazgeç + ilerleme */}
      <header className="flex items-center gap-gutter-sm pb-gutter-sm pt-gutter-md">
        <IconButton icon="close" label="Vazgeç" onClick={exit}
          className="-ml-gutter-xs border-2 border-sticker-line bg-surface-container-lowest shadow-[2px_2px_0_var(--color-hard-shadow)]" />
        <StepProgress step={step} />
      </header>

      <div className="sr-only" aria-live="polite">{`Adım ${step}/${TOTAL_STEPS}: ${def.title}`}</div>

      <form noValidate className="flex flex-1 flex-col" onSubmit={(e) => { e.preventDefault(); goNext(); }}>
        <section key={step} data-dir={shown.dir} className="wz-step flex flex-1 flex-col gap-gutter-lg pb-gutter-lg pt-gutter-sm" aria-labelledby={`${uid}-h`}>
          <div className="flex flex-col gap-gutter-xs">
            <span className="kicker tabular-nums">Adım {step}/{TOTAL_STEPS} · {editing ? 'Kaydı düzenle' : 'Kahve ekle'}</span>
            <h1 id={`${uid}-h`} ref={headingRef} tabIndex={-1} className="zine-title text-[clamp(32px,9vw,42px)] outline-none">
              {def.heading[0] && <>{def.heading[0]} </>}<em>{def.heading[1]}</em>
            </h1>
          </div>

          {step === 1 && (
            <DrinkStep uid={uid} f={f} onDrink={(id) => update(chooseDrink(f, id, tasteMode))} set={set} reason={reason} />
          )}

          {step === 2 && (
            <div className="flex flex-col gap-gutter-lg">
              <Card as="div" className="flex flex-col items-center gap-gutter-md p-gutter-lg">
                <div className="flex items-center gap-gutter-sm">
                  <Photo src={drinkPhoto(f.drinkId)} alt="" ratio="1/1" className="w-12 shrink-0 rounded-full border-2 border-sticker-line" />
                  <span className="font-title text-title-md text-primary">{f.name.trim() || 'Kahven'}</span>
                </div>
                <div id={`${uid}-rating`}>
                  <StarInput value={f.rating} onChange={(v) => set('rating', v)} size="text-[52px]" />
                </div>
                <p className="min-h-6 font-label text-label-lg text-on-surface-variant" aria-hidden="true">
                  {f.rating ? RATING_WORDS[f.rating - 1] : 'Yıldıza dokun'}
                </p>
              </Card>
              <div className="grid grid-cols-2 gap-gutter-sm">
                <button type="button" aria-pressed={f.favorite} onClick={() => update(toggleFavorite(f))}
                  className={cx('press inline-flex min-h-12 items-center justify-center gap-gutter-xs rounded-full border-2 font-label text-label-lg font-bold',
                    f.favorite ? 'border-action-line bg-action text-on-action' : 'border-outline bg-surface-container-lowest text-primary')}>
                  <Icon name="favorite" filled={f.favorite} className="text-xl" />
                  Favori
                </button>
                <button type="button" aria-pressed={f.neverAgain} onClick={() => update(toggleNeverAgain(f))}
                  className={cx('press min-h-12 rounded-full border-2 font-label text-label-lg font-bold',
                    f.neverAgain ? 'border-error bg-error-container text-on-error-container' : 'border-outline bg-surface-container-lowest text-error')}>
                  Bir daha asla
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <TasteStep f={f} mode={tasteMode} editing={!!editing} tastedBefore={tastedBefore}
              onAxis={(k, v) => applyTaste(setTasteAxis(f, k, v))}
              onSkip={() => applyTaste(skipTaste(f))}
              onEnable={() => applyTaste(enableTaste(f))}
              onTags={(tags) => update({ ...f, tags })} />
          )}

          {step === 4 && (
            <div className="flex flex-col gap-gutter-lg">
              <fieldset className="flex flex-col gap-gutter-sm">
                <legend className="mb-gutter-sm font-label text-label-sm text-on-surface-variant">Nerede içtin?</legend>
                <div className="grid grid-cols-2 gap-gutter-sm">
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
              <fieldset className="flex flex-col gap-gutter-sm">
                <legend className="mb-gutter-sm font-label text-label-sm text-on-surface-variant">Çekirdek (isteğe bağlı)</legend>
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
            <div className="flex flex-col gap-gutter-md">
              {photoUrl ? (
                <div className="relative overflow-hidden rounded-lg border-2 border-sticker-line">
                  <img src={photoUrl} alt="Seçtiğin fotoğraf" className="aspect-[4/3] w-full object-cover" />
                  <button type="button" onClick={removePhoto} aria-label="Fotoğrafı kaldır"
                    className="absolute right-2 top-2 inline-flex h-11 w-11 items-center justify-center rounded-full bg-inverse-surface/80 text-inverse-on-surface">
                    <Icon name="close" className="text-xl" />
                  </button>
                </div>
              ) : (
                <label className={cx('flex aspect-[4/3] cursor-pointer flex-col items-center justify-center gap-gutter-xs rounded-lg border-2 border-dashed border-outline bg-surface-container-low text-on-surface-variant focus-within:outline-2 focus-within:outline-secondary',
                  photoBusy && 'opacity-60')}>
                  <Icon name="add_a_photo" className="text-[40px]" />
                  <span className="font-label text-label-lg">{photoBusy ? 'Hazırlanıyor…' : 'Fotoğraf ekle'}</span>
                  <span className="font-label text-label-sm">İsteğe bağlı</span>
                  <input type="file" accept="image/*" capture="environment" className="sr-only" disabled={photoBusy}
                    onChange={(e) => void onPickPhoto(e.currentTarget)} />
                </label>
              )}
              {photoError && <p role="alert" className="font-label text-label-sm text-error">{photoError}</p>}
              <Field label="Not (isteğe bağlı)" htmlFor={`${uid}-note`}>
                <textarea id={`${uid}-note`} rows={4} maxLength={1000} placeholder="Kısa notun…" value={f.note} onChange={(e) => set('note', e.target.value)}
                  className="w-full resize-none slab rounded-lg bg-surface-container-lowest p-gutter-sm font-body text-body-lg text-on-surface placeholder:text-on-surface-variant/70 focus:outline-2 focus:outline-secondary" />
              </Field>
            </div>
          )}

          {step === SUMMARY_STEP && (
            <Summary f={f} photoUrl={photoUrl} onEdit={jump} />
          )}
        </section>

        {/* Alt çubuk: başparmak bölgesi */}
        <div className="wz-bar sticky bottom-0 z-10 -mx-page-margin mt-auto flex flex-col gap-gutter-xs border-t-2 border-outline-variant px-page-margin pb-[calc(env(safe-area-inset-bottom)+12px)] pt-gutter-sm">
          <div aria-live="polite" className="min-h-5 text-center font-label text-label-sm">
            {saveError ? <span role="alert" className="text-error">{saveError}</span>
              : reason ? <span className="text-error">{reason.reason}</span>
              : blocked && step !== SUMMARY_STEP ? <span className="text-on-surface-variant">{blocked.reason}</span>
              : null}
          </div>
          <div className="flex gap-gutter-sm">
            {showBack && (
              <Button variant="tonal" icon="arrow_back" onClick={goBack} className="shrink-0 px-gutter-md">Geri</Button>
            )}
            <Button type="submit" block iconRight={step === SUMMARY_STEP ? 'check' : returnToSummary ? undefined : 'arrow_forward'}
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

/** Segmentli ilerleme + "3/6". */
function StepProgress({ step }: { step: StepId }) {
  return (
    <div className="flex flex-1 items-center gap-gutter-sm" role="progressbar" aria-label="İlerleme"
      aria-valuemin={1} aria-valuemax={TOTAL_STEPS} aria-valuenow={step} aria-valuetext={`Adım ${step} / ${TOTAL_STEPS}: ${stepDef(step).title}`}>
      <ol className="flex flex-1 gap-1" aria-hidden="true">
        {STEPS.map((s) => (
          <li key={s.id} className={cx('wz-seg h-2.5 flex-1 rounded-full border-2',
            s.id < step ? 'border-sticker-line bg-crema' : s.id === step ? 'border-sticker-line bg-action' : 'border-outline-variant bg-transparent')} />
        ))}
      </ol>
      <span className="font-mono text-[15px] font-bold tabular-nums text-primary">{step}/{TOTAL_STEPS}</span>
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
    <div className="flex flex-col gap-gutter-md">
      {recipe && (
        <p className="font-label text-label-sm text-on-surface-variant">
          <span className="text-primary">{recipe.name}</span> tarifinden geliyorsun; içecek hazır seçili, istersen değiştir.
        </p>
      )}
      <div className="relative">
        <label htmlFor={`${uid}-search`} className="sr-only">İçecek ara</label>
        <Icon name="search" className="pointer-events-none absolute left-gutter-md top-1/2 -translate-y-1/2 text-xl text-on-surface-variant" />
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
      <div className="grid grid-cols-3 gap-gutter-sm" role="group" aria-label="İçecekler">
        {list.map((d) => {
          const on = f.drinkId === d.id;
          return (
            <button key={d.id} type="button" aria-pressed={on} onClick={() => onDrink(d.id)}
              className={cx('wz-drink press flex min-h-11 flex-col overflow-hidden rounded-lg border-2 text-left',
                on ? 'border-action-line bg-action text-on-action shadow-[3px_3px_0_var(--color-pop-shadow)]' : 'border-outline-variant bg-surface-container-lowest text-primary')}>
              <span className="relative block">
                <Photo src={drinkPhoto(d.id)} alt="" ratio="1/1" />
                {on && (
                  <span aria-hidden="true" className="absolute right-1 top-1 inline-flex h-7 w-7 items-center justify-center rounded-full border-2 border-sticker-line bg-action text-on-action">
                    <Icon name="check" className="text-base" />
                  </span>
                )}
              </span>
              <span className="flex flex-1 flex-col px-gutter-xs py-1">
                <span className="font-label text-label-sm font-bold leading-tight">{d.name}</span>
                <span className={cx('font-mono text-[11px] tabular-nums', on ? 'opacity-80' : 'text-on-surface-variant')}>{d.caffeineMg} mg</span>
              </span>
            </button>
          );
        })}
        {(!q.trim() || list.length === 0) && (
          <button type="button" aria-pressed={otherOn} onClick={() => { setOther(true); onDrink(''); document.getElementById(`${uid}-name`)?.focus(); }}
            className={cx('press flex min-h-24 flex-col items-center justify-center gap-gutter-xs rounded-lg border-2 border-dashed p-gutter-xs text-center',
              otherOn ?'border-action-line bg-action text-on-action' : 'border-outline bg-surface-container-low text-primary')}>
            <Icon name="coffee" className="text-[28px]" />
            <span className="font-label text-label-sm font-bold">Başka bir şey</span>
          </button>
        )}
      </div>
      {list.length === 0 && (
        <p className="font-label text-label-sm text-on-surface-variant">“{q.trim()}” listede yok; “Başka bir şey”i seçip adını aşağıya yaz.</p>
      )}

      <Field label="Adı" htmlFor={`${uid}-name`}>
        <input id={`${uid}-name`} className={inputCls} value={f.name} maxLength={80} placeholder="Örn. Sabah V60'ı"
          enterKeyHint="next" aria-invalid={reason?.field === 'name'} aria-describedby={reason?.field === 'name' ? `${uid}-name-err` : undefined}
          onChange={(e) => set('name', e.target.value)} />
        <FieldError id={`${uid}-name-err`}>{reason?.field === 'name' ? 'Bu kahveye bir ad ver.' : undefined}</FieldError>
      </Field>
      <Field label="Kafein (içeceğe göre doldu, değiştirebilirsin)" htmlFor={`${uid}-caffeineMg`}>
        <div className="relative">
          <input id={`${uid}-caffeineMg`} className={cx(inputCls, 'pr-14 font-mono tabular-nums')} inputMode="numeric" pattern="[0-9]*"
            enterKeyHint="next" value={f.caffeineMg} placeholder="0"
            aria-invalid={reason?.field === 'caffeineMg'} aria-describedby={reason?.field === 'caffeineMg' ? `${uid}-caf-err` : undefined}
            onChange={(e) => set('caffeineMg', e.target.value.replace(/[^\d]/g, ''))} />
          <span className="pointer-events-none absolute right-gutter-md top-1/2 -translate-y-1/2 font-mono text-mono-sm text-on-surface-variant">mg</span>
        </div>
        <FieldError id={`${uid}-caf-err`}>{reason?.field === 'caffeineMg' ? '0–2000 arası bir sayı yaz.' : undefined}</FieldError>
      </Field>
    </div>
  );
}

function TasteStep({ f, mode, editing, tastedBefore, onAxis, onSkip, onEnable, onTags }: {
  f: EntryForm;
  mode: TasteMode;
  editing: boolean;
  tastedBefore: number | undefined;
  onAxis: (k: keyof EntryForm['taste'], v: number) => void;
  onSkip: () => void;
  onEnable: () => void;
  onTags: (tags: EntryForm['tags']) => void;
}) {
  const drink = f.drinkId ? getDrink(f.drinkId) : undefined;
  const cup = !editing && tastedBefore != null ? cupPreview(tastedBefore, f.tasteOn, MIN_TASTED_ENTRIES) : undefined;
  return (
    <div className="flex flex-col gap-gutter-lg">
      {f.tasteOn ? (
        <Card as="div" className="flex flex-col gap-gutter-md">
          {mode === 'auto' && (
            <p className="font-body text-body-md text-on-surface-variant">
              {drink ? <><span className="text-primary">{drink.name}</span> için tipik profille doldurdum</> : 'Ortalama bir profille başlattım'}; kendi damağına göre oynat.
            </p>
          )}
          {TASTE_AXES.map(({ key, label }) => (
            <label key={key} className="flex flex-col gap-gutter-xs">
              <span className="flex justify-between font-label text-label-lg text-primary">
                <span>{label}</span><span className="font-mono tabular-nums">{f.taste[key]}/5</span>
              </span>
              <input type="range" min={1} max={5} step={1} value={f.taste[key]} className="h-11 w-full accent-secondary"
                aria-valuetext={`${f.taste[key]} / 5`} onChange={(e) => onAxis(key, Number(e.target.value))} />
            </label>
          ))}
          <button type="button" onClick={onSkip}
            className="min-h-11 self-start rounded-full px-gutter-sm font-label text-label-sm text-on-surface-variant underline underline-offset-4 hover:text-primary">
            Tat notu ekleme
          </button>
        </Card>
      ) : (
        <Card as="div" className="flex flex-col gap-gutter-sm">
          <p className="text-body-md text-on-surface-variant">
            Tat notu eklemiyorsun. Asidite, gövde, tatlılık ve acılığı işaretlersen zevk profilin oluşur.
          </p>
          <Button variant="tonal" onClick={onEnable}>Tat notu ekle</Button>
        </Card>
      )}

      {cup && !cup.full && (
        <div className="flex items-center gap-gutter-md rounded-lg border-2 border-dashed border-outline-variant p-gutter-sm">
          <FillCup value={cup.after / MIN_TASTED_ENTRIES} now={cup.after} max={MIN_TASTED_ENTRIES} size={72} label="Bu kayıtla zevk profili kupası" />
          <p className="flex-1 font-label text-label-lg text-primary">
            Zevk profilin: <span className="font-mono tabular-nums">{cup.before}/{MIN_TASTED_ENTRIES}</span>
            {cup.after > cup.before && <> → <span className="font-mono font-bold tabular-nums text-hl">{cup.after}/{MIN_TASTED_ENTRIES}</span></>}
            <span className="block font-body text-body-md text-on-surface-variant">
              {cup.after > cup.before
                ? cup.after >= MIN_TASTED_ENTRIES ? 'Bu kayıtla kupan doluyor, zevkin çıkıyor!' : 'Tat notuyla kaydedince kupan dolar.'
                : 'Tat notu eklemezsen kupa dolmaz.'}
            </span>
          </p>
        </div>
      )}

      <div className="flex flex-col gap-gutter-sm">
        <h2 className="font-display text-title-lg italic text-primary">Hangi tatları aldın?</h2>
        <p className="text-body-md text-on-surface-variant">Çarktan dokunarak seç (isteğe bağlı).</p>
        <FlavorWheel value={f.tags} onChange={onTags} className="art-plate mx-auto rounded-full p-gutter-xs" />
      </div>
    </div>
  );
}

function Summary({ f, photoUrl, onEdit }: { f: EntryForm; photoUrl?: string; onEdit: (s: StepId) => void }) {
  const drink = f.drinkId ? getDrink(f.drinkId) : undefined;
  const region = regionName(f.regionId || undefined);
  const place = f.placeKind === 'home' ? 'Evde' : f.cafeName.trim() ? `Kafede · ${f.cafeName.trim()}` : 'Kafede';
  return (
    <div className="flex flex-col gap-gutter-sm">
      <SummaryRow title="İçecek" step={1} onEdit={onEdit}>
        <div className="flex items-center gap-gutter-sm">
          <Photo src={photoUrl ?? drinkPhoto(f.drinkId)} alt="" ratio="1/1" className="w-14 shrink-0 rounded border-2 border-sticker-line" />
          <div className="min-w-0">
            <p className="truncate font-title text-title-md text-primary">{f.name.trim() || '—'}</p>
            <p className="font-mono text-mono-sm tabular-nums text-on-surface-variant">{drink?.name ?? 'Diğer'} · {caffeineLabel(f)}</p>
          </div>
        </div>
      </SummaryRow>
      <SummaryRow title="Puan" step={2} onEdit={onEdit}>
        <div className="flex flex-wrap items-center gap-gutter-sm">
          {f.rating ? <Stars value={f.rating} /> : <span className="text-error">Puan yok</span>}
          {f.favorite && <span className="rounded-full bg-action px-gutter-sm font-label text-label-sm text-on-action">Favori</span>}
          {f.neverAgain && <span className="rounded-full bg-error-container px-gutter-sm font-label text-label-sm text-on-error-container">Bir daha asla</span>}
        </div>
      </SummaryRow>
      <SummaryRow title="Tat" step={3} onEdit={onEdit}>
        {f.tasteOn ? <TasteBars taste={f.taste} /> : <p className="text-body-md text-on-surface-variant">Tat notu yok</p>}
        {f.tags.length > 0 && (
          <ul className="mt-gutter-sm flex flex-wrap gap-gutter-xs">
            {f.tags.map((t) => (
              <li key={t} className="rounded-full bg-surface-container-high px-gutter-sm py-0.5 font-label text-label-sm text-primary">{flavorLabel(t)}</li>
            ))}
          </ul>
        )}
      </SummaryRow>
      <SummaryRow title="Yer ve çekirdek" step={4} onEdit={onEdit}>
        <p className="text-body-md text-on-surface">{[place, f.bean.trim(), region].filter(Boolean).join(' · ')}</p>
      </SummaryRow>
      <SummaryRow title="Fotoğraf ve not" step={5} onEdit={onEdit}>
        <p className="line-clamp-3 whitespace-pre-line text-body-md text-on-surface">
          {[photoUrl ? 'Fotoğraf var' : '', f.note.trim()].filter(Boolean).join(' · ') || <span className="text-on-surface-variant">Boş</span>}
        </p>
      </SummaryRow>
    </div>
  );
}

function SummaryRow({ title, step, onEdit, children }: { title: string; step: StepId; onEdit: (s: StepId) => void; children: ReactNode }) {
  return (
    <Card as="div" className="flex flex-col gap-gutter-xs">
      <div className="flex items-center justify-between gap-gutter-sm">
        <h2 className="font-mono text-[11px] uppercase tracking-wider text-on-surface-variant">{title}</h2>
        <button type="button" onClick={() => onEdit(step)} aria-label={`${title}: düzenle`}
          className="-my-2 -mr-2 inline-flex min-h-11 items-center gap-1 rounded-full px-gutter-sm font-label text-label-sm font-bold text-primary underline-offset-4 hover:underline">
          <Icon name="edit" className="text-base" /> Düzenle
        </button>
      </div>
      {children}
    </Card>
  );
}

function LeaveConfirm({ onStay, onLeave }: { onStay: () => void; onLeave: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { ref.current?.focus(); }, []);
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-page-margin pb-[calc(env(safe-area-inset-bottom)+20px)]" onClick={onStay}>
      <div ref={ref} tabIndex={-1} role="alertdialog" aria-modal="true" aria-labelledby="wz-leave-t" aria-describedby="wz-leave-d"
        onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.key === 'Escape' && onStay()}
        className="sticker flex w-full max-w-md flex-col gap-gutter-sm rounded-xl bg-surface-container-lowest p-gutter-lg outline-none">
        <p id="wz-leave-t" className="font-display text-headline-md italic text-primary">Kaydetmeden çıkılsın mı?</p>
        <p id="wz-leave-d" className="text-body-md text-on-surface-variant">Bu kahve için girdiklerin kaybolur.</p>
        <div className="grid grid-cols-2 gap-gutter-sm">
          <Button variant="tonal" onClick={onStay}>Devam et</Button>
          <Button variant="danger" onClick={onLeave}>Çık</Button>
        </div>
      </div>
    </div>
  );
}

function Field({ label, htmlFor, children }: { label: string; htmlFor: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-gutter-xs">
      <label htmlFor={htmlFor} className="font-label text-label-sm text-on-surface-variant">{label}</label>
      {children}
    </div>
  );
}

function ToggleBtn({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick}
      className={cx('press inline-flex min-h-12 items-center justify-center rounded-full border-2 font-label text-label-lg font-bold',
        on ? 'border-sticker-line bg-action text-on-action' : 'border-outline bg-surface-container-lowest text-primary')}>
      {children}
    </button>
  );
}
