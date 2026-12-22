import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Box2, Vector2 } from 'three';
import { dealerGate, thresholdZ } from '../src/showroom/atelier-walk';
import { electronicsEnd, gamingEnd, entranceHalfWidth, shopDepth, shopHalfWidth, southShops, southWall, treeSite } from '../src/showroom/store-plan';
import { doorView, liftView, techGalleryView, gamingView, routeBetween, views, walkable, zoneAt, type Point, type StoreZone } from '../src/showroom/store-walk';

function box(left: number, near: number, right: number, far: number) {
  return new Box2(new Vector2(left, near), new Vector2(right, far));
}

// Display footprints include the visitor clearance used when building each scene.
function island(x: number, z: number, width: number, depth: number) {
  return box(x - width / 2 - .23, z - depth / 2 - .23, x + width / 2 + .23, z + depth / 2 + .23);
}

const fixtures = [
  ...[-3.55, 0, 3.55].map(x => box(x - .83, 7.52, x + .83, 15.68)),
  island(14.38, 10.28, 1.53, 4.11), island(21.1, 10.48, 4.79, 1.53),
  island(22.46, 2.1, 5.27, 1.53), island(23.04, 6.006, 3.62, 1.02),
  island(17,.215,5.76,2.53), island(13.45,9.94,.56,3.7), island(14.08,6.98,1.37,1.37),
  island(27.29, 6.8, 1.36, 17.35),
  ...[-1,1].flatMap(side=>[
    island(southShops.tools+side*1.81,southWall+4.92,2.19,1.64),
    island(southShops.tools+side*1.74,southWall+8.38,1.22,3.36),
    island(southShops.perfume+side*1.54,southWall+5.26,1.72,1.54),
    island(southShops.perfume+side*1.45,southWall+7.89,1.57,1.24),
    island(side*2.85,21.60,3.10,1.30),
    island(side*3.34,31.55,3.35,.97),
    island(side*2.555,30.45,.72,.74),
    island(side*4.125,30.45,.72,.74),
    island(side*2.26,34.52,1.46,.99),
    island(side*5.19,36.88,1.09,.92),
    island(side*5.19,35.8,1.09,.92),
  ]),
  island(-3.50,20.28,.61,.67),
  island(-3.96,25.47,3.48,.82),island(3.96,25.776,3.24,.46),
  island(0,34.98,1.46,.99),
  island(southShops.perfume,southWall+10.75,3.25,.90),
  ...[[treeSite.radius + .22, 1.05], [1.05, treeSite.radius + .22], [1.78, 1.78]].map(([w, d]) =>
    box(treeSite.x - w, treeSite.z - d, treeSite.x + w, treeSite.z + d)),

];

function viewPoint(view: typeof views.atrium): Point {
  return [view[0], view[1]];
}

function assertClearRoute(from: Point, to: Point, obstacles=fixtures) {
  const waypoints = routeBetween(from, to, obstacles);
  assert.deepEqual(waypoints.at(-1), to, `Route from ${from} must reach ${to}`);
  let previous = from;
  for (const next of waypoints) {
    const dx = next[0] - previous[0], dz = next[1] - previous[1];
    // Check between waypoints too, including either side of thin walls and corners.
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / .025));
    for (let i = 0; i <= steps; i++) {
      const x = previous[0] + dx * i / steps, z = previous[1] + dz * i / steps;
      assert.ok(walkable(x, z, obstacles), `Blocked at (${x.toFixed(3)}, ${z.toFixed(3)}) on ${from} → ${to}`);
    }
    previous = next;
  }
  return waypoints;
}

const departments: StoreZone[] = ['loft', 'kitchen', 'electronics', 'coffee', 'dealership', 'tools', 'perfume'];
const entrance = viewPoint(views.atrium);
for (const name of departments) {
  test(`the furnished atrium connects to ${name} in both directions`, () => {
    const destination = viewPoint(views[name]);
    assert.equal(zoneAt(...entrance), 'atrium');
    assert.equal(zoneAt(...destination), name);
    assertClearRoute(entrance, destination);
    assertClearRoute(destination, entrance);
  });
}

test('both south portals lead past their displays and keep the walls and shop windows closed', () => {
  for (const [area, x] of Object.entries(southShops)) {
    const aisle: Point = [x, southWall + 5.8];
    assert.equal(zoneAt(...aisle), area);
    assertClearRoute(entrance, aisle);
    assertClearRoute(aisle, entrance);
    for (const side of [-1, 1]) {
      for (const z of [southWall - .2, southWall, southWall + .2]) {
        assert.ok(walkable(x + side * (entranceHalfWidth - .3), z, fixtures));
        assert.equal(walkable(x + side * (entranceHalfWidth + .3), z, fixtures), false);
      }
      assert.equal(walkable(x + side * 1.74, southWall + 4.38, fixtures), false);
      assert.equal(walkable(x + side * shopHalfWidth, southWall + 3, fixtures), false);
    }
    assert.equal(walkable(x, southWall + shopDepth, fixtures), false);
  }
  const route = assertClearRoute(viewPoint(views.tools), viewPoint(views.perfume));
  assert.ok(route.some(([, z]) => z < southWall), 'Visitors must return through the atrium between shops');
});

test('the Christmas tree rejects floor taps and leaves a clear detour around its branches and gifts', () => {
  const { x, z, radius } = treeSite;
  for (const [dx, dz] of [[0, 0], [radius, 0], [0, -radius], [-1.65, 1.65]]) {
    const target: Point = [x + dx, z + dz];
    assert.equal(walkable(...target, fixtures), false);
    assert.deepEqual(routeBetween(entrance, target, fixtures), []);
  }
  const north: Point = [x, z - 2.6], south: Point = [x, z + 2.6];
  assert.ok(assertClearRoute(north, south).length > 1);
  assert.ok(assertClearRoute(south, north).length > 1);
});

test('the original door and lift links reach their viewing positions', () => {
  for (const view of [doorView, liftView]) assertClearRoute(entrance, viewPoint(view));
});

test('both automatic doors respect their own leaves, adjacent wall and zone transition', () => {
  const { x, z } = dealerGate;
  assert.equal(walkable(0, thresholdZ, fixtures, 0, 1), false);
  assert.equal(walkable(x, z, fixtures, 1, 0), false);
  assert.equal(walkable(0, thresholdZ, fixtures, 1, 0), true);
  assert.equal(walkable(x, z, fixtures, 0, 1), true);
  assert.equal(walkable(1.3, thresholdZ, fixtures), false);
  assert.equal(walkable(x, z - 1.3, fixtures), false);
  assert.equal(zoneAt(0, thresholdZ - .5), 'coffee');
  assert.equal(zoneAt(0, thresholdZ + .5), 'electronics');
  assert.equal(zoneAt(x + .5, z), 'electronics');
  assert.equal(zoneAt(x - .5, z), 'dealership');
});

test('openings connect the gallery across its side walls and the loft portal', () => {
  for (const z of [1.75, 10]) {
    for (const x of [4.70, 5.0, 5.6, 6.0, 6.23]) assert.ok(walkable(x, z, fixtures));
  }
  for (const z of [-5.2, -4.92, -4.74, -4.46, -4.23]) assert.ok(walkable(17, z, fixtures));
  for (const point of [[5, -.8], [5.99, 6.6], [5.99, 14.2], [12, -4.72], [22.1, -4.72],
    [28.02, 6], [17, 18.4], [17, -15], [10.4, -10], [23.53, -10]] as Point[]) {
    assert.equal(walkable(...point, fixtures), false, `Wall at ${point}`);
  }
});

test('navigation detours around shelving and kitchen islands and rejects obstructed destinations', () => {
  assertClearRoute([-2, 11], [1.75, 11]);
  assertClearRoute([21.1, 12.6], [21.1, 8.4]);
  for (const point of [[0, 11], [3.55, 8], [21.1, 10.48], [22.46, 2.1], [5.99, 6.6]] as Point[]) {
    assert.equal(walkable(...point, fixtures), false);
    assert.deepEqual(routeBetween(viewPoint(views.atrium), point, fixtures), []);
  }
});

test('guided routes reach the rear of all three extensions past their display islands',()=>{
  const back:Point[]=[[southShops.tools,28.96],[southShops.perfume,27.54],[0,24.34]];
  for(const [i,zone] of (['tools','perfume','electronics'] as const).entries()){
    const destination=back[i];
    assert.equal(zoneAt(...destination),zone);
    assertClearRoute(viewPoint(views[zone]),destination);
    assertClearRoute(destination,entrance);
  }
  assertClearRoute(entrance,viewPoint(techGalleryView));
  for(const x of [-2.85,2.85])assert.equal(walkable(x,21.60,fixtures),false);
  assert.equal(walkable(0,26.50,fixtures),true);
});


test('the Call of Duty room extends electronics through its open central doorway',()=>{
  const entry=viewPoint(gamingView);
  assert.deepEqual(gamingView,[0,26.67,0,36.1,1.33]);
  for(const z of [electronicsEnd-.75,electronicsEnd,entry[1],gamingEnd-.28]){
    assert.equal(zoneAt(0,z),'electronics');
    assert.ok(walkable(0,z,fixtures,0,0));
  }
  assertClearRoute(entrance,entry);
  assertClearRoute(entry,viewPoint(views.coffee));
  assertClearRoute(viewPoint(techGalleryView),[0,gamingEnd-.28]);
  for(const x of [-2.26,0,2.26]){
    assertClearRoute(entry,[x,33.3]);
    assert.ok(!walkable(x,x===0?34.98:34.52,fixtures));
  }
  for(const x of [-5.7,4.76,5.7]){
    assert.equal(walkable(x,gamingEnd-.25,fixtures),true);
    assert.equal(walkable(x,electronicsEnd,fixtures),false);
  }
  for(const [x,z] of [[5.85,34],[-5.85,34],[0,gamingEnd-.10],[6.06,34],[-6.06,34]]){
    assert.equal(walkable(x,z,fixtures),false);
    assert.deepEqual(routeBetween(entry,[x,z],fixtures),[]);
  }
});

test('guidance can search and detour beyond the previous store grid in both directions',()=>{
  const obstacles=[...fixtures,box(-6,33.1,2.4,34.2)];
  const near:Point=[-3.5,32.33],far:Point=[-3.5,gamingEnd-.54];
  for(const [from,to] of [[near,far],[far,near]]){
    const path=assertClearRoute(from,to,obstacles);
    assert.ok(path.some(([x,z])=>x>2.4&&z>32),'must route around the fixture in the new room');
  }
  assert.deepEqual(routeBetween(near,[0,33.7],obstacles),[]);
});
