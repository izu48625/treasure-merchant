'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../choice-exploration-core.js'),S=require('../choice-exploration-session.js');
const items=['N','C','R','SR','SSR','UR','EX'].map((rarity,i)=>({id:'T'+i,name:'財宝'+i,rarity,group:'骨董・道具',kg:1,base:100*(i+1)}));
const lookup=id=>items.find(x=>x.id===id);
function row(id,tid,q=1,extra={}){const x=lookup(id);return {id,name:x.name,rarity:x.rarity,band:C.CFG.bands[C.legacyBand[x.rarity]],kg:x.kg,q,value:Math.round(x.base*C.QUALITY_FACTORS[q]),...(tid===undefined?{}:{tid}),...extra}}
const root={TreasureChoiceCore:C,confirm:()=>true};new Function('window',fs.readFileSync(path.join(__dirname,'..','choice-exploration-ui.js'),'utf8'))(root);
const make=s=>root.TreasureChoiceUI.create(items,{get:()=>({id:'raid',rev:3,run:s}),valid:()=>true,advance:()=>{},loadout:()=>''});
const begin=(seed=123,gear={})=>S.begin(null,'raid',seed,gear,[],true,true,true,true,true,6);
function npcFixture(){
 const c=begin(),s=c.run,n=s.npcs.actors[0];s.remaining=270;s.turns=2;s.report.actions.other=2;s.npcs.tick=1;
 n.depth=0;n.room=s.world.positions[0];for(const x of s.npcs.actors.slice(1))x.status='escaped';
 s.loot=[row('T0',1)];s.nextTid=2;s.seed=1;return {c,s,n};
}
test('V2.21B seeded audit: rare event rates, no duplicate local placements, all roles represented',()=>{
 let seed=123456789,jackpot=0,forgotten=0;const counts={},roles={};
 for(let i=0;i<20000;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const events=C.specialLocations(seed),world=C.generateWorld(seed);
  assert.equal(new Set(events.map(x=>x.id)).size,events.length);
  assert.equal(new Set(events.map(x=>x.depth+':'+x.room)).size,events.length);
  for(const e of events){const def=C.SPECIAL_EVENTS.find(x=>x.id===e.id);assert.ok(def.rare||def.rooms.includes(world.layers[e.depth][e.room].name));counts[e.id]=(counts[e.id]||0)+1;if(e.id==='forgotten')forgotten++;}
  if(C.jackpotLocation(seed))jackpot++;
  for(const n of C.npcStart(seed,world,true).actors)roles[n.role]=(roles[n.role]||0)+1;
 }
 assert.ok(forgotten>140&&forgotten<260);assert.ok(jackpot>500&&jackpot<700);
 assert.equal(Object.keys(counts).length,13);for(const [id,n] of Object.entries(counts))if(id!=='forgotten')assert.ok(n>6000&&n<9500);
 assert.equal(Object.keys(roles).length,7);for(const n of Object.values(roles))assert.ok(n>9000&&n<11000);
});
test('V2.21B actual event outcomes show probability, armor-aware damage, existing flags and net fatigue, without mutation',()=>{
 const c=begin(123,{defense:12}),s=c.run;s.world.depth=2;s.report.maxDepth=2;s.events.cacheDepth=C.eventStart(s.initialSeed).cacheDepth;
 s.events.flags.push('clue','secret');s.hp=80;s.fatigue=20;
 const p=C.preview(s,'event:vault:break'),before=JSON.stringify(s),rows=C.eventOutcomeDetails(s,p);
 assert.ok(p.allowed);assert.equal(rows.reduce((a,x)=>a+x.rate,0),100);
 assert.equal(rows[0].reward,2);assert.equal(rows[0].minBand,'Rare');assert.equal(rows[0].alert,24);assert.equal(rows[0].fatigue,3);
 assert.equal(rows[1].hp,-C.damage(s,12));assert.equal(rows[1].enemy,true);
 assert.equal(rows[2].hp,-C.damage(s,18));assert.equal(rows[2].reward,0);
 const survey=C.eventOutcomeDetails(s,C.preview(s,'event:vault:survey'));assert.deepEqual(survey[0].known,['secret']);assert.deepEqual(survey[0].flags,[]);
 const unlock=C.preview(s,'event:vault:unlock');assert.equal(unlock.allowed,false);assert.match(unlock.reason,/鍵/);
 assert.equal(JSON.stringify(s),before);
 const ui=make(s);ui.action('events');const html=ui.view();assert.ok(html.includes('結果別の報酬・代償'));assert.ok(html.includes('取得済：隠し通路'));assert.ok(html.includes('Rare以上 最大2点'));
});
test('V2.21B all situation options use the same blocked preview as settlement during cargo review',()=>{
 const {c,s,n}=npcFixture();C.site(s).searches=1;s.gear.carriedKg=12;s.cargoReview=[1];
 assert.ok(S.valid(c,lookup));const all=[...C.eventOptions(s).flatMap(e=>e.choices),...C.npcOptions(s).flatMap(n=>n.choices)];assert.ok(all.length>2);
 for(const p of all){assert.equal(p.allowed,false);assert.equal(p.reason,'先にバッグの重量を確認');assert.equal(C.preview(s,p.action).allowed,false);assert.equal(S.advance(c,c.rev,p.action,null,items),null)}
 assert.equal(C.preview(s,'npc:'+n.id+':trade').reason,'先にバッグの重量を確認');
});
test('V2.21B reject certain same-action NPC withdrawal before payment; a viable alliance still transfers exactly once',()=>{
 const {c,s,n}=npcFixture(),action='npc:'+n.id+':ally';
 for(let i=0;i<C.NPC_POLICY[n.role].limit-1;i++)n.loot.push(row('T1'));
 assert.ok(S.valid(c,lookup));const before=JSON.stringify(s),blocked=C.preview(s,action);
 assert.equal(blocked.allowed,false);assert.match(blocked.reason,/撤退/);assert.equal(C.step(s,action,items),null);assert.equal(JSON.stringify(s),before);
 const ui=make(s);ui.action('events');assert.match(ui.view(),/この行動中に撤退するため協力不可/);
 n.loot=[];C.site(s).guardLoot=0;const p=C.preview(s,action);assert.ok(p.allowed);assert.equal(p.paymentValue,100);
 const result=S.advance(c,c.rev,action,null,items);assert.ok(result);const next=result.checkpoint.run;
 assert.equal(next.loot.length,0);assert.equal(next.npcs.ally,n.id);assert.equal(next.npcs.actors[0].loot.length,1);
 assert.equal(next.report.traded,1);assert.ok(S.valid(result.checkpoint,lookup));assert.equal(S.advance(result.checkpoint,c.rev,action,null,items),null);assert.equal(C.step(next,action,items),null);
});
test('V2.21B NPC barter protects safe and hidden items and shows actual known cost only',()=>{
 const {c,s,n}=npcFixture(),action='npc:'+n.id+':trade';s.safe=[1];s.loot.push(row('T2',2));
 let tid=3;while(C.appraisalRoll(s.initialSeed,tid)===null)tid++;
 s.loot.push(row('T6',tid,C.appraisalRoll(s.initialSeed,tid),{unappraised:true}));s.nextTid=tid+1;
 const p=C.preview(s,action);assert.ok(p.allowed);assert.equal(p.payment,2);assert.equal(p.paymentValue,300);
 const ui=make(s);ui.action('events');const html=ui.view();assert.ok(html.includes('財宝2（基準評価 300G）'));assert.ok(!html.includes('財宝6'));
 assert.ok(S.valid(c,lookup));const next=S.advance(c,c.rev,action,null,items).checkpoint;
 assert.deepEqual(next.run.loot.map(x=>x.tid),[1,tid]);assert.ok(next.run.events.flags.includes(n.offer));assert.ok(S.valid(next,lookup));assert.equal(C.step(next.run,action,items),null);
});
test('V2.21B event reward still commits only once, preserves key consumption and save validity',()=>{
 const c=begin(),s=c.run;s.world.depth=2;s.report.maxDepth=2;s.events.flags.push('key');s.turns=1;s.report.actions.other=1;s.remaining=280;s.npcs.tick=1;
 for(const n of s.npcs.actors)n.status='escaped';
 assert.ok(S.valid(c,lookup));const next=S.advance(c,c.rev,'event:vault:unlock',null,items).checkpoint;
 assert.equal(next.run.loot.length,2);assert.equal(next.run.events.flags.includes('key'),false);assert.ok(next.run.events.done.includes('vault'));assert.ok(S.valid(next,lookup));
 assert.equal(C.step(next.run,'event:vault:unlock',items),null);assert.equal(C.step(next.run,'event:vault:break',items),null);
});
