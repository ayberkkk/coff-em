// Ben sayfasının en üstündeki "Hesap" kartı: anonimse davet, hesaplıysa ad/e-posta + şifre değiştir + çıkış.
import { useEffect, useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { authErrorMessage, changePassword, logout, PendingChangesError } from '../../db/auth';
import { SyncError } from '../../db/sync';
import { accountName, useAccount } from '../../hooks/useAccount';
import { Button, ButtonLink, Card } from '../../components/ui';
import { AuthIcon } from './AuthIcon';
import { PasswordField, SubmitButton, useOnline, validateNewPassword, type AuthLocationState } from './fields';
import { flash } from './flash';
import { Sheet } from './Sheet';
import './auth.css';

export function AccountCard() {
  const { loading, account } = useAccount();
  const { hash } = useLocation();

  // /ben#cihazlar gibi bağlantılar: içerik yüklenince hedefe kaydır.
  useEffect(() => {
    if (!hash) return;
    const t = setTimeout(() => document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView({ block: 'start' }), 350);
    return () => clearTimeout(t);
  }, [hash]);

  if (loading) return <div className="h-40 animate-pulse rounded-lg bg-surface-container" aria-busy="true" aria-label="Hesap yükleniyor" />;
  return account ? <SignedIn account={account} /> : <Anonymous />;
}

function Anonymous() {
  const state: AuthLocationState = { from: '/ben' };
  return (
    <Card as="section" className="auth-scope flex flex-col gap-gutter-md !border-crema">
      <div className="flex items-start gap-gutter-md">
        <span className="auth-avatar !bg-surface-container-high !text-primary" aria-hidden>
          <AuthIcon name="cloudOff" className="text-[24px] not-italic" />
        </span>
        <div className="flex min-w-0 flex-col gap-1">
          <span className="kicker">Hesap</span>
          <h2 className="font-display text-[24px] font-semibold italic leading-7 text-primary">
            Henüz <span className="text-hl">anonimsin</span>
          </h2>
        </div>
      </div>
      <p className="font-body text-body-md text-on-surface-variant">
        Kayıtların sadece bu cihazda ve anonim hesabında. Hesap oluştur, kaybolmasın.
      </p>
      <div className="grid grid-cols-2 gap-gutter-sm">
        <ButtonLink to="/kayit" state={state} variant="primary" className="min-h-12 px-gutter-md">
          Hesap oluştur
        </ButtonLink>
        <ButtonLink to="/giris" state={state} variant="secondary" className="min-h-12 px-gutter-md">
          Giriş yap
        </ButtonLink>
      </div>
    </Card>
  );
}

function SignedIn({ account }: { account: { email: string; displayName: string | null } }) {
  const name = accountName(account);
  const [pwOpen, setPwOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);

  return (
    <Card as="section" className="auth-scope flex flex-col gap-gutter-md">
      <div className="flex items-center gap-gutter-md">
        <span className="auth-avatar" aria-hidden>
          {name.slice(0, 1).toLocaleUpperCase('tr')}
        </span>
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="kicker">Hesap</span>
          <h2 className="truncate font-display text-[24px] font-semibold italic leading-7 text-primary">{name}</h2>
          <span className="truncate font-body text-body-md text-on-surface-variant">{account.email}</span>
        </div>
      </div>
      <p className="flex items-center gap-gutter-sm font-body text-body-md text-on-surface-variant">
        <AuthIcon name="cloudDone" className="text-[20px] text-sage" />
        Kayıtların hesabına yedekleniyor.
      </p>

      <div className="grid grid-cols-2 gap-gutter-sm">
        <Button variant="tonal" onClick={() => setPwOpen((v) => !v)} aria-expanded={pwOpen} aria-controls="pw-change" className="min-h-12 px-gutter-md">
          <AuthIcon name="key" className="text-xl" />
          Şifre değiştir
        </Button>
        <Button variant="secondary" onClick={() => setConfirm(true)} className="min-h-12 px-gutter-md">
          <AuthIcon name="logout" className="text-xl" />
          Çıkış yap
        </Button>
      </div>

      {pwOpen && <PasswordChangeForm onDone={() => setPwOpen(false)} />}

      <LogoutSheet open={confirm} onClose={() => setConfirm(false)} email={account.email} />
    </Card>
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
    <form id="pw-change" noValidate onSubmit={submit} className="auth-stagger flex flex-col gap-gutter-md rounded-lg bg-surface-container-low p-gutter-md">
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
        <p role="alert" className="auth-summary font-body text-body-md">
          {error}
        </p>
      )}
      <div className="grid grid-cols-2 gap-gutter-sm">
        <Button variant="ghost" onClick={onDone} className="min-h-12 px-gutter-md">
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
    <Sheet open={open} onClose={close} kicker="Çıkış" title={<>Çıkış <span className="text-hl">yapılsın mı?</span></>}>
      <p className="font-body text-body-lg text-on-surface">
        Kayıtların <b>{email}</b> hesabında güvende. Bu cihazdan silinir; tekrar giriş yapınca hepsi geri gelir.
      </p>
      {pending !== undefined && (
        <p role="alert" className="auth-summary font-body text-body-md">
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
