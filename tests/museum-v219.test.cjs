'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const slice=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i+1);assert.ok(i>=0&&j>i,a);return html.slice(i,j)};
const code=slice('function museumCapacity(','function home(){'),merchant=slice('function sell(uuids){','function esc('),validate=slice('function validateMerchantSave(','function validateSaveFile(');
const byId=new Map(Array.from({length:30},(_,i)=>['T'+i,{id:'T'+i,name:'財宝'+i,rarity:i===0?'EX':'R',group:'骨董',base:1000}]));
function harness(data={}){
 return new Function('data','byId',`
 const item=id=>byId.get(id),RARITY=['N','C','R','SR','SSR','UR','EX'],QNAME=[0,1,2,3],state={cash:'5000',merchantLevel:4,inv:[{uid:1,id:'T0',q:3,locked:false},{uid:2,id:'T0',q:1,locked:false},{uid:3,id:'T1',q:1,replica:true},{uid:4,id:'T2',q:1,locked:false}],disc:{},sells:0,...data};
 let storageReady=true,storageReplacing=false,actionPersisting=false,detailModal=null,pullModal=null,callback=null,saves=0,renders=0,puts=[],deletes=[],notices=[];
 const selected=new Set([1]),window={TreasureChoiceSession:{merchantReserved:(x,uid)=>x.reserved===uid}},merchantUpgradeBlocked=()=>!!state.blocked,markPut=r=>puts.push(JSON.parse(JSON.stringify(r))),markDelete=u=>deletes.push(u),toast=m=>notices.push(m),render=()=>renders++,save=()=>saves++,cash=()=>BigInt(state.cash),setCash=x=>state.cash=String(x),ownedValue=()=>BigInt(state.inv.length)*1000n,price=()=>1000n,short=String,day=()=>'',title=(a,b)=>a+b,img=()=>'',badge=String,esc=String;
 const saveWithCommit=fn=>{saves++;actionPersisting=true;callback=fn};
 ${code}
 ${merchant}
 return {state,selected,museumCapacity,museumRows,museumScore,museumChange,museumScreen,sell,lock,duplicate,status:()=>({saves,renders,puts,deletes,notices}),complete:ok=>{actionPersisting=false;if(ok)callback?.();else storageReady=false;callback=null}};
 `)(data,byId);
}
test('V2.19A exhibition preserves UID, quantity, quality and cash; return preserves protection',()=>{
 const h=harness(),before=h.state.inv.length;
 h.museumChange(1,'display');assert.equal(h.state.inv.length,before);assert.equal(h.state.cash,'5000');assert.equal(h.state.inv[0].museum,true);assert.equal(h.state.inv[0].locked,true);assert.equal(h.selected.has(1),false);
 assert.equal(h.museumScore(h.museumRows(h.state)),256);assert.equal(h.status().renders,0);assert.equal(h.status().puts[0].uid,1);
 h.museumChange(1,'return');assert.equal(h.status().saves,1);
 h.complete(true);h.museumChange(1,'display');h.museumChange(2,'display');assert.equal(h.status().saves,1);
 h.lock(1);h.sell([1]);h.duplicate(1);assert.equal(h.state.inv[0].locked,true);assert.equal(h.state.inv.length,before);assert.equal(h.state.cash,'5000');
 h.museumChange(1,'return');h.complete(true);assert.equal(h.state.inv[0].museum,undefined);assert.equal(h.state.inv[0].locked,true);h.lock(1);h.sell([1]);assert.equal(h.state.inv.length,before-1);
});
test('V2.19A gates museum by level, unique species, ownership, equipment and pending activity',()=>{
 for(const data of [{merchantLevel:3},{blocked:true},{exploreEquip:{weapon:1}},{reserved:1}]){
  const h=harness(data);h.museumChange(1,'display');assert.equal(h.status().saves,0);
 }
 const h=harness();h.museumChange(3,'display');h.museumChange(999,'display');h.museumChange(1,'unknown');assert.equal(h.status().saves,0);
 const inv=Array.from({length:25},(_,i)=>({uid:i+1,id:'T'+i,q:1,locked:false}));
 const full=harness({inv});for(let i=1;i<=13;i++){full.museumChange(i,'display');full.complete(true)}
 assert.equal(full.museumRows(full.state).length,12);full.state.merchantLevel=5;
 for(let i=13;i<=25;i++){full.museumChange(i,'display');full.complete(true)}
 assert.equal(full.museumRows(full.state).length,24);assert.match(full.museumScreen(),/24 \/ 24/);
});
test('V2.19A saved exhibits fail closed if unlocked, duplicate, equipped, replica or below level',()=>{
 const check=new Function('byId',`const validSave=x=>x&&Array.isArray(x.inv)&&x.disc&&typeof x.cash==='string';const ITEM_BY_ID=byId,QNAME=[0,1,2,3];${validate};return validateMerchantSave`)(byId);
 const h=harness();h.museumChange(1,'display');h.complete(true);const saved=JSON.parse(JSON.stringify(h.state));assert.equal(check(saved),saved);
 for(const change of [x=>x.inv[0].locked=false,x=>x.inv[0].replica=true,x=>x.merchantLevel=3,x=>x.exploreEquip={weapon:1},x=>{x.inv[1].museum=true;x.inv[1].locked=true},x=>x.choiceRun={run:{status:'playing'},riskUids:[1]}]){
  const copy=JSON.parse(JSON.stringify(saved));change(copy);assert.throws(()=>check(copy),/博物館/);
 }
 assert.equal(check({cash:'5000',inv:[],disc:{}}).cash,'5000');
});
test('V2.19A failed save does not show success or accept subsequent changes',()=>{
 const h=harness();h.museumChange(1,'display');h.complete(false);h.museumChange(1,'return');
 assert.equal(h.status().saves,1);assert.equal(h.status().renders,0);assert.deepEqual(h.status().notices,[]);
 assert.match(html,/museum:museumScreen/);assert.match(html,/museumChange\(Number\(t\.dataset\.museumUid\),t\.dataset\.museumAction\)/);
});
