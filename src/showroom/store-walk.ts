import { gamingEnd, entranceHalfWidth, shopDepth, shopHalfWidth, southShops, southWall, type SouthShop } from './store-plan';
import type { Box2 } from 'three';
import { atelierCanStand, atelierZone, dealerGate, type AtelierZone } from './atelier-walk';

export type StoreZone = AtelierZone | SouthShop | 'loft' | 'atrium' | 'kitchen';
export type Point = [x:number, z:number];
export const loftOrigin: Point = [17,-9.72];
// [eye x, eye z, target x, target z, target height] in the continuous store.
export const views: Record<StoreZone, [number,number,number,number,number]> = {
  tools:[southShops.tools,southWall+.38,southShops.tools,24.5,1.56],
  perfume:[southShops.perfume,southWall+.38,southShops.perfume,24.5,1.59],
  atrium:[16.39,15.64,17,-4,4.27], loft:[17,-5.52,17,-12.1,1.4],
  kitchen:[21.1,14.06,21.1,10.65,1.21], electronics:[1.75,5.9,1.75,13.8,1.05],
  coffee:[.45,2.75,.15,-1,1.3], dealership:[-9.15,16.4,-16,16.85,1.1],
};
export const gamingView:typeof views.atrium = [0,26.67,0,36.1,1.33];
export const techGalleryView:typeof views.atrium = [0,16.98,0,25.44,1.45];
export const doorView:typeof views.atrium = [dealerGate.x+2.08,dealerGate.z,-7,dealerGate.z,2.42];
export const liftView:typeof views.atrium = [-12.05,17.95,-16.65,22.65,1.18];
export function zoneAt(x:number,z:number): StoreZone {
  if(x < 5.99) return atelierZone(z,x);
  if(z >= southWall) return x<17?'tools':'perfume';
  if(z < -4.7) return 'loft';
  return x >= 19.25 ? 'kitchen' : 'atrium';
}

export function walkable(x:number,z:number,blocks:Box2[],door=1,dealer=1) {
  // 22 cm body clearance. The same apertures are cut out of the interior walls.
  if (x<4.76 || (x<6 && z>=southWall)) return atelierCanStand(x,z,blocks,door,dealer);
  const shopDist=Math.abs(x-(x<17?southShops.tools:southShops.perfume));
  const within = (shopDist<=shopHalfWidth-.22 && z>=southWall+.22 && z<=southWall+shopDepth-.22)
    || (shopDist<=entranceHalfWidth-.22 && z>=18.06 && z<=southWall+.23)
    || (x>=6.22 && x<=27.77 && z>=-4.48 && z<=18.07)
    || (x>=10.73 && x<=23.27 && z>=-14.49 && z<=-4.92)
    || (x>=12.62 && x<=21.38 && z>=-4.95 && z<=-4.44)
    || (x<=6.24 && z>=.48 && z<=3.02)
    || (x<=6.24 && z>=8.43 && z<=11.57)
    || (x<=5.78 && z>=4.62 && z<southWall)
    || (x<=4.78 && z>=-4.02 && z<=3.98);
  return within && !blocks.some(b=>x>=b.min.x && x<=b.max.x && z>=b.min.y && z<=b.max.y);
}

function clear(a:Point,b:Point,blocks:Box2[],gap:number) {
  const count=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/.05);
  for(let i=1;i<=count;i++) {
    const x=a[0]+(b[0]-a[0])*i/count,z=a[1]+(b[1]-a[1])*i/count;
    if(!walkable(x,z,blocks))return false;
    if(i>1 && i<count-1 && (!walkable(x+gap,z,blocks)||!walkable(x-gap,z,blocks)||!walkable(x,z+gap,blocks)||!walkable(x,z-gap,blocks)))return false;
  }
  return true;
}

// The doors open on approach. Plan with open leaves, but respect their actual position on every step.
export function routeBetween(from:Point,to:Point,blocks:Box2[]): Point[] {
  if(!walkable(...to,blocks))return [];
  // Keep the guided camera away from the joinery. At narrow passages or a
  // floor tap right by a display, retain the original pedestrian clearance.
  const broad=findPath(from,to,blocks,.31);
  return broad.length ? broad : findPath(from,to,blocks,.038);
}

function findPath(from:Point,to:Point,blocks:Box2[],gap:number):Point[]{
  if(clear(from,to,blocks,gap))return [to];
  const step=.30,cols=185,rows=Math.ceil((Math.max(southWall+shopDepth,gamingEnd)+16)/step);
  const point=(id:number):Point=>[(id%cols)*step-27,Math.floor(id/cols)*step-15];
  const index=([x,z]:Point)=>Math.round((z+15)/step)*cols+Math.round((x+27)/step);
  const queue=new Int32Array(cols*rows),back=new Int32Array(cols*rows).fill(-1);
  let head=0,tail=0,last=-1;
  const start=index(from);
  for(const off of [0,1,-1,cols,-cols,cols+1,cols-1,-cols+1,-cols-1]){
    const id=start+off;
    if(clear(from,point(id),blocks,gap)){queue[tail++]=id;back[id]=id;}
  }
  while(head<tail){
    const id=queue[head++],p=point(id);
    if(Math.hypot(p[0]-to[0],p[1]-to[1])<.52 && clear(p,to,blocks,gap)){last=id;break;}
    for(const n of [id-1,id+1,id-cols,id+cols]){
      if(back[n]!==-1)continue;
      if(!walkable(...point(n),blocks)){back[n]=-2;continue;}
      if(!clear(p,point(n),blocks,gap))continue;
      back[n]=id;queue[tail++]=n;
    }
  }
  if(last===-1)return [];
  const path:Point[]=[to];
  while(true){path.push(point(last));if(last===back[last])break;last=back[last];}
  const out:Point[]=[];
  let prev=from;
  for(let i=path.length-1;i>=0;){
    let j=0;
    while(j<i && !clear(prev,path[j],blocks,gap))j++;
    prev=path[j];out.push(prev);i=j-1;
  }
  return out;
}
