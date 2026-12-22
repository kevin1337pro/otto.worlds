import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { Materials } from './materials';
import type { RoomScene } from './scene';
import { bakeParts, curve, finish, mesh, oval, painted, rod, round, softBox, v } from './product-geometry';
import { boutiqueProduct } from './boutique-products';
import { sequence } from './loft-surfaces';

const half=Math.PI/2,tau=Math.PI*2;
const products={
  tools:[['tool-drill','Bosch','IXO 7'],['tool-saw','Bosch','PST 650'],['tool-sander','Bosch Professional','GEX 125-1 AE'],['tool-measure','Stanley','FATMAX PRO AutoLock']],
  perfume:[['perfume-amber','Givenchy','Organza'],['perfume-rose','Lancôme','La Vie est Belle'],['perfume-night','Montblanc','Explorer'],['perfume-fresh','Davidoff','Cool Water']],
} as const;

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
function travertine(){
  const map=painted(512,256,c=>{
    const r=sequence(719);const p=c.createImageData(512,256);
    for(let y=0;y<256;y++)for(let x=0;x<512;x++){
      const k=(y*512+x)*4,v=.105*x+.037*y+2.7*Math.sin(y*.030)+1.2*Math.sin(x*.027+y*.043),
        strata=1.6*Math.cos(v)+2.5*Math.sin(.53*v)+3.6*Math.pow(Math.sin(v*.42),12)+(r()-.5)*7.2;
      p.data[k]=228+strata;p.data[k+1]=211+strata;p.data[k+2]=193+strata;p.data[k+3]=255;
    }c.putImageData(p,0,0);
  });return new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:.0009,roughness:.38,metalness:.06});
}
/** An inset arched panel, viewed from the entrance at -Z. */
function arch(g:T.Group,x:number,y:number,z:number,w:number,h:number,depth:number,material:T.Material){
  const r=w/2,s=new T.Shape();s.moveTo(-r,0);s.lineTo(r,0);s.lineTo(r,h-r);
  s.absarc(0,h-r,r,0,Math.PI,false);s.closePath();
  return mesh(g,new T.ExtrudeGeometry(s,{depth,bevelEnabled:false,curveSegments:26}),material,x,y,z);
}

export function boutiqueInterior(area:'tools'|'perfume',m:Materials):RoomScene{
  const group=new T.Group(),fixed=new T.Group(),anchors:RoomScene['anchors']=[],collisions:RoomScene['collisions']=[];
  const tools=area==='tools',rng=sequence(tools?730:923);
  group.name=tools?'Werkzeug · Werkstattgalerie':'Parfümerie · Duftgalerie';
  const bronze=finish(tools?'#938162':'#b38d55',.30,.72),cream=finish('#ece6db',.59),steel=finish('#929f9e',.34,.66),
    graphite=finish('#303535',.55,.25),dark=finish('#242824',.67),rose=finish('#be8e87',.66),
    enamel=finish(tools?'#a8372c':'#d6a5a0',.38,.14),stone=tools?m.stone:travertine();
  const glow=new T.MeshBasicMaterial({color:tools?'#f7edd1':'#ffe6bf',toneMapped:false});
  const tint=new T.MeshStandardMaterial({color:'#fff',roughness:.45,metalness:.12}),polished=new T.MeshStandardMaterial({color:'#fff',roughness:.25,metalness:.58});
  const cube=new T.BoxGeometry(1,1,1),soft=new RoundedBoxGeometry(1,1,1,1,.10),cyl=new T.CylinderGeometry(.5,.5,1,22),
    cap=new T.CylinderGeometry(.43,.5,1,24),ball=new T.SphereGeometry(.5,12,8),screw=new T.CylinderGeometry(.5,.5,1,6);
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
  function label(text:string,x:number,y:number,z:number,w:number,h:number,matClass:'header'|'drawer'|'niche',yaw=Math.PI){
    const font=matClass==='header'?(tools?'bold 147px Arial':'italic 150px Georgia'):matClass==='drawer'?'bold 115px Arial':'112px Georgia';
    return sheet(x,y,z,w,h,signMaterial(text,tools?'#ece7d7':matClass==='header'?'#6d4730':'#754e36',font),yaw);
  }
  const shadowTex=painted(96,96,c=>{const a=c.createRadialGradient(48,48,1,48,48,47);a.addColorStop(0,'rgba(49,31,20,.62)');a.addColorStop(.54,'rgba(49,31,20,.33)');a.addColorStop(1,'rgba(49,31,20,0)');c.fillStyle=a;c.fillRect(0,0,96,96);});
  const ao=new T.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
  function shadow(x:number,z:number,w:number,d:number,y=.009){mesh(fixed,new T.PlaneGeometry(w,d),ao,x,y,z).rotation.x=-half;}
  const pickMaterial=new T.MeshBasicMaterial({visible:false});
  function pinTicket(id:string,maker:string,name:string,x:number,y:number,z:number,width:number,yaw:number){
    const texture=painted(640,188,c=>{
      c.fillStyle=tools?'#282d2a':'#f4e9dc';c.fillRect(0,0,640,188);c.fillStyle=tools?'#cb5342':'#b08a54';c.fillRect(0,0,9,188);
      c.fillStyle=tools?'#b8bdb0':'#855c48';c.font='bold 30px Arial';c.fillText(maker.toLocaleUpperCase('de-DE'),26,52,586);
      c.fillStyle=tools?'#fcf7e9':'#503b34';c.font=tools?'bold 58px Arial':'53px Georgia';c.fillText(name,24,132,594);
    });
    const tag=mesh(group,new T.PlaneGeometry(width,width*188/640),new T.MeshBasicMaterial({map:texture,toneMapped:false}),x,y,z);
    tag.rotation.y=yaw;tag.userData.productId=id;return tag;
  }
  function hero(product:typeof products[typeof area][number],x:number,z:number,index:number){
    const [id,maker,name]=product,g=boutiqueProduct(id)!;
    const direction=x<0?-1:1,scale=tools?(id==='tool-measure'?2.37:1.75):(id==='perfume-rose'?2.72:2.20);
    g.scale.setScalar(scale);g.rotation.y=Math.PI+direction*(index<2?.28:.43);
    const socle=new T.Group();socle.userData.productId=id;group.add(socle);
    const h=index%2?.13:.105,surface=1.04;
    if(tools){softBox(socle,.68,h,.51,.041,graphite,x,surface+h/2,z);softBox(socle,.648,.012,.48,.005,steel,x,surface+.010,z);}
    else{round(socle,.290,.315,h,bronze,x,surface+h/2,z,44);round(socle,.302,.303,.025,stone,x,surface+h+.0125,z,44);}
    const base=surface+h+(tools?0:.025);g.position.set(x,base,z);g.userData.productId=id;group.add(g);
    const bounds=new T.Box3().setFromObject(g),size=bounds.getSize(new T.Vector3());
    // The D-handle and hollow glass are easy to miss between triangles on a small screen.
    const pick=new T.Mesh(cube,pickMaterial);pick.userData.productId=id;pick.name=name;bounds.getCenter(pick.position);
    pick.scale.set(Math.max(size.x+.054,.24),size.y+.052,Math.max(size.z+.053,.19));group.add(pick);
    shadow(x,z,tools?.65:.47,tools?.44:.37,base+.0015);
    anchors.push({id,label:maker+' '+name,object:g,position:v(x,base+size.y*.58,z)});
    pinTicket(id,maker,name,x-direction*(tools?.608:.615),.86,z,.46,x<0?half:-half);
    if(index<2)pinTicket(id,maker,name,x,.868,2.684,.57,Math.PI);
  }
  function toolCase(x:number,y:number,z:number,w:number,h:number,d:number,color:string){
    instance(soft,tint,color,x,y+h*.47,z,w,h*.90,d);instance(cube,tint,'#262c29',x,y+h*.69,z,w*1.012,.013,d*1.012);
    for(const s of [-1,1])instance(soft,polished,'#a4a8a0',x+w*.31*s,y+h*.68,z-d*.506,.033,.040,.012);
    instance(soft,tint,'#252927',x,y+h+.021,z,w*.32,.025,.042);
    for(const q of [-1,1])instance(soft,tint,'#252927',x+w*.14*q,y+h,z,.026,.057,.044);
  }
  function flacon(x:number,y:number,z:number,w:number,h:number,d:number,shade:string,style:number){
    const geo=[soft,cyl,cap][style%3];
    instance(geo,tint,shade,x,y+h*.42,z,w,h*.77,d);
    instance(geo,polished,'#d7c6ae',x,y+h*.047,z,w*1.012,h*.059,d*1.012);
    instance(cyl,polished,'#b59a6d',x,y+h*.834,z,w*.39,h*.075,d*.55);
    instance(style%3===0?soft:cyl,polished,style%2?'#39332e':'#d7ac70',x,y+h*.94,z,w*.57,h*.20,d*.65);
    const front=z-d*.51;
    if(style%3===0){instance(cube,tint,'#eadac0',x,y+h*.46,front,w*.60,h*.23,.004);instance(cube,tint,'#8e775a',x,y+h*.46,front-.003,w*.42,h*.025,.004);}
  }
  if(tools){
    // The full-width workshop bench has a perforated steel backsplash, birch top and a tool rail.
    box(0,1.98,7.99,8.75,3.54,.19,dark,.061);
    sheet(0,2.07,7.885,8.36,2.02,punchboard());
    box(0,3.36,7.81,8.69,.62,.22,graphite,.055);
    label('WERKZEUG',0,3.365,7.692,3.44,.43,'header');
    for(const side of [-1,1]){box(side*2.85,3.34,7.684,1.70,.022,.021,bronze);box(side*4.16,2.13,7.86,.049,1.94,.054,steel);}
    box(0,3.051,7.67,8.56,.038,.16,bronze);box(0,3.025,7.64,8.40,.018,.058,glow);
    box(0,.460,7.65,8.28,.858,.71,graphite,.043);box(0,.936,7.54,8.57,.108,.98,m.wood,.035);
    box(0,.875,7.101,8.39,.021,.071,bronze);
    for(let i=0;i<7;i++)for(let j=0;j<3;j++){
      const x=-3.52+i*1.17,y=.215+j*.224;
      box(x,y,7.278,1.105,.206,.037,dark,.015);
      box(x,y+.057,7.242,.49,.024,.056,steel,.009);
    }
    floorBlock(0,7.65,8.55,.98);
    // Forged spanners, pliers and screwdrivers hang from individual hooks, in size order.
    for(let k=0;k<8;k++){
      const x=-3.69+k*.255,l=.34+k*.030;
      instance(soft,polished,'#a2a9a4',x,2.21-l*.45,7.774,.053,l,.022,0,0,-.045);
      const ring=mesh(fixed,new T.TorusGeometry(.051+k*.002,.016,5,16),steel,x,2.21,7.772);ring.rotation.z=.09;
      for(const s of [-1,1])instance(soft,polished,'#b8bcb4',x+s*.031,2.21-l,7.77,.028,.088,.022,0,0,s*.48);
      instance(cyl,polished,'#a79976',x,2.256,7.81,.024,.14,.024,half);
    }
    for(let k=0;k<6;k++){
      const x=-1.24+k*.24,y=1.88+(k%2)*.07;
      instance(cyl,polished,'#aab0a9',x,y+.24,7.768,.022,.35,.022);
      instance(cap,tint,k%2?'#203b32':'#963f32',x,y-.035,7.77,.089,.235,.082);
      instance(cyl,polished,'#aaa79a',x,y+.087,7.77,.065,.028,.065);
    }
    for(let k=0;k<5;k++){
      const x=.75+k*.30,y=2.16;
      for(const side of [-1,1]){
        instance(soft,tint,k%2?'#277262':'#af4739',x+side*.048,y-.12,7.767,.038,.25,.040,0,0,-side*.30);
        instance(soft,polished,'#b8bab1',x+side*.025,y+.075,7.77,.028,.15,.03,0,0,side*.26);
      }
      instance(cyl,polished,'#777c72',x,y,7.751,.048,.045,.048,half);
    }
    // A compact bench vice and stacked carry cases occupy the ends of the bench.
    box(2.94,1.075,7.47,.36,.15,.31,graphite,.036);box(2.94,1.22,7.47,.29,.26,.23,m.olive,.045);
    for(const x of [2.78,3.13]){box(x,1.32,7.46,.12,.17,.30,graphite,.023);box(x,1.417,7.46,.125,.043,.31,steel,.009);}
    rod(fixed,v(3.12,1.216,7.46),v(3.32,1.216,7.46),.026,steel);rod(fixed,v(3.31,1.11,7.46),v(3.31,1.34,7.46),.010,steel);
    toolCase(-2.87,.99,7.46,.55,.23,.33,'#315647');toolCase(-2.18,.99,7.46,.48,.20,.31,'#56657a');
    for(const side of [-1,1]){
      const x=side*4.32,z=4.66;
      box(side*4.54,1.68,z,.14,2.63,3.57,graphite,.040);
      for(const dz of [-1.70,0,1.70])box(side*4.36,1.57,z+dz,.14,2.73,.060,bronze,.013);
      for(let shelf=0;shelf<3;shelf++){
        const y=.58+shelf*.78;
        box(x,y,z,.58,.055,3.56,m.wood,.016);box(x-side*.268,y-.033,z,.043,.043,3.54,steel);
        for(let i=0;i<4;i++){const cz=z-1.22+i*.81;toolCase(x,y+.032,cz,.31,.26,.55,['#355a49','#626b68','#465568','#596950'][(i+shelf)%4]);}
      }
      floorBlock(x,z,.58,3.56);
    }
  }else{
    // Recessed gold-rimmed perfume cabinets with three individual arched light coves.
    const back=finish('#bea799',.76),reveal=finish('#806b5e',.52),silk=finish('#eddbce',.81);
    box(0,2.03,8.027,8.82,3.83,.21,silk,.075);
    box(0,3.62,7.887,8.26,.59,.14,stone,.067);label('Parfümerie',0,3.62,7.805,3.64,.52,'header');
    for(const side of [-1,1])box(side*2.85,3.59,7.793,1.74,.016,.018,bronze);
    const shades=['#c99176','#7b8d92','#d1ab70','#d4a39a','#a08f92','#708f9a'];
    for(let i=0;i<3;i++){
      const x=(i-1)*2.65,w=2.25,h=i===1?2.54:2.37;
      arch(fixed,x,.66,7.77,w+.131,h+.06,.089,bronze);
      arch(fixed,x,.686,7.747,w+.083,h+.010,.023,glow);
      arch(fixed,x,.713,7.716,w,h-.060,.029,reveal);
      arch(fixed,x,.743,7.708,w-.10,h-.15,.012,back);
      for(let j=0;j<3;j++){
        const y=.962+j*.56,sw=j===2?1.88:2.11;
        box(x,y,7.55,sw,.044,.39,stone,.017);box(x,y-.036,7.358,sw-.046,.020,.023,bronze);
        box(x,y-.049,7.41,sw-.095,.008,.036,glow);
        for(let k=0;k<6;k++){
          const wx=x+(k-2.5)*(sw-.34)/5,bh=.137+.042*((k+i+j)%3);
          flacon(wx,y+.023,7.51,.10+rng()*.020,bh,.09,shades[(k+i*2+j)%6],k+j);
          if((k+j)%3===0)instance(soft,tint,['#b68e78','#9b947e','#d1a696'][j],wx+.111,y+.11,7.59,.094,.18,.079);
        }
      }
      box(x,.34,7.66,2.46,.64,.65,stone,.033);
      for(const s of [-1,1]){box(x+s*.594,.35,7.328,1.161,.53,.023,silk,.009);box(x+s*.065,.39,7.302,.023,.163,.028,bronze,.008);}
    }
    floorBlock(0,7.66,7.86,.71);
    // Side vitrines with vertical fluting, open fronts and floating tester shelves.
    for(const side of [-1,1]){
      const x=side*4.36,z=4.78;
      box(side*4.54,1.71,z,.14,2.67,3.62,rose,.057);
      for(let i=0;i<29;i++)instance(cyl,tint,i%2?'#c29787':'#d1a797',side*4.455,1.68,z-1.70+i*.121,.041,2.52,.041);
      for(const dz of [-1.77,1.77])box(side*4.31,1.79,z+dz,.36,2.77,.035,bronze,.013);
      for(let j=0;j<3;j++){
        const y=.75+j*.66;box(x,y,z,.47,.045,3.54,stone,.017);box(x-side*.226,y-.032,z,.023,.019,3.46,bronze);
        for(let k=0;k<7;k++){
          const wz=z-1.41+k*.47;flacon(x,y+.023,wz,.11,.14+.05*((k+j)%3),.10,shades[(k+j)%6],k+side+j+3);
        }
      }
      floorBlock(x,z,.56,3.65);
    }
    // A low glass scent cloche on a brass foot stands between the rear cabinet bays.
    for(const x of [-3.88,3.88]){
      const z=6.77;round(fixed,.265,.315,.68,stone,x,.34,z,32);round(fixed,.29,.27,.030,bronze,x,.695,z,32);
      oval(fixed,x,.859,z,.194,.179,.194,m.glass);round(fixed,.030,.037,.060,bronze,x,1.047,z,18);
      for(let j=0;j<5;j++){
        const a=tau*j/5;rod(fixed,v(x,.71,z),v(x+.07*Math.sin(a),.83+.027*j,z+.06*Math.cos(a)),.0045,m.olive);
        oval(fixed,x+.07*Math.sin(a),.83+.027*j,z+.06*Math.cos(a),.029,.026,.032,rose);
      }
      floorBlock(x,z,.61,.61);
    }
  }
  // Paired front islands present the four hero objects and leave the centre aisle open.
  for(const side of [-1,1]){
    const x=side*1.74,z=4.38,w=1.22,d=3.36;
    shadow(x,z,w+1.05,d+.48);floorBlock(x,z,w,d);
    if(tools){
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
    }else{
      box(x,.107,z,w-.18,.183,d-.18,bronze,.086);
      box(x,.504,z,w-.075,.690,d-.08,rose,.110);
      for(const edge of [-1,1])for(let k=0;k<28;k++){
        instance(cyl,tint,k%2?'#c99a8a':'#d2a694',x+edge*(w/2-.048),.499,z-1.44+k*.106,.033,.59,.033);
      }
      box(x,.855,z,w-.021,.083,d-.036,bronze,.034);box(x,.967,z,w+.010,.146,d+.012,stone,.068);
      // Brass beading on the marble rim catches the shelf lighting at walking height.
      box(x,.908,z,w+.014,.013,d+.015,bronze,.006);
    }
  }
  products[area].forEach((product,i)=>hero(product,i%2?1.74:-1.74,i<2?3.43:5.34,i));
  bakeParts(fixed);fixed.traverse(o=>{if(o instanceof T.Mesh&&(o.material===ao||o.material===glow||o.material.transparent))o.castShadow=false;});
  group.add(fixed);
  for(const [geo,mats] of batches)for(const [mat,b] of mats){
    const part=new T.InstancedMesh(geo,mat,b.matrices.length);
    b.matrices.forEach((transform,i)=>{part.setMatrixAt(i,transform);part.setColorAt(i,b.colors[i]);});
    part.computeBoundingSphere();part.receiveShadow=true;part.castShadow=false;group.add(part);
  }
  return {group,anchors,collisions};
}
