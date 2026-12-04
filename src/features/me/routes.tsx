import type { RouteObject } from 'react-router';
import { MeScreen } from './MeScreen';
import { EditBeanScreen, NewBeanScreen } from '../beans/BeanFormScreen';

// Sahibi: me özelliği. Rotalar /app altında, göreli yazılır.
export const meRoutes: RouteObject[] = [
  { path: 'ben', element: <MeScreen /> },
  { path: 'ben/kahve/yeni', element: <NewBeanScreen />, handle: { hideNav: true } },
  { path: 'ben/kahve/:beanId', element: <EditBeanScreen />, handle: { hideNav: true } },
];
