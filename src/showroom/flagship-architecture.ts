import * as THREE from 'three';
import { ottoNeon } from './otto-neon';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { finish, painted } from './product-geometry';
import { entranceHalfWidth, southShops, southWall } from './store-plan';
import { sequence } from './loft-surfaces';
import { addFashionGalleries } from './flagship-fashion-gallery';
import type { LightScene } from './atrium-lighting';
import { architecturalShade, lightwellSky, oakFinish, terrazzo, wallFinish } from './flagship-architecture-materials';

function assetChanged(group:THREE.Object3D) {
  // The host can render on demand even when the architecture is nested inside a larger world.
  for(let node:THREE.Object3D|null=group;node;node=node.parent) {
    (node as THREE.Object3D<THREE.Object3DEventMap & {assetsready:{}}>).dispatchEvent({type:'assetsready'});
  }
}

function brandSign(group:THREE.Group) {
  new SVGLoader().load('/brand/otto.svg',svg=>{
    const shapes=svg.paths.filter(path=>path.userData?.style?.fill!=='none' && path.color?.getHex()!==0xffffff)
      .flatMap(path=>SVGLoader.createShapes(path));
    if(!shapes.length)return;
    const outline=new THREE.ShapeGeometry(shapes,12);
    outline.computeBoundingBox();
    const bounds=outline.boundingBox!,center=bounds.getCenter(new THREE.Vector3()),width=bounds.max.x-bounds.min.x;
    outline.dispose();
    const scale=4.88/width, geometry=new THREE.ExtrudeGeometry(shapes,{
      depth:.095/scale,bevelEnabled:true,bevelThickness:.006/scale,bevelSize:.006/scale,
      bevelSegments:3,curveSegments:18,
    });
    geometry.translate(-center.x,-center.y,0);
    const neon=ottoNeon(shapes,center,4.88,(bounds.max.y-bounds.min.y)*scale,scale);
    const letters=new THREE.Mesh(geometry,[neon.face,neon.sides]);letters.name='OTTO · Reliefschrift';
    letters.scale.set(scale,-scale,scale);letters.position.set(17,6.52,-4.175);letters.castShadow=true;
    neon.glow.position.set(17,6.52,-4.292);
    neon.rim.position.set(17,6.52,-4.068);
    group.add(letters,neon.glow,neon.rim);
    group.userData.signLight=neon.setLight;neon.setLight(group.userData.dimSign);
    assetChanged(group);
  },undefined,()=>assetChanged(group));
}

function departmentSign(name:string, face:string) {
  const ratio=name==='Kaffeebar'?3.92:3.47, W=768,H=Math.round(W/ratio);
  const texture=painted(W,H,c=>{
    c.fillStyle=face;c.font='600 '+Math.round(H*.67)+'px "DM Sans", Arial, sans-serif';
    c.textAlign='center';c.textBaseline='middle';c.fillText(name,W/2,H*.51,W*.91);
  });
  return new THREE.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,alphaTest:.02,toneMapped:false});
}

/** Two continuous profiled stone bands turn around the oak sign. The hidden return also forms the soffit. */
function balconyMouldings(edge:(x:number)=>number){
  const pos:number[]=[],colors:number[]=[],indices:number[]=[],steps=104;
  const faceTint=new THREE.Color('#eee4d5');
  for(const upper of [false,true]){
    const offset=pos.length/3;
    for(let i=0;i<=steps;i++){
      const x=6+22*i/steps,wing=THREE.MathUtils.smootherstep(Math.abs(x-17),4.34,6.70);
      const low=upper?7.84-.38*wing:4.555,high=upper?7.98:5.23;
      const z=edge(x)+(upper?-.18+.32*wing:0),r=upper?.066:.072;
      const profile=[
        [-4.81,low,.57],[z-r-.18,low,.76],[z-r,low,.84],[z-r*.42,low+.006,.93],
        [z-r*.09,low+r*.43,.98],[z,low+r,1],[z,high-r,1],
        [z-r*.09,high-r*.43,1.02],[z-r*.42,high-.006,1.04],[z-r,high,1.02],[-4.81,high,.78],
      ];
      for(let j=0;j<profile.length;j++){
        const [depth,y,shade]=profile[j];pos.push(x,y,depth);
        colors.push(faceTint.r*shade,faceTint.g*shade,faceTint.b*shade);
        if(i<steps&&j<profile.length-1){const a=offset+i*profile.length+j,b=a+profile.length;indices.push(a,b,a+1,b,b+1,a+1);}
      }
    }
  }
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geometry.setIndex(indices);geometry.computeVertexNormals();
  const stone=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.57,metalness:.035,side:THREE.DoubleSide}));
  stone.name='Galerien · gerundete Kalksteinbänder';stone.castShadow=true;stone.receiveShadow=true;return stone;
}

export function buildArchitecture():THREE.Group {
  const group=new THREE.Group();group.name='OTTO · Lichthof';
  const wall=wallFinish(),oak=oakFinish(()=>assetChanged(group)),pale=finish('#e0dbcf',.73),shell=finish('#edeae1',.67);
  const champagne=finish('#a89476',.36,.63);
  const bronze=finish('#61584c',.48,.53),steel=finish('#686c68',.40,.53),oakShade=finish('#665142',.69);
  const ceiling=finish('#eae4d7',.81),stone=finish('#d7cebe',.70);
  const led=new THREE.MeshBasicMaterial({color:'#fff1d2',toneMapped:false});
  const cove=new THREE.MeshBasicMaterial({color:'#f9dcad',toneMapped:false});
  const cube=new THREE.BoxGeometry(1,1,1),tube=new THREE.CylinderGeometry(.5,.5,1,12);
  const batches=new Map<THREE.BufferGeometry,Map<THREE.Material,THREE.Matrix4[]>>();
  const placement=new THREE.Object3D();
  function record(geometry:THREE.BufferGeometry,mat:THREE.Material){
    placement.updateMatrix();
    let entries=batches.get(geometry);if(!entries){entries=new Map();batches.set(geometry,entries);}
    let batch=entries.get(mat);if(!batch){batch=[];entries.set(mat,batch);}batch.push(placement.matrix.clone());
  }
  function box(x:number,y:number,z:number,w:number,h:number,d:number,mat:THREE.Material,yaw=0) {
    placement.position.set(x,y,z);placement.rotation.set(0,yaw,0);placement.scale.set(w,h,d);record(cube,mat);
  }
  function beam(a:THREE.Vector3,b:THREE.Vector3,thickness:number,depth:number,mat:THREE.Material,round=false) {
    const direction=b.clone().sub(a);
    placement.position.copy(a).lerp(b,.5);placement.scale.set(thickness,direction.length(),depth);
    placement.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),direction.normalize());record(round?tube:cube,mat);
  }
  function plane(x:number,y:number,z:number,w:number,h:number,mat:THREE.Material,yaw=0,pitch=0){
    const sheet=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat);sheet.position.set(x,y,z);sheet.rotation.set(pitch,yaw,0,'YXZ');
    sheet.receiveShadow=true;group.add(sheet);return sheet;
  }
  const v=(x:number,y:number,z:number)=>new THREE.Vector3(x,y,z);
  const half=Math.PI/2;

  const floor=plane(17,.001,6.8,22,23,terrazzo(()=>assetChanged(group)),0,-half);floor.name='Terrazzo · geschliffen';
  const floorContact=plane(17,.002,6.8,22,23,architecturalShade(),0,-half);
  floorContact.renderOrder=1;floorContact.raycast=()=>{};

  // North portal: both piers and their returns remain outside the 9.20 m clear span.
  for(const [a,b] of [[6,12.4],[21.6,28]]){
    const x=(a+b)/2,w=b-a;
    box(x,4,-4.79,w,8,.18,wall);
    box(x,.086,-4.68,w,.172,.040,stone);
    box(x,1.98,-4.667,w-.24,3.55,.052,pale);
    for(let i=1;i<5;i++)box(a+i*w/5,1.98,-4.636,.010,3.55,.010,champagne);
    box(x,4.12,-4.662,w-.24,.034,.062,champagne);
    box(x,6.55,-4.68,w-.12,2.77,.040,oakShade);
  }
  const prints:THREE.MeshBasicMaterial[]=[];
  const galleryPrints = [
    {x:8.95, image:'otto-loft', name:'Wohnloft'},
    {x:25.05, image:'kitchen-view', name:'Küchenstudio'},
  ];
  for(const {x,image,name} of galleryPrints){
    const h=4.60/2.45;
    box(x,2.39,-4.579,4.76,h+.16,.112,bronze);
    box(x,2.39,-4.514,4.72,h+.12,.028,champagne);
    box(x,2.39,-4.492,4.655,h+.055,.017,led);
    const print=new THREE.MeshBasicMaterial({color:'#cdc6b9',toneMapped:false});
    prints.push(print);
    const surface=plane(x,2.39,-4.48,4.60,h,print);
    surface.name='Leuchtdia · '+name;
    new THREE.TextureLoader().load('/images/'+image+'.webp',texture=>{
      texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=4;
      print.map=texture;print.color.set(group.userData.candles?'#916443':'#fffaf5');print.needsUpdate=true;assetChanged(group);
    },undefined,()=>assetChanged(group));
  }
  for(const x of [12.336,21.664]){
    box(x,2.275,-4.62,.128,4.55,.30,champagne);
    box(x,2.275,-4.461,.064,4.55,.024,bronze);
  }
  box(17,6.275,-4.79,9.20,3.45,.18,wall);
  const backdrop=new THREE.Mesh(new RoundedBoxGeometry(9.80,2.82,.31,4,.12),oakShade);
  backdrop.position.set(17,6.53,-4.53);backdrop.receiveShadow=true;backdrop.castShadow=true;group.add(backdrop);
  for(let i=0;i<99;i++)box(12.24+i*.097,6.53,-4.345,.079,2.79,.084,oak);
  box(17,7.963,-4.29,9.81,.035,.16,cove);
  brandSign(group);

  // Swept limestone balcony, satin brass lips and a floating shadow gap under the soffit.
  const forward=(x:number)=>-4.13+1.80*THREE.MathUtils.smootherstep(Math.abs(x-17),4.32,6.72);
  group.add(balconyMouldings(forward));
  const isWing=(x:number)=>Math.abs(x-17)>5.08;
  const balustrade=new THREE.MeshStandardMaterial({color:'#c6d3cd',transparent:true,opacity:.18,roughness:.17,
    metalness:.16,side:THREE.DoubleSide,depthWrite:false});
  for(let i=0;i<22;i++){
    const mid=6.5+i;if(!isWing(mid))continue;
    const a=mid-.48,b=mid+.48,za=forward(a)-.11,zb=forward(b)-.11;
    const yaw=-Math.atan2(zb-za,b-a), glassW=Math.hypot(b-a,zb-za);
    box(mid,5.68,(za+zb)/2,glassW,.85,.025,balustrade,yaw);
    beam(v(a,6.126,za),v(b+.04,6.126,zb),.047,.048,champagne,true);
    box(a,5.66,za,.031,.89,.050,bronze);
  }
  // Grazing light tucked underneath the balcony, broken where it turns the corner.
  for(let i=0;i<28;i++){
    const a=6+i*22/28,b=a+22/28;
    beam(v(a,4.553,forward(a)-.16),v(b,4.553,forward(b)-.16),.024,.017,cove);
  }
  plane(17,4.91,-4.114,1.79,.482,departmentSign('Wohnen','#4c3424'));

  // The west reveals connect at x=6. The wall is continuous everywhere except at the two passages.
  for(const [a,b] of [[-4.7,.25],[3.25,8.2],[11.8,18.3]]){
    const z=(a+b)/2,d=b-a;
    box(5.91,4,z,.18,8,d,wall);box(6.018,.09,z,.036,.18,d,stone);
    const n=Math.floor(d/.18);
    for(let i=0;i<n;i++)box(6.047,2.04,a+(i+.5)*d/n,.080,3.63,.067,oak);
  }
  for(const [a,b,name] of [[.25,3.25,'Kaffeebar'],[8.2,11.8,'Technik']] as const){
    const w=b-a,z=(a+b)/2;
    box(5.91,5.675,z,.18,4.65,w,wall);
    for(const edge of [a-.052,b+.052])box(5.979,1.671,edge,.414,3.342,.116,champagne);
    box(5.982,3.381,z,.416,.078,w+.223,champagne);
    box(5.981,.008,z,.445,.016,w-.018,champagne);
    box(6.061,3.76,z,.15,.65,w+.17,bronze);
    plane(6.148,3.753,z,w*.76,.560,departmentSign(name,'#f8f2e6'),half);
  }
  // An uninterrupted wall up to the kitchen sign leaves the appliance showroom its full footprint.
  box(28.09,4,6.8,.18,8,23,wall);
  box(27.988,.067,6.8,.024,.134,23,stone);
  box(27.897,4.005,6.90,.20,.78,3.90,bronze);
  plane(27.785,4.005,6.90,2.38,.66,departmentSign('Küche','#fff6e8'),-half);

  // Upper galleries return along both sides of the hall, with bronze handrails and gently lit oak soffits.
  for(const side of [-1,1]){
    const x=side<0?6:28, inward=-side, edge=x+inward*.90;
    box(x+inward*.44,4.64,7.88,.89,.13,20.78,oak);
    box(edge,4.86,7.88,.079,.35,20.78,shell);
    box(edge,5.07,7.88,.089,.059,20.78,champagne);
    box(x+inward*.55,4.567,7.88,.050,.016,20.65,cove);
    for(let i=0;i<13;i++){
      const z=-2.37+i*1.65;
      box(edge,5.51,z,.035,.89,.038,bronze);
      if(i<12)box(edge,5.51,z+.825,.022,.78,1.60,balustrade);
    }
    beam(v(edge,5.965,-2.36),v(edge,5.965,17.46),.046,.046,champagne,true);
  }
  addFashionGalleries(group,box,beam,{wood:oak,metal:champagne,dark:bronze,light:led,stone:pale});

  // Rail-mounted planters follow the gallery footprint, including its curved front wings.
  const random=sequence(197504), foliage:THREE.Matrix4[]=[], leafColors:THREE.Color[]=[];
  const leafShape=new THREE.BufferGeometry();
  leafShape.setAttribute('position',new THREE.Float32BufferAttribute([
    0,0,0, -.33,.25,.13, -.44,.51,.27, -.23,.77,.44, 0,1,.59,
    .23,.75,.43, .43,.48,.26, .32,.24,.13, 0,.27,.20, 0,.56,.45,
  ],3));
  leafShape.setAttribute('color',new THREE.Float32BufferAttribute([
    .60,.64,.54, .77,.82,.69, .85,.91,.77, .92,.96,.85, 1,1,.95,
    .81,.88,.70, .69,.77,.58, .62,.71,.56, .93,.96,.83, 1,1,.92,
  ],3));
  leafShape.setIndex([0,8,1,1,8,2,2,8,9,2,9,3,3,9,4,4,9,5,5,9,6,6,9,8,6,8,7,7,8,0]);
  leafShape.computeVertexNormals();
  const leafMaterial=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.65,metalness:0});
  const stems=finish('#65673c',.84), planter=finish('#8c7658',.43,.58);
  const foliageTones=['#567139','#809745','#698340','#435d36','#a3ac57','#637746'];
  function leaf(x:number,y:number,z:number,length:number,yaw:number,tilt:number){
    placement.position.set(x,y,z);placement.rotation.set(tilt,yaw,(random()-.5)*.8,'YXZ');
    placement.scale.set(length*(.48+random()*.43),length,length);
    placement.updateMatrix();foliage.push(placement.matrix.clone());
    leafColors.push(new THREE.Color(foliageTones[Math.floor(random()*foliageTones.length)]));
  }
  function plantedRail(x:number,y:number,z:number,span:number,yaw:number){
    const alongX=Math.cos(yaw),alongZ=-Math.sin(yaw),outX=Math.sin(yaw),outZ=Math.cos(yaw);
    const point=(u:number,h:number,n:number)=>v(x+alongX*u+outX*n,y+h,z+alongZ*u+outZ*n);
    box(x,y-.127,z,span,.255,.36,planter,yaw);
    box(x,y+.008,z,span+.036,.032,.39,champagne,yaw);
    box(x,y+.029,z,span-.075,.017,.33,oakShade,yaw);
    const clusters=Math.max(2,Math.round(span/.34));
    for(let i=0;i<clusters;i++){
      const u=((i+.5)/clusters-.5)*span+(random()-.5)*.09;
      const root=point(u,.04,(random()-.5)*.15);
      const size=.27+random()*.29;
      for(let j=0;j<13;j++){
        const angle=j*2.4+random()*.48;
        leaf(root.x,root.y,root.z,size*(.59+random()*.51),angle,-.23+random()*1.34);
      }
      if(random()>.64)continue;
      const drop=.23+.79*random()**1.5, sway=(random()-.5)*.46, steps=4+Math.round(drop*4);
      let prev=root;
      for(let j=0;j<=steps;j++){
        const t=j/steps;
        const p=point(u+sway*t+.037*Math.sin(t*5),.09-drop*t,.19+.11*Math.sin(t*2.6));
        beam(prev,p,.011,.011,stems,true);prev=p;
        for(const sign of [-1,1]){
          leaf(p.x,p.y,p.z,(.19+random()*.10)*(1-.47*t),yaw+sign*(.73+.39*random()),1.16+random()*.94);
        }
      }
    }
  }
  for(const x of [6.82,11.35,22.65,27.18]){
    const yaw=-Math.atan2(forward(x+.7)-forward(x-.7),1.4);
    plantedRail(x,6.06,forward(x)-.30,.90,yaw);
  }
  for(const side of [-1,1])for(const z of [1.50,5.50,9.43,13.43,17.22]){
    plantedRail(side<0?6.71:27.29,5.93,z,1.15,side<0?half:-half);
  }
  const leaves=new THREE.InstancedMesh(leafShape,leafMaterial,foliage.length);
  leaves.name='Galeriegärten · überhängendes Laub';
  foliage.forEach((m,i)=>{leaves.setMatrixAt(i,m);leaves.setColorAt(i,leafColors[i]);});
  leaves.computeBoundingSphere();leaves.receiveShadow=true;group.add(leaves);

  // A broad lantern roof occupies the centre bay. Fine glazing bars sit above open steel trusses.
  const lx=9.56,rx=24.44,nz=-2.50,sz=15.59,centreZ=(nz+sz)/2,lw=rx-lx,ld=sz-nz;
  for(const [x,w] of [[(6+lx)/2,lx-6],[(rx+28)/2,28-rx]])box(x,8.035,6.8,w,.15,23,ceiling);
  for(const [z,d] of [[(-4.7+nz)/2,nz+4.7],[(sz+18.3)/2,18.3-sz]])box(17,8.035,z,lw,.15,d,ceiling);
  const daylight=lightwellSky(()=>assetChanged(group));
  plane(17,8.33,centreZ,lw,ld,daylight,0,half);
  for(const x of [lx,rx]){
    box(x,7.85,centreZ,.13,.33,ld,bronze);box(x,7.68,centreZ,.195,.063,ld+.14,champagne);
  }
  for(const z of [nz,sz])box(17,7.91,z,lw,.28,.14,bronze);
  for(let i=1;i<14;i++)box(lx+i*lw/14,8.24,centreZ,.034,.078,ld,steel);
  for(let i=1;i<12;i+=2)box(17,8.205,nz+.14+i*(ld-.28)/12,lw,.068,.053,steel);
  for(let i=0;i<7;i++){
    const z=nz+.14+i*(ld-.28)/6;
    box(17,8.17,z,lw,.105,.102,steel);
    box(17,7.59,z,lw,.107,.095,champagne);
    for(let j=0;j<12;j++){
      const a=lx+lw*j/12,b=a+lw/12;
      beam(v(a,j%2?7.62:8.13,z),v(b,j%2?8.13:7.62,z),.045,.047,steel,true);
    }
  }
  for(const x of [7.85,26.15]){
    box(x,7.948,6.65,.070,.022,21.90,bronze);
    for(let i=0;i<9;i++){
      const z=-3.48+i*2.48;box(x,7.879,z,.13,.13,.14,bronze);
      box(x,7.809,z,.080,.012,.097,led);
    }
  }

  // Hamburg is visible through a two-height bronze curtain wall and closed glass entrance.
  const entryGlass=new THREE.MeshStandardMaterial({color:'#c2d5d9',roughness:.15,metalness:.14,
    transparent:true,opacity:.065,side:THREE.DoubleSide,depthWrite:false});
  // Keep the glazed entrance between the boutiques. Stop the glass and
  // mullions at each lintel rather than hiding them inside a doorway.
  plane(17,6.246,18.305,22,3.49,entryGlass,Math.PI);
  plane(17,2.25,18.305,3.01,4.50,entryGlass,Math.PI);
  box(17,.067,18.31,3.01,.134,.15,stone);
  for(let i=0;i<=8;i++)box(6+i*2.75,6.243,18.30,.084,3.486,.16,bronze);
  for(const y of [4.51,6.27,7.97])box(17,y,18.30,22,.068,.179,bronze);
  for(const [area,x] of Object.entries(southShops)){
    const workshop=area==='tools';
    const jamb=workshop?steel:champagne;
    const field=finish(workshop?'#233537':'#793a42',.51,.19);
    const liner=new THREE.MeshBasicMaterial({color:workshop?'#ffbf6d':'#fff0c1',toneMapped:false});
    const half=entranceHalfWidth;
    const lintel=3.64;
    const extent=4.75;
    for(const s of [-1,1]){
      const bay=x+s*(half+extent)/2;
      box(x+s*(half+.08),1.82,southWall,.16,lintel,.315,jamb);
      box(x+s*(half+.08),1.82,southWall-.164,.044,lintel,.012,liner);
      box(x+s*4.49,1.82,southWall,.52,lintel,.30,field);
      box(bay,.18,southWall,extent-half-.018,.36,.276,jamb);
      plane(x+s*3.27,2.0,southWall,1.92,3.28,entryGlass,Math.PI);
      for(const h of [.367,3.606])box(x+s*3.27,h,southWall,1.923,.045,.112,jamb);
      for(let j=0;j<6;j++)box(x+s*(4.285+j*.076),2.01,18.14,.026,3.26,.029,jamb);
    }
    box(x,.008,southWall,half*2-.005,.016,.318,jamb);
    box(x,4.068,southWall,extent*2,.856,.31,field);
    for(const y of [3.667,4.435])box(x,y,southWall-.166,extent*2,.022,.021,liner);
    plane(x,4.046,southWall-.179,3.52,.645,departmentSign(workshop?'Werkzeug':'Parfümerie','#fff6df'),Math.PI);
    plane(x,4.05,southWall+.169,2.07,.52,departmentSign('Atrium','#fff6df'));
  }
  for(const x of [15.65,17,18.35])box(x,1.635,18.235,.046,3.24,.099,bronze);
  box(17,3.28,18.22,2.78,.11,.15,bronze);
  for(const x of [16.82,17.18]){
    beam(v(x,.91,18.145),v(x,1.58,18.145),.032,.032,champagne,true);
    for(const y of [.98,1.51])beam(v(x,y,18.145),v(x,y,18.254),.025,.025,champagne,true);
  }
  const exterior=new THREE.MeshBasicMaterial({color:'#d7e4e6',toneMapped:false,fog:false});
  let outside='#ffffff';
  group.userData.setLight=(mode:LightScene)=>{
    const candle=mode==='candle',evening=mode==='evening';
    group.userData.candles=candle;
    outside=candle?'#283355':evening?'#6a7cae':'#ffffff';
    daylight.color.set(candle?'#1b2138':evening?'#425079':'#ffffff');
    exterior.color.set(outside);
    led.color.set(candle?'#643b22':evening?'#ffcd93':'#fff1d2');
    cove.color.set(candle?'#ffad62':evening?'#ffb666':'#f9dcad');
    for(const print of prints)print.color.set(candle?'#916443':'#fffaf5');
    group.userData.dimSign=evening||candle;
    group.userData.signLight?.(evening||candle);
  };
  // Place the city beyond the far wall of the gaming wing.
  plane(17,5.6,41.6,84,28.46,exterior,Math.PI);
  new THREE.TextureLoader().load('/images/otto-skyline.webp',map=>{
    map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;exterior.map=map;exterior.color.set(outside);exterior.needsUpdate=true;
    assetChanged(group);
  },undefined,()=>assetChanged(group));
  plane(17,-.135,25.9,30,15.4,pale,0,-half);
  beam(v(15.43,1.03,23.12),v(18.57,1.03,23.12),.040,.04,bronze,true);
  for(const x of [15.7,18.3])box(x,.45,23.12,.032,1.16,.031,bronze);

  for(const [geometry,materials] of batches)for(const [mat,matrices] of materials){
    const inst=new THREE.InstancedMesh(geometry,mat,matrices.length);
    matrices.forEach((m,i)=>inst.setMatrixAt(i,m));
    inst.computeBoundingSphere();inst.receiveShadow=true;
    inst.castShadow=!mat.transparent && mat!==ceiling && mat!==led && mat!==cove && mat!==wall;
    group.add(inst);
  }
  group.updateMatrixWorld(true);return group;
}
