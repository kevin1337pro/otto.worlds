import type { CoffeeProduct } from './coffee';
export type ElectronicsId = 'headphones' | 'speaker' | 'mouse' | 'keyboard' | 'console' | 'monitor';
export interface ElectronicsProduct extends Omit<CoffeeProduct, 'id'> {
  id: ElectronicsId;
  department: 'Audio' | 'Computer' | 'Gaming';
}

export const electronicsProducts: ElectronicsProduct[] = [
  { id:'headphones', pin:[14,36], department:'Audio', maker:'Sony', name:'WH-1000XM5', kind:'Over-Ear-Kopfhörer', station:'Audioregal', material:'Gepolsterte Ohrmuscheln', edition:'Schwarz', asin:'B09Y2MYL5C',
    description:'Schlanker Kopfbügel, geschlossene Ohrmuscheln und kabelloses Hören mit aktiver Geräuschunterdrückung. Dreh das Modell, um die Form der Polster anzusehen.' },
  { id:'speaker', pin:[19,56], department:'Audio', maker:'JBL', name:'Flip 6', kind:'Bluetooth-Lautsprecher', station:'Audioregal', material:'Textile Außenhülle', edition:'Schwarz', asin:'B09HGRXXTM',
    description:'Ein tragbarer Lautsprecher mit griffiger Gewebehülle und seitlichen Passivmembranen. Auf dem Fachboden kannst du seine kompakte Form von allen Seiten betrachten.' },
  { id:'mouse', pin:[55,55], department:'Computer', maker:'Logitech', name:'MX Master 3S', kind:'Kabellose Maus', station:'Computerregal', material:'Gehäuse mit Daumenauflage', edition:'Graphit', asin:'B07W5JKHFZ',
    description:'Die rechte Hand liegt auf einer angewinkelten Oberfläche. An der linken Flanke sitzen Daumenauflage und ein zweites Scrollrad.' },
  { id:'keyboard', pin:[48,59], department:'Computer', maker:'Logitech', name:'K380', kind:'Bluetooth-Tastatur', station:'Computerregal', material:'Flaches Kunststoffgehäuse', edition:'Dunkelgrau · deutsches Layout', asin:'B013SL1ZU6',
    description:'Die kompakten Abmessungen und die runden Tasten prägen diese kabellose Tastatur. Drei farblich abgesetzte Tasten dienen dem Wechsel zwischen Geräten.' },
  { id:'console', pin:[90,54], department:'Gaming', maker:'Nintendo', name:'Switch OLED', kind:'Spielkonsole', station:'Gamingregal', material:'Display mit seitlichen Controllern', edition:'Weiße Joy-Con', asin:'B098RJXBTY',
    description:'Der dunkle Bildschirm zwischen den beiden weißen Joy-Con macht die Konsole im Regal leicht erkennbar. In der Detailansicht lässt sich auch die Rückseite betrachten.' },
  { id:'monitor', pin:[94,31], department:'Gaming', maker:'LG', name:'UltraGear 27GP850-B', kind:'Gaming-Monitor', station:'Gamingregal', material:'Display mit Standfuß', edition:'27 Zoll · QHD', asin:'B09T73LQM2',
    description:'Der Monitor steht auf einem breiten, angewinkelten Fuß. Dreh ihn in der Detailansicht, um die Form des Standfußes und das Gehäuse von hinten anzusehen.' },
];
