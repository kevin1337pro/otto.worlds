import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Box2, PerspectiveCamera, Vector2, Vector3 } from 'three';
import { rexCamera } from '../src/showroom/rex-camera';
import { rexRoute } from '../src/showroom/rex-route';
import { walkable, type StoreZone } from '../src/showroom/store-walk';

const boxes=[new Box2(new Vector2(13.89,-1.28),new Vector2(20.11,1.71)),
  new Box2(new Vector2(18.47,9.485),new Vector2(23.73,11.475)),
  ...[-3.55,0,3.55].map(x=>new Box2(new Vector2(x-.83,7.52),new Vector2(x+.83,15.68)))];
const route=rexRoute(boxes);
for(const [width,height] of [[1440,810],[390,844]]){
  test(`the 7.02 m skeleton's skull and Santa hat stay in the initial ${width}×${height} shots`,()=>{
    const control=rexCamera(boxes),cam=new PerspectiveCamera(56,width/height,.04,100);
    for(const zone of ['atrium','kitchen','loft','coffee','electronics','dealership'] as StoreZone[]){
      const s=route.start(zone),p=route.sample(s),t=route.sample(s+.05).sub(route.sample(s-.05)).normalize();
      control.reset();control.update(cam,p,Math.atan2(t.x,t.z),.016);cam.updateMatrixWorld();
      assert.ok(walkable(cam.position.x,cam.position.z,boxes),zone);
      for(const [lead,y] of [[3.23,2.35],[2.86,3.32]]){
        const tip=new Vector3(p.x+t.x*lead,y,p.z+t.z*lead).project(cam);
        assert.ok(Math.abs(tip.x)<1&&Math.abs(tip.y)<1&&tip.z<1&&tip.z>0,`${zone}: ${tip.toArray()}`);
      }
    }
  });
}
test('dolly and drag stay on the walkable side of fixtures as the actor crosses the electronics doorway',()=>{
  const control=rexCamera(boxes),cam=new PerspectiveCamera(56,1,.05,100);
  for(let i=0;i<200;i++){
    const s=route.start('coffee')+i*.065,p=route.sample(s),t=route.sample(s+.05).sub(route.sample(s-.05));
    if(i===18)control.drag(48,-45);
    control.update(cam,p,Math.atan2(t.x,t.z),.06);
    assert.ok(walkable(cam.position.x,cam.position.z,boxes));
    if(Math.hypot(cam.position.x,cam.position.z-4.3)<.55)assert.ok(cam.position.y<2.58);
    assert.equal(cam.fov,56);
  }
});
