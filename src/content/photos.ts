// Tarif fotoğrafları (Freepik / Pexels / Unsplash, public/photos/recipes/<recipeId>/ altında).
// Bu dosyayı fotoğraf hattı yazar: hangi tarifin kapak ve adım fotoğrafı varsa burada listelenir.
// Fotoğraf yoksa arayüz içecek fotoğrafına (images.ts) ya da nötr yer tutucuya düşer.

export type PhotoSource = 'Freepik' | 'Pexels' | 'Unsplash';

export interface PhotoCredit {
  /** Fotoğrafçı (Freepik: @handle) */
  author: string;
  /** Kaynak öğe sayfası */
  url: string;
  source: PhotoSource;
}

export interface RecipePhotos {
  /** /photos/recipes/<id>/hero.webp */
  hero?: string;
  /** Adım sırasıyla (0 tabanlı dizi); eksik adım undefined */
  steps: (string | undefined)[];
  /** Ücretsiz lisans atıfı */
  credit?: PhotoCredit;
}

export interface PhotoCreditEntry {
  recipeId: string;
  title: string;
  author: string;
  url: string;
  /** Yoksa 'Freepik' */
  source?: PhotoSource;
}

/** Ücretsiz lisans atıf listesi (Freepik artık magnific.com'a yönlendiriyor; Pexels/Unsplash lisansı atıf istemez, yine de listelenir). */
export const PHOTO_CREDITS: PhotoCreditEntry[] = [
  {
    recipeId: 'turk-kahvesi',
    title: 'Close-up vintage coffee maker set',
    author: '@magnific',
    url: 'https://www.freepik.com/free-photo/close-up-vintage-coffee-maker-set_5898254.htm',
  },
  {
    recipeId: 'v60',
    title: 'Barista pouring coffee with chemex',
    author: '@valeria_aksakova',
    url: 'https://www.freepik.com/free-photo/barista-pouring-coffee-with-chemex_40796389.htm',
  },
  {
    recipeId: 'aeropress',
    title: 'View of the process of making pressed coffee',
    author: '@magnific',
    url: 'https://www.freepik.com/free-photo/view-process-making-pressed-coffee_38659107.htm',
  },
  {
    recipeId: 'french-press',
    title: 'Still life of press kit for coffee',
    author: '@pikisuperstar',
    url: 'https://www.freepik.com/free-photo/still-life-press-kit-coffee_38266702.htm',
  },
  {
    recipeId: 'soguk-demleme',
    title: 'Closeup of a glass of cold coffee with a bottle in the background',
    author: '@wirestock',
    url: 'https://www.freepik.com/free-photo/closeup-glass-cold-coffee-with-bottle-background_29131706.htm',
  },
  {
    recipeId: 'moka-pot',
    title: 'Front view cups of black coffee',
    author: '@magnific',
    url: 'https://www.freepik.com/free-photo/front-view-cups-black-coffee_6009360.htm',
  },
  {
    recipeId: 'espresso',
    title: 'Steaming espresso cup on grey background. Closeup',
    author: '@valeria_aksakova',
    url: 'https://www.freepik.com/free-photo/steaming-espresso-cup-grey-background-closeup_22063325.htm',
  },
  {
    recipeId: 'latte',
    title: 'Closeup of a frothy chocolate drink in a glass on a wooden table',
    author: '@wirestock',
    url: 'https://www.freepik.com/free-photo/closeup-frothy-chocolate-drink-glass-wooden-table_12751153.htm',
  },
  {
    recipeId: 'cappuccino',
    title: 'Coffee with latte art in a white ceramic cup on a table',
    author: '@wirestock',
    url: 'https://www.freepik.com/free-photo/coffee-with-latte-art-white-ceramic-cup-table_8281365.htm',
  },
  {
    recipeId: 'buzlu-latte',
    title: 'Iced coffee in a glass with ice and sugar syrup',
    author: '@ededchechine',
    url: 'https://www.freepik.com/free-photo/iced-coffee-glass-with-ice-sugar-syrup_10471056.htm',
  },
  {
    recipeId: 'sutlu-turk-kahvesi',
    title: 'Hand of a Woman Pouring Milk into Coffee',
    author: 'Feyza Daştan',
    url: 'https://www.pexels.com/photo/hand-of-a-woman-pouring-milk-into-coffee-26755320/',
    source: 'Pexels',
  },
  {
    recipeId: 'moka-latte',
    title: 'Elegant Coffee Setup with Moka Pot and Latte',
    author: 'Cemrecan Yurtman',
    url: 'https://www.pexels.com/photo/elegant-coffee-setup-with-moka-pot-and-latte-30226632/',
    source: 'Pexels',
  },
  {
    recipeId: 'moka-americano',
    title: 'Morning Coffee Pour with Moka Pot',
    author: 'Nano Erdozain',
    url: 'https://www.pexels.com/photo/morning-coffee-pour-with-moka-pot-31710614/',
    source: 'Pexels',
  },
  {
    recipeId: 'americano',
    title: 'Cup of fresh coffee on table',
    author: 'Diana ✨',
    url: 'https://www.pexels.com/photo/cup-of-fresh-coffee-on-table-6253942/',
    source: 'Pexels',
  },
  {
    recipeId: 'flat-white',
    title: 'Cappuccino in Coffee Cup',
    author: 'Maxim Chizhevsky',
    url: 'https://www.pexels.com/photo/cappuccino-in-coffee-cup-15920111/',
    source: 'Pexels',
  },
  {
    recipeId: 'mocha',
    title: 'A Glass with Coffee with Whipped Cream and Chocolate on Top',
    author: 'Franco Monsalvo',
    url: 'https://www.pexels.com/photo/a-glass-with-coffee-with-whipped-cream-and-chocolate-on-top-17506136/',
    source: 'Pexels',
  },
  {
    recipeId: 'karamel-latte',
    title: 'Close-Up Photo of a Mocha Drink with Whipped Cream and Caramel on Top',
    author: 'Natalya Sh',
    url: 'https://www.pexels.com/photo/close-up-photo-of-a-mocha-drink-with-whipped-cream-and-caramel-on-top-9336211/',
    source: 'Pexels',
  },
  {
    recipeId: 'hazir-kahve',
    title: 'Close-up of Instant Coffee Granules in a Jar',
    author: 'fewmiracles',
    url: 'https://www.pexels.com/photo/close-up-of-instant-coffee-granules-in-a-jar-29306575/',
    source: 'Pexels',
  },
  {
    recipeId: 'sutlu-hazir-kahve',
    title: 'A Hot Beverage with Cinnamon Dusting',
    author: 'Clever Tiger',
    url: 'https://www.pexels.com/photo/a-hot-beverage-with-cinnamon-dusting-5287227/',
    source: 'Pexels',
  },
];

export const RECIPE_PHOTOS: Record<string, RecipePhotos> = Object.fromEntries(
  PHOTO_CREDITS.map(({ recipeId, author, url, source }) => [
    recipeId,
    {
      hero: `/photos/recipes/${recipeId}/hero.webp`,
      steps: [],
      credit: { author, url, source: source ?? 'Freepik' },
    } satisfies RecipePhotos,
  ]),
);

export function recipePhotos(recipeId: string): RecipePhotos {
  return RECIPE_PHOTOS[recipeId] ?? { steps: [] };
}
