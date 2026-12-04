import { useRef, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { authErrorMessage, signup } from '../../db/auth';
import { SyncError } from '../../db/sync';
import { accountName, useAccount } from '../../hooks/useAccount';
import { ButtonLink } from '../../components/ui';
import { DISPLAY_NAME_MAX } from '../../../shared/sync';
import { AuthShell } from './AuthShell';
import { AlreadySignedIn } from './AlreadySignedIn';
import { AuthIcon } from './AuthIcon';
import {
  ErrorSummary,
  OfflineNotice,
  PasswordField,
  safeReturnPath,
  SubmitButton,
  TextField,
  useOnline,
  validateEmail,
  validateNewPassword,
  type AuthLocationState,
} from './fields';
import { flash } from './flash';

const IDS = { name: 'su-name', email: 'su-email', password: 'su-password' } as const;

export function SignupScreen() {
  const nav = useNavigate();
  const state = (useLocation().state ?? {}) as AuthLocationState;
  const from = safeReturnPath(state.from);
  const online = useOnline();
  const { account } = useAccount();

  const [name, setName] = useState('');
  const [email, setEmail] = useState(state.email ?? '');
  const [password, setPassword] = useState('');
  const [touched, setTouched] = useState<Partial<Record<string, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [server, setServer] = useState<{ message: string; code?: string; n: number }>();
  const done = useRef(false);

  const errors: Record<string, string | undefined> = {
    [IDS.name]: name.trim().length > DISPLAY_NAME_MAX ? `Ad en fazla ${DISPLAY_NAME_MAX} karakter olabilir.` : undefined,
    [IDS.email]: validateEmail(email),
    [IDS.password]: validateNewPassword(password),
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
      const acc = await signup({ email: email.trim(), password, displayName: name.trim() || null });
      flash(`Hoş geldin, ${accountName(acc)}!`);
      nav(from, { replace: true });
    } catch (err) {
      done.current = false;
      setServer({ message: authErrorMessage(err), code: err instanceof SyncError ? err.code : undefined, n: Date.now() });
      setBusy(false);
    }
  }

  return (
    <AuthShell
      kicker="Yeni hesap · ücretsiz"
      title={<>Kayıtların <em>kaybolmasın</em></>}
      lede="E-posta ve şifreyle bu cihazdaki kayıtların hesabına bağlanır. Telefon değişse de seni bekler."
    >
      {!online && <OfflineNotice />}

      <form noValidate onSubmit={submit} className="flex flex-col gap-gutter-lg" aria-describedby="su-privacy">
        <ErrorSummary
          items={submitted ? invalid.map(([id, message]) => ({ id, message })) : []}
          message={server?.message}
          focusKey={server?.n}
        />
        {server?.code === 'email_taken' && (
          <ButtonLink to="/giris" replace state={{ from, email: email.trim() } satisfies AuthLocationState} variant="secondary" block>
            Bu e-postayla giriş yap
          </ButtonLink>
        )}

        <TextField
          id={IDS.name}
          label="Adın"
          optional
          value={name}
          onChange={(e) => setName(e.target.value)}
          onBlur={blur(IDS.name)}
          error={shown(IDS.name)}
          autoComplete="nickname"
          autoCapitalize="words"
          enterKeyHint="next"
          maxLength={DISPLAY_NAME_MAX + 10}
          placeholder="Sana ne diyelim?"
          autoFocus
        />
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
        />
        <PasswordField
          id={IDS.password}
          label="Şifre"
          autoComplete="new-password"
          enterKeyHint="done"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          onBlur={blur(IDS.password)}
          error={shown(IDS.password)}
          strength
          hint="En az 8 karakter. Birkaç kelimelik bir cümle hem güçlü hem akılda kalır."
        />

        <p id="su-privacy" className="flex gap-gutter-sm rounded-lg border-2 border-dashed border-outline-variant px-gutter-md py-gutter-sm font-body text-body-md text-on-surface-variant">
          <AuthIcon name="lock" className="mt-0.5 text-[18px] text-crema" />
          <span>Kayıtların hesabına yedeklenir; e-postanı başka bir şey için kullanmayız.</span>
        </p>

        <SubmitButton busy={busy} busyLabel="Hesap açılıyor…">
          Hesabı oluştur
        </SubmitButton>
      </form>

      <p className="text-center font-body text-body-lg text-on-surface-variant">
        Zaten hesabın var mı?{' '}
        <Link to="/giris" replace state={{ from, email: email.trim() || undefined } satisfies AuthLocationState} className="inline-flex min-h-11 items-center font-bold text-primary underline decoration-crema decoration-2 underline-offset-4">
          Giriş yap
        </Link>
      </p>
    </AuthShell>
  );
}
