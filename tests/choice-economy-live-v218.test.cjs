'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../choice-exploration-core.js'),pilot=require('../equipment-pilot.js'),map=require('../exploration-map-item.js'),sim=require('../scripts/choice-economy-live-v218.cjs');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const html=read('index.html'),exp=read('exploration.js'),items=sim.catalogFrom(html,exp,pilot,map),rules=sim.productionRules(html,exp,items,pilot,map);
test('V2.18D every model kit uses real unlocked stock and exact shop quotes',()=>{
 const stock=rules.equipmentShopStock();
 for(const p of sim.plans)for(let i=0;i<p.kits.length;i++)for(const [,id] of p.kits[i]){
  assert.ok(stock.some(r=>r.id===id&&r.level<=i+1));
  const s={cash:'99999999',merchantLevel:i+1,seq:1,inv:[],disc:{}};
  assert.equal(rules.equipmentShopQuote(s,id,1).fee,3n*BigInt(rules.item(id).base));
 }
});
test('V2.18D deterministic shop/upgrade simulation conserves cash and respects the investment cap',()=>{
 for(const invest of ['all','needed']){
  const cfg={accounts:2,rounds:12,invest,saleBps:700},r=sim.benchmark(C,items,rules,cfg);
  assert.deepEqual(r,sim.benchmark(C,items,rules,cfg));
  for(let i=0;i<r.strategies.length;i++)for(const a of r.strategies[i].runs){
   assert.equal(a.cash,5000+a.gross+a.resales-a.purchases-a.spent);
   assert.ok(a.cash>=0);assert.equal(Object.values(a.kitCounts).reduce((n,x)=>n+x,0),12);
   assert.ok(a.level<= (invest==='all'?5:sim.plans[i].kits.length));
  }
 }
});
test('V2.18D free-gacha valuation is finite and luxury expected value exceeds normal ten draws',()=>{
 const a=sim.gachaAudit(html,pilot,map);
 assert.ok(Number.isFinite(a.normalDrawExpectedBase)&&a.normalDrawExpectedBase>0);
 assert.ok(a.luxuryTenExpectedBaseWithoutPity>10*a.normalDrawExpectedBase);
});
