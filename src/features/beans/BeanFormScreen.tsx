// Kahve ekle (/ben/kahve/yeni) ve düzenle (/ben/kahve/:beanId).
import { useId, useState, type ReactNode } from 'react';
import { useNavigate, useParams } from 'react-router';
import { KeyPhoto } from '../../components/Photo';
import { Button, ButtonLink, Chip, PipScale, ScreenHeader, cx } from '../../components/ui';
import { Icon } from '../../components/Icon';
import { regions } from '../../content';
import type { Bean, RoastLevel } from '../../content/types';
import { addBean, deleteBean, updateBean } from '../../db/beans';
import { useBean } from '../../hooks/useBeans';
import { TASTE_LABELS } from './BeansSection';
import { processOptions, ROAST_SHORT } from './defaults';
import { tasteWord } from '../journal/labels';
import {
  addNote, applyRegionRoast, beanFormFromBean, defaultsNotice, emptyBeanForm, MAX_NOTE_LEN, removeNote, setAxis, toBean, validateBean,
  type BeanForm,
} from './form';

const inputCls = 'field'; // Espresso Noir girdi kutusu (src/styles/global.css)

const ROASTS: RoastLevel[] = ['light', 'medium', 'dark'];
const h2Cls = 'border-b border-hairline pb-3 font-display text-[28px] leading-[1.1] text-on-surface';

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
        <KeyPhoto k="misc:bag" alt="" ratio="4/5" className="w-44 rounded-[24px] border border-hairline" />
        <span className="cap mt-gutter-sm text-accent">Kahvelerim</span>
        <h1 className="font-display text-[36px] leading-none text-on-surface">Bu kahve <em>bulunamadı</em></h1>
        <p className="max-w-[30ch] text-[14px] leading-[1.55] text-muted">Silinmiş olabilir. Kahvelerine dönelim mi?</p>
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
      <ScreenHeader size="lg" title={editing ? <>Kahveyi <em>düzenle</em></> : <>Kahve <em>ekle</em></>} kicker="Kahvelerim" back="/ben" />
      <form className="flex flex-col gap-gutter-xl pb-section pt-gutter-sm" noValidate onSubmit={(e) => { e.preventDefault(); void onSave(); }}>
        {/* Paket */}
        <section className="flex flex-col gap-gutter-sm" aria-labelledby={`${uid}-pack`}>
          <h2 id={`${uid}-pack`} className={h2Cls}>Paketin üstünde <em>ne yazıyor?</em></h2>
          <Field label="Adı" htmlFor={`${uid}-name`}>
            <input id={`${uid}-name`} className={inputCls} value={f.name} maxLength={80} placeholder="Örn. Kenya Nyeri AA" autoComplete="off"
              aria-invalid={!!nameError} aria-describedby={nameError ? `${uid}-name-err` : undefined}
              onChange={(e) => { setF({ ...f, name: e.target.value }); if (nameError) setNameError(validateBean({ ...f, name: e.target.value }).name); }} />
            {nameError && <p id={`${uid}-name-err`} role="alert" className="text-[13px] text-error">{nameError}</p>}
          </Field>
          <Field label="Kavurucu (isteğe bağlı)" htmlFor={`${uid}-roaster`}>
            <input id={`${uid}-roaster`} className={inputCls} value={f.roaster} maxLength={80} placeholder="Örn. mahalledeki kavurucu" autoComplete="off"
              onChange={(e) => setF({ ...f, roaster: e.target.value })} />
          </Field>
        </section>

        {/* Köken */}
        <section className="flex flex-col gap-gutter-sm" aria-labelledby={`${uid}-origin-h`}>
          <h2 id={`${uid}-origin-h`} className={h2Cls}>Nereden <em>geliyor?</em></h2>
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

          <fieldset className="flex flex-col gap-2">
            <legend className="mb-2 text-[13px] font-medium text-text-2">İşlem</legend>
            <div className="flex flex-wrap gap-2">
              {processes.map((p) => (
                <Chip key={p} size="sm" selected={f.process === p}
                  onClick={() => setF({ ...f, process: f.process === p ? '' : p, touched: { ...f.touched, process: true } })}>
                  {p}
                </Chip>
              ))}
            </div>
          </fieldset>

          <div className="flex flex-col gap-2">
            <span id={`${uid}-roast`} className="text-[13px] font-medium text-text-2">Kavrum</span>
            <div role="radiogroup" aria-labelledby={`${uid}-roast`} className="grid grid-cols-3 gap-1 rounded-full border border-hairline bg-raised p-1">
              {ROASTS.map((r, i) => (
                <button key={r} type="button" role="radio" aria-checked={f.roast === r} onClick={() => f.roast !== r && regionOrRoast(f.regionId, r)}
                  className={cx('inline-flex min-h-11 items-center justify-center gap-2 rounded-full text-[14px] font-medium transition-colors duration-state-change',
                    f.roast === r ? 'bg-raised-3 text-on-surface shadow-[inset_0_0_0_1px_var(--color-line)]' : 'text-muted hover:text-on-surface')}>
                  <RoastDots level={i + 1} on={f.roast === r} />
                  {ROAST_SHORT[r]}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Tat */}
        <section className="flex flex-col gap-gutter-md" aria-labelledby={`${uid}-taste-h`}>
          <h2 id={`${uid}-taste-h`} className={h2Cls}>Tadı <em>nasıl?</em></h2>
          {notice && (
            <p role="status" className="rounded-[16px] border border-accent/40 bg-accent-soft px-gutter-md py-3 text-[13px] leading-[1.5] text-on-surface">
              {notice}
            </p>
          )}
          {TASTE_LABELS.map(({ key, label }) => (
            <PipScale key={key} label={label} value={f.profile[key]} valueLabel={tasteWord(key, f.profile[key])}
              onChange={(v) => { setF(setAxis(f, key, v)); setNotice(undefined); }} />
          ))}

          <div className="mt-gutter-sm flex flex-col gap-2">
            <span className="text-[13px] font-medium text-text-2">Notalar</span>
            {f.notes.length > 0 ? (
              <ul className="flex flex-wrap gap-2">
                {f.notes.map((n) => (
                  <li key={n}>
                    <button type="button" onClick={() => setF(removeNote(f, n))} aria-label={`${n} notasını kaldır`}
                      className="press inline-flex min-h-10 items-center gap-1.5 rounded-full border border-accent bg-accent-soft pl-4 pr-3 text-[14px] font-medium text-on-surface hover:border-accent-hi">
                      {n}
                      <Icon name="close" className="text-base text-muted" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[13px] text-muted">Paketteki notaları ekleyebilirsin.</p>
            )}
            <div className="flex gap-2">
              <label htmlFor={`${uid}-note`} className="sr-only">Yeni nota</label>
              <input id={`${uid}-note`} className={inputCls} value={newNote} maxLength={MAX_NOTE_LEN} placeholder="Örn. kiraz" autoComplete="off" enterKeyHint="done"
                onChange={(e) => setNewNote(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') submitNote(e); }} />
              <Button variant="outline" onClick={() => submitNote()} disabled={!newNote.trim()} className="min-h-[52px] shrink-0 px-gutter-md">
                Ekle
              </Button>
            </div>
          </div>
        </section>

        {editing && (
          <label className="flex min-h-14 cursor-pointer items-center justify-between gap-gutter-sm border-y border-hairline">
            <span className="text-[15px] text-on-surface">Bu paket bitti</span>
            <input type="checkbox" checked={f.finished} onChange={(e) => setF({ ...f, finished: e.target.checked })} className="h-6 w-6" />
          </label>
        )}

        {saveError && <p role="alert" className="text-center text-[13px] text-error">{saveError}</p>}
        <Button type="submit" block disabled={saving}>
          {saving ? 'Kaydediliyor…' : 'Kaydet'}
        </Button>

        {editing && (confirmDelete ? (
          <div role="alertdialog" aria-labelledby={`${uid}-del`} className="flex flex-col gap-3 rounded-[24px] border border-error/40 bg-raised p-gutter-lg">
            <p id={`${uid}-del`} className="text-[15px] leading-[1.5] text-on-surface">“{editing.name}” silinsin mi? <span className="text-muted">Günlükteki kayıtların etkilenmez.</span></p>
            <div className="grid grid-cols-2 gap-2.5">
              <Button variant="outline" onClick={() => setConfirmDelete(false)}>Vazgeç</Button>
              <Button variant="danger" onClick={() => void onDelete()}>Evet, sil</Button>
            </div>
          </div>
        ) : (
          <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(true)} className="self-center text-error">
            Kahveyi sil
          </Button>
        ))}
      </form>
    </>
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

/** Kavrum seviyesini 1–3 küçük çekirdekle gösterir. */
function RoastDots({ level, on }: { level: number; on: boolean }) {
  return (
    <span aria-hidden="true" className="inline-flex gap-0.5">
      {[1, 2, 3].map((i) => (
        <span key={i} className={cx('h-2 w-1.5 rounded-full', i <= level ? (on ? 'bg-accent' : 'bg-muted') : 'bg-line')} />
      ))}
    </span>
  );
}
