import { buildAccessory, isAccessory } from './accessory-models';
import { electronicsProducts } from '../data/electronics';
import { coffeeMachineModel } from './coffee-machine-models';
import { buildCoffeeProduct } from './coffee-scene';
import { buildElectronicsProduct } from './electronics-scene';
import type { Materials } from './materials';
import { Mesh, type Group } from 'three';
import { enbergsLift } from '../data/enbergs';
import { avant423 } from '../data/avant';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

/** Each viewer owns its materials and geometry. The browser caches the underlying GLB. */
async function loadModel(url: string, productId: string): Promise<Group> {
  const gltf = await new GLTFLoader().loadAsync(url);
  const item = gltf.scene;
  item.userData.productId = productId;
  item.animations = gltf.animations;
  item.traverse(object => {
    if (object instanceof Mesh) { object.castShadow = true; object.receiveShadow = true; }
  });
  return item;
}

export function loadMokaModel(): Promise<Group> {
  return loadModel('/models/moka-express.glb', 'moka-express');
}

export async function loadAvantModel(): Promise<Group> {
  try {
    return await loadModel(avant423.modelUrl, avant423.id);
  } catch {
    const { buildAvantModel } = await import('./avant-model');
    return buildAvantModel();
  }
}

export function loadLiftModel(): Promise<Group> {
  return loadModel(enbergsLift.modelUrl, enbergsLift.id);
}

export function loadAtelierModels() {
  return Promise.all([loadMokaModel(), loadAvantModel(), loadLiftModel().catch(error => {
    console.warn('Arbeitsbühne konnte nicht geladen werden.', error);
    return null;
  })] as const);
}

/** One product source for shop displays, studio inspection and catalogue photography. */
export async function loadProductModel(id: string, materials: Materials): Promise<Group> {
  if(id.startsWith('cod-')){
    const { gamingCase }=await import('./gaming-cases');
    const model=gamingCase(id);
    await model.userData.ready;
    return model;
  }
  if(id==='stihl-50'||id==='stihl-63'){
    const {stihlModel}=await import('./stihl-models');
    return stihlModel(id,true);
  }
  if (id.startsWith('tool-') || id.startsWith('perfume-')) {
    const {boutiqueProduct}=await import('./boutique-products');
    const product=boutiqueProduct(id);
    if(product)return product;
  }
  if (id.startsWith('coffee-')) {
    const machine=coffeeMachineModel(id);
    if(machine)return machine;
  }
  if (id.startsWith('kitchen-')) {
    const {createKitchenProduct} = await import('./kitchen-products');
    return createKitchenProduct(id);
  }
  if (id.startsWith('otto-')) {
    const { createOttoProduct } = await import('./otto-products');
    return createOttoProduct(id);
  }
  if(isAccessory(id)) return buildAccessory(id);
  if(id==='moka-express') return loadMokaModel();
  if(id==='avant-423') return loadAvantModel();
  if(id===enbergsLift.id) return loadLiftModel();
  if(id==='buono' || id==='chambord' || id==='chemex') return buildCoffeeProduct(id,materials);
  const electronics=electronicsProducts.find(product=>product.id===id);
  if(electronics) return buildElectronicsProduct(electronics.id,materials);
  throw new Error('Unbekanntes Ausstellungsobjekt: '+id);
}
