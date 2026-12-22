import { readFileSync } from 'node:fs';
import { Vector3, Mesh } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { animateRex, rexScale } from '../src/showroom/rex';
import { entranceHalfWidth, southShops, southWall, treeSite } from '../src/showroom/store-plan';
import { rexRoute } from '../src/showroom/rex-route';
import { views, zoneAt } from '../src/showroom/store-walk';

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

test('the animated skeleton clears both sliding lintels, the Christmas tree and both boutique fronts',async()=>{
  const {rex,model}=await rig();
  const parts:Mesh[]=[];
  model.traverse(o=>{if(o instanceof Mesh)parts.push(o);});
  const position=new Vector3(),zones=new Set<string>();
  const crossings=[0,0];
  const shops=Object.values(southShops);
  const reach=shops.map(()=>0);
  const circuit=rexRoute([]).length;
  let total=0;
  const last=rex.state.center.clone();
  for(let i=0;i<2400 && total<circuit+.3;i++){
    rex.update(.098);
    const {center,coffee,dealer}=rex.state;
    total+=last.distanceTo(center);last.copy(center);
    zones.add(zoneAt(center.x,center.z));
    const boutique=shops.findIndex(x=>Math.abs(center.x-x)<4.8 && center.z>southWall-4.1);
    const tree=Math.hypot(center.x-treeSite.x,center.z-treeSite.z)<5.9;
    if(boutique>=0)reach[boutique]=Math.max(reach[boutique],rex.state.snout.z-southWall);
    if(!coffee && !dealer && boutique<0 && !tree)continue;
    for(const part of parts){
      const attr=part.geometry.getAttribute('position');
      for(let j=0;j<attr.count;j+=boutique>=0?7:37){
        position.fromBufferAttribute(attr,j).applyMatrix4(part.matrixWorld);
        const {x,y,z}=position;
        if(boutique>=0 && Math.abs(z-southWall)<.165){
          assert.ok(Math.abs(x-shops[boutique])<entranceHalfWidth && y<3.64,
            `${part.name} crosses the boutique front at ${x}/${y}/${z}`);
        }
        if(tree)assert.ok(Math.hypot(x-treeSite.x,z-treeSite.z)>treeSite.radius,`${part.name} brushes the tree`);
        if((coffee && Math.abs(z-4.3)<.13 && Math.abs(x)<1.15)
          || (dealer && Math.abs(x+6)<.13 && Math.abs(z-16.85)<1.15)){
          assert.ok(y<2.54,`${part.name} at ${x}/${z} reached ${y} m`);
          if(part.parent?.name==='Weihnachtsmütze')crossings[coffee?0:1]++;
        }
      }
    }
  }
  assert.deepEqual([...zones].sort(),Object.keys(views).sort());
  for(const depth of reach)assert.ok(depth>.72,`Snout reaches ${depth} m into the doorway`);
  assert.ok(crossings.every(n=>n>0));
  rex.dispose();
});
