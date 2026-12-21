const test = require('node:test');
const assert = require('node:assert/strict');
const {inspectGrid,alignGrid} = require('./grid.js');

function sample(points) {
  const data = new Uint8ClampedArray(8*8*4);
  for (const [x,y,a=255] of points) data.set([175,40,20,a],(8*y+x)*4);
  return {width:8,height:8,data};
}
test('respects row boundaries and holds blank frames',()=>{
  const img = sample([[1,1],[5,3],[2,4]]);
  const r = inspectGrid(img,2,2);
  assert.deepEqual(r.frames.map(f=>f.dy),[2,0,3,0]);
  assert.equal(r.empty,1);
  assert.equal(r.spread,3);
  assert.deepEqual(alignGrid(img,r),sample([[1,3],[5,3],[2,7]]).data);
});
test('centering is optional and does not clip wide frames',()=>{
  const img = sample([[3,0],[4,0],[7,1]]);
  assert.equal(inspectGrid(img,2,1).frames[0].dx,0);
  const r = inspectGrid(img,2,1,1,true);
  assert.deepEqual(alignGrid(img,r),sample([[1,1],[4,0],[7,1]]).data);
});
test('ignores faint marks below cutoff and preserves input',()=>{
  const img = sample([[1,1,130],[1,6,3]]);
  const r = inspectGrid(img,1,1,130);
  assert.equal(r.baseline,2);
  assert.deepEqual(alignGrid(img,r),sample([[1,1,130]]).data);
  assert.equal(inspectGrid(img,1,1).baseline,7);
});
test('flags solid and empty sheets',()=>{
  const img=sample([]);
  assert.equal(inspectGrid(img,2,2).empty,4);
  assert.equal(inspectGrid(img,2,2).spread,0);
  img.data.fill(255);
  assert.equal(inspectGrid(img,2,2).opaque,true);
  assert.equal(inspectGrid(img,2,2).edge,4);
});
test('rejects partial cells, excessive grids and invalid alpha',()=>{
  for(const args of [[3,2],[2,0],[1.5,1],[1,1,256],[1,1,0],[1025,1]])
    assert.throws(()=>inspectGrid(sample([]),...args));
});
test('100 deterministic sheets keep every visible pixel and stabilize after one pass',()=>{
  let seed=321;
  function rand(){seed=(seed*16807)%2147483647;return seed}
  for(let i=0;i<100;i++){
    const img=sample(Array.from({length:11},()=>[rand()%8,rand()%8,1+rand()%255]));
    const r=inspectGrid(img,2,2,1,true);
    const out=alignGrid(img,r);
    const repeat=inspectGrid({...img,data:out},2,2,1,true);
    assert.equal(repeat.spread,0);
    assert.deepEqual([...out].sort(),[...img.data].sort());
    assert.deepEqual(alignGrid({...img,data:out},repeat),out);
  }
});
