'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../choice-exploration-core.js'),S=require('../choice-exploration-session.js');
const items=['N','C','R','SR','SSR','UR','EX'].map((rarity,i)=>({id:'T'+i,name:'財宝'+i,rarity,kg:1,base:100*(i+1)})),lookup=id=>items.find(x=>x.id===id);
const start=(gear={},balance=3)=>C.start(123,gear,[],true,true,true,true,true,balance);
const heavy={kind:'重装型',penalty:18},patrol={kind:'巡回型',penalty:0};
test('percentage mitigation preserves meaningful damage and legacy saves',()=>{
 const modern=start({defense:20}),old=start({defense:20},2);
 for(const n of [3,12,16,30]){assert.equal(C.damage(modern,n),Math.ceil(n/2));assert.equal(C.damage(old,n),Math.max(1,n-20));}
 assert.equal(C.damage(start(),30),30);assert.equal(C.armorPenalty(modern),12);
 assert.equal(C.preview(modern,'stealth').p,C.preview(old,'stealth').p-12);
 assert.equal(C.preview(modern,'fight').p,C.preview(old,'fight').p);
});
test('anti-armor tactics require actual gear modifier and armored enemy',()=>{
 let s=start({armorBonus:10});s.enemy=heavy;
 const p=C.preview(s,'gear:breach');assert.ok(p.allowed);assert.equal(p.cost,25);assert.equal(p.p,Math.min(98,C.preview(s,'fight').p+12));
 assert.equal(C.gearOptions(s)[0].action,'gear:breach');
 s.enemy=patrol;assert.equal(C.preview(s,'gear:breach').allowed,false);
 s.enemy=heavy;s.gear.armorBonus=0;assert.equal(C.preview(s,'gear:breach').allowed,false);
 s=start({armorBonus:10},2);s.enemy=heavy;assert.equal(C.preview(s,'gear:breach'),null);
});
test('anti-armor attack uses normal finite guard reward and extra alert',()=>{
 const s=start({armorBonus:10});s.enemy=heavy;s.seed=1;
 const n=C.step(s,'gear:breach',items);assert.equal(n.last.outcome,0);assert.equal(n.remaining,275);assert.equal(n.alert,15);assert.equal(n.enemy,null);
 assert.equal(n.loot.length,1);assert.equal(C.site(n).guardLoot,0);
 n.enemy=heavy;n.seed=1;const again=C.step(n,'gear:breach',items);assert.equal(again.loot.length,1);
});
test('light stealth tactic trades time for success and additional alert reduction',()=>{
 const s=start({stealth:10,defense:8});s.enemy=patrol;s.alert=40;s.seed=1;
 const p=C.preview(s,'gear:quiet');assert.ok(p.allowed);assert.equal(p.p,Math.min(98,C.preview(s,'stealth').p+15));assert.equal(p.cost,18);
 const n=C.step(s,'gear:quiet',items);assert.equal(n.last.outcome,0);assert.equal(n.alert,10);assert.equal(n.enemy,null);assert.equal(n.remaining,282);
 s.gear.defense=9;assert.equal(C.preview(s,'gear:quiet').allowed,false);s.gear.defense=8;s.enemy=null;assert.equal(C.preview(s,'gear:quiet').allowed,false);
});
test('gear balance marker validates and persists through session',()=>{
 const c=S.begin(null,'raid',123,{stealth:10},[],true,true,true,true,true,3);
 assert.equal(c.run.gearBalance,1);assert.equal(c.run.routeBalance,1);assert.ok(S.valid(c,lookup));
 c.run.enemy=patrol;const n=S.advance(c,0,'gear:quiet',null,items);assert.ok(n);assert.ok(S.valid(JSON.parse(JSON.stringify(n.checkpoint)),lookup));
 n.checkpoint.run.gearBalance=2;assert.equal(S.valid(n.checkpoint,lookup),false);
});
