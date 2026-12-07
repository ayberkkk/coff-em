import type { RouteObject } from 'react-router';
import { AdminScreen } from './AdminScreen';
import { AdminUserScreen } from './AdminUserScreen';

// Sahibi: admin özelliği. Menüde bağlantısı yok (yalnızca /app/yonetim adresiyle); sunucu admin olmayana 404 döner.
export const adminRoutes: RouteObject[] = [
  { path: 'yonetim', element: <AdminScreen />, handle: { hideNav: true } },
  { path: 'yonetim/uye/:userId', element: <AdminUserScreen />, handle: { hideNav: true } },
];
