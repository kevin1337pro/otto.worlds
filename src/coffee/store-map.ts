import type { StoreZone } from '../showroom/store-walk';
import './store-map.css';
import { electronicsEnd, gamingDoorHalfWidth, gamingEnd, southShops, treeSite } from '../showroom/store-plan';

// Plan coordinates use the walk's x/z axes in metres, with north at the top.
type MapPlace = StoreZone | 'gaming';
const rooms: { zone: MapPlace; label: string; floor: string; text: [number, number] }[] = [
  { zone: 'atrium', label: 'Atrium', floor: 'M6 -4.7H19.25V18.3H6Z', text: [12.5, 14.6] },
  { zone: 'tools', label: 'Werkzeug', floor: 'M6.09 18.3h9.3v12.15h-9.3Z', text: [southShops.tools,24.38] },
  { zone: 'perfume', label: 'Parfümerie', floor: 'M18.61 18.3h9.3v12.15h-9.3Z', text: [southShops.perfume,24.38] },
  { zone: 'loft', label: 'Wohnen', floor: 'M10.5 -14.72H23.5V-4.7H10.5Z', text: [17, -7.6] },
  { zone: 'kitchen', label: 'Küche', floor: 'M19.25 -4.7H28V18.3H19.25Z', text: [23.45, 14.6] },
  { zone: 'coffee', label: 'Kaffeebar', floor: 'M-5 -4.25H5V.25H6V3.25H5V4.3H-5Z', text: [0, 1.95] },
  { zone: 'electronics', label: 'Technik', floor: `M-6 4.3H6V${electronicsEnd}H-6Z`, text: [0, 16.8] },
  { zone: 'gaming', label: 'Call of Duty', floor: `M-6 ${electronicsEnd}H6V${gamingEnd}H-6Z`, text: [0, (electronicsEnd+gamingEnd)/2] },
  { zone: 'dealership', label: 'Autohaus', floor: 'M-27 6.3H-6V26.3H-27Z', text: [-16.5, 11] },
];

const walls = 'M6 .25V-4.7H12.4 M21.6 -4.7H28V18.3H25.41 M21.11 18.3H12.89 M8.59 18.3H6V11.8 M6 8.2V3.25 '
  + 'M6.09 18.3v12.15h9.3V18.3 M18.61 18.3v12.15h9.3V18.3 '
  + 'M12.4 -4.7H10.5V-14.72H23.5V-4.7H21.6 M6 .25H5V-4.25H-5V4.3 M5 4.3V3.25H6 '
  + `M-6 15.7V4.3H-1.15 M1.15 4.3H6 M-6 18V${gamingEnd}H6V11.8 `
  + `M-6 ${electronicsEnd}H${-gamingDoorHalfWidth} M${gamingDoorHalfWidth} ${electronicsEnd}H6 M-6 6.3H-27V26.3H-6`;

const fixtures = `
  <rect x="14.12" y="-1.05" width="5.76" height="2.53" rx=".35"/>
  <rect x="8.33" y="2.1" width="6.85" height="4.5" rx=".4" class="sm-rug"/>
  <path d="M10.08 2.53h3.13v1.08h-3.13zM10.89 4.43h1.72v.84h-1.72zM13.45 4.62h1.1v1h-1.1z"/>
  <rect x="13.17" y="8.1" width="1.98" height="4.23" rx=".32"/><rect x="18.7" y="9.715" width="4.79" height="1.53" rx=".32"/>
  <rect x="19.825" y="1.335" width="5.27" height="1.53" rx=".32"/><rect x="21.23" y="5.5" width="3.62" height="1.02" rx=".14"/>
  <path d="M26.6 -1.87h1.18v17.35H26.6zM15.65 17.45h2.7v.68h-2.7z"/>
  <path d="M15.59 -12.9h3.08v1.08h-3.08zM16.31 -10.67h1.48v.79h-1.48zM-4.26 -4h8.52v1h-8.52zM-1.96 -1.17h3.33V.19h-3.33z"/>
  <path d="M-4.2 7.7h1.3v7.8h-1.3zM-.65 7.7h1.3v7.8h-1.3zM2.9 7.7h1.3v7.8h-1.3z"/>
  <path d="M-4.36 20.48h2.96v2.24h-2.96zM1.40 20.48h2.96v2.24H1.4zM-5.60 25.68h2.55v.32h-2.55zM3.05 25.68h2.55v.32H3.05z"/>
  <path d="M-5 31.06h3.34v.97H-5zM1.66 31.06H5v.97H1.66zM-3 34.03h1.46v.99H-3zM-.73 34.48H.73v.99H-.73zM1.53 34.03H3v.99H1.53z"/>
  <path d="M7.84 22.39h2.12v1.32H7.84zM11.5 22.39h2.12v1.32H11.5zM8.38 25.0h1.22v3.36H8.38zM11.87 25.0h1.22v3.36H11.87z"/>
  <path d="M21.54 22.75h1.22v1.18h-1.22zM23.75 22.75h1.22v1.18h-1.22zM21.6 25.6h1.22v1.18H21.6zM23.62 25.6h1.22v1.18h-1.22zM21.4 28.5h3.72v1.06H21.4z"/>
  <circle cx="-16" cy="16.85" r="2.9"/><rect x="-20.51" y="19.915" width="7.72" height="5.47" rx=".3" transform="rotate(7.5 -16.65 22.65)"/>`;

const mapIcon = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="m3 5.5 6-2 6 2 6-2v15l-6 2-6-2-6 2zM9 3.5v15m6-13v15"/></svg>';
const scaleIcon = '<svg class="sm-scale" aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path class="sm-expand" d="M12 3h5v5m0-5-5 5M8 17H3v-5m0 5 5-5"/><path class="sm-contract" d="M17 8h-5V3m0 5 5-5M3 12h5v5m0-5-5 5"/></svg>';
let instanceCount = 0;

export function mountStoreMap(host: HTMLElement, walk: (zone: StoreZone, destination?: 'gaming') => void) {
  const bodyId = `store-floor-plan-${++instanceCount}`;
  host.classList.add('store-map');
  host.dataset.expanded = 'false';
  host.setAttribute('role', 'group');
  host.setAttribute('aria-label', 'Orientierung im Kaufhaus');
  host.innerHTML = `<button type="button" class="sm-toggle" aria-controls="${bodyId}" aria-expanded="false" aria-label="Karte vergrößern">
    ${mapIcon}<span class="sm-heading">Karte</span><span class="sm-current"></span>${scaleIcon}</button>
    <div id="${bodyId}" class="sm-content">
      <svg class="sm-plan" viewBox="-30 -17 61 ${gamingEnd+19}" style="aspect-ratio:61 / ${gamingEnd+19}" aria-label="Grundriss mit den Abteilungen" role="group">
        ${rooms.map(r => `<g class="sm-room" role="button" tabindex="0" data-zone="${r.zone}" aria-label="Zu ${r.label} gehen"><path class="sm-floor" d="${r.floor}"/></g>`).join('')}
        <g class="sm-fixtures" aria-hidden="true">${fixtures}</g>
        <path class="sm-walls" d="${walls}" aria-hidden="true"/>
        <g class="sm-labels" aria-hidden="true">${rooms.map(r => `<text x="${r.text[0]}" y="${r.text[1]}">${r.label}</text>`).join('')}</g>
        <g transform="translate(${treeSite.x} ${treeSite.z})" pointer-events="none" aria-hidden="true">
          <circle r="1.96" fill="#efe4bf"/><path d="M0 -1.72 -.95 0H-.59L-1.42 1.1H1.42L.59 0H.95Z" fill="#265442"/>
          <circle r=".33" cy="-1.44" fill="#d89d39"/>
        </g>
        <g class="sm-rex" aria-hidden="true" visibility="hidden">
          <circle r="1.34" fill="#704118" stroke="#fff" stroke-width=".28"/>
          <path fill="#fff3cd" d="M-.72-.64 -.19-.24 0-.98 .2-.24 .72-.64 .29.49 0 .76 -.29.49Z"/>
        </g>
        <g class="sm-player" aria-hidden="true" transform="translate(17 14.83)">
          <path class="sm-sight" d="M0 0 -2 -3.1Q0 -4.1 2 -3.1Z"/><circle r="1.05"/><circle r=".44"/>
        </g>
      </svg>
      <label class="sm-exhibit" hidden><input type="checkbox" data-show-rex> T-Rex im Store anzeigen</label>
      <div class="sm-places" role="group" aria-label="Ziel wählen">${rooms.map(r => `<button type="button" data-zone="${r.zone}">${r.label}</button>`).join('')}</div>
    </div>`;
  const toggle = host.querySelector<HTMLButtonElement>('.sm-toggle')!;
  const current = host.querySelector<HTMLElement>('.sm-current')!;
  const marker = host.querySelector<SVGGElement>('.sm-player')!;
  const controls = Array.from(host.querySelectorAll<HTMLElement | SVGGElement>('[data-zone]'));
  let zoneSeen: MapPlace | undefined;
  let previousPose = '';

  function expand(value: boolean) {
    host.dataset.expanded = String(value);
    toggle.setAttribute('aria-expanded', String(value));
    toggle.setAttribute('aria-label', value ? 'Karte verkleinern' : 'Karte vergrößern');
  }
  toggle.addEventListener('click', () => expand(host.dataset.expanded !== 'true'));
  function go(zone: MapPlace) {
    if (host.dataset.expanded === 'true') {
      expand(false);
      toggle.focus({ preventScroll: true });
    }
    if (zone === 'gaming') walk('electronics','gaming');
    else walk(zone);
  }
  for (const control of controls) {
    const zone = control.dataset.zone as MapPlace;
    control.addEventListener('click', () => go(zone));
    if (control instanceof SVGElement) {
      control.addEventListener('keydown', (event: KeyboardEvent) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          go(zone);
        }
      });
    }
  }
  host.addEventListener('keydown', event => {
    if (event.key === 'Escape' && host.dataset.expanded === 'true') {
      event.preventDefault();
      event.stopPropagation();
      expand(false);
      toggle.focus({ preventScroll: true });
    }
  });

  function update(x: number, z: number, yaw: number, zone: StoreZone) {
    const pose = `translate(${x.toFixed(2)} ${z.toFixed(2)}) rotate(${(-yaw * 180 / Math.PI).toFixed(1)})`;
    if (pose !== previousPose) {
      marker.setAttribute('transform', pose);
      previousPose = pose;
    }
    const place = zone === 'electronics' && z >= electronicsEnd ? 'gaming' : zone;
    if (zoneSeen !== place) {
      current.textContent = rooms.find(room => room.zone === place)?.label ?? '';
      for (const control of controls) {
        if (control.dataset.zone === place) control.setAttribute('aria-current', 'location');
        else control.removeAttribute('aria-current');
      }
      zoneSeen = place;
    }
  }
  update(17, 14.83, 0, 'atrium');
  const rexMarker=host.querySelector('.sm-rex')!;
  const checkbox=host.querySelector<HTMLInputElement>('[data-show-rex]')!;
  function rex(x:number,z:number,visible:boolean){
    rexMarker.setAttribute('visibility',visible?'visible':'hidden');
    if(visible)rexMarker.setAttribute('transform','translate('+x.toFixed(2)+' '+z.toFixed(2)+')');
  }
  function setupRex(available:boolean,active:boolean){
    checkbox.parentElement!.hidden=!available;
    checkbox.checked=active;
    if(!available)rex(0,0,false);
  }
  return { update,rex,setupRex };
}
