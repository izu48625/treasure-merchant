'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../choice-exploration-core.js'),S=require('../choice-exploration-session.js');
const items=['N','C','R','SR','SSR','UR','EX'].map((rarity,i)=>({id:'T'+i,name:'財宝'+i,rarity,kg:1,base:100*(i+1)}));
const lookup=id=>items.find(x=>x.id===id),copy=x=>JSON.parse(JSON.stringify(x));
function choose(s,a,condition){for(let seed=1;seed<100000;seed+=137){const n=C.step({...s,seed},a,items);if(n&&condition(n))return n}throw Error('No outcome: '+a)}
function searched(s){C.site(s).searches++;s.turns++;s.remaining-=15;return s}
test('V2 Phase2C declarative graph has 8 events with distinct actions; conditional options and no mutation',()=>{
 assert.equal(C.EVENTS.length,8);assert.equal(new Set(C.EVENTS.map(e=>e.id)).size,8);
 assert.ok(C.EVENTS.every(e=>e.choices.length>=2));
 const s=C.start(123);assert.equal(C.eventOptions(s).length,0);searched(s);
 const before=copy(s);assert.ok(C.eventOptions(s).some(e=>e.id==='letter'));assert.deepEqual(s,before);
 assert.equal(C.preview(s,'event:vault:unlock').allowed,false);
 assert.equal(C.step(s,'event:vault:unlock',items),null);
 assert.equal(C.preview(s,'event:unknown:unknown'),null);
});
test('V2 Phase2C clue and key routes open the same vault once, consume key, use dedicated loot table',()=>{
 let s=searched(C.start(123));s=choose(s,'event:letter:read',n=>n.events.flags.includes('clue'));
 assert.ok(s.events.done.includes('letter'));assert.equal(C.preview(s,'event:letter:inspect').allowed,false);
 s=searched(C.step(s,'deeper',items));s=choose(s,'event:cabinet:pick',n=>n.events.flags.includes('key'));s=C.step(s,'deeper',items);
 assert.equal(C.preview(s,'event:vault:unlock').p,100);
 const before=s.loot.length,n=C.step(s,'event:vault:unlock',items);
 assert.equal(n.loot.length,before+2);assert.ok(n.loot.slice(before).every(x=>C.legacyBand[x.rarity]>=2));
 assert.equal(n.events.flags.includes('key'),false);assert.ok(n.events.done.includes('vault'));assert.equal(C.step(n,'event:vault:unlock',items),null);
});
test('V2 Phase2C alternative choices change future route, knowledge and danger',()=>{
 let s=searched(C.start(321)),exit=choose(s,'event:letter:inspect',n=>n.events.flags.includes('exit'));
 assert.equal(C.preview(exit,'escape-exit').allowed,true);assert.equal(exit.events.flags.includes('clue'),false);
 s=choose(s,'event:letter:read',n=>n.events.flags.includes('clue'));s=searched(C.step(s,'deeper',items));
 s=C.step(s,'event:cabinet:note',items);s=C.step(s,'deeper',items);
 assert.equal(C.preview(s,'event:vault:unlock').allowed,false);assert.equal(C.preview(s,'event:vault:break').modifiers['知識'],15);
 const forced=choose(s,'event:vault:break',n=>n.last.outcome>=3);
 assert.ok(forced.enemy);assert.ok(forced.alert>s.alert);assert.ok(forced.hp<s.hp);
 const secret=choose(s,'event:vault:survey',n=>n.events.flags.includes('secret'));
 assert.equal(C.preview(secret,'escape-secret').cost,10);assert.equal(C.preview(secret,'escape-secret').allowed,true);
 assert.equal(secret.loot.length,s.loot.length);
});
test('V2 Phase2C emergency exit is locked by alert, panel can unlock, routes settle once',()=>{
 let s=searched(C.start(321));s=choose(s,'event:letter:inspect',n=>n.events.flags.includes('exit'));
 s=C.step(s,'deeper',items);s.alert=85;
 assert.equal(C.preview(s,'escape-exit').allowed,false);
 s=choose(s,'event:panel:disable',n=>n.events.flags.includes('panelOff'));s.alert=85;
 assert.equal(C.preview(s,'escape-exit').allowed,true);
 const escaped=choose(s,'escape-exit',n=>n.status==='escaped');assert.equal(s.remaining-escaped.remaining,15);
 assert.equal(C.step(escaped,'escape-exit',items),null);
 assert.equal(C.preview({...s,enemy:{kind:'巡回型',penalty:0}},'escape-exit').allowed,false);
});
test('V2 Phase2C event states and choices survive checkpoints; no replay on stale revision',()=>{
 const c=S.begin(null,'raid',123,{},[]);searched(c.run);
 assert.ok(S.valid(c,lookup));const n=S.advance(c,0,'event:letter:inspect',null,items);
 assert.ok(S.valid(n.checkpoint,lookup));assert.deepEqual(n,S.advance(copy(c),0,'event:letter:inspect',null,items));
 assert.equal(S.advance(n.checkpoint,0,'event:letter:inspect',null,items),null);
 const bad=copy(n.checkpoint);bad.run.events.flags.push('unknown');assert.equal(S.valid(bad,lookup),false);
 const legacy=copy(c);delete legacy.run.events;delete legacy.run.npcs;assert.ok(S.valid(legacy,lookup));assert.equal(C.eventOptions(legacy.run).length,0);
});
