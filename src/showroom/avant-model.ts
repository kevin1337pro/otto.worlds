import * as THREE from 'three';
import { avantSurvey } from './avant-survey';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

type Point = [number, number, number];
type Profile = (shape: THREE.Shape) => void;
const vec = (p: Point) => new THREE.Vector3(...p);
const up = new THREE.Vector3(0, 1, 0);
const paint = (color: string, roughness: number, metalness = 0) =>
  new THREE.MeshStandardMaterial({color, roughness, metalness});

function lettering(kind: 'model' | 'maker' | 'number' | 'plate' | 'safety' | 'grille') {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 512; canvas.height = 200;
  const c = canvas.getContext('2d');
  if (!c) return null;
  if (kind === 'grille') {
    c.fillStyle = '#222629'; c.fillRect(0, 0, 512, 200);
    c.fillStyle = '#45494b'; c.lineWidth = 1.4; c.strokeStyle = '#525659';
    for (let y = -5; y < 208; y += 8) for (let x = -5; x < 520; x += 9) {
      const left = x + (y % 16 === 3 ? 4.5 : 0);
      c.beginPath(); c.moveTo(left, y - 3); c.lineTo(left + 3.4, y); c.lineTo(left, y + 3.5);
      c.lineTo(left - 3.4, y); c.closePath(); c.fillStyle = '#0f1214'; c.fill(); c.stroke();
    }
  } else if (kind === 'plate') {
    c.fillStyle = '#e9ede4'; c.fillRect(0, 0, 512, 200);
    c.strokeStyle = '#273b30'; c.lineWidth = 6; c.strokeRect(7, 7, 498, 186);
    c.fillStyle = '#21362b'; c.font = 'bold 90px Arial, sans-serif'; c.textAlign = 'center';
    c.fillText('ENBERGS', 256, 112, 461); c.fillRect(55, 136, 402, 4);
    c.font = '24px Arial, sans-serif'; c.fillText('BAUMPFLEGE', 256, 172);
  } else if (kind === 'safety') {
    c.fillStyle = '#eabf35'; c.fillRect(0, 0, 512, 200);
    c.strokeStyle = c.fillStyle = '#252b23'; c.lineWidth = 8;
    for (let i = 0; i < 4; i++) {
      const x = 65 + i * 128; c.beginPath(); c.moveTo(x, 20); c.lineTo(x + 50, 116); c.lineTo(x - 50, 116);
      c.closePath(); c.stroke(); c.fillRect(x - 4, 53, 8, 34); c.fillRect(x - 4, 95, 8, 8);
      c.fillRect(x - 43, 141, 86, 5); c.fillRect(x - 30, 155, 60, 4);
    }
  } else {
    const letter = (s: string, x: number, y: number, w: number, color: string) => {
      c.strokeStyle = '#ecebe2'; c.lineWidth = 13; c.strokeText(s, x, y, w);
      c.strokeStyle = '#161b1b'; c.lineWidth = 7; c.strokeText(s, x, y, w);
      c.fillStyle = color; c.fillText(s, x, y, w);
    };
    c.font = 'italic 1000 136px Arial Black, Arial, sans-serif'; c.lineJoin = 'round';
    if (kind === 'model') {
      letter('AVANT', 16, 123, 387, '#df252b');
      c.font = 'italic 1000 96px Arial Black, Arial, sans-serif'; letter('423', 277, 188, 213, '#171b1d');
    } else if (kind === 'maker') {
      c.font = 'italic 1000 168px Arial Black, Arial, sans-serif'; letter('AVANT', 15, 159, 473, '#df252b');
    } else {
      c.font = 'italic 1000 167px Arial Black, Arial, sans-serif'; letter('423', 44, 161, 425, '#24272a');
    }
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  return new THREE.MeshStandardMaterial({map, transparent: kind !== 'grille', alphaTest: .28, roughness: .64, metalness: .05});
}

/** Photo-guided exhibition model. Metres, Y up, grapple towards +X. */
export function buildAvantModel(): THREE.Group {
  const parts = new THREE.Group();
  const green = paint('#00994e', .33, .28), toolGreen = paint('#079c57', .42, .27);
  const black = paint('#212429', .43, .53), frame = paint('#32363a', .41, .64);
  const dark = paint('#191d20', .76, .12), tire = paint('#212326', .92);
  const tread = paint('#292b2d', .91), seat = paint('#25282a', .6, .035);
  const alloy = paint('#a4a5a5', .32, .74), rodSteel = paint('#c2c9cd', .22, .84);
  const lens = paint('#e7e8d9', .29, .27), amber = paint('#f6bb34', .42, .08);
  const decals = {model:lettering('model'), maker:lettering('maker'), number:lettering('number'),
    plate:lettering('plate'), safety:lettering('safety'), grille:lettering('grille')};
  let buildingWheels = true;
  const mesh = (geometry: THREE.BufferGeometry, material: THREE.Material, p: Point = [0,0,0]) => {
    const item = new THREE.Mesh(geometry, material); item.position.set(...p);
    item.userData.wheel = buildingWheels; parts.add(item); return item;
  };
  const box = (size: Point, p: Point, material: THREE.Material, r = 0) =>
    mesh(r ? new RoundedBoxGeometry(...size, 1, r) : new THREE.BoxGeometry(...size), material, p);
  const profile = (draw: Profile, z: number, width: number, material: THREE.Material, bevel = .008) => {
    const shape = new THREE.Shape(); draw(shape);
    return mesh(new THREE.ExtrudeGeometry(shape, {depth:width, bevelEnabled:!!bevel, bevelThickness:bevel,
      bevelSize:bevel, bevelSegments:2, steps:1, curveSegments:6}), material, [0,0,z-width/2]);
  };
  const rail = (a: Point,b: Point,r: number,material: THREE.Material,rB = r,segments = 12) => {
    const delta = vec(b).sub(vec(a));
    const item = mesh(new THREE.CylinderGeometry(rB, r, delta.length(), segments),material);
    item.position.copy(vec(a).lerp(vec(b),.5)); item.quaternion.setFromUnitVectors(up,delta.normalize()); return item;
  };
  const tube = (points: Point[], radius: number, material: THREE.Material, segments = 16) =>
    mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(vec)),segments,radius,8,false),material);
  const decal = (mat: THREE.Material | null, w: number,h: number,p: Point, ry = 0, slope = 0) => {
    if (!mat) return;
    const item = mesh(new THREE.PlaneGeometry(w,h),mat,p); item.rotation.order = 'YXZ';
    item.rotation.y=ry; item.rotateZ(slope);
  };
  const pin = (x:number,y:number,z:number,half:number,r:number, mat=alloy) =>
    rail([x,y,z-half],[x,y,z+half],r,mat,r,16);
  const sphere = (p:Point, scale:Point, mat:THREE.Material) => {
    const item=mesh(new THREE.SphereGeometry(1,12,8),mat,p); item.scale.set(...scale); return item;
  };
  // The dished steel rim and the sidewall are separate turned profiles; turf tread runs in staggered rows.
  const revolve=(coords:number[][],p:Point,mat:THREE.Material) => {
    const geo=new THREE.LatheGeometry(coords.map(([r,h])=>new THREE.Vector2(r,h)),48);geo.rotateX(Math.PI/2);return mesh(geo,mat,p);
  };
  const lug = new THREE.BoxGeometry(.039,.013,.036);
  for(const x of [-.66,.60]) for(const side of [-1,1]) {
    const z=.393*side, y=.294;
    revolve([[.159,-.096],[.183,-.102],[.226,-.104],[.261,-.094],[.279,-.079],[.286,-.055],
      [.288,0],[.286,.055],[.279,.079],[.261,.094],[.226,.104],[.183,.102],[.159,.096],[.159,-.096]],[x,y,z],tire);
    for (let row=-2;row<=2;row++) {
      const radius=.290-Math.abs(row)*.002, count=39;
      for(let i=0;i<count;i++) {
        const theta=(i+(row%2===0?.5:0))*2*Math.PI/count;
        const block=mesh(lug,tread,[x+Math.cos(theta)*radius,y+Math.sin(theta)*radius,z+row*.033]);
        block.rotation.z=theta-Math.PI/2; block.rotateY((row<0?-1:1)*.45);
      }
    }
    const face=z+side*.104;
    // Reverse the axial coordinates and point order together to keep the exterior normals on both sides.
    const rim=[[.015,-.075],[.14,-.075],[.158,-.045],[.171,-.025],[.172,0],[.161,.005],
      [.151,-.012],[.141,-.032],[.118,-.052],[.076,-.047],[.051,-.031],[.015,-.031]];
    const points=rim.map(([r,d])=>[r,d*side]); if(side<0) points.reverse(); revolve(points,[x,y,face],alloy);
    pin(x,y,face-side*.027,.012,.039,green);pin(x,y,face-side*.014,.008,.016,rodSteel);
    for(let i=0;i<5;i++) {
      const a=i*Math.PI*2/5, xx=x+.073*Math.cos(a),yy=y+.073*Math.sin(a);
      rail([xx,yy,face-side*.056],[xx,yy,face-side*.037],.0105,frame,.0105,6);
    }
    for(const r of [.17,.224]) {
      const bead=mesh(new THREE.TorusGeometry(r,.0025,5,40),r<.2?alloy:tread,[x,y,face-side*(r<.2?.006:.001)]);
      bead.rotation.z=.01;
    }
  }

  buildingWheels = false;

  // Rear counterweight, wheel arch and raised engine cover.
  box([1.04,.23,.60],[-.66,.325,0],dark,.042);
  box([.40,.15,.54],[.55,.35,0],frame,.022);
  const rear:Profile=s=>{
    s.moveTo(-1.185,.31);s.lineTo(-1.17,.70);s.quadraticCurveTo(-1.16,.79,-1.07,.835);
    s.lineTo(-.80,.895);s.lineTo(-.43,.858);s.quadraticCurveTo(-.31,.814,-.26,.74);
    s.lineTo(-.17,.50);s.lineTo(-.22,.345);s.lineTo(-.291,.346);
    s.quadraticCurveTo(-.337,.634,-.625,.648);s.quadraticCurveTo(-.92,.658,-1.00,.376);
    s.lineTo(-1.055,.316);s.closePath();
  };
  profile(rear,0,.84,green,.019);
  profile(s=>{s.moveTo(-1.144,.77);s.lineTo(-1.080,.924);s.quadraticCurveTo(-1.04,.983,-.95,.993);
    s.lineTo(-.72,1.004);s.lineTo(-.645,.958);s.lineTo(-.57,.861);s.lineTo(-.85,.817);s.closePath();},0,.60,green,.019);
  profile(s=>{s.moveTo(-1.212,.265);s.lineTo(-1.210,.427);s.lineTo(-1.144,.480);s.lineTo(-1.04,.470);
    s.lineTo(-1.02,.316);s.lineTo(-1.072,.251);s.closePath();},0,.862,frame,.018);
  // Rear vent surround and hitch below the engine.
  box([.066,.403,.654],[-1.168,.635,0],dark,.031);
  decal(decals.grille,.539,.304,[-1.204,.637,0],-Math.PI/2);
  decal(decals.maker,.262,.096,[-1.099,.901,0],-Math.PI/2);
  rail([-1.177,.621,-.276],[-1.219,.621,-.276],.031,black);
  rail([-1.20,.262,0],[-1.322,.262,0],.034,frame);
  box([.136,.023,.11],[-1.297,.266,0],frame,.008);rail([-1.324,.269,0],[-1.324,.321,0],.013,rodSteel);
  sphere([-1.324,.333,0],[.024,.024,.024],alloy);
  rail([-.985,.854,.338],[-.985,.903,.338],.046,black);
  for(const side of [-1,1]) {
    const angle=side>0?0:Math.PI;
    decal(decals.model,.314,.129,[-.91,.757,side*.442],angle);
    decal(decals.plate,.198,.068,[-.92,.662,side*.442],angle);
    rail([-1.207,.666,side*.285],[-1.214,.666,side*.285],.010,alloy);
  }

  // The articulated joint is visible between the two separate green castings.
  box([.39,.075,.43],[-.086,.391,0],black,.022);
  rail([-.087,.33,0],[-.087,.58,0],.083,alloy);
  for (const side of [-1,1]) {
    rail([-.255,.435,side*.215],[.169,.445,side*.168],.024,frame);
    rail([-.093,.438,side*.198],[.168,.445,side*.168],.014,rodSteel);
  }
  profile(s=>{s.moveTo(-.63,.657);s.lineTo(-.395,.871);s.lineTo(-.06,.90);s.lineTo(.25,.732);s.lineTo(.64,.614);
    s.lineTo(.73,.436);s.lineTo(.733,.328);s.lineTo(.425,.327);s.lineTo(.358,.48);s.lineTo(.094,.58);s.lineTo(-.225,.637);s.closePath();},0,.545,green,.018);
  const fender:Profile=s=>{
    s.moveTo(-.59,.749);s.lineTo(-.395,.958);s.quadraticCurveTo(-.365,.994,-.294,.986);
    s.quadraticCurveTo(.265,.924,.521,.815);s.quadraticCurveTo(.713,.735,.794,.511);
    s.lineTo(.808,.355);s.lineTo(.804,.296);s.lineTo(.761,.298);
    s.quadraticCurveTo(.783,.553,.613,.603);s.quadraticCurveTo(.406,.64,.277,.503);
    s.lineTo(.216,.418);s.lineTo(.134,.443);s.quadraticCurveTo(.117,.562,-.030,.619);s.lineTo(-.54,.722);s.closePath();
  };
  for(const side of [-1,1]) {
    profile(fender,side*.35,.135,green,.017);
    profile(s=>{s.moveTo(-.275,.955);s.quadraticCurveTo(.19,.901,.542,.773);s.lineTo(.568,.753);s.lineTo(.479,.75);
      s.quadraticCurveTo(.165,.84,-.275,.955);s.closePath();},side*.504*.867,.002,black,.001);
    decal(decals.number,.132,.058,[.484,.762,side*.437],side>0?0:Math.PI,side>0?-.26:.26);
    box([.285,.026,.173],[-.085,.519,side*.355],green,.007);
    for(let i=0;i<7;i++) box([.017,.008,.140],[-.204+i*.038,.535,side*.355],dark,.001);
  }
  // Cast nose, removable access hatch and the circular mesh intake visible on the right cheek.
  profile(s=>{s.moveTo(.441,.289);s.lineTo(.771,.285);s.lineTo(.794,.298);s.lineTo(.805,.354);
    s.lineTo(.788,.426);s.quadraticCurveTo(.755,.488,.697,.523);s.lineTo(.574,.586);s.lineTo(.455,.515);s.closePath();},0,.593,green,.015);
  const access=box([.023,.176,.267],[.748,.577,0],toolGreen,.014);access.rotation.z=.155;
  for(const side of [-1,1]) {
    rail([.802,.356,side*.231],[.812,.356,side*.231],.009,alloy,.009,7);
    rail([.733,.622,side*.102],[.752,.621,side*.102],.006,frame,.006,7);
  }
  pin(.251,.765,.437,.004,.090,alloy);
  const ventGeometry=new THREE.CircleGeometry(.082,36);
  mesh(ventGeometry,decals.grille??frame,[.251,.765,.443]);
  for(let lane=-8;lane<=8;lane++) {
    const shift=lane*.009, chord=2*Math.sqrt(.080**2-shift**2);
    box([chord,.0017,.001],[.251,.765+shift,.444],alloy);
    box([.0015,chord,.001],[.251+shift,.765,.445],alloy);
  }
  for(let i=0;i<10;i++) {
    const slat=box([.010,.059,.003],[.178+i*.016,.745-i*.002,-.437],frame,.001);
    slat.rotation.z=-.34;
  }
  // Uprights which take the boom load immediately in front of the operator.
  for(const side of [-1,1]) {
    profile(s=>{s.moveTo(.00,.765);s.lineTo(.136,1.193);s.quadraticCurveTo(.174,1.274,.24,1.260);
      s.lineTo(.30,1.236);s.lineTo(.395,.933);s.lineTo(.604,.756);s.lineTo(.582,.645);s.closePath();},side*.249,.103,green,.014);
    const y=.958; pin(.386,y,side*.310,.021,.048,green);
    pin(.386,y,side*.332,.004,.033,lens);
    pin(.234,1.204,side*.310,.012,.036,alloy);
  }
  // Gauges and switch bank on the sloping console.
  const consolePlate=box([.146,.035,.103],[.024,.969,-.167],frame,.012);consolePlate.rotation.z=.12;
  for(const [x,r] of [[-.014,.018],[.024,.015],[.055,.013]]) {
    rail([x,.986,-.168],[x,.994,-.168],r,alloy,r,16);
    rail([x,.994,-.168],[x,.996,-.168],r*.78,dark,r*.78,16);
    rail([x,.997,-.168],[x-.006,.997,-.173],.0016,amber);
  }
  // Low-backed open driving position and its transverse dashboard.
  box([.45,.061,.463],[-.519,.859,0],black,.029);
  const base=box([.419,.105,.438],[-.503,.916,0],seat,.044);base.rotation.z=-.045;
  const rest=box([.093,.335,.402],[-.693,1.089,0],seat,.038);rest.rotation.z=.15;
  for(const side of [-1,1]) {
    const bolster=box([.100,.300,.066],[-.668,1.075,side*.179],seat,.029);bolster.rotation.z=.16;
    box([.023,.192,.032],[-.57,.996,side*.245],frame,.008);
    box([.225,.047,.053],[-.525,1.107,side*.235],seat,.017);
    for(const offset of [0,.035]) tube([[-.642,1.203,side*(.145-offset)],[-.638,1.13,side*(.11-offset)],[-.630,1.035,side*(.065-offset)]],.006,dark,9);
  }
  box([.38,.035,.46],[-.205,.658,0],dark,.014);
  box([.16,.12,.395],[.028,.935,0],green,.025);
  const shaftA:Point=[-.012,.887,.015],shaftB:Point=[-.120,1.185,.015];
  rail(shaftA,shaftB,.026,black);
  const axis=vec(shaftB).sub(vec(shaftA)).normalize();
  const rim=mesh(new THREE.TorusGeometry(.119,.012,8,36),black,shaftB);
  rim.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),axis);
  for(let i=0;i<3;i++) {
    const a=i*2*Math.PI/3;
    const end=new THREE.Vector3(Math.cos(a)*.111,Math.sin(a)*.111,0).applyQuaternion(rim.quaternion).add(vec(shaftB));
    rail(shaftB,end.toArray() as Point,.007,frame);
  }
  sphere(shaftB,[.030,.019,.030],black);
  box([.245,.044,.093],[-.145,.837,-.236],dark,.014);
  for(const [x,z,h] of [[-.16,-.244,.20],[-.239,-.249,.105],[-.147,.184,.105]]) {
    rail([x,.85,z],[x-.019,.85+h,z],.0064,alloy);
    sphere([x-.019,.85+h,z],[.020,.024,.020],black);
  }
  decal(decals.safety,.149,.054,[.195,1.06,.31]);
  // Open ROPS: rear posts are near vertical; the front two curve back underneath a short dark canopy.
  for(const side of [-1,1]) {
    const z=side*.325;
    tube([[-.759,.824,z],[-.765,1.37,z],[-.76,1.768,z],[-.75,1.92,z],[-.68,1.965,z]],.029,black,20);
    tube([[.171,1.071,z],[.098,1.394,z],[.010,1.691,z],[-.092,1.856,z],[-.245,1.94,z],[-.413,1.959,z]],.029,black,26);
    rail([-.742,1.951,z],[-.232,1.951,z],.019,frame);
  }
  profile(s=>{s.moveTo(-.86,1.953);s.lineTo(-.83,1.988);s.quadraticCurveTo(-.45,2.027,-.193,1.989);
    s.quadraticCurveTo(-.052,1.974,-.008,1.944);s.lineTo(-.04,1.927);s.quadraticCurveTo(-.43,1.982,-.84,1.927);s.closePath();},0,.742,black,.009);
  rail([-.718,1.919,-.321],[-.718,1.919,.321],.017,frame);
  for(const [x,z] of [[-.766,.310],[-.079,-.284]]) {
    rail([x,1.939,z],[x,1.897,z],.012,frame);
    const lightX=x<-.5?-.04:.04;
    rail([x-lightX,1.862,z],[x+lightX,1.862,z],.045,black);
    rail([x+lightX,1.862,z],[x+lightX*1.06,1.862,z],.035,lens);
  }
  // One offset telescopic boom, with a double-acting lift cylinder and exposed chrome piston rod.
  const boomZ=-.105;
  profile(s=>{s.moveTo(.166,1.166);s.quadraticCurveTo(.165,1.240,.241,1.262);s.lineTo(.736,1.548);
    s.lineTo(1.144,1.767);s.lineTo(1.267,1.777);s.lineTo(1.343,1.682);
    s.lineTo(1.290,1.595);s.lineTo(1.02,1.529);s.lineTo(.532,1.294);s.lineTo(.254,1.139);
    s.quadraticCurveTo(.192,1.115,.166,1.166);s.closePath();},boomZ,.187,green,.013);
  const ram=(a:Point,collar:Point,b:Point,outer:number,inner:number,m:THREE.Material)=>{
    rail(a,collar,outer,m);rail(collar,b,inner,rodSteel);
    const at=vec(collar).lerp(vec(a),.065).toArray() as Point; rail(at,collar,outer+.006,frame);
  };
  ram([.156,.973,.017],[.743,1.337,.017],[1.107,1.542,.017],.040,.023,green);
  pin(.157,.971,.015,.064,.034);pin(1.119,1.553,.013,.068,.031);
  ram([.831,1.546,-.102],[1.166,1.718,-.104],[1.514,1.764,-.104],.029,.015,frame);
  const head:Profile=s=>{
    s.moveTo(1.12,1.627);s.lineTo(1.167,1.817);s.lineTo(1.215,1.839);s.lineTo(1.269,1.814);
    s.lineTo(1.407,1.823);s.lineTo(1.492,1.789);s.lineTo(1.533,1.699);s.lineTo(1.501,1.658);
    s.lineTo(1.306,1.683);s.lineTo(1.247,1.60);s.closePath();
  };
  for(const z of [boomZ-.119,boomZ+.119]) {
    profile(head,z,.032,toolGreen,.006);
    pin(1.225,1.779,z,.025,.025);pin(1.303,1.665,z,.027,.024);
    decal(decals.safety,.108,.041,[1.371,1.753,z+.023]);
  }
  // Two rigid steel feed pipes and looped rubber hoses slip along the boom when it telescopes.
  for(const [i,offset] of [0,.035,.070].entries()) {
    const z=boomZ+.101+offset*.54, y=i*.019;
    tube([[.125,1.194+y,z],[.282,1.181+y,z+.08],[.453,1.307+y,z+.125],
      [.549,1.386+y,z+.12],[.81,1.49+y,z+.075],[.939,1.515+y,z+.057],[1.042,1.568+y,z+.028]],.015,dark,24);
    tube([[1.040,1.567+y,z+.028],[1.124,1.626+y,z+.013],[1.142,1.668+y,z+.013],[1.186,1.69+y,z+.011],
      [1.293,1.739+y,z+.011]],.008,rodSteel,15);
    rail([1.006,1.548+y,z+.036],[1.049,1.573+y,z+.027],.018,alloy,.018,8);
  }
  tube([[1.166,1.764,-.196],[1.223,1.926,-.199],[1.35,1.945,-.178],
    [1.513,1.934,-.121],[1.641,1.902,-.074],[1.683,1.788,-.055]],.018,dark,23);
  // Quick-attach frame and through-pins on which the two jaws pivot.
  const cheek:Profile=s=>{
    s.moveTo(1.424,1.655);s.lineTo(1.416,1.793);s.lineTo(1.506,1.858);s.lineTo(1.674,1.804);
    s.lineTo(1.729,1.727);s.lineTo(1.692,1.632);s.lineTo(1.556,1.612);s.closePath();
  };
  for(const z of [-.338,.338]) profile(cheek,z,.037,frame,.005);
  pin(1.536,1.768,0,.399,.054,frame);pin(1.654,1.664,0,.425,.042,black);
  for(const side of [-1,1]) {
    pin(1.526,1.780,side*.369,.012,.034,alloy);pin(1.654,1.663,side*.418,.007,.029,alloy);
  }
  // Slender crescent-shaped tines point back towards each other, leaving an actual opening.
  const fixedTine:Profile=s=>{
    s.moveTo(1.548,1.752);s.quadraticCurveTo(1.558,1.714,1.606,1.676);
    s.quadraticCurveTo(1.741,1.559,1.725,1.478);s.quadraticCurveTo(1.722,1.371,1.634,1.242);
    s.quadraticCurveTo(1.597,1.180,1.568,1.135);s.quadraticCurveTo(1.683,1.178,1.766,1.291);
    s.quadraticCurveTo(1.892,1.465,1.878,1.550);s.quadraticCurveTo(1.869,1.604,1.802,1.649);
    s.lineTo(1.662,1.792);s.lineTo(1.600,1.807);s.closePath();
  };
  for(const z of [-.337,-.169,0,.169,.337]) profile(fixedTine,z,.022,black,.004);
  pin(1.703,1.247,0,.350,.017,frame);
  const movingTine:Profile=s=>{
    s.moveTo(1.624,1.722);s.quadraticCurveTo(1.625,1.789,1.692,1.788);
    s.lineTo(1.935,1.673);s.quadraticCurveTo(2.115,1.587,2.152,1.507);
    s.quadraticCurveTo(2.163,1.453,2.130,1.383);s.quadraticCurveTo(2.060,1.225,1.946,1.138);
    s.quadraticCurveTo(2.005,1.241,2.051,1.381);s.quadraticCurveTo(2.076,1.466,2.017,1.493);
    s.lineTo(1.754,1.623);s.lineTo(1.638,1.666);s.closePath();
  };
  for(const side of [-1,1]) {
    profile(movingTine,side*.399,.027,toolGreen,.005);
    pin(1.668,1.733,side*.415,.009,.025,alloy);
    decal(decals.maker,.185,.059,[1.889,1.661,side*.419],side>0?0:Math.PI,side>0?-.45:.45);
  }
  // Pierced sheet rolls across the outer jaw. Open quadrilateral holes show the darker tines behind it.
  for(const z of [-.136,.136]) profile(s=>{
    s.moveTo(2.045,1.530);s.lineTo(2.137,1.495);s.quadraticCurveTo(2.133,1.428,2.087,1.352);
    s.lineTo(1.997,1.218);s.quadraticCurveTo(2.044,1.348,2.058,1.429);s.closePath();
  },z,.018,toolGreen,.003);
  const gate=new THREE.Shape();
  gate.moveTo(-.398,0);gate.lineTo(.398,0);gate.lineTo(.398,.305);gate.lineTo(-.398,.305);gate.closePath();
  for (const sign of [-1,1]) for(let col=0;col<4;col++) for(let row=0;row<3;row++) {
    const u=sign*(.077+col*.082), h=.047, w=.052, dy=.047+row*.079;
    const path=new THREE.Path();path.moveTo(u-w/2,dy-h/2);path.lineTo(u-w/2,dy+h/2);
    path.lineTo(u+w/2,dy+h/2);path.lineTo(u+w/2,dy-h/2);path.closePath();gate.holes.push(path);
  }
  const sheet = new THREE.ExtrudeGeometry(gate,{depth:.010,bevelEnabled:false,steps:1});
  // Local u spans the width, v runs down the rolled nose, thickness t points outwards.
  const sheetPos=sheet.getAttribute('position');
  for(let i=0;i<sheetPos.count;i++) {
    const u=sheetPos.getX(i),v=sheetPos.getY(i),t=sheetPos.getZ(i);
    const a=v/.305*Math.PI*.47;
    sheetPos.setXYZ(i,1.941+.188*Math.sin(a)+t*Math.sin(a),1.65-.202*(1-Math.cos(a))+t*Math.cos(a),u);
  }
  sheet.computeVertexNormals();mesh(sheet,toolGreen);
  ram([1.581,1.808,0],[1.869,1.726,0],[2.082,1.523,0],.031,.015,alloy);
  pin(1.590,1.813,0,.046,.018);pin(2.081,1.524,0,.043,.017);

  return finishModel(parts);
}

const smooth = THREE.MathUtils.smoothstep;
const mix = THREE.MathUtils.lerp;

/** Fit the hand-built surface to the measured wheel centres, roof, grapple and hitch.
 * Symmetric points are stored once. Controls on the boom fade into its fixed base.
 * Wheels translate rigidly in the longitudinal direction to keep them round. */
function fitToPhotoSurvey(x:number,y:number,z:number,wheel:boolean,out:THREE.Vector3) {
  const data=avantSurvey, side=z<0?-1:1;
  const axleFraction=(x+.66)/1.26;
  const axleX=mix(data.rearHub[0],data.frontHub[0],axleFraction);
  const yScale=data.frontHub[1]/.294, zScale=1.05/1.004;
  if(wheel) {
    const front=x>0, measured=front?data.frontHub:data.rearHub, originalX=front?.6:-.66;
    const radius=Math.hypot(x-originalX,y-.294);
    // The photographed hub is recessed in its dished steel rim.
    const hubWeight=(1-smooth(radius,.041,.169))*smooth(Math.abs(z)-.393,.02,.063);
    out.set(measured[0]+(x-originalX)*yScale,measured[1]+(y-.294)*yScale,
      z*zScale+side*hubWeight*(measured[2]-.491*zScale));
    return out;
  }
  let px=axleX,py=y*yScale,pz=z*zScale;
  if(x<-.66) {
    const a=(-.66-x)/(.664);
    px=mix(data.rearHub[0],data.hitchBall[0],a);
    py+=smooth(a,0,1)*(1-smooth(y,.35,.85))*(data.hitchBall[1]-.333*yScale);
  }
  if(x<.22 && y>1.03) {
    const fraction=THREE.MathUtils.clamp((x+.851)/.835,0,1);
    const roofWeight=smooth(y,1.03,1.91);
    const roofY=mix(data.roofRear[1],data.roofFront[1],fraction);
    const roofWidth=mix(data.roofRear[2],data.roofFront[2],fraction);
    px=mix(px,mix(data.roofRear[0],data.roofFront[0],(x+.851)/.835),roofWeight);
    py=mix(py,roofY+(y-mix(1.953,1.944,fraction))*yScale,roofWeight);
    pz=mix(pz,z*roofWidth/.375,roofWeight);
  }
  if(x>.22 && y>.89) {
    const weight=smooth(x,.22,1.54)*smooth(y,.89,1.13);
    const t=(x-1.946)/.206,h=(y-1.138)/.369;
    px=mix(px,mix(data.grappleTip[0],data.grappleShoulder[0],t),weight);
    py=mix(py,mix(data.grappleTip[1],data.grappleShoulder[1],h),weight);
    pz=mix(pz,z*mix(data.grappleTip[2],data.grappleShoulder[2],THREE.MathUtils.clamp(h,0,1))/.399,weight);
  }
  return out.set(px,py,pz);
}

function fitGeometry(geometry:THREE.BufferGeometry, wheel:boolean) {
  const positions=geometry.getAttribute('position'),normals=geometry.getAttribute('normal');
  const p=new THREE.Vector3(),q=new THREE.Vector3(),r=new THREE.Vector3(),s=new THREE.Vector3(),n=new THREE.Vector3();
  const jacobian=new THREE.Matrix3(),step=.0001;
  for(let i=0;i<positions.count;i++) {
    const x=positions.getX(i),y=positions.getY(i),z=positions.getZ(i);
    fitToPhotoSurvey(x,y,z,wheel,p);
    fitToPhotoSurvey(x+step,y,z,wheel,q).sub(p).divideScalar(step);
    fitToPhotoSurvey(x,y+step,z,wheel,r).sub(p).divideScalar(step);
    fitToPhotoSurvey(x,y,z+step,wheel,s).sub(p).divideScalar(step);
    jacobian.set(q.x,r.x,s.x,q.y,r.y,s.y,q.z,r.z,s.z).invert().transpose();
    n.fromBufferAttribute(normals,i).applyNormalMatrix(jacobian);
    normals.setXYZ(i,n.x,n.y,n.z);positions.setXYZ(i,p.x,p.y,p.z);
  }
}

/** Merge static components by finish. A single wheel has almost two hundred individual tread blocks. */
function finishModel(parts:THREE.Group) {
  parts.updateMatrixWorld(true);
  const groups=new Map<THREE.Material,THREE.BufferGeometry[]>(), originals=new Set<THREE.BufferGeometry>();
  for(const part of parts.children) {
    if (!(part instanceof THREE.Mesh)) continue;
    const source=part.geometry as THREE.BufferGeometry;
    originals.add(source);
    const fitted=source.clone();fitted.applyMatrix4(part.matrixWorld);
    fitGeometry(fitted,part.userData.wheel);
    const geo=fitted.index?fitted.toNonIndexed():fitted;
    if(geo!==fitted) fitted.dispose();
    const material=part.material as THREE.Material;
    const list=groups.get(material)??[];list.push(geo);groups.set(material,list);
  }
  const result=new THREE.Group();result.name='AVANT 423';result.userData.productId='avant-423';
  for(const [material,geos] of groups) {
    const combined=mergeGeometries(geos);
    if(combined) {const part=new THREE.Mesh(combined,material);part.castShadow=part.receiveShadow=true;result.add(part);}
    for(const geo of geos) geo.dispose();
  }
  for(const original of originals) original.dispose();
  const bounds=new THREE.Box3().setFromObject(result), center=bounds.getCenter(new THREE.Vector3());
  for(const child of result.children) child.position.set(-center.x,-bounds.min.y,-center.z);
  return result;
}
