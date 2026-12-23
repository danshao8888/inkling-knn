const test = require('node:test');
const assert = require('node:assert/strict');
const { sample, features, distance, predict, valid }=require('./model.js');
const { examples, library, variant }=require('./sketches.js');
const data=library.map(s=>sample(s.label,s.strokes));

test('zero-length strokes and missing examples return no guess',()=>{
  assert.deepEqual(features([]),[]);
  assert.equal(predict([[[1,1],[1,1]]],data),null);
  assert.equal(predict(examples.Cat,[]),null);
});
test('translation and positive uniform scale preserve shape',()=>{
  const a=examples.Cat;
  const b=a.map(line=>line.map(([x,y])=>[3*x+200,3*y-70]));
  assert.ok(distance(features(a),features(b))<1e-10);
});
test('pen-up moves do not create extra ink',()=>{
  const cloud=features([[[0,0],[1,0]],[[9,0],[10,0]]]);
  assert.equal(cloud.length,64);
  assert.ok(cloud.every(([x])=>Math.abs(x)>.39));
});
test('paths traced backwards at different speeds remain close',()=>{
  const a=features([[[0,0],[10,0],[10,10]]]);
  const b=features([[[10,10],[10,0],[3,0],[2,0],[0,0]]]);
  assert.ok(distance(a,b)<1e-9);
});
test('symmetric distance penalizes extra marks',()=>{
  const a=features(examples.Bolt), b=features(examples.Heart);
  assert.ok(distance(a,b)>0);
  assert.equal(distance(a,b),distance(b,a));
  assert.equal(distance(a,a),0);
});
test('starter sketches all retrieve their own class',()=>{
  for(const label in examples){
    const result=predict(variant(label,0),data);
    assert.equal(result.label,label);
    assert.equal(result.neighbors.length,3);
    assert.ok(result.share>0 && result.share<=1);
  }
});
test('teaching a single distinctive shape changes the prediction',()=>{
  const line=[[[20,30],[80,30]]];
  assert.equal(predict(line,data).unfamiliar,true);
  const extra=sample('Dash',line);
  const r=predict([[[5,2],[55,2]]],[...data,extra],5);
  assert.equal(r.label,'Dash');
  assert.equal(r.unfamiliar,false);
  assert.equal(r.neighbors.length,5);
});
test('a unanimous vote does not override distance warning',()=>{
  const r=predict([[[0,0],[1,0]]],[data[0]],5);
  assert.equal(r.share,1);
  assert.equal(r.unfamiliar,true);
});
test('tilt compensation recovers a rotated query without double voting',()=>{
  const theta=Math.PI/6, c=Math.cos(theta), s=Math.sin(theta);
  const lines=data[0].strokes.map(line=>line.map(([x,y])=>[c*x-s*y,s*x+c*y]));
  const result=predict(lines,data,5,true);
  assert.equal(result.label,'Star');
  assert.equal(result.neighbors[0].angle,-30);
  assert.ok(result.neighbors[0].d<1e-10);
  assert.equal(new Set(result.neighbors.map(n=>n.item)).size,5);
});
test('rejects malformed or excessive browser records',()=>{
  assert.ok(library.every(valid));
  for (const record of [null, {}, {label:' ',strokes:examples.Cat},
    {label:'x',strokes:[[[0,1],[NaN,4]]]}, {label:'x',strokes:Array(33).fill([[0,0],[0,1]])}]) {
    assert.equal(valid(record),false);
  }
});
