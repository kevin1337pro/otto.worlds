import * as T from 'three';
import { games } from '../data/gaming';
import type { RoomScene } from './scene';
import type { Materials } from './materials';
import { bakeParts, finish, mesh, painted, rod, round, softBox, v } from './product-geometry';
import { contactFloor } from './department-finishes';
import { gamingCase } from './gaming-cases';
import { gamingStations } from './gaming-stations';
import { electronicsEnd as front, gamingEnd as back, gamingDoorHalfWidth, gamingWallDepth } from './store-plan';

const centre=(front+back)/2;
const amber='#ff8a36', ice='#51dafa';
const light=(color:string)=>new T.MeshBasicMaterial({color,toneMapped:false});
const print=(map:T.Texture)=>new T.MeshBasicMaterial({map,toneMapped:false});
const pi=Math.PI;

// Painted steel plates, inset aisle markers and the coloured pools beneath the LEDs.
// The floor texture covers the room once. One metre corresponds to 128 texels.
function steelFloor(){
  const map=painted(1536,1536,c=>{
    let seed=812;
    const random=()=>((seed=seed*16807%2147483647)/2147483647);
    const pixels=c.createImageData(1536,1536);
    for(let i=0;i<pixels.data.length;i+=4){
      const f=62+random()*14+Math.cos(i*.003)*1.3;
      pixels.data[i]=f; pixels.data[i+1]=f+6; pixels.data[i+2]=f+10; pixels.data[i+3]=255;
    }
    c.putImageData(pixels,0,0);
    for(let x=0;x<1536;x+=192)for(let y=0;y<1536;y+=192){
      c.strokeStyle='#20272d';c.lineWidth=2;c.strokeRect(x+1,y+1,190,190);
      c.strokeStyle='#687176';c.lineWidth=1;c.strokeRect(x+2,y+2,188,188);
      for(const dx of [7,185])for(const dy of [7,185]){
        c.fillStyle='#25292c';c.beginPath();c.arc(x+dx,y+dy,1.7,0,2*pi);c.fill();
      }
    }
    c.translate(768,0);
    for(const s of [-1,1]){
      const color=s>0?amber:ice;
      for(const dx of [185,720]){
        const fade=c.createLinearGradient(s*dx-92,0,s*dx+92,0);
        fade.addColorStop(0,color+'00');fade.addColorStop(.5,color+'9c');fade.addColorStop(1,color+'00');
        c.fillStyle=fade;c.fillRect(s*dx-92,35,184,1392);
      }
      c.fillStyle=color;
      for(let i=0;i<35;i++)c.fillRect(s*161,36+i*22,3,14);
      for(let i=0;i<68;i++)c.fillRect(s*149,36+i*11,i%5===0?10:4,1.7);
      c.strokeStyle='#a1acae';c.lineWidth=2;
      c.strokeRect(s*214,403,s*426,369);
      c.strokeRect(s*220,409,s*414,357);
    }
    // A circular compass inlay points at the trilogy on the far side of the hall.
    c.translate(0,784);
    for(let i=0;i<96;i++){
      c.rotate(pi/48);c.fillStyle=i%4?'#a1aeb3':'#d7e5df';c.fillRect(-1,103,2,i%4?5:12);
    }
    for(const r of [99,121]){
      c.beginPath();c.arc(0,0,r,0,2*pi);c.strokeStyle='#9aadb4';c.lineWidth=1.5;c.stroke();
    }
    for(const sign of [-1,1]){
      c.beginPath();c.moveTo(0,88*sign);c.lineTo(24,0);c.lineTo(0,16*sign);c.lineTo(-24,0);c.closePath();
      c.fillStyle=sign<0?'#99a5ac':amber;c.fill();
    }
  });
  return new T.MeshStandardMaterial({map,roughness:.36,metalness:.26});
}

function titleSign(entrance=false){
  const map=painted(1536,312,c=>{
    if(entrance){c.fillStyle='#0c1015';c.fillRect(0,0,1536,312);}
    c.shadowColor='#080a0e';c.shadowBlur=15;c.shadowOffsetY=6;
    c.font='900 288px "Arial Black", Arial, sans-serif';
    c.textAlign='center';c.fillStyle='#f8f6ea';
    c.strokeStyle='#f8f6ea';c.lineWidth=6;
    c.strokeText('CALL OF DUTY',768,222,1416);c.fillText('CALL OF DUTY',768,222,1416);
    c.shadowColor='transparent';
    for(const s of [-1,1]){
      c.fillStyle=s<0?amber:ice;
      c.fillRect(s<0?66:1098,269,372,5);
    }
    c.fillStyle='#f2eee4';c.font='bold 44px Arial';c.fillText('G A M I N G   A R E N A',768,288,565);
  });
  const result=print(map);result.transparent=!entrance;result.depthWrite=entrance;return result;
}

function teamBanner(warm:boolean){
  return print(painted(480,936,c=>{
    const tint=warm?amber:ice;
    c.fillStyle='#161c21';c.fillRect(0,0,480,936);
    c.strokeStyle=tint+'54';c.lineWidth=2;
    for(let i=0;i<86;i++){
      c.beginPath();
      for(let y=-10;y<951;y+=5){
        const x=i*8-80+40*Math.sin(y*.012+i*.055)+25*Math.sin(y*.022-i*.08);
        c.lineTo(x,y);
      }
      c.stroke();
    }
    c.fillStyle=tint;
    c.fillRect(21,46,438,11);c.fillRect(21,877,438,11);
    c.textAlign='center';c.font='bold 36px Arial';c.fillText('CALL OF DUTY',240,125);
    c.fillStyle='#101418';c.fillRect(0,220,480,490);
    c.fillStyle=tint;c.font='900 445px Arial';c.fillText(warm?'A':'B',240,582);
    c.font='bold 46px Arial';c.fillStyle='#e3ecec';c.fillText(warm?'A L P H A':'B R A V O',240,661);
    c.fillStyle=tint;
    for(let i=0;i<5;i++){
      c.save();c.translate(157+35*i,775);c.transform(1,0,-.32,1,0,0);c.fillRect(0,0,18,57);c.restore();
    }
  }));
}

export function gamingRoom(room:RoomScene,m:Materials,models:ReadonlyMap<string,T.Group>){
  const group=new T.Group(),fixed=new T.Group(),cube=new T.BoxGeometry();
  group.name='Call of Duty · Gaming Arena';room.group.add(group);
  const local={...room,group};
  const carbon=finish('#151a20',.63,.24),frame=finish('#404951',.33,.68),steel=finish('#8f9da3',.31,.69);
  const panel=finish('#394048',.59,.18),rubber=finish('#282c30',.86),paint=finish('#676953',.66,.19);
  const warm=light(amber),cool=light(ice),white=light('#fffae9');
  const box=(x:number,y:number,z:number,w:number,h:number,d:number,mat:T.Material)=>{
    const part=mesh(fixed,cube,mat,x,y,z);part.scale.set(w,h,d);return part;
  };
  const sheet=(x:number,y:number,z:number,w:number,h:number,mat:T.Material,yaw=pi)=>{
    const part=mesh(fixed,new T.PlaneGeometry(w,h),mat,x,y,z);part.rotation.y=yaw;return part;
  };
  const shadows:[number,number,number,number][]=[];
  function block(x:number,z:number,w:number,d:number){
    shadows.push([x,z,w,d]);
    room.collisions.push(new T.Box2(new T.Vector2(x-w/2-.22,z-d/2-.22),new T.Vector2(x+w/2+.22,z+d/2+.22)));
  }
  function ready(){
    for(let obj:T.Object3D|null=group;obj;obj=obj.parent)
      (obj as T.Object3D<T.Object3DEventMap & {assetsready:{}}>).dispatchEvent({type:'assetsready'});
  }
  const floor=sheet(0,.001,centre,12,back-front,steelFloor(),0);floor.rotation.x=-pi/2;
  box(0,4.175,centre,12,.11,back-front,carbon);
  box(0,2.06,back+.06,12,4.12,.12,carbon);
  const wing=6-gamingDoorHalfWidth;
  for(const s of [-1,1]){
    const led=s>0?warm:cool;
    box(s*(gamingDoorHalfWidth+wing/2),2.06,front,wing,4.12,gamingWallDepth,carbon);
    box(s*(gamingDoorHalfWidth+.074),1.55,front,.148,3.10,.414,frame);
    for(const dz of [-.213,.213])box(s*(gamingDoorHalfWidth+.038),1.55,front+dz,.052,3.1,.012,led);
    for(const z of [front-.128,front+.128])box(s*(gamingDoorHalfWidth-.006),1.53,z,.012,3.06,.023,white);
    for(let j=0;j<21;j++)box(s*(2.27+j*.175),2.03,front+.174,.062,3.9,.046,frame);
    sheet(s*3.98,2.11,front+.208,1.61,3.15,teamBanner(s>0),0);
    box(s*6.06,2.06,centre,.12,4.12,back-front,panel);
    // Ribbed equipment bays and canted illuminated steel uprights.
    for(let i=0;i<6;i++){
      const z=front+1.05+1.966*i;
      box(s*5.966,2.02,z,.059,3.82,1.86,carbon);
      for(let j=0;j<9;j++)box(s*5.919,2.04,z-.71+.177*j,.046,3.42,.09,frame);
      box(s*5.908,2.05,z-.905,.169,3.91,.094,steel);
      box(s*5.81,2.05,z-.905,.029,3.63,.042,led);
      if(i===1||i===4){
        box(s*5.87,2.08,z,.06,2.98,1.52,carbon);
        sheet(s*5.837,2.08,z,1.46,2.87,teamBanner(s>0),-s*pi/2);
      }
    }
    box(s*5.90,.198,centre,.16,.396,11.67,carbon);
    box(s*5.80,.29,centre,.027,.035,11.68,led);
    box(s*5.83,3.76,centre,.21,.21,11.71,frame);
    box(s*5.71,3.70,centre,.035,.038,11.68,led);
    // Projected aisle lighting draws a clear line from the portal to the cases.
    for(let j=0;j<6;j++){
      box(s*1.445,.007,front+.72+j*1.1,.073,.012,1.02,frame);
      box(s*1.445,.015,front+.72+j*1.1,.026,.008,.94,led);
    }
    for(const x of [1.50,4.92]){
      box(s*x,3.896,centre,.133,.16,11.62,frame);
      for(let j=0;j<7;j++){
        const z=front+.97+j*1.64;
        box(s*x,3.80,z,.044,.036,1.44,x>2?led:white);
      }
    }
    for(let j=0;j<4;j++){
      const z=front+.57+j*2.88;
      box(s*3.36,3.90,z,4.79,.18,.196,carbon);
      box(s*3.36,3.794,z,3.66,.036,.048,led);
    }
    shadows.push([s*3.34,31.55,3.36,.97],[s*2.55,30.45,.67,.67],[s*4.13,30.45,.67,.67]);
  }
  // Signs on both faces are legible from the two main aisles.
  box(0,3.59,front,4.28,1.06,.44,carbon);
  sheet(0,3.57,front-.224,3.84,.805,titleSign(true));
  sheet(0,3.57,front+.224,3.42,.672,print(painted(1024,180,c=>{
    c.fillStyle='#10151a';c.fillRect(0,0,1024,180);c.fillStyle='#f2f2eb';
    c.font='bold 100px Arial';c.textAlign='center';c.fillText('TECHNIKGALERIE',512,123,962);
  })),0);
  box(0,3.034,front,4.03,.026,.38,white);
  box(0,.008,front,4,.013,.235,frame);
  for(let i=0;i<30;i++)box(0,4.012,front+.28+i*.398,11.66,.076,.064,frame);
  // One panoramic, backlit print across the full width of the far wall.
  const mural=new T.TextureLoader().load('/images/gaming-panorama.webp',ready);
  mural.colorSpace=T.SRGBColorSpace;mural.anisotropy=4;
  box(0,2.13,back-.08,11.42,3.80,.13,frame);
  sheet(0,2.13,back-.151,11.27,3.69,print(mural));
  sheet(0,2.79,back-.165,5.86,1.23,titleSign());
  for(const s of [-1,1]){
    for(const y of [.22,4.033])box(s*2.84,y,back-.169,5.59,.041,.046,s>0?warm:cool);
    box(s*5.75,2.12,back-.169,.049,3.78,.046,s>0?warm:cool);
  }
  gamingStations(local,m,models);
  // Flight-case plinths with recessed hardware, translucent edge strips and a
  // separate product stand. The room uses enlarged cases for legibility.
  for(const [index,game] of games.entries()){
    const x=[0,2.26,-2.26][index],z=x===0?34.98:34.52,led=x===0?white:x>0?warm:cool;
    softBox(fixed,1.37,.89,.92,.046,carbon,x,.56,z);
    box(x,.072,z,1.12,.144,.70,rubber);
    for(const dy of [.158,.947])box(x,dy,z,1.39,.064,.94,frame);
    for(const s of [-1,1]){
      const zz=z+s*.473;
      for(const dx of [-.646,.646]){
        box(x+dx,.564,zz,.049,.794,.025,steel);
        for(const y of [.22,.878])box(x+dx,y,zz,.116,.107,.041,frame);
      }
      for(const dx of [-.412,.412]){
        box(x+dx,.875,zz,.12,.17,.036,steel);
        box(x+dx,.875,zz+s*.021,.079,.102,.018,carbon);
        box(x+dx,.85,zz+s*.038,.062,.052,.016,frame);
      }
      box(x,.243,zz,1.17,.029,.016,led);
    }
    const label=print(painted(840,238,c=>{
      c.fillStyle='#101922';c.fillRect(0,0,840,238);
      c.fillStyle=x===0?'#dee6ec':x>0?amber:ice;c.font='bold 34px Arial';
      c.fillText('PS5    /    CALL OF DUTY',24,52);
      c.fillStyle='#f7f6f1';c.font='bold 76px Arial';c.fillText(game.short.toUpperCase(),22,142,789);
      c.font='bold 40px Arial';c.fillText((game.testCents/100).toFixed(2).replace('.',',')+' €   ·   TESTPREIS',24,209);
    }));
    const ticket=sheet(x,.545,z-.48,1.105,.318,label);
    ticket.userData.productId=game.id;
    // Keep tickets separately pickable after the fixed furniture is batched.
    group.add(ticket);
    softBox(fixed,1.46,.071,.99,.028,frame,x,1.034,z);
    box(x,1.039,z-.497,1.37,.017,.007,led);
    round(fixed,.383,.409,.062,carbon,x,1.10,z,48);
    round(fixed,.371,.374,.013,led,x,1.136,z,48);
    round(fixed,.36,.36,.024,frame,x,1.154,z,48);
    const item=gamingCase(game.id,ready);
    item.position.set(x,1.166,z);item.rotation.y=pi+x*.069;item.scale.setScalar(3.35);
    group.add(item);
    room.anchors.push({id:game.id,label:game.name,object:item,position:v(x-.55,1.36,z-.105)});
    block(x,z,1.46,.99);
    rod(fixed,v(x,4,34.06),v(x,3.669,34.06),.016,steel);
    round(fixed,.103,.119,.218,carbon,x,3.58,34.06);
    round(fixed,.092,.098,.021,white,x,3.468,34.06);
  }
  // Stacked touring cases at the back, leaving both side aisles open.
  for(const s of [-1,1])for(const offset of [0,1]){
    const x=s*5.19,z=36.88-offset*1.08;
    block(x,z,1.09,.92);
    for(let i=0;i<(offset?1:2);i++){
      const y=.302+i*.596;
      box(x,y,z,1.068,.553,.91,i===0?paint:rubber);
      for(const dy of [-.25,.211,.267])box(x,y+dy,z,1.09,.045,.93,frame);
      for(const dx of [-.38,-.24,.24,.38]){
        box(x+dx,y,z,.049,.57,.938,carbon);
        box(x+dx,y+.146,z-.48,.08,.113,.025,steel);
      }
      for(const side of [-1,1]){
        box(x+side*.542,y,z,.04,.16,.357,carbon);
        box(x+side*.571,y+.058,z,.025,.037,.27,steel);
      }
      for(let j=0;j<4;j++)box(x-.12+j*.077,y,z-.463,.035,.15,.014,s>0?warm:cool).rotation.z=-.22;
    }
  }
  bakeParts(fixed);group.add(fixed);
  for(const item of fixed.children)if(item instanceof T.Mesh && item.material instanceof T.MeshBasicMaterial)item.castShadow=false;
  contactFloor(group,[0,centre,12,back-front],.004,shadows);
}
