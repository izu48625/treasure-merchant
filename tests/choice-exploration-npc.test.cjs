'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../choice-exploration-core.js'),S=require('../choice-exploration-session.js');
const items=['N','C','R','SR','SSR','UR','EX'].map((rarity,i)=>({id:'T'+i,name:'財宝'+i,rarity,kg:1,base:100*(i+1)}));
const lookup=id=>items.find(x=>x.id===id),copy=s=>JSON.parse(JSON.stringify(s));
const row=(tid)=>({tid,id:'T0',q:1,name:'財宝0',rarity:'N',band:'Common',kg:1,value:100});
function fixture(seed=123){const c=S.begin(null,'npc-raid',seed,{},[]),s=c.run,n=s.npcs.actors[0];n.depth=0;n.room=s.world.positions[0];s.loot=[row(1),row(2)];s.nextTid=3;s.safe=[1];return {c,s,n}}
test('V2 NPC deterministic actor generation and independent time-driven activity, no preview mutation',()=>{
 const start=C.start(123),before=copy(start);assert.deepEqual(start.npcs,C.start(123).npcs);
 for(let i=0;i<10;i++){C.npcOptions(start);C.preview(start,'search')}
 assert.deepEqual(start,before);
 let a=start,b=copy(start);for(let i=0;i<8;i++){a=C.step(a,'move',items);b=C.step(b,'move',items)}
 assert.deepEqual(a,b);assert.equal(a.npcs.tick,4);
 assert.notDeepEqual(a.npcs.actors,start.npcs.actors);
});
test('V2 NPC shared stock actually depleted, NPC reward count and guard defeat reflected in world',()=>{
 let foundLoot=false,foundGuard=false;
 for(let seed=1;seed<=80;seed++){
  let c=S.begin(null,'raid',seed,{},[]);
  for(let i=0;i<12;i++){const n=S.advance(c,c.rev,'move',null,items);assert.ok(n);c=n.checkpoint;assert.ok(S.valid(c,lookup))}
  for(const room of c.run.world.layers.flat()){
   if(room.npcTaken){foundLoot=true;assert.equal(room.initialStock-room.stock,room.npcTaken)}
   if(room.npcCleared){foundGuard=true;assert.equal(room.guardLoot,0)}
  }
 }
 assert.ok(foundLoot&&foundGuard);
});
test('V2 NPC trade consumes exact unprotected item, unlocks info, no repeated trade or remote interaction',()=>{
 const {c,s,n}=fixture(),id=n.id,offer=n.offer,act='npc:'+id+':trade';
 assert.ok(C.preview(s,act).allowed);assert.equal(C.preview(s,act).payment,2);
 const next=S.advance(c,0,act,null,items);
 assert.ok(S.valid(next.checkpoint,lookup));const r=next.checkpoint.run;
 assert.deepEqual(r.loot.map(x=>x.tid),[1]);assert.deepEqual(r.safe,[1]);assert.equal(r.npcs.actors[0].loot.length,1);
 assert.ok(r.events.flags.includes(offer));assert.equal(C.preview(r,act).allowed,false);assert.equal(S.advance(next.checkpoint,0,act,null,items),null);
 const far=copy(s);far.npcs.actors[0].depth=1;far.npcs.actors[0].room=0;assert.equal(C.preview(far,act).allowed,false);
});
test('V2 NPC alliance consumes item on success and next fight consumes support',()=>{
 const {s,n}=fixture();const act='npc:'+n.id+':ally';let a;
 for(let seed=1;seed<100000;seed+=137){const r=C.step({...s,seed},act,items);if(r.npcs.ally){a=r;break}}
 assert.ok(a);assert.equal(a.loot.length,1);a.enemy={kind:'巡回型',penalty:0};
 assert.equal(C.preview(a,'fight').modifiers['共闘'],12);const next=C.step(a,'fight',items);assert.equal(next.npcs.ally,null);
});
test('V2 NPC attack transfers finite carried items only once, with new unique IDs',()=>{
 const {s,n}=fixture();n.loot=[{...row(undefined)}];delete n.loot[0].tid;
 const act='npc:'+n.id+':attack';let a;
 for(let seed=1;seed<100000;seed+=137){const r=C.step({...s,seed},act,items);if(r.npcs.actors[0].status==='dead'&&r.hp>0){a=r;break}}
 assert.ok(a);assert.equal(a.loot.length,3);assert.equal(new Set(a.loot.map(x=>x.tid)).size,3);assert.equal(a.npcs.actors[0].loot.length,0);
 assert.ok(a.events.flags.includes(n.offer));assert.equal(C.step(a,act,items),null);
});
test('V2 NPC reload preserves time and decisions, invalid NPC data rejected, older saves accepted',()=>{
 const {c,n}=fixture(),a='npc:'+n.id+':trade';const resumed=copy(c);
 assert.deepEqual(S.advance(c,0,a,null,items),S.advance(resumed,0,a,null,items));
 const bad=copy(c);bad.run.npcs.actors[0].depth=4;assert.equal(S.valid(bad,lookup),false);
 const legacy=copy(c);delete legacy.run.npcs;assert.ok(S.valid(legacy,lookup));assert.equal(C.npcOptions(legacy.run).length,0);
});
