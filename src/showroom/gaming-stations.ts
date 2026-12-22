import * as THREE from 'three';
import type { Materials } from './materials';
import type { RoomScene } from './scene';
import { bakeParts, finish, mesh, painted, v } from './product-geometry';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const tau=Math.PI*2;

// Four original relief maps, traced from a continuous height field. Each seat has
// its own terrain, scan sector and survey points, while the paired stations match.
function displayImage(cyan:boolean,variant:number) {
  const w=640,h=360,phase=.83+variant*1.77;
  const rgb=cyan?'83,220,246':'255,157,57';
  const map=painted(w,h,c=>{
    const bg=c.createLinearGradient(0,0,w,h);bg.addColorStop(0,cyan?'#13262f':'#34241f');bg.addColorStop(.63,cyan?'#07151e':'#170f11');bg.addColorStop(1,'#0c1015');
    c.fillStyle=bg;c.fillRect(0,0,w,h);
    const f=(x:number,y:number)=>Math.sin(x*.019+phase+Math.sin(y*.027)*.74)+.68*Math.cos(y*.034-.3*phase+x*.007)+.28*Math.sin(x*.041+y*.019+phase)+.15*Math.sin(y*.079-x*.033);
    const grid=8,cols=w/grid+1,rows=h/grid+1,levels=new Float32Array(cols*rows);
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)levels[j*cols+i]=f(i*grid,j*grid);
    for(let band=0;band<24;band++) {
      const level=-2.10+band*.184;c.beginPath();
      for(let j=0;j<rows-1;j++)for(let i=0;i<cols-1;i++) {
        const n=j*cols+i,q=[levels[n],levels[n+1],levels[n+cols+1],levels[n+cols]],hits:number[][]=[];
        const x=i*grid,y=j*grid,points=[[x,y],[x+grid,y],[x+grid,y+grid],[x,y+grid]];
        for(let k=0;k<4;k++){const next=(k+1)%4;if((q[k]<level)===(q[next]<level))continue;const t=(level-q[k])/(q[next]-q[k]);hits.push([points[k][0]+(points[next][0]-points[k][0])*t,points[k][1]+(points[next][1]-points[k][1])*t]);}
        for(let k=0;k+1<hits.length;k+=2){c.moveTo(hits[k][0],hits[k][1]);c.lineTo(hits[k+1][0],hits[k+1][1]);}
      }
      c.strokeStyle=`rgba(${rgb},${band%4===0?.64:.29})`;c.lineWidth=band%4===0?1.64:.88;c.stroke();
    }
    c.strokeStyle=`rgba(${rgb},.16)`;c.lineWidth=1;c.beginPath();for(let x=22;x<w;x+=37){c.moveTo(x,0);c.lineTo(x,h);}for(let y=14;y<h;y+=37){c.moveTo(0,y);c.lineTo(w,y);}c.stroke();
    const cx=variant%2?386:260,cy=variant%2?174:196,r=112,turn=variant*.93-.54;
    for(let j=0;j<20;j++){c.beginPath();c.moveTo(cx,cy);c.arc(cx,cy,r,turn+j*.018,turn+(j+1)*.018);c.closePath();c.fillStyle=`rgba(${rgb},${.013+.004*j})`;c.fill();}
    for(const rad of [35,69,105,112]){c.beginPath();c.arc(cx,cy,rad,0,tau);c.strokeStyle=`rgba(${rgb},${rad===112?.84:.40})`;c.stroke();}
    c.beginPath();for(let j=0;j<48;j++){const a=j*Math.PI/24,l=j%4?3:8;c.moveTo(cx+(r-l)*Math.cos(a),cy+(r-l)*Math.sin(a));c.lineTo(cx+r*Math.cos(a),cy+r*Math.sin(a));}c.stroke();
    for(const [x,y] of [[cx-43,cy+18],[cx+37,cy-48],[cx+65,cy+20]]){c.fillStyle=`rgb(${rgb})`;c.fillRect(x-2,y-2,4,4);c.strokeRect(x-6,y-6,12,12);}
    for(const [x,y,dx,dy] of [[15,14,1,1],[w-15,14,-1,1],[15,h-14,1,-1],[w-15,h-14,-1,-1]]){
      c.beginPath();c.moveTo(x+dx*27,y);c.lineTo(x,y);c.lineTo(x,y+dy*15);c.strokeStyle=`rgba(${rgb},.85)`;c.lineWidth=2;c.stroke();
    }
    for(let i=0;i<19;i++){c.fillStyle=`rgba(${rgb},${i<13?.77:.22})`;c.fillRect(36+i*5,h-25,3,6);}
  });
  return new THREE.MeshBasicMaterial({map,toneMapped:false});
}

function seatBack(){
  const outline=new THREE.Shape();outline.moveTo(-.212,0);outline.bezierCurveTo(-.255,.03,-.250,.15,-.218,.258);
  outline.bezierCurveTo(-.217,.343,-.286,.43,-.292,.513);outline.quadraticCurveTo(-.300,.552,-.255,.586);
  outline.lineTo(-.177,.650);outline.quadraticCurveTo(-.166,.772,-.130,.792);outline.quadraticCurveTo(0,.82,.130,.792);
  outline.quadraticCurveTo(.166,.772,.177,.65);outline.lineTo(.255,.586);outline.quadraticCurveTo(.300,.552,.292,.513);
  outline.bezierCurveTo(.286,.43,.217,.343,.218,.258);outline.bezierCurveTo(.250,.15,.255,.03,.212,0);outline.quadraticCurveTo(0,-.045,-.212,0);
  for(const s of [-1,1]){
    const opening=new THREE.Path();opening.absellipse(s*.100,.553,.052,.025,0,tau,false,s*.22);outline.holes.push(opening);
  }
  const g=new THREE.ExtrudeGeometry(outline,{depth:.052,bevelEnabled:true,bevelThickness:.012,bevelSize:.010,bevelSegments:2,curveSegments:5});
  const p=g.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),wrap=(x/.30)**2;
    p.setZ(i,p.getZ(i)-.12*y+.083*wrap*(.55+.45*Math.sin(3.2*y)));
  }
  g.computeVertexNormals();return g;
}

function padPattern() {
  const map=painted(144,144,c=>{
    c.fillStyle='#414449';c.fillRect(0,0,144,144);
    for(let j=0;j<36;j++)for(let i=0;i<36;i++){c.fillStyle=(j+i)%2?'#45474d':'#3b3e42';c.fillRect(i*4+(j%2),j*4,2.4,1.3);}
  });map.wrapS=map.wrapT=THREE.RepeatWrapping;map.repeat.set(3,2);
  return new THREE.MeshStandardMaterial({map,roughness:.88});
}

/** Two tournament desks in world coordinates, each with two independent positions. */
export function gamingStations(room:RoomScene,m:Materials,models:ReadonlyMap<string,THREE.Group>):void {
  const statics=new THREE.Group(),cube=new THREE.BoxGeometry(),chairShell=seatBack(),up=v(0,1,0);
  const frame=finish('#292d31',.37,.55),aluminium=finish('#9ca6a8',.34,.66),shell=finish('#31363a',.36,.18),leather=finish('#34363a',.65,.045),rubber=finish('#232429',.84),woven=padPattern();
  const smoked=new THREE.MeshPhysicalMaterial({color:'#919da3',roughness:.16,metalness:.08,transparent:true,opacity:.20,depthWrite:false,side:THREE.DoubleSide});
  const keyMaterial=finish('#575b60',.62),accentKey=finish('#77797a',.55),black=m.black;
  const cool=new THREE.MeshBasicMaterial({color:new THREE.Color('#62e7f7').multiplyScalar(2.40)}),warm=new THREE.MeshBasicMaterial({color:new THREE.Color('#ff9a37').multiplyScalar(2.35)});
  function box(g:THREE.Group,x:number,y:number,z:number,w:number,h:number,d:number,mat:THREE.Material,yaw=0){const part=mesh(g,cube,mat,x,y,z);part.scale.set(w,h,d);part.rotation.y=yaw;return part;}
  function soft(g:THREE.Group,x:number,y:number,z:number,w:number,h:number,d:number,r:number,mat:THREE.Material){return mesh(g,new RoundedBoxGeometry(w,h,d,1,Math.min(r,w/2,h/2,d/2)),mat,x,y,z);}
  function beam(g:THREE.Group,a:THREE.Vector3,b:THREE.Vector3,w:number,d:number,mat:THREE.Material){const dir=b.clone().sub(a),p=a.clone().add(b).multiplyScalar(.5);const o=box(g,p.x,p.y,p.z,w,dir.length(),d,mat);o.quaternion.setFromUnitVectors(up,dir.normalize());return o;}
  function path(g:THREE.Group,pts:THREE.Vector3[],r:number,mat:THREE.Material){return mesh(g,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),Math.max(8,pts.length*3),r,5,false),mat);}
  function cyl(g:THREE.Group,x:number,y:number,z:number,a:number,b:number,h:number,mat:THREE.Material,n=16){return mesh(g,new THREE.CylinderGeometry(a,b,h,n),mat,x,y,z);}
  function footprint(x:number,z:number,w:number,d:number){const clearance=.22;room.collisions.push(new THREE.Box2(new THREE.Vector2(x-w/2-clearance,z-d/2-clearance),new THREE.Vector2(x+w/2+clearance,z+d/2+clearance)));}
  // Exhibition copies keep their original colours, including the little keys and
  // fixtures. Vertex colours let all untextured finishes in a family share a draw.
  const productMetal=new THREE.MeshStandardMaterial({vertexColors:true,metalness:.55,roughness:.36});
  const productMatte=new THREE.MeshStandardMaterial({vertexColors:true,metalness:.02,roughness:.85});
  const productSatin=new THREE.MeshStandardMaterial({vertexColors:true,metalness:.11,roughness:.52});
  const templates=new Map<string,THREE.Group>();
  function copyForDisplay(id:string){
    const cached=templates.get(id);if(cached)return cached;
    const product=models.get(id);if(!product)return;
    const copy=product.clone(true);copy.position.set(0,0,0);copy.rotation.set(0,0,0);copy.scale.setScalar(1);
    copy.traverse(part=>{
      if(!(part instanceof THREE.Mesh))return;
      const g=part.geometry=part.geometry.clone(),mat=part.material;
      if(!(mat instanceof THREE.MeshStandardMaterial)||mat.map||mat.transparent||mat.emissive.getHex()!==0)return;
      const colors=new Float32Array(g.attributes.position.count*3);
      for(let i=0;i<colors.length;i+=3){colors[i]=mat.color.r;colors[i+1]=mat.color.g;colors[i+2]=mat.color.b;}
      g.setAttribute('color',new THREE.BufferAttribute(colors,3));
      part.material=mat.metalness>.35?productMetal:mat.roughness>.74?productMatte:productSatin;
    });
    bakeParts(copy);templates.set(id,copy);return copy;
  }
  function builtIn(id:string,parent:THREE.Group,x:number,y:number,z:number,yaw:number,scale:number,name:string,selectable:boolean,screen?:THREE.Material){
    const source=copyForDisplay(id);if(!source)return;
    const item=source.clone(true);item.name=name;item.position.set(0,0,0);item.rotation.set(0,yaw,0);item.scale.setScalar(scale);
    item.traverse(o=>{
      if(!(o instanceof THREE.Mesh))return;
      if(!selectable)o.geometry=o.geometry.clone(); // bakeParts owns and disposes its source geometry.
      if(screen&&o.material instanceof THREE.MeshBasicMaterial&&o.material.map)o.material=screen;
    });
    item.updateMatrixWorld(true);const bounds=new THREE.Box3().setFromObject(item),height=bounds.max.y-bounds.min.y;
    item.position.set(x,y-bounds.min.y,z);
    if(selectable){item.userData.productId=id;room.group.add(item);room.anchors.push({id,label:name,object:item,position:v(x,y+height*.63,z)});}
    else parent.add(item);
  }
  function chair(x:number,z:number,accent:THREE.Material,stitch:THREE.Material,yaw:number){
    const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=yaw;statics.add(g);
    cyl(g,0,.24,0,.046,.054,.35,frame);cyl(g,0,.31,0,.030,.037,.24,aluminium);cyl(g,0,.402,0,.071,.042,.063,rubber);
    for(let i=0;i<5;i++){
      const a=i*tau/5+.19,dx=Math.sin(a),dz=Math.cos(a),px=.287*dx,pz=.287*dz;
      beam(g,v(dx*.037,.147,dz*.037),v(px,.090,pz),.048,.038,frame);
      cyl(g,px,.075,pz,.023,.023,.045,aluminium,12);
      for(const s of [-1,1]){const wheel=cyl(g,px+dz*s*.014,.041,pz-dx*s*.014,.040,.040,.018,rubber,14);wheel.rotation.order='YXZ';wheel.rotation.set(0,a,Math.PI/2);}
    }
    soft(g,0,.441,.003,.48,.106,.47,.045,shell);soft(g,0,.499,.02,.435,.086,.406,.035,woven);
    for(const s of [-1,1]){
      const bolster=soft(g,.209*s,.518,-.009,.095,.105,.425,.04,leather);bolster.rotation.z=s*.20;
      path(g,[v(.235*s,.525,.186),v(.241*s,.543,.018),v(.230*s,.550,-.159)],.004,stitch);
      beam(g,v(s*.211,.433,-.046),v(s*.272,.661,-.022),.025,.040,frame);soft(g,s*.274,.680,.007,.072,.036,.201,.015,rubber);
    }
    const back=mesh(g,chairShell,shell,0,.482,-.205);back.rotation.x=-.035;
    const pad=soft(g,0,.817,-.169,.349,.467,.076,.035,woven);pad.rotation.x=-.169;
    soft(g,0,1.202,-.253,.241,.124,.066,.030,leather).rotation.x=-.15;
    for(const s of [-1,1]){
      const wing=soft(g,.179*s,.762,-.111,.107,.345,.148,.046,leather);wing.rotation.set(-.128,s*.29,s*.07);
      path(g,[v(s*.124,1.249,-.274),v(s*.172,1.132,-.273),v(s*.267,1.050,-.229),v(s*.261,.987,-.212),v(s*.205,.898,-.218)],.005,accent);
      path(g,[v(s*.18,.870,-.227),v(s*.149,.787,-.245),v(s*.155,.679,-.232),v(s*.194,.568,-.202)],.004,stitch);
    }
    const lumbar=soft(g,0,.699,-.069,.30,.103,.071,.033,leather);lumbar.rotation.x=-.12;
    for(const dy of [-.055,0,.055])path(g,[v(-.102,.822+dy,-.246),v(0,.783+dy,-.263),v(.102,.822+dy,-.246)],.0026,stitch);
    footprint(x,z,.72,.74);
  }
  function keyboard(x:number,y:number,z:number,accent:THREE.Material){
    soft(statics,x,y+.012,z,.366,.022,.138,.007,frame);
    box(statics,x,y+.022,z-.065,.342,.005,.006,accent);
    for(let j=0;j<5;j++){
      const count=[14,14,13,13,8][j];
      for(let i=0;i<count;i++){
        const bottom=j===4,wide=bottom&&i===3,offset=bottom?(i<3?-.144+i*.024:i===3?-.026:.066+(i-4)*.025):(i-(count-1)*.5)*.0231;
        const mat=(j===1&&i===2||j===2&&i>=1&&i<=3)?accentKey:keyMaterial;
        box(statics,x+offset,y+.0275,z+.050-j*.024,wide?.135:.0185,.009,.0175,mat);
      }
    }
  }
  const blade=new THREE.Shape();blade.moveTo(.008,0);blade.bezierCurveTo(.017,.014,.038,.020,.051,.003);blade.bezierCurveTo(.044,-.007,.033,-.020,.014,-.011);blade.lineTo(.008,0);
  const bladeGeo=new THREE.ShapeGeometry(blade,3);
  function tower(x:number,y:number,z:number,windowSide:number,led:THREE.Material){
    const g=new THREE.Group();g.position.set(x,y,z);statics.add(g);
    soft(g,0,.225,.011,.233,.445,.390,.014,frame);box(g,0,.225,-.188,.221,.423,.014,rubber);
    for(const height of [.102,.234,.366]){
      const well=cyl(g,0,height,-.199,.058,.060,.014,black,20);well.rotation.x=Math.PI/2;
      mesh(g,new THREE.TorusGeometry(.056,.0037,5,24),led,0,height,-.212);
      for(let j=0;j<7;j++){const fan=mesh(g,bladeGeo,aluminium,0,height,-.205);fan.rotation.y=Math.PI;fan.rotateZ(j*tau/7+.02);}
      cyl(g,0,height,-.211,.014,.014,.009,rubber,12).rotation.x=Math.PI/2;
    }
    for(const s of [-1,1])box(g,s*.101,.225,-.202,.005,.395,.006,aluminium);
    const side=windowSide;
    box(g,side*.119,.232,.011,.009,.338,.288,black);
    // Visible cooling assembly sits behind the dark edge and tempered window.
    box(g,side*.127,.184,.007,.018,.072,.239,aluminium);box(g,side*.142,.190,.007,.008,.015,.193,led);
    for(let i=0;i<12;i++)box(g,side*.142,.176,.009-.093+i*.016,.007,.027,.005,frame);
    const pump=cyl(g,side*.138,.319,.025,.035,.035,.019,frame,18);pump.rotation.z=Math.PI/2;
    mesh(g,new THREE.TorusGeometry(.027,.003,5,18),led,side*.152,.319,.025).rotation.y=Math.PI/2;
    for(const dz of [0,.013])path(g,[v(side*.143,.319,.035+dz),v(side*.145,.355,.069+dz),v(side*.135,.384,.074+dz),v(side*.132,.389,.032+dz)],.0036,rubber);
    for(const a of [-1,1]){box(g,side*.151,.230+a*.174,.011,.014,.011,.320,frame);box(g,side*.151,.230,.011+a*.155,.014,.355,.010,frame);}
    box(g,side*.157,.23,.011,.003,.335,.299,smoked);
    for(const a of [-1,1])for(const b of [-1,1])box(g,a*.076,.002,b*.120,.040,.020,.038,rubber);
    for(let j=0;j<8;j++)box(g,0,.450,-.118+j*.023,.145,.004,.006,rubber);
  }
  const tableZ=31.55,deskY=.791;
  for(const side of [-1,1]){
    const x=side*3.34,isCyan=side<0,led=isCyan?cool:warm;
    const piping=finish(isCyan?'#408a99':'#b36935',.46,.17);
    // Paired C-legs have adjustable feet, an open cable trough and deep knee clearance.
    for(const s of [-1,1]){
      const lx=x+s*1.52;
      soft(statics,lx,.051,tableZ+.024,.092,.057,.745,.017,frame);
      for(const dz of [-.283,.304])cyl(statics,lx,.017,tableZ+dz,.032,.039,.030,rubber,12);
      beam(statics,v(lx,.079,tableZ+.266),v(lx,.731,tableZ+.116),.085,.095,frame);
      beam(statics,v(lx+s*.044,.114,tableZ+.255),v(lx+s*.044,.687,tableZ+.125),.010,.012,led);
      beam(statics,v(lx,.298,tableZ+.215),v(lx,.693,tableZ-.223),.048,.043,frame);
    }
    box(statics,x,.675,tableZ+.298,3.10,.109,.09,frame);box(statics,x,.641,tableZ+.206,2.52,.052,.21,rubber);
    soft(statics,x,.748,tableZ,3.35,.078,.97,.031,frame);
    soft(statics,x,.782,tableZ,3.324,.018,.95,.007,shell);
    // Broken light guides follow the chamfer around the front corners.
    for(const s of [-1,1]){
      box(statics,x+s*.812,.749,tableZ-.489,1.51,.012,.008,led);
      box(statics,x+s*1.660,.748,tableZ-.212,.009,.012,.432,led);
      beam(statics,v(x+s*1.571,.749,tableZ-.49),v(x+s*1.655,.749,tableZ-.440),.010,.013,led);
    }
    footprint(x,tableZ,3.35,.97);
    for(const seatSide of [-1,1]){
      const seatX=x+seatSide*.785,outer=seatSide===side,screen=displayImage(isCyan,(isCyan?2:0)+(seatSide>0?1:0));
      const focusMonitor=!isCyan&&!outer,focusDeck=!isCyan&&outer,focusHeadset=isCyan&&!outer,focusMouse=isCyan&&outer;
      const chairZ=tableZ-1.10;
      chair(seatX,chairZ,led,piping,-seatSide*.075);
      // Broad stitched desk mat, low-profile keyboard, mouse and wired charging dock.
      soft(statics,seatX,deskY+.006,tableZ-.090,.821,.012,.451,.005,woven);
      box(statics,seatX,deskY+.014,tableZ-.305,.782,.003,.003,piping);
      keyboard(seatX+.052,deskY+.013,tableZ-.125,led);
      const mouseX=seatX-.241,mouseZ=tableZ-.121;
      builtIn('mouse',statics,mouseX,deskY+.014,mouseZ,Math.PI-.07,1.02,'Logitech MX Master 3S',focusMouse);
      const monitorX=seatX+.022,monitorZ=tableZ+.190;
      builtIn('monitor',statics,monitorX,deskY+.013,monitorZ,Math.PI,.613/.49,'LG UltraGear 27GP850-B',focusMonitor,screen);
      // Bent screen power lead goes directly into a recessed tabletop grommet.
      const socketX=monitorX+.17,socketZ=tableZ+.345;
      cyl(statics,socketX,deskY+.003,socketZ,.031,.031,.007,rubber,16);
      path(statics,[v(monitorX,deskY+.264,monitorZ+.049),v(monitorX+.05,deskY+.103,monitorZ+.105),v(socketX-.005,deskY+.036,socketZ-.036),v(socketX,deskY+.008,socketZ)],.0037,black);
      // Each PC faces its player, with the tempered side turned towards the neighbouring monitor.
      tower(seatX+seatSide*.511,deskY+.009,tableZ+.145,-seatSide,led);
      const headsetX=seatX-seatSide*.449,headsetZ=tableZ+.095;
      soft(statics,headsetX,deskY+.020,headsetZ,.135,.029,.134,.012,frame);
      beam(statics,v(headsetX,deskY+.031,headsetZ+.043),v(headsetX,deskY+.344,headsetZ+.040),.016,.023,aluminium);
      soft(statics,headsetX,deskY+.354,headsetZ+.010,.124,.022,.067,.009,rubber);
      builtIn('headphones',statics,headsetX,deskY+.087,headsetZ-.011,Math.PI+seatSide*.13,1.0,'Sony WH-1000XM5',focusHeadset);
      builtIn('stream-deck-mini',statics,seatX+seatSide*.431,deskY+.012,tableZ-.172,Math.PI+seatSide*.12,1.10,'Elgato Stream Deck Mini',focusDeck);
      const front=tableZ-.489;
      box(statics,seatX,.748,front,.152,.036,.009,rubber);
      for(const dx of [-.042,-.010])box(statics,seatX+dx,.750,front-.006,.019,.005,.006,aluminium);
      box(statics,seatX+.051,.750,front-.006,.009,.005,.005,led);
    }
  }
  bakeParts(statics);statics.name='E-Sport-Doppelstationen';
  for(const part of statics.children){if(part instanceof THREE.Mesh&&(part.material===smoked||part.material instanceof THREE.MeshBasicMaterial))part.castShadow=false;}
  room.group.add(statics);
}
