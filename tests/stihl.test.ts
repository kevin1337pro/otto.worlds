import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';

const load=(file:string)=>readFileSync(new URL('../public/models/stihl/'+file,import.meta.url));
function stats(data:Buffer){
  const glb=gunzipSync(data);
  assert.equal(glb.toString('ascii',0,4),'glTF');
  assert.equal(glb.readUInt32LE(4),2);
  assert.equal(glb.readUInt32LE(8),glb.length);
  const scene=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)));
  type Primitive={indices?:number;attributes:{POSITION:number}};
  let tris=0;
  // Count each placed part, including parts that share a mesh.
  for(const node of scene.nodes){
    if(node.mesh===undefined)continue;
    for(const p of scene.meshes[node.mesh].primitives as Primitive[]){
      tris+=scene.accessors[p.indices??p.attributes.POSITION].count/3;
    }
  }
  assert.ok(scene.images.length>0);
  return tris;
}

for(const [bar,originalTris] of [[50,475609],[63,512160]]){
  test('MSA 600 C-O '+bar+' cm has a lightweight display mesh and a complete full resolution GLB',()=>{
    const full=stats(Buffer.concat([1,2,3,4].map(part=>load('detail-'+bar+'.part'+part+'.bin'))));
    const display=stats(load('room-'+bar+'.bin'));
    assert.equal(full,originalTris);
    assert.ok(display>40000 && display<full/5);
  });
}
