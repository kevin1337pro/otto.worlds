import * as THREE from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { buildOttoProduct, type OttoProductId } from './otto-products';
import { finish, painted, v } from './product-geometry';
import { indoorTree, sculpturalPendant, shelfObjects, tableStillLife } from './loft-props';
import { makeLoftFinishes } from './loft-surfaces';
import type { RoomScene } from './scene';

import type { LightScene } from './atrium-lighting';

const lightingControls = new WeakMap<RoomScene,(mode:LightScene)=>void>();

export function setLoftLight(room:RoomScene, mode:LightScene) {
  lightingControls.get(room)?.(mode);
}

function notify(group:THREE.Group) {
  (group as THREE.Object3D<THREE.Object3DEventMap & {assetsready:{}} >).dispatchEvent({type:'assetsready'});
}

function dimensionalSign(room:THREE.Group, onHalo:(material:THREE.MeshBasicMaterial)=>void) {
  new SVGLoader().load('/brand/otto.svg',svg=>{
    const shapes=svg.paths.filter(path=>{
      const style=path.userData?.style;
      return style?.fill!=='none' && style?.fillOpacity!==0 && path.color?.getHex()!==0xffffff;
    }).flatMap(path=>SVGLoader.createShapes(path));
    if(!shapes.length)return;
    const face=new THREE.ShapeGeometry(shapes,12);
    face.computeBoundingBox();
    const bounds=face.boundingBox!,size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
    face.dispose();
    const w=2.48, s=w/size.x,h=size.y*s,x=.13,y=2.61;
    // Keep the bevel and extrusion in physical millimetres, independent of the SVG viewBox.
    const letters=new THREE.ExtrudeGeometry(shapes,{depth:.044/s,bevelEnabled:true,bevelThickness:.004/s,bevelSize:.003/s,bevelSegments:2,curveSegments:18});
    letters.translate(-center.x,-center.y,0);
    const object=new THREE.Mesh(letters,finish('#EB001F',.32,.08));
    object.scale.set(s,-s,s); object.rotation.y=Math.PI/2;object.position.set(-6.40,y,3.32-x);object.castShadow=true;room.add(object);
    const padding=.21;
    const halo=painted(1024,Math.max(128,Math.round(1024*(h+2*padding)/(w+2*padding))),c=>{
      const canvas=c.canvas, px=canvas.width/(w+2*padding), ratio=px*s;
      c.translate(canvas.width/2-center.x*ratio,canvas.height/2-center.y*ratio);
      c.scale(ratio,ratio);
      c.fillStyle='#ffae70';c.shadowColor='#ff894c';c.shadowBlur=27;
      for(const shape of shapes) {
        c.beginPath();
        for(const loop of [shape,...shape.holes]){
          const pts=loop.getPoints(20);
          pts.forEach((point,i)=>{if(i)c.lineTo(point.x,point.y);else c.moveTo(point.x,point.y);});c.closePath();
        }
        c.fill('evenodd');
      }
    });
    const lit=new THREE.Mesh(new THREE.PlaneGeometry(w+2*padding,h+2*padding),new THREE.MeshBasicMaterial({map:halo,transparent:true,opacity:.58,depthWrite:false}));
    lit.rotation.y=Math.PI/2;lit.position.set(-6.475,y,3.32-x);room.add(lit);onHalo(lit.material);notify(room);
  },undefined,()=>notify(room));
}

export function buildOttoLoft():RoomScene {
  const group=new THREE.Group();group.name='OTTO · Hamburger Wohnloft';
  const anchors:RoomScene['anchors']=[],collisions:RoomScene['collisions']=[];
  const surfaces=makeLoftFinishes();
  const bronze=finish('#51483e',.39,.53), dark=finish('#443a31',.70),walnut=finish('#816047',.56);
  const gold=finish('#ad9773',.42,.48), neutral=finish('#d8cbb7',.76),greige=finish('#b9ab96',.90);
  const cream=finish('#ebdfc9',.78), stone=finish('#b7a48a',.74);
  const clearlight=new THREE.MeshBasicMaterial({color:'#fff1d2',toneMapped:false});
  const staticGroups=new Map<THREE.Material,THREE.Matrix4[]>();
  const dummy=new THREE.Object3D();
  function box(x:number,y:number,z:number,w:number,h:number,d:number,mat:THREE.Material,yaw=0) {
    dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.set(0,yaw,0);dummy.updateMatrix();
    let queue=staticGroups.get(mat);if(!queue){queue=[];staticGroups.set(mat,queue);}queue.push(dummy.matrix.clone());
  }
  function plane(w:number,h:number,mat:THREE.Material,x:number,y:number,z:number,yaw=0,pitch=0){
    const o=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat);o.position.set(x,y,z);o.rotation.set(pitch,yaw,0,'YXZ');
    o.receiveShadow=true;group.add(o);return o;
  }
  function block(x:number,z:number,w:number,d:number,a=0) {
    // Conservative footprint including a walker's radius, centered on the actual furniture.
    const c=Math.abs(Math.cos(a)),s=Math.abs(Math.sin(a)),hw=(w*c+d*s)/2+.18,hd=(d*c+w*s)/2+.18;
    collisions.push(new THREE.Box2(new THREE.Vector2(x-hw,z-hd),new THREE.Vector2(x+hw,z+hd)));
  }
  const shadeMap=painted(200,200,c=>{
    const gradient=c.createRadialGradient(100,100,3,100,100,98);
    gradient.addColorStop(0,'rgba(40,26,17,.75)');gradient.addColorStop(.45,'rgba(40,26,17,.43)');
    gradient.addColorStop(.8,'rgba(40,26,17,.12)');gradient.addColorStop(1,'rgba(40,26,17,0)');
    c.fillStyle=gradient;c.fillRect(0,0,200,200);
  });
  const shadowMat=new THREE.MeshBasicMaterial({map:shadeMap,transparent:true,depthWrite:false,opacity:.88});
  function shadow(x:number,z:number,width:number,depth:number,y=.015,a=0) {
    const o=plane(width,depth,shadowMat,x,y,z,a,-Math.PI/2);o.renderOrder=2;
  }
  const horizontally=-Math.PI/2;
  plane(13.04,10.04,surfaces.floor,0,.001,0,0,horizontally);
  box(0,.006,5.02,9.188,.012,.082,bronze);
  plane(13.04,10.05,surfaces.wall,0,4.65,0,0,Math.PI/2);
  plane(10.03,4.65,surfaces.wall,-6.50,2.325,0,Math.PI/2);
  for(const sign of [-1,1]){
    plane(1.91,4.65,surfaces.wall,sign*5.55,2.325,4.827,Math.PI);
    box(sign*5.55,.062,4.8,1.9,.125,.045,neutral);
    box(sign*4.652,2.27,4.864,.104,4.54,.114,bronze);
  }
  box(0,4.6,4.855,9.25,.1,.108,neutral);
  box(-6.47,.062,0,.045,.125,10,neutral);

  // The cut-out arch reveals a separate, recessed back wall and a warm indirect light line.
  const X=.13,R=2.58,S=1.61,left=-3.30,right=3.68,zBack=-4.982;
  plane(right-left,4.65,surfaces.wall,(left+right)/2,2.325,zBack);
  const arch=new THREE.Shape();
  arch.moveTo(left,0);arch.lineTo(X-R,0);arch.lineTo(X-R,S);arch.absarc(X,S,R,Math.PI,0,true);
  arch.lineTo(X+R,0);arch.lineTo(right,0);arch.lineTo(right,4.65);arch.lineTo(left,4.65);arch.closePath();
  const border=new THREE.Mesh(new THREE.ExtrudeGeometry(arch,{depth:.16,bevelEnabled:true,bevelSize:.018,bevelThickness:.012,bevelSegments:2,curveSegments:50}),surfaces.limestone);
  border.position.z=-4.97;border.castShadow=true;border.receiveShadow=true;group.add(border);
  const points=[v(X-R,.01,-4.969),v(X-R,S,-4.969)];
  for(let i=1;i<=88;i++){const a=Math.PI-i*Math.PI/88;points.push(v(X+R*Math.cos(a),S+R*Math.sin(a),-4.969));}
  points.push(v(X+R,.01,-4.969));
  const trace=new THREE.CurvePath<THREE.Vector3>();
  for(let i=1;i<points.length;i++)trace.add(new THREE.LineCurve3(points[i-1],points[i]));
  const reveal=new THREE.Mesh(new THREE.TubeGeometry(trace,170,.016,8,false),new THREE.MeshBasicMaterial({color:'#ffdd97',toneMapped:false}));group.add(reveal);
  let evening=false, candle=false;
  let halo:THREE.MeshBasicMaterial | undefined;
  dimensionalSign(group,mat=>{halo=mat;mat.opacity=evening?.94:.58;});

  // Backlit wood alcove and a framed Hamburg cityscape behind the central seating.
  for (let i=-28;i<=28;i++) {
    const h=S+Math.sqrt(R*R-(i*.089)**2)-.08;
    box(X+i*.089,h/2,-4.934,.077,h,.074,surfaces.wood);
  }
  box(X,2.38,-4.838,3.49,1.66,.08,bronze);
  box(X,2.38,-4.792,3.45,1.62,.02,cream);
  const cityPrint=new THREE.MeshBasicMaterial({color:'#d8c6b7',toneMapped:false});
  plane(3.21,1.40,cityPrint,X,2.38,-4.778);
  new THREE.TextureLoader().load('/images/otto-skyline.webp',map=>{
    map.colorSpace=THREE.SRGBColorSpace;
    const u=Math.min(1,3.21/1.4*map.image.height/map.image.width);
    map.repeat.x=u;map.offset.x=(1-u)*.5;
    cityPrint.map=map;cityPrint.color.set(candle?'#835537':'#e5dace');cityPrint.needsUpdate=true;notify(group);
  });
  box(X,3.30,-4.768,1.26,.045,.086,gold);
  box(X,3.274,-4.768,1.15,.011,.086,clearlight);

  // A timber-lined bay retains enough depth for books, sculpture and shelf lighting.
  box(-4.89,2.325,-4.94,3.18,4.65,.13,dark);
  for(let i=0;i<42;i++)box(-6.46+i*.0755,2.325,-4.832,.047,4.65,.088,i%4===0?walnut:surfaces.wood);
  const sx=-4.90;
  box(sx,1.93,-4.704,2.25,2.43,.13,surfaces.wood);
  for(const x of [sx-1.11,sx+1.11])box(x,1.91,-4.51,.055,2.5,.41,walnut);
  for(const y of [.83,1.47,2.11,2.74,3.13]) {
    box(sx,y,-4.51,2.23,.060,.41,surfaces.wood);
    if(y>1)box(sx,y-.034,-4.395,2.06,.008,.024,clearlight);
  }
  const collected=shelfObjects();collected.position.set(sx,0,-4.48);group.add(collected);
  block(sx,-4.66,2.3,.51);

  // Full-height glazing wraps the end of the limestone wall.
  const winBottom=.13, winTop=4.48;
  box(5.1,.058,-4.94,2.84,.116,.14,stone);
  for(const x of [3.69,5.08,6.45])box(x,2.32,-4.922,.054,4.63,.105,bronze);
  const glass=new THREE.MeshStandardMaterial({color:'#d9e7e3',metalness:.1,roughness:.13,transparent:true,opacity:.038,depthWrite:false,side:THREE.DoubleSide});
  plane(2.76,winTop-winBottom,glass,5.08,(winTop+winBottom)/2,-4.92);
  for(const y of [winBottom,3.58,winTop])box(5.07,y,-4.922,2.80,.044,.094,bronze);
  for(const z of [-4.94,-2.50,-.02,2.47,4.94])box(6.455,2.32,z,.105,4.63,.060,bronze);
  for(const y of [winBottom,3.58,winTop])box(6.455,y,0,.11,.050,10.0,bronze);
  box(6.454,.061,0,.16,.122,10.0,stone);
  plane(9.92,winTop-winBottom,glass,6.47,(winTop+winBottom)/2,0,-Math.PI/2);
  for(const z of [-2.54,2.43])box(6.38,1.29,z,.107,.026,.172,bronze);
  // Thin outer balconies put a second architectural plane between the glass and distant water.
  plane(5,15,greige,8.95,-.15,-.9,0,horizontally);
  box(7.85,.85,-1.15,.033,.036,11.9,bronze);
  for(const z of [-6.91,-4.40,-1.89,.61,3.12,4.76])box(7.86,.34,z,.027,1.03,.024,bronze);

  const skyline=new THREE.MeshBasicMaterial({color:'#d6e2e4',side:THREE.DoubleSide,toneMapped:false,fog:false});
  const skylineGeo=new THREE.CylinderGeometry(23,23,14,96,1,true);
  // Cylinder UVs travel around the outside; mirror the map for the view from within the loft.
  const horizon=new THREE.Mesh(skylineGeo,skyline);horizon.position.set(0,3.20,0);group.add(horizon);
  horizon.renderOrder=-300;
  skyline.depthWrite=false;
  horizon.raycast=()=>{};
  new THREE.TextureLoader().load('/images/otto-skyline.webp',map=>{
    map.colorSpace=THREE.SRGBColorSpace;map.wrapS=THREE.RepeatWrapping;
    const imageAspect=map.image.width/map.image.height;
    map.repeat.x=-2*Math.PI*23/(14*imageAspect);
    map.offset.x=.5-2.46/(2*Math.PI)*map.repeat.x;map.anisotropy=4;
    skyline.map=map;skyline.color.set(candle?'#303658':evening?'#738dbb':'#ffffff');skyline.needsUpdate=true;notify(group);
  },undefined,()=>notify(group));

  const linen=new THREE.MeshStandardMaterial({color:'#f9edda',roughness:1,transparent:true,opacity:.62,side:THREE.DoubleSide,depthWrite:false});
  for(const [center,width] of [[-4.06,.90],[3.58,1.14]]) {
    const geo=new THREE.PlaneGeometry(1,1,100,10),verts=geo.attributes.position;
    for(let i=0;i<verts.count;i++){
      const u=verts.getX(i)+.5,t=verts.getY(i)+.5,z=center+(u-.5)*width*(1.13-.13*t);
      verts.setXYZ(i,6.08+Math.sin(u*48)*.064+(1-t)*.027*Math.sin(u*31),.027+t*4.405+(1-t)*.022*Math.cos(u*47),z);
    }
    geo.computeVertexNormals();const curtain=new THREE.Mesh(geo,linen);curtain.renderOrder=3;group.add(curtain);
  }

  // Recessed track lights and a ribbed suspension lamp establish the ceiling plane.
  for(const x of [-4.27,3.84]) {
    box(x,4.627,-.36,.055,.036,7.88,bronze);
    for(const z of [-3.35,-1.44,.50,2.42]) {
      box(x,4.553,z,.093,.132,.093,bronze);box(x,4.486,z,.064,.007,.064,clearlight);
    }
  }
  const pendant=sculpturalPendant();pendant.position.set(-2.57,3.12,-1.89);group.add(pendant);
  // Framed textile print, cut away by the left wall in the initial camera but visible on approach.
  const canvasPrint=painted(512,640,c=>{
    c.fillStyle='#c8b49a';c.fillRect(0,0,512,640);c.fillStyle='#3d4641';
    c.beginPath();c.arc(212,271,122,.24,4.81);c.lineTo(212,271);c.fill();c.fillStyle='#a05e46';
    c.beginPath();c.moveTo(188,492);c.quadraticCurveTo(235,302,391,254);c.lineTo(393,492);c.fill();
    c.strokeStyle='#e3d3b9';c.lineWidth=7;
    for(let i=0;i<7;i++){c.beginPath();c.arc(245,325,72+i*12,.18,2.15);c.stroke();}
  });
  box(-6.42,2.29,.49,.09,1.65,1.30,walnut);
  plane(1.235,1.58,new THREE.MeshStandardMaterial({map:canvasPrint,roughness:.94}),-6.367,2.29,.49,Math.PI/2);

  const rugX=.32,rugZ=-1.42;
  box(rugX,.011,rugZ,5.62,.02,3.72,neutral);
  plane(5.6,3.70,surfaces.rug,rugX,.0221,rugZ,0,horizontally);
  for(const z of [-3.202,.367])box(rugX,.024,z,5.55,.002,.013,stone);
  for(const x of [-2.405,3.045])box(x,.024,rugZ,.013,.002,3.60,stone);
  shadow(.13,-2.57,4.42,2.01,.029);shadow(.06,-.55,2.20,1.38,.029);
  for(const side of [-1,1]){
    shadow(.13+side*.81,-2.6,2.2,1.46,.03);
    shadow(.06+side*.37,-.55,.93,.88,.03);
  }
  shadow(2.73,-1.10,1.53,1.5,.030,-.49);shadow(3.92,-2.75,.97,.94);
  const plants = [[4.83,-3.66,2.83,false],[-5.65,1.71,1.59,true]] as const;
  for(const [x,z,height,wide] of plants) {
    const tree=indoorTree(height,wide);tree.position.set(x,0,z);group.add(tree);shadow(x,z,height*.66,height*.58);block(x,z,height*.27,height*.27);
  }

  // The low sideboard follows the screen's angle. The equipment has independent product anchors.
  const consoleX=-4.31,consoleZ=-2.51,consoleYaw=.47,consoleTop=.455;
  function cabinetry(dx:number,y:number,dz:number,w:number,h:number,d:number,mat:THREE.Material) {
    box(consoleX+Math.cos(consoleYaw)*dx+Math.sin(consoleYaw)*dz,y,consoleZ-Math.sin(consoleYaw)*dx+Math.cos(consoleYaw)*dz,w,h,d,mat,consoleYaw);
  }
  cabinetry(0,.048,0,2.12,.09,.43,dark);cabinetry(0,.256,0,2.39,.324,.53,surfaces.wood);
  cabinetry(0,.437,0,2.43,.036,.56,walnut);
  for(let i=0;i<6;i++)cabinetry(-.991+i*.396,.252,.272,.389,.286,.018,walnut);
  shadow(consoleX,consoleZ,3.04,1.14,.014,consoleYaw);block(consoleX,consoleZ,2.43,.56,consoleYaw);

  function product(id:OttoProductId,label:string,x:number,y:number,z:number,yaw:number,markerHeight:number,w:number,d:number,markerX=0) {
    const object=buildOttoProduct(id);object.position.set(x,y,z);object.rotation.y=yaw;object.name=label;
    object.userData.productId=id;group.add(object);
    anchors.push({id,label,object,position:object.localToWorld(v(markerX,markerHeight,0))});
    if(w>0)block(x,z,w,d,yaw);
  }
  product('otto-sofa','Modulsofa',.13,.023,-2.62,-.018,.78,3.10,1.09);
  product('otto-table','Couchtisch',.06,.023,-.55,.062,.36,1.48,.79);
  product('otto-chair','Loungesessel',2.78,.023,-1.10,-.49,.72,.92,.98);
  product('otto-lamp','Bogenleuchte',3.77,0,-2.75,-.10,1.70,1.12,.45,-.438);
  product('otto-tv','Fernseher',consoleX,consoleTop,consoleZ,consoleYaw,.62,0,0);
  product('otto-speaker','Standlautsprecher',-2.95,0,-3.24,.19,.75,.27,.36);
  const stillLife=tableStillLife();stillLife.position.set(.06,.023+.38,-.55);stillLife.rotation.y=.062;group.add(stillLife);

  const cube=new THREE.BoxGeometry(1,1,1);
  for(const [material,matrices] of staticGroups) {
    const batch=new THREE.InstancedMesh(cube,material,matrices.length);
    matrices.forEach((m,i)=>batch.setMatrixAt(i,m));batch.computeBoundingSphere();
    batch.receiveShadow=true;batch.castShadow=material!==clearlight;group.add(batch);
  }
  // Luminaires are grouped so daytime rendering pays for none of these light sources.
  const eveningRig=new THREE.Group();eveningRig.name='Abendbeleuchtung';eveningRig.visible=false;group.add(eveningRig);
  function spot(color:string, intensity:number, position:THREE.Vector3, target:THREE.Vector3, angle:number) {
    const lamp=new THREE.SpotLight(color,intensity,9,angle,.93,2);
    lamp.position.copy(position);lamp.target.position.copy(target);eveningRig.add(lamp,lamp.target);
  }
  spot('#ffd7a0',36,v(.28,4.42,-.75),v(.05,.46,-2.61),.65);
  spot('#ffce88',11,v(.05,4.08,-3.93),v(.13,2.50,-4.96),1.04);
  spot('#ffcd8b',8.5,v(3.33,1.56,-2.79),v(2.90,.19,-2.10),.86);
  const lanternLight=new THREE.PointLight('#ffd29a',12,7,2);
  lanternLight.position.set(-2.57,3.24,-1.89);eveningRig.add(lanternLight);

  const lampMaterials: {material:THREE.MeshStandardMaterial; emissive:THREE.Color; power:number; eveningPower:number}[]=[];
  function dimmer(root:THREE.Object3D) {
    root.traverse(part=>{
      if(!(part instanceof THREE.Mesh) || !(part.material instanceof THREE.MeshStandardMaterial))return;
      const material=part.material, hasGlow=material.emissive.getHex()!==0;
      if(!hasGlow && material.color.getHex()!==0xf9e3b2)return;
      lampMaterials.push({material,emissive:material.emissive.clone(),power:material.emissiveIntensity,eveningPower:hasGlow?1.22:.52});
    });
  }
  dimmer(pendant);
  const arcLamp=anchors.find(anchor=>anchor.id==='otto-lamp');if(arcLamp)dimmer(arcLamp.object);
  const room={group,anchors,collisions};
  lightingControls.set(room,mode=>{
    const on=mode!=='day',fire=mode==='candle';
    if(evening===on && candle===fire)return;
    evening=on;candle=fire;eveningRig.visible=on&&!fire;
    const tv=anchors.find(anchor=>anchor.id==='otto-tv');
    tv?.object.traverse(part=>{
      if(part instanceof THREE.Mesh && part.material instanceof THREE.MeshBasicMaterial)
        part.material.color.set(fire?'#8f6645':'#ffffff');
    });
    cityPrint.color.set(fire?'#835537':cityPrint.map?'#e5dace':'#d8c6b7');
    skyline.color.set(fire?'#303658':on?'#738dbb':skyline.map?'#ffffff':'#d6e2e4');
    linen.color.set(on?'#c5ceda':'#f9edda');
    clearlight.color.set(fire?'#ad7144':on?'#ffd89c':'#fff1d2');
    (reveal.material as THREE.MeshBasicMaterial).color.set(on?'#ffc77d':'#ffdd97');
    if(halo)halo.opacity=on?.94:.58;
    for(const entry of lampMaterials){
      if(on)entry.material.emissive.set('#ffbf72');else entry.material.emissive.copy(entry.emissive);
      entry.material.emissiveIntensity=fire?.08:on?entry.eveningPower:entry.power;
    }
    notify(group);
  });
  group.updateMatrixWorld(true);
  return room;
}
