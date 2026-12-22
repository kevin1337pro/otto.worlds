import './atelier.css';
import { electronicsEnd } from '../showroom/store-plan';
import { games } from '../data/gaming';
import { icon } from '../ui/icons';
import './storefront.css';
import { enbergsLift } from '../data/enbergs';
import { amazonProductUrl } from '../data/coffee';
import { byId, catalog, inventory, departmentOf, type StoreItem as Item } from '../data/store';
import { catalogMarkup, savedMarkup, mountStore, compactProduct, photo, detailFavorite, priceText, unitPrice, offerLink } from './storefront';
import { cartMarkup, mountCart, addCartButton } from './cart';
import { hasTestPrice } from '../data/checkout';
import { shopFooter, shopHeader } from './shop-chrome';
import { rememberPreviousReceipt } from './recover-orders';
import type { ShowroomController } from '../core/types';
import type { LightScene } from '../showroom/atrium-lighting';
import type { StoreZone as World } from '../showroom/store-walk';
import { mountStoreMap } from './store-map';
import './world.css';
import './recommendations.css';
import { recommendationsFor } from '../data/recommendations';

const areas = {
  atrium: {title:'Atrium', symbol:'Store', heading:'OTTO World',
    intro:'Entdecke den Weihnachtsbaum und finde Geschenke in sieben Abteilungen.',
    image:'/images/christmas-atrium.jpg',alt:'Weihnachtsbaum mit goldenen Lichterketten und Geschenken unter dem Glasdach von OTTO World',shelf:'im Atrium'},
  tools: {title:'Werkzeug',symbol:'Hammer',heading:'Werkzeugladen',
    intro:'Vergleiche zwei STIHL Motorsägen und entdecke die Werkbänke von Bosch und Stanley.',
    image:'/images/tools.jpg',alt:'STIHL Motorsägen mit zwei Schienenlängen vor einer Werkstatt',shelf:'im Werkzeugladen'},
  perfume: {title:'Parfümerie',symbol:'SprayCan',heading:'Parfümerie',
    intro:'Erkunde die Flakons von Lancôme, Givenchy, Davidoff und Montblanc und entdecke ihre Duftnoten.',
    image:'/images/perfume.jpg',alt:'Duftflakons auf beleuchteten Theken in der Parfümerie',shelf:'in der Parfümerie'},
  loft: { title: 'Wohnloft', symbol: 'Sofa', heading: 'Wohnloft',
    intro: 'Erkunde das Hamburger Wohnloft und shoppe deine Lieblingsstücke direkt im Raum.',
    image: '/images/otto-loft.webp', alt: 'Rotes Modulsofa und Travertintisch im Loft mit Blick auf die Elbphilharmonie', shelf: 'im Wohnloft' },
  kitchen: {title:'Küche',symbol:'CookingPot',heading:'Küchenstudio',
    intro:'Von der Küchenmaschine bis zum Siebträger. Sieh dir die Geräte von allen Seiten an und vergleiche sie am Küchentresen.',
    image:'/images/kitchen-view.webp',alt:'Küchenstudio mit KitchenAid, De’Longhi und Smeg',shelf:'in der Küche'},
  electronics: { title: 'Technik', symbol: 'Headphones', heading: 'Technikwelt',
    intro: 'Entdecke Audio, Heimkino und die neue Call-of-Duty-Arena mit vier Gaming-Plätzen.',
    image: '/images/technikgalerie.jpg', alt: 'Gaming- und Audioinseln in der Technikgalerie', shelf: 'aus der Technikwelt' },
  coffee: { title: 'Kaffeebar', symbol: 'Coffee', heading: 'Kaffeebar',
    intro: 'Erkunde die Kaffeebar und zerlege die Moka Express im interaktiven 3D-Modell.',
    image: '/images/slow-coffee.webp', alt: 'Walnusstheke und Verkostungsinsel der Kaffeebar', shelf: 'an der Kaffeebar' },
  dealership: { title: 'Autohaus', symbol: 'Car', heading: 'Autohaus',
    intro: 'Besichtige die Fahrzeuge aus nächster Nähe und finde Zubehör für die Autopflege.',
    image: '/media/avant-autohaus.webp', alt: 'Der AVANT 423 auf dem Podest im Autohaus', shelf: 'im Autohaus' },
} as const;
const partnerTag = (import.meta.env.VITE_AMAZON_PARTNER_TAG as string | undefined)?.trim();
const root = document.querySelector<HTMLElement>('#atelier')!;
const closeIcon = icon('X', 20), foot = icon('Footprints', 20);
let inGaming=false;
let landing: World = 'atrium', zone: World = 'atrium';

rememberPreviousReceipt();
root.innerHTML = `
${shopHeader(`<form role="search" class="store-search">
    <button type="submit" aria-label="Suchergebnisse anzeigen">${icon('Search', 20)}</button>
    <input id="store-search" type="search" aria-label="Produkte und Marken suchen" placeholder="Was suchst du?" autocomplete="off"></form>
    <button class="saved-open" data-saved-open title="Einkaufsliste öffnen">${icon('Heart', 24)}<b data-saved-count hidden>0</b></button>
    <button class="header-cart" type="button" data-cart-open title="Warenkorb öffnen">${icon('ShoppingCart', 25)}<b data-cart-count>0</b></button>`)}
<section class="world-stage" id="showrooms" aria-label="Virtuelle Showrooms">
  <div class="world-backdrop"></div>
  <div class="world-copy">
    <div class="world-intro">${icon('Box', 18)} Virtueller Store</div>
    <h1 id="room-heading"></h1><p class="world-description"></p>
    <div class="tour-entry"><button class="primary" data-tour>${icon('Footprints', 21)} In 3D betreten</button>
    <button data-lift hidden>Zur Arbeitsbühne</button><button data-tech hidden>Heimkino</button><button data-gaming hidden>Call of Duty</button></div>
  </div>
  <div class="world-controls">
    <div class="world-tabs" role="group" aria-label="Raumvorschau wählen">
    ${Object.entries(areas).map(([id,area])=>`<button data-area="${id}">${icon(area.symbol,19)}${area.title}</button>`).join('')}
    </div>
    <div class="world-tools">
      <button data-pins aria-pressed="true" aria-label="Produktmarkierungen ausblenden" title="Produktmarkierungen ausblenden">${icon('Eye',20)}</button>
      <button data-expand aria-label="Raumvorschau vergrößern" title="Raumvorschau vergrößern">${icon('Maximize',19)}</button>
    </div>
  </div>
</section>
${catalogMarkup}
${shopFooter}
${savedMarkup}
${cartMarkup}
<dialog id="tour" aria-label="OTTO World – 3D-Rundgang"><div class="tour-shell"><div class="stage"></div><div class="store-map"></div>
  <button class="round view-only" data-clean aria-label="Bedienelemente ausblenden" title="Bedienelemente ausblenden (H)" aria-pressed="false">${icon("Eye",19)}</button>
  <div class="guide" hidden><span>${foot}</span><strong></strong><button data-stop aria-label="Weg beenden">${closeIcon}</button></div>
  <header class="tour-head"><div><small>OTTO WORLD</small><button data-rooms aria-haspopup="dialog" aria-label="Raum wechseln" title="Raum wechseln"><strong id="zone-title" aria-live="polite"></strong>${icon('ChevronRight',22)}</button></div>
    <div class="tour-actions"><label class="tour-list light-choice" hidden>
      <span class="light-label" aria-hidden="true"></span>
      <select aria-label="Lichtstimmung">
        <option value="candle">Kerzenschein</option>
        <option value="evening">Abendlicht</option>
        <option value="day">Tageslicht</option>
      </select>
    </label><button class="tour-list tour-cart" data-cart-open title="Warenkorb öffnen">${icon('ShoppingCart',18)}<span data-cart-count>0</span></button><button class="tour-list" data-list aria-label="Produkte">${icon('Layers',18)} <span>Produkte</span></button><button class="round" aria-label="Rundgang verlassen" data-exit>${closeIcon}</button></div></header>
  <div class="walk-pad" aria-label="Steuerung"><button data-step="forward" aria-label="Vorwärts">${icon('ArrowUp',17)}</button><div><button data-step="left" aria-label="Links">${icon('ArrowLeft',17)}</button><button data-step="backward" aria-label="Zurück">${icon('ArrowDown',17)}</button><button data-step="right" aria-label="Rechts">${icon('ArrowRight',17)}</button></div></div>
  <div class="tour-bottom">    <p id="tour-hint" aria-live="polite"></p><button class="rex-pause" data-rex-pause hidden>T-Rex anhalten</button><div class="modes" aria-label="Ansicht"><button data-mode="walk" aria-pressed="true">${foot} Gehen</button><button data-mode="orbit" aria-pressed="false">${icon('Orbit',19)} Übersicht</button><button data-mode="rex" title="Dem T-Rex folgen" aria-pressed="false" hidden>T-Rex</button><button data-ultra aria-pressed="false" aria-label="4K Ultra" title="4K Ultra · auch beim Gehen in hoher Auflösung">4K</button><button class="reset" data-capture aria-label="4K-Foto speichern" title="Foto in 3840 × 2160 speichern">${icon('Camera',18)}</button><button class="reset" data-reset aria-label="Startansicht wiederherstellen">${icon('RotateCcw',18)}</button></div>
  </div><div class="stage-status" role="status"></div></div></dialog>
<dialog id="pieces" aria-labelledby="pieces-title"><div class="sheet-head"><h2 id="pieces-title"></h2><button class="round" data-close aria-label="Produktliste schließen">${closeIcon}</button></div><div class="sheet-items"></div></dialog>
<dialog id="room-switch" aria-labelledby="switch-title">
  <div class="sheet-head"><h2 id="switch-title">Raum wechseln</h2><button class="round" data-close aria-label="Raumauswahl schließen">${closeIcon}</button></div>
  <p class="room-guide">Wähle ein Ziel. Wir führen dich durch den Store.</p><div class="room-choices">${Object.entries(areas).map(([id,area])=>`
    <button data-visit="${id}"><img src="${area.image}" alt="" loading="lazy"><span>${area.title} ${foot}</span></button>`).join('')}
    <button data-visit="gaming"><img src="/images/gaming.jpg" alt="" loading="lazy"><span>Call of Duty ${foot}</span></button></div>
</dialog>
<dialog id="detail" aria-labelledby="detail-name"></dialog>`;

const shop = mountStore(root);
mountCart(root);
const tour=root.querySelector<HTMLDialogElement>('#tour')!, detail=root.querySelector<HTMLDialogElement>('#detail')!, list=root.querySelector<HTMLDialogElement>('#pieces')!;
const stage=tour.querySelector<HTMLElement>('.stage')!, status=tour.querySelector<HTMLElement>('.stage-status')!;
const chooser=root.querySelector<HTMLDialogElement>('#room-switch')!;
const changeRoom=tour.querySelector<HTMLButtonElement>('[data-rooms]')!;
type StoreViewer = Awaited<ReturnType<typeof import('../showroom/otto-viewer').createStoreViewer>>;
let viewer:StoreViewer, viewGeneration=0, detailGeneration=0;
const guide=tour.querySelector<HTMLElement>('.guide')!;
const mapHost=tour.querySelector<HTMLElement>('.store-map')!;
const storeMap=mountStoreMap(mapHost,walkToZone);
const pause=tour.querySelector<HTMLButtonElement>('[data-rex-pause]')!;
const showExhibit=mapHost.querySelector<HTMLInputElement>('[data-show-rex]')!;
showExhibit.addEventListener('change',()=>viewer?.showRex(showExhibit.checked));
let rexPaused=false;
function pauseExhibit(value:boolean){
  rexPaused=value;
  pause.textContent=value?'Weiterlaufen':'T-Rex anhalten';
  viewer?.pauseRex(value);
}
pause.addEventListener('click',()=>pauseExhibit(!rexPaused));
function walkToZone(place:World, destination?:'gaming') {
  setMode('walk');
  viewer?.walkTo(destination ?? place);
}
function displayGuide(dest:World|'gaming'|'floor'|undefined,metres:number){
  guide.hidden=!dest;
  if(!dest)return;
  const label=guide.querySelector('strong')!;
  const text=(dest==='floor'?'Ziel':dest==='gaming'?'Call of Duty':areas[dest].title)+' · '+metres+' m';
  if(text!==label.textContent) label.textContent=text;
}
const previewPins:Partial<Record<World,Record<string,number[]>>>={
  // Preview pins refer to the product centres in the matching room photograph.
  atrium:{headphones:[27.2,69.1],speaker:[31.1,71.1],console:[35.8,69.8],'otto-sofa':[49,69],
    'kitchen-artisan-red':[73.3,70.2],'kitchen-dedica':[82.4,71.1],'kitchen-kettle':[91.7,69.4]},
  tools:{'stihl-63':[27.7,55],'stihl-50':[72.3,55]},
  perfume:{'perfume-rose':[38.8,53.9],'perfume-fresh':[43,50.4],'perfume-night':[57,50.4],'perfume-amber':[61.2,53.9]},
  electronics:{headphones:[27,55],console:[71,61],monitor:[82,55],'cod-bo6':[50,51]},
  kitchen:{'kitchen-artisan':[46,55],'kitchen-dedica':[59.8,58],'kitchen-kettle':[73,61],'kitchen-toaster':[88,65]}
};
function areaItems(zone:World) {
  return zone==='atrium'?catalog.filter(p=>['headphones','speaker','console','mouse','otto-sofa','otto-lamp','otto-chair','otto-table'].includes(p.id)||p.id.startsWith('kitchen-')):inventory[zone];
}
let inspection:Awaited<ReturnType<typeof import('./inspection').inspectProduct>>;


function showLanding(selected:World) {
  landing=selected;
  root.dataset.area=selected;
  const area=areas[selected];
  hero.style.setProperty('--hero-art','url('+area.image+')');
  root.querySelectorAll<HTMLButtonElement>('[data-area]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.area===selected)));
  root.querySelector('#room-heading')!.textContent=area.heading;
  root.querySelector('.world-description')!.textContent=area.intro;
  root.querySelector<HTMLElement>('[data-lift]')!.hidden = selected !== 'dealership';
  root.querySelector<HTMLElement>('[data-gaming]')!.hidden = selected !== 'electronics';
  root.querySelector<HTMLElement>('[data-tech]')!.hidden = selected !== 'electronics';
  const pins = areaItems(selected).map(p => {
    const pin=previewPins[selected]?.[p.id] ?? (!previewPins[selected]&&'pin' in p&& !('preview' in p) ? p.pin:undefined);
    if(!pin)return '';
    const [x,y]=pin;
    return `<button class="world-pin" style="left:${x}%;top:${y}%" data-product="${p.id}" aria-label="${p.name} entdecken">
      ${icon('Plus',20)}<span>${p.name} · ${priceText(p)}</span></button>`;
  }).join('');
  root.querySelector('.world-backdrop')!.innerHTML = `<div class="world-picture"><img src="${area.image}" alt="${area.alt}" fetchpriority="high">${pins}</div>`;
  shop.showHighlights(selected, areas[selected].shelf);
  fitPins();
}

// Keep markers attached to the photographed products when the picture is cropped.
function fitPins() {
  const bounds = hero.getBoundingClientRect();
  const blocked = Array.from(hero.querySelectorAll<HTMLElement>('.world-copy > :not(.tour-entry), .tour-entry button, .world-controls button'))
    .map(element => element.getBoundingClientRect()).filter(rect => rect.width > 0);
  for (const pin of hero.querySelectorAll<HTMLElement>('.world-pin')) {
    const r = pin.getBoundingClientRect();
    const clipped = r.left < bounds.left+7 || r.right > bounds.right-7 || r.top < bounds.top+7 || r.bottom > bounds.bottom-7;
    const covered = blocked.some(b => r.right+9 > b.left && b.right+9 > r.left && r.bottom+9 > b.top && b.bottom+9 > r.top);
    pin.style.visibility = clipped || covered ? 'hidden' : '';
    pin.style.setProperty('--tooltip-offset', Math.max(bounds.left+115-r.x-r.width/2, Math.min(0,bounds.right-115-r.x-r.width/2))+'px');
  }
}
function showZone(next:World, gaming=false) {
  inGaming=gaming;
  zone=next; tour.dataset.zone=next;
  for(const button of chooser.querySelectorAll<HTMLButtonElement>('[data-visit]')) {
    button.setAttribute('aria-current',String(button.dataset.visit===(gaming?'gaming':next)));
  }
  tour.querySelector('#zone-title')!.textContent=gaming?'Call of Duty':areas[next].title;
  tour.querySelector('#tour-hint')!.textContent=walkingHint();
}
function walkingHint(){
  return 'Zum Gehen auf den Boden tippen · Ziehen zum Umsehen · WASD';
}
function entranceHint() {
  tour.querySelector('#tour-hint')!.textContent='Hier ist der Autohaus-Eingang. Geh geradeaus durch die automatische Glastür.';
}
function setMode(mode:'walk'|'orbit'|'rex') {
  if(mode==='rex' && !viewer?.hasRex)return;
  if(mode!=='rex' && rexPaused)pauseExhibit(false);
  tour.dataset.view=mode;
  pause.hidden=mode!=='rex';
  viewer?.setView(mode);
  tour.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
  tour.querySelector<HTMLElement>('.walk-pad')!.hidden=mode!=='walk';
  mapHost.hidden=mode!=='walk';
  tour.querySelector('#tour-hint')!.textContent=mode==='walk'?walkingHint():'Ziehen zum Drehen · Mit zwei Fingern oder Mausrad zoomen';
}
function cleanView(clean:boolean) {
  tour.classList.toggle('clean',clean);
  const trigger=tour.querySelector<HTMLButtonElement>('[data-clean]')!;
  trigger.setAttribute('aria-pressed',String(clean));
  trigger.setAttribute('aria-label',trigger.title=clean?'Bedienelemente einblenden (H)':'Bedienelemente ausblenden (H)');
  trigger.innerHTML=icon(clean?'EyeOff':'Eye',19);
  viewer?.toggleMarkers(!clean);
  stage.querySelector('canvas')?.focus({preventScroll:true});
}
tour.addEventListener('keydown',e=>{
  if(!viewer || e.ctrlKey || e.metaKey || e.altKey || e.repeat)return;
  if(e.key.toLowerCase()==='h' || (e.key==='Escape'&&tour.classList.contains('clean'))){
    e.preventDefault();cleanView(!tour.classList.contains('clean'));
  }
});
function releaseViewer() {
  stopStep();
  viewGeneration++;
  viewer?.dispose();
  viewer=undefined;
  stage.replaceChildren();
}
const lights=tour.querySelector<HTMLLabelElement>('.light-choice')!;
const lightChoice=lights.querySelector('select')!;
function updateLightChoice(){
  const mode=lightChoice.value as LightScene;
  tour.dataset.light=mode;
  const symbol=mode==='candle'?'Flame':mode==='day'?'Sun':'Moon';
  lights.querySelector('.light-label')!.innerHTML=icon(symbol,18)+'<span>'+lightChoice.selectedOptions[0].text+'</span>'+icon('ChevronRight',15);
  return mode;
}
lightChoice.addEventListener('change',()=>viewer?.setLight(updateLightChoice()));
async function startTour(start:World=landing, entranceOverride?:'lift'|'gate'|'tech'|'gaming'|'rex') {
  if(tour.open)releaseViewer();
  cleanView(false);
  const generation=++viewGeneration;
  const entrance=entranceOverride==='rex'?undefined:entranceOverride;
  if (start!==landing) showLanding(start);
  changeRoom.disabled=true;
  if(!tour.open)tour.showModal();
  showZone(entrance==='gate'?'electronics':start,entrance==='gaming');tour.classList.remove('unavailable');status.hidden=false;status.textContent='Der Rundgang öffnet …';
  tour.querySelector<HTMLElement>('.stage')!.style.setProperty('--room-cover',`url("${entrance==='gaming'?'/images/gaming.jpg':areas[start].image}")`);
  lights.hidden=true;
  lightChoice.value='candle';
  updateLightChoice();
  displayGuide(undefined,0);
  try {
    const {createStoreViewer}=await import('../showroom/otto-viewer');
    if(generation!==viewGeneration||!tour.open)return;
    const controller=await createStoreViewer(stage,{start,entrance,onSelect:(id)=>{viewer?.cancelRoute(); showProductById(id);},
      onGuide:displayGuide,
      onRex(x,z,visible){
        if(tour.dataset.view==='rex')return;
        storeMap.rex(x,z,visible);
        if(showExhibit.checked!==visible)showExhibit.checked=visible;
      },
      onResolution(ultra){
        tour.querySelector<HTMLButtonElement>('[data-ultra]')!.setAttribute('aria-pressed',String(ultra));
      },
      onReady(){
        if(generation!==viewGeneration || !tour.open)return;
        status.hidden=true;
        stage.querySelector('canvas')?.focus({preventScroll:true});
      },
      onPosition(x,z,yaw,dept){
        const gaming=dept==='electronics' && z>=electronicsEnd;
        if(zone!==dept || inGaming!==gaming)showZone(dept,gaming);
        storeMap.update(x,z,yaw,dept);
      }
    });
    if(!controller)return;
    if(generation!==viewGeneration||!tour.open){controller.dispose();return;}
    const ultra=tour.querySelector<HTMLButtonElement>('[data-ultra]')!;
    ultra.setAttribute('aria-pressed',String(controller.ultra));
    ultra.hidden=tour.querySelector<HTMLButtonElement>('[data-capture]')!.hidden=!controller.supported;
    viewer=controller;
    tour.querySelector<HTMLButtonElement>('[data-mode=rex]')!.hidden=!controller.hasRex;
    storeMap.setupRex(controller.hasRex,controller.rexVisible);
    pauseExhibit(false);
    setMode(entranceOverride==='rex' && controller.hasRex?'rex':'walk');lights.hidden=false;
    if (entrance==='lift') tour.querySelector('#tour-hint')!.textContent='Vor dir steht die ENBERGS-Arbeitsbühne. Tippe auf das Plus für die drehbare Detailansicht.';
    else if (entrance==='gate') entranceHint();
  }catch(error){
    console.error('Store',error);
    if(generation!==viewGeneration||!tour.open)return;
    tour.classList.add('unavailable');
    status.innerHTML='<p>Die 3D-Ansicht konnte nicht geladen werden. In den Raumvorschauen kannst du alle Produkte öffnen.</p><button class="primary" data-exit>Zu den Raumvorschauen</button>';
  }finally{
    if(generation===viewGeneration)changeRoom.disabled=false;
  }
}
function showProductById(id:string) {const p=byId.get(id);if(p)void showProduct(p);}
async function locateInStore(id:string) {
  detail.close();
  list.close();
  root.querySelector<HTMLDialogElement>('#saved-list')?.close();
  const item=byId.get(id)!;
  if (!tour.open) await startTour(departmentOf(item));
  setMode('walk');
  if (tour.open && viewer && 'focusProduct' in viewer) {
    viewer.focusProduct(id);
    stage.querySelector('canvas')?.focus({preventScroll:true});
  }
}
const viewed:Item[]=[];
function suggestions(p:Item){
  const {title,items}=recommendationsFor(p);
  if(!items.length)return '';
  return `<section class="alternatives" aria-labelledby="alternatives-title">
    <h3 id="alternatives-title">${title}</h3>
    <div class="alternatives-grid">${items.map(item=>`
      <button type="button" class="alternative" data-related="${item.id}" title="${item.maker} ${item.name}">
        <span class="alternative-picture"><img src="${photo(item)}" alt="" width="140" height="90"></span>
        <span class="alternative-brand">${'short' in item?'Call of Duty':item.maker}</span>
        <span class="alternative-model">${'short' in item?item.short:item.name}</span>
        <strong>${hasTestPrice(item.id)?'<span class="sr-only">Testpreis </span>':''}${priceText(item)}</strong>
      </button>`).join('')}</div>
  </section>`;
}
async function showProduct(p:Item,back=false) {
  const generation=++detailGeneration;inspection?.dispose();inspection=undefined;
  const hasPhoto=photo(p).includes('otto-originals/');
  if(!detail.open)viewed.length=0;
  if(!back)viewed.push(p);
  detail.innerHTML=`<header class="detail-tools">
    ${viewed.length>1?`<button data-previous aria-label="Zurück zu ${viewed.at(-2)!.name}">${icon('ChevronLeft',18)}<span>Zurück</span></button>`:''}
    <button data-locate="${p.id}">${icon('Box',17)} Im Store ansehen</button>
    ${hasPhoto?'<button data-photo hidden>Produktfoto</button>':''}
    <button class="round" data-close aria-label="Produktansicht schließen">${closeIcon}</button>
    </header>
    <div class="specimen" style="--photo:url('${photo(p)}')"><div class="object-view"></div><span class="object-label">${hasPhoto?'Produktfoto':'Produktillustration'}</span>
    </div>
    <div class="spec-text">
    <div class="detail-summary">
      <p class="overline"><span></span>${p.maker} · ${p.kind}</p>
      <h2 id="detail-name" tabindex="-1">${p.name}</h2>
      ${hasTestPrice(p.id)?`<div class="detail-offer"><div><span>Testpreis</span><strong>${priceText(p)}</strong>${unitPrice(p)}</div>${detailFavorite(p)}</div>
        <div class="detail-cart-actions">${addCartButton(p.id, 'primary seller')}<button class="text-action" data-cart-open>Warenkorb öffnen</button></div>`:detailFavorite(p)}
    </div>
    <div class="detail-info">
    <p class="detail-body">${p.description}</p>
    ${p.id==='avant-423'?'<p class="model-origin">Radnaben, Schutzdach und Greifer wurden in neun Fotos vermessen. Verkleidung, Reifenprofil und Hydraulikleitungen sind im 3D-Modell nachgebildet.</p>':''}
    ${'specs' in p
      ? '<dl>'+p.specs.map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')+'</dl>'
      : `<dl><div><dt>${'department' in p?'Bauform':'Material'}</dt><dd>${p.material}</dd></div><div><dt>Ausführung</dt><dd>${p.edition}</dd></div><div><dt>Standort</dt><dd>${p.station}</dd></div></dl>`}
    ${p.id==='moka-express'?'<div class="assembly" hidden><label for="assembly-range">Aufbau erkunden</label><input id="assembly-range" type="range" min="0" max="100" value="0" aria-label="Kanne auseinanderziehen"></div>':''}
    ${p.id==='avant-423'
      ? `<a class="primary seller" href="${p.source}" target="_blank" rel="noopener noreferrer">Datenblatt bei Avant Tecno ${icon('ArrowRight',17)}</a>
         <a class="model-download" href="${p.modelUrl}" download="AVANT-423.glb">3D-Modell herunterladen (.glb) ${icon('ArrowDown',16)}</a>
         <p class="seller-note">Seriendaten für die Grundmaschine. ¹ Die Hubkraft hängt unter anderem von Lastschwerpunkt, Anbaugerät und Gegengewicht ab.</p>`
      : p.id===enbergsLift.id
        ? `<a class="primary seller" href="${p.modelUrl}" download="ENBERGS-Raupenarbeitsbuehne.glb">3D-Modell herunterladen (.glb) ${icon('ArrowDown',16)}</a><p class="seller-note">Nach den Einsatzfotos modelliert. Die Abmessungen sind angenähert.</p>`
      : hasTestPrice(p.id) ? `
        <p class="seller-note">${p.id.startsWith('otto-')?'Konzeptmodell für OTTO World. ':''}Zahlung und Versand werden simuliert.</p>
        ${offerLink(p, 'merchant-detail-link')}
        ${partnerTag && 'asin' in p ? `<a class="model-download" href="${amazonProductUrl(p.asin, partnerTag)}" target="_blank" rel="sponsored noopener noreferrer">Alternatives Angebot bei Amazon.de</a><p class="seller-note">Werbung · Als Amazon-Partner verdiene ich an qualifizierten Verkäufen.</p>` : ''}` : ''}
    </div></div>
    ${suggestions(p)}`;
  shop.updateButtons();
  if(!detail.open)detail.showModal();
  detail.scrollTop=0;
  detail.querySelector<HTMLElement>('#detail-name')!.focus({preventScroll:true});
  try {
    const {inspectProduct}=await import('./inspection');
    if(generation!==detailGeneration||!detail.open)return;
    const current=await inspectProduct(detail.querySelector<HTMLElement>('.object-view')!,p.id);
    if(generation!==detailGeneration||!detail.open){current?.dispose();return;}
    if(!current)return;
    inspection=current;
    detail.querySelector('.specimen')!.classList.add('has-model');
    detail.querySelector('[data-photo]')?.removeAttribute('hidden');
    const label=p.id===enbergsLift.id?'3D-Modell nach Einsatzfotos':p.id==='avant-423'?'3D-Modell aus Mehrbildmessung':p.id==='moka-express'?'Fotobasiertes 3D-Modell':'3D-Illustration';
    detail.querySelector('.object-label')!.textContent=label+' · Ziehen zum Drehen';
    if(p.id==='moka-express'){
      detail.querySelector<HTMLElement>('.assembly')!.hidden=false;
      detail.querySelector<HTMLInputElement>('#assembly-range')!.oninput=e=>current.setAssembly(Number((e.target as HTMLInputElement).value)/100);
    }
  }catch{ /* Each product also has a room image, description and retailer link. */ }
}
function stopStep(){viewer?.stopMove();}
root.addEventListener('pointerdown',event=>{
  const b=(event.target as Element).closest<HTMLButtonElement>('[data-step]');
  if(!b||event.button!==0||!viewer)return;
  stopStep();const step=b.dataset.step as Parameters<ShowroomController['move']>[0];
  b.setPointerCapture(event.pointerId);viewer.move(step,true);
});
for(const event of ['pointerup','pointercancel','lostpointercapture']) root.addEventListener(event,stopStep);
window.addEventListener('blur',stopStep);
const hero = root.querySelector<HTMLElement>('.world-stage')!;
const pinLayout = new ResizeObserver(fitPins);
pinLayout.observe(hero);
pinLayout.observe(hero.querySelector('.world-copy')!);
pinLayout.observe(hero.querySelector('.world-tabs')!);
hero.querySelector('.world-tabs')!.addEventListener('scroll',fitPins,{passive:true});
function expandPreview(expanded: boolean) {
  const control = hero.querySelector<HTMLButtonElement>('[data-expand]')!;
  hero.classList.toggle('expanded',expanded);
  control.setAttribute('aria-label',control.title=expanded?'Raumvorschau verkleinern':'Raumvorschau vergrößern');
  control.innerHTML = icon(expanded?'Minimize':'Maximize',19);
  fitPins();
  for (const section of root.children) {
    if (section !== hero && section instanceof HTMLElement && !(section instanceof HTMLDialogElement)) section.inert=expanded;
  }
}
window.addEventListener('keydown',event=>{
  if(event.key==='Escape' && hero.classList.contains('expanded') && !root.querySelector('dialog[open]'))expandPreview(false);
});
function openCatalogue() {
  expandPreview(false);
  shop.openCatalog();
}
root.addEventListener('click',event=>{
  const link = (event.target as Element).closest('a');
  if (link?.getAttribute('href') === '#sortiment') openCatalogue();
  if (link?.getAttribute('href') === '#showrooms') showLanding(landing);
  const b=(event.target as Element).closest<HTMLButtonElement>('button');
  if(!b)return;
  if(b.dataset.area)showLanding(b.dataset.area as World);
  else if(b.hasAttribute('data-expand'))expandPreview(!hero.classList.contains('expanded'));
  else if(b.hasAttribute('data-pins')){
    const hidden=hero.classList.toggle('hide-pins');
    b.setAttribute('aria-pressed',String(!hidden));
    b.setAttribute('aria-label',b.title=hidden?'Produktmarkierungen einblenden':'Produktmarkierungen ausblenden');
    b.innerHTML=icon(hidden?'EyeOff':'Eye',20);
    if(!hidden)fitPins();
  } else if(b.hasAttribute('data-cart-browse') || b.hasAttribute('data-browse'))openCatalogue();
  else if(b.dataset.product)showProductById(b.dataset.product);
  else if(b.dataset.related)showProductById(b.dataset.related);
  else if(b.hasAttribute('data-previous') && viewed.length>1){
    viewed.pop();
    void showProduct(viewed[viewed.length-1],true);
  }
  else if(b.dataset.locate)void locateInStore(b.dataset.locate);
  else if(b.hasAttribute('data-photo')){
    const photo=detail.querySelector('.specimen')!.classList.toggle('show-photo');
    b.textContent=photo?'3D-Modell':'Produktfoto';
  }
  else if(b.hasAttribute('data-lift'))void startTour('dealership','lift');
  else if(b.hasAttribute('data-gaming'))void startTour('electronics','gaming');
  else if(b.hasAttribute('data-tech'))void startTour('electronics','tech');
  else if(b.hasAttribute('data-tour'))void startTour();
  else if(b.hasAttribute('data-stop')){viewer?.cancelRoute();stage.querySelector('canvas')?.focus({preventScroll:true});}
  else if(b.hasAttribute('data-rooms')){viewer?.cancelRoute();chooser.showModal();}
  else if(b.dataset.visit) {
    chooser.close();
    const gaming=b.dataset.visit==='gaming';
    const target=gaming?'electronics':b.dataset.visit as World;
    if(viewer)walkToZone(target,gaming?'gaming':undefined);
    else void startTour(target,gaming?'gaming':undefined);
  }
  else if(b.hasAttribute('data-exit'))tour.close();
  else if(b.hasAttribute('data-list')){
    list.querySelector('#pieces-title')!.textContent=inGaming?'Call of Duty · PS5':'Produkte '+areas[zone].shelf;
    const items=inGaming?games:areaItems(zone);
    viewer?.cancelRoute();list.querySelector('.sheet-items')!.innerHTML=items.map(compactProduct).join('');list.showModal();
  } else if(b.hasAttribute('data-close'))b.closest('dialog')?.close();
  else if(b.dataset.mode&&viewer)setMode(b.dataset.mode as 'walk'|'orbit'|'rex');
  else if(b.hasAttribute('data-reset'))viewer?.reset();
  else if(b.hasAttribute('data-clean'))cleanView(!tour.classList.contains('clean'));
  else if(b.hasAttribute('data-ultra') && viewer){
    viewer.setUltra(!viewer.ultra);
    b.setAttribute('aria-pressed',String(viewer.ultra));
    stage.querySelector('canvas')?.focus({preventScroll:true});
  }
  else if(b.hasAttribute('data-capture'))viewer?.saveFrame();
  else if(b.dataset.step&&event.detail===0)viewer?.move(b.dataset.step as Parameters<ShowroomController['move']>[0]);
});
tour.addEventListener('close',()=>{if(!tour.open)releaseViewer();});
detail.addEventListener('close',()=>{if(detail.open)return;viewed.length=0;detailGeneration++;inspection?.dispose();inspection=undefined;});
for(const dialog of [detail,list,chooser])dialog.addEventListener('click',event=>{
  if(event.target!==dialog)return;
  const r=dialog.getBoundingClientRect();
  if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();
});
const directGaming=location.hash==='#call-of-duty';
const directTech=location.hash==='#technikgalerie';
const directRex=location.hash==='#t-rex';
const directLift=location.hash==='#enbergs-arbeitsbuehne';
const directEntrance=location.hash==='#autohaus-eingang';
const shortcut: Record<string,Exclude<World,'atrium'>>={'#werkzeugladen':'tools','#werkzeug':'tools','#parfuemerie':'perfume','#parfumerie':'perfume','#autohaus':'dealership','#elektronikmarkt':'electronics','#kaffeebar':'coffee','#kueche':'kitchen','#wohnloft':'loft'};
showLanding(directGaming||directTech?'electronics':directLift||directEntrance?'dealership':shortcut[location.hash]??'atrium');
if(location.hash==='#sortiment')shop.openCatalog();
if(shortcut[location.hash])shop.setDepartment(shortcut[location.hash]);
const roomTour=()=>shortcut[location.hash.replace('#rundgang/','#')];
if(directGaming)void startTour('electronics','gaming');
else if(directTech)void startTour('electronics','tech');
else if(location.hash.startsWith('#rundgang/') && roomTour())void startTour(roomTour());
else if(directRex||directLift||directEntrance||location.hash==='#rundgang')void startTour(landing,directRex?'rex':directLift?'lift':directEntrance?'gate':undefined);
if (location.hash === '#warenkorb') root.querySelector<HTMLButtonElement>('.header-cart')?.click();
window.addEventListener('hashchange',()=>{
  if(location.hash==='#call-of-duty')void startTour('electronics','gaming');
  if(location.hash==='#technikgalerie')void startTour('electronics','tech');
  if(location.hash.startsWith('#rundgang/') && roomTour())void startTour(roomTour());
  if(shortcut[location.hash]){
    if(tour.open)tour.close();
    showLanding(shortcut[location.hash]);
    shop.setDepartment(shortcut[location.hash]);
  }
  if(location.hash==='#rundgang' && !tour.open)void startTour('atrium');
  if(location.hash==='#t-rex')tour.open?setMode('rex'):void startTour('atrium','rex');
  if(location.hash==='#sortiment')shop.openCatalog();
  if(location.hash==='#showrooms'||!location.hash)showLanding(landing);
});
