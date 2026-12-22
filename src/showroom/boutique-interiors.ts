import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { Materials } from './materials';
import type { RoomScene } from './scene';
import { bakeParts, finish, mesh, painted, rod, softBox, v } from './product-geometry';
import { boutiqueProduct } from './boutique-products';
import { chainsaws } from '../data/boutiques';

const half=Math.PI/2,tau=Math.PI*2;
const products=[['tool-drill','Bosch','IXO 7'],['tool-saw','Bosch','PST 650'],['tool-sander','Bosch Professional','GEX 125-1 AE'],['tool-measure','Stanley','FATMAX PRO AutoLock']] as const;

function signMaterial(text:string,ink:string,font:string,background?:string){
  const map=painted(1024,176,c=>{
    if(background){c.fillStyle=background;c.fillRect(0,0,1024,176);}
    c.font=font;c.fillStyle=ink;c.textAlign='center';c.textBaseline='middle';c.fillText(text,512,94,978);
  });
  return new T.MeshBasicMaterial({map,transparent:!background,alphaTest:.03,depthWrite:!!background,toneMapped:false});
}
function punchboard(){
  const t=painted(256,256,c=>{
    c.fillStyle='#414640';c.fillRect(0,0,256,256);
    for(let i=0;i<8;i++)for(let j=0;j<8;j++){
      const x=16+i*32,y=16+j*32;
      c.fillStyle='#73786e';c.beginPath();c.arc(x,y+1.15,4.2,0,tau);c.fill();
      c.fillStyle='#222820';c.beginPath();c.arc(x,y-.8,4,0,tau);c.fill();
      c.fillStyle='#10140f';c.beginPath();c.arc(x,y,2.7,0,tau);c.fill();
    }
  });t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(10,2.7);
  return new T.MeshStandardMaterial({map:t,bumpMap:t,bumpScale:.0018,roughness:.55,metalness:.34});
}
export function workshop(m:Materials,saws:ReadonlyArray<T.Group|null>):RoomScene{
  const group=new T.Group(),fixed=new T.Group(),anchors:RoomScene['anchors']=[],collisions:RoomScene['collisions']=[];
  const bronze=finish('#938162',.30,.72),steel=finish('#929f9e',.34,.66);
  const graphite=finish('#303535',.55,.25),dark=finish('#242824',.67);
  const glow=new T.MeshBasicMaterial({color:new T.Color('#fff5df').multiplyScalar(2.2)});
  const tint=new T.MeshStandardMaterial({color:'#fff',roughness:.45,metalness:.12}),polished=new T.MeshStandardMaterial({color:'#fff',roughness:.25,metalness:.58});
  const cube=new T.BoxGeometry(1,1,1),soft=new RoundedBoxGeometry(1,1,1,1,.10),cyl=new T.CylinderGeometry(.5,.5,1,22),
    cap=new T.CylinderGeometry(.43,.5,1,24),screw=new T.CylinderGeometry(.5,.5,1,6);
  type Batch={matrices:T.Matrix4[],colors:T.Color[]};
  const batches=new Map<T.BufferGeometry,Map<T.Material,Batch>>(),pose=new T.Object3D();
  function instance(geo:T.BufferGeometry,mat:T.Material,color:string,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0){
    let mats=batches.get(geo);if(!mats){mats=new Map();batches.set(geo,mats);}let b=mats.get(mat);if(!b){b={matrices:[],colors:[]};mats.set(mat,b);}
    pose.position.set(x,y,z);pose.scale.set(w,h,d);pose.rotation.set(rx,ry,rz,'YXZ');pose.updateMatrix();b.matrices.push(pose.matrix.clone());b.colors.push(new T.Color(color));
  }
  function box(x:number,y:number,z:number,w:number,h:number,d:number,mat:T.Material,r=0){
    if(r)return softBox(fixed,w,h,d,r,mat,x,y,z);
    return mesh(fixed,new T.BoxGeometry(w,h,d),mat,x,y,z);
  }
  function floorBlock(x:number,z:number,w:number,d:number){collisions.push(new T.Box2(new T.Vector2(x-w/2-.22,z-d/2-.22),new T.Vector2(x+w/2+.22,z+d/2+.22)));}
  function sheet(x:number,y:number,z:number,w:number,h:number,material:T.Material,yaw=Math.PI){const plane=mesh(fixed,new T.PlaneGeometry(w,h),material,x,y,z);plane.rotation.y=yaw;return plane;}
  const shadowTex=painted(96,96,c=>{const a=c.createRadialGradient(48,48,1,48,48,47);a.addColorStop(0,'rgba(49,31,20,.62)');a.addColorStop(.54,'rgba(49,31,20,.33)');a.addColorStop(1,'rgba(49,31,20,0)');c.fillStyle=a;c.fillRect(0,0,96,96);});
  const ao=new T.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
  function shadow(x:number,z:number,w:number,d:number,y=.009){mesh(fixed,new T.PlaneGeometry(w,d),ao,x,y,z).rotation.x=-half;}
  const pickMaterial=new T.MeshBasicMaterial({visible:false});
  function pinTicket(id:string,maker:string,name:string,x:number,y:number,z:number,width:number,yaw:number){
    const texture=painted(640,188,c=>{
      c.fillStyle='#282d2a';c.fillRect(0,0,640,188);c.fillStyle='#cb5342';c.fillRect(0,0,9,188);
      c.fillStyle='#b8bdb0';c.font='bold 30px Arial';c.fillText(maker.toLocaleUpperCase('de-DE'),26,52,586);
      c.fillStyle='#fcf7e9';c.font='bold 58px Arial';c.fillText(name,24,132,594);
    });
    const tag=mesh(group,new T.PlaneGeometry(width,width*188/640),new T.MeshBasicMaterial({map:texture,toneMapped:false}),x,y,z);
    tag.rotation.y=yaw;tag.userData.productId=id;return tag;
  }
  function hero(product:typeof products[number],x:number,z:number,index:number){
    const [id,maker,name]=product,g=boutiqueProduct(id)!;
    const direction=x<0?-1:1,scale=id==='tool-measure'?2.37:1.75;
    g.scale.setScalar(scale);g.rotation.y=Math.PI+direction*(index<2?.28:.43);
    const socle=new T.Group();socle.userData.productId=id;group.add(socle);
    const h=index%2?.13:.105,surface=1.04;
    softBox(socle,.68,h,.51,.041,graphite,x,surface+h/2,z);softBox(socle,.648,.012,.48,.005,steel,x,surface+.010,z);
    const base=surface+h;g.position.set(x,base,z);g.userData.productId=id;group.add(g);
    const bounds=new T.Box3().setFromObject(g),size=bounds.getSize(new T.Vector3());
    // The fine parts of the tools are easy to miss between triangles on a small screen.
    const pick=new T.Mesh(cube,pickMaterial);pick.userData.productId=id;pick.name=name;bounds.getCenter(pick.position);
    pick.scale.set(Math.max(size.x+.054,.24),size.y+.052,Math.max(size.z+.053,.19));group.add(pick);
    shadow(x,z,.65,.44,base+.0015);
    anchors.push({id,label:maker+' '+name,object:g,position:v(x,base+size.y*.58,z)});
    pinTicket(id,maker,name,x-direction*.608,.86,z,.46,x<0?half:-half);
    if(index<2)pinTicket(id,maker,name,x,.868,6.684,.57,Math.PI);
  }
  function toolCase(x:number,y:number,z:number,w:number,h:number,d:number,color:string){
    instance(soft,tint,color,x,y+h*.47,z,w,h*.90,d);instance(cube,tint,'#262c29',x,y+h*.69,z,w*1.012,.013,d*1.012);
    for(const s of [-1,1])instance(soft,polished,'#a4a8a0',x+w*.31*s,y+h*.68,z-d*.506,.033,.040,.012);
    instance(soft,tint,'#252927',x,y+h+.021,z,w*.32,.025,.042);
    for(const q of [-1,1])instance(soft,tint,'#252927',x+w*.14*q,y+h,z,.026,.057,.044);
  }
  // The full-width workshop bench has a perforated steel backsplash, birch top and a tool rail.
  box(0,1.98,11.99,8.75,3.54,.19,dark,.061);
  sheet(0,2.07,11.885,8.36,2.02,punchboard());
  box(0,3.36,11.81,8.69,.62,.22,graphite,.055);
  sheet(0,3.365,11.692,3.44,.43,signMaterial('WERKZEUG','#fffcf4','bold 147px Arial'));
  for(const side of [-1,1]){box(side*2.85,3.34,11.684,1.70,.022,.021,bronze);box(side*4.16,2.13,11.86,.049,1.94,.054,steel);}
  box(0,3.051,11.67,8.56,.038,.16,bronze);box(0,3.025,11.64,8.4,.018,.058,glow);
  box(0,.460,11.65,8.28,.858,.71,graphite,.043);box(0,.936,11.54,8.57,.108,.98,m.wood,.035);
  box(0,.875,11.101,8.39,.021,.071,bronze);
  for(let i=0;i<7;i++)for(let j=0;j<3;j++){
    const x=-3.52+i*1.17,y=.215+j*.224;
    box(x,y,11.278,1.105,.206,.037,dark,.015);
    box(x,y+.057,11.242,.49,.024,.056,steel,.009);
  }
  floorBlock(0,11.65,8.55,.98);
  // Forged spanners, pliers and screwdrivers hang from individual hooks, in size order.
  for(let k=0;k<8;k++){
    const x=-3.69+k*.255,l=.34+k*.030;
    instance(soft,polished,'#a2a9a4',x,2.21-l*.45,11.774,.053,l,.022,0,0,-.045);
    const ring=mesh(fixed,new T.TorusGeometry(.051+k*.002,.016,5,16),steel,x,2.21,11.772);ring.rotation.z=.09;
    for(const s of [-1,1])instance(soft,polished,'#b8bcb4',x+s*.031,2.21-l,11.77,.028,.088,.022,0,0,s*.48);
    instance(cyl,polished,'#a79976',x,2.256,11.81,.024,.14,.024,half);
  }
  for(let k=0;k<6;k++){
    const x=-1.24+k*.24,y=1.88+(k%2)*.07;
    instance(cyl,polished,'#aab0a9',x,y+.24,11.768,.022,.35,.022);
    instance(cap,tint,k%2?'#203b32':'#963f32',x,y-.035,11.77,.089,.235,.082);
    instance(cyl,polished,'#aaa79a',x,y+.087,11.77,.065,.028,.065);
  }
  for(let k=0;k<5;k++){
    const x=.75+k*.30,y=2.16;
    for(const side of [-1,1]){
      instance(soft,tint,k%2?'#277262':'#af4739',x+side*.048,y-.12,11.767,.038,.25,.040,0,0,-side*.30);
      instance(soft,polished,'#b8bab1',x+side*.025,y+.075,11.77,.028,.15,.03,0,0,side*.26);
    }
    instance(cyl,polished,'#777c72',x,y,11.751,.048,.045,.048,half);
  }
  // A compact bench vice and stacked carry cases occupy the ends of the bench.
  box(2.94,1.075,11.47,.36,.15,.31,graphite,.036);box(2.94,1.22,11.47,.29,.26,.23,m.olive,.045);
  for(const x of [2.78,3.13]){box(x,1.32,11.46,.12,.17,.30,graphite,.023);box(x,1.417,11.46,.125,.043,.31,steel,.009);}
  rod(fixed,v(3.12,1.216,11.46),v(3.32,1.216,11.46),.026,steel);rod(fixed,v(3.31,1.11,11.46),v(3.31,1.34,11.46),.010,steel);
  toolCase(-2.87,.99,11.46,.55,.23,.33,'#315647');toolCase(-2.18,.99,11.46,.48,.20,.31,'#56657a');
  for(const side of [-1,1]){
    for(const bay of [4.1,8.35]){
      const x=side*4.32,z=bay;
      box(side*4.54,1.68,z,.14,2.63,3.57,graphite,.040);
      for(const dz of [-1.70,0,1.70])box(side*4.36,1.57,z+dz,.14,2.73,.060,bronze,.013);
      for(let shelf=0;shelf<3;shelf++){
        const y=.58+shelf*.78;
        box(x,y,z,.58,.055,3.56,m.wood,.016);box(x-side*.268,y-.033,z,.043,.043,3.54,steel);
        for(let i=0;i<4;i++){const cz=z-1.22+i*.81;toolCase(x,y+.032,cz,.31,.26,.55,['#355a49','#626b68','#465568','#596950'][(i+shelf)%4]);}
      }
      floorBlock(x,z,.58,3.56);
    }
  }
  // Paired rear islands present the four hero objects and leave the centre aisle open.
  for(const side of [-1,1]){
    const x=side*1.74,z=8.38,w=1.22,d=3.36;
    shadow(x,z,w+1.05,d+.48);floorBlock(x,z,w,d);
    box(x,.119,z,w-.19,.20,d-.22,dark,.044);box(x,.504,z,w-.083,.651,d-.10,graphite,.040);
    box(x,.879,z,w-.012,.100,d-.007,dark,.027);box(x,.988,z,w,.104,d,m.wood,.041);
    for(const front of [-1,1])for(let row=0;row<2;row++){
      const fy=.35+row*.239;box(x,fy,z+front*(d*.5-.034),w-.19,.210,.032,dark,.011);
      box(x,fy+.045,z+front*(d*.5-.005),.54,.020,.032,steel,.007);
    }
    for(let k=0;k<3;k++){
      const wz=z-.96+k*.96;box(x-side*.581,.512,wz,.033,.55,.855,dark,.010);
      box(x-side*.610,.654,wz,.032,.025,.41,steel,.007);
    }
    for(const dz of [-1.52,1.52])for(const sx of [-.50,.50])instance(screw,polished,'#a4a19a',x+sx,1.0406,z+dz,.031,.003,.031);
  }

  // A pair of lit, freestanding forestry displays. The two guide bars
  // are shown at the same scale for a direct length comparison.
  const orange=finish('#ff6812',.30,.13),black=finish('#1e2121',.46,.21);
  const loader=new T.TextureLoader();
  const refresh=()=>{
    (group as T.Object3D<T.Object3DEventMap & {assetsready:{}}>).dispatchEvent({type:'assetsready'});
  };
  const forest=loader.load('/images/stihl-wald.jpg',refresh),logo=loader.load('/brand/stihl.svg',refresh);
  for(const t of [forest,logo]){t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;}
  const panorama=new T.MeshBasicMaterial({map:forest,color:'#dad9ca'});
  const sign=new T.MeshBasicMaterial({map:logo,color:new T.Color(1.38,1.30,1.28)});
  // Suspended lightbox with factory orange end caps and a luminous lower lip.
  for(const x of [-.88,.88])rod(fixed,v(x,3.81,5.08),v(x,4.36,5.08),.016,steel);
  box(0,3.384,5.08,2.184,.976,.174,black,.03);
  sheet(0,3.384,4.986,2.11,.923,sign);sheet(0,3.384,5.174,2.11,.923,sign,0);
  box(0,2.895,5.08,2.025,.012,.124,glow);
  chainsaws.forEach((product,i)=>{
    const side=i?-1:1, x=side*1.81,z=4.72;
    const {id}=product;
    const w=2.19,d=1.24;
    floorBlock(x,z+.20,w,d+.40);shadow(x,z+.15,w+.8,d+.95);
    box(x,.12,z,w-.19,.205,d-.18,black,.041);
    box(x,.225,z,w-.134,.023,d-.10,glow,.008);
    box(x,.607,z,w-.015,.744,d-.016,graphite,.034);
    box(x,.998,z,w+.025,.095,d+.015,m.wood,.032);
    for(const edge of [-1,1]){
      box(x+edge*1.071,.60,z-.617,.016,.70,.019,orange);
      box(x+edge*1.019,1.907,z+.79,.054,2.61,.07,black);
    }
    box(x,1.912,z+.816,2.12,2.63,.085,black,.025);
    sheet(x,2.069,z+.761,2.036,2.194,panorama);
    box(x,3.213,z+.597,2.13,.061,.55,graphite,.014);
    box(x,3.178,z+.379,1.99,.018,.051,glow);
    // Fine-grain rubber mat and orange witness line under the powerhead.
    box(x,1.062,z,1.98,.034,.864,black,.012);
    box(x,1.062,z-.433,1.91,.013,.005,orange);
    const size=1.36;
    const object=saws[i]??new T.Group();
    object.name=product.maker+' '+product.name;
    object.userData.productId=id;
    if(!saws[i]){
      const photo=loader.load('/catalog/'+id+'.webp');photo.colorSpace=T.SRGBColorSpace;
      mesh(object,new T.PlaneGeometry(1.04,.69),new T.MeshBasicMaterial({map:photo}),0,.36,0);
    }
    object.position.set(x,1.08,z);object.scale.setScalar(size);
    object.rotation.y=Math.PI+side*.152;group.add(object);
    const hit=mesh(group,cube,pickMaterial,x,1.278,z);hit.scale.set(i?1.46:1.62,.415,.464);
    hit.rotation.y=object.rotation.y;hit.userData.productId=id;
    shadow(x,z,1.88,.71,1.081);
    anchors.push({id,label:object.name,object,position:v(x,1.616,z)});
    const panel=painted(1024,262,c=>{
      c.fillStyle='#212424';c.fillRect(0,0,1024,262);
      c.fillStyle='#ff791c';c.fillRect(0,10,10,242);
      c.textBaseline='middle';
      c.font='bold 34px Arial';c.fillText('STIHL    /    AKKU-MOTORSÄGE',49,59);
      c.fillStyle='#faf9f5';c.font='bold 70px Arial';c.fillText('MSA 600 C-O',46,145);
      c.font='32px Arial';c.fillStyle='#dddeda';
      c.fillText(i?'Light 06   ·   Vergleichsmodell':'Rollomatic ES Light   ·   72 V',49,217);
      c.fillStyle='#ff822d';c.font='bold 115px Arial';c.fillText(i?'50':'63',701,133);
      c.fillStyle='#fff';c.font='bold 45px Arial';c.fillText('cm',852,151);
    });
    const plate=mesh(group,new T.PlaneGeometry(1.91,.489),new T.MeshBasicMaterial({map:panel}),x,.608,z-.625);
    plate.rotation.y=Math.PI;plate.userData.productId=id;
  });
  products.forEach((product,i)=>hero(product,i%2?1.74:-1.74,i<2?7.43:9.34,i));
  bakeParts(fixed);fixed.traverse(o=>{if(o instanceof T.Mesh&&(o.material===ao||o.material===glow||o.material.transparent))o.castShadow=false;});
  group.add(fixed);
  for(const [geo,mats] of batches)for(const [mat,b] of mats){
    const part=new T.InstancedMesh(geo,mat,b.matrices.length);
    b.matrices.forEach((transform,i)=>{part.setMatrixAt(i,transform);part.setColorAt(i,b.colors[i]);});
    part.computeBoundingSphere();part.receiveShadow=true;part.castShadow=false;group.add(part);
  }
  return {group,anchors,collisions};
}
