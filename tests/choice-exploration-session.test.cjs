'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const S=require('../choice-exploration-session.js');
const Core=require('../choice-exploration-core.js');
const items=['N','C','R','SR','SSR','UR','EX'].map((rarity,i)=>({id:'T'+i,name:'財宝'+i,rarity,kg:1,base:100*(i+1)}));
const lookup=id=>items.find(x=>x.id===id);
const clone=x=>JSON.parse(JSON.stringify(x));
test('V2 Phase1B valid checkpoint round trip retains seed, odds, reward and revision',()=>{
 const c=S.begin(null,'raid1',174542,{carriedKg:3.4},[12]);
 assert.ok(S.valid(c,lookup));assert.equal(Core.weight(c.run),3.4);
 const n=S.advance(c,0,'search',null,items);
 assert.ok(S.valid(n.checkpoint,lookup));assert.equal(n.settlement,null);
 assert.equal(S.begin(n.checkpoint,'raid2',1,{},[]),null);
 assert.equal(S.advance(n.checkpoint,0,'search',null,items),null);
 const restored=clone(n.checkpoint);
 assert.deepEqual(S.advance(restored,1,'retreat',null,items),S.advance(n.checkpoint,1,'retreat',null,items));
});
test('V2 Phase1B malformed checkpoints rejected without mutation',()=>{
 const c=S.begin(null,'raid',123,{},[11]);
 for(const bad of [{...c,riskUids:[11,11]},{...c,settled:true},{...c,run:{...c.run,seed:0}},{...c,run:{...c.run,hp:101}},{...c,run:{...c.run,safe:[123]}},{...c,run:{...c.run,loot:[{id:'unknown',tid:1}]}}])assert.equal(S.valid(bad,lookup),false);
 assert.ok(S.valid(c,lookup));
});
test('V2 Phase1B terminal session cannot settle again, survives JSON restoration',()=>{
 let c=S.begin(null,'raid',174542,{},[5]);
 c=S.advance(c,0,'search',null,items).checkpoint;
 let end;
 for(let i=0;i<30;i++){end=S.advance(c,c.rev,'retreat',null,items);c=end.checkpoint;if(end.settlement)break}
 assert.ok(end.settlement);assert.ok(S.valid(c,lookup));assert.ok(c.settled);
 assert.deepEqual(end.settlement.reward,c.run.recovered.map(x=>({id:x.id,q:x.q})));
 assert.deepEqual(end.settlement.lostUids,c.run.status==='lost'?[5]:[]);
 assert.equal(S.advance(clone(c),c.rev,'retreat',null,items),null);
 assert.ok(S.begin(c,'next',4,{},[]));
});
