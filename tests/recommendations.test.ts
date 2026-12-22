import test from 'node:test';
import assert from 'node:assert/strict';
import { Box3, Vector3 } from 'three';
import { byId, catalog, selectItems } from '../src/data/store';
import { hasTestPrice } from '../src/data/checkout';
import { coffeeMachines } from '../src/data/coffee-machines';
import { recommendationsFor } from '../src/data/recommendations';
import { coffeeMachineModel } from '../src/showroom/coffee-machine-models';

const machines = ['kitchen-dedica', 'coffee-automatic', 'coffee-filter', 'coffee-pod'];
const suggestions = (id: string) => recommendationsFor(byId.get(id)!).items.map(item => item.id);

test('every product has three distinct, selectable suggestions excluding itself', () => {
  for (const product of catalog) {
    const ids = suggestions(product.id);
    assert.equal(ids.length, 3, product.id);
    assert.equal(new Set(ids).size, 3, product.id);
    assert.ok(!ids.includes(product.id));
    assert.ok(ids.every(id => byId.has(id)));
  }
});

test('each machine suggests the other three machines across both departments', () => {
  for (const current of machines) {
    assert.equal(recommendationsFor(byId.get(current)!).title, 'Weitere Kaffeemaschinen');
    assert.deepEqual(new Set(suggestions(current)), new Set(machines.filter(id => id !== current)));
    assert.ok(hasTestPrice(current));
  }
  for (const query of ['Kaffeemaschine', 'Kaffeemaschinen']) {
    assert.deepEqual(new Set(selectItems('all', query, 'featured').map(p => p.id)), new Set(machines));
  }
});

test('manual brewers and products outside the coffee bar suggest relevant choices', () => {
  for (const id of ['moka-express', 'chambord', 'chemex', 'aeropress']) {
    assert.ok(suggestions(id).every(other => machines.includes(other)));
  }
  assert.equal(suggestions('chemex')[0], 'coffee-filter');
  assert.equal(suggestions('kitchen-artisan-red')[0], 'kitchen-artisan');
  assert.equal(suggestions('speaker')[0], 'otto-speaker');
  assert.equal(suggestions('keyboard')[0], 'mouse');
});

test('each new machine has a 3D model that fits its stand', () => {
  for (const product of coffeeMachines) {
    const model = coffeeMachineModel(product.id);
    assert.ok(model, product.id);
    const box = new Box3().setFromObject(model);
    const size = box.getSize(new Vector3());
    assert.ok(Math.abs(box.min.y) < 0.0001);
    assert.ok(size.x > .1 && size.x < .488);
    assert.ok(size.y > .2 && size.y < .48);
    assert.ok(size.z > .1 && size.z < .558);
  }
});

test('STIHL detail sheets link to the other bar length first',()=>{
  assert.equal(suggestions('stihl-50')[0],'stihl-63');
  assert.equal(suggestions('stihl-63')[0],'stihl-50');
});
