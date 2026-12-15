'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../choice-exploration-core.js'),S=require('../choice-exploration-session.js');
const items=['N','C','R','SR','SSR','UR','EX'].map((rarity,i)=>({id:'T'+i,name:'財宝'+i,rarity,base:100,kg:9}));
const lookup=id=>items.find(x=>x.id===id),round=x=>JSON.parse(JSON.stringify(x));
const start=(version=5)=>{const c=S.begin(null,'raid',123,{capacity:12,carriedKg:8},[],true,true,true,true,true,version);c.catalogVersion=1;c.gearRiskValue=100;return c};
function discovered(version=5){const c=start(version),n=S.advance(c,0,'search',null,items);assert.ok(n);assert.ok(S.valid(n.checkpoint,lookup));return n.checkpoint}
test('V2.15.8 loadout rejects 150 percent including decimal boundary',()=>{
 assert.equal(C.loadoutLimit({capacity:12,carriedKg:18}),true);
 assert.equal(C.loadoutLimit({capacity:12,carriedKg:17.9}),false);
 assert.equal(C.loadoutLimit({capacity:7,carriedKg:10.5}),true);
});
test('V2.15.8 overweight discoveries persist across reload, block time actions, and can be accepted without advancing time or RNG',()=>{
 const c=round(discovered());assert.ok(C.reviewCargo(c.run));assert.ok(S.valid(c,lookup));assert.deepEqual(c.run.cargoReview,c.run.loot.map(x=>x.tid));
 for(const action of ['retreat','search','fight','stealth','deeper'])assert.equal(S.advance(c,c.rev,action,null,items),null);
 const n=S.advance(c,c.rev,'acceptCargo',null,items);assert.ok(n);assert.ok(S.valid(n.checkpoint,lookup));assert.equal(C.reviewCargo(n.checkpoint.run),false);
 assert.deepEqual(n.checkpoint.run.loot,c.run.loot);assert.equal(n.checkpoint.run.remaining,c.run.remaining);assert.equal(n.checkpoint.run.seed,c.run.seed);
 assert.equal(S.advance(n.checkpoint,c.rev,'acceptCargo',null,items),null);assert.equal(S.advance(n.checkpoint,n.checkpoint.rev,'acceptCargo',null,items),null);
});
test('V2.15.8 discard explicitly removes only chosen loot and never restores consumed stock',()=>{
 let c=discovered();const stock=C.site(c.run).stock,tid=c.run.loot[0].tid;
 const n=S.advance(c,c.rev,'discard',tid,items);assert.ok(n);assert.ok(S.valid(n.checkpoint,lookup));assert.equal(n.checkpoint.run.loot.some(x=>x.tid===tid),false);assert.equal(C.site(n.checkpoint.run).stock,stock);assert.equal(n.checkpoint.run.remaining,c.run.remaining);
 c=n.checkpoint;for(const row of c.run.loot.slice()){const n=S.advance(c,c.rev,'discard',row.tid,items);assert.ok(n);c=n.checkpoint;}
 assert.equal(C.reviewCargo(c.run),false);assert.ok(C.canAcquire(c.run));assert.ok(S.valid(c,lookup));
});
test('V2.15.8 old cargo runs do not require review and malformed review references fail closed',()=>{
 assert.equal(C.reviewCargo(discovered(4).run),false);
 const c=discovered();c.run.cargoReview.push(99);assert.equal(S.valid(c,lookup),false);
 const n=discovered();delete n.run.cargoDecision;assert.equal(S.valid(n,lookup),false);
});
test('V2.15.8 return advice uses real route preview and distinguishes no full-cargo escape',()=>{
 const s=start().run;s.events.flags.push('secret');s.remaining=40;
 const p=C.returnPlan(s);assert.equal(p.action,'escape-secret');assert.equal(p.cost,C.preview(s,p.action).cost);assert.equal(p.p,C.preview(s,p.action).p);assert.equal(p.margin,40-p.cost);
 s.remaining=1;assert.equal(C.returnPlan(s).level,'emergency');
 s.remaining=300;s.hp=30;assert.equal(C.returnPlan(s).level,'return');
});
test('V2.15.8 review screen shows new finds, value density, accept button and no turn actions',()=>{
 const window={TreasureChoiceCore:C};new Function('window',fs.readFileSync(path.join(__dirname,'..','choice-exploration-ui.js'),'utf8'))(window);
 const c=discovered(),ui=window.TreasureChoiceUI.create(items,{get:()=>c,valid:()=>true});
 const html=ui.view();assert.match(html,/財宝の取捨選択/);assert.match(html,/新発見/);assert.match(html,/G\/kg/);assert.match(html,/choice-acceptCargo/);assert.doesNotMatch(html,/data-explore="choice-search"/);
});
