'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../choice-exploration-core.js'),S=require('../choice-exploration-session.js');
const items=['N','C','R','SR','SSR','UR','EX'].map((rarity,i)=>({id:'T'+i,name:'財宝'+i,rarity,base:100*10**i,kg:1}));
const lookup=id=>items.find(x=>x.id===id),round=x=>JSON.parse(JSON.stringify(x));
const start=(seed=123,version=6)=>{const c=S.begin(null,'raid-'+seed,seed,{capacity:6,carriedKg:2},[],true,true,true,true,true,version);c.catalogVersion=1;c.gearRiskValue=500;return c};
const uiRoot={TreasureChoiceCore:C};new Function('window',fs.readFileSync(path.join(__dirname,'..','choice-exploration-ui.js'),'utf8'))(uiRoot);
test('V2.17 reports survive roundtrip, track actions and discard without changing time, and history is bounded and appraisal-safe',()=>{
 let seed=1337,history=[],appraised=0,discarded=0,transitions=0;
 for(let i=0;i<100;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;let c=start(seed);
  for(let j=0;j<120&&S.active(c);j++){
   const s=c.run,p=C.returnPlan(s);let a,tid;
   if(C.reviewCargo(s)){a='discard';tid=s.loot[0].tid;discarded++}
   else if(p.level==='return'||p.level==='emergency'||s.loot.length>=5)a=p.action;
   else if(s.enemy)a='stealth';else if(C.preview(s,'search').allowed)a='search';else a='move';
   if(a!=='discard'&&!C.preview(s,a)?.allowed)a='retreat';
   const next=S.advance(c,c.rev,a,tid,items);assert.ok(next);assert.ok(S.valid(next.checkpoint,lookup));
   if(a==='discard'){assert.equal(next.checkpoint.run.remaining,s.remaining);assert.equal(next.checkpoint.run.report.discarded.length,s.report.discarded.length+1)}
   c=round(next.checkpoint);assert.ok(S.valid(c,lookup));transitions++;
  }
  assert.equal(S.active(c),false);
  history=S.recordHistory(history,c);assert.ok(S.historyValid(history));
  assert.equal(history[0].turns,c.run.turns);assert.equal(history[0].waiting,S.pending(c));assert.equal(history.length,Math.min(30,i+1));
  if(S.pending(c)){
   const pending=history[0],n=S.appraise(c,c.rev);assert.ok(n);assert.equal(S.appraise(n.checkpoint,n.checkpoint.rev),null);
   const updated=S.recordHistory(history,n.checkpoint);assert.equal(updated.length,history.length);assert.equal(updated[0].id,pending.id);assert.equal(updated[0].waiting,false);assert.equal(updated[0].value[0],updated[0].value[1]);assert.ok(S.historyValid(updated));history=updated;appraised++;
  }
  assert.deepEqual(S.recordHistory(history,c).map(x=>x.id),history.map(x=>x.id));
 }
 assert.ok(transitions>100);assert.ok(appraised>0);assert.ok(discarded>0);
});
test('V2.17 legacy raids keep optional report fields absent and malformed reports are rejected',()=>{
 const old=start(123,5);assert.equal(old.run.report,undefined);assert.ok(S.valid(old,lookup));
 const c=start();c.run.report.actions.search=1;assert.equal(S.valid(c,lookup),false);
 assert.equal(S.historyValid([{id:'bad'}]),false);
});
test('V2.17 first-sortie guide is dismissible and can be reopened without an asset mutation',()=>{
 let c=null;const ui=uiRoot.TreasureChoiceUI.create(items,{get:()=>c,valid:()=>true,loadout:()=>'',history:()=>[]});
 assert.match(ui.view(),/初めての財宝探索/);ui.action('guide');assert.doesNotMatch(ui.view(),/初めての財宝探索/);
 ui.action('guide');assert.match(ui.view(),/初めての財宝探索/);assert.equal(c,null);
});
