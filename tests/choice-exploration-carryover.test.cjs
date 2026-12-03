'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../choice-exploration-core.js'),S=require('../choice-exploration-session.js');
const items=['N','C','R','SR','SSR','UR','EX'].map((rarity,i)=>({id:'T'+i,name:'財宝'+i,rarity,kg:1,base:100*(i+1)}));
const lookup=id=>items.find(x=>x.id===id),copy=x=>JSON.parse(JSON.stringify(x));
function terminal(s,status){return {...s,status,hp:status==='lost'?0:s.hp}}
function retreat(c){for(let i=0;i<30;i++){const n=S.advance(c,c.rev,'retreat',null,items);assert.ok(n);c=n.checkpoint;if(n.settlement)return c}throw Error('no settlement')}
test('carryover: only reusable information and unspent keys survive extraction; no current-raid routes',()=>{
 const s=C.start(123);s.events.flags=['clue','trapKnown','key','exit','secret','panelOff','dossier'];
 assert.deepEqual(C.carryFrom(s),[]);
 const ended=terminal(s,'escaped');
 assert.deepEqual(C.carryFrom(ended),['clue','trapKnown','key','dossier']);
 const next=S.begin({settled:true,run:ended},'next',456,{},[]);
 assert.deepEqual(next.run.events.inherited,['clue','trapKnown','key','dossier']);assert.deepEqual(next.run.events.flags,next.run.events.inherited);assert.ok(S.valid(next,lookup));
 assert.equal(C.preview(next.run,'escape-secret').allowed,false);assert.equal(C.preview(next.run,'escape-exit').allowed,false);
});
test('carryover: death discards new knowledge and physical key; saved unspent records survive',()=>{
 const s=C.start(123,{},['clue','key','dossier']);s.events.flags.push('trapKnown','exit');
 assert.deepEqual(C.carryFrom(terminal(s,'lost')),['clue','dossier']);
 s.events.flags=s.events.flags.filter(f=>f!=='dossier');
 assert.deepEqual(C.carryFrom(terminal(s,'lost')),['clue']);
 assert.deepEqual(C.carryFrom(terminal(C.start(123),'lost')),[]);
});
test('carryover: ledger requires another expedition and is mutually exclusive with vault loot',()=>{
 let s=C.start(123,{},['clue','key']);s=C.step(s,'deeper',items);s=C.step(s,'deeper',items);
 assert.ok(C.preview(s,'event:vault:ledger').allowed);
 s=C.step(s,'event:vault:ledger',items);
 assert.ok(s.events.flags.includes('dossier'));assert.equal(s.loot.length,0);
 assert.equal(C.preview(s,'event:vault:unlock').allowed,false);
 s=C.step(s,'deeper',items);assert.equal(C.preview(s,'event:heirloom:unlock').allowed,false);
 const next=C.start(456,{},C.carryFrom(terminal(s,'escaped')));
 assert.ok(next.events.inherited.includes('dossier'));
});
test('carryover: deepest room consumes dossier and key, awards one Legendary or Mythic item, cannot replay',()=>{
 let c=S.begin({settled:true,run:terminal(C.start(123,{},['clue','key','dossier']),'escaped')},'next',456,{},[]);
 for(let i=0;i<3;i++){c=S.advance(c,c.rev,'deeper',null,items).checkpoint;assert.ok(S.valid(c,lookup))}
 assert.equal(C.preview(c.run,'event:vault:ledger').allowed,false);
 assert.equal(C.preview(c.run,'event:heirloom:unlock').p,100);
 const n=S.advance(c,c.rev,'event:heirloom:unlock',null,items);assert.ok(S.valid(n.checkpoint,lookup));
 const s=n.checkpoint.run;assert.equal(s.loot.length,1);assert.ok(C.legacyBand[s.loot[0].rarity]>=4);
 assert.equal(s.events.flags.includes('dossier'),false);assert.equal(s.events.flags.includes('key'),false);
 assert.equal(S.advance(n.checkpoint,c.rev,'event:heirloom:unlock',null,items),null);
 assert.equal(C.step(s,'event:heirloom:unlock',items),null);
 assert.deepEqual(C.carryFrom(terminal(s,'escaped')),['clue']);
 assert.deepEqual(C.carryFrom(terminal(s,'lost')),['clue']);
});
test('carryover: actual settlement, serialization and second departure preserve valid state; legacy migration',()=>{
 let c=S.begin(null,'one',123,{},[]);c.run.events.flags=['clue','key'];c.run.turns=1;c.run.remaining=285;delete c.run.events.inherited;
 assert.ok(S.valid(c,lookup));c=retreat(c);assert.ok(S.valid(c,lookup));const saved=copy(c);
 const next=S.begin(saved,'two',456,{},[]);
 assert.ok(S.valid(next,lookup));
 assert.deepEqual(next.run.events.inherited,c.run.status==='escaped'?['clue','key']:[]);
 const bad=copy(next);bad.run.events.inherited.push('exit');assert.equal(S.valid(bad,lookup),false);
 const unknown=copy(next);unknown.run.events.inherited.push('unknown');assert.equal(S.valid(unknown,lookup),false);
});
test('carryover: declining secret room preserves dossier, refuses legacy same-raid unlock',()=>{
 let s=C.start(123,{},['dossier']);for(let i=0;i<3;i++)s=C.step(s,'deeper',items);
 const before=copy(s);const n=C.step(s,'event:heirloom:leave',items);assert.deepEqual(s,before);assert.ok(n.events.flags.includes('dossier'));assert.equal(C.preview(n,'event:heirloom:force').allowed,false);
 delete s.events.inherited;assert.equal(C.preview(s,'event:heirloom:force').allowed,false);
});
