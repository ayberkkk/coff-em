import type { RouteObject } from 'react-router';
import { QuizScreen } from './QuizScreen';
import { ResultScreen } from './ResultScreen';

// Sahibi: suggest özelliği. Rotalar /app altında, göreli yazılır.
export const suggestRoutes: RouteObject[] = [
  { path: 'oner', element: <QuizScreen />, handle: { hideNav: true } },
  { path: 'oner/sonuc', element: <ResultScreen /> },
];
