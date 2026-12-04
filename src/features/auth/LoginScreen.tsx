import { useRef, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { authErrorMessage, login } from '../../db/auth';
import { accountName, useAccount } from '../../hooks/useAccount';
import { Button, ButtonLink } from '../../components/ui';
import { AuthShell } from './AuthShell';
import { AlreadySignedIn } from './AlreadySignedIn';
import { AuthIcon } from './AuthIcon';
import { ErrorSummary, OfflineNotice, PasswordField, safeReturnPath, SubmitButton, TextField, useOnline, validateEmail, type AuthLocationState } from './fields';
import { flash } from './flash';
import { Sheet } from './Sheet';

const IDS = { email: 'li-email', password: 'li-password' } as const;

export function LoginScreen() {
  const nav = useNavigate();
  const state = (useLocation().state ?? {}) as AuthLocationState;
  const from = safeReturnPath(state.from);
  const online = useOnline();
  const { account } = useAccount();

  const [email, setEmail] = useState(state.email ?? '');
  const [password, setPassword] = useState('');
  const [touched, setTouched] = useState<Partial<Record<string, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [server, setServer] = useState<{ message: string; n: number }>();
  // Kullanıcı yeniden yazmaya başlayınca eski sunucu hatası kalksın.
  const clearServer = () => server && setServer(undefined);
  const [forgot, setForgot] = useState(false);
  const done = useRef(false);

  const errors: Record<string, string | undefined> = {
    [IDS.email]: validateEmail(email),
    [IDS.password]: password ? undefined : 'Şifreni yaz.',
  };
  const shown = (id: string) => (touched[id] || submitted ? errors[id] : undefined);
  // Boş bırakılan alan yalnızca gönderimde uyarılır (blur ile düzen kayıp tıklamalar kaçmasın).
  const blur = (id: string) => (e: { target: { value: string } }) => e.target.value && setTouched((t) => ({ ...t, [id]: true }));
  const invalid = Object.entries(errors).filter(([, m]) => m) as [string, string][];

  if (account && !done.current) return <AlreadySignedIn account={account} />;

  async function submit(e: FormEvent) {
    e.preventDefault();
    setSubmitted(true);
    setServer(undefined);
    if (invalid.length) {
      document.getElementById(invalid[0][0])?.focus();
      return;
    }
    if (!online) {
      setServer({ message: 'İnternet yok — bağlanınca tekrar dene.', n: Date.now() });
      return;
    }
    setBusy(true);
    try {
      done.current = true;
      const acc = await login(email.trim(), password);
      flash(`Hoş geldin, ${accountName(acc)}!`);
      nav(from, { replace: true });
    } catch (err) {
      done.current = false;
      setServer({ message: authErrorMessage(err), n: Date.now() });
      // Şifreyi temizle ve yeniden yazmaya hazırla; boş alan hatası hemen çıkmasın.
      setPassword('');
      setSubmitted(false);
      setTouched({});
      setBusy(false);
      setTimeout(() => document.getElementById(IDS.password)?.focus(), 0);
    }
  }

  return (
    <AuthShell
      kicker="Tekrar merhaba"
      title={<>Fincanına <em>dön</em></>}
      lede="Hesabınla giriş yap; bu cihazdaki kayıtlar hesabındakilerle birleşir, hiçbiri kaybolmaz."
    >
      {!online && <OfflineNotice />}

      <form noValidate onSubmit={submit} className="flex flex-col gap-gutter-lg">
        <ErrorSummary items={submitted ? invalid.map(([id, message]) => ({ id, message })) : []} message={server?.message} />

        <TextField
          id={IDS.email}
          label="E-posta"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="next"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          onBlur={blur(IDS.email)}
          error={shown(IDS.email)}
          placeholder="ad@ornek.com"
          autoFocus={!state.email}
        />
        <div className="flex flex-col gap-gutter-xs">
          <PasswordField
            id={IDS.password}
            label="Şifre"
            autoComplete="current-password"
            enterKeyHint="go"
            required
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              clearServer();
            }}
            onBlur={blur(IDS.password)}
            error={shown(IDS.password)}
            autoFocus={!!state.email}
          />
          <button
            type="button"
            onClick={() => setForgot(true)}
            className="inline-flex min-h-11 items-center self-end font-label text-label-lg font-semibold text-on-surface-variant underline decoration-outline underline-offset-4 hover:text-primary"
          >
            Şifremi unuttum
          </button>
        </div>

        <SubmitButton busy={busy} busyLabel="Giriş yapılıyor…">
          Giriş yap
        </SubmitButton>
      </form>

      <p className="text-center font-body text-body-lg text-on-surface-variant">
        Hesabın yok mu?{' '}
        <Link
          to="/kayit"
          replace
          state={{ from, email: email.trim() || undefined } satisfies AuthLocationState}
          className="inline-flex min-h-11 items-center font-bold text-primary underline decoration-crema decoration-2 underline-offset-4"
        >
          Hesap oluştur
        </Link>
      </p>

      <Sheet open={forgot} onClose={() => setForgot(false)} kicker="Şifremi unuttum" title={<>Şimdilik <span className="text-hl">sıfırlama</span> yok</>}>
        <p className="font-body text-body-lg text-on-surface">
          E-postayla şifre sıfırlamayı henüz yapamıyoruz. Ama hesabın açık olan başka bir cihazın varsa, eşleştirme koduyla bu cihazı ona bağlayabilirsin:
        </p>
        <ol className="flex flex-col gap-gutter-sm font-body text-body-md text-on-surface-variant">
          <li className="flex gap-gutter-sm">
            <span className="auth-badge !h-7 !w-7 !text-[12px]">1</span>
            <span>Diğer cihazda <b className="text-primary">Ben → Cihazlar ve senkron</b>'dan “Eşleştirme kodu al”.</span>
          </li>
          <li className="flex gap-gutter-sm">
            <span className="auth-badge !h-7 !w-7 !text-[12px]">2</span>
            <span>Bu cihazda aynı yerde “Kodum var”a dokunup kodu yaz. Kayıtların bu cihaza da gelir.</span>
          </li>
        </ol>
        <div className="flex flex-col gap-gutter-sm">
          <ButtonLink to="/ben#cihazlar" variant="primary" block onClick={() => setForgot(false)}>
            <AuthIcon name="devices" className="text-xl" />
            Cihazlar'a git
          </ButtonLink>
          <Button variant="ghost" block onClick={() => setForgot(false)}>
            Tamam, hatırladım
          </Button>
        </div>
      </Sheet>
    </AuthShell>
  );
}
