import { test } from 'node:test';
import assert from 'node:assert/strict';
import { electronicsEnd, gamingEnd, gamingDoorHalfWidth, gamingWallDepth } from '../src/showroom/store-plan';
import { atelierCanStand, atelierZone, doorOpening, thresholdZ, dealerGate } from '../src/showroom/atelier-walk';

test('shared wall and retracted door leaves constrain the same bidirectional passage', () => {
  for(const side of [-1,1]) {
    const near=thresholdZ+side*.6;
    let opening=0;
    for(let n=0;n<30;n++) opening=doorOpening(opening,0,near,1/60);
    assert.equal(opening,1);
    for(let n=-15;n<=15;n++) assert.ok(atelierCanStand(0,thresholdZ+side*n*.08,[],opening));
    assert.equal(atelierCanStand(1.2,thresholdZ,[],opening),false);
    assert.equal(atelierCanStand(0,thresholdZ,[],0),false);
    assert.equal(atelierCanStand(.85,thresholdZ,[],.6),false);
    assert.equal(doorOpening(1,0,thresholdZ,.5),1);
    assert.equal(doorOpening(.5,0,thresholdZ+3,1),0);
    assert.notEqual(atelierZone(near),atelierZone(thresholdZ-side*.6));
  }
});
test('perimeter changes only beyond the shared wall',()=>{
  assert.ok(!atelierCanStand(5.2,3.5,[],1));
  assert.ok(atelierCanStand(5.2,5.5,[],1));
  assert.ok(!atelierCanStand(6.01,9,[],1));
  assert.ok(atelierCanStand(0,18.4,[],1));
  assert.ok(atelierCanStand(0,25.8,[],1));
  assert.ok(atelierCanStand(0,26.2,[],1));
});

test('the second door opens from both sides at the right turn beyond the last rack', () => {
  const {x,z} = dealerGate;
  assert.ok(x < 0 && z > 15.5);
  for (const direction of [-1,1]) {
    let second = 0, first = 0;
    for (let frame = 0; frame < 40; frame++) {
      second = doorOpening(second,x+direction,z,1/60,true);
      first = doorOpening(first,x+direction,z,1/60);
    }
    assert.equal(second,1);
    assert.equal(first,0);
    assert.equal(atelierCanStand(x,z,[],1,0),false);
    for (let step = -10; step <= 10; step++) assert.ok(atelierCanStand(x+direction*step*.1,z,[],first,second));
    assert.equal(atelierCanStand(x,z+1,[],0,1),false);
    assert.equal(atelierCanStand(x,z+.5,[],0,.2),false);
    assert.equal(doorOpening(second,x+direction*3,z,1,true),0);
  }
  assert.equal(atelierZone(z,x-.4),'dealership');
  assert.equal(atelierZone(z,x+.4),'electronics');
});

test('showroom perimeter is solid except for the shared door', () => {
  const {x,z} = dealerGate;
  for (const direction of [-1,1]) assert.equal(atelierCanStand(x+direction*.1,z-3,[],1,1),false);
  assert.ok(atelierCanStand(-26,25,[],0,0));
  for (const [x,z] of [[-28,17],[-20,5],[-19,27],[0,38.3],[-6.1,3]]) assert.equal(atelierCanStand(x,z,[],1,1),false);
});


test('the gaming partition has a fixed four-metre opening and accounts for depth and body radius',()=>{
  assert.equal(gamingDoorHalfWidth*2,4);
  assert.equal(gamingWallDepth,.30);
  assert.equal((gamingEnd-electronicsEnd).toFixed(2),'12.00');
  for(const sign of [-1,1]){
    for(const z of [electronicsEnd-.15,electronicsEnd,electronicsEnd+.15]){
      assert.ok(atelierCanStand(sign*1.77,z,[],0,0));
      assert.equal(atelierCanStand(sign*1.80,z,[],0,0),false);
      assert.equal(atelierCanStand(sign*4.2,z,[],0,0),false);
    }
    for(const direction of [-1,1]){
      assert.equal(atelierCanStand(sign*4.2,electronicsEnd+direction*.36,[],1,1),false);
      assert.ok(atelierCanStand(sign*4.2,electronicsEnd+direction*.38,[],0,0));
    }
    assert.ok(atelierCanStand(sign*5.77,35,[],0,0));
    assert.equal(atelierCanStand(sign*5.79,35,[],1,1),false);
  }
  assert.ok(atelierCanStand(0,gamingEnd-.23,[],0,0));
  assert.equal(atelierCanStand(0,gamingEnd-.21,[],1,1),false);
  assert.equal(atelierZone(36,0),'electronics');
  assert.equal(atelierCanStand(-7,28,[],1,1),false);
});
