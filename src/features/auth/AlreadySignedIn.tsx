import type { AccountInfo } from '../../../shared/sync';
import { ButtonLink } from '../../components/ui';
import { accountName } from '../../hooks/useAccount';
import { AuthShell } from './AuthShell';

/** Giriş/kayıt sayfasına hesaplıyken gelindiyse. */
export function AlreadySignedIn({ account }: { account: AccountInfo & { email: string } }) {
  return (
    <AuthShell kicker="Hesap" title={<>Zaten <em>buradasın</em></>} lede={<>Bu cihaz <b className="text-primary">{account.email}</b> hesabına bağlı. Başka bir hesaba geçmek için önce Ben sayfasından çıkış yap.</>}>
      <div className="flex flex-col gap-gutter-sm">
        <ButtonLink to="/" replace variant="primary" block>
          Devam et, {accountName(account)}
        </ButtonLink>
        <ButtonLink to="/ben" replace variant="secondary" block>
          Ben sayfasına git
        </ButtonLink>
      </div>
    </AuthShell>
  );
}
