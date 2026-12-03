'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const Core=require('../choice-exploration-core.js'),S=require('../choice-exploration-session.js');
const items=['N','C','R','SR','SSR','UR','EX'].map((rarity,i)=>({id:'T'+i,name:'財宝'+i,rarity,kg:1,base:100*(i+1)}));
const lookup=id=>items.find(x=>x.id===id),copy=x=>JSON.parse(JSON.stringify(x));
function outcome(source,action,predicate){for(let seed=1;seed<100000;seed+=137){const n=Core.step({...source,seed},action,items);if(n&&predicate(n))return n}throw Error('outcome not found')}
test('V2 Phase2A depth tables match specification, generated rooms deterministic and diverse',()=>{
 assert.deepEqual(Core.DEPTH.map(d=>d.weights),[[648,280,60,9,2.5,.5],[448,350,160,35,6,1],[249,350,290,90,19,2],[100,250,400,200,45,5]]);
 const layouts=new Set();
 for(let i=1;i<=50;i++){const w=Core.generateWorld(i);assert.deepEqual(w,Core.generateWorld(i));layouts.add(JSON.stringify(w));for(const l of w.layers){assert.ok(l.length>=2&&l.length<=3);assert.equal(new Set(l.map(r=>r.name)).size,l.length);assert.ok(l.every(r=>r.stock>=2&&r.stock<=3&&r.stock===r.initialStock))}}
 assert.ok(layouts.size>=30);
});
test('V2 Phase2A depth progression costs time, increases withdrawal risk and blocks movement during encounters',()=>{
 const start=Core.start(123),before=copy(start);let s=start;
 for(let i=1;i<=3;i++){const p=Core.preview(s,'deeper');assert.equal(p.cost,15);assert.equal(p.p,100);s=Core.step(s,'deeper',items);assert.equal(Core.depth(s),i)}
 assert.deepEqual(start,before);assert.equal(s.remaining,255);assert.equal(s.fatigue,18);assert.equal(Core.preview(s,'deeper').allowed,false);
 assert.ok(Core.preview(s,'search').p<Core.preview(start,'search').p);
 assert.ok(Core.preview(s,'retreat').p<Core.preview(start,'retreat').p);
 assert.ok(Core.preview(s,'retreat').cost>Core.preview(start,'retreat').cost);
 for(const a of ['move','deeper','back'])assert.equal(Core.preview({...s,enemy:{kind:'巡回型',penalty:0}},a).allowed,false);
 s=Core.step(s,'back',items);assert.equal(Core.depth(s),2);assert.equal(s.remaining,245);
});
test('V2 Phase2A stock depletes only on actual reward, never replenishes on revisit or discard',()=>{
 let s=Core.start(345),initial=Core.site(s).stock;delete s.npcs; // isolate player-only depletion
 s=outcome(s,'search',n=>n.last.outcome===4&&n.enemy===null);assert.equal(Core.site(s).stock,initial);
 while(Core.site(s).stock>0){s=outcome(s,'search',n=>n.last.outcome<=2&&n.enemy===null)}
 assert.equal(s.loot.length,initial);assert.equal(Core.preview(s,'search').allowed,false);
 assert.equal(Core.step(s,'search',items),null);
 s=Core.discard(s,s.loot[0].tid);assert.equal(Core.site(s).stock,0);
 const name=Core.site(s).name;
 for(let i=0;i<s.world.layers[0].length;i++)s=Core.step(s,'move',items);
 assert.equal(Core.site(s).name,name);assert.equal(Core.site(s).stock,0);
 s=Core.step(Core.step(s,'deeper',items),'back',items);assert.equal(Core.site(s).stock,0);
});
test('V2 Phase2A state validation, saved world and legacy Phase1B compatibility',()=>{
 let c=S.begin(null,'raid',174542,{},[]);
 c=S.advance(c,0,'deeper',null,items).checkpoint;
 assert.ok(S.valid(c,lookup));assert.equal(Core.depth(c.run),1);
 const restored=copy(c);assert.deepEqual(S.advance(c,1,'search',null,items),S.advance(restored,1,'search',null,items));
 const bad=copy(c);bad.run.world.layers[0][0].stock=99;assert.equal(S.valid(bad,lookup),false);
 const bad2=copy(c);bad2.run.world.layers[0][0].name='偽の部屋';assert.equal(S.valid(bad2,lookup),false);
 const legacy=S.begin(null,'old',123,{},[]);delete legacy.run.world;delete legacy.run.events;delete legacy.run.npcs;
 assert.ok(S.valid(legacy,lookup));assert.equal(Core.preview(legacy.run,'deeper').allowed,false);assert.ok(S.valid(S.advance(legacy,0,'search',null,items).checkpoint,lookup));
});
test('V2 Phase2A most-deep normal rewards statistically richer than shallow, same starting seed stream',()=>{
 const sum=[0,0],samples=[0,0];
 for(let i=1;i<=1200;i++){const seed=(Math.imul(i,2654435761)>>>0)||1;for(const d of [0,3]){const s=Core.start(seed);s.world.depth=d;const n=Core.step(s,'search',items);for(const x of n.loot){sum[d?1:0]+=Core.legacyBand[x.rarity];samples[d?1:0]++}}}
 assert.ok(samples.every(x=>x>500));assert.ok(sum[1]/samples[1]>sum[0]/samples[0]+1);
});
