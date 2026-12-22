import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { RoomId, ShowroomController } from '../core/types';
import { buildConnectedAtelier } from './connected-atelier';
import { loadAtelierModels } from './product-models';
import { liftDisplay } from './dealership-scene';
import { atelierCanStand, atelierZone, doorOpening, dealerGate, thresholdZ, type AtelierZone } from './atelier-walk';
import { makeMaterials } from './materials';
import { buildRoom, type ProductAnchor, type RoomScene } from './scene';

export interface ShowroomOptions {
  room: RoomId;
  onSelectProduct: (productId: string) => void;
  onReady?: () => void;
  entrance?: 'counter' | 'electronics' | 'gate' | 'dealership' | 'lift';
  onZoneChange?: (zone: AtelierZone) => void;
  productLabels?: Record<string,string>;
  onProductsChange?: (ids:string[]) => void;
}

/** Renderer-independent commerce callback keeps the room reusable for other shops. */
export async function createShowroom(container: HTMLElement, options: ShowroomOptions): Promise<ShowroomController> {
  const initialModels = options.room === 'slow-coffee' ? await loadAtelierModels() : undefined;
  const renderer = new THREE.WebGLRenderer({antialias:true, alpha:false, powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.3;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.domElement.className = 'spatial-canvas';
  renderer.domElement.tabIndex = 0;
  renderer.domElement.setAttribute('aria-label','3D-Showroom: Ziehen zum Umsehen. Im Gehmodus mit W A S D oder den Pfeiltasten bewegen.');
  renderer.domElement.style.cssText = 'display:block;width:100%;height:100%;outline:none;touch-action:none;';
  container.append(renderer.domElement);

  const scene = new THREE.Scene(); scene.background = new THREE.Color('#dedbd1');
  scene.fog = new THREE.Fog('#dedbd1',24,45);
  const camera = new THREE.PerspectiveCamera(43,1,.05,70);
  const controls = new OrbitControls(camera,renderer.domElement);
  controls.enableDamping = true; controls.dampingFactor=.075;
  controls.minDistance=3.5; controls.maxDistance=15;
  controls.minPolarAngle=.22; controls.maxPolarAngle=Math.PI*.475;
  controls.minAzimuthAngle=-Math.PI*.42; controls.maxAzimuthAngle=Math.PI*.49;
  controls.enablePan=true; controls.maxTargetRadius=3;
  controls.zoomSpeed=.7; controls.rotateSpeed=.55;
  scene.add(new THREE.HemisphereLight('#fff6e5','#9b9588',2.5));
  const sunlight = new THREE.DirectionalLight('#fff1d5',4.3);
  sunlight.position.set(-3.5,7,4.2); sunlight.target.position.set(0,0,-1.5);
  sunlight.castShadow=true; sunlight.shadow.mapSize.set(2048,2048);
  sunlight.shadow.camera.left=-8; sunlight.shadow.camera.right=8;
  sunlight.shadow.camera.top=8; sunlight.shadow.camera.bottom=-8;
  sunlight.shadow.camera.near=.1; sunlight.shadow.camera.far=25;
  sunlight.shadow.normalBias=.025; sunlight.shadow.bias=-.0002;
  scene.add(sunlight,sunlight.target);
  const fill = new THREE.DirectionalLight('#c8def4',1.2); fill.position.set(6,4,0); scene.add(fill);

  const materials=makeMaterials();
  let studioEnvironment: THREE.WebGLRenderTarget | undefined;
  function lightRoom(id: RoomId) {
    const coffee = id === 'slow-coffee';
    if (coffee && !studioEnvironment) {
      const studio = new RoomEnvironment();
      const generator = new THREE.PMREMGenerator(renderer);
      studioEnvironment = generator.fromScene(studio, .045);
      generator.dispose(); studio.dispose();
    }
    scene.environment = coffee ? studioEnvironment!.texture : null;
    scene.environmentIntensity = coffee ? .38 : 1;
    if (coffee) sunlight.position.set(-4.4, 4.4, 1.8);
    else sunlight.position.set(-3.5, 7, 4.2);
    sunlight.intensity = coffee ? 3.5 : 4.3;
    renderer.toneMappingExposure = coffee ? 1.06 : 1.3;
  }
  const sharedMaterials=new Set<THREE.Material>(Object.values(materials).filter((value): value is THREE.MeshStandardMaterial => value instanceof THREE.Material));
  const hotspotLayer=document.createElement('div');
  hotspotLayer.className='spatial-hotspots';
  hotspotLayer.style.cssText='position:absolute;inset:0;pointer-events:none;overflow:hidden;';
  const style=document.createElement('style');
  style.textContent=`
    .spatial-hotspot{position:absolute;top:0;left:0;display:flex;align-items:center;gap:8px;border:0;padding:6px;background:transparent;color:#101113;font:500 11px Arial,sans-serif;cursor:pointer;pointer-events:auto;white-space:nowrap;will-change:transform}
    .spatial-hotspot-dot{width:27px;height:27px;display:grid;place-items:center;background:#ff642e;border:2px solid #fff;border-radius:50%;font-size:18px;line-height:1;box-shadow:0 3px 14px #10111333;transition:transform .15s}
    .spatial-hotspot-label{padding:7px 10px;background:#f4f4f0ed;border:1px solid #10111312;box-shadow:0 3px 14px #1011130a;backdrop-filter:blur(6px)}
    .spatial-hotspot:hover .spatial-hotspot-dot,.spatial-hotspot:focus-visible .spatial-hotspot-dot{transform:scale(1.13)}
    .spatial-hotspot:focus-visible{outline:2px solid #ff642e;outline-offset:2px;border-radius:2px}
    .spatial-hotspot-label{display:none;position:absolute;left:40px;pointer-events:none}
    .spatial-hotspot.flip .spatial-hotspot-label{left:auto;right:40px}
    .spatial-hotspot:is(:hover,:focus-visible){z-index:1}
    .spatial-hotspot:is(:hover,:focus-visible) .spatial-hotspot-label{display:block}
  `;
  container.append(style,hotspotLayer);
  let roomScene:RoomScene;
  let room=options.room;
  let mode:'orbit'|'walk'='orbit';
  let disposed=false;
  let animation=0;
  let sceneDirty=true, occlusionPending=true;
  const lastCamera=new THREE.Matrix4(), lastProjection=new THREE.Matrix4();
  const owningDialog=container.closest('dialog');
  let width=1,height=1;
  let yaw=0,pitch=-.03;
  let pointerStart:{x:number;y:number;id:number}|null=null;
  let dragging=false;
  let pointerTravel=0;
  let moveTarget:THREE.Vector3|null=null;
  let lookTarget:THREE.Vector3|null=null;
  let hotspots:{anchor:ProductAnchor;button:HTMLButtonElement;unobstructed:boolean}[]=[];
  let zone:AtelierZone='coffee';
  let opening=0, dealerOpening=0, selection=0, visibilityClock=0;
  let walkPose:{position:THREE.Vector3;yaw:number;pitch:number}|undefined;
  const keys=new Set<string>();
  const raycaster=new THREE.Raycaster();
  const pointer=new THREE.Vector2();
  const projected=new THREE.Vector3();
  const forward=new THREE.Vector3();
  const desired=new THREE.Vector3();

  function disposeRoom(old:RoomScene) {
    const geometries=new Set<THREE.BufferGeometry>();
    const localMaterials=new Set<THREE.Material>();
    old.group.traverse(object=>{
      if (object instanceof THREE.SpotLight) object.dispose();
      if(object instanceof THREE.Mesh) {
        geometries.add(object.geometry);
        const mats=Array.isArray(object.material)?object.material:[object.material];
        for(const material of mats) if(!sharedMaterials.has(material)) localMaterials.add(material);
      }
    });
    geometries.forEach(geometry=>geometry.dispose());
    const localTextures=new Set<THREE.Texture>();
    localMaterials.forEach(material=>{for(const value of Object.values(material))if(value instanceof THREE.Texture)localTextures.add(value);material.dispose();});
    localTextures.forEach(texture=>texture.dispose());
    scene.remove(old.group);
  }
  function mountRoom(id:RoomId, next:RoomScene) {
    if(roomScene) disposeRoom(roomScene);
    room=id; sceneDirty=true; lightRoom(id);
    roomScene=next; scene.add(roomScene.group);
    zone='coffee';opening=0;dealerOpening=0;walkPose=undefined;
    if (next.atelier) options.onZoneChange?.(zone);
    hotspotLayer.replaceChildren();
    hotspots=roomScene.anchors.map(anchor=>{
      const productLabel=options.productLabels?.[anchor.id]??anchor.label;
      const button=document.createElement('button');button.className='spatial-hotspot';button.type='button';
      button.setAttribute('aria-label',`${productLabel} ansehen`);
      button.dataset.productId=anchor.id;
      const dot=document.createElement('span');dot.className='spatial-hotspot-dot';dot.textContent='+';dot.setAttribute('aria-hidden','true');
      const label=document.createElement('span');label.className='spatial-hotspot-label';label.textContent=productLabel;
      button.append(dot,label);button.addEventListener('click',()=>options.onSelectProduct(anchor.id));
      hotspotLayer.append(button);return {anchor,button,unobstructed:true};
    });
    options.onProductsChange?.([...new Set(roomScene.anchors.map(anchor=>anchor.id))]);
    renderer.shadowMap.needsUpdate=true;
    resize();reset();
  }
  function sectionVisibility() {
    const sections=roomScene.atelier;
    sceneDirty=true;
    if (!sections) return;
    sections.coffee.visible=mode==='walk'?zone!=='dealership':zone==='coffee';
    sections.electronics.visible=mode==='walk'||zone==='electronics';
    sections.dealership.visible=mode==='walk'?zone!=='coffee':zone==='dealership';
    sections.door.group.visible=mode==='walk' && zone!=='dealership';
    sections.dealerDoor.group.visible=mode==='walk' && zone!=='coffee';
    renderer.shadowMap.needsUpdate=true;
    visibilityClock=0;
  }
  function changeZone(next:AtelierZone) {
    if (zone===next) return;
    zone=next; sectionVisibility();options.onZoneChange?.(zone);
  }
  function placeAtDealerEntrance() {
    // Inside the approach sensor on the retail side, beyond all three racks.
    camera.position.set(dealerGate.x+2.08,1.65,dealerGate.z);
    yaw=Math.PI/2; pitch=.275;
    keys.clear(); moveTarget=null; lookTarget=null; walkPose=undefined;
    changeZone('electronics'); updateWalkLook();
    visibilityClock=0;
  }
  function reset() {
    moveTarget=null;lookTarget=null;keys.clear();
    controls.maxTargetRadius=3;controls.maxDistance=15;controls.cursor.set(0,0,0);
    if (roomScene.atelier && mode==='walk') {
      if (options.entrance==='lift') {
        camera.position.set(liftDisplay.x + 4.6, 1.65, liftDisplay.z - 4.7);
        yaw = Math.atan2(camera.position.x - liftDisplay.x, camera.position.z - liftDisplay.z);
        pitch = -.065;
      } else if (options.entrance==='gate') {
        placeAtDealerEntrance();
      } else if (options.entrance==='dealership') {
        camera.position.set(dealerGate.x-3.15,1.65,dealerGate.z-.45);
        yaw=Math.PI/2+.065; pitch=-.07;
      } else if (options.entrance==='electronics') {
        camera.position.set(1.75,1.65,thresholdZ+1.6);
        yaw=Math.PI; pitch=-.083;
      } else {
        camera.position.set(.45,1.65,2.75);
        yaw=.075; pitch=-.075;
      }
      walkPose=undefined;
      changeZone(atelierZone(camera.position.z,camera.position.x));updateWalkLook();
    } else if (roomScene.atelier && zone==='dealership') {
      controls.maxDistance=18;controls.cursor.set(-16,1.1,dealerGate.z);
      camera.position.set(-12,3.45,dealerGate.z+5.8);controls.target.copy(controls.cursor);controls.update();
    } else if (roomScene.atelier && zone==='electronics') {
      controls.maxDistance=23;controls.cursor.set(0,1.05,11.5);
      camera.position.set(7.6,6.8,20.1);controls.target.copy(controls.cursor);controls.update();
    } else if (roomScene.atelier) {
      camera.position.set(3.9,3.65,7.4);controls.target.set(-.1,1.35,-1.2);controls.update();
    } else if(mode==='walk') {camera.position.set(.2,1.65,3.25);yaw=0;pitch=-.035;updateWalkLook();}
    else {camera.position.set(6.9,5.05,8.8);controls.target.set(-.3,.8,-.7);controls.update();}
    sectionVisibility();
  }
  function updateWalkLook() {camera.rotation.order='YXZ';camera.rotation.set(pitch,yaw,0);}
  function setView(view:'walk'|'orbit') {
    if (mode!==view) {
      if(roomScene.atelier && mode==='walk') walkPose={position:camera.position.clone(),yaw,pitch};
      mode=view;controls.enabled=view==='orbit';keys.clear();moveTarget=null;lookTarget=null;
      if(mode==='walk' && walkPose) {
        camera.position.copy(walkPose.position);yaw=walkPose.yaw;pitch=walkPose.pitch;
        updateWalkLook();sectionVisibility();
      } else reset();
    }
    renderer.domElement.style.cursor='grab';
    renderer.domElement.focus({preventScroll:true});
  }
  function canStand(x:number,z:number) {
    if(roomScene.atelier) return atelierCanStand(x,z,roomScene.collisions,opening,dealerOpening);
    if(x< -4.45||x>4.45||z< -3.75||z>3.75) return false;
    return !roomScene.collisions.some(rect=>rect.containsPoint(new THREE.Vector2(x,z)));
  }
  function walk(dx:number,dz:number) {
    // Subdivide touch steps too, so a tap cannot skip the thickness of a door or shelf.
    const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.1));
    for(let n=0;n<steps;n++) {
      const nx=camera.position.x+dx/steps,nz=camera.position.z+dz/steps;
      if(canStand(nx,camera.position.z)) camera.position.x=nx;
      if(canStand(camera.position.x,nz)) camera.position.z=nz;
    }
    if(roomScene.atelier) changeZone(atelierZone(camera.position.z,camera.position.x));
  }
  function pickRoots() {
    const sections=roomScene.atelier;
    if (!sections) return [roomScene.group];
    return mode==='orbit'?[sections[zone]]:[sections[zone],sections.door.group,sections.dealerDoor.group];
  }
  function move(direction:'forward'|'backward'|'left'|'right') {
    if(mode!=='walk') setView('walk');
    const distance=.5;
    if(direction==='forward') walk(-Math.sin(yaw)*distance,-Math.cos(yaw)*distance);
    if(direction==='backward') walk(Math.sin(yaw)*distance,Math.cos(yaw)*distance);
    if(direction==='left') walk(-Math.cos(yaw)*distance,Math.sin(yaw)*distance);
    if(direction==='right') walk(Math.cos(yaw)*distance,-Math.sin(yaw)*distance);
  }
  function selectAt(event:PointerEvent) {
    const rect=renderer.domElement.getBoundingClientRect();
    pointer.set(((event.clientX-rect.left)/rect.width)*2-1,-((event.clientY-rect.top)/rect.height)*2+1);
    raycaster.setFromCamera(pointer,camera);
    raycaster.far=Infinity;
    const hits=raycaster.intersectObjects(pickRoots(),true);
    for(const hit of hits) {
      let object:THREE.Object3D|null=hit.object;
      while(object&&object!==roomScene.group) {
        if(object.userData.productId) {options.onSelectProduct(object.userData.productId as string);return;}
        object=object.parent;
      }
      // Furniture selection must not pass through walls or other foreground objects.
      if(hit.distance>.05) return;
    }
  }
  function onPointerDown(event:PointerEvent) {
    if(event.button!==0) return;
    renderer.domElement.focus({preventScroll:true});
    pointerStart={x:event.clientX,y:event.clientY,id:event.pointerId};pointerTravel=0;dragging=true;
    moveTarget=null;lookTarget=null;
    if(mode==='walk') {renderer.domElement.setPointerCapture(event.pointerId);renderer.domElement.style.cursor='grabbing';}
  }
  function onPointerMove(event:PointerEvent) {
    if(!pointerStart||!dragging) return;
    const dx=event.clientX-pointerStart.x,dy=event.clientY-pointerStart.y;
    pointerTravel+=Math.abs(dx)+Math.abs(dy);
    if(mode==='walk') {yaw-=dx*.004;pitch=THREE.MathUtils.clamp(pitch-dy*.003,-1.1,1.05);updateWalkLook();}
    pointerStart.x=event.clientX;pointerStart.y=event.clientY;
  }
  function onPointerUp(event:PointerEvent) {
    if(!pointerStart) return;
    if(pointerTravel<6) selectAt(event);
    if(renderer.domElement.hasPointerCapture(event.pointerId))renderer.domElement.releasePointerCapture(event.pointerId);
    pointerStart=null;dragging=false;renderer.domElement.style.cursor='grab';
  }
  function onKeyDown(event:KeyboardEvent) {
    const target=event.target as HTMLElement|null;
    if(target?.matches('input,textarea,select')||target?.isContentEditable)return;
    if(mode!=='walk'||(!container.contains(target)&&(!owningDialog||target?.closest('dialog')!==owningDialog)))return;
    if(['w','a','s','d','arrowup','arrowleft','arrowdown','arrowright','shift'].includes(event.key.toLowerCase())) {event.preventDefault();keys.add(event.key.toLowerCase());moveTarget=null;}
  }
  function onKeyUp(event:KeyboardEvent){keys.delete(event.key.toLowerCase());}
  function onBlur(){keys.clear();pointerStart=null;dragging=false;}
  function resize(){
    sceneDirty=true;
    width=Math.max(container.clientWidth,1);height=Math.max(container.clientHeight,1);
    renderer.setSize(width,height,false);camera.aspect=width/height;
    camera.fov = room === 'slow-coffee' ? (camera.aspect < .85 ? 69 : 53) : 43;
    camera.updateProjectionMatrix();
  }
  const observer=new ResizeObserver(resize);observer.observe(container);
  renderer.domElement.addEventListener('pointerdown',onPointerDown);
  renderer.domElement.addEventListener('pointermove',onPointerMove);
  renderer.domElement.addEventListener('pointerup',onPointerUp);
  renderer.domElement.addEventListener('pointercancel',onBlur);
  window.addEventListener('keydown',onKeyDown);window.addEventListener('keyup',onKeyUp);window.addEventListener('blur',onBlur);
  renderer.domElement.addEventListener('blur',onBlur);
  const clock=new THREE.Clock();
  function syncPlayback() {
    if(disposed)return;
    const covered=Array.from(document.querySelectorAll('dialog:modal')).some(dialog=>dialog!==owningDialog);
    if(document.hidden || covered || (owningDialog && !owningDialog.open)) {
      cancelAnimationFrame(animation);animation=0;onBlur();return;
    }
    if(!animation) {
      clock.start();sceneDirty=true;visibilityClock=0;
      animation=requestAnimationFrame(animate);
    }
  }
  const dialogs=new MutationObserver(syncPlayback);
  dialogs.observe(document.documentElement,{subtree:true,attributes:true,attributeFilter:['open']});
  document.addEventListener('visibilitychange',syncPlayback);
  function animate() {
    if(disposed)return;
    animation=requestAnimationFrame(animate);
    const dt=Math.min(clock.getDelta(),.05);
    if(roomScene.atelier && mode==='walk') {
      const next=doorOpening(opening,camera.position.x,camera.position.z,dt);
      if(next!==opening) {opening=next;roomScene.atelier.door.setOpening(opening);sceneDirty=true;}
      const nextDealer=doorOpening(dealerOpening,camera.position.x,camera.position.z,dt,true);
      if(nextDealer!==dealerOpening) {dealerOpening=nextDealer;roomScene.atelier.dealerDoor.setOpening(dealerOpening);sceneDirty=true;}
    }
    if(mode==='orbit') {
      if(moveTarget&&lookTarget) {const blend=1-Math.exp(-dt*5);camera.position.lerp(moveTarget,blend);controls.target.lerp(lookTarget,blend);if(camera.position.distanceTo(moveTarget)<.015){moveTarget=null;lookTarget=null;}}
      controls.update();
    } else {
      let f=0,s=0;
      if(keys.has('w')||keys.has('arrowup'))f++;
      if(keys.has('s')||keys.has('arrowdown'))f--;
      if(keys.has('d')||keys.has('arrowright'))s++;
      if(keys.has('a')||keys.has('arrowleft'))s--;
      const distance=dt*(keys.has('shift')?3.2:1.8)/(f&&s?Math.SQRT2:1);
      if(f||s)walk((-Math.sin(yaw)*f+Math.cos(yaw)*s)*distance,(-Math.cos(yaw)*f-Math.sin(yaw)*s)*distance);
    }
    camera.updateMatrixWorld();
    const changed=sceneDirty || !lastCamera.equals(camera.matrixWorld) || !lastProjection.equals(camera.projectionMatrix);
    occlusionPending ||= changed;
    visibilityClock-=dt;
    const checkOcclusion=!!roomScene.atelier && occlusionPending && visibilityClock<=0;
    if(!changed && !checkOcclusion)return;
    camera.getWorldDirection(forward);
    if(checkOcclusion) {visibilityClock=.15;occlusionPending=false;}
    for(const spot of hotspots) {
      const {anchor,button}=spot;
      projected.copy(anchor.position).project(camera);
      desired.copy(anchor.position).sub(camera.position);
      const inView=(!roomScene.atelier || atelierZone(anchor.position.z,anchor.position.x)===zone) && forward.dot(desired)>0 && projected.z>-1 && projected.z<1 && Math.abs(projected.x)<.97 && Math.abs(projected.y)<.92;
      if(inView && checkOcclusion) {
        raycaster.set(camera.position,desired.clone().normalize());
        raycaster.far=Math.max(0,desired.length()-.075);
        const first=raycaster.intersectObjects(pickRoots(),true)[0];
        let obj:THREE.Object3D|null=first?.object??null;
        while(obj && obj!==anchor.object) obj=obj.parent;
        spot.unobstructed=!first||obj===anchor.object;
      }
      const visible=inView && spot.unobstructed;
      button.hidden=!visible;
      button.style.display=visible?'flex':'none';
      if(visible) {
        button.classList.toggle('flip',projected.x>0);
        button.style.transform=`translate(${(projected.x*.5+.5)*width-20}px,${(-projected.y*.5+.5)*height-20}px)`;
      }
    }
    if(changed) {
      renderer.render(scene,camera);
      lastCamera.copy(camera.matrixWorld);lastProjection.copy(camera.projectionMatrix);sceneDirty=false;
    }
  }
  mountRoom(room,room==='slow-coffee' ? buildConnectedAtelier(materials,...initialModels!) : buildRoom(room,materials));
  resize();syncPlayback();
  options.onReady?.();
  return {
    setRoom(id){
      const request=++selection;
      if(disposed||id===room)return;
      if(id!=='slow-coffee'){mountRoom(id,buildRoom(id,materials));return;}
      void loadAtelierModels().then(models=>{
        if(disposed||request!==selection){
          for (const model of models) if (model) disposeRoom({group:model,anchors:[],collisions:[]});
          return;
        }
        mountRoom(id,buildConnectedAtelier(materials,...models));
      }).catch(error=>console.warn('Kaffeeraum konnte nicht geladen werden.',error));
    },
    goToDealerEntrance(){
      if(disposed||!roomScene.atelier)return;
      setView('walk');placeAtDealerEntrance();
    },
    faceDoor(destination){
      if(disposed||!roomScene.atelier)return;
      setView('walk');
      const dealer = zone==='dealership' || (zone==='electronics' && destination==='dealership');
      const x = dealer ? dealerGate.x+(zone==='dealership'?.85:-.85) : 0;
      const z = dealer ? dealerGate.z : thresholdZ+(zone==='coffee'?.85:-.85);
      yaw=Math.atan2(camera.position.x-x,camera.position.z-z);pitch=-.04;updateWalkLook();
    },
    setView(view){if(!disposed)setView(view);},
    reset(){if(!disposed)reset();},
    focusProduct(id){
      if(disposed)return;
      const anchor=roomScene.anchors.find(a=>a.id===id);if(!anchor)return;
      if(mode==='walk') {mode='orbit';controls.enabled=true;}
      lookTarget=anchor.position.clone();
      moveTarget=anchor.position.clone().add(new THREE.Vector3(2.7,1.6,3.1));
    },
    move(direction){if(!disposed)move(direction);},
    dispose(){
      if(disposed)return;disposed=true;cancelAnimationFrame(animation);observer.disconnect();dialogs.disconnect();
      document.removeEventListener('visibilitychange',syncPlayback);controls.dispose();
      renderer.domElement.removeEventListener('pointerdown',onPointerDown);renderer.domElement.removeEventListener('pointermove',onPointerMove);renderer.domElement.removeEventListener('pointerup',onPointerUp);renderer.domElement.removeEventListener('pointercancel',onBlur);renderer.domElement.removeEventListener('blur',onBlur);
      window.removeEventListener('keydown',onKeyDown);window.removeEventListener('keyup',onKeyUp);window.removeEventListener('blur',onBlur);
      disposeRoom(roomScene);sharedMaterials.forEach(material=>material.dispose());materials.textures.forEach(texture=>texture.dispose());sunlight.shadow.map?.dispose();studioEnvironment?.dispose();renderer.dispose();renderer.forceContextLoss();
      renderer.domElement.remove();hotspotLayer.remove();style.remove();keys.clear();
    }
  };
}
