import * as THREE from 'three';

const v = (x=0,y=0,z=0) => new THREE.Vector3(x,y,z);
const tau = Math.PI*2;
function seeded(seed:number) { return () => (seed=seed*16807%2147483647)/2147483647; }

class Surface {
  position:number[]=[]; color:number[]=[]; uv:number[]=[]; index:number[]=[];
  point(p:THREE.Vector3,c:THREE.Color,u=0,v=0) {
    this.position.push(p.x,p.y,p.z);this.color.push(c.r,c.g,c.b);this.uv.push(u,v);return this.position.length/3-1;
  }
  quad(a:number,b:number,c:number,d:number) {this.index.push(a,b,d,b,c,d);}
  geometry() {
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.position,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(this.color,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(this.uv,2));
    g.setIndex(this.index);g.computeVertexNormals();g.computeBoundingSphere();return g;
  }
}
function rgba(data:Uint8Array,w:number,h:number,repeat=false) {
  const t=new THREE.DataTexture(data,w,h,THREE.RGBAFormat);t.colorSpace=THREE.SRGBColorSpace;
  t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;
  if(repeat)t.wrapS=t.wrapT=THREE.RepeatWrapping;t.needsUpdate=true;return t;
}

// A twig atlas retains the two ranks of flat needles and the lighter stomatal bands
// underneath each needle. Four different sprays avoid a repeated silhouette.
function twigAtlas() {
  const w=768,h=384,data=new Uint8Array(w*h*4),rnd=seeded(993113);
  function stroke(x0:number,y0:number,x1:number,y1:number,r:number,color:number[],taper=.75) {
    const dx=x1-x0,dy=y1-y0,len=dx*dx+dy*dy||1;
    for(let y=Math.max(0,Math.floor(Math.min(y0,y1)-r-1));y<=Math.min(h-1,Math.ceil(Math.max(y0,y1)+r+1));y++)
      for(let x=Math.max(0,Math.floor(Math.min(x0,x1)-r-1));x<=Math.min(w-1,Math.ceil(Math.max(x0,x1)+r+1));x++) {
        const t=Math.max(0,Math.min(1,((x+.5-x0)*dx+(y+.5-y0)*dy)/len));
        const dist=Math.hypot(x+.5-x0-t*dx,y+.5-y0-t*dy),alpha=Math.min(1,Math.max(0,r*(1-t*taper)+.65-dist));
        if(!alpha)continue;const i=(y*w+x)*4;
        for(let k=0;k<3;k++)data[i+k]=Math.round(data[i+k]*(1-alpha)+color[k]*alpha);
        data[i+3]=Math.min(255,data[i+3]+(255-data[i+3])*alpha);
      }
  }
  for(let tile=0;tile<4;tile++) {
    const ox=tile*192+96, bend=(rnd()-.5)*18;
    const stem=(t:number)=>ox+bend*t*t+Math.sin(t*5+tile)*2;
    for(let i=0;i<20;i++)stroke(stem(i/20),9+i*18,stem((i+1)/20),9+(i+1)*18,2.1-i*.061,[105,90,52],.13);
    function spray(bx:number,by:number,tx:number,ty:number,count:number,length:number) {
      const dx=tx-bx,dy=ty-by,d=Math.hypot(dx,dy),ux=dx/d,uy=dy/d;
      stroke(bx,by,tx,ty,1.05,[107,102,60],.45);
      for(let j=0;j<count;j++)for(const side of [-1,1]){
        const t=(j+.24+rnd()*.6)/count, taper=.37+.63*Math.sin(t*Math.PI*.85+.25);
        const n=length*taper*(.70+.49*rnd()),f=.26+.56*t,wide=.71+rnd()*.40;
        const x=bx+t*dx,y=by+t*dy,ex=x+n*(ux*f+side*uy*wide),ey=y+n*(uy*f-side*ux*wide);
        const k=.74+.32*rnd()+.19*t, tint=tile%2?0:8;
        stroke(x,y,ex,ey,1.34+.31*rnd(),[(52+tint)*k,(99+tint)*k,64*k],.68);
        if(j%3!==1)stroke(x+.18,y+.1,ex-.30,ey-.35,.40,[(88+tint)*k,(137+tint)*k,94*k],.55);
      }
    }
    for(let j=0;j<9;j++)for(const side of [-1,1]){
      const t=(j+.38+rnd()*.17)/10,y=9+t*330,x=stem(t),breadth=Math.sin(Math.PI*(.18+t*.69))*(76-28*t);
      spray(x,y,x+side*breadth*(.81+.21*rnd()),y+32+(1-t)*28,16,11.8+.8*rnd());
    }
    spray(stem(.88),300,stem(1),375,32,12.5);
  }
  // RGB at antialiased borders must not filter to black in the distant mip levels.
  for(let i=0;i<data.length;i+=4)if(!data[i+3]){data[i]=55;data[i+1]=92;data[i+2]=60;}
  return rgba(data,w,h);
}

// A faint reflected window and a few individual candle reflections stay readable
// on the polished globes even when the room environment is almost completely dark.
function baubleReflections() {
  const w=192,h=96,data=new Uint8Array(w*h*4);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const u=(x+.5)/w,v=(y+.5)/h;
    const window=Math.exp(-1*((u-.246)/.019)**2-((v-.69)/.079)**4);
    const second=Math.exp(-1*((u-.285)/.009)**2-((v-.69)/.065)**4);
    let glint=0;
    for(const [a,b,scale] of [[.62,.61,.8],[.70,.57,.53],[.83,.48,.42],[.112,.41,.42]]){
      glint+=scale*Math.exp(-((u-a)**2/.000029+(v-b)**2/.00016));
    }
    const i=(y*w+x)*4;
    data[i]=137*window+89*second+250*glint; data[i+1]=119*window+76*second+220*glint;
    data[i+2]=92*window+60*second+142*glint;data[i+3]=255;
  }
  return rgba(data,w,h);
}

function paperTexture() {
  const n=128,a=new Uint8Array(n*n*4),rand=seeded(1137);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const u=(x+16*Math.floor(y/32))%32-16,v=y%32-16;
    const petal=Math.abs(Math.abs(u)+Math.abs(v)-6)<.7||((Math.abs(u)<.65||Math.abs(v)<.65)&&Math.max(Math.abs(u),Math.abs(v))<4);
    const dot=Math.abs(Math.abs(u)-13)<1&&Math.abs(Math.abs(v)-13)<1;
    const grain=(rand()-.5)*8, value=(petal||dot?188:246)+grain,i=(y*n+x)*4;
    a[i]=value;a[i+1]=value-(petal?9:0);a[i+2]=value-(petal?21:1);a[i+3]=255;
  }
  return rgba(a,n,n,true);
}

interface Placement { matrix:THREE.Matrix4; color:THREE.Color }
const up=v(0,1,0);
function place(list:Placement[],p:THREE.Vector3,scale:THREE.Vector3,c:THREE.Color,q=new THREE.Quaternion()) {
  list.push({matrix:new THREE.Matrix4().compose(p,q,scale),color:c});
}
function instances(root:THREE.Group,name:string,g:THREE.BufferGeometry,m:THREE.Material,items:Placement[],shadows=false) {
  const batch=new THREE.InstancedMesh(g,m,items.length);batch.name=name;
  items.forEach((item,i)=>{batch.setMatrixAt(i,item.matrix);batch.setColorAt(i,item.color);});
  batch.computeBoundingSphere();batch.castShadow=shadows;batch.receiveShadow=shadows;root.add(batch);return batch;
}
function timber(s:Surface,points:THREE.Vector3[],radii:number[],tint:THREE.Color,sides=6) {
  const start=s.position.length/3;
  let ax=v(1,0,0);
  for(let j=0;j<points.length;j++){
    const t=points[Math.min(points.length-1,j+1)].clone().sub(points[Math.max(0,j-1)]).normalize();
    if(Math.abs(ax.dot(t))>.97)ax=v(0,0,1);
    ax.addScaledVector(t,-ax.dot(t)).normalize();const ay=t.clone().cross(ax);
    for(let k=0;k<sides;k++){
      const a=k*tau/sides,p=points[j].clone().addScaledVector(ax,Math.cos(a)*radii[j]).addScaledVector(ay,Math.sin(a)*radii[j]);
      s.point(p,tint);if(j){const lo=start+(j-1)*sides; s.quad(lo+k,lo+(k+1)%sides,lo+sides+(k+1)%sides,lo+sides+k);}
    }
  }
}

export function christmasTree():THREE.Group {
  const root=new THREE.Group();root.name='Nordmanntanne mit Weihnachtsgeschenken';
  const rand=seeded(895117),sprigs=new Surface(),wood=new Surface(),needles=new Surface(),wire=new Surface(),bows=new Surface();
  const balls:Placement[]=[],caps:Placement[]=[],loops:Placement[]=[],bulbs:Placement[]=[],gifts:Placement[]=[],bands:Placement[]=[];
  const glows=new Surface(),twigEnds:THREE.Vector3[]=[];
  const interiorRand=seeded(18173);
  const brown=new THREE.Color('#61513b'),strand=new THREE.Color('#494a33');
  function add(name:string,s:Surface,m:THREE.Material,shadows=false){const item=new THREE.Mesh(s.geometry(),m);item.name=name;item.castShadow=shadows;item.receiveShadow=shadows;root.add(item);}
  const reach=(y:number)=>.14+1.65*Math.pow(Math.max(0,1-(y-.60)/6.03),.78);
  function spray(a:THREE.Vector3,b:THREE.Vector3,width:number,tilt:number,lit:number) {
    const f=b.clone().sub(a),cross=v(f.z,0,-f.x).normalize();cross.applyAxisAngle(f.clone().normalize(),tilt);
    const tile=Math.floor(rand()*4),tone=.79+rand()*.32, c=new THREE.Color().setRGB(tone*lit*.94,tone*lit,tone*lit*.93);
    const start=sprigs.position.length/3;
    for(let i=0;i<=2;i++) {
      const t=i/2,p=a.clone().addScaledVector(f,t);p.y+=.045*Math.sin(t*Math.PI)*Math.min(1,f.length());
      for(let k=-1;k<=1;k++) {
        const q=p.clone().addScaledVector(cross,k*width);q.y-=Math.abs(k)*width*.28;
        sprigs.point(q,c,(tile+.003+(k+1)*.497)/4,.003+t*.994);
        if(i&&k<1){const idx=start+i*3+k+1;sprigs.quad(idx-3,idx-2,idx+1,idx);}
      }
    }
  }
  const trunkYs=[.03,.90,2.35,3.8,5.15,6.20,6.68];
  timber(wood,trunkYs.map(y=>v(.018*Math.sin(y),y,.017*Math.sin(y*1.6))),[.112,.105,.087,.063,.040,.021,.006],brown,12);
  for(let tier=0;tier<19;tier++) {
    const y=.66+tier*.318, radius=reach(y), count=Math.max(5,Math.round(13.4-tier*.42)),offset=tier*2.399+rand()*.48;
    for(let j=0;j<count;j++) {
      const angle=offset+tau*(j+(rand()-.5)*.51)/count, radial=v(Math.cos(angle),0,Math.sin(angle)), lateral=v(-radial.z,0,radial.x);
      const variation=.88+.16*rand(), length=radius*variation, curl=(rand()-.5)*length*.16, height=y+(rand()-.5)*.20;
      const on=(t:number)=>radial.clone().multiplyScalar(t*length).addScaledVector(lateral,curl*t*t).add(v(0,height+length*(-.145*Math.sin(t*Math.PI)+.115*t*t)+.06*t,0));
      timber(wood,[on(0),on(.28),on(.59),on(.84),on(1)],[.017+length*.009,.019,.012,.007,.002],brown);
      const tierScale=.56+.44*radius/1.8;
      for(let k=0;k<8;k++)for(const side of [-1,1]){
        const t=.14+.102*k+(rand()-.5)*.044,start=on(t),length2=(.19+.44*(1-t))*tierScale*(.85+.24*rand());
        const dir=radial.clone().multiplyScalar(.50+.40*t).addScaledVector(lateral,side*(.91-.28*t)).normalize();
        const tip=start.clone().addScaledVector(dir,length2);tip.y+=length2*(.04+rand()*.35)+.022;
        const elevation=.10+.32*rand(),spread=length2*(.25+.04*rand());
        spray(start,tip,spread,side*(elevation+(rand()-.5)*.63),.64+.44*t);
        if(k<7){
          for(const fork of [-1,1]){
            const base=start.clone().lerp(tip,.42+rand()*.09),twist=v(dir.z,0,-dir.x);
            const forkTip=base.clone().addScaledVector(dir,length2*.39).addScaledVector(twist,fork*length2*(.25+.13*rand()));forkTip.y+=length2*(rand()*.25+.02);
            spray(base,forkTip,spread*.72,fork*(.26+rand()*.67),.77+.30*t);
          }
        }
        if(k>4){
          const normalSide=v(dir.z,0,-dir.x);const nc=new THREE.Color().setRGB(.060+.030*t,.161+.054*t,.078+.029*t);
          for(let n=0;n<10;n++){
            const u=.76+n*.022,base=start.clone().lerp(tip,u),sign=n%2?1:-1;
            const end=base.clone().addScaledVector(dir,.022*tierScale).addScaledVector(normalSide,sign*(.031+.021*rand())*tierScale);end.y+=.008+.015*rand();
            const a=needles.point(base.clone().addScaledVector(dir,-.0028),nc),b=needles.point(base.clone().addScaledVector(dir,.0028),nc),c=needles.point(end,nc);needles.index.push(a,b,c);
          }
          if(k===6&&side===1)twigEnds.push(tip.clone());
        }
      }
      // Older lateral sprays occupy the space between neighbouring whorls. They
      // rise and droop independently of the leader, giving the heart of the fir depth.
      for(let f=0;f<4;f++){
        const t=.28+interiorRand()*.36,start=on(t),side=f%2?1:-1;
        const ext=(.19+.23*interiorRand())*(.53+.47*radius/1.8);
        const top=start.clone().addScaledVector(radial,ext*.88).addScaledVector(lateral,side*ext*(.62+interiorRand()*.42));
        top.y+=ext*(f<2?-.55:.70);
        spray(start,top,ext*.38,side*(.4+interiorRand()*.72),.72+.05*f);
      }
      const before=on(.80),end=on(1.02);end.y+=.05*tierScale;spray(before,end,.10*tierScale,(rand()-.5)*.8,1.06);
    }
  }
  const greenery=new THREE.MeshStandardMaterial({map:twigAtlas(),color:'#ffffff',vertexColors:true,side:THREE.DoubleSide,alphaTest:.29,roughness:.89,metalness:0,emissive:'#28543b',emissiveIntensity:.20});
  add('Nadelzweige',sprigs,greenery);add('Frische Triebspitzen',needles,new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.86,emissive:'#234b32',emissiveIntensity:.21}));
  add('Stamm und Astquirle',wood,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95}));
  const brass=new THREE.Color('#c59b55'),pine=new THREE.Color('#574933');
  const ornamentPalette=['#a20c29','#7f1126','#c12336','#dfae47','#ad8033','#efce91','#f1dfbf'];
  for(let i=0;i<twigEnds.length;i++) {
    if(rand()<(i%3===0?.37:.25))continue;
    const tip=twigEnds[i],t=1-tip.y/7,r=(.049+t*.065)*(.74+rand()*.39),drop=.028+rand()*.062;
    const b=tip.clone().add(v(0,-drop-r-.016,0)),tint=new THREE.Color(ornamentPalette[Math.floor(rand()*ornamentPalette.length)]);
    const q=new THREE.Quaternion().setFromAxisAngle(up,rand()*tau);
    place(balls,b,v(r,r*1.025,r),tint,q);place(caps,b.clone().add(v(0,r+.01,0)),v(r*.30,.024,r*.30),brass,q);
    place(loops,b.clone().add(v(0,r+.026,0)),v(r*.18,r*.23,r*.18),brass,q);
    timber(wire,[tip,b.clone().add(v(0,r+.034,0))],[.0024,.0018],pine,4);
  }
  const sphere=new THREE.SphereGeometry(1,16,10);
  const globeMat=new THREE.MeshPhysicalMaterial({color:'#fffaf3',metalness:.61,roughness:.16,clearcoat:1,clearcoatRoughness:.12,envMapIntensity:2.9,emissive:'#fff0cc',emissiveMap:baubleReflections(),emissiveIntensity:.78});
  instances(root,'Mundgeblasene Weihnachtskugeln',sphere,globeMat,balls,true);
  const metal=new THREE.MeshStandardMaterial({color:'#fff6e3',metalness:.73,roughness:.28,envMapIntensity:1.75,emissive:'#4b3617',emissiveIntensity:.18});
  instances(root,'Geriffelte Metallkappen',new THREE.CylinderGeometry(.84,1,1,12),metal,caps);
  instances(root,'Kugelösen',new THREE.TorusGeometry(1,.15,4,10),metal,loops);
  function glow(p:THREE.Vector3,r:number,c:THREE.Color) {
    const n=glows.position.length/3;
    for(const [u,w] of [[-1,-1],[1,-1],[1,1],[-1,1]])glows.point(p,c,u*r,w*r);
    glows.quad(n,n+1,n+2,n+3);
  }
  const path:THREE.Vector3[]=[];
  for(let i=0;i<=375;i++){
    const t=i/375,y=.93+t*5.61,a=t*(tau*10.4)+.44*Math.sin(t*16)+.2;
    const r=reach(y)*(.94+.027*Math.sin(a*7+t*36))+.018;
    const p=v(Math.cos(a)*r,y-.041*Math.sin(i*Math.PI/6)**2,Math.sin(a)*r);path.push(p);
    const bulb=p.clone().add(v(.012*Math.cos(a+.6),.013+(i%3)*.004,.012*Math.sin(a+.6)));
    const sz=(.009+.005*rand())*(1.08-t*.17),k=.75+.36*rand();
    const tint=new THREE.Color().setRGB(1,.62+.24*rand(),.22+.22*rand());
    place(bulbs,bulb,v(sz*.84,sz*1.23,sz*.84),tint);
    glow(bulb,.076*k*(1-.18*t),tint);
  }
  timber(wire,path,path.map(()=>.0027),strand,4);add('Lichterkabel und Anhänger',wire,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.77}));
  instances(root,'Warmweiße Lichterkette',new THREE.OctahedronGeometry(1,0),new THREE.MeshBasicMaterial({color:new THREE.Color(6.7,5.2,3.5)}),bulbs);

  const star=new Surface(),zc=6.85,turn=.23;
  const starPoint=(r:number,a:number,d:number)=>v(r*Math.sin(a)*Math.cos(turn)+d*Math.sin(turn),zc+r*Math.cos(a),d*Math.cos(turn)-r*Math.sin(a)*Math.sin(turn));
  for(let i=0;i<10;i++) {
    const a=i*Math.PI/5,b=(i+1)*Math.PI/5,ra=i%2?.147:.345,rb=i%2?.345:.147;
    const edgeA=starPoint(ra,a,.014),edgeB=starPoint(rb,b,.014),backA=starPoint(ra,a,-.014),backB=starPoint(rb,b,-.014);
    const color=new THREE.Color(i%2?'#e7aa43':'#fff0ae'),rim=new THREE.Color('#a96e26');
    const front=star.point(starPoint(0,0,.118),color),va=star.point(edgeA,color),vb=star.point(edgeB,color);
    star.index.push(front,vb,va);
    const back=star.point(starPoint(0,0,-.118),color),wa=star.point(backA,color),wb=star.point(backB,color);star.index.push(back,wa,wb);
    const j=star.point(edgeA,rim);star.point(edgeB,rim);star.point(backB,rim);star.point(backA,rim);star.quad(j,j+1,j+2,j+3);
  }
  add('Gefalteter, vergoldeter Weihnachtsstern',star,new THREE.MeshPhysicalMaterial({vertexColors:true,metalness:.48,roughness:.25,emissive:new THREE.Color(1.65,.91,.26),emissiveIntensity:.72,side:THREE.DoubleSide}));
  glow(v(0,zc,0),.48,new THREE.Color(.53,.37,.11));
  const mount=new THREE.Mesh(new THREE.CylinderGeometry(.012,.029,.21,10),metal);mount.position.y=6.61;mount.name='Sternhalter';root.add(mount);

  const wrapped=['#961b35','#b6313b','#233e34','#455a41','#e3cda5','#ede5cd','#aa8155'];
  const ribbons=['#dcad56','#efe1bc','#b82238','#d3a75d','#823144','#947448','#d4c197'];
  interface Parcel {x:number;z:number;w:number;d:number;yaw:number;}
  const bases:Parcel[]=[];
  function parcel(x:number,y:number,z:number,w:number,h:number,d:number,yaw:number,choice:number) {
    const q=new THREE.Quaternion().setFromAxisAngle(up,yaw),tint=new THREE.Color(wrapped[choice]), ribbon=new THREE.Color(ribbons[choice]);
    const pt=(px:number,py:number,pz:number)=>v(px,py,pz).applyQuaternion(q).add(v(x,y,z));
    place(gifts,pt(0,h/2,0),v(w,h,d),tint,q);
    if(choice%2===0){place(gifts,pt(0,h-.030,0),v(w+.010,.062,d+.010),tint,q);}
    const breadth=Math.min(w,d)*(.14+.035*rand()),top=h+.006;
    place(bands,pt(0,h/2+.003,0),v(w+.014,h+.004,breadth),ribbon,q);
    place(bands,pt(0,h/2+.004,0),v(breadth,h+.006,d+.014),ribbon,q);
    const size=Math.min(.18,Math.min(w,d)*.33);
    const knot=Math.PI*.20+(rand()-.5)*.24;
    for(let k=0;k<4;k++){
      const a=k*Math.PI/2+knot,inner=k%2,span=size*(inner?.75:1),along=v(Math.cos(a),0,Math.sin(a)),across=v(-along.z,0,along.x);
      let previous=0;
      for(let j=0;j<=12;j++){
        const t=j/12,osc=Math.sin(tau*t),bulge=Math.sin(Math.PI*t),dr=span*bulge**1.19;
        const c=along.clone().multiplyScalar(dr).addScaledVector(across,osc*span*.11);
        c.y=top+size*(.14+.66*bulge+.19*osc);
        const width=breadth*(.15+.28*bulge),twist=.42+.65*osc;
        const left=c.clone().addScaledVector(across,-Math.cos(twist)*width),right=c.clone().addScaledVector(across,Math.cos(twist)*width);
        left.y-=width*Math.sin(twist);right.y+=width*Math.sin(twist);
        const highlight=ribbon.clone().multiplyScalar(.77+.27*bulge+.14*Math.max(0,osc));
        const first=bows.point(pt(left.x,left.y,left.z),highlight);bows.point(pt(right.x,right.y,right.z),highlight);
        if(j)bows.quad(previous,previous+1,first+1,first);previous=first;
      }
    }
    for(const s of [-1,1]){
      const a=knot+s*.91+(s<0?Math.PI:0),dx=Math.cos(a),dz=Math.sin(a),l=size*1.35,hw=breadth*.35;
      const coords=[[0,-hw*.5],[0,hw*.5],[l,hw],[l*.75,0],[l,-hw]];
      const i=bows.position.length/3;
      for(const [u,ww] of coords)bows.point(pt(dx*u-dz*ww,top+.011+(1-u/l)*.016,dz*u+dx*ww),ribbon);
      bows.index.push(i,i+1,i+3,i+1,i+2,i+3,i,i+3,i+4);
    }
    place(bands,pt(0,top+.030,0),v(breadth*.84,.054,breadth*.82),ribbon,q);
    if(y<.02)bases.push({x,z,w,d,yaw});
  }
  for(let i=0;i<12;i++){
    const a=i*tau/12+.125+(rand()-.5)*.18,r=1.16+.26*rand();
    const x=Math.cos(a)*r,z=Math.sin(a)*r,w=.33+rand()*.28,d=.26+rand()*.18,h=.20+rand()*.19,yaw=-a+rand()*.95;
    parcel(x,.013,z,w,h,d,yaw,(i*3+Math.floor(i/4))%7);
    if(i===1||i===4||i===7||i===10){
      // Offset the upper box so the lower ribbon can still be seen alongside it.
      parcel(x+.03,h+.027,z-.019,w*.71,.145+rand()*.1,d*.73,yaw+.21,(i+2)%7);
    }
  }
  const wrapMat=new THREE.MeshStandardMaterial({map:paperTexture(),roughness:.72,metalness:.065,emissive:'#423623',emissiveIntensity:.14});
  instances(root,'Geschenkpapier und Schachteldeckel',new THREE.BoxGeometry(),wrapMat,gifts,true);
  const satin=new THREE.MeshPhysicalMaterial({roughness:.38,metalness:.41,clearcoat:.32,clearcoatRoughness:.35,envMapIntensity:1.6});
  instances(root,'Satinbänder',new THREE.BoxGeometry(),satin,bands);
  add('Gebundene Schleifen und Schwalbenschwanzenden',bows,new THREE.MeshPhysicalMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.38,metalness:.41,clearcoat:.32}));

  const halo=new THREE.ShaderMaterial({vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:`varying vec2 coord; varying vec3 tint; void main(){coord=sign(uv);tint=color;vec4 p=modelViewMatrix*vec4(position,1.);p.xy+=uv;gl_Position=projectionMatrix*p;}`,
    fragmentShader:`varying vec2 coord; varying vec3 tint; void main(){float d=dot(coord,coord);float intensity=.36*exp(-7.5*d)+.13*exp(-2.8*d)+.32*exp(-43.*d);float edge=1.-smoothstep(.72,1.,d);gl_FragColor=vec4(tint*1.5,intensity*edge);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`});
  const haloMesh=new THREE.Mesh(glows.geometry(),halo);haloMesh.name='Weiche Lichthöfe';haloMesh.geometry.boundingSphere!.radius+=.49;root.add(haloMesh);

  const n=128,shadowPixels=new Uint8Array(n*n*4),shadowRadius=1.91;
  for(let py=0;py<n;py++)for(let px=0;px<n;px++){
    const x=((px+.5)/n-.5)*shadowRadius*2,z=(.5-(py+.5)/n)*shadowRadius*2;
    const r2=x*x+z*z;let shade=.43*Math.exp(-r2/1.26)+.25*Math.exp(-r2/.12);
    for(const box of bases){
      const dx=x-box.x,dz=z-box.z,co=Math.cos(box.yaw),si=Math.sin(box.yaw);
      const u=Math.max(0,Math.abs(co*dx-si*dz)-box.w*.48),v=Math.max(0,Math.abs(si*dx+co*dz)-box.d*.48);
      shade=Math.max(shade,.61*Math.exp(-(u*u+v*v)/.015));
    }
    const i=(py*n+px)*4;shadowPixels[i]=37;shadowPixels[i+1]=24;shadowPixels[i+2]=13;shadowPixels[i+3]=255*shade*Math.min(1,Math.max(0,(shadowRadius-Math.sqrt(r2))/.14));
  }
  const contact=new THREE.Mesh(new THREE.CircleGeometry(shadowRadius,64),new THREE.MeshBasicMaterial({map:rgba(shadowPixels,n,n),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));
  contact.rotation.x=-Math.PI/2;contact.position.y=.006;contact.name='Kontaktschatten';root.add(contact);
  root.traverse(obj=>{if(obj instanceof THREE.Mesh)obj.raycast=()=>{};});
  return root;
}
