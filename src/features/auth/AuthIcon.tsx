// Yalnızca giriş/kayıt ekranlarında kullanılan birkaç ikon (ortak icons.ts'e dokunmadan).
import visibility from '@material-symbols/svg-400/outlined/visibility.svg?raw';
import visibilityOff from '@material-symbols/svg-400/outlined/visibility_off.svg?raw';
import mail from '@material-symbols/svg-400/outlined/mail.svg?raw';
import lock from '@material-symbols/svg-400/outlined/lock.svg?raw';
import logout from '@material-symbols/svg-400/outlined/logout.svg?raw';
import wifiOff from '@material-symbols/svg-400/outlined/wifi_off.svg?raw';
import cloudDone from '@material-symbols/svg-400/outlined/cloud_done.svg?raw';
import cloudOff from '@material-symbols/svg-400/outlined/cloud_off.svg?raw';
import error from '@material-symbols/svg-400/outlined/error.svg?raw';
import key from '@material-symbols/svg-400/outlined/key.svg?raw';
import devices from '@material-symbols/svg-400/outlined/devices.svg?raw';
import close from '@material-symbols/svg-400/outlined/close.svg?raw';
import person from '@material-symbols/svg-400/outlined/person.svg?raw';
import markEmailRead from '@material-symbols/svg-400/outlined/mark_email_read.svg?raw';
import linkOff from '@material-symbols/svg-400/outlined/link_off.svg?raw';
import sync from '@material-symbols/svg-400/outlined/sync.svg?raw';
import chevronRight from '@material-symbols/svg-400/outlined/chevron_right.svg?raw';
import addLink from '@material-symbols/svg-400/outlined/add_link.svg?raw';

const ICONS = { visibility, visibilityOff, mail, lock, logout, wifiOff, cloudDone, cloudOff, error, key, devices, close, person, markEmailRead, linkOff, sync, chevronRight, addLink };
export type AuthIconName = keyof typeof ICONS;

const html = Object.fromEntries(
  Object.entries(ICONS).map(([k, svg]) => [
    k,
    svg.replace(/width="48" height="48"/, 'width="1em" height="1em" fill="currentColor" aria-hidden="true" focusable="false"'),
  ]),
) as Record<AuthIconName, string>;

export function AuthIcon({ name, className = '' }: { name: AuthIconName; className?: string }) {
  return (
    <span
      aria-hidden
      className={`inline-flex shrink-0 items-center justify-center leading-none [&>svg]:block ${className}`}
      dangerouslySetInnerHTML={{ __html: html[name] }}
    />
  );
}
