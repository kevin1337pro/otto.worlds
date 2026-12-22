import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rexCamera } from '../src/showroom/rex-camera';
import { Box2, Vector2, PerspectiveCamera, Vector3 } from 'three';
import { entranceHalfWidth, southShops, southWall, treeSite } from '../src/showroom/store-plan';
import { rexRoute } from '../src/showroom/rex-route';
import { views, walkable, zoneAt, type StoreZone } from '../src/showroom/store-walk';

// Include the built-in pedestrian margins, as the real scene builders do.
function fixture(x:number,z:number,w:number,d:number,margin=.23){
  return new Box2(new Vector2(x-w/2-margin,z-d/2-margin),new Vector2(x+w/2+margin,z+d/2+margin));
}
const blocks=[
  fixture(14.38,10.28,1.53,4.11),fixture(13.45,9.94,.56,3.7),fixture(21.1,10.48,4.79,1.53),
  fixture(22.46,2.1,5.27,1.53),fixture(23.04,6.006,3.62,1.02),fixture(17,.215,5.76,2.53),
  ...[[2.16,1.05],[1.05,2.16],[1.78,1.78]].map(([x,z])=>fixture(treeSite.x,treeSite.z,x*2,z*2,0)),
  fixture(27.29,6.8,1.36,17.35),fixture(6.6,5.92,.88,2.46),
  ...[[14.08,6.98],[20.7,-2.36],[24.67,10],[9.22,12.06],[24.75,12.05],[12.04,-3.15],[7.54,6.76],[25.56,1.22]].map(([x,z])=>fixture(x,z,1.37,1.37)),
  ...[[11.64,3.07,3.16,1.11],[11.75,4.85,1.72,.84],[14,5.12,1.14,1.15],[9.32,3.17,.92,.6]].map(([x,z,w,d])=>fixture(x,z,w,d)),
  ...[-3.55,0,3.55].map(x=>fixture(x,11.6,1.3,7.8,.18)),...[-3.55,0,3.55].map(x=>fixture(x,17.935,x===0?3.43:2.86,.73,0)),
  ...[[-.08,-3.52,8.52,1.05],[-.29,-.49,3.33,1.36],[-4.44,.32,.81,2.5],[4.12,-1.39,.99,2.73],[3.12,-1.39,1.01,1.01]].map(([x,z,w,d])=>fixture(x,z,w,d,.15)),
  ...Object.values(southShops).flatMap(x=>[-1,1].map(side=>fixture(x+side*1.74,southWall+4.38,1.22,3.36,.22))),
  fixture(17.06,-10.27,1.57,.92),fixture(17.13,-12.34,3.19,1.17),fixture(19.78,-10.82,1.30,1.32),
  fixture(-16,16.85,3,4,.2),fixture(-16.65,22.65,7.8,5.6,.2),fixture(-19.8,7.8,4.48,1.18,.2),fixture(-10.9,7.37,4.2,.92,.2),
];
const route=rexRoute(blocks);
test('closed constant-speed circuit visits the atrium and all seven furnished departments, with a matching starting station',()=>{
  assert.ok(route.length>85,`Route length ${route.length}`);
  for(const zone of Object.keys(views) as StoreZone[]){const p=route.sample(route.start(zone));assert.equal(zoneAt(p.x,p.z),zone);}
  for(const s of [-1.4,0,1.3,route.length-.01]){
    const p=route.sample(s);assert.equal(p.y,0);assert.ok(p.distanceTo(route.sample(s+route.length))<1e-8);
    assert.ok(Math.abs(p.distanceTo(route.sample(s+.02))-.02)<.0008);
  }
});
test('the first atrium view leaves the Christmas tree visible and both boutique turns stay inside their portals',()=>{
  const entry=route.sample(route.start('atrium'));
  assert.ok(entry.x<treeSite.x-2.5 && entry.z<treeSite.z);
  for(const [zone,x] of Object.entries(southShops)){
    const station=route.sample(route.start(zone as StoreZone));
    assert.ok(station.z>=southWall && station.z<southWall+.70);
    assert.ok(Math.abs(station.x-x)<entranceHalfWidth-.6);
  }
});
test('hip ring, forward head and following tail clear all fixtures and open doors across the full loop',()=>{
  for(let d=0;d<route.length;d+=.045){
    const p=route.sample(d),dir=route.sample(d+.03).sub(route.sample(d-.03)).normalize();
    for(let i=0;i<12;i++){const a=i*Math.PI/6;assert.ok(walkable(p.x+.24*Math.cos(a),p.z+.24*Math.sin(a),blocks),`Hip at ${d}`);}
    for(const lead of [.50,1,1.35,1.7])assert.ok(walkable(p.x+lead*dir.x,p.z+lead*dir.z,blocks),`Head at ${d}`);
    const tip=route.sample(d-2.70);assert.ok(walkable(tip.x,tip.z,blocks));
  }
});
test('blocked departments select a clear smaller circuit and a fully blocked store disables walking',()=>{
  const closed=rexRoute([...blocks,fixture(0,4.3,2.4,.75)]);assert.ok(closed.length>0&&closed.length<route.length);
  const full=rexRoute([fixture(0,0,100,100)]);assert.equal(full.length,0);
});

test('continuous follow shot clears the furnished circuit, the sliding doors and the loop seam',()=>{
  const rig=rexCamera(blocks,route),cam=new PerspectiveCamera(56,16/9,.105,85);
  const position=new Vector3(),rotation=cam.quaternion.clone();
  const step=1/30;
  let still=0;
  for(let i=0;i<Math.ceil((route.length+1)/step);i++){
    const s=(route.length-.5+step*i)%route.length;
    const center=route.sample(s),dir=route.sample(s+1.31).sub(route.sample(s-.39));
    rig.update(cam,center,Math.atan2(dir.x,dir.z),step,s);
    assert.ok(walkable(cam.position.x,cam.position.z,blocks),'Camera in fixture at '+s);
    if(i>0){
      const meters=cam.position.distanceTo(position);
      still=meters<.0005 ? still+1 : 0;
      assert.ok(still<15,'Stalled at '+s);
      assert.ok(meters<.085,'Abrupt displacement at '+s);
      assert.ok(rotation.angleTo(cam.quaternion)<.075,'Cut at '+s);
    }
    position.copy(cam.position);rotation.copy(cam.quaternion);
  }
});
