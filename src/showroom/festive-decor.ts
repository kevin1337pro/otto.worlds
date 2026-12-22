import * as T from 'three';
import type { RoomScene } from './scene';

const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),up=v(0,1,0),tau=Math.PI*2;
const color=(s:string)=>new T.Color(s);
function seed(s:number){return ()=> (s=s*48271%2147483647)/2147483647;}

class Faces {
  pos:number[]=[];tint:number[]=[];uv:number[]=[];index:number[]=[];
  vertex(p:T.Vector3,c:T.Color,u=0,v=0){this.pos.push(p.x,p.y,p.z);this.tint.push(c.r,c.g,c.b);this.uv.push(u,v);return this.pos.length/3-1;}
  quad(a:number,b:number,c:number,d:number){this.index.push(a,b,d,b,c,d);}
  geometry(){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3));g.setAttribute('color',new T.Float32BufferAttribute(this.tint,3));g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2));g.setIndex(this.index);g.computeVertexNormals();g.computeBoundingSphere();return g;}
}

// A feathery fir shoot with a woody centre, two banks of needles and silvery fresh tips.
function evergreen(){
  const w=112,h=160,pixels=new Uint8Array(w*h*4),rnd=seed(17024);
  function stroke(x:number,y:number,ex:number,ey:number,width:number,cr:number,cg:number,cb:number){
    const dx=ex-x,dy=ey-y,den=dx*dx+dy*dy||1;
    for(let j=Math.max(0,Math.floor(Math.min(y,ey)-width-1));j<Math.min(h,Math.ceil(Math.max(y,ey)+width+1));j++)
      for(let i=Math.max(0,Math.floor(Math.min(x,ex)-width-1));i<Math.min(w,Math.ceil(Math.max(x,ex)+width+1));i++){
        const t=Math.max(0,Math.min(1,((i+.5-x)*dx+(j+.5-y)*dy)/den));
        const a=Math.max(0,Math.min(1,width*(1-.65*t)+.64-Math.hypot(i+.5-x-t*dx,j+.5-y-t*dy)));
        if(!a)continue;const k=(j*w+i)*4;
        pixels[k]=pixels[k]*(1-a)+cr*a;pixels[k+1]=pixels[k+1]*(1-a)+cg*a;pixels[k+2]=pixels[k+2]*(1-a)+cb*a;pixels[k+3]+=(255-pixels[k+3])*a;
      }
  }
  for(let i=0;i<34;i++){
    const t=i/34,y=6+t*144,x=51+t*7+Math.sin(4*t)*3;
    stroke(x,y,x+.35,y+6,1.3,[85,93,76][i%3],83,48);
    for(const side of [-1,1]){
      const a=i/33,breadth=(.10+.90*Math.sin(Math.PI*(.17+.80*a)))*(30+14*rnd()),ey=y+10+15*rnd(),ex=x+side*breadth;
      stroke(x,y,ex,ey,1.06,78,105,66);
      for(let k=0;k<8;k++){
        const u=(k+.2)/8,px=x+(ex-x)*u,py=y+(ey-y)*u,illum=.63+.42*rnd()+u*.13;
        stroke(px,py,px+side*(4+5*rnd()),py+3+6*rnd(),1.05,64*illum,117*illum,83*illum);
        stroke(px,py,px+side*(7+5*rnd()),py+1-rnd()*4,.85,77*illum,112*illum,81*illum);
      }
    }
  }
  for(let i=0;i<pixels.length;i+=4)if(!pixels[i+3]){pixels[i]=52;pixels[i+1]=92;pixels[i+2]=65;}
  const tex=new T.DataTexture(pixels,w,h);tex.colorSpace=T.SRGBColorSpace;tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.anisotropy=4;tex.needsUpdate=true;return tex;
}

const palette=[color('#b70e31'),color('#8c1831'),color('#c6a05a'),color('#e9cda0')];
const champagne=color('#d4ac66'),stemColor=color('#57553a'),velvet=color('#a30926');
function festiveMaterials(){return {
  leaves:new T.MeshStandardMaterial({map:evergreen(),vertexColors:true,side:T.DoubleSide,roughness:.89,alphaTest:.29,emissive:'#284331',emissiveIntensity:.29}),
  metal:new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.36,metalness:.51,envMapIntensity:1.75,emissive:'#5a381a',emissiveIntensity:.13}),
  satin:new T.MeshPhysicalMaterial({vertexColors:true,side:T.DoubleSide,roughness:.38,metalness:.26,clearcoat:.32,emissive:'#490b16',emissiveIntensity:.21}),
  glass:new T.MeshPhysicalMaterial({color:'#fff8eb',roughness:.16,metalness:.58,clearcoat:1,envMapIntensity:2.5,emissive:'#5b2813',emissiveIntensity:.19}),
  bulb:new T.MeshBasicMaterial({color:new T.Color(5.5,4.0,2.4)}),
  globe:new T.SphereGeometry(1,8,6), led:new T.OctahedronGeometry(1),
  halo:new T.ShaderMaterial({vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`varying vec2 coord;varying vec3 tint;void main(){coord=sign(uv);tint=color;vec4 p=modelViewMatrix*vec4(position,1.);p.xy+=uv;gl_Position=projectionMatrix*p;}`,
    fragmentShader:`varying vec2 coord;varying vec3 tint;void main(){float d=dot(coord,coord);float a=(.39*exp(-8.*d)+.13*exp(-3.*d))*(1.-smoothstep(.72,1.,d));gl_FragColor=vec4(tint*1.7,a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`}),
};}
type Surfaces=ReturnType<typeof festiveMaterials>;
type Bead={p:T.Vector3;r:number;c:T.Color};
type Curve=(t:number)=>T.Vector3;

function decorations(parent:T.Group,materials:Surfaces,randomSeed:number){
  const decor=new T.Group();decor.name='Weihnachtsschmuck';parent.add(decor);
  const leaves=new Faces(),metal=new Faces(),ribbon=new Faces(),halo=new Faces(),beads:Bead[]=[],lamps:Bead[]=[];
  const rnd=seed(randomSeed);
  function filament(path:Curve,steps:number,r:number,c:T.Color){
    let lastX=v(1,0,0);const first=metal.pos.length/3;
    for(let i=0;i<=steps;i++){
      const t=i/steps,p=path(t),dir=path(Math.min(1,t+.002)).sub(path(Math.max(0,t-.002))).normalize();
      if(Math.abs(lastX.dot(dir))>.9)lastX=v(0,0,1);
      lastX.addScaledVector(dir,-lastX.dot(dir)).normalize();const oy=dir.clone().cross(lastX);
      for(let j=0;j<4;j++){
        metal.vertex(p.clone().addScaledVector(lastX,Math.cos(j*tau/4)*r).addScaledVector(oy,Math.sin(j*tau/4)*r),c);
        if(i){const a=first+(i-1)*4;metal.quad(a+j,a+(j+1)%4,a+4+(j+1)%4,a+4+j);}
      }
    }
  }
  function lamp(p:T.Vector3,r:number){
    const tint=new T.Color(1,.70+rnd()*.20,.33+rnd()*.20);lamps.push({p,r,c:tint});
    const a=halo.pos.length/3,h=r*6;
    for(const [x,y] of [[-h,-h],[h,-h],[h,h],[-h,h]])halo.vertex(p,tint,x,y);
    halo.quad(a,a+1,a+2,a+3);
  }
  function ball(p:T.Vector3,r:number,tone:T.Color){
    beads.push({p:p.clone().add(v(0,-r,0)),r,c:tone});
    filament(t=>p.clone().add(v(0,t*r*.22-.002,0)),1,r*.19,champagne);
  }
  function needles(p:T.Vector3,dir:T.Vector3,normal:T.Vector3,l:number){
    const along=dir.clone().normalize(),cross=along.clone().cross(normal).normalize();
    if(cross.lengthSq()<.001)cross.copy(along).cross(v(1,0,0)).normalize();
    const hw=l*(.25+.055*rnd()),first=leaves.pos.length/3;
    const tint=new T.Color().setRGB(.71+.30*rnd(),.80+.20*rnd(),.75+.25*rnd());
    for(let k=0;k<3;k++)for(let side=-1;side<=1;side++){
      const t=k*.5;const q=p.clone().addScaledVector(along,t*l).addScaledVector(cross,side*hw);
      q.addScaledVector(normal,(Math.sin(t*Math.PI)-Math.abs(side))*.14*hw);
      leaves.vertex(q,tint,(side+1)*.5,t);
      if(k&&side<1){const i=first+k*3+side+1;leaves.quad(i-3,i-2,i+1,i);}
    }
  }
  function fir(path:Curve,length:number,normal:T.Vector3,girth:number,baubles=true){
    filament(path,Math.max(14,Math.ceil(length*5)),girth*.122,stemColor);
    const count=Math.ceil(length*16),phase=rnd()*tau;
    for(let i=0;i<count;i++){
      const t=(i+.35)/count,p=path(t),along=path(Math.min(1,t+.002)).sub(path(Math.max(0,t-.002))).normalize();
      const tangent=along.clone().cross(normal).normalize();
      for(let j=0;j<2;j++){
        const angle=i*2.39+j*2.9+phase, out=tangent.clone().multiplyScalar(Math.cos(angle)).addScaledVector(normal,.25+.75*Math.sin(angle));
        const dir=along.clone().multiplyScalar(.69+.26*rnd()).add(out).normalize();
        needles(p.clone().addScaledVector(out,girth*.24),dir,normal.clone().addScaledVector(tangent,.42*Math.sin(angle)),girth*(1.35+.49*rnd()));
      }
      if(i%5===1)lamp(p.clone().addScaledVector(normal,girth*.75).addScaledVector(tangent,girth*Math.cos(i*.75)*.68),.009+girth*.041);
      if(baubles&&i%13===3){
        const q=p.clone().addScaledVector(normal,girth*.72).addScaledVector(up,-girth*.12);
        ball(q,girth*.43,palette[Math.floor(rnd()*palette.length)]);
        if(i%3===0)ball(q.clone().addScaledVector(along,girth*.55).addScaledVector(up,girth*.12),girth*.29,palette[2]);
      }
    }
  }
  // The velvet is folded into hollow loops, with split tails that drape over the greenery.
  function bow(p:T.Vector3,out:T.Vector3,s:number,tint=velvet){
    const side=up.clone().cross(out).normalize();
    const pt=(x:number,y:number,z:number)=>p.clone().addScaledVector(side,x*s).addScaledVector(up,y*s).addScaledVector(out,z*s);
    for(const sign of [-1,1]){
      let prev=0;
      for(let i=0;i<=10;i++){
        const t=i/10,b=Math.sin(Math.PI*t),phase=Math.sin(tau*t);
        const x=sign*(.09+.87*b),y=.20*b+.17*phase,z=.11+.29*b-.14*phase,w=.035+.17*b;
        const c=tint.clone().multiplyScalar(.72+.35*b+.14*phase),a=ribbon.vertex(pt(x,y+w,z+.077*phase),c);ribbon.vertex(pt(x,y-w,z-.077*phase),c);
        if(i)ribbon.quad(prev,prev+1,a+1,a);prev=a;
      }
      const a=ribbon.pos.length/3,c=tint.clone().multiplyScalar(.86);
      for(const [x,y,z] of [[.02,-.01,.07],[.23,-.02,.08],[.43,-.50,.11],[.62,-.95,.035],[.46,-.80,.08],[.33,-.99,.11],[.19,-.50,.20]])ribbon.vertex(pt(x*sign,y,z),c);
      ribbon.index.push(a,a+1,a+2,a,a+2,a+6,a+6,a+2,a+4,a+2,a+3,a+4,a+6,a+4,a+5);
    }
    const a=ribbon.pos.length/3;for(const [x,y,z] of [[-.12,-.12,.18],[.12,-.12,.18],[.115,.12,.18],[-.115,.12,.18],[0,0,.29]])ribbon.vertex(pt(x,y,z),tint);
    for(let k=0;k<4;k++)ribbon.index.push(a+k,a+(k+1)%4,a+4);
  }
  function garland(path:Curve,length:number,out:T.Vector3,girth:number,bows:number){
    fir(path,length,out,girth);
    for(let i=0;i<bows;i++){const t=bows===1?.5:(.055+i*.89/(bows-1));bow(path(t).addScaledVector(out,girth*1.06),out,girth*1.30);}
  }
  function swag(a:T.Vector3,b:T.Vector3,dip:number,out:T.Vector3,girth=.16,bows=1){
    const path=(t:number)=>a.clone().lerp(b,t).addScaledVector(up,-dip*4*t*(1-t));
    garland(path,a.distanceTo(b),out,girth,bows);
  }
  function fairy(a:T.Vector3,b:T.Vector3,dip:number){
    const length=a.distanceTo(b),path=(t:number)=>a.clone().lerp(b,t).addScaledVector(up,-dip*4*t*(1-t));
    filament(path,Math.ceil(length*4),.004,champagne);
    const n=Math.ceil(length/.25);
    for(let i=0;i<=n;i++)lamp(path(i/n).addScaledVector(up,-.017),.0175+.003*rnd());
  }
  function wreath(p:T.Vector3,out:T.Vector3,r:number,tint=velvet){
    const side=up.clone().cross(out).normalize();
    const path=(t:number)=>p.clone().addScaledVector(side,Math.cos(t*tau)*r).addScaledVector(up,Math.sin(t*tau)*r);
    fir(path,tau*r,out,r*.30,true);bow(path(.745).addScaledVector(out,r*.33),out,r*.63,tint);
    // Gold hanging ribbon returns to a discreet hook just above the wreath.
    for(const s of [-1,1])filament(t=>path(.25+s*.06).lerp(p.clone().addScaledVector(up,r*1.38),t),2,.008,champagne);
  }
  function star(x:number,top:number,y:number,z:number,r:number,yaw:number){
    const ctr=v(x,y,z),s=v(Math.cos(yaw),0,-Math.sin(yaw)),f=v(Math.sin(yaw),0,Math.cos(yaw));
    filament(t=>v(x,y+r+(top-y-r)*t,z),1,.0038,champagne);
    const at=(a:number,radius:number,depth:number)=>ctr.clone().addScaledVector(s,Math.sin(a)*radius).addScaledVector(up,Math.cos(a)*radius).addScaledVector(f,depth);
    const gold=color('#e4b85e'),light=color('#ffeaba');
    for(let j=0;j<10;j++){
      const a=j*Math.PI/5,b=(j+1)*Math.PI/5,ra=j%2?r*.41:r,rb=j%2?r:r*.41,c=j%2?gold:light;
      for(const front of [-1,1]){
        const i=metal.vertex(at(0,0,r*.28*front),c);metal.vertex(at(a,ra,0),c);metal.vertex(at(b,rb,0),c);
        if(front>0)metal.index.push(i,i+2,i+1);else metal.index.push(i,i+1,i+2);
      }
    }
  }
  function finish(){
    function mesh(name:string,s:Faces,m:T.Material){if(!s.index.length)return;const item=new T.Mesh(s.geometry(),m);item.name=name;item.raycast=()=>{};decor.add(item);}
    mesh('Tannengirlanden und Kränze',leaves,materials.leaves);mesh('Goldsterne, Drähte und Kugelkappen',metal,materials.metal);mesh('Gebundene Samtschleifen',ribbon,materials.satin);
    const globes=(name:string,arr:Bead[],g:T.BufferGeometry,m:T.Material)=>{
      if(!arr.length)return;const batch=new T.InstancedMesh(g,m,arr.length);batch.name=name;const pose=new T.Matrix4();
      arr.forEach((ball,i)=>{pose.makeScale(ball.r,ball.r,ball.r);pose.setPosition(ball.p);batch.setMatrixAt(i,pose);batch.setColorAt(i,ball.c);});
      batch.computeBoundingSphere();batch.raycast=()=>{};decor.add(batch);
    };
    globes('Glaskugeln',beads,materials.globe,materials.glass);globes('Goldene Lichterketten',lamps,materials.led,materials.bulb);mesh('Sanfte Kerzenlichthöfe',halo,materials.halo);
    if(halo.index.length) (decor.children[decor.children.length-1] as T.Mesh).geometry.boundingSphere!.radius+=.16;
  }
  return {swag,fairy,wreath,star,garland,finish};
}

/** Fixed holiday arrangements use each department's own coordinate system and visibility group. */
export function dressStore(group:T.Group,atelier:NonNullable<RoomScene['atelier']>,loft:T.Group,tools:T.Group,perfume:T.Group) {
  const mats=festiveMaterials(),atrium=decorations(group,mats,23121);
  // The anchors line up with the vertical bronze stiles of both real gallery rails.
  for(const s of [-1,1]){
    const x=s<0?7.04:26.96,out=v(-s,0,0);
    for(let i=0;i<6;i++){
      const a=-2.37+i*3.30,b=a+3.30;
      atrium.swag(v(x,5.91,a),v(x,5.91,b),.38,out,.169,1);
      atrium.fairy(v(x-s*.085,5.76,a+.015),v(x-s*.085,5.76,b-.015),.60);
    }
  }
  // The two curved returns frame the oak sign. The central lettering stays clear.
  for(const [a,b] of [[6.37,11.70],[22.30,27.63]]){
    const curve=(t:number)=>{
      const x=a+(b-a)*t;
      const z=-4.13+1.80*T.MathUtils.smootherstep(Math.abs(x-17),4.32,6.72)+.11;
      const t2=t<.5?t*2:(t-.5)*2;
      return v(x,6.07-.38*4*t2*(1-t2),z);
    };
    atrium.garland(curve,b-a,v(0,0,1),.16,2);
  }
  // Suspension points sit on the roof trusses, not between panes of glass.
  const truss=(i:number)=>-2.36+i*17.81/6;
  for(const [x,bay,y,r,yaw] of [[11.66,1,6.23,.31,.48],[13.17,2,6.89,.23,-.25],[10.98,3,5.85,.29,.72],
    [14.10,4,6.39,.40,-.48],[12.32,5,6.92,.22,.21],[21.80,1,6.53,.32,-.37],
    [23.49,2,5.88,.37,.45],[22.95,4,6.29,.35,-.73],[20.76,5,6.83,.24,.31]])atrium.star(x,7.57,y,truss(bay),r,yaw);
  // Kitchen upper cabinet rail faces into the atrium. The wall sign is above it.
  for(const [z0,z1] of [[.55,4.52],[4.52,8.52],[8.52,12.58]])atrium.swag(v(26.52,3.32,z0),v(26.52,3.32,z1),.22,v(-1,0,0),.125,1);
  atrium.wreath(v(26.51,2.77,11.47),v(-1,0,0),.32,color('#b49256'));
  atrium.finish();

  const coffee=decorations(atelier.coffee,mats,4503);
  for(const [a,b] of [[-3.74,-.03],[-.03,3.71]])coffee.swag(v(-4.81,3.57,a),v(-4.81,3.57,b),.23,v(1,0,0),.112,1);
  coffee.wreath(v(4.91,2.56,-3.39),v(-1,0,0),.35);coffee.finish();

  const technology=decorations(atelier.electronics,mats,6014);
  for(const [a,b] of [[-5.58,-1.88],[-1.88,1.88],[1.88,5.58]])technology.swag(v(a,3.92,18.14),v(b,3.92,18.14),.21,v(0,0,-1),.12,1);
  for(const x of [-5.76,5.76])technology.swag(v(x,3.54,19.65),v(x,3.54,24.65),.23,v(-Math.sign(x),0,0),.104,1);
  technology.wreath(v(5.89,2.14,15.77),v(-1,0,0),.40);technology.finish();

  const cars=decorations(atelier.dealership,mats,7115);
  for(const [a,b] of [[-22.15,-17.5],[-13.0,-8.70]])cars.swag(v(a,4.22,6.52),v(b,4.22,6.52),.24,v(0,0,1),.14,1);
  cars.wreath(v(-23.73,2.87,6.48),v(0,0,1),.48);cars.finish();

  const home=decorations(loft,mats,8420);
  for(const [a,b] of [[-3.5,.04],[.04,3.50]])home.swag(v(a,4.24,-4.59),v(b,4.24,-4.59),.22,v(0,0,1),.115,1);
  home.wreath(v(-6.40,2.77,.53),v(1,0,0),.39,color('#9c2435'));home.finish();

  for(const [shop,index] of [[tools,0],[perfume,1]] as const){
    const store=decorations(shop,mats,9200+index*915);
    for(const [a,b] of [[-4.36,-.03],[-.03,4.36]])store.swag(v(a,4.11,11.73),v(b,4.11,11.73),.21,v(0,0,-1),.124,1);
    // Dress both glazed shopfronts beside the entrance; keep the lintel lettering free.
    for(const side of [-1,1])store.swag(v(side*2.35,3.61,-.19),v(side*4.19,3.61,-.19),.17,v(0,0,-1),.105,1);
    const side=index?1:-1;store.wreath(v(4.34*side,3.53,3.94),v(-side,0,0),.37,index?color('#bfa05b'):velvet);
    store.finish();
  }
}
