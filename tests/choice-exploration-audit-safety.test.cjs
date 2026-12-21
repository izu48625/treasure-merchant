'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../choice-exploration-core.js'),S=require('../choice-exploration-session.js');
const catalog=[{id:'T0',name:'財宝',rarity:'N',base:100,kg:1}];
const lookup=id=>catalog.find(x=>x.id===id);
const begin=(risk=[1])=>S.begin(null,'raid',123,{},risk,true,true,true,true,true,3);
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
test('malformed checkpoint validation returns false instead of throwing',()=>{
 for(const bad of [0,false,'x',{},null,[]])assert.equal(S.valid(bad,lookup),false);
 const c=begin();c.run.world.layers[0]=null;assert.equal(S.valid(c,lookup),false);
 const n=begin();n.run.events.inherited=null;n.run.events.done=['heirloom'];assert.equal(S.valid(n,lookup),false);
 const m=begin();m.run.loot=[null];assert.equal(S.valid(m,lookup),false);
});
test('reserved raid UIDs are excluded from real arcade groups and stale stake is not consumed',()=>{
 const state={choiceRun:begin(),inv:[{uid:1,id:'T0',q:1},{uid:2,id:'T0',q:1}],favorites:[]};
 const deleted=[],messages=[];
 const a=new Function('window','state','item','RARITY','storageReady','toast','confirm','markDelete','selected','short','quality','receive','saveWithCommit','render','active','const storageReplacing=false,actionPersisting=false,merchantUpgradeBlocked=()=>!!state.choiceRun,QM=[700,1000,1600,2800],price=it=>BigInt(it.base);\n'+read('arcade.js')+'\nreturn {arcadeGroups,arcadeChallenge,select:(key,n)=>{arcadeTarget="T0";arcadeSelected.set(key,n)}};')({TreasureChoiceSession:S,crypto:{getRandomValues:a=>{a[0]=9999;return a}}},state,lookup,['N'],true,m=>messages.push(m),()=>true,uid=>deleted.push(uid),new Set(),String,()=>1,()=>{},fn=>fn(),()=>{},'arcade');
 assert.equal(S.reserved(state.choiceRun,1),true);assert.equal(S.reserved(state.choiceRun,2),false);
 let groups=a.arcadeGroups();assert.deepEqual(groups[0].uids,[2]);a.select(groups[0].key,2);a.arcadeChallenge();assert.deepEqual(deleted,[]);assert.equal(state.inv.length,2);state.choiceRun=null;a.arcadeChallenge();assert.deepEqual(deleted,[1,2]);assert.deepEqual(state.inv,[]);
 assert.deepEqual(a.arcadeGroups(),[]);
 assert.deepEqual(a.arcadeGroups(),[]);
});
test('repair is permitted only for missing equipment or malformed checkpoint, preserves merchant assets',()=>{
 const state={cash:'100',inv:[{uid:1,id:'T0',q:1}],disc:{T0:{qty:1}},choiceRun:begin()};
 assert.equal(S.recoveryPlan(state,lookup),null);
 state.choiceRun=begin([2]);const before=JSON.stringify(state),plan=S.recoveryPlan(state,lookup);
 assert.equal(plan.choiceRun,null);assert.deepEqual(plan.inv,state.inv);assert.equal(plan.cash,state.cash);assert.deepEqual(plan.disc,state.disc);assert.equal(JSON.stringify(state),before);
 state.choiceRun=false;assert.equal(S.recoveryPlan(state,lookup).choiceRun,null);
});
test('valid pending appraisal cannot be reset by recovery',()=>{
 const c=begin([]),s=c.run;
 let tid=1;while(C.appraisalRoll(s.initialSeed,tid)===null)tid++;
 const q=C.appraisalRoll(s.initialSeed,tid);
 const row={tid,id:'T0',q,name:'財宝',rarity:'N',band:'Common',kg:1,value:Math.round(100*C.QUALITY_FACTORS[q]),unappraised:true};
 s.nextTid=tid+1;s.loot=[row];s.recovered=[row];s.forfeited=[];s.status='escaped';c.settled=true;
 assert.ok(S.valid(c,lookup));assert.ok(S.pending(c));
 assert.equal(S.recoveryPlan({choiceRun:c,inv:[]},lookup),null);
});
test('invalid UI offers explicit recovery without rendering the malformed run',()=>{
 const window={TreasureChoiceCore:C};new Function('window',read('choice-exploration-ui.js'))(window);
 for(const c of [false,{run:{status:'playing'}}]){
  const ui=window.TreasureChoiceUI.create(catalog,{get:()=>c,valid:()=>false});
  assert.match(ui.view(),/data-explore="choice-recover"/);assert.match(ui.view(),/未精算報酬/);
 }
});
