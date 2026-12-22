import assert from 'node:assert/strict';
import { test } from 'node:test';
import { angularGap, approachHeading, pathHeading, WalkingVelocity } from '../src/showroom/store-motion';
import { makeLightVolume } from '../src/showroom/store-illumination';

test('turns follow the short arc across the angle seam and ease into the final pose', () => {
  const degree = Math.PI / 180;
  let heading = 179 * degree;
  const target = -179 * degree;
  assert.ok(Math.abs(angularGap(heading, target) - 2 * degree) < 1e-8);
  for (let frame = 0; frame < 60; frame++) {
    const next = approachHeading(heading, target, 1 / 60);
    assert.ok(next >= heading - 1e-8 && next <= heading + 2.7 / 60);
    heading = next;
  }
  assert.ok(Math.abs(angularGap(heading, target)) < .001);
});

test('the guide looks ahead at a bend but stays on the marked path', () => {
  const heading = pathHeading(0, 0, [[0, -1], [2, -1]], 2);
  assert.ok(Math.abs(heading + Math.PI / 4) < 1e-8);
  assert.equal(pathHeading(0, 0, [[0, -3], [2, -3]], 2), 0);
});

test('manual walking accelerates and brakes without a diagonal speed boost', () => {
  function speed(fps: number, side: number) {
    const v = new WalkingVelocity();
    for (let i = 0; i < fps / 2; i++) v.update(1, side, 1 / fps);
    const top = Math.hypot(v.forward, v.right);
    for (let i = 0; i < fps; i++) v.update(0, 0, 1 / fps);
    assert.equal(v.forward, 0);
    assert.equal(v.right, 0);
    return top;
  }
  assert.ok(Math.abs(speed(30, 0) - speed(60, 1)) < .00001);
  assert.ok(speed(60, 0) > 2.5);
});

test('the store light volume contains directional light below fixtures and no ambient haze outdoors', () => {
  const map = makeLightVolume();
  const { data, width, height, depth } = map.image;
  assert.equal(data.length, width * height * depth * 4);
  const at = (x: number, y: number, z: number) =>
    4 * ((Math.floor((z + 16) * 3) * height + Math.floor(y * 3)) * width + Math.floor((x + 28) * 3));
  const coffee = at(0, 2.5, .37);
  assert.ok(data[coffee + 1] > 170);
  assert.ok(data[coffee + 3] > 120);
  assert.ok(data[at(0, 1.65, 34.58)+3]>75, 'case lighting reaches the back of the gaming wing');
  assert.equal(data[at(-24, 7, -13) + 3], 0);
  map.dispose();
});
