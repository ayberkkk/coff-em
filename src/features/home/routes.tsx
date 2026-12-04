import type { RouteObject } from 'react-router';
import { HomeScreen } from './HomeScreen';

// Sahibi: home özelliği. Rotalar /app altında, göreli yazılır.
export const homeRoutes: RouteObject[] = [
  { index: true, element: <HomeScreen /> },
];
