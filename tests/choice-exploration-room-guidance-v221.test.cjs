'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../choice-exploration-core.js');
const items=['N','C','R','SR','SSR','UR','EX'].map((rarity,i)=>({id:'T'+i,name:'財宝'+i,rarity,group:'骨董・道具',kg:1,base:100*(i+1)}));
const root={TreasureChoiceCore:C,confirm:()=>true};
new Function('window',fs.readFileSync(path.join(__dirname,'..','choice-exploration-ui.js'),'utf8'))(root);
const make=(s,advance)=>root.TreasureChoiceUI.create(items,{get:()=>({id:'raid',rev:3,run:s}),valid:()=>true,advance,loadout:()=>''});
test('V2.21A all 20 rooms have category weights without altering rarity table',()=>{
 for(const d of C.DEPTH)for(const name of d.rooms){
  const profile=C.ROOM_PROFILES[name];assert.ok(profile);
  const match=profile[0]==='地図'?{id:'ITM-00903',rarity:'SR',group:'骨董・道具'}:{id:'A',rarity:'R',group:profile[0]};
  assert.equal(C.roomItemWeight(profile,match,1),4);
  assert.equal(C.roomItemWeight(profile,{id:'B',rarity:'R',group:'別の分野'},1),1);
 }
 assert.equal(C.DEPTH.flatMap(d=>d.rooms).length,20);assert.equal(C.DEPTH[0].weights[5],.5);
});
test('V2.21A room tendency and next destination visible, other-room stock hidden',()=>{
 const s=C.start(123,{},[],true,true,true,true,true,6),d=C.depth(s),loc=C.site(s),i=s.world.positions[d],layer=s.world.layers[d],next=layer[(i+1)%layer.length],before=JSON.stringify(s);
 const ui=make(s),html=ui.view(),profile=C.ROOM_PROFILES[loc.name][0];
 assert.ok(html.includes((profile==='地図'?'地図・見取り図':profile)+'が見つかりやすい'));
 assert.ok(html.includes('地点危険度：'+['低','中','高'][loc.danger]));
 ui.action('map');const map=ui.view();assert.ok(map.includes('次の部屋：'+next.name));assert.ok(map.includes(next.name+' 未確認'));
 assert.ok(map.includes('レア度自体は上がりません'));assert.equal(JSON.stringify(s),before);
});
test('V2.21A method comparison uses actual live previews and action revision',()=>{
 const s=C.start(123,{},[],true,true,true,true,true,6);C.site(s).stock=1;
 const calls=[],ui=make(s,(...a)=>calls.push(a));ui.action('search-methods');const h=ui.view();
 for(const action of ['search','search:quick','search:thorough','search:quiet']){
  const p=C.preview(s,action);assert.ok(h.includes('data-explore="choice-'+action+'"'));assert.ok(h.includes(p.p+'% ／ '+p.cost+'秒'));
 }
 assert.ok(h.includes('残り1点'));const before=JSON.stringify(s);ui.action('search:quiet',{rev:'3'});assert.deepEqual(calls,[[3,'search:quiet']]);assert.equal(JSON.stringify(s),before);
});
test('V2.21A map tiers still control stock and destination disclosure',()=>{
 for(const [id,tier] of [['ITM-00902',1],['ITM-00903',2]]){
  const gear=C.buildGear({},[{slot:'tool',id,kg:.2}]);
  const s=C.step(C.start(123,gear,[],true,true,true,true,true,6),'tool:map-route',items);
  assert.equal(C.mapTier(s),tier);const route=C.mapRoutes(s)[0],ui=make(s);ui.action('map');const h=ui.view();
  assert.ok(h.includes(tier===1?'財宝未確認':'残存財宝 '+route.stock+'点'));
  assert.ok(h.includes('data-explore="choice-'+route.action+'"'));
 }
});
