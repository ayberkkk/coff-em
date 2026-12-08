import type { AccountInfo } from '../../../shared/sync';
import { ButtonLink } from '../../components/ui';
import { accountName } from '../../hooks/useAccount';
import { AuthShell } from './AuthShell';
import { imageFor } from '../../content/images';

/** Giriş/kayıt sayfasına hesaplıyken gelindiyse. */
export function AlreadySignedIn({ account }: { account: AccountInfo & { email: string } }) {
  return (
    <AuthShell photo={{ src: imageFor('mood:enjoy'), alt: 'Kitapların yanında bir fincan kahve' }} kicker="Hesap" title={<>Zaten <em>buradasın</em></>} lede={<>Bu cihaz <b className="font-medium text-on-surface">{account.email}</b> hesabına bağlı. Başka bir hesaba geçmek için önce Ben sayfasından çıkış yap.</>}>
      <div className="flex flex-col gap-gutter-sm">
        <ButtonLink to="/" replace variant="primary" block>
          Devam et, {accountName(account)}
        </ButtonLink>
        {account.isAdmin && (
          <ButtonLink to="/yonetim" replace variant="outline" block>
            Yönetim paneline git
          </ButtonLink>
        )}
        <ButtonLink to="/ben" replace variant="outline" block>
          Ben sayfasına git
        </ButtonLink>
      </div>
    </AuthShell>
  );
}
