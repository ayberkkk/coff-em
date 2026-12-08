// Süper admin paneli: genel bakış (büyüme, kullanım, depolama), üyeler (arama + filtre) ve işlem kaydı.
// Her biri AdminLayout içinde ayrı sayfa (/yonetim, /yonetim/uyeler, /yonetim/kayit). Sunucu admin olmayana 404 döner.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import type { AdminAuditEntry, AdminOverview, AdminUser, AdminUserFilter, AdminUsersResponse } from '../../../shared/sync';
import { fetchAdminAudit, fetchAdminOverview, fetchAdminUsers, mergeAdminPages } from '../../db/admin';
import { SyncError } from '../../db/sync';
import { getDrink, getRecipe, regions } from '../../content';
import { Button, Card, Chip } from '../../components/ui';
import { Icon } from '../../components/Icon';
import { DailyBars, RankBars } from './charts';

export const fmtDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString('tr', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
const fmtDateTime = (iso: string) =>
  new Date(iso).toLocaleString('tr', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const fmtBytes = (n: number) =>
  n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : n < 1024 ** 3 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${(n / 1024 ** 3).toFixed(2)} GB`;
const errorText = (e: unknown, what: string) =>
  e instanceof SyncError && (e.status === 404 || e.status === 401) ? 'Bu sayfaya erişimin yok.' : `${what} yüklenemedi. Bağlantını kontrol edip tekrar dene.`;

/* ---------------------------------------------------------------- Genel bakış */

export function OverviewScreen() {
  const [o, setO] = useState<AdminOverview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(() => {
    setError(null);
    fetchAdminOverview().then(setO, (e) => setError(errorText(e, 'Özet')));
  }, []);
  useEffect(load, [load]);

  if (error) return <ErrorCard text={error} onRetry={error.startsWith('Bu sayfaya') ? undefined : load} />;
  if (!o) return <Skeleton />;

  const accountShare = o.users.total ? Math.round((o.users.withAccount / o.users.total) * 100) : 0;
  return (
    <>
      <section aria-label="Özet" className="grid grid-cols-2 gap-gutter-sm lg:grid-cols-4">
        <Kpi label="Toplam kullanıcı" value={o.users.total} sub={`${o.users.withAccount} hesaplı (%${accountShare})`} />
        <Kpi label="Aktif · 7 gün" value={o.users.activeLast7d} sub={`30 günde ${o.users.activeLast30d}`} />
        <Kpi label="Yeni · 7 gün" value={o.users.newLast7d} sub={`30 günde ${o.users.newLast30d}`} />
        <Kpi label="Günlük kaydı" value={o.entries.total} sub={`7 günde ${o.entries.last7d}`} />
      </section>

      <section aria-label="Son 30 gün" className="grid gap-gutter-sm lg:grid-cols-2">
        <Card><DailyBars title="Yeni kullanıcılar" unit="kişi" data={o.daily.map((d) => ({ day: d.day, value: d.signups }))} /></Card>
        <Card><DailyBars title="Günlük kayıtları" unit="kayıt" data={o.daily.map((d) => ({ day: d.day, value: d.entries }))} /></Card>
      </section>

      <section aria-label="Neler içiliyor" className="grid gap-gutter-sm lg:grid-cols-3">
        <Card><RankBars title="En çok kaydedilen içecekler" empty="Henüz kayıt yok."
          rows={o.topDrinks.map((d) => ({ label: getDrink(d.id)?.name ?? d.id, value: d.count }))} /></Card>
        <Card><RankBars title="En çok demlenen tarifler" empty="Henüz tarifle kayıt yok."
          rows={o.topRecipes.map((d) => ({ label: getRecipe(d.id)?.name ?? d.id, value: d.count }))} /></Card>
        <Card><RankBars title="Bölgeler" empty="Henüz bölge seçilmemiş."
          rows={o.topRegions.map((d) => ({ label: regions.find((r) => r.id === d.id)?.name ?? d.id, value: d.count }))} /></Card>
      </section>

      <section aria-label="Kullanım ve depolama" className="grid grid-cols-2 gap-gutter-sm lg:grid-cols-4">
        <Kpi label="Ortalama puan" value={o.entries.avgRating != null ? o.entries.avgRating.toLocaleString('tr', { maximumFractionDigits: 1 }) : '—'} sub="5 üzerinden" />
        <Kpi label="Evde / kafede" value={`${o.entries.atHome} / ${o.entries.atCafe}`} sub={`${o.entries.withPhoto} fotoğraflı kayıt`} />
        <Kpi label="Çekirdek" value={o.beans} sub="Kahvelerim'de" />
        <Kpi label="Depolama" value={fmtBytes(o.storage.dbBytes)} sub={`${o.storage.photos} fotoğraf · ${fmtBytes(o.storage.photoBytes)}`} />
      </section>
    </>
  );
}

function Kpi({ label, value, sub }: { label: string; value: number | string; sub?: string }) {
  return (
    <Card className="flex flex-col gap-1.5">
      <span className="cap text-muted">{label}</span>
      <span className="font-display text-[40px] leading-none tabular-nums text-on-surface">{value}</span>
      {sub && <span className="text-[13px] text-muted">{sub}</span>}
    </Card>
  );
}

/* ---------------------------------------------------------------- Üyeler */

const FILTERS: { value: AdminUserFilter; label: string }[] = [
  { value: 'all', label: 'Hepsi' },
  { value: 'account', label: 'Hesaplı' },
  { value: 'anon', label: 'Anonim' },
  { value: 'active', label: 'Son 7 gün aktif' },
];
const PAGE = 50;

export function MembersScreen() {
  const [params, setParams] = useSearchParams();
  const filter = (FILTERS.find((f) => f.value === params.get('filtre'))?.value ?? 'all') as AdminUserFilter;
  const [input, setInput] = useState(params.get('q') ?? '');
  const q = params.get('q') ?? '';
  const [data, setData] = useState<AdminUsersResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const update = (next: { q?: string; filtre?: AdminUserFilter }) => {
    const p = new URLSearchParams(params);
    const nq = next.q ?? q;
    const nf = next.filtre ?? filter;
    if (nq) p.set('q', nq); else p.delete('q');
    if (nf !== 'all') p.set('filtre', nf); else p.delete('filtre');
    setParams(p, { replace: true });
  };

  // Arama: yazmayı bırakınca (300 ms) adres güncellenir, liste yeniden gelir.
  useEffect(() => {
    if (input.trim() === q) return;
    const t = setTimeout(() => update({ q: input.trim() }), 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [input]);

  const load = useCallback(async (offset: number) => {
    setBusy(true);
    setError(null);
    try {
      const r = await fetchAdminUsers({ offset, limit: PAGE, q, filter });
      setData((prev) => (offset === 0 || !prev ? r : mergeAdminPages(prev, r)));
    } catch (e) {
      setError(errorText(e, 'Üyeler'));
    } finally {
      setBusy(false);
    }
  }, [q, filter]);

  useEffect(() => {
    void load(0);
  }, [load]);

  return (
    <section aria-labelledby="uyeler-h" className="flex flex-col gap-gutter-md">
      <h2 id="uyeler-h" className="sr-only">Üyeler</h2>
      <div className="flex flex-col gap-gutter-sm lg:flex-row lg:items-center">
        <label className="relative block lg:w-96">
          <span className="sr-only">Üye ara</span>
          <Icon name="search" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[20px] text-muted" />
          <input type="search" value={input} onChange={(e) => setInput(e.target.value)} placeholder="E-posta, ad ya da kimlik"
            className="field w-full !pl-11" autoComplete="off" spellCheck={false} />
        </label>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filtre">
          {FILTERS.map((f) => (
            <Chip key={f.value} size="sm" selected={filter === f.value} onClick={() => update({ filtre: f.value })}>{f.label}</Chip>
          ))}
        </div>
        {data && <span className="text-[13px] tabular-nums text-muted lg:ml-auto">{data.users.length} / {data.total} üye</span>}
      </div>

      {error && <ErrorCard text={error} onRetry={error.startsWith('Bu sayfaya') ? undefined : () => void load(0)} />}
      {!data && !error && <Skeleton />}

      {data && (data.users.length === 0 ? (
        <Card><p className="text-[15px] text-muted">{q ? `"${q}" için üye bulunamadı.` : 'Bu filtrede üye yok.'}</p></Card>
      ) : (
        <Card className="!p-0 overflow-hidden">
          <div role="table" aria-label="Üyeler" className="flex flex-col">
            <div role="row" className="hidden border-b border-hairline px-gutter-md py-3 lg:grid lg:grid-cols-[minmax(0,2.2fr)_1fr_1fr_5rem_5rem] lg:gap-4">
              {['Üye', 'Katıldı', 'Son görülme', 'Kayıt', 'Cihaz'].map((h, i) => (
                <span key={h} role="columnheader" className={`cap text-muted ${i > 2 ? 'text-right' : ''}`}>{h}</span>
              ))}
            </div>
            {data.users.map((u) => <MemberRow key={u.id} u={u} />)}
          </div>
        </Card>
      ))}

      {data && data.users.length < data.total && (
        <Button variant="outline" onClick={() => void load(data.users.length)} disabled={busy} className="self-center">
          {busy ? 'Yükleniyor…' : 'Daha fazla göster'}
        </Button>
      )}
    </section>
  );
}

function MemberRow({ u }: { u: AdminUser }) {
  const title = u.displayName || u.email || 'Anonim cihaz';
  return (
    <Link role="row" to={`/yonetim/uye/${u.id}`}
      className="press grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-0.5 border-b border-hairline px-gutter-md py-3 last:border-b-0 hover:bg-on-surface/5 lg:grid-cols-[minmax(0,2.2fr)_1fr_1fr_5rem_5rem] lg:items-center">
      <span role="cell" className="flex min-w-0 flex-col">
        <span className="flex items-center gap-2 truncate text-[15px] text-on-surface">
          <span className="truncate">{title}</span>
          {!u.email && <span className="cap shrink-0 rounded-full border border-line px-2 py-0.5 text-[10px] text-muted">anonim</span>}
        </span>
        {u.displayName && u.email && <span className="truncate text-[13px] text-muted">{u.email}</span>}
      </span>
      <span className="text-right text-[13px] tabular-nums text-muted lg:hidden">{u.entryCount} kayıt</span>
      <span role="cell" className="col-span-2 text-[13px] text-muted lg:col-span-1">
        <span className="lg:hidden">Katıldı </span>{fmtDate(u.createdAt)}
        <span className="lg:hidden"> · Son görülme {fmtDate(u.lastSeenAt)}</span>
      </span>
      <span role="cell" className="hidden text-[13px] text-muted lg:block">{fmtDate(u.lastSeenAt)}</span>
      <span role="cell" className="hidden text-right text-[14px] tabular-nums text-on-surface lg:block">{u.entryCount}</span>
      <span role="cell" className="hidden text-right text-[14px] tabular-nums text-on-surface lg:block">{u.deviceCount}</span>
    </Link>
  );
}

/* ---------------------------------------------------------------- İşlem kaydı */

const ACTION_LABEL: Record<AdminAuditEntry['action'], string> = {
  view_user: 'üyeyi görüntüledi',
  signout_user: 'üyeyi tüm cihazlardan çıkardı',
  delete_user: 'üyeyi sildi',
};

export function AuditScreen() {
  const [rows, setRows] = useState<AdminAuditEntry[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [onlyChanges, setOnlyChanges] = useState(false);
  const load = useCallback(() => {
    setError(null);
    fetchAdminAudit(200).then(setRows, (e) => setError(errorText(e, 'İşlem kaydı')));
  }, []);
  useEffect(load, [load]);
  const shown = useMemo(() => (rows ?? []).filter((r) => !onlyChanges || r.action !== 'view_user'), [rows, onlyChanges]);

  if (error) return <ErrorCard text={error} onRetry={error.startsWith('Bu sayfaya') ? undefined : load} />;
  if (!rows) return <Skeleton />;
  return (
    <section aria-labelledby="kayit-h" className="flex flex-col gap-gutter-md">
      <div className="flex flex-wrap items-center gap-2">
        <h2 id="kayit-h" className="sr-only">İşlem kaydı</h2>
        <Chip size="sm" selected={!onlyChanges} onClick={() => setOnlyChanges(false)}>Hepsi</Chip>
        <Chip size="sm" selected={onlyChanges} onClick={() => setOnlyChanges(true)}>Yalnızca değişiklikler</Chip>
        <span className="ml-auto text-[13px] text-muted">Son 200 işlem</span>
      </div>
      {shown.length === 0 ? <Card><p className="text-[15px] text-muted">Henüz işlem yok.</p></Card> : (
        <Card className="!p-0 overflow-hidden">
          <ul className="flex flex-col">
            {shown.map((r) => {
              const who = r.targetEmail ?? (r.targetId ? `${r.targetId.slice(0, 8)}… (anonim)` : '—');
              return (
                <li key={r.id} className="flex flex-col gap-0.5 border-b border-hairline px-gutter-md py-3 last:border-b-0 lg:flex-row lg:items-baseline lg:gap-4">
                  <span className="shrink-0 text-[13px] tabular-nums text-muted lg:w-36">{fmtDateTime(r.createdAt)}</span>
                  <span className={`text-[14px] ${r.action === 'delete_user' ? 'text-error' : 'text-on-surface'}`}>
                    <span className="text-muted">{r.adminEmail}</span> {ACTION_LABEL[r.action]}:{' '}
                    {r.action !== 'delete_user' && r.targetId
                      ? <Link to={`/yonetim/uye/${r.targetId}`} className="underline decoration-line underline-offset-4 hover:decoration-on-surface">{who}</Link>
                      : <b className="font-medium">{who}</b>}
                  </span>
                </li>
              );
            })}
          </ul>
        </Card>
      )}
    </section>
  );
}

/* ---------------------------------------------------------------- ortak */

export function ErrorCard({ text, onRetry }: { text: string; onRetry?: () => void }) {
  return (
    <Card className="flex flex-col items-start gap-gutter-sm">
      <p className="text-[15px] text-on-surface">{text}</p>
      {onRetry && <Button variant="outline" onClick={onRetry}>Tekrar dene</Button>}
    </Card>
  );
}

export function Skeleton() {
  return (
    <div className="grid grid-cols-2 gap-gutter-sm lg:grid-cols-4" aria-busy="true" aria-label="Yükleniyor">
      {[0, 1, 2, 3].map((i) => <div key={i} className="h-28 animate-pulse rounded-[24px] bg-raised" />)}
    </div>
  );
}
