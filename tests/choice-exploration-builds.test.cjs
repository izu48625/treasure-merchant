'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const Core=require('../choice-exploration-core.js'),S=require('../choice-exploration-session.js'),E=require('../equipment-pilot.js');
const catalog=E.items.map(x=>({...x,kg:E.forItem(x.id).weight}));
const lookup=id=>catalog.find(x=>x.id===id),copy=s=>JSON.parse(JSON.stringify(s));
const base={weapons:[{attack:14}],speed:118,defense:0,weightLimit:12};
const enemy={kind:'重装型',penalty:18};
function entry(id){const p=E.forItem(id);return {id,slot:p.slot,kg:p.weight,effect:p.effect,style:p.style}}
function find(s,action,predicate){for(let seed=1;seed<100000;seed+=137){const n=Core.step({...s,seed},action,catalog);if(n&&predicate(n))return n}throw Error('outcome not found')}
test('V2 Phase2B actual gear supports four styles and does not grant free role bonuses',()=>{
 const fighter=Core.buildGear({...base,weapons:[{attack:61}]},[entry('ITM-00457')]);
 const stealth=Core.buildGear({...base,speed:132},[entry('ITM-00527')]);
 const explorer=Core.buildGear(base,[{id:'ITM-00011',slot:'tool',kg:1}]);
 const survivor=Core.buildGear({...base,defense:13,speed:107},['ITM-00463','ITM-00489','ITM-00517'].map(entry));
 assert.deepEqual([fighter,stealth,explorer,survivor].map(Core.buildRole),['戦闘型','隠密型','探索型','生存型']);
 assert.equal(Core.buildRole(Core.buildGear(base)),'無装備・汎用型');
 const s=Core.start(123),f=Core.start(123,fighter),st=Core.start(123,stealth),ex=Core.start(123,explorer);
 assert.ok(Core.preview({...f,enemy},'fight').p>Core.preview({...s,enemy},'fight').p);
 assert.ok(Core.preview(st,'stealth').p>Core.preview(s,'stealth').p);
 assert.ok(Core.preview(ex,'search').p>Core.preview(s,'search').p);
 assert.ok(Core.preview(ex,'stealth').p<Core.preview(s,'stealth').p);
 assert.ok(survivor.carriedKg>stealth.carriedKg);assert.ok(survivor.defense>0);
});
test('V2 Phase2B same slot tradeoff: light gear, large pack and armor-breaking weapon',()=>{
 const small=Core.buildGear({...base,weightLimit:16},[entry('ITM-00565')]),large=Core.buildGear({...base,weightLimit:20},[entry('ITM-00566')]);
 assert.ok(large.capacity>small.capacity);assert.ok(large.carriedKg>small.carriedKg);assert.ok(large.stealth<small.stealth);
 const wrench=Core.buildGear({...base,weapons:[{attack:24}]},[entry('ITM-00340')]),plain=Core.buildGear({...base,weapons:[{attack:24}]},[]);
 assert.equal(Core.preview({...Core.start(3,wrench),enemy},'fight').p-Core.preview({...Core.start(3,plain),enemy},'fight').p,10);
 assert.equal(Core.preview({...Core.start(3,wrench),enemy:{kind:'巡回型',penalty:0}},'fight').p,Core.preview({...Core.start(3,plain),enemy:{kind:'巡回型',penalty:0}},'fight').p);
 const saw=Core.buildGear({...base,weapons:[{attack:23}]},[entry('ITM-00397')]);assert.equal(saw.noise,8);
 const win=find({...Core.start(2,saw),enemy},'fight',n=>n.last.outcome===0);assert.equal(win.alert,20);
});
test('V2 Phase2B observation spends time, reveals one-use weakness and never stacks',()=>{
 const s={...Core.start(1),enemy};const observed=find(s,'observe',n=>n.tactics.observed>0);
 assert.equal(observed.remaining,290);assert.equal(observed.fatigue,2);
 assert.equal(Core.preview(observed,'observe').allowed,false);
 assert.equal(Core.preview(observed,'fight').modifiers['弱点'],observed.tactics.observed);
 assert.ok(Core.preview(observed,'fight').p>Core.preview(s,'fight').p);
 const fought=Core.step(observed,'fight',catalog);assert.equal(fought.tactics.observed,0);
 const escaped=find(observed,'stealth',n=>n.enemy===null);assert.equal(escaped.tactics.observed,0);
 assert.equal(Core.preview(Core.start(1),'observe').allowed,false);
 const telescope=Core.buildGear(base,[{id:'ITM-00014',slot:'tool',kg:1}]);assert.ok(Core.preview({...Core.start(1,telescope),enemy},'observe').p>Core.preview(s,'observe').p);
});
test('V2 Phase2B rest trades time and alert for bounded recovery only outside encounters',()=>{
 const s={...Core.start(1),hp:70,fatigue:40,alert:20};
 const r=Core.step(s,'rest',catalog);assert.equal(r.remaining,275);assert.equal(r.fatigue,12);assert.equal(r.hp,75);assert.equal(r.alert,23);
 assert.equal(Core.preview({...s,enemy},'rest').allowed,false);assert.equal(Core.preview({...s,alert:50},'rest').allowed,false);assert.equal(Core.preview({...s,remaining:24},'rest').allowed,false);
 const full=Core.step({...s,hp:99,fatigue:1},'rest',catalog);assert.equal(full.hp,100);assert.equal(full.fatigue,0);assert.equal(Core.preview(full,'rest').allowed,false);
});
test('V2 Phase2B saved observation and gear survive reload; invalid and old records handled',()=>{
 const c=S.begin(null,'raid',123,{scan:20,armorBonus:10,noise:8},[]);
 c.run.enemy=enemy;
 const n=find(c.run,'observe',n=>n.tactics.observed>0);c.run=n;
 assert.ok(S.valid(c,lookup));assert.deepEqual(S.advance(c,c.rev,'fight',null,catalog),S.advance(copy(c),c.rev,'fight',null,catalog));
 const bad=copy(c);bad.run.tactics.observed=999;assert.equal(S.valid(bad,lookup),false);
 const bad2=copy(c);bad2.run.enemy=null;assert.equal(S.valid(bad2,lookup),false);
 const old=copy(c);delete old.run.tactics;delete old.run.gear.scan;delete old.run.gear.noise;delete old.run.gear.armorBonus;
 assert.ok(S.valid(old,lookup));assert.equal(Core.preview(old.run,'observe').allowed,false);
});
