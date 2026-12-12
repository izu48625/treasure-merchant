'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../choice-exploration-core.js'),S=require('../choice-exploration-session.js');
const items=['N','C','R','SR','SSR','UR','EX'].flatMap((rarity,i)=>[.2,1,4,9].map((kg,j)=>({id:'T'+i+'-'+j,name:'財宝'+i+'-'+j,rarity,base:100*(i+1)**3,kg,group:'骨董・道具'})));
const lookup=id=>items.find(x=>x.id===id);
const rng=seed=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
const roundtrip=x=>JSON.parse(JSON.stringify(x));
const profiles=[{}, {capacity:6,carriedKg:3,stealth:12},{capacity:22,defense:20,fight:25,armorBonus:10},{capacity:12,fieldTool:'ITM-00905',extraTools:['ITM-00011','ITM-00012']},{capacity:12,carriedKg:16,retreat:20}];
function actions(s){
 return [...new Set(['search','stealth','fight','retreat','move','deeper','back','observe','rest','escape-exit','escape-secret',...C.searchOptions(s).map(p=>p.action),...C.toolOptions(s).map(p=>p.action),...C.gearOptions(s).map(p=>p.action),...C.mapRoutes(s).map(p=>p.action),...C.eventOptions(s).flatMap(e=>e.choices.map(p=>p.action)),...C.npcOptions(s).flatMap(n=>n.choices.map(p=>p.action))])].filter(a=>C.preview(s,a)?.allowed);
}
test('A04 seeded legal-action stress: 1500 raids, every checkpoint survives serialization and single settlement',()=>{
 const stream=rng(1337),counts={};let transitions=0,escaped=0,lost=0,appraisals=0;
 for(let k=0;k<1500;k++){
  const seed=(stream()*4294967296)>>>0,rand=rng(seed^0x332211);
  let c=S.begin(null,'raid-'+seed,seed,profiles[k%5],[1,2],true,true,true,true,true,4);c.catalogVersion=1;
  assert.ok(S.valid(c,lookup),'invalid start '+seed);const history=[];
  for(let i=0;i<90&&S.active(c);i++){
   const s=c.run,opts=actions(s).filter(a=>a!=='retreat'||s.remaining<70||rand()<.08).map(a=>({a}));
   for(const x of s.loot){
    if(rand()<.13&&C.protect(s,x.tid))opts.push({a:'protect',tid:x.tid});
    if(rand()<.15||!C.canAcquire(s))opts.push({a:'discard',tid:x.tid});
   }
   if(!opts.length)opts.push({a:'retreat'});
   const {a,tid}=opts[Math.floor(rand()*opts.length)];history.push(a+(tid===undefined?'':':'+tid));
   const label='seed '+seed+' action '+history.join(',');
   const before=JSON.stringify(c),n=S.advance(c,c.rev,a,tid,items);
   assert.ok(n,label);assert.equal(JSON.stringify(c),before,'input mutated '+label);
   assert.equal(n.checkpoint.rev,c.rev+1,label);
   assert.equal(S.advance(n.checkpoint,c.rev,a,tid,items),null,'stale revision '+label);
   assert.ok(S.valid(n.checkpoint,lookup),label);
   assert.ok(n.checkpoint.run.remaining<=s.remaining,label);
   assert.ok(n.checkpoint.run.nextTid>=s.nextTid,label);
   for(let d=0;d<4;d++)for(let j=0;j<s.world.layers[d].length;j++){
    const old=s.world.layers[d][j],next=n.checkpoint.run.world.layers[d][j];
    assert.ok(next.stock<=old.stock&&next.guardLoot<=old.guardLoot,'stock regenerated '+label);
   }
   // Deterministic replay from the same input should have identical checkpoint AND settlement.
   if(i===0||n.settlement)assert.deepEqual(S.advance(roundtrip(c),c.rev,a,tid,items),n,label);
   c=roundtrip(n.checkpoint);assert.ok(S.valid(c,lookup),'reload '+label);
   transitions++;const kind=a.split(':')[0];counts[kind]=(counts[kind]||0)+1;
   if(n.settlement){
    assert.equal(S.active(c),false,label);
    assert.deepEqual(n.settlement.reward,c.run.recovered.filter(x=>!x.unappraised).map(x=>({id:x.id,q:x.q})),label);
    assert.deepEqual(n.settlement.lostUids,c.run.status==='lost'?[1,2]:[],label);
    assert.equal(S.advance(c,c.rev,'retreat',null,items),null,'double settlement '+label);
   }
  }
  assert.equal(S.active(c),false,'raid failed to terminate '+seed);
  if(c.run.status==='escaped')escaped++;else lost++;
  if(S.pending(c)){
   const n=S.appraise(c,c.rev);assert.ok(n);assert.ok(S.valid(roundtrip(n.checkpoint),lookup));
   assert.deepEqual(n.reward,c.run.recovered.filter(x=>x.unappraised).map(x=>({id:x.id,q:x.q})));
   assert.equal(S.appraise(n.checkpoint,c.rev),null);
   assert.equal(S.appraise(n.checkpoint,n.checkpoint.rev),null);
   assert.equal(S.pending(n.checkpoint),false);appraisals++;
  }
 }
 assert.equal(escaped+lost,1500);assert.ok(escaped>0&&lost>0&&appraisals>0);
 for(const kind of ['search','stealth','fight','retreat','deeper','back','move','observe','rest','event','npc','gear','tool','map','protect','discard','escape-exit','escape-secret'])assert.ok(counts[kind]>0,'uncovered '+kind);
 console.log('A04 audit '+JSON.stringify({raids:1500,transitions,escaped,lost,appraisals,counts}));
});
test('A04 NPC recovery conserves individual items while leaving excess in corpse',()=>{
 const c=S.begin(null,'npc-conservation',123,{capacity:12,carriedKg:17},[],true,true,true,true,true,4);c.catalogVersion=1;
 const s=c.run,n=s.npcs.actors[0],it=items.find(x=>x.kg===9);
 n.status='dead';n.hp=0;n.depth=0;n.room=s.world.positions[0];
 n.loot=[1,2,3].map(q=>({id:it.id,name:it.name,rarity:it.rarity,band:'Common',kg:it.kg,q,value:Math.round(it.base*C.QUALITY_FACTORS[q])}));
 assert.ok(S.valid(c,lookup));
 const original=n.loot.map(x=>x.q);
 const a='npc:'+n.id+':recover',next=S.advance(c,0,a,null,items);
 assert.ok(next);assert.ok(S.valid(next.checkpoint,lookup));
 assert.equal(next.checkpoint.run.loot.length,1);
 assert.deepEqual([...next.checkpoint.run.loot.map(x=>x.q),...next.checkpoint.run.npcs.actors[0].loot.map(x=>x.q)],original);
 assert.equal(S.advance(next.checkpoint,1,a,null,items),null,'overloaded recovery cannot duplicate or remove items');
});
