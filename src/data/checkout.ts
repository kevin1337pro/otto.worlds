import { games } from './gaming';
import { boutiquePrices } from './boutiques';
import { kitchenProducts } from './kitchen';

export interface CartLine {
  id: string;
  quantity: number;
}

// Fixed scenarios shared by the test storefront and its order endpoint.
export const testPrices: Readonly<Record<string, number>> = Object.freeze({
  ...boutiquePrices,
  ...Object.fromEntries(games.map(game=>[game.id,game.testCents])),
  'stihl-63': 149900,
  ...Object.fromEntries(kitchenProducts.map(p=>[p.id,p.testCents])),
  'otto-sofa': 129999,
  'otto-chair': 44999,
  'otto-table': 32999,
  'otto-lamp': 14999,
  'otto-tv': 109999,
  'otto-speaker': 29999,
  'coffee-automatic': 29900,
  'coffee-filter': 3700,
  'coffee-pod': 6783,
  'moka-express': 3499,
  chemex: 9290,
  chambord: 4990,
  buono: 4700,
  aeropress: 4190,
  'v60-dripper': 1990,
  'encore-esp': 15296,
  headphones: 20900,
  speaker: 11560,
  mouse: 7999,
  keyboard: 3999,
  console: 32799,
  monitor: 32999,
  'brio-100': 2999,
  't7-shield': 25499,
  'stream-deck-mini': 5999,
  wd3: 9950,
  felgenreiniger: 1549,
});

export const shippingCents = 490;
export const deliveryChoices = {
  berlin: { name: 'Alex Muster', street: 'Musterstraße 12', city: '10115 Berlin' },
  hamburg: { name: 'Kim Beispiel', street: 'Beispielweg 8', city: '20095 Hamburg' },
} as const;

export function hasTestPrice(id: string): boolean {
  return Object.hasOwn(testPrices, id);
}
