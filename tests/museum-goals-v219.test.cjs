'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const slice=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i+1);assert.ok(i>=0&&j>i,a);return html.slice(i,j)};
const code=slice('function museumCapacity(','function home(){'),validate=slice('function validateMerchantSave(','function validateSaveFile(');
const groups=['現代・生活','歴史・武具','宝石・宝飾','骨董・道具','神話・伝説'];
const byId=new Map(Array.from({length:25},(_,i)=>['T'+i,{id:'T'+i,name:'財宝'+i,rarity:i<4?'SR':'N',group:groups[i%5]}]));
const exhibits=n=>Array.from({length:n},(_,i)=>({uid:i+1,id:'T'+i,q:i<6?2:1,locked:true,museum:true}));
function harness(data={}){
 return new Function('data','byId',`
 const item=id=>byId.get(id),RARITY=['N','C','R','SR','SSR','UR','EX'],QNAME=[0,1,2,3],ITEM_BY_ID=byId;
 const validSave=x=>x&&Array.isArray(x.inv)&&x.disc&&typeof x.cash==='string';
 let state={merchantLevel:4,cash:'5000',inv:[],disc:{},...data},storageReady=true,storageReplacing=false,actionPersisting=false,cb=null,saves=0,renders=0,notices=[],detailModal=null;
 const window={TreasureChoiceSession:{merchantReserved:()=>false}},selected=new Set(),merchantUpgradeBlocked=()=>!!state.blocked,markPut=()=>{},short=String,esc=String,toast=x=>notices.push(x),render=()=>renders++;
 const saveWithCommit=fn=>{saves++;actionPersisting=true;cb=fn};
 ${code}
 ${validate}
 return {state,museumGoalDefs,museumGoalProgress,museumClaim,museumChange,museumGoalsHTML,validateMerchantSave,status:()=>({saves,renders,notices}),complete:ok=>{actionPersisting=false;if(ok)cb?.();else storageReady=false;cb=null}};
 `)(data,byId);
}
test('V2.19B stable unique goals, bounded rewards and exact simultaneous progress',()=>{
 const h=harness({inv:exhibits(12)});
 const defs=h.museumGoalDefs(),goals=h.museumGoalProgress(h.state);
 assert.equal(defs.length,11);assert.equal(new Set(defs.map(g=>g.id)).size,11);
 assert.equal(defs.reduce((n,g)=>n+g.reward,0),119000);
 assert.equal(goals.filter(g=>g.ready).length,10);
 assert.equal(goals.find(g=>g.id==='display-24').unlocked,false);
 assert.equal(goals.find(g=>g.id==='quality-6').current,6);
 assert.equal(goals.find(g=>g.id==='rare-4').current,4);
 assert.equal(goals.find(g=>g.id==='all-groups').current,5);
 const dirty=harness({inv:[...exhibits(1),{uid:90,id:'T0',museum:true,locked:true,q:3},{uid:91,id:'T1',museum:true,locked:true,replica:true,q:3},{uid:92,id:'T2',museum:true,locked:false,q:3}]});
 assert.equal(dirty.museumGoalProgress(dirty.state).find(g=>g.id==='display-6').current,1);
});
test('V2.19B claim and cash commit together, no duplicate or repeated exhibit reward',()=>{
 const h=harness({inv:exhibits(6)});
 h.museumClaim('display-6');assert.equal(h.state.cash,'10000');assert.deepEqual(h.state.museumClaims,['display-6']);assert.equal(h.status().renders,0);
 h.museumClaim('display-6');h.complete(true);h.museumClaim('display-6');assert.equal(h.status().saves,1);
 h.museumChange(1,'return');h.complete(true);h.museumChange(1,'display');h.complete(true);h.museumClaim('display-6');
 assert.equal(h.state.cash,'10000');assert.equal(h.status().saves,3);
 const reload=harness(JSON.parse(JSON.stringify(h.state)));reload.museumClaim('display-6');assert.equal(reload.status().saves,0);
 assert.match(reload.museumGoalsHTML(reload.state,false),/受取済み/);
 assert.equal(reload.validateMerchantSave(reload.state),reload.state);
});
test('V2.19B unmet, locked level, busy, unknown and failed save cannot issue a new reward',()=>{
 for(const data of [{inv:exhibits(5)},{inv:exhibits(6),merchantLevel:3},{inv:exhibits(6),blocked:true},{inv:exhibits(6),cash:'9'.repeat(120)}]){
  const h=harness(data);h.museumClaim('display-6');assert.equal(h.status().saves,0);
 }
 const h=harness({inv:exhibits(24),merchantLevel:5});h.museumClaim('unknown');assert.equal(h.status().saves,0);
 h.museumClaim('display-24');assert.equal(h.state.cash,'30000');h.complete(false);h.museumClaim('display-12');
 assert.equal(h.status().saves,1);assert.equal(h.status().renders,0);assert.deepEqual(h.status().notices,[]);
});
test('V2.19B legacy saves accepted and malformed claim records rejected without erasing history',()=>{
 const h=harness();
 for(const data of [{museumClaims:['unknown']},{museumClaims:['display-6','display-6']},{museumClaims:'display-6'},{museumClaims:null},{merchantLevel:3,museumClaims:['display-6']},{museumClaims:['display-24']}]){
  assert.throws(()=>h.validateMerchantSave({...h.state,...data}),/博物館の達成報酬/);
 }
 assert.equal(h.validateMerchantSave({cash:'5000',inv:[],disc:{}}).cash,'5000');
 const valid={...h.state,museumClaims:['display-6']};assert.equal(h.validateMerchantSave(valid),valid);
 assert.match(html,/museumClaim\(t\.dataset\.museumClaim\)/);
 assert.match(html,/if\(x\.museumClaims===undefined\)x\.museumClaims=\[\]/);
});
