import * as THREE from 'three';
import type { RoomScene } from './scene';
import type { Materials } from './materials';
import { createOttoProduct } from './otto-products';
import { bakeParts, finish, mesh, oval, painted, rod, round, softBox, v } from './product-geometry';
import { shopLabel } from './shop-label';

type Footprint = [x:number,z:number,w:number,d:number];
type Display = 'monitor'|'keyboard'|'mouse'|'stream-deck-mini'|'console'|'headphones'|'speaker'|'otto-tv'|'otto-speaker';
const labels:Record<Display,string>={monitor:'LG UltraGear 27GP850-B',keyboard:'Logitech K380',mouse:'Logitech MX Master 3S','stream-deck-mini':'Elgato Stream Deck Mini',console:'Nintendo Switch OLED',headphones:'Sony WH-1000XM5',speaker:'JBL Flip 6','otto-tv':'OTTO World Vision 65″','otto-speaker':'OTTO World Studio Tower'};

// A luminous image panel in the gaming bay shows a long-exposure racing circuit.
// Sideways sweeps, reflected light and the vanishing point remain legible down the main aisle.
function circuitPrint(){
  const w=768,h=380;
  const map=painted(w,h,c=>{
    const sky=c.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#1b213d');sky.addColorStop(.48,'#553c59');sky.addColorStop(.69,'#bb715a');sky.addColorStop(1,'#181929');
    c.fillStyle=sky;c.fillRect(0,0,w,h);
    const sunset=c.createRadialGradient(531,190,2,531,190,176);sunset.addColorStop(0,'rgba(255,215,164,.78)');sunset.addColorStop(.41,'rgba(255,149,105,.27)');sunset.addColorStop(1,'rgba(255,140,99,0)');c.fillStyle=sunset;c.fillRect(0,0,w,h);
    for(let i=0;i<4;i++){
      c.fillStyle=['#7b6173','#65546a','#4a445d','#34384d'][i];c.beginPath();c.moveTo(0,h);
      for(let x=0;x<=w;x+=3){const y=148+i*18+17*Math.sin(x*.012+i*.73)+9*Math.sin(x*.027+i*1.6)+4*Math.sin(x*.067+i);c.lineTo(x,y);}c.lineTo(w,h);c.fill();
    }
    const road=c.createLinearGradient(0,209,0,h);road.addColorStop(0,'#545164');road.addColorStop(.35,'#323241');road.addColorStop(1,'#111424');c.fillStyle=road;c.fillRect(0,213,w,167);
    const ribbon=(d:number,col:string,weight:number)=>{
      c.beginPath();c.moveTo(523,209+d*.007);c.bezierCurveTo(614,217+d*.024,525,232+d*.072,409,243+d*.094);
      c.bezierCurveTo(272,262+d*.15,167+d*.16,276+d*.28,-60+d*.71,386+d*.60);c.strokeStyle=col;c.lineWidth=weight;c.stroke();
    };
    for(let i=0;i<31;i++){const t=i/30;ribbon(-57+i*2.9,`rgba(239,${Math.floor(42+t*84)},${Math.floor(76+t*72)},${.08+.42*Math.sin(Math.PI*t)})`,1+i%3);}
    ribbon(-48,'#e53e69',2.2);ribbon(-44,'#ffd9a1',1.25);ribbon(-31,'#f6607d',1.55);ribbon(17,'#a9b5ed',1.2);
    for(let i=0;i<45;i++){const x=i*18,s=.2+.8*Math.abs(x-522)/522;c.strokeStyle='#252934';c.lineWidth=.25+s;c.beginPath();c.moveTo(x,216);c.lineTo(x,214-s*14);c.stroke();c.fillStyle='#ffddab';c.fillRect(x-1,213-s*14,2+s,1);}
  });return new THREE.MeshBasicMaterial({map,toneMapped:false});
}

function studioLettering(title:string,kicker:string,light='#fff2dd',bg='#211e23'){
  const map=painted(1024,228,c=>{
    c.fillStyle=bg;c.fillRect(0,0,1024,228);c.fillStyle=light;
    c.font='600 25px Arial';c.fillText(kicker,40,52);c.font='500 108px Arial';c.fillText(title,35,165,950);
    c.fillStyle='#ac977b';c.fillRect(40,196,944,2);
  });return new THREE.MeshBasicMaterial({map,toneMapped:false});
}

function acousticPanel(){
  const w=668,h=320,map=painted(w,h,c=>{
    c.fillStyle='#1f2c2d';c.fillRect(0,0,w,h);
    for(let i=0;i<97;i++){
      const x=12+i*6.7,t=i/96,env=Math.exp(-((t-.52)**2)/.115),wave=.12+.83*Math.abs(Math.sin(t*21+.55*Math.sin(t*8)))*(.62+.37*Math.abs(Math.cos(t*46)));
      const a=12+env*wave*108;const grad=c.createLinearGradient(0,160-a,0,160+a);
      grad.addColorStop(0,'#43595a');grad.addColorStop(.25,'#8d9f90');grad.addColorStop(.5,'#e4c48a');grad.addColorStop(.78,'#9b9f82');grad.addColorStop(1,'#405458');
      c.fillStyle=grad;c.fillRect(x,160-a,2.1,2*a);
    }
  });return new THREE.MeshBasicMaterial({map,toneMapped:false});
}

export function techGallery(room:RoomScene,m:Materials,stone:THREE.Material,end:number,models:ReadonlyMap<string,THREE.Group>):Footprint[]{
  const fixed=new THREE.Group(),g=room.group,front=end-8.0,base:Footprint[]=[];
  const walnut=m.walnut,graphite=finish('#292a2b',.40,.38),rim=finish('#686066',.37,.54),oak=m.wood;
  const red=new THREE.MeshBasicMaterial({color:new THREE.Color('#f05264').multiplyScalar(1.70)}),warm=new THREE.MeshBasicMaterial({color:new THREE.Color('#ffe2bb').multiplyScalar(2.15)}),cool=new THREE.MeshBasicMaterial({color:new THREE.Color('#a9c5d6').multiplyScalar(1.58)});
  const felt=finish('#343a3b',.92),fabric=finish('#4d4946',.81),rubber=finish('#222224',.82),bronze=m.brass;
  const cube=new THREE.BoxGeometry();
  function box(x:number,y:number,z:number,w:number,h:number,d:number,mat:THREE.Material,yaw=0){const part=mesh(fixed,cube,mat,x,y,z);part.scale.set(w,h,d);part.rotation.y=yaw;return part;}
  function sheet(x:number,y:number,z:number,w:number,h:number,mat:THREE.Material,yaw=Math.PI){const part=mesh(fixed,new THREE.PlaneGeometry(w,h),mat,x,y,z);part.rotation.y=yaw;return part;}
  function block(x:number,z:number,w:number,d:number){base.push([x,z,w,d]);room.collisions.push(new THREE.Box2(new THREE.Vector2(x-w/2-.20,z-d/2-.20),new THREE.Vector2(x+w/2+.20,z+d/2+.20)));}
  const audio=new Map<string,THREE.Group>();
  function hero(id:Display,x:number,y:number,z:number,yaw:number,scale:number){
    let source=models.get(id)??audio.get(id);
    if(!source&&(id==='otto-tv'||id==='otto-speaker')){source=createOttoProduct(id);audio.set(id,source);}
    if(!source)throw new Error(`Vorführgerät fehlt: ${id}`);
    const obj=source.clone(true);obj.name=labels[id];obj.userData.productId=id;obj.position.set(0,0,0);obj.rotation.set(0,yaw,0);obj.scale.setScalar(scale);obj.updateMatrixWorld(true);
    const bounds=new THREE.Box3().setFromObject(obj);const h=bounds.max.y-bounds.min.y;
    obj.position.set(x,y-bounds.min.y,z);g.add(obj);room.anchors.push({id,label:labels[id],object:obj,position:v(x,y+h*.60,z)});return obj;
  }
  const bayZ=end-.235;
  // Acoustic wings, fluted backing and a recessed warm surround to the central television.
  for(const s of [-1,1]){
    const x=s*3.92;
    box(x,1.96,bayZ+.104,3.54,3.53,.145,graphite);
    for(let i=0;i<40;i++)box(x-1.64+i*.084,1.96,bayZ+.010,.037,3.38,.074,i%5===0?oak:walnut);
    box(x,2.05,bayZ-.043,3.03,1.63,.068,graphite);
    sheet(x,2.05,bayZ-.081,2.98,1.574,s<0?circuitPrint():acousticPanel());
    sheet(x,3.27,bayZ-.060,3.10,.64,s<0?studioLettering('Gaming','LG ULTRAGEAR   /   NINTENDO','#ffdfdd'):studioLettering('Audio','SONY   /   JBL','#f1e6cb','#202929'));
    box(x,1.19,bayZ-.026,3.11,.025,.085,s<0?red:warm);
    box(x,.65,bayZ-.13,3.16,.33,.41,graphite);
    for(let f=0;f<3;f++){const dx=x+(f-1)*1.02;box(dx,.655,bayZ-.347,.994,.265,.022,walnut);box(dx,.73,bayZ-.361,.142,.014,.017,bronze);}
    box(x,.835,bayZ-.13,3.24,.037,.46,stone);block(x,bayZ-.13,3.24,.46);
  }
  box(0,1.96,bayZ+.085,3.92,3.59,.18,felt);
  for(const s of [-1,1]){box(s*1.82,1.98,bayZ-.018,.024,3.37,.031,warm);box(s*1.86,1.98,bayZ-.014,.030,3.38,.041,bronze);}
  sheet(0,3.32,bayZ-.017,3.36,.63,studioLettering('Heimkino','VISION 65″   /   STUDIO TOWER','#f8edde','#272828'));
  const tvZ=end-.594;
  box(0,.122,tvZ,3.39,.22,.71,graphite);box(0,.393,tvZ,3.52,.36,.78,walnut);box(0,.59,tvZ,3.59,.038,.82,stone);
  box(0,.585,tvZ-.419,3.50,.014,.014,warm);block(0,tvZ,3.59,.82);
  for(const x of [-.97,0,.97]){box(x,.393,tvZ-.404,.947,.281,.018,graphite);for(let n=0;n<11;n++)box(x-.417+n*.082,.394,tvZ-.420,.019,.255,.016,walnut);}
  // Riser supports the factory stand at standing viewing height.
  box(0,.88,tvZ+.018,1.77,.53,.49,graphite);box(0,1.152,tvZ+.018,1.82,.024,.52,rim);
  hero('otto-tv',0,1.164,tvZ-.03,Math.PI,1.05);shopLabel(g,labels['otto-tv'],'OLED-Fernseher',0,1.014,tvZ-.238,.58,Math.PI,'otto-tv',true);
  for(const s of [-1,1])hero('otto-speaker',s*1.37,.609,tvZ-.05,Math.PI-s*.11,1.10);
  shopLabel(g,labels['otto-speaker'],'Hi-Fi',1.37,.393,tvZ-.44,.53,Math.PI,'otto-speaker',true);
  // Profiled ceiling frames and low-glare strips mark the two listening and gaming bays.
  for(const s of [-1,1]){
    const x=s*2.85,z=front+3.32,accent=s<0?red:cool;
    for(const dx of [-1.62,1.62]){box(x+dx,3.89,z,.073,.105,3.78,graphite);box(x+dx,3.829,z,.021,.012,3.63,accent);}
    for(const dz of [-1.86,1.86]){box(x,3.89,z+dz,3.26,.105,.068,graphite);box(x,3.829,z+dz,3.12,.012,.021,accent);}
    for(const dx of [-1.18,1.18])for(const dz of [-1.29,1.29]){
      round(fixed,.064,.073,.12,graphite,x+dx,3.78,z+dz,12);round(fixed,.054,.054,.009,warm,x+dx,3.715,z+dz,12);
    }
  }
  // Two technician-built demonstration islands, finished on all sides for circulation.
  const z=front+3.30,top=.916;
  for(const [x,audioSide] of [[-2.85,false],[2.85,true]] as const){
    const w=3.10,d=1.30,trim=audioSide?warm:red;
    softBox(fixed,w-.34,.15,d-.22,.04,rubber,x,.09,z);
    softBox(fixed,w-.11,.67,d-.08,.075,audioSide?walnut:graphite,x,.484,z);
    softBox(fixed,w,.091,d,.048,audioSide?stone:rim,x,top-.0455,z);
    for(const side of [-1,1]){
      box(x,.844,z+side*(d/2-.018),w-.17,.020,.013,trim);
      for(const offset of [-.95,0,.95]){
        box(x+offset,.496,z+side*(d/2-.034),.905,.47,.026,audioSide?walnut:felt);
        if(audioSide)for(let k=0;k<11;k++)box(x+offset-.392+k*.078,.497,z+side*(d/2-.014),.018,.452,.015,oak);
        else box(x+offset,.698,z+side*(d/2-.010),.186,.018,.021,rim);
      }
    }
    block(x,z,w,d);
  }
  // Compact PC tower with recessed ventilation, three halo fans and a transparent side reveal.
  const towerX=-4.05,towerZ=z+.18;
  box(towerX,top+.30,towerZ,.34,.60,.48,graphite);box(towerX,top+.30,towerZ-.246,.31,.565,.017,graphite);
  const fan=(x:number,y:number,z:number)=>{
    const outer=mesh(fixed,new THREE.TorusGeometry(.065,.004,6,24),red,x,y,z);outer.rotation.y=Math.PI;
    for(let i=0;i<7;i++){const a=i*Math.PI*2/7;const blade=oval(fixed,x+Math.sin(a)*.033,y+Math.cos(a)*.033,z+.003,.011,.030,.0035,rim);blade.rotation.z=-a-.65;}
    const center=round(fixed,.016,.016,.014,rubber,x,y,z,16);center.rotation.x=Math.PI/2;
  };
  for(const h of [.12,.29,.46])fan(towerX,top+h,towerZ-.262);
  for(const dx of [-.136,.136])box(towerX+dx,top+.30,towerZ-.262,.009,.54,.008,rim);
  for(let i=0;i<12;i++)box(towerX+.177,top+.30,towerZ-.187+i*.034,.013,.475,.008,rim);
  box(-2.87,top+.004,z-.11,1.05,.008,.49,rubber);
  hero('monitor',-2.93,top+.007,z+.18,Math.PI+.04,1.28);
  hero('keyboard',-2.92,top+.009,z-.29,Math.PI+.03,1.08);hero('mouse',-2.47,top+.009,z-.25,Math.PI-.09,1.07);
  hero('console',-1.89,top+.009,z+.06,Math.PI-.15,1.17);
  hero('stream-deck-mini',-2.00,top+.009,z-.32,Math.PI-.13,1.40);
  shopLabel(g,'LG UltraGear','Gaming-Monitor',-2.88,.714,z-.655,.61,Math.PI,'monitor',true);
  shopLabel(g,'Nintendo Switch OLED','Spielkonsole',-1.92,.714,z-.655,.68,Math.PI,'console',true);
  // A low adjustable task chair has a five-star base and a separate stitched headrest.
  const chairX=-3.50,chairZ=z-1.32;
  round(fixed,.053,.064,.38,graphite,chairX,.25,chairZ,16);
  for(let i=0;i<5;i++){const a=i*Math.PI*2/5;rod(fixed,v(chairX,.155,chairZ),v(chairX+Math.cos(a)*.30,.084,chairZ+Math.sin(a)*.30),.023,rim);oval(fixed,chairX+Math.cos(a)*.31,.062,chairZ+Math.sin(a)*.31,.039,.043,.037,rubber);}
  softBox(fixed,.51,.103,.47,.045,fabric,chairX,.458,chairZ);
  softBox(fixed,.49,.50,.090,.042,fabric,chairX,.748,chairZ-.221).rotation.x=-.07;
  softBox(fixed,.25,.13,.073,.030,graphite,chairX,1.043,chairZ-.25);
  for(const s of [-1,1]){rod(fixed,v(chairX+s*.216,.466,chairZ),v(chairX+s*.271,.619,chairZ+.012),.013,rim);softBox(fixed,.062,.032,.205,.013,rubber,chairX+s*.272,.63,chairZ);}
  block(chairX,chairZ,.61,.67);
  // The listening bar uses real headset hangers, a portable speaker plinth and an analogue meter.
  for(const [i,dx] of [-.91,.73].entries()){
    const x=2.85+dx;round(fixed,.34,.34,.035,bronze,x,top+.018,z,36);round(fixed,.329,.332,.031,felt,x,top+.051,z,36);
    if(i===0){
      box(x,.994,z+.02,.21,.022,.19,graphite);rod(fixed,v(x,1.001,z+.055),v(x,1.365,z+.055),.016,rim);
      softBox(fixed,.165,.030,.082,.013,rubber,x,1.375,z+.018);
      hero('headphones',x,1.079,z-.014,Math.PI+.12,1.15);
    }else hero('speaker',x,top+.07,z,Math.PI-.19,1.28);
  }
  shopLabel(g,'Sony WH-1000XM5','Kopfhörer',1.94,.72,z-.655,.63,Math.PI,'headphones',true);
  shopLabel(g,'JBL Flip 6','Bluetooth-Lautsprecher',3.58,.72,z-.655,.61,Math.PI,'speaker',true);
  const meter=painted(320,132,c=>{
    c.fillStyle='#292924';c.fillRect(0,0,320,132);
    for(let j=0;j<2;j++){const x=8+j*156;c.fillStyle='#cfb37c';c.fillRect(x,11,148,105);c.strokeStyle='#493d2d';c.lineWidth=2;c.beginPath();c.arc(x+74,112,76,3.97,5.46);c.stroke();for(let i=0;i<14;i++){const a=3.97+i*.114;c.beginPath();c.moveTo(x+74+Math.cos(a)*68,112+Math.sin(a)*68);c.lineTo(x+74+Math.cos(a)*75,112+Math.sin(a)*75);c.stroke();}c.strokeStyle='#8c4937';c.lineWidth=3;c.beginPath();c.moveTo(x+74,112);c.lineTo(x+74+(j?19:-13),43);c.stroke();}
  });
  softBox(fixed,.43,.13,.22,.017,graphite,2.83,top+.065,z-.26);sheet(2.83,top+.069,z-.374,.30,.103,new THREE.MeshBasicMaterial({map:meter,toneMapped:false}));
  for(const [s,x] of [[-1,-5.78],[1,5.64]]){
    for(let i=0;i<5;i++){const localZ=front+1.00+i*1.31;
      box(x,2.1,localZ,.047,3.50,1.21,i%2?graphite:felt);
      for(let j=0;j<8;j++)box(x-s*.033,2.10,localZ-.52+j*.148,.027,3.27,.030,i%3===0?walnut:rim);
    }
    box(x-s*.062,2.80,front+3.59,.021,.018,6.35,s<0?red:cool);
  }
  bakeParts(fixed);g.add(fixed);return base;
}
