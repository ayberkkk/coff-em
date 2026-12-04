// Kayıt detayı: /gunluk/:entryId
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { Button, ButtonLink, Card, IconButton, ScreenHeader, Stars, cx } from '../../components/ui';
import { Icon } from '../../components/Icon';
import { getDrink, getRecipe } from '../../content';
import { DrinkArt } from '../../art/DrinkArt';
import { SceneArt } from '../../art/SceneArt';
import type { Entry } from '../../content/types';
import { deleteEntry, updateEntry } from '../../db/entries';
import { useEntry } from '../../hooks/useEntries';
import { EntryNotFound } from './EntryFormScreen';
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

  return (
    <>
      <ScreenHeader back="/gunluk" kicker="Günlük"
        right={<IconButton icon="edit" label="Düzenle" onClick={() => nav(`/gunluk/${entry.id}/duzenle`)} />} />

      <article className="flex flex-col gap-gutter-lg pb-section">
        <div className="aspect-[4/3] overflow-hidden rounded-xl border border-sticker-line ">
          {photoUrl ? (
            <img src={photoUrl} alt={entry.name} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-[radial-gradient(circle_at_30%_25%,var(--art-paper),var(--art-latte)_55%,var(--art-land))]">
              <DrinkArt id={entry.drinkId ?? ''} size={160} />
            </div>
          )}
        </div>

        <header className="flex flex-col gap-gutter-xs">
          <h1 className="zine-title text-[34px]">{entry.name}</h1>
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <Stars value={entry.rating} />
            <span className="font-label text-label-sm text-on-surface-variant">
              {fullDateLabel(entry.createdAt)} · <span className="tabular-nums">{timeLabel(entry.createdAt)}</span>
            </span>
          </div>
        </header>

        <div className="grid grid-cols-2 gap-gutter-sm">
          <button type="button" aria-pressed={entry.favorite} onClick={() => toggle('favorite')}
            className={cx('press inline-flex min-h-12 items-center justify-center gap-gutter-xs rounded-full border font-label text-label-lg font-bold',
              entry.favorite ? 'border-action bg-action text-on-action' : 'border-outline bg-surface-container-lowest text-primary')}>
            <Icon name="favorite" filled={entry.favorite} className="text-xl" />
            Favori
          </button>
          <button type="button" aria-pressed={entry.neverAgain} onClick={() => toggle('neverAgain')}
            className={cx('press inline-flex min-h-12 items-center justify-center gap-gutter-xs rounded-full border font-label text-label-lg font-bold',
              entry.neverAgain ? 'border-error bg-error-container text-on-error-container ' : 'border-outline bg-surface-container-lowest text-error')}>
            Bir daha asla
          </button>
        </div>

        {entry.tags.length > 0 && (
          <section className="flex flex-col gap-gutter-sm">
            <SectionTitle>Tat notaları</SectionTitle>
            <ul className="flex flex-wrap gap-gutter-xs">
              {entry.tags.map((t) => (
                <li key={t} className="rounded-full bg-surface-container-high px-gutter-md py-gutter-xs font-label text-label-sm text-primary">{flavorLabel(t)}</li>
              ))}
            </ul>
          </section>
        )}

        {entry.taste && (
          <Card as="section" className="flex flex-col gap-gutter-md">
            <SectionTitle>Tat profili</SectionTitle>
            <TasteBars taste={entry.taste} />
          </Card>
        )}

        {entry.note && (
          <Card as="section" className="flex flex-col gap-gutter-xs bg-surface-container-low">
            <SectionTitle>Notun</SectionTitle>
            <p className="whitespace-pre-line text-body-lg text-on-surface">{entry.note}</p>
          </Card>
        )}

        <Card as="section">
          <dl className="flex flex-col divide-y divide-outline-variant">
            <Row label="Yer">{placeLabel(entry)}</Row>
            {drink && <Row label="İçecek">{drink.name}</Row>}
            {recipe && (
              <Row label="Tarif">
                <Link to={`/rehber/tarif/${recipe.id}`} className="flex items-center gap-gutter-sm underline decoration-outline-variant underline-offset-4 hover:decoration-primary">
                  <span className="art-plate -my-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-full"><SceneArt id={`equipment:${recipe.equipment}`} size={36} /></span>
                  <span className="min-w-0">{recipe.name}</span>
                </Link>
              </Row>
            )}
            {entry.bean && <Row label="Çekirdek">{entry.bean}</Row>}
            {region && <Row label="Bölge">{region}</Row>}
            <Row label="Kafein"><span className="font-mono tabular-nums">{entry.caffeineMg} mg</span></Row>
          </dl>
        </Card>

        <div className="flex flex-col gap-gutter-sm">
          <ButtonLink to={`/gunluk/${entry.id}/paylas`} block>Paylaş</ButtonLink>
          <ButtonLink to={`/gunluk/${entry.id}/duzenle`} variant="tonal" block>Düzenle</ButtonLink>
          {confirming ? (
            <DeleteConfirm busy={busy} onCancel={() => setConfirming(false)} onConfirm={() => void onDelete()} />
          ) : (
            <button type="button" onClick={() => setConfirming(true)}
              className="inline-flex min-h-[56px] w-full items-center justify-center rounded-full font-label text-label-lg text-error transition duration-state-change hover:bg-error-container">
              Sil
            </button>
          )}
        </div>
      </article>
    </>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-h-11 items-center gap-gutter-sm py-gutter-sm first:pt-0 last:pb-0">
      <dt className="w-24 shrink-0 font-mono text-[11px] uppercase tracking-wider text-on-surface-variant">{label}</dt>
      <dd className="min-w-0 flex-1 text-body-md text-on-surface">{children}</dd>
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
      className="flex flex-col gap-gutter-sm rounded-xl border border-error/40 bg-error-container p-gutter-md outline-none">
      <p id="del-title" className="font-title text-title-md text-on-error-container">Bu kaydı silelim mi?</p>
      <p id="del-desc" className="text-body-md text-on-error-container">Silince geri getiremeyiz.</p>
      <div className="grid grid-cols-2 gap-gutter-sm">
        <Button variant="tonal" onClick={onCancel} disabled={busy}>Vazgeç</Button>
        <button type="button" onClick={onConfirm} disabled={busy}
          className="inline-flex min-h-[56px] items-center justify-center gap-gutter-sm rounded-full bg-error px-gutter-lg font-label text-label-lg text-on-error transition duration-state-change hover:brightness-95 active:scale-[0.98] disabled:opacity-50">
          Evet, sil
        </button>
      </div>
    </div>
  );
}
