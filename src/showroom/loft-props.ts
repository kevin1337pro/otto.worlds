import * as THREE from 'three';
import { bakeParts, curve, finish, mesh, oval, rod, round, softBox, v } from './product-geometry';
import { sequence } from './loft-surfaces';

export function turned(parent:THREE.Object3D, profile:number[][], mat:THREE.Material,x=0,y=0,z=0) {
  return mesh(parent,new THREE.LatheGeometry(profile.map(([r,height])=>new THREE.Vector2(r,height)),56),mat,x,y,z);
}

function leafGeometry(){
  const p:number[]=[], indices:number[]=[], uv:number[]=[];
  // A folded elliptical blade with a pronounced midrib, pointed tip and a drooping end.
  for(let j=0;j<=9;j++){
    const t=j/9,w=Math.pow(Math.sin(Math.PI*t),.78)*.19;
    for(let i=0;i<5;i++){
      const s=(i-2)/2;
      p.push(s*w,.12*Math.sin(Math.PI*t)-.19*t*t-.055*s*s*Math.sin(Math.PI*t),t);
      uv.push((s+1)/2,t);
      if(i<4 && j<9){const k=j*5+i;indices.push(k,k+1,k+5,k+1,k+6,k+5);}
    }
  }
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setIndex(indices);geo.computeVertexNormals();return geo;
}

export function indoorTree(height:number,wide:boolean) {
  const plant=new THREE.Group(), branches=new THREE.Group(),rng=sequence(wide?981:342);
  const bark=finish('#68513a',.91),soil=finish('#4c3b2b',1),pot=finish(wide?'#ae9680':'#c3b7a3',.83);
  const base=height*.19,r=height*.115;
  turned(branches,[[0,0],[r*.83,0],[r*.88,.013],[r*.98,base*.86],[r,base*.97],[r*.98,base],[r*.92,base],[r*.90,base*.91]],pot);
  round(branches,r*.92,r*.92,.012,soil,0,base*.948,0);
  const geometries=leafGeometry(),leafMat=new THREE.MeshStandardMaterial({color:'#fff',side:THREE.DoubleSide,roughness:.64});
  const matrices:THREE.Matrix4[]=[],tones:THREE.Color[]=[];
  const palette=(wide?['#628251','#436c45','#70834e','#42613e']:['#62744a','#768557','#3f613e','#506c44','#85905a']).map(c=>new THREE.Color(c));
  const transform=new THREE.Object3D(), count=wide?6:8;
  for(let k=0;k<count;k++){
    const a=6.28*k/count+rng()*.42, stemBase=v(Math.cos(a)*r*.15,base*.94,Math.sin(a)*r*.15);
    const top=height*(.73+rng()*.26), radius=height*(.10+rng()*.15),dx=Math.cos(a), dz=Math.sin(a);
    const crotch=v(dx*radius*.21,base+(top-base)*.46,dz*radius*.21);
    const end=v(dx*radius,top,dz*radius);
    curve(branches,[stemBase,crotch,end],height*(wide?.0041:.0055),bark);
    for(let j=0;j<(wide?6:12);j++){
      const t=.32+.68*rng(), dir=a+(rng()-.5)*3.25,reach=height*(.045+rng()*.10);
      const root=crotch.clone().lerp(end,t);
      const tip=root.clone().add(v(Math.cos(dir)*reach,height*(rng()*.035+.025),Math.sin(dir)*reach));
      rod(branches,root,tip,height*.0020,bark);
      for(let i=0;i<(wide?2:6);i++){
        const d=dir+(i%2===0?-.75:.75)+(rng()-.5)*.8;
        transform.position.copy(root).lerp(tip,(i+rng())/(wide?2:6));
        transform.rotation.set((rng()-.47)*1.0,Math.PI/2-d,(rng()-.5)*.7,'YXZ');
        const size=height*(wide?.10+rng()*.042:.043+rng()*.028);
        transform.scale.set(size*(wide?1.32:1),size,size);transform.updateMatrix();
        matrices.push(transform.matrix.clone());tones.push(palette[Math.floor(rng()*palette.length)]);
      }
    }
  }
  bakeParts(branches);plant.add(branches);
  const blades=new THREE.InstancedMesh(geometries,leafMat,matrices.length);
  matrices.forEach((m,i)=>{blades.setMatrixAt(i,m);blades.setColorAt(i,tones[i]);});
  blades.castShadow=true;blades.receiveShadow=true;plant.add(blades);return plant;
}

export function sculpturalPendant() {
  const g=new THREE.Group();
  const brass=finish('#9e8062',.36,.52), wire=finish('#544a41',.76);
  const silk=new THREE.MeshStandardMaterial({color:'#f9dfac',emissive:'#ffe4b2',emissiveIntensity:.35,roughness:.89,side:THREE.DoubleSide});
  const shades:number[][]=[[.095,.015],[.21,.028],[.35,.078],[.52,.149],[.60,.218],[.606,.244],[.577,.287],[.48,.352],[.32,.414],[.18,.456],[.087,.472]];
  turned(g,shades,silk);
  const rib=finish('#c1a577',.73);
  for(let i=1;i<17;i++){
    const t=i/17*(shades.length-1),j=Math.floor(t),u=t-j;
    const r=THREE.MathUtils.lerp(shades[j][0],shades[j+1][0],u),y=THREE.MathUtils.lerp(shades[j][1],shades[j+1][1],u);
    const ring=mesh(g,new THREE.TorusGeometry(r,.0017,5,72),rib,0,y,0);ring.rotation.x=Math.PI/2;
  }
  round(g,.082,.08,.028,brass,0,.485,0);
  round(g,.005,.005,.99,wire,0,.992,0);
  round(g,.057,.058,.043,brass,0,1.51,0);
  bakeParts(g);return g;
}

export function shelfObjects() {
  const g=new THREE.Group(), ivory=finish('#ddd0b6',.72), dark=finish('#523e30',.47);
  const terracotta=finish('#91573d',.84),gold=finish('#9c8666',.43,.45);
  const colours=['#303c3a','#bc9f78','#e6dac3','#874f34','#495456','#9b8b73'].map(c=>finish(c,.84));
  const paper=finish('#d8cbb5',.89);
  const books=(x:number,y:number,n:number)=>{
    for(let i=0;i<n;i++){
      const h=.23+((i*3+n)%5)*.025,w=.053+(i%3)*.008;
      softBox(g,w,h,.195,.003,colours[(i+n)%colours.length],x+w/2,y+h/2,0);
      softBox(g,w*.56,.003,.198,.001,paper,x+w/2,y+h*.76,.002);
      x+=w+.003;
    }
  };
  books(-1.03,.86,6);books(.12,1.50,7);books(-.65,2.77,5);
  for(let i=0;i<3;i++) {
    softBox(g,.52-i*.018,.047,.30,.004,colours[(i+2)%6],.56,.885+.048*i,.01).rotation.y=(i-1)*.025;
  }
  turned(g,[[0,0],[.12,0],[.175,.07],[.19,.15],[.175,.22],[.08,.29],[.065,.36],[.048,.36],[.052,.32]],ivory,-.66,1.50);
  turned(g,[[0,0],[.09,0],[.145,.04],[.15,.095],[.117,.18],[.08,.30],[.055,.33],[.048,.33]],terracotta,-.30,1.50,-.026);
  turned(g,[[0,0],[.056,0],[.15,.029],[.216,.12],[.222,.17],[.207,.168],[.156,.076],[.08,.045],[0,.044]],dark,.54,2.14);
  const art=mesh(g,new THREE.TorusGeometry(.144,.049,14,54),ivory,-.69,2.34,0);art.rotation.y=-.23;
  softBox(g,.30,.044,.14,.006,gold,-.69,2.164,0);
  turned(g,[[0,0],[.10,0],[.156,.05],[.144,.27],[.067,.32],[.062,.45],[.049,.45]],dark,.51,2.77);
  bakeParts(g);return g;
}

export function tableStillLife() {
  const g=new THREE.Group(), clay=finish('#82553c',.67),white=finish('#d2c3ad',.8);
  softBox(g,.27,.030,.205,.003,finish('#595b52',.8),-.29,.015,.05).rotation.y=-.12;
  softBox(g,.23,.023,.174,.002,white,-.275,.041,.06).rotation.y=.04;
  turned(g,[[0,0],[.048,0],[.065,.035],[.058,.083],[.023,.117],[.021,.151],[.014,.151]],clay,.21,0,-.045);
  [0,1,2].forEach(i=>{
    const a=.5+1.9*i,h=.20+.035*(i%2);
    const tip=v(.21+Math.cos(a)*.075,h+.135,Math.sin(a)*.08-.045);
    curve(g,[v(.21,.125,-.045),v(.21+Math.cos(a)*.035,.242,-.045+Math.sin(a)*.025),tip],.0024,clay);
    const leaf=oval(g,tip.x,tip.y-.018,tip.z,.021,.047,.008,finish('#7a8266',.79));leaf.rotation.set(.37,a,-.3);
  });
  bakeParts(g);return g;
}
