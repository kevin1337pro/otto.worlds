import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { boutiqueProduct } from './boutique-products';
import { bakeParts, finish, mesh, oval, painted, rod, round, softBox, v } from './product-geometry';
import { sequence } from './loft-surfaces';
import type { Materials } from './materials';
import type { RoomScene } from './scene';

const half=Math.PI/2,tau=Math.PI*2;
const collection=[
  {id:'perfume-amber',house:'GIVENCHY',name:'Organza',x:-1.02,z:5.26,scale:2.28},
  {id:'perfume-rose',house:'LANCÔME',name:'La Vie est Belle',x:1.02,z:5.26,scale:3.26},
  {id:'perfume-night',house:'MONTBLANC',name:'Explorer',x:-.99,z:7.89,scale:2.58},
  {id:'perfume-fresh',house:'DAVIDOFF',name:'Cool Water',x:.99,z:7.89,scale:2.58},
] as const;

/** Backlit ivory onyx, with translucent cloudy strata and narrow, broken mineral seams. */
function cutOnyx(){
  const map=painted(512,384,c=>{
    const p=c.createImageData(512,384),r=sequence(1408);
    for(let y=0;y<384;y++)for(let x=0;x<512;x++){
      const a=x/512*tau,b=y/384*tau;
      const drift=.32*Math.sin(2*a-b)+.34*Math.sin(a+2*b)+.115*Math.sin(3*a+4*b)+.047*Math.sin(7*a-3*b);
      const phase=2*a+b+drift,vein=Math.cos(phase),fine=Math.cos(3*phase+.86*Math.sin(a-b));
      const trace=Math.exp(-Math.abs(vein)*56)*(.31+.69*Math.abs(Math.sin(.5*a+b)))+Math.exp(-Math.abs(vein+.14+.12*Math.sin(a))*55)*.34;
      const cloud=Math.sin(phase+.24*Math.cos(3*a))*3+3.1*Math.sin(b+drift)+2.5*Math.cos(2*b+a+.8*drift);
      const grain=cloud+2.2*fine+(r()-.5)*3.2;
      const i=(y*512+x)*4;p.data[i]=230+grain-14*trace;p.data[i+1]=222+grain-21*trace;p.data[i+2]=204+grain-24*trace;p.data[i+3]=255;
    }c.putImageData(p,0,0);
  });
  map.wrapS=map.wrapT=T.RepeatWrapping;
  return new T.MeshPhysicalMaterial({map,roughness:.31,metalness:.035,clearcoat:.22,clearcoatRoughness:.35,
    emissive:'#fff2d6',emissiveMap:map,emissiveIntensity:.20});
}
function smokedMirror(){
  const map=painted(384,256,c=>{
    const image=c.createImageData(384,256),r=sequence(634);
    for(let y=0;y<256;y++)for(let x=0;x<384;x++){
      const u=x/383,t=y/255,edge=Math.sin(Math.PI*u)**.39;
      const stripe=(Math.exp(-((u-.22-.065*t)**2)/.0038)+.53*Math.exp(-((u-.75-.065*t)**2)/.010));
      const k=edge*(7*Math.cos(t*2.2)+27*stripe)+(r()-.5)*2;
      const i=(y*384+x)*4;image.data[i]=42+k;image.data[i+1]=44+k;image.data[i+2]=41+k;image.data[i+3]=255;
    }c.putImageData(image,0,0);
  });return new T.MeshStandardMaterial({map,roughness:.29,metalness:.42});
}
function tracked(c:CanvasRenderingContext2D,text:string,x:number,y:number,gap:number){
  const glyphs=[...text],widths=glyphs.map(char=>c.measureText(char).width);
  let px=x-(widths.reduce((sum,n)=>sum+n,0)+gap*(glyphs.length-1))*.5;
  c.textAlign='left';c.textBaseline='middle';glyphs.forEach((s,i)=>{c.fillText(s,px,y);px+=widths[i]+gap;});
}
function lettering(text:string,font:string,color:string,tracking:number){
  const tex=painted(1536,256,c=>{c.font=font;c.fillStyle=color;tracked(c,text,768,133,tracking);});
  return new T.MeshBasicMaterial({map:tex,transparent:true,alphaTest:.045,depthWrite:false,toneMapped:false});
}
function materialsReady(group:T.Object3D){
  for(let o:T.Object3D|null=group;o;o=o.parent)(o as T.Object3D<T.Object3DEventMap & {assetsready:{}}>).dispatchEvent({type:'assetsready'});
}

export function perfumeStudio(m:Materials):RoomScene{
  const group=new T.Group(),architecture=new T.Group(),anchors:RoomScene['anchors']=[],collisions:RoomScene['collisions']=[];
  group.name='Parfümerie · Duftstudio';
  const onyx=cutOnyx(),mirror=smokedMirror(),bone=finish('#ece9de',.65),charcoal=finish('#222521',.40,.17),
    softBlack=finish('#30322d',.58),darkBronze=finish('#605a4c',.41,.63),brass=finish('#b09a77',.31,.71),
    leather=finish('#a27e61',.58,.025),creamLeather=finish('#ece5d7',.63);
  const line=new T.MeshBasicMaterial({color:'#fff4d8',toneMapped:false}),diffuser=new T.MeshBasicMaterial({color:'#fffdf0',toneMapped:false});
  const ink=new T.MeshStandardMaterial({roughness:.39,metalness:.12}),spark=new T.MeshStandardMaterial({roughness:.21,metalness:.60});
  const pick=new T.MeshBasicMaterial({visible:false}),random=sequence(80531);
  const cube=new T.BoxGeometry(1,1,1),bevel=new RoundedBoxGeometry(1,1,1,1,.12),cylinder=new T.CylinderGeometry(.5,.5,1,16),
    taper=new T.CylinderGeometry(.41,.5,1,16);
  type Batch={trs:T.Matrix4[],colors:T.Color[]};
  const batches=new Map<T.BufferGeometry,Map<T.Material,Batch>>(),pose=new T.Object3D();
  function instance(geo:T.BufferGeometry,mat:T.Material,col:string,x:number,y:number,z:number,w:number,h:number,d:number,rx=0,ry=0,rz=0){
    let mats=batches.get(geo);if(!mats){mats=new Map();batches.set(geo,mats);}let b=mats.get(mat);if(!b){b={trs:[],colors:[]};mats.set(mat,b);}
    pose.position.set(x,y,z);pose.scale.set(w,h,d);pose.rotation.set(rx,ry,rz,'YXZ');pose.updateMatrix();b.trs.push(pose.matrix.clone());b.colors.push(new T.Color(col));
  }
  function box(x:number,y:number,z:number,w:number,h:number,d:number,mat:T.Material,r=0){
    return r?softBox(architecture,w,h,d,r,mat,x,y,z):mesh(architecture,new T.BoxGeometry(w,h,d),mat,x,y,z);
  }
  function sheet(x:number,y:number,z:number,w:number,h:number,mat:T.Material,yaw=Math.PI){const obj=mesh(architecture,new T.PlaneGeometry(w,h),mat,x,y,z);obj.rotation.y=yaw;return obj;}
  function block(x:number,z:number,w:number,d:number){collisions.push(new T.Box2(new T.Vector2(x-w/2-.22,z-d/2-.22),new T.Vector2(x+w/2+.22,z+d/2+.22)));}
  function fit(x:number,y:number,z:number,w:number,h:number,d:number,mat:T.Material,r=.1){
    // A horizontal capsule with a generous plan radius but crisp, thin vertical lips.
    const shape=new T.Shape(),a=w/2,b=d/2,rad=Math.min(a*.98,b*.98,r);
    shape.moveTo(-a+rad,-b);shape.lineTo(a-rad,-b);shape.quadraticCurveTo(a,-b,a,-b+rad);shape.lineTo(a,b-rad);
    shape.quadraticCurveTo(a,b,a-rad,b);shape.lineTo(-a+rad,b);shape.quadraticCurveTo(-a,b,-a,b-rad);shape.lineTo(-a,-b+rad);shape.quadraticCurveTo(-a,-b,-a+rad,-b);
    const geo=new T.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false,curveSegments:9});geo.rotateX(-half);
    // Supply metre-scaled coordinates for the cut faces of the illuminated slab.
    if(mat===onyx){const uv=geo.getAttribute('uv');for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*.67,uv.getY(i)*.85);}
    return mesh(architecture,geo,mat,x,y-h/2,z);
  }
  function imagePanel(x:number,y:number,z:number,w:number,h:number,url:string){
    const material=new T.MeshBasicMaterial({color:'#ddd9cb',toneMapped:false});
    sheet(x,y,z,w,h,material);
    new T.TextureLoader().load(url,map=>{map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;material.map=map;material.color.set('#ffffff');material.needsUpdate=true;materialsReady(group);},undefined,()=>materialsReady(group));
  }
  const blotter=finish('#f2eadc',.87),glass=new T.MeshPhysicalMaterial({color:'#dadfd4',metalness:.08,roughness:.13,transparent:true,opacity:.22,clearcoat:.65,depthWrite:false});

  // Monolithic display islands are separated by a continuous centre aisle. Front and
  // rear stones differ in height to keep the second pair visible above the first.
  for(const [i,p] of collection.entries()){
    const rear=i>1,side=Math.sign(p.x),x=side*(rear?1.45:1.54),z=p.z,w=rear?1.57:1.72,d=rear?1.24:1.54;
    const top=rear?1.194:.985;
    block(x,z,w,d);
    fit(x,.091,z,w-.19,.170,d-.18,darkBronze,.29);
    fit(x,.174,z,w-.095,.031,d-.097,brass,.29);
    fit(x,(top-.20)/2+.182,z,w-.055,top-.20,d-.055,rear?charcoal:onyx,.30);
    fit(x,top-.0355,z,w,.071,d,rear?onyx:bone,.32);
    fit(x,top-.084,z,w-.027,.013,d-.024,brass,.31);
    if(!rear){
      fit(x,.214,z,w-.048,.014,d-.049,line,.30);
      // Parallel knife lines against luminous stone give the face a deliberate datum.
      for(const q of [-1,1])box(x+q*.17,top-.37,z-d/2+.023,.010,.47,.008,darkBronze);
    }else{
      for(let j=0;j<20;j++)instance(cube,ink,j%3?'#3c4039':'#56574d',x+side*(w*.5-.029),.641,z-.43+j*.046,.009,.64,.013);
    }
    const plinth=rear?.10:.113,py=top+plinth;
    const goods=new T.Group();goods.userData.productId=p.id;group.add(goods);
    round(goods,.276,.296,plinth,brass,p.x,top+plinth/2+.001,z,48);
    round(goods,.275,.276,.016,rear?bone:charcoal,p.x,py+.009,z,48);
    const bottle=boutiqueProduct(p.id)!;bottle.scale.setScalar(p.scale);bottle.rotation.y=Math.PI+side*.17;bottle.position.set(p.x,py+.018,z);
    bottle.userData.productId=p.id;group.add(bottle);
    const bb=new T.Box3().setFromObject(bottle),sz=bb.getSize(new T.Vector3()),proxy=new T.Mesh(cube,pick);bb.getCenter(proxy.position);
    proxy.scale.set(Math.max(.23,sz.x+.045),sz.y+.043,Math.max(.18,sz.z+.044));proxy.userData.productId=p.id;group.add(proxy);
    const marker=v(p.x,py+sz.y+.205,z);anchors.push({id:p.id,label:p.house+' '+p.name,object:bottle,position:marker});
    const tx=side*(rear?1.64:1.73);
    const plaque=softBox(goods,.56,.154,.018,.008,brass,tx,top-.17,z-d/2+.014);
    const ticket=painted(640,170,c=>{
      c.fillStyle=rear?'#32352f':'#e9e3d6';c.fillRect(0,0,640,170);c.font='600 25px Arial';c.fillStyle=rear?'#dbcaab':'#655d4d';tracked(c,p.house,320,43,3.8);
      c.fillStyle=rear?'#f7f3e8':'#262925';c.font='500 50px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText(p.name,320,112,597);
    });
    const paper=mesh(goods,new T.PlaneGeometry(.542,.144),new T.MeshBasicMaterial({map:ticket,toneMapped:false}),tx,plaque.position.y,plaque.position.z-.011);paper.rotation.y=Math.PI;
    // A tester bottle and an upright pair of scent strips occupy the outboard end.
    const bx=side*(rear?1.89:2.04),bz=z+.09;
    round(architecture,.081,.087,.033,brass,bx,top+.018,bz,24);round(architecture,.046,.039,.159,glass,bx,top+.105,bz,24);
    round(architecture,.050,.050,.037,brass,bx,top+.195,bz,22);
    for(const n of [-1,1]){const strip=box(bx+n*.052,top+.153,bz-.156,.024,.191,.003,blotter);strip.rotation.z=n*.12;}
    box(bx,top+.030,bz-.156,.17,.057,.058,charcoal,.012);
  }

  // Six blackened-bronze display cabinets, framed like shallow vitrines. Brass pins
  // hold three cantilevered stone shelves; every bottle stands on a physical surface.
  const tones=['#c89c69','#e2c6af','#798e86','#555e68','#bf9186','#99a7aa','#a89b77','#5d565e'];
  function merchandise(side:number,x:number,y:number,z:number,k:number,theme:number){
    const w=.074+.026*((k+theme)%3),h=.118+.034*((k+theme)%4),d=.071+.008*(k%3),style=(theme+k)%4;
    const body=[bevel,cylinder,taper,bevel][style],color=tones[(theme+k*2)%tones.length];
    instance(body,ink,color,x,y+h*.415,z,w,h*.75,d);
    instance(body,spark,'#d7cbbb',x,y+h*.048,z,w*1.022,h*.067,d*1.018);
    instance(cylinder,spark,'#b3a78a',x,y+h*.831,z,w*.37,h*.084,d*.44);
    instance(style%2?bevel:cylinder,spark,style===2?'#494843':'#bcaa87',x,y+h*.96,z,w*.56,h*.211,d*.67);
    if(style===0||style===3){
      instance(cube,ink,'#e6ddc9',x-side*(w*.5+.002),y+h*.45,z,.004,h*.26,d*.69);
      instance(cube,ink,'#605e52',x-side*(w*.5+.005),y+h*.47,z,.004,.004,d*.46);
    }
  }
  for(const side of [-1,1])for(let i=0;i<3;i++){
    const z=[3.10,6.12,9.12][i],w=2.57,x=side*4.27,wall=side*4.55;
    box(wall,1.73,z,.15,2.52,w+.15,softBlack,.052);
    sheet(wall-side*.081,1.78,z,w-.081,2.30,mirror,side<0?half:-half);
    box(x,.352,z,.64,.655,w+.094,charcoal,.041);box(x,.693,z,.69,.059,w+.15,onyx,.019);
    for(const q of [-1,1]){
      box(x,1.746,z+q*(w/2+.034),.64,2.53,.038,brass,.008);
      box(x-side*.29,1.759,z+q*(w/2-.017),.020,2.32,.021,line,.007);
    }
    box(x,3.030,z,.70,.101,w+.15,darkBronze,.027);
    box(x-side*.16,2.972,z,.267,.015,w+.051,diffuser,.006);
    for(const [j,y] of [1.01,1.62,2.22].entries()){
      const width=w-.139;box(x,y,z,.57,.047,width,onyx,.016);
      box(x-side*.28,y-.028,z,.014,.025,width-.018,brass,.006);
      box(x-side*.190,y-.034,z,.037,.012,width-.094,line,.004);
      for(const q of [-1,1])rod(architecture,v(wall-side*.092,y-.043,z+q*width*.39),v(x-side*.17,y-.043,z+q*width*.39),.015,brass);
      for(let k=0;k<8;k++){
        const wz=z-1.026+k*.289+.015*Math.sin(i+k),wx=x-side*(.114+.016*(k%3));
        merchandise(side,wx,y+.024,wz,k,i*3+j+(side>0?2:0));
        if((k+i+j)%3===1){const hh=.140+random()*.074;
          instance(bevel,ink,['#c8bead','#6f7264','#beb4a6'][j],x+side*.09,y+.026+hh/2,wz-.046,.089,hh,.093);
          instance(cube,spark,'#c9b694',x+side*.042,y+.035+hh*.53,wz-.046,.005,.014,.065);
        }
      }
    }
    block(x,z,.70,w+.15);
  }

  // Editorial campaign bays flank a single matte-black wordmark and the consultation desk.
  box(0,2.23,12.026,8.96,3.82,.167,bone,.058);
  box(0,2.45,11.917,5.63,2.57,.108,charcoal,.047);
  box(0,3.752,11.903,5.59,.013,.085,brass);
  box(0,1.168,11.879,5.48,.014,.035,line);
  for(const q of [-1,1])box(q*2.777,2.44,11.856,.015,2.42,.019,brass,.006);
  sheet(0,2.83,11.851,5.12,.813,lettering('PARFÜMERIE','500 135px Arial','#f4f1e7',16));
  sheet(0,2.19,11.850,2.62,.35,lettering('DUFTBERATUNG','500 108px Arial','#d1ba98',19));
  box(0,2.401,11.849,.565,.012,.013,brass);
  for(const [q,photo,aspect] of [[-1,'perfume-amber',1],[1,'perfume-fresh',.75]] as const){
    const x=q*3.58,h=1.56/aspect;
    box(x,2.35,11.870,1.684,h+.127,.117,darkBronze,.046);box(x,2.35,11.802,1.616,h+.056,.027,line,.011);
    imagePanel(x,2.35,11.785,1.56,h,'/catalog/otto-originals/'+photo+'.jpg');
  }
  // The desk is set clear of the walls so a visitor can walk up to either end.
  fit(0,.110,10.75,2.93,.208,.71,darkBronze,.29);fit(0,.55,10.75,3.09,.73,.77,charcoal,.30);
  fit(0,.973,10.75,3.25,.134,.90,onyx,.34);fit(0,.899,10.75,3.20,.014,.86,brass,.31);
  for(let k=0;k<34;k++)instance(cube,ink,k%2?'#45463d':'#3e4239',-1.14+k*.069,.52,10.362,.012,.53,.013);
  box(.89,1.065,10.74,.44,.038,.227,brass,.016);for(let i=0;i<6;i++){
    const x=.72+i*.065;instance(cylinder,spark,'#a99a78',x,1.120,10.74,.032,.075,.032);
    instance(cylinder,ink,'#242923',x,1.166,10.74,.024,.020,.024);
  }
  // Blotter vessels and a closed bell jar make the counter a working scent library.
  round(architecture,.135,.145,.024,brass,-.39,1.055,10.79,32);
  const clocheProfile=[[.120,0],[.125,.012],[.124,.153],[.111,.201],[.083,.232],[.038,.248],[.014,.253]];
  mesh(architecture,new T.LatheGeometry(clocheProfile.map(([r,y])=>new T.Vector2(r,y)),36),glass,-.39,1.069,10.79);
  round(architecture,.018,.024,.038,brass,-.39,1.334,10.79,20);
  round(architecture,.051,.041,.086,m.ceramic,-.39,1.110,10.79,20);
  const booklet=box(.23,1.063,10.59,.315,.041,.201,blotter,.008);booklet.rotation.y=-.19;
  const cover=box(.21,1.093,10.59,.30,.017,.19,charcoal,.006);cover.rotation.y=-.15;
  round(architecture,.157,.171,.026,brass,-1.02,1.052,10.75,32);round(architecture,.021,.027,.311,darkBronze,-1.02,1.218,10.75,24);
  const dome=mesh(architecture,new T.SphereGeometry(.212,32,12,0,tau,0,half),brass,-1.02,1.368,10.75);dome.scale.y=.68;
  round(architecture,.201,.199,.009,diffuser,-1.02,1.366,10.75,32);
  block(0,10.75,3.25,.90);
  for(const q of [-1,1]){
    const x=q*2.27,z=10.24,chair=new T.Group();chair.position.set(x,0,z);chair.rotation.y=-q*.66;architecture.add(chair);
    round(chair,.280,.329,.037,darkBronze,0,.026,0,40);round(chair,.067,.078,.304,brass,0,.196,0,32);
    oval(chair,0,.422,0,.396,.118,.374,creamLeather);
    const profile=new T.CurvePath<T.Vector3>();
    const points=Array.from({length:15},(_,j)=>{const a=-1.24+j*2.48/14;return v(Math.sin(a)*.35,.677-.098*Math.abs(Math.sin(a))**2,-Math.cos(a)*.303);});
    profile.add(new T.CatmullRomCurve3(points));const rail=mesh(chair,new T.TubeGeometry(profile,32,.091,10,false),leather);rail.scale.y=1.03;
    for(const side of [-1,1])rod(chair,v(side*.31,.454,-.132),v(side*.326,.610,-.128),.022,brass);
    block(x,z,.81,.82);
  }

  // Quadruple slim linear pendants define the display axis. The off-axis stems keep
  // the view of the rear wordmark open, including from the centre of the entrance.
  for(const side of [-1,1])for(const [i,z] of [[0,4.41],[1,8.04]]){
    const x=side*(i?1.70:1.98),length=i?2.36:3.51,y=i?3.83:3.94;
    for(const dz of [-length*.37,length*.37]){
      round(architecture,.051,.056,.028,darkBronze,x,4.426,z+dz,20);
      rod(architecture,v(x,4.412,z+dz),v(x,y+.035,z+dz),.0045,darkBronze);
    }
    box(x,y,z,.084,.093,length,charcoal,.028);box(x,y-.052,z,.056,.014,length-.047,diffuser,.006);
    for(const q of [-1,1])box(x,y,z+q*(length/2-.060),.087,.097,.070,brass,.017);
  }
  // An oblong opal pendant marks the rear consultation area without covering its sign.
  for(const x of [-.88,.88])rod(architecture,v(x,4.443,10.64),v(x,3.781,10.64),.005,darkBronze);
  fit(0,3.759,10.64,2.40,.062,.27,brass,.13);fit(0,3.698,10.64,2.34,.075,.208,diffuser,.103);

  bakeParts(architecture);architecture.traverse(o=>{if(o instanceof T.Mesh&&(o.material.transparent||o.material instanceof T.MeshBasicMaterial))o.castShadow=false;});group.add(architecture);
  for(const [geo,mats] of batches)for(const [mat,b] of mats){const inst=new T.InstancedMesh(geo,mat,b.trs.length);
    b.trs.forEach((tr,i)=>{inst.setMatrixAt(i,tr);inst.setColorAt(i,b.colors[i]);});inst.computeBoundingSphere();inst.receiveShadow=true;group.add(inst);}
  return {group,anchors,collisions};
}
