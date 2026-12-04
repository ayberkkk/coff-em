// Uygulamadaki gerçek fotoğraflar (SVG çizimlerin yerine).
// Dosyalar public/photos/<grup>/<ad>.webp altında; kaynak: Freepik / Pexels / Unsplash (bkz. IMAGE_CREDITS).
// Bu dosyayı fotoğraf hattı doldurur. Anahtar yoksa arayüz nötr bir yer tutucu gösterir.

import { PHOTO_CREDITS } from './photos';

export type ImageKey =
  // içecekler (src/content/drinks.ts id'leri)
  | `drink:${'turk-kahvesi' | 'sutlu-turk-kahvesi' | 'filtre' | 'french-press' | 'moka' | 'aeropress' | 'cold-brew' | 'espresso' | 'latte' | 'cappuccino' | 'flat-white' | 'americano' | 'mocha' | 'karamel-latte' | 'buzlu-latte' | 'hazir-kahve' | 'sutlu-hazir-kahve'}`
  // ekipmanlar
  | `equipment:${'cezve' | 'frenchpress' | 'v60' | 'moka' | 'espresso' | 'aeropress' | 'none' | 'kettle' | 'grinder'}`
  // soru akışı
  | `mood:${'wake' | 'enjoy' | 'light' | 'sweet'}`
  | `milk:${'yes' | 'no' | 'any'}`
  | `time:${'quick' | 'medium' | 'relaxed'}`
  // bölgeler (src/content/regions.ts id'leri)
  | `region:${'etiyopya' | 'kolombiya' | 'brezilya' | 'kenya' | 'guatemala' | 'endonezya'}`
  // demleme adımları (src/art/brewStepClassify.ts BrewAction)
  | `step:${'heat' | 'grind' | 'rinse' | 'add-coffee' | 'bloom' | 'pour' | 'stir' | 'steep' | 'press' | 'brew-espresso' | 'steam-milk' | 'serve' | 'wait-long' | 'other'}`
  // boş ekranlar ve diğer
  | `spot:${'empty-journal' | 'taste-waiting' | 'not-found' | 'offline'}`
  | `misc:${'beans-pile' | 'bag' | 'map-cup'}`;

export interface ImageCredit {
  key: ImageKey | `recipe:${string}`;
  title: string;
  author: string;
  url: string;
  source: 'Freepik' | 'Pexels' | 'Unsplash';
}

/** İçecek → aynı içeceğin tarif kapağı (public/photos/recipes/<tarifId>/hero.webp); ayrı indirme yok. */
const DRINK_RECIPE: Record<string, string> = {
  'turk-kahvesi': 'turk-kahvesi',
  'sutlu-turk-kahvesi': 'sutlu-turk-kahvesi',
  filtre: 'v60',
  'french-press': 'french-press',
  moka: 'moka-pot',
  aeropress: 'aeropress',
  'cold-brew': 'soguk-demleme',
  espresso: 'espresso',
  latte: 'latte',
  cappuccino: 'cappuccino',
  'flat-white': 'flat-white',
  americano: 'americano',
  mocha: 'mocha',
  'karamel-latte': 'karamel-latte',
  'buzlu-latte': 'buzlu-latte',
  'hazir-kahve': 'hazir-kahve',
  'sutlu-hazir-kahve': 'sutlu-hazir-kahve',
};

/** key → /photos/... yolu (webp, 4:5; bölgeler 4:3) */
export const IMAGES: Partial<Record<ImageKey, string>> = {
  ...(Object.fromEntries(
    Object.entries(DRINK_RECIPE).map(([drink, recipe]) => [`drink:${drink}`, `/photos/recipes/${recipe}/hero.webp`]),
  ) as Partial<Record<ImageKey, string>>),
  'equipment:cezve': '/photos/equipment/cezve.webp',
  'equipment:frenchpress': '/photos/equipment/frenchpress.webp',
  'equipment:v60': '/photos/equipment/v60.webp',
  'equipment:moka': '/photos/equipment/moka.webp',
  'equipment:espresso': '/photos/equipment/espresso.webp',
  'equipment:aeropress': '/photos/equipment/aeropress.webp',
  'equipment:none': '/photos/equipment/none.webp',
  'equipment:kettle': '/photos/equipment/kettle.webp',
  'equipment:grinder': '/photos/equipment/grinder.webp',
  'mood:wake': '/photos/mood/wake.webp',
  'mood:enjoy': '/photos/mood/enjoy.webp',
  'mood:light': '/photos/mood/light.webp',
  'mood:sweet': '/photos/mood/sweet.webp',
  'milk:yes': '/photos/milk/yes.webp',
  'milk:no': '/photos/milk/no.webp',
  'time:quick': '/photos/time/quick.webp',
  'time:medium': '/photos/time/medium.webp',
  'time:relaxed': '/photos/time/relaxed.webp',
  'region:etiyopya': '/photos/region/etiyopya.webp',
  'region:kolombiya': '/photos/region/kolombiya.webp',
  'region:brezilya': '/photos/region/brezilya.webp',
  'region:kenya': '/photos/region/kenya.webp',
  'region:guatemala': '/photos/region/guatemala.webp',
  'region:endonezya': '/photos/region/endonezya.webp',
  'step:heat': '/photos/step/heat.webp',
  'step:grind': '/photos/step/grind.webp',
  'step:rinse': '/photos/step/rinse.webp',
  'step:add-coffee': '/photos/step/add-coffee.webp',
  'step:bloom': '/photos/step/bloom.webp',
  'step:pour': '/photos/step/pour.webp',
  'step:stir': '/photos/step/stir.webp',
  'step:steep': '/photos/step/steep.webp',
  'step:press': '/photos/step/press.webp',
  'step:brew-espresso': '/photos/step/brew-espresso.webp',
  'step:steam-milk': '/photos/step/steam-milk.webp',
  'step:serve': '/photos/step/serve.webp',
  'step:wait-long': '/photos/step/wait-long.webp',
  'step:other': '/photos/step/other.webp',
  'spot:empty-journal': '/photos/spot/empty-journal.webp',
  'spot:taste-waiting': '/photos/spot/taste-waiting.webp',
  'spot:not-found': '/photos/spot/not-found.webp',
  'spot:offline': '/photos/spot/offline.webp',
  'misc:beans-pile': '/photos/misc/beans-pile.webp',
  'misc:bag': '/photos/misc/bag.webp',
  'misc:map-cup': '/photos/misc/map-cup.webp',
  'milk:any': '/photos/milk/any.webp',
};

export const IMAGE_CREDITS: ImageCredit[] = [
  // içecekler: tarif kapağının atıfı (photos.ts)
  ...Object.entries(DRINK_RECIPE).flatMap(([drink, recipe]): ImageCredit[] => {
    const c = PHOTO_CREDITS.find((p) => p.recipeId === recipe);
    return c
      ? [{ key: `drink:${drink}` as ImageKey, title: c.title, author: c.author, url: c.url, source: c.source ?? 'Freepik' }]
      : [];
  }),
  { key: 'equipment:cezve', title: 'Gray cezve pot', author: 'Kyrylo Kholopkin', url: 'https://unsplash.com/photos/gray-cezve-pot-b0Nk_6HvEUo', source: 'Unsplash' },
  { key: 'equipment:frenchpress', title: 'Coffee in a Percolator', author: 'Vinícius Vieira ft', url: 'https://www.pexels.com/photo/coffee-in-a-percolator-22608921/', source: 'Pexels' },
  { key: 'equipment:v60', title: 'Red and Clear Glass Coffee Dripper', author: 'Arun Thomas', url: 'https://www.pexels.com/photo/red-and-clear-glass-coffee-dripper-8211266/', source: 'Pexels' },
  { key: 'equipment:moka', title: 'Black Moka and Cup on Window Sill', author: 'Letícia Alvares', url: 'https://www.pexels.com/photo/black-moka-and-cup-on-window-sill-21367107/', source: 'Pexels' },
  { key: 'equipment:espresso', title: 'White Cup on Coffee Machine', author: 'Sarah', url: 'https://www.pexels.com/photo/white-cup-on-coffee-machine-10042300/', source: 'Pexels' },
  { key: 'equipment:aeropress', title: 'Aeropress coffee maker placed on wooden shelf', author: 'Marta Dzedyshko', url: 'https://www.pexels.com/photo/aeropress-coffee-maker-placed-on-wooden-shelf-7451858/', source: 'Pexels' },
  { key: 'equipment:none', title: 'A Person Holding a Disposable Cup', author: 'Liana Horodetska', url: 'https://www.pexels.com/photo/a-person-holding-a-disposable-cup-7551443/', source: 'Pexels' },
  { key: 'equipment:kettle', title: 'Metal Pot on Wooden Counter', author: 'Mathias Reding', url: 'https://www.pexels.com/photo/metal-pot-on-wooden-counter-17837368/', source: 'Pexels' },
  { key: 'equipment:grinder', title: 'High-Angle Shot of Manual Coffee Grinder with Beans', author: 'Sedanur Kunuk', url: 'https://www.pexels.com/photo/high-angle-shot-of-manual-coffee-grinder-with-beans-29527480/', source: 'Pexels' },
  { key: 'mood:wake', title: 'A Cup of Black Coffee Standing on a Table', author: 'Enes Faruk Yarar', url: 'https://www.pexels.com/photo/a-cup-of-black-coffee-standing-on-a-table-20359823/', source: 'Pexels' },
  { key: 'mood:enjoy', title: 'Coffee Cup and Eyeglasses on Books', author: 'Feyza Daştan', url: 'https://www.pexels.com/photo/coffee-cup-and-eyeglasses-on-books-9697390/', source: 'Pexels' },
  { key: 'mood:light', title: 'Refreshing Iced Coffee in a Glass', author: 'Koushalya Karthikeyan', url: 'https://www.pexels.com/photo/refreshing-iced-coffee-in-a-glass-38426418/', source: 'Pexels' },
  { key: 'mood:sweet', title: 'Delicious Coffee and Cakes in Medellín Cafe', author: 'Cesar Eduardo', url: 'https://www.pexels.com/photo/delicious-coffee-and-cakes-in-medellin-cafe-31844596/', source: 'Pexels' },
  { key: 'milk:yes', title: 'Close-up Photo of Person Holding Mug of Coffee', author: 'Gül Işık', url: 'https://www.pexels.com/photo/close-up-photo-of-person-holding-mug-of-coffee-2128026/', source: 'Pexels' },
  { key: 'milk:no', title: 'Steaming Hot Coffee in a Dark Mug', author: 'Bastian Riccardi', url: 'https://www.pexels.com/photo/steaming-hot-coffee-in-a-dark-mug-40175046/', source: 'Pexels' },
  { key: 'time:quick', title: 'Close up of a Coffee Maker', author: 'Daniel Giovanni Zamora Aguilar', url: 'https://www.pexels.com/photo/close-up-of-a-coffee-maker-13005987/', source: 'Pexels' },
  { key: 'time:medium', title: 'Pour Over Coffee Brewing in Bright Kitchen', author: 'Anna Tukhfatullina Food Photographer/Stylist', url: 'https://www.pexels.com/photo/pour-over-coffee-brewing-in-bright-kitchen-2616164/', source: 'Pexels' },
  { key: 'time:relaxed', title: 'A Cup of Coffee Standing on a Table in Sunlight', author: 'Fatih Güney', url: 'https://www.pexels.com/photo/a-cup-of-coffee-standing-on-a-table-in-sunlight-18699459/', source: 'Pexels' },
  { key: 'region:etiyopya', title: 'Coffee ceremony from Ethiopia', author: 'Zeynep S.', url: 'https://unsplash.com/photos/black-ceramic-teapot-on-brown-woven-table-WcWvmyG73yU', source: 'Unsplash' },
  { key: 'region:kolombiya', title: 'Close-up of a Branch of Coffee Plant with Beans', author: 'Julian Cabrera S', url: 'https://www.pexels.com/photo/close-up-of-a-branch-of-coffee-plant-with-beans-19455179/', source: 'Pexels' },
  { key: 'region:brezilya', title: 'Scenic Coffee Plantation Landscape in Brazil', author: 'Elizabeth Ferreira', url: 'https://www.pexels.com/photo/scenic-coffee-plantation-landscape-in-brazil-30459812/', source: 'Pexels' },
  { key: 'region:kenya', title: 'A Basket of Harvested Coffee Fruits', author: 'Michael Burrows', url: 'https://www.pexels.com/photo/a-basket-of-harvested-coffee-fruits-7125686/', source: 'Pexels' },
  { key: 'region:guatemala', title: 'Coffee hands (San Marcos, Guatemala)', author: 'Gerson Cifuentes', url: 'https://unsplash.com/photos/a-person-picking-coffee-beans-from-a-tree-WSbQdmphIIY', source: 'Unsplash' },
  { key: 'region:endonezya', title: 'Traditional Coffee Drying in Temanggung', author: 'Harman Kardon', url: 'https://www.pexels.com/photo/traditional-coffee-drying-in-temanggung-40319392/', source: 'Pexels' },
  { key: 'step:heat', title: 'Italian Espresso Coffee Maker on the Gas Stove', author: 'Amine', url: 'https://www.pexels.com/photo/italian-espresso-coffee-maker-on-the-gas-stove-9811854/', source: 'Pexels' },
  { key: 'step:grind', title: 'Close-up of Hand Grinding Coffee Beans with Manual Grinder', author: 'Helena Lopes', url: 'https://www.pexels.com/photo/close-up-of-hand-grinding-coffee-beans-with-manual-grinder-27175819/', source: 'Pexels' },
  { key: 'step:rinse', title: 'A Hand Pouring Hot Water on a Cup', author: 'Darina Belonogova', url: 'https://www.pexels.com/photo/a-hand-pouring-hot-water-on-a-cup-8004596/', source: 'Pexels' },
  { key: 'step:add-coffee', title: 'Making Coffee with a Moka Pot and Fresh Grounds', author: 'Bastian Riccardi', url: 'https://www.pexels.com/photo/making-coffee-with-a-moka-pot-and-fresh-grounds-40175059/', source: 'Pexels' },
  { key: 'step:bloom', title: 'Water Poured over Coffee in Filter in Drip Coffee Maker', author: 'Brunxs', url: 'https://www.pexels.com/photo/water-poured-over-coffee-in-filter-in-drip-coffee-maker-20513594/', source: 'Pexels' },
  { key: 'step:pour', title: 'Close-up of a Coffee Being Poured and Filtered', author: 'Michael Burrows', url: 'https://www.pexels.com/photo/close-up-of-a-coffee-being-poured-and-filtered-7125706/', source: 'Pexels' },
  { key: 'step:stir', title: 'Person Stirring Coffee in a White Ceramic Cup', author: 'Artem Podrez', url: 'https://www.pexels.com/photo/person-stirring-coffee-in-a-white-ceramic-cup-6278756/', source: 'Pexels' },
  { key: 'step:steep', title: 'Photo of a French Press Coffee Maker', author: 'Rodrigo Pereira', url: 'https://www.pexels.com/photo/photo-of-a-french-press-coffee-maker-12247242/', source: 'Pexels' },
  { key: 'step:press', title: 'Man Making Coffee Using the French Press', author: 'Mizuno K', url: 'https://www.pexels.com/photo/man-making-coffee-using-the-french-press-13737043/', source: 'Pexels' },
  { key: 'step:brew-espresso', title: 'Close-Up of Espresso Machine Brewing Coffee', author: 'Zehra K.', url: 'https://www.pexels.com/photo/close-up-of-espresso-machine-brewing-coffee-29621590/', source: 'Pexels' },
  { key: 'step:steam-milk', title: 'Crop cafe worker using coffeemaker to whip milk in pitcher', author: 'Ketut Subiyanto', url: 'https://www.pexels.com/photo/crop-cafe-worker-using-coffeemaker-to-whip-milk-in-pitcher-4350043/', source: 'Pexels' },
  { key: 'step:serve', title: 'Person Pouring Tea on Cup', author: 'Olof Nyman', url: 'https://www.pexels.com/photo/person-pouring-tea-on-cup-1710023/', source: 'Pexels' },
  { key: 'step:wait-long', title: 'Close-up of a Cold Water Coffee Dripper Standing in a Kitchen', author: '27 1', url: 'https://www.pexels.com/photo/close-up-of-a-cold-water-coffee-dripper-standing-in-a-kitchen-20020579/', source: 'Pexels' },
  { key: 'step:other', title: 'Close-Up of Coffee Beans with Moka Pot', author: 'Alejandro Aznar', url: 'https://www.pexels.com/photo/close-up-of-coffee-beans-with-moka-pot-31890598/', source: 'Pexels' },
  { key: 'spot:empty-journal', title: 'Blank Notebook and Coffee Cup', author: 'Maria Mileta', url: 'https://www.pexels.com/photo/blank-notebook-and-coffee-cup-5357086/', source: 'Pexels' },
  { key: 'spot:taste-waiting', title: 'Coffee Tasting Setup with Cups and Spoons', author: 'Alina Skazka', url: 'https://www.pexels.com/photo/coffee-tasting-setup-with-cups-and-spoons-34505585/', source: 'Pexels' },
  { key: 'spot:not-found', title: 'Spilled Cup with Coffee Beans on a Black Surface', author: 'Skyler Ewing', url: 'https://www.pexels.com/photo/spilled-cup-with-coffee-beans-on-a-black-surface-11347561/', source: 'Pexels' },
  { key: 'spot:offline', title: 'Cozy rainy day with a warm coffee mug', author: 'dicle dağkıran', url: 'https://www.pexels.com/photo/cozy-rainy-day-with-a-warm-coffee-mug-35450247/', source: 'Pexels' },
  { key: 'misc:beans-pile', title: 'Close-up of Roasted Coffee Beans', author: 'Tallita Maynara', url: 'https://www.pexels.com/photo/close-up-of-roasted-coffee-beans-22938072/', source: 'Pexels' },
  { key: 'misc:bag', title: 'Artisan Coffee Bag and Mug on Wooden Table', author: 'Daniel & Hannah Snipes', url: 'https://www.pexels.com/photo/artisan-coffee-bag-and-mug-on-wooden-table-29795387/', source: 'Pexels' },
  { key: 'misc:map-cup', title: 'Person with Coffee on Retro Newspaper on Table', author: 'Tahir Osman', url: 'https://www.pexels.com/photo/person-with-coffee-on-retro-newspaper-on-table-16039568/', source: 'Pexels' },
  { key: 'milk:any', title: 'Cappuccino and Espresso on Leather Couch', author: 'Iya', url: 'https://www.pexels.com/photo/cappuccino-and-espresso-on-leather-couch-37351378/', source: 'Pexels' },
];

export function imageFor(key: ImageKey): string | undefined {
  return IMAGES[key];
}
