import test from 'node:test';
import assert from 'node:assert/strict';
import { pixelDimensions } from '../src/showroom/store-optics';

test('UHD uses the full 3840 × 2160 buffer at 16:9 independent of screen density',()=>{
  for(const dpr of [1,1.5,2,3]){
    assert.deepEqual(pixelDimensions(1280,720,true,dpr,8192),[3840,2160]);
    assert.deepEqual(pixelDimensions(1920,1080,true,dpr,4096),[3840,2160]);
  }
});

test('rendering respects device limits and preserves portrait and split-window proportions',()=>{
  assert.deepEqual(pixelDimensions(720,1280,true,2,8192),[2160,3840]);
  assert.deepEqual(pixelDimensions(1280,720,true,2,2048),[2048,1152]);
  assert.deepEqual(pixelDimensions(1280,720,false,1,4096),[1280,720]);
  const [x,y]=pixelDimensions(750,750,true,2,8192);
  assert.equal(x,y);
  assert.ok(x*y<=3840*2160);
});

