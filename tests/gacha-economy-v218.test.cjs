'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const pilot=require('../equipment-pilot.js'),map=require('../exploration-map-item.js');
const slice=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i+1);assert.ok(i>=0&&j>i,a);return html.slice(i,j)};
const a=html.indexOf('const ITEMS='),b=html.indexOf('];',a),ITEMS=[...JSON.parse(html.slice(a+12,b+1)),...pilot.items,map.item,...map.variants],RARITY=['N','C','R','SR','SSR','UR','EX'];
const BASE_WEIGHTS=JSON.parse(html.match(/const BASE_WEIGHTS=(\[[^\]]+\])/)[1]);
const code=slice('function buyChoice(','function sell('),resume=slice('function gachaResumableModal(','function normalizeSave(');
function harness(data={},random=.5){
 return new Function('data','ITEMS','RARITY','BASE_WEIGHTS','random',`
 let state={cash:'2000000',inv:[],disc:{},seq:1,draws:0,normalPity:0,tickets:50,bonusTickets:0,freeUsed:false,...data};
 const TEST_FREE_GACHA=false,TICKET_CAP=50,Math=Object.create(globalThis.Math);Math.random=()=>random;
 let actionPersisting=false,storageReady=true,lastPull=[],gachaSelectedType='normal',gachaQuickMode=false,active='draw',pullModal=null,detailModal=null,saves=0,cb;
 const cash=()=>BigInt(state.cash),setCash=x=>state.cash=String(x),syncTickets=()=>{},now=()=>100,markPut=()=>{},toast=()=>{},render=()=>{};
 const saveWithCommit=fn=>{saves++;actionPersisting=true;cb=fn};
 ${resume}
 ${code}
 return {state,gacha,buyChoice,gachaResumableModal,saves:()=>saves,complete:()=>{actionPersisting=false;cb?.();cb=null;},finishReveal:()=>{state.gachaReveal.step=state.lastGacha.count}};
 `)(data,ITEMS,RARITY,BASE_WEIGHTS,random);
}
test('V2.18E public gacha refuses free mode and malformed requests, charges exact price and tickets',()=>{
 const h=harness();
 for(const args of [['normal',1,'test'],['lux',10,'intro'],['normal',50,'intro'],['normal',0,'coin'],['fake',1,'coin'],['normal',1,'invalid']])h.gacha(...args);
 assert.equal(h.saves(),0);assert.equal(h.state.cash,'2000000');
 h.gacha('normal',1,'coin');assert.equal(h.state.cash,'1955000');assert.equal(h.state.tickets,49);assert.equal(h.state.inv.length,1);
 h.gacha('normal',1,'coin');h.complete();h.gacha('normal',1,'coin');assert.equal(h.saves(),1);
 h.finishReveal();h.gacha('normal',1,'coin');assert.equal(h.saves(),2);assert.equal(h.state.inv.length,2);
 const poor=harness({cash:'44999'});poor.gacha('normal',1,'coin');assert.equal(poor.saves(),0);
 const noTickets=harness({tickets:0});noTickets.gacha('normal',1,'coin');assert.equal(noTickets.saves(),0);
});
test('V2.18E one-time welcome draws only N to R even at pity thresholds',()=>{
 const h=harness({draws:95,cash:'0',tickets:0},.99999);h.gacha('normal',10,'intro');
 assert.equal(h.state.inv.length,10);assert.ok(h.state.inv.every(x=>ITEMS.find(i=>i.id===x.id).rarity==='R'));
 assert.equal(h.state.cash,'0');assert.equal(h.state.tickets,0);assert.equal(h.state.freeUsed,true);
 h.complete();h.finishReveal();h.gacha('normal',10,'intro');assert.equal(h.saves(),1);
});
test('V2.18E legacy saved reveal remains unchanged and future repeats are paid',()=>{
 const old={step:0,mode:'test'},h=harness({gachaReveal:old,lastGacha:{type:'normal',count:1,items:[{id:ITEMS[0].id,q:1}]}});
 // Reproduce normal boot's reconstruction without changing sealed data.
 const boot=new Function('state','lastPull','TEST_FREE_GACHA',resume+';return gachaResumableModal()');
 const before=JSON.stringify(h.state);assert.equal(boot(h.state,[{it:ITEMS[0],q:1}],false).repeat.mode,'coin');assert.equal(JSON.stringify(h.state),before);
 h.gacha('normal',1,'coin');assert.equal(h.saves(),0);
});
test('V2.18E worst market multiplier expected-value margin survives mixed paid types and guarantees',()=>{
 const h=harness(),mult=1.4*1.008*1.75,means=type=>RARITY.map((r,i)=>{
  let p=ITEMS.filter(x=>!x.v2Only&&x.rarity===r);
  const sub=p.filter(x=>type==='era'?x.group!=='現代・生活':type==='modern'?x.group==='現代・生活':true);if(sub.length)p=sub;
  return p.reduce((n,x)=>n+x.base,0)/p.length*(i>=4?1.24:1.066);
 });
 const avg=(a,k=0)=>a.slice(k).reduce((n,v,i)=>n+v*BASE_WEIGHTS[i+k],0)/BASE_WEIGHTS.slice(k).reduce((n,v)=>n+v,0);
 const types=['normal','era','modern'],minMargin=Math.min(...types.map(t=>h.buyChoice(t).price-mult*avg(means(t))));
 const worstGuarantees=mult*(Math.max(...types.map(t=>avg(means(t),3)))+Math.max(...types.map(t=>avg(means(t),4))));
 assert.ok(98*minMargin>worstGuarantees);
 const m=means('lux'),lux=mult*(9*avg(m)+.99*m[5]+.01*m[6]+avg(m,4));assert.ok(10*h.buyChoice('lux').price>lux);
 assert.match(html,/const TEST_FREE_GACHA = false;/);
});
