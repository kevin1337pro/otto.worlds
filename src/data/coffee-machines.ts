export const coffeeMachines = [
  {
    id: 'coffee-automatic',
    area: 'coffee',
    maker: 'De’Longhi',
    name: 'Magnifica S ECAM 21.118.B',
    kind: 'Kaffeevollautomat',
    description: 'Das Kegelmahlwerk mahlt die Bohnen vor dem Brühen. Am silbernen Drehknopf lässt sich die Kaffeestärke einstellen. Neben dem Doppelauslauf sitzt die Dampflanze für Milchschaum. Zum Set gehört ein separater Milchaufschäumer.',
    material: 'Kunststoff mit Metallablage und Dampflanze',
    edition: 'Schwarz · 23,8 × 35,1 × 43 cm (B × H × T)',
    station: 'Kaffeebar',
    ottoUrl: 'https://www.otto.de/p/kaffeevollautomat-magnifica-s-ecam21-118-b-mit-barista-milchaufschaeumer-schwarz-direktwahltasten-kegelmahlwerk-13-malgrade-15-bar-pumpendruck-530092904/',
  },
  {
    id: 'coffee-filter',
    area: 'coffee',
    maker: 'Melitta',
    name: 'Easy 1023-02',
    kind: 'Filterkaffeemaschine mit Glaskanne',
    description: 'Die Tassenmarkierungen am transparenten Tank zeigen die Wassermenge an. In den ausschwenkbaren Filter passen Papierfilter der Größe 1×4. Beim Herausnehmen der Glaskanne schließt der Tropfstopp.',
    material: 'Kunststoff und Glas',
    edition: 'Schwarz · 17 × 29,5 × 22,5 cm (B × H × T)',
    station: 'Kaffeebar',
    ottoUrl: 'https://www.otto.de/p/melitta-filterkaffeemaschine-easy-1023-01-papierfilter-1x4-C1662925538/?variationId=S0Y6603DK118',
  },
  {
    id: 'coffee-pod',
    area: 'coffee',
    maker: 'Philips Senseo',
    name: 'Original Plus CSA210/60',
    kind: 'Kaffeepadmaschine',
    description: 'Unter dem gewölbten Deckel sitzt der Padhalter. Der Doppelauslauf füllt je nach Tastendruck eine oder zwei Tassen. Mit dem Schieber an der Vorderseite wählst du zwischen mildem und kräftigem Kaffee.',
    material: 'Kunststoff mit transparentem Wassertank',
    edition: 'Schwarz · 21,3 × 33 × 31,5 cm (B × H × T)',
    station: 'Kaffeebar',
    ottoUrl: 'https://www.otto.de/p/philips-senseo-kaffeepadmaschine-original-plus-csa210-90-mit-zwei-kaffee-einstellungen-C1362508133/?variationId=S0L7O0EI7SU5',
  },
] as const;

export const coffeeMachinePositions = {
  'coffee-automatic': -.02,
  'coffee-filter': -.94,
  'coffee-pod': 1.32,
} satisfies Record<(typeof coffeeMachines)[number]['id'], number>;
