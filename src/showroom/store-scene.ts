import * as T from 'three';
import { candleArrangement, displayLighting, type LightScene } from './atrium-lighting';
import { addShopLights } from './store-illumination';
import { buildOttoLoft } from './otto-loft';
import { buildConnectedAtelier } from './connected-atelier';
import { loadAtelierModels } from './product-models';
import { makeMaterials } from './materials';
import { buildArchitecture } from './flagship-architecture';
import { storeDisplays } from './store-displays';
import { loadRexAsset, attachRex } from './rex';
import { chainsaws } from '../data/boutiques';
import { stihlModel } from './stihl-models';
import { southShop } from './south-shops';
import { treeSite, southShops, electronicsEnd } from './store-plan';
import { christmasTree } from './christmas-tree';
import { dressStore } from './festive-decor';
import { loftOrigin } from './store-walk';

export async function buildStore(){
  const sawModels=chainsaws.map(async ({id})=>{
    try{return await stihlModel(id,false);}
    catch(error){console.warn('Ersatzansicht für '+id,error);return null;}
  });
  const [models,rexAsset,saws]=await Promise.all([loadAtelierModels(),loadRexAsset(),Promise.all(sawModels)]);
  const materials=makeMaterials();
  const core=buildConnectedAtelier(materials,...models);
  const loft=buildOttoLoft();
  const [dx,dz]=loftOrigin;
  loft.group.position.set(dx,0,dz);
  for(const a of loft.anchors)a.position.add(loft.group.position);
  for(const b of loft.collisions)b.translate(new T.Vector2(dx,dz));
  const gallery=storeDisplays(materials);
  const group=new T.Group<T.Object3DEventMap & {assetsready:{}}>();
  const architecture=buildArchitecture();
  const tools=southShop('tools',materials,saws),perfume=southShop('perfume',materials);
  const fir=christmasTree();
  fir.position.set(treeSite.x,0,treeSite.z);
  // Rounded collision footprint, including visitor clearance and wrapped gifts.
  for(const [w,d] of [[treeSite.radius+.22,1.05],[1.05,treeSite.radius+.22],[1.78,1.78]]){
    gallery.collisions.push(new T.Box2(new T.Vector2(treeSite.x-w,treeSite.z-d),new T.Vector2(treeSite.x+w,treeSite.z+d)));
  }
  group.add(core.group,loft.group,architecture,gallery.group,tools.group,perfume.group,fir);
  dressStore(group,core.atelier!,loft.group,tools.group,perfume.group);
  // Interior ceilings stop the glazed atrium's sun shadows at the department walls.
  const ceiling=new T.MeshBasicMaterial({side:T.DoubleSide,shadowSide:T.DoubleSide,colorWrite:false,depthWrite:false});
  for(const [x,z,y,w,d] of [[0,(4.3+electronicsEnd)/2,4.14,12,electronicsEnd-4.3],[0,0,4.14,10,8.6],[17,-9.72,4.68,13,10]]){
    const shade=new T.Mesh(new T.PlaneGeometry(w,d),ceiling);
    shade.position.set(x,y,z);shade.rotation.x=-Math.PI/2;shade.castShadow=true;
    shade.raycast=()=>{};group.add(shade);
  }
  const displays=displayLighting(gallery.group), candles=candleArrangement();
  group.add(candles.group);
  const sections=[loft,core,gallery,tools,perfume];
  const collisions=sections.flatMap(s=>s.collisions);
  const rex=attachRex(rexAsset,collisions);
  if(rex)group.add(rex.group);
  group.updateMatrixWorld(true);
  const anchors=sections.flatMap(s=>s.anchors);
  const localLights=addShopLights(group,anchors);
  function assetReady(){ group.dispatchEvent({type:'assetsready'}); }
  for(const child of [loft.group,gallery.group,tools.group,perfume.group]){
    (child as T.Group<T.Object3DEventMap & {assetsready:{}}>).addEventListener('assetsready',assetReady);
  }
  const {door,dealerDoor,dealership,coffee,electronics}=core.atelier!;
  // Skip whole rooms on marker and picking rays that cannot enter their bounds.
  // The moving door leaves are separate from these static groups.
  for(const section of [coffee,electronics,dealership,loft.group,architecture,gallery.group,tools.group,perfume.group]){
    const bounds=new T.Box3().setFromObject(section).expandByScalar(.1);
    section.raycast=ray=>section.visible && ray.ray.intersectsBox(bounds);
  }
  const plants=new Set(['Unterpflanzung','Silbriges Olivenlaub','Galeriegärten · überhängendes Laub']);
  group.traverse(o=>{
    if(o instanceof T.InstancedMesh && plants.has(o.name))o.raycast=()=>{};
  });

  // Include the mirrored part of each opening below the terrazzo, so a
  // department does not disappear in the floor when looking down.
  const passage=(x:number,z:number,X:number,Z:number)=>
    new T.Box3(new T.Vector3(x,-4.8,z),new T.Vector3(X,4.8,Z));
  const coffeeDoor=passage(5.72,.1,6.3,3.4),technologyDoor=passage(5.72,8,6.3,12);
  const shopFront=(x:number)=>passage(x-4.26,18.05,x+4.26,18.58);
  const toolsDoor=shopFront(southShops.tools),perfumeDoor=shopFront(southShops.perfume);
  const loftDoor=passage(12.12,-5.1,21.88,-4.2);
  const frustum=new T.Frustum(),clip=new T.Matrix4();
  let night=false;
  function cull(camera:T.Camera,shadowPass:boolean){
    const {x,z}=camera.position;
    frustum.setFromProjectionMatrix(clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    // Both rooms can be seen through the internal sliding door.
    const west=shadowPass || x<6.45 || frustum.intersectsBox(coffeeDoor) || frustum.intersectsBox(technologyDoor);
    coffee.visible=electronics.visible=west;
    dealership.visible=x<6.45 && z>3.6;
    gallery.group.visible=architecture.visible=fir.visible=shadowPass || x>-6;
    tools.group.visible=shadowPass || (x>4.5 && (z>=18 && x<17 || frustum.intersectsBox(toolsDoor)));
    perfume.group.visible=shadowPass || (x>4.5 && (z>=18 && x>=17 || frustum.intersectsBox(perfumeDoor)));
    loft.group.visible=shadowPass || night || z< -4.1 || frustum.intersectsBox(loftDoor);
  }
  function setLight(mode:LightScene){
    night=mode==='evening';
    candles.group.visible=mode==='candle';
    displays(candles.group.visible);
    architecture.userData.setLight(mode);
    localLights.setLight(mode);
  }
  function updateCandles(seconds:number){
    candles.update(seconds);
    localLights.update(seconds);
  }
  return {group,loft,setLight,updateCandles,rex,dispose(){rex?.dispose();localLights.dispose();},door,dealerDoor,cull,collisions,
    anchors};
}
