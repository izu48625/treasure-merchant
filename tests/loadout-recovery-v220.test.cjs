'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8'),html=read('index.html'),exp=read('exploration.js'),arcade=read('arcade.js');
const C=require('../choice-exploration-core.js');
const slice=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+1);assert.ok(i>=0&&j>i,a);return s.slice(i,j)};
const extra=slice(exp,'function choiceExtras(){','function choiceLoadout(){'),advance=slice(exp,'function choiceAdvance(','function choiceAppraise('),validate=slice(html,'function validateMerchantSave(','function validateSaveFile('),merchant=slice(html,'function sell(uuids){','function esc('),rules=slice(html,'function merchantUpgradeQuote(','function home(){'),arc=slice(arcade,'function arcadeGroups(){','function arcadeStake(');
const byId=new Map([['ITM-00011',{id:'ITM-00011',base:490,rarity:'C',name:'ランタン'}],['ITM-00012',{id:'ITM-00012',base:1200,rarity:'R',name:'方位磁石'}],['ITM-00903',{id:'ITM-00903',base:8500,rarity:'SR',name:'地図'}],['ITM-00904',{id:'ITM-00904',base:9000,rarity:'SSR',name:'機密地図'}],['ITM-00527',{id:'ITM-00527',base:240,rarity:'N',name:'靴'}],['ITM-00008',{id:'ITM-00008',base:90,rarity:'N',name:'ロープ'}],['ITM-00305',{id:'ITM-00305',base:320,rarity:'N',name:'木刀'}]]);
function harness(data={},terminal='escaped'){
 return new Function('data','terminal','C','byId',`
 let state={cash:'5000',merchantLevel:2,inv:[...byId.keys()].map((id,i)=>({uid:i+1,id,q:1,locked:false})),disc:{},exploreEquip:{tool:0},exploreExtraUids:[],favorites:[],sells:0,...data};
 let storageReady=true,storageReplacing=false,actionPersisting=false,run=null,cb=null,saves=0,renders=0,deleted=[],pullModal=null,detailModal=null;
 const selected=new Set(),QM=[700,1000,1600,2800],QNAME=[0,1,2,3],RARITY=['N','C','R','SR','SSR','UR','EX'],ITEM_BY_ID=byId,item=id=>byId.get(id),weightTenths=()=>10,choiceBlocked=()=>!!state.blocked,EQUIP_SLOTS=['tool','weapon'],equippedUids=()=>Object.values(state.exploreEquip).filter(Boolean),gearItem=slot=>{const entry=state.inv.find(r=>r.uid===state.exploreEquip[slot]);return entry?{entry,it:item(entry.id)}:null};
 const window={TreasureChoiceCore:C,TreasureChoiceSession:{merchantReserved:()=>false,valid:()=>true,active:()=>true,advance:()=>({checkpoint:{settled:true},settlement:{lostUids:terminal==='lost'?[1,2]:[],reward:[]}}),recordHistory:()=>[]}};
 const validSave=x=>x&&Array.isArray(x.inv)&&x.disc&&typeof x.cash==='string',choiceCatalogItem=item,choiceCatalog=()=>[],markDelete=u=>deleted.push(u),markPut=()=>{},receive=()=>{},toast=()=>{},render=()=>renders++,save=()=>saves++,cash=()=>BigInt(state.cash),setCash=v=>state.cash=String(v),ownedValue=()=>0n,price=()=>100n,short=String,format=String,esc=String;
 const saveWithCommit=fn=>{saves++;actionPersisting=true;cb=fn};
 ${extra}
 ${advance}
 ${validate}
 ${merchant}
 ${rules}
 ${arc}
 return {state,choiceExtras,choiceToggleExtra,choiceAdvance,validateMerchantSave,sell,lock,arcadeGroups,merchantUpgradeReserve,recoveryKitsHTML,status:()=>({saves,renders,deleted}),complete:()=>{actionPersisting=false;cb?.();cb=null}};
 `)(data,terminal,C,byId);
}
test('V2.20C extra tools persist, can be deselected at capacity and reject same action or stale mutation',()=>{
 const h=harness();h.choiceToggleExtra(1);h.choiceToggleExtra(2);assert.deepEqual(h.state.exploreExtraUids,[1]);h.complete();h.choiceToggleExtra(2);h.complete();
 assert.deepEqual(h.choiceExtras().selected,[1,2]);assert.equal(h.choiceExtras().options.find(r=>r.uid===1).disabled,false);
 h.choiceToggleExtra(3);assert.equal(h.status().saves,2);
 const reload=harness(JSON.parse(JSON.stringify(h.state)));assert.deepEqual(reload.choiceExtras().selected,[1,2]);reload.choiceToggleExtra(1);reload.complete();reload.choiceToggleExtra(3);reload.complete();assert.deepEqual(reload.state.exploreExtraUids,[2,3]);reload.choiceToggleExtra(4);assert.deepEqual(reload.state.exploreExtraUids,[2,3]);
});
test('V2.20C prepared extras cannot be sold, locked, staked or exhibited; death removes only lost selection',()=>{
 const data={exploreExtraUids:[1,2],choiceRun:{riskUids:[1,2]}};
 const h=harness(data);h.sell([1,2,3]);assert.deepEqual(h.status().deleted,[3]);h.lock(1);assert.equal(h.state.inv[0].locked,false);
 assert.ok(!h.arcadeGroups().flatMap(g=>g.uids).includes(1));assert.match(html,/!\(x\.exploreExtraUids\|\|\[\]\)\.includes\(row\.uid\)/);
 h.choiceAdvance(0,'retreat');assert.deepEqual(h.state.exploreExtraUids,[1,2]);
 const lost=harness(data,'lost');lost.choiceAdvance(0,'retreat');assert.deepEqual(lost.state.exploreExtraUids,[]);assert.deepEqual(lost.status().deleted,[1,2]);
});
test('V2.20C old saves accepted, invalid or overlapping extra tool records rejected',()=>{
 const h=harness();
 const old={cash:'5000',inv:h.state.inv,disc:{}};assert.equal(h.validateMerchantSave(old),old);
 const valid={...old,exploreExtraUids:[1,2]};assert.equal(h.validateMerchantSave(valid),valid);
 for(const extra of [[1,1],[1,2,3],[100],[3,4],[5],null])assert.throws(()=>h.validateMerchantSave({...old,exploreExtraUids:extra}),/追加持込道具/);
 assert.throws(()=>h.validateMerchantSave({...valid,exploreEquip:{tool:1}}),/追加持込道具/);
});
test('V2.20C reserve uses actual shop replacement prices and unique extra UID, with legacy base estimate for non-stock',()=>{
 const h=harness({exploreEquip:{tool:3},exploreExtraUids:[1,2]});
 assert.equal(h.merchantUpgradeReserve(h.state),13570n);
 assert.match(h.recoveryKitsHTML({...h.state,inv:[],cash:'100'}),/2190（資金不足）/);
 assert.match(h.recoveryKitsHTML(h.state),/0/);
});
