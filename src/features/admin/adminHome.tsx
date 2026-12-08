// Admin uygulamayı açınca (oturum başına bir kez) doğrudan yönetim paneline düşer.
// Panelden "Uygulamaya geç" denirse bu oturumda bir daha yönlendirilmez.
import { Navigate, Outlet } from 'react-router';
import { useAccount } from '../../hooks/useAccount';

const KEY = 'coffem.adminChoseApp';

export function markAppChosen() {
  try {
    sessionStorage.setItem(KEY, '1');
  } catch {
    // gizli mod vb.: yönlendirme her seferinde olur, sorun değil
  }
}

const choseApp = () => {
  try {
    return sessionStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
};

/** Ana sayfa sarmalayıcısı: admin ise /yonetim'e, değilse ana sayfaya. */
export function AdminHomeRedirect() {
  const { account } = useAccount();
  if (account?.isAdmin && !choseApp()) return <Navigate to="/yonetim" replace />;
  return <Outlet />;
}
