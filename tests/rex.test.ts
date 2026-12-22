import { readFileSync } from 'node:fs';
import { Vector3, Mesh } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { animateRex, rexScale } from '../src/showroom/rex';
import { zoneAt } from '../src/showroom/store-walk';

async function rig(){
  // Retain every original joint, triangle and animation channel in Node. Browser
  // image decoding isn't needed for the geometry and passage checks below.
  const bytes=readFileSync('public/models/trex.glb');
  const end=20+bytes.readUInt32LE(12);
  const json=JSON.parse(bytes.toString('utf8',20,end));
  json.materials=[{}];json.images=[];json.textures=[];
  const data=Buffer.from(JSON.stringify(json));
  data.copy(bytes,20);bytes.fill(32,20+data.length,end);
  const asset=await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,'');
  const rex=animateRex(asset,[]);
  return {rex,model:asset.scene};
}
import test from 'node:test';
import assert from 'node:assert/strict';

test('the original walk clip drives the scaled skeleton and its attached fleece hat', async()=>{
  const {rex,model}=await rig();
  assert.ok(Math.abs(rexScale-.426*1.5)<1e-8);
  assert.equal(model.scale.x,rexScale);
  const hat=model.getObjectByName('Weihnachtsmütze')!;
  assert.match(hat.parent!.name,/Cranium/);
  const ball=hat.children[2],before=ball.position.clone();
  const toes=model.getObjectByName('Fußzehen_L')!;
  const foot=toes.getWorldPosition(new Vector3());
  rex.update(.33);
  assert.ok(ball.position.distanceTo(before)>.01);
  assert.ok(foot.distanceTo(toes.getWorldPosition(new Vector3()))>.06);
  const start=hat.matrixWorld.clone();
  rex.update(0);
  assert.deepEqual(hat.matrixWorld,start);
  rex.dispose();
});

test('the animated hat and back pass beneath the two sliding door lintels',async()=>{
  const {rex,model}=await rig();
  const parts:Mesh[]=[];
  model.traverse(o=>{if(o instanceof Mesh)parts.push(o);});
  const position=new Vector3(),zones=new Set<string>();
  const crossings=[0,0];
  let total=0;
  const last=rex.state.center.clone();
  for(let i=0;i<2200 && total<138;i++){
    rex.update(.098);
    const {center,coffee,dealer}=rex.state;
    total+=last.distanceTo(center);last.copy(center);
    zones.add(zoneAt(center.x,center.z));
    if(!coffee && !dealer)continue;
    for(const part of parts){
      const attr=part.geometry.getAttribute('position');
      for(let j=0;j<attr.count;j+=47){
        position.fromBufferAttribute(attr,j).applyMatrix4(part.matrixWorld);
        const {x,y,z}=position;
        if((coffee && Math.abs(z-4.3)<.13 && Math.abs(x)<1.15)
          || (dealer && Math.abs(x+6)<.13 && Math.abs(z-16.85)<1.15)){
          assert.ok(y<2.54,`${part.name} at ${x}/${z} reached ${y} m`);
          if(part.parent?.name==='Weihnachtsmütze')crossings[coffee?0:1]++;
        }
      }
    }
  }
  assert.equal(zones.size,6);
  assert.ok(crossings.every(n=>n>0));
  rex.dispose();
});
