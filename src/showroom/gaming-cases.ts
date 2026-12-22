import * as THREE from 'three';
import { bakeParts, finish, mesh, painted, softBox } from './product-geometry';

const editions = {
  'cod-bo6': { title: 'Black Ops 6', accent: '#ff964d', background: '#17201d', lines: 'Schrägstriche auf topografischem Relief' },
  'cod-mw3': { title: 'Modern Warfare III', accent: '#ff9589', background: '#21191d', lines: 'Stadtsilhouette in Karminrot' },
  'cod-mw2': { title: 'Modern Warfare II', accent: '#b7d98f', background: '#152820', lines: 'Höhenlinien im grünen Bergmassiv' },
} as const;
type GameId = keyof typeof editions;

function backPrint(id: GameId) {
  const { title, accent, background, lines } = editions[id];
  return painted(512, 648, c => {
    c.fillStyle = background;
    c.fillRect(0, 0, 512, 648);
    c.fillStyle = '#edece2';
    c.font = 'bold 19px sans-serif';
    c.fillText('PS5', 33, 54);
    c.strokeStyle = accent;
    c.beginPath(); c.moveTo(98, 47); c.lineTo(479, 47); c.stroke();
    c.save();
    c.beginPath(); c.rect(33, 82, 446, 289); c.clip();
    const wash = c.createLinearGradient(0, 82, 490, 371);
    wash.addColorStop(0, background); wash.addColorStop(1, accent);
    c.fillStyle = wash; c.fillRect(33, 82, 446, 289);
    c.strokeStyle = background;
    for (let row = -12; row < 38; row++) {
      c.beginPath();
      for (let x = 26; x < 495; x += 3) {
        let y = 82 + row * 11;
        if (id === 'cod-bo6') y += 33 * Math.sin(x / 86 + row * .07) - x * .25;
        else if (id === 'cod-mw2') y -= 92 * Math.exp(-Math.abs(x - 287) / 64) + 35 * Math.exp(-Math.abs(x - 97) / 35);
        else y -= Math.floor(x / 54) * 5 + (Math.floor(x / 27) % 3) * 9;
        if (x === 26) c.moveTo(x, y); else c.lineTo(x, y);
      }
      c.lineWidth = row % 5 === 0 ? 2 : 1;
      c.stroke();
    }
    c.restore();
    c.fillStyle = '#f2eee4';
    c.font = 'bold 46px Georgia, serif'; c.fillText('Call of Duty', 32, 437);
    c.fillStyle = accent;
    c.font = 'bold 36px sans-serif'; c.fillText(title, 33, 483, 444);
    c.fillStyle = '#c9ccc4';
    c.font = '17px sans-serif'; c.fillText(lines, 34, 527);
    c.strokeStyle = accent;
    c.beginPath(); c.moveTo(33, 566); c.lineTo(479, 566); c.stroke();
    c.fillStyle = '#e3e3da'; c.font = 'bold 18px sans-serif'; c.fillText('PlayStation 5', 34, 607);
    c.strokeStyle = '#d1d1c7'; c.lineWidth = 2;
    for (const radius of [18, 5]) {
      c.beginPath(); c.arc(458, 598, radius, 0, Math.PI * 2); c.stroke();
    }
  });
}

function spinePrint(id: GameId) {
  const { title, accent, background } = editions[id];
  return painted(64, 768, c => {
    c.fillStyle = background; c.fillRect(0, 0, 64, 768);
    c.fillStyle = accent; c.fillRect(0, 0, 7, 768);
    c.fillStyle = '#ebebdf'; c.font = 'bold 18px sans-serif'; c.fillText('PS5', 13, 30);
    c.translate(25, 61); c.rotate(Math.PI / 2);
    c.font = 'bold 31px Georgia, serif'; c.fillText('CALL OF DUTY', 0, 0);
    c.fillStyle = accent; c.font = 'bold 28px sans-serif'; c.fillText(title.toUpperCase(), 266, 0);
  });
}

function sleeve(map?: THREE.Texture) {
  return new THREE.MeshPhysicalMaterial({
    color: '#ffffff', map: map ?? null, roughness: .48, metalness: 0,
    clearcoat: .64, clearcoatRoughness: .25,
  });
}

/** A PS5 keeper case, standing upright with the printed front facing +Z. */
export function gamingCase(id: string, ready?: () => void): THREE.Group {
  if (!Object.hasOwn(editions, id)) throw new Error('Unbekannte Spielehülle: ' + id);
  const titleId = id as GameId;
  const group = new THREE.Group();
  group.name = 'Call of Duty · ' + editions[titleId].title;
  group.userData.productId = id;
  const plastic = new THREE.MeshPhysicalMaterial({
    color: '#16519c', metalness: .07, roughness: .29, clearcoat: .65, clearcoatRoughness: .21,
  });
  const seam = finish('#112b4d', .49);
  const latch = finish('#3b78bb', .32);
  const body = new THREE.Group();
  softBox(body, .1356, .1714, .009, .00165, seam, 0, .086, 0);
  for (const z of [-.00520, .00520]) {
    softBox(body, .136, .172, .00548, .00185, plastic, 0, .086, z);
    for (const y of [.022, .15]) softBox(body, .0012, .0105, .0011, .0003, latch, .0672, y, z * .51);
  }
  // The blue hinge bridges both leaves. A thumb recess shows the darker seam opposite.
  softBox(body, .0035, .169, .0127, .0012, plastic, -.0661, .086, 0);
  softBox(body, .00028, .023, .0046, .00012, seam, .06777, .086, 0);
  for (const y of [.0775, .08175, .086, .09025, .0945]) {
    softBox(body, .0003, .0006, .0028, .0001, latch, .06782, y, 0);
  }
  bakeParts(body);
  group.add(body);

  const graphics = typeof document !== 'undefined';
  const face = sleeve();
  const cover = mesh(group, new THREE.PlaneGeometry(.1312, .166), face, .0003, .085, .008);
  cover.name = 'Titelillustration';
  const back = mesh(group, new THREE.PlaneGeometry(.1312, .166), sleeve(graphics ? backPrint(titleId) : undefined), .0003, .085, -.008);
  back.rotation.y = Math.PI;
  const spine = mesh(group, new THREE.PlaneGeometry(.0103, .165), sleeve(graphics ? spinePrint(titleId) : undefined), -.068, .085, 0);
  spine.rotation.y = -Math.PI / 2;

  // Separate material and texture ownership lets the inspection viewer dispose its
  // copy independently of the displayed copies. SVG bytes use the browser cache.
  group.userData.ready = graphics ? new Promise<void>(resolve => {
    new THREE.TextureLoader().load('/catalog/' + id + '.svg', texture => {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = 4;
      face.map = texture; face.needsUpdate = true;
      resolve(); ready?.();
    }, undefined, () => {
      face.map = backPrint(titleId); face.needsUpdate = true;
      resolve(); ready?.();
    });
  }) : Promise.resolve();
  return group;
}
