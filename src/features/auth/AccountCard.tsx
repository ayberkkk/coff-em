// Ben sayfasındaki "Hesap" satırının içeriği: anonimse davet, hesaplıysa ad/e-posta + şifre değiştir + çıkış.
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { authErrorMessage, changePassword, logout, PendingChangesError } from '../../db/auth';
import { SyncError } from '../../db/sync';
import { accountName, useAccount } from '../../hooks/useAccount';
import { Button, ButtonLink } from '../../components/ui';
import { AuthIcon } from './AuthIcon';
import { PasswordField, SubmitButton, useOnline, validateNewPassword, type AuthLocationState } from './fields';
import { flash } from './flash';
import { Sheet } from './Sheet';
import './auth.css';

export function AccountCard() {
  const { loading, account } = useAccount();
  if (loading) return <div className="h-32 animate-pulse rounded-[24px] bg-raised" aria-busy="true" aria-label="Hesap yükleniyor" />;
  return account ? <SignedIn account={account} /> : <Anonymous />;
}

function Anonymous() {
  const state: AuthLocationState = { from: '/ben' };
  return (
    <div className="auth-scope flex flex-col gap-gutter-md">
      <div className="flex items-center gap-gutter-md">
        <span className="auth-avatar" aria-hidden>
          <AuthIcon name="cloudOff" className="text-[22px] text-muted" />
        </span>
        <div className="flex min-w-0 flex-col gap-1">
          <span className="cap text-muted">Hesap</span>
          <h3 className="font-display text-[26px] leading-[1.1] text-on-surface">
            Henüz <em>anonimsin</em>
          </h3>
        </div>
      </div>
      <p className="text-[14px] leading-[21px] text-text-2">
        Kayıtların sadece bu cihazda ve anonim hesabında. Hesap oluştur, kaybolmasın.
      </p>
      <div className="grid grid-cols-2 gap-gutter-sm">
        <ButtonLink to="/kayit" state={state} variant="primary" className="px-gutter-md">
          Hesap oluştur
        </ButtonLink>
        <ButtonLink to="/giris" state={state} variant="outline" className="px-gutter-md">
          Giriş yap
        </ButtonLink>
      </div>
    </div>
  );
}

function SignedIn({ account }: { account: { email: string; displayName: string | null } }) {
  const name = accountName(account);
  const [pwOpen, setPwOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);

  return (
    <div className="auth-scope flex flex-col gap-gutter-md">
      <div className="flex items-center gap-gutter-md">
        <span className="auth-avatar" aria-hidden>
          {name.slice(0, 1).toLocaleUpperCase('tr')}
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <h3 className="truncate font-display text-[26px] leading-[1.1] text-on-surface">{name}</h3>
          <span className="truncate text-[13px] text-muted">{account.email}</span>
        </div>
      </div>
      <p className="flex items-center gap-gutter-sm text-[14px] text-text-2">
        <AuthIcon name="cloudDone" className="text-[18px] text-sage" />
        Kayıtların hesabına yedekleniyor.
      </p>

      <div className="grid grid-cols-2 gap-gutter-sm">
        <Button variant="outline" size="sm" onClick={() => setPwOpen((v) => !v)} aria-expanded={pwOpen} aria-controls="pw-change">
          <AuthIcon name="key" className="text-lg" />
          Şifre değiştir
        </Button>
        <Button variant="outline" size="sm" onClick={() => setConfirm(true)}>
          <AuthIcon name="logout" className="text-lg" />
          Çıkış yap
        </Button>
      </div>

      {pwOpen && <PasswordChangeForm onDone={() => setPwOpen(false)} />}

      <LogoutSheet open={confirm} onClose={() => setConfirm(false)} email={account.email} />
    </div>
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
    <form id="pw-change" noValidate onSubmit={submit} className="auth-stagger flex flex-col gap-gutter-md rounded-[24px] border border-hairline bg-raised p-gutter-md">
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
