import * as T from 'three';
import { bakeParts, curve, finish, mesh, oval, painted, round, softBox, v } from './product-geometry';
import { createOttoProduct } from './otto-products';
import { createKitchenProduct } from './kitchen-products';
import { buildElectronicsProduct } from './electronics-scene';
import { addAudioWall } from './audio-wall';
import { addRedLounge } from './red-lounge';
import { oliveTree } from './olive-tree';
import { indoorTree } from './loft-props';
import { oakFinish } from './flagship-architecture-materials';
import { shopLabel } from './shop-label';
import { byId } from '../data/store';
import type { RoomScene } from './scene';
import type { Materials } from './materials';

export function storeDisplays(m:Materials) {
  const group=new T.Group<T.Object3DEventMap & {assetsready:{}}>(), fittings=new T.Group();
  const anchors:RoomScene['anchors']=[],collisions:RoomScene['collisions']=[];
  const enamel=finish('#b90621',.29), sand=finish('#efe7dd',.43),steel=finish('#b8b2ad',.19,.83);
  const strip=new T.MeshBasicMaterial({color:'#fff1d2',toneMapped:false});
  const timber=oakFinish(()=>group.dispatchEvent({type:'assetsready'}));
  const ao=painted(128,128,c=>{
    const g=c.createRadialGradient(64,64,5,64,64,64);
    g.addColorStop(0,'rgba(39,23,10,.79)');g.addColorStop(.58,'rgba(39,23,10,.33)');g.addColorStop(1,'rgba(39,23,10,0)');
    c.fillStyle=g;c.fillRect(0,0,128,128);
  });
  const shade=new T.MeshBasicMaterial({map:ao,transparent:true,depthWrite:false});
  function shadow(x:number,z:number,w:number,d:number,y=.012){
    const floor=mesh(fittings,new T.PlaneGeometry(w,d),shade,x,y,z);
    floor.rotation.x=-Math.PI/2;
  }
  function block(x:number,z:number,w:number,d:number) {
    collisions.push(new T.Box2(new T.Vector2(x-w/2-.23,z-d/2-.23),new T.Vector2(x+w/2+.23,z+d/2+.23)));
    shadow(x,z,w+1.65,d+1.65);
  }
  function box(x:number,y:number,z:number,w:number,h:number,d:number,mat:T.Material,r=0) {
    if(r) return softBox(fittings,w,h,d,r,mat,x,y,z);
    return mesh(fittings,new T.BoxGeometry(w,h,d),mat,x,y,z);
  }
  function product(id:string,obj:T.Group,x:number,z:number,base:number,yaw:number,scale=1) {
    const item=byId.get(id)!;
    obj.rotation.y=yaw;obj.scale.setScalar(scale);
    const bounds=new T.Box3().setFromObject(obj);
    const center=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3());
    obj.position.set(x-center.x,base-bounds.min.y,z-center.z);
    group.add(obj);
    anchors.push({id,label:item.maker+' '+item.name,object:obj,position:v(x,base+size.y*.61,z)});
    shadow(x,z,size.x*1.57,size.z*1.66,base+.003);
  }
  // Rounded profiles keep the veneer and the under-counter light continuous around each end.
  const quartz=finish('#faf0e3',.21,.06), bronze=finish('#533728',.3,.55);
  function island(x:number,z:number,w:number,sub:string,tone:T.Material,turn=false) {
    block(x,z,turn?1.53:w,turn?w:1.53);
    const r=.57;
    const contour=(inset:number)=>{
      const s=new T.Shape(),dx=w/2-r,dz=.765-r,rad=r-inset;
      s.moveTo(dx+rad,dz);
      s.absarc(dx,dz,rad,0,Math.PI/2,false);
      s.absarc(-dx,dz,rad,Math.PI/2,Math.PI,false);
      s.absarc(-dx,-dz,rad,Math.PI,1.5*Math.PI,false);
      s.absarc(dx,-dz,rad,1.5*Math.PI,Math.PI*2,false);
      s.closePath();return s;
    };
    function band(y:number,h:number,inset:number,mat:T.Material,bevel=.004) {
      const geo=new T.ExtrudeGeometry(contour(inset+bevel),{depth:h-2*bevel,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2,curveSegments:12});
      geo.rotateX(-Math.PI/2);
      if(turn)geo.rotateY(-Math.PI/2);
      // Normalize UVs to run the grain vertically on the curved joinery.
      const uv=geo.attributes.uv;
      for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getY(i),uv.getX(i));
      mesh(fittings,geo,mat,x,y+bevel,z);
    }
    band(.01,.14,.155,m.darkWood);
    band(.15,.024,.094,strip);
    band(.174,.665,.088,tone);
    const outline=contour(.083);
    const count=Math.floor(outline.getLength()/.048);
    for(const p of outline.getSpacedPoints(count).slice(0,-1)){
      round(fittings,.013,.013,.652,tone,x+(turn?p.y:p.x),.507,z+(turn?p.x:-p.y),8);
    }
    band(.839,.022,.051,strip);
    band(.861,.189,0,turn?bronze:quartz,.012);
    shopLabel(group,sub,'OTTO WORLD',x+(turn?.702:0),.535,z+(turn?0:.702),1.27,turn?Math.PI/2:0,undefined,true);
  }
  const lounge=new T.Group();
  addRedLounge(lounge,m);
  group.add(lounge);
  anchors.push({id:'otto-sofa',label:'Modulsofa Elbe',object:lounge,position:v(17.78,.74,.12)});
  block(17,.215,5.76,2.53);
  addAudioWall(group,m);
  block(13.45,9.94,.56,3.7);
  const olive=oliveTree(m);
  for(const [x,z,height,angle] of [[14.08,6.98,5.52,.2],[20.7,-2.36,3.83,-1.7],[24.67,10,4.35,2.96]]){
    const tree=olive.clone(); tree.rotation.y=angle; tree.scale.setScalar(height/4.65);
    tree.position.set(x,0,z);group.add(tree);block(x,z,1.37,1.37);
  }
  // Twin launch tables, with a clear 3.2 m sightline down the middle.
  island(14.38,10.28,4.11,'Audio & Gaming',bronze,true);
  island(21.1,10.48,4.79,'Frühstück',timber);
  const tech=['mouse','console','speaker','headphones'] as const;
  const kitchen=['kitchen-artisan','kitchen-dedica','kitchen-kettle','kitchen-toaster'];
  for(const [ids,x] of [[tech,14.38],[['kitchen-artisan-red',...kitchen.slice(1)],21.1]] as const) {
    for(const [i,id] of ids.entries()) {
      const isTech=x<17;
      const px=isTech?x+.057:x-1.74+1.16*i;
      const pz=isTech?8.85+i*.913:10.46;
      const model=isTech?buildElectronicsProduct(tech[i],m):createKitchenProduct(id);
      const h=i%2===0?.116:.038;
      if(id==='headphones') {
        round(fittings,.22,.245,.044,m.metal,px,1.072,pz,48);
        round(fittings,.018,.018,.47,m.brass,px,1.311,pz,24);
        round(fittings,.031,.031,.162,m.metal,px,1.549,pz,24).rotation.x=Math.PI/2;
        product(id,model,px,pz,1.151,.68,1.58);
      }else{
        const plinth=isTech || i>1;
        if(plinth)box(px,1.05+h/2,pz,.78,h,.74,isTech?m.black:sand,.025);
        product(id,model,px,pz,plinth?1.05+h:1.05,isTech?Math.PI/2:i===0?1.29:.16*(1.5-i),isTech?1.32:1.19);
      }
      const p=byId.get(id)!;
      if(isTech)shopLabel(group,p.name,p.maker,x+.77,.952,pz,.52,Math.PI/2,id);
      else shopLabel(group,p.name,p.maker,px,.951,11.248,.52,0,id);
    }
  }
  // Porcelain demitasses, a ceramic vase with olive stems and a pair of silk drum pendants.
  const porcelain=finish('#fff7e7',.18);
  for(const [x,z] of [[20.78,10.93],[21.03,10.91],[21.19,10.77]]){
    round(fittings,.102,.089,.014,porcelain,x,1.058,z,32);
    round(fittings,.058,.042,.093,porcelain,x,1.11,z,32);
    round(fittings,.052,.052,.002,m.earth,x,1.157,z,32);
    mesh(fittings,new T.TorusGeometry(.026,.007,8,24),porcelain,x+.059,1.117,z);
  }
  const vx=19.88,vz=10.6;
  oval(fittings,vx,1.186,vz,.101,.15,.101,m.stone);
  round(fittings,.056,.073,.064,m.stone,vx,1.33,vz,28);
  for(let i=0;i<9;i++){
    const dx=Math.cos(i*2.4)*.17,dz=Math.sin(i*2.4)*.17,h=.24+(i%3)*.07;
    curve(fittings,[v(vx,1.34,vz),v(vx+dx*.6,1.34+h*.6,vz+dz*.6),v(vx+dx,1.34+h,vz+dz)],.003,m.earth);
    for(let j=2;j<=6;j++){
      const t=j/6;
      const l=oval(fittings,vx+dx*t,1.34+h*t,vz+dz*t,.018,.049,.008,m.olive);
      l.rotation.set(0,i,(-1)**j*.82);
    }
  }
  const silk=new T.MeshStandardMaterial({color:'#fff7ed',roughness:.72,emissive:'#ffcf90',emissiveIntensity:.47});
  strip.color.multiplyScalar(2.12);
  for(const [x,z,y,r] of [[19.84,10.54,2.71,.59],[21.48,10.57,2.58,.44],[23.16,10.37,2.75,.41]]){
    round(fittings,.012,.012,8-y,m.brass,x,(8+y)/2,z,12);
    round(fittings,r,r,.332,silk,x,y,z,60);
    round(fittings,r+.003,r+.003,.018,m.brass,x,y+.165,z,60);
    round(fittings,r+.003,r+.003,.02,strip,x,y-.166,z,60);
  }
  // Full-height kitchen wall. Fluted walnut, recessed sink, induction hob, two ovens, pantry.
  block(27.29,6.8,1.36,17.35);
  box(27.42,1.65,6.8,.85,3.3,17.35,m.walnut);
  box(26.97,.515,6.8,.84,.85,17.25,timber);
  box(26.948,.993,6.8,.99,.106,17.35,m.stone,.025);
  for(let i=0;i<22;i++){
    const z=-1.38+i*.778;
    box(26.53,.506,z,.05,.79,.764,i%6===0?m.walnut:timber,.015);
    box(26.49,.829,z,.07,.022,.49,m.brass);
    box(26.83,2.77,z,.50,1.04,.768,sand,.018);
  }
  box(26.651,2.225,6.8,.062,.025,17.08,strip);
  for(const z of [-.65,14.4]) {
    box(26.67,1.67,z,.72,3.31,1.85,m.darkWood,.043);
    for (const y of [.72,1.67]) {
      box(26.27,y,z,.085,.89,1.54,m.black,.027);
      box(26.217,y-.068,z,.02,.56,1.30,m.metal);
      box(26.16,y+.23,z,.09,.055,1.33,steel,.025);
      for(const off of [-.51,.51]) round(fittings,.045,.045,.04,steel,26.2,y+.354,z+off).rotation.z=Math.PI/2;
    }
  }
  box(26.96,1.052,7.2,.61,.015,1.69,steel);
  box(26.95,1.061,7.2,.53,.012,1.54,m.metal);
  curve(fittings,[v(27.26,1.05,7.2),v(27.26,1.48,7.2),v(27.17,1.55,7.2),v(26.95,1.55,7.2),v(26.92,1.46,7.2)],.024,steel);
  box(26.89,1.055,3.37,.68,.018,1.18,m.black);
  for(const z of [3.1,3.65])round(fittings,.224,.224,.01,steel,26.89,1.07,z,42);
  for(const z of [1.32,5.2,9.3,12.4]) {
    for(let i=0;i<4;i++){
      const n=z+i*.26;
      round(fittings,.102,.107,.18+.07*(i%3),i===2?m.olive:sand,26.88,1.14+.035*(i%3),n);
      round(fittings,.105,.105,.035,m.walnut,26.88,1.25+.07*(i%3),n);
    }
  }
  island(22.46,2.1,5.27,'Küchenstudio',timber);
  for(const [i,id] of kitchen.entries()){
    const x=20.58+i*1.23;
    product(id,createKitchenProduct(id),x,2.05,1.052,.08);
    shopLabel(group,byId.get(id)!.name,byId.get(id)!.maker,x,.971,2.871,.57,0,id);
    if(i===0)continue; // Leave the gift area and the path around the fir clear.
    // Stacked retail boxes with the brand and matching artwork printed on each face.
    const texture=new T.TextureLoader().load('/catalog/'+id+'.webp',()=>group.dispatchEvent({type:'assetsready'}));
    texture.colorSpace=T.SRGBColorSpace;
    const face=new T.MeshBasicMaterial({map:texture,toneMapped:false});
    for(let row=0;row<2;row++)for(const dz of [0,.49]){
      const z=5.77+dz;
      box(x,.223+row*.444,z,1.13,.436,.466,sand,.012);
      mesh(fittings,new T.PlaneGeometry(.53,.4),face,x,.22+row*.444,z+.235);
      box(x-.49,.22+row*.444,z+.236,.053,.432,.002,enamel);
    }
  }
  block(23.04,6.006,3.62,1.02);
  // A second staged seating group and reading lamps in the window.
  box(11.76,.013,4.35,6.85,.022,4.5,m.rug,.01);
  product('otto-sofa',createOttoProduct('otto-sofa'),11.64,3.07,.028,.03);
  block(11.64,3.07,3.16,1.11);
  product('otto-table',createOttoProduct('otto-table'),11.75,4.85,.028,0);
  block(11.75,4.85,1.72,.84);
  product('otto-chair',createOttoProduct('otto-chair'),14,5.12,.028,-.99);
  block(14,5.12,1.14,1.15);
  product('otto-lamp',createOttoProduct('otto-lamp'),9.32,3.17,.028,Math.PI);
  block(9.32,3.17,.92,.6);
  // Repeated bronze ceiling drops & luminous opal glass rings.
  for(const [x,z,r,h] of [[22.5,3.31,1.7,3.8],[11.74,4.35,1.7,3.8]]) {
    for(const angle of [0,2.094,4.188])round(fittings,.012,.012,7.91-h,m.metal,x+Math.cos(angle)*r,(7.91+h)/2,z+Math.sin(angle)*r,8);
    for(const [offset,width,material] of [[0,.047,m.brass],[-.052,.035,strip]] as const){
      mesh(fittings,new T.TorusGeometry(r,width,10,72),material,x,h+offset,z).rotation.x=Math.PI/2;
    }
  }
  const plants=[[9.22,12.06,3.68],[24.75,12.05,3.8],[12.04,-3.15,3.94],[7.54,6.76,2.64],[25.56,1.22,2.52]];
  const palm=indoorTree(2.6,true);
  for(const [x,z,h] of plants){
    const plant=(h<3?palm:olive).clone();
    plant.position.set(x,0,z);plant.scale.setScalar(h/(h<3?2.6:4.65));plant.rotation.y=x;
    group.add(plant);
    block(x,z,1.37,1.37);
  }

  // A trio of display plinths in front of the side wall.
  for(const [i,z] of [5.1,5.92,6.74].entries()){
    const h=1+i*.16;
    round(fittings,.39,.39,h,i===1?enamel:m.stone,6.63,h/2,z,32);
    oval(fittings,6.63,h+.165,z,.158,.18,.16,i===1?sand:m.olive);
    round(fittings,.065,.09,.17,i===1?sand:m.olive,6.63,h+.31,z);
  }
  block(6.6,5.92,.88,2.46);
  bakeParts(fittings);
  fittings.traverse(o=>{if(o instanceof T.Mesh && (o.material===shade||o.material===strip)){o.castShadow=false;o.raycast=()=>{};}});
  group.add(fittings);
  return {group,anchors,collisions};
}
