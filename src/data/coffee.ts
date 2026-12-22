export type CoffeeId = 'moka-express' | 'chemex' | 'chambord' | 'buono';

export interface CoffeeProduct {
  id: CoffeeId;
  maker: string;
  name: string;
  kind: string;
  station: string;
  description: string;
  material: string;
  edition: string;
  asin: string;
  pin: [number, number];
}

export const coffeeProducts: CoffeeProduct[] = [
  {
    id: 'moka-express', maker: 'Bialetti', name: 'Moka Express', kind: 'Espressokocher',
    station: 'An der Rückwand · links', material: 'Aluminium', edition: '3 Tassen',
    description: 'Morgens auf dem Herd, danach direkt an den Tisch. Die achteckige Kanne brüht drei kleine Tassen kräftigen Moka.',
    asin: 'B0000AN3QI', pin: [26, 46],
  },
  {
    id: 'chemex', maker: 'CHEMEX', name: 'Classic', kind: 'Filterkaraffe',
    station: 'Auf der Insel · links', material: 'Glas, Holz und Leder', edition: '6 Tassen',
    description: 'Der Papierfilter sitzt direkt im offenen Glastrichter. Wenn der Kaffee durchgelaufen ist, greifst du die Karaffe an der Holzmanschette und schenkst ein.',
    asin: 'B0000YWF5E', pin: [41.5, 52],
  },
  {
    id: 'chambord', maker: 'Bodum', name: 'Chambord', kind: 'French Press',
    station: 'Auf der Insel · rechts', material: 'Glas und verchromter Rahmen', edition: '1 Liter',
    description: 'Grob gemahlener Kaffee zieht direkt in der Glaskanne. Drückst du den Stempel langsam herunter, bleibt der Kaffeesatz unter dem Metallsieb.',
    asin: 'B00008XEWG', pin: [55.8, 53],
  },
  {
    id: 'buono', maker: 'Hario', name: 'V60 Buono', kind: 'Schwanenhalskessel',
    station: 'An der Rückwand · rechts', material: 'Edelstahl', edition: '1,2 Liter Gesamtvolumen',
    description: 'Mit dem langen, schmalen Ausguss lässt sich heißes Wasser in kleinen Kreisen über den Filter gießen. Im Atelier steht der Kessel griffbereit hinter der Verkostungsinsel.',
    asin: 'B000IGOXLS', pin: [73.6, 46.8],
  },
];

export function amazonProductUrl(asin: string, partnerTag?: string): string {
  const url = new URL('/dp/' + asin, 'https://www.amazon.de');
  if (partnerTag?.trim()) url.searchParams.set('tag', partnerTag.trim());
  return url.href;
}
