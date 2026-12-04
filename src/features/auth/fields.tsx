// Form parçaları: etiketli girdi, şifre (göster/gizle + güç), hata özeti, gönder düğmesi.
import { useEffect, useId, useRef, useState, useSyncExternalStore, type InputHTMLAttributes, type ReactNode, type Ref } from 'react';
import { Button, cx } from '../../components/ui';
import { PASSWORD_MAX, PASSWORD_MIN } from '../../../shared/sync';
import { AuthIcon } from './AuthIcon';
import './auth.css';

type InputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> & {
  id: string;
  label: string;
  optional?: boolean;
  hint?: ReactNode;
  error?: string;
  trailing?: ReactNode;
  ref?: Ref<HTMLInputElement>;
};

export function TextField({ id, label, optional, hint, error, trailing, className, ref, ...rest }: InputProps) {
  const describedBy = [error && `${id}-err`, hint && `${id}-hint`].filter(Boolean).join(' ') || undefined;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="flex items-baseline justify-between gap-gutter-sm font-label text-label-lg font-semibold text-primary">
        {label}
        {optional && <span className="font-label text-label-sm font-medium text-on-surface-variant">isteğe bağlı</span>}
      </label>
      <div className="relative">
        <input
          ref={ref}
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cx('auth-input', !!trailing && 'has-trailing', className)}
          {...rest}
        />
        {trailing && <div className="absolute inset-y-0 right-1.5 flex items-center">{trailing}</div>}
      </div>
      {error && (
        <p id={`${id}-err`} className="auth-field-error">
          <AuthIcon name="error" className="mt-px text-[16px]" />
          {error}
        </p>
      )}
      {hint && (
        <div id={`${id}-hint`} className="font-label text-label-sm text-on-surface-variant">
          {hint}
        </div>
      )}
    </div>
  );
}

/** Şifre alanı: göster/gizle düğmesi; `strength` ile güç çubuğu ve ipucu. */
export function PasswordField({ strength, hint, ...props }: InputProps & { strength?: boolean }) {
  const [shown, setShown] = useState(false);
  const value = typeof props.value === 'string' ? props.value : '';
  const s = strength ? passwordStrength(value) : null;
  return (
    <TextField
      {...props}
      type={shown ? 'text' : 'password'}
      autoCapitalize="none"
      autoCorrect="off"
      spellCheck={false}
      maxLength={PASSWORD_MAX}
      trailing={
        <button
          type="button"
          className="auth-eye"
          aria-pressed={shown}
          aria-controls={props.id}
          aria-label={shown ? 'Şifreyi gizle' : 'Şifreyi göster'}
          title={shown ? 'Şifreyi gizle' : 'Şifreyi göster'}
          onClick={() => setShown((v) => !v)}
        >
          <AuthIcon name={shown ? 'visibilityOff' : 'visibility'} />
        </button>
      }
      hint={
        s ? (
          <div className="flex flex-col gap-1.5 pt-0.5">
            <div className="auth-meter" data-level={s.level} aria-hidden>
              <span />
              <span />
              <span />
              <span />
            </div>
            <span aria-live="polite">
              {value ? <><b className="text-primary">{s.label}.</b> {s.tip}</> : hint}
            </span>
          </div>
        ) : (
          hint
        )
      }
    />
  );
}

export interface Strength {
  level: 0 | 1 | 2 | 3 | 4;
  label: string;
  tip: string;
}

const COMMON = ['12345678', '123456789', 'password', 'qwerty', 'sifre', 'şifre', 'parola', 'kahve123', '11111111', 'abcdefgh', 'iloveyou'];

/** Kaba ama dürüst bir güç tahmini: uzunluk ağırlıklı, yaygın kalıplar zayıf. */
export function passwordStrength(pw: string): Strength {
  if (!pw) return { level: 0, label: '', tip: '' };
  if (pw.length < PASSWORD_MIN) return { level: 1, label: 'Çok kısa', tip: `En az ${PASSWORD_MIN} karakter olmalı (${pw.length}/${PASSWORD_MIN}).` };
  const lower = pw.toLocaleLowerCase('tr');
  if (COMMON.some((c) => lower.includes(c)) || /^(.)\1+$/.test(pw)) {
    return { level: 1, label: 'Zayıf', tip: 'Çok bilinen bir kalıp; tahmin edilmesi kolay.' };
  }
  const classes = [/[a-zçğıöşü]/, /[A-ZÇĞİÖŞÜ]/, /\d/, /[^\p{L}\d]/u].filter((r) => r.test(pw)).length;
  let score = 1;
  if (pw.length >= 12) score++;
  if (pw.length >= 16) score++;
  if (classes >= 3) score++;
  const level = Math.min(4, Math.max(2, score)) as 2 | 3 | 4;
  return {
    level,
    label: ['', '', 'İdare eder', 'İyi', 'Güçlü'][level],
    tip: level < 4 ? 'Daha uzun yap: birkaç kelimelik bir cümle en iyisi.' : 'Harika, bunu bir şifre yöneticisine kaydet.',
  };
}

export interface SummaryItem {
  id: string;
  message: string;
}

/** Gönderimde görünen hata özeti; alanlara bağlantı verir. */
export function ErrorSummary({ items, message, focusKey }: { items: SummaryItem[]; message?: string; focusKey?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  // Yalnızca sunucu hatasında özete odaklan (alan hatalarında ilk hatalı alana odaklanılır).
  useEffect(() => {
    if (focusKey && message && !items.length) ref.current?.focus();
  }, [focusKey, message, items.length]);
  if (!items.length && !message) return null;
  return (
    <div ref={ref} tabIndex={-1} role="alert" aria-labelledby={titleId} className="auth-summary flex flex-col gap-1">
      <p id={titleId} className="flex items-center gap-gutter-xs font-label text-label-lg font-bold">
        <AuthIcon name="error" className="text-[18px]" />
        {message ?? (items.length === 1 ? 'Bir şeyi düzeltmen gerek' : `${items.length} şeyi düzeltmen gerek`)}
      </p>
      {items.length > 0 && (
        <ul className="flex flex-col gap-0.5 pl-6 font-body text-body-md">
          {items.map((it) => (
            <li key={it.id}>
              <a
                href={`#${it.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  document.getElementById(it.id)?.focus();
                }}
              >
                {it.message}
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function SubmitButton({ busy, busyLabel, children, disabled }: { busy: boolean; busyLabel: string; children: ReactNode; disabled?: boolean }) {
  return (
    <Button type="submit" variant="primary" block disabled={busy || disabled} aria-busy={busy} className="min-h-14 text-[17px]">
      {busy ? (
        <>
          <span className="auth-spinner" aria-hidden />
          {busyLabel}
        </>
      ) : (
        children
      )}
    </Button>
  );
}

const subscribeOnline = (cb: () => void) => {
  window.addEventListener('online', cb);
  window.addEventListener('offline', cb);
  return () => {
    window.removeEventListener('online', cb);
    window.removeEventListener('offline', cb);
  };
};

export function useOnline() {
  return useSyncExternalStore(subscribeOnline, () => navigator.onLine !== false, () => true);
}

export function OfflineNotice() {
  return (
    <p role="status" className="flex items-center gap-gutter-sm rounded-lg border-2 border-outline-variant bg-surface-container px-gutter-md py-gutter-sm font-body text-body-md text-on-surface">
      <AuthIcon name="wifiOff" className="text-[20px] text-crema" />
      İnternet yok — bağlanınca tekrar dene.
    </p>
  );
}

// --- Doğrulama ---
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateEmail(v: string): string | undefined {
  const s = v.trim();
  if (!s) return 'E-postanı yaz.';
  if (s.length > 254 || !EMAIL_RE.test(s)) return 'Geçerli bir e-posta yaz (örn. ad@ornek.com).';
  return undefined;
}

export function validateNewPassword(v: string): string | undefined {
  if (!v) return 'Bir şifre belirle.';
  if (v.length < PASSWORD_MIN) return `Şifre en az ${PASSWORD_MIN} karakter olmalı.`;
  if (v.length > PASSWORD_MAX) return `Şifre en fazla ${PASSWORD_MAX} karakter olabilir.`;
  return undefined;
}

/** "from" state'i: yalnızca uygulama içi, giriş akışı dışı yollar. */
export function safeReturnPath(from: unknown): string {
  if (typeof from !== 'string' || !from.startsWith('/') || from.startsWith('//')) return '/';
  if (/^\/(giris|kayit|hosgeldin)(\/|$|\?)/.test(from)) return '/';
  return from;
}

export interface AuthLocationState {
  from?: string;
  email?: string;
}
