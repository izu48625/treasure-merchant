'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../choice-exploration-core.js'),pilot=require('../equipment-pilot.js'),map=require('../exploration-map-item.js'),sim=require('../scripts/choice-economy-v218.cjs');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const items=sim.catalogFrom(read('index.html'),read('exploration.js'),pilot,map);
test('V2.18 economy benchmark is deterministic, finite and conserves assets',()=>{
 const a=sim.benchmark(C,items,pilot,2,12,true),b=sim.benchmark(C,items,pilot,2,12,true);
 assert.deepEqual(a,b);
 for(const st of a.strategies)for(const r of st.runs){
  assert.equal(r.net,5000+r.gross-r.loss-r.spent);
  assert.ok(r.cash>=0);
  assert.equal(Object.values(r.kitRuns).reduce((x,y)=>x+y,0),12);
  assert.equal(r.spent,a.investments.slice(0,r.level-1).reduce((x,y)=>x+y,0));
 }
});
test('V2.18 rejects invalid simulation sizes',()=>{
 assert.throws(()=>sim.benchmark(C,items,pilot,0,12));
 assert.throws(()=>sim.benchmark(C,items,pilot,2,0));
});
