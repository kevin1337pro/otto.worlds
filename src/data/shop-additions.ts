export type ShopAdditionId =
  | 'aeropress' | 'v60-dripper' | 'encore-esp'
  | 'brio-100' | 't7-shield' | 'stream-deck-mini'
  | 'wd3' | 'felgenreiniger';

export interface ShopAddition {
  id: ShopAdditionId;
  maker: string;
  name: string;
  kind: string;
  station: string;
  description: string;
  material: string;
  edition: string;
  area: 'coffee' | 'electronics' | 'dealership';
  merchant: string;
  url: string;
  priceEuro?: number;
  priceAsOf?: string;
  litres?: number;
}

const checkedOn = '2026-12-01';

export const newProducts: ShopAddition[] = [
  {
    id: 'aeropress', area: 'coffee', maker: 'AeroPress', name: 'Original',
    kind: 'Kaffeepresse', station: 'Filterbar am Fenster',
    description: 'Kaffeemehl und Wasser ziehen direkt im Brühzylinder. Mit dem Kolben drückst du den fertigen Kaffee durch einen Papierfilter in die Tasse.',
    material: 'Polypropylen', edition: 'Original',
    merchant: 'Goodbean', url: 'https://goodbean.coffee/products/aero-press-kaffeebereiter',
    priceEuro: 41.90, priceAsOf: checkedOn,
  },
  {
    id: 'v60-dripper', area: 'coffee', maker: 'Hario', name: 'V60 Dripper 02',
    kind: 'Handfilter', station: 'Filterbar am Fenster',
    description: 'Der Papierfilter liegt in einem Keramikkegel mit spiralförmigen Rippen. Beim Aufgießen läuft der Kaffee durch die große Öffnung direkt in die Kanne.',
    material: 'Weiße Keramik', edition: 'Größe 02 · 1–4 Tassen',
    merchant: 'earlybird coffee', url: 'https://earlybird-coffee.de/products/hario-v60-1-4-tassen',
    priceEuro: 19.90, priceAsOf: checkedOn,
  },
  {
    id: 'encore-esp', area: 'coffee', maker: 'Baratza', name: 'Encore ESP',
    kind: 'Elektrische Kaffeemühle', station: 'An der Rückwand',
    description: 'Am Bohnenbehälter wählst du den Mahlgrad für Espresso oder Filterkaffee. Für den Siebträger lässt sich das Mahlgut im kleinen Dosierbecher auffangen.',
    material: 'Kegelmahlwerk aus Stahl', edition: 'Schwarz',
    merchant: 'Baratza', url: 'https://www.baratza.com/de-de/product/encore-esp-zcg495?sku=ZCG495BLK4FEU1A',
    priceEuro: 152.96, priceAsOf: checkedOn,
  },
  {
    id: 'brio-100', area: 'electronics', maker: 'Logitech', name: 'Brio 100',
    kind: 'Full-HD-Webcam', station: 'Computerregal',
    description: 'Die Webcam sitzt auf der oberen Bildschirmkante und überträgt Bild und Ton per USB. Nach dem Gespräch deckt ein Schieber die Linse ab.',
    material: 'Kunststoffgehäuse', edition: 'Grafit · 1080p',
    merchant: 'Logitech', url: 'https://www.logitech.com/de-de/shop/p/brio-100-webcam.960-001585',
    priceEuro: 29.99, priceAsOf: checkedOn,
  },
  {
    id: 't7-shield', area: 'electronics', maker: 'Samsung', name: 'Portable SSD T7 Shield',
    kind: 'Externe SSD', station: 'Computerregal',
    description: 'Das Laufwerk bietet Platz für ein Terabyte Fotos, Videos und Projekte. Die gerippte Hülle lässt sich beim Umstecken des USB-Kabels gut greifen.',
    material: 'Gummierte Außenhülle', edition: '1 TB · Schwarz',
    merchant: 'ARLT Computer', url: 'https://www.arlt.com/Hardware/PC-Komponenten/Solid-State-Drive-SSD/externe-SSDs/1TB-Samsung-T7-Shield-Schwarz-MU-PE1T0S-EU-externe-SSD-fuer-PC-Mac.html',
    priceEuro: 254.99, priceAsOf: checkedOn,
  },
  {
    id: 'stream-deck-mini', area: 'electronics', maker: 'Elgato', name: 'Stream Deck Mini',
    kind: 'Programmierbares Bedienfeld', station: 'Gamingregal',
    description: 'Sechs Displaytasten zeigen die jeweils zugewiesene Aktion. Damit schaltest du etwa das Mikrofon stumm oder wechselst im Livestream die Szene.',
    material: 'LCD-Tasten', edition: '6 Tasten · Schwarz',
    merchant: 'Elgato', url: 'https://www.elgato.com/de/de/p/stream-deck-mini',
    priceEuro: 59.99, priceAsOf: checkedOn,
  },
  {
    id: 'wd3', area: 'dealership', maker: 'Kärcher', name: 'WD 3 V-17/4/20',
    kind: 'Nass- und Trockensauger', station: 'Zubehörtheke im Autohaus',
    description: 'Der Sauger nimmt trockenen Schmutz und Flüssigkeiten in einem 17-Liter-Behälter auf. Mit der schmalen Fugendüse kommst du auch zwischen die Autositze.',
    material: 'Kunststoffbehälter', edition: '17 Liter · 2 m Saugschlauch',
    merchant: 'Kärcher Store Kohn', url: 'https://kaercher-store-kohn.de/Kaercher-Nass-Trockensauger-WD-3-V-17-4-20-EU/1.628-130.0',
    priceEuro: 99.50, priceAsOf: checkedOn,
  },
  {
    id: 'felgenreiniger', area: 'dealership', maker: 'SONAX', name: 'XTREME FelgenReiniger PLUS',
    kind: 'Felgenpflege', station: 'Zubehörtheke im Autohaus',
    description: 'Der Reiniger löst Bremsstaub und Straßenschmutz von Stahl- und Leichtmetallfelgen. Ein Farbumschlag macht die Reaktion mit eisenhaltigen Rückständen sichtbar.',
    material: 'Säurefreier Reiniger', edition: '750 ml · Sprühflasche',
    merchant: 'Oil-Center', url: 'https://www.oil-center.de/SONAX-XTREME-FelgenReiniger-PLUS-750-ml',
    priceEuro: 15.49, priceAsOf: checkedOn, litres: 0.75,
  },
];
