import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as T from 'three';
import { candleArrangement, candleLocations, displayLighting } from '../src/showroom/atrium-lighting';
import { makeLightVolume } from '../src/showroom/store-illumination';

test('candlelight replaces the ceiling spots with localized candle pools and cove lighting',()=>{
  const day=makeLightVolume(), warm=makeLightVolume(true);
  function brightness(map:T.Data3DTexture,x:number,y:number,z:number){
    const {data,width,height}=map.image;
    const voxel=(Math.floor((z+16)*3)*height+Math.floor(y*3))*width+Math.floor((x+28)*3);
    return data[4*voxel+3];
  }
  assert.ok(brightness(warm,16.59,.48,1.18)>190);
  assert.ok(brightness(warm,17,7.7,-4.13)>100);
  assert.ok(brightness(warm,11.74,3.54,3.65)<brightness(day,11.74,3.54,3.65)*.2);
  assert.equal(brightness(warm,0,2.5,.37),brightness(day,0,2.5,.37));
  warm.dispose();day.dispose();
});

test('each candle has one wick and one flame, and flicker does not move the tray or change the light count',()=>{
  const {group,update}=candleArrangement();
  const part=(name:string)=>group.getObjectByName(name) as T.InstancedMesh;
  const trays=part('Messingtabletts'),fire=part('Kerzenflammen');
  const transforms=trays.instanceMatrix.array.slice();
  assert.equal(trays.count,candleLocations.length);
  assert.equal(part('Elfenbeinwachs').count,fire.count);
  assert.equal(part('Dochte').count,fire.count);
  assert.ok(fire.count>=candleLocations.length*3);
  update(1.37);
  assert.equal((fire.material as T.ShaderMaterial).uniforms.seconds.value,1.37);
  assert.deepEqual(trays.instanceMatrix.array,transforms);
  group.traverse(part=>assert.ok(!(part instanceof T.Light)));
});

test('switching light scenes twice restores the original display and pendant brightness',()=>{
  const group=new T.Group();
  const shade=new T.MeshStandardMaterial({emissive:'#ffbc68',emissiveIntensity:.3});
  const display=new T.MeshBasicMaterial({color:'#fff1d2'});
  const color=display.color.clone();
  group.add(new T.Mesh(new T.BoxGeometry(),[shade,display]));
  const toggle=displayLighting(group);
  for(let i=0;i<2;i++){
    toggle(true);
    assert.equal(shade.emissiveIntensity,0);
    assert.ok(display.color.r<color.r*.25);
    toggle(false);
    assert.equal(shade.emissiveIntensity,.3);
    assert.ok(display.color.equals(color));
  }
});
