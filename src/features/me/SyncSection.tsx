import { useState, type FormEvent } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { getMeta, setMeta } from '../../db/db';
import { claimPairCode, createPairCode, syncNow } from '../../db/sync';
import { Button, Card, cx } from '../../components/ui';
import { countdown, normalizeCode, relativeTimeTr, SYNC_MSG, syncErrorMessage } from './format';
import { useNow } from './useNow';
import { Notice } from './Notice';

const LAST_SYNC = 'lastSyncAt';
const markSynced = () => setMeta(LAST_SYNC, Date.now());
const isOnline = () => typeof navigator === 'undefined' || navigator.onLine !== false;

type PairState =
  | { kind: 'idle' }
  | { kind: 'busy' }
  | { kind: 'code'; code: string; expiresAt: number }
  | { kind: 'error'; message: string };

type ClaimState =
  | { kind: 'closed' }
  | { kind: 'open'; busy: boolean; error?: string }
  | { kind: 'done'; pulled: number };

type SyncState = { kind: 'idle' } | { kind: 'busy' } | { kind: 'ok'; pushed: number; pulled: number } | { kind: 'error'; message: string };

export function SyncSection() {
  const lastSyncAt = useLiveQuery(() => getMeta<number>(LAST_SYNC), []);
  const [pair, setPair] = useState<PairState>({ kind: 'idle' });
  const [claim, setClaim] = useState<ClaimState>({ kind: 'closed' });
  const [code, setCode] = useState('');
  const [sync, setSync] = useState<SyncState>({ kind: 'idle' });
  const [copied, setCopied] = useState(false);
  const now = useNow(pair.kind === 'code' ? 1000 : 30_000);

  const remaining = pair.kind === 'code' ? pair.expiresAt - now : 0;
  const expired = pair.kind === 'code' && remaining <= 0;

  async function getCode() {
    setPair({ kind: 'busy' });
    setCopied(false);
    try {
      const r = await createPairCode();
      setPair({ kind: 'code', code: r.code, expiresAt: r.expiresAt });
    } catch (err) {
      setPair({ kind: 'error', message: syncErrorMessage(err, isOnline()) });
    }
  }

  async function copy() {
    if (pair.kind !== 'code') return;
    try {
      await navigator.clipboard.writeText(pair.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  async function submitClaim(e: FormEvent) {
    e.preventDefault();
    const c = normalizeCode(code);
    if (!c) return;
    setClaim({ kind: 'open', busy: true });
    try {
      const r = await claimPairCode(c);
      await markSynced();
      setClaim({ kind: 'done', pulled: r.pulled });
      setCode('');
    } catch (err) {
      setClaim({ kind: 'open', busy: false, error: syncErrorMessage(err, isOnline()) });
    }
  }

  async function runSync() {
    setSync({ kind: 'busy' });
    try {
      const r = await syncNow();
      await markSynced();
      setSync({ kind: 'ok', pushed: r.pushed, pulled: r.pulled });
    } catch (err) {
      const message = syncErrorMessage(err, isOnline());
      setSync({ kind: 'error', message: message === SYNC_MSG.badCode ? 'Senkron şu an olmadı, birazdan tekrar dene.' : message });
    }
  }

  return (
    <Card as="section" className="flex flex-col gap-gutter-md">
      <h2 className="font-display text-[24px] font-semibold italic leading-7 text-primary">Cihazlar ve senkron</h2>
      <p className="font-body text-body-md text-on-surface-variant">
        Kayıtların bu cihazda tutulur ve hesabına otomatik yedeklenir. Telefon değiştirirsen eşleştirme koduyla taşı.
      </p>

      {/* Eşleştirme kodu al */}
      {pair.kind === 'code' ? (
        <div className="flex flex-col items-center gap-gutter-sm rounded-lg bg-surface-container-low p-gutter-md text-center">
          <span className="font-label text-label-sm text-on-surface-variant">Yeni cihazda “Kodum var”a dokunup bunu yaz</span>
          <output
            aria-live="polite"
            className={cx('select-all break-all font-mono text-mono-lg tracking-wider tabular-nums', expired ? 'text-on-surface-variant line-through' : 'text-primary')}
          >
            {pair.code}
          </output>
          {expired ? (
            <span className="font-label text-label-sm text-error">Kodun süresi doldu.</span>
          ) : (
            <span className="font-mono text-mono-sm tabular-nums text-on-surface-variant" aria-label={`Kalan süre ${countdown(remaining)}`}>
              {countdown(remaining)}
            </span>
          )}
          <div className="grid w-full grid-cols-2 gap-gutter-sm">
            {expired ? (
              <Button variant="primary" onClick={getCode} className="col-span-2 min-h-12">
                Yeni kod al
              </Button>
            ) : (
              <>
                <Button variant="primary" onClick={copy} className="min-h-12">
                  {copied ? 'Kopyalandı' : 'Kopyala'}
                </Button>
                <Button variant="ghost" onClick={() => setPair({ kind: 'idle' })} className="min-h-12">
                  Kapat
                </Button>
              </>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-gutter-sm">
          <Button variant="primary" onClick={getCode} disabled={pair.kind === 'busy'} className="min-h-12 px-gutter-md">
            {pair.kind === 'busy' ? 'Hazırlanıyor…' : 'Eşleştirme kodu al'}
          </Button>
          <Button
            variant="tonal"
            onClick={() => setClaim(claim.kind === 'open' ? { kind: 'closed' } : { kind: 'open', busy: false })}
            aria-expanded={claim.kind === 'open'}
            className="min-h-12 px-gutter-md"
          >
            Kodum var
          </Button>
        </div>
      )}
      {pair.kind === 'error' && <Notice tone="error">{pair.message}</Notice>}

      {/* Kodum var */}
      {claim.kind === 'open' && (
        <form onSubmit={submitClaim} className="flex flex-col gap-gutter-sm">
          <label htmlFor="pair-code" className="font-label text-label-lg text-primary">
            Eski cihazındaki kodu yaz
          </label>
          <input
            id="pair-code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="COFF-XXXX-XXXX"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            aria-invalid={!!claim.error}
            aria-describedby="pair-hint"
            className="min-h-12 rounded-lg border-2 border-outline bg-surface-container-lowest px-gutter-md font-mono text-title-md uppercase tracking-wider text-primary placeholder:text-on-surface-variant/50 focus:border-secondary focus:outline-none"
          />
          <p id="pair-hint" className="font-label text-label-sm text-on-surface-variant">
            Bu cihaz o hesaba bağlanır; buradaki kayıtların da kaybolmaz, birleşir.
          </p>
          {claim.error && <Notice tone="error">{claim.error}</Notice>}
          <Button type="submit" variant="primary" disabled={claim.busy || !normalizeCode(code)} className="min-h-12">
            {claim.busy ? 'Bağlanıyor…' : 'Eşleştir'}
          </Button>
        </form>
      )}
      {claim.kind === 'done' && (
        <Notice tone="ok">
          Eşleştik! Kayıtların birleşti{claim.pulled > 0 ? `; ${claim.pulled} kayıt bu cihaza geldi` : ''}.
        </Notice>
      )}

      <hr className="border-outline-variant" />

      {/* Şimdi senkronla */}
      <div className="flex items-center justify-between gap-gutter-sm">
        <div className="flex min-w-0 flex-col">
          <span className="font-label text-label-lg text-primary">Son senkron</span>
          <span className="font-body text-body-md text-on-surface-variant">
            {lastSyncAt ? relativeTimeTr(lastSyncAt, now) : 'Henüz yok'}
          </span>
        </div>
        <Button variant="tonal" onClick={runSync} disabled={sync.kind === 'busy'} className="min-h-12 shrink-0 px-gutter-md">
          {sync.kind === 'busy' ? 'Senkronlanıyor…' : 'Şimdi senkronla'}
        </Button>
      </div>
      {sync.kind === 'ok' && (
        <Notice tone="ok">
          Tamamdır.{' '}
          {sync.pushed || sync.pulled
            ? `${sync.pushed} kayıt gönderildi, ${sync.pulled} kayıt geldi.`
            : 'Her şey zaten güncel.'}
        </Notice>
      )}
      {sync.kind === 'error' && <Notice tone="error">{sync.message}</Notice>}
    </Card>
  );
}
