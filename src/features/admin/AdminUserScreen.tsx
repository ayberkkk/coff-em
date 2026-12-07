// Süper admin: tek üyenin hesabı, cihazları, günlük kayıtları ve çekirdekleri.
import { useEffect, useState } from 'react';
import { useParams } from 'react-router';
import type { AdminUserDetail, SyncBean, SyncEntry } from '../../../shared/sync';
import { fetchAdminPhoto, fetchAdminUser } from '../../db/admin';
import { SyncError } from '../../db/sync';
import { getDrink, getRecipe, regions } from '../../content';
import { FLAVOR_FAMILIES } from '../journal/flavorWheelGeometry';
import { Card, ScreenHeader, SectionHeader, Stars } from '../../components/ui';

const fmtDate = (v: string | number | null | undefined) =>
  v == null ? '—' : new Date(v).toLocaleString('tr', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const tagLabel = (id: string) => FLAVOR_FAMILIES.find((f) => f.id === id)?.label ?? id;
const regionName = (id?: string) => (id ? regions.find((r) => r.id === id)?.name ?? id : undefined);

export function AdminUserScreen() {
  const { userId = '' } = useParams();
  const [data, setData] = useState<AdminUserDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    fetchAdminUser(userId)
      .then((d) => live && setData(d))
      .catch((e) => live && setError(e instanceof SyncError && e.status === 404 ? 'Üye bulunamadı ya da bu sayfaya erişimin yok.' : 'Üye yüklenemedi. Bağlantını kontrol et.'));
    return () => {
      live = false;
    };
  }, [userId]);

  const u = data?.user;
  return (
    <div className="flex flex-col gap-gutter-lg pb-gutter-lg">
      <ScreenHeader title={u ? u.displayName || u.email || 'Anonim cihaz' : 'Üye'} kicker="Yönetim · Üye" back="/yonetim" />
      {error && <Card><p className="text-[15px] text-on-surface">{error}</p></Card>}
      {!data && !error && <div className="h-40 animate-pulse rounded-[24px] bg-raised" aria-busy="true" aria-label="Yükleniyor" />}

      {data && u && (
        <>
          <Card className="flex flex-col gap-1 text-[14px] text-on-surface">
            <Row k="E-posta" v={u.email ?? 'Yok (anonim)'} />
            <Row k="Görünen ad" v={u.displayName ?? '—'} />
            <Row k="Katıldı" v={fmtDate(u.createdAt)} />
            <Row k="Son görülme" v={fmtDate(u.lastSeenAt)} />
            <Row k="Kayıt / çekirdek" v={`${data.entries.length} / ${data.beans.length}`} />
            <Row k="Kimlik" v={u.id} mono />
          </Card>

          <section className="flex flex-col gap-gutter-sm">
            <SectionHeader title="Cihazlar" right={String(data.devices.length)} />
            {data.devices.length === 0 ? <p className="text-[14px] text-muted">Bağlı cihaz yok.</p> : (
              <ul className="hairline-list flex flex-col">
                {data.devices.map((d, i) => (
                  <li key={i} className="py-2 text-[13px] text-muted">Eklendi: {fmtDate(d.createdAt)} · Son görülme: {fmtDate(d.lastSeenAt)}</li>
                ))}
              </ul>
            )}
          </section>

          <section className="flex flex-col gap-gutter-sm">
            <SectionHeader title="Günlük" right={String(data.entries.length)} />
            {data.entries.length === 0 ? <p className="text-[14px] text-muted">Kayıt yok.</p> : (
              <ul className="flex flex-col gap-gutter-sm">
                {data.entries.map((e) => <EntryCard key={e.id} userId={u.id} e={e} />)}
              </ul>
            )}
          </section>

          <section className="flex flex-col gap-gutter-sm">
            <SectionHeader title="Çekirdekler" right={String(data.beans.length)} />
            {data.beans.length === 0 ? <p className="text-[14px] text-muted">Çekirdek yok.</p> : (
              <ul className="flex flex-col gap-gutter-sm">
                {data.beans.map((b) => <BeanCard key={b.id} b={b} />)}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}

function Row({ k, v, mono }: { k: string; v: string; mono?: boolean }) {
  return (
    <div className="flex justify-between gap-gutter-sm">
      <span className="text-muted">{k}</span>
      <span className={`min-w-0 truncate text-right ${mono ? 'font-mono text-[12px]' : ''}`}>{v}</span>
    </div>
  );
}

function EntryCard({ userId, e }: { userId: string; e: SyncEntry }) {
  const drink = e.drinkId ? getDrink(e.drinkId)?.name ?? e.drinkId : undefined;
  const recipe = e.recipeId ? getRecipe(e.recipeId)?.name ?? e.recipeId : undefined;
  const meta = [
    e.place.kind === 'cafe' ? `Kafe: ${e.place.name}` : 'Evde',
    drink && `İçecek: ${drink}`,
    recipe && `Tarif: ${recipe}`,
    e.bean && `Çekirdek: ${e.bean}`,
    regionName(e.regionId) && `Bölge: ${regionName(e.regionId)}`,
    `${e.caffeineMg} mg kafein`,
    e.favorite && 'Favori',
    e.neverAgain && 'Bir daha asla',
  ].filter(Boolean) as string[];
  return (
    <li>
      <Card className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-gutter-sm">
          <span className="font-display text-[20px] leading-tight text-on-surface">{e.name}</span>
          <Stars value={e.rating} size="text-[14px]" />
        </div>
        <span className="text-[12px] text-muted">{fmtDate(e.createdAt)}</span>
        {e.photoId && <AdminPhoto userId={userId} photoId={e.photoId} />}
        <p className="text-[13px] text-muted">{meta.join(' · ')}</p>
        {e.taste && (
          <p className="text-[13px] text-muted">
            Asidite {e.taste.acidity} · Gövde {e.taste.body} · Tatlılık {e.taste.sweetness} · Acılık {e.taste.bitterness}
          </p>
        )}
        {e.tags.length > 0 && <p className="text-[13px] text-muted">Notlar: {e.tags.map(tagLabel).join(', ')}</p>}
        {e.note && <p className="whitespace-pre-wrap text-[14px] text-on-surface">{e.note}</p>}
      </Card>
    </li>
  );
}

function BeanCard({ b }: { b: SyncBean }) {
  const meta = [b.roaster, regionName(b.regionId), b.origin, b.process, `Kavrum: ${b.roast}`, b.finished && 'Bitti'].filter(Boolean) as string[];
  return (
    <li>
      <Card className="flex flex-col gap-1">
        <span className="text-[16px] text-on-surface">{b.name}</span>
        <p className="text-[13px] text-muted">{meta.join(' · ')}</p>
        {b.notes.length > 0 && <p className="text-[13px] text-muted">Notlar: {b.notes.join(', ')}</p>}
      </Card>
    </li>
  );
}

/** Yetki başlığı gerektiği için fotoğraf blob olarak çekilip nesne URL'siyle gösterilir. */
function AdminPhoto({ userId, photoId }: { userId: string; photoId: string }) {
  const [src, setSrc] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let url: string | null = null;
    let live = true;
    fetchAdminPhoto(userId, photoId)
      .then((b) => {
        if (!live) return;
        url = URL.createObjectURL(b);
        setSrc(url);
      })
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [userId, photoId]);
  if (failed) return <p className="text-[12px] text-muted">Fotoğraf sunucuda yok (henüz yüklenmemiş olabilir).</p>;
  if (!src) return <div className="aspect-[4/3] w-full animate-pulse rounded-[16px] bg-raised-3" />;
  return <img src={src} alt="" className="w-full rounded-[16px] object-cover" />;
}
