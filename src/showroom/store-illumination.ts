import * as T from 'three';
import { southShops,southWall,treeSite } from './store-plan';
import { coffeeMachinePositions } from '../data/coffee-machines';
import { candleLocations, type LightScene } from './atrium-lighting';

// Three samples per metre, shared across the entire building. RGB stores the
// dominant incoming light vector. Alpha stores irradiance, compressed to 8 bits.
const density=3, width=171, height=27, depth=168;
const offsetX=28, offsetZ=16;

export function makeLightVolume(candle=false) {
  const sums=new Float32Array(width*height*depth*4);
  function fixture(x:number,y:number,z:number,watts:number,radius:number,focus=1,bounce=false) {
    const cx=(x+offsetX)*density-.5,cy=y*density-.5,cz=(z+offsetZ)*density-.5;
    const r=radius*density;
    for(let k=Math.max(0,Math.floor(cz-r));k<=Math.min(depth-1,cz+r);k++){
      for(let j=Math.max(0,Math.floor(cy-r));j<=Math.min(height-1,cy+(bounce?r:.6));j++){
        for(let i=Math.max(0,Math.floor(cx-r));i<=Math.min(width-1,cx+r);i++){
          const dx=(cx-i)/density,dy=(cy-j)/density,dz=(cz-k)/density;
          const d2=dx*dx+dy*dy+dz*dz;
          if(d2>=radius*radius)continue;
          const inv=1/Math.sqrt(d2+.04);
          const cosine=Math.max(0,dy*inv);
          const falloff=watts*(1-d2/(radius*radius))**2;
          const amount=bounce?falloff/(.17+d2):falloff*(.04+.96*cosine**focus)/(.63+d2);
          const p=4*((k*height+j)*width+i);
          sums[p]+=dx*inv*amount;sums[p+1]+=dy*inv*amount;sums[p+2]+=dz*inv*amount;sums[p+3]+=amount;
        }
      }
    }
  }

  if(candle){
    // Soft, omnidirectional pools around the wicks and short runs of indirect
    // lighting along the timber recesses. No spot or pendant samples in the hall.
    for(const [x,y,z,k] of candleLocations)fixture(x,y+.265*k,z,.82*k*k,3.25*k,1,true);
    const wash=(x:number,y:number,z:number,power:number,radius:number)=>
      fixture(x,y,z,power,radius,1,true);
    for(let n=0;n<28;n++){
      const x=6.4+n*.79;
      const edge=-4.13+1.80*T.MathUtils.smootherstep(Math.abs(x-17),4.32,6.72);
      wash(x,4.43,edge+.2,.118,2.5);
      if(x>12.1 && x<22)wash(x,7.83,-4.04,.21,2.8);
      else wash(x,5.30,-3.04,.10,2.75);
    }
    for(const x of [6.60,27.40])for(let n=0;n<24;n++){
      wash(x,4.48,-4.1+n*.94,.19,3.8);
      wash(x,5.40,-4.1+n*.94,.115,3.1);
    }
    for(const x of [9.44,24.56])for(let i=0;i<20;i++)wash(x,7.62,-2.46+i*.94,.10,2.35);
    for(let i=0;i<15;i++){
      wash(26.56,2.13,-.45+i*.99,.09,1.76);
      wash(7.24+i*1.39,.18,18.05,.057,1.48);
    }
    // Warm low reflections underneath the curved island plinths.
    for(const [x,z,width,depth] of [[14.38,10.28,1.53,4.11],[21.1,10.48,4.79,1.53],[22.46,3.31,5.27,1.53]]){
      for(const sign of [-1,1]){
        for(let dx=.32;dx<width;dx+=.62)wash(x+dx-width/2,.15,z+sign*(depth/2-.09),.056,1.29);
        for(let dz=.32;dz<depth;dz+=.62)wash(x+sign*(width/2-.09),.15,z+dz-depth/2,.056,1.29);
      }
    }
    // Reflected light in the velvet, the back-painted sign and the tree crowns.
    for(let i=0;i<5;i++){
      wash(13.87,3.82,8.52+i*.70,.24,2.85);
      wash(14.03,.96,8.6+i*.70,.083,1.79);
      wash(14.55+i*1.23,1.46,-1.05,.17,2.70);
      wash(14.6+i*1.18,6.36,-4.04,.16,2.54);
    }
    // Continue the soft fill through the portal to stop the sofa in the
    // adjacent loft falling into darkness when the atrium sun is switched off.
    for(const x of [15.15,16.55,17.95,19.35]){
      wash(x,2.38,-10.91,.68,4.78);
      wash(x,3.46,-14.14,.28,2.58);
    }
    // The front audio cabinet has a recessed lip and a warm return in the side cheek.
    wash(14.20,1.30,11.87,.42,1.62);
    wash(14.74,1.19,12.20,.22,1.24);
    wash(19.40,.87,.91,.27,2.4);
    for(const [x,z] of [[14.08,6.98],[20.7,-2.36],[24.67,10],[9.22,12.06],[24.75,12.05],[12.04,-3.15]]){
      wash(x+.33,1.18,z+.20,.39,3.97);
      wash(x,2.76,z+.2,.27,3.81);
    }
    for(let i=0;i<10;i++)wash(12.85+i*.92,1.24,-3.95,.067,3.55);
  }else{
    // Spots above the galleries, reflected cove light and the kitchen valance.
    for(const x of [7.6,9.6,11.6,14,17,20,22.4,24.4,26.4])fixture(x,4.46,-3.35,7,5.6,1.8);
    for(const x of [13,15,17,19,21])fixture(x,7.99,-4.06,2.1,2.7,1.4);
    for(const x of [6.8,27.15])for(let i=0;i<8;i++)fixture(x,4.4,-1.47+2.52*i,7.4,5.4,2);
    for(let i=0;i<14;i++)fixture(26.42,2.24,-.56+i*1.12,1,1.95);
    for(const x of [21.48,23.16])fixture(x,2.51,10.5,1.36,2.74);
    fixture(13.71,3.7,9.85,4,3.25);
    for(const x of [11.74,22.5])fixture(x,3.75,3.65,7,4.56);
  }
  // Light from the string follows the fir's taper. Bounce onto the paper,
  // the lower boughs and the polished floor, without a new overhead spotlight.
  for(let tier=0;tier<7;tier++){
    const r=1.77-.242*tier,n=12-tier;
    for(let i=0;i<n;i++){
      const a=2*Math.PI*i/n+.48*tier;
      fixture(treeSite.x+Math.sin(a)*r,1.02+.89*tier,treeSite.z+Math.cos(a)*r,
        tier===0?.37:.217,2.52,1,true);
    }
  }
  // Diffusers inside the atrium cabinets retain the warmth of the candles.
  for(const x of [19.36,20.52,21.68,22.84])fixture(x,1.96,11.06,.48,1.44,1,true);
  for(const z of [8.85,9.76,10.68,11.59])fixture(15.06,2.14,z,.58,1.67,1,true);
  for(const cx of Object.values(southShops)){
    for(const dx of [-3.58,-1.72,1.72,3.58]){
      for(const z of [1.35,3.55,5.28,7.02,9.12,11.02])fixture(cx+dx,4.0,southWall+z,cx===southShops.tools?3.92:2.26,4.68,1.3);
      fixture(cx+dx,2.87,southWall+11.09,1.26,2.26,1,true);
    }
    for(const side of [-1,1]){
      fixture(cx+side*1.72,3.68,southWall-.15,.72,3.45,1,true);
      if(cx===southShops.tools){
        for(const z of [7.43,9.34])fixture(cx+side*1.32,2.15,southWall+z-.58,1.82,2.67,1,true);
        fixture(cx+side*1.83,2.49,southWall+4.05,1.79,2.71,1,true);
        fixture(cx+side*1.83,2.92,southWall+5.12,2.26,2.51);
        for(const z of [3.1,4.9,7.5,9.25])fixture(cx+side*3.64,2.5,southWall+z,1.14,2.4,1,true);
      }else{
        for(const z of [5.26,7.89])fixture(cx+side*1.04,2.56,southWall+z-.42,1.04,2.84,1,true);
        for(const z of [3.10,6.12,9.12]){
          for(const y of [1.43,2.04,2.64])fixture(cx+side*3.95,y,southWall+z,.34,1.75,1,true);
        }
      }
    }
  }
  fixture(southShops.perfume,2.43,southWall+10.42,1.18,2.82,1,true);
  // Pendant pair over coffee, warm recess lights, the four long aisle strips.
  for(const x of [-2.72,2.5])fixture(x,2.98,-2.83,6,3.78,1.35);
  for(const x of [-3.34,0,3.34])fixture(x,3.5,-3.85,2.9,3.21,1.2);
  fixture(0,3.91,.37,11,4.92,1.2);
  for(const x of Object.values(coffeeMachinePositions))fixture(x,1.78,-2.91,.54,1.18,1,true);
  for(const x of [-4.94,-1.79,1.79,4.94])for(let i=0;i<10;i++)fixture(x,3.73,5.4+i*1.30,2.65,4.6,.68);
  for(const x of [-3.55,0,3.55])fixture(x,3.56,17.33,5,4);
  for(const x of [-3.55,0,3.55])for(const z of [8.6,10.7,12.8,14.9])fixture(x,2.21,z,.74,2.1,1,true);
  for(const side of [-1,1]){
    for(const z of [19.83,21.60,23.37]){
      fixture(2.85*side,3.54,z,3.65,4.2,1.45);
      fixture(4.96*side,2.45,z,.64,2.4,1,true);
    }
    fixture(2.37*side,2.16,21.09,1.41,2.52,1,true);
    fixture(1.81*side,2.53,25.06,.83,2.80,1,true);
  }
  // Diffusers on the two trusses, case pin spots and low reflected LED light.
  for(const s of [-1,1]){
    for(const z of [27.64,29.49,31.17,32.75,35.22,37.14]){
      fixture(s*3.25,3.74,z,3.68,4.08,1.38);
      fixture(s*5.48,2.20,z,.74,2.72,1,true);
      fixture(s*1.43,.19,z,.23,1.62,1,true);
    }
    fixture(s*3.33,1.54,31.08,.72,2.51,1,true);
    for(const x of [2.55,4.13])fixture(s*x,1.50,29.64,.89,2.34,1,true);
    fixture(s*1.87,2.69,26.16,.65,2.24,1,true);
  }
  for(const x of [-2.26,0,2.26])fixture(x,3.48,34.06,5.1,3.87,1.86);
  for(const x of [12.73,20.84])for(const z of [-13,-11.16,-9.22,-7.3])fixture(x,4.48,z,4.64,5.3,1.9);
  fixture(14.43,3.12,-11.61,4.5,3.6,.8);
  for(const x of [-23,-18,-13,-8.5])for(const z of [8.8,13.3,17.8,22.3])fixture(x,5.26,z,10,6.1);

  const encoded=new Uint8Array(sums.length);
  for(let i=0;i<sums.length;i+=4){
    const scale=127/Math.max(.0001,sums[i+3]);
    for(let j=0;j<3;j++)encoded[i+j]=Math.round(128+sums[i+j]*scale);
    encoded[i+3]=Math.min(255,Math.round(127*Math.sqrt(sums[i+3])));
  }
  const map=new T.Data3DTexture(encoded,width,height,depth);
  map.minFilter=map.magFilter=T.LinearFilter;
  map.needsUpdate=true;
  return map;
}

/** One trilinear texture fetch per surface, including in the reflection. */
export function addShopLights(group:T.Group, items:ReadonlyArray<{object:T.Group}>) {
  // Isolate merchandise from the shop fit-out even when they share finishes.
  // Reuse a single material variant for all instances of the same product.
  const merchandise=new Set<T.Mesh>();
  for(const {object} of items)object.traverse(o=>{if(o instanceof T.Mesh)merchandise.add(o);});
  const surroundings=new Set<T.Material>();
  group.traverse(o=>{
    if(o instanceof T.Mesh && !merchandise.has(o)){
      for(const m of Array.isArray(o.material)?o.material:[o.material])surroundings.add(m);
    }
  });
  const copies=new Map<T.Material,T.Material>();
  function separate(m:T.Material){
    if(!surroundings.has(m) || !(m instanceof T.MeshStandardMaterial))return m;
    if(!copies.has(m)){
      const copy=m.clone();copy.onBeforeCompile=m.onBeforeCompile;
      copy.customProgramCacheKey=m.customProgramCacheKey;
      copies.set(m,copy);
    }
    return copies.get(m)!;
  }
  for(const obj of merchandise)obj.material=Array.isArray(obj.material)?obj.material.map(separate):separate(obj.material);

  const standard=makeLightVolume(), candlelight=makeLightVolume(true);
  const texture={value:standard}, flame={value:0}, time={value:0};
  const intensity={value:.94};
  const touched=new Set<T.MeshStandardMaterial>();
  group.traverse(object=>{
    if(!(object instanceof T.Mesh))return;
    for(const material of Array.isArray(object.material)?object.material:[object.material]){
      if(!(material instanceof T.MeshStandardMaterial)||touched.has(material))continue;
      touched.add(material);
      const oldHook=material.onBeforeCompile.bind(material);
      const originalKey=material.customProgramCacheKey();
      const display=merchandise.has(object);
      material.customProgramCacheKey=()=>originalKey+(display?'|productVolume':'|shopLightVolume');
      material.onBeforeCompile=(shader,renderer)=>{
        oldHook(shader,renderer);
        if(display)shader.defines={...shader.defines,DISPLAY_PRODUCT:1};
        shader.uniforms.retailIllumination=texture;
        shader.uniforms.retailFlame=flame;
        shader.uniforms.retailTime=time;
        shader.uniforms.retailGain=intensity;
        shader.vertexShader='varying vec3 retailPosition;\n'+shader.vertexShader.replace(
          '#include <project_vertex>',`#include <project_vertex>
            retailPosition = cameraPosition + mvPosition.xyz * mat3(viewMatrix);
          `);
        shader.fragmentShader='varying vec3 retailPosition;\nuniform highp sampler3D retailIllumination;\nuniform float retailGain, retailFlame, retailTime;\n'+shader.fragmentShader.replace(
          '#include <lights_fragment_maps>',`#include <lights_fragment_maps>
            vec3 retailUVW=(retailPosition+vec3(${offsetX}.,0.,${offsetZ}.))*${density}./vec3(${width}.,${height}.,${depth}.);
            vec4 retailSample=texture(retailIllumination,retailUVW);
            vec3 incoming=(retailSample.rgb*255.-128.)/127.;
            float facing=max(0.,dot(geometryNormal,mat3(viewMatrix)*incoming));
            float energy=retailSample.a*retailSample.a*4.*retailGain;
            vec3 tint=vec3(1.,.748,.515);
            if(retailFlame>.5){
              float hall=smoothstep(5.2,6.55,retailPosition.x)*smoothstep(-6.3,-4.55,retailPosition.z)*(1.-smoothstep(17.92,19.05,retailPosition.z));
              float pool=hall*(1.-smoothstep(1.45,2.25,retailPosition.y))*smoothstep(.06,.68,energy);
              float phase=dot(retailPosition.xz,vec2(1.3,1.85));
              energy*=1.+pool*(.033*sin(retailTime*6.8+phase)+.019*sin(retailTime*11.23-phase));
              tint=mix(tint,vec3(1.,.513,.220),hall);
              // Indirect fill replaces the missing skylight outside the hall.
              irradiance+=PI*vec3(.11,.082,.064)*(1.-hall);
              tint=mix(tint,vec3(1.,.343,.078),pool);
              vec3 halfway=mat3(viewMatrix)*incoming+geometryViewDir;
              float glint=max(dot(geometryNormal,halfway*inversesqrt(dot(halfway,halfway)+.0001)),0.);
              reflectedLight.indirectSpecular+=tint*energy*hall*pow(glint,26.)*
                (1.-material.roughness)*(.09+material.specularColor*.46);
            }
            // The new fragrance studio and the tech gallery use neutral diffusers.
            float studio=smoothstep(18.25,19.65,retailPosition.z)*smoothstep(17.,19.,retailPosition.x);
            float tech=smoothstep(4.3,5.4,retailPosition.z)*(1.-smoothstep(5.83,6.18,abs(retailPosition.x)));
            tint=mix(tint,vec3(1.,.904,.834),studio);
            tint=mix(tint,vec3(.887,.937,1.),tech*.91);
            float arena=tech*smoothstep(26.,27.3,retailPosition.z)*smoothstep(.76,3.1,abs(retailPosition.x));
            vec3 team=mix(vec3(.22,.80,1.),vec3(1.,.47,.14),step(0.,retailPosition.x));
            tint=mix(tint,team,arena*.68);
            irradiance+=PI*tint*energy*(.18+.82*facing);
            #ifdef DISPLAY_PRODUCT
              // A broad fill and a cool reflected edge pick out dark grips,
              // glass and brushed steel without lifting the whole room.
              float facingEye=max(dot(geometryViewDir,geometryNormal),0.);
              float edge=pow(1.-facingEye,3.);
              vec3 softbox=normalize(vec3(-.43,.67,.67));
              float key=max(0.,dot(geometryNormal,softbox));
              vec3 accent=mix(vec3(1.,.94,.88),vec3(.85,.94,1.),tech);
              irradiance+=PI*accent*(.34+.67*key+.22*edge);
              float spec=max(0.,dot(geometryNormal,normalize(geometryViewDir+softbox)));
              reflectedLight.indirectSpecular+=accent*(.022+.50*material.specularColor)
                *(.58*edge+pow(spec,24.))*(1.-material.roughness*.65);
            #endif
          `);
      };
    }
  });
  return {
    setLight(mode:LightScene){
      texture.value=mode==='candle'?candlelight:standard;
      intensity.value=mode==='evening'?1.26:.94;
      flame.value=mode==='candle'?1:0;
    },
    update(seconds:number){time.value=seconds;},
    dispose(){standard.dispose();candlelight.dispose();}
  };
}

