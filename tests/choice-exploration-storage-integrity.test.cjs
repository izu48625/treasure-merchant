'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const S=require('../choice-exploration-session.js');
const C=require('../choice-exploration-core.js');
const it={id:'T',name:'財宝',rarity:'N',base:100,kg:1.5},lookup=id=>id==='T'?it:undefined;
const begin=()=>S.begin(null,'raid',123,{},[],true,true,true,true,true,3);
const row={tid:1,id:'T',name:'財宝',rarity:'N',band:'Common',q:1,value:100,kg:1.5};
function checkpoint(){const c=begin();c.catalogVersion=1;c.run.nextTid=2;c.run.loot=[{...row}];return c}
test('new raids enforce catalog weight and value, old raids retain compatibility',()=>{
 const c=checkpoint();assert.ok(S.valid(c,lookup));
 c.run.loot[0].kg=.1;assert.equal(S.valid(c,lookup),false);
 delete c.catalogVersion;assert.ok(S.valid(c,lookup));
 c.catalogVersion=1;c.run.loot[0].kg=1.5;c.run.loot[0].value=999;assert.equal(S.valid(c,lookup),false);
 c.run.loot[0].value=100;assert.ok(S.valid(c,lookup));c.catalogVersion=2;assert.equal(S.valid(c,lookup),false);
});
test('NPC inventory follows the same strict catalog contract',()=>{
 const c=checkpoint(),n=c.run.npcs.actors[0];const {tid,...cargo}=row;n.loot=[cargo];assert.ok(S.valid(c,lookup));
 n.loot[0].value=101;assert.equal(S.valid(c,lookup),false);
 n.loot[0].value=100;n.loot[0].kg=.2;assert.equal(S.valid(c,lookup),false);
});
test('new and old raid reservations both protect merchant assets until settlement',()=>{
 const state={choiceRun:begin(),exploreRun:{status:'playing',riskUids:[3]}};
 state.choiceRun.riskUids=[2];assert.equal(S.merchantReserved(state,2),true);assert.equal(S.merchantReserved(state,3),true);
 assert.equal(S.merchantReserved(state,4),false);state.exploreRun.status='claimed';assert.equal(S.merchantReserved(state,3),true);
 state.exploreRun=null;state.choiceRun.run.status='escaped';assert.equal(S.merchantReserved(state,2),false);
});
test('revision upper bound rejects transition before consuming time',()=>{
 const c=checkpoint();c.rev=Number.MAX_SAFE_INTEGER-1;assert.equal(S.advance(c,c.rev,'deeper',null,[it]),null);assert.equal(c.run.remaining,300);
});
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const retry=html.slice(html.indexOf('async function retryStorage(){'),html.indexOf('function syncTickets('));
test('retry uses the original revision lease, never a newly observed competing revision',async()=>{
 function harness(rev,current){
  const calls=[],db={};const env=new Function('db','calls','current','rev',`
   let state={_saveRev:rev+1,inv:[]},storageMode='unsaved',saveDB=db,lastCommittedRev=rev,storageReady=false,storageError='',storageHasLoaded=false,storageDirty=true,storageReplacing=false,storageSaving=false,actionPersisting=false;
   const dirtyItems=new Map([[1,{}]]),deletedItems=new Set([2]);
   const readSplitDB=async()=>current,writeFullDB=async(db,tmp,opts)=>calls.push(opts.expectedRev),storePointer=()=>{},render=()=>{},renderStorageGate=()=>{};
   ${retry}
   return {retryStorage,status:()=>({storageMode,storageReady,storageError,storageDirty,dirty:dirtyItems.size,deleted:deletedItems.size})};
  `)(db,calls,current,rev);return {...env,calls}
 }
 let h=harness(4,{_saveRev:5});await h.retryStorage();assert.deepEqual(h.calls,[]);assert.match(h.status().storageError,/別のタブ/);assert.equal(h.status().storageReady,false);
 h=harness(4,{_saveRev:4});await h.retryStorage();assert.deepEqual(h.calls,[4]);assert.equal(h.status().storageReady,true);assert.equal(h.status().storageDirty,false);assert.equal(h.status().dirty,0);assert.equal(h.status().deleted,0);
});
const flush=html.slice(html.indexOf('async function flushDB(){'),html.indexOf('function releaseCommitWaiters('));
test('failed delta commit preserves in-memory state and blocks mutation without local fallback',async()=>{
 const h=new Function(`
  let storageSaving=false,storageReady=true,storageMode='indexeddb',storageReplacing=false,storageDirty=true,storageError='',lastCommittedRev=4;
  let state={_saveRev:5,inv:[{uid:1}]},dirtyItems=new Map([[1,{}]]),deletedItems=new Set(),saveDB={},gated=0,released=0;
  const metaFrom=x=>({_saveRev:x._saveRev}),writeDeltaDB=async()=>{throw Error('disk full')},renderStorageGate=()=>gated++,releaseCommitWaiters=()=>released++;
  const saveLegacy=()=>{throw Error('unsafe fallback')};
  ${flush}
  return {flushDB,status:()=>({storageMode,storageReady,storageDirty,lastCommittedRev,state,gated,released})};
 `)();
 await h.flushDB();const s=h.status();assert.equal(s.storageMode,'unsaved');assert.equal(s.storageReady,false);assert.equal(s.storageDirty,true);assert.equal(s.lastCommittedRev,4);assert.equal(s.state.inv.length,1);assert.equal(s.gated,1);assert.equal(s.released,1);
});
