import * as T from 'three';
import { bakeParts, curve, finish, mesh, oval, painted, rod, round, softBox, v } from './product-geometry';

type XY=[number,number];
type Section=[height:number,rx:number,rz:number,x?:number];
const half=Math.PI/2, tau=Math.PI*2;

function path(points:XY[],smooth=.16){
  const shape=new T.Shape(),last=points.length-1;
  for(let i=0;i<points.length;i++){
    const [x,y]=points[i],a=points[i?i-1:last],b=points[i===last?0:i+1];
    const sx=x+(a[0]-x)*smooth,sy=y+(a[1]-y)*smooth;
    if(!i)shape.moveTo(sx,sy);else shape.lineTo(sx,sy);
    shape.quadraticCurveTo(x,y,x+(b[0]-x)*smooth,y+(b[1]-y)*smooth);
  }
  shape.closePath();return shape;
}
function casting(g:T.Group,outline:XY[],depth:number,material:T.Material,z=0,bevel=.13,hole?:XY[]){
  const shape=path(outline);if(hole)shape.holes.push(path(hole));
  const geo=new T.ExtrudeGeometry(shape,{depth,bevelEnabled:bevel>0,bevelSegments:2,steps:1,bevelThickness:bevel,bevelSize:bevel,curveSegments:4});
  return mesh(g,geo,material,0,0,z-depth/2);
}
function shell(g:T.Group,sections:Section[],power:number,material:T.Material,flutes=0){
  const p:number[]=[],uv:number[]=[],idx:number[]=[],n=flutes?96:40;
  for(const [j,[height,rx,rz,x=0]] of sections.entries())for(let i=0;i<n;i++){
    const a=tau*i/n,rad=1+flutes*.5*(Math.cos(14*a+.9*Math.sin(j/sections.length*Math.PI))-1),s=Math.sin(a),c=Math.cos(a);
    p.push(x+rx*rad*Math.sign(s)*Math.abs(s)**(2/power),height,rz*rad*Math.sign(c)*Math.abs(c)**(2/power));uv.push(i/n,j/(sections.length-1));
    if(j+1<sections.length){const a=j*n+i,b=j*n+(i+1)%n;idx.push(a,b,a+n,b,b+n,a+n);}
  }
  const top=(sections.length-1)*n;
  for(let i=1;i<n-1;i++)idx.push(0,i+1,i,top,top+i,top+i+1);
  const geo=new T.BufferGeometry();geo.setIndex(idx);geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals();return mesh(g,geo,material);
}
function printing(g:T.Group,x:number,y:number,z:number,w:number,h:number,lines:[string,string,string][],angle=0){
  if(typeof document==='undefined')return;
  const tex=painted(512,256,c=>{c.textAlign='center';c.textBaseline='middle';lines.forEach(([s,font,col],i)=>{c.fillStyle=col;c.font=font;c.fillText(s,256,(i+.5)*256/lines.length,490);});});
  const mat=new T.MeshBasicMaterial({map:tex,transparent:true,alphaTest:.06,depthWrite:false,toneMapped:false});
  mesh(g,new T.PlaneGeometry(w,h),mat,x,y,z).rotation.y=angle;
}
function sideButton(g:T.Group,x:number,y:number,z:number,r:number,m:T.Material,d=.15){const c=round(g,r,r,d,m,x,y,z,24);c.rotation.x=half;return c;}
function chuck(g:T.Group,x:number,y:number,r1:number,r2:number,length:number,m:T.Material,sides=32){const c=round(g,r1,r2,length,m,x,y,0,sides);c.rotation.z=half;return c;}
function glass(color:string,opacity=.34){return new T.MeshPhysicalMaterial({color,transparent:true,opacity,roughness:.13,metalness:.06,clearcoat:1,clearcoatRoughness:.10,depthWrite:false,side:T.DoubleSide});}
const textWhite='#eeeae1';

function drill(g:T.Group){
  const green=finish('#164331',.48),rubber=finish('#262a28',.76),trim=finish('#525751',.48),red=finish('#d62d29',.39),steel=finish('#aeb5b6',.23,.83);
  casting(g,[[-5.7,8.0],[-5.7,10.69],[-4.2,11.87],[.40,12.25],[3.46,11.88],[4.58,10.35],[4.42,8.28],[2.25,6.83],[2.49,4.35],[3.58,1.20],[3.06,.44],[.48,.27],[-.35,1.10],[-1.16,4.54],[-1.6,6.92],[-3.10,7.92]],3.62,green);
  casting(g,[[1.62,6.69],[2.16,5.87],[2.55,3.83],[3.61,1.12],[3.11,.34],[.51,.19],[-.26,.84],[-.69,2.50],[.15,3.01],[.69,2.90],[1.04,3.53],[.58,5.15]],3.66,rubber,0,.08);
  casting(g,[[1.78,11.92],[3.62,11.69],[4.63,10.35],[4.54,8.34],[3.7,7.80],[2.57,8.26],[3.16,9.23]],3.64,rubber,0,.07);
  casting(g,[[-2.08,7.82],[-.79,7.74],[-.78,5.92],[-1.88,5.72],[-2.40,6.39]],2.33,red,0,.09);
  for(let i=0;i<4;i++){const slot=softBox(g,.68,.17,.08,.033,rubber,1.33+i*.32,10.77-i*.28,1.95);slot.rotation.z=-.49;}
  softBox(g,1.04,.45,4.02,.16,red,.09,7.98,0);softBox(g,2.65,.21,1.01,.10,rubber,.93,12.33,0);
  chuck(g,-5.70,9.78,1.75,1.86,1.56,trim);chuck(g,-6.72,9.78,1.47,1.66,1.05,rubber,24);
  chuck(g,-7.41,9.78,1.11,1.38,.49,steel);chuck(g,-8.22,9.78,.31,.32,1.28,steel,6);chuck(g,-8.96,9.78,.07,.29,.26,steel,4);
  for(const [x,y] of [[2.77,9.76],[.58,1.33],[-3.73,8.59]])sideButton(g,x,y,1.98,.14,trim,.08);
  // A silver wrap traces the motor and grip on the IXO 7; its logo sits in a black recess.
  casting(g,[[-3.97,10.98],[-1.42,11.12],[1.00,11.44],[1.32,12.12],[2.12,12.12],[2.01,10.82],[-2.90,10.35],[-2.90,9.20],[1.58,9.33],[2.59,8.35],[2.66,6.25],[3.58,1.83],[2.85,1.23],[2.01,1.46],[2.42,2.51],[1.57,6.88],[1.16,8.13],[-3.92,8.23]],.14,steel,1.94,.035);
  softBox(g,4.52,1.13,.14,.065,rubber,-1.47,9.81,2.058);
  printing(g,-1.47,9.81,2.145,3.05,.81,[['BOSCH','bold 154px Arial','#d73231']]);
}
function saw(g:T.Group){
  const green=finish('#164b39',.45),rubber=finish('#262b28',.72),red=finish('#c73229',.39),steel=finish('#b2b7b7',.29,.77);
  softBox(g,18.9,.51,7.53,.22,steel,.24,.34,0);softBox(g,12.90,.34,6.91,.16,rubber,.05,.79,0);
  const rim:XY[]=[[-7.74,2.55],[-7.88,9.65],[-7.38,12.93],[-6.33,14.61],[-3.12,15.82],[2.85,15.64],[5.01,14.13],[6.68,10.62],[7.45,7.01],[6.13,4.96],[2.33,3.91],[-1.65,4.02],[-3.08,2.47]];
  const gripHole:XY[]=[[-4.74,11.76],[-3.60,13.50],[1.58,13.54],[3.06,12.75],[3.82,10.78],[2.80,9.58],[-2.84,10.05]];
  casting(g,rim,5.68,green,0,.22,gripHole);
  casting(g,[[-3.61,15.09],[-2.73,15.86],[2.90,15.72],[4.86,14.35],[5.86,12.49],[4.79,11.83],[3.78,13.49],[2.24,14.12],[-2.61,14.39]],5.60,rubber,0,.09);
  casting(g,[[2.28,13.44],[3.72,12.74],[4.20,11.48],[3.43,10.49],[2.41,10.96]],3.28,red);
  for(let i=0;i<6;i++)softBox(g,.24,2.13,.14,.06,rubber,2.36+i*.55,6.95+i*.07,2.94).rotation.z=-.31;
  for(const [x,y] of [[-6.49,11.07],[-5.8,4.43],[5.88,7.94]])sideButton(g,x,y,2.91,.16,steel);
  // Reciprocating shaft, steel blade and the wire finger guard in front of it.
  round(g,.49,.42,3.36,steel,-5.73,3.53,0);softBox(g,.58,2.94,.09,.04,steel,-5.75,1.55,0);
  for(let i=0;i<9;i++)casting(g,[[-6.02,.19+i*.29],[-6.25,.33+i*.29],[-6.00,.44+i*.29]],.105,steel,0,.012);
  curve(g,[v(-7.37,5.4,-1.7),v(-7.87,2.15,-1.66),v(-7.9,1.65,0),v(-7.87,2.15,1.66),v(-7.37,5.4,1.7)],.12,steel);
  chuck(g,7.13,6.2,1.12,.97,2.38,rubber);curve(g,[v(7.92,6.13,0),v(9.27,5.89,0),v(10.03,4.33,-.80),v(9.50,2.33,-2.0),v(7.32,1.14,-3.09)],.29,rubber);
  printing(g,-3.18,7.27,3.10,4.73,1.58,[['BOSCH','bold 132px Arial','#d83330'],['PST 650','bold 70px Arial',textWhite]]);
}
function sander(g:T.Group){
  const blue=finish('#536a86',.45),rubber=finish('#292d2e',.7),caseGrey=finish('#566163',.56),red=finish('#ca3328',.36),abrasive=finish('#b18360',.94);
  round(g,6.25,6.23,.18,abrasive,-1.62,.12,0,56);round(g,6.21,6.23,.76,rubber,-1.62,.58,0,56);
  for(let i=0;i<8;i++){const a=i*tau/8;round(g,.47,.47,.03,rubber,-1.62+3.99*Math.cos(a),.018,3.99*Math.sin(a),16);}
  const base=shell(g,[[.96,5.4,5.4],[1.23,5.72,5.68],[2.60,5.56,5.50],[3.73,4.70,4.66],[4.56,3.73,3.9]],2.1,blue);base.position.x=-1.62;
  casting(g,[[-5.86,3.31],[-5.93,6.62],[-4.98,8.58],[-4.38,9.99],[-4.70,11.85],[-3.41,12.98],[.15,13.30],[3.25,12.49],[4.57,10.65],[3.81,9.57],[1.21,9.17],[.24,8.21],[1.41,6.27],[2.81,4.76],[1.47,3.55]],6.01,blue,0,.32);
  const top=oval(g,-.51,12.64,0,4.77,1.23,3.58,rubber);top.rotation.z=-.035;
  softBox(g,1.31,1.82,.33,.13,red,-3.73,10.26,3.17);for(let i=0;i<4;i++)softBox(g,.33,.89,.12,.05,rubber,-3.11+i*.73,5.53,3.11);
  chuck(g,3.22,3.78,1.47,1.65,3.12,rubber);
  softBox(g,6.48,2.64,5.03,.79,finish('#519493',.35,.10),7.15,3.58,0);softBox(g,6.68,.74,5.21,.31,caseGrey,7.15,5.02,0);curve(g,[v(3.43,12.42,0),v(5.43,12.12,0),v(6.83,10.53,-.42),v(8.76,8.52,-1.19),v(9.72,7.08,-1.69)],.21,rubber);softBox(g,.54,3.21,5.13,.20,rubber,10.38,3.80,0);
  for(let i=0;i<9;i++)softBox(g,.21,2.00,.18,.07,rubber,4.69+i*.64,3.84,2.47);
  printing(g,-.60,10.83,3.32,4.52,1.53,[['BOSCH','bold 142px Arial','#e23a34'],['Professional','68px Arial',textWhite]]);
}
function tape(g:T.Group){
  const yellow=finish('#f0b20b',.40),rubber=finish('#242523',.70),steel=finish('#b2b8b8',.28,.78);
  casting(g,[[-3.19,.29],[-3.78,1.04],[-3.82,4.21],[-3.12,6.52],[-1.50,7.31],[1.23,7.35],[2.89,6.65],[3.76,4.74],[3.63,1.38],[2.92,.28]],3.79,rubber,0,.23);
  casting(g,[[-3.57,1.62],[-3.37,4.44],[-2.72,6.26],[-1.15,6.93],[1.23,6.88],[2.84,6.14],[3.32,4.26],[2.68,3.36],[1.40,4.08],[-.54,4.04],[-2.00,2.40]],3.90,yellow,0,.11);
  sideButton(g,.02,3.85,2.06,2.39,rubber,.27);sideButton(g,.02,3.85,2.23,1.95,yellow,.13);
  printing(g,.02,3.90,2.32,3.58,2.65,[['STANLEY','bold 100px Arial','#1b211f'],['FATMAX','bold italic 115px Arial','#1b211f'],['5 m','bold 62px Arial','#1b211f']]);
  softBox(g,2.04,.52,1.85,.22,rubber,-1.5,7.32,0);softBox(g,4.24,.119,2.98,.045,yellow,-5.24,.49,-.07);
  for(let i=0;i<17;i++)softBox(g,.031,.04,i%4?.43:.92,.01,rubber,-7.14+i*.23,.568,-1.2+(i%4?.0:.22));
  softBox(g,.13,.89,2.91,.056,steel,-7.43,.67,-.07);softBox(g,1.63,3.52,.23,.10,steel,.53,3.05,-2.03);
}

function scent(g:T.Group,id:string){
  const gold=finish('#d4aa60',.23,.78),silver=finish('#d0d1cc',.20,.85),black=finish('#222224',.24,.17),clear=glass('#f4ece0',.26);
  if(id==='perfume-amber'){
    const body:Section[]=[[0,1.94,1.43],[.37,2.27,1.68],[2.55,2.21,1.63],[5.50,1.79,1.31],[7.63,1.54,1.23],[9.11,1.87,1.40],[10.78,2.12,1.51],[11.68,1.87,1.34],[12.25,.88,.84]];
    shell(g,[[0,2.04,1.44],[.35,2.27,1.62],[6.36,2.26,1.58],[11.68,2.24,1.57],[12.10,2.01,1.42],[12.25,.84,.83]],5.8,clear);shell(g,body.slice(1,-1).map(([y,x,z])=>[y+.08,x*.90,z*.89] as Section),2.18,finish('#dfb56a',.25,.10),.07);
    round(g,.84,.83,.50,gold,0,12.18,0);oval(g,.18,12.99,0,1.09,.75,.81,gold);
    const spiral=[];for(let i=0;i<42;i++){const t=i/41,a=t*tau*2.19,r=.90*(1-.91*t);spiral.push(v(-1.23+Math.cos(a)*r,13.07+Math.sin(a)*r,.01+t*.13));}
    curve(g,spiral,.126,gold);curve(g,[v(.59,12.65,0),v(1.40,12.51,0),v(1.83,13.05,0),v(1.61,13.68,0),v(1.45,13.48,0)],.19,gold);
    printing(g,0,5.99,1.47,2.71,2.03,[['ORGANZA','italic 110px Georgia','#654019'],['GIVENCHY','66px Arial','#654019']]);
  }else if(id==='perfume-rose'){
    shell(g,[[0,2.57,1.08],[.23,2.77,1.28],[1.08,2.94,1.40],[4.16,3.05,1.47],[5.67,2.91,1.38],[6.07,2.46,1.18],[6.23,.70,.67]],5.1,clear);
    const pos:number[]=[],idx:number[]=[],uv:number[]=[],n=56;
    for(let j=0;j<5;j++)for(let i=0;i<n;i++){
      const a=i*tau/n,s=Math.sin(a),c=Math.cos(a),x=Math.sign(s)*Math.abs(s)**.54,z=Math.sign(c)*Math.abs(c)**.54;
      const width=[2.39,2.62,2.78,2.77,.02][j];pos.push(x*width,[.79+1.02*Math.abs(x)**2,1.17+.54*x*x,3.82,5.20,5.20][j],z*[.89,1.10,1.22,1.23,.01][j]);uv.push(i/n,j/4);
      if(j<4){const a=j*n+i,b=j*n+(i+1)%n;idx.push(a,b,a+n,b,b+n,a+n);}
    }
    const body=new T.BufferGeometry();body.setIndex(idx);body.setAttribute('position',new T.Float32BufferAttribute(pos,3));body.setAttribute('uv',new T.Float32BufferAttribute(uv,2));body.computeVertexNormals();mesh(g,body,finish('#e6a293',.24,.05));
    round(g,.72,.68,.88,silver,0,6.53,0);softBox(g,2.12,1.95,1.86,.24,glass('#eee9ee',.50),0,7.72,0);round(g,.35,.36,.83,silver,0,7.45,0);
    const ribbon=finish('#b4b1b2',.59,.18);ribbon.side=T.DoubleSide;
    for(const side of [-1,1]){const tab=casting(g,[[.21,6.58],[1.07,6.88],[2.37,6.86],[1.88,6.37],[1.94,5.92],[.71,6.22]],.055,ribbon,-.24,.015);tab.rotation.z=side>0?.04:-.32;tab.rotation.y=side*.31;}
  }else if(id==='perfume-night'){
    shell(g,[[0,2.72,2.72],[.29,2.93,2.93],[.72,3.03,3.03],[8.46,3.03,3.03],[8.92,2.97,2.97],[9.12,2.70,2.70],[9.32,1.10,1.10]],2,glass('#d0d6d1',.58));
    const leather=finish('#222526',.78);
    if(typeof document!=='undefined'){
      const weave=painted(128,128,c=>{c.fillStyle='#777';c.fillRect(0,0,128,128);for(const d of [-1,1])for(let i=-128;i<256;i+=4){c.strokeStyle=d>0?'#aaa':'#555';c.lineWidth=1;c.beginPath();c.moveTo(i,0);c.lineTo(i+d*128,128);c.stroke();}});
      weave.wrapS=weave.wrapT=T.RepeatWrapping;weave.repeat.set(10,4);leather.bumpMap=weave;leather.bumpScale=.035;
    }
    round(g,3.048,3.048,6.54,leather,0,5.09,0,64);round(g,2.95,2.96,.14,silver,0,1.04,0,56);round(g,1.37,1.39,.38,silver,0,9.33,0);
    round(g,1.67,1.65,2.51,silver,0,10.70,0,48);for(let i=0;i<52;i++){const a=i*tau/52;rod(g,v(1.665*Math.sin(a),9.50,1.665*Math.cos(a)),v(1.665*Math.sin(a),11.9,1.665*Math.cos(a)),.015,black);}
    sideButton(g,0,3.52,3.08,.55,silver,.085);sideButton(g,0,3.52,3.13,.405,black,.038);
    const star=Array.from({length:48},(_,i)=>{const a=i*tau/48,r=.261*(1+.19*Math.cos(a*6));return [r*Math.cos(a),3.52+r*Math.sin(a)] as XY;});casting(g,star,.035,silver,3.16,.007);
    printing(g,0,1.34,2.99,4.37,.47,[['MONTBLANC  EXPLORER','bold 80px Arial','#414448']]);
  }else{
    const shape:Section[]=[[0,2.13,1.20],[.34,2.37,1.39],[1.72,2.52,1.49],[4.65,2.36,1.43],[6.60,2.27,1.40],[8.47,2.33,1.42],[9.22,2.04,1.28],[9.61,.91,.85]];
    shell(g,shape,3.8,glass('#2f8dba',.44));shell(g,shape.slice(1,-1).map(([y,x,z])=>[y+.04,x*.91,z*.90] as Section),3.7,finish('#1374aa',.22,.13));
    round(g,.96,.96,.34,silver,0,9.73,0);shell(g,[[9.84,1.26,1.26],[9.93,1.32,1.32],[12.24,1.29,1.29],[12.45,1.20,1.20]],2.04,black);
    printing(g,0,6.13,1.46,3.68,3.30,[['DAVIDOFF','84px Georgia',textWhite],['Cool Water','italic 118px Georgia',textWhite],['EAU DE TOILETTE','48px Arial',textWhite]]);
  }
}

const products:Record<string,[name:string,make:(g:T.Group)=>void]>={
  'tool-drill':['Bosch IXO 7',drill],'tool-saw':['Bosch PST 650',saw],'tool-sander':['Bosch Professional GEX 125-1 AE',sander],'tool-measure':['Stanley FATMAX PRO AutoLock',tape],
  'perfume-amber':['Givenchy Organza',g=>scent(g,'perfume-amber')],'perfume-rose':['Lancôme La Vie est Belle',g=>scent(g,'perfume-rose')],
  'perfume-night':['Montblanc Explorer',g=>scent(g,'perfume-night')],'perfume-fresh':['Davidoff Cool Water',g=>scent(g,'perfume-fresh')],
};
export function boutiqueProduct(id:string):T.Group|undefined{
  if(!Object.hasOwn(products,id))return;
  const [name,make]=products[id],g=new T.Group();g.name=name;make(g);bakeParts(g);
  const bounds=new T.Box3().setFromObject(g),center=bounds.getCenter(new T.Vector3());
  for(const obj of g.children){const p=obj as T.Mesh;p.geometry.translate(-center.x,-bounds.min.y,-center.z);p.geometry.scale(.01,.01,.01);if((p.material as T.Material).transparent)p.castShadow=false;}
  return g;
}
