'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const slice=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i+1);assert.ok(i>=0&&j>i,a);return html.slice(i,j)};
const code=slice('function merchantUpgradeQuote(','function home(){');
const validate=slice('function validateMerchantSave(','function validateSaveFile(');
function harness(data={},approve=true){
 return new Function('data','approve',`
  let state={cash:'555000',inv:[],...data},storageReady=true,storageReplacing=false,actionPersisting=false,callback=null,saves=0,renders=0,notices=[];
  const window={confirm:()=>approve},QM=[700,1000,1600,2800],item=id=>({base:20000}),format=String,toast=m=>notices.push(m),render=()=>renders++;
  const choiceBlocked=()=>!!state.choiceRun?.blocked;
  const saveWithCommit=fn=>{actionPersisting=true;saves++;callback=fn};
  ${code}
  return {state,merchantUpgrade,merchantUpgradeQuote,merchantUpgradeReserve,merchantGrowthHTML,status:()=>({saves,renders,notices}),complete:ok=>{actionPersisting=false;if(ok)callback?.();callback=null;if(!ok)storageReady=false}};
 `)(data,approve);
}
test('V2.18B legacy level defaults to one and exact cost plus reserve is sufficient',()=>{
 const h=harness({cash:'55000'});
 assert.equal(h.merchantUpgradeQuote(h.state,1).affordable,true);
 h.merchantUpgrade(1);assert.equal(h.state.cash,'5000');assert.equal(h.state.merchantLevel,2);
 assert.equal(h.status().saves,1);assert.equal(h.status().renders,0);
 h.merchantUpgrade(2);h.merchantUpgrade(1);assert.equal(h.status().saves,1);
 h.complete(true);assert.equal(h.status().renders,1);assert.equal(h.status().notices.length,1);
 h.merchantUpgrade(1);assert.equal(h.status().saves,1);
 assert.match(h.merchantGrowthHTML(),/Lv.2/);
});
test('V2.18B investment is sequential, capped, BigInt safe and has no inventory effects',()=>{
 const h=harness({cash:'999999999999999999999999999999',inv:[{uid:1,id:'X',q:2}],exploreEquip:{weapon:1,weapon2:1}});
 const old=JSON.stringify(h.state.inv),before=BigInt(h.state.cash);
 assert.equal(h.merchantUpgradeReserve(h.state),32000n);
 h.merchantUpgrade(2);assert.equal(h.status().saves,0);
 for(let l=1;l<=4;l++){h.merchantUpgrade(l);assert.equal(h.state.merchantLevel,l+1);h.complete(true)}
 assert.equal(BigInt(h.state.cash),before-6300000n);assert.equal(JSON.stringify(h.state.inv),old);
 h.merchantUpgrade(5);assert.equal(h.status().saves,4);assert.match(h.merchantGrowthHTML(),/最高レベル/);
});
test('V2.18B refuses insufficient funds, cancellation, active settlement and storage failure',()=>{
 for(const data of [{cash:'54999'},{cash:'80000',inv:[{uid:1,id:'X',q:2}],exploreEquip:{weapon:1}},{choiceRun:{blocked:true}},{exploreRun:{status:'playing'}},{exploreRun:{status:'claimed'}},{arcadeSlotPending:{}},{arcadeRoulettePending:{}},{gachaReveal:{}}]){
  const h=harness(data);const old=JSON.stringify(h.state);h.merchantUpgrade(1);assert.equal(JSON.stringify(h.state),old);assert.equal(h.status().saves,0);
 }
 const canceled=harness({},false);canceled.merchantUpgrade(1);assert.equal(canceled.status().saves,0);
 const failed=harness();failed.merchantUpgrade(1);failed.complete(false);failed.merchantUpgrade(2);assert.equal(failed.status().saves,1);assert.equal(failed.status().renders,0);assert.deepEqual(failed.status().notices,[]);
});
test('V2.18B save validation rejects malformed levels and preserves valid legacy saves',()=>{
 const validateFn=new Function(`const validSave=x=>x&&Array.isArray(x.inv)&&x.disc&&typeof x.cash==='string';const ITEM_BY_ID=new Map(),QNAME=[];${validate};return validateMerchantSave`)();
 const old={cash:'5000',inv:[],disc:{}};
 assert.equal(validateFn(old),old);
 for(const l of [1,2,3,4,5])assert.equal(validateFn({...old,merchantLevel:l}).merchantLevel,l);
 for(const l of [0,6,-1,1.5,'2',null,{}])assert.throws(()=>validateFn({...old,merchantLevel:l}),/商会レベル/);
 assert.match(html,/if\(x\.merchantLevel===undefined\)x\.merchantLevel=1/);
 assert.match(html,/merchantGrowthHTML\(\)\+/);
 assert.match(html,/merchantUpgrade\(Number\(t\.dataset\.merchantUpgrade\)\)/);
});
