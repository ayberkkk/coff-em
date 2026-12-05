// Kayıt detayı: /gunluk/:entryId
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router';
import { FillCup } from '../../components/FillCup';
import { Button, ButtonLink, IconButton, ScreenHeader, Stars, cx } from '../../components/ui';
import { Icon } from '../../components/Icon';
import { getDrink, getRecipe } from '../../content';
import { KeyPhoto, Photo, drinkPhoto } from '../../components/Photo';
import type { Entry } from '../../content/types';
import { deleteEntry, updateEntry } from '../../db/entries';
import { useEntry } from '../../hooks/useEntries';
import { EntryNotFound, type CupCelebration } from './EntryFormScreen';
import { flavorLabel, placeLabel, regionName } from './labels';
import { fullDateLabel, timeLabel } from './list';
import { SectionTitle, TasteBars } from './parts';
import { usePhotoUrl } from './usePhotoUrl';

export function EntryDetailScreen() {
  const { entryId } = useParams();
  const entry = useEntry(entryId);
  if (entry === undefined) return <ScreenHeader back="/gunluk" />;
  if (entry === null) return <EntryNotFound />;
  return <EntryDetail entry={entry} />;
}

function EntryDetail({ entry }: { entry: Entry }) {
  const nav = useNavigate();
  const photoUrl = usePhotoUrl(entry.photoId);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const drink = entry.drinkId ? getDrink(entry.drinkId) : undefined;
  const recipe = entry.recipeId ? getRecipe(entry.recipeId) : undefined;
  const region = regionName(entry.regionId);

  const toggle = (k: 'favorite' | 'neverAgain') => {
    const on = !entry[k];
    void updateEntry(entry.id, k === 'favorite'
      ? { favorite: on, ...(on ? { neverAgain: false } : {}) }
      : { neverAgain: on, ...(on ? { favorite: false } : {}) });
  };

  async function onDelete() {
    setBusy(true);
    await deleteEntry(entry.id);
    nav('/gunluk', { replace: true });
  }

  const media = photoUrl ?? drinkPhoto(entry.drinkId);
  const edit = () => nav(`/gunluk/${entry.id}/duzenle`, { state: { fromDetail: true } });

  return (
    <>
      {/* Tam genişlik fotoğraf; altı zemine erir, ad ve puan üstünde */}
      <div className="photo-fade relative -mx-page-margin -mt-[env(safe-area-inset-top)] h-[calc(440px+env(safe-area-inset-top))] shrink-0">
        <div className="absolute inset-0">
          <Photo src={media} alt={photoUrl ? entry.name : ''} ratio="none" priority className="h-full w-full" />
        </div>
        <div className="over-abs inset-x-5 top-[calc(env(safe-area-inset-top)+20px)] flex items-center justify-between">
          <IconButton icon="arrow_back" label="Geri" variant="glass" onClick={() => nav('/gunluk')} />
          <IconButton icon="edit" label="Düzenle" variant="glass" onClick={edit} />
        </div>
        <header className="over-abs inset-x-page-margin bottom-gutter-md flex flex-col gap-3">
          <span className="cap truncate text-accent">{drink?.name ?? 'Günlük'} · {placeLabel(entry)}</span>
          <h1 className="font-display text-[46px] leading-[0.95] tracking-[-0.01em] text-on-surface text-balance">{entry.name}</h1>
          <div className="flex flex-wrap items-center gap-3 text-[13px] text-text-2">
            <Stars value={entry.rating} size="text-[18px]" />
            <span className="h-3 w-px bg-line" aria-hidden="true" />
            <span>{fullDateLabel(entry.createdAt)} · <span className="tabular-nums">{timeLabel(entry.createdAt)}</span></span>
          </div>
        </header>
      </div>

      <article className="flex flex-col gap-gutter-xl pb-section pt-gutter-lg">
        <CupBanner />

        <div className="grid grid-cols-2 gap-2.5">
          <button type="button" aria-pressed={entry.favorite} onClick={() => toggle('favorite')}
            className={cx('press inline-flex min-h-12 items-center justify-center gap-2 rounded-full border text-[15px] font-medium',
              entry.favorite ? 'border-accent bg-accent-soft text-on-surface' : 'border-line text-on-surface hover:border-muted')}>
            <Icon name="favorite" filled={entry.favorite} className={cx('text-xl', entry.favorite && 'text-accent')} />
            Favori
          </button>
          <button type="button" aria-pressed={entry.neverAgain} onClick={() => toggle('neverAgain')}
            className={cx('press inline-flex min-h-12 items-center justify-center gap-2 rounded-full border text-[15px] font-medium',
              entry.neverAgain ? 'border-error bg-error-container text-on-error-container' : 'border-line text-error hover:border-muted')}>
            Bir daha asla
          </button>
        </div>

        {entry.taste && (
          <section className="flex flex-col gap-gutter-md" aria-labelledby="ed-taste">
            <SectionTitle id="ed-taste">Tat <em>profili</em></SectionTitle>
            <TasteBars taste={entry.taste} />
          </section>
        )}

        {entry.tags.length > 0 && (
          <section className="flex flex-col gap-3" aria-labelledby="ed-tags">
            <h2 id="ed-tags" className="cap text-muted">Tat notaları</h2>
            <ul className="flex flex-wrap gap-2">
              {entry.tags.map((t) => (
                <li key={t} className="inline-flex min-h-9 items-center rounded-full border border-accent bg-accent-soft px-[14px] text-[13px] font-medium text-on-surface">{flavorLabel(t)}</li>
              ))}
            </ul>
          </section>
        )}

        {entry.note && (
          <section className="flex flex-col gap-3" aria-labelledby="ed-note">
            <h2 id="ed-note" className="cap text-muted">Notun</h2>
            <p className="whitespace-pre-line font-display text-[24px] leading-[1.25] text-on-surface">“{entry.note}”</p>
          </section>
        )}

        <dl className="hairline-list flex flex-col border-y border-hairline">
          <Row label="Yer">{placeLabel(entry)}</Row>
          {drink && <Row label="İçecek">{drink.name}</Row>}
          {recipe && (
            <Row label="Tarif">
              <Link to={`/rehber/tarif/${recipe.id}`} className="flex items-center gap-3 text-on-surface underline decoration-line underline-offset-4 hover:decoration-accent">
                <KeyPhoto k={`equipment:${recipe.equipment}`} alt="" ratio="1/1" className="-my-1 w-10 shrink-0 rounded-full border border-line" />
                <span className="min-w-0">{recipe.name}</span>
              </Link>
            </Row>
          )}
          {entry.bean && <Row label="Çekirdek">{entry.bean}</Row>}
          {region && <Row label="Bölge">{region}</Row>}
          <Row label="Kafein"><span className="font-display text-[20px] tabular-nums">{entry.caffeineMg}</span> <span className="text-muted">mg</span></Row>
        </dl>

        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-3 gap-2">
            <ButtonLink to={`/gunluk/${entry.id}/duzenle`} state={{ fromDetail: true }} variant="outline" size="sm" icon="edit" className="px-2">Düzenle</ButtonLink>
            <ButtonLink to={`/gunluk/${entry.id}/paylas`} variant="outline" size="sm" icon="share" className="px-2">Paylaş</ButtonLink>
            <Button variant="danger" size="sm" icon="delete" onClick={() => setConfirming(true)} aria-expanded={confirming} className="px-2">Sil</Button>
          </div>
          {confirming && (
            <DeleteConfirm busy={busy} onCancel={() => setConfirming(false)} onConfirm={() => void onDelete()} />
          )}
        </div>
      </article>
    </>
  );
}

/** Kayıttan hemen sonra: "Kupan doluyor: 2/3" (yalnızca bir kez; geçmiş durumu temizlenir). */
function CupBanner() {
  const location = useLocation();
  const nav = useNavigate();
  const [cup, setCup] = useState<CupCelebration | undefined>(() => (location.state as { cup?: CupCelebration } | null)?.cup);
  const [level, setLevel] = useState(() => cup?.before ?? 0);
  useEffect(() => {
    if (!cup) return;
    // Yenileyince/geri gelince tekrar çıkmasın
    nav(`${location.pathname}${location.search}`, { replace: true, state: null });
    const t = window.setTimeout(() => setLevel(cup.after), 350);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (!cup) return null;
  const full = cup.after >= cup.max;
  const left = cup.max - cup.after;
  return (
    <div role="status" className="relative flex items-center gap-gutter-md border-y border-hairline py-gutter-md pr-11">
      <FillCup value={level / cup.max} now={level} max={cup.max} size={64} label="Zevk profili kupası" />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="cap text-accent">Zevk profilin</span>
        <p className="font-display text-[24px] leading-[1.1] text-on-surface">
          {full ? <>Kupan <em>doldu.</em></> : <>Kupan doluyor <em className="tabular-nums">{cup.after}/{cup.max}</em></>}
        </p>
        <p className="text-[13px] leading-[1.5] text-muted">
          {full ? 'Zevk profilin hazır; Ben sekmesinde seni bekliyor.' : `${left} tadı işaretli kayıt daha, zevkin çıkıyor.`}
        </p>
        {full && <Link to="/ben" className="inline-flex min-h-11 items-center self-start text-[14px] font-medium text-accent underline underline-offset-4">Zevk profilini gör</Link>}
      </div>
      <IconButton icon="close" label="Kapat" onClick={() => setCup(undefined)} className="absolute right-0 top-2" />
    </div>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-h-14 items-center gap-gutter-md py-3">
      <dt className="cap w-24 shrink-0 text-muted">{label}</dt>
      <dd className="min-w-0 flex-1 text-[15px] text-on-surface">{children}</dd>
    </div>
  );
}

function DeleteConfirm({ busy, onCancel, onConfirm }: { busy: boolean; onCancel: () => void; onConfirm: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.focus();
    ref.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, []);
  return (
    <div ref={ref} tabIndex={-1} role="alertdialog" aria-labelledby="del-title" aria-describedby="del-desc"
      onKeyDown={(e) => e.key === 'Escape' && onCancel()}
      className="flex flex-col gap-2 rounded-[24px] border border-error/40 bg-raised p-gutter-lg outline-none">
      <p id="del-title" className="font-display text-[26px] leading-[1.1] text-on-surface">Bu kaydı <em>silelim mi?</em></p>
      <p id="del-desc" className="text-[14px] text-muted">Silince geri getiremeyiz.</p>
      <div className="mt-gutter-sm grid grid-cols-2 gap-2.5">
        <Button variant="outline" onClick={onCancel} disabled={busy}>Vazgeç</Button>
        <button type="button" onClick={onConfirm} disabled={busy}
          className="press inline-flex min-h-[56px] items-center justify-center rounded-full bg-error px-gutter-lg text-[15px] font-semibold text-on-error hover:brightness-95 disabled:opacity-50">
          Evet, sil
        </button>
      </div>
    </div>
  );
}
