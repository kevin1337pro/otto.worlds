import type { OttoProductId } from '../showroom/otto-products';

export interface LoftItem {
  id: OttoProductId;
  area: 'loft';
  maker: string;
  name: string;
  kind: string;
  station: string;
  material: string;
  edition: string;
  description: string;
  similarAtOtto: string;
  pin?: [number, number];
}

// Concept pieces with dimensions taken from the room models, in centimetres.
export const loftProducts: LoftItem[] = [
  {
    id: 'otto-sofa', area: 'loft', maker: 'OTTO home', name: 'Modulsofa Elbe', kind: '3-Sitzer · Signalrot',
    station: 'Wohnloft · Sitzgruppe', material: 'Strukturstoff', edition: 'Rot · 307 × 83 × 108 cm',
    description: 'Drei tiefe Sitzmodule, weiche Rundungen und breite Armlehnen. Zwei helle Kissen und ein rostfarbener Akzent greifen die warmen Töne im Loft auf.',
    pin: [55.2, 55.8],
    similarAtOtto: 'https://www.otto.de/moebel/sofas/?s=modulsofas',
  },
  {
    id: 'otto-chair', area: 'loft', maker: 'OTTO home', name: 'Loungesessel Altona', kind: 'Leder · Cognac',
    station: 'Wohnloft · Fensterfront', material: 'Leder und Walnussholz', edition: 'Cognac · 93 × 88 × 87 cm',
    description: 'Das geschwungene Holzgestell umfasst die gepolsterte Sitzschale. Die leicht geneigte Rückenlehne lädt zum Lesen am Fenster ein.',
    pin: [90.3, 70.7],
    similarAtOtto: 'https://www.otto.de/moebel/sessel/?bezug=leder&s=cognac&stil=lounge',
  },
  {
    id: 'otto-table', area: 'loft', maker: 'OTTO home', name: 'Couchtisch Alster', kind: 'Travertin · Natur',
    station: 'Wohnloft · Vor dem Sofa', material: 'Heller Travertin', edition: 'Oval · 148 × 38 × 79 cm',
    description: 'Eine flache, ovale Steinplatte ruht auf zwei Säulen. Die feine Maserung und die offenen Poren des Travertins werden im Streiflicht sichtbar.',
    pin: [60.2, 74.4],
    similarAtOtto: 'https://www.otto.de/moebel/tische/couchtische/?material=stein&s=travertin',
  },
  {
    id: 'otto-lamp', area: 'loft', maker: 'OTTO home', name: 'Bogenleuchte Hafen', kind: 'Metall · Messing',
    station: 'Wohnloft · Neben dem Sofa', material: 'Stahl und gebürstetes Messing', edition: 'Schwarz / Messing · 195 cm hoch',
    description: 'Der feine schwarze Bogen trägt einen halbrunden Messingschirm. Schalte im 3D-Loft auf Abendlicht, um den Lichtkegel am Sofa zu sehen.',
    pin: [66.1, 23.2],
    similarAtOtto: 'https://www.otto.de/lampen/stehlampen/bogenlampen/',
  },
  {
    id: 'otto-tv', area: 'loft', maker: 'OTTO World', name: 'Vision 65″', kind: 'OLED-Fernseher',
    similarAtOtto: 'https://www.otto.de/technik/fernseher/oled-fernseher/?bildschirmgroesse-in-zoll=65-zoll',
    station: 'Wohnloft · Medienwand', material: 'Glas und Aluminium', edition: '65 Zoll · 145 × 89 × 32 cm',
    description: 'Ein schmaler Rahmen und zwei schlanke Standfüße lassen Platz für das Bild. Schau dir im Loft an, wie der 65-Zoll-Bildschirm vom Sofa aus wirkt.',
  },
  {
    id: 'otto-speaker', area: 'loft', maker: 'OTTO World', name: 'Studio Tower', kind: 'Standlautsprecher · Graphit',
    similarAtOtto: 'https://www.otto.de/technik/audio/lautsprecher/?einbauart=stehend',
    station: 'Wohnloft · Medienwand', material: 'Matt lackiertes Gehäuse', edition: 'Einzelstück · 28 × 97 × 37 cm',
    description: 'Ein schlanker Standlautsprecher mit freiliegenden Membranen und Metallringen. Im Raum steht er direkt neben der Medienkonsole.',
  },
];
