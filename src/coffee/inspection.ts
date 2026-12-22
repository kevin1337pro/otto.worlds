import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { loadProductModel } from '../showroom/product-models';
import { makeMaterials } from '../showroom/materials';

/** Use the same object as the room, with studio light and a camera fitted to its bounds. */
export async function inspectProduct(host: HTMLElement, id: string) {
  const materials = makeMaterials();
  const item = await loadProductModel(id,materials);
  function releaseModel() {
    const geometries = new Set<THREE.BufferGeometry>();
    const used = new Set<THREE.Material>(Object.values(materials).filter((v): v is THREE.MeshStandardMaterial => v instanceof THREE.Material));
    const textures = new Set<THREE.Texture>(materials.textures);
    item.traverse(obj => {
      if (obj instanceof THREE.Mesh) {
        geometries.add(obj.geometry);
        for (const mat of Array.isArray(obj.material) ? obj.material : [obj.material]) used.add(mat);
      }
    });
    for (const mat of used) {
      for (const value of Object.values(mat)) if (value instanceof THREE.Texture) textures.add(value);
      mat.dispose();
    }
    for (const tex of textures) tex.dispose();
    for (const g of geometries) g.dispose();
  }
  if(!host.isConnected || !host.closest('dialog')?.open) {releaseModel();return;}

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.7));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#f5f4f3');
  const studio = new RoomEnvironment();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(studio, 0.04);
  studio.dispose(); pmrem.dispose(); scene.environment = env.texture;
  if (id.startsWith('perfume-') || id.startsWith('tool-') || id.startsWith('otto-') || id.startsWith('kitchen-') || id.startsWith('coffee-')) {
    scene.environmentIntensity = .32;
    renderer.toneMappingExposure = .84;
  }
  if(id.startsWith('cod-')){
    scene.environmentIntensity=.38;
    renderer.toneMappingExposure=.88;
  }
  if(id.startsWith('stihl-')){
    scene.environmentIntensity=.58;
    renderer.toneMappingExposure=.95;
  }
  const mixer = id==='moka-express' ? new THREE.AnimationMixer(item) : undefined;
  if(mixer && item.animations[0]) mixer.clipAction(item.animations[0]).play();
  const box = new THREE.Box3().setFromObject(item);
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  item.position.sub(center);
  scene.add(item);
  scene.add(new THREE.HemisphereLight('#fff5dc', '#8c7560', 1.25));
  const key = new THREE.DirectionalLight('#fff7eb', 2.1);
  key.position.set(-2, 4, 3); scene.add(key);
  const rim = new THREE.DirectionalLight('#e2efff',1.68);
  rim.position.set(1.2,2,-2.8);scene.add(rim);
  const camera = new THREE.PerspectiveCamera(35, 1, .001, 100);
  const orbit = new OrbitControls(camera, renderer.domElement);
  orbit.enablePan = false;
  if(id==='enbergs-arbeitsbuehne') camera.position.set(.48,.29,-1).normalize();
  else if(id==='avant-423') camera.position.set(.6,.3,1).normalize();
  else if(id.startsWith('cod-')) camera.position.set(-.31,.10,1).normalize();
  else if(id.startsWith('stihl-')) camera.position.set(.32,.23,1).normalize();
  else camera.position.set(.43,.32,1).normalize();
  const render = () => renderer.render(scene, camera);
  orbit.addEventListener('change', render);
  renderer.domElement.setAttribute('aria-label', 'Drehbare 3D-Illustration des Produkts');
  host.append(renderer.domElement);
  function resize() {
    const w = Math.max(1, host.clientWidth), h = Math.max(1, host.clientHeight);
    renderer.setSize(w, h, false); camera.aspect = w / h;
    const distance = 1.23 * Math.max(size.y, Math.hypot(size.x, size.z) / camera.aspect) / (2 * Math.tan(THREE.MathUtils.degToRad(17.5)));
    const direction = camera.position.length() > 0 ? camera.position.clone().normalize() : new THREE.Vector3(.5, .26, 1).normalize();
    camera.position.copy(direction).multiplyScalar(distance);
    orbit.minDistance=distance*.55;orbit.maxDistance=distance*2.6;
    camera.updateProjectionMatrix(); orbit.update(); render();
  }
  resize(); const observer = new ResizeObserver(resize); observer.observe(host);
  function setAssembly(fraction:number) {
    if(!mixer)return;
    item.position.set(0,0,0);
    mixer.setTime(Math.min(1,Math.max(0,fraction))*3.1);
    box.setFromObject(item);box.getSize(size);box.getCenter(center);item.position.sub(center);
    resize();
  }
  return {setAssembly,dispose() {
    observer.disconnect();orbit.dispose();mixer?.stopAllAction();mixer?.uncacheRoot(item);
    releaseModel();
    env.dispose(); renderer.dispose(); renderer.forceContextLoss(); renderer.domElement.remove();
  }};
}
