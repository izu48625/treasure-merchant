'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const Core=require('../choice-exploration-core.js');
const catalog=['N','C','R','SR','SSR','UR','EX'].map((rarity,i)=>({id:'T'+i,name:'財宝'+i,rarity,kg:1,base:100*(i+1)}));
const copy=s=>JSON.parse(JSON.stringify(s));
function find(source,action,predicate){for(let seed=1;seed<100000;seed+=97){const s={...source,seed};const next=Core.step(s,action,catalog);if(next&&predicate(next))return {s,next}}throw Error('no matching outcome')}
test('V2 Phase1A all five odds sum to 100 and successful outcomes exactly match displayed probability',()=>{
 for(let p=5;p<=98;p++){const a=Core.distribution(p);assert.equal(a.reduce((x,y)=>x+y,0),100);assert.equal(a.slice(0,3).reduce((x,y)=>x+y,0),p);assert.ok(a.every(x=>x>=0))}
});
test('V2 Phase1A deterministic state, no clock or random mutation from previews, exact action costs',()=>{
 const s=Core.start(174542),before=copy(s);
 const a=Core.preview(s,'search');assert.equal(a.cost,15);
 for(let i=0;i<5;i++)assert.deepEqual(Core.preview(s,'search'),a);
 assert.deepEqual(s,before);
 const n=Core.step(s,'search',catalog);
 assert.equal(n.remaining,285);assert.equal(n.turns,1);assert.deepEqual(n,Core.step(copy(s),'search',catalog));
 assert.deepEqual(s,before);assert.ok(n.fatigue>0);
 assert.equal(Core.step(s,'fight',catalog),null);
});
test('V2 Phase1A all outcomes reachable at ordinary probability and each success grants real catalog item',()=>{
 const s=Core.start(10),found=new Set();
 for(let seed=1;seed<=50000;seed+=137){const n=Core.step({...s,seed},'search',catalog);found.add(n.last.outcome);assert.ok(n.loot.every(x=>catalog.some(it=>it.id===x.id)));if(n.last.outcome===0)assert.equal(n.loot.length,2);if(n.last.outcome===1||n.last.outcome===2)assert.equal(n.loot.length,1)}
 assert.equal(found.size,5);
});
test('V2 Phase1A encounter disables searching, stealth can avoid enemy and combat can recover loot',()=>{
 const s={...Core.start(50),enemy:{kind:'追跡型',penalty:10},alert:45};
 assert.equal(Core.preview(s,'search').allowed,false);assert.equal(Core.step(s,'search',catalog),null);
 const a=find(s,'stealth',n=>n.last.outcome<=2).next;
 assert.equal(a.enemy,null);assert.ok(a.alert<s.alert);assert.equal(a.remaining,290);
 const b=find(s,'fight',n=>n.last.outcome<=2).next;
 assert.equal(b.enemy,null);assert.equal(b.loot.length,1);assert.equal(b.remaining,280);assert.ok(b.alert>s.alert);
});
test('V2 Phase1A weight, fatigue and alert affect odds and retreat time',()=>{
 const s=Core.start(5),heavy=copy(s);heavy.alert=70;heavy.fatigue=60;heavy.loot=[{tid:1,kg:18,value:1}];
 assert.ok(Core.preview(heavy,'stealth').p<Core.preview(s,'stealth').p);
 assert.ok(Core.preview(heavy,'retreat').cost>Core.preview(s,'retreat').cost);
 assert.ok(Core.preview(heavy,'retreat').p<Core.preview(s,'retreat').p);
});
test('V2 Phase1A clock expiry enters emergency, no search, failed retreat is not immediate total loss',()=>{
 const s={...Core.start(123),remaining:10};
 const n=Core.step(s,'stealth',catalog);
 assert.equal(n.remaining,0);assert.equal(n.status,'playing');assert.equal(Core.phase(n),'emergency');assert.equal(Core.step(n,'search',catalog),null);
 const failed=find(n,'retreat',r=>r.last.outcome>=3).next;
 assert.equal(failed.status,'playing');assert.ok(failed.hp>0);assert.equal(failed.emergencyAttempts,1);
 const success=find(failed,'retreat',r=>r.status==='escaped').next;
 assert.equal(success.status,'escaped');assert.equal(Core.step(success,'retreat',catalog),null);
});
test('V2 Phase1A safety pouch limits, weight retention and death recovers only protected loot',()=>{
 const s=Core.start(1),row=i=>({tid:i,id:'T0',q:1,name:'財宝',rarity:'N',band:'Common',kg:1,value:100});
 s.loot=[row(1),row(2),row(3),{...row(4),kg:3}];s.nextTid=5;
 const a=Core.protect(Core.protect(s,1),2);
 assert.equal(Core.protect(a,3),null);assert.equal(Core.protect(s,4),null);assert.equal(Core.weight(a),6);
 const dropped=Core.discard(a,1);assert.deepEqual(dropped.safe,[2]);assert.equal(Core.weight(dropped),5);
 const nearDeath={...a,hp:1,enemy:{kind:'重装型',penalty:18}};
 const lost=find(nearDeath,'fight',r=>r.status==='lost').next;
 assert.equal(lost.loot.length,4,'fatal partial victory grants no new loot');assert.deepEqual(lost.recovered.map(x=>x.tid),[1,2]);assert.deepEqual(lost.forfeited.map(x=>x.tid),[3,4]);
});
test('V2 Phase1A isolated preview uses the core; legacy save and settlement are not called',()=>{
 const ui=fs.readFileSync(path.join(__dirname,'../choice-exploration-ui.js'),'utf8');
 const root={TreasureChoiceCore:Core,crypto:{getRandomValues(a){a[0]=174542;return a}},confirm:()=>true};
 new Function('window',ui)(root);
 const p=root.TreasureChoiceUI.create(catalog);assert.match(p.view(),/本番の資産/);
 p.action('start');assert.match(p.view(),/財宝探索|放棄された豪邸/);assert.match(p.view(),/探索.*%/);
 p.action('search');assert.equal(p.state.remaining,285);
 p.action('details');assert.match(p.view(),/大成功/);assert.match(p.view(),/部分成功/);
 assert.doesNotMatch(ui,/receive\(|saveWithCommit\(|state\.inv/);
});
