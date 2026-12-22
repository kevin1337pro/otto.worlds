import * as THREE from 'three';
import { painted } from './product-geometry';

/** Shelf-edge ticket, oriented so the printed face looks toward its aisle. */
export function shopLabel(parent:THREE.Group, name:string, section:string, x:number,y:number,z:number,
    width:number,yaw=0,productId?:string,dark=false) {
  const height=width*.27;
  const map=painted(640,172,c=>{
    c.fillStyle=dark?'#263c37':'#efe8d9';c.fillRect(0,0,640,172);
    c.fillStyle=dark?'#dca473':'#884726';c.fillRect(0,0,12,172);
    c.fillStyle=dark?'#ebd4ab':'#705438';c.font='bold 30px Arial';c.fillText(section.toLocaleUpperCase('de'),29,50,584);
    c.fillStyle=dark?'#fff5e0':'#28342b';c.font='bold 64px Arial';c.fillText(name,26,130,586);
  });
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(width,height),new THREE.MeshBasicMaterial({map}));
  sign.position.set(x,y,z);sign.rotation.y=yaw;
  if(productId)sign.userData.productId=productId;
  parent.add(sign);
  return sign;
}
