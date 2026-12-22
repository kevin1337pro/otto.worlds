import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { painted } from './product-geometry';
import { sequence } from './loft-surfaces';

const tau=Math.PI*2;
const palette=[['#a23235','#7c252d','#b14140','#e1b5a2','#f0d7b6'],['#483c36','#80694f','#a99279','#d7c4a4','#dcd5c3'],['#334239','#566555','#8a8565','#c1ad8c','#e7cdb5']];

/** A short jacket, a wool overcoat and a full skirt hang differently from the same rail. */
function garment(style:number) {
  const vertices:number[]=[], indices:number[]=[], colors:number[]=[];
  function vertex(x:number,y:number,z:number,shade:number){
    vertices.push(x,y,z);colors.push(shade,shade,shade);return vertices.length/3-1;
  }
  function rings(rows:number,sides:number,point:(row:number,angle:number)=>[number,number,number,number]){
    const first=vertices.length/3;
    for(let i=0;i<rows;i++)for(let j=0;j<sides;j++)vertex(...point(i,j*tau/sides));
    for(let i=0;i<rows-1;i++)for(let j=0;j<sides;j++){
      const a=first+i*sides+j,b=first+i*sides+(j+1)%sides;
      indices.push(a,a+sides,b,b,a+sides,b+sides);
    }
  }
  const lengths=[.74,1.11,1.20],length=lengths[style];
  const widths=style===2?[.055,.142,.156,.174,.131,.171,.229,.278]:[.052,.171,.206,.188,.181,.188,.202,.201];
  const heights=[0,.043,.115,.215,.39,.61,.84,1];
  rings(heights.length,20,(row,a)=>{
    const t=heights[row], s=Math.sin(a), c=Math.cos(a), wave=Math.sin(6*a+.26*Math.sin(2*t))*Math.min(1,t*3);
    const width=widths[row]*(1+.045*Math.sin(8*a)*t);
    return [s*width+t*.012,-t*length+.012*Math.sin(5*a+.8)*t*t,c*(.039+.033*Math.sin(Math.PI*t)+t*.036)+wave*.015*t,1-.10*(1-c*c)-.12*t+.06*wave];
  });
  if(style!==2)for(const side of [-1,1]){
    rings(5,9,(r,a)=>{
      const t=r/4,radius=.059-.023*t, bend=Math.sin(t*Math.PI)*.035;
      return [side*(.164+.126*t+bend)+radius*Math.sin(a),-.068-t*(style===1?.585:.475),.007+t*.048+Math.cos(a)*radius,.93-.11*t+.05*Math.cos(a*3)];
    });
  }
  if(style===1||style===0)for(const side of [-1,1]){
    const root=vertex(side*.039,0,.048,1.15),outer=vertex(side*.106,-.065,.070,1.14),corner=vertex(side*.080,-.099,.080,1.06);
    const tip=vertex(side*.123,-.115,.072,1.00),bottom=vertex(side*.014,-.337,.090,.90);
    indices.push(root,outer,corner,root,corner,bottom,corner,tip,bottom);
  }
  const geo=new T.BufferGeometry();geo.setIndex(indices);geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();return geo;
}

function illuminatedWalls(){
  const map=painted(1152,384,c=>{
    const rng=sequence(326), themes=[[113,78,54],[127,103,84],[107,94,77]];
    const pix=c.createImageData(1152,384);
    for(let y=0;y<384;y++)for(let x=0;x<1152;x++){
      const variant=Math.floor(x/384),u=(x%384)/383,t=y/383;
      const side=Math.max(0,1-Math.min(u,1-u)*7),facing=.72+.27*Math.sin(t*Math.PI);
      // Outer reveals and the skirt above each display shade the back wall. Fixtures wash it in scallops.
      const edge=1-.30*side**2-.18*(1-t)**8-.23*t**9;
      let wash=0;
      for(const light of [.20,.53,.80]){
        const beam=.029+t*.20,dx=(u-light)/beam;
        wash+=Math.exp(-dx*dx*1.65)*Math.exp(-((t-.21)**2)/.26);
      }
      const wood=variant===0?2.3*Math.sin(u*264+.6*Math.sin(t*5+u*13))+1.9*Math.sin(u*698):0;
      const grain=(rng()-.5)*5+wood,i=4*(y*1152+x),base=themes[variant];
      for(let ch=0;ch<3;ch++)pix.data[i+ch]=base[ch]*edge*facing+[84,65,41][ch]*wash+grain;
      pix.data[i+3]=255;
    }
    c.putImageData(pix,0,0);
  });
  return new T.MeshBasicMaterial({map,toneMapped:false});
}

type Box=(x:number,y:number,z:number,w:number,h:number,d:number,mat:T.Material,yaw?:number)=>void;
type Beam=(a:T.Vector3,b:T.Vector3,w:number,d:number,mat:T.Material,round?:boolean)=>void;
type Finishes={wood:T.Material;metal:T.Material;dark:T.Material;light:T.Material;stone:T.Material};

export function addFashionGalleries(group:T.Group, box:Box, beam:Beam, m:Finishes){
  const transforms:T.Matrix4[][]=[[],[],[]],tints:T.Color[][]=[[],[],[]];
  const walls:T.BufferGeometry[]=[],rng=sequence(91832),pose=new T.Object3D();
  const cloth=new T.MeshStandardMaterial({roughness:.88,vertexColors:true,side:T.DoubleSide});
  function bay(x:number,floor:number,z:number,yaw:number,width:number,depth:number,theme:number,index:number){
    const cs=Math.cos(yaw),sn=Math.sin(yaw);
    const pt=(u:number,h:number,s:number)=>new T.Vector3(x+cs*u+sn*s,floor+h,z-sn*u+cs*s);
    function block(u:number,h:number,s:number,w:number,height:number,d:number,mat:T.Material){
      const p=pt(u,h,s);box(p.x,p.y,p.z,w,height,d,mat,yaw);
    }
    const nodeTop=2.48,railH=1.97,front=.64*depth;
    const panel=new T.PlaneGeometry(width-.06,nodeTop-.08);
    const uv=panel.getAttribute('uv');
    for(let i=0;i<uv.count;i++)uv.setX(i,(theme+.004+uv.getX(i)*.992)/3);
    const center=pt(0,nodeTop/2,.006);panel.rotateY(yaw);panel.translate(center.x,center.y,center.z);walls.push(panel);
    for(const s of [-1,1]){
      block(s*(width/2-.055),nodeTop/2,depth*.38,.10,nodeTop,depth*.76,m.wood);
      block(s*(width/2-.058),nodeTop/2,depth*.766,.12,nodeTop,.018,m.metal);
    }
    block(0,.085,depth*.45,width-.08,.17,depth*.90,m.wood);
    block(0,.188,depth*.44,width-.13,.036,depth*.87,m.stone);
    block(0,nodeTop-.052,depth*.43,width,.105,depth*.86,m.wood);
    block(0,nodeTop-.107,depth*.31,width-.27,.012,.027,m.light);
    for(const u of [-.31*width,.01*width,.31*width]){
      const p=pt(u,nodeTop-.11,depth*.60),q=pt(u-.035,nodeTop-.23,depth*.53);
      beam(p,q,.078,.078,m.dark,true);beam(q,pt(u-.038,nodeTop-.24,depth*.52),.053,.053,m.light,true);
    }
    const direction=(index%2?1:-1),rackCenter=direction*width*.109,railW=width*.60;
    const a=pt(rackCenter-railW/2,railH,front),b=pt(rackCenter+railW/2,railH,front);
    beam(a,b,.031,.031,m.metal,true);
    for(const s of [-1,1]){
      const near=pt(rackCenter+s*(railW/2-.04),railH,front);
      beam(near,pt(rackCenter+s*(railW/2-.04),nodeTop-.10,front),.014,.014,m.metal,true);
    }
    const count=Math.max(5,Math.min(11,Math.floor(railW/.254)));
    for(let i=0;i<count;i++){
      const u=rackCenter+((i+.5)/count-.5)*(railW-.16),angle=yaw+(i%5===0?.31:1.04)+rng()*.23;
      const p=pt(u,railH-.105,front),span=.177;
      const hanger=(t:number,dh:number)=>new T.Vector3(p.x+Math.cos(angle)*t,p.y+dh,p.z-Math.sin(angle)*t);
      beam(pt(u,railH+.016,front),hanger(0,.009),.010,.010,m.metal,true);
      for(const s of [-1,1])beam(hanger(0,0),hanger(span*s,-.072),.024,.018,m.wood);
      const style=(index+Math.floor(i/3))%3;
      pose.position.copy(p);pose.rotation.set(.022*(rng()-.5),angle,.030*(rng()-.5));
      pose.scale.setScalar(.91+.15*rng());pose.updateMatrix();transforms[style].push(pose.matrix.clone());
      const colorSet=index===1 && i<Math.floor(count*.37)?palette[0]:palette[theme];
      tints[style].push(new T.Color(colorSet[Math.floor(i*5/count)]));
    }
    // Freestanding display blocks and folded knits fill the opposite end of the composition.
    const displayU=-direction*width*.330;
    block(displayU,.44,depth*.47,width*.215,.47,depth*.62,m.stone);
    block(displayU,.694,depth*.47,width*.228,.044,depth*.64,m.wood);
    for(let j=0;j<3;j++)block(displayU+.012*Math.sin(j+index),.747+j*.057,depth*.46,.42,.054,.28,j===1?m.stone:m.dark);
    block(displayU,1.25,depth*.23,width*.238,.042,depth*.42,m.wood);
    block(displayU,1.222,depth*.403,width*.223,.014,.025,m.light);
    if(index%3===0){
      // A felt hat on its stand, turned just far enough for the brim to catch the cove light.
      beam(pt(displayU,1.270,depth*.263),pt(displayU,1.302,depth*.263),.212,.19,m.metal,true);
      beam(pt(displayU,1.302,depth*.263),pt(displayU,1.353,depth*.263),.052,.052,m.dark,true);
      beam(pt(displayU,1.354,depth*.263),pt(displayU,1.380,depth*.263),.37,.32,m.wood,true);
      beam(pt(displayU,1.379,depth*.263),pt(displayU,1.502,depth*.263),.234,.204,m.wood,true);
      beam(pt(displayU,1.391,depth*.263),pt(displayU,1.414,depth*.263),.237,.207,m.dark,true);
    }else{
      const handleFront=depth*.28,leather=index%2?m.dark:m.wood;
      block(displayU,1.372,handleFront,.32,.196,.137,leather);
      block(displayU,1.454,handleFront+.055,.28,.044,.055,leather);
      block(displayU,1.442,handleFront+.086,.040,.024,.009,m.metal);
      for(const inset of [-.038,.036])for(let j=0;j<7;j++){
        const a=j*Math.PI/7,b=(j+1)*Math.PI/7;
        beam(pt(displayU+.091*Math.cos(a),1.467+.135*Math.sin(a),handleFront+inset),
          pt(displayU+.091*Math.cos(b),1.467+.135*Math.sin(b),handleFront+inset),.014,.016,leather,true);
      }
    }
  }
  bay(9.08,5.235,-4.615,0,5.63,1.31,0,0);bay(24.92,5.235,-4.615,0,5.63,1.31,1,1);
  for(const side of [-1,1])for(let i=0;i<5;i++){
    const z=-.34+i*3.94;
    bay(side<0?6.041:27.959,5.17,z,side<0?Math.PI/2:-Math.PI/2,3.83,.77,((i+(side<0?1:0))%3),i+(side<0?1:2));
  }
  const wallGeo=mergeGeometries(walls);
  if(wallGeo){const back=new T.Mesh(wallGeo,illuminatedWalls());back.name='Galerien · Lichtnischen';group.add(back);}
  walls.forEach(p=>p.dispose());
  for(let style=0;style<3;style++){
    const outfits=new T.InstancedMesh(garment(style),cloth,transforms[style].length);
    transforms[style].forEach((m,i)=>{outfits.setMatrixAt(i,m);outfits.setColorAt(i,tints[style][i]);});
    outfits.name=['Galerien · Jacken','Galerien · Wollmäntel','Galerien · Kleider'][style];
    outfits.computeBoundingSphere();outfits.receiveShadow=true;group.add(outfits);
  }
}
