// Çizgisel ikonlar (Lucide, ISC lisansı): soru kutucukları ve mutfak çipleri için.
// Hem web (string HTML) hem uygulama (LineIcon bileşeni) aynı SVG'yi kullanır; yalnızca listelenenler pakete girer.
import {
  Amphora, Banana, Bean, Beaker, Blend, Candy, CircleSlash, Coffee, Cookie, CookingPot, CupSoda, Cylinder,
  Droplet, Droplets, Filter, Flame, GlassWater, IceCreamBowl, IceCreamCone, Leaf, Microwave, Milk, Nut, Package,
  Scale, ShoppingBag, Snowflake, Sprout, Utensils, Wheat,
  Apple, Cherry, Citrus, Flower, Flower2, Grape, Mountain, ShoppingBasket, Thermometer, TreePalm, TreePine, Wine,
} from 'lucide';

type IconNode = [tag: string, attrs: Record<string, string | number | undefined>][];

const ICONS = {
  amphora: Amphora, banana: Banana, bean: Bean, beaker: Beaker, blend: Blend, candy: Candy,
  'circle-slash': CircleSlash, coffee: Coffee, cookie: Cookie, 'cooking-pot': CookingPot, 'cup-soda': CupSoda,
  cylinder: Cylinder, droplet: Droplet, droplets: Droplets, filter: Filter, flame: Flame, 'glass-water': GlassWater,
  'ice-cream-bowl': IceCreamBowl, 'ice-cream-cone': IceCreamCone, leaf: Leaf, microwave: Microwave, milk: Milk,
  nut: Nut, package: Package, scale: Scale, 'shopping-bag': ShoppingBag, snowflake: Snowflake, sprout: Sprout,
  utensils: Utensils, wheat: Wheat,
  apple: Apple, cherry: Cherry, citrus: Citrus, flower: Flower, 'flower-2': Flower2, grape: Grape, mountain: Mountain,
  'shopping-basket': ShoppingBasket, thermometer: Thermometer, 'tree-palm': TreePalm, 'tree-pine': TreePine, wine: Wine,
} satisfies Record<string, IconNode>;

export type LineIconName = keyof typeof ICONS;

const attr = (v: string | number) => String(v).replace(/"/g, '&quot;');

/** `<svg>` dizesi; renk `currentColor`, boyut CSS'ten (width/height: 1em varsayılan). */
export function lineIconSvg(name: LineIconName, strokeWidth = 1.5): string {
  const body = (ICONS[name] as IconNode)
    .map(([tag, a]) => `<${tag} ${Object.entries(a).filter(([, v]) => v !== undefined).map(([k, v]) => `${k}="${attr(v!)}"`).join(' ')}/>`)
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${body}</svg>`;
}
