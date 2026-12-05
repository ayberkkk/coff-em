import { Navigate, Outlet, type RouteObject } from 'react-router';
import { isWelcomed } from '../../db/auth';
import { WelcomeScreen } from './WelcomeScreen';
import { SignupScreen } from './SignupScreen';
import { LoginScreen } from './LoginScreen';
import { ResetPasswordScreen } from './ResetPasswordScreen';

// Sahibi: auth özelliği. Rotalar /app altında, göreli yazılır.
export const authRoutes: RouteObject[] = [
  { path: 'hosgeldin', element: <WelcomeScreen />, handle: { hideNav: true, bare: true } },
  { path: 'kayit', element: <SignupScreen />, handle: { hideNav: true, bare: true } },
  { path: 'giris', element: <LoginScreen />, handle: { hideNav: true, bare: true } },
  // E-postadaki şifre yenileme bağlantısı: /app/sifre-yenile#token=…
  { path: 'sifre-yenile', element: <ResetPasswordScreen />, handle: { hideNav: true, bare: true } },
];

/**
 * Yalnızca kök (/) için: ilk açılışta hoş geldin ekranına yönlendirir. Derin linkler
 * (/rehber/…, /gunluk/… vb.) asla yönlendirilmez. Hesap açan/giren cihaz da işaretlenir.
 */
export function WelcomeGate() {
  return isWelcomed() ? <Outlet /> : <Navigate to="/hosgeldin" replace />;
}
