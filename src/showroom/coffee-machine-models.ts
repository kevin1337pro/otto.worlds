import * as T from 'three';
import { bakeParts, curve, finish, mesh, oval, painted, rod, round, softBox, v } from './product-geometry';

type Section = [y:number,w:number,d:number,z:number];
type Size = readonly [number,number,number];
const half=Math.PI/2;

// Closed, rounded sections follow the changing silhouettes of the moulded ABS parts.
function housing(g:T.Group,rows:Section[],power:number,material:T.Material){
  const pos:number[]=[],uv:number[]=[],indices:number[]=[],n=40;
  for(const [j,[y,w,d,z]] of rows.entries())for(let i=0;i<n;i++){
    const a=2*Math.PI*i/n,s=Math.sin(a),c=Math.cos(a),r=(t:number)=>Math.sign(t)*Math.pow(Math.abs(t),2/power);
    pos.push(w*r(s)/2,y,z+d*r(c)/2);uv.push(i/n,j/(rows.length-1));
    if(j+1<rows.length){const a=j*n+i,b=j*n+(i+1)%n;indices.push(a,b,a+n,b,b+n,a+n);}
  }
  for(let i=1;i<n-1;i++){const k=(rows.length-1)*n;indices.push(0,i+1,i,k,k+i,k+i+1);}
  const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geometry.setIndex(indices);geometry.computeVertexNormals();
  return mesh(g,geometry,material);
}
function lathe(g:T.Group,x:number,z:number,profile:number[][],material:T.Material){
  return mesh(g,new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),48),material,x,0,z);
}
function panel(g:T.Group,w:number,h:number,x:number,y:number,z:number,draw:(c:CanvasRenderingContext2D)=>void,pitch=0){
  if(typeof document==='undefined')return;
  const texture=painted(768,256,draw);
  const ink=new T.MeshStandardMaterial({map:texture,transparent:true,alphaTest:.02,depthWrite:false,roughness:.48});
  mesh(g,new T.PlaneGeometry(w,h),ink,x,y,z).rotation.x=pitch;
}
function lettering(g:T.Group,text:string,w:number,h:number,x:number,y:number,z:number,pitch=0,italic=false){
  panel(g,w,h,x,y,z,c=>{
    c.fillStyle='#deded7';c.font=(italic?'italic ':'')+'bold 158px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(text,384,146,735);
  },pitch);
}
function finishes(){
  return {abs:finish('#252624',.42),gloss:finish('#1b1d1b',.21,.10),rubber:finish('#161816',.73),
    graphite:finish('#454744',.36,.18),steel:finish('#b4b9b9',.28,.76),chrome:finish('#d6dada',.16,.90),
    smoke:new T.MeshStandardMaterial({color:'#627476',roughness:.16,metalness:.18,transparent:true,opacity:.46,depthWrite:false,side:T.DoubleSide})};
}
function button(g:T.Group,x:number,y:number,z:number,r:number,m:T.Material,d=.32){const obj=round(g,r,r*1.03,d,m,x,y,z,32);obj.rotation.x=half;return obj;}

function magnifica(g:T.Group){
  const m=finishes();
  housing(g,[[0,21.7,39.7,-.6],[.6,23.2,41.8,-.25],[2.5,23.6,42.4,0],[3.3,22.9,41.6,-.1]],6,m.abs);
  // The housing stops behind the cup bay, leaving a fully open space under the dispenser.
  housing(g,[[2.1,22.6,32.2,-4.65],[3.2,23.4,33.2,-4.46],[29.8,23.5,33.1,-4.37],[33.6,23.3,32.7,-4.45],[34.6,22.7,32.1,-4.4]],8,m.abs);
  housing(g,[[21.2,21.9,12.4,10.8],[22.6,23.4,16.3,10.2],[26.8,23.75,16.4,9.9],[31.7,23.6,14.4,9.9],[34.3,22.9,12.7,9.7],[34.7,22.3,12.2,9.65]],6,m.gloss);
  softBox(g,22.2,1.52,17.1,.42,m.gloss,0,34.10,-11.64);softBox(g,18.3,.19,11.8,.09,m.graphite,0,34.90,-13.1);
  for(let i=0;i<8;i++)softBox(g,15.2,.11,.24,.051,m.graphite,0,34.47,-1.80+i*.78);
  softBox(g,6.1,.13,1.35,.06,m.rubber,0,35.17,-8.60);
  // Side tank release and demoulded ventilation grooves.
  softBox(g,.16,23.0,12.3,.07,m.gloss,11.71,15.7,-7.2);
  for(let i=0;i<8;i++)softBox(g,.15,.25,7.2,.06,m.rubber,-11.72,10.1+i*.70,-13.7);
  softBox(g,20.8,14,.30,.15,m.graphite,0,11.4,12.17);
  for(let i=0;i<7;i++)softBox(g,.16,8.35,.15,.055,m.abs,-5.7+i*1.88,10.5,12.37);
  softBox(g,20.9,.45,10.6,.18,m.graphite,0,3.54,15.13);
  for(let j=0;j<2;j++)for(let i=0;i<8;i++)softBox(g,.34,.042,3.22,.02,m.rubber,-7.95+i*2.25,3.79,13.18+j*4.38);
  softBox(g,7.91,7.8,3.51,.85,m.gloss,.4,20.63,15.94);
  softBox(g,6.97,5.08,.47,.21,m.graphite,.4,21.36,17.64);
  for(const x of [-1.23,2.03]){round(g,.68,.59,1.32,m.chrome,x,16.42,16.18);round(g,.37,.37,.08,m.rubber,x,15.73,16.18);}
  const dash=softBox(g,21.85,7.34,.73,.32,m.graphite,0,28.82,17.65);dash.rotation.x=-.19;
  panel(g,20.9,6.87,0,28.87,18.054,c=>{
    c.fillStyle='#2d302f';c.fillRect(0,0,768,256);
    c.fillStyle='#141817';c.fillRect(33,15,702,43);c.fillStyle='#ad3827';
    for(let i=0;i<9;i++){c.beginPath();c.arc(211+i*43,36,3.4,0,Math.PI*2);c.fill();}
    c.strokeStyle='#c9ccc4';c.lineWidth=4;c.lineCap='round';
    for(const x of [165,243,515,592]){let y=136;c.beginPath();c.moveTo(x-12,y-8);c.lineTo(x-9,y+8);c.lineTo(x+7,y+8);c.lineTo(x+12,y-8);c.closePath();c.stroke();c.beginPath();c.arc(x+12,y-3,5,-half,half);c.stroke();c.fillStyle='#b8bdb6';c.fillRect(x-14,y+13,29,2);}
    c.lineWidth=2;for(let i=0;i<12;i++){const a=2.22+i*.45;c.beginPath();c.moveTo(384+63*Math.cos(a),153+64*Math.sin(a));c.lineTo(384+68*Math.cos(a),153+69*Math.sin(a));c.stroke();}
  },-.19);
  button(g,0,28.25,18.37,1.84,m.chrome,.48);button(g,0,28.25,18.71,1.57,m.steel,.38);
  const pointer=softBox(g,.18,.62,.06,.025,m.steel,0,29.24,18.92);pointer.rotation.z=.06;
  for(const x of [-4.24,4.24])for(const y of [26.65,28.12,29.61]){
    const key=softBox(g,1.49,.89,.23,.10,m.steel,x,y,18.18-(y-28.85)*.18);key.rotation.x=-.19;
  }
  // Black oval maker's cartouche edged in polished metal, attached to the sliding dispenser.
  oval(g,.4,22.24,17.94,1.83,.74,.12,m.chrome);oval(g,.4,22.24,18.03,1.69,.61,.09,m.gloss);
  lettering(g,'De’Longhi',3.04,.89,.4,22.25,18.13);
  button(g,-9.54,23.43,17.43,1.33,m.gloss,.92);
  curve(g,[v(-9.26,22.48,15.0),v(-10.0,20.8,16.2),v(-9.18,17.3,16.9),v(-8.57,14.5,17.1)],.41,m.chrome);
  rod(g,v(-9.12,17.60,17.0),v(-8.24,10.48,17.35),.756,m.chrome);rod(g,v(-8.25,10.52,17.34),v(-8.09,9.43,17.39),.515,m.chrome);
  lettering(g,'MAGNIFICA S',6.9,.82,0,24.40,18.51);
}

function melitta(g:T.Group){
  const m=finishes(),glass=new T.MeshPhysicalMaterial({color:'#e4eeea',roughness:.115,metalness:.02,clearcoat:1,transparent:true,opacity:.23,depthWrite:false,side:T.DoubleSide});
  const coffee=finish('#321a10',.23,.04);
  housing(g,[[0,17.5,22,-.3],[.58,18.6,23.3,-.24],[2.05,18.8,23.4,-.23],[2.7,18.0,22.8,-.23]],3.1,m.abs);
  const z=2.48;
  round(g,7.0,7.1,.40,m.rubber,0,2.78,z,48);round(g,6.64,6.7,.15,m.graphite,0,3.05,z,48);
  housing(g,[[1.5,13.96,9.5,-7.0],[4.4,14.65,9.6,-7.0],[14.9,14.95,10.38,-6.8],[15.48,15.1,10.55,-6.8]],4.1,m.abs);
  const reservoir=glass.clone();reservoir.opacity=.36;
  housing(g,[[15.51,15.12,10.47,-6.81],[15.85,15.47,10.56,-6.75],[28.42,15.82,10.7,-6.74]],5.2,reservoir);
  panel(g,2.4,10.7,-6.25,22.0,-1.39,c=>{c.font='19px Arial';c.fillStyle='#777b75';for(let i=0;i<5;i++){c.fillRect(135,25+48*i,137,3);c.fillText(String(10-2*i),290,32+48*i);}});
  const tank=softBox(g,1.63,18.4,.32,.14,m.smoke,-6.03,15.9,-1.69);tank.rotation.y=-.26;
  // Clear carafe has a curved shoulder and a projecting pour lip opposite the grip.
  lathe(g,0,z,[[.02,3.16],[4.62,3.16],[5.49,3.49],[6.26,4.59],[6.77,7.38],[6.70,10.65],[6.24,13.06],[5.48,14.88],[5.21,15.65],[5.17,16.29],[4.97,16.29],[5.02,15.20],[5.32,14.68]],glass);
  lathe(g,0,z,[[.001,3.35],[4.70,3.35],[5.54,3.86],[6.14,4.83],[6.55,7.26],[6.53,8.34],[6.44,8.38],[.01,8.36]],coffee);
  lathe(g,0,z,[[4.99,15.60],[5.69,15.85],[5.75,16.28],[5.24,16.48],[3.75,16.66],[.02,16.77]],m.gloss);
  const grip=new T.Group();g.add(grip);grip.position.z=z;grip.rotation.y=-1.24;
  curve(grip,[v(4.79,15.96,.28),v(6.12,16.14,.28),v(8.44,15.29,.28),v(8.56,13.88,.28),v(7.92,10.69,.28),v(6.88,7.39,.28),v(5.96,6.40,.28)],.67,m.abs);
  curve(grip,[v(-4.82,15.30,.29),v(-5.71,15.76,.29),v(-6.48,16.18,.29),v(-5.13,15.98,1.61)],.17,glass);
  housing(g,[[16.89,3.95,3.8,2.28],[17.71,7.86,7.61,2.25],[19.9,10.02,9.79,2.18],[24.25,15.47,15.29,1.84],[24.53,16.94,16.58,1.84],[28.3,17.02,16.71,1.81],[28.58,16.73,16.38,1.79]],2.6,m.abs);
  housing(g,[[28.49,16.96,22.26,-.77],[28.80,17.22,22.4,-.75],[29.48,16.65,21.98,-.75],[29.68,15.99,21.66,-.74]],3.55,m.gloss);
  softBox(g,4.4,.22,1.20,.10,m.graphite,0,29.75,7.91);
  lettering(g,'Melitta',3.50,1.46,0,26.35,10.24,0,true);
  panel(g,4.2,6.9,-1.68,9.92,9.03,c=>{c.fillStyle='#f6f0dc';c.textAlign='right';c.font='19px Arial';for(let i=0;i<5;i++){const y=35+42*i;c.fillRect(445,y,89,3);c.fillText(String(10-2*i),421,y+7);} });
  const control=softBox(g,2.20,1.08,.29,.12,m.rubber,6.16,1.38,9.59);control.rotation.y=.27;
  const red=finish('#b7422f',.27);softBox(g,1.47,.65,.16,.075,red,6.18,1.4,9.82).rotation.y=.27;
}

function senseo(g:T.Group){
  const m=finishes();
  housing(g,[[0,17.7,28.4,-.3],[.49,19.34,30.1,-.28],[1.44,20.12,30.6,-.27],[2.36,19.93,30.05,-.28],[3.58,18.87,27.7,-.55]],2.16,m.abs);
  housing(g,[[2.2,12.4,11.4,-7.5],[5,13.1,11.9,-7.5],[11,12.86,12.7,-7.0],[16,12.32,12.6,-5.54],[21,12.19,12.6,-3.78],[24.8,12.85,12.4,-2.36],[26.5,12.94,11.89,-1.74]],2.14,m.gloss);
  // The water reservoir follows the tilted spine and lifts out from the back.
  housing(g,[[3.41,10.61,4.88,-11.95],[5.20,11.86,5.14,-11.93],[12.4,12.6,6.37,-11.38],[21.5,13.55,7.25,-8.55],[27.87,13.81,7.32,-6.71],[28.31,13.40,7.24,-6.70]],2.24,m.smoke);
  housing(g,[[27.96,13.65,7.14,-6.75],[28.50,13.96,7.35,-6.72],[29.08,13.35,7.06,-6.76]],2.23,m.abs);
  housing(g,[[22.06,5.66,6.0,1.84],[22.43,9.4,9.58,1.94],[23.25,13.32,13.91,1.85],[25.3,15.46,15.31,1.80],[26.45,15.47,15.19,1.77]],2.17,m.abs);
  housing(g,[[26.47,15.34,15.13,1.78],[26.82,15.66,15.42,1.77],[27.4,15.27,15.10,1.70],[28.68,13.95,13.63,1.58],[29.78,11.25,11.42,1.39],[30.36,7.0,7.40,1.20],[30.48,.03,.03,1.20]],2.18,m.gloss);
  const lid=softBox(g,5.30,.78,9.45,.37,m.abs,0,28.99,5.62);lid.rotation.x=.31;
  softBox(g,5.03,.86,1.37,.38,m.graphite,0,27.43,9.01);
  softBox(g,5.22,2.59,2.31,.61,m.graphite,0,23.43,8.43);
  for(const x of [-1.22,1.22]){
    curve(g,[v(x,23.38,7.92),v(x,22.92,8.89),v(x,22.35,9.58),v(x,21.34,10.01)],.67,m.abs);
    round(g,.49,.42,.23,m.graphite,x,21.36,9.99);round(g,.31,.31,.04,m.rubber,x,21.23,9.99);
  }
  const platform=round(g,6.61,6.76,.50,m.graphite,0,3.69,5.33,48);platform.scale.z=1.02;
  for(let i=-4;i<=4;i++){
    const x=i*1.13,d=2*Math.sqrt(5.79**2-x*x);softBox(g,.42,.056,d,.027,m.rubber,x,3.97,5.33);
  }
  for(const [x,z,r] of [[-3.45,11.62,.80],[0,12.42,1.02],[3.45,11.62,.80]]){
    round(g,r+.12,r+.16,.17,m.graphite,x,2.71,z,28);round(g,r-.04,r,.17,m.gloss,x,2.86,z,28);
  }
  const amber=finish('#d69e30',.32,.16);
  const ring=mesh(g,new T.TorusGeometry(.72,.058,6,36),amber,3.45,2.96,11.62);ring.rotation.x=half;
  lettering(g,'SENSEO',3.65,1.01,0,30.29,2.57,-1.45);
}

export function coffeeMachineModel(id:string):T.Group | undefined {
  const entries:Record<string,[name:string,make:(g:T.Group)=>void,size:Size]>={
    'coffee-automatic':['De’Longhi Magnifica S ECAM 21.118.B',magnifica,[.238,.351,.430]],
    'coffee-filter':['Melitta Easy 1023-02',melitta,[.170,.295,.225]],
    'coffee-pod':['Philips Senseo Original Plus CSA210/60',senseo,[.213,.330,.315]],
  };
  if(!Object.hasOwn(entries,id))return;
  const [name,make,size]=entries[id];const group=new T.Group();group.name=name;make(group);bakeParts(group);
  const bounds=new T.Box3().setFromObject(group),center=bounds.getCenter(new T.Vector3()),extent=bounds.getSize(new T.Vector3());
  for(const obj of group.children){const part=obj as T.Mesh;part.geometry.translate(-center.x,-bounds.min.y,-center.z);part.geometry.scale(size[0]/extent.x,size[1]/extent.y,size[2]/extent.z);if((part.material as T.Material).transparent)part.castShadow=false;}
  return group;
}
