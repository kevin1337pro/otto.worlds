import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { RoomId } from '../core/types';
import { createArtTexture, type Materials } from './materials';

export interface ProductAnchor { id: string; label: string; position: THREE.Vector3; object: THREE.Group; }
export interface SlidingDoor { group: THREE.Group; setOpening(fraction: number): void; }
export interface RoomScene {
  group: THREE.Group; anchors: ProductAnchor[]; collisions: THREE.Box2[];
  atelier?: { coffee: THREE.Group; electronics: THREE.Group; dealership: THREE.Group; door: SlidingDoor; dealerDoor: SlidingDoor };
}

export function buildRoom(room: Exclude<RoomId,'slow-coffee'>, m: Materials): RoomScene {
  const group = new THREE.Group();
  const anchors: ProductAnchor[] = [];
  const collisions: THREE.Box2[] = [];
  function mesh(geometry: THREE.BufferGeometry, material: THREE.Material, parent: THREE.Object3D = group) {
    const object = new THREE.Mesh(geometry, material); object.castShadow = true; object.receiveShadow = true; parent.add(object); return object;
  }
  function box(w: number, h: number, d: number, material: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = group, radius = 0) {
    const object = mesh(radius ? new RoundedBoxGeometry(w, h, d, 3, Math.min(radius, w/2, h/2, d/2)) : new THREE.BoxGeometry(w, h, d), material, parent);
    object.position.set(x, y, z); return object;
  }
  function cylinder(r1: number, r2: number, h: number, material: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D = group) {
    const object = mesh(new THREE.CylinderGeometry(r1, r2, h, 40), material, parent); object.position.set(x,y,z); return object;
  }
  function product(id: string, label: string, x: number, z: number, height: number, rotation = 0) {
    const object = new THREE.Group(); object.position.set(x,0,z); object.rotation.y = rotation; object.userData.productId = id; group.add(object);
    anchors.push({id,label,position: new THREE.Vector3(x,height,z),object}); return object;
  }
  function block(x: number,z: number,w: number,d: number) { collisions.push(new THREE.Box2(new THREE.Vector2(x-w/2-.16,z-d/2-.16),new THREE.Vector2(x+w/2+.16,z+d/2+.16))); }
  function leg(x:number,z:number,height:number,parent:THREE.Object3D,wood = m.wood) { cylinder(.035,.045,height,wood,x,height/2,z,parent); }
  function vase(x:number,y:number,z:number,parent:THREE.Object3D,scale = 1) {
    const points: THREE.Vector2[] = [];
    for (const [r,h] of [[.1,0],[.16,.04],[.19,.17],[.13,.3],[.07,.37],[.07,.42]]) points.push(new THREE.Vector2(r*scale,h*scale));
    const v = mesh(new THREE.LatheGeometry(points, 32),m.ceramic,parent); v.position.set(x,y,z);
    for (let i=0;i<5;i++) {
      const stem = cylinder(.004,.004,.55*scale,m.darkWood,x+(i-2)*.018,y+.57*scale,z,parent); stem.rotation.z=(i-2)*.15;
      const bud = mesh(new THREE.SphereGeometry(.055*scale,10,8),m.olive,parent); bud.scale.set(.35,1.7,.4); bud.position.set(x+(i-2)*.075,y+.87*scale,z);
    }
  }
  function plant(x:number,z:number,scale = 1) {
    const pot = new THREE.Group(); pot.position.set(x,0,z); pot.scale.setScalar(scale); group.add(pot);
    cylinder(.28,.22,.47,m.ceramic,0,.235,0,pot); cylinder(.255,.255,.018,m.earth,0,.466,0,pot);
    for(let i=0;i<9;i++) {
      const angle=i*2.4, h=.65+(i%4)*.22;
      const stem = cylinder(.011,.017,h,m.darkWood,Math.sin(angle)*.1,.45+h/2,Math.cos(angle)*.1,pot); stem.rotation.z=Math.sin(angle)*.15;
      const leaf=mesh(new THREE.SphereGeometry(1,12,10),i%2?m.green:m.leafLight,pot);
      leaf.scale.set(.18,.42,.045); leaf.position.set(Math.sin(angle)*.27,.45+h,Math.cos(angle)*.25); leaf.rotation.set(.25,angle,Math.sin(angle)*.6);
    }
  }
  function art(x:number,y:number,z:number,variant = 1,w=1.25,h=1.55) {
    const texture=createArtTexture(variant); const artwork=new THREE.MeshStandardMaterial({map:texture,roughness:1});
    box(w+.08,h+.08,.055,m.darkWood,x,y,z); box(w,h,.058,artwork,x,y,z+.01);
  }
  function rug(x:number,z:number,w:number,d:number) {
    box(w,.025,d,m.rug,x,.023,z,group,.025);
    for(let i=0;i<40;i++) for(const edge of [-1,1]) box(.012,.009,.09,m.linen,x-w/2+i*w/39,.028,z+edge*(d/2+.035));
  }
  function chair(parent: THREE.Object3D, x=0,z=0,angle=0,soft=true) {
    const seat = new THREE.Group(); seat.position.set(x,0,z); seat.rotation.y=angle; parent.add(seat);
    for(const lx of [-.31,.31]) for(const lz of [-.3,.3]) leg(lx,lz,.47,seat);
    box(.76,.1,.8,m.wood,0,.46,0,seat,.04);
    box(.68,.16,.67,soft?m.linen:m.wood,0,.57,.015,seat,.07);
    const back=box(.73,.58,.12,soft?m.linen:m.wood,0,.95,-.34,seat,.06); back.rotation.x=-.13;
    for(const side of [-1,1]) { box(.055,.5,.06,m.wood,side*.35,.78,-.31,seat); box(.075,.07,.68,m.wood,side*.4,.8,0,seat,.035); box(.045,.3,.045,m.wood,side*.4,.65,.26,seat); }
    return seat;
  }
  function books(parent:THREE.Object3D,x:number,y:number,z:number) {
    box(.36,.055,.26,m.olive,x,y,z,parent,.01); box(.32,.035,.24,m.whiteLinen,x+.015,y+.045,z,parent,.005); box(.34,.025,.25,m.rust,x-.01,y+.075,z+.015,parent,.005);
  }
  function pendant(x:number,z:number,h=2.6,parent:THREE.Object3D = group) {
    cylinder(.012,.012,3.35-h,m.metal,x,(3.35+h)/2,z,parent);
    const shade=mesh(new THREE.SphereGeometry(.42,40,20,0,Math.PI*2,0,Math.PI/2),m.ceramic,parent); shade.position.set(x,h,z);
    cylinder(.37,.37,.02,m.glow,x,h,z,parent);
    const glow = new THREE.PointLight('#ffdcb1',8,3.5,2); glow.position.set(x,h-.15,z); parent.add(glow);
  }

  // The open front and side keep the full space visible in orbit mode.
  box(10,.12,8.6,m.darkWood,0,-.075,0);
  for(let row=0;row<24;row++) {
    const z=-4.15+row*.35;
    const offset=row%2?-.85:0;
    for(let col=-2;col<3;col++) {
      const center=col*2+offset; const left=Math.max(-5,center-1),right=Math.min(5,center+1);
      if(right>left) box(right-left-.009,.035,.342,m.floor,(left+right)/2,-.006,z);
    }
    if(row%2) box(.842,.035,.342,m.floor,4.575,-.006,z);
  }
  box(10,3.4,.13,m.wall,0,1.7,-4.25);
  box(.13,3.4,8.6,m.wall,-5,1.7,0);
  box(10,.12,.05,m.whiteLinen,0,.06,-4.16);
  box(.05,.12,8.6,m.whiteLinen,-4.91,.06,0);
  // Window framed into the left wall. A luminous exterior gives it depth.
  box(.08,2.55,3.65,m.plaster,-4.9,1.93,-.8);
  const outside = new THREE.MeshBasicMaterial({color:'#d5e2dc'});
  box(.09,2.35,3.45,outside,-4.84,1.93,-.8);
  const window = new THREE.Group(); window.position.set(-4.76,1.92,-.8); group.add(window);
  for(const z of [-1.75,0,1.75]) box(.1,2.55,.075,m.whiteLinen,0,0,z,window);
  for(const y of [-1.25,0,1.25]) box(.1,.075,3.6,m.whiteLinen,0,y,0,window);
  box(.1,2.4,3.5,m.glass,.02,0,0,window);
  box(.38,.09,3.9,m.stone,-4.76,.64,-.8);
  // Curtain folds add texture to the architectural shell.
  for(const side of [-1,1]) for(let i=0;i<6;i++) cylinder(.042,.05,2.85,m.whiteLinen,-4.62+(i%2)*.03,1.68,-.8+side*(1.91+i*.065));
  plant(-4.0,-3.2,1.18);

  if(room === 'living') {
    const sofa = product('sofa-lino','Sofa LINO',-.9,-2.65,1.3);
    for(const x of [-1.25,1.25]) for(const z of [-.36,.36]) leg(x,z,.16,sofa,m.walnut);
    box(3.1,.38,1.12,m.linen,0,.33,0,sofa,.15);
    box(3.12,.68,.26,m.linen,0,.8,-.48,sofa,.13);
    for(const x of [-1.43,1.43]) box(.3,.58,1.06,m.linen,x,.62,0,sofa,.12);
    for(const x of [-.69,.69]) { box(1.3,.21,.87,m.linen,x,.6,.09,sofa,.1); const cushion=box(1.27,.5,.2,m.linen,x,.94,-.32,sofa,.09); cushion.rotation.x=-.13; }
    const pillow1=box(.48,.47,.18,m.rust,-1.05,.91,-.07,sofa,.1); pillow1.rotation.set(-.17,0,.18);
    const pillow2=box(.48,.43,.18,m.olive,1.03,.9,-.1,sofa,.1); pillow2.rotation.set(-.13,0,-.19);
    block(-.9,-2.65,3.3,1.2);
    rug(-.55,-.45,4.8,3.6);
    const table=product('table-form','Couchtisch FORM',-.45,-.65,.7);
    cylinder(.71,.75,.09,m.stone,0,.45,0,table); cylinder(.25,.32,.4,m.stone,0,.22,0,table);
    books(table,.13,.52,.02); vase(-.28,.5,-.15,table,.42); block(-.45,-.65,1.45,1.45);
    const arc=product('chair-arc','Sessel ARC',2.15,-.9,1.2,-.55); chair(arc,0,0,0); block(2.15,-.9,1,1);
    const sideboard=product('sideboard-line','Sideboard LINE',2.75,-3.7,1.3);
    box(2.7,.75,.52,m.wood,0,.55,0,sideboard,.025);
    for(let i=0;i<4;i++) { box(.635,.68,.025,m.wood,-1.01+i*.675,.55,.28,sideboard,.007); cylinder(.012,.012,.11,m.metal,-1.01+i*.675+.2,.6,.31,sideboard).rotation.x=Math.PI/2; }
    for(const x of [-1.1,1.1]) for(const z of [-.18,.18]) leg(x,z,.2,sideboard,m.metal);
    books(sideboard,.7,.96,.02); vase(-.75,.94,0,sideboard,.8); block(2.75,-3.7,2.8,.65);
    const lamp=product('lamp-aura','Stehleuchte AURA',-3.04,-2.3,1.9);
    cylinder(.24,.24,.04,m.metal,0,.04,0,lamp); cylinder(.018,.018,1.55,m.brass,0,.8,0,lamp);
    cylinder(.23,.4,.4,m.ceramic,0,1.67,0,lamp); cylinder(.37,.37,.012,m.glow,0,1.47,0,lamp);
    const glow=new THREE.PointLight('#ffdda8',5,2); glow.position.set(-3.04,1.35,-2.3); group.add(glow);
    const rugAnchor = new THREE.Group(); group.add(rugAnchor); anchors.push({id:'rug-terra',label:'Teppich TERRA',position:new THREE.Vector3(-1.95,.12,.8),object:rugAnchor});
    art(-.8,2.18,-4.12,1,1.35,1.65); art(.83,2.2,-4.12,2,.9,1.2);
    pendant(1.2,.4,2.7);
    plant(3.9,1.9,.9);
    const decor=product('decor-vase','Vase EARTH',-3.8,.5,.9); cylinder(.26,.3,.45,m.walnut,0,.23,0,decor); vase(0,.47,0,decor,.75);
  } else if(room === 'dining') {
    rug(0,-.7,4.4,4.1);
    const table=product('dining-table','Esstisch COMMUNE',0,-.8,1.05);
    box(2.65,.12,1.25,m.wood,0,.77,0,table,.14);
    for(const x of [-.92,.92]) box(.18,.72,.75,m.wood,x,.36,0,table,.03);
    vase(-.45,.84,0,table,.72); books(table,.55,.86,.1);
    for(const x of [-.75,.75]) for(const z of [-.32,.32]) { cylinder(.17,.17,.014,m.ceramic,x,.843,z,table); cylinder(.065,.045,.11,m.ceramic,x+.23,.9,z,table); }
    block(0,-.8,2.65,1.25);
    const seating=product('dining-chair','Stuhl FOLD',.8,.45,1.15);
    chair(seating,0,0,Math.PI,true); chair(group,-.8,.45,Math.PI,true); chair(group,-.8,-2.02,0,true); chair(group,.8,-2.02,0,true);
    for(const z of [.45,-2.02]) for(const x of [-.8,.8]) block(x,z,.8,.8);
    const sideboard=product('sideboard-line','Sideboard LINE',0,-3.75,1.2);
    box(3.2,.72,.55,m.walnut,0,.52,0,sideboard,.025);
    for(let i=0;i<4;i++) box(.77,.66,.02,m.walnut,-1.2+i*.8,.52,.29,sideboard,.006);
    for(const x of [-1.35,1.35]) for(const z of [-.2,.2]) leg(x,z,.2,sideboard,m.metal);
    vase(-1.1,.9,0,sideboard,.72); books(sideboard,1,.9,0); block(0,-3.75,3.3,.65);
    pendant(-.75,-.8,2.35); pendant(.75,-.8,2.35);
    art(-.85,2.1,-4.12,2,1.2,1.35); art(.85,2.1,-4.12,1,1.2,1.35);
    plant(3.7,-2.5,1.35);
    const decor=product('decor-vase','Vase EARTH',3.4,.65,1.1); cylinder(.31,.36,.63,m.stone,0,.325,0,decor); vase(0,.65,0,decor,.95);
  } else {
    rug(0,-.6,4.2,4.6);
    const bed=product('bed-nera','Bett NERA',0,-1.9,1.15);
    box(2.4,.3,2.65,m.walnut,0,.3,0,bed,.08);
    box(2.25,.29,2.6,m.whiteLinen,0,.57,.02,bed,.15);
    box(2.65,1.25,.21,m.linen,0,.8,-1.27,bed,.11);
    box(2.3,.13,1.73,m.linen,0,.74,.42,bed,.1);
    box(2.32,.055,.75,m.olive,0,.82,.92,bed,.025);
    for(const x of [-.58,.58]) { const pillow=box(1.03,.21,.63,m.whiteLinen,x,.82,-.82,bed,.12); pillow.rotation.x=.1; const accent=box(.45,.25,.42,m.rust,x,.92,-.56,bed,.1); accent.rotation.x=.3; }
    block(0,-1.9,2.6,2.7);
    for(const x of [-1.85,1.85]) { box(.65,.48,.54,m.wood,x,.3,-2.63,group,.03); box(.61,.18,.02,m.wood,x,.38,-2.34,group,.005); }
    const lamp=product('lamp-orbit','Tischleuchte ORBIT',1.85,-2.63,1.3);
    cylinder(.17,.2,.05,m.brass,0,.58,0,lamp); cylinder(.018,.018,.32,m.brass,0,.75,0,lamp);
    const globe=mesh(new THREE.SphereGeometry(.23,32,24),m.glow,lamp); globe.position.set(0,1,0);
    const glow=new THREE.PointLight('#ffe5ba',6,3); glow.position.set(1.85,1.02,-2.63); group.add(glow);
    books(group,-1.85,.58,-2.63);
    art(-.65,2.22,-4.12,2,.85,1.12); art(.65,2.22,-4.12,1,.85,1.12);
    const chairObject=product('chair-arc','Sessel ARC',3.3,.6,1.2,-.7); chair(chairObject); block(3.3,.6,.9,.9);
    const bench=product('sideboard-line','Sideboard LINE',-3.5,-3.7,1.2);
    box(1.35,.75,.55,m.wood,0,.53,0,bench,.025); for(const x of [-.52,.52]) for(const z of [-.2,.2]) leg(x,z,.18,bench,m.metal); vase(0,.93,0,bench,.65);
    plant(3.75,-2.85,1.1); pendant(-2.6,.8,2.7);
  }
  group.updateMatrixWorld(true);
  return {group,anchors,collisions};
}
