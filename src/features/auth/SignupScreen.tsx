import { useRef, useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { authErrorMessage, signup } from '../../db/auth';
import { SyncError } from '../../db/sync';
import { accountName, useAccount } from '../../hooks/useAccount';
import { ButtonLink } from '../../components/ui';
import { DISPLAY_NAME_MAX } from '../../../shared/sync';
import { imageFor } from '../../content/images';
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
      title={<>Defterini <em>aç</em></>}
      lede="Bu cihazdaki kayıtların hesabına bağlanır; telefon değişse de seni bekler."
      photo={{ src: imageFor('step:pour'), alt: "V60'a yavaşça su dökülüyor" }}
      mode="signup"
      switchState={{ from, email: email.trim() || undefined }}
    >
      {!online && <OfflineNotice />}

      <form noValidate onSubmit={submit} className="flex flex-col gap-gutter-md pt-gutter-xs" aria-describedby="su-privacy">
        <ErrorSummary
          items={submitted ? invalid.map(([id, message]) => ({ id, message })) : []}
          message={server?.message}
          focusKey={server?.n}
        />
        {server?.code === 'email_taken' && (
          <ButtonLink to="/giris" replace state={{ from, email: email.trim() } satisfies AuthLocationState} variant="outline" block>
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
          icon="person"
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
          icon="mail"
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
          icon="key"
          strength
          hint="En az 8 karakter; birkaç kelimelik bir cümle en iyisi."
        />

        <SubmitButton busy={busy} busyLabel="Hesap açılıyor…">
          Hesabı oluştur
        </SubmitButton>
        <p id="su-privacy" className="-mt-1 flex items-center justify-center gap-1.5 text-center text-[12px] leading-[18px] text-muted">
          <AuthIcon name="lock" className="text-[14px] text-accent" />
          Kayıtların hesabına yedeklenir; e-postanı başka bir şey için kullanmayız.
        </p>
      </form>

    </AuthShell>
  );
}
