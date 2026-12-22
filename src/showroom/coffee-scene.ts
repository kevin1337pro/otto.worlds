import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { coffeeMachines, coffeeMachinePositions } from '../data/coffee-machines';
import { coffeeMachineModel } from './coffee-machine-models';
import { buildAccessory, isAccessory } from './accessory-models';
import { contactFloor, counterOlive, honedStone } from './department-finishes';
import { bakeParts } from './product-geometry';
import { shopLabel } from './shop-label';
import type { CoffeeId } from '../data/coffee';
import type { Materials } from './materials';
import type { RoomScene } from './scene';

type Form = ReadonlyArray<readonly [radius: number, height: number]>;
type Point = readonly [number, number, number];

const surface = (color: string, options: THREE.MeshStandardMaterialParameters = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness: .76, ...options });

function sculpt(group: THREE.Group) {
  let cube: THREE.BoxGeometry | undefined;

  function mesh(geometry: THREE.BufferGeometry, material: THREE.Material, x = 0, y = 0, z = 0, parent: THREE.Object3D = group) {
    const item = new THREE.Mesh(geometry, material);
    item.position.set(x, y, z);
    item.castShadow = !material.transparent;
    item.receiveShadow = true;
    parent.add(item);
    return item;
  }
  function box(w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = group) {
    const item = mesh(cube ??= new THREE.BoxGeometry(1, 1, 1), mat, x, y, z, parent);
    item.scale.set(w, h, d);
    return item;
  }
  function padded(w: number, h: number, d: number, radius: number, mat: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = group) {
    return mesh(new RoundedBoxGeometry(w, h, d, 3, radius), mat, x, y, z, parent);
  }
  function spun(parent: THREE.Object3D, profile: Form, mat: THREE.Material, x = 0, y = 0, z = 0, segments = 36) {
    return mesh(new THREE.LatheGeometry(profile.map(([r, h]) => new THREE.Vector2(r, h)), segments), mat, x, y, z, parent);
  }
  function line(parent: THREE.Object3D, pts: Point[], radius: number, mat: THREE.Material, taperedTip = false) {
    const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
    const segments = 24, sides = 8;
    const tube = new THREE.TubeGeometry(curve, segments, radius, sides, false);
    if (taperedTip) {
      const pos = tube.attributes.position;
      const v = new THREE.Vector3();
      for (let j = 0; j <= segments; j++) {
        const center = curve.getPointAt(j / segments);
        for (let k = 0; k <= sides; k++) {
          const idx = j * (sides + 1) + k;
          v.fromBufferAttribute(pos, idx).sub(center).multiplyScalar(1 - .57 * j / segments).add(center);
          pos.setXYZ(idx, v.x, v.y, v.z);
        }
      }
      tube.computeVertexNormals();
    }
    return mesh(tube, mat, 0, 0, 0, parent);
  }
  return { mesh, box, padded, spun, line };
}

export function buildCoffeeRoom(m: Materials, moka: THREE.Group): RoomScene {
  const group = new THREE.Group();
  group.name = 'OTTO World · Kaffeebar';
  const anchors: RoomScene['anchors'] = [];
  const collisions: RoomScene['collisions'] = [];
  const marble = honedStone();
  const teal = surface('#25473d');
  const clay = surface('#b96241');
  const copper = surface('#9c6137', { metalness: .34, roughness: .4 });
  const enamel = surface('#ded7b9', { roughness: .25 });
  const stoneware = surface('#c68957', { roughness: .48 });
  const coffee = surface('#351f17', { roughness: .22 });
  const soles = surface('#30251d');
  const glow = new THREE.MeshBasicMaterial({ color: '#ffdfa8', toneMapped: false });
  const { mesh, box, padded, spun, line } = sculpt(group);

  function texture(w: number, h: number, paint: (c: CanvasRenderingContext2D) => void) {
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    const c = canvas.getContext('2d');
    if (!c) throw new Error('Für die Atelier-Oberflächen wird Canvas benötigt.');
    paint(c);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  }
  function obstacle(x: number, z: number, w: number, d: number) {
    collisions.push(new THREE.Box2(new THREE.Vector2(x - w / 2 - .15, z - d / 2 - .15), new THREE.Vector2(x + w / 2 + .15, z + d / 2 + .15)));
  }
  function place(id: CoffeeId | 'aeropress' | 'v60-dripper' | 'encore-esp', label: string, x: number, y: number, z: number, scale: number, markerHeight: number) {
    const item = id === 'moka-express' ? moka : isAccessory(id) ? buildAccessory(id) : buildCoffeeProduct(id, m);
    item.position.set(x, y, z); item.scale.setScalar(scale);
    item.name = label; group.add(item);
    anchors.push({ id, label, object: item, position: new THREE.Vector3(x, y + markerHeight * scale, z) });
  }

  // A continuous terrazzo floor keeps the aisle and its contact shadows legible.
  let seed = 331;
  const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const terrazzo = texture(512, 512, c => {
    c.fillStyle = '#c8b493'; c.fillRect(0, 0, 512, 512);
    const chips = ['#a89176', '#d9c8ad', '#bda688', '#d3bda0', '#e5d7c2', '#af9782'];
    for (let i = 0; i < 12500; i++) {
      const x = rand() * 512, y = rand() * 512, s = .4 + rand() ** 2 * 3.6;
      c.fillStyle = chips[i % chips.length];
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + s, y + s * .13); c.lineTo(x + s * .8, y + s * .64); c.lineTo(x, y + s * .88); c.fill();
    }
    c.strokeStyle = '#9d8c74'; c.lineWidth = 1.4; c.strokeRect(0, 0, 512, 512);
  });
  terrazzo.wrapS = terrazzo.wrapT = THREE.RepeatWrapping; terrazzo.repeat.set(7, 6);
  box(10, .15, 8.6, soles, 0, -.085, 0);
  const floor = mesh(new THREE.PlaneGeometry(10, 8.6), surface('#fff7e8', { map: terrazzo }), 0, -.007, 0);
  floor.rotation.x = -Math.PI / 2;

  // The arch cuts through the wall. Its clay lining sits behind its deep reveal.
  const radius = 1.76, spring = 2.08, sill = .9;
  const elevation = new THREE.Shape();
  elevation.moveTo(-5, 0); elevation.lineTo(5, 0); elevation.lineTo(5, 4.12); elevation.lineTo(-5, 4.12); elevation.closePath();
  const opening = new THREE.Path();
  opening.moveTo(-radius, sill); opening.lineTo(-radius, spring);
  opening.absarc(0, spring, radius, Math.PI, 0, true); opening.lineTo(radius, sill); opening.closePath();
  elevation.holes.push(opening);
  mesh(new THREE.ExtrudeGeometry(elevation, { depth: .32, bevelEnabled: false, curveSegments: 48 }), teal, 0, 0, -4.25);
  box(3.63, 3.18, .055, clay, 0, 2.39, -4.26);
  const archLine: Point[] = [[-radius, sill, -3.916], [-radius, spring, -3.916]];
  for (let i = 1; i <= 26; i++) {
    const a = Math.PI - Math.PI * i / 26;
    archLine.push([radius * Math.cos(a), spring + radius * Math.sin(a), -3.916]);
  }
  archLine.push([radius, sill, -3.916]);
  line(group, archLine, .018, copper);

  // Glazed bottle-green tiles on each side of the alcove.
  const tileMap = texture(512, 256, c => {
    c.fillStyle = '#c3b295'; c.fillRect(0, 0, 512, 256);
    const glazes = ['#28574a', '#306153', '#245449', '#315e50', '#3b6757', '#28594d'];
    for (let j = 0; j < 2; j++) for (let i = 0; i < 8; i++) {
      const x = i * 64, y = j * 128;
      c.fillStyle = glazes[Math.floor(rand() * glazes.length)]; c.fillRect(x + 1, y + 1, 62, 126);
      c.fillStyle = '#ffffff14'; c.fillRect(x + 3, y + 2, 2, 122); c.fillRect(x + 3, y + 2, 56, 2);
      c.fillStyle = '#03150a25'; c.fillRect(x + 60, y + 2, 2, 125);
    }
  });
  tileMap.wrapS = tileMap.wrapT = THREE.RepeatWrapping; tileMap.repeat.set(2, 1.5);
  const tileMat = surface('#e6eee5', { map: tileMap, roughness: .32 });
  for (const side of [-1, 1]) {
    mesh(new THREE.PlaneGeometry(3.21, 1.16), tileMat, side * 3.38, 1.62, -3.918);
    box(3.2, .025, .045, copper, side * 3.38, 2.22, -3.91);
  }
  for (const y of [1.6, 2.25]) {
    box(3.2, .08, .35, m.walnut, 0, y, -4.075);
    box(3.02, .018, .02, glow, 0, y - .047, -3.94);
  }
  function vessel(x: number, y: number, z: number, mat: THREE.Material, w: number, h: number) {
    const vase = spun(group, [[0, 0], [.48, 0], [.57, .08], [.63, .38], [.5, .76], [.29, .85], [.27, .96], [.29, 1], [.23, 1], [.23, .93]], mat, x, y, z, 24);
    vase.scale.set(w, h, w);
  }
  for (const [idx, x] of [-1.35, -1.04, -.76, .35, .63, 1.04, 1.36].entries()) {
    vessel(x, 1.64, -4.04, idx % 2 ? enamel : m.darkWood, .14 + .035 * (idx % 3), .14 + .07 * (idx % 4));
  }
  for (const [idx, x] of [-1.15, -.8, -.53, .52, .85, 1.18].entries()) {
    vessel(x, 2.29, -4.065, idx % 3 ? enamel : stoneware, .18 + .04 * (idx % 2), .24 + .07 * (idx % 3));
  }
  const lettering = texture(1024, 270, c => {
    c.fillStyle = '#f7e2c5'; c.textAlign = 'center';
    c.font = 'italic 96px Georgia, serif'; c.fillText('Kaffeebar', 512, 128);
    c.font = 'bold 33px sans-serif'; c.fillText('O T T O   W O R L D', 512, 206);
  });
  const sign = mesh(new THREE.PlaneGeometry(2.32, .61), new THREE.MeshBasicMaterial({ map: lettering, transparent: true, depthWrite: false }), 0, 3.02, -4.217);
  sign.castShadow = false;

  // Tall, divided workshop glazing. One painted exterior gives all panes a shared skyline.
  const view = texture(960, 520, c => {
    const sky = c.createLinearGradient(0, 0, 0, 520); sky.addColorStop(0, '#c9d8cc'); sky.addColorStop(.68, '#e9dfc4'); sky.addColorStop(1, '#d9cead');
    c.fillStyle = sky; c.fillRect(0, 0, 960, 520);
    for (let i = 0; i < 32; i++) {
      const x = i * 32 + rand() * 16, y = 255 + rand() * 85;
      c.fillStyle = ['#99a58a', '#abb59e', '#b0b69c'][i % 3];
      c.beginPath(); c.arc(x, y + 65, 40 + rand() * 68, 0, 2 * Math.PI); c.fill();
    }
    c.fillStyle = '#b7b490'; c.fillRect(0, 370, 960, 150);
    // Foliage and dark branches in the courtyard break up the distant canopy.
    for (let i=0;i<17;i++) {
      const x=i*62+rand()*39, y=227+rand()*101, crown=37+rand()*39;
      c.strokeStyle='rgba(87,84,66,.57)';c.lineWidth=2+rand()*2;
      c.beginPath();c.moveTo(x,400);c.quadraticCurveTo(x+8,331,x-4,y);c.stroke();
      for(let j=0;j<390;j++) {
        const a=rand()*Math.PI*2, r=Math.sqrt(rand())*crown, dx=Math.cos(a)*r, dy=Math.sin(a)*r;
        c.fillStyle=(dy+dx*.6<0 ? ['#a8b399','#c0c6a9','#a0ae90'] : ['#809278','#91a081','#758973'])[j%3];
        c.beginPath();c.ellipse(x+dx,y+dy*.9,2+rand()*3,1+rand()*1.8,a,0,Math.PI*2);c.fill();
      }
    }
    const veil=c.createLinearGradient(0,0,0,520);
    veil.addColorStop(0,'rgba(250,239,210,.17)');veil.addColorStop(1,'rgba(242,229,199,.06)');
    c.fillStyle=veil;c.fillRect(0,0,960,520);
  });
  const windowPane = mesh(new THREE.PlaneGeometry(7.75, 2.77), new THREE.MeshBasicMaterial({ map: view }), -4.97, 2.1, -.03);
  windowPane.rotation.y = Math.PI / 2; windowPane.castShadow = false;
  box(.18, .74, 8.62, m.plaster, -4.98, .36, 0);
  box(.18, .53, 8.62, m.plaster, -4.98, 3.855, 0);
  box(.27, .085, 7.85, m.stone, -4.89, .73, -.03);
  for (const z of [-4.09, 4.09]) box(.22, 3.6, .39, teal, -4.94, 1.8, z);
  for (const z of [-3.9, -2.61, -1.32, -.03, 1.26, 2.55, 3.84]) box(.075, 2.83, .055, teal, -4.914, 2.13, z);
  for (const y of [.76, 2.68, 3.52]) box(.085, .055, 7.81, teal, -4.91, y, -.03);

  // Inward-facing walls complete a 360° walk while naturally cutting away for an outside view.
  const rightWall = texture(1280, 640, c => {
    c.fillStyle = '#d8c8a9'; c.fillRect(0, 0, 1280, 640);
    c.fillStyle = '#3e5645'; c.fillRect(0, 416, 1280, 224);
    c.fillStyle = '#997651'; c.fillRect(0, 410, 1280, 6);
    for (let x = 8; x < 1280; x += 18) {
      c.fillStyle = '#2f493c'; c.fillRect(x, 418, 2, 222);
    }
    // Framed relief print of a coffee branch over the banquette.
    c.fillStyle = '#795435'; c.fillRect(488, 102, 222, 262);
    c.fillStyle = '#eee4cd'; c.fillRect(494, 108, 210, 250);
    c.save(); c.translate(598, 250); c.rotate(.38);
    c.strokeStyle = '#384d39'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(0, 85); c.bezierCurveTo(-8, 42, 10, -29, 0, -101); c.stroke();
    for (let i = 0; i < 7; i++) {
      const y = 55 - i * 21, side = i % 2 ? -1 : 1;
      c.fillStyle = i % 3 ? '#4d6247' : '#79805b';
      c.beginPath(); c.moveTo(0, y); c.bezierCurveTo(29 * side, y + 4, 42 * side, y - 10, 49 * side, y - 29);
      c.bezierCurveTo(22 * side, y - 27, 7 * side, y - 17, 0, y); c.fill();
      c.fillStyle = '#a65c44'; c.beginPath(); c.arc(-5 * side, y - 4, 5, 0, Math.PI * 2); c.fill();
    }
    c.restore();
  });
  const right = mesh(new THREE.PlaneGeometry(4.55, 4.12), surface('#eee7d9', {map: rightWall}), 5, 2.06, -2.025);
  right.rotation.y = -Math.PI / 2; right.castShadow = false;
  box(.09,4.12,1.05,teal,5,2.06,3.775);
  box(.09,.77,3,teal,5,3.735,1.75);
  box(1,.05,3,m.stone,5.5,-.025,1.75);
  box(.816,.08,3,teal,5.408,3.39,1.75);
  for(const z of [.21,3.29])box(.846,3.349,.081,m.walnut,5.39,1.6745,z);
  shopLabel(group,'Zur Galerie','OTTO World',4.93,3.7,1.75,1.75,-Math.PI/2);
  const ceiling = mesh(new THREE.PlaneGeometry(10, 8.6), m.plaster, 0, 4.12, 0);
  ceiling.rotation.x = Math.PI / 2; ceiling.castShadow = false;

  // Walnut back bar with inset doors, pulls, a stone worktop and a recessed toe kick.
  box(8.15, .12, .8, soles, -.08, .06, -3.52);
  padded(8.39, .9, .89, .035, m.walnut, -.08, .56, -3.54);
  for (let i = 0; i < 10; i++) {
    const x = -3.83 + .835 * i;
    box(.819, .78, .035, i % 4 ? m.walnut : m.darkWood, x, .56, -3.08);
    box(.14, .012, .026, copper, x, .85, -3.047);
  }
  padded(8.52, .085, 1.05, .035, marble, -.08, 1.0525, -3.52);
  obstacle(-.08, -3.52, 8.52, 1.05);

  // Central tasting island. A single corrugated extrusion forms its tambour base.
  const ix = -.29, iz = -.49;
  const baseShape = new THREE.Shape();
  const count = 640;
  for (let i = 0; i <= count; i++) {
    const a = i / count * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
    const nx = Math.sign(ca) * Math.abs(ca) ** .68, nz = Math.sign(sa) * Math.abs(sa) ** .68;
    const rib = .022 * (.5 + .5 * Math.cos(a * 80));
    const x = (1.39 + rib) * nx, z = (.47 + rib) * nz;
    if (i) baseShape.lineTo(x, z); else baseShape.moveTo(x, z);
  }
  baseShape.closePath();
  const tambour = mesh(new THREE.ExtrudeGeometry(baseShape, { depth: .82, bevelEnabled: false }), m.walnut, ix, .08, iz);
  tambour.rotation.x = -Math.PI / 2;
  padded(2.72, .11, .88, .045, soles, ix, .055, iz);
  padded(3.33, .14, 1.36, .065, marble, ix, .94, iz);
  obstacle(ix, iz, 3.33, 1.36);

  place('moka-express', 'Moka Express', -2.57, 1.095, -3.20, 1, .18);
  place('buono', 'V60 Buono', 2.09, 1.095, -3.41, 1.36, .31);
  place('chemex', 'CHEMEX Classic', -1.05, 1.01, -.45, 1.24, .35);
  place('chambord', 'Chambord', .54, 1.01, -.52, 1.22, .32);

  // A second tasting counter runs along the window; its labels face the walking aisle.
  const brewX=-4.44, brewZ=.32;
  padded(.71,.81,2.38,.025,m.walnut,brewX,.46,brewZ);
  padded(.81,.075,2.50,.028,marble,brewX,.9025,brewZ);
  for(const z of [-.70,.31,1.30]) box(.035,.72,.020,copper,-4.082,.46,z);
  obstacle(brewX,brewZ,.81,2.5);
  place('aeropress','AeroPress Original',brewX,.94,.98,1.66,.14);
  place('v60-dripper','Hario V60',brewX,.94,-.19,1.90,.084);
  place('encore-esp','Baratza Encore ESP',-1.82,1.095,-3.34,1.36,.27);
  shopLabel(group,'AeroPress Original','Filterbar',-4.080,.78,.98,.62,Math.PI/2,'aeropress');
  shopLabel(group,'Hario V60','Filterbar',-4.080,.78,-.19,.62,Math.PI/2,'v60-dripper');
  // Face the aisle, with one selectable model and one ticket per machine.
  const base=1.151;
  for(const product of coffeeMachines){
    const x=coffeeMachinePositions[product.id],z=-3.43;
    const machine=coffeeMachineModel(product.id);
    if(!machine)continue;
    padded(.51,.045,.58,.012,m.darkWood,x,1.1175,z);
    padded(.488,.011,.558,.004,copper,x,1.1455,z);
    machine.userData.productId=product.id;
    machine.name=product.maker+' '+product.name;
    const size=new THREE.Box3().setFromObject(machine);
    const center=size.getCenter(new THREE.Vector3());
    machine.position.set(x-center.x,base-size.min.y,z-center.z);
    group.add(machine);
    anchors.push({id:product.id,label:machine.name,object:machine,
      position:new THREE.Vector3(x,base+(size.max.y-size.min.y)*.65,z)});
    shopLabel(group,product.name,product.maker,x,.945,-3.044,.70,0,product.id);
  }
  const backTickets = [
    ['moka-express','Bialetti Moka Express',-2.57], ['encore-esp','Baratza Encore ESP',-1.82],
    ['buono','Hario V60 Buono',2.09],
  ] as const;
  for(const [id,name,x] of backTickets)shopLabel(group,name,'Brühstation',x,.945,-3.044,.63,0,id);
  shopLabel(group,'CHEMEX Classic','Verkostungsinsel',-1.05,.84,.026,.55,0,'chemex');
  shopLabel(group,'Bodum Chambord','Verkostungsinsel',.54,.84,.026,.55,0,'chambord');
  // Built-in banquette and a little round bistro table at the right of the aisle.
  const nookX = 4.12, nookZ = -1.39;
  padded(.94, .35, 2.63, .07, m.walnut, nookX, .19, nookZ);
  padded(.96, .21, 2.68, .095, m.olive, nookX - .02, .465, nookZ);
  padded(.22, .62, 2.72, .1, m.olive, nookX + .39, .72, nookZ);
  for (const z of [nookZ-.63, nookZ+.61]) {
    const cushion = padded(.23, .47, .53, .085, z > nookZ ? m.rust : m.linen, 4.29, .72, z);
    cushion.rotation.z = .2;
  }
  obstacle(nookX, nookZ, .99, 2.73);
  const tableX = 3.12, tableZ = nookZ;
  spun(group, [[.001, 0], [.3, 0], [.31, .029], [.087, .074], [.06, .09], [.054, .616], [.18, .64], [.001, .64]], teal, tableX, 0, tableZ);
  spun(group, [[.001, .632], [.488, .632], [.51, .646], [.51, .683], [.497, .694], [.001, .694]], m.wood, tableX, 0, tableZ);
  obstacle(tableX, tableZ, 1.01, 1.01);
  function cup(x: number, y: number, z: number) {
    spun(group, [[.001, .002], [.117, .002], [.14, .014], [.137, .021], [.001, .013]], enamel, x, y, z);
    spun(group, [[.001, .015], [.044, .015], [.059, .022], [.081, .101], [.078, .108], [.071, .106], [.064, .086]], enamel, x, y, z);
    spun(group, [[.001, .087], [.067, .087], [.068, .091], [.001, .091]], coffee, x, y, z);
    line(group, [[x + .073, y + .088, z], [x + .106, y + .089, z], [x + .114, y + .066, z], [x + .097, y + .044, z], [x + .059, y + .04, z]], .008, enamel);
  }
  cup(tableX - .12, .694, tableZ + .09); cup(.02, 1.01, -.73);
  vessel(tableX + .16, .694, tableZ - .095, stoneware, .14, .205);

  // Two shallow pendants frame the brewing stations without obscuring the pieces.
  for (const x of [-2.72, 2.5]) {
    const z = -2.83;
    box(.016, .92, .016, m.metal, x, 3.65, z);
    spun(group, [[.001, 0], [.263, 0], [.275, .016], [.252, .05], [.18, .103], [.098, .166], [.043, .189], [.021, .204], [.001, .204]], copper, x, 3.02, z);
    spun(group, [[.001, 0], [.258, 0], [.258, .006], [.001, .006]], glow, x, 3.019, z);
  }
  const joinery = new THREE.Group();
  const fittings = sculpt(joinery);
  // The brass reveal casts a narrow shadow above the bookmatched cabinet fronts.
  for(const x of [-3.34, 3.34]) {
    fittings.box(3.13,.052,.095,copper,x,3.54,-3.88);
    fittings.box(3.02,.010,.018,glow,x,3.51,-3.846);
    for(let i=0;i<13;i++) fittings.box(.020,1.05,.023,m.walnut,x-1.42+i*.235,2.88,-3.912);
  }
  fittings.box(8.27,.016,.018,glow,-.08,.998,-3.064);
  fittings.box(8.12,.022,.023,copper,-.08,.163,-3.054);
  // Roasted coffee is stored at the closed end of the bar in sealed tins.
  for(let i=0;i<3;i++) {
    const x=-3.72+i*.24, h=.25+(i%2)*.05;
    fittings.spun(joinery,[[0,0],[.083,0],[.092,.014],[.092,h-.024],[.085,h-.012],[.086,h],[0,h]],enamel,x,1.095,-3.54,24);
    fittings.spun(joinery,[[.089,h-.018],[.095,h-.015],[.095,h-.005],[.090,h]],copper,x,1.095,-3.54,24);
  }
  // Keep the product groups, individual clickable tickets and translucent panes
  // independent. All other opaque fixed fittings can share a draw per material.
  for(const part of [...group.children]) {
    if(part instanceof THREE.Mesh && part.castShadow && !part.userData.productId && !Array.isArray(part.material) && !part.material.transparent) joinery.add(part);
  }
  bakeParts(joinery);group.add(joinery);
  counterOlive(group,3.37,1.095,-3.56,1.02);
  contactFloor(group,[0,0,10,8.6],-.003,[[-.08,-3.52,8.18,.87],[ix,iz,2.75,.91],[brewX,brewZ,.70,2.38],[nookX,nookZ,.93,2.62],[tableX,tableZ,.39,.39]]);
  group.updateMatrixWorld(true);
  return { group, anchors, collisions };
}

/** One model in local tabletop coordinates, shared by the room and detail view. */
export function buildCoffeeProduct(id: Exclude<CoffeeId, 'moka-express'>, m: Materials): THREE.Group {
  const item = new THREE.Group();
  item.userData.productId = id;
  const { mesh, box, spun, line } = sculpt(item);
  switch (id) {
    case 'buono': {
      // Buono: ribbed steel body, vented lid, thermoplastic handle and tapering goose neck.
      const silver = surface('#b9c2c4', { metalness: .42, roughness: .26 });
      spun(item, [[.001, 0], [.133, 0], [.17, .023], [.174, .075], [.164, .092], [.166, .1], [.159, .112], [.16, .124], [.151, .14], [.151, .149], [.14, .168], [.143, .207], [.129, .25], [.12, .274], [.106, .28], [.001, .28]], silver);
      spun(item, [[.001, .276], [.12, .276], [.126, .285], [.113, .297], [.041, .315], [.001, .315]], silver);
      spun(item, [[.02, .311], [.031, .321], [.044, .327], [.047, .344], [.035, .357], [.001, .357]], m.black);
      line(item, [[-.125, .067, 0], [-.225, .117, 0], [-.268, .25, 0], [-.305, .325, 0], [-.365, .353, 0]], .032, silver, true);
      line(item, [[.12, .233, 0], [.191, .288, 0], [.263, .276, 0], [.271, .214, 0], [.229, .159, 0], [.168, .091, 0]], .023, m.black);
      break;
    }
    case 'chemex': {
      // Chemex: continuous open glass waist, wood collar and leather tie.
      const copper = surface('#9c6137', { metalness: .34, roughness: .4 });
      const glass = surface('#d4eeeb', { transparent: true, opacity: .32, roughness: .16, side: THREE.DoubleSide, depthWrite: false });
      const glint = surface('#daeeec', { roughness: .16 });
      const coffee = surface('#351f17', { roughness: .22 });
      const carafeForm: Form = [[.001, .006], [.108, .006], [.142, .031], [.155, .081], [.148, .157], [.111, .226], [.061, .3], [.057, .334], [.074, .368], [.157, .491], [.159, .501], [.153, .504], [.146, .49], [.068, .373]];
      spun(item, carafeForm, glass);
      spun(item, [[.001, .016], [.101, .016], [.136, .04], [.147, .088], [.14, .145], [.001, .145]], coffee);
      spun(item, [[.092, .255], [.099, .258], [.086, .291], [.08, .316], [.083, .342], [.093, .364], [.085, .366], [.064, .342]], m.wood);
      spun(item, [[.082, .303], [.085, .304], [.085, .311], [.082, .313]], coffee);
      line(item, [[.045, .309, .069], [.076, .302, .078], [.114, .281, .102], [.134, .258, .096]], .0048, copper);
      const bead = mesh(new THREE.SphereGeometry(.013, 12, 10), m.wood, .135, .257, .096, item); bead.scale.y = 1.4;
      spun(item, [[.153, .497], [.16, .498], [.16, .503], [.152, .505]], glint);
      line(item, [[-.109, .08, .111], [-.11, .13, .091], [-.091, .19, .079], [-.068, .228, .075]], .0025, glint);
      break;
    }
    case 'chambord': {
      // Chambord: round glass beaker, chrome cage, domed lid and projecting plunger.
      const silver = surface('#b9c2c4', { metalness: .42, roughness: .26 });
      const glass = surface('#d4eeeb', { transparent: true, opacity: .32, roughness: .16, side: THREE.DoubleSide, depthWrite: false });
      const coffee = surface('#351f17', { roughness: .22 });
      spun(item, [[.001, .021], [.092, .021], [.112, .039], [.112, .348], [.117, .352], [.116, .361], [.106, .362], [.105, .346]], glass);
      spun(item, [[.001, .033], [.098, .033], [.104, .046], [.104, .167], [.001, .167]], coffee);
      for (const [y, h] of [[.034, .027], [.253, .016], [.34, .014]]) {
        spun(item, [[.104, y], [.118, y], [.118, y + h], [.105, y + h]], silver);
      }
      for (let i = 0; i < 5; i++) {
        const a = .2 + i * Math.PI * 2 / 5;
        const band = box(.013, .32, .009, silver, Math.sin(a) * .116, .178, Math.cos(a) * .116, item); band.rotation.y = a;
        const foot = box(.033, .031, .024, silver, Math.sin(a) * .115, .015, Math.cos(a) * .115, item); foot.rotation.y = a;
      }
      spun(item, [[.001, .347], [.12, .347], [.125, .357], [.116, .369], [.096, .382], [.055, .402], [.022, .406], [.001, .406]], silver);
      spun(item, [[.009, .368], [.009, .462], [.001, .462]], silver);
      mesh(new THREE.SphereGeometry(.032, 20, 12), m.black, 0, .475, 0, item);
      line(item, [[.103, .3, 0], [.169, .309, 0], [.183, .276, 0], [.181, .169, 0], [.16, .129, 0], [.111, .131, 0]], .018, m.black);
      break;
    }
  }
  return item;
}
