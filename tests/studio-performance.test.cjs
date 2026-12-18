const {test}=require('node:test');
const assert=require('node:assert/strict');
const {summarize}=require('./studio-performance.mjs');
test('known frame times use nearest-rank percentiles and count strict over-budget frames',()=>{
 const values=[80,10,16,50,20];const copy=values.slice();const r=summarize(values,50);
 assert.equal(r.p50Ms,20);assert.equal(r.p95Ms,80);assert.equal(r.p99Ms,80);assert.equal(r.overBudget,1);assert.deepEqual(values,copy);
});
test('empty or non-finite captures are rejected',()=>{
 for(const frames of [[],[NaN],[Infinity],[-1]])assert.throws(()=>summarize(frames,50));
});
