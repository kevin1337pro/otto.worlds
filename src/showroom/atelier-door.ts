import * as THREE from 'three';
import { doorHalfWidth as half, doorHeight as height, dealerGate, thresholdZ } from './atelier-walk';

export function buildAtelierDoor(dealer = false) {
  const group = new THREE.Group();
  group.name = dealer ? 'Autohaus-Schiebetür' : 'Verbindungstür';
  if (dealer) {
    group.position.set(dealerGate.x, 0, dealerGate.z);
    group.rotation.y = Math.PI / 2;
  } else group.position.z = thresholdZ;
  const green = new THREE.MeshStandardMaterial({color:'#294a3e',roughness:.8});
  const steel = new THREE.MeshStandardMaterial({color:'#454742',metalness:.55,roughness:.34});
  const facing = new THREE.MeshStandardMaterial({color:'#d4d4c9',roughness:.83});
  const glass = new THREE.MeshStandardMaterial({color:'#b9ddd5',transparent:true,opacity:.12,roughness:.1,depthWrite:false});
  const trim = new THREE.MeshStandardMaterial({color:'#c2a47c',metalness:.48,roughness:.38});
  const line = new THREE.MeshBasicMaterial({color:'#fff4d6'});
  const cube = new THREE.BoxGeometry();
  function box(parent:THREE.Object3D,w:number,h:number,d:number,x:number,y:number,z:number,mat:THREE.Material) {
    const obj=new THREE.Mesh(cube,mat);obj.scale.set(w,h,d);obj.position.set(x,y,z);parent.add(obj);return obj;
  }
  for(const side of [-1,1]) {
    const w=5-half,x=side*(half+w/2);
    if (!dealer) {
      box(group,w,4.12,.085,x,2.06,-.05,green);
      box(group,w,4.12,.07,x,2.06,.045,facing);
      box(group,w,.09,.025,x,.045,-.107,trim);
    }
    // The jamb stands proud of both wall skins. The head rail alone owns
    // the horizontal joint, so the two faces cannot compete in the depth buffer.
    box(group,.076,height-.049,.25,side*(half+.038),(height-.049)/2,0,steel);
  }
  if (!dealer) box(group,half*2,4.12-height,.14,0,(height+4.12)/2,0,green);
  box(group,half*2+.18,.12,.27,0,height+.02,0,steel);
  box(group,half*2-.006,.018,.29,0,.009,0,trim);
  function destination(text:string,marketSide:boolean) {
    const canvas=document.createElement('canvas');canvas.width=960;canvas.height=180;
    const c=canvas.getContext('2d')!;
    const entrance=dealer && marketSide;
    c.fillStyle=entrance?'#ffcb50':marketSide?'#343737':'#244636';c.fillRect(0,0,960,180);
    c.fillStyle=marketSide?'#c84743':'#c6aa7a';c.fillRect(0,155,960,9);
    c.fillStyle=entrance?'#202725':'#fff9e7';c.textAlign='center';c.textBaseline='middle';c.font='600 76px Arial';c.fillText(text,480,83);
    const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
    const sign=new THREE.Mesh(new THREE.PlaneGeometry(entrance?2.65:2.07,entrance?.5:.39),new THREE.MeshBasicMaterial({map:texture}));
    sign.rotation.y=marketSide?0:Math.PI;sign.position.set(0,entrance?2.90:2.95,marketSide?.152:-.152);group.add(sign);
  }
  destination('OTTO TECHNIK',false);
  destination(dealer ? 'AUTOHAUS' : 'OTTO KAFFEEBAR',true);
  if (dealer) {
    const amber=new THREE.MeshBasicMaterial({color:'#ffcb50',toneMapped:false});
    for (const side of [-1,1]) box(group,.055,height-.055,.02,side*(half+.038),(height-.055)/2,.136,amber);
    box(group,2*half+.12,.055,.028,0,height+.025,.14,amber);
    box(group,.19,.046,.08,0,height+.035,.14,steel);
    box(group,.05,.011,.008,0,height+.035,.184,line);
  }
  const leaves=[-1,1].map(side=>{
    const leaf=new THREE.Group();group.add(leaf);
    box(leaf,half-.072,height-.18,.018,0,height/2,0,glass);
    for(const x of [-(half-.046)/2,(half-.046)/2]) box(leaf,.038,height-.187,.044,x,height/2-.012,0,steel);
    for(const y of [.058,height-.084]) box(leaf,half-.008,.079,.053,0,y,0,steel);
    box(leaf,half-.083,.014,.035,0,1.15,0,line);
    leaf.position.x=side*half/2;
    return {side,leaf};
  });
  return {group,setOpening(fraction:number) {
    for (const {side,leaf} of leaves) leaf.position.x=side*(half/2+fraction*(half+.025));
  }};
}
