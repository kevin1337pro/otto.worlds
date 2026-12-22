import * as T from 'three';
import { atriumCandles } from './atrium-candles';
import { bakeParts, finish, round } from './product-geometry';

export type LightScene = 'candle' | 'day' | 'evening';

// [x, support height, z, scale]. The stands fit inside the clearance already
// reserved for planters, the rug and the display cases. Keep the centre aisle free.
const stands = [
  [14.74, .82, 7.54, 1.12], [14.84, .48, 6.92, .91],
  [21.56, .70, 6.88, 1.17], [22.12, .44, 6.88, .9],
  [14.60, .60, 1.06, 1.23], [15.22, .39, 1.17, .99],
  [20.24, .69, -1.60, 1.13],
  [17.90, .38, 1.16, 1.16],
  [9.97, .68, 11.69, 1.05], [24.12, .68, 12.60, 1.16],
  [7.95, .62, 7.52, .94], [24.93, .69, .67, 1.04],
] as const;
export const candleLocations = [
  // The brass table, travertine coffee table and two product islands.
  [16.59, .325, 1.18, .86], [11.77, .408, 4.86, 1.16],
  [14.93, 1.051, 11.27, .87], [14.92, 1.051, 9.28, .84],
  [18.97, 1.051, 10.28, .9], [20.24, 1.051, 10.99, .87],
  [22.30, 1.051, 10.98, .86], [20.02, 1.051, 2.27, .82],
  [22.38, 1.051, 2.31, 1.04], [26.76, 1.047, 8.53, .92],
  ...stands,
] as const;

export function candleArrangement(){
  const candles=atriumCandles(candleLocations);
  const bases=new T.Group();
  const bronze=finish('#724630',.31,.69), brass=finish('#d6a86a',.24,.77);
  for(const [x,h,z,k] of stands){
    round(bases,.208*k,.216*k,.036,bronze,x,.021,z,36);
    round(bases,.193*k,.205*k,.013,brass,x,.043,z,36);
    round(bases,.073*k,.125*k,h-.068,bronze,x,h/2+.011,z,36);
    round(bases,.079*k,.079*k,.042,brass,x,h-.056,z,32);
    round(bases,.229*k,.155*k,.03,bronze,x,h-.024,z,36);
    round(bases,.229*k,.229*k,.009,brass,x,h-.0045,z,36);
  }
  bakeParts(bases);
  candles.group.add(bases);
  candles.group.traverse(o=>{o.raycast=()=>{};});
  candles.group.visible=false;
  return candles;
}

// A printed label, an OLED and a luminous diffuser should not stay at
// daylight brightness after switch-off. Only change the atrium displays.
export function displayLighting(group:T.Group) {
  const sources=new Map<T.MeshBasicMaterial,T.Color>();
  const emissives=new Map<T.MeshStandardMaterial,number>();
  group.traverse(mesh=>{
    if(!(mesh instanceof T.Mesh))return;
    for(const m of Array.isArray(mesh.material)?mesh.material:[mesh.material]){
      if(m instanceof T.MeshBasicMaterial && !m.transparent)sources.set(m,m.color.clone());
      if(m instanceof T.MeshStandardMaterial && m.emissive.getHex()!==0)emissives.set(m,m.emissiveIntensity);
    }
  });
  const tint=new T.Color('#ffcd8b');
  return (on:boolean)=>{
    for(const [mat,color] of sources){
      mat.color.copy(color);
      if(on)mat.color.multiply(tint).multiplyScalar(mat.map?.16:.085);
    }
    for(const [mat,power] of emissives)mat.emissiveIntensity=on?0:power;
  };
}
