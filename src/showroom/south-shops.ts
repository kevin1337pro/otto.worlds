import * as T from 'three';
import { boutiqueInterior } from './boutique-interiors';
import { contactFloor, honedStone } from './department-finishes';
import type { Materials } from './materials';
import { bakeParts, finish, mesh, round } from './product-geometry';
import { shopDepth, shopHalfWidth, southShops, southWall, type SouthShop } from './store-plan';

export function southShop(area:SouthShop,materials:Materials){
  const room=boutiqueInterior(area,materials);
  const {group,anchors,collisions}=room;
  const frame=new T.Group();
  const scent=area==='perfume',d=shopDepth,w=shopHalfWidth,h=4.45;
  group.name=scent?'Parfümerie':'Werkzeugladen';
  const floor=honedStone();
  floor.map?.repeat.set(5,5);floor.map!.anisotropy=4;
  floor.color.set(scent?'#fff3ee':'#989da4');
  floor.roughness=scent?.26:.48;
  const stone=mesh(frame,new T.PlaneGeometry(w*2,d),floor,0,.001,d/2);
  stone.rotation.x=-Math.PI/2;
  const wall=finish(scent?'#dbc6b5':'#3e4747',.73);
  const ceiling=finish(scent?'#fff1dd':'#282d30',.86);
  const trim=finish(scent?'#c19862':'#323239',.32,.56);
  const diffuser=new T.MeshBasicMaterial({color:new T.Color(scent?'#ffe3bd':'#fff4d5').multiplyScalar(2.4)});
  const box=(x:number,y:number,z:number,a:number,b:number,c:number,m:T.Material)=>
    mesh(frame,new T.BoxGeometry(a,b,c),m,x,y,z);
  for(const s of [-1,1]){
    box(s*(w+.042),h/2,d/2,.084,h,d,wall);
    box(s*(w-.019),.073,d/2,.039,.146,d,trim);
    box(s*(w-.11),4.34,d/2,.22,.21,d,trim);
    box(s*(w-.17),4.228,d/2,.067,.013,d-.038,diffuser);
  }
  box(0,h/2,d+.045,w*2,h,.09,wall);
  box(0,h+.033,d/2,w*2+.15,.066,d,ceiling);
  if(scent){
    for(const z of [2.26,5.82]){
      for(const r of [1.50,1.37]){
        mesh(frame,new T.TorusGeometry(r,.024,8,90),trim,0,4.244,z).rotation.x=Math.PI/2;
        mesh(frame,new T.TorusGeometry(r,.022,8,90),diffuser,0,4.21,z).rotation.x=Math.PI/2;
      }
    }
  }else{
    for(let i=0;i<22;i++)box(0,4.347,.24+i*.36,2*w,.176,.042,wall);
  }
  for(const x of [-3.58,-1.72,1.72,3.58]){
    if(!scent)box(x,4.204,4,.071,.091,7.56,trim);
    for(const z of [1.35,3.55,5.28,7.02]){
      round(frame,.094,.084,.162,trim,x,4.089,z,20);
      round(frame,.074,.074,.012,diffuser,x,4.004,z,20);
    }
  }
  bakeParts(frame);group.add(frame);
  // One contact map per room. Position it under the fixtures, on the local floor.
  contactFloor(group,[0,d/2,w*2,d],.007,collisions.map(b=>[(b.max.x+b.min.x)/2,(b.max.y+b.min.y)/2,
    Math.max(.02,b.max.x-b.min.x-.42),Math.max(.02,b.max.y-b.min.y-.42)]));
  const offset=new T.Vector2(southShops[area],southWall);
  group.position.set(offset.x,0,offset.y);
  for(const anchor of anchors)anchor.position.add(group.position);
  for(const box of collisions)box.translate(offset);
  return room;
}
