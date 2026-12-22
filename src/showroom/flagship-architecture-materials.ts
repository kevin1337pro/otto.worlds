import * as THREE from 'three';
import { painted } from './product-geometry';
import { sequence } from './loft-surfaces';

type Surface = THREE.MeshStandardMaterial | THREE.MeshBasicMaterial;

interface LocalMap {
  name: string;
  channel: 'map' | 'normalMap' | 'roughnessMap';
}

/** Keep the first-frame fallback until the local color map is usable. */
function loadFinish(material: Surface, maps: LocalMap[], repeat: [number, number], ready?: () => void, roughness = 1) {
  const loader = new THREE.TextureLoader();
  let disposed = false;
  const onDispose = () => { disposed = true; };
  material.addEventListener('dispose', onDispose);
  const loaded = maps.map(async ({ name, channel }) => {
    const texture = await loader.loadAsync('/materials/' + name + '.webp');
    texture.colorSpace = channel === 'map' ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    if (name !== 'lightwell-sky') texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(...repeat);
    texture.anisotropy = 8;
    return { channel, texture };
  });
  void Promise.allSettled(loaded).then(results => {
    material.removeEventListener('dispose', onDispose);
    const available = results.flatMap(result => result.status === 'fulfilled' ? [result.value] : []);
    if (disposed || !available.some(layer => layer.channel === 'map')) {
      for (const layer of available) layer.texture.dispose();
      return;
    }
    const fallback = material.map;
    for (const { channel, texture } of available) {
      if (channel === 'map') material.map = texture;
      else if (material instanceof THREE.MeshStandardMaterial) material[channel] = texture;
    }
    if (material instanceof THREE.MeshStandardMaterial) {
      if (material.bumpMap === fallback) material.bumpMap = null;
      if (material.roughnessMap) material.roughness = roughness;
    }
    fallback?.dispose();
    material.needsUpdate = true;
    ready?.();
  });
}

function pbrMaps(name: string): LocalMap[] {
  return [
    { name: name + '-color', channel: 'map' },
    { name: name + '-normal', channel: 'normalMap' },
    { name: name + '-rough', channel: 'roughnessMap' },
  ];
}

export function terrazzo(ready?: () => void) {
  const size = 384, rand = sequence(44013);
  const surface = painted(size, size, c => {
    const pixels = c.createImageData(size, size);
    for (let i = 0; i < pixels.data.length; i += 4) {
      const grain = (rand() - .5) * 28;
      pixels.data[i] = 206 + grain; pixels.data[i + 1] = 193 + grain;
      pixels.data[i + 2] = 173 + grain; pixels.data[i + 3] = 255;
    }
    c.putImageData(pixels, 0, 0);
    c.fillStyle = '#9e9384';
    for (const edge of [0, size / 2]) {
      c.fillRect(edge, 0, .8, size);
      c.fillRect(0, edge, size, .8);
    }
  });
  const repeat: [number, number] = [22 / 2.8, 23 / 2.8];
  surface.wrapS = surface.wrapT = THREE.RepeatWrapping;
  surface.repeat.set(...repeat);
  const material = new THREE.MeshStandardMaterial({ map: surface, bumpMap: surface, bumpScale: .001,
    normalScale: new THREE.Vector2(.7, .7), roughness: .29, metalness: 0, envMapIntensity: .95 });
  loadFinish(material, pbrMaps('terrazzo'), repeat, ready);
  return material;
}

export function oakFinish(ready?: () => void) {
  const rand = sequence(351);
  const grain = painted(128, 256, c => {
    c.fillStyle = '#ae865e'; c.fillRect(0, 0, 128, 256);
    for (let i = 0; i < 245; i++) {
      const x = rand() * 128, phase = rand() * 6.28, spread = .3 + rand() * 1.8;
      c.beginPath(); c.strokeStyle = rand() < .44 ? 'rgba(248,215,158,.20)' : 'rgba(80,48,30,.14)';
      c.lineWidth = .3 + rand() * .52;
      for (let y = 0; y <= 256; y += 8) {
        const xx = x + Math.sin(phase + y * .025) * spread;
        if (y) c.lineTo(xx, y); else c.moveTo(xx, 0);
      }
      c.stroke();
    }
  });
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
  const material = new THREE.MeshStandardMaterial({ map: grain, normalScale: new THREE.Vector2(.37, .37),
    roughness: .53, metalness: 0 });
  // Box UVs normally squeeze an entire veneer sheet onto every slat. Sample each board
  // at its physical dimensions, starting at an individual point on the same 1.8 m sheet.
  material.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
      #ifdef USE_INSTANCING
        vec3 boardSize = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
        float boardWidth = mix(boardSize.x, boardSize.z, abs(normal.x));
        vec2 faceSize = vec2(boardWidth, mix(boardSize.y, boardSize.z, abs(normal.y)));
        vec3 center = instanceMatrix[3].xyz;
        vec2 cut = fract(vec2(dot(center, vec3(.341,.127,.773)), dot(center, vec3(.737,.367,.247))));
        vec2 woodUv = uv * faceSize / 1.8 + cut;
        #ifdef USE_MAP
          vMapUv = woodUv;
        #endif
        #ifdef USE_NORMALMAP
          vNormalMapUv = woodUv;
        #endif
        #ifdef USE_ROUGHNESSMAP
          vRoughnessMapUv = woodUv;
        #endif
      #endif`);
  };
  loadFinish(material, pbrMaps('oak'), [1, 1], ready, .88);
  return material;
}

export function wallFinish() {
  const rand = sequence(893);
  const noise = painted(192, 192, c => {
    const data = c.createImageData(192, 192);
    for (let i = 0; i < data.data.length; i += 4) {
      const k = (rand() - .5) * 6;
      data.data[i] = 232 + k; data.data[i + 1] = 225 + k;
      data.data[i + 2] = 211 + k; data.data[i + 3] = 255;
    }
    c.putImageData(data, 0, 0);
  });
  return new THREE.MeshStandardMaterial({ map: noise, bumpMap: noise, bumpScale: .0012, roughness: .82 });
}

export function architecturalShade() {
  // Ground-contact darkening fades out in each passage rather than crossing its threshold.
  const size=384;
  const map=painted(size,size,c=>{
    const image=c.createImageData(size,size);
    const segments=[
      [6,-4.7,12.4,-4.7], [21.6,-4.7,28,-4.7],
      [6,-4.7,6,.25], [6,3.25,6,8.2], [6,11.8,6,18.3],
      [28,-4.7,28,18.3], [6,18.3,28,18.3],
    ];
    for(let row=0;row<size;row++)for(let col=0;col<size;col++){
      const x=6+col/(size-1)*22,z=-4.7+row/(size-1)*23;
      let d2=Infinity;
      for(const [x0,z0,x1,z1] of segments){
        const dx=x1-x0,dz=z1-z0,t=Math.min(1,Math.max(0,((x-x0)*dx+(z-z0)*dz)/(dx*dx+dz*dz)));
        d2=Math.min(d2,(x-x0-dx*t)**2+(z-z0-dz*t)**2);
      }
      const i=(row*size+col)*4;
      image.data[i]=62;image.data[i+1]=53;image.data[i+2]=43;
      image.data[i+3]=77*Math.exp(-d2/.036)+30*Math.exp(-d2/.72);
    }
    c.putImageData(image,0,0);
  });
  return new THREE.MeshBasicMaterial({map,transparent:true,opacity:.83,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
}

export function lightwellSky(ready?: () => void) {
  const sky=painted(768,320,c=>{
    const g=c.createLinearGradient(0,0,768,210);
    g.addColorStop(0,'#96b6ce');g.addColorStop(.46,'#c2d7e8');g.addColorStop(1,'#faf1dc');
    c.fillStyle=g;c.fillRect(0,0,768,320);
    const rand=sequence(175);
    for(let i=0;i<30;i++){
      const x=rand()*830-36,y=rand()*330,r=35+rand()*105;
      const cloud=c.createRadialGradient(x,y,0,x,y,r);cloud.addColorStop(0,'rgba(255,255,255,.19)');cloud.addColorStop(1,'rgba(255,255,255,0)');
      c.fillStyle=cloud;c.fillRect(x-r,y-r,r*2,r*2);
    }
  });
  const material = new THREE.MeshBasicMaterial({ map: sky, toneMapped: false, side: THREE.DoubleSide });
  loadFinish(material, [{ name: 'lightwell-sky', channel: 'map' }], [1, 1], ready);
  return material;
}
