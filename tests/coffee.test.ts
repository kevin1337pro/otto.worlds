import { test } from 'node:test';
import assert from 'node:assert/strict';
import { amazonProductUrl, coffeeProducts } from '../src/data/coffee';

import { electronicsProducts } from '../src/data/electronics';

test('each atelier piece leads to its own German offer and tracking is opt-in', () => {
  assert.equal(new Set([...coffeeProducts,...electronicsProducts].map(p => p.asin)).size, 10);
  for (const product of [...coffeeProducts,...electronicsProducts]) {
    const direct = new URL(amazonProductUrl(product.asin, ' '));
    assert.equal(direct.origin, 'https://www.amazon.de');
    assert.match(direct.pathname, /^\/dp\/[A-Z0-9]{10}$/);
    assert.equal(direct.search, '');
    const tagged = new URL(amazonProductUrl(product.asin, 'beispiel-21'));
    assert.equal(tagged.pathname, direct.pathname);
    assert.equal(tagged.searchParams.get('tag'), 'beispiel-21');
  }
});
