import * as THREE from 'three';
import { painted } from './product-geometry';

export function sequence(seed:number) {
  return () => (seed = Math.imul(seed,1664525) + 1013904223 >>> 0) / 4294967296;
}

function tissue(size:number, base:number[], amplitude:number, seed:number) {
  const rand=sequence(seed);
  return painted(size,size,c=>{
    const pixels=c.createImageData(size,size);
    for(let i=0;i<pixels.data.length;i+=4) {
      const grit=(rand()-.5)*amplitude;
      for(let j=0;j<3;j++)pixels.data[i+j]=base[j]+grit;
      pixels.data[i+3]=255;
    }
    c.putImageData(pixels,0,0);
  });
}

function grain(planks:boolean) {
  const rand=sequence(planks?72:923);
  const W=2048,H=1024,boards=planks?22:14;
  return painted(W,H,c=>{
    c.fillStyle=planks?'#97816b':'#6d4a36';c.fillRect(0,0,W,H);
    for(let row=0;row<boards;row++){
      const y1=H/boards*row,y2=H/boards*(row+1),h=y2-y1;
      for(let x0=planks?-rand()*500:0;x0<W;){
        const len=planks?350+rand()*380:W, variation=rand()*11;
        const color=planks?[191,163,131]:[143,98,66];
        const shade=color.map(v=>v+variation);
        c.save();c.beginPath();c.rect(x0,y1,len-(planks?1.6:0),h-(planks?.95:0));c.clip();
        c.fillStyle='rgb('+shade.map(Math.round).join(',')+')';c.fillRect(x0,y1,len,h);
        const knotX=x0+rand()*len, knotY=y1+rand()*h;
        for(let l=0;l<h*2;l++){
          const baseY=y1+rand()*h;
          c.strokeStyle=rand()<.51?'rgba(75,41,20,'+(.03+rand()*.10)+')':'rgba(255,235,207,'+(.04+rand()*.12)+')';
          c.lineWidth=.25+rand()*.8;c.beginPath();
          const f=rand()*.017+.002,phase=rand()*6;
          for(let x=x0;x<=x0+len+12;x+=12){
            const d=(x-knotX)/70, lift=Math.exp(-d*d)*5*Math.sin((baseY-knotY)/8);
            const y=baseY+lift+Math.sin(x*f+phase)*1.5+Math.sin(x*.024+phase)*.34;
            if(x===x0)c.moveTo(x,y);else c.lineTo(x,y);
          }
          c.stroke();
        }
        c.restore();x0+=len;
      }
    }
  });
}

export function makeLoftFinishes() {
  const floorMap=grain(true), timberMap=grain(false);
  const plasterMap=tissue(200,[225,217,204],8,340), limestoneMap=tissue(160,[192,178,153],10,441);
  const rugMap=painted(512,512,c=>{
    const rand=sequence(711);c.fillStyle='#d5c7b1';c.fillRect(0,0,512,512);
    for(let y=0;y<512;y+=3){
      c.strokeStyle='rgba(99,78,54,.17)';c.lineWidth=1;c.beginPath();c.moveTo(0,y);c.lineTo(512,y);c.stroke();
      for(let x=0;x<512;x+=5){
        const offset=(Math.floor(y/3)%2)*2.5;
        c.fillStyle=rand()<.35?'rgba(134,111,85,.28)':'rgba(253,245,223,.61)';
        c.fillRect(x+offset,y+.25,2+rand()*1.7,1.3+rand());
      }
    }
  });
  for(const [map,x,y] of [[floorMap,1.25,1.15],[plasterMap,3,2],[rugMap,7,5]] as const) {
    map.wrapS=map.wrapT=THREE.RepeatWrapping;map.repeat.set(x,y);
  }
  function finish(map:THREE.Texture,roughness:number,bumpScale:number){
    return new THREE.MeshStandardMaterial({map,roughness,bumpMap:map,bumpScale});
  }
  return {
    floor:finish(floorMap,.68,.009),wood:finish(timberMap,.55,.004),
    wall:finish(plasterMap,.89,.006), limestone:finish(limestoneMap,.73,.004),rug:finish(rugMap,.92,.012),
  };
}
