// Süper admin: tek üyenin hesabı, cihazları, günlük kayıtları ve çekirdekleri.
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import type { AdminUserDetail, SyncBean, SyncEntry } from '../../../shared/sync';
import { adminDeleteUser, adminSignOutUser, fetchAdminPhoto, fetchAdminUser } from '../../db/admin';
import { SyncError } from '../../db/sync';
import { getDrink, getRecipe, regions } from '../../content';
import { FLAVOR_FAMILIES } from '../journal/flavorWheelGeometry';
import { Button, Card, SectionHeader, Stars } from '../../components/ui';
import { Sheet } from '../auth/Sheet';

const fmtDate = (v: string | number | null | undefined) =>
  v == null ? '—' : new Date(v).toLocaleString('tr', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const tagLabel = (id: string) => FLAVOR_FAMILIES.find((f) => f.id === id)?.label ?? id;
const regionName = (id?: string) => (id ? regions.find((r) => r.id === id)?.name ?? id : undefined);

export function AdminUserScreen() {
  const { userId = '' } = useParams();
  const [data, setData] = useState<AdminUserDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let live = true;
    fetchAdminUser(userId)
      .then((d) => live && setData(d))
      .catch((e) => live && setError(e instanceof SyncError && e.status === 404 ? 'Üye bulunamadı ya da bu sayfaya erişimin yok.' : 'Üye yüklenemedi. Bağlantını kontrol et.'));
    return () => {
      live = false;
    };
  }, [userId, reload]);

  const u = data?.user;
  return (
    <div className="flex flex-col gap-gutter-lg pb-gutter-lg">
      <div className="flex flex-col gap-1">
        <Link to="/yonetim/uyeler" className="w-fit text-[13px] text-muted hover:text-on-surface">← Üyeler</Link>
        <h2 className="font-display text-[30px] leading-tight text-on-surface">{u ? u.displayName || u.email || 'Anonim cihaz' : '…'}</h2>
      </div>
      {error && <Card><p className="text-[15px] text-on-surface">{error}</p></Card>}
      {!data && !error && <div className="h-40 animate-pulse rounded-[24px] bg-raised" aria-busy="true" aria-label="Yükleniyor" />}

      {data && u && (
        <div className="flex flex-col gap-gutter-lg lg:grid lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:items-start lg:gap-10">
        <div className="flex flex-col gap-gutter-lg lg:sticky lg:top-6">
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

          <MemberActions userId={u.id} label={u.email ?? 'bu anonim cihaz'} onSignedOut={() => setReload((n) => n + 1)} />
        </div>
        <div className="flex flex-col gap-gutter-lg">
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
        </div>
        </div>
      )}
    </div>
  );
}

/** Üye işlemleri: tüm cihazlardan çıkarma ve kalıcı silme (yazarak onay). Admin hesaplarında sunucu 409 döner. */
function MemberActions({ userId, label, onSignedOut }: { userId: string; label: string; onSignedOut: () => void }) {
  const nav = useNavigate();
  const [open, setOpen] = useState<'signout' | 'delete' | null>(null);
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const close = () => {
    setOpen(null);
    setConfirm('');
  };
  const fail = (e: unknown) =>
    setMsg(e instanceof SyncError && e.code === 'cannot_touch_admin' ? 'Yönetici hesaplarına bu işlem yapılamaz.' : 'İşlem yapılamadı. Bağlantını kontrol edip tekrar dene.');

  const signOut = async () => {
    setBusy(true);
    setMsg(null);
    try {
      await adminSignOutUser(userId);
      close();
      setMsg('Üye tüm cihazlardan çıkarıldı. Verisi duruyor; tekrar giriş yapabilir.');
      onSignedOut();
    } catch (e) {
      close();
      fail(e);
    } finally {
      setBusy(false);
    }
  };
  const remove = async () => {
    setBusy(true);
    setMsg(null);
    try {
      await adminDeleteUser(userId);
      nav('/yonetim/uyeler', { replace: true });
    } catch (e) {
      close();
      fail(e);
      setBusy(false);
    }
  };

  return (
    <section aria-labelledby="islemler-h" className="flex flex-col gap-gutter-sm">
      <SectionHeader title={<span id="islemler-h">İşlemler</span>} />
      <div className="flex flex-col gap-2">
        <Button variant="outline" icon="devices" onClick={() => setOpen('signout')}>Tüm cihazlardan çıkar</Button>
        <Button variant="danger" icon="delete" onClick={() => setOpen('delete')}>Üyeyi sil</Button>
      </div>
      {msg && <p role="status" className="text-[13px] text-muted">{msg}</p>}

      <Sheet open={open === 'signout'} onClose={close} kicker="Yönetim" title="Tüm cihazlardan çıkar">
        <p className="text-[15px] leading-[1.5] text-on-surface-variant">
          <b className="text-on-surface">{label}</b> bağlı olduğu bütün cihazlardan çıkarılır. Günlüğü ve hesabı silinmez; e-postasıyla tekrar giriş yapabilir.
          Anonim cihazsa bu veriye bir daha ulaşamaz.
        </p>
        <div className="flex gap-2">
          <Button variant="outline" onClick={close} disabled={busy}>Vazgeç</Button>
          <Button onClick={() => void signOut()} disabled={busy}>{busy ? 'Çıkarılıyor…' : 'Çıkar'}</Button>
        </div>
      </Sheet>

      <Sheet open={open === 'delete'} onClose={close} kicker="Geri alınamaz" title="Üyeyi sil">
        <p className="text-[15px] leading-[1.5] text-on-surface-variant">
          <b className="text-on-surface">{label}</b> ve bütün verisi (günlük, fotoğraflar, çekirdekler, ayarlar, cihazlar) kalıcı olarak silinir.
          Bu işlem geri alınamaz; işlem kaydında yalnızca kimliği ve varsa e-postası kalır.
        </p>
        <label className="flex flex-col gap-2">
          <span className="text-[14px] text-on-surface">Onaylamak için <b>sil</b> yaz</span>
          <input className="field" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="off" spellCheck={false} />
        </label>
        <div className="flex gap-2">
          <Button variant="outline" onClick={close} disabled={busy}>Vazgeç</Button>
          <Button variant="danger" onClick={() => void remove()} disabled={busy || confirm.trim().toLocaleLowerCase('tr') !== 'sil'}>
            {busy ? 'Siliniyor…' : 'Kalıcı olarak sil'}
          </Button>
        </div>
      </Sheet>
    </section>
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
