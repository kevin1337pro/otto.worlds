import * as THREE from 'three';
import { bakeParts, curve, finish, mesh, oval, painted, rod, round, softBox, v } from './product-geometry';

function lathe(g: THREE.Group, profile: number[][], material: THREE.Material, x=0, z=0, sides=48) {
  return mesh(g,new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r,y)),sides),material,x,0,z);
}

/** A printed decal. Keeping the type on the model also preserves it in the gallery image. */
function print(g:THREE.Group, text:string, color:string, w:number,h:number,x:number,y:number,z:number,background?:string) {
  const map=painted(512,128,c=>{
    if(background){c.fillStyle=background;c.fillRect(0,0,512,128);}
    c.font='bold 88px Arial';c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';
    c.fillText(text,256,68,494);
  });
  return mesh(g,new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false}),x,y,z);
}

function aeroPress(g:THREE.Group) {
  const rubber=finish('#292a28',.76), smoky=finish('#685d50',.23,.12), grey=finish('#454441',.36);
  const gold='#f5b960';
  round(g,.032,.030,.018,rubber,0,.009,0,48);
  for(let i=0;i<32;i++){
    const a=2*Math.PI*i/32;
    const rib=softBox(g,.0022,.012,.002,.00065,grey,Math.sin(a)*.0315,.010,Math.cos(a)*.0315);rib.rotation.y=a;
  }
  round(g,.048,.048,.006,smoky,0,.023,0,6).rotation.y=Math.PI/6;
  lathe(g,[[.030,.023],[.032,.026],[.032,.131],[.033,.136],[.037,.137],[.037,.143],[.029,.144],[.028,.138]],smoky);
  lathe(g,[[.026,.129],[.027,.13],[.027,.182],[.030,.184]],grey);
  round(g,.042,.041,.006,grey,0,.186,0,6).rotation.y=Math.PI/6;
  round(g,.031,.031,.0027,rubber,0,.189,0);
  for(let i=1;i<=4;i++) print(g,String(i),gold,.011,.011,-.009,.036+i*.019,.0322);
  const logo=print(g,'AeroPress',gold,.073,.011,.009,.085,.0312);logo.rotation.z=Math.PI/2;
}

function dripper(g:THREE.Group) {
  const glaze=finish('#eee9df',.19,.04);
  const ring=finish('#e0dcd2',.21);
  const rim=.058;
  lathe(g,[[.014,.003],[.050,.003],[.053,.004],[.054,.006],[.052,.008],[.026,.009],
    [.025,.015],[.026,.019],[.056,.087],[rim,.091],[rim,.094],[.056,.095],
    [.053,.089],[.021,.020],[.014,.012],[.014,.003]],glaze);
  for(let i=0;i<32;i++){
    const path=[];
    for(let j=0;j<=10;j++){
      const t=j/10, a=2*Math.PI*i/32+.74*t,r=.023+.031*t;
      path.push(v(Math.cos(a)*r,.020+.071*t,Math.sin(a)*r));
    }
    curve(g,path,.0013,ring);
  }
  curve(g,[v(.052,.085,0),v(.071,.087,0),v(.084,.078,0),v(.082,.063,0),v(.060,.028,0),v(.035,.024,0)],.0052,glaze);
}

function grinder(g:THREE.Group) {
  const shell=finish('#292929',.45), rubber=finish('#171817',.74),brushed=finish('#94948d',.29,.49);
  const smoke=finish('#6b6861',.23,.1),glass=new THREE.MeshPhysicalMaterial({color:'#b8b8b1',transparent:true,opacity:.32,roughness:.16,side:THREE.DoubleSide,depthWrite:false});
  softBox(g,.127,.019,.170,.008,rubber,0,.010,0);
  softBox(g,.124,.147,.089,.009,shell,0,.085,-.034);
  softBox(g,.125,.095,.135,.014,shell,0,.185,-.01);
  softBox(g,.109,.106,.066,.015,smoke,0,.077,.037);
  softBox(g,.101,.008,.057,.0035,rubber,0,.133,.036);
  lathe(g,[[.044,.221],[.054,.225],[.055,.239],[.041,.242],[.041,.253]],shell,0,-.013);
  lathe(g,[[.030,.249],[.035,.250],[.063,.291],[.068,.346],[.066,.349],[.064,.345],[.059,.294],[.028,.253]],glass,0,-.013);
  const beans=finish('#543725',.44);
  for(let i=0;i<30;i++){
    const a=i*2.39996,r=.045*Math.sqrt((i+.5)/30);
    const bean=oval(g,r*Math.cos(a),.294-r*.29+(i%2)*.002,-.013+r*Math.sin(a),.006,.003,.004,beans);bean.rotation.y=a;
  }
  lathe(g,[[0,.346],[.068,.346],[.071,.348],[.071,.352],[.068,.354],[.016,.356],[0,.356]],rubber,0,-.013);
  const dial=round(g,.020,.020,.01,brushed,.061,.17,.002);dial.rotation.z=Math.PI/2;
  print(g,'BARATZA','#d8d5ca',.052,.009,0,.203,.059);
  print(g,'ENCORE ESP','#dfddd6',.054,.009,0,.182,.059);
  round(g,.008,.008,.003,rubber,.038,.15,.058).rotation.x=Math.PI/2;
}

function webcam(g:THREE.Group) {
  const shell=finish('#33363c',.48),black=finish('#18191d',.46),soft=finish('#595d63',.63);
  const lens=finish('#334766',.12,.47);
  softBox(g,.070,.006,.052,.0028,black,0,.004,-.003);
  const hinge=round(g,.007,.007,.058,soft,0,.014,-.01);hinge.rotation.z=Math.PI/2;
  softBox(g,.042,.024,.021,.005,black,0,.023,-.010);
  softBox(g,.090,.037,.031,.013,shell,0,.048,0);
  softBox(g,.084,.031,.0024,.0011,soft,0,.048,.0156);
  for(let i=0;i<9;i++)for(let j=0;j<3;j++)
    round(g,.00072,.00072,.0018,black,.012+i*.0024,.045+j*.0027,.017).rotation.x=Math.PI/2;
  for(const [r,z,mat] of [[.013,.018,black],[.0085,.0195,soft],[.007,.021,lens]] as const)
    round(g,r,r,.002,mat,-.016,.049,z,40).rotation.x=Math.PI/2;
  oval(g,-.017,.051,.0222,.0023,.0012,.0006,finish('#81aacc',.15));
  print(g,'logi','#e0e0dd',.012,.0038,.024,.058,.017);
  softBox(g,.021,.002,.006,.0007,black,-.015,.067,-.0002);
}

function drive(g:THREE.Group) {
  const rubber=finish('#31363a',.78),edge=finish('#292d31',.81),casework=finish('#32383d',.45),silver=finish('#aaa9a1',.31,.63);
  // Upright merchandising position leaves the ribbed face and port visible.
  softBox(g,.088,.058,.016,.0065,rubber,0,.030,0);
  for(const side of [-1,1]){
    for(let i=0;i<9;i++) {
      const rail=softBox(g,.005,.053,.0021,.001,edge,-.036+i*.009,.030,side*.008);
      rail.rotation.z=.045;
    }
  }
  softBox(g,.080,.003,.012,.0012,casework,0,.059,0);
  softBox(g,.012,.0012,.005,.00055,silver,-.023,.0607,0);
  softBox(g,.009,.0008,.003,.00035,casework,-.023,.0613,0);
  const mark=print(g,'SAMSUNG','#e6e8e3',.031,.006,.003,.029,.0094);
  mark.rotation.z=Math.PI/2;
}

function keypad(g:THREE.Group) {
  const shell=finish('#23252a',.51),inner=finish('#14161a',.38),side=finish('#33373c',.65);
  softBox(g,.084,.008,.059,.0038,side,0,.004,0);
  const face=new THREE.Group();face.position.set(0,.026,-.002);face.rotation.x=-.89;g.add(face);
  softBox(face,.084,.061,.012,.005,shell,0,0,0);
  const colors=['#2871ce','#429475','#c5554d','#965fc4','#1d909f','#c88733'];
  const glyphs=['▶','●','◀','♫','■','☼'];
  for(let i=0;i<6;i++) {
    const x=(i%3-1)*.021,y=(i<3?.0105:-.009);
    softBox(face,.018,.017,.007,.003,inner,x,y,.007);
    const display=print(face,glyphs[i],'#fff5ed',.0145,.012,x,y,.011,colors[i]);
    display.material.toneMapped=false;
  }
  print(face,'STREAM DECK','#aab0b3',.034,.003,0,.024,.0065);
  for(const x of [-.032,.032]) {
    const support=softBox(g,.006,.025,.042,.0025,side,x,.015,-.004);support.rotation.x=-.28;
  }
}

function vacuum(g:THREE.Group) {
  const black=finish('#242527',.60),trim=finish('#4d4d47',.52),yellow=finish('#f0bb13',.42);
  for(const x of [-.13,.13])for(const z of [-.105,.105]){
    round(g,.022,.022,.037,trim,x,.050,z,16);
    const wheel=round(g,.029,.029,.028,black,x,.030,z);wheel.rotation.z=Math.PI/2;
  }
  lathe(g,[[0,.056],[.155,.056],[.162,.070],[.162,.086],[.149,.093]],black);
  lathe(g,[[.141,.088],[.145,.097],[.158,.23],[.153,.266],[.143,.279]],yellow);
  lathe(g,[[.142,.263],[.159,.27],[.163,.28],[.163,.296],[.153,.305],[.148,.316],[.130,.341],[.102,.365],[.045,.379],[0,.380]],black);
  for(const s of [-1,1]) {
    softBox(g,.018,.081,.037,.007,trim,s*.151,.257,0);
    softBox(g,.020,.042,.044,.006,yellow,s*.156,.263,0);
  }
  curve(g,[v(-.073,.360,0),v(-.066,.410,0),v(-.039,.425,0),v(.045,.425,0),v(.070,.408,0),v(.073,.36,0)],.012,black);
  const inlet=round(g,.039,.037,.036,trim,0,.213,.148);inlet.rotation.x=Math.PI/2;
  round(g,.028,.028,.04,black,0,.214,.160).rotation.x=Math.PI/2;
  const path=[v(0,.214,.178),v(.015,.185,.210),v(.073,.071,.241),v(.190,.037,.207),v(.207,.072,.126),v(.200,.206,.037)];
  curve(g,path,.0165,black);
  const hose=new THREE.CatmullRomCurve3(path), axis=v(0,1,0);
  for(let i=0;i<29;i++){
    const t=i/29,p=hose.getPointAt(t),loop=round(g,.0182,.0182,.0038,trim,p.x,p.y,p.z,16);
    loop.quaternion.setFromUnitVectors(axis,hose.getTangentAt(t).normalize());
  }
  rod(g,v(.200,.205,.037),v(.205,.410,-.038),.0145,black);
  print(g,'KÄRCHER','#16191b',.085,.020,0,.157,.157);
  print(g,'WD 3','#292a26',.048,.013,0,.130,.153);
}

function wheelCleaner(g:THREE.Group) {
  const bottle=finish('#c1d83b',.33),green=finish('#a4bd30',.34),red=finish('#bd2133',.40),black=finish('#28292a',.60);
  const body=lathe(g,[[0,.002],[.051,.002],[.058,.01],[.059,.029],[.057,.115],[.054,.146],[.040,.164],[.022,.181],[.017,.197],[0,.197]],bottle);
  body.scale.z=.59;
  lathe(g,[[.018,.189],[.020,.191],[.020,.205],[.017,.208]],black);
  softBox(g,.057,.017,.027,.005,red,-.005,.217,0);
  softBox(g,.030,.013,.024,.004,black,.016,.214,0);
  softBox(g,.014,.017,.024,.004,red,-.037,.213,0);
  curve(g,[v(-.017,.211,0),v(-.021,.198,0),v(-.027,.187,0),v(-.035,.183,0)],.0037,black);
  const map=painted(384,480,c=>{
    c.fillStyle='#24282a';c.fillRect(0,0,384,480);c.fillStyle='#b61e31';c.fillRect(0,0,384,112);
    c.textAlign='center';c.fillStyle='#fff9eb';c.font='italic bold 75px Arial';c.fillText('SONAX',192,82,350);
    c.fillStyle='#b9da48';c.font='bold 36px Arial';c.fillText('XTREME',192,176);
    c.fillStyle='#edeef0';c.font='bold 38px Arial';c.fillText('FelgenReiniger',192,246,360);
    c.strokeStyle='#a2aab0';c.lineWidth=7;c.beginPath();c.arc(194,350,64,0,Math.PI*2);c.stroke();
    for(let i=0;i<7;i++){const a=i*2*Math.PI/7;c.beginPath();c.moveTo(194,350);c.lineTo(194+55*Math.cos(a),350+55*Math.sin(a));c.stroke();}
  });
  const label=new THREE.MeshStandardMaterial({map,roughness:.52});
  const wrap=mesh(g,new THREE.CylinderGeometry(.0575,.058,.116,40,1,true,-.94,1.88),label,0,.090,0);
  wrap.scale.z=.61;
  // The cut-out on the back of the narrow neck is visible above the large label.
  oval(g,.032,.163,0,.015,.017,.020,green);
}

const builders={'aeropress':aeroPress,'v60-dripper':dripper,'encore-esp':grinder,'brio-100':webcam,
  't7-shield':drive,'stream-deck-mini':keypad,'wd3':vacuum,'felgenreiniger':wheelCleaner};
export type AccessoryId = keyof typeof builders;
export function isAccessory(id:string): id is AccessoryId {return Object.hasOwn(builders,id);}
export function buildAccessory(id:AccessoryId):THREE.Group {
  const g=new THREE.Group();
  g.name=id;g.userData.productId=id;builders[id](g);bakeParts(g);
  return g;
}
