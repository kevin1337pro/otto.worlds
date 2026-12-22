import * as THREE from 'three';
import { bakeParts, curve, finish, mesh, oval, painted, rod, round, softBox, v } from './product-geometry';
import type { ElectronicsId } from '../data/electronics';
import { buildAccessory, isAccessory } from './accessory-models';
import { contactFloor, honedStone } from './department-finishes';
import { shopLabel } from './shop-label';

type DisplayId = ElectronicsId | 'brio-100' | 't7-shield' | 'stream-deck-mini';
import { dealerGate, doorHalfWidth, doorHeight } from './atelier-walk';
import type { Materials } from './materials';
import type { RoomScene } from './scene';

function screenMaterial(gaming: boolean) {
  const map = painted(512, 288, c => {
    const sky = c.createLinearGradient(0,0,490,288);
    sky.addColorStop(0,gaming?'#101a2c':'#210d18');sky.addColorStop(.52,gaming?'#08152b':'#12070e');sky.addColorStop(1,'#08080c');
    c.fillStyle=sky;c.fillRect(0,0,512,288);
    // Fine strands follow both faces of a fold in the luminous ribbon.
    for(let i=0;i<75;i++) {
      const t=i/74,light=Math.sin(t*Math.PI)**1.4;
      const tint=c.createLinearGradient(0,0,512,0);
      tint.addColorStop(0,gaming?'#29354c':'#54182d');
      tint.addColorStop(.43,gaming?`rgb(${27+55*light},${66+100*light},${104+103*light})`:`rgb(${105+120*light},${12+39*light},${35+46*light})`);
      tint.addColorStop(1,gaming?'#354657':'#731932');
      c.strokeStyle=tint;c.lineWidth=1.6;c.beginPath();c.moveTo(-8,69+29*t);
      c.bezierCurveTo(119,87+14*t,153,84+80*t,259,155+41*t);
      c.bezierCurveTo(345,212+31*t,419,221-30*t,525,118-18*t);c.stroke();
    }
  });
  return new THREE.MeshBasicMaterial({map, toneMapped: false});
}

/** Illustrative showroom units. The same geometry is used on the shelf and in the close-up. */
export function buildElectronicsProduct(id:ElectronicsId,m:Materials):THREE.Group {
  const g=new THREE.Group();g.name=id;g.userData.productId=id;
  const polymer=finish('#26292e',.47,.12);
  if (id==='headphones') {
    const cushion=finish('#1b1b1e',.83), sliders=finish('#62656a',.3,.65);
    const band:THREE.Vector3[]=[];
    for(let i=0;i<=14;i++){const a=i*Math.PI/14;band.push(v(Math.cos(a)*.115,.135+Math.sin(a)*.138,-.005));}
    curve(g,band,.0095,polymer);curve(g,band.slice(2,-2),.015,cushion);
    for(const side of [-1,1]) {
      const ear=new THREE.Group();ear.position.set(.105*side,.086,0);ear.rotation.z=-side*.12;g.add(ear);
      const padding=oval(ear,-.015*side,0,0,.024,.082,.058,cushion);padding.rotation.y=side*.09;
      oval(ear,.009*side,.001,-.003,.025,.078,.055,polymer);
      oval(ear,.027*side,.007,-.004,.009,.060,.042,polymer);
      rod(g,v(.115*side,.143,-.006),v(.113*side,.152,-.036),.0055,sliders);
      rod(g,v(.113*side,.152,-.036),v(.112*side,.118,-.052),.0052,polymer);
      const pivot=round(ear,.009,.009,.007,sliders,side*.027,.035,-.026,20);pivot.rotation.z=Math.PI/2;
    }
  } else if(id==='speaker'){
    const weave=painted(128,64,c=>{
      c.fillStyle='#383a3e';c.fillRect(0,0,128,64);
      for(let y=0;y<64;y+=4)for(let x=0;x<128;x+=4){
        c.fillStyle=(y%8===0)?'#51545a':'#1e1f21';c.fillRect(x+(y%8===0?0:2),y,2,2);
      }
    });weave.wrapS=weave.wrapT=THREE.RepeatWrapping;weave.repeat.set(4,2);
    const grille = new THREE.MeshStandardMaterial({map:weave,roughness:.91});
    const trim=finish('#41434a',.55,.16),accent=finish('#bd4235',.54), dark=m.black;
    const body=round(g,.067,.067,.235,grille,0,.067,0,48);body.rotation.z=Math.PI/2;
    for(const s of [-1,1]){
      for(const [x,r,h,material] of [[.119,.068,.013,polymer],[.125,.060,.005,trim],[.128,.050,.004,dark]] as const){
        const cap=round(g,r,r,h,material,s*x,.067,0,40);cap.rotation.z=Math.PI/2;
      }
    }
    softBox(g,.15,.01,.055,.004,polymer,0,.0055,.001);
    const badge=painted(192,85,c=>{c.fillStyle='#383a3e';c.fillRect(0,0,192,85);c.font='bold 63px sans-serif';c.fillStyle='#dad9d5';c.textAlign='center';c.fillText('JBL',96,67);});
    mesh(g,new THREE.PlaneGeometry(.071,.032),new THREE.MeshStandardMaterial({map:badge,roughness:.8}),0,.072,.0675);
    softBox(g,.008,.005,.019,.002,accent,-.047,.134,0);
    softBox(g,.021,.005,.006,.002,accent,-.047,.134,0);
    softBox(g,.019,.005,.006,.002,trim,.047,.134,0);
    const strap=[v(.092,.123,-.035),v(.14,.13,-.046),v(.163,.114,-.064),v(.157,.101,-.071),v(.122,.106,-.056),v(.102,.119,-.044)];
    curve(g,strap,.0033,polymer);
  } else if(id==='mouse'){
    // Offset sections create the thumb rest and the elevated right-handed palm.
    const shell=new THREE.BufferGeometry(),pos:number[]=[],n=36;
    const rings:number[][]=[];
    for(const [h,rx,rz,cx,cz] of [[.002,.051,.079,-.007,0],[.011,.055,.083,-.006,0],[.027,.053,.083,-.003,0],[.047,.046,.074,.004,-.001],[.061,.037,.057,.007,-.010],[.067,.018,.035,.010,-.013],[.068,.002,.005,.011,-.015]]){
      const ring:number[]=[];
      for(let i=0;i<n;i++){const a=i*Math.PI*2/n,ca=Math.cos(a),sa=Math.sin(a);
        const thumb=Math.max(0,-ca)*Math.max(0,1-h/.04)*.015;
        ring.push(cx+rx*ca-thumb,h,cz+rz*sa);}
      rings.push(ring);
    }
    for(let row=1;row<rings.length;row++)for(let j=0;j<n;j++){
      const a=j*3,b=((j+1)%n)*3,lo=rings[row-1],hi=rings[row];
      for(const [r,k] of [[lo,a],[hi,a],[lo,b],[hi,a],[hi,b],[lo,b]] as const)pos.push(r[k],r[k+1],r[k+2]);
    }
    shell.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));shell.computeVertexNormals();
    shell.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(pos.length/3*2),2));mesh(g,shell,polymer);
    const wheel=round(g,.014,.014,.013,m.metal,.006,.057,.035);wheel.rotation.z=Math.PI/2;
    for(let i=0;i<11;i++){const a=i*Math.PI*2/11;rod(g,v(-.001,.057+Math.sin(a)*.013,.035+Math.cos(a)*.013),v(.013,.057+Math.sin(a)*.013,.035+Math.cos(a)*.013),.0011,m.brass);}
    softBox(g,.009,.003,.014,.0012,m.black,.006,.068,.005);
    curve(g,[v(.007,.06,.049),v(.006,.055,.058),v(.006,.042,.077)],.001, m.black);
    const thumb=round(g,.010,.010,.027,m.metal,-.044,.033,.005);thumb.rotation.x=Math.PI/2;
  } else if(id==='keyboard'){
    const base=finish('#42474d',.68), keys=finish('#53595e',.69),paired=finish('#d0bc49',.65);
    softBox(g,.338,.019,.132,.008,base,0,.0095,0);
    const orders=[14,14,13,12,10];
    for(let row=0;row<orders.length;row++){
      const z=-.046+row*.023, count=orders[row];
      for(let i=0;i<count;i++){
        if(row===4 && i>=3 && i<=6)continue;
        const x=(i-(count-1)/2)*.0224;
        round(g,.0095,.01,.004,row===0&&i>=1&&i<=3?paired:keys,x,.021,z,18);
      }
    }
    softBox(g,.09,.005,.019,.0025,keys,-.01,.021,.046);
    const print=painted(1024,400,c=>{
      c.clearRect(0,0,1024,400);c.textAlign='center';c.textBaseline='middle';c.font='22px sans-serif';
      const labels=[['esc','1','2','3','F4','F5','F6','F7','F8','F9','F10','−','+','⌫'],Array.from('1234567890-+=↵'),Array.from('QWERTZUIOPÜ+↵'),Array.from('ASDFGHJKLÖÄ↵'),['fn','alt','⌘','','','','','◀','▼','▶']];
      for(let row=0;row<orders.length;row++)for(let i=0;i<orders[row];i++){
        const x=(i-(orders[row]-1)/2)*.0224,z=-.046+row*.023;
        c.fillStyle=row===0&&i>=1&&i<=3?'#3e3a21':'#e6e6df';
        c.fillText(labels[row][i]??'',(x/.338+.5)*1024,(z/.132+.5)*400);
      }
    });
    const ink=new THREE.MeshBasicMaterial({map:print,transparent:true,depthWrite:false});
    const top=mesh(g,new THREE.PlaneGeometry(.338,.132),ink,0,.0236,0);top.rotation.x=-Math.PI/2;
  } else if(id==='console'){
    const white=finish('#dddcd6',.48),buttons=finish('#33373b',.49);
    softBox(g,.194,.108,.018,.007,polymer,0,.055,0);
    const disp=mesh(g,new THREE.PlaneGeometry(.184,.1),screenMaterial(true),0,.055,.0092);disp.name='OLED';
    for(const side of [-1,1]){
      softBox(g,.042,.108,.021,.009,white,.115*side,.055,0);
      const thumbY=side<0?.072:.040;
      const axis=round(g,.012,.012,.005,buttons,.117*side,thumbY,.012);axis.rotation.x=Math.PI/2;
      const rim=round(g,.009,.009,.004,m.black,.117*side,thumbY,.016);rim.rotation.x=Math.PI/2;
      for(let j=0;j<4;j++){
        const theta=j*Math.PI/2;const face=round(g,.0045,.0045,.0025,buttons,.116*side+Math.cos(theta)*.009, (side<0?.036:.074)+Math.sin(theta)*.009,.0115);
        face.rotation.x=Math.PI/2;
      }
    }
    const kick=softBox(g,.145,.007,.066,.002,polymer,0,.024,-.032);kick.rotation.x=.75;
  } else if(id==='monitor'){
    const edge=finish('#191c22',.38),red=finish('#b6403c',.66);
    const a=rod(g,v(0,.021,-.017),v(-.147,.005,.088),.009,edge);
    rod(g,v(0,.021,-.017),v(.147,.005,.088),.009,edge);a.name='Standfuß';
    rod(g,v(0,.018,-.017),v(0,.247,-.042),.018,polymer);
    rod(g,v(0,.205,-.035),v(0,.244,0),.022,polymer);
    softBox(g,.49,.279,.021,.006,edge,0,.261,0);
    mesh(g,new THREE.PlaneGeometry(.477,.2645),screenMaterial(false),0,.263,.0108);
    const out=round(g,.071,.071,.014,polymer,0,.255,-.015);out.rotation.x=Math.PI/2;
    const halo=mesh(g,new THREE.TorusGeometry(.066,.0032,6,48),red,0,.255,-.023);
    halo.name='Gehäusering';
  }
  bakeParts(g);
  return g;
}

function lettering(title:string,small:string,dark=true) {
  const map = painted(768,208,c=>{
    c.fillStyle=dark?'#22252c':'#d8d9d6';c.fillRect(0,0,768,208);
    c.fillStyle='#e80023';c.fillRect(0,0,15,208);
    c.fillStyle=dark?'#cacdd1':'#42464b';c.font='bold 26px sans-serif';c.fillText(small,40,51,690);
    c.fillStyle=dark?'#faf7ed':'#26292e';c.font='bold 83px sans-serif';c.fillText(title,37,151,705);
  });
  return new THREE.MeshBasicMaterial({map,toneMapped:false});
}
function stockPrint(id: DisplayId) {
  const themes:Record<DisplayId,[string,string,string]> = {
    'brio-100':['#b2d8d1','#234a4d','Webcam'], 't7-shield':['#a4b9cd','#273a53','Portable SSD'],
    'stream-deck-mini':['#c1bad5','#413557','Stream Deck'],
    headphones:['#d3d0c6','#393742','Headphones'],speaker:['#d3a68e','#432b31','Wireless audio'],
    keyboard:['#d9ded9','#324149','Wireless keys'],mouse:['#b7c9c8','#20383e','Wireless mouse'],
    console:['#e5d1bf','#a03237','Gaming'],monitor:['#b7bbc7','#29334a','Display'],
  };
  const [bg,ink,name]=themes[id];
  const map=painted(256,224,c=>{
    c.fillStyle=bg;c.fillRect(0,0,256,224);c.fillStyle=ink;c.font='bold 26px sans-serif';c.fillText(name,15,35,224);
    c.strokeStyle=ink;c.lineWidth=10;c.fillStyle=ink;
    if(id==='headphones'){
      c.beginPath();c.arc(129,131,49,Math.PI,0);c.stroke();c.fillRect(71,122,22,48);c.fillRect(164,122,22,48);
    }else if(id==='speaker'){
      c.beginPath();c.ellipse(123,129,67,31,-.25,0,Math.PI*2);c.fill();
      c.strokeStyle=bg;c.lineWidth=4;c.beginPath();c.arc(159,117,19,-1.35,1.3);c.stroke();
    }else if(id==='brio-100'){
      c.fillRect(51,105,154,50);c.fillRect(112,155,33,17);c.fillRect(88,172,80,7);
      c.fillStyle=bg;c.beginPath();c.arc(93,130,15,0,Math.PI*2);c.fill();
    }else if(id==='t7-shield'){
      c.fillRect(65,91,120,76);c.fillStyle=bg;for(let i=0;i<8;i++)c.fillRect(73+i*14,96,3,66);
    }else if(id==='stream-deck-mini'){
      c.fillRect(58,91,140,83);c.fillStyle=bg;for(let i=0;i<6;i++)c.fillRect(77+i%3*36,105+Math.floor(i/3)*31,23,20);
    }else if(id==='keyboard'){
      c.fillRect(47,103,163,56);c.fillStyle=bg;for(let j=0;j<3;j++)for(let k=0;k<11;k++)c.fillRect(55+k*14,111+j*14,9,8);
    }else if(id==='mouse'){
      c.beginPath();c.ellipse(127,128,37,50,-.34,0,Math.PI*2);c.fill();c.strokeStyle=bg;c.lineWidth=3;c.beginPath();c.moveTo(114,89);c.lineTo(122,117);c.stroke();
    }else{
      c.fillRect(49,93,161,80);c.fillStyle=bg;c.fillRect(61,104,137,54);
      if(id==='monitor'){c.fillStyle=ink;c.fillRect(120,173,20,10);c.fillRect(96,182,69,4);}
    }
    c.fillStyle=ink;c.fillRect(14,205,68,3);c.fillRect(90,205,26,3);
  });
  return new THREE.MeshStandardMaterial({map,roughness:.87});
}

/** The shop continues from the existing door at z=4.3. The café owns the shared wall. */
export function buildElectronicsRoom(m:Materials):RoomScene {
  const group=new THREE.Group();group.name='Elektronikmarkt';
  const anchors:RoomScene['anchors']=[],collisions:RoomScene['collisions']=[];
  const charcoal=finish('#282726',.59,.23),gunmetal=finish('#594e44',.40,.48);
  const countertop=honedStone();
  const slate=finish('#786f64',.55),coral=finish('#8f312e',.50,.11),white=finish('#ded8cd',.61);
  const trims=finish('#ae906d',.35,.49),carton=finish('#c6b49e',.88);
  const light=new THREE.MeshBasicMaterial({color:'#fff8dd',toneMapped:false});
  const cube=new THREE.BoxGeometry(1,1,1),quad=new THREE.PlaneGeometry(1,1);
  const batches=new Map<THREE.BufferGeometry,Map<THREE.Material,THREE.Matrix4[]>>();
  const transform=new THREE.Object3D();
  function instance(geo:THREE.BufferGeometry,material:THREE.Material,x:number,y:number,z:number,w:number,h:number,d:number,yaw=0,pitch=0) {
    transform.position.set(x,y,z);transform.scale.set(w,h,d);transform.rotation.set(pitch,yaw,0,'YXZ');transform.updateMatrix();
    let mats=batches.get(geo);if(!mats){mats=new Map();batches.set(geo,mats);}
    const transforms=mats.get(material)??[];transforms.push(transform.matrix.clone());mats.set(material,transforms);
  }
  function box(w:number,h:number,d:number,material:THREE.Material,x:number,y:number,z:number) {
    instance(cube,material,x,y,z,w,h,d);
  }
  function panel(w:number,h:number,material:THREE.Material,x:number,y:number,z:number,yaw=0,pitch=0) {
    instance(quad,material,x,y,z,w,h,1,yaw,pitch);
  }
  const floorMap=painted(512,512,c=>{
    c.fillStyle='#b5aea2';c.fillRect(0,0,512,512);let seed=11;
    const rand=()=>((seed=seed*48271%2147483647)/2147483647);
    for(let i=0;i<24000;i++){c.fillStyle=rand()>.5?'rgba(255,251,235,.11)':'rgba(41,49,47,.1)';c.fillRect(rand()*512,rand()*512,1.3,1.2);}
    c.strokeStyle='#979185';c.lineWidth=2;c.strokeRect(0,0,512,512);
  });
  floorMap.wrapS=floorMap.wrapT=THREE.RepeatWrapping;floorMap.repeat.set(10,12);
  panel(12,14,new THREE.MeshStandardMaterial({map:floorMap,roughness:.57}),0,.001,11.3,0,-Math.PI/2);
  const routeInk=new THREE.MeshBasicMaterial({color:'#d8b274',toneMapped:false});
  const arrow=new THREE.Shape();
  arrow.moveTo(-.12,-.46);arrow.lineTo(.12,-.46);arrow.lineTo(.12,.03);
  arrow.lineTo(.32,.03);arrow.lineTo(0,.45);arrow.lineTo(-.32,.03);arrow.lineTo(-.12,.03);arrow.closePath();
  const arrowMesh=new THREE.ShapeGeometry(arrow);
  for(const x of [-5.08,-1.78,1.78,5.08]){
    for(const z of [8.9,13.45]) instance(arrowMesh,routeInk,x,.008,z,1,1,1,Math.PI,-Math.PI/2);
    instance(arrowMesh,routeInk,x,.008,dealerGate.z,1,1,1,Math.PI/2,-Math.PI/2);
  }
  panel(12,14,charcoal,0,4.12,11.3,0,Math.PI/2);
  for(const [a,b] of [[4.3,8.2],[11.8,18.3]]) {
    panel(b-a,4.12,white,5.811,2.06,(a+b)/2,-Math.PI/2);
    box(.045,.16,b-a,charcoal,5.783,.081,(a+b)/2);
    box(.046,.045,b-a,coral,5.782,2.64,(a+b)/2);
    box(.07,.25,b-a,charcoal,5.771,2.79,(a+b)/2);
  }
  panel(3.6,.77,white,5.811,3.735,10,-Math.PI/2);
  panel(2.3,.61,lettering('Galerie','OTTO WORLD'),5.795,3.72,10,-Math.PI/2);
  const beforeGate = dealerGate.z - doorHalfWidth, afterGate = dealerGate.z + doorHalfWidth;
  for (const [from,to] of [[4.3,beforeGate],[afterGate,18.3]]) {
    const length=to-from, center=(to+from)/2;
    panel(length,4.12,white,dealerGate.x+.044,2.06,center,Math.PI/2);
    box(.045,.16,length,charcoal,-5.965,.081,center);
    box(.046,.045,length,coral,-5.965,2.64,center);
    box(.07,.25,length,charcoal,-5.95,2.79,center);
  }
  panel(2*doorHalfWidth,4.12-doorHeight,white,dealerGate.x+.044,(4.12+doorHeight)/2,dealerGate.z,Math.PI/2);
  panel(12,4.12,slate,0,2.06,18.3,Math.PI);
  for(const side of [-1,1]){
    panel(1,4.12,white,side*5.5,2.06,4.3);
    for(let z=5.6;z<18.2;z+=2.35) {
      if (side>0 ? z<8.2 || z>11.8 : z<beforeGate || z>afterGate) box(.024,2.50,.018,trims,side>0?5.796:-5.94,1.39,z);
    }
  }
  box(11.93,.18,.16,charcoal,0,.09,18.21);
  // Ceiling baffles, suspended extrusion and slim light diffusers.
  for(let i=0;i<13;i++)box(11.92,.092,.055,gunmetal,0,3.99,4.65+i*1.08);
  for(const x of [-4.94,-1.79,1.79,4.94]){
    box(.128,.081,12.9,gunmetal,x,3.78,11.27);
    for(let j=0;j<5;j++)box(.093,.015,2.46,light,x,3.729,6.1+j*2.59);
  }
  const pegmap=painted(48,48,c=>{
    c.fillStyle='#585c5e';c.fillRect(0,0,48,48);c.fillStyle='#353a3b';c.beginPath();c.arc(24,24,5,0,Math.PI*2);c.fill();
  });
  pegmap.wrapS=pegmap.wrapT=THREE.RepeatWrapping;pegmap.repeat.set(102,8);
  const peg=new THREE.MeshStandardMaterial({map:pegmap,roughness:.77});
  const prints=new Map<DisplayId,THREE.Material>();
  const priceRail=painted(512,64,c=>{
    c.fillStyle='#dedfd8';c.fillRect(0,0,512,64);
    for(let i=0;i<4;i++){const x=i*128;c.fillStyle='#f6f5ef';c.fillRect(x+5,5,110,54);c.fillStyle='#a93b39';c.fillRect(x+8,9,9,47);c.fillStyle='#54575b';c.fillRect(x+22,14,56,5);c.fillRect(x+23,26,38,3);for(let k=0;k<22;k++)if(k%4!==2)c.fillRect(x+22+2*k,37,1.2,12);}
  });priceRail.wrapS=THREE.RepeatWrapping;priceRail.repeat.x=3;
  const railFace=new THREE.MeshStandardMaterial({map:priceRail,roughness:.68});
  const racks=[
    {x:3.55,category:'Audio',sub:'KOPFHÖRER  /  LAUTSPRECHER',ids:['headphones','speaker']},
    {x:0,category:'Computer',sub:'EINGABE  /  WEBCAM  /  SPEICHER',ids:['keyboard','mouse','brio-100','t7-shield']},
    {x:-3.55,category:'Gaming',sub:'KONSOLEN  /  DISPLAYS  /  STREAMING',ids:['console','monitor','stream-deck-mini']},
  ] as const;
  const labels:Record<DisplayId,string>={'brio-100':'Logitech Brio 100','t7-shield':'Samsung T7 Shield','stream-deck-mini':'Elgato Stream Deck Mini',headphones:'Sony WH-1000XM5',speaker:'JBL Flip 6',keyboard:'Logitech K380',mouse:'Logitech MX Master 3S',console:'Nintendo Switch OLED',monitor:'LG UltraGear'};
  const rackStart=7.7,rackEnd=15.5,rackLength=rackEnd-rackStart,midZ=(rackStart+rackEnd)/2,rackWidth=1.3;
  for(const rack of racks){
    const {x,category,ids}=rack;
    const sign=lettering(category,rack.sub);
    collisions.push(new THREE.Box2(new THREE.Vector2(x-rackWidth/2-.18,rackStart-.18),new THREE.Vector2(x+rackWidth/2+.18,rackEnd+.18)));
    box(rackWidth-.08,.21,rackLength-.10,charcoal,x,.108,midZ);
    for(const y of [.29,.66,1.08]){
      box(rackWidth,.048,rackLength,slate,x,y,midZ);
      for(const side of [-1,1]){
        box(.026,.062,rackLength,gunmetal,x+side*.643,y,midZ);
        panel(rackLength-.08,.045,railFace,x+side*.66,y+.002,midZ,side*Math.PI/2);
      }
    }
    // The display deck is kept clear ahead of the half-height stock shelving.
    const stockStart=10.1,stockEnd=15.5,stockLength=stockEnd-stockStart,stockMid=(stockStart+stockEnd)/2;
    box(.11,.55,stockLength,gunmetal,x,1.381,stockMid);
    for(const side of [-1,1])panel(stockLength,.455,peg,x+side*.056,1.367,stockMid,side*Math.PI/2);
    box(rackWidth-.11,.042,stockLength,slate,x,1.652,stockMid);
    for(let j=0;j<=5;j++){
      const z=rackStart+.07+j*(rackLength-.14)/5;
      for(const s of [-1,1])box(.035,1.02,.033,gunmetal,x+s*.59,.58,z);
    }
    for(const z of [rackStart+.045,rackEnd-.045]){
      box(rackWidth-.045,.92,.044,charcoal,x,.64,z);
      box(rackWidth,.055,.052,coral,x,1.063,z);
      panel(1.06,.285,sign,x,.74,z+(z<midZ?-.025:.025),z<midZ?Math.PI:0);
    }
    // Hanging department signs face customers at both cross aisles.
    for(const z of [8.0,15.12]){
      for(const sx of [-.49,.49])box(.019,1.05,.019,gunmetal,x+sx,3.45,z);
      box(1.88,.49,.06,charcoal,x,2.68,z);
      panel(1.87,.48,sign,x,2.68,z-.035,Math.PI);
      panel(1.87,.48,sign,x,2.68,z+.035);
    }
    for(let level=0;level<4;level++){
      const y=[.314,.684,1.104,1.673][level];
      const z0=level<2?rackStart+.35:stockStart+.31;
      const available=rackEnd-.24-z0;
      const count=level<2?14:10;
      for(const side of [-1,1])for(let index=0;index<count;index++){
        if((level*5+index+(side+1)*2)%11===4)continue;
        const id=ids[(Math.floor(index/3)+level)%ids.length];
        if(!prints.has(id))prints.set(id,stockPrint(id));
        const z=z0+(index+.12)*available/count;
        const w=.25+(index%3)*.026,h=(level===3?.19:.185)+((index+level)%3)*.033,d=Math.min(.35,available/count*.80);
        const px=x+side*(.46-(index%3)*.025);
        box(w,h,d,level===0?carton:white,px,y+h/2,z);
        panel(d*.985,h*.98,prints.get(id)!,px+side*(w/2+.001),y+h/2,z,side*Math.PI/2);
      }
    }
    ids.forEach((id,i)=>{
      const obj=isAccessory(id) ? buildAccessory(id) : buildElectronicsProduct(id,m);
      // Each live demo faces the open aisle on its own side of the fixture.
      const side=i%2===0?-1:1,px=x+side*.32,pz=[8.10,9.31,9.44,8.16][i];
      const scales:Record<DisplayId,number>={'brio-100':2.84,'t7-shield':2.47,'stream-deck-mini':2.63,headphones:1.75,speaker:1.9,keyboard:1.75,mouse:2.05,console:1.70,monitor:1.31};
      const scale=scales[id],bounds=new THREE.Box3().setFromObject(obj);
      const height=(bounds.max.y-bounds.min.y)*scale;
      const deck=1.104;
      box(.48,.018,.62,gunmetal,px,deck+.009,pz);
      obj.rotation.y=(side*Math.PI/2)+.14*side;obj.scale.setScalar(scale);obj.position.set(px,deck+.018-bounds.min.y*scale,pz);
      obj.name=labels[id];group.add(obj);
      anchors.push({id,label:labels[id],object:obj,position:new THREE.Vector3(px,deck+.018+height*.64,pz)});
      shopLabel(group,labels[id],category,x+side*.666,1.005,pz,.52,side*Math.PI/2,id);
    });
  }
  // Far-wall display gallery and low continuous cabinet, clear of the rear cross aisle.
  const wallGraphic=lettering('Bild & Ton','OTTO WORLD   /   TECHNIK');
  panel(2.8,.76,wallGraphic,0,3.08,18.245,Math.PI);
  const dealerSign=painted(880,190,c=>{
    c.fillStyle='#dfbb81';c.fillRect(0,0,880,190);
    c.fillStyle='#202725';c.font='bold 102px Arial';c.textBaseline='middle';c.fillText('AUTOHAUS',35,99,635);
    c.beginPath();c.moveTo(675,79);c.lineTo(754,79);c.lineTo(754,48);c.lineTo(825,95);
    c.lineTo(754,142);c.lineTo(754,111);c.lineTo(675,111);c.closePath();c.fill();
  });
  panel(3.6,.78,new THREE.MeshBasicMaterial({map:dealerSign,toneMapped:false}),-3.58,3.08,18.245,Math.PI);
  for(const z of [8.14,11.86]) {
    box(.092,3.35,.064,trims,5.951,1.675,z);
    box(.097,3.23,.013,light,5.948,1.69,z+(z<10?-.034:.034));
  }
  for(const [a,b] of [[4.35,beforeGate-.05],[afterGate+.05,18.22]]) {
    box(.045,.018,b-a,light,-5.923,2.652,(a+b)/2);
  }
  for(const x of [-3.55,0,3.55]) {
    box(3.35,2.13,.052,m.darkWood,x,1.65,18.238);
    for(let j=0;j<35;j++) box(.045,2.09,.033,m.walnut,x-1.6+j*.094,1.65,18.202);
    box(3.34,.04,.12,gunmetal,x,2.72,18.225);
    box(3.25,.012,.021,light,x,2.694,18.181);
  }
  const monitorScreens=[screenMaterial(true),screenMaterial(false)];
  const tvWidth=[2.18,2.75,2.18];
  for(const [i,x] of [-3.55,0,3.55].entries()){
    const w=tvWidth[i],h=w*9/16;
    box(w+.064,h+.067,.09,charcoal,x,1.93,18.10);
    panel(w,h,monitorScreens[i%2],x,1.93,18.05,Math.PI);
    box(w+.27,.55,.45,gunmetal,x,.277,18.04);
    box(w+.32,.052,.51,countertop,x,.575,18.012);
    for(let door=0;door<3;door++){
      const dw=(w+.23)/3;
      box(dw-.014,.42,.019,m.walnut,x+(door-1)*dw,.305,17.805);
      box(.14,.013,.018,trims,x+(door-1)*dw,.45,17.79);
    }
    box(w+.18,.014,.023,light,x,.537,17.795);
    collisions.push(new THREE.Box2(new THREE.Vector2(x-(w+.32)/2-.18,17.57),new THREE.Vector2(x+(w+.32)/2+.18,18.3)));
  }
  // One draw per material/shape for all static repeated shop furniture and stock.
  for(const [geometry,mats] of batches)for(const [material,matrices] of mats){
    const instanced=new THREE.InstancedMesh(geometry,material,matrices.length);
    matrices.forEach((matrix,i)=>instanced.setMatrixAt(i,matrix));
    instanced.instanceMatrix.needsUpdate=true;instanced.computeBoundingSphere();
    instanced.castShadow=geometry===cube&&material!==light;instanced.receiveShadow=true;group.add(instanced);
  }
  contactFloor(group,[0,11.3,12,14],.004,[[-3.55,midZ,1.26,rackLength],[0,midZ,1.26,rackLength],[3.55,midZ,1.26,rackLength],[-3.55,18.04,2.47,.45],[0,18.04,3.02,.45],[3.55,18.04,2.47,.45]]);
  group.updateMatrixWorld(true);
  return {group,anchors,collisions};
}
