import * as T from 'three';
import type { Materials } from './materials';

const up = new T.Vector3(0, 1, 0);
const vector = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
const tau = Math.PI * 2;

function random(seed: number) {
  return () => {
    seed = Math.imul(1664525, seed) + 1013904223 >>> 0;
    return seed / 4294967296;
  };
}

function noise(x: number, y: number) {
  const hash = (a: number, b: number) => {
    let n = Math.imul(a, 374761393) + Math.imul(b, 668265263);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  };
  const ix = Math.floor(x), iy = Math.floor(y);
  let u = x - ix, v = y - iy;
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
  return T.MathUtils.lerp(T.MathUtils.lerp(hash(ix, iy), hash(ix + 1, iy), u),
    T.MathUtils.lerp(hash(ix, iy + 1), hash(ix + 1, iy + 1), u), v);
}

/** Tileable cylindrical maps keep the sediment horizontal and the bark running along each bough. */
function surfaceMap(stone: boolean) {
  const w = stone ? 512 : 256, h = 192;
  const pixels = new Uint8Array(w * h * 4);
  const rng = random(stone ? 314 : 807);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = i / w, y = j / h, a = tau * x;
    let r: number, g: number, b: number;
    if (stone) {
      const flow = y * 22 + .18 * Math.sin(a * 2 + y * 4) + .09 * Math.cos(a * 5 - y * 9);
      const vein = Math.max(0, .35 + Math.cos(flow * tau) * .65) ** 5;
      const bed = noise(3 * Math.cos(a) + 4, y * 25 + Math.sin(a)) * 11;
      const pore = noise(x * 110, y * 268) > .78 ? 22 : 0;
      const tone = bed - 4.5 - vein * (4 + noise(x * 11, y * 10) * 11) - pore + rng() * 8;
      r = 219 + tone; g = 202 + tone; b = 174 + tone * .92;
    } else {
      const flow = x * 34 + .8 * Math.sin(y * 5 + a * 2) + .26 * Math.cos(y * 11 + a * 5);
      const cleft = (1 - Math.abs(Math.sin(flow * Math.PI))) ** 5;
      const flake = noise(x * 70, y * 36) * 21;
      const tone = 13 * Math.sin(flow * 2.7) - 46 * cleft + flake + rng() * 15;
      r = 117 + tone; g = 102 + tone * .91; b = 82 + tone * .82;
    }
    const p = (j * w + i) * 4;
    pixels[p] = r; pixels[p + 1] = g; pixels[p + 2] = b; pixels[p + 3] = 255;
  }
  const map = new T.DataTexture(pixels, w, h);
  map.wrapS = T.RepeatWrapping;
  map.wrapT = T.RepeatWrapping;
  map.colorSpace = T.SRGBColorSpace;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.anisotropy = 4;
  map.needsUpdate = true;
  return map;
}

function leafBlade(broad: boolean) {
  // Leaf origin is the petiole. The raised midrib produces a silvery facet under oblique light.
  const width = broad ? .34 : .125;
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute([
    0, 0, 0, -width, .36, -.009, 0, .35, .033, width, .36, -.011,
    -width * .67, .72, .002, 0, .70, .028, width * .67, .72, -.006, .011, 1, -.015,
  ], 3));
  geometry.setIndex([0,2,1, 0,3,2, 1,2,4, 4,2,5, 2,3,6, 2,6,5, 4,5,7, 5,6,7]);
  geometry.computeVertexNormals();
  return geometry;
}

interface Foliage { matrices: T.Matrix4[]; colors: T.Color[] }

export function oliveTree(m: Materials): T.Group {
  const group = new T.Group();
  group.name = 'Mediterraner Olivenbaum im Travertinkübel';
  const rng = random(17093);
  const range = (lo: number, hi: number) => lo + (hi - lo) * rng();
  function addMesh(parent: T.Group, geo: T.BufferGeometry, mat: T.Material) {
    const obj = new T.Mesh(geo, mat);
    obj.castShadow = true; obj.receiveShadow = true;
    parent.add(obj);
    return obj;
  }
  function lathe(profile: [number, number][], mat: T.Material) {
    return addMesh(group, new T.LatheGeometry(profile.map(([r,y]) => new T.Vector2(r,y)), 72), mat);
  }

  const stoneMap = surfaceMap(true);
  const stone = new T.MeshStandardMaterial({ map: stoneMap, bumpMap: stoneMap, bumpScale: .004, roughness: .81 });
  lathe([[.005,.0],[.624,.0],[.643,.008],[.648,.016],[.648,.046],[.632,.051]], m.brass);
  lathe([[.628,.043],[.645,.048],[.654,.059],[.661,.109],[.674,.746],[.675,.844],[.67,.859],
    [.655,.866],[.616,.866],[.603,.857],[.602,.79]], stone);
  lathe([[.608,.809],[.29,.841],[0,.849]], m.earth);

  const tree = new T.Group();
  group.add(tree);
  const positions: number[] = [], colors: number[] = [], uv: number[] = [], indices: number[] = [];
  const quat = new T.Quaternion(), offset = new T.Vector3();
  const color = new T.Color();
  // Branch rings follow the local tangent. Flutes twist around older wood and taper out with their limb.
  function limb(points: T.Vector3[], radii: number[], sides: number, sections: number) {
    const curve = new T.CatmullRomCurve3(points, false, 'centripetal');
    const start = positions.length / 3, phase = rng() * tau, length = curve.getLength();
    const mature = Math.min(1, radii[0] / .095);
    for (let j = 0; j <= sections; j++) {
      const t = j / sections, u = t * (radii.length - 1), k = Math.min(Math.floor(u), radii.length - 2);
      const r = T.MathUtils.lerp(radii[k], radii[k + 1], u - k);
      const p = curve.getPoint(t), tangent = curve.getTangent(t);
      quat.setFromUnitVectors(up, tangent);
      for (let i = 0; i <= sides; i++) {
        const a = i / sides * tau;
        const groove = .12 * Math.cos(a * 5 + phase + t * 3.2) + .07 * Math.cos(a * 3 - t * 2.7 - phase);
        const radial = r * (1 + mature * groove);
        offset.set(radial * Math.cos(a), 0, radial * Math.sin(a)).applyQuaternion(quat).add(p);
        positions.push(offset.x, offset.y, offset.z);
        color.setRGB(.86 + mature * groove, .83 + mature * groove, .77 + mature * groove);
        colors.push(color.r, color.g, color.b);
        uv.push(i / sides, t * Math.max(.22, length / .95));
        if (j === sections || i === sides) continue;
        const b = start + j * (sides + 1) + i, c = b + sides + 1;
        indices.push(b,c,b+1, b+1,c,c+1);
      }
    }
    return curve;
  }

  const crown: Foliage = { matrices: [], colors: [] }, understory: Foliage = { matrices: [], colors: [] };
  const sage = ['#566237','#6a733f','#697249','#7e8251','#7e855c','#92946d','#a2a27a','#b0b092'];
  const herbs = ['#394b23','#415820','#566c2e','#6b7b36','#798840','#8b984b'];
  const placement = new T.Object3D();
  function sprout(batch: Foliage, p: T.Vector3, tip: T.Vector3, length: number, width: number, palette: string[]) {
    placement.position.copy(p);
    placement.quaternion.setFromUnitVectors(up, tip.normalize());
    placement.rotateY(range(0, tau));
    placement.scale.set(length * width, length, length);
    placement.updateMatrix();
    batch.matrices.push(placement.matrix.clone());
    batch.colors.push(new T.Color(palette[Math.floor(rng() * palette.length)]).multiplyScalar(range(.83, 1.08)));
  }

  const base = vector(-.035,.822,.04), common = vector(.012,1.58,-.025);
  limb([base,vector(-.126,1.06,.054),vector(-.047,1.32,-.074),common,vector(.08,1.79,-.063)],
    [.203,.162,.137,.107,.079], 24, 21);
  // Knuckled roots disappear into the soil instead of stopping at a flat cut.
  for (let i = 0; i < 7; i++) {
    const a = i * tau / 7 + range(-.28,.28);
    limb([vector(-.066,1.12,.024),vector(-.04 + .14 * Math.cos(a),.925,.13 * Math.sin(a)),
      vector(.26 * Math.cos(a),.845,.27 * Math.sin(a)),vector(.40 * Math.cos(a),.819,.4 * Math.sin(a))],
      [.07,.060,.036,.007], 9, 6);
  }

  // Distinct flaring scaffold boughs and pockets of open sky keep the canopy irregular.
  const scaffolds = [
    { a: 2.89, reach: 1.23, height: 3.53, y: 1.50 },
    { a: .28, reach: 1.27, height: 3.71, y: 1.63 },
    { a: -1.32, reach: 1.13, height: 3.68, y: 1.65 },
    { a: 1.55, reach: 1.02, height: 3.75, y: 1.51 },
    { a: -2.50, reach: .79, height: 4.09, y: 1.70 },
    { a: .79, reach: .46, height: 4.18, y: 1.72 },
  ];
  for (const [index, branch] of scaffolds.entries()) {
    const { a, height, reach, y } = branch;
    const radial = vector(Math.cos(a), 0, Math.sin(a)), side = vector(-Math.sin(a),0,Math.cos(a));
    const joint = vector(.016,y,-.035);
    const toward = (dist: number, level: number, sideways: number) =>
      radial.clone().multiplyScalar(dist).addScaledVector(side,sideways).add(vector(0,level,0));
    const leader = limb([joint,toward(reach*.30,y+.35,range(-.21,.21)),toward(reach*.48,height-.89,range(-.29,.29)),
      toward(reach*.88,height-.47,range(-.26,.26)),toward(reach,height,range(-.17,.17))],
      [index < 3 ? .106 : .078,.073,.052,.034,.010], 13, 17);
    for (let j = 0; j < 8; j++) {
      const t = .38 + .60 * j / 7;
      const origin = leader.getPoint(t), sideSign = j % 2 === 0 ? -1 : 1;
      const reachX = range(.19,.42) * (1.2 - .35 * t);
      const tip = origin.clone().addScaledVector(side,sideSign * range(.18,.48)).addScaledVector(radial,reachX);
      tip.y += range(.25,.55);
      const middle = origin.clone().lerp(tip,.5); middle.y += range(.02,.13);
      const lateral = limb([origin,middle,tip],[.022,.013,.004],6,5);
      for (let k = 0; k < 5; k++) {
        const p = lateral.getPoint(.13 + .85 * k / 4);
        const angle = a + sideSign * .64 + range(-1.60,1.60);
        const stemDir = vector(Math.cos(angle),range(-.6,.97),Math.sin(angle)).normalize();
        const q = p.clone().addScaledVector(stemDir,range(.19,.35));
        const mid = p.clone().lerp(q,.5); mid.y += range(.012,.065);
        const twig = limb([p,mid,q],[.005,.0033,.0012],4,3);
        const across = vector(-Math.sin(angle),0,Math.cos(angle));
        for (let l = 0; l < 7; l++) {
          const pair = twig.getPoint(.08 + .9 * l / 6);
          for (const sign of [-1,1]) {
            const direction = stemDir.clone().multiplyScalar(range(.26,.66)).addScaledVector(across,sign * range(.45,.95));
            direction.y += range(-.48,.46);
            sprout(crown,pair,direction,range(.075,.132),range(.95,1.32),sage);
          }
        }
        // Opposed shoots fan out from each twig, filling the outer crown with overlapping sprays.
        for (const sign of [-1,1]) {
          const shootBase = twig.getPoint(sign < 0 ? .43 : .77);
          const outward = across.clone().multiplyScalar(sign * range(.50,.90)).addScaledVector(stemDir,range(.13,.62));
          outward.y += range(-.62,.50);
          outward.normalize();
          const end = shootBase.clone().addScaledVector(outward,range(.095,.23));
          const bend = shootBase.clone().lerp(end,.58); bend.y += .02;
          const shoot = limb([shootBase,bend,end],[.0026,.0018,.0006],3,2);
          const normal = vector(-outward.z,0,outward.x).normalize();
          for (let s = 0; s < 6; s++) {
            const node = shoot.getPoint(.08 + .9 * s / 5);
            for (const hand of [-1,1]) {
              const dir = outward.clone().multiplyScalar(range(.28,.92)).addScaledVector(normal,hand * range(.4,.83));
              dir.y += range(-.61,.39);
              sprout(crown,node,dir,range(.074,.131),range(.88,1.35),sage);
            }
          }
        }
      }
    }
  }

  // Different trailing lengths reveal the travertine between the bands of greenery.
  for (let i = 0; i < 83; i++) {
    const a = tau * i / 83 + range(-.12,.12), r = .52 * Math.sqrt(rng());
    const spilling = i % 4 === 1 || i % 9 === 2;
    const start = vector(r * Math.cos(a),.837,r * Math.sin(a));
    const reach = spilling ? range(.68,.75) : r + range(.045,.17);
    const extent = spilling ? range(-.35,.04) : range(.063,.22);
    const apex = vector((r + reach) / 2 * Math.cos(a+.06),.96 + range(.02,.15),(r+reach)/2 * Math.sin(a+.06));
    const tip = vector(reach * Math.cos(a),.86+extent,reach * Math.sin(a));
    const stem = limb([start,apex,tip],[.005,.003,.0015],4,4);
    for (let k = 0; k < 7; k++) {
      const origin = stem.getPoint(.08 + k * .14);
      for (const sign of [-1,1]) {
        const dir = vector(Math.cos(a + sign * .85),range(-.7,.58),Math.sin(a+sign*.85));
        sprout(understory,origin,dir,range(.047,.108),range(.66,1.13),herbs);
      }
    }
  }

  const wood = new T.BufferGeometry();
  wood.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  wood.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  wood.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  wood.setIndex(indices); wood.computeVertexNormals();
  const bark = surfaceMap(false);
  addMesh(tree,wood,new T.MeshStandardMaterial({ map: bark, bumpMap: bark, bumpScale: .006, vertexColors: true, roughness: .96 }));

  function addLeaves(batch: Foliage, broad: boolean) {
    const mat = new T.MeshStandardMaterial({ roughness: broad ? .72 : .58, metalness: .015, side: T.DoubleSide });
    const leaves = new T.InstancedMesh(leafBlade(broad), mat, batch.matrices.length);
    batch.matrices.forEach((matrix,i) => { leaves.setMatrixAt(i,matrix); leaves.setColorAt(i,batch.colors[i]); });
    leaves.name = broad ? 'Unterpflanzung' : 'Silbriges Olivenlaub';
    leaves.castShadow = true; leaves.receiveShadow = true;
    leaves.computeBoundingBox(); leaves.computeBoundingSphere();
    tree.add(leaves);
  }
  addLeaves(crown,false); addLeaves(understory,true);
  const ground = .835;
  const top = new T.Box3().setFromObject(tree).max.y;
  tree.scale.y = (4.65-ground)/(top-ground);
  tree.position.y = ground * (1-tree.scale.y);
  return group;
}
