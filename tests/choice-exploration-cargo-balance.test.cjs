'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../choice-exploration-core.js'),S=require('../choice-exploration-session.js');
const items=['N','C','R','SR','SSR','UR'].map((rarity,i)=>({id:'T'+i,name:'財宝'+i,rarity,base:100,kg:9}));
const start=(kg=0,version=4)=>C.start(123,{carriedKg:kg,capacity:12},[],true,true,true,true,true,version);
const lookup=id=>items.find(x=>x.id===id);
function row(tid,kg=9){return {tid,id:'T0',name:'財宝0',rarity:'N',band:'Common',q:1,value:100,kg}}
test('cargo stages include gear and use exact limit thresholds',()=>{
 for(const [kg,level,move,retreat] of [[8.4,0,0,0],[12,1,0,0],[15.6,2,3,5],[17.9,3,6,12],[18,4,10,20],[30,4,10,20]]){
  const s=start(kg);const c=C.cargoState(s);assert.equal(c.level,level);assert.equal(c.moveTime,move);assert.equal(c.returnTime,retreat);assert.equal(C.canAcquire(s),level<4);
 }
});
test('movement, stealth and both special exits share cargo burden while legacy is unchanged',()=>{
 const a=start(18),b=start(18,3);
 for(const s of [a,b])s.events.flags.push('exit','secret');
 assert.equal(C.preview(a,'move').cost,C.preview(b,'move').cost+10);
 assert.equal(C.preview(a,'deeper').cost,C.preview(b,'deeper').cost+10);
 assert.equal(C.preview(a,'stealth').modifiers.積載超過,-15);
 assert.equal(C.preview(a,'retreat').cost,C.preview(b,'retreat').cost+20);
 for(const k of ['escape-exit','escape-secret']){assert.equal(C.preview(a,k).cost,C.preview(b,k).cost+20);assert.equal(C.preview(a,k).modifiers.積載超過,-15);}
 assert.equal(C.step(a,'move',items).fatigue,9);assert.equal(C.step(b,'move',items).fatigue,3);
 a.remaining=0;assert.equal(C.preview(a,'retreat').cost,5);assert.equal(C.preview(a,'retreat').abandonOnSuccess,true);
});
test('heavy discovery can cross 150 percent; subsequent loot is blocked until discarded',()=>{
 const s=start(17);let n;
 for(let seed=1;seed<100000;seed+=137){s.seed=seed;n=C.step(s,'search:thorough',items);if(n?.loot.length)break}
 assert.equal(n.loot.length,1);assert.equal(C.weight(n),26);assert.equal(C.canAcquire(n),false);assert.equal(C.site(n).stock,C.site(s).stock-1);
 n.enemy=null;assert.equal(C.preview(n,'search').allowed,false);assert.equal(C.preview(n,'search:quick').allowed,false);
 const lighter=C.discard(n,n.loot[0].tid);assert.equal(C.weight(lighter),17);assert.equal(C.canAcquire(lighter),true);assert.equal(C.preview(lighter,'search').allowed,true);
});
test('overloaded combat remains possible; recovery leaves NPC cargo on site',()=>{
 const s=start(17),n=s.npcs.actors[0];n.depth=0;n.room=s.world.positions[0];n.status='dead';n.hp=0;n.loot=[row(1),row(2),row(3)].map(({tid,...x})=>x);
 const a='npc:'+n.id+':recover',r=C.step(s,a,items);
 assert.equal(r.loot.length,1);assert.equal(r.npcs.actors[0].loot.length,2);assert.equal(C.preview(r,a).allowed,false);
 const lighter=C.discard(r,r.loot[0].tid);assert.equal(C.preview(lighter,a).allowed,true);
 r.enemy={kind:'巡回型',penalty:0};assert.equal(C.preview(r,'fight').allowed,true);assert.equal(C.preview(r,'retreat').allowed,true);
});
test('cargo balance is opt-in and checkpoint validates after round trip',()=>{
 const c=S.begin(null,'raid',123,{},[],true,true,true,true,true,4);c.catalogVersion=1;
 assert.equal(c.run.cargoBalance,1);assert.equal(c.run.routeBalance,1);assert.equal(c.run.gearBalance,1);
 assert.ok(S.valid(JSON.parse(JSON.stringify(c)),lookup));
 const n=S.advance(c,0,'deeper',null,items);assert.ok(S.valid(n.checkpoint,lookup));n.checkpoint.run.cargoBalance=2;assert.equal(S.valid(n.checkpoint,lookup),false);
 assert.equal(start(30,3).cargoBalance,undefined);assert.equal(C.canAcquire(start(30,3)),true);
});
