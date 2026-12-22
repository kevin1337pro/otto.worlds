import * as T from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { dealerGate, thresholdZ } from './atelier-walk';
import { santaHat } from './rex-hat';
import { angularGap } from './store-motion';
import { rexRoute } from './rex-route';
import type { StoreZone } from './store-walk';

// PHINIX.MEDIA T-Rex Studio. Local forward is -X, with the pelvis 58 cm
// behind the origin. Keep the same scale on the entire circuit, including doors.
export const rexScale=.426*1.5;
const scale=rexScale, pivot=.58;
const cycle=scale*1.33/.62; // planted foot travels 1.33 model units in 62% of a stride
const up=new T.Vector3(0,1,0);
const clamp=T.MathUtils.clamp;
const heading=(delta:T.Vector3)=>Math.atan2(delta.x,delta.z);

function contactShadows(){
  const n=48, data=new Uint8Array(n*n*4);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const r=((x+.5)/n*2-1)**2+((y+.5)/n*2-1)**2;
    data[4*(y*n+x)+3]=Math.round(255*Math.max(0,1-r)**2.6);
  }
  const map=new T.DataTexture(data,n,n);
  map.needsUpdate=true;map.magFilter=map.minFilter=T.LinearFilter;
  function patch(w:number,d:number,opacity:number){
    const obj=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map,transparent:true,opacity,depthWrite:false}));
    obj.rotation.order='YXZ';obj.rotation.x=-Math.PI/2;obj.renderOrder=3;return obj;
  }
  return {body:patch(2.78,6.36,.32),feet:[patch(.57,1.005,.67),patch(.57,1.005,.67)]};
}

export function animateRex(asset:Pick<GLTF,'scene'|'animations'>, blocks:T.Box2[]){
  const route=rexRoute(blocks);
  const clip=asset.animations.find(c=>c.name==='Gehen');
  if(!clip||!route.length)throw Error('T-Rex: Gehanimation oder Rundweg fehlt.');
  const model=asset.scene, group=new T.Group(), body=new T.Group();
  group.name='T-Rex Studio · Tyrannosaurus rex';
  const shadow=contactShadows();
  group.add(body,shadow.body,...shadow.feet);
  model.scale.setScalar(scale);model.position.x=-pivot*scale;
  body.add(model);
  const tail:T.Object3D[]=[],feet:T.Object3D[]=[];
  let skull:T.Object3D|undefined,thorax:T.Object3D|undefined;
  let atlas:T.Object3D|undefined,neck:T.Object3D|undefined,jaw:T.Object3D|undefined;
  model.traverse(node=>{
    if(node.name.includes('Cranium'))skull=node;
    if(node.name.includes('Thorax'))thorax=node;
    if(node.name.includes('Caudal'))tail.push(node);
    if(node.name.includes('Cervical_08'))neck=node;
    if(node.name.includes('Atlas'))atlas=node;
    if(node.name.includes('Mandible'))jaw=node;
    if(node.name.startsWith('Fußzehen'))feet.push(node);
    if(node instanceof T.Mesh){
      node.receiveShadow=true;
      // The store bakes sun shadows on load. Use moving floor contacts below.
      node.castShadow=false;
    }
  });
  const hat=santaHat();
  skull?.add(hat.hat);
  // A soft contribution from the surrounding timber and the pale stone floor
  // keeps contours readable in candlelight, without adding any direct lights.
  const surfaces=new Set<T.MeshStandardMaterial>();
  model.traverse(o=>{if(o instanceof T.Mesh && o.material instanceof T.MeshStandardMaterial)surfaces.add(o.material);});
  for(const material of surfaces){
    material.customProgramCacheKey=()=>'rexBounce';
    material.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_maps>',`#include <lights_fragment_maps>
        float edgeLight=1.0-max(0.,dot(geometryNormal,geometryViewDir));
        float indirect=.093+.135*max(dot(geometryNormal,normalize(mat3(viewMatrix)*vec3(.3,1.,.4))),0.);
        irradiance+=PI*(indirect+.115*edgeLight*edgeLight)*vec3(1.,.846,.705);`);
    };
  }
  // Picking through the moving exhibit keeps every shelf accessible.
  group.raycast=()=>false;
  const mixer=new T.AnimationMixer(model);
  mixer.clipAction(clip).play();
  const turn=new T.Quaternion(),foot=new T.Vector3();
  const poseNodes=[...tail,thorax,neck,atlas,jaw].filter((n):n is T.Object3D=>!!n);
  const saved=poseNodes.map(n=>n.quaternion.clone());
  const state={distance:0,center:body.position,snout:new T.Vector3(),heading:0,look:0,coffee:false,dealer:false};
  let distance=0,steps=0;
  const bearing=(s:number,back:number,ahead:number)=>heading(route.sample(s+ahead).sub(route.sample(s-back)));
  function pose(){
    const facing=bearing(distance,.39,1.31);
    state.distance=distance;
    state.heading=facing;
    body.position.copy(route.sample(distance));
    body.rotation.y=facing+Math.PI/2;
    const phase=steps*2*Math.PI;
    // Restore the original keyframe before applying any additive joint offsets.
    poseNodes.forEach((node,i)=>node.quaternion.copy(saved[i]));
    mixer.setTime((steps%1)*clip!.duration);
    poseNodes.forEach((node,i)=>saved[i].copy(node.quaternion));
    hat.update(phase);
    const bend=clamp(angularGap(facing,bearing(distance+1.79,.65,1.04)),-.72,.72);
    // Look ahead with the crown, so the neck folds down before the pompom
    // passes the lintel and straightens only once the entire hat has cleared.
    const crown=route.sample(distance+2.10);
    const near=(x:number,z:number,r:number,fade:number)=>
      1-T.MathUtils.smootherstep(Math.hypot(crown.x-x,crown.z-z),r,r+fade);
    const duck=Math.max(.56*near(12.54,-2.36,1.32,1.45),near(0,thresholdZ,1.32,1.84),near(dealerGate.x,dealerGate.z,1.32,1.84),
      .27*near(5.55,1.75,1.2,1.64),.27*near(6,10,1.33,1.6));
    thorax?.rotateZ(.366*duck);
    neck?.rotateZ(.332*duck);
    atlas?.rotateZ(-.478*duck);
    const glance=.094*Math.sin(phase*.143)+.039*Math.sin(phase*.27);
    neck?.rotateY(bend*.59+glance*.4);
    atlas?.rotateY(bend*.37+glance*.6);
    atlas?.rotateZ(.038*Math.sin(phase*.17+.9));
    jaw?.rotateZ(.105*Math.pow(Math.max(0,Math.sin(phase*.132)),6));
    let current=facing;
    for(const [i,node] of tail.entries()){
      // Local axes inherit each predecessor's turn. The tip follows the old
      // direction of travel while the guided head is already in the next aisle.
      const desired=bearing(distance-(i+.95)*.405,.47,.47);
      const yaw=clamp(angularGap(current,desired)*.81,-.31,.31);
      node.quaternion.premultiply(turn.setFromAxisAngle(up,yaw));current+=yaw;
    }
    const p=body.position;
    shadow.body.position.set(p.x,.012,p.z);shadow.body.rotation.y=facing;
    body.updateMatrixWorld(true);
    // Keep the tracking shot aimed at the actual skull as the neck turns.
    if(skull)state.snout.set(-1.45,-.26,0).applyMatrix4(skull.matrixWorld);
    state.look=skull?heading(foot.copy(state.snout).sub(p)):facing;
    feet.forEach((node,i)=>{
      const s=shadow.feet[i];
      foot.set(-.26,0,0).applyMatrix4(node.matrixWorld);
      s.position.set(foot.x,.013,foot.z);
      s.rotation.y=facing;
      s.material.opacity=.69-.54*clamp((foot.y-.079)/.219,0,1);
    });
    state.coffee=Math.hypot(p.x,p.z-thresholdZ)<4.72;
    state.dealer=Math.hypot(p.x-dealerGate.x,p.z-dealerGate.z)<4.72;
  }
  function reset(zone:StoreZone){
    distance=route.start(zone);steps=0;pose();
  }
  function update(seconds:number){
    const bend=Math.abs(angularGap(state.heading,bearing(distance+.84,.32,.61)));
    const speed=(1.02+.056*Math.sin(steps*1.21))*(1-.36*clamp(bend,0,1));
    const ds=seconds*speed;
    steps+=ds/cycle;distance=(distance+ds)%route.length;
    pose();
  }
  reset('atrium');
  return {group,state,route,reset,update,dispose(){mixer.stopAllAction();mixer.uncacheRoot(model);}};
}

// A missing exhibit must never prevent customers from opening the store.
export function loadRexAsset(){
  return new GLTFLoader().loadAsync('/models/trex.glb').catch(error=>{
    console.warn('T-Rex Studio konnte nicht geladen werden.',error);
    return undefined;
  });
}
export function attachRex(asset:GLTF|undefined,blocks:T.Box2[]){
  if(!asset)return;
  try{return animateRex(asset,blocks);}
  catch(error){console.warn('T-Rex Studio konnte nicht geladen werden.',error);return undefined;}
}
