import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { imageFor } from '../../content/images';
import { authErrorMessage, confirmPasswordReset } from '../../db/auth';
import { SyncError } from '../../db/sync';
import { ButtonLink } from '../../components/ui';
import { AuthShell } from './AuthShell';
import { AuthIcon } from './AuthIcon';
import { ErrorSummary, OfflineNotice, PasswordField, readResetToken, SubmitButton, useOnline, validateNewPassword, type AuthLocationState } from './fields';
import { flash } from './flash';

const IDS = { password: 'rp-password', confirm: 'rp-confirm' } as const;

export function ResetPasswordScreen() {
  const nav = useNavigate();
  const online = useOnline();
  // Jeton bir kez okunur, sonra adres çubuğundan/geçmişten silinir.
  const [token] = useState(() => readResetToken(window.location.hash));
  useEffect(() => {
    if (window.location.hash) {
      window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search);
    }
  }, []);

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [touched, setTouched] = useState<Partial<Record<string, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [server, setServer] = useState<{ message: string; n: number }>();
  const [expired, setExpired] = useState(!token);

  const errors: Record<string, string | undefined> = {
    [IDS.password]: validateNewPassword(password),
    [IDS.confirm]: !confirm ? 'Yeni şifreni tekrar yaz.' : confirm !== password ? 'Şifreler aynı değil.' : undefined,
  };
  const shown = (id: string) => (touched[id] || submitted ? errors[id] : undefined);
  const blur = (id: string) => (e: { target: { value: string } }) => e.target.value && setTouched((t) => ({ ...t, [id]: true }));
  const invalid = Object.entries(errors).filter(([, m]) => m) as [string, string][];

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
      await confirmPasswordReset(token!, password);
      flash('Şifren yenilendi, hoş geldin!');
      nav('/', { replace: true });
    } catch (err) {
      setBusy(false);
      if (err instanceof SyncError && err.code === 'invalid_or_expired_token') {
        setExpired(true);
        return;
      }
      setServer({ message: authErrorMessage(err), n: Date.now() });
    }
  }

  const photo = { src: imageFor('step:bloom'), alt: 'Filtredeki taze çekilmiş kahve ilk suyla kabarıyor' };

  if (expired) {
    return (
      <AuthShell
        kicker="Yeni şifre"
        title={<>Bu bağlantı <em>bayatlamış</em></>}
        lede="Bağlantının süresi dolmuş (30 dakika), daha önce kullanılmış ya da eksik kopyalanmış olabilir."
        photo={photo}
        back="/giris"
      >
        <div className="flex flex-col gap-gutter-md pt-gutter-xs">
          <p role="alert" className="flex items-start gap-gutter-sm rounded-[16px] border border-hairline bg-raised/80 px-gutter-md py-3 text-[14px] leading-[21px] text-text-2">
            <AuthIcon name="linkOff" className="mt-px text-[18px] text-accent" />
            Şifren değişmedi. Yeni bir bağlantı iste; birkaç saniyede e-postana gelir.
          </p>
          <ButtonLink to="/giris" replace state={{ forgot: true } satisfies AuthLocationState} variant="primary" block arrow>
            Yeni bağlantı iste
          </ButtonLink>
          <ButtonLink to="/giris" replace variant="ghost" block>
            Girişe dön
          </ButtonLink>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      kicker="Yeni şifre"
      title={<>Yeni bir <em>başlangıç</em></>}
      lede="Yeni şifreni belirle. Bu cihazda giriş yapılır, diğer tüm cihazlarından çıkış yapılır."
      photo={photo}
      back="/giris"
    >
      {!online && <OfflineNotice />}

      <form noValidate onSubmit={submit} className="flex flex-col gap-gutter-md pt-gutter-xs">
        <ErrorSummary items={submitted ? invalid.map(([id, message]) => ({ id, message })) : []} message={server?.message} focusKey={server?.n} />

        <PasswordField
          id={IDS.password}
          label="Yeni şifre"
          autoComplete="new-password"
          enterKeyHint="next"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          onBlur={blur(IDS.password)}
          error={shown(IDS.password)}
          icon="key"
          strength
          hint="En az 8 karakter; birkaç kelimelik bir cümle en iyisi."
        />
        <PasswordField
          id={IDS.confirm}
          label="Yeni şifre (tekrar)"
          autoComplete="new-password"
          enterKeyHint="done"
          required
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          onBlur={blur(IDS.confirm)}
          error={shown(IDS.confirm)}
          icon="lock"
        />

        <SubmitButton busy={busy} busyLabel="Kaydediliyor…">
          Şifremi yenile
        </SubmitButton>
        <p className="-mt-1 flex items-center justify-center gap-1.5 text-center text-[12px] leading-[18px] text-muted">
          <AuthIcon name="devices" className="text-[14px] text-accent" />
          Kayıtların hesabında kalır, hiçbiri silinmez.
        </p>
      </form>
    </AuthShell>
  );
}
