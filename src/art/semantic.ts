// Alan kavramlarından ikon adına eşlemeler (ekranlar arasında tutarlı kalsın diye tek yerde).
import type { Equipment, FlavorTag, TasteVector } from '../content/types';
import type { CoffeeIconName } from './CoffeeIcons';

export const EQUIPMENT_ICON: Record<Equipment, CoffeeIconName> = {
  cezve: 'cezve',
  frenchpress: 'frenchpress',
  v60: 'v60',
  moka: 'moka',
  espresso: 'espresso',
  aeropress: 'aeropress',
  none: 'takeaway',
};

/** FlavorTag id'leri ikon adlarıyla birebir aynı. */
export const FLAVOR_ICON: Record<FlavorTag, CoffeeIconName> = {
  chocolatey: 'chocolatey',
  fruity: 'fruity',
  nutty: 'nutty',
  floral: 'floral',
  caramel: 'caramel',
  spicy: 'spicy',
};

export const TASTE_ICON: Record<keyof TasteVector, CoffeeIconName> = {
  acidity: 'acidity',
  body: 'body',
  sweetness: 'sweetness',
  bitterness: 'bitterness',
};
