import { Group, Mesh } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

type StihlId = 'stihl-50' | 'stihl-63';

async function fetchModelPart(name: string): Promise<ArrayBuffer> {
  const response = await fetch('/models/stihl/' + name);
  if (!response.ok) throw new Error(`STIHL-Modell konnte nicht geladen werden (${name}, HTTP ${response.status}).`);
  return response.arrayBuffer();
}

/** The two v5 originals use metres, with the printed side facing +Z and the guide bar extending along +X. */
export async function stihlModel(id: StihlId, detail: boolean): Promise<Group> {
  const bar = id === 'stihl-50' ? '50' : '63';
  const names = detail
    ? [1, 2, 3, 4].map(part => `detail-${bar}.part${part}.bin`)
    : [`room-${bar}.bin`];
  const compressed = new Blob(await Promise.all(names.map(fetchModelPart)));
  let glb: ArrayBuffer;
  if (typeof DecompressionStream === 'function') {
    const stream = compressed.stream().pipeThrough(new DecompressionStream('gzip'));
    glb = await new Response(stream).arrayBuffer();
  } else {
    const { gunzipSync } = await import('three/examples/jsm/libs/fflate.module.js');
    glb = Uint8Array.from(gunzipSync(new Uint8Array(await compressed.arrayBuffer()))).buffer;
  }

  const { scene } = await new GLTFLoader().parseAsync(glb, '');
  // Both exhibition meshes preserve the extrema of their respective originals.
  // Bake just the centering offset into the child, leaving its parent free for placement.
  const length = id === 'stihl-50' ? 1.032245 : 1.142003;
  scene.position.set(-length / 2, -.0001208, .018012);
  scene.traverse(node => {
    if (node instanceof Mesh) {
      node.castShadow = true;
      node.receiveShadow = true;
    }
  });
  const result = new Group();
  result.name = `STIHL MSA 600 C-O · ${bar} cm`;
  result.userData.productId = id;
  result.add(scene);
  return result;
}
