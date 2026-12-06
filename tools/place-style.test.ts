import test from 'node:test';
import assert from 'node:assert/strict';
import { colorTileBody, placeStyle, isPlaceEntrance, isPlaceFinale } from '../src/place-style';
import labels from '../src/locales/scenery.json';
import { LANGS } from '../src/langs';

test('all scenery settings labels cover the actual supported languages', () => {
  assert.deepEqual(Object.keys(labels).sort(), [...LANGS].sort());
  for (const value of Object.values(labels)) assert(value.trim());
});
test('place boundaries are presentation-only every twenty stages', () => {
  for (let i=0;i<150;i++) {
    assert.equal(isPlaceEntrance(i),i>0&&i%20===0);
    assert.equal(isPlaceFinale(i),(i+1)%20===0);
  }
  assert.equal(new Set([0,20,40,60,80,100].map(i=>placeStyle(i).body)).size,6);
});
test('material recoloring preserves alpha, transparent padding, contact edges and semantic tells', () => {
  const w=56,h=56,original=new Uint8ClampedArray(w*h*4);
  for(let i=0;i<original.length;i+=4){original[i]=25;original[i+1]=34;original[i+2]=73;original[i+3]=255;}
  const markers = [
    [12,8,[98,230,255,255]], // contact
    [14,25,[103,85,119,255]], // ghost tell
    [15,26,[255,189,127,255]], // crumble tell
    [16,27,[180,149,255,255]], // state highlight
    [17,28,[0,0,0,0]], // transparent pixel
  ] as const;
  for(const [x,y,pixel] of markers)original.set(pixel,(y*w+x)*4);
  for(const stage of [0,20,40,60,80,100]) {
    const pixels=original.slice();colorTileBody(pixels,w,h,placeStyle(stage).body);
    for(let i=3;i<pixels.length;i+=4)assert.equal(pixels[i],original[i]);
    for(const [x,y,pixel] of markers)assert.deepEqual([...pixels.slice((y*w+x)*4,(y*w+x)*4+4)],[...pixel]);
    for(let y=0;y<16;y++)assert.deepEqual(pixels.slice(y*w*4,(y+1)*w*4),original.slice(y*w*4,(y+1)*w*4));
    assert.notDeepEqual(pixels.slice((30*w+25)*4,(30*w+25)*4+3),original.slice((30*w+25)*4,(30*w+25)*4+3));
  }
});
