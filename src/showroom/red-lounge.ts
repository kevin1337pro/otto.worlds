import * as T from 'three';
import type { Materials } from './materials';
import { bakeParts, finish, mesh, oval, painted, rod, round, softBox, v } from './product-geometry';
import { sequence } from './loft-surfaces';

const tau = Math.PI * 2;

function carpet() {
  const w=1024,h=452,random=sequence(7117);
  return painted(w,h,c=>{
    const data=c.createImageData(w,h);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const i=(y*w+x)*4;
      const loop=2.3*Math.cos(y*Math.PI*.85)+2*Math.cos(x*Math.PI*.65+(y%3))+(random()-.5)*12;
      const variation=2.8*Math.sin(.014*x+.045*y)*Math.sin(.067*y);
      data.data[i]=222+loop+variation;data.data[i+1]=211+loop+variation;data.data[i+2]=190+loop+variation;data.data[i+3]=255;
    }
    c.putImageData(data,0,0);
    for(const border of [5,8,15,20]){
      c.strokeStyle=border<10?'#bdad94':'#c8b79c';c.lineWidth=1.35;c.setLineDash(border===15?[2,3]:[]);
      c.strokeRect(border,border,w-2*border,h-2*border);
    }
    c.setLineDash([]);
    const px=(x:number)=>(x+2.88)*w/5.76, pz=(z:number)=>(z+1.25)*h/2.53;
    // Integrate contact occlusion into the wool, including the chaise and table's recessed foot.
    for(const [x,z,width,depth] of [[-.67,-.55,3.98,.96],[1.88,-.02,1.43,1.97],[-.35,.66,.97,.94]]){
      for(let j=12;j>=1;j--){
        const extra=.008*j;c.fillStyle='rgba(55,31,20,.042)';
        c.beginPath();c.roundRect(px(x-width/2-extra),pz(z-depth/2-extra),(width+extra*2)*w/5.76,(depth+extra*2)*h/2.53,depth>.95?18:60);c.fill();
      }
    }
  });
}

/** Cushions are crowned across each broad face. The thinner throw pillows pinch at their sewn edges. */
function upholstery(parent:T.Group,x:number,y:number,z:number,w:number,h:number,d:number,
    material:T.Material,thread:T.Material,kind:'seat'|'back'|'pillow',seed:number) {
  const pillow=kind==='pillow', geo=new T.BoxGeometry(2,2,2,14,12,10),
    p=geo.getAttribute('position'), n=geo.getAttribute('normal'), uv=geo.getAttribute('uv');
  const exponent=pillow?4.8:6.8;
  function surface(a:number,b:number,c:number){
    const k=(Math.abs(a)**exponent+Math.abs(b)**exponent+Math.abs(c)**exponent)**(-1/exponent);
    const u=a*k,t=b*k,s=c*k, edge=Math.max(Math.abs(u),Math.abs(t));
    let vx=u*w*.5,vy=t*h*.5,vz=s*d*.5;
    if(pillow){
      const crease=Math.sin(23*u+seed+8*t)*Math.sin(7*t-seed);
      vz*=1-.48*edge**5+.075*crease*edge**2;
      vy-=h*.095*Math.max(t,0)**3*Math.exp(-(((u-.10)*5)**2));
      vx+=w*.014*Math.sin(t*4+seed)*Math.abs(t)**2;
    }else{
      vy+=h*.018*Math.sin(seed+u*5+s*2)*(1-u*u)*(1-s*s);
      vz+=d*.012*Math.sin(7*u+2*t+seed)*(1-u*u)*s*s;
    }
    return v(vx,vy,vz);
  }
  for(let i=0;i<p.count;i++){
    const a=p.getX(i),b=p.getY(i),c=p.getZ(i),normal=v(n.getX(i),n.getY(i),n.getZ(i));
    const point=surface(a,b,c),eps=.002;
    const tangent=Math.abs(normal.x)>.5?v(0,eps,0):v(eps,0,0);
    const bitangent=new T.Vector3().crossVectors(normal,tangent);
    const derivative=(u:T.Vector3)=>surface(a+u.x,b+u.y,c+u.z).sub(surface(a-u.x,b-u.y,c-u.z));
    const smooth=derivative(tangent).cross(derivative(bitangent)).normalize();
    n.setXYZ(i,smooth.x,smooth.y,smooth.z);p.setXYZ(i,point.x,point.y,point.z);
    uv.setXY(i,(Math.abs(normal.x)>.5?point.z:point.x)*3.2,(Math.abs(normal.y)>.5?point.z:point.y)*3.2);
  }
  const cushion=new T.Group();cushion.position.set(x,y,z);parent.add(cushion);
  mesh(cushion,geo,material);
  const border:T.Vector3[]=[];
  for(let i=0;i<64;i++){
    const angle=i*tau/64,co=Math.cos(angle),si=Math.sin(angle),u=Math.sign(co)*Math.abs(co)**(2/exponent),t=Math.sign(si)*Math.abs(si)**(2/exponent);
    border.push(kind==='seat'?surface(u,.49,t):surface(u,t,pillow?0:.45));
  }
  const path=new T.CatmullRomCurve3(border,true,'centripetal');
  mesh(cushion,new T.TubeGeometry(path,64,pillow?.0045:.0055,5,true),thread);
  return cushion;
}

export function addRedLounge(group:T.Group,m:Materials):void {
  const lounge=new T.Group();lounge.name='Samtlandschaft · OTTO Atrium';
  const random=sequence(638124);
  const fabric=painted(128,128,c=>{
    const image=c.createImageData(128,128);
    for(let y=0;y<128;y++)for(let x=0;x<128;x++){
      const i=(y*128+x)*4,n=237+(random()-.5)*14+2.4*Math.cos(x*1.5+y*.3);
      image.data[i]=image.data[i+1]=image.data[i+2]=n;image.data[i+3]=255;
    }
    c.putImageData(image,0,0);
  });
  fabric.wrapS=fabric.wrapT=T.RepeatWrapping;
  const velvet=new T.MeshPhysicalMaterial({color:'#b51229',roughness:.83,sheen:.76,sheenColor:'#b74b4d',sheenRoughness:.65,map:fabric,bumpMap:fabric,bumpScale:.0005});
  const garnet=velvet.clone();garnet.color.set('#941526');
  const piping=finish('#a31c2f',.82),ivory=finish('#d9c6a9',.89);
  const champagne=finish('#bc955b',.26,.83), edge=finish('#d6b578',.20,.79);
  const rugBase=finish('#b8a88e',.95);
  softBox(lounge,5.76,.020,2.53,.009,rugBase,0,.012,.015);
  const wool=new T.MeshStandardMaterial({map:carpet(),roughness:.98});
  mesh(lounge,new T.PlaneGeometry(5.758,2.528),wool,0,.0224,.015).rotation.x=-Math.PI/2;

  // Four independently upholstered frame sections meet beneath the seat welts.
  const seats=[[-1.768,1.135],[-.592,1.19],[.585,1.135],[1.90,1.48]];
  for(let i=0;i<seats.length;i++){
    const [x,width]=seats[i], chaise=i===3;
    const z=chaise?-.01:-.532,depth=chaise?2.08:1.04;
    softBox(lounge,width-.14,.066,depth-.14,.027,m.darkWood,x,.056,z);
    softBox(lounge,width,.269,depth,.095,garnet,x,.220,z);
    const seatDepth=chaise?1.90:.845;
    upholstery(lounge,x,.438,chaise?.095:-.381,width+.008,.285,seatDepth,velvet,piping,'seat',3.3*i);
    const back=upholstery(lounge,x,.792,-.865,width+.027,.58,.35,velvet,piping,'back',.91*i);
    back.rotation.set(-.10,(i-1)*.008,(i%2?.014:-.008));
  }
  softBox(lounge,5.15,.59,.22,.077,garnet,.07,.45,-.985);
  softBox(lounge,.36,.72,1.10,.09,velvet,-2.51,.413,-.541);
  // The deep left arm supports a loose pair of cushions, including the reference's ivory square.
  for(const [x,y,z,w,h,d,rz,yaw,cream] of [
    [-2.112,.771,-.625,.49,.59,.21,.23,.17,0],[-1.732,.723,-.531,.50,.47,.19,-.15,-.08,1],
    [-.675,.713,-.633,.51,.45,.17,.08,.05,0],[.57,.706,-.648,.48,.42,.18,-.12,-.06,0],
  ]){
    const pillow=upholstery(lounge,x,y,z,w,h,d,cream?m.whiteLinen:garnet,cream?ivory:piping,'pillow',x*4);
    pillow.rotation.set(-.19,yaw,rz,'YXZ');
  }

  // Satin-brass drum table with a rolled upper lip and a recessed blackened plinth.
  const tx=-.35,tz=.646,r=.615;
  round(lounge,r-.075,r-.095,.042,m.darkWood,tx,.045,tz,64);
  round(lounge,r-.008,r-.034,.236,champagne,tx,.182,tz,72);
  round(lounge,r,r-.009,.021,edge,tx,.307,tz,72);
  round(lounge,r-.019,r-.019,.008,champagne,tx,.320,tz,72);
  for(const y of [.084,.294]){
    const seam=mesh(lounge,new T.TorusGeometry(y<.1?r-.026:r-.009,.004,5,72),edge,tx,y,tz);seam.rotation.x=Math.PI/2;
  }
  const book=softBox(lounge,.34,.029,.22,.004,ivory,tx-.20,.341,tz+.045);book.rotation.y=-.12;
  const cover=softBox(lounge,.31,.022,.207,.004,m.walnut,tx-.188,.366,tz+.045);cover.rotation.y=-.055;
  const vx=tx+.13,vz=tz-.03;
  const profile=[[.052,0],[.077,.009],[.092,.056],[.088,.118],[.050,.179],[.041,.194],[.042,.213],[.036,.217],[.034,.201]];
  mesh(lounge,new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),36),m.ceramic,vx,.326,vz);
  round(lounge,.034,.034,.002,m.earth,vx,.535,vz,28);
  const bloom=finish('#a71c25',.73),petal=finish('#c53b34',.72), pollen=finish('#bd8d43',.64);
  for(let i=0;i<15;i++){
    const a=i*2.39996,spread=.025+random()*.155,ex=vx+Math.cos(a)*spread,ez=vz+Math.sin(a)*spread;
    const ey=.689+random()*.18;
    rod(lounge,v(vx+.017*Math.cos(a),.524,vz+.017*Math.sin(a)),v(ex,ey,ez),.0029,m.green);
    for(let j=0;j<3;j++){
      const t=.43+j*.16,side=j%2?1:-1;
      const lx=T.MathUtils.lerp(vx,ex,t),lz=T.MathUtils.lerp(vz,ez,t),ly=T.MathUtils.lerp(.524,ey,t);
      const leaf=mesh(lounge,new T.SphereGeometry(1,8,5),j%2?m.green:m.leafLight,lx+Math.cos(a)*side*.02,ly,lz+Math.sin(a)*side*.02);
      leaf.scale.set(.011,.040,.004);leaf.rotation.set(.35,a,side*.73,'YXZ');
    }
    if(i%3===0){
      oval(lounge,ex,ey,ez,.019,.018,.017,bloom);
    }else{
      for(let j=0;j<7;j++){
        const angle=j*tau/7+a;
        const floret=mesh(lounge,new T.SphereGeometry(1,8,5),i%2?petal:bloom,ex+Math.sin(angle)*.016,ey,ez+Math.cos(angle)*.016);
        floret.scale.set(.012,.009,.020);floret.rotation.set(-.50,angle,0,'YXZ');
      }
      oval(lounge,ex,ey+.006,ez,.009,.007,.009,pollen);
    }
  }
  bakeParts(lounge);
  lounge.position.set(17,0,.20);group.add(lounge);
}
