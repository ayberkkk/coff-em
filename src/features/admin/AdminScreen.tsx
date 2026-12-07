// Süper admin: sistemdeki üyeler (salt okunur). Günlük içeriği gösterilmez, yalnızca sayılar.
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router';
import type { AdminUser, AdminUsersResponse } from '../../../shared/sync';
import { fetchAdminUsers, mergeAdminPages } from '../../db/admin';
import { SyncError } from '../../db/sync';
import { Button, Card, ScreenHeader, SectionHeader } from '../../components/ui';

const PAGE = 50;
const fmtDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString('tr', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

export function AdminScreen() {
  const [data, setData] = useState<AdminUsersResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async (offset: number) => {
    setBusy(true);
    setError(null);
    try {
      const r = await fetchAdminUsers({ offset, limit: PAGE });
      setData((prev) => (offset === 0 || !prev ? r : mergeAdminPages(prev, r)));
    } catch (e) {
      setError(
        e instanceof SyncError && (e.status === 404 || e.status === 401)
          ? 'Bu sayfaya erişimin yok.'
          : 'Üyeler yüklenemedi. Bağlantını kontrol edip tekrar dene.',
      );
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    void load(0);
  }, [load]);

  const s = data?.stats;
  return (
    <div className="flex flex-col gap-gutter-lg pb-gutter-lg">
      <ScreenHeader title="Yönetim" kicker="Süper admin" back="/ben" />

      {error && (
        <Card className="flex flex-col gap-gutter-sm">
          <p className="text-[15px] text-on-surface">{error}</p>
          {error !== 'Bu sayfaya erişimin yok.' && (
            <Button variant="outline" onClick={() => void load(0)} disabled={busy}>Tekrar dene</Button>
          )}
        </Card>
      )}

      {!data && !error && <div className="h-40 animate-pulse rounded-[24px] bg-raised" aria-busy="true" aria-label="Yükleniyor" />}

      {s && (
        <section aria-label="Özet" className="grid grid-cols-2 gap-gutter-sm">
          <Stat label="Toplam kullanıcı" value={s.total} />
          <Stat label="Hesap açan" value={s.withAccount} />
          <Stat label="Son 7 günde yeni" value={s.newLast7d} />
          <Stat label="Son 7 günde aktif" value={s.activeLast7d} />
        </section>
      )}

      {data && (
        <section aria-labelledby="uyeler-h" className="flex flex-col gap-gutter-sm">
          <SectionHeader title={<span id="uyeler-h">Üyeler</span>} right={`${data.users.length} / ${data.total}`} />
          <ul className="hairline-list flex flex-col">
            {data.users.map((u) => <UserRow key={u.id} u={u} />)}
          </ul>
          {data.users.length < data.total && (
            <Button variant="outline" onClick={() => void load(data.users.length)} disabled={busy}>
              {busy ? 'Yükleniyor…' : 'Daha fazla'}
            </Button>
          )}
        </section>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <Card className="flex flex-col gap-1">
      <span className="font-display text-[36px] leading-none tabular-nums text-on-surface">{value}</span>
      <span className="cap text-muted">{label}</span>
    </Card>
  );
}

function UserRow({ u }: { u: AdminUser }) {
  const title = u.displayName || u.email || 'Anonim cihaz';
  return (
    <li>
      <Link to={`/yonetim/uye/${u.id}`} className="press flex flex-col gap-0.5 py-3 hover:bg-on-surface/5">
      <div className="flex items-baseline justify-between gap-gutter-sm">
        <span className="truncate text-[16px] text-on-surface">{title}</span>
        <span className="shrink-0 text-[13px] tabular-nums text-muted">
          {u.entryCount} kayıt · {u.deviceCount} cihaz
        </span>
      </div>
      {u.displayName && u.email && <span className="truncate text-[13px] text-muted">{u.email}</span>}
      <span className="text-[13px] text-muted">
        Katıldı: {fmtDate(u.createdAt)} · Son görülme: {fmtDate(u.lastSeenAt)}
      </span>
      </Link>
    </li>
  );
}
