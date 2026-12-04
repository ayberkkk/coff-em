// "Nasıl oldu?" — yeni kayıt (/gunluk/yeni) ve düzenleme (/gunluk/:id/duzenle).
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { SpotArt } from '../../art/SpotArt';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { Button, ButtonLink, Card, ScreenHeader, StarInput, cx } from '../../components/ui';
import { Icon } from '../../components/Icon';
import { drinks, getRecipe, regions } from '../../content';
import type { Entry, TasteVector } from '../../content/types';
import { addEntry, updateEntry } from '../../db/entries';
import { useEntry } from '../../hooks/useEntries';
import { compressPhoto, savePhoto } from '../../lib/journal-photo';
import {
  formFromEntry, formFromQuery, pickDrink, toEntry, toggleFavorite, toggleNeverAgain, validate,
  DEFAULT_TASTE, type EntryForm, type FormErrors,
} from './form';
import { TASTE_AXES } from './labels';
import { FieldError, SectionTitle, inputCls } from './parts';
import { usePhotoUrl } from './usePhotoUrl';
import { MyBeanPicker } from '../beans/MyBeanPicker';
import { FlavorWheel } from './FlavorWheel';
import { applyBeanToEntryForm } from '../beans/journal';

export function NewEntryScreen() {
  const [params] = useSearchParams();
  const initial = formFromQuery({ recipe: params.get('recipe'), drink: params.get('drink') });
  return <EntryFormView key={params.toString()} initial={initial} />;
}

export function EditEntryScreen() {
  const { entryId } = useParams();
  const entry = useEntry(entryId);
  if (entry === undefined) return <ScreenHeader title="Düzenle" />;
  if (entry === null) return <EntryNotFound />;
  return <EntryFormView key={entry.id} initial={formFromEntry(entry)} editing={entry} />;
}

export function EntryNotFound() {
  return (
    <>
      <ScreenHeader back="/gunluk" />
      <section className="flex flex-1 flex-col items-center justify-center gap-gutter-md pb-section text-center">
        <SpotArt name="not-found" className="art-plate w-48 rounded-lg p-gutter-xs " />
        <h1 className="font-headline text-headline-md text-primary">Bu kayıt bulunamadı</h1>
        <p className="text-body-md text-on-surface-variant">Silinmiş ya da hiç olmamış olabilir. Günlüğüne dönüp bakalım mı?</p>
        <ButtonLink to="/gunluk">Günlüğe dön</ButtonLink>
      </section>
    </>
  );
}

type NewPhoto = { blob: Blob; url: string };

function EntryFormView({ initial, editing }: { initial: EntryForm; editing?: Entry }) {
  const nav = useNavigate();
  const uid = useId();
  const [f, setF] = useState<EntryForm>(initial);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string>();
  const [newPhoto, setNewPhoto] = useState<NewPhoto>();
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState<string>();
  const fileRef = useRef<HTMLInputElement>(null);
  const existingUrl = usePhotoUrl(newPhoto ? undefined : f.photoId);
  const photoUrl = newPhoto?.url ?? existingUrl;
  const recipe = f.recipeId ? getRecipe(f.recipeId) : undefined;

  // Yeni fotoğrafın önizleme URL'sini bırak
  useEffect(() => () => { if (newPhoto) URL.revokeObjectURL(newPhoto.url); }, [newPhoto]);

  const update = (next: EntryForm) => {
    setF(next);
    if (submitted) setErrors(validate(next));
  };
  const set = <K extends keyof EntryForm>(k: K, v: EntryForm[K]) => update({ ...f, [k]: v });
  const setTaste = (k: keyof TasteVector, v: number) => update({ ...f, tasteOn: true, taste: { ...f.taste, [k]: v } });

  async function onPickPhoto(file: File | undefined) {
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
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  function removePhoto() {
    setNewPhoto(undefined);
    set('photoId', undefined);
  }

  async function onSave() {
    setSubmitted(true);
    const errs = validate(f);
    setErrors(errs);
    if (Object.keys(errs).length) {
      const first = (['rating', 'name', 'caffeineMg'] as const).find((k) => errs[k]);
      document.getElementById(`${uid}-${first}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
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
      nav(`/gunluk/${id}`, { replace: true });
    } catch {
      setSaveError('Kaydedemedim, bir daha dener misin?');
      setSaving(false);
    }
  }

  const errCount = Object.keys(errors).length;

  return (
    <>
      <ScreenHeader title={editing ? 'Düzenle' : 'Nasıl oldu?'} kicker={editing ? 'Nasıl oldu?' : undefined} />
      <form className="flex flex-col gap-gutter-lg pb-section pt-gutter-sm" noValidate onSubmit={(e) => { e.preventDefault(); void onSave(); }}>
        {/* Büyük puan */}
        <Card as="section" className="flex flex-col items-center gap-gutter-sm p-gutter-lg">
          <span id={`${uid}-rating`} className="text-center font-label text-label-sm text-on-surface-variant">
            {(recipe?.name ?? f.name.trim()) || 'Kahven'} · Puanın
          </span>
          <StarInput value={f.rating} onChange={(v) => set('rating', v)} size="text-display-lg-mobile" />
          <FieldError id={`${uid}-rating-err`}>{errors.rating}</FieldError>
        </Card>

        {/* Ne içtin? */}
        <section className="flex flex-col gap-gutter-sm" aria-labelledby={`${uid}-what`}>
          <SectionTitle id={`${uid}-what`}>Ne içtin?</SectionTitle>
          <Field label="İçecek" htmlFor={`${uid}-drink`}>
            <select id={`${uid}-drink`} className={inputCls} value={f.drinkId} onChange={(e) => update(pickDrink(f, e.target.value))}>
              {drinks.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              <option value="">Diğer</option>
            </select>
          </Field>
          <Field label="Adı" htmlFor={`${uid}-name`}>
            <input id={`${uid}-name`} className={inputCls} value={f.name} maxLength={80} placeholder="Örn. Sabah V60'ı"
              aria-invalid={!!errors.name} aria-describedby={errors.name ? `${uid}-name-err` : undefined}
              onChange={(e) => set('name', e.target.value)} />
            <FieldError id={`${uid}-name-err`}>{errors.name}</FieldError>
          </Field>
          <Field label="Kafein" htmlFor={`${uid}-caffeineMg`}>
            <div className="relative">
              <input id={`${uid}-caffeineMg`} className={cx(inputCls, 'pr-14 font-mono tabular-nums')} inputMode="numeric" pattern="[0-9]*"
                value={f.caffeineMg} placeholder="0"
                aria-invalid={!!errors.caffeineMg} aria-describedby={errors.caffeineMg ? `${uid}-caf-err` : undefined}
                onChange={(e) => set('caffeineMg', e.target.value.replace(/[^\d]/g, ''))} />
              <span className="pointer-events-none absolute right-gutter-md top-1/2 -translate-y-1/2 font-mono text-mono-sm text-on-surface-variant">mg</span>
            </div>
            <FieldError id={`${uid}-caf-err`}>{errors.caffeineMg}</FieldError>
          </Field>
        </section>

        {/* Tat profili (isteğe bağlı) */}
        <Card as="section" className="flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between gap-gutter-sm">
            <SectionTitle>Tat profili (1–5)</SectionTitle>
            {f.tasteOn && (
              <button type="button" className="min-h-11 rounded-full px-gutter-md font-label text-label-sm text-on-surface-variant hover:bg-surface-container"
                onClick={() => update({ ...f, tasteOn: false, taste: { ...DEFAULT_TASTE } })}>
                Kaldır
              </button>
            )}
          </div>
          {f.tasteOn ? (
            TASTE_AXES.map(({ key, label }) => (
              <label key={key} className="flex flex-col gap-gutter-xs">
                <span className="flex justify-between font-label text-label-sm text-primary">
                  <span>{label}</span><span className="font-mono tabular-nums">{f.taste[key]}/5</span>
                </span>
                <input type="range" min={1} max={5} step={1} value={f.taste[key]} className="h-8 w-full accent-secondary"
                  onChange={(e) => setTaste(key, Number(e.target.value))} />
              </label>
            ))
          ) : (
            <>
              <p className="text-body-md text-on-surface-variant">İstersen asidite, gövde, tatlılık ve acılığı da not et; zevk profilin daha iyi oturur.</p>
              <Button variant="tonal" onClick={() => set('tasteOn', true)}>Tat notu ekle</Button>
            </>
          )}
        </Card>

        {/* Tat notaları */}
        <section className="flex flex-col gap-gutter-sm">
          <SectionTitle>Tat notaları</SectionTitle>
          <p className="text-body-md text-on-surface-variant">Hangi tatları aldın? Çarktan dokunarak seç.</p>
          <FlavorWheel value={f.tags} onChange={(tags) => update({ ...f, tags })} className="art-plate mx-auto rounded-full p-gutter-xs " />
        </section>

        {/* Fotoğraf + not */}
        <section className="flex flex-col gap-gutter-sm">
          <div className="grid grid-cols-3 gap-gutter-sm">
            {photoUrl ? (
              <div className="relative h-28 overflow-hidden rounded-lg border border-outline-variant">
                <img src={photoUrl} alt="Seçtiğin fotoğraf" className="h-full w-full object-cover" />
                <button type="button" onClick={removePhoto} aria-label="Fotoğrafı kaldır"
                  className="absolute right-1 top-1 inline-flex h-9 w-9 items-center justify-center rounded-full bg-inverse-surface/80 text-inverse-on-surface">
                  <Icon name="close" className="text-lg" />
                </button>
              </div>
            ) : (
              <label className={cx('flex h-28 cursor-pointer flex-col items-center justify-center gap-gutter-xs rounded-lg border border-dashed border-outline bg-surface-container-low text-on-surface-variant focus-within:outline-2 focus-within:outline-secondary',
                photoBusy && 'opacity-60')}>
                <span className="font-label text-label-sm">{photoBusy ? 'Hazırlanıyor…' : 'Fotoğraf ekle'}</span>
                <input ref={fileRef} type="file" accept="image/*" capture="environment" className="sr-only" disabled={photoBusy}
                  onChange={(e) => void onPickPhoto(e.target.files?.[0])} />
              </label>
            )}
            <label className="col-span-2 flex">
              <span className="sr-only">Not</span>
              <textarea rows={4} maxLength={1000} placeholder="Kısa notun..." value={f.note} onChange={(e) => set('note', e.target.value)}
                className="h-28 w-full resize-none slab rounded-lg bg-surface-container-lowest p-gutter-sm font-body text-body-md text-on-surface placeholder:text-on-surface-variant/70 focus:outline-2 focus:outline-secondary" />
            </label>
          </div>
          {photoError && <p role="alert" className="font-label text-label-sm text-error">{photoError}</p>}
        </section>

        {/* Nerede? */}
        <section className="flex flex-col gap-gutter-sm" aria-labelledby={`${uid}-where`}>
          <SectionTitle id={`${uid}-where`}>Nerede?</SectionTitle>
          <div className="grid grid-cols-2 gap-gutter-sm" role="group" aria-labelledby={`${uid}-where`}>
            <ToggleBtn on={f.placeKind === 'home'} onClick={() => set('placeKind', 'home')}>Evde</ToggleBtn>
            <ToggleBtn on={f.placeKind === 'cafe'} onClick={() => set('placeKind', 'cafe')}>Kafede</ToggleBtn>
          </div>
          {f.placeKind === 'cafe' && (
            <Field label="Kafenin adı" htmlFor={`${uid}-cafe`}>
              <input id={`${uid}-cafe`} className={inputCls} value={f.cafeName} maxLength={60} placeholder="Örn. Petra"
                onChange={(e) => set('cafeName', e.target.value)} />
            </Field>
          )}
        </section>

        {/* Çekirdek */}
        <section className="flex flex-col gap-gutter-sm" aria-labelledby={`${uid}-bean`}>
          <SectionTitle id={`${uid}-bean`}>Çekirdek <span className="font-label text-label-sm text-on-surface-variant">(isteğe bağlı)</span></SectionTitle>
          <MyBeanPicker id={`${uid}-mybean`} onPick={(b) => update(applyBeanToEntryForm(f, b))} />
          <Field label="Çekirdek / kavurucu" htmlFor={`${uid}-beanin`}>
            <input id={`${uid}-beanin`} className={inputCls} value={f.bean} maxLength={80} placeholder="Örn. Yirgacheffe, açık kavrum"
              onChange={(e) => set('bean', e.target.value)} />
          </Field>
          <Field label="Bölge" htmlFor={`${uid}-region`}>
            <select id={`${uid}-region`} className={inputCls} value={f.regionId} onChange={(e) => set('regionId', e.target.value)}>
              <option value="">Bilmiyorum / boş</option>
              {regions.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
            </select>
          </Field>
        </section>

        {/* Favori / Bir daha asla */}
        <div className="grid grid-cols-2 gap-gutter-sm">
          <button type="button" aria-pressed={f.favorite} onClick={() => update(toggleFavorite(f))}
            className={cx('press inline-flex min-h-12 items-center justify-center gap-gutter-xs rounded-full border font-label text-label-lg font-bold',
              f.favorite ? 'border-action bg-action text-on-action' : 'border-outline bg-surface-container-lowest text-primary')}>
            <Icon name="favorite" filled={f.favorite} className="text-xl" />
            Favori
          </button>
          <button type="button" aria-pressed={f.neverAgain} onClick={() => update(toggleNeverAgain(f))}
            className={cx('press min-h-12 rounded-full border font-label text-label-lg font-bold',
              f.neverAgain ? 'border-error bg-error-container text-on-error-container ' : 'border-outline bg-surface-container-lowest text-error')}>
            Bir daha asla
          </button>
        </div>

        {submitted && errCount > 0 && (
          <p role="alert" className="text-center font-label text-label-sm text-error">Kaydetmeden önce yukarıdaki {errCount === 1 ? 'alanı' : 'alanları'} tamamla.</p>
        )}
        {saveError && <p role="alert" className="text-center font-label text-label-sm text-error">{saveError}</p>}
        <Button type="submit" block disabled={saving || photoBusy}>
          {saving ? 'Kaydediliyor…' : 'Kaydet'}
        </Button>
      </form>
    </>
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
      className={cx('press inline-flex min-h-12 items-center justify-center rounded-full border font-label text-label-lg font-bold',
        on ? 'border-sticker-line bg-action text-on-action ' : 'border-outline bg-surface-container-lowest text-primary')}>
      {children}
    </button>
  );
}
