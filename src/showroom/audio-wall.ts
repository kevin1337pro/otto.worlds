import * as THREE from 'three';
import type { Materials } from './materials';
import { bakeParts, finish, mesh, painted, softBox } from './product-geometry';

// The screen artwork is shared by all three panels, just like synchronized display units.
function screenArtwork() {
  const width = 512, height = 288;
  const map = painted(width, height, c => {
    const pixels = c.createImageData(width, height);
    for (let row = 0; row < height; row++) {
      for (let column = 0; column < width; column++) {
        const x = column / width, y = row / height;
        const middle = .31 + .34 * Math.sin(x * 2.98 - .63) + .086 * Math.sin(2 * Math.PI * x - 1.45);
        const thickness = .029 + .106 * Math.sin(Math.PI * x) ** 2;
        const fall = (y - middle) / thickness;
        const fold = Math.exp(-1.7 * Math.abs(fall + .15) ** 1.5);
        const edge = Math.exp(-((fall + .65) ** 2) * 31);
        const tail = Math.exp(-((fall - .85) ** 2) * 1.7);
        const gleam = .48 + .48 * Math.sin(Math.PI * x + .24) ** 2;
        const halo = Math.exp(-((y - middle) ** 2) / .064) * (.5 + .5 * Math.sin(x * 4 + .5) ** 2);
        const shade = .47 + .53 * Math.sin(x * 4.7 - .09) ** 2;
        const i = (row * width + column) * 4;
        pixels.data[i] = 12 + 29 * halo + (165 * fold + 39 * edge + 33 * tail) * gleam;
        pixels.data[i + 1] = 5 + 2 * halo + (17 * fold + 43 * edge) * shade;
        pixels.data[i + 2] = 10 + 3 * halo + (33 * fold + 38 * edge + 7 * tail) * gleam;
        pixels.data[i + 3] = 255;
      }
    }
    c.putImageData(pixels, 0, 0);
  });
  return new THREE.MeshBasicMaterial({ map, toneMapped: false });
}

// Continuous beveled flutes keep real parallax at an oblique viewing angle. The baked
// amber wash under the fascia gives the walnut a warm falloff without runtime lights.
function flutedWalnut() {
  const map = painted(256, 384, c => {
    const img = c.createImageData(256, 384);
    for (let y = 0; y < 384; y++) {
      const wash = Math.exp(-y / 55) * .68 + Math.exp(-(((y - 305) / 18) ** 2)) * .09;
      for (let x = 0; x < 256; x++) {
        const pore = Math.sin(x * 1.9 + .55 * Math.sin(x * .093 + y * .025));
        const grain = pore * 7 + Math.sin(x * .44 + Math.sin(y * .013) * .75) * 8;
        const i = (y * 256 + x) * 4;
        img.data[i] = 115 + grain + 100 * wash;
        img.data[i + 1] = 75 + grain * .69 + 80 * wash;
        img.data[i + 2] = 49 + grain * .38 + 45 * wash;
        img.data[i + 3] = 255;
      }
    }
    c.putImageData(img, 0, 0);
  });
  return new THREE.MeshStandardMaterial({ map, color: '#ffffff', roughness: .54, metalness: .035 });
}

function panel(width: number, height: number, ribs: number) {
  const positions: number[] = [], uvs: number[] = [], indices: number[] = [];
  const profile = [[0, 0], [.16, 0], [.30, .024], [.41, .029], [.83, .029], [.95, 0], [1, 0]];
  for (let rib = 0; rib < ribs; rib++) {
    for (let i = 1; i < profile.length; i++) {
      const [u0, d0] = profile[i - 1], [u1, d1] = profile[i];
      const a = (rib + u0) / ribs, b = (rib + u1) / ribs, n = positions.length / 3;
      const left = (a - .5) * width, right = (b - .5) * width;
      positions.push(left, 0, d0, right, 0, d1, right, height, d1, left, height, d0);
      uvs.push(a, 0, b, 0, b, 1, a, 1);
      indices.push(n, n + 1, n + 2, n, n + 2, n + 3);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices); geometry.computeVertexNormals();
  return geometry;
}

export function addAudioWall(group: THREE.Group, m: Materials): void {
  const wall = new THREE.Group();
  wall.name = 'Bronzegefasste Medienwand';
  const bronze = finish('#4a382c', .34, .58);
  const champagne = finish('#aa815b', .36, .51);
  const shadow = finish('#24201f', .63, .18);
  const graphite = finish('#272728', .42, .38);
  const walnut = flutedWalnut(), screen = screenArtwork();
  const warm = new THREE.MeshBasicMaterial({ color: '#ffd595', toneMapped: false });
  const box = (x: number, y: number, z: number, w: number, h: number, d: number, mat: THREE.Material) =>
    mesh(wall, new THREE.BoxGeometry(w, h, d), mat, x, y, z);

  box(0, 2.05, .047, 3.70, 4.10, .094, shadow);
  box(0, 3.91, .259, 3.70, .38, .518, bronze);
  box(0, 3.735, .274, 3.48, .028, .46, shadow);
  box(0, 3.719, .222, 3.45, .012, .018, warm);
  box(0, 3.721, .440, 2.74, .013, .013, warm);
  for (const x of [-1.76, 1.76]) {
    box(x, 2.05, .256, .18, 4.10, .512, bronze);
    box(x - Math.sign(x) * .077, 2.005, .511, .012, 3.98, .011, champagne);
  }
  for (const x of [-.835, .835]) mesh(wall, panel(1.65, 2.66, 32), walnut, x, 1.045, .115);
  box(0, 2.37, .13, .015, 2.66, .032, bronze);

  box(0, .477, .228, 3.37, .87, .455, bronze);
  for (const x of [-1.105, 0, 1.105]) {
    box(x, .468, .456, 1.092, .742, .018, shadow);
    box(x, .795, .469, .13, .012, .014, bronze);
  }
  box(0, .042, .209, 3.38, .084, .418, shadow);
  box(0, .962, .322, 3.39, .105, .476, bronze);
  box(0, 1.018, .322, 3.39, .012, .476, champagne);
  box(0, .911, .521, 3.31, .012, .016, warm);

  function display(x: number, y: number, width: number) {
    const h = width * 9 / 16;
    box(x, y, .178, width * .38, h * .37, .076, shadow);
    softBox(wall, width, h, .046, .008, graphite, x, y, .233);
    mesh(wall, new THREE.PlaneGeometry(width - .026, h - .026), screen, x, y, .257);
  }
  display(-.36, 2.64, 2.04);
  for (const x of [-.99, .28]) {
    display(x, 1.449, 1.13);
    box(x, 1.085, .229, .052, .110, .050, graphite);
    box(x, 1.037, .252, .38, .020, .16, graphite);
  }

  function speaker(x: number, shelf: number, scale: number) {
    const y = shelf + .17 * scale, z = .301, front = z + .099 * scale;
    softBox(wall, .225 * scale, .34 * scale, .198 * scale, .013 * scale, graphite, x, y, z);
    for (const [dy, radius] of [[-.038, .074], [.081, .029]]) {
      const cy = y + dy * scale, r = radius * scale;
      mesh(wall, new THREE.TorusGeometry(r, .006 * scale, 6, 24), m.metal, x, cy, front + .001);
      const driver = mesh(wall, new THREE.ConeGeometry(r * .93, .018 * scale, 24, 1, true), shadow, x, cy, front + .002);
      driver.rotation.x = Math.PI / 2;
      mesh(wall, new THREE.SphereGeometry(r * .33, 12, 8), graphite, x, cy, front + .008).scale.z = .37;
    }
  }
  for (const y of [1.01, 1.73, 2.45]) {
    box(1.29, y, .251, .72, .033, .264, bronze);
    box(1.29, y - .018, .368, .68, .009, .013, warm);
  }
  speaker(1.27, 1.028, 1.0); speaker(1.26, 1.748, .80); speaker(1.30, 2.468, .68);

  bakeParts(wall);
  for (const piece of wall.children) {
    if (piece instanceof THREE.Mesh && (piece.material === screen || piece.material === warm)) piece.castShadow = false;
  }
  // Local +X follows the wall towards the atrium and local +Z faces the shopper.
  wall.position.set(13.17, 0, 9.94); wall.rotation.y = Math.PI / 2;
  group.add(wall);
}
