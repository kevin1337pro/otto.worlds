import * as THREE from 'three';
import { bakeParts, curve, finish, mesh, oval, painted, rod, round, softBox, v } from './product-geometry';

type Material = THREE.Material;
type Section = [height: number, width: number, depth: number, x?: number, z?: number];

// Horizontal superellipse sections let the enamel shells round off toward their shoulders.
function shell(g: THREE.Group, sections: Section[], exponent: number, material: Material) {
  const count = 48;
  const vertices: number[] = [];
  const indices: number[] = [];
  const signedPower = (x: number) => Math.sign(x) * Math.pow(Math.abs(x), 2 / exponent);
  sections.forEach(([height, width, depth, x = 0, z = 0], layer) => {
    for (let i = 0; i < count; i++) {
      const angle = 2 * Math.PI * i / count;
      vertices.push(x + width * signedPower(Math.cos(angle)) / 2, height, z + depth * signedPower(Math.sin(angle)) / 2);
      if (layer === sections.length - 1) continue;
      const a = layer * count + i, b = layer * count + (i + 1) % count;
      indices.push(a, a + count, b, b, a + count, b + count);
    }
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  // Match the standard geometries before batching the fixed parts by material.
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(vertices.length / 3 * 2), 2));
  mesh(g, geometry, material);
}

function turned(g: THREE.Group, x: number, z: number, profile: [number, number][], material: Material) {
  return mesh(g, new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), 48), material, x, 0, z);
}

function decal(g: THREE.Group, text: string, width: number, height: number, x: number, y: number, z: number, color: string) {
  if (typeof document === 'undefined') return;
  const map = painted(384, 96, c => {
    c.font = 'bold 70px Arial';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = color;
    c.fillText(text, 192, 49, 370);
  });
  const ink = new THREE.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: .36 });
  mesh(g, new THREE.PlaneGeometry(width, height), ink, x, y, z);
}

function artisan(g: THREE.Group, color='#dc812f') {
  const enamel = finish(color, .19, .27);
  const steel = finish('#d5d3ca', .22, .83);
  const chrome = finish('#c2c6c6', .13, .92);
  const black = finish('#252524', .43);
  const machine = new THREE.Group();
  g.add(machine);
  machine.rotation.y = Math.PI / 2;

  // Low cast foot and tapered neck, with the pivot just below the motor.
  shell(machine, [[0, 29, 17], [.5, 33, 20], [1.4, 33.6, 20.6], [3, 32, 19.5], [4, 29.6, 17.8], [4.1, .02, .02]], 3.2, enamel);
  shell(machine, [[2, 14, 14, 9.6], [4, 13.4, 13.5, 9.8], [6.8, 10.4, 11.6, 11], [11, 8.6, 10, 11.6], [19, 8.7, 9.6, 11.2], [25.7, 10, 11.4, 10.9]], 2.8, enamel);
  for (const z of [-5, 5]) {
    const pivot = round(machine, 1.1, 1.1, .35, chrome, 11.6, 22.4, z);
    pivot.rotation.x = Math.PI / 2;
  }
  // Motor housing tapers into the rounded nose above the beater shaft.
  shell(machine, [[23.2, .4, .4], [23.8, 25.5, 7.5, 1.3], [24.9, 29.5, 10.7, .8], [27.9, 33, 12.7], [30.5, 34, 13.3], [32.4, 33, 13.1], [34.5, 29.5, 11.1], [35.8, 22, 6.7], [36, .03, .03]], 3.1, enamel);
  shell(machine, [[28.7, 33.9, 13.25], [29.9, 34.2, 13.4]], 3.15, steel);
  const hub = round(machine, 3.3, 3.45, 1, chrome, -16.3, 30.4, 0);
  hub.rotation.z = Math.PI / 2;
  const cap = round(machine, 2.55, 2.55, .4, steel, -16.9, 30.4, 0);
  cap.rotation.z = Math.PI / 2;
  for (let i = 0; i < 5; i++) {
    softBox(machine, .25, 2, .45, .11, black, 14.3 - i * .65, 27, 5.85);
  }
  decal(machine, 'KitchenAid', 8, 1.4, -2, 29.34, 6.72, '#222522');
  softBox(machine, 6, .48, .42, .20, black, 6.8, 26.9, 6.14);
  rod(machine, v(5.4, 26.8, 6.2), v(3.9, 27.1, 7.8), .23, chrome);
  oval(machine, 3.85, 27.1, 7.9, .65, .49, .57, black);
  turned(machine, -6.5, 0, [[0, 4], [5.1, 4], [5.5, 4.5], [5.2, 5.2], [6, 5.7],
    [7.6, 7.2], [9, 10], [10.1, 14], [10.65, 18.3], [10.8, 19.2], [10.62, 19.53],
    [10.25, 19.47], [9.98, 18.4], [9.7, 14], [8.6, 10], [7, 7.4], [4, 5.8], [0, 5.65]], steel);
  curve(machine, [v(-8, 18, 10), v(-8.1, 18.2, 12.3), v(-7.8, 16.3, 13.1), v(-7.2, 12, 12.2), v(-6.5, 11, 9)], .63, chrome);
  round(machine, 3.6, 3.2, 1.15, chrome, -7, 23.8, 0);
  round(machine, .7, .7, 3.5, steel, -7, 21.7, 0);
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 6;
    const ring = [v(-7, 20.1, 0), v(-7 + 3.25 * Math.cos(a), 16.1, 3.25 * Math.sin(a)),
      v(-7, 13.6, 0), v(-7 - 3.25 * Math.cos(a), 16.1, -3.25 * Math.sin(a)), v(-7, 20.1, 0)];
    curve(machine, ring, .11, chrome);
  }
}

function dedica(g: THREE.Group) {
  const steel = finish('#b9bbbc', .30, .77), chrome = finish('#cbd0d1', .14, .88);
  const black = finish('#272827', .43), inset = finish('#414341', .51), smoke = finish('#667479', .32, .19);
  softBox(g, 14.8, 2.5, 31.7, 1.1, black, 0, 1.25, -.18);
  softBox(g, 14.6, 1.7, 31.2, .8, steel, 0, 2.1, -.3);
  softBox(g, 12.5, 20.8, 7.1, 1.75, smoke, 0, 13.1, -12);
  softBox(g, 13.1, 1.1, 7.5, .47, black, 0, 23.75, -12.1);
  shell(g, [[2, 14.3, 15, 0, -4.8], [6, 14.65, 15.7, 0, -4.5], [13, 14.6, 14.5, 0, -4.2],
    [20, 14.6, 16.4, 0, -3.8], [25.5, 14.9, 18, 0, -2.7]], 4, steel);
  shell(g, [[21.1, 13, 13, 0, 3], [21.4, 14.45, 18.2, 0, 2.2], [23.4, 14.9, 21.8, 0, 1.3],
    [28.8, 14.8, 22.8, 0, -.2], [30.2, 13.7, 21.4, 0, -.9], [30.45, .02, .02, 0, -.9]], 3.4, steel);
  softBox(g, 11.7, .3, 12.8, .14, chrome, 0, 30.35, -1.7);
  for (let x = -4; x <= 4; x += 2) softBox(g, .25, .16, 10.8, .07, inset, x, 30.47, -1.6);
  round(g, 3.62, 3.25, 1.8, chrome, 0, 21.4, 6.1);
  round(g, 3.18, 2.7, 1.65, black, 0, 20, 6.1);
  for (const x of [-.9, .9]) round(g, .28, .26, 1.5, chrome, x, 18.8, 6.1);
  rod(g, v(.7, 20, 7.3), v(2.4, 20, 11.15), .64, chrome);
  rod(g, v(2.4, 20, 11.15), v(5.2, 19.65, 16.95), 1.02, black);
  oval(g, 5.2, 19.65, 16.95, 1.02, 1.02, 1.02, black);
  for (const x of [-3.6, 0, 3.6]) {
    const control = round(g, 1.1, 1.1, .45, chrome, x, 28.1, 10.65);
    control.rotation.x = Math.PI / 2 - .24;
    const face = round(g, .82, .82, .25, inset, x, 28.15, 10.92);
    face.rotation.copy(control.rotation);
  }
  decal(g, 'De’Longhi', 5.3, 1.45, 0, 25, 12.18, '#242a31');
  const knob = round(g, 1.8, 1.8, .95, black, 7.12, 24.9, 2.2);
  knob.rotation.z = Math.PI / 2;
  curve(g, [v(6.5, 21.9, 4.8), v(8.1, 20.1, 6.6), v(8.3, 16.5, 7.1), v(7.5, 12.5, 8.1)], .37, chrome);
  rod(g, v(8.13, 17, 7.1), v(7.1, 11, 8.6), .65, black);
  rod(g, v(7.15, 11.2, 8.55), v(6.94, 10.05, 8.85), .40, chrome);
  softBox(g, 13.35, .39, 11.6, .18, chrome, 0, 3.1, 8.8);
  for (let x = -5; x <= 5; x += 2) {
    for (let z = 5; z <= 13; z += 2) round(g, .37, .37, .05, black, x, 3.31, z, 12);
  }
}

function kettle(g: THREE.Group) {
  const mint = finish('#a7c7ac', .22, .13), black = finish('#30312e', .52);
  const chrome = finish('#d0d1cd', .16, .83), inset = finish('#595a55', .40, .40);
  turned(g, -.8, 0, [[0, 0], [7.2, 0], [7.55, .3], [7.55, .8], [7.35, 1.15]], black);
  turned(g, -.8, 0, [[7.35, .8], [7.8, 1.05], [8.05, 1.8], [8.12, 2.7], [7.8, 3.3]], chrome);
  turned(g, -.8, 0, [[7.8, 3.18], [8.28, 4.4], [8.48, 7], [8.4, 11], [8.0, 16], [7.27, 20.4],
    [6.61, 22.4], [6.2, 23.25], [5.75, 23.55]], mint);
  turned(g, -.8, 0, [[5.78, 23.4], [5.92, 23.55], [5.87, 23.82], [5.51, 24.04]], chrome);
  turned(g, -.8, 0, [[5.49, 23.76], [5.43, 24.02], [4.2, 24.38], [2, 24.63], [0, 24.7]], mint);
  round(g, 1.25, 1.28, .16, chrome, -.8, 24.69, 0);
  // A cutaway lip forms a genuinely open stainless spout.
  const spout = new THREE.Shape();
  spout.moveTo(-2.2, 0);
  spout.quadraticCurveTo(-3.45, .8, -3.0, 2.5);
  spout.lineTo(0, 5.8); spout.lineTo(3.0, 2.5);
  spout.quadraticCurveTo(3.45, .8, 2.2, 0);
  spout.quadraticCurveTo(0, 1.3, -2.2, 0);
  const lip = mesh(g, new THREE.ExtrudeGeometry(spout, { depth: .18, bevelEnabled: false }), chrome, -7.0, 19.2, 0);
  lip.rotation.order = 'YXZ';
  lip.rotation.y = -Math.PI / 2; lip.rotation.x = .84;
  curve(g, [v(5.35, 22.4, 0), v(8.1, 22.1, 0), v(10.4, 20.6, 0), v(10.6, 16.1, 0),
    v(9.7, 9.4, 0), v(8.74, 6.4, 0), v(7.1, 5.8, 0)], 1.03, chrome);
  curve(g, [v(9.17, 20.8, 0), v(9.5, 18.8, 0), v(9.30, 15.4, 0), v(8.55, 10.45, 0)], .54, inset);
  rod(g, v(6.9, 2.2, .2), v(9.5, 2.1, .25), .31, chrome);
  oval(g, 9.6, 2.1, .25, .69, .36, .68, chrome);
  decal(g, 'S M E G', 7.0, 1.65, -.8, 15.2, 8.16, '#efeee8');
}

function roundedPath(path: THREE.Path, width: number, depth: number, r: number, centerZ = 0) {
  const x = width / 2, y = centerZ + depth / 2, b = centerZ - depth / 2;
  path.moveTo(-x + r, b); path.lineTo(x - r, b); path.quadraticCurveTo(x, b, x, b + r);
  path.lineTo(x, y - r); path.quadraticCurveTo(x, y, x - r, y); path.lineTo(-x + r, y);
  path.quadraticCurveTo(-x, y, -x, y - r); path.lineTo(-x, b + r); path.quadraticCurveTo(-x, b, -x + r, b);
}

function toaster(g: THREE.Group) {
  const cream = finish('#efdfbf', .24, .14), chrome = finish('#d1d1cb', .18, .8);
  const black = finish('#2f302f', .68), brushed = finish('#969795', .42, .63), dial = finish('#c3c0b9', .33, .54);
  shell(g, [[0, 34.1, 16.9], [.6, 35.6, 17.5], [1.1, 36.2, 18.3]], 4.4, black);
  shell(g, [[.8, 35.8, 17.8], [1.35, 37, 19.1], [2.4, 37.6, 19.6], [3.1, 37.8, 19.8]], 4.3, chrome);
  shell(g, [[2.9, 37.7, 19.7], [4.4, 38.2, 20.4], [9.3, 38.35, 20.8], [13.8, 37.8, 20.55],
    [17, 36.6, 19.9], [19.9, 34.6, 18.45], [20.8, 33.6, 17.5]], 4.1, cream);
  const plate = new THREE.Shape();
  roundedPath(plate, 33.65, 17.6, 4.0);
  for (const z of [-4.1, 4.1]) {
    const opening = new THREE.Path();
    roundedPath(opening, 28.5, 3.7, .6, z);
    plate.holes.push(opening);
    softBox(g, 28.5, .2, 3.8, .09, black, 0, 17.9, -z);
    for (const side of [-1, 1]) {
      softBox(g, 28.5, 2.8, .19, .09, brushed, 0, 19.28, -z + side * 1.77);
      for (let x = -12; x < 13; x += 3) rod(g, v(x, 18.25, -z + side * 1.22), v(x, 20.4, -z + side * 1.65), .065, chrome);
    }
  }
  const top = mesh(g, new THREE.ExtrudeGeometry(plate, { depth: .49, bevelEnabled: true, bevelSize: .09, bevelThickness: .1, bevelSegments: 2 }), chrome, 0, 20.83, 0);
  top.rotation.x = -Math.PI / 2;
  softBox(g, .15, 8, .72, .07, black, 18.78, 12.3, 0);
  rod(g, v(18.35, 15.4, 0), v(20.3, 15.4, 0), .26, chrome);
  oval(g, 20.24, 15.4, 0, .88, .91, .88, chrome);
  for (const [radius, x, mat] of [[2.35, 19.1, chrome], [1.87, 19.49, black], [1.49, 19.64, dial]] as const) {
    const knob = round(g, radius, radius, .54, mat, x, 6.72, 0, 36);
    knob.rotation.z = -Math.PI / 2;
  }
  for (const z of [-3.74, 3.74]) {
    const button = round(g, .70, .70, .48, chrome, 18.85, 6.72, z);
    button.rotation.z = Math.PI / 2;
  }
  decal(g, 'S M E G', 9.7, 2.2, 0, 12.3, 10.4, '#a7a5a0');
}

const builders: Record<string, (g: THREE.Group) => void> = {
  'kitchen-artisan-red':g=>artisan(g,'#b00318'), 'kitchen-artisan': artisan, 'kitchen-dedica': dedica, 'kitchen-kettle': kettle, 'kitchen-toaster': toaster,
};

export function createKitchenProduct(id: string): THREE.Group {
  const build = Object.hasOwn(builders, id) && builders[id];
  if (!build) throw new RangeError('Unbekanntes Küchengerät: ' + id);
  const group = new THREE.Group();
  group.name = id;
  group.userData.productId = id;
  // Model dimensions are laid out in centimetres; showroom coordinates use metres.
  const centimeters = new THREE.Group();
  centimeters.scale.setScalar(.01);
  group.add(centimeters);
  build(centimeters);
  bakeParts(group);
  return group;
}
