import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { Button } from '../../components/ui';
import { authErrorMessage, requestPasswordReset } from '../../db/auth';
import { AuthIcon } from './AuthIcon';
import { ErrorSummary, SubmitButton, TextField, useOnline, validateEmail } from './fields';
import { Sheet } from './Sheet';

const EMAIL_ID = 'fp-email';
const RESEND_COOLDOWN_S = 60;

/**
 * "Şifremi unuttum": e-postaya 30 dk geçerli bir bağlantı ister. Hesap olsun olmasın
 * (sunucu gibi) her zaman "gönderdik" der; böylece hangi e-postanın kayıtlı olduğu anlaşılmaz.
 */
export function ForgotPasswordSheet({ open, onClose, initialEmail }: { open: boolean; onClose: () => void; initialEmail: string }) {
  const online = useOnline();
  const [email, setEmail] = useState(initialEmail);
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [server, setServer] = useState<{ message: string; n: number }>();
  const [sentTo, setSentTo] = useState<string>();
  const [resent, setResent] = useState(false);
  const [cooldownUntil, setCooldownUntil] = useState(0);
  const [now, setNow] = useState(() => Date.now());

  // Pencere her açıldığında (henüz gönderilmediyse) giriş alanındaki e-postayı al.
  useEffect(() => {
    if (open && !sentTo) {
      setEmail(initialEmail);
      setSubmitted(false);
      setServer(undefined);
    }
    // initialEmail yalnızca açılışta okunur
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const cooldown = Math.max(0, Math.ceil((cooldownUntil - now) / 1000));
  const ticking = cooldown > 0;
  useEffect(() => {
    if (!ticking) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [ticking]);

  const error = validateEmail(email);

  async function send(to: string) {
    if (!online) {
      setServer({ message: 'İnternet yok — bağlanınca tekrar dene.', n: Date.now() });
      return false;
    }
    setBusy(true);
    setServer(undefined);
    try {
      await requestPasswordReset(to);
      setSentTo(to);
      setCooldownUntil(Date.now() + RESEND_COOLDOWN_S * 1000);
      setNow(Date.now());
      return true;
    } catch (err) {
      setServer({ message: authErrorMessage(err), n: Date.now() });
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    setSubmitted(true);
    if (error) {
      document.getElementById(EMAIL_ID)?.focus();
      return;
    }
    await send(email.trim());
  }

  async function resend() {
    if (!sentTo || cooldown || busy) return;
    setResent(false);
    if (await send(sentTo)) setResent(true);
  }

  function changeEmail() {
    setSentTo(undefined);
    setResent(false);
    setSubmitted(false);
    setServer(undefined);
    setTimeout(() => document.getElementById(EMAIL_ID)?.focus(), 0);
  }

  const pairingLine = (
    <p className="text-center text-[13px] leading-[20px] text-muted">
      Hesabın açık başka bir cihazın mı var?{' '}
      <Link to="/ben#cihazlar" onClick={onClose} className="text-text-2 underline decoration-line underline-offset-4 hover:text-on-surface">
        Eşleştirme koduyla bağlan
      </Link>
    </p>
  );

  return (
    <Sheet
      open={open}
      onClose={onClose}
      kicker="Şifremi unuttum"
      title={sentTo ? <>E-postana <em>bak</em></> : <>Şifreni <em>yenileyelim</em></>}
    >
      {sentTo ? (
        <div className="flex flex-col gap-gutter-lg">
          <div role="status" className="flex items-start gap-gutter-md rounded-[20px] border border-hairline bg-raised px-gutter-md py-gutter-md">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-accent-soft text-accent">
              <AuthIcon name="markEmailRead" className="text-[22px]" />
            </span>
            <div className="flex min-w-0 flex-col gap-1">
              <p className="text-[16px] font-medium leading-[23px] text-on-surface">E-postana bir bağlantı gönderdik</p>
              <p className="break-words text-[14px] leading-[21px] text-text-2">
                <b className="font-medium text-on-surface">{sentTo}</b> kayıtlıysa bağlantı yolda. 30 dakika geçerli. Gelmediyse spam klasörüne bak.
              </p>
              {resent && <p className="pt-1 text-[13px] leading-[19px] text-accent">Yeni bir bağlantı gönderdik; öncekiler artık geçersiz.</p>}
            </div>
          </div>

          <ErrorSummary items={[]} message={server?.message} focusKey={server?.n} />

          <div className="flex flex-col gap-gutter-sm">
            <Button variant="outline" block onClick={resend} disabled={!!cooldown || busy} aria-busy={busy}>
              {busy ? (
                <>
                  <span className="auth-spinner" aria-hidden />
                  Gönderiliyor…
                </>
              ) : cooldown ? (
                <>Tekrar gönder ({cooldown} sn)</>
              ) : (
                'Tekrar gönder'
              )}
            </Button>
            <Button variant="ghost" block onClick={changeEmail}>
              Başka bir e-posta dene
            </Button>
          </div>
          {pairingLine}
        </div>
      ) : (
        <form noValidate onSubmit={submit} className="flex flex-col gap-gutter-md">
          <p className="text-[15px] leading-[23px] text-text-2">Hesabının e-postasını yaz; yeni bir şifre belirlemen için bir bağlantı gönderelim.</p>
          <ErrorSummary items={[]} message={server?.message} focusKey={server?.n} />
          <TextField
            id={EMAIL_ID}
            label="E-posta"
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="send"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={submitted ? error : undefined}
            icon="mail"
          />
          <SubmitButton busy={busy} busyLabel="Gönderiliyor…">
            Bağlantıyı gönder
          </SubmitButton>
          {pairingLine}
        </form>
      )}
    </Sheet>
  );
}
