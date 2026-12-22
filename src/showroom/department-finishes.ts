import * as THREE from 'three';
import { bakeParts, mesh, painted, rod, v } from './product-geometry';

// A repeating honed stone cut with branching mineral seams. The edge pixels meet
// across the repeat, so longer counters can be cut from the same slab.
export function honedStone() {
  const size = 256;
  const map = painted(size, size, c => {
    const pixels = c.createImageData(size, size);
    let seed = 1261;
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      seed = seed * 16807 % 2147483647;
      const a = x * Math.PI * 2 / size, b = y * Math.PI * 2 / size;
      const mineral = Math.sin(a + b + .6 * Math.sin(b + .7 * Math.sin(a)) + .19 * Math.sin(3 * a - b));
      const seam = Math.exp(-Math.abs(mineral) * 55) * 29 + Math.exp(-Math.abs(mineral - .10 - .085 * Math.sin(2 * b)) * 49) * 12;
      const grain = 3.8 * Math.sin(2 * a - b + Math.sin(b)) + (seed / 2147483647 - .5) * 8;
      const i = (y * size + x) * 4;
      pixels.data[i] = 217 + grain - seam;
      pixels.data[i + 1] = 208 + grain - seam * 1.13;
      pixels.data[i + 2] = 190 + grain - seam * 1.20;
      pixels.data[i + 3] = 255;
    }
    c.putImageData(pixels, 0, 0);
  });
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  return new THREE.MeshStandardMaterial({map, roughness: .34, metalness: .06});
}

type Footprint = [x: number, z: number, width: number, depth: number];

/** A single transparent floor mesh darkens the points where stationary furniture meets the floor. */
export function contactFloor(group: THREE.Group, bounds: Footprint, y: number, bases: Footprint[]) {
  const [cx, cz, width, depth] = bounds, n = 256;
  const texture = painted(n, n, c => {
    const data = c.createImageData(n, n);
    for (let row = 0; row < n; row++) for (let col = 0; col < n; col++) {
      const x = cx + ((col + .5) / n - .5) * width, z = cz + ((row + .5) / n - .5) * depth;
      let nearest = Infinity;
      for (const [bx, bz, w, d] of bases) {
        const dx = Math.max(0, Math.abs(x - bx) - w * .5), dz = Math.max(0, Math.abs(z - bz) - d * .5);
        nearest = Math.min(nearest, dx * dx + dz * dz);
      }
      const p = (row * n + col) * 4;
      data.data[p] = 51; data.data[p + 1] = 39; data.data[p + 2] = 30;
      data.data[p + 3] = 54 * Math.exp(-nearest / .018) + 32 * Math.exp(-nearest / .14);
    }
    c.putImageData(data, 0, 0);
  });
  const mat = new THREE.MeshBasicMaterial({map:texture, transparent:true, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-1});
  const plane = mesh(group, new THREE.PlaneGeometry(width, depth), mat, cx, y, cz);
  plane.rotation.x = -Math.PI / 2;
}

/** Olive cuttings in a ribbed ceramic vase, used on existing counters. */
export function counterOlive(parent: THREE.Group, x: number, y: number, z: number, scale: number) {
  const group = new THREE.Group();
  const pottery = new THREE.MeshStandardMaterial({color:'#baaa8d', roughness:.74});
  const bark = new THREE.MeshStandardMaterial({color:'#67523d', roughness:.86});
  const foliage = new THREE.MeshStandardMaterial({color:'#8b9368', roughness:.80, side:THREE.DoubleSide});
  const pot: THREE.Vector2[] = [new THREE.Vector2(.055,0)];
  for (let i=0; i<=22; i++) {
    const t=i/22;
    pot.push(new THREE.Vector2(.064+.056*Math.sin(Math.PI*t)**.85-.027*t+(i%2?.0025:0),.005+.22*t));
  }
  pot.push(new THREE.Vector2(.031,.225),new THREE.Vector2(.030,.206));
  mesh(group,new THREE.LatheGeometry(pot,24),pottery);
  const blade = new THREE.BufferGeometry();
  blade.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0, -.024,.052,.008, 0,.065,.016, .024,.052,.007, 0,.136,.011],3));
  blade.setAttribute('uv',new THREE.Float32BufferAttribute([.5,0, 0,.45, .5,.5, 1,.45, .5,1],2));
  blade.setIndex([0,2,1, 0,3,2, 1,2,4, 2,3,4]);blade.computeVertexNormals();
  for(let i=0; i<7; i++) {
    const angle=i*2.399+.3, reach=.10+(i%4)*.031, h=.49+.063*((i*3)%5);
    const start=v(0,.204,0), middle=v(Math.cos(angle)*reach*.44,h*.71,Math.sin(angle)*reach*.44), end=v(Math.cos(angle)*reach,h,Math.sin(angle)*reach);
    rod(group,start,middle,.0037,bark);rod(group,middle,end,.0023,bark);
    for(let k=0;k<6;k++) {
      const t=.14+k*.15, pos=middle.clone().lerp(end,t);
      const leaf=mesh(group,blade,foliage,pos.x,pos.y,pos.z);
      leaf.rotation.order='YXZ';leaf.rotation.set(.63+((k+i)%3)*.21,angle+(k%2?1.05:-1.16),.14);
      leaf.scale.setScalar(.52+.1*((i+k)%4));
    }
  }
  bakeParts(group);group.position.set(x,y,z);group.scale.setScalar(scale);parent.add(group);
}
