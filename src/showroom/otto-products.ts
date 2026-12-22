import * as THREE from 'three';
import { bakeParts, curve, finish, mesh, oval, rod, round, softBox, v } from './product-geometry';

export type OttoProductId = 'otto-sofa' | 'otto-table' | 'otto-chair' | 'otto-lamp' | 'otto-tv' | 'otto-speaker';
const tau = Math.PI * 2;

function noise(x: number, y: number) {
  let n = Math.imul(x + 3767, 1597334677) ^ Math.imul(y + 233, 3812015801);
  n = Math.imul(n ^ n >>> 16, 2246822519);
  return ((n ^ n >>> 13) >>> 0) / 4294967296;
}

function texture(w: number, h: number, pixel: (x: number, y: number) => number[]) {
  const data = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (w*y+x)*4;
    const rgb = pixel(x,y);
    for (let channel = 0; channel < 3; channel++) data[i+channel] = Math.max(0, Math.min(255, rgb[channel]));
    data[i+3] = 255;
  }
  const map = new THREE.DataTexture(data, w, h);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.minFilter = THREE.LinearMipmapLinearFilter; map.magFilter = THREE.LinearFilter;
  map.generateMipmaps = true; map.anisotropy = 4; map.needsUpdate = true;
  return map;
}

function cloth(color: string, leather = false) {
  const grain = texture(64, 64, (x,y) => {
    const horizontal = .5 + .5*Math.cos(tau*y/4);
    const vertical = .5 + .5*Math.cos(tau*x/4);
    const top = ((x>>2) + (y>>2)) % 2 ? horizontal : vertical;
    const value = leather ? 238 + 14*noise(x,y) + 2*Math.sin(x*.45+y*.6) :
      221 + top*22 + (horizontal+vertical)*3 + 9*noise(x,y);
    return [value,value,value];
  });
  const mat = new THREE.MeshPhysicalMaterial({
    color, map: grain, bumpMap: grain, bumpScale: leather ? .00065 : .0012,
    roughness: leather ? .54 : .91, sheen: leather ? .08 : .27,
    sheenColor: new THREE.Color(leather ? '#8a583e' : color).lerp(new THREE.Color('#ead6c2'), .045),
    sheenRoughness: .88,
  });
  return mat;
}

// Inflate a cube into a soft superellipsoid. Arc-length UVs keep the weave dense on wide cushions.
function cushion(g: THREE.Group,w: number,h: number,d: number, x:number,y:number,z:number,
    material: THREE.Material, shape = 4.7, seed = .7) {
  const group = new THREE.Group();
  group.position.set(x,y,z); g.add(group);
  const geo = new THREE.BoxGeometry(2,2,2,16,14,14);
  const points = geo.getAttribute('position'), normals = geo.getAttribute('normal'), uv = geo.getAttribute('uv');
  function surface(a:number,b:number,c:number) {
    const norm = Math.pow(Math.pow(Math.abs(a),shape) + Math.pow(Math.abs(b),shape) + Math.pow(Math.abs(c),shape), -1/shape);
    const u=a*norm, t=b*norm, s=c*norm;
    const folds = .010*Math.sin(10*u+seed)*Math.cos(6*s-2*t+seed)*
      (Math.pow(Math.abs(u),3)+Math.pow(Math.abs(s),3));
    return v(u*w*.5*(1+folds), t*h*.5*(1+folds), s*d*.5*(1+folds));
  }
  for(let i=0; i<points.count; i++) {
    const a=points.getX(i), b=points.getY(i), c=points.getZ(i);
    const p=surface(a,b,c);
    const nx=Math.abs(normals.getX(i)), ny=Math.abs(normals.getY(i));
    const u=nx>.5?p.z:p.x, t=ny>.5?p.z:p.y;
    uv.setXY(i,u/.055,t/.055);
    points.setXYZ(i,p.x,p.y,p.z);
    const diff=.001, ax=Math.abs(a), ay=Math.abs(b), az=Math.abs(c);
    // Derivatives across the same rounded surface also smooth the six UV seams.
    let tangent: THREE.Vector3, bitangent: THREE.Vector3;
    if(ax>=ay && ax>=az) {
      tangent=surface(a,b+diff,c).sub(surface(a,b-diff,c));
      bitangent=surface(a,b,c+diff).sub(surface(a,b,c-diff));
    } else if(ay>=az) {
      tangent=surface(a,b,c+diff).sub(surface(a,b,c-diff));
      bitangent=surface(a+diff,b,c).sub(surface(a-diff,b,c));
    } else {
      tangent=surface(a+diff,b,c).sub(surface(a-diff,b,c));
      bitangent=surface(a,b+diff,c).sub(surface(a,b-diff,c));
    }
    const normal=tangent.cross(bitangent).normalize();
    if(normal.dot(p)<0)normal.negate();
    normals.setXYZ(i,normal.x,normal.y,normal.z);
  }
  mesh(group,geo,material);
  return {group,surface};
}

function welt(g: THREE.Group, points: THREE.Vector3[], radius: number, material: THREE.Material, closed = true) {
  const path = new THREE.CatmullRomCurve3(points, closed);
  mesh(g,new THREE.TubeGeometry(path,Math.max(32,points.length),radius,6,closed),material);
}

function edgePiping(pillow: ReturnType<typeof cushion>, plane:'top'|'front', material:THREE.Material, radius=.0035) {
  const path: THREE.Vector3[]=[];
  for(let i=0;i<80;i++){
    const a=tau*i/80;
    const x=Math.sign(Math.cos(a))*Math.pow(Math.abs(Math.cos(a)),.52);
    const y=Math.sign(Math.sin(a))*Math.pow(Math.abs(Math.sin(a)),.52);
    path.push(plane==='top' ? pillow.surface(x,.76,y) : pillow.surface(x,y,.76));
  }
  welt(pillow.group,path,radius,material);
}

function buildSofa(g: THREE.Group) {
  const textile=cloth('#ad121d'), weltMaterial=finish('#810c14',.86);
  const foot=finish('#302321',.68);
  for(const x of [-1.23,1.23]) for(const z of [-.35,.35]) round(g,.068,.054,.072,foot,x,.036,z);
  softBox(g,2.77,.13,.86,.06,textile,0,.117,-.015);
  // Three individual upholstered bays meet at narrow, shadowed joints.
  for(const [i,x] of [-.808,0,.808].entries()) {
    const seat=cushion(g,.827,.355,.904,x,.261,.079,textile,4.35,i*.66);
    edgePiping(seat,'top',weltMaterial,.0035);
    const back=cushion(g,.843,.553,.316,x,.548,-.332,textile,4.05,.48+i*.8);
    back.group.rotation.x=-.14;
    edgePiping(back,'front',weltMaterial,.003);
  }
  for(const side of [-1,1]) {
    const arm=cushion(g,.374,.529,1.065,side*1.347,.335,-.008,textile,4.05,.37);
    arm.group.rotation.z=side*-.025;
    edgePiping(arm,'top',weltMaterial,.0035);
  }
  const ivory=cloth('#eaddc1'), ivorySeam=finish('#c6b594',.92);
  const cream=cushion(g,.436,.436,.153,-.97,.575,-.078,ivory,3.55,3.1);
  cream.group.rotation.set(-.18,-.21,.16);
  edgePiping(cream,'front',ivorySeam,.003);
  const linen=cushion(g,.406,.405,.148,.994,.577,-.126,ivory,3.55,2.4);
  linen.group.rotation.set(-.2,.19,-.14);
  edgePiping(linen,'front',ivorySeam,.003);
  const rust=cloth('#a95737');
  const lumbar=cushion(g,.51,.28,.138,.773,.54,.049,rust,3.9,.9);
  lumbar.group.rotation.set(-.24,.18,-.12);
  edgePiping(lumbar,'front',finish('#88492f',.84),.0025);
}

function lathe(g: THREE.Group, points: number[][], material: THREE.Material, x=0,y=0,z=0, segments=64) {
  return mesh(g,new THREE.LatheGeometry(points.map(([r,height])=>new THREE.Vector2(r,height)),segments),material,x,y,z);
}

function travertine() {
  const surface=texture(256,256,(x,y) => {
    const wave=2.8*Math.sin(tau*x/256)+1.4*Math.cos(2*tau*x/256);
    const line=y+wave+1.3*Math.sin(tau*(3*x+y)/256);
    const layer=Math.sin(line*tau/32)*2.7 + Math.sin(line*tau/8)*1.3;
    const ribbons=4*Math.pow(.5+.5*Math.cos(line*tau/64),6);
    const cellX=Math.floor(x/8),cellY=Math.floor(y/4);
    const poreChance=noise(cellX,cellY);
    const rx=(x%8-3.5)/3.2, ry=(y%4-1.6)/1.1;
    const pore = poreChance>.76 ? Math.max(0,1-rx*rx-ry*ry)*24 : 0;
    const t=layer-ribbons-pore+8*(noise(x,y)-.5);
    return [227+t,211+t*.97,183+t*.9];
  });
  return new THREE.MeshStandardMaterial({map:surface,bumpMap:surface,bumpScale:.0018,roughness:.71});
}

function stonePart(g:THREE.Group, profile:number[][], width:number, depth:number, x:number,y:number,
    stone:THREE.Material) {
  const solid=lathe(g,profile,stone,x,y,0,96);
  solid.scale.set(width/2,1,depth/2);
  const positions=solid.geometry.getAttribute('position'), normals=solid.geometry.getAttribute('normal'), uv=solid.geometry.getAttribute('uv');
  for(let i=0;i<positions.count;i++){
    if(Math.abs(normals.getY(i))>.77) {
      uv.setXY(i,positions.getX(i)*width*1.5,positions.getZ(i)*depth*1.5);
    } else {
      uv.setXY(i,uv.getX(i)*4,positions.getY(i)*3);
    }
  }
}

function buildTable(g:THREE.Group) {
  const stone=travertine();
  for(const x of [-.354,.354]) {
    stonePart(g,[[0,0],[.88,0],[.99,.012],[1,.02],[1,.28],[.98,.296],[.92,.304],[0,.304]],.376,.486,x,.001,stone);
  }
  stonePart(g,[[0,0],[.966,0],[.985,.004],[.998,.014],[1,.023],[1,.064],[.997,.075],[.982,.082],[.965,.083],[0,.083]],1.48,.788,0,.297,stone);
}

function walnut() {
  const wood=texture(128,128,(x,y)=>{
    const grain=x + 2.4*Math.sin(y*tau/128) + 1.9*Math.sin(x*tau/128+y*tau/128);
    const shade=4*Math.sin(tau*grain/16) + 2.4*Math.sin(tau*grain/5.33) + 2*noise(x,y);
    return [109+shade*1.6,66+shade,41+shade*.85];
  });
  return new THREE.MeshStandardMaterial({map:wood,roughness:.47,bumpMap:wood,bumpScale:.0005});
}

// The wrap follows a horseshoe from the left arm around the back to the right arm.
function chairWrap(g:THREE.Group, material:THREE.Material, padding:boolean) {
  const points:number[]=[], uv:number[]=[], indices:number[]=[];
  const ribCount=64;
  const section=padding ? [[-.036,.01],[-.072,.09],[-.084,.52],[-.071,.91],[-.047,.995],[-.012,1],[.006,.95],[.008,.06],[-.012,0]] :
    [[-.016,0],[.014,0],[.022,.025],[.022,.972],[.015,1],[-.011,1],[-.019,.972],[-.019,.025]];
  const perimeter=section.length;
  for(let i=0;i<=ribCount;i++){
    const angle=(i/ribCount-.5)*Math.PI*1.26;
    const c=Math.cos(angle), s=Math.sin(angle);
    const t=i/ribCount;
    const arm=Math.max(0,c), height=.584+.267*Math.pow(arm,1.25);
    for(let j=0;j<=perimeter;j++){
      const [offset,level]=section[j%perimeter];
      const rise = padding ? .021 : 0;
      const bottom=.294 + .023*arm;
      const y=bottom+(height-bottom)*level+rise;
      const flare=.035*level;
      points.push(s*(.408+offset+flare),y,-c*(.378+offset+flare)-.014);
      uv.push(t*(padding?24:3),level*(padding?7:1.6));
      if(i<ribCount && j<perimeter){
        const a=i*(perimeter+1)+j, b=a+perimeter+1;
        indices.push(a,b,a+1,b,b+1,a+1);
      }
    }
  }
  for(const end of [0,ribCount]){
    const a=end*(perimeter+1);
    for(let j=1;j<perimeter-1;j++)indices.push(a,a+j,a+j+1);
  }
  const shell=new THREE.BufferGeometry();
  shell.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  shell.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  shell.setIndex(indices);shell.computeVertexNormals();
  // Reorient each profile, which winds in the opposite direction around its section.
  material.side=THREE.DoubleSide;
  mesh(g,shell,material);
}

function taperedLeg(g:THREE.Group,a:THREE.Vector3,b:THREE.Vector3,top:number,bottom:number,m:THREE.Material) {
  const segment=b.clone().sub(a);
  const leg=round(g,top,bottom,segment.length(),m,(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2,28);
  leg.quaternion.setFromUnitVectors(v(0,1,0),segment.normalize());
}

function buildChair(g:THREE.Group) {
  const wood=walnut(), leather=cloth('#b66e3b',true), seam=finish('#8c532e',.69);
  for(const side of [-1,1])for(const end of [-1,1]){
    taperedLeg(g,v(side*.377,.005,end*.347),v(side*.282,.336,end*.23),.034,.022,wood);
  }
  softBox(g,.714,.062,.676,.028,wood,0,.301,.014);
  chairWrap(g,wood,false);
  chairWrap(g,leather,true);
  const seat=cushion(g,.758,.154,.737,0,.393,.053,leather,3.55);
  seat.group.rotation.x=.025;
  edgePiping(seat,'top',seam,.0031);
  const lumbar=cushion(g,.486,.218,.14,-.029,.555,-.222,leather,3.2,1.8);
  lumbar.group.rotation.set(-.26,.04,-.035);
  edgePiping(lumbar,'front',seam,.0027);
}

function buildLamp(g:THREE.Group) {
  const black=finish('#272927',.35,.54), brass=finish('#c79956',.315,.73);
  const warm=finish('#f9e3b2',.54,.12);
  const baseX=.36, headX=-.438, headY=1.617;
  lathe(g,[[0,0],[.186,0],[.203,.006],[.210,.018],[.210,.041],[.198,.053],[.068,.060],[0,.060]],black,baseX);
  round(g,.030,.037,.021,brass,baseX,.064,0);
  round(g,.014,.016,1.365,black,baseX,.748,0);
  const arc=new THREE.CubicBezierCurve3(v(baseX,1.423,0),v(baseX,2.027,0),v(headX,2.001,0),v(headX,1.821,0));
  mesh(g,new THREE.TubeGeometry(arc,58,.012,12),black);
  round(g,.019,.019,.037,brass,baseX,1.429,0);
  round(g,.022,.025,.062,black,headX,1.805,0);
  round(g,.033,.039,.037,brass,headX,1.775,0);
  const exterior:number[][]=[], interior:number[][]=[];
  for(let i=0;i<=30;i++){
    const t=i/30*Math.PI/2;
    exterior.push([.197*Math.cos(t),.149*Math.sin(t)]);
    const s=(1-i/30)*Math.PI/2;
    interior.push([.191*Math.cos(s),.145*Math.sin(s)]);
  }
  lathe(g,exterior,brass,headX,headY,0);
  lathe(g,interior,warm,headX,headY,0);
  lathe(g,[[.19,0],[.192,-.003],[.196,-.003],[.198,0],[.198,.010],[.196,.012]],brass,headX,headY,0);
  const glow=new THREE.MeshStandardMaterial({color:'#fff1d2',emissive:'#ffbc68',emissiveIntensity:.3,roughness:.8});
  oval(g,headX,headY+.043,0,.073,.052,.073,glow);
  curve(g,[v(.38,.014,-.15),v(.385,.007,-.229),v(.316,.007,-.295),v(.235,.007,-.304)],.0037,black);
}

function landscape() {
  const gradient=(a:number[],b:number[],t:number)=>a.map((value,i)=>value+(b[i]-value)*THREE.MathUtils.clamp(t,0,1));
  // Original layered alpine landscape displayed on the panel, generated in its own pixel space.
  const ridges=[
    {base:.557,amp:.074,phase:1.4,color:[160,156,147]},
    {base:.51,amp:.069,phase:4.7,color:[123,139,136]},
    {base:.436,amp:.082,phase:1.8,color:[89,113,110]},
    {base:.387,amp:.065,phase:3.7,color:[63,88,84]},
  ];
  return texture(480,270,(px,py)=>{
    const x=px/479, y=py/269;
    let color=gradient([243,198,150],[135,164,176],(y-.45)/.55);
    const sun=Math.hypot((x-.708)*1.78,y-.706);
    color=gradient(color,[254,220,168],Math.max(0,.27-sun)*1.65);
    if(sun<.056)color=gradient([253,225,172],[248,211,154],sun/.056);
    for(const ridge of ridges){
      const n=ridge.phase, line=ridge.base+ridge.amp*(Math.sin(x*5+n)+.69*Math.sin(x*13+n*1.74)+.39*Math.sin(x*28+n)+.16*Math.sin(x*69+n));
      if(y<line)color=gradient(ridge.color,[194,178,151],.09+.1*Math.cos(x*21+n));
    }
    const shore=.279+.02*Math.sin(x*9)+.005*Math.sin(x*21);
    if(y<shore){
      const water=gradient([95,124,122],[187,177,150],y/.28);
      color=water.map(c=>c+1.9*Math.sin(y*780+4*Math.sin(x*39))+.5*Math.cos(x*91));
    }
    const foreground=.075+.038*Math.cos(x*8.6+.4)+.04*Math.sin(x*4+.9)+.013*Math.sin(x*25);
    if(y<foreground)color=gradient([39,57,51],[66,79,63],Math.max(0,y*6));
    return color.map(c=>c+(noise(px,py)-.5)*5);
  });
}

function buildTv(g:THREE.Group) {
  const frame=finish('#252728',.28,.6), back=finish('#313336',.62), chrome=finish('#36383c',.27,.68);
  softBox(g,1.451,.826,.029,.010,frame,0,.482,-.001);
  softBox(g,1.177,.456,.054,.028,back,0,.327,-.035);
  const art=new THREE.MeshBasicMaterial({map:landscape(),toneMapped:false});
  mesh(g,new THREE.PlaneGeometry(1.432,.803),art,0,.483,.0144);
  softBox(g,.103,.011,.014,.0025,chrome,0,.068,.004);
  for(const side of [-1,1]) {
    const origin=v(.485*side,.103,-.022);
    for(const z of [-.122,.166]) {
      const foot=v(side*.566,.009,z);
      taperedLeg(g,foot,origin,.012,.007,chrome);
      softBox(g,.068,.009,.031,.004,frame,foot.x,.005,foot.z);
    }
  }
  for(let i=0;i<24;i++)softBox(g,.003,.054,.002,.001,frame,(i-11.5)*.021,.503,-.063);
}

function buildSpeaker(g:THREE.Group) {
  const body=finish('#27282a',.51,.06), baffle=finish('#202124',.49), rubber=finish('#202122',.87),
    rim=finish('#696863',.27,.63), cone=finish('#727370',.39,.66), cap=finish('#393c3d',.29,.57),
    black=finish('#292b2d',.39,.52);
  for(const x of [-.099,.099])for(const z of [-.135,.135])round(g,.019,.013,.024,black,x,.012,z,20);
  softBox(g,.284,.032,.353,.012,body,0,.039,0);
  softBox(g,.248,.920,.299,.025,body,0,.510,-.006);
  softBox(g,.232,.893,.018,.009,baffle,0,.511,.142);
  function driver(height:number,radius:number,tweeter=false){
    const latheFace=(section:number[][],material:THREE.Material)=>{
      const part=lathe(g,section.map(([r,z])=>[r*radius,z]),material,0,height,.152,48);
      part.rotation.x=Math.PI/2;
    };
    latheFace([[0,.001],[1,.001],[1,.006],[.97,.011],[.86,.011],[.79,.008],[0,.008]],black);
    latheFace([[.904,.010],[.911,.013],[.944,.013],[.95,.010]],rim);
    if(tweeter){
      latheFace([[0,.013],[.75,.013],[.6,.017],[.33,.034],[0,.040]],cone);
    }else{
      latheFace([[.746,.012],[.763,.017],[.81,.019],[.856,.015],[.88,.009]],rubber);
      latheFace([[0,.010],[.28,.009],[.52,.012],[.77,.014],[.79,.016]],cone);
      oval(g,0,height,.164,radius*.285,radius*.285,.013,cap);
    }
    for(let i=0;i<4;i++){
      const a=i*tau/4+Math.PI/4;
      oval(g,Math.cos(a)*radius*.925,height+Math.sin(a)*radius*.925,.165,.0024,.0024,.0008,black);
    }
  }
  driver(.835,.046,true);driver(.676,.086);driver(.447,.096);driver(.225,.096);
  softBox(g,.041,.004,.002,.001,rim,0,.091,.153);
}

// Models sit on y=0 and face +Z in the room and on the turntable.
export function createOttoProduct(id:string):THREE.Group {
  const builders: Record<OttoProductId,(g:THREE.Group)=>void> = {
    'otto-sofa':buildSofa,'otto-table':buildTable,'otto-chair':buildChair,
    'otto-lamp':buildLamp,'otto-tv':buildTv,'otto-speaker':buildSpeaker,
  };
  if(!Object.hasOwn(builders,id))throw new Error('Unbekanntes Loft-Produkt: '+id);
  const model=new THREE.Group();
  builders[id as OttoProductId](model);
  bakeParts(model);
  const bounds = new THREE.Box3().setFromObject(model);
  const center = bounds.getCenter(new THREE.Vector3());
  for (const part of model.children) {
    if (part instanceof THREE.Mesh) part.geometry.translate(-center.x, -bounds.min.y, -center.z);
  }
  model.name=id;
  return model;
}

export const buildOttoProduct=createOttoProduct;
