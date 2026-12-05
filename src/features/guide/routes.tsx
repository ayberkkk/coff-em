import type { RouteObject } from 'react-router';
import { GuideScreen } from './GuideScreen';
import { RecipeDetailScreen } from './RecipeDetailScreen';
import { BrewModeScreen } from './BrewModeScreen';

// Sahibi: guide özelliği. Rotalar /app altında, göreli yazılır.
// Tarif detayı tasarımda alt menüsüz (yapışkan "Demlemeye başla" çubuğu var) → hideNav.
export const guideRoutes: RouteObject[] = [
  { path: 'rehber', element: <GuideScreen /> },
  { path: 'rehber/tarif/:recipeId', element: <RecipeDetailScreen />, handle: { hideNav: true, wide: true } },
  { path: 'rehber/tarif/:recipeId/demle', element: <BrewModeScreen />, handle: { hideNav: true, bare: true } },
];
