import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { setLoftLight } from './otto-loft';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
import { angularGap, approachHeading, pathHeading, WalkingVelocity } from './store-motion';
import type { LightScene } from './atrium-lighting';
import { electronicsEnd, southShops, southWall } from './store-plan';
import { storeCamera } from './store-shading';
import { polishedFloor, pixelDimensions } from './store-optics';
import { buildStore } from './store-scene';
import { dealerGate, doorOpening, thresholdZ } from './atelier-walk';
import { rexCamera } from './rex-camera';
import { walkable, routeBetween, zoneAt, views, doorView, gamingView, techGalleryView, liftView, type Point, type StoreZone } from './store-walk';
import type { ProductAnchor } from './scene';
import { byId } from '../data/store';
import './otto-viewer-hotspots.css';

type Destination = StoreZone | 'gaming';
const destinations = {...views,gaming:gamingView};
const entrances = { gaming:gamingView, tech:techGalleryView, lift:liftView, gate:doorView };
type View = 'walk' | 'orbit' | 'rex';
type Direction = 'forward' | 'backward' | 'left' | 'right';
interface StoreOptions {
  onSelect:(id:string)=>void;
  start:StoreZone;
  entrance?:'lift'|'gate'|'tech'|'gaming';
  onPosition:(x:number,z:number,yaw:number,zone:StoreZone)=>void;
  onGuide:(destination:Destination|'floor'|undefined,metres:number)=>void;
  onRex?:(x:number,z:number,visible:boolean)=>void;
  onResolution?:(ultra:boolean)=>void;
  onReady?:()=>void;
}

const eyeHeight=1.63;
const keysForWalk = new Set(['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright']);

function illuminate(scene: THREE.Scene, renderer: THREE.WebGLRenderer, source:THREE.DataTexture|null) {
  const generator = new THREE.PMREMGenerator(renderer);
  const studio = source ?? new RoomEnvironment();
  // Photograph of a shopping gallery, with broad skylights and warm pools of light.
  // Limit isolated hot pixels before filtering to prevent glitter on distant metal.
  if(source && source.type===THREE.HalfFloatType){
    const data=source.image.data as Uint16Array;
    const peak=THREE.DataUtils.toHalfFloat(96);
    for(let i=0;i<data.length;i+=4){
      const brightest=Math.max(data[i],data[i+1],data[i+2]);
      const scale=brightest<=peak?1:96/THREE.DataUtils.fromHalfFloat(brightest);
      const r=THREE.DataUtils.fromHalfFloat(data[i]),g=THREE.DataUtils.fromHalfFloat(data[i+1]),b=THREE.DataUtils.fromHalfFloat(data[i+2]);
      const luma=r*.21+g*.72+b*.07;
      data[i]=THREE.DataUtils.toHalfFloat((r*.48+.52*luma)*scale*1.07);
      data[i+1]=THREE.DataUtils.toHalfFloat((g*.48+.52*luma)*scale);
      data[i+2]=THREE.DataUtils.toHalfFloat((b*.48+.52*luma)*scale*.86);
    }
  }
  const environment = studio instanceof THREE.DataTexture
    ? generator.fromEquirectangular(studio) : generator.fromScene(studio,.04);
  generator.dispose();
  studio.dispose();
  scene.environment = environment.texture;
  scene.environmentRotation.y=.61;
  const background = new THREE.Color();
  scene.background = background;
  const sky = new THREE.HemisphereLight();
  const sun = new THREE.DirectionalLight();
  sun.target.position.set(14, 0, 3.2);
  sun.castShadow = true;
  const size=Math.min(renderer.capabilities.maxTextureSize, matchMedia('(pointer:coarse)').matches ? 2048 : 4096);
  sun.shadow.mapSize.set(size, size);
  Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 21, bottom: -21, near: .1, far: 93 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = .009;
  sun.shadow.bias = -.00012;
  scene.add(sky, sun, sun.target);

  const accents=[
    [19.9,2.56,10.48,19.84,1,10.53,6.6,1.10],
    [14.06,3.56,10.02,14.55,.97,10.26,16,.91],
    [17,7.74,-2.14,17,6.23,-4.37,17,1.10],
    [17,4.35,-4.96,17,1.21,-.37,32,.78]
  ].map(([x,y,z,tx,ty,tz,power,angle])=>{
    const lamp=new THREE.SpotLight('#ffdaae',power,8,angle,.87,2);
    lamp.position.set(x,y,z);
    lamp.target.position.set(tx,ty,tz);
    scene.add(lamp,lamp.target);
    return {lamp,power};
  });

  function setLight(mode:LightScene) {
    const candle=mode==='candle',evening=mode==='evening';
    for(const {lamp,power} of accents)lamp.intensity=candle?0:power*(evening?1.42:1);
    background.set(candle?'#161828':evening?'#5d647a':'#e3dace');
    sun.color.set(evening?'#93aac5':'#ffe4be');
    sun.intensity=candle?0:evening?.31:4.65;
    sun.position.set(22,evening?10:36,16);
    // The hemisphere is only diffuse bounce from the wood and terrazzo.
    sky.color.set(candle?'#ffcd99':evening?'#aeb9d1':'#fff4e8');
    sky.groundColor.set(candle?'#bd7956':evening?'#a38a73':'#9b816d');
    sky.intensity=candle?.246:evening?.47:.74;
    scene.environmentIntensity=candle?.059:evening?.19:.37;
    renderer.toneMappingExposure=candle?1.05:evening?1.07:.87;
    renderer.shadowMap.needsUpdate = true;
  }
  return { environment, setLight };
}

function disposeScene(scene: THREE.Object3D) {
  const materials = new Set<THREE.Material>();
  const geometry = new Set<THREE.BufferGeometry>();
  const textures = new Set<THREE.Texture>();
  scene.traverse(object => {
    if (object instanceof THREE.InstancedMesh) object.dispose();
    if (object instanceof THREE.Light) object.dispose();
    if (!(object instanceof THREE.Mesh)) return;
    geometry.add(object.geometry);
    for (const mat of Array.isArray(object.material) ? object.material : [object.material]) materials.add(mat);
  });
  for (const mat of materials) {
    for (const value of Object.values(mat)) if (value instanceof THREE.Texture) textures.add(value);
    mat.dispose();
  }
  geometry.forEach(g => g.dispose());
  textures.forEach(texture => texture.dispose());
}

export async function createStoreViewer(container: HTMLElement, options: StoreOptions) {
  const [room,hdr]=await Promise.all([
    buildStore(), new HDRLoader().loadAsync('/lighting/royal_esplanade_1k.hdr').catch(()=>null)
  ]);
  const group = room.group;
  const rex=room.rex;
  const follow=rex?rexCamera(room.collisions,rex.route):undefined;
  if (!container.isConnected||!container.closest('dialog')?.open) {
    hdr?.dispose();room.dispose();disposeScene(group);
    return;
  }
  const renderer = new THREE.WebGLRenderer({ antialias: false, depth:false, powerPreference: 'high-performance' });
  const gl=renderer.getContext();
  const maxEdge=Math.min(renderer.capabilities.maxTextureSize, gl.getParameter(gl.MAX_RENDERBUFFER_SIZE) as number);
  const supported=maxEdge>=3840;
  let ultra=supported && !matchMedia('(pointer:coarse)').matches;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  let explicitQuality=false, scaledForRex=false, slowFrames=0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const canvas = renderer.domElement;
  canvas.className = 'otto-loft-canvas';
  canvas.tabIndex = 0;
  canvas.setAttribute('aria-label', 'OTTO World. Ziehen zum Umsehen. Boden antippen oder mit WASD gehen.');
  const scene = new THREE.Scene();
  scene.add(group);
  const reflection=polishedFloor();
  scene.add(reflection);
  group.updateMatrixWorld(true);
  const lighting = illuminate(scene, renderer,hdr);
  const camera = new THREE.PerspectiveCamera(56, 1, .105, 85);
  camera.rotation.order = 'YXZ';
  const film=storeCamera(renderer,scene,camera);
  const orbit = new OrbitControls(camera, canvas);
  orbit.enabled = false;
  orbit.enablePan = false;
  orbit.enableDamping = true;
  orbit.dampingFactor = .15;
  orbit.rotateSpeed = .54;
  orbit.zoomSpeed = .7;

  const layer = document.createElement('div');
  layer.className = 'otto-loft-markers';
  container.append(canvas, layer);
  const markers = room.anchors.map(anchor => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'otto-loft-marker';
    button.dataset.productId = anchor.id;
    button.setAttribute('aria-label', (byId.get(anchor.id)?.name??anchor.label) + ' ansehen');
    button.hidden = true;
    const label = document.createElement('span');
    label.textContent = byId.get(anchor.id)?.name ?? anchor.label;
    button.append(label);
    button.addEventListener('click', () => options.onSelect(anchor.id));
    layer.append(button);
    return { anchor, button, visible: true };
  });
  const productRoots = new Map(room.anchors.map(anchor => [anchor.object as THREE.Object3D, anchor.id]));
  function productOf(object: THREE.Object3D | null): string | undefined {
    while (object && object !== group) {
      // The same item can also be selected via its price ticket or transparent hit area.
      const id = productRoots.get(object) ?? object.userData.productId;
      if (id && byId.has(id)) return id as string;
      object = object.parent;
    }
  }

  let current=options.start;
  let opening=0, dealerOpening=0;
  let route:Point[]=[];
  let destination:Destination|'floor'|undefined;
  let savedPose:{pos:THREE.Vector3;rot:THREE.Euler}|undefined;
  const targetRing=new THREE.Mesh(new THREE.RingGeometry(.19,.235,48),new THREE.MeshBasicMaterial({color:'#e80023',side:THREE.DoubleSide,toneMapped:false}));
  targetRing.rotation.x=-Math.PI/2;targetRing.visible=false;scene.add(targetRing);
  const angles = new THREE.Spherical();
  const ray = new THREE.Raycaster();
  const vector = new THREE.Vector3();
  const point = new THREE.Vector2();
  const keys = new Set<string>();
  const velocity=new WalkingVelocity();
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
  let pad:Direction|undefined, tapTime=0, padHeld=false;
  let stride=0, guideSpeed=0;
  let finalLook:{yaw:number;pitch:number}|undefined;
  const dialog = container.closest('dialog');
  let width = 1, height = 1;
  let mode: View = 'walk';
  let rexFrame: ReturnType<typeof setTimeout> | undefined;
  let previousRexTime=0;
  let paused=false, exhibit=!reducedMotion.matches;
  function showRex(active:boolean){
    exhibit=active;
    requestFrame();
  }
  function pauseRex(value:boolean){
    paused=value;previousRexTime=0;requestFrame();
  }
  let disposed = false, firstFrame = true;
  let frame = 0, previousTime = 0, lastVisibilityCheck = -Infinity;
  let lightScene:LightScene='candle';
  let candleFrame: ReturnType<typeof setTimeout> | undefined;
  let settling: ReturnType<typeof setTimeout> | undefined;
  let gesture: { id: number; x: number; y: number; distance: number } | null = null;
  let multipleTouches = false;
  const pointers = new Set<number>();

  function requestFrame() {
    if (!disposed && !frame && !document.hidden && (!dialog || dialog.open)) frame = requestAnimationFrame(draw);
  }

  function lineOfSight(from: THREE.Vector3, anchor: ProductAnchor) {
    vector.subVectors(anchor.position, from);
    const distance = vector.length();
    ray.set(from, vector.normalize());
    ray.far = Math.max(0, distance - .08);
    const hit = ray.intersectObject(group, true)[0];
    return !hit || productOf(hit.object) === anchor.id;
  }

  function projectMarkers(checkVisibility: boolean) {
    const occupied:{x:number;y:number;id:string}[]=[];
    for (const marker of markers.sort((a,b)=>a.anchor.position.distanceToSquared(camera.position)-b.anchor.position.distanceToSquared(camera.position))) {
      const { anchor, button } = marker;
      vector.copy(anchor.position).project(camera);
      const x = (vector.x + 1) * width / 2;
      const y = (1 - vector.y) * height / 2;
      const inFrame = anchor.position.distanceToSquared(camera.position) < (anchor.id==='otto-sofa'?225:115) && vector.z > -1 && vector.z < 1 && x > 17 && x < width - 17 && y > 17 && y < height - 17;
      if (inFrame && checkVisibility) marker.visible = lineOfSight(camera.position, anchor);
      button.hidden = !inFrame || !marker.visible;
      if (!button.hidden && occupied.some(p=>p.id===anchor.id || Math.hypot(p.x-x,p.y-y)<43)) button.hidden=true;
      if (!button.hidden) occupied.push({x,y,id:anchor.id});
      if (!button.hidden) button.style.transform = 'translate(' + Math.round(x - 22) + 'px,' + Math.round(y - 22) + 'px)';
    }
  }

  function canStand(x: number, z: number) {
    return walkable(x,z,room.collisions,opening,dealerOpening);
  }

  function cancelRoute(){
    guideSpeed=0;finalLook=undefined;
    route=[];destination=undefined;targetRing.visible=false;options.onGuide(undefined,0);
  }
  function guide(to:Point,label:Destination|'floor'){
    if(mode!=='walk')return;
    const steps=routeBetween([camera.position.x,camera.position.z],to,room.collisions);
    if(!steps.length)return;
    clearMotion();
    guideSpeed=0;finalLook=undefined;
    route=steps;destination=label;
    targetRing.position.set(to[0],.035,to[1]);targetRing.visible=true;
    canvas.focus({preventScroll:true});
    requestFrame();
  }
  function walkTo(zone:Destination){
    const [x,z]=destinations[zone];
    guide([x,z],zone);
  }
  function advance(dt:number){
    if(!destination)return;
    const pos=camera.position;
    if(finalLook){
      camera.rotation.y=approachHeading(camera.rotation.y,finalLook.yaw,dt);
      camera.rotation.x=approachHeading(camera.rotation.x,finalLook.pitch,dt);
      if(Math.abs(angularGap(camera.rotation.y,finalLook.yaw))<.003 && Math.abs(camera.rotation.x-finalLook.pitch)<.003)cancelRoute();
      requestFrame();
      return;
    }
    const [tx,tz]=route[0];
    const x=pos.x,z=pos.z;
    const dx=tx-x,dz=tz-z,dist=Math.hypot(dx,dz);
    const metres=route.reduce((total,p,i)=>i===0?total:total+Math.hypot(p[0]-route[i-1][0],p[1]-route[i-1][1]),dist);
    const yaw=pathHeading(x,z,route);
    if(metres>.04)camera.rotation.y=approachHeading(camera.rotation.y,yaw,dt);
    camera.rotation.x=approachHeading(camera.rotation.x,-.075,dt);
    const turn=Math.abs(angularGap(camera.rotation.y,yaw));
    const cruising=destination==='floor'?2.74:3.34;
    const target=Math.min(cruising,Math.sqrt(9*metres))*THREE.MathUtils.smoothstep(1.75-turn,0,1.22);
    guideSpeed+=(target-guideSpeed)*(1-Math.exp(-8*dt));
    const amount=Math.min(guideSpeed*dt,dist);
    const parts=Math.max(1,Math.ceil(amount/.08));
    for(let i=1;i<=parts;i++){
      const t=amount*i/parts/Math.max(.00001,dist);
      const nx=x+t*dx,nz=z+t*dz;
      if(!canStand(nx,nz))break;
      pos.x=nx;pos.z=nz;
    }
    options.onGuide(destination,Math.ceil(metres));
    if(Math.hypot(tx-pos.x,tz-pos.z)<.012 && canStand(tx,tz)){
      pos.x=tx;pos.z=tz;
      route.shift();
      if(!route.length){
        if(destination==='floor')cancelRoute();
        else{
          const [, ,cx,cz,cy]=destinations[destination];
          finalLook={yaw:Math.atan2(tx-cx,tz-cz),pitch:Math.atan2(cy-eyeHeight,Math.hypot(tx-cx,tz-cz))};
          targetRing.visible=false;
          options.onGuide(undefined,0);
        }
      }
    }
    requestFrame();
  }

  function step(forward: number, sideways: number, distance: number) {
    const yaw = camera.rotation.y;
    const norm = Math.hypot(forward, sideways);
    if (!norm) return;
    const dx = (sideways * Math.cos(yaw) - forward * Math.sin(yaw)) * distance / norm;
    const dz = (-forward * Math.cos(yaw) - sideways * Math.sin(yaw)) * distance / norm;
    const steps = Math.max(1, Math.ceil(distance / .09));
    for (let i = 0; i < steps; i++) {
      if (canStand(camera.position.x + dx / steps, camera.position.z)) camera.position.x += dx / steps;
      if (canStand(camera.position.x, camera.position.z + dz / steps)) camera.position.z += dz / steps;
    }
  }

  function draw(time: number) {
    frame = 0;
    if(!firstFrame && document.querySelector('dialog[open]:not(#tour)')){
      // Do not run two full-resolution WebGL scenes behind the product sheet.
      previousRexTime=0;
      if(!rexFrame)rexFrame=setTimeout(()=>{rexFrame=undefined;requestFrame();},160);
      return;
    }
    const dt = Math.max(.001,Math.min((time - previousTime) / 1000, .08));
    // On slow GPUs, avoid replaying the follow shot in slow motion. Ignore
    // isolated upload/compilation spikes and honour an explicit 4K selection.
    if(mode==='rex' && ultra && !explicitQuality && !paused && previousRexTime){
      slowFrames=Math.max(0,slowFrames+(dt>1/24 ? 1 : -2));
      if(slowFrames>=24){
        scaledForRex=true;ultra=false;
        options.onResolution?.(false);
        resize();
      }
    }
    const beforeX=camera.position.x, beforeZ=camera.position.z;
    previousTime = time;
    const rexActive=rex && (exhibit || mode==='rex');
    if(rex){
      const seconds=previousRexTime?Math.min(mode==='rex'?.08:.4,(time-previousRexTime)/1000):0;
      previousRexTime=time;
      if(rexActive && !paused)rex.update(seconds);
      const {center,look}=rex.state;
      if(mode==='rex')follow?.update(camera,center,look,dt,rex.state.distance,rex.state.snout);
      // Avoid looking through the rib cage while freely walking across its path.
      const distance=camera.position.distanceToSquared(center)-camera.position.y**2;
      rex.group.visible=!!rexActive && (mode==='rex'||
        (distance>.94**2 && camera.position.distanceToSquared(rex.state.snout)>1.38**2));
      options.onRex?.(center.x,center.z,!!rexActive);
      if(rexActive && !paused){
        if(mode==='rex' || distance<13**2)requestFrame();
        else if(!rexFrame)rexFrame=setTimeout(()=>{rexFrame=undefined;requestFrame();},240);
      }
    }
    const {x,z}=camera.position;
    const atCoffee=mode==='rex' && Math.hypot(x,z-thresholdZ)<3.75;
    const atDealer=mode==='rex' && Math.hypot(x-dealerGate.x,z-dealerGate.z)<3.75;
    const a=atCoffee || (rexActive && rex.state.coffee)?doorOpening(opening,0,thresholdZ,dt):doorOpening(opening,x,z,dt);
    const b=atDealer || (rexActive && rex.state.dealer)?doorOpening(dealerOpening,dealerGate.x,dealerGate.z,dt,true):doorOpening(dealerOpening,x,z,dt,true);
    if(a!==opening||b!==dealerOpening) {
      opening=a;dealerOpening=b;
      room.door.setOpening(a);room.dealerDoor.setOpening(b);requestFrame();
    }
    if(mode==='walk' && destination)advance(dt);
    const front = Number(keys.has('w') || keys.has('arrowup') || pad==='forward') - Number(keys.has('s') || keys.has('arrowdown') || pad==='backward');
    const side = Number(keys.has('d') || keys.has('arrowright') || pad==='right') - Number(keys.has('a') || keys.has('arrowleft') || pad==='left');
    if(mode==='walk'){
      if(!destination){
        const distance=velocity.update(front,side,dt);
        if(distance>0){
          step(velocity.forward,velocity.right,distance);
          requestFrame();
        }
      }
      tapTime=Math.max(0,tapTime-dt);
      if(!padHeld && tapTime===0)pad=undefined;
      const travelled=Math.hypot(camera.position.x-beforeX,camera.position.z-beforeZ);
      stride+=travelled;
      const lift=travelled>0 && !reducedMotion.matches ? .012*Math.sin(stride*8.15) : 0;
      camera.position.y+=(eyeHeight+lift-camera.position.y)*(1-Math.exp(-14*dt));
      if(travelled===0 && Math.abs(eyeHeight-camera.position.y)>.0005)requestFrame();
    }else if(mode==='orbit' && keys.size){
      angles.setFromVector3(vector.subVectors(camera.position, orbit.target));
      angles.theta += side * dt * .8;
      angles.phi -= front * dt * .65;
      camera.position.copy(orbit.target).add(vector.setFromSpherical(angles));
      requestFrame();
    }
    if (mode === 'orbit') orbit.update();
    // In portrait, open up the lens at the workshop entrance to include
    // both sides of the comparison. Ease back to the walking lens in the aisle.
    const fov=walkFov();
    if(camera.fov!==fov){camera.fov=fov;camera.updateProjectionMatrix();lastVisibilityCheck=-Infinity;}
    camera.updateMatrixWorld();
    if(mode!=='orbit'){
      const {x,z}=mode==='rex' && rex?rex.state.center:camera.position;
      current=zoneAt(x,z);
      options.onPosition(x,z,camera.rotation.y,current);
    }
    room.cull(camera,renderer.shadowMap.needsUpdate);
    const check = time - lastVisibilityCheck >= 150;
    if (check) {
      lastVisibilityCheck = time;
      clearTimeout(settling); settling = undefined;
    } else if (!settling) {
      // Recheck occlusion once the camera settles, without a perpetual render loop.
      settling = setTimeout(() => { settling = undefined; lastVisibilityCheck = -Infinity; requestFrame(); }, 155);
    }
    if(mode!=='rex')projectMarkers(check);
    if(lightScene==='candle'){
      room.updateCandles(reducedMotion.matches?0:time/1000);
      // The stationary camera needs just enough updates to let the wicks breathe.
      // Moving and dragging still render on every requested animation frame.
      if(!frame && !candleFrame && !reducedMotion.matches && camera.position.x>4.5 && camera.position.z>-6){
        candleFrame=setTimeout(()=>{candleFrame=undefined;requestFrame();},82);
      }
    }
    renderView();
    if (firstFrame) { firstFrame = false; options.onReady?.(); }
  }

  function renderView(){
    const {x,z}=camera.position;
    reflection.visible=x>5.5 && z>-5.3 && z<19;
    film.render();
  }

  function clearMotion() {
    keys.clear();
    pad=undefined;tapTime=0;padHeld=false;velocity.clear();
    gesture = null;
    pointers.clear();
    multipleTouches = false;
  }

  function setPose(view:typeof views.atrium) {
    const [x,z,tx,tz,ty]=view;
    camera.position.set(x,eyeHeight,z);
    camera.lookAt(tx,ty,tz);
  }
  function overview(){
    const gaming=current==='electronics' && camera.position.z>=electronicsEnd;
    const [x,z,tx,tz,ty]=gaming?gamingView:views[current];
    const height=current==='atrium'||current==='kitchen'?4.26:2.63;
    camera.position.set(x,height,z);
    orbit.target.set(tx,ty,tz);
    if(current==='atrium')orbit.target.set(17,1.3,5);
    const radius=orbit.target.distanceTo(camera.position);
    const bearing=Math.atan2(x-orbit.target.x,z-orbit.target.z);
    const elevation=current==='atrium'?.47:Math.asin(Math.min(.97,(height+.69-ty)/radius));
    orbit.minAzimuthAngle=bearing-.35;orbit.maxAzimuthAngle=bearing+.35;
    orbit.minPolarAngle=Math.PI/2-elevation;orbit.maxPolarAngle=Math.PI/2-.05;
    orbit.minDistance=radius*(gaming?.68:.53); orbit.maxDistance=radius*1.04;
    orbit.update();
  }
  function reset(){
    if(disposed)return;
    clearMotion();cancelRoute();
    // Start the animal in the atrium instead of across the coffee bar sightline.
    rex?.reset(mode==='rex'?options.start:'atrium');previousRexTime=0;
    if(mode==='rex')follow?.reset();
    else if(mode==='walk'){
      current=options.start;
      setPose(options.entrance?entrances[options.entrance]:views[current]);
    }else overview();
    lastVisibilityCheck=-Infinity;
    requestFrame();
  }
  function visit(place:StoreZone) {
    cancelRoute();clearMotion();current=place;
    options.start=place; options.entrance=undefined;
    setPose(views[place]);lastVisibilityCheck=-Infinity;requestFrame();
    canvas.focus({preventScroll:true});
  }
  function setView(view:View){
    if(mode===view||disposed||(!rex&&view==='rex'))return;
    if(mode==='walk')savedPose={pos:camera.position.clone(),rot:camera.rotation.clone()};
    clearMotion();cancelRoute();
    mode=view;orbit.enabled=mode==='orbit';
    slowFrames=0;
    if(scaledForRex){
      scaledForRex=false;ultra=true;
      options.onResolution?.(true);
      resize();
    }
    if(orbit.enabled)overview();
    else if(mode==='rex')follow?.reset();
    else if(savedPose){
      camera.position.copy(savedPose.pos);camera.rotation.copy(savedPose.rot);
    }
    layer.hidden=mode==='rex'||!!dialog?.classList.contains('clean');
    canvas.setAttribute('aria-label',mode==='rex'?'T-Rex folgen. Ziehen zum Ändern der Perspektive.':
      orbit.enabled?'Übersicht. Durch Ziehen drehen, mit zwei Fingern zoomen.':'OTTO World. Ziehen zum Umsehen. Boden antippen oder mit WASD gehen.');
    lastVisibilityCheck=-Infinity;requestFrame();
  }

  function setLight(mode:LightScene) {
    if(disposed)return;
    lightScene=mode;
    clearTimeout(candleFrame);candleFrame=undefined;
    room.setLight(mode);
    lighting.setLight(mode);
    setLoftLight(room.loft,mode);
    requestFrame();
  }

  function move(direction:Direction,hold=false) {
    if(disposed)return;
    setView('walk');cancelRoute();
    pad=direction;padHeld=hold;tapTime=.165;
    requestFrame();
  }
  function stopMove(){
    padHeld=false;
    if(tapTime<=0)pad=undefined;
  }

  function focusProduct(id: string) {
    const candidates=room.anchors.filter(item=>item.id===id);
    const anchor=candidates.sort((a,b)=>a.position.distanceTo(camera.position)-b.position.distanceTo(camera.position))[0];
    if (disposed || !anchor) return;
    setView('walk');cancelRoute();clearMotion();
    const box = new THREE.Box3().setFromObject(anchor.object);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const fit = Math.max(size.y, Math.hypot(size.x, size.z) / camera.aspect);
    const radius = THREE.MathUtils.clamp(fit * .54 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) + .5, 1.4, 4.6);
    // Inspect from the visitor's side when possible, preferring a clear, reachable patch of floor.
    const bearing = id.startsWith('cod-') ? anchor.object.rotation.y :
      Math.atan2(camera.position.x - center.x, camera.position.z - center.z);
    const candidate = new THREE.Vector3();
    const position = camera.position.clone();
    let found = false;
    for (const factor of [1, .8, 1.25]) {
      for (const offset of [0, .35, -.35, .72, -.72, 1.2, -1.2, 1.8, -1.8, Math.PI]) {
        candidate.set(center.x + Math.sin(bearing + offset) * radius * factor, eyeHeight, center.z + Math.cos(bearing + offset) * radius * factor);
        if (canStand(candidate.x, candidate.z) && lineOfSight(candidate, anchor)) {
          position.copy(candidate); found = true; break;
        }
      }
      if (found) break;
    }
    camera.position.copy(position);
    camera.lookAt(center);
    canvas.focus({preventScroll:true});
    lastVisibilityCheck = -Infinity;
    requestFrame();
  }

  function selectAt(x: number, y: number) {
    const rect = canvas.getBoundingClientRect();
    point.set((x - rect.left) / rect.width * 2 - 1, 1 - (y - rect.top) / rect.height * 2);
    ray.far = camera.far;
    ray.setFromCamera(point, camera);
    const hit = ray.intersectObject(group, true)[0];
    const id = hit && productOf(hit.object);
    if(id){cancelRoute();options.onSelect(id);return;}
    if(mode==='walk' && hit && hit.point.y<.09 && hit.point.y>-.09)guide([hit.point.x,hit.point.z],'floor');
  }

  const events = new AbortController();
  const { signal } = events;
  canvas.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    cancelRoute(); pointers.add(e.pointerId);
    if (pointers.size > 1) { multipleTouches = true; return; }
    canvas.focus({ preventScroll: true });
    gesture = { id: e.pointerId, x: e.clientX, y: e.clientY, distance: 0 };
    if (mode !== 'orbit') canvas.setPointerCapture(e.pointerId);
  }, { signal });
  canvas.addEventListener('pointermove', e => {
    if (gesture?.id !== e.pointerId) return;
    const dx = e.clientX - gesture.x, dy = e.clientY - gesture.y;
    gesture.distance += Math.hypot(dx, dy);
    gesture.x = e.clientX; gesture.y = e.clientY;
    if(mode==='rex' && !multipleTouches){follow?.drag(dx,dy);requestFrame();return;}
    if (mode !== 'walk' || multipleTouches) return;
    camera.rotation.y -= dx * .0035;
    camera.rotation.x = THREE.MathUtils.clamp(camera.rotation.x - dy * .0035, -1.2, 1.13);
    requestFrame();
  }, { signal });
  canvas.addEventListener('pointerup', e => {
    pointers.delete(e.pointerId);
    const tap = !multipleTouches && gesture?.id === e.pointerId && gesture.distance < 6;
    if (gesture?.id === e.pointerId) gesture = null;
    if (pointers.size === 0) multipleTouches = false;
    if (tap && mode!=='rex') selectAt(e.clientX, e.clientY);
  }, { signal });
  canvas.addEventListener('pointercancel', clearMotion, { signal });
  canvas.addEventListener('blur', clearMotion, { signal });
  window.addEventListener('blur', clearMotion, { signal });
  window.addEventListener('keydown', e => {
    const target = e.target as HTMLElement | null;
    if (!keysForWalk.has(e.key.toLowerCase()) || !target || e.altKey || e.ctrlKey || e.metaKey) return;
    if (!(container.contains(target) || (dialog && target.closest('dialog') === dialog)) || target.matches('input,textarea,select') || target.isContentEditable) return;
    e.preventDefault(); cancelRoute(); keys.add(e.key.toLowerCase()); requestFrame();
  }, { signal });
  window.addEventListener('keyup', e => { if(keys.delete(e.key.toLowerCase()))requestFrame(); }, { signal });
  reducedMotion.addEventListener('change',()=>{
    if(reducedMotion.matches)showRex(false);
    requestFrame();
  },{signal});
  document.addEventListener('visibilitychange', () => {
    previousRexTime=0;
    if (document.hidden) clearMotion(); else requestFrame();
  }, { signal });

  function walkFov(){
    // The first row of seats is close to the entrance. Widen smoothly while passing through it.
    if(mode==='walk' && Math.abs(camera.position.x)<6 && camera.position.z>electronicsEnd-2.5){
      const blend=1-THREE.MathUtils.smootherstep(Math.abs(camera.position.z-gamingView[1]),.5,3.18);
      const normal=camera.aspect<.85?76:camera.aspect<1.32?69:56;
      return THREE.MathUtils.lerp(normal,THREE.MathUtils.clamp(2*Math.atan(.97/camera.aspect)*180/Math.PI,normal,107),blend);
    }
    if(camera.aspect>=.85)return camera.aspect<1.32?69:56;
    if(mode!=='walk')return 76;
    const distance=Math.hypot(camera.position.x-southShops.tools,camera.position.z-southWall-.38);
    const wide=THREE.MathUtils.clamp(2*Math.atan(.51/camera.aspect)*180/Math.PI,76,108);
    return THREE.MathUtils.lerp(wide,76,THREE.MathUtils.smootherstep(distance,.46,2.68));
  }
  function resize() {
    width = Math.max(container.clientWidth, 1);
    height = Math.max(container.clientHeight, 1);
    const [w,h]=pixelDimensions(width,height,ultra,scaledForRex?Math.min(window.devicePixelRatio||1,1.25):window.devicePixelRatio||1,maxEdge);
    if(w!==canvas.width || h!==canvas.height)renderer.setSize(w,h,false);
    camera.aspect = width / height;
    camera.fov=walkFov();
    camera.updateProjectionMatrix();
    lastVisibilityCheck = -Infinity;
    requestFrame();
  }
  function setUltra(active:boolean) {
    explicitQuality=true;
    scaledForRex=false;
    ultra=supported && active;
    resize();
  }
  function saveFrame() {
    if(disposed || !supported)return;
    const previous=reflection.visible;
    try{
      camera.aspect=16/9;
      camera.fov=56;
      camera.updateProjectionMatrix();
      renderer.setSize(3840,2160,false);
      room.cull(camera,renderer.shadowMap.needsUpdate);
      renderView();
      // Capture the WebGL framebuffer synchronously, before returning to the display dimensions.
      canvas.toBlob(blob=>{
        if(!blob)return;
        const link=document.createElement('a');
        link.href=URL.createObjectURL(blob);
        link.download='OTTO-World-4K.jpg';
        link.click();
        setTimeout(()=>URL.revokeObjectURL(link.href),30000);
      },'image/jpeg',.97);
    }finally{
      reflection.visible=previous;
      resize();
    }
  }
  function assetsChanged() { renderer.shadowMap.needsUpdate = true; requestFrame(); }
  const observer = new ResizeObserver(resize);
  observer.observe(container);
  orbit.addEventListener('change', requestFrame);
  group.addEventListener('assetsready', assetsChanged);
  renderer.shadowMap.needsUpdate = true;
  setLight('candle');
  reset();
  resize();

  return {
    hasRex:!!rex,showRex,pauseRex,get rexVisible(){return exhibit;},
    setUltra, saveFrame, supported, get ultra(){return ultra;},
    reset, setView, move, stopMove, focusProduct, setLight, walkTo, visit, cancelRoute,
    toggleMarkers(show:boolean){layer.hidden=!show||mode==='rex';},
    dispose() {
      if (disposed) return;
      disposed = true;
      cancelAnimationFrame(frame);clearTimeout(rexFrame);
      clearTimeout(candleFrame);
      clearTimeout(settling);
      events.abort();
      observer.disconnect();
      group.removeEventListener('assetsready', assetsChanged);
      orbit.removeEventListener('change', requestFrame);
      orbit.dispose();
      lighting.environment.dispose();
      film.dispose();
      room.dispose();
      scene.remove(reflection);
      reflection.geometry.dispose();
      reflection.dispose();
      disposeScene(scene);
      renderer.dispose();
      renderer.forceContextLoss();
      layer.remove();
      canvas.remove();
    },
  };
}
