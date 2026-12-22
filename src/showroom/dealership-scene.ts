import * as THREE from 'three';
import { buildAccessory } from './accessory-models';
import { contactFloor, counterOlive, honedStone } from './department-finishes';
import { shopLabel } from './shop-label';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { dealerBounds, dealerGate, doorHalfWidth, doorHeight } from './atelier-walk';
import { enbergsLift } from '../data/enbergs';
import type { ProductAnchor, RoomScene } from './scene';

function texture(width: number, height: number, paint: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const c = canvas.getContext('2d');
  if (!c) throw new Error('Canvas 2D ist nicht verfügbar.');
  paint(c);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

function seeded(seed: number) {
  return () => (seed = seed * 48271 % 2147483647) / 2147483647;
}

// One continuous view beyond the glass, set well back from the mullions for parallax.
function gardenView() {
  return texture(2048, 512, c => {
    const random = seeded(9231);
    const sky = c.createLinearGradient(0, 0, 0, 512);
    sky.addColorStop(0, '#93b6c6');
    sky.addColorStop(.48, '#d3dfe1');
    sky.addColorStop(.76, '#e8e6dc');
    sky.addColorStop(1, '#bbc0a2');
    c.fillStyle = sky;
    c.fillRect(0, 0, 2048, 512);
    const layers = [
      {y: 310, size: 28, count: 120, colors: ['#aebcb3','#bdc5ae','#b8c0aa']},
      {y: 339, size: 39, count: 82, colors: ['#8e9d88','#9faaa0','#aab08a']},
      {y: 393, size: 58, count: 47, colors: ['#71856d','#7d8b65','#8a9975','#a0a177']},
    ];
    for (const layer of layers) {
      for (let i=0; i<layer.count; i++) {
        const x = (i + random()) * 2100 / layer.count - 25;
        const radius = layer.size * (.45 + random()*.86), y = layer.y - radius*(.9 + random());
        c.fillStyle = '#68766a';
        c.fillRect(x - radius*.03, y, Math.max(2,radius*.06), layer.y-y);
        for (let j=0; j<70; j++) {
          const a = random()*Math.PI*2, r = Math.sqrt(random())*radius*.89;
          c.fillStyle = layer.colors[Math.floor(random()*layer.colors.length)];
          c.beginPath();
          c.arc(x + Math.cos(a)*r, y + Math.sin(a)*r*1.15, radius*(.1+random()*.14), 0, Math.PI*2);
          c.fill();
        }
      }
    }
    const grass = c.createLinearGradient(0, 380, 0, 512);
    grass.addColorStop(0, '#94a080');
    grass.addColorStop(1, '#748068');
    c.fillStyle = grass;
    c.fillRect(0,390,2048,122);
  });
}

const finish = (color: string, roughness=.75, metalness=0) =>
  new THREE.MeshStandardMaterial({color, roughness, metalness});

export const liftDisplay = { x: -16.65, z: 22.65, yaw: -.13 };

export function buildDealership(model: THREE.Group, lift: THREE.Group | null): RoomScene {
  const group = new THREE.Group();
  group.name = 'Autohaus';
  const collisions: THREE.Box2[] = [];
  const {minX: west, maxX: east, minZ: north, maxZ: south} = dealerBounds;
  const cx = (east+west)/2, cz = (north+south)/2;
  const width = east-west, depth = south-north, height = 5.55;
  const carX = -16, carZ = dealerGate.z, deckY = .095;
  const quarterTurn = Math.PI/2;
  const cube = new THREE.BoxGeometry(), quad = new THREE.PlaneGeometry();
  const cylinder = new THREE.CylinderGeometry(.5, .5, 1, 64);
  const bronze = finish('#a08d71',.42,.48), aluminum = finish('#bac1bf',.33,.64);
  const graphite = finish('#353a39',.53,.32), dark = finish('#252a29',.64,.27);
  const plaster = finish('#e7e3d8',.88), white = finish('#e6e4dc',.58);
  const oak = finish('#a27c55',.58), lighterOak = finish('#b78c5f',.55);
  const marble = honedStone();
  const timber = finish('#8f7257',.67), leather = finish('#987356',.67);
  const luminous = new THREE.MeshBasicMaterial({color:'#fff5d9',toneMapped:false});
  const glass = new THREE.MeshStandardMaterial({color:'#c6e6e5',roughness:.18,metalness:.12,transparent:true,opacity:.085,depthWrite:false,side:THREE.DoubleSide});
  const batches = new Map<THREE.BufferGeometry, Map<THREE.Material, THREE.Matrix4[]>>();
  const transform = new THREE.Object3D();
  function place(geometry: THREE.BufferGeometry, material: THREE.Material, x: number, y: number, z: number,
      w: number, h: number, d: number, yaw=0, pitch=0, roll=0) {
    transform.position.set(x,y,z);
    transform.scale.set(w,h,d);
    transform.rotation.set(pitch,yaw,roll,'YXZ');
    transform.updateMatrix();
    let materials = batches.get(geometry);
    if (!materials) { materials = new Map(); batches.set(geometry,materials); }
    let matrices = materials.get(material);
    if (!matrices) { matrices = []; materials.set(material,matrices); }
    matrices.push(transform.matrix.clone());
  }
  function box(x:number,y:number,z:number,w:number,h:number,d:number,mat:THREE.Material,yaw=0) {
    place(cube,mat,x,y,z,w,h,d,yaw);
  }
  function panel(x:number,y:number,z:number,w:number,h:number,mat:THREE.Material,yaw=0,pitch=0) {
    place(quad,mat,x,y,z,w,h,1,yaw,pitch);
  }
  function block(x:number,z:number,w:number,d:number) {
    const margin = .2;
    collisions.push(new THREE.Box2(new THREE.Vector2(x-w/2-margin,z-d/2-margin),new THREE.Vector2(x+w/2+margin,z+d/2+margin)));
  }

  const tile = texture(512,512,c => {
    c.fillStyle='#c9c4b8'; c.fillRect(0,0,512,512);
    const random = seeded(840);
    for (let i=0;i<9800;i++) {
      c.fillStyle = random()>.47?'rgba(247,244,224,.24)':'rgba(102,104,93,.18)';
      const x=random()*512, y=random()*512, sz=.6+random()*2.6;
      c.fillRect(x,y,sz,sz*.52);
    }
    c.strokeStyle='#a6a79e'; c.lineWidth=2; c.strokeRect(0,0,512,512);
  });
  tile.wrapS=tile.wrapT=THREE.RepeatWrapping;
  tile.repeat.set(width/1.56,depth/1.56);
  panel(cx,.001,cz,width,depth,new THREE.MeshStandardMaterial({map:tile,roughness:.39,metalness:.04}),0,-quarterTurn);

  panel(cx,height,cz,width,depth,plaster,0,quarterTurn);
  panel(west,height/2,cz,depth,height,plaster,quarterTurn);
  panel(cx,height/2,north,width,height,plaster);
  const openingStart=dealerGate.z-doorHalfWidth, openingEnd=dealerGate.z+doorHalfWidth;
  for (const [start,end] of [[north,openingStart],[openingEnd,south]]) {
    panel(east,height/2,(start+end)/2,end-start,height,plaster,-quarterTurn);
    box(east-.06,.075,(start+end)/2,.08,.15,end-start,aluminum);
  }
  panel(east,(height+doorHeight)/2,dealerGate.z,2*doorHalfWidth,height-doorHeight,plaster,-quarterTurn);

  // Slim structural and light rails leave the elevated façade line visible from the entrance.
  for (let i=0;i<6;i++) {
    const x=west+.4+(width-.8)*i/5;
    box(x,height-.11,cz,.095,.21,depth-.08,graphite);
  }
  for (const z of [north+3.2,carZ,south-2.0]) {
    box(cx,height-.30,z,width-.7,.105,.085,dark);
    for(let i=0;i<3;i++) {
      const x=west+2.8+(width-5.6)*i/2;
      box(x,height-.36,z,4.9,.026,.044,luminous);
    }
  }
  // Glazed south side, with a paved apron and low planter outside the curtain wall.
  panel(cx,.21,south,width,.42,white,Math.PI);
  panel(cx,height-.20,south,width,.40,white,Math.PI);
  panel(cx,height/2,south,width,height-.75,glass,Math.PI);
  for(let i=0;i<=8;i++){
    const x=west+.08+(width-.16)*i/8;
    box(x,height/2,south-.035,.072,height,.15,aluminum);
  }
  for(const y of [.41,3.86,height-.4]) box(cx,y,south-.035,width,.068,.14,aluminum);
  panel(cx,.0,south+3.0,width+14,6.2,white,0,-quarterTurn);
  box(cx,.26,south+4.6,width+11,.52,.72,plaster);
  box(cx,.57,south+4.6,width+11,.26,.65,finish('#7b8c78'));
  const backdrop=new THREE.MeshBasicMaterial({map:gardenView(),toneMapped:false,fog:false});
  panel(cx,4,south+11,width+51,13,backdrop,Math.PI);
  // Timber returns around a dark standing-seam product wall.
  box(west+.056,2.67,cz,.105,5.25,depth-.3,timber);
  for(const direction of [-1,1]) {
    for(let i=0;i<27;i++) {
      const z=carZ+direction*(4.56+i*.176);
      if(z>north+.12 && z<south-.12) box(west+.145,2.62,z,.13,5.15,.083,i%3===0?lighterOak:oak);
    }
  }
  box(west+.19,2.64,carZ,.18,5.2,8.95,dark);
  for(let i=-12;i<=12;i++) box(west+.293,2.64,carZ+i*.351,.035,5.18,.021,graphite);
  for(const z of [carZ-4.47,carZ+4.47]) box(west+.305,2.65,z,.035,4.97,.026,luminous);
  const graphic = texture(1536,512,c=>{
    c.fillStyle='#262b2a'; c.fillRect(0,0,1536,512);
    c.fillStyle='#e5ded2'; c.font='bold 40px Arial'; c.fillText('OTTO WORLD   /   AUTOHAUS',78,135);
    c.fillStyle='#faf5e9'; c.font='bold 178px Arial'; c.fillText('AVANT 423',65,348);
    c.fillStyle='#e80023'; c.fillRect(78,415,1378,10);
  });
  panel(west+.33,3.25,carZ,7.15,2.38,new THREE.MeshBasicMaterial({map:graphic}),quarterTurn);

  // Low circular vehicle display; the entire outer ring can be crossed on foot.
  place(cylinder,dark,carX,.035,carZ,5.8,.07,5.8);
  place(cylinder,aluminum,carX,.073,carZ,5.79,.03,5.79);
  place(cylinder,finish('#565a55',.50,.11),carX,.089,carZ,5.76,.012,5.76);
  const rim = new THREE.Mesh(new THREE.RingGeometry(2.70,2.716,128),luminous);
  rim.rotation.x=-quarterTurn; rim.position.set(carX,deckY+.001,carZ); group.add(rim);
  const contact = texture(256,256,c=>{
    const g=c.createRadialGradient(128,128,4,128,128,127);
    g.addColorStop(0,'rgba(18,20,17,.83)'); g.addColorStop(.48,'rgba(18,20,17,.59)'); g.addColorStop(1,'rgba(18,20,17,0)');
    c.fillStyle=g; c.fillRect(0,0,256,256);
  });
  const shadowMat = new THREE.MeshBasicMaterial({map:contact,transparent:true,depthWrite:false});
  const stage = new THREE.Group();
  stage.position.set(carX,deckY,carZ);
  stage.rotation.y = .95;
  group.add(stage);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(4.5,1.84),shadowMat);
  shadow.rotation.x=-quarterTurn;
  shadow.position.set(0,.003,0);
  stage.add(shadow);
  const localBounds=new THREE.Box3().setFromObject(model);
  model.position.y-=localBounds.min.y;
  model.name='AVANT 423';
  model.userData.productId='avant-423';
  stage.add(model);
  stage.updateMatrixWorld(true);
  // Split the oblique footprint into short sections so its empty corners stay accessible.
  const length=localBounds.max.x-localBounds.min.x;
  const w=localBounds.max.z-localBounds.min.z, zMid=(localBounds.max.z+localBounds.min.z)/2;
  const sections=Math.max(1,Math.ceil(length/.32)), segment=length/sections;
  for(let i=0;i<sections;i++) {
    const p=stage.localToWorld(new THREE.Vector3(localBounds.min.x+(i+.5)*segment,0,zMid));
    const sin=Math.abs(Math.sin(stage.rotation.y)), cos=Math.abs(Math.cos(stage.rotation.y));
    block(p.x,p.z,cos*segment+sin*w,sin*segment+cos*w);
  }
  const anchors: ProductAnchor[] = [{id:'avant-423',label:'AVANT 423',object:model,position:stage.localToWorld(new THREE.Vector3(-.47,.90,0))}];
  if (lift) {
    const bay = new THREE.Group();
    bay.position.set(liftDisplay.x, .028, liftDisplay.z);
    bay.rotation.y = liftDisplay.yaw;
    group.add(bay);
    bay.add(lift);
    const pad = new THREE.Mesh(new THREE.BoxGeometry(7.72,.025,5.47), finish('#8b8b81',.71,.10));
    pad.position.set(.15,-.013,0);
    pad.receiveShadow = true;
    bay.add(pad);
    function contactPatch(x:number,z:number,w:number,d:number) {
      const patch = new THREE.Mesh(new THREE.PlaneGeometry(w,d),shadowMat);
      patch.rotation.x = -quarterTurn;
      patch.position.set(x,.002,z);
      bay.add(patch);
    }
    contactPatch(0,0,3.52,1.78);
    for (const sx of [-1,1]) for (const sz of [-1,1]) {
      contactPatch(sx*2.79,sz*2.05,.88,.63);
    }
    bay.updateMatrixWorld(true);
    lift.traverse(part => {
      if (!part.userData.exhibitPart) return;
      const bounds = new THREE.Box3().setFromObject(part);
      const mid = bounds.getCenter(new THREE.Vector3()), size = bounds.getSize(new THREE.Vector3());
      block(mid.x,mid.z,size.x,size.z);
    });
    anchors.push({id:enbergsLift.id,label:enbergsLift.name,object:lift,position:bay.localToWorld(new THREE.Vector3(.12,2.13,-.24))});
  }
  const stageLight=new THREE.SpotLight('#ffefd8',82,11,Math.PI/4.4,.68,2);
  stageLight.castShadow=true;
  stageLight.shadow.mapSize.set(1024,1024);
  stageLight.shadow.camera.near=.4;
  stageLight.shadow.normalBias=.008;
  stageLight.shadow.bias=-.00015;
  stageLight.position.set(carX+2.2,height-.37,carZ+1.1);
  stageLight.target.position.set(carX,1.1,carZ); group.add(stageLight,stageLight.target);

  // A tilted freestanding showroom placard opens the same product as the vehicle.
  const standX=carX+2.3, standZ=carZ+2.3;
  box(standX,.033,standZ,.64,.066,.49,dark);
  box(standX,.56,standZ,.18,1.08,.13,graphite);
  block(standX,standZ,.61,.46);
  const placardMap=texture(640,384,c=>{
    c.fillStyle='#303634'; c.fillRect(0,0,640,384);
    c.fillStyle='#baae96'; c.font='600 27px Arial'; c.fillText('AVANT   /   SERIE 400',39,67);
    c.fillStyle='#faf5eb'; c.font='bold 81px Arial'; c.fillText('AVANT 423',35,171);
    c.fillStyle='#f0e6d3'; c.font='32px Arial'; c.fillText('Knickgelenkter Kompaktlader',38,235);
    c.fillStyle='#b79f78'; c.fillRect(38,284,560,3);
    c.fillStyle='#ded6c6'; c.font='26px Arial'; c.fillText('Fahrzeugdetails öffnen',39,341);
  });
  const standFace=new THREE.Mesh(new THREE.BoxGeometry(.72,.432,.032),[
    graphite,graphite,graphite,graphite,new THREE.MeshBasicMaterial({map:placardMap}),graphite
  ]);
  standFace.position.set(standX,1.15,standZ);
  standFace.rotation.set(-.40,1.03,0,'YXZ');
  standFace.userData.productId='avant-423'; group.add(standFace);

  // Reception and waiting area at the side of the gallery.
  const deskX=west+7.2,deskZ=north+1.5;
  box(deskX,.08,deskZ,4.2,.16,1.02,graphite);
  box(deskX,.58,deskZ,4.4,.87,1.10,oak);
  for(let i=0;i<40;i++) box(deskX-2.15+i*.11,.58,deskZ+.565,.055,.86,.05,lighterOak);
  box(deskX,1.07,deskZ,4.48,.11,1.18,marble);
  box(deskX,1.008,deskZ+.572,4.36,.015,.022,luminous);
  box(deskX,.152,deskZ+.53,4.26,.019,.022,bronze);
  box(deskX+.9,1.22,deskZ,.05,.24,.06,aluminum);
  box(deskX+.90,1.46,deskZ,.66,.36,.043,graphite);
  block(deskX,deskZ,4.48,1.18);
  const deskSign=texture(768,128,c=>{
    c.fillStyle='#e7e3d8'; c.fillRect(0,0,768,128);
    c.fillStyle='#353a39'; c.font='500 67px Arial'; c.textAlign='center'; c.fillText('Beratung',384,87);
  });
  panel(deskX,2.76,north+.014,2.9,.48,new THREE.MeshBasicMaterial({map:deskSign}));
  // The vehicle-care counter is against the same wall as reception, outside both door approaches.
  const careX=east-4.9, careZ=north+1.07;
  box(careX,.071,careZ,3.98,.14,.74,graphite);
  box(careX,.466,careZ,4.12,.66,.85,oak);
  box(careX,.836,careZ,4.20,.08,.92,marble);
  box(careX,.792,careZ+.434,4.10,.011,.018,luminous);
  block(careX,careZ,4.20,.92);
  for(const x of [-1.4,-.54,.34,1.20]) {
    box(careX+x,.469,careZ+.435,.83,.57,.018,lighterOak);
    box(careX+x,.635,careZ+.450,.16,.019,.02,graphite);
  }
  shopLabel(group,'Werkstatt & Pflege','Autohaus · Zubehör',careX,2.4,north+.020,3.15,0,undefined,true);
  const accessories=[
    {id:'wd3',name:'Kärcher WD 3',offset:-.91,scale:1.55,marker:.29},
    {id:'felgenreiniger',name:'SONAX Felgenreiniger',offset:.91,scale:1.85,marker:.14},
  ] as const;
  for(const product of accessories) {
    const x=careX+product.offset;
    box(x,.895,careZ,.87,.038,.61,graphite);
    const item=buildAccessory(product.id);
    item.name=product.name;item.position.set(x,.914,careZ);
    item.scale.setScalar(product.scale);item.rotation.y=-.12;
    group.add(item);
    anchors.push({id:product.id,label:product.name,object:item,position:new THREE.Vector3(x,.914+product.marker*product.scale,careZ)});
    shopLabel(group,product.name,'Werkstattbedarf',x,.715,careZ+.457,.81,0,product.id);
  }
  const couchX=west+2.45, couchZ=north+4.7;
  const cushion=new RoundedBoxGeometry(1,1,1,2,.12);
  box(couchX,.15,couchZ,1.12,.22,2.76,graphite);
  for(const side of [-1,1]) {
    place(cushion,leather,couchX,.37,couchZ+side*.66,1.14,.31,1.28);
    place(cushion,leather,couchX-.48,.64,couchZ+side*.66,.24,.7,1.29);
    place(cushion,leather,couchX,.51,couchZ+side*1.37,1.12,.43,.16);
  }
  block(couchX,couchZ,1.14,2.91);
  place(cylinder,bronze,couchX+1.69,.18,couchZ,.32,.36,.32);
  place(cylinder,marble,couchX+1.69,.385,couchZ,.88,.07,.88);
  block(couchX+1.69,couchZ,.88,.88);

  // A sample rail with two different alloy-wheel finishes sits flush against the
  // north wall, between the existing reception and vehicle-care counters.
  const sampleX=(deskX+careX)/2, sampleY=2.28;
  box(sampleX,sampleY,north+.034,2.52,1.22,.058,timber);
  for(let i=0;i<31;i++) box(sampleX-1.20+i*.08,sampleY,north+.076,.042,1.18,.035,oak);
  const ring=new THREE.TorusGeometry(.298,.020,8,36);
  for(const [index,finish] of [aluminum,bronze].entries()) {
    const x=sampleX+(index-.5)*1.12,z=north+.141;
    place(cylinder,graphite,x,sampleY,z,.64,.084,.64,0,quarterTurn);
    place(ring,finish,x,sampleY,z+.045,1,1,1);
    for(let i=0;i<10;i++) {
      const a=i*Math.PI/5+.13*(i%2);
      // A shallow swept spoke meets the polished outer lip.
      place(cube,finish,x+Math.sin(a)*.151,sampleY+Math.cos(a)*.151,z+.049,.025,.236,.024,0,0,-a-.10);
    }
    place(cylinder,finish,x,sampleY,z+.057,.107,.026,.107,0,quarterTurn);
  }
  box(sampleX,sampleY+.641,north+.071,2.62,.08,.13,bronze);
  box(sampleX,sampleY+.594,north+.113,2.51,.012,.017,luminous);
  for(const x of [deskX,careX]) {
    const available=x===deskX?4.7:4.24;
    for(const dir of [-1,1]) {
      for(let j=0;j<7;j++) box(x+dir*(available*.5-j*.075),2.02,north+.058,.035,3.8,.047,oak);
    }
    box(x,3.96,north+.08,available+.20,.095,.15,bronze);
    box(x,3.908,north+.133,available+.12,.012,.02,luminous);
  }
  for(const z of [openingStart-.07,openingEnd+.07]) box(east-.07,doorHeight/2,z,.085,doorHeight,.045,bronze);
  box(east-.07,doorHeight+.044,dealerGate.z,.085,.040,2*doorHalfWidth+.19,bronze);
  counterOlive(group,deskX-1.43,1.125,deskZ+.035,1.07);
  contactFloor(group,[cx,cz,width,depth],.005,[[deskX,deskZ,4.34,1.02],[careX,careZ,4.06,.83],[couchX,couchZ,1.10,2.68],[couchX+1.69,couchZ,.31,.31],[standX,standZ,.61,.45]]);

  for (const [geometry,materials] of batches) {
    for (const [material,matrices] of materials) {
      const instances=new THREE.InstancedMesh(geometry,material,matrices.length);
      matrices.forEach((matrix,i)=>instances.setMatrixAt(i,matrix));
      instances.instanceMatrix.needsUpdate=true;
      instances.receiveShadow=true;
      instances.computeBoundingSphere();
      group.add(instances);
    }
  }
  group.updateMatrixWorld(true);
  return {group,collisions,anchors};
}
