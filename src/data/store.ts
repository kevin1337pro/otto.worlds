import { games, type GamingProduct } from './gaming';
import { chainsaws,toolsProducts,perfumeProducts } from './boutiques';
import type { SouthShop } from '../showroom/store-plan';
import { coffeeMachines } from './coffee-machines';
import { coffeeProducts, type CoffeeProduct } from './coffee';
import { electronicsProducts, type ElectronicsProduct } from './electronics';
import { avant423 } from './avant';
import { enbergsLift } from './enbergs';
import { newProducts, type ShopAddition } from './shop-additions';
import { testPrices } from './checkout';
import { loftProducts, type LoftItem } from './loft';
import { kitchenProducts, type KitchenItem } from './kitchen';
import { ottoOffers } from './otto-offers';
import type { AtelierZone } from '../showroom/atelier-walk';

export type StoreItem = GamingProduct | (typeof chainsaws)[number] | (typeof toolsProducts)[number] | (typeof perfumeProducts)[number] | (typeof coffeeMachines)[number] | CoffeeProduct | ElectronicsProduct | ShopAddition | LoftItem | KitchenItem | typeof avant423 | typeof enbergsLift;
export type World = AtelierZone | SouthShop | 'loft' | 'kitchen';
export type Department = World | 'all' | 'otto';
export interface Offer {
  merchant: string;
  url: string;
  priceEuro?: number;
  priceAsOf?: string;
  checkAvailability?: boolean;
}

const existingOffers: Record<CoffeeProduct['id'] | ElectronicsProduct['id'], Offer> = {
  'moka-express': { merchant: 'Netto', priceEuro: 34.99, url: 'https://www.netto-online.de/bialetti-espressokocher-moka-express-3-tassen/p-3062759000' },
  chemex: { merchant: 'Green Plantation', priceEuro: 92.90, url: 'https://www.greenplantation.de/chemex-classic-holzgriff-6-tassen.html' },
  chambord: { merchant: 'Walzer', priceEuro: 49.90, url: 'https://walzer.de/produkt/bodum-kaffeebereiter-8-tassen-1-0-l-chambord-glaenzend-30-1928-16.html' },
  buono: { merchant: 'KitchenTime', url: 'https://www.kitchentime.de/marken/hario/hario-buono-wasserkocher/?variantId=602663-01' },
  headphones: { merchant: 'Sony', priceEuro: 209, url: 'https://www.sony.de/store/product/wh1000xm5b.ce7/WH-1000XM5-Wireless-Noise-Cancelling-Headphones' },
  speaker: { merchant: 'MediaMarkt', priceEuro: 115.60, url: 'https://www.mediamarkt.de/de/product/_jbl-flip-6-blk-bluetooth-lautsprecher-schwarz-107389722.html' },
  mouse: { merchant: 'Logitech', priceEuro: 79.99, url: 'https://www.logitech.com/de-de/shop/p/mx-master-3s' },
  keyboard: { merchant: 'EURONICS', priceEuro: 39.99, url: 'https://www.euronics.de/computer-und-buero/computer-zubehoer/pc-tastaturen/bluetooth-tastatur/k380-de-bluetooth-tastatur-dunkelgrau-4055204725132' },
  console: { merchant: 'MediaMarkt', priceEuro: 327.99, url: 'https://www.mediamarkt.de/de/product/_switch-oled-modell-weiss-nintendo-switch-konsolen-2749170.html' },
  monitor: { merchant: 'MediaMarkt', checkAvailability: true, url: 'https://www.mediamarkt.de/de/product/_lg-27gp850-b-ultrageartm-gaming-monitor-27-zoll-qhd-monitor-1-ms-reaktionszeit-144-hz-2798885.html' },
};

export function offerFor(item: StoreItem): Offer | undefined {
  if ('merchant' in item) return item;
  if ('asin' in item) return { priceAsOf: '2026-12-01', ...existingOffers[item.id] };
}

export function ottoLink(p:StoreItem) {
  return 'ottoUrl' in p?p.ottoUrl:ottoOffers[p.id]?.url;
}

export const departmentNames = { all: 'Alle', otto:'Bei OTTO', loft: 'Wohnloft', kitchen:'Küche', electronics: 'Technik', coffee: 'Kaffeebar', dealership: 'Autohaus', tools: 'Werkzeug', perfume: 'Parfümerie' };
export const inventory: Record<World, StoreItem[]> = {
  tools: [...chainsaws,...toolsProducts],
  perfume: [...perfumeProducts],
  loft: loftProducts,
  kitchen: kitchenProducts,
  coffee: [...coffeeMachines, ...coffeeProducts, ...newProducts.filter(p => p.area === 'coffee')],
  electronics: [...electronicsProducts, ...games, ...newProducts.filter(p => p.area === 'electronics')],
  dealership: [avant423, enbergsLift, ...newProducts.filter(p => p.area === 'dealership')],
};
export function departmentOf(item: StoreItem): World {
  if ('area' in item) return item.area;
  if ('specs' in item) return 'dealership';
  return 'department' in item ? 'electronics' : 'coffee';
}

const featured = ['kitchen-artisan-red','headphones','kitchen-dedica','console','cod-bo6','coffee-automatic','perfume-rose','stihl-63','tool-drill','kitchen-kettle','kitchen-artisan','moka-express','speaker','tool-saw','perfume-fresh','coffee-filter','coffee-pod','kitchen-toaster','mouse','chemex','wd3','otto-sofa','otto-chair','otto-table','otto-lamp','t7-shield','brio-100'];
const rank = (id: string) => featured.includes(id) ? featured.indexOf(id) : featured.length;
export const catalog = Object.values(inventory).flat().sort((a, b) => rank(a.id) - rank(b.id));
export const byId = new Map<string, StoreItem>(catalog.map(p => [p.id, p]));

export function shownPrice(offer?: Offer, now = Date.now()) {
  if (!offer?.priceAsOf || offer.priceEuro === undefined) return;
  const ageDays = (now - Date.parse(offer.priceAsOf + 'T00:00:00Z')) / 86400000;
  if (ageDays >= -1 && ageDays < 14) return offer.priceEuro;
}

// The Dedica is displayed in the kitchen but belongs with the electric brewers.
export const machineIds: ReadonlySet<string> = new Set(['kitchen-dedica', ...coffeeMachines.map(p=>p.id)]);

function searchable(value: string) {
  return value.toLocaleLowerCase('de-DE').replace(/ß/g, 'ss').replace(/ae/g, 'a').replace(/oe/g, 'o').replace(/ue/g, 'u').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

export type Sort = 'featured' | 'name' | 'price';
export function selectItems(department: Department, query: string, sort: Sort) {
  const terms = searchable(query).trim().split(/\s+/).filter(Boolean);
  const items = catalog.filter(p => {
    const area = departmentOf(p);
    if (department === 'otto' ? !ottoLink(p) : department !== 'all' && department !== area) return false;
    const words = searchable([p.maker, p.name, p.kind, p.description, p.station, 'alias' in p?'CoD PlayStation 5 Spiele '+p.alias:'',p.maker==='STIHL'?'Motorsägen Kettensägen MSA600':'', departmentNames[area],area==='tools'?'Werkzeugladen Werkzeuge Heimwerken':area==='perfume'?'Parfum Parfüm Parfümerie Düfte Duft':'',machineIds.has(p.id)?'Kaffeemaschinen Kaffee Maschinen':'',ottoLink(p)?'OTTO':'',
      'edition' in p ? p.edition : '', 'department' in p ? p.department : ''].join(' '));
    return terms.every(t => words.includes(t));
  });
  if (sort === 'name') items.sort((a, b) => a.name.localeCompare(b.name, 'de'));
  if (sort === 'price') items.sort((a, b) =>
    (testPrices[a.id] ?? Infinity) - (testPrices[b.id] ?? Infinity));
  return items;
}
