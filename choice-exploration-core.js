/* Ver.2 Phase 1A: deterministic, turn-based extraction core. No DOM, wall clock,
 * inventory writes or gacha draws. All randomness lives in the returned state. */
(function(root){
'use strict';
const CFG=Object.freeze({duration:300,maxHp:100,capacity:12,pouchSlots:2,pouchKg:2,
 costs:Object.freeze({search:15,stealth:10,fight:20}),base:Object.freeze({search:82,stealth:83,fight:64,retreat:94}),
 rarity:Object.freeze([650,280,60,9,1,0]),bands:Object.freeze(['Common','Uncommon','Rare','Epic','Legendary','Mythic']),
 names:Object.freeze(['大成功','成功','部分成功','失敗','大失敗'])});
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const int=(x,a,b,d=a)=>Number.isFinite(x)?clamp(Math.round(x),a,b):d;
const DEPTH=Object.freeze([
 Object.freeze({name:'浅層',weights:Object.freeze([650,280,60,9,1,0]),penalty:0,rooms:Object.freeze(['玄関ホール','応接室','客室','食堂','庭園側廊下'])}),
 Object.freeze({name:'中層',weights:Object.freeze([450,350,160,35,5,0]),penalty:5,rooms:Object.freeze(['書斎','美術品展示室','寝室','使用人室','古時計の間'])}),
 Object.freeze({name:'深層',weights:Object.freeze([250,350,290,90,19,1]),penalty:11,rooms:Object.freeze(['地下書庫','宝飾品保管室','封鎖された収蔵庫','ワイン貯蔵庫','骨董品室'])}),
 Object.freeze({name:'最深層',weights:Object.freeze([100,250,400,200,45,5]),penalty:19,rooms:Object.freeze(['秘密収蔵室','地下金庫前室','家宝保管室','隠された展示室','秘蔵品の間'])})
]);
const legacyBand=Object.freeze({N:0,C:1,R:2,SR:3,SSR:4,UR:5,EX:5});
function rng(s){let x=s.seed>>>0;x^=x<<13;x^=x>>>17;x^=x<<5;s.seed=x>>>0;return s.seed/4294967296}
function seedOf(n){return (Number(n)>>>0)||0x9e3779b9}
// Generate a separate deterministic stream so previous action seeds keep their meaning.
function generateWorld(seed){
 const g={seed:seedOf((seed>>>0)^0x85ebca6b)};
 return {depth:0,positions:[0,0,0,0],layers:DEPTH.map((d,i)=>{
  const names=d.rooms.slice(),count=2+Math.floor(rng(g)*2);
  return Array.from({length:count},(_,j)=>{
   const name=names.splice(Math.floor(rng(g)*names.length),1)[0];
   const stock=2+Math.floor(rng(g)*2),danger=i===0&&j===0?0:Math.floor(rng(g)*3);
   return {name,initialStock:stock,stock,danger,searches:0,guardLoot:1};
  });
 })};
}
function depth(s){return s.world?.depth??0}
function site(s){return s.world?.layers[depth(s)][s.world.positions[depth(s)]]||null}
function weight(s){return Math.round(s.loot.reduce((n,x)=>n+x.kg,s.gear?.carriedKg||0)*10)/10}
function value(s){return s.loot.reduce((n,x)=>n+x.value,0)}
function phase(s){return s.status!=='playing'?'ended':s.remaining===0?'emergency':s.enemy?'encounter':'exploring'}
// Convert actual equipped items rather than granting bonuses for choosing a label.
const TOOL_EFFECTS=Object.freeze({
 'ITM-00008':Object.freeze({retreat:12}),
 'ITM-00011':Object.freeze({search:14,stealth:-4}),
 'ITM-00012':Object.freeze({search:5,retreat:10}),
 'ITM-00014':Object.freeze({scan:20,search:7}),
 'ITM-00565':Object.freeze({search:3,stealth:-2}),
 'ITM-00566':Object.freeze({search:5,stealth:-7}),
 'ITM-00013':Object.freeze({search:4,stealth:-4})
});
function buildGear(stats,entries=[]){
 const g={fight:Math.round((Math.max(14,...(stats.weapons||[]).map(w=>w.attack))-14)*.5),defense:stats.defense||0,
 capacity:stats.weightLimit||12,stealth:Math.round(((stats.speed||118)-118)*.8),retreat:Math.round(((stats.speed||118)-118)*.55),
 search:0,scan:0,carriedKg:0,armorBonus:0,noise:0};
 for(const e of entries){
  g.carriedKg+=e.kg||0;
  if(e.slot==='tool'){
   const bonus=TOOL_EFFECTS[e.id]||{};
   for(const k of Object.keys(bonus))g[k]+=bonus[k];
  }
  if(e.slot==='weapon'||e.slot==='weapon2'){
   if(e.effect==='armor_bonus'||e.effect==='pierce')g.armorBonus=Math.max(g.armorBonus,10);
   if(e.style==='machine')g.noise=Math.max(g.noise,8);
  }
 }
 g.fight=int(g.fight,-30,30,0);g.search=int(g.search,-30,30,0);g.stealth=int(g.stealth,-30,30,0);g.retreat=int(g.retreat,-30,30,0);
 g.capacity=int(g.capacity,6,30,12);g.defense=int(g.defense,0,20,0);g.carriedKg=Math.round(g.carriedKg*10)/10;
 return g;
}
function buildRole(g){
 const scores=[['戦闘型',Math.max(0,g.fight)*1.5+(g.armorBonus||0)],['隠密型',Math.max(0,g.stealth)*1.5],['探索型',Math.max(0,g.search)*1.5+Math.max(0,g.capacity-12)*2+(g.scan||0)*.4],['生存型',g.defense*2+Math.max(0,g.retreat)]];
 scores.sort((a,b)=>b[1]-a[1]);return scores[0][1]<5?'無装備・汎用型':scores[0][0];
}
function start(seed,gear={}){
 return {v:1,seed:seedOf(seed),initialSeed:seedOf(seed),status:'playing',hp:100,remaining:300,alert:0,fatigue:0,
  world:generateWorld(seedOf(seed)),tactics:{observed:0},turns:0,enemy:null,loot:[],safe:[],nextTid:1,emergencyAttempts:0,log:[{turn:0,text:'放棄された豪邸に到着。財宝を回収し、生きて帰ろう。'}],
  gear:{search:int(gear.search,-30,30,0),stealth:int(gear.stealth,-30,30,0),fight:int(gear.fight,-30,30,0),retreat:int(gear.retreat,-30,30,0),capacity:int(gear.capacity,6,30,12),defense:int(gear.defense,0,20,0),scan:int(gear.scan,0,30,0),armorBonus:int(gear.armorBonus,0,15,0),noise:int(gear.noise,0,12,0),carriedKg:Number.isFinite(gear.carriedKg)?Math.round(clamp(gear.carriedKg,0,100)*10)/10:0}};
}
function distribution(p){
 const great=Math.floor(p*.13),success=Math.floor(p*.64),partial=p-great-success,fail=Math.floor((100-p)*.78);
 return [great,success,partial,fail,100-p-fail];
}
function preview(s,action){
 if(!s||s.status!=='playing'||!['search','stealth','fight','retreat','move','deeper','back','observe','rest'].includes(action))return null;
 const d=depth(s),loc=site(s),profile=DEPTH[d];
 if(['move','deeper','back'].includes(action)){
  const cost=action==='deeper'?15:10;
  const allowed=!!s.world&&!s.enemy&&s.remaining>=cost&&(action==='move'?s.world.layers[d].length>1:action==='deeper'?d<3:d>0);
  return {action,allowed,cost,p:100,odds:[0,100,0,0,0],modifiers:{},emergency:s.remaining===0};
 }
 if(action==='observe'||action==='rest'){
  const cost=action==='observe'?10:25;
  const allowed=!!s.tactics&&s.remaining>=cost&&(action==='observe'?!!s.enemy&&!s.tactics.observed:!s.enemy&&s.alert<50&&(s.fatigue>0||s.hp<100));
  const modifiers=action==='observe'?{索敵:s.gear.scan||0,警戒:-Math.floor(s.alert*.12),疲労:-Math.floor(s.fatigue*.1),深度:-profile.penalty}:{};
  const p=action==='rest'?100:clamp(82+Object.values(modifiers).reduce((a,b)=>a+b,0),5,98);
  return {action,allowed,cost,p,odds:p===100?[0,100,0,0,0]:distribution(p),modifiers,emergency:s.remaining===0};
 }
 const load=weight(s),over=Math.max(0,load-s.gear.capacity),heavy=Math.max(0,load/s.gear.capacity-.7);
 const emergency=s.remaining===0,enemy=s.enemy,allowed=action==='retreat'||!emergency&&(action==='stealth'||action==='search'&&!enemy&&(!loc||loc.stock>0)||action==='fight'&&!!enemy);
 const cost=action==='retreat'?(emergency?5:Math.min(60,20+d*12+Math.ceil(over*3+heavy*15+s.alert*.15+(enemy?10:0)))):CFG.costs[action];
 const modifiers={装備:s.gear[action],負傷:-Math.floor((100-s.hp)*.10),疲労:-Math.floor(s.fatigue*(action==='fight'?.22:.17)),
  警戒:-Math.floor(s.alert*(action==='search'?.18:action==='fight'?.08:.23)),
  重量:-Math.floor(heavy*(action==='stealth'?19:action==='retreat'?12:5)),敵:enemy?(action==='fight'?-enemy.penalty:action==='retreat'?-10:-5):0,
  弱点:action==='fight'?(s.tactics?.observed||0):0,対重装:action==='fight'&&enemy?.kind==='重装型'?(s.gear.armorBonus||0):0,
  深度:-profile.penalty,地点:action==='search'&&loc?-loc.danger*4:0,
  時間:action==='retreat'&&(emergency||cost>s.remaining)?-12:0};
 const p=clamp(CFG.base[action]+Object.values(modifiers).reduce((a,b)=>a+b,0),5,98);
 return {action,allowed:allowed&&(action==='retreat'||s.remaining>=cost),cost,p,odds:distribution(p),modifiers,emergency};
}
function chooseBand(s){let v=rng(s)*1000;const w=DEPTH[depth(s)].weights;for(let i=0;i<w.length;i++){v-=w[i];if(v<0)return i}return 0}
function reward(s,catalog,bonus=0){
 const band=clamp(chooseBand(s)+bonus,0,5);
 const pool=catalog.filter(x=>legacyBand[x.rarity]===band);
 if(!pool.length)return null;
 const it=pool[Math.floor(rng(s)*pool.length)],q=rng(s)<.7?1:2;
 const row={tid:s.nextTid++,id:it.id,q,name:it.name,rarity:it.rarity,band:CFG.bands[band],kg:Math.max(.1,Number(it.kg)||1),value:Math.max(0,Math.round(Number(it.base||0)*(q===2?1.6:1)))};
 s.loot.push(row);return row;
}
function encounter(s){if(s.enemy)return;if(s.tactics)s.tactics.observed=0;const r=rng(s),d=depth(s);s.enemy=r<.6-d*.12?{kind:'巡回型',penalty:0}:r<.9-d*.07?{kind:'追跡型',penalty:10}:{kind:'重装型',penalty:18}}
function log(s,text){s.log.push({turn:s.turns,text});if(s.log.length>40)s.log.shift()}
function hurt(s,n){s.hp=Math.max(0,s.hp-Math.max(1,n-s.gear.defense))}
function finish(s,status){
 s.status=status;s.enemy=null;if(s.tactics)s.tactics.observed=0;
 s.recovered=s.loot.filter(x=>status==='escaped'||s.safe.includes(x.tid));
 s.forfeited=s.loot.filter(x=>!s.recovered.some(y=>y.tid===x.tid));
}
function step(source,action,catalog=[]){
 const p=preview(source,action);if(!p?.allowed)return null;
 const s=JSON.parse(JSON.stringify(source));
 if(['move','deeper','back'].includes(action)){
  const old=depth(s);s.turns++;s.remaining-=p.cost;s.fatigue=clamp(s.fatigue+(action==='deeper'?6:3),0,100);
  if(action==='move')s.world.positions[old]=(s.world.positions[old]+1)%s.world.layers[old].length;
  else s.world.depth+=action==='deeper'?1:-1;
  if(action==='deeper')s.alert=clamp(s.alert+4,0,100);
  log(s,DEPTH[depth(s)].name+'・'+site(s).name+'へ移動'+(s.remaining===0?'／時間切れ・緊急撤退へ':''));s.last={action,outcome:1,p:100,cost:p.cost};return s;
 }
 const roll=rng(s)*100;let cursor=0,outcome=4;
 for(let i=0;i<p.odds.length;i++){cursor+=p.odds[i];if(roll<cursor){outcome=i;break}}
 s.turns++;const oldTime=s.remaining;s.remaining=Math.max(0,s.remaining-p.cost);
 const label=CFG.names[outcome];let msg='';
 if(action==='observe'){
  s.fatigue+=2;
  if(outcome<=2){s.tactics.observed=outcome===0?20:outcome===1?15:10;msg='弱点を確認：次の戦闘成功率+'+s.tactics.observed+'ポイント'}
  else{s.alert+=outcome===4?14:6;if(outcome===4)hurt(s,8);msg='観察に失敗'}
 }else if(action==='rest'){
  const recoveredFatigue=Math.min(28,s.fatigue),recoveredHp=Math.min(5,100-s.hp);s.fatigue-=recoveredFatigue;s.hp+=recoveredHp;s.alert+=3;msg='休息：疲労-'+recoveredFatigue+'、体力+'+recoveredHp+'、警戒+3'
 }else if(action==='search'){
  s.fatigue+=5+Math.ceil(Math.max(0,weight(s)-s.gear.capacity));
  const loc=site(s);if(loc)loc.searches++;
  if(outcome<=2){const a=reward(s,catalog);if(loc&&a)loc.stock--;const b=outcome===0&&(!loc||loc.stock>0)?reward(s,catalog):null;if(loc&&b)loc.stock--;msg=[a,b].filter(Boolean).map(x=>x.name).join('・')||'財宝なし';s.alert+=outcome===2?12:3}
  else {s.alert+=outcome===4?20:10;if(outcome===4){hurt(s,13);msg='罠で負傷'}else{encounter(s);msg='敵に遭遇'}}
  if(!s.enemy&&s.hp>0&&rng(s)<(.04+s.alert*.0025+depth(s)*.055+(site(s)?.danger||0)*.025))encounter(s);
 }else if(action==='stealth'){
  s.fatigue+=4;
  if(outcome<=2){s.alert-=outcome===0?24:outcome===1?16:8;s.enemy=null;if(s.tactics)s.tactics.observed=0;msg='警戒を低下、敵を回避'}
  else{s.alert+=outcome===4?20:12;encounter(s);if(outcome===4)hurt(s,12);msg='発見された'}
 }else if(action==='fight'){
  s.fatigue+=12;s.alert+=(outcome===0?12:20)+(s.gear.noise||0);if(s.tactics)s.tactics.observed=0;
  if(outcome<=2){if(outcome>0)hurt(s,outcome===1?8:24);if(s.hp>0){s.enemy=null;const loc=site(s),a=!loc||loc.guardLoot>0?reward(s,catalog):null;if(loc&&a)loc.guardLoot--;msg='敵を排除'+(a?'・'+a.name:'')}else msg='相討ちで死亡・戦利品なし'}
  else{hurt(s,outcome===3?26:45);msg='負傷・敵は残存'}
 }else{
  s.fatigue+=4;
  if(outcome<=2){if(outcome===2)hurt(s,8);if(s.hp>0){finish(s,'escaped');msg='脱出に成功'}else msg='脱出直前に力尽きた'}
  else{s.alert+=12;hurt(s,outcome===3?14:27);encounter(s);msg='撤退失敗・再挑戦可能'}
  if(s.status==='playing'&&s.remaining===0){
   s.emergencyAttempts++;
   if(s.emergencyAttempts>=3&&s.hp>0){const dropped=s.loot.filter(x=>!s.safe.includes(x.tid));s.loot=s.loot.filter(x=>s.safe.includes(x.tid));s.abandoned=dropped;finish(s,'escaped');msg='緊急離脱：通常バッグの財宝を放棄'}
  }
 }
 s.alert=clamp(s.alert,0,100);s.fatigue=clamp(s.fatigue,0,100);
 if(s.hp===0)finish(s,'lost');
 if(oldTime>0&&s.remaining===0&&s.status==='playing')msg+='／時間切れ・緊急撤退へ';
 log(s,label+'：'+msg);s.last={action,outcome,p:p.p,cost:p.cost};
 return s;
}
function protect(source,tid){
 if(source.status!=='playing'||!source.loot.some(x=>x.tid===tid))return null;
 const s=JSON.parse(JSON.stringify(source));
 if(s.safe.includes(tid)){s.safe=s.safe.filter(x=>x!==tid);return s}
 const rows=s.loot.filter(x=>s.safe.includes(x.tid)||x.tid===tid);
 if(rows.length>CFG.pouchSlots||rows.reduce((n,x)=>n+x.kg,0)>CFG.pouchKg+1e-9)return null;
 s.safe.push(tid);return s;
}
function discard(source,tid){
 if(source.status!=='playing'||!source.loot.some(x=>x.tid===tid))return null;
 const s=JSON.parse(JSON.stringify(source));s.loot=s.loot.filter(x=>x.tid!==tid);s.safe=s.safe.filter(x=>x!==tid);return s;
}
const api=Object.freeze({CFG,DEPTH,legacyBand,generateWorld,depth,site,buildGear,buildRole,start,phase,preview,step,protect,discard,weight,value,distribution});
root.TreasureChoiceCore=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
