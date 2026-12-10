'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../choice-exploration-core.js'),S=require('../choice-exploration-session.js');
const start=(balance=2,gear={})=>C.start(123,gear,[],true,true,true,true,true,balance);
const items=['N','C','R','SR','SSR','UR','EX'].map((rarity,i)=>({id:'T'+i,name:'財宝'+i,rarity,kg:1,base:100*(i+1)})),lookup=id=>items.find(x=>x.id===id);
test('unprepared direct descent remains possible and preview matches applied cost',()=>{
 const s=start(),p=C.preview(s,'deeper');
 assert.equal(p.allowed,true);assert.equal(p.p,100);assert.equal(p.cost,15);
 assert.deepEqual(p.descent,{prepared:false,alert:10,fatigue:8});
 const n=C.step(s,'deeper',items);assert.equal(n.alert,10);assert.equal(n.fatigue,8);assert.equal(n.remaining,285);assert.equal(C.depth(n),1);
 assert.equal(s.alert,0);assert.equal(s.remaining,300);
 assert.deepEqual(C.preview(n,'deeper').descent,{prepared:false,alert:13,fatigue:9});
});
test('local exploration or a decoded map reduces descent risk without gating progress',()=>{
 let s=start();C.site(s).searches=1;
 assert.deepEqual(C.preview(s,'deeper').descent,{prepared:true,alert:4,fatigue:6});
 s=start(2,{fieldTool:'ITM-00903'});s=C.step(s,'tool:map-route',items);
 assert.equal(C.mapReady(s),true);assert.equal(C.preview(s,'deeper').descent.prepared,true);
 assert.equal(C.preview(s,'map:1:0').cost,10);
 const n=C.step(s,'map:1:0',items);assert.equal(C.depth(n),1);assert.equal(n.alert,2);
});
test('special extraction costs and difficulty scale by depth with legacy preserved',()=>{
 for(const version of [1,2])for(let d=0;d<4;d++){
  const s=start(version);s.world.depth=d;s.events.flags.push('exit','secret');
  const e=C.preview(s,'escape-exit'),h=C.preview(s,'escape-secret');
  assert.equal(e.allowed,true);assert.equal(h.allowed,true);
  assert.equal(e.cost,15+(version===2?5*d:0));assert.equal(h.cost,10+(version===2?2*d:0));
  assert.equal(e.modifiers.帰路難度??0,version===2?-3*d||0:0);
  assert.equal(h.modifiers.帰路難度??0,version===2?-2*d||0:0);
  if(d===3&&version===2){s.remaining=29;assert.equal(C.preview(s,'escape-exit').allowed,false);assert.equal(C.preview(s,'escape-secret').allowed,true)}
 }
});
test('shallow utility bias is within band and does not boost legendary or mythic maps',()=>{
 const map={id:'ITM-00903',rarity:'SR',group:'その他'},rare={id:'ITM-00905',rarity:'EX',group:'その他'};
 assert.equal(C.roomItemWeight(null,map),1);assert.equal(C.roomItemWeight(null,map,0),2);assert.equal(C.roomItemWeight(null,map,1),1);
 assert.equal(C.roomItemWeight(['地図'],map,0),4);assert.equal(C.roomItemWeight(null,rare,0),1);
 assert.deepEqual(C.DEPTH[0].weights,[648,280,60,9,2.5,.5]);
});
test('new checkpoint round trips while old checkpoints retain V2.13 behavior',()=>{
 const c=S.begin(null,'raid',123,{},[],true,true,true,true,true,2);
 assert.equal(c.run.routeBalance,1);assert.ok(S.valid(c,lookup));
 const n=S.advance(c,0,'deeper',null,items);assert.ok(S.valid(n.checkpoint,lookup));assert.equal(n.checkpoint.run.routeBalance,1);
 const restored=JSON.parse(JSON.stringify(n.checkpoint));assert.ok(S.valid(restored,lookup));
 restored.run.routeBalance=2;assert.equal(S.valid(restored,lookup),false);
 const legacy=start(true);assert.equal(legacy.routeBalance,undefined);assert.equal(C.preview(legacy,'deeper').descent,undefined);assert.equal(C.step(legacy,'deeper',items).alert,4);
});
