// Cihaz eşleştirme (alttan sayfa) + son senkron bilgisi/düğmesi için küçük kanca.
import { useEffect, useState, type FormEvent } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { getMeta, setMeta } from '../../db/db';
import { claimPairCode, createPairCode, syncNow } from '../../db/sync';
import { Button, cx } from '../../components/ui';
import { Sheet } from '../auth/Sheet';
import { countdown, normalizeCode, relativeTimeTr, SYNC_MSG, syncErrorMessage } from './format';
import { useNow } from './useNow';
import { Notice } from './Notice';

const LAST_SYNC = 'lastSyncAt';
const markSynced = () => setMeta(LAST_SYNC, Date.now());
const isOnline = () => typeof navigator === 'undefined' || navigator.onLine !== false;

type SyncState = { kind: 'idle' } | { kind: 'busy' } | { kind: 'ok'; pushed: number; pulled: number } | { kind: 'error'; message: string };

/** Son senkron zamanı + "şimdi senkronla". */
export function useSyncNow() {
  const lastSyncAt = useLiveQuery(() => getMeta<number>(LAST_SYNC), []);
  const now = useNow(30_000);
  const [state, setState] = useState<SyncState>({ kind: 'idle' });

  async function run() {
    setState({ kind: 'busy' });
    try {
      const r = await syncNow();
      await markSynced();
      setState({ kind: 'ok', pushed: r.pushed, pulled: r.pulled });
    } catch (err) {
      const message = syncErrorMessage(err, isOnline());
      setState({ kind: 'error', message: message === SYNC_MSG.badCode ? 'Senkron şu an olmadı, birazdan tekrar dene.' : message });
    }
  }

  const label = lastSyncAt ? relativeTimeTr(lastSyncAt, now) : 'henüz yok';
  return { state, run, label, clear: () => setState({ kind: 'idle' }) };
}

export type PairMode = 'give' | 'take';

type PairState =
  | { kind: 'idle' }
  | { kind: 'busy' }
  | { kind: 'code'; code: string; expiresAt: number }
  | { kind: 'error'; message: string };

type ClaimState = { kind: 'idle'; busy: boolean; error?: string } | { kind: 'done'; pulled: number };

/**
 * İki sekmeli eşleştirme sayfası:
 * "Kod al" → bu cihaz kod üretir (yeni cihaza yazılır); "Kodum var" → başka cihazın kodu buraya yazılır.
 */
export function PairSheet({ open, onClose, initial = 'give' }: { open: boolean; onClose: () => void; initial?: PairMode }) {
  const [mode, setMode] = useState<PairMode>(initial);
  useEffect(() => {
    if (open) setMode(initial);
  }, [open, initial]);

  return (
    <Sheet open={open} onClose={onClose} kicker="Cihazlar" title={<>Başka bir cihazı <em>bağla</em></>}>
      <div role="tablist" aria-label="Eşleştirme yönü" className="auth-switch" data-mode={mode === 'give' ? 'login' : 'signup'}>
        <span key={mode} className="auth-switch-thumb" aria-hidden />
        <button type="button" role="tab" aria-selected={mode === 'give'} aria-current={mode === 'give' ? 'page' : undefined} onClick={() => setMode('give')}>
          Kod al
        </button>
        <button type="button" role="tab" aria-selected={mode === 'take'} aria-current={mode === 'take' ? 'page' : undefined} onClick={() => setMode('take')}>
          Kodum var
        </button>
      </div>
      {mode === 'give' ? <GiveCode /> : <TakeCode onDone={onClose} />}
    </Sheet>
  );
}

function GiveCode() {
  const [pair, setPair] = useState<PairState>({ kind: 'idle' });
  const [copied, setCopied] = useState(false);
  const now = useNow(pair.kind === 'code' ? 1000 : 60_000);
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

  if (pair.kind === 'code') {
    return (
      <div className="flex flex-col gap-gutter-md">
        <div className="flex flex-col items-center gap-gutter-sm rounded-[24px] border border-hairline bg-raised px-gutter-md py-gutter-lg text-center">
          <span className="text-[13px] text-muted">Yeni cihazda “Kodum var”a dokunup bunu yaz</span>
          <output
            aria-live="polite"
            className={cx('select-all break-all font-display text-[34px] leading-tight tracking-[0.04em] tabular-nums', expired ? 'text-muted line-through' : 'text-on-surface')}
          >
            {pair.code}
          </output>
          {expired ? (
            <span className="text-[13px] text-error">Kodun süresi doldu.</span>
          ) : (
            <span className="text-[13px] tabular-nums text-accent" aria-label={`Kalan süre ${countdown(remaining)}`}>
              {countdown(remaining)}
            </span>
          )}
        </div>
        {expired ? (
          <Button variant="primary" block onClick={getCode}>
            Yeni kod al
          </Button>
        ) : (
          <Button variant="primary" block onClick={copy}>
            {copied ? 'Kopyalandı' : 'Kodu kopyala'}
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-gutter-md">
      <ol className="flex flex-col gap-gutter-sm text-[14px] leading-[21px] text-text-2">
        <Step n={1}>Burada bir kod al.</Step>
        <Step n={2}>Yeni cihazda Coff'em'i aç, Ben → Hesap → <b className="font-medium text-on-surface">Kodum var</b>.</Step>
        <Step n={3}>Kodu yaz; iki cihaz aynı defteri paylaşır.</Step>
      </ol>
      {pair.kind === 'error' && <Notice tone="error">{pair.message}</Notice>}
      <Button variant="primary" block arrow onClick={getCode} disabled={pair.kind === 'busy'} aria-busy={pair.kind === 'busy'}>
        {pair.kind === 'busy' ? 'Hazırlanıyor…' : 'Eşleştirme kodu al'}
      </Button>
    </div>
  );
}

function TakeCode({ onDone }: { onDone: () => void }) {
  const [code, setCode] = useState('');
  const [claim, setClaim] = useState<ClaimState>({ kind: 'idle', busy: false });

  async function submit(e: FormEvent) {
    e.preventDefault();
    const c = normalizeCode(code);
    if (!c) return;
    setClaim({ kind: 'idle', busy: true });
    try {
      const r = await claimPairCode(c);
      await markSynced();
      setClaim({ kind: 'done', pulled: r.pulled });
      setCode('');
    } catch (err) {
      setClaim({ kind: 'idle', busy: false, error: syncErrorMessage(err, isOnline()) });
    }
  }

  if (claim.kind === 'done') {
    return (
      <div className="flex flex-col gap-gutter-md">
        <Notice tone="ok">
          Eşleştik! Kayıtların birleşti{claim.pulled > 0 ? `; ${claim.pulled} kayıt bu cihaza geldi` : ''}.
        </Notice>
        <Button variant="primary" block onClick={onDone}>
          Tamam
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-gutter-md">
      <label htmlFor="pair-code" className="text-[14px] leading-[21px] text-text-2">
        Hesabın açık olan cihazda Ben → Hesap → <b className="font-medium text-on-surface">Cihaz bağla</b>’dan kod al, buraya yaz.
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
        className="field text-center font-display text-[24px] uppercase tracking-[0.08em] tabular-nums"
      />
      <p id="pair-hint" className="text-[13px] leading-[19px] text-muted">
        Bu cihaz o hesaba bağlanır; buradaki kayıtların kaybolmaz, birleşir.
      </p>
      {claim.error && <Notice tone="error">{claim.error}</Notice>}
      <Button type="submit" variant="primary" block arrow={!claim.busy} disabled={claim.busy || !normalizeCode(code)} aria-busy={claim.busy}>
        {claim.busy ? 'Bağlanıyor…' : 'Eşleştir'}
      </Button>
    </form>
  );
}

function Step({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-gutter-sm">
      <span className="serif-outline w-6 shrink-0 font-display text-[22px] leading-[21px] text-accent">{n}</span>
      <span>{children}</span>
    </li>
  );
}
