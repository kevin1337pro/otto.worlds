import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const finish = (color: string, roughness = .6, metalness = 0) =>
  new THREE.MeshStandardMaterial({color, roughness, metalness});

export function painted(width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const sheet = document.createElement('canvas');
  sheet.width = width; sheet.height = height;
  const context = sheet.getContext('2d');
  if (!context) throw new Error('Die Elektronik-Oberflächen benötigen Canvas.');
  draw(context);
  const map = new THREE.CanvasTexture(sheet);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  return map;
}

export function mesh(parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material, x=0, y=0, z=0) {
  const result = new THREE.Mesh(geometry, material);
  result.position.set(x, y, z); parent.add(result); return result;
}
export function softBox(parent: THREE.Object3D,w:number,h:number,d:number,r:number,m:THREE.Material,x:number,y:number,z:number) {
  return mesh(parent, new RoundedBoxGeometry(w,h,d,2,Math.min(r,w/2,h/2,d/2)),m,x,y,z);
}
export function round(parent: THREE.Object3D, rTop:number,rBottom:number,h:number,m:THREE.Material,x:number,y:number,z:number,n=24) {
  return mesh(parent,new THREE.CylinderGeometry(rTop,rBottom,h,n),m,x,y,z);
}
export function rod(parent:THREE.Object3D,a:THREE.Vector3,b:THREE.Vector3,r:number,m:THREE.Material) {
  const delta=b.clone().sub(a),mid=a.clone().add(b).multiplyScalar(.5);
  const item=round(parent,r,r,delta.length(),m,mid.x,mid.y,mid.z,12);
  item.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());return item;
}
export function oval(parent:THREE.Object3D,x:number,y:number,z:number,sx:number,sy:number,sz:number,m:THREE.Material) {
  const o=mesh(parent,new THREE.SphereGeometry(1,24,16),m,x,y,z);o.scale.set(sx,sy,sz);return o;
}
export function curve(parent:THREE.Object3D,points:THREE.Vector3[],r:number,m:THREE.Material) {
  return mesh(parent,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),32,r,8,false),m);
}
export const v = (x:number,y:number,z:number) => new THREE.Vector3(x,y,z);

/** Bake fixed parts by material so keys, speaker ribs and controls remain cheap to render. */
export function bakeParts(group:THREE.Group) {
  group.updateMatrixWorld(true);
  const byMaterial = new Map<THREE.Material,THREE.BufferGeometry[]>();
  const input = new Set<THREE.BufferGeometry>();
  group.traverse(obj => {
    if (!(obj instanceof THREE.Mesh) || Array.isArray(obj.material)) return;
    input.add(obj.geometry);
    const geo = obj.geometry.index ? obj.geometry.toNonIndexed() : obj.geometry.clone();
    geo.applyMatrix4(obj.matrixWorld);
    const list=byMaterial.get(obj.material) ?? []; list.push(geo); byMaterial.set(obj.material,list);
  });
  group.clear();
  for (const [material,parts] of byMaterial) {
    const combined = mergeGeometries(parts);
    if (combined) {const item=mesh(group,combined,material);item.castShadow=true;item.receiveShadow=true;}
    parts.forEach(g=>g.dispose());
  }
  input.forEach(g=>g.dispose());
}
