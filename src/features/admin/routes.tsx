import type { RouteObject } from 'react-router';
import { AdminScreen } from './AdminScreen';

// Sahibi: admin özelliği. Bağlantı yalnızca admin'e görünür; sunucu diğerlerine 404 döner.
export const adminRoutes: RouteObject[] = [{ path: 'yonetim', element: <AdminScreen />, handle: { hideNav: true } }];
