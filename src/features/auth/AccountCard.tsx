// Ben sayfasındaki hesap kartı: anonimse fotoğraflı davet, hesaplıysa kimlik + senkron + işlemler.
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { authErrorMessage, changePassword, logout, PendingChangesError } from '../../db/auth';
import { SyncError } from '../../db/sync';
import { accountName, useAccount } from '../../hooks/useAccount';
import { Button, ButtonLink, cx } from '../../components/ui';
import { Photo } from '../../components/Photo';
import { imageFor } from '../../content/images';
import { useSyncNow, type PairMode } from '../me/PairSheet';
import { AuthIcon, type AuthIconName } from './AuthIcon';
import { PasswordField, SubmitButton, useOnline, validateNewPassword, type AuthLocationState } from './fields';
import { flash } from './flash';
import { Sheet } from './Sheet';
import './auth.css';

export function AccountCard({ onPair }: { onPair: (mode: PairMode) => void }) {
  const { loading, account } = useAccount();
  if (loading) return <div className="h-44 animate-pulse rounded-[28px] bg-raised" aria-busy="true" aria-label="Hesap yükleniyor" />;
  return account ? <SignedIn account={account} onPair={onPair} /> : <Anonymous onPair={onPair} />;
}

function Anonymous({ onPair }: { onPair: (mode: PairMode) => void }) {
  const state: AuthLocationState = { from: '/ben' };
  return (
    <div className="auth-scope flex flex-col gap-gutter-sm">
      <div className="acct-invite relative overflow-hidden rounded-[28px] text-ivory">
        <span className="absolute inset-0" aria-hidden>
          <Photo src={imageFor('mood:wake')} alt="" ratio="none" sizes="(max-width: 448px) 100vw, 448px" className="h-full w-full" />
          <span className="acct-invite-shade absolute inset-0" />
        </span>
        <div className="over relative flex flex-col gap-gutter-md p-gutter-lg pt-[120px]">
          <div className="flex flex-col gap-1.5">
            <span className="cap flex items-center gap-1.5 text-accent">
              <AuthIcon name="cloudOff" className="text-[15px]" /> Sadece bu cihazda
            </span>
            <h3 className="font-display text-[34px] leading-[1.02]">
              Defterini <em>yedekle</em>
            </h3>
            <p className="max-w-[32ch] text-[14px] leading-[21px] text-ivory/75">
              Telefon değişse ya da uygulama silinse de kayıtların seni beklesin.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-gutter-sm">
            <ButtonLink to="/kayit" state={state} variant="primary" className="px-gutter-md">
              Hesap oluştur
            </ButtonLink>
            <ButtonLink to="/giris" state={state} variant="outline" className="acct-glass px-gutter-md">
              Giriş yap
            </ButtonLink>
          </div>
        </div>
      </div>
      <ul className="hairline-list flex flex-col">
        <ActionRow icon="addLink" label="Kodum var" hint="Başka cihazındaki hesaba bağlan" onClick={() => onPair('take')} />
      </ul>
    </div>
  );
}

function SignedIn({ account, onPair }: { account: { email: string; displayName: string | null }; onPair: (mode: PairMode) => void }) {
  const name = accountName(account);
  const [pwOpen, setPwOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const sync = useSyncNow();
  const busy = sync.state.kind === 'busy';

  return (
    <div className="auth-scope flex flex-col overflow-hidden rounded-[28px] border border-hairline bg-raised">
      <div className="flex items-center gap-gutter-md p-gutter-md pb-gutter-sm">
        <span className="auth-avatar acct-avatar" aria-hidden>
          {name.slice(0, 1).toLocaleUpperCase('tr')}
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h3 className="truncate font-display text-[28px] leading-[1.05] text-on-surface">{name}</h3>
          <span className="truncate text-[13px] text-muted">{account.email}</span>
        </div>
      </div>

      <div className="mx-gutter-md mb-gutter-sm flex items-center justify-between gap-gutter-sm rounded-[18px] bg-raised-3 py-2 pl-3.5 pr-1.5">
        <span className="flex min-w-0 items-center gap-2 text-[13px] text-text-2">
          <AuthIcon name="cloudDone" className="shrink-0 text-[17px] text-sage" />
          <span className="truncate">
            Yedekli <span className="text-muted">· {sync.label}</span>
          </span>
        </span>
        <button type="button" onClick={sync.run} disabled={busy} aria-busy={busy}
          className="press inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium text-on-surface hover:bg-raised-2 disabled:opacity-60">
          <AuthIcon name="sync" className={cx('text-[17px]', busy && 'acct-spin')} />
          {busy ? 'Senkronlanıyor' : 'Senkronla'}
        </button>
      </div>
      {sync.state.kind === 'ok' && (
        <p role="status" className="mx-gutter-md mb-gutter-sm text-[13px] text-sage">
          {sync.state.pushed || sync.state.pulled ? `${sync.state.pushed} kayıt gönderildi, ${sync.state.pulled} kayıt geldi.` : 'Her şey güncel.'}
        </p>
      )}
      {sync.state.kind === 'error' && (
        <p role="alert" className="mx-gutter-md mb-gutter-sm text-[13px] text-error">{sync.state.message}</p>
      )}

      <ul className="hairline-list flex flex-col border-t border-hairline px-gutter-md">
        <ActionRow icon="devices" label="Cihaz bağla" hint="Yeni telefona eşleştirme koduyla taşı" onClick={() => onPair('give')} />
        <ActionRow icon="key" label="Şifre değiştir" onClick={() => setPwOpen(true)} />
        <ActionRow icon="logout" label="Çıkış yap" tone="danger" onClick={() => setConfirm(true)} />
      </ul>

      <Sheet open={pwOpen} onClose={() => setPwOpen(false)} kicker="Güvenlik" title={<>Şifreni <em>değiştir</em></>}>
        {pwOpen && <PasswordChangeForm onDone={() => setPwOpen(false)} />}
      </Sheet>
      <LogoutSheet open={confirm} onClose={() => setConfirm(false)} email={account.email} />
    </div>
  );
}

function ActionRow({ icon, label, hint, onClick, tone }: { icon: AuthIconName; label: string; hint?: string; onClick: () => void; tone?: 'danger' }) {
  return (
    <li>
      <button type="button" onClick={onClick}
        className={cx('press flex min-h-[56px] w-full items-center gap-gutter-sm py-2 text-left transition-colors duration-state-change',
          tone === 'danger' ? 'text-error' : 'text-on-surface hover:text-accent-hi')}>
        <AuthIcon name={icon} className={cx('shrink-0 text-[20px]', tone === 'danger' ? '' : 'text-accent')} />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-[15px]">{label}</span>
          {hint && <span className="truncate text-[12px] text-muted">{hint}</span>}
        </span>
        {tone !== 'danger' && <AuthIcon name="chevronRight" className="shrink-0 text-[20px] text-muted" />}
      </button>
    </li>
  );
}

function PasswordChangeForm({ onDone }: { onDone: () => void }) {
  const online = useOnline();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [touched, setTouched] = useState<Partial<Record<string, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const errors: Record<string, string | undefined> = {
    'pw-current': current ? undefined : 'Mevcut şifreni yaz.',
    'pw-next': validateNewPassword(next) ?? (next && next === current ? 'Yeni şifre eskisiyle aynı olmasın.' : undefined),
  };
  const shown = (id: string) => (touched[id] || submitted ? errors[id] : undefined);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setSubmitted(true);
    setError(undefined);
    const first = Object.entries(errors).find(([, m]) => m);
    if (first) return document.getElementById(first[0])?.focus();
    if (!online) return setError('İnternet yok — bağlanınca tekrar dene.');
    setBusy(true);
    try {
      await changePassword({ current, next });
      flash('Şifren değişti.');
      onDone();
    } catch (err) {
      setError(err instanceof SyncError && err.status === 403 ? 'Mevcut şifre yanlış.' : authErrorMessage(err));
      setBusy(false);
    }
  }

  return (
    <form id="pw-change" noValidate onSubmit={submit} className="flex flex-col gap-gutter-md">
      {/* Şifre yöneticileri hangi hesap olduğunu anlasın */}
      <PasswordField
        id="pw-current"
        label="Mevcut şifre"
        autoComplete="current-password"
        enterKeyHint="next"
        value={current}
        onChange={(e) => setCurrent(e.target.value)}
        onBlur={(e) => e.target.value && setTouched((t) => ({ ...t, 'pw-current': true }))}
        error={shown('pw-current')}
        autoFocus
      />
      <PasswordField
        id="pw-next"
        label="Yeni şifre"
        autoComplete="new-password"
        enterKeyHint="done"
        value={next}
        onChange={(e) => setNext(e.target.value)}
        onBlur={(e) => e.target.value && setTouched((t) => ({ ...t, 'pw-next': true }))}
        error={shown('pw-next')}
        strength
        hint="En az 8 karakter."
      />
      {error && (
        <p role="alert" className="auth-summary text-[14px] leading-[21px]">
          {error}
        </p>
      )}
      <div className="grid grid-cols-2 gap-gutter-sm">
        <Button variant="ghost" onClick={onDone} className="px-gutter-md">
          Vazgeç
        </Button>
        <SubmitButton busy={busy} busyLabel="Kaydediliyor…">
          Kaydet
        </SubmitButton>
      </div>
    </form>
  );
}

function LogoutSheet({ open, onClose, email }: { open: boolean; onClose: () => void; email: string }) {
  const nav = useNavigate();
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<number>();

  async function run(force: boolean) {
    setBusy(true);
    try {
      await logout({ force });
      onClose();
      flash('Çıkış yaptın. Kayıtların hesabında duruyor.');
      nav('/', { replace: true });
    } catch (err) {
      if (err instanceof PendingChangesError) setPending(err.pending);
      setBusy(false);
    }
  }

  const close = () => {
    if (busy) return;
    setPending(undefined);
    onClose();
  };

  return (
    <Sheet open={open} onClose={close} kicker="Çıkış" title={<>Çıkış <em>yapılsın mı?</em></>}>
      <p className="text-[16px] leading-[25px] text-text-2">
        Kayıtların <b className="font-medium text-on-surface">{email}</b> hesabında güvende. Bu cihazdan silinir; tekrar giriş yapınca hepsi geri gelir.
      </p>
      {pending !== undefined && (
        <p role="alert" className="auth-summary text-[14px] leading-[21px]">
          {pending} değişiklik henüz hesaba gönderilemedi (internet yok gibi). Şimdi çıkarsan bunlar kaybolur. İnternet gelince tekrar dene.
        </p>
      )}
      <div className="flex flex-col gap-gutter-sm">
        {pending === undefined ? (
          <Button variant="danger" block onClick={() => run(false)} disabled={busy} aria-busy={busy}>
            {busy ? <><span className="auth-spinner" aria-hidden /> Çıkış yapılıyor…</> : 'Çıkış yap'}
          </Button>
        ) : (
          <Button variant="danger" block onClick={() => run(true)} disabled={busy}>
            Yine de çık ({pending} değişiklik silinir)
          </Button>
        )}
        <Button variant="ghost" block onClick={close} disabled={busy}>
          Vazgeç
        </Button>
      </div>
    </Sheet>
  );
}
