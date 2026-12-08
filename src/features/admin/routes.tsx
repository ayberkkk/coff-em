import type { RouteObject } from 'react-router';
import { AdminLayout } from './AdminLayout';
import { AuditScreen, MembersScreen, OverviewScreen } from './AdminScreen';
import { AdminUserScreen } from './AdminUserScreen';

// Sahibi: admin özelliği. Uygulama düzeninin (AppLayout) dışında, kendi düzeniyle (AdminLayout) açılır.
// Sunucu admin olmayan herkese 404 döner; ekranlar bunu "erişimin yok" olarak gösterir.
export const adminRoutes: RouteObject[] = [
  {
    path: 'yonetim',
    element: <AdminLayout />,
    children: [
      { index: true, element: <OverviewScreen />, handle: { title: 'Genel bakış' } },
      { path: 'uyeler', element: <MembersScreen />, handle: { title: 'Üyeler' } },
      { path: 'kayit', element: <AuditScreen />, handle: { title: 'İşlem kaydı' } },
      { path: 'uye/:userId', element: <AdminUserScreen />, handle: { title: 'Üye detayı' } },
    ],
  },
];
