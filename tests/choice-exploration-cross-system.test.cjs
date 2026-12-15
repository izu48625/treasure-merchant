'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const S=require('../choice-exploration-session.js');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const slice=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i+1);assert.ok(i>=0&&j>i,a);return html.slice(i,j)};
const boot=slice('async function bootStorage(){','function saveLegacy(){');
const legacy=slice('function legacySave(){','let state=initial()');
const overlay=slice('function closeOverlay(){','function priceChart(');
const receive=slice('function receive(it,q,replica=false','function gacha(');
const gacha=slice('function gacha(type,count,mode){','function sell(');
const merchant=slice('function sell(uuids){','function duplicate(');
const selection=slice('function selectDuplicates(){','function delegate(');
const importCode=slice('async function importSaveFile(file){','async function retryStorage(){');
const roundtrip=x=>JSON.parse(JSON.stringify(x));
test('A05 boot does not fall back to empty or stale local data after DB read/open failure',async()=>{
 function harness({indexed=true,raw=null,fail='read',split=null,loaded=false}={}){
  const calls=[],db={close:()=>calls.push('close')};
  return new Function('indexed','raw','fail','split','loaded','calls','db',`
   const window={indexedDB:indexed?{}:undefined,explorationResetRuntime:()=>calls.push('reset-runtime')};
   const STORAGE='save',localStorage={getItem:()=>raw};
   const validSave=x=>!!(x&&x.v===1&&Array.isArray(x.inv)&&x.disc&&typeof x.cash==='string'),validateMerchantSave=x=>x;
   const initial=()=>({v:1,inv:[],disc:{},cash:'5000'}),normalizeSave=x=>JSON.parse(JSON.stringify(x));
   let state={...initial(),cash:'9999'},storageReplacing=false,actionPersisting=false,storageSaving=false,storageReady=false,storageMode='opening',storageError='',storageHasLoaded=loaded,saveDB=null,lastCommittedRev=0;
   let lastPull=[],arcadeResult,pullModal,detailModal,active='home',gachaSelectedType,storageDirty=false;
   const dirtyItems=new Map(),deletedItems=new Set(),item=id=>({id}),gachaResumableModal=()=>null;
   const openSaveDB=async()=>{if(!indexed||fail==='open')throw Error('cannot open');return db};
   const readSplitDB=async()=>{if(fail==='read')throw Error('cannot read');return split};
   const readLegacyDB=async()=>null,writeFullDB=async()=>calls.push('write'),storePointer=()=>calls.push('pointer'),render=()=>calls.push('render'),renderStorageGate=()=>calls.push('gate');
   ${legacy}
   ${boot}
   return {bootStorage,status:()=>({state,storageMode,storageReady,storageError,calls})};
  `)(indexed,raw,fail,split,loaded,calls,db);
 }
 for(const opts of [{fail:'read'},{fail:'open'},{fail:'read',raw:JSON.stringify({v:1,inv:[],disc:{},cash:'1'})},{fail:null,raw:'broken'},{fail:null,raw:'{}'},{fail:null,raw:JSON.stringify({__storage:'indexeddb'})},{fail:null,loaded:true}]){
  const h=harness(opts);await h.bootStorage();const s=h.status();
  assert.equal(s.storageMode,'blocked',JSON.stringify(opts));assert.equal(s.storageReady,false);assert.equal(s.state.cash,'9999');assert.ok(!s.calls.includes('write'));assert.ok(!s.calls.includes('reset-runtime'));
 }
 const ok=harness({fail:null,split:{v:1,inv:[],disc:{},cash:'123',_saveRev:4}});await ok.bootStorage();assert.equal(ok.status().state.cash,'123');assert.deepEqual(ok.status().calls,['gate','pointer','reset-runtime','render']);
 const local=harness({indexed:false,raw:JSON.stringify({v:1,inv:[],disc:{},cash:'123'})});await local.bootStorage();assert.equal(local.status().storageMode,'local');assert.equal(local.status().state.cash,'123');
});
test('A05 asynchronous import cannot replace state during a pending commit or after intervening changes',async()=>{
 let finish;const file={name:'save.json',size:20,text:()=>new Promise(r=>{finish=r})};
 const h=new Function(`
  let state={_saveRev:4,inv:[]},storageReady=true,storageReplacing=false,actionPersisting=false,storageError='',active='settings',writes=0;
  const validateSaveFile=x=>x,confirm=()=>true,replaceGameState=async()=>{writes++},toast=()=>{},render=()=>{};
  ${importCode}
  return {importSaveFile,mutate:()=>state._saveRev++,busy:()=>{actionPersisting=true},status:()=>({writes,storageError})}
 `)();
 const p=h.importSaveFile(file);h.mutate();finish('{"inv":[]}');await p;
 assert.equal(h.status().writes,0);assert.match(h.status().storageError,/保存状態が変わりました/);
 h.busy();await h.importSaveFile({name:'save.json',size:20,text:()=>{throw Error('should not read')}});assert.equal(h.status().writes,0);
});
test('A05 keyboard overlay dismissal cannot clear pending gacha result before commit',()=>{
 const h=new Function(`
  let state={gachaReveal:{step:-1}},actionPersisting=true,storageReady=true,storageReplacing=false,pullModal={},detailModal=null,saves=0;
  const save=()=>saves++,renderOverlay=()=>{};
  ${overlay}
  return {closeOverlay,ready:()=>{actionPersisting=false},status:()=>({state,pullModal,saves})};
 `)();
 h.closeOverlay();assert.deepEqual(h.status().state.gachaReveal,{step:-1});assert.equal(h.status().saves,0);
 h.ready();h.closeOverlay();assert.equal(h.status().state.gachaReveal,null);assert.equal(h.status().saves,1);
});
test('A05 real merchant, gacha and exploration settlement adapters share inventory and collection without consuming reserved gear',()=>{
 const it={id:'T',name:'財宝',rarity:'N',base:100,kg:1};
 const c=S.begin(null,'raid',123,{retreat:30},[1],true,true,true,true,true,4);c.catalogVersion=1;
 c.run.loot=[{tid:1,id:'T',name:'財宝',rarity:'N',band:'Common',q:1,kg:1,value:100}];c.run.nextTid=2;c.run.safe=[1];
 assert.ok(S.valid(c,()=>it));
 const h=new Function('S','it','c',`
  const window={TreasureChoiceSession:S};let state={inv:[{uid:1,id:'T',q:1,locked:false},{uid:2,id:'T',q:1,locked:false}],disc:{T:{best:1,qty:2,legacyQty:2,gachaQty:0,replicaQty:0,exploreQty:0,qualityMask:2}},seq:3,cash:'5000',sells:0,draws:0,choiceRun:c,freeUsed:false,tickets:50,bonusTickets:0,normalPity:0};
  let actionPersisting=false,storageReady=true,pullModal=null,detailModal=null,lastPull=[],gachaSelectedType,active='home',gachaQuickMode=false,callback=null;
  const selected=new Set(),deleted=[],puts=[],messages=[],TEST_FREE_GACHA=true,TICKET_CAP=50,BASE_WEIGHTS=[1,0,0,0,0,0,0],RARITY=['N','C','R','SR','SSR','UR','EX'],QM=[700,1000,1600,2800];
  const item=()=>it,now=()=>100,markPut=x=>puts.push(x.uid),markDelete=x=>deleted.push(x),cash=()=>BigInt(state.cash),setCash=x=>{state.cash=String(x)},price=()=>120n,ownedValue=()=>BigInt(state.inv.length)*120n,short=String,toast=x=>messages.push(x),render=()=>{},save=()=>{},syncTickets=()=>{},buyChoice=()=>({price:800,weights:BASE_WEIGHTS}),choose=()=> 'N',pickItem=()=>it,quality=()=>1,gachaResumableModal=()=>({step:-1});
  const saveWithCommit=fn=>{actionPersisting=true;callback=fn};
  ${receive}
  ${gacha}
  ${merchant}
  ${selection}
  return {gacha,sell,lock,selectDuplicates,selectBoom,receive,state,selected,deleted,commit:()=>{actionPersisting=false;callback?.();callback=null}};
 `)(S,it,c);
 h.selectBoom();assert.ok(!h.selected.has(1));h.lock(1);assert.equal(h.state.inv[0].locked,false);
 h.sell([1,2]);assert.deepEqual(h.deleted,[2]);assert.deepEqual(h.state.inv.map(x=>x.uid),[1]);
 h.gacha('normal',1,'test');h.gacha('normal',1,'test');assert.equal(h.state.draws,1);assert.equal(h.state.disc.T.gachaQty,1);h.commit();
 let n=S.advance(h.state.choiceRun,0,'retreat',null,[it]);
 // Deterministic seed can require multiple retreat attempts. Settlement is applied once.
 while(n&&!n.settlement)n=S.advance(n.checkpoint,n.checkpoint.rev,'retreat',null,[it]);
 assert.ok(n?.settlement);assert.deepEqual(n.settlement.reward,[{id:'T',q:1}]);h.state.choiceRun=n.checkpoint;
 for(const r of n.settlement.reward)h.receive(it,r.q,false,'explore');
 assert.equal(S.advance(h.state.choiceRun,h.state.choiceRun.rev,'retreat',null,[it]),null);
 assert.equal(h.state.disc.T.exploreQty,1);assert.equal(new Set(h.state.inv.map(x=>x.uid)).size,h.state.inv.length);
 assert.equal(h.state.disc.T.qty,h.state.disc.T.legacyQty+h.state.disc.T.gachaQty+h.state.disc.T.replicaQty+h.state.disc.T.exploreQty);
 assert.ok(S.valid(roundtrip(h.state.choiceRun),()=>it));
});

const replace=slice('async function replaceGameState(candidate,reason){','async function importSaveFile(file){');
test('A05 save replacement backs up old state, resets runtime only after durable commit, and blocks on conflicts',async()=>{
 function harness(fail,uiFail=false){
  const calls=[],old={cash:'123',inv:[{uid:1}],_saveRev:4},candidate={cash:'456',inv:[{uid:2}],_saveRev:1};
  const h=new Function('old','candidate','fail','calls','uiFail',`
   let state=JSON.parse(JSON.stringify(old)),storageReady=true,storageReplacing=false,actionPersisting=false,storageSaving=false,storageError='',storageMode='indexeddb',lastCommittedRev=4,saveDB={},storageDirty=false,storageHasLoaded=true;
   let selected=new Set(),arcadeSelected=new Map(),arcadeResult,lastPull=[],pullModal,detailModal,active='explore',gachaSelectedType;
   const dirtyItems=new Map(),deletedItems=new Set(),window={explorationResetRuntime:()=>calls.push('reset-runtime')};
   const validateSaveFile=x=>JSON.parse(JSON.stringify(x)),downloadSave=x=>calls.push(['backup',x.cash]),writeFullDB=async(db,next,opts)=>{calls.push(['write',next.cash,opts.expectedRev,opts.previous.cash]);if(fail)throw Error(fail)};
   const storePointer=()=>calls.push('pointer'),renderStorageGate=()=>calls.push('gate'),render=()=>{calls.push('render');if(uiFail)throw Error('UI exception after commit')},toast=()=>{},item=id=>({id}),gachaResumableModal=()=>null;
   ${replace}
   return {replaceGameState,status:()=>({state,storageReady,storageMode,lastCommittedRev}),candidate};
  `)(old,candidate,fail,calls,uiFail);
  return {...h,calls};
 }
 let h=harness(null);assert.equal(await h.replaceGameState(h.candidate,'restore'),true);
 assert.deepEqual(h.calls,['gate',['backup','123'],['write','456',4,'123'],'pointer','reset-runtime','render']);
 assert.equal(h.status().state.cash,'456');assert.equal(h.status().lastCommittedRev,5);
 h=harness('disk full');assert.equal(await h.replaceGameState(h.candidate,'restore'),false);
 assert.equal(h.status().state.cash,'123');assert.ok(!h.calls.includes('reset-runtime'));
 h=harness('別のタブのセーブ更新');assert.equal(await h.replaceGameState(h.candidate,'restore'),false);
 assert.equal(h.status().state.cash,'123');assert.equal(h.status().storageReady,false);assert.equal(h.status().storageMode,'blocked');assert.ok(!h.calls.includes('reset-runtime'));
 h=harness(null,true);assert.equal(await h.replaceGameState(h.candidate,'restore'),true);
 assert.equal(h.status().state.cash,'456');assert.equal(h.status().state._saveRev,5);assert.equal(h.status().lastCommittedRev,5);assert.equal(h.status().storageReady,false);assert.equal(h.status().storageMode,'blocked');assert.ok(h.calls.includes('reset-runtime'));

});

const arcadeSource=fs.readFileSync(path.join(__dirname,'..','arcade.js'),'utf8');
test('A05 delayed roulette settlement waits for another commit and runtime reset cancels old spin token',()=>{
 const h=new Function(`
  let state={arcadeRoulettePending:{index:0,bet:'100',angle:0,reward:{kind:'miss'}}},storageReady=true,actionPersisting=true,settlements=0;
  ${arcadeSource}
  const short=String;arcadeAwardSealed=()=> 'miss';arcadeFinish=()=>settlements++;
  return {arcadeSettle,arcadeResetRuntime,begin:()=>{arcadeRolling=true;arcadeVisual={};arcadeSelected.set('x',1);return ++arcadeSpinToken},ready:()=>{actionPersisting=false},status:()=>({settlements,pending:state.arcadeRoulettePending,rolling:arcadeRolling,token:arcadeSpinToken,selection:arcadeSelected.size})};
 `)();
 h.arcadeSettle();assert.equal(h.status().settlements,0);assert.ok(h.status().pending);
 const oldToken=h.begin();h.arcadeResetRuntime();assert.equal(h.status().rolling,false);assert.ok(h.status().token>oldToken);assert.equal(h.status().selection,0);assert.ok(h.status().pending);
 h.ready();h.arcadeSettle();h.arcadeSettle();assert.equal(h.status().settlements,1);assert.equal(h.status().pending,null);
});

const merchantValidation=slice('function validateMerchantSave(x){','function validateSaveFile(x){');
const combine=slice('function combineSplit(meta,inv){','function openSaveDB(){');
test('V2.15.7 startup merchant validation rejects broken core assets but allows explicit raid-only repair',()=>{
 const it={id:'T'};const h=new Function('it',`
 const VERSION=1,ITEM_BY_ID=new Map([[it.id,it]]),QNAME=['低','中','高','最高'];
 const validSave=x=>!!(x&&x.v===VERSION&&Array.isArray(x.inv)&&x.disc&&typeof x.disc==='object'&&typeof x.cash==='string');
 ${merchantValidation}
 ${combine}
 return {validateMerchantSave,combineSplit};
 `)(it);
 const good={v:1,cash:'123',inv:[{uid:1,id:'T',q:1}],disc:{T:{qty:1,best:1}},choiceRun:{broken:true},_saveRev:2};
 assert.equal(h.validateMerchantSave(good),good);
 for(const patch of [{cash:'-1'},{cash:'abc'},{disc:[]},{disc:{T:{qty:0,best:1}}},{inv:[{uid:1,id:'UNKNOWN',q:1}]},{inv:[{uid:1,id:'T',q:5}]},{inv:[good.inv[0],good.inv[0]]},{_saveRev:-1},{_saveRev:Number.MAX_SAFE_INTEGER}]){
  assert.throws(()=>h.validateMerchantSave({...good,...patch}));
 }
 assert.throws(()=>h.combineSplit(null,good.inv));
 assert.equal(h.combineSplit(null,[]),null);
});
const retryCode=slice('async function retryStorage(){','function syncTickets(');
test('V2.15.7 concurrent retries share one write and post-commit UI failure retains new revision',async()=>{
 let resolve;const read=new Promise(r=>{resolve=r}),calls=[];
 const h=new Function('read','calls',`
 let state={_saveRev:5,inv:[]},storageMode='unsaved',saveDB={},lastCommittedRev=4,storageReady=false,storageError='',storageHasLoaded=true,storageDirty=true,storageReplacing=false,storageSaving=false,actionPersisting=false;
 const dirtyItems=new Map(),deletedItems=new Set(),readSplitDB=()=>read,writeFullDB=async()=>calls.push('write'),storePointer=()=>{},render=()=>{throw Error('UI fail')},renderStorageGate=()=>{};
 ${retryCode}
 return {retryStorage,status:()=>({storageMode,storageReady,lastCommittedRev,storageDirty})};
 `)(read,calls);
 const first=h.retryStorage();await h.retryStorage();resolve({_saveRev:4});await first;
 assert.deepEqual(calls,['write']);assert.equal(h.status().lastCommittedRev,5);assert.equal(h.status().storageMode,'blocked');assert.equal(h.status().storageReady,false);assert.equal(h.status().storageDirty,false);
});
test('V2.15.7 local-only retry retains revision and refuses changed local data',async()=>{
 function harness(rev){
  const writes=[];
  const h=new Function('rev','writes',`
   let state={_saveRev:5,inv:[]},storageMode='unsaved',saveDB=null,lastCommittedRev=4,storageReady=false,storageError='',storageHasLoaded=true,storageDirty=true,storageReplacing=false,storageSaving=false,actionPersisting=false;
   const window={},STORAGE='save',localStorage={setItem:(k,v)=>writes.push(JSON.parse(v))},legacySave=()=>({data:{_saveRev:rev},pointer:false});
   const dirtyItems=new Map(),deletedItems=new Set(),render=()=>{},renderStorageGate=()=>{};
   ${retryCode}
   return {retryStorage,status:()=>({storageMode,storageReady,lastCommittedRev,storageDirty})};
  `)(rev,writes);return {...h,writes};
 }
 let h=harness(4);await h.retryStorage();assert.equal(h.writes.length,1);assert.equal(h.status().storageMode,'local');assert.equal(h.status().lastCommittedRev,5);
 h=harness(6);await h.retryStorage();assert.equal(h.writes.length,0);assert.equal(h.status().storageReady,false);
});
