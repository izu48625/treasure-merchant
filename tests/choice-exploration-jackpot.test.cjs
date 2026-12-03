'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../choice-exploration-core.js'),S=require('../choice-exploration-session.js');
const items=['N','C','R','SR','SSR','UR','EX'].map((rarity,i)=>({id:'T'+i,name:'財宝'+i,rarity,kg:1,base:100*(i+1)})),lookup=id=>items.find(x=>x.id===id);
test('every depth has nonzero highest rarity and richer odds deeper, no gear requirement',()=>{
 for(const d of C.DEPTH)assert.equal(d.weights.reduce((a,b)=>a+b,0),1000);
 for(let d=0;d<4;d++){assert.ok(C.DEPTH[d].weights[5]>0);if(d)assert.ok(C.DEPTH[d].weights[5]>C.DEPTH[d-1].weights[5]);}
 let found=false;
 for(let i=1;i<=60000&&!found;i++){const seed=(Math.imul(i,2654435761)>>>0)||1;const s=C.start(seed,{});const n=C.step(s,'search',items);found=n.loot.some(x=>C.legacyBand[x.rarity]===5);}
 assert.ok(found,'unarmored shallow search can actually draw Mythic');
});
test('jackpot location is deterministic, rare and restricted to shallow/middle',()=>{
 let count=0;for(let i=1;i<=10000;i++){const seed=(Math.imul(i,2654435761)>>>0)||1;const x=C.jackpotLocation(seed);assert.deepEqual(x,C.jackpotLocation(seed));if(x){count++;assert.ok(x.depth===0||x.depth===1);assert.ok(x.room<C.generateWorld(seed).layers[x.depth].length)}}
 assert.ok(count>220&&count<380,'rare opportunity approximately 3%: '+count);
});
test('jackpot needs searched location, no gear or inherited key, only one claim, no replay after restore',()=>{
 let seed=1;while(!C.jackpotLocation(seed)&&seed<100000)seed++;assert.ok(C.jackpotLocation(seed));
 let c=S.begin(null,'jackpot',seed,{},[]),s=c.run,x=s.events.jackpot;
 s.world.depth=x.depth;s.world.positions[x.depth]=x.room;
 assert.equal(C.preview(s,'event:jackpot:open').allowed,false);
 C.site(s).searches++;s.turns++;s.remaining-=15;
 assert.ok(S.valid(c,lookup));assert.equal(C.preview(s,'event:jackpot:open').p,100);
 const n=S.advance(c,0,'event:jackpot:open',null,items);assert.ok(S.valid(n.checkpoint,lookup));assert.equal(n.checkpoint.run.loot.length,1);assert.ok(C.legacyBand[n.checkpoint.run.loot[0].rarity]>=3);
 assert.equal(S.advance(n.checkpoint,0,'event:jackpot:open',null,items),null);
 assert.equal(C.step(n.checkpoint.run,'event:jackpot:open',items),null);
 const restored=JSON.parse(JSON.stringify(c));assert.deepEqual(S.advance(restored,0,'event:jackpot:open',null,items),n);
 const bad=JSON.parse(JSON.stringify(c));bad.run.events.jackpot.room=99;assert.equal(S.valid(bad,lookup),false);
 delete restored.run.events.jackpot;assert.ok(S.valid(restored,lookup));assert.equal(C.preview(restored.run,'event:jackpot:open').allowed,false);
});
