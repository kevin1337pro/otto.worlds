import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ottoOffers } from '../src/data/otto-offers';
import { byId, catalog, departmentOf, inventory, ottoLink, offerFor, selectItems, shownPrice } from '../src/data/store';
import { newProducts } from '../src/data/shop-additions';
import { hasTestPrice, testPrices } from '../src/data/checkout';

test('new shelf items are uniquely discoverable and link to individual HTTPS offers', () => {
  assert.equal(byId.size, catalog.length);
  for (const product of newProducts) {
    assert.ok(inventory[product.area].includes(product));
    assert.equal(departmentOf(product), product.area);
    const offer = offerFor(product);
    assert.ok(offer);
    assert.equal(new URL(offer.url).protocol, 'https:');
    assert.notEqual(new URL(offer.url).pathname, '/');
  }
  assert.equal(offerFor(byId.get('avant-423')!), undefined);
  assert.equal(offerFor(byId.get('enbergs-arbeitsbuehne')!), undefined);
});

test('catalogue combines departments and multi-word searches including German spelling', () => {
  assert.deepEqual(selectItems('dealership', 'kaercher sauger', 'featured').map(p => p.id), ['wd3']);
  assert.deepEqual(selectItems('electronics', 'kaercher', 'featured'), []);
  assert.deepEqual(selectItems('all', 'ELGATO mini', 'name').map(p => p.id), ['stream-deck-mini']);
  assert.equal(selectItems('coffee', '', 'name').length, inventory.coffee.length);
});

test('dated prices expire without disabling the retailer link', () => {
  const offer = offerFor(byId.get('brio-100')!);
  assert.ok(offer?.priceAsOf);
  const day = Date.parse(offer.priceAsOf + 'T12:00:00Z');
  assert.equal(shownPrice(offer, day), offer.priceEuro);
  assert.equal(shownPrice(offer, day + 14 * 86400000), undefined);
  assert.ok(offer.url.startsWith('https://'));
});

test('every catalogue entry has its own WebP product image', () => {
  for (const product of catalog) {
    const file = new URL('../public/catalog/' + product.id + '.webp', import.meta.url);
    const bytes = readFileSync(file);
    assert.equal(bytes.toString('ascii', 8, 12), 'WEBP', product.id);
  }
});

test('all six loft concepts have distinct pages for browsing similar OTTO products', () => {
  assert.equal(inventory.loft.length, 6);
  for (const product of inventory.loft) {
    assert.ok('similarAtOtto' in product);
    assert.equal(new URL(product.similarAtOtto).origin, 'https://www.otto.de');
    assert.equal(offerFor(product), undefined);
    assert.equal(departmentOf(product), 'loft');
  }
  assert.deepEqual(selectItems('loft', 'sofa elbe', 'featured').map(p => p.id), ['otto-sofa']);
});

test('the demo till uses the same item prices in all seven departments', () => {
  for (const items of Object.values(inventory)) {
    assert.ok(items.some(item => hasTestPrice(item.id)));
    for (const item of items) {
      assert.equal(hasTestPrice(item.id), !('modelUrl' in item || 'comparisonOnly' in item));
      if (hasTestPrice(item.id)) assert.ok(Number.isInteger(testPrices[item.id]) && testPrices[item.id] > 0);
    }
  }
  const sorted = selectItems('all', '', 'price').filter(item => hasTestPrice(item.id)).map(item => testPrices[item.id]);
  assert.deepEqual(sorted, [...sorted].sort((a, b) => a - b));
});

test('OTTO links lead to individual articles, and model-only previews stay separate from photographs', () => {
  const links=catalog.filter(p=>ottoLink(p)).map(p=>new URL(ottoLink(p)!));
  assert.equal(links.length,26);
  assert.equal(new Set(links.map(url=>url.href)).size,links.length);
  for(const url of links){
    assert.equal(url.origin,'https://www.otto.de');
    assert.ok(url.pathname.startsWith('/p/'));
  }
  assert.equal(inventory.kitchen.length,5);
  for(const product of catalog){
    const path='ottoUrl' in product?'/catalog/otto-originals/'+product.id+'.jpg':ottoOffers[product.id]?.image;
    if(path)assert.equal(readFileSync(new URL('../public'+path,import.meta.url)).readUInt16BE(),0xffd8);
  }
  assert.equal(ottoOffers.keyboard.image,undefined);
});

test('STIHL saws appear together in search and respect the comparison configuration',()=>{
  for(const term of ['STIHL','Kettensägen','Motorsaegen','MSA 600']){
    assert.deepEqual(selectItems('tools',term,'featured').map(p=>p.id),['stihl-63','stihl-50']);
  }
  assert.equal(offerFor(byId.get('stihl-63')!)?.merchant,'STIHL');
  assert.equal(testPrices['stihl-63'],149900);
  assert.equal(hasTestPrice('stihl-50'),false);
});
