// Kahve ekle (/ben/kahve/yeni) ve düzenle (/ben/kahve/:beanId).
import { useId, useState, type ReactNode } from 'react';
import { useNavigate, useParams } from 'react-router';
import { KeyPhoto } from '../../components/Photo';
import { Button, ButtonLink, Card, Chip, ScreenHeader, cx } from '../../components/ui';
import { Icon } from '../../components/Icon';
import { regions } from '../../content';
import type { Bean, RoastLevel } from '../../content/types';
import { addBean, deleteBean, updateBean } from '../../db/beans';
import { useBean } from '../../hooks/useBeans';
import { TASTE_LABELS } from './BeansSection';
import { processOptions, ROAST_SHORT } from './defaults';
import {
  addNote, applyRegionRoast, beanFormFromBean, defaultsNotice, emptyBeanForm, MAX_NOTE_LEN, removeNote, setAxis, toBean, validateBean,
  type BeanForm,
} from './form';

const inputCls =
  'w-full min-h-12 rounded-lg border-2 border-outline bg-surface-container-lowest px-gutter-md py-gutter-sm font-body text-body-lg text-on-surface placeholder:text-on-surface-variant/70 focus:outline-2 focus:outline-secondary';

const ROASTS: RoastLevel[] = ['light', 'medium', 'dark'];

export function NewBeanScreen() {
  return <BeanFormView initial={emptyBeanForm()} />;
}

export function EditBeanScreen() {
  const { beanId } = useParams();
  const bean = useBean(beanId);
  if (bean === undefined) return <ScreenHeader title="Kahveyi düzenle" back="/ben" />;
  if (bean === null) return <BeanNotFound />;
  return <BeanFormView key={bean.id} initial={beanFormFromBean(bean)} editing={bean} />;
}

function BeanNotFound() {
  return (
    <>
      <ScreenHeader back="/ben" />
      <section className="flex flex-1 flex-col items-center justify-center gap-gutter-md pb-section text-center">
        <KeyPhoto k="misc:bag" alt="" ratio="4/5" className="frame tilt-l w-44 rounded-lg" />
        <h1 className="font-headline text-headline-md text-primary">Bu kahve bulunamadı</h1>
        <p className="text-body-md text-on-surface-variant">Silinmiş olabilir. Kahvelerine dönelim mi?</p>
        <ButtonLink to="/ben">Ben'e dön</ButtonLink>
      </section>
    </>
  );
}

function BeanFormView({ initial, editing }: { initial: BeanForm; editing?: Bean }) {
  const nav = useNavigate();
  const uid = useId();
  const [f, setF] = useState<BeanForm>(initial);
  const [notice, setNotice] = useState<string>();
  const [nameError, setNameError] = useState<string>();
  const [newNote, setNewNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string>();
  const [confirmDelete, setConfirmDelete] = useState(false);

  const regionOrRoast = (regionId: string, roast: RoastLevel) => {
    const { form, applied } = applyRegionRoast(f, regionId, roast);
    setF(form);
    setNotice(applied ? defaultsNotice(regionId, roast) : undefined);
  };

  const processes = [...new Set([...processOptions(f.regionId || undefined), ...(f.process ? [f.process] : [])])];

  function submitNote(e?: { preventDefault(): void }) {
    e?.preventDefault();
    setF((cur) => addNote(cur, newNote));
    setNewNote('');
  }

  async function onSave() {
    const errs = validateBean(f);
    setNameError(errs.name);
    if (errs.name) {
      document.getElementById(`${uid}-name`)?.focus();
      return;
    }
    setSaving(true);
    setSaveError(undefined);
    try {
      if (editing) await updateBean(editing.id, toBean(f));
      else await addBean(toBean(f));
      nav('/ben', { replace: true });
    } catch {
      setSaveError('Kaydedemedim, bir daha dener misin?');
      setSaving(false);
    }
  }

  async function onDelete() {
    if (!editing) return;
    await deleteBean(editing.id);
    nav('/ben', { replace: true });
  }

  return (
    <>
      <ScreenHeader title={editing ? 'Kahveyi düzenle' : 'Kahve ekle'} kicker="Kahvelerim" back="/ben" />
      <form className="flex flex-col gap-gutter-lg pb-section pt-gutter-sm" noValidate onSubmit={(e) => { e.preventDefault(); void onSave(); }}>
        {/* Paket */}
        <section className="flex flex-col gap-gutter-sm" aria-labelledby={`${uid}-pack`}>
          <h2 id={`${uid}-pack`} className="font-display text-[24px] font-semibold italic leading-7 text-primary">Paketin üstünde ne yazıyor?</h2>
          <Field label="Adı" htmlFor={`${uid}-name`}>
            <input id={`${uid}-name`} className={inputCls} value={f.name} maxLength={80} placeholder="Örn. Kenya Nyeri AA" autoComplete="off"
              aria-invalid={!!nameError} aria-describedby={nameError ? `${uid}-name-err` : undefined}
              onChange={(e) => { setF({ ...f, name: e.target.value }); if (nameError) setNameError(validateBean({ ...f, name: e.target.value }).name); }} />
            {nameError && <p id={`${uid}-name-err`} role="alert" className="font-label text-label-sm text-error">{nameError}</p>}
          </Field>
          <Field label="Kavurucu (isteğe bağlı)" htmlFor={`${uid}-roaster`}>
            <input id={`${uid}-roaster`} className={inputCls} value={f.roaster} maxLength={80} placeholder="Örn. mahalledeki kavurucu" autoComplete="off"
              onChange={(e) => setF({ ...f, roaster: e.target.value })} />
          </Field>
        </section>

        {/* Köken */}
        <section className="flex flex-col gap-gutter-sm" aria-labelledby={`${uid}-origin-h`}>
          <h2 id={`${uid}-origin-h`} className="font-display text-[24px] font-semibold italic leading-7 text-primary">Nereden geliyor?</h2>
          <Field label="Bölge" htmlFor={`${uid}-region`}>
            <select id={`${uid}-region`} className={inputCls} value={f.regionId} onChange={(e) => regionOrRoast(e.target.value, f.roast)}>
              {regions.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
              <option value="">Harman / Diğer</option>
            </select>
          </Field>
          <Field label="Köken detayı (isteğe bağlı)" htmlFor={`${uid}-origin`}>
            <input id={`${uid}-origin`} className={inputCls} value={f.origin} maxLength={80} placeholder={f.regionId ? 'Örn. Yirgacheffe, Huila' : 'Örn. ev harmanı'} autoComplete="off"
              onChange={(e) => setF({ ...f, origin: e.target.value })} />
          </Field>

          <fieldset className="flex flex-col gap-gutter-xs">
            <legend className="mb-gutter-xs font-label text-label-sm text-on-surface-variant">İşlem</legend>
            <div className="flex flex-wrap gap-gutter-xs">
              {processes.map((p) => (
                <Chip key={p} selected={f.process === p}
                  onClick={() => setF({ ...f, process: f.process === p ? '' : p, touched: { ...f.touched, process: true } })}>
                  {p}
                </Chip>
              ))}
            </div>
          </fieldset>

          <div className="flex flex-col gap-gutter-xs">
            <span id={`${uid}-roast`} className="font-label text-label-sm text-on-surface-variant">Kavrum</span>
            <div role="radiogroup" aria-labelledby={`${uid}-roast`} className="grid grid-cols-3 gap-gutter-xs rounded-full bg-surface-container p-gutter-xs">
              {ROASTS.map((r, i) => (
                <button key={r} type="button" role="radio" aria-checked={f.roast === r} onClick={() => f.roast !== r && regionOrRoast(f.regionId, r)}
                  className={cx('inline-flex min-h-11 items-center justify-center gap-gutter-xs rounded-full font-label text-label-lg transition duration-state-change',
                    f.roast === r ? 'bg-surface-container-lowest text-primary shadow-sm' : 'text-on-surface-variant')}>
                  <RoastDots level={i + 1} on={f.roast === r} />
                  {ROAST_SHORT[r]}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Tat */}
        <Card as="section" className="flex flex-col gap-gutter-md" >
          <h2 className="font-display text-[24px] font-semibold italic leading-7 text-primary">Tat profili (1–5)</h2>
          {notice && (
            <p role="status" className="rounded-lg bg-secondary-container px-gutter-md py-gutter-sm font-body text-body-md text-on-secondary-container">
              {notice}
            </p>
          )}
          {TASTE_LABELS.map(({ key, label }) => (
            <label key={key} className="flex flex-col gap-gutter-xs">
              <span className="flex items-center justify-between font-label text-label-sm text-primary">
                <span>{label}</span>
                <span className="font-mono tabular-nums">{f.profile[key]}/5</span>
              </span>
              <input type="range" min={1} max={5} step={1} value={f.profile[key]} className="h-8 w-full accent-secondary"
                onChange={(e) => { setF(setAxis(f, key, Number(e.target.value))); setNotice(undefined); }} />
            </label>
          ))}

          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-on-surface-variant">Notalar</span>
            {f.notes.length > 0 ? (
              <ul className="flex flex-wrap gap-gutter-xs">
                {f.notes.map((n) => (
                  <li key={n}>
                    <button type="button" onClick={() => setF(removeNote(f, n))} aria-label={`${n} notasını kaldır`}
                      className="inline-flex min-h-10 items-center gap-gutter-xs rounded-full border-2 border-outline bg-surface-container-lowest pl-gutter-md pr-gutter-sm font-label text-label-lg text-primary hover:bg-surface-container-low">
                      {n}
                      <Icon name="close" className="text-base text-on-surface-variant" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="font-body text-body-md text-on-surface-variant">Paketteki notaları ekleyebilirsin.</p>
            )}
            <div className="flex gap-gutter-xs">
              <label htmlFor={`${uid}-note`} className="sr-only">Yeni nota</label>
              <input id={`${uid}-note`} className={inputCls} value={newNote} maxLength={MAX_NOTE_LEN} placeholder="Örn. kiraz" autoComplete="off" enterKeyHint="done"
                onChange={(e) => setNewNote(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') submitNote(e); }} />
              <Button variant="tonal" onClick={() => submitNote()} disabled={!newNote.trim()} className="min-h-12 shrink-0 px-gutter-md">
                Ekle
              </Button>
            </div>
          </div>
        </Card>

        {editing && (
          <label className="flex min-h-12 items-center justify-between gap-gutter-sm rounded-lg border-2 border-outline bg-surface-container-lowest px-gutter-md">
            <span className="font-label text-label-lg text-primary">Bu paket bitti</span>
            <input type="checkbox" checked={f.finished} onChange={(e) => setF({ ...f, finished: e.target.checked })} className="h-6 w-6 accent-secondary" />
          </label>
        )}

        {saveError && <p role="alert" className="text-center font-label text-label-sm text-error">{saveError}</p>}
        <Button type="submit" block disabled={saving}>
          {saving ? 'Kaydediliyor…' : 'Kaydet'}
        </Button>

        {editing && (confirmDelete ? (
          <div role="alertdialog" aria-labelledby={`${uid}-del`} className="flex flex-col gap-gutter-sm rounded-lg bg-error-container p-gutter-md text-on-error-container">
            <p id={`${uid}-del`} className="font-body text-body-md">“{editing.name}” silinsin mi? Günlükteki kayıtların etkilenmez.</p>
            <div className="grid grid-cols-2 gap-gutter-sm">
              <Button variant="tonal" onClick={() => setConfirmDelete(false)} className="min-h-12">Vazgeç</Button>
              <Button variant="danger" onClick={() => void onDelete()} className="min-h-12 border border-error">Evet, sil</Button>
            </div>
          </div>
        ) : (
          <Button variant="ghost" onClick={() => setConfirmDelete(true)} className="text-error">
            Kahveyi sil
          </Button>
        ))}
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

/** Kavrum seviyesini 1–3 küçük çekirdekle gösterir. */
function RoastDots({ level, on }: { level: number; on: boolean }) {
  return (
    <span aria-hidden="true" className="inline-flex gap-0.5">
      {[1, 2, 3].map((i) => (
        <span key={i} className={cx('h-2 w-1.5 rounded-full', i <= level ? (on ? 'bg-secondary' : 'bg-on-surface-variant') : 'bg-outline-variant')} />
      ))}
    </span>
  );
}
