// Tarif fotoğrafları (Freepik, public/photos/recipes/<recipeId>/ altında).
// Bu dosyayı fotoğraf hattı yazar: hangi tarifin kapak ve adım fotoğrafı varsa burada listelenir.
// Fotoğraf yoksa arayüz çizime (DrinkArt / BrewStepArt) düşer.

export interface RecipePhotos {
  /** /photos/recipes/<id>/hero.webp */
  hero?: string;
  /** Adım sırasıyla (0 tabanlı dizi); eksik adım undefined */
  steps: (string | undefined)[];
}

export const RECIPE_PHOTOS: Record<string, RecipePhotos> = {};

export function recipePhotos(recipeId: string): RecipePhotos {
  return RECIPE_PHOTOS[recipeId] ?? { steps: [] };
}
