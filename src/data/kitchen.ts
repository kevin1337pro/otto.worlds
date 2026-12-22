export interface KitchenItem {
  id: `kitchen-${string}`;
  area: 'kitchen';
  maker: string;
  name: string;
  kind: string;
  station: string;
  material: string;
  edition: string;
  description: string;
  ottoUrl: string;
  officialImage?: string;
  testCents: number;
}

export const kitchenProducts: KitchenItem[] = [
  {
    id: 'kitchen-artisan-red', area: 'kitchen', maker: 'KitchenAid', name: 'Artisan 5KSM175PSECA',
    kind: 'Küchenmaschine · 4,8 l', station: 'Küche & Haushalt · Frühstücksinsel',
    material: 'Zinkdruckguss und Edelstahl', edition: 'Liebesapfel-Rot · 4,8 Liter',
    description: 'Der rote Motorkopf lässt sich zum Wechseln des Rührwerks hochklappen. Die 3D-Ansicht zeigt die Küchenmaschine mit Edelstahlschüssel. Das OTTO-Foto zeigt auch das Zubehör des Aktionssets.',
    ottoUrl: 'https://www.otto.de/p/kitchenaid-kuechenmaschine-5ksm175pseca-liebesapfel-rot-300-w-4-8-l-schuessel-gratis-wasserkocher-2-schuessel-flexiruehrer-wert-ca-347-uvp-661551931/',
    officialImage: 'https://i.otto.de/i/otto/3b57e6e0-9b37-55c2-b1fa-40a2f40506b6/kitchenaid-kuechenmaschine-5ksm175pseca-liebesapfel-rot-300-w-4-8-l-schuessel-gratis-wasserkocher-2-schuessel-flexiruehrer-wert-ca-347-uvp.jpg?$formatz$=',
    testCents: 59999,
  },
  {
    id: 'kitchen-artisan', area: 'kitchen', maker: 'KitchenAid', name: 'Artisan 5KSM175PSEHY',
    kind: 'Küchenmaschine · 4,8 l', station: 'Küche & Haushalt · Backstation',
    material: 'Zinkdruckguss und Edelstahl', edition: 'Honey · 24 × 36 × 37 cm (B × H × T)',
    description: 'Unter dem kippbaren, honigfarbenen Motorkopf sitzt die Edelstahlschüssel mit Griff. Ein seitlicher Hebel regelt die zehn Geschwindigkeitsstufen des Planetenrührwerks.',
    ottoUrl: 'https://www.otto.de/p/kitchenaid-kuechenmaschine-5ksm175psehy-honey-300-w-4-8-l-schuessel-1351583734/',
    officialImage: 'https://i.otto.de/i/otto/3c0b1114-938e-5dec-8316-c0e18f662478/kitchenaid-kuechenmaschine-5ksm175psehy-honey-300-w-4-8-l-schuessel.jpg?$formatz$=',
    testCents: 54999,
  },
  {
    id: 'kitchen-dedica', area: 'kitchen', maker: 'De’Longhi', name: 'Dedica Style EC685.M',
    kind: 'Siebträgermaschine · 15 bar', station: 'Küche & Haushalt · Espressostation',
    material: 'Metall und Kunststoff', edition: 'Edelstahlfarben · 14,9 × 30,5 × 33 cm (B × H × T)',
    description: 'Drei runde Tasten oberhalb des Siebträgers steuern Espresso, Doppio und Dampf. Rechts neben der schmalen Brühgruppe sitzt eine schwenkbare Milchaufschäumdüse.',
    ottoUrl: 'https://www.otto.de/p/de-longhi-espressomaschine-dedica-style-ec685-bk-espresso-doppio-mit-milchschaumduese-nur-15-cm-breit-fuer-e-s-e-pads-geeignet-1l-inkl-milchschaumduese-C592620108/?variationId=592620833',
    officialImage: 'https://i.otto.de/i/otto/2289c5d7-c3d5-5939-8944-b6c4d2234497',
    testCents: 16199,
  },
  {
    id: 'kitchen-kettle', area: 'kitchen', maker: 'Smeg', name: 'Wasserkocher KLF03PGEU',
    kind: 'Wasserkocher · 1,7 l', station: 'Küche & Haushalt · Frühstück',
    material: 'Lackierter Edelstahl mit Chromdetails', edition: 'Pastellgrün · 22,3 × 24,8 × 17,1 cm (B × H × T)',
    description: 'Die pastellgrüne Kanne sitzt auf einem runden 360°-Sockel. Der gewölbte Deckel öffnet sich per Drucktaste. Ein kurzer Edelstahl-Ausguss und der geschwungene Griff prägen die Silhouette.',
    ottoUrl: 'https://www.otto.de/p/smeg-dolce-gabbana-wasserkocher-klf03dgeu-smeg-1-7-l-2400-w-limited-edition-dolce-gabbana-sicily-is-my-love-C1196473735/?variationId=S0ADF09AQE4K',
    officialImage: 'https://i.otto.de/i/otto/86a27c6b-4968-5b4e-a052-fa1137fcf0e6/wasserkocher-klf03pgeu-1-7-l-2400-w-pastellgruen.jpg?$formatz$=',
    testCents: 13881,
  },
  {
    id: 'kitchen-toaster', area: 'kitchen', maker: 'Smeg', name: 'Langschlitztoaster TSF02CREU',
    kind: 'Toaster · 2 lange Schlitze', station: 'Küche & Haushalt · Frühstück',
    material: 'Lackierter Edelstahl mit Chromdetails', edition: 'Creme · 39,4 × 21,5 × 20,8 cm (B × H × T)',
    description: 'Zwei lange Schlitze nehmen bis zu vier Toastscheiben auf. An der Stirnseite liegen der Hebel mit Kugelgriff und der Drehregler für sechs Röststufen.',
    ottoUrl: 'https://www.otto.de/p/smeg-toaster-toaster-smeg-2-schlitz-4-scheiben-toaster-lang-tsf02-1500-00-w-C700474388/?variationId=S0ADF0DLPPYV',
    officialImage: 'https://i.otto.de/i/otto/598993a1-6fa1-5ba5-a040-100c1fd51597',
    testCents: 18051,
  },
];
