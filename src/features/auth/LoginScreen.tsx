import { useRef, useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { imageFor } from '../../content/images';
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
      lede="Bu cihazdaki kayıtlar hesabındakilerle birleşir, hiçbiri kaybolmaz."
      photo={{ src: imageFor('mood:wake'), alt: 'Ahşap masada sabah ışığında bir fincan kahve' }}
      mode="login"
      switchState={{ from, email: email.trim() || undefined }}
    >
      {!online && <OfflineNotice />}

      <form noValidate onSubmit={submit} className="flex flex-col gap-gutter-md pt-gutter-xs">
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
          icon="mail"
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
            icon="key"
          />
          <button
            type="button"
            onClick={() => setForgot(true)}
            className="inline-flex min-h-11 items-center self-end text-[14px] text-text-2 underline decoration-line underline-offset-4 hover:text-on-surface"
          >
            Şifremi unuttum
          </button>
        </div>

        <SubmitButton busy={busy} busyLabel="Giriş yapılıyor…">
          Giriş yap
        </SubmitButton>
      </form>


      <div className="mt-auto flex flex-col gap-gutter-md pt-gutter-md">
        <div className="flex items-center gap-gutter-sm text-[12px] text-muted" aria-hidden>
          <span className="h-px flex-1 bg-hairline" />
          ya da
          <span className="h-px flex-1 bg-hairline" />
        </div>
        <ButtonLink to="/ben#cihazlar" variant="outline" block>
          <AuthIcon name="devices" className="text-xl" />
          Eşleştirme koduyla bağlan
        </ButtonLink>
        <p className="text-center text-[12px] leading-[18px] text-muted">Hesabın açık başka bir cihazın varsa şifresiz bağlanabilirsin.</p>
      </div>

      <Sheet open={forgot} onClose={() => setForgot(false)} kicker="Şifremi unuttum" title={<>Şimdilik <em>sıfırlama</em> yok</>}>
        <p className="text-[16px] leading-[25px] text-text-2">
          E-postayla şifre sıfırlamayı henüz yapamıyoruz. Ama hesabın açık olan başka bir cihazın varsa, eşleştirme koduyla bu cihazı ona bağlayabilirsin:
        </p>
        <ol className="hairline-list flex flex-col border-y border-hairline text-[14px] leading-[21px] text-text-2">
          <li className="flex items-start gap-gutter-md py-gutter-md">
            <span className="serif-outline w-7 shrink-0 text-[34px] leading-[0.9]" aria-hidden>1</span>
            <span>Diğer cihazda <b className="font-medium text-on-surface">Ben → Cihazlar ve senkron</b>'dan “Eşleştirme kodu al”.</span>
          </li>
          <li className="flex items-start gap-gutter-md py-gutter-md">
            <span className="serif-outline w-7 shrink-0 text-[34px] leading-[0.9]" aria-hidden>2</span>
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
