import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Box3, Vector3 } from 'three';
import { testPrices } from '../src/data/checkout';
import { games } from '../src/data/gaming';
import { recommendationsFor } from '../src/data/recommendations';
import { selectItems, departmentOf } from '../src/data/store';
import { gamingCase } from '../src/showroom/gaming-cases';

test('the three displayed PS5 games are discoverable by title, series and shorthand',()=>{
  for(const keyword of ['Call of Duty','CoD','PS5 Spiele','Gaming PlayStation']){
    assert.deepEqual(selectItems('electronics',keyword,'featured').map(g=>g.id),games.map(g=>g.id));
  }
  for(const game of games){
    const alias=game.alias.split(' ')[0];
    assert.deepEqual(selectItems('all',alias,'name'),[game]);
    assert.equal(departmentOf(game),'electronics');
    assert.equal(testPrices[game.id],game.testCents);
    const siblings=games.filter(item=>item!==game);
    assert.deepEqual(recommendationsFor(game).items.slice(0,2),siblings);
  }
});

test('each gaming display has a dedicated cover and a centred physical case with a level base',()=>{
  for(const game of games){
    const obj=gamingCase(game.id);
    const box=new Box3().setFromObject(obj);
    const size=box.getSize(new Vector3());
    assert.equal(obj.userData.productId,game.id);
    assert.ok(Math.abs(box.min.y)<.0001);
    assert.ok(Math.abs(size.x-.136)<.0001 && Math.abs(size.y-.172)<.0001 && Math.abs(size.z-.016)<.0001);
    const image=readFileSync(new URL('../public/catalog/'+game.id+'.svg',import.meta.url),'utf8');
    assert.ok(image.includes(game.short));
  }
});

