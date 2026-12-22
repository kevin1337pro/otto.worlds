import * as T from 'three';
import { painted } from './product-geometry';

/** Trace the actual die-cut letters. Separate the spill on the wall from the
 * illuminated acrylic edge, so both remain attached when viewed obliquely. */
export function ottoNeon(shapes:T.Shape[],center:T.Vector3,w:number,h:number,scale:number){
  const padding=w*.122,width=w+padding*2,height=h+padding*2;
  const pixels=1536,rows=Math.round(pixels*height/width);
  function paint(edge:boolean){
    return painted(pixels,rows,c=>{
      const ratio=pixels*scale/width;
      c.translate(pixels/2-center.x*ratio,rows/2-center.y*ratio);
      c.scale(ratio,ratio);
      c.lineJoin='round';
      c.beginPath();
      for(const shape of shapes)for(const curve of [shape,...shape.holes]){
        curve.getPoints(24).forEach(({x,y},i)=>{if(i)c.lineTo(x,y);else c.moveTo(x,y);});
        c.closePath();
      }
      if(edge){
        c.strokeStyle='#ff777a';c.lineWidth=7/ratio;
        c.shadowBlur=12;c.shadowColor='#ff143c';c.stroke();
        c.strokeStyle='#ffb99b';c.lineWidth=2.15/ratio;c.stroke();
      }else{
        c.fillStyle='#ff1229';
        for(const [blur,color] of [[137,'#ff0a21'],[77,'#ff0a20'],[36,'#ff1937'],[15,'#ff3e42']] as const){
          c.shadowBlur=blur;c.shadowColor=color;c.fill('evenodd');
        }
      }
    });
  }
  function layer(edge:boolean){
    const material=new T.MeshBasicMaterial({map:paint(edge),transparent:true,
      blending:T.AdditiveBlending,depthWrite:false,toneMapped:false});
    const mesh=new T.Mesh(new T.PlaneGeometry(width,height),material);
    mesh.name=edge?'OTTO · Leuchtkante':'OTTO · Roter Wandschein';
    mesh.raycast=()=>{};
    return mesh;
  }
  const glow=layer(false),rim=layer(true);
  const face=new T.MeshBasicMaterial({color:new T.Color(2.94,.008,.040),toneMapped:false});
  const sides=new T.MeshStandardMaterial({color:'#821027',roughness:.29,metalness:.21,emissive:'#ff0024',emissiveIntensity:.31});
  function setLight(dim:boolean){
    glow.material.color.setScalar(dim?2.45:1.55);
    rim.material.color.setScalar(dim?1.52:1.17);
    face.color.setRGB(dim?2.95:3.37,.008,.039);
  }
  setLight(true);
  return {glow,rim,face,sides,setLight};
}
