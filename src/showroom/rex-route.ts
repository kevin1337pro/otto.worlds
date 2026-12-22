import { Box2, CatmullRomCurve3, Vector3 } from 'three';
import { southShops, southWall, treeSite } from './store-plan';
import { views, walkable, zoneAt, type Point, type StoreZone } from './store-walk';

// The hip traces a shallow arc inside each south doorway. The leading neck
// looks into the showroom while the tail still follows the wide atrium aisle.
function shopVisit(x:number):Point[]{
  const center=x-.277;
  return [[center-1.10,16.09],[center-1.26,16.82],[center-1.03,17.72],
    [center-.55,18.205],[center,18.395],[center+.56,18.205],[center+1.04,17.72],[center+1.26,16.82],[center+1.21,16.12]];
}

// The two narrow retail doors are approached along their normal. Grazing the jamb
// with a long rigid nose needs more room than a point-sized navigation agent does.
const itinerary:Point[]=[
  [20.4,13.16],[18.58,13.04],[17.31,12.40],[17.70,10.75],[17.48,9.34],[16.95,8.50],[16.48,7.76],
  [16.30,7.02],[16.19,6.12],[16.48,5.00],[16.02,3.12],[14.06,2.27],[12.96,1.34],[12.88,-.43],
  [13.52,-2.36],[14.90,-4.58],[15.00,-6.49],[15.44,-7.80],[17.14,-8.43],
  [18.64,-7.76],[18.81,-6.46],[18.36,-5.30],[17.07,-4.17],[15.19,-3.18],
  [13.75,-1.98],[11.52,-1.42],[9.30,-.48],[7.95,.92],[6.68,1.67],
  [4.67,1.77],[2.25,1.77],[.96,2.05],[.20,2.84],[.03,4.35],
  [-.15,5.44],[-1.16,6.24],[-1.73,7.32],[-1.76,10.75],[-1.77,14.7],
  [-1.91,15.74],[-2.63,16.54],[-3.72,16.85],[-6.3,16.85],[-8.37,16.83],
  [-10.12,16.14],[-12.56,14.17],[-14.64,12.49],[-16.12,11.18],[-16.12,10.11],
  [-14.86,9.65],[-13.16,10.29],[-11.47,12.10],[-10.15,14.51],[-8.82,16.22],
  [-7.36,16.84],[-5.58,16.85],[-3.38,16.82],[-.65,16.82],[2.05,16.84],
  [3.12,16.84],[4.30,16.55],[4.76,15.81],[5.13,13.41],[5.12,12.36],
  [5.26,11.23],[5.83,10.39],[7.05,10.00],[9.55,9.88],[10.78,10.45],
  [11.07,11.94],[10.98,13.35],[10.24,14.68],...shopVisit(southShops.tools),
  [12.73,15.16],[14.28,14.61],[17.08,14.60],[19.78,14.69],[21.18,15.02],
  ...shopVisit(southShops.perfume),[24.69,15.2],[24.10,14.17],[22.99,13.63],[21.70,13.29],
];

const stations:Partial<Record<StoreZone,Point>>={tools:[southShops.tools,southWall+.02],perfume:[southShops.perfume,southWall+.02],
  atrium:[treeSite.x-3.10,treeSite.z-1.43],loft:[16,-8.1],kitchen:[22.12,14.55],
  coffee:[4.0,1.78],electronics:[-1.76,10],dealership:[-13.25,13.5]};

function loop(points:Point[]){
  const spine=new CatmullRomCurve3(points.map(([x,z])=>new Vector3(x,0,z)),true,'centripetal');
  spine.arcLengthDivisions=points.length*32;spine.updateArcLengths();
  // Average over gait distance, not knot count: gradual body yaw through a turn,
  // even where closely spaced door guides meet a long straight display aisle.
  const n=Math.ceil(spine.getLength()/.18),raw=Array.from({length:n},(_,i)=>spine.getPointAt(i/n));
  const eased=raw.map((center,i)=>center.clone().multiplyScalar(6/16)
    .addScaledVector(raw[(i+2)%n],4/16).addScaledVector(raw[(i+n-2)%n],4/16)
    .addScaledVector(raw[(i+4)%n],1/16).addScaledVector(raw[(i+n-4)%n],1/16));
  const curve=new CatmullRomCurve3(eased,true,'centripetal');
  curve.arcLengthDivisions=n*3;curve.updateArcLengths();
  const length=curve.getLength();
  // Sampling the dense arc-length table is constant-speed even across knots of different lengths.
  const sample=(meters:number)=>curve.getPointAt(((meters%length+length)%length)/length);
  return {length,sample};
}

// walkable() and the scene's fixture boxes already include about 16–23 cm of
// pedestrian clearance. The extra circular margin brings the hip radius to 42 cm.
const rim=Array.from({length:12},(_,i)=>[Math.cos(i*Math.PI/6)*.27,Math.sin(i*Math.PI/6)*.27]);
function unobstructed(route:ReturnType<typeof loop>,blocks:Box2[]){
  const count=Math.ceil(route.length/.09);
  for(let i=0;i<count;i++){
    const s=i*route.length/count,p=route.sample(s),t=route.sample(s+.035).sub(route.sample(s-.035)).normalize();
    if(!walkable(p.x,p.z,blocks)||rim.some(([dx,dz])=>!walkable(p.x+dx,p.z+dz,blocks)))return false;
    for(const lead of [.65,1.25,1.70])for(const side of [-.11,.11]){
      if(!walkable(p.x+t.x*lead-t.z*side,p.z+t.z*lead+t.x*side,blocks))return false;
    }
  }
  return true;
}

export function rexRoute(blocks:Box2[]){
  const route=loop(itinerary);
  // The full circuit has priority. Alternative circuits remain wholly
  // inside the shop when a replacement exhibition closes a connecting aisle.
  const candidates=[route,
    loop([[16.82,13.37],[16.95,10.30],[16.99,7.1],[16.91,4.43],[18.05,3.30],[19.04,4.55],
      [18.27,6.05],[17.50,7.62],[17.94,9.14],[17.84,11.81],[19.01,12.77],[21.12,13.1],
      [22.17,14.14],[21.78,15.38],[19.96,15.94],[17.87,15.47]]),
    loop([[11.2,14.18],[13.52,14.48],[16.2,14.54],[19.2,14.58],[21.25,14.24],[22.4,14.48],
      [22.59,15.8],[21.45,16.67],[18.98,16.70],[15.60,16.61],[12.7,16.57],[11.02,15.85]])];
  const selected=candidates.find(c=>unobstructed(c,blocks));
  if(!selected)return {length:0,sample:()=>new Vector3(),start:(_zone:StoreZone)=>0};
  const starts={} as Record<StoreZone,number>;
  for(const zone of Object.keys(views) as StoreZone[]){
    const [x,z]=stations[zone]??views[zone];let best=Infinity;
    for(let d=0;d<selected.length;d+=.18){const p=selected.sample(d),dist=(p.x-x)**2+(p.z-z)**2+(zoneAt(p.x,p.z)===zone?0:1000);if(dist<best){best=dist;starts[zone]=d;}}
  }
  return {...selected,start:(zone:StoreZone)=>starts[zone]};
}
