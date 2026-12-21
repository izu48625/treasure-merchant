'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8'),html=read('index.html'),arcade=read('arcade.js');
const pilot=require('../equipment-pilot.js'),map=require('../exploration-map-item.js');
const a=html.indexOf('const ITEMS='),b=html.indexOf('];',a);
const ITEMS=[...JSON.parse(html.slice(a+12,b+1)),...pilot.items,map.item,...map.variants],QM=[700,1000,1600,2800],RARITY=['N','C','R','SR','SSR','UR','EX'];
const byId=new Map(ITEMS.map(x=>[x.id,x]));
const slice=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+1);assert.ok(i>=0&&j>i,a);return s.slice(i,j)};
const dup=slice(html,'function duplicateQuote(','function esc('),claim=slice(html,'function claimTitle(','const TITLE_CATS=');
const stake=slice(arcade,'function arcadeStakeUnit(','// New draws exclude'),slot=slice(arcade,'function arcadeSlotOutcome(','// Slot v3'),roulette=slice(arcade,'const ARCADE_ROULETTE=','const ARCADE_SYMBOLS=');
const math=new Function('QM','ITEMS','price','arcadeSelected',dup+stake+slot+roulette+';return {duplicateQuote,arcadeStakeUnit,arcadeTargetValue,arcadeStake,arcadeOdds,arcadeSlotOutcome,ARCADE_ROULETTE,ARCADE_BETS}');
const maxFactor=1.4*1.008*1.75;
const qualityMean=r=>['SSR','UR','EX'].includes(r)?1.24:1.066;
const market=(it,q,replica)=>BigInt(Math.max(1,Math.floor(it.base*QM[q]/1000*(replica?.45:1)*.7)));
test('V2.20D duplicate fee covers maximum legal expected replica sale for every catalogue item and quality',()=>{
 const x=math(QM,ITEMS,market,new Map());
 for(const it of ITEMS)for(let q=0;q<4;q++){
  const v=x.duplicateQuote(it,q);assert.ok(v&&v.fee>=1n);
  const upper=BigInt(Math.max(1,Math.floor(it.base*QM[q]/1000*maxFactor*.45)));
  assert.ok(v.upper>=upper);
  assert.ok(v.fee*10000n>=upper*BigInt(v.rate));
 }
});
test('V2.20D challenge target bound and stake value account for quality, replica and immediate sale',()=>{
 const selected=new Map([['a',1],['b',1],['c',1],['d',.5]]),x=math(QM,ITEMS,market,selected),it={base:1000,rarity:'N'};
 const groups=[{key:'a',it,q:0,replica:false,uids:[1]},{key:'b',it,q:3,replica:true,uids:[2]},{key:'c',it,q:1,replica:false,uids:[3]},{key:'d',it,q:1,replica:false,uids:[4]}];
 const sum=x.arcadeStake(groups);assert.deepEqual(sum.ids,[1,2,3]);
 assert.equal(sum.amount,groups.slice(0,3).reduce((n,g)=>n+market(g.it,g.q,g.replica),0n));
 for(const t of ITEMS.filter(t=>!t.v2Only)){
  const target=x.arcadeTargetValue(t),expected=t.base*qualityMean(t.rarity)*maxFactor;
  assert.ok(Number(target)>=expected);
  for(const amount of [1n,100n,10000n,target,target*10n]){
   const chance=x.arcadeOdds(amount,target,9000);
   assert.ok(chance<=9000);assert.ok(chance/10000*expected<=Number(amount)+1e-8);
  }
 }
});
test('V2.20D all roulette and slot bet tiers have negative expected asset return even at maximum market',()=>{
 const x=math(QM,ITEMS,market,new Map()),eligible=ITEMS.filter(t=>!t.v2Only);
 let outcomes=[];for(let a=0;a<5;a++)for(let b=0;b<5;b++)for(let c=0;c<5;c++)outcomes.push(x.arcadeSlotOutcome([a,b,c]));
 for(const bet of x.ARCADE_BETS){
  let pool=eligible.filter(t=>t.base<=bet*5&&t.base>=bet/5);if(!pool.length)pool=eligible.filter(t=>t.base<=bet*5);
  const item=pool.length?pool.reduce((n,t)=>n+t.base*qualityMean(t.rarity)*maxFactor,0)/pool.length:2*bet;
  const value=(r,m)=>r.kind==='cash'?bet*m/100:r.kind==='item'?item:0;
  const roulette=x.ARCADE_ROULETTE.reduce((n,r)=>n+r.w*value(r,r.m)/10000,0),slot=outcomes.reduce((n,r)=>n+value(r,r.mult)/125,0);
  assert.ok(roulette<bet);assert.ok(slot<bet);
 }
});
function harness(data={},random=0,approve=true){
 return new Function('data','random','approve','QM','byId',`
 let state={cash:'100000000',inv:[{uid:1,id:[...byId.keys()][0],q:1}],disc:{},seq:2,dupStamp:'',claimedTitles:[],bonusTickets:0,...data};
 let storageReady=true,storageReplacing=false,actionPersisting=false,cb=null,saves=0,renders=0,notices=[],today='2026-12-21';
 const window={TreasureChoiceSession:{merchantReserved:()=>false}},Math=Object.create(globalThis.Math);Math.random=()=>random;
 const item=id=>byId.get(id),cash=()=>BigInt(state.cash),setCash=v=>state.cash=String(v),short=String,toast=m=>notices.push(m),render=()=>renders++,day=()=>today,confirm=()=>approve,merchantUpgradeBlocked=()=>!!state.blocked,receive=(it,q,replica)=>state.inv.push({uid:state.seq++,id:it.id,q,replica}),TITLE_DEFS=[{id:'a',name:'達成',rewardG:1000,rewardTickets:3}],titleUnlocked=()=>true;
 const saveWithCommit=fn=>{saves++;actionPersisting=true;cb=fn};
 ${dup}
 ${claim}
 return {state,duplicateQuote,duplicate,claimTitle,status:()=>({saves,renders,notices}),complete:ok=>{actionPersisting=false;if(ok)cb?.();else storageReady=false;cb=null},setDay:v=>today=v};
 `)(data,random,approve,QM,byId);
}
test('V2.20D duplicate and title rewards commit once, preserve original and do not acknowledge failed saves',()=>{
 const h=harness(),before=BigInt(h.state.cash),q=h.duplicateQuote(byId.get(h.state.inv[0].id),1);
 h.duplicate(1);assert.equal(h.state.cash,String(before-q.fee));assert.equal(h.state.inv.length,2);assert.equal(h.state.inv[1].replica,true);
 h.duplicate(1);assert.equal(h.status().saves,1);h.complete(true);h.duplicate(1);h.setDay('2026-12-20');h.duplicate(1);assert.equal(h.status().saves,1);
 h.claimTitle('a');assert.equal(h.state.cash,String(before-q.fee+1000n));assert.equal(h.state.bonusTickets,3);h.claimTitle('a');h.complete(true);h.claimTitle('a');assert.equal(h.status().saves,2);
 const failed=harness();failed.claimTitle('a');failed.complete(false);failed.claimTitle('a');assert.equal(failed.status().saves,1);assert.equal(failed.status().renders,0);assert.deepEqual(failed.status().notices,[]);
 const miss=harness({},.99999);miss.duplicate(1);assert.equal(miss.state.inv.length,1);assert.equal(miss.state.dupStamp,'2026-12-21');
 const canceled=harness({},0,false);canceled.duplicate(1);assert.equal(canceled.status().saves,0);
});
