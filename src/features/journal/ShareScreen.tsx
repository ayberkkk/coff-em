// Paylaşım kartı: /gunluk/:entryId/paylas
import { useEffect, useState } from 'react';
import { useParams } from 'react-router';
import { Button, ScreenHeader } from '../../components/ui';
import type { Entry } from '../../content/types';
import { useEntry } from '../../hooks/useEntries';
import { EntryNotFound } from './EntryFormScreen';
import { canvasToPng, drawShareCard, loadCardFonts, loadDrinkArtImage } from './share-card';
import { drinkArtSvgString } from '../../art/DrinkArt';
import { slugify } from './share-layout';
import { loadPhotoBlob } from './usePhotoUrl';

const SHARE_TEXT = "Coff'em ile kaydettim ☕";

export function ShareScreen() {
  const { entryId } = useParams();
  const entry = useEntry(entryId);
  if (entry === undefined) return <ScreenHeader title="Paylaş" />;
  if (entry === null) return <EntryNotFound />;
  return <ShareView entry={entry} />;
}

type Card = { blob: Blob; url: string };

function ShareView({ entry }: { entry: Entry }) {
  const [card, setCard] = useState<Card>();
  const [error, setError] = useState<string>();
  const [note, setNote] = useState<string>();
  const [sharing, setSharing] = useState(false);
  const fileName = `coffem-${slugify(entry.name)}.png`;

  // Kartı etkileyen alanlar değişince yeniden çiz
  const sig = JSON.stringify([entry.name, entry.rating, entry.tags, entry.taste, entry.place, entry.createdAt, entry.photoId, entry.drinkId]);

  useEffect(() => {
    let alive = true;
    let made: Card | undefined;
    setError(undefined);
    setCard(undefined);
    (async () => {
      await loadCardFonts();
      const blob = await loadPhotoBlob(entry.photoId);
      let photo: ImageBitmap | undefined;
      if (blob) {
        try {
          photo = await createImageBitmap(blob);
        } catch {
          photo = undefined;
        }
      }
      if (!alive) return photo?.close();
      const canvas = document.createElement('canvas');
      const art = photo ? undefined : await loadDrinkArtImage(drinkArtSvgString(entry.drinkId ?? ''));
      if (!alive) return photo?.close();
      drawShareCard(canvas, { entry, photo, art });
      photo?.close();
      const png = await canvasToPng(canvas);
      if (!alive) return;
      made = { blob: png, url: URL.createObjectURL(png) };
      setCard(made);
    })().catch(() => alive && setError('Kartı hazırlayamadım. Sayfayı yenileyip tekrar dener misin?'));
    return () => {
      alive = false;
      if (made) URL.revokeObjectURL(made.url);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- sig, kartı etkileyen alanların özeti
  }, [sig]);

  function download(c: Card) {
    const a = document.createElement('a');
    a.href = c.url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  async function onShare() {
    if (!card) return;
    setNote(undefined);
    const file = new File([card.blob], fileName, { type: 'image/png' });
    const data: ShareData = { files: [file], text: SHARE_TEXT, title: entry.name };
    if (typeof navigator.share === 'function' && navigator.canShare?.(data)) {
      setSharing(true);
      try {
        await navigator.share(data);
        return;
      } catch (e) {
        if (e instanceof DOMException && e.name === 'AbortError') return;
      } finally {
        setSharing(false);
      }
    }
    download(card);
    setNote('Bu cihazda doğrudan paylaşamadım; kartı indirdim, oradan paylaşabilirsin.');
  }

  return (
    <>
      <ScreenHeader title="Paylaş" kicker={entry.name} />
      <div className="flex flex-col gap-gutter-lg pb-section pt-gutter-sm">
        <div className="relative aspect-[4/5] w-full overflow-hidden rounded-xl border border-outline-variant bg-surface-container-low shadow-warm">
          {card ? (
            <img src={card.url} alt={`${entry.name} için paylaşım kartı önizlemesi, ${entry.rating} yıldız`} className="h-full w-full object-contain" />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-gutter-sm text-on-surface-variant" role="status">
              <span className="animate-pulse text-[48px]" aria-hidden="true">☕</span>
              <span className="font-label text-label-sm">{error ?? 'Kartın hazırlanıyor…'}</span>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-gutter-sm">
          <Button block disabled={!card || sharing} onClick={() => void onShare()}>Paylaş</Button>
          <Button block variant="tonal" disabled={!card} onClick={() => card && download(card)}>İndir</Button>
          {note && <p role="status" className="text-center font-label text-label-sm text-on-surface-variant">{note}</p>}
        </div>
      </div>
    </>
  );
}
