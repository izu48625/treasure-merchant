'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../choice-exploration-core.js');
const base={weapons:[{attack:14}],speed:118,defense:0,weightLimit:12};
const full={weapons:[{attack:54}],speed:138,defense:20,weightLimit:22};
test('replica gives sixty percent of positive incremental stats, full load and noise',()=>{
 const entries=[{slot:'weapon',id:'X',kg:4,effect:'pierce',style:'machine',replica:true}];
 const g=C.buildReplicaGear(full,entries,base);
 assert.equal(g.fight,12);assert.equal(g.defense,12);assert.equal(g.capacity,18);assert.equal(g.stealth,9);assert.equal(g.retreat,6);
 assert.equal(g.armorBonus,0);assert.equal(g.noise,8);assert.equal(g.carriedKg,4);
 const real=C.buildReplicaGear(full,[{...entries[0],replica:false}],base);
 assert.deepEqual(real,C.buildGear(full,[{...entries[0],replica:false}]));assert.equal(real.armorBonus,10);
});
test('replica negative penalties and genuine stats retained',()=>{
 const genuine={...base,speed:128,defense:8},all={...genuine,speed:108,defense:12};
 const entries=[{slot:'body',id:'Y',kg:3},{slot:'legs',id:'X',kg:2,replica:true}];
 const g=C.buildReplicaGear(all,entries,genuine);
 assert.equal(g.defense,10);assert.equal(g.stealth,-8);assert.equal(g.carriedKg,5);
});
test('replica maps cannot grant special action and do not block genuine extra map',()=>{
 const replica={slot:'tool',id:'ITM-00905',kg:.2,replica:true};
 let g=C.buildReplicaGear(base,[replica],base);assert.deepEqual(C.toolIds(g),[]);
 const real={slot:'extraTool',id:'ITM-00903',kg:.2};
 g=C.buildReplicaGear(base,[replica,real],base);assert.deepEqual(C.toolIds(g),['ITM-00903']);assert.equal(g.carriedKg,.4);
 const s=C.start(123,g,[],true,true,true,true,true,3);
 assert.ok(C.preview(s,'tool:map-route').allowed);
});
const items=[{id:'A',name:'normal',base:100,rarity:'N'},{id:'M',name:'exclusive',base:100,rarity:'SR',v2Only:true}];
const src=fs.readFileSync(path.join(__dirname,'..','arcade.js'),'utf8');
function arcadeHarness(catalog=items){
 const state={inv:[{uid:1,id:'A',q:1}],favorites:[]},messages=[],deleted=[];
 const a=new Function('ITEMS','ITEM_BY_ID','item','state','window','storageReady','toast','markDelete','esc','RARITY','const storageReplacing=false,actionPersisting=false,merchantUpgradeBlocked=()=>false,QM=[700,1000,1600,2800],price=it=>BigInt(it.base);\n'+src+'\nreturn {arcadeNewPool,arcadeOptions,arcadeItemPrize,arcadeSealReward,arcadeSealedRewardValid,arcadeLegacyReward,setTarget:id=>{arcadeTarget=id;arcadeSelected.set("A|1|0",1)},arcadeChallenge};')(catalog,new Map(catalog.map(i=>[i.id,i])),id=>catalog.find(i=>i.id===id),state,{crypto:{getRandomValues:a=>{a[0]=1;return a}}},true,m=>messages.push(m),uid=>deleted.push(uid),String,['N','SR']);
 return {...a,state,messages,deleted}
}
test('new arcade prizes and targets exclude exploration exclusive items',()=>{
 const a=arcadeHarness();assert.deepEqual(a.arcadeNewPool().map(x=>x.id),['A']);assert.doesNotMatch(a.arcadeOptions('M'),/exclusive/);assert.equal(a.arcadeItemPrize(100n).id,'A');
 a.setTarget('M');a.arcadeChallenge();assert.equal(a.state.inv.length,1);assert.deepEqual(a.deleted,[]);assert.ok(a.messages.length);
});
test('no eligible prize gives cash fallback and sealed legacy exclusive items remain valid',()=>{
 const a=arcadeHarness([items[1]]);
 assert.equal(a.arcadeItemPrize(100n),null);assert.deepEqual(a.arcadeSealReward({kind:'item'},100n),{kind:'cash',fallback:true});
 assert.equal(a.arcadeSealedRewardValid({kind:'item',id:'M',q:1},{kind:'item'}),true);
 assert.equal(a.arcadeLegacyReward({index:6,bet:'100',angle:1}).id,'M');
});
