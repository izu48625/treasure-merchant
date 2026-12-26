/* Ver.2 Phase 1A: deterministic, turn-based extraction core. No DOM, wall clock,
 * inventory writes or gacha draws. All randomness lives in the returned state. */
(function(root){
'use strict';
const CFG=Object.freeze({duration:300,maxHp:100,capacity:12,pouchSlots:2,pouchKg:2,
 costs:Object.freeze({search:15,stealth:10,fight:20}),base:Object.freeze({search:82,stealth:83,fight:64,retreat:94}),
 rarity:Object.freeze([648,280,60,9,2.5,.5]),bands:Object.freeze(['Common','Uncommon','Rare','Epic','Legendary','Mythic']),
 names:Object.freeze(['大成功','成功','部分成功','失敗','大失敗'])});
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const int=(x,a,b,d=a)=>Number.isFinite(x)?clamp(Math.round(x),a,b):d;
const DEPTH=Object.freeze([
 Object.freeze({name:'浅層',weights:Object.freeze([648,280,60,9,2.5,.5]),penalty:0,rooms:Object.freeze(['玄関ホール','応接室','客室','食堂','庭園側廊下'])}),
 Object.freeze({name:'中層',weights:Object.freeze([448,350,160,35,6,1]),penalty:5,rooms:Object.freeze(['書斎','美術品展示室','寝室','使用人室','古時計の間'])}),
 Object.freeze({name:'深層',weights:Object.freeze([249,350,290,90,19,2]),penalty:11,rooms:Object.freeze(['地下書庫','宝飾品保管室','封鎖された収蔵庫','ワイン貯蔵庫','骨董品室'])}),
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
// Independent deterministic condition; old runs lack this optional field.
const ENVIRONMENTS=Object.freeze({
 normal:Object.freeze({name:'変化なし',text:'建物の状況に変化はない。',mods:Object.freeze({})}),
 blackout:Object.freeze({name:'停電',text:'照明が消えた。探索−10／隠密＋12／戦闘−5',mods:Object.freeze({search:-10,stealth:12,fight:-5})}),
 patrol:Object.freeze({name:'警備強化',text:'巡回が増えた。探索−6／隠密−8／撤退−8',mods:Object.freeze({search:-6,stealth:-8,retreat:-8,'escape-exit':-8,'escape-secret':-4})}),
 quiet:Object.freeze({name:'警備の空白',text:'警備の足音が遠ざかった。探索＋8／隠密＋5／撤退＋6',mods:Object.freeze({search:8,stealth:5,retreat:6,'escape-exit':6,'escape-secret':6})})
});
const ENV_TRIGGER=210;
function environmentStart(seed){
 const g={seed:seedOf((seed>>>0)^0x3c6ef372)},r=rng(g);
 return {v:1,kind:r<.40?'normal':r<.65?'blackout':r<.85?'patrol':'quiet'};
}
function environment(s){return s?.environment&&s.remaining<=ENV_TRIGGER?ENVIRONMENTS[s.environment.kind]||ENVIRONMENTS.normal:ENVIRONMENTS.normal}
function environmentMod(s,action){return environment(s).mods[action]||0}
function environmentAdvance(source,s){
 if(source.remaining>ENV_TRIGGER&&s.remaining<=ENV_TRIGGER&&s.status==='playing'&&s.environment&&s.environment.kind!=='normal'){
  const e=environment(s);log(s,e.name+'：'+e.text);
 }
}
// A room affects item identity, not rarity.
const ROOM_PROFILES=Object.freeze({
 '玄関ホール':['骨董・道具','古い調度品が残っている。'],
 '応接室':['骨董・道具','飾り棚と家具が目につく。'],
 '客室':['現代・生活','旅行鞄と日用品が散らばっている。'],
 '食堂':['骨董・道具','銀食器や古い調度品が並ぶ。'],
 '庭園側廊下':['現代・生活','庭仕事の道具と荷物が残る。'],
 '書斎':['地図','机の引き出しに書類の束が見える。'],
 '美術品展示室':['骨董・道具','額縁と展示台が並んでいる。'],
 '寝室':['宝石・宝飾','鏡台の小箱が気になる。'],
 '使用人室':['現代・生活','生活用品が残っている。'],
 '古時計の間':['骨董・道具','古時計と装飾品が並ぶ。'],
 '地下書庫':['地図','古い記録や見取り図がありそうだ。'],
 '宝飾品保管室':['宝石・宝飾','展示ケースがかすかに光る。'],
 '封鎖された収蔵庫':['歴史・武具','重い箱や古い武具が見える。'],
 'ワイン貯蔵庫':['骨董・道具','樽の陰に古い収納がある。'],
 '骨董品室':['骨董・道具','古い器や家具が並ぶ。'],
 '秘密収蔵室':['神話・伝説','由来の分からない品々が並ぶ。'],
 '地下金庫前室':['宝石・宝飾','厳重な保管棚が残る。'],
 '家宝保管室':['宝石・宝飾','家宝の装飾箱が見える。'],
 '隠された展示室':['歴史・武具','歴史的な展示品が並ぶ。'],
 '秘蔵品の間':['神話・伝説','珍しい収蔵品の台座が見える。']
});
function roomProfile(s){return ROOM_PROFILES[site(s)?.name]||null}
function roomClue(s){
 if(!s.roomSearch||!site(s))return '';
 const r=site(s),d=depth(s);
 if(s.events?.jackpot?.depth===d&&s.events.jackpot.room===s.world.positions[d]&&!s.events.done.includes('jackpot'))return '家具の裏に不自然な隙間が見える。';
 const special=specialAt(s);if(special)return special.clue;
 if(r.stock===0)return '目立つ収納はすでに空になっている。';
 if(r.npcTaken)return '新しい足跡と開けられた収納がある。';
 if(r.danger===2)return '警備の気配がする。'+(roomProfile(s)?.[1]||'');
 return roomProfile(s)?.[1]||'';
}
function roomItemWeight(profile,item,routeDepth=null){
 const regional=profile&&(profile[0]==='地図'?/^ITM-0090[1-5]$/.test(item.id):item.group===profile[0])?4:1;
 // Early-floor utility finds: change only within-band weights, never the rarity roll.
 const utility=routeDepth===0&&legacyBand[item.rarity]<=3&&Object.hasOwn(FIELD_TOOLS,item.id)?2:1;
 return Math.max(regional,utility);
}
const SEARCH_MODES=Object.freeze({
 quick:Object.freeze({name:'素早く探す',cost:8,delta:-28,fatigue:4,successAlert:6,partialAlert:15,risk:1.15,text:'短時間・発見率低め。成功時は1点。'}),
 thorough:Object.freeze({name:'徹底的に探す',cost:30,delta:12,fatigue:11,successAlert:7,partialAlert:16,risk:1.2,text:'時間と疲労を消費。成功以上なら最大2点。'}),
 quiet:Object.freeze({name:'静かに探す',cost:25,delta:0,fatigue:6,successAlert:0,partialAlert:5,risk:.4,text:'時間を使って警戒・偶発遭遇を抑える。'})
});
function searchOptions(s){return s.roomSearch&&s.status==='playing'?Object.entries(SEARCH_MODES).map(([id,m])=>({...preview(s,'search:'+id),name:m.name,text:m.text})):[]}
function depth(s){return s.world?.depth??0}
function site(s){return s.world?.layers[depth(s)][s.world.positions[depth(s)]]||null}
function weight(s){return Math.round(s.loot.reduce((n,x)=>n+x.kg,s.gear?.carriedKg||0)*10)/10}
// Thresholds use total carried weight, including equipment and protected loot.
function cargoState(s){
 const load10=Math.round(weight(s)*10),cap10=s.gear.capacity*10,ratio=load10/cap10;
 const level=load10*100<=cap10*70?0:load10<=cap10?1:load10*100<=cap10*130?2:load10*100<cap10*150?3:4;
 const enabled=s.cargoBalance===1;
 return {ratio,level,name:['軽量','通常','重量超過','重度超過','積載限界'][level],moveTime:enabled?[0,0,3,6,10][level]:0,moveFatigue:enabled?[0,0,2,4,6][level]:0,stealthPenalty:enabled?[0,0,3,8,15][level]:0,returnTime:enabled?[0,0,5,12,20][level]:0,returnPenalty:enabled?[0,0,3,8,15][level]:0};
}
// A single discovery may cross the threshold: never filter the rarity/weight of a jackpot.
function loadoutLimit(gear){return Math.round((gear.carriedKg||0)*10)*100>=gear.capacity*10*150}
function reviewCargo(s){return s.cargoDecision===1&&Array.isArray(s.cargoReview)&&s.cargoReview.length>0}
function acceptCargo(source){
 if(source.status!=='playing'||!reviewCargo(source))return null;
 const s=JSON.parse(JSON.stringify(source));delete s.cargoReview;return s;
}
function returnPlan(s){
 const routes=['retreat','escape-exit','escape-secret'].map(action=>previewRaw(s,action)).filter(p=>p?.allowed&&!p.abandonOnSuccess).sort((a,b)=>b.p-a.p||a.cost-b.cost);
 const best=routes[0],normal=previewRaw(s,'retreat');
 if(!best)return {action:'retreat',cost:normal?.cost||5,p:normal?.p||0,margin:0,reserve:0,level:'emergency'};
 // Reserve a second attempt via the normal route, plus 10 seconds for changing conditions.
 const reserve=best.cost+Math.max(normal?.cost||5, best.cost)+10;
 return {action:best.action,cost:best.cost,p:best.p,margin:s.remaining-best.cost,reserve,level:s.remaining<reserve||s.hp<=35?'return':best.p<70||cargoState(s).level>=3?'caution':'safe'};
}
function canAcquire(s){return s.cargoBalance!==1||cargoState(s).level<4&&s.loot.length<80&&s.nextTid<100}
function takeNpcLoot(s,n){
 if(s.cargoBalance!==1){const count=n.loot.length;for(const item of n.loot)s.loot.push({...item,tid:s.nextTid++});n.loot=[];return count}
 let count=0;while(n.loot.length&&canAcquire(s)){s.loot.push({...n.loot.shift(),tid:s.nextTid++});count++}return count;
}
function value(s){return s.loot.reduce((n,x)=>n+x.value,0)}
// Independent stream: appraisal does not change rarity or the action RNG.
const QUALITY_FACTORS=Object.freeze([.7,1,1.6,2.8]);
const QUALITY_NAMES=Object.freeze(['劣化','標準','良好','極上']);
function appraisalRoll(seed,tid){
 const g={seed:seedOf((seed>>>0)^Math.imul(tid,0x9e3779b9)^0x4f1bbcdc)};
 if(rng(g)>=.25)return null;
 const r=rng(g);return r<.18?0:r<.68?1:r<.94?2:3;
}
function treasureName(row,reveal=false){return row?.unappraised&&!reveal?'未鑑定の財宝':row?.name||''}
function estimate(row,reveal=false){
 if(!row.unappraised||reveal)return [row.value,row.value];
 const base=row.value/QUALITY_FACTORS[row.q],unit=Math.max(100,10**Math.floor(Math.log10(Math.max(1,base))));
 return [Math.max(0,Math.floor(Math.max(0,base-1)/unit)*unit*.7),Math.ceil((base+1)/unit)*unit*2.8].map(Math.round);
}
function estimateTotal(rows,reveal=false){return rows.reduce((a,x)=>{const r=estimate(x,reveal);return [a[0]+r[0],a[1]+r[1]]},[0,0])}
function displayValue(rows,reveal=false){
 const v=estimateTotal(rows,reveal);
 return v[0]===v[1]?v[0].toLocaleString():v[0].toLocaleString()+'〜'+v[1].toLocaleString();
}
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
const FIELD_TOOLS=Object.freeze({
 'ITM-00901':Object.freeze({name:'施設案内図',action:'map-route',title:'地図で非常口を特定',text:'旧型の案内図。非常口の位置を調べる。'}),
 'ITM-00902':Object.freeze({name:'古い見取り図',action:'map-route',title:'見取り図を読み解く',text:'隣接階層の部屋と危険度を確認する。',tier:1}),
 'ITM-00903':Object.freeze({name:'詳細施設案内図',action:'map-route',title:'詳細地図を読み解く',text:'財宝残数と警備情報を確認し、近道を解放する。',tier:2}),
 'ITM-00904':Object.freeze({name:'機密設計図',action:'map-route',title:'機密設計図を読み解く',text:'隠し箱の手がかり、より短い経路と警備回避。',tier:3}),
 'ITM-00905':Object.freeze({name:'財宝の所在記録',action:'map-route',title:'財宝の記録を読み解く',text:'罠付き小箱の階層も判明し、最短経路を解放する。',tier:4}),
 'ITM-00011':Object.freeze({name:'探検家のランタン',action:'light-search',title:'明かりで隅々を調べる',text:'暗い場所も照らし、見落とされた財宝を探す。'}),
 'ITM-00012':Object.freeze({name:'方位磁石',action:'compass-route',title:'方位磁石で帰路を確認',text:'方向を確認し、次の通常撤退を有利にする。'})
});
function toolIds(g){return [...(Object.hasOwn(FIELD_TOOLS,g?.fieldTool)?[g.fieldTool]:[]),...(Array.isArray(g?.extraTools)?g.extraTools:[])]}
function toolUsed(s,id){return s.gear.fieldTool===id?s.tactics?.toolUsed===true:s.tactics?.extraUsed?.includes(id)||false}
function fieldTool(s){return Object.hasOwn(FIELD_TOOLS,s.gear?.fieldTool)?FIELD_TOOLS[s.gear.fieldTool]:null}
function readMapId(s){return toolIds(s.gear).find(id=>FIELD_TOOLS[id]?.tier&&toolUsed(s,id))||null}
function mapTier(s){return s.world?FIELD_TOOLS[readMapId(s)]?.tier||0:0}
function mapReady(s){return mapTier(s)>0}
function mapRoutes(s){
 if(!mapReady(s))return [];
 const d=depth(s);
 return s.world.layers.flatMap((layer,i)=>Math.abs(i-d)>1?[]:layer.flatMap((r,j)=>{
  if(i===d&&j===s.world.positions[d])return [];
  const action='map:'+i+':'+j,p=preview(s,action);
  return [{...p,action,depth:i,room:j,name:r.name,stock:mapTier(s)>=2?r.stock:null,danger:r.danger,jackpot:mapTier(s)>=3&&!!s.events?.jackpot&&!s.events.done.includes('jackpot')&&s.events.jackpot.depth===i&&s.events.jackpot.room===j}];
 }));
}
function encounterRisk(s){
 const loc=site(s),base=.04+s.alert*.0025+depth(s)*.055+(loc?.danger||0)*.025-(loc?.npcCleared ? .025 : 0);
 const tier=mapTier(s),factor=loc?.danger===0?[1,.8,.4,.3,.2][tier]:loc?.danger===1&&tier>=3?(tier===3?.65:.5):1;
 return Math.max(0,base*factor);
}
function toolOptions(s){
 if(!s.tactics||s.status!=='playing'||s.enemy||s.remaining===0)return [];
 return toolIds(s.gear).flatMap(id=>{const t=FIELD_TOOLS[id],p=preview(s,'tool:'+t.action);return p?.allowed?[{...p,title:t.title,text:t.text,name:t.name}]:[]});
}
function buildGear(stats,entries=[],suppressReplicaTools=false){
 const g={fight:Math.round((Math.max(14,...(stats.weapons||[]).map(w=>w.attack))-14)*.5),defense:stats.defense||0,
 capacity:stats.weightLimit||12,stealth:Math.round(((stats.speed||118)-118)*.8),retreat:Math.round(((stats.speed||118)-118)*.55),
 search:0,scan:0,carriedKg:0,armorBonus:0,noise:0};
 for(const e of entries){
  g.carriedKg+=e.kg||0;
  if(e.slot==='tool'||e.slot==='extraTool'){
   if(Object.hasOwn(FIELD_TOOLS,e.id)&&!(suppressReplicaTools&&e.replica)){
    if(e.slot==='tool')g.fieldTool=e.id;
    else if((g.extraTools||[]).length<2&&!toolIds(g).some(id=>FIELD_TOOLS[id].action===FIELD_TOOLS[e.id].action))(g.extraTools||(g.extraTools=[])).push(e.id);
   }
   if(e.slot==='extraTool'&&!g.extraTools?.includes(e.id))continue;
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
// Replicas retain 60% of their incremental numeric advantage, but full weight/noise.
 // Genuine equipment keeps its own contribution and exclusive tool/tactic access.
 function buildReplicaGear(stats,entries,genuineStats){
  const all=buildGear(stats,entries,true);
  if(!entries.some(e=>e.replica))return all;
  const real=buildGear(genuineStats,entries.filter(e=>!e.replica));
  for(const k of ['fight','defense','capacity','stealth','retreat','search','scan']){
   const delta=all[k]-real[k];all[k]=real[k]+(delta>0?Math.floor(delta*.6):delta);
  }
  delete all.fieldTool;delete all.extraTools;
  if(real.fieldTool)all.fieldTool=real.fieldTool;
  if(real.extraTools?.length)all.extraTools=real.extraTools.slice();
  all.armorBonus=real.armorBonus;return all;
 }
 function buildRole(g){
 const scores=[['戦闘型',Math.max(0,g.fight)*1.5+(g.armorBonus||0)],['隠密型',Math.max(0,g.stealth)*1.5],['探索型',Math.max(0,g.search)*1.5+Math.max(0,g.capacity-12)*2+(g.scan||0)*.4],['生存型',g.defense*2+Math.max(0,g.retreat)]];
 scores.sort((a,b)=>b[1]-a[1]);return scores[0][1]<5?'無装備・汎用型':scores[0][0];
}
// Declarative event graph. Effects are applied by a common interpreter; flags are raid-local.
const EVENT_FLAGS=Object.freeze(['clue','key','exit','secret','trapKnown','panelOff','dossier']);
const CARRY_FLAGS=Object.freeze(['clue','trapKnown','key','dossier']);
// Only settled expeditions can provide carryover. Routes and alarm switches are raid-local.
function carryFrom(s){
 if(!s?.events||!['escaped','lost'].includes(s.status))return [];
 const e=s.events;
 return CARRY_FLAGS.filter(f=>e.flags.includes(f)&&(s.status==='escaped'||f!=='key'&&(e.inherited||[]).includes(f)));
}
const EVENTS=Object.freeze([
 {id:'letter',title:'旧所有者の手紙',text:'地下に何かを隠した記録が残っている。',min:0,max:1,searched:true,choices:[
  {id:'read',label:'手紙を解読',cost:15,base:85,stat:'search',hint:'金庫の情報／失敗時は警戒上昇',win:{flags:['clue'],msg:'地下金庫の所在を突き止めた'},partial:{flags:['clue'],alert:8,msg:'金庫の所在を解読したが物音を立てた'},fail:{alert:6,msg:'解読できなかった'}},
  {id:'inspect',label:'余白の地図を調べる',cost:10,base:72,stat:'scan',hint:'非常出口の位置を調査',win:{flags:['exit'],msg:'非常出口の位置を記憶した'},partial:{flags:['exit'],alert:8,msg:'出口の位置を得たが時間を取られた'},fail:{alert:5,msg:'地図は判読不能だった'}},
  {id:'leave',label:'手紙を残して進む',cost:10,base:100,hint:'情報を諦め時間を節約',win:{msg:'手紙を残した'}}
 ]},
 {id:'cabinet',title:'施錠された管理棚',text:'鍵束らしきものが奥に見える。',min:1,max:2,searched:true,choices:[
  {id:'pick',label:'慎重に鍵束を回収',cost:15,base:78,stat:'stealth',hint:'金庫の鍵／失敗時に敵',win:{flags:['key'],msg:'金庫の鍵を確保した'},partial:{flags:['key'],alert:12,msg:'鍵を得たが警戒が上がった'},fail:{alert:12,enemy:true,msg:'棚の物音で警備兵が来た'}},
  {id:'force',label:'棚をこじ開ける',cost:10,base:84,stat:'fight',hint:'短時間で鍵／警戒上昇',win:{flags:['key'],alert:16,msg:'鍵を奪った'},partial:{flags:['key'],alert:25,hp:-8,msg:'鍵を取ったが負傷'},fail:{alert:20,enemy:true,msg:'棚を開けられず警備兵に発見された'}},
  {id:'note',label:'管理記録を読む',cost:10,base:100,hint:'鍵は諦め、罠の情報を取得',win:{flags:['trapKnown'],msg:'金庫の罠の解除手順を覚えた'}}
 ]},
 {id:'vault',title:'地下金庫',text:'金庫の扉が見つかった。手段によって警備状況が変わる。',min:2,max:3,any:['clue','key'],choices:[
  {id:'unlock',label:'鍵で開ける',cost:10,base:100,require:['key'],hint:'鍵を消費／高級財宝2点',win:{consume:['key'],reward:2,table:'vault',msg:'金庫を安全に開けた'}},
  {id:'break',label:'強引に開錠',cost:20,base:60,stat:'fight',bonusFlag:'trapKnown',hint:'高級財宝／警報・負傷の危険',win:{alert:24,reward:2,table:'vault',msg:'強引に開けた。警報が鳴った'},partial:{alert:35,hp:-12,reward:1,table:'vault',enemy:true,msg:'一部回収したが増援が来た'},fail:{alert:30,hp:-18,enemy:true,msg:'開錠に失敗し警備兵に発見された'}},
  {id:'ledger',label:'家宝の目録を回収',cost:20,base:100,forbid:['dossier'],forbidInherited:['dossier'],hint:'財宝を諦める／生還すると次回の最深層に秘蔵品の間',win:{flags:['dossier'],msg:'家宝の目録を確保した。生還すれば次回以降に使える'}},
  {id:'survey',label:'構造を調べる',cost:15,base:80,stat:'scan',hint:'財宝を諦め、隠し通路を発見',win:{flags:['secret'],msg:'金庫裏の隠し通路を発見'},partial:{flags:['exit'],alert:10,msg:'隠し通路は不明だが非常出口を発見'},fail:{alert:8,msg:'通路は見つからなかった'}}
 ]},
 {id:'passage',title:'壁の向こうから風が吹く',text:'建物の奥に抜け道があるかもしれない。',min:2,max:3,searched:true,choices:[
  {id:'trace',label:'風の流れをたどる',cost:15,base:75,stat:'search',hint:'隠し通路の発見',win:{flags:['secret'],msg:'隠し通路を確保した'},partial:{flags:['exit'],msg:'非常出口の標識を見つけた'},fail:{alert:8,hp:-5,msg:'行き止まりの瓦礫で負傷した'}},
  {id:'compass',label:'方位磁石で通路の向きを確認',tool:'ITM-00012',cost:12,base:88,stat:'scan',hint:'隠し通路／失敗でも非常口の情報',win:{flags:['secret'],msg:'方角を確認し隠し通路を特定した'},partial:{flags:['exit'],msg:'非常口の方角を特定した'},fail:{flags:['exit'],alert:4,msg:'隠し通路は不明だが非常口の方角を記録した'}},
  {id:'mark',label:'非常口の標識を記録',cost:10,base:100,hint:'非常出口の位置を確保',win:{flags:['exit'],msg:'非常出口を記録した'}}
 ]},
 {id:'panel',title:'警報制御盤',text:'警戒が高まった。制御盤を操作すれば帰路が変わるかもしれない。',min:1,max:3,alert:45,choices:[
  {id:'disable',label:'警報を解除',cost:20,base:70,stat:'search',hint:'警戒低下・非常出口の封鎖解除',win:{flags:['panelOff'],alert:-30,msg:'警報を解除した'},partial:{flags:['panelOff'],alert:-15,msg:'非常口のロックを解除した'},fail:{alert:15,enemy:true,msg:'操作に失敗して増援が来た'}},
  {id:'bypass',label:'配線図を調べる',cost:10,base:100,hint:'非常出口の場所を取得',win:{flags:['exit'],msg:'非常口の位置が判明した'}}
 ]},
 {id:'cache',title:'罠付きの小箱',text:'貴重品らしいが、扉に仕掛けがある。',min:1,max:3,searched:true,choices:[
  {id:'disarm',label:'罠を解除する',cost:15,base:72,stat:'search',bonusFlag:'trapKnown',hint:'特殊財宝／失敗時負傷',win:{reward:1,table:'cache',msg:'仕掛けを解除し財宝を入手'},partial:{reward:1,table:'cache',hp:-8,msg:'財宝を得たが軽傷'},fail:{hp:-16,alert:10,msg:'罠が作動した'}},
  {id:'lamp',label:'ランタンで仕掛けを照らす',tool:'ITM-00011',cost:20,base:88,stat:'search',bonusFlag:'trapKnown',hint:'照明で罠の確認／特殊財宝',win:{reward:1,table:'cache',msg:'仕掛けを照らして安全に財宝を回収'},partial:{reward:1,table:'cache',alert:8,msg:'財宝を得たが物音が響いた'},fail:{alert:10,hp:-6,msg:'罠を見誤り軽傷'}},
  {id:'study',label:'仕掛けを観察する',cost:10,base:100,hint:'他の罠への知識を取得',win:{flags:['trapKnown'],msg:'罠の構造を覚えた'}}
 ]},
 {id:'heirloom',title:'目録に記された秘蔵品の間',text:'前回までに持ち帰った目録を頼りに、隠された収蔵室を特定した。',min:3,max:3,inherited:['dossier'],any:['dossier'],choices:[
  {id:'unlock',label:'金庫の鍵で開ける',cost:25,base:100,require:['key'],hint:'鍵・目録を消費／Legendary以上1点',win:{consume:['key','dossier'],reward:1,table:'heirloom',msg:'目録の秘蔵品を回収した'}},
  {id:'force',label:'強引に開ける',cost:30,base:52,stat:'fight',bonusFlag:'trapKnown',hint:'目録を消費して高級財宝／負傷・増援の危険',win:{consume:['dossier'],reward:1,table:'heirloom',alert:25,msg:'秘蔵品を奪った。警報が鳴った'},partial:{consume:['dossier'],reward:1,table:'heirloom',hp:-18,alert:35,enemy:true,msg:'秘蔵品を回収したが負傷し増援が来た'},fail:{hp:-20,alert:30,enemy:true,msg:'開錠失敗。目録は残った'}},
  {id:'leave',label:'今回は諦める',cost:5,base:100,hint:'目録を温存／生還を優先',win:{msg:'秘蔵品の間を後にした'}}
 ]},
 {id:'jackpot',title:'見落とされていた隠し箱',text:'家具の裏に小さな箱がある。豪邸の価値を考えると中身は相当なものかもしれない。',min:0,max:1,searched:true,choices:[
  {id:'open',label:'慎重に箱を開ける',cost:15,base:100,hint:'装備条件なし／Epic以上1点、警戒+8',win:{reward:1,table:'jackpot',alert:8,msg:'隠し箱から思わぬ財宝を発見した'}},
  {id:'leave',label:'箱を残す',cost:5,base:100,hint:'危険を避け、時間を節約',win:{msg:'箱を残して移動した'}}
 ]}
]);
// Optional, seeded local encounters. These are separate from regular room stock.
const SPECIAL_EVENTS=Object.freeze([
 {id:'coat',title:'置き去りの外套',text:'ポケットに何か硬いものが入っている。',clue:'古い外套のポケットが膨らんでいる。',min:0,max:0,rooms:['玄関ホール','客室','庭園側廊下'],choices:[
  {id:'pocket',label:'ポケットを調べる',cost:10,base:85,stat:'search',hint:'小さな財宝1点／物音の危険',win:{reward:1,msg:'外套から財宝を回収'},partial:{reward:1,alert:7,msg:'財宝を得たが物音を立てた'},fail:{alert:4,msg:'ポケットは空だった'}},
  {id:'tag',label:'持ち主の名札を調べる',cost:8,base:100,hint:'金庫情報の手がかり',win:{flags:['clue'],msg:'持ち主の記録から金庫の情報を得た'}}
 ]},
 {id:'cabinetfall',title:'傾いた飾り棚',text:'棚には品物が残っているが、今にも崩れそうだ。',clue:'飾り棚が不自然に傾いている。',min:0,max:0,rooms:['応接室','食堂','玄関ホール'],choices:[
  {id:'support',label:'棚を支えながら回収',cost:20,base:82,stat:'search',hint:'財宝1点／慎重な回収',win:{reward:1,table:'smallFind',msg:'棚の品を回収した'},partial:{reward:1,alert:8,msg:'品を回収したが棚が揺れた'},fail:{hp:-7,alert:8,msg:'棚が崩れて軽傷'}},
  {id:'grab',label:'手近な品だけ取る',cost:8,base:65,stat:'stealth',hint:'短時間／財宝1点',win:{reward:1,msg:'品を素早く回収した'},partial:{reward:1,alert:12,msg:'棚がきしんだ'},fail:{alert:15,enemy:true,msg:'棚が崩れ警備兵が来た'}}
 ]},
 {id:'tracks',title:'新しい靴跡',text:'誰かがここを通った直後らしい。',clue:'埃の上に新しい靴跡が残っている。',min:0,max:0,rooms:['玄関ホール','庭園側廊下','客室'],choices:[
  {id:'follow',label:'靴跡をたどる',cost:15,base:76,stat:'scan',hint:'非常口情報／接敵の危険',win:{flags:['exit'],msg:'非常口につながる足跡を確認した'},partial:{flags:['exit'],alert:10,msg:'出口を見つけたが音を立てた'},fail:{enemy:true,alert:10,msg:'警備兵と鉢合わせした'}},
  {id:'wait',label:'物陰で様子を見る',cost:15,base:100,hint:'警戒−18／時間消費',win:{alert:-18,msg:'物陰で気配が遠のくのを待った'}}
 ]},
 {id:'envelope',title:'封印された書類',text:'机の奥から封蝋の付いた書類が見つかった。',clue:'机の奥に封蝋の付いた書類がある。',min:1,max:1,rooms:['書斎','使用人室','古時計の間'],choices:[
  {id:'decode',label:'内容を読み解く',cost:18,base:84,stat:'search',hint:'金庫情報と罠の知識',win:{flags:['clue','trapKnown'],msg:'金庫と仕掛けの記録を解読'},partial:{flags:['clue'],msg:'金庫の情報だけ解読した'},fail:{alert:6,msg:'記録を読み解けなかった'}},
  {id:'sell',label:'同封された品を回収',cost:10,base:100,hint:'通常財宝1点／情報は諦める',win:{reward:1,msg:'同封の品を回収した'}}
 ]},
 {id:'showcase',title:'割れた展示ケース',text:'ガラス片の向こうに展示品が残っている。',clue:'割れたガラスの下で何かが光る。',min:1,max:1,rooms:['美術品展示室','寝室','古時計の間'],choices:[
  {id:'careful',label:'破片を避けて取り出す',cost:20,base:86,stat:'stealth',hint:'Rare以上1点／軽傷の危険',win:{reward:1,table:'displayFind',msg:'展示品を安全に回収'},partial:{reward:1,table:'displayFind',hp:-5,msg:'展示品を得たが切り傷'},fail:{hp:-10,msg:'ガラス片で負傷'}},
  {id:'fast',label:'素早く品を引き抜く',cost:8,base:58,stat:'search',hint:'短時間／負傷・警戒上昇',win:{reward:1,table:'displayFind',alert:12,msg:'展示品を引き抜いた'},partial:{reward:1,table:'displayFind',hp:-10,alert:15,msg:'品を得たが負傷'},fail:{hp:-12,alert:18,msg:'ガラスが崩れた'}}
 ]},
 {id:'supplies',title:'置き去りの補給品',text:'使えそうな包帯と保存食がある。',clue:'棚に未開封の補給品が見える。',min:1,max:1,rooms:['使用人室','寝室','書斎'],choices:[
  {id:'treat',label:'手当てして休む',cost:20,base:100,hint:'体力＋15／疲労−20',win:{heal:15,fatigue:-20,msg:'補給品で手当てをした'}},
  {id:'pack',label:'使わず回収する',cost:8,base:100,hint:'通常財宝1点',win:{reward:1,msg:'補給品を持ち帰ることにした'}}
 ]},
 {id:'water',title:'浸水した収納',text:'水の底に金属製の箱が見える。',clue:'水面の下に箱の輪郭が見える。',min:2,max:2,rooms:['ワイン貯蔵庫','封鎖された収蔵庫','骨董品室'],choices:[
  {id:'reach',label:'水に入って箱を回収',cost:25,base:73,stat:'fight',hint:'高級財宝の機会／疲労・負傷',win:{reward:1,table:'deepFind',fatigue:12,msg:'水底の箱を回収した'},partial:{reward:1,table:'deepFind',hp:-9,fatigue:15,msg:'箱は得たが負傷した'},fail:{hp:-12,fatigue:15,msg:'水底の障害物で負傷'}},
  {id:'lamp',label:'ランタンで安全な足場を確認',tool:'ITM-00011',cost:22,base:86,stat:'search',hint:'照明で安全性向上',win:{reward:1,table:'deepFind',fatigue:4,msg:'安全な足場から箱を回収'},partial:{reward:1,table:'deepFind',fatigue:10,msg:'箱を回収したが疲労した'},fail:{fatigue:8,msg:'足場が見つからなかった'}},
  {id:'leave',label:'水に入らず離れる',cost:5,base:100,hint:'危険回避',win:{msg:'浸水区域を避けた'}}
 ]},
 {id:'archive',title:'未整理の台帳',text:'過去の収蔵品と警備経路が記されている。',clue:'古い収蔵台帳が開いたまま残る。',min:2,max:2,rooms:['地下書庫','骨董品室','封鎖された収蔵庫'],choices:[
  {id:'ledger',label:'収蔵品の記録を持ち帰る',cost:25,base:75,stat:'search',forbid:['dossier'],forbidInherited:['dossier'],hint:'生還すると次回の秘蔵品の間へ',win:{flags:['dossier'],msg:'家宝の目録を発見した'},partial:{flags:['clue'],msg:'一部の金庫情報だけ解読'},fail:{alert:8,msg:'記録が損傷していた'}},
  {id:'route',label:'警備経路を読み取る',cost:12,base:100,hint:'警戒−15・非常出口情報',win:{flags:['exit'],alert:-15,msg:'警備経路と非常口を確認した'}}
 ]},
 {id:'locker',title:'警備員の保管棚',text:'警備用の棚に押収品らしい荷物がある。',clue:'警備用の棚に封印された荷物がある。',min:2,max:2,rooms:['封鎖された収蔵庫','宝飾品保管室','地下書庫'],choices:[
  {id:'open',label:'静かに棚を開ける',cost:22,base:76,stat:'stealth',hint:'Rare以上1点／接敵の危険',win:{reward:1,table:'displayFind',msg:'押収品を回収'},partial:{reward:1,table:'displayFind',alert:15,msg:'押収品を得たが警戒上昇'},fail:{enemy:true,alert:18,msg:'警備兵が現れた'}},
  {id:'key',label:'鍵の管理記録を確認',cost:12,base:80,stat:'search',hint:'金庫の鍵を確保する機会',win:{flags:['key'],msg:'予備の鍵を確保'},partial:{flags:['trapKnown'],msg:'鍵はないが罠の記録を発見'},fail:{alert:6,msg:'記録は読めなかった'}}
 ]},
 {id:'decoy',title:'囮の展示台',text:'豪華な展示台の周囲に仕掛けが見える。',clue:'展示台の縁に不自然な仕掛けがある。',min:3,max:3,rooms:['隠された展示室','秘蔵品の間','秘密収蔵室'],choices:[
  {id:'inspect',label:'展示台の構造を確認',cost:20,base:84,stat:'search',bonusFlag:'trapKnown',hint:'高級財宝／罠の危険',win:{reward:1,table:'deepFind',msg:'囮の裏から本物の財宝を回収'},partial:{reward:1,table:'deepFind',hp:-8,msg:'財宝は得たが罠で軽傷'},fail:{hp:-15,alert:15,msg:'囮の罠が作動した'}},
  {id:'avoid',label:'仕掛けを記録して離れる',cost:10,base:100,hint:'罠の知識／警戒−8',win:{flags:['trapKnown'],alert:-8,msg:'仕掛けの知識を得て離れた'}}
 ]},
 {id:'display',title:'封印された展示箱',text:'箱の中身は見えないが、厳重に保管されている。',clue:'封印された展示箱が残っている。',min:3,max:3,rooms:['家宝保管室','地下金庫前室','秘蔵品の間'],choices:[
  {id:'unlock',label:'金庫の鍵を使う',cost:12,base:100,require:['key'],hint:'鍵消費／高級財宝1点',win:{consume:['key'],reward:1,table:'deepFind',msg:'鍵で展示箱を開けた'}},
  {id:'force',label:'強引に開く',cost:20,base:60,stat:'fight',hint:'高級財宝／警備・負傷',win:{reward:1,table:'deepFind',alert:20,msg:'展示箱を開いた'},partial:{reward:1,table:'deepFind',alert:30,hp:-10,msg:'財宝を得たが負傷'},fail:{enemy:true,alert:25,hp:-10,msg:'警報で警備兵が来た'}},
  {id:'leave',label:'鍵を温存して離れる',cost:5,base:100,hint:'危険回避',win:{msg:'展示箱を残した'}}
 ]},
 {id:'lift',title:'古い業務用昇降機',text:'使われていない昇降機が帰路につながっているらしい。',clue:'壁に古い昇降機の案内がある。',min:3,max:3,rooms:['地下金庫前室','秘密収蔵室','隠された展示室'],choices:[
  {id:'check',label:'昇降機の経路を調べる',cost:15,base:78,stat:'scan',hint:'隠し通路または非常出口',win:{flags:['secret'],msg:'昇降機脇に短い抜け道を確保'},partial:{flags:['exit'],msg:'非常口につながる経路を確認'},fail:{alert:10,msg:'昇降機は利用不能だった'}},
  {id:'compass',label:'方位磁石で帰路を割り出す',tool:'ITM-00012',cost:10,base:90,stat:'scan',hint:'隠し通路／失敗しても出口情報',win:{flags:['secret'],msg:'安全な抜け道を特定した'},partial:{flags:['exit'],msg:'非常口の位置を確認'},fail:{flags:['exit'],msg:'非常口への方角を確認した'}},
  {id:'leave',label:'通常の帰路を使う',cost:5,base:100,hint:'時間温存',win:{msg:'昇降機を使わなかった'}}
 ]},
 {id:'forgotten',title:'忘れられた秘密収蔵室',text:'家具の奥に小さな未発見の保管空間が隠れていた。',clue:'家具の奥に明らかに不自然な空間がある。',min:0,max:1,rare:true,choices:[
  {id:'one',label:'安全に一点だけ回収',cost:15,base:100,hint:'Epic以上1点／装備条件なし',win:{reward:1,table:'forgotten',msg:'秘密収蔵室から財宝を回収'}},
  {id:'all',label:'奥まで徹底的に探る',cost:35,base:72,stat:'search',hint:'Epic以上最大2点／負傷と警備の危険',win:{reward:2,table:'forgotten',alert:15,msg:'秘密収蔵室の財宝を回収'},partial:{reward:1,table:'forgotten',alert:20,hp:-8,msg:'一部回収したが負傷'},fail:{alert:25,enemy:true,hp:-12,msg:'物音で警備兵が来た'}},
  {id:'leave',label:'危険を避けて離れる',cost:5,base:100,hint:'時間温存',win:{msg:'秘密収蔵室を後にした'}}
 ]}
].map(e=>Object.freeze({...e,searched:true})));
function specialLocations(seed){
 const g={seed:seedOf((seed>>>0)^0xa5a5f00d)},world=generateWorld(seed),out=[];
 for(let d=0;d<4;d++){
  const roll=rng(g),count=roll<.05?0:roll<.75?1:2;
  for(let n=0;n<count;n++){
   const choices=SPECIAL_EVENTS.filter(e=>!e.rare&&e.min===d&&!out.some(x=>x.id===e.id)).flatMap(e=>world.layers[d].flatMap((room,j)=>e.rooms.includes(room.name)&&!out.some(x=>x.depth===d&&x.room===j)?[{id:e.id,depth:d,room:j}]:[]));
   if(!choices.length)break;
   out.push(choices[Math.floor(rng(g)*choices.length)]);
  }
 }
 if(rng(g)<.01){
  const free=world.layers.slice(0,2).flatMap((layer,d)=>layer.map((_,room)=>({id:'forgotten',depth:d,room}))).filter(x=>!out.some(y=>y.depth===x.depth&&y.room===x.room));
  // Guarantee a free slot for the rare event by replacing a regular one if needed.
  if(free.length)out.push(free[Math.floor(rng(g)*free.length)]);
  else{const j=out.findIndex(x=>x.depth<=1);out[j]={...out[j],id:'forgotten'}}
 }
 return out;
}
function specialAt(s){
 if(s.specialEvents!==1||!s.world||!s.events)return null;
 const x=specialLocations(s.initialSeed).find(x=>x.depth===depth(s)&&x.room===s.world.positions[depth(s)]&&!s.events.done.includes(x.id));
 return x?SPECIAL_EVENTS.find(e=>e.id===x.id):null;
}
const EVENT_TABLES=Object.freeze({guard0:[350,400,200,45,4,1],guard1:[200,380,300,100,18,2],guard2:[100,240,400,220,36,4],guard3:[70,180,400,280,63,7],vault:[0,0,300,500,180,20],cache:[0,250,500,230,19,1],heirloom:[0,0,0,0,850,150],jackpot:[0,0,0,600,350,50],smallFind:[400,350,200,45,4,1],displayFind:[0,0,720,240,38,2],deepFind:[0,0,400,480,110,10],forgotten:[0,0,0,700,260,40]});
function jackpotLocation(seed){
 const g={seed:seedOf((seed>>>0)^0x6d2b79f5)};
 if(rng(g)>=.03)return null;
 const depth=rng(g)<.7?0:1,world=generateWorld(seed);
 return {depth,room:Math.floor(rng(g)*world.layers[depth].length)};
}
function eventStart(seed,carry=[]){const g={seed:seedOf((seed>>>0)^0xc2b2ae35)},inherited=CARRY_FLAGS.filter(f=>carry.includes(f));return {v:1,flags:inherited.slice(),inherited,done:[],jackpot:jackpotLocation(seed),cacheDepth:1+Math.floor(rng(g)*3)}}
function eventEligible(s,e){
 const q=s.events,d=depth(s);
 return (!SPECIAL_EVENTS.includes(e)||specialAt(s)?.id===e.id)&&!!q&&s.status==='playing'&&!s.enemy&&s.remaining>0&&!q.done.includes(e.id)&&d>=e.min&&d<=e.max&&(!e.searched||site(s)?.searches>0)&&(!e.any||e.any.some(f=>q.flags.includes(f)))&&(!e.inherited||e.inherited.every(f=>q.inherited?.includes(f)))&&(!e.alert||s.alert>=e.alert)&&(e.id!=='cache'||d===q.cacheDepth)&&(e.id!=='jackpot'||!!q.jackpot&&d===q.jackpot.depth&&s.world.positions[d]===q.jackpot.room);
}
function eventPreview(s,action){
 const parts=action.split(':');if(parts.length!==3||parts[0]!=='event'||!s.events)return null;
 const e=EVENTS.find(x=>x.id===parts[1])||SPECIAL_EVENTS.find(x=>x.id===parts[1]),c=e?.choices.find(x=>x.id===parts[2]);if(!c)return null;
 const missing=(c.require||[]).filter(f=>!s.events.flags.includes(f)),duplicate=(c.forbid||[]).some(f=>s.events.flags.includes(f))||(c.forbidInherited||[]).some(f=>s.events.inherited?.includes(f)),rewarding=[c.win,c.partial,c.fail].some(x=>x?.reward>0);
 const reason=!eventEligible(s,e)?'現在は発生条件外':c.tool&&!toolIds(s.gear).includes(c.tool)?'専用道具が必要':s.remaining<c.cost?'時間不足':missing.length?'必要な情報・鍵がありません':duplicate?'取得済み・持込済みの目録は重複不可':rewarding&&!canAcquire(s)?'積載限界または回収上限':'';
 const allowed=!reason;
 const modifiers=c.base===100?{}:{装備:s.gear[c.stat]||0,警戒:-Math.floor(s.alert*.12),疲労:-Math.floor(s.fatigue*.1),知識:c.bonusFlag&&s.events.flags.includes(c.bonusFlag)?15:0};
 const p=c.base===100?100:clamp(c.base+Object.values(modifiers).reduce((a,b)=>a+b,0),5,98);
 return {action,allowed,cost:c.cost,p,odds:p===100?[0,100,0,0,0]:distribution(p),modifiers,emergency:false,event:e,choice:c,reason};
}
function eventOptions(s){return [...SPECIAL_EVENTS,...EVENTS].filter(e=>eventEligible(s,e)).map(e=>({id:e.id,title:e.title,text:e.text,choices:e.choices.filter(c=>!c.tool||toolIds(s.gear).includes(c.tool)).map(c=>({...preview(s,'event:'+e.id+':'+c.id),label:c.label,hint:c.hint}))}))}
// Read-only outcome comparison. Never inspect selected / hidden item or advance RNG.
function eventOutcomeDetails(s,p){
 if(!p?.choice)return [];
 const c=p.choice,rows=[['成功以上',p.odds[0]+p.odds[1],c.win],['部分成功',p.odds[2],c.partial||c.win],['失敗',p.odds[3]+p.odds[4],c.fail]];
 return rows.filter(([,rate])=>rate>0).map(([label,rate,effect])=>{
  const e=effect||{},table=EVENT_TABLES[e.table]||DEPTH[depth(s)].weights,band=table.findIndex(x=>x>0);
  return {label,rate,reward:e.reward||0,minBand:CFG.bands[band],flags:(e.flags||[]).filter(f=>!s.events.flags.includes(f)),known:(e.flags||[]).filter(f=>s.events.flags.includes(f)),consume:e.consume||[],hp:clamp(s.hp+(e.hp<0?-damage(s,-e.hp):0)+(e.heal||0),0,100)-s.hp,alert:clamp(s.alert+(e.alert||0),0,100)-s.alert,fatigue:clamp(Math.max(0,s.fatigue+(e.fatigue||0))+3,0,100)-s.fatigue,enemy:!!e.enemy};
 });
}
// NPCs use their own deterministic RNG stream. They act only when game time advances.
const NPC_ROLES=Object.freeze(['慎重型','財宝型','戦闘型','略奪型']);
const NPC_ADVANCED_ROLES=Object.freeze([...NPC_ROLES,'熟練型','協力型','ギャンブラー']);
const NPC_POLICY=Object.freeze({
 '慎重型':{limit:2,hp:65,leave:90,guard:.05,deep:.05,aggression:0},
 '財宝型':{limit:5,hp:35,leave:55,guard:.08,deep:.50,aggression:0},
 '戦闘型':{limit:4,hp:35,leave:50,guard:.68,deep:.42,aggression:.32},
 '略奪型':{limit:4,hp:40,leave:55,guard:.12,deep:.35,aggression:.75},
 '熟練型':{limit:4,hp:45,leave:65,guard:.24,deep:.72,aggression:0},
 '協力型':{limit:3,hp:50,leave:75,guard:.12,deep:.25,aggression:0},
 'ギャンブラー':{limit:6,hp:20,leave:20,guard:.32,deep:.78,aggression:0}
});
function npcStart(seed,world,advanced=false){
 const g={seed:seedOf((seed>>>0)^0x74a7c159)},roles=(advanced?NPC_ADVANCED_ROLES:NPC_ROLES).slice();
 const actors=Array.from({length:(advanced?3:2)+Math.floor(rng(g)*2)},(_,i)=>{
  const role=roles.splice(Math.floor(rng(g)*roles.length),1)[0],d=role==='戦闘型'?1:0;
  return {id:i+1,role,depth:d,room:Math.floor(rng(g)*world.layers[d].length),hp:100,status:'active',loot:[],offer:role==='慎重型'?'exit':'key',interacted:false};
 });return {v:advanced?2:1,seed:g.seed,tick:0,ally:null,actors};
}
function npcHere(s){return (s.npcs?.actors||[]).filter(n=>n.status==='active'&&n.depth===depth(s)&&n.room===s.world.positions[depth(s)])}
function npcBodies(s){return s.npcs?.v===2?(s.npcs.actors||[]).filter(n=>n.status==='dead'&&n.loot.length>0&&n.depth===depth(s)&&n.room===s.world.positions[depth(s)]):[]}
// An advanced NPC that must withdraw on the very tick of payment cannot provide even one combat benefit.
function allyWithdrawsImmediately(s,n,cost){
 if(s.npcs.v!==2)return false;
 const endTick=Math.min(15,Math.floor((300-s.remaining+cost)/20)),policy=NPC_POLICY[n.role];
 return endTick>=2&&endTick>s.npcs.tick&&(n.hp<=policy.hp||n.loot.length+1>=policy.limit||300-endTick*20<=policy.leave);
}
function npcPreview(s,action){
 const parts=action.split(':');if(parts.length!==3||parts[0]!=='npc')return null;
 const n=s.npcs?.actors.find(x=>String(x.id)===parts[1]),kind=parts[2];if(!n||!['trade','ally','attack','recover'].includes(kind))return null;
 if(kind==='recover'){if(s.npcs.v!==2)return null;const room=npcBodies(s).includes(n),space=s.cargoBalance===1?canAcquire(s):s.loot.length+n.loot.length<=80&&s.nextTid+n.loot.length<=100,reason=!room?'回収できる財宝がありません':s.enemy?'敵に遭遇中':s.remaining<10?'時間不足':!space?'積載限界または回収上限':'';return {action,allowed:!reason,cost:10,p:100,odds:[0,100,0,0,0],modifiers:{},npc:n,kind,emergency:false,reason}}
 const cost=kind==='attack'?20:10;
 const payment=s.loot.filter(x=>!x.unappraised&&!s.safe.includes(x.tid)).sort((a,b)=>a.value-b.value||a.tid-b.tid)[0];
 const reason=!npcHere(s).includes(n)||n.interacted?'この探索者とは交渉済み、または不在':s.enemy?'敵に遭遇中':s.remaining<cost?'時間不足':kind==='trade'&&s.events.flags.includes(n.offer)?'この情報・鍵は取得済み':kind==='ally'&&s.npcs.ally?'別の探索者と協力中':kind!=='attack'&&!payment?'未保護・内容判明済みの交換財宝が必要':kind==='ally'&&allyWithdrawsImmediately(s,n,cost)?'この行動中に撤退するため協力不可':'';
 const allowed=!reason;
 const mods=kind==='attack'?{装備:s.gear.fight,敵体力:Math.floor((100-n.hp)*.25),疲労:-Math.floor(s.fatigue*.2),負傷:-Math.floor((100-s.hp)*.1),性格:n.role==='戦闘型'?-12:0}:kind==='ally'?{性格:n.role==='略奪型'?-20:n.role==='協力型'?12:0,警戒:-Math.floor(s.alert*.1)}:{};
 const p=kind==='trade'?100:clamp((kind==='ally'?82:60)+Object.values(mods).reduce((a,b)=>a+b,0),5,98);
 return {action,allowed,cost,p,odds:p===100?[0,100,0,0,0]:distribution(p),modifiers:mods,npc:n,kind,payment:payment?.tid,paymentName:payment?.name,paymentValue:payment?.value,emergency:false,reason};
}
function npcOptions(s){if(s.status!=='playing')return [];return [...npcHere(s).filter(n=>!n.interacted).map(n=>({id:n.id,role:n.role,hp:n.hp,count:n.loot.length,offer:n.offer,choices:['trade','ally','attack'].map(a=>preview(s,'npc:'+n.id+':'+a))})),...npcBodies(s).map(n=>({id:n.id,role:n.role,hp:0,count:n.loot.length,dead:true,choices:[preview(s,'npc:'+n.id+':recover')]}))]}
function npcReward(s,n,catalog){
 const temp={seed:s.npcs.seed,world:{depth:n.depth},loot:[],nextTid:1};
 const row=reward(temp,catalog);s.npcs.seed=temp.seed;
 if(row){delete row.tid;n.loot.push(row)}return row;
}
function npcAdvance(s,catalog){
 const sim=s.npcs;if(!sim||s.status!=='playing')return;
 if(sim.v===2){npcAdvanceAdvanced(s,catalog);return}
 const ticks=Math.min(15,Math.floor((300-s.remaining)/20));
 while(sim.tick<ticks){
  sim.tick++;
  // First twenty seconds are approach time.
  if(sim.tick===1)continue;
  for(const n of sim.actors){
   if(n.status!=='active')continue;
   const loc=s.world.layers[n.depth][n.room],visible=n.depth===depth(s)&&n.room===s.world.positions[depth(s)];
   const limit=n.role==='慎重型'?2:n.role==='財宝型'?4:3;
   if(n.hp<=25||n.loot.length>=limit||s.remaining<=40){n.status='escaped';if(sim.ally===n.id)sim.ally=null;if(visible)log(s,'探索者'+n.id+'が財宝を持って撤退した');continue}
   const roll=rng(sim);
   if(roll<(n.role==='戦闘型'?.45:.14)&&loc.guardLoot>0){
    loc.guardLoot=0;loc.npcCleared=true;
    n.hp=Math.max(0,n.hp-(10+Math.floor(rng(sim)*26)));if(n.hp>0)npcReward(s,n,catalog);
    s.alert=clamp(s.alert+5,0,100);
    if(visible||s.alert>=45)log(s,'別の探索者の戦闘音が響いた。警戒＋5');
    if(n.hp===0){n.status='dead';if(sim.ally===n.id)sim.ally=null;}
   }else if(roll<.70&&loc.stock>0){
    const found=npcReward(s,n,catalog);
    if(found){loc.stock--;loc.npcTaken=(loc.npcTaken||0)+1;if(visible)log(s,'探索者'+n.id+'がこの部屋の財宝を回収した')}
   }else{
    if(n.depth<3&&n.role!=='慎重型'&&rng(sim)<.55){n.depth++;n.room=Math.floor(rng(sim)*s.world.layers[n.depth].length)}
    else n.room=(n.room+1)%s.world.layers[n.depth].length;
    if(n.depth===depth(s)&&n.room===s.world.positions[depth(s)])log(s,'近くに別の探索者が現れた');
   }
  }
 }
}
// Time-driven social simulation. Version 1 keeps its exact original behavior.
function npcAdvanceAdvanced(s,catalog){
 const sim=s.npcs,ticks=Math.min(15,Math.floor((300-s.remaining)/20));
 const same=(a,b)=>a.depth===b.depth&&a.room===b.room;
 const visible=n=>n.depth===depth(s)&&n.room===s.world.positions[depth(s)];
 const release=n=>{if(sim.ally===n.id)sim.ally=null};
 const retire=(n,status)=>{n.status=status;release(n);if(visible(n))log(s,'探索者'+n.id+(status==='dead'?'が倒れた':'が財宝を持って撤退した'))};
 const noisy=(n,amount,message)=>{if(n.depth===depth(s)){s.alert=clamp(s.alert+amount,0,100);log(s,message+'。警戒＋'+amount)}};
 const transfer=(from,to)=>{const count=Math.min(from.loot.length,Math.max(0,20-to.loot.length));to.loot.push(...from.loot.splice(0,count))};
 const power=n=>(n.role==='戦闘型'?15:n.role==='略奪型'?8:n.role==='熟練型'?7:0)+n.hp*.12;
 const ally=sim.actors.find(n=>n.id===sim.ally&&n.status==='active');
 if(ally){ally.depth=depth(s);ally.room=s.world.positions[depth(s)]}
 while(sim.tick<ticks){
  sim.tick++;if(sim.tick===1)continue;
  const time=300-sim.tick*20,acted=new Set();
  for(const n of sim.actors){
   if(n.status!=='active')continue;
   const p=NPC_POLICY[n.role];
   if(n.hp<=p.hp||n.loot.length>=p.limit||time<=p.leave)retire(n,'escaped');
  }
  for(const n of sim.actors){
   if(n.status!=='active'||acted.has(n.id))continue;
   const p=NPC_POLICY[n.role],loc=s.world.layers[n.depth][n.room],joined=sim.ally===n.id;
   const targets=sim.actors.filter(x=>x.id!==n.id&&x.status==='active'&&!acted.has(x.id)&&same(n,x)&&(n.role==='戦闘型'||x.loot.length>0));
   // Each actor can participate in at most one encounter per tick.
   if(!joined&&targets.length&&p.aggression>0&&rng(sim)<p.aggression){
    const target=targets.sort((a,b)=>b.loot.length-a.loot.length||a.hp-b.hp||a.id-b.id)[0];
    acted.add(n.id);acted.add(target.id);
    const hit=clamp(Math.round(12+rng(sim)*25+power(n)-power(target)),8,55);
    const counter=clamp(Math.round(10+rng(sim)*21+power(target)-power(n)),6,45);
    target.hp=Math.max(0,target.hp-hit);n.hp=Math.max(0,n.hp-counter);
    noisy(n,7,'探索者同士の戦闘音が響いた');
    if(visible(n))log(s,'探索者'+n.id+'と探索者'+target.id+'が争った');
    if(!target.hp){retire(target,'dead');if(n.hp>0)transfer(target,n)}
    if(!n.hp){retire(n,'dead');if(target.hp>0)transfer(n,target)}
    continue;
   }
   acted.add(n.id);
   const corpse=sim.actors.find(x=>x.status==='dead'&&x.loot.length&&same(n,x));
   if(corpse&&!joined&&n.loot.length<20&&rng(sim)<.5){transfer(corpse,n);if(visible(n))log(s,'探索者'+n.id+'が倒れた探索者の財宝を回収した');continue}
   const roll=rng(sim);
   if(roll<p.guard&&loc.guardLoot>0){
    loc.guardLoot=0;loc.npcCleared=true;
    n.hp=Math.max(0,n.hp-(8+Math.floor(rng(sim)*28)));if(n.hp>0&&n.loot.length<20)npcReward(s,n,catalog);
    noisy(n,5,'別の探索者の戦闘音が響いた');if(!n.hp)retire(n,'dead');
   }else if(!joined&&roll<.72&&loc.stock>0&&n.loot.length<20){
    if(npcReward(s,n,catalog)){loc.stock--;loc.npcTaken=(loc.npcTaken||0)+1;if(visible(n))log(s,'探索者'+n.id+'がこの部屋の財宝を回収した')}
   }else if(!joined){
    let d=n.depth;
    if(d<3&&rng(sim)<p.deep)d++;
    const layer=s.world.layers[d],choices=layer.map((r,j)=>({j,score:r.stock*3-r.danger*(n.role==='慎重型'?5:1)+rng(sim)*3+(n.role==='戦闘型'?r.guardLoot*4:0)})).filter(x=>d!==n.depth||x.j!==n.room);
    if(n.role==='略奪型'){
     const prey=sim.actors.filter(x=>x.id!==n.id&&x.status==='active'&&x.depth===d&&x.loot.length&&!same(n,x)).sort((a,b)=>b.loot.length-a.loot.length||a.id-b.id)[0];
     if(prey)for(const x of choices)if(x.j===prey.room)x.score+=20;
    }
    const next=choices.sort((a,b)=>b.score-a.score||a.j-b.j)[0];
    if(next){n.depth=d;n.room=next.j;if(visible(n))log(s,'近くに別の探索者が現れた')}
   }
  }
  for(const n of sim.actors){if(n.status==='active'&&(n.hp<=NPC_POLICY[n.role].hp||n.loot.length>=NPC_POLICY[n.role].limit))retire(n,'escaped')}
 }
}
function start(seed,gear={},carry=[],dynamicEnvironment=false,roomSearch=false,specialEvents=false,advancedNPC=false,appraisal=false,balance=false){
 const world=generateWorld(seedOf(seed)),extraTools=[];
 for(const id of Array.isArray(gear.extraTools)?gear.extraTools:[]){if(extraTools.length<2&&Object.hasOwn(FIELD_TOOLS,id)&&![gear.fieldTool,...extraTools].some(x=>FIELD_TOOLS[x]?.action===FIELD_TOOLS[id].action))extraTools.push(id)}
 return {v:1,seed:seedOf(seed),initialSeed:seedOf(seed),status:'playing',hp:100,remaining:300,alert:0,fatigue:0,
  world,...(balance?{balance:1}:{}),...([2,3,4,5,6].includes(balance)?{routeBalance:1}:{}),...([3,4,5,6].includes(balance)?{gearBalance:1}:{}),...([4,5,6].includes(balance)?{cargoBalance:1}:{}),...([5,6].includes(balance)?{cargoDecision:1}:{}),...(balance===6?{report:{v:1,maxDepth:0,damage:0,actions:{search:0,stealth:0,fight:0,move:0,retreat:0,other:0},failedRetreats:0,discarded:[],traded:0}}:{}),...(appraisal?{appraisal:1}:{}),...(specialEvents?{specialEvents:1}:{}),...(roomSearch?{roomSearch:1}:{}),...(dynamicEnvironment?{environment:environmentStart(seedOf(seed))}:{}),npcs:npcStart(seedOf(seed),world,advancedNPC),tactics:{observed:0,...(Object.hasOwn(FIELD_TOOLS,gear.fieldTool)?{toolUsed:false,routeBonus:0}:{}),...(extraTools.length?{extraUsed:[],routeBonus:0}:{})},events:eventStart(seedOf(seed),carry),turns:0,enemy:null,loot:[],safe:[],nextTid:1,emergencyAttempts:0,log:[{turn:0,text:'放棄された豪邸に到着。財宝を回収し、生きて帰ろう。'}],
  gear:{...(extraTools.length?{extraTools}:{}),...(Object.hasOwn(FIELD_TOOLS,gear.fieldTool)?{fieldTool:gear.fieldTool}:{}),search:int(gear.search,-30,30,0),stealth:int(gear.stealth,-30,30,0),fight:int(gear.fight,-30,30,0),retreat:int(gear.retreat,-30,30,0),capacity:int(gear.capacity,6,30,12),defense:int(gear.defense,0,20,0),scan:int(gear.scan,0,30,0),armorBonus:int(gear.armorBonus,0,15,0),noise:int(gear.noise,0,12,0),carriedKg:Number.isFinite(gear.carriedKg)?Math.round(clamp(gear.carriedKg,0,100)*10)/10:0}};
}
function distribution(p){
 const great=Math.floor(p*.13),success=Math.floor(p*.64),partial=p-great-success,fail=Math.floor((100-p)*.78);
 return [great,success,partial,fail,100-p-fail];
}
// Search at least one room on this floor (even a failed attempt), or read a usable map.
// Direct descent remains possible; it costs additional alert and fatigue rather than a gate.
function descentRisk(s){
 const d=depth(s),prepared=mapReady(s)||!!s.world?.layers[d]?.some(r=>r.searches>0);
 return {prepared,alert:4+(s.routeBalance===1&&!prepared?[6,9,12,12][d]:0),fatigue:6+(s.routeBalance===1&&!prepared?[2,3,4,4][d]:0)};
}
function armorPenalty(s){return s.gearBalance===1?Math.max(0,s.gear.defense-8):0}
function damage(s,n){return Math.max(1,s.gearBalance===1?Math.ceil(n*(100-s.gear.defense*2.5)/100):n-s.gear.defense)}
const GEAR_TACTICS=Object.freeze({
 'gear:breach':Object.freeze({base:'fight',cost:25,bonus:12,title:'装甲の弱点を狙う',hint:'対装甲武器限定／成功率＋12pt（上限98%）・警戒＋10'}),
 'gear:quiet':Object.freeze({base:'stealth',cost:18,bonus:15,title:'慎重に気配を消す',hint:'隠密性能10以上・軽装限定／成功率＋15pt（上限98%）・成功時さらに警戒−6'})
});
function gearOptions(s){return Object.keys(GEAR_TACTICS).map(a=>preview(s,a)).filter(p=>p?.allowed)}
function preview(s,action){
 const p=previewRaw(s,action);
 return p&&reviewCargo(s)?{...p,allowed:false,reason:'先にバッグの重量を確認'}:p;
}
function previewRaw(s,action){
 if(!s||s.status!=='playing'||typeof action!=='string')return null;
 if(action.startsWith('gear:')){
  const t=GEAR_TACTICS[action];if(s.gearBalance!==1||!Object.hasOwn(GEAR_TACTICS,action))return null;
  const base=preview(s,t.base),eligible=action==='gear:breach'?s.enemy?.kind==='重装型'&&s.gear.armorBonus>=10:!!s.enemy&&s.gear.stealth>=10&&s.gear.defense<=8;
  const modifiers={...base.modifiers,装備戦術:t.bonus},p=clamp(CFG.base[t.base]+Object.values(modifiers).reduce((a,b)=>a+b,0),5,98);
  return {...base,action,allowed:base.allowed&&eligible&&s.remaining>=t.cost,cost:t.cost,p,odds:distribution(p),modifiers,gearTactic:t};
 }
 if(action.startsWith('search:')){
  const id=action.slice(7),m=Object.hasOwn(SEARCH_MODES,id)?SEARCH_MODES[id]:null;if(!m||!s.roomSearch)return null;
  const normal=preview(s,'search'),modifiers={...normal.modifiers,探索方法:m.delta};
  const p=clamp(CFG.base.search+Object.values(modifiers).reduce((a,b)=>a+b,0),5,98);
  return {...normal,action,allowed:!s.enemy&&s.remaining>=m.cost&&canAcquire(s)&&!!site(s)&&site(s).stock>0,cost:m.cost,p,odds:distribution(p),modifiers,searchMode:m};
 }
 if(action.startsWith('map:')){
  const m=/^map:([0-3]):([0-2])$/.exec(action);if(!m||!mapReady(s))return null;
  const targetDepth=Number(m[1]),targetRoom=Number(m[2]),d=depth(s),r=s.world.layers[targetDepth]?.[targetRoom];
  const tier=mapTier(s),costs=[[10,15,10],[10,15,10],[7,10,8],[6,9,7],[5,8,6]][tier];
  const cost=costs[targetDepth>d?1:targetDepth<d?2:0]+cargoState(s).moveTime;
  const allowed=!!r&&!s.enemy&&s.remaining>=cost&&Math.abs(targetDepth-d)<=1&&(targetDepth!==d||targetRoom!==s.world.positions[d]);
  return {action,allowed,cost,p:100,odds:[0,100,0,0,0],modifiers:{},emergency:false,mapTarget:{depth:targetDepth,room:targetRoom}};
 }
 if(action.startsWith('tool:')){
  const id=toolIds(s.gear).find(x=>action==='tool:'+FIELD_TOOLS[x].action),t=FIELD_TOOLS[id];if(!t||!s.tactics)return null;
  const cost=t.action==='light-search'?20:10;
  const allowed=!s.enemy&&s.remaining>=cost&&!toolUsed(s,id)&&(t.action==='light-search'?canAcquire(s)&&!!site(s)&&site(s).stock>0:t.action==='map-route'?!!s.events&&!!s.world:!!s.world);
  const p=t.action==='light-search'?clamp(90+s.gear.search-Math.floor(s.fatigue*.1)-Math.floor(s.alert*.1),5,98):100;
  return {action,allowed,cost,p,odds:p===100?[0,100,0,0,0]:distribution(p),modifiers:{},emergency:false,tool:t,toolId:id};
 }
 if(action.startsWith('event:'))return eventPreview(s,action);
 if(action.startsWith('npc:'))return npcPreview(s,action);
 if(!['search','stealth','fight','retreat','move','deeper','back','observe','rest','escape-exit','escape-secret'].includes(action))return null;
 const d=depth(s),loc=site(s),profile=DEPTH[d];
 if(['move','deeper','back'].includes(action)){
  const cost=(action==='deeper'?(s.balance===1?[15,18,22,22][d]:15):10)+cargoState(s).moveTime;
  const allowed=!!s.world&&!s.enemy&&s.remaining>=cost&&(action==='move'?s.world.layers[d].length>1:action==='deeper'?d<3:d>0);
  return {action,allowed,cost,p:100,odds:[0,100,0,0,0],modifiers:{},emergency:s.remaining===0,...(s.routeBalance===1&&action==='deeper'?{descent:descentRisk(s)}:{})};
 }
 if(action==='observe'||action==='rest'){
  const cost=action==='observe'?10:25;
  const allowed=!!s.tactics&&s.remaining>=cost&&(action==='observe'?!!s.enemy&&!s.tactics.observed:!s.enemy&&s.alert<50&&(s.fatigue>0||s.hp<100));
  const modifiers=action==='observe'?{索敵:s.gear.scan||0,警戒:-Math.floor(s.alert*.12),疲労:-Math.floor(s.fatigue*.1),深度:-profile.penalty}:{};
  const p=action==='rest'?100:clamp(82+Object.values(modifiers).reduce((a,b)=>a+b,0),5,98);
  return {action,allowed,cost,p,odds:p===100?[0,100,0,0,0]:distribution(p),modifiers,emergency:s.remaining===0};
 }
 const route=action==='escape-exit'||action==='escape-secret';
 if(route){
  const flag=action==='escape-exit'?'exit':'secret',cost=(flag==='exit'?15:10)+(s.routeBalance===1?d*(flag==='exit'?5:2):0)+cargoState(s).returnTime;
  const allowed=!!s.events&&s.events.flags.includes(flag)&&!s.enemy&&s.remaining>=cost&&(flag==='secret'||s.alert<75||s.events.flags.includes('panelOff'));
  const modifiers={装備:s.gear.retreat,疲労:-Math.floor(s.fatigue*.12),重量:-Math.floor(Math.max(0,weight(s)/s.gear.capacity-.7)*10),警戒:-Math.floor(s.alert*.08)};
  if(cargoState(s).returnPenalty)modifiers.積載超過=-cargoState(s).returnPenalty;
  if(s.routeBalance===1&&d>0)modifiers.帰路難度=-d*(flag==='exit'?3:2);
  if(environmentMod(s,action))modifiers.環境=environmentMod(s,action);
 const p=clamp((flag==='secret'?96:90)+Object.values(modifiers).reduce((a,b)=>a+b,0),5,98);
  return {action,allowed,cost,p,odds:distribution(p),modifiers,emergency:false};
 }
 const load=weight(s),over=Math.max(0,load-s.gear.capacity),heavy=Math.max(0,load/s.gear.capacity-.7);
 const emergency=s.remaining===0,enemy=s.enemy,allowed=action==='retreat'||!emergency&&(action==='stealth'||action==='search'&&!enemy&&canAcquire(s)&&(!loc||loc.stock>0)||action==='fight'&&!!enemy);
 const cost=action==='retreat'?(emergency?5:Math.min(60,20+d*12+Math.ceil(over*3+heavy*15+s.alert*.15+(enemy?10:0)))+cargoState(s).returnTime):CFG.costs[action];
 const modifiers={装備:s.gear[action],負傷:-Math.floor((100-s.hp)*.10),疲労:-Math.floor(s.fatigue*(action==='fight'?.22:.17)),
  警戒:-Math.floor(s.alert*(action==='search'?.18:action==='fight'?.08:.23)),
  重量:-Math.floor(heavy*(action==='stealth'?19:action==='retreat'?12:5)),敵:enemy?(action==='fight'?-enemy.penalty:action==='retreat'?-10:-5):0,
  共闘:action==='fight'&&s.npcs?.ally?12:0,
  弱点:action==='fight'?(s.tactics?.observed||0):0,対重装:action==='fight'&&enemy?.kind==='重装型'?(s.gear.armorBonus||0):0,
  深度:-profile.penalty,地点:action==='search'&&loc?-loc.danger*4:0,
  時間:action==='retreat'&&(emergency||cost>s.remaining)?-12:0};
 if(action==='stealth'&&cargoState(s).stealthPenalty)modifiers.積載超過=-cargoState(s).stealthPenalty;
 if(action==='retreat'&&cargoState(s).returnPenalty&&!emergency)modifiers.積載超過=-cargoState(s).returnPenalty;
 if(action==='stealth'&&armorPenalty(s))modifiers.重装=-armorPenalty(s);
 if(s.balance===1){if(action==='retreat')modifiers.帰路難度=-[0,0,2,6][d];if(action==='fight')modifiers.戦闘調整=16;}
 if(environmentMod(s,action))modifiers.環境=environmentMod(s,action);
 if(action==='retreat'&&s.tactics?.routeBonus)modifiers.方位確認=s.tactics.routeBonus;
 const p=clamp(CFG.base[action]+Object.values(modifiers).reduce((a,b)=>a+b,0),5,98);
 return {action,allowed:allowed&&(action==='retreat'||s.remaining>=cost),cost,p,odds:distribution(p),modifiers,emergency,...(s.balance===1&&action==='retreat'?{abandonOnSuccess:emergency||cost>s.remaining}:{})};
}
function chooseBand(s,table){let v=rng(s)*1000;const w=EVENT_TABLES[table]||DEPTH[depth(s)].weights;for(let i=0;i<w.length;i++){v-=w[i];if(v<0)return i}return 0}
function reward(s,catalog,bonus=0,table,profile=null){
 if(!canAcquire(s))return null;
 const band=clamp(chooseBand(s,table)+bonus,0,5);
 const pool=catalog.filter(x=>legacyBand[x.rarity]===band);
 if(!pool.length)return null;
 const itemWeight=x=>roomItemWeight(profile,x,s.routeBalance===1&&profile?depth(s):null);
 let roll=rng(s)*pool.reduce((n,x)=>n+itemWeight(x),0),it=pool[pool.length-1];
 for(const x of pool){roll-=itemWeight(x);if(roll<0){it=x;break}}
 const ordinary=rng(s)<.7?1:2,tid=s.nextTid++,hidden=s.appraisal===1?appraisalRoll(s.initialSeed,tid):null,q=hidden===null?ordinary:hidden;
 const row={tid,id:it.id,q,name:it.name,rarity:it.rarity,band:CFG.bands[band],kg:Math.max(.1,Number(it.kg)||1),value:Math.max(0,Math.round(Number(it.base||0)*QUALITY_FACTORS[q])),...(hidden!==null?{unappraised:true}:{})};
 s.loot.push(row);return row;
}
function encounter(s){if(s.enemy)return;if(s.tactics)s.tactics.observed=0;const r=rng(s),d=depth(s);s.enemy=r<.6-d*.12?{kind:'巡回型',penalty:0}:r<.9-d*.07?{kind:'追跡型',penalty:10}:{kind:'重装型',penalty:18}}
function log(s,text){s.log.push({turn:s.turns,text});if(s.log.length>40)s.log.shift()}
function recordAction(s,action,outcome,p,cost){s.last={action,outcome,p,cost};if(s.cargoDecision===1)s.last.playerText=s.log[s.log.length-1].text;
 if(s.report){const k=action==='search'||action.startsWith('search:')||action==='tool:light-search'?'search':action==='stealth'||action==='gear:quiet'?'stealth':action==='fight'||action==='gear:breach'||action.endsWith(':attack')?'fight':['move','deeper','back'].includes(action)||action.startsWith('map:')?'move':['retreat','escape-exit','escape-secret'].includes(action)?'retreat':'other';s.report.actions[k]++;s.report.maxDepth=Math.max(s.report.maxDepth,depth(s));if(k==='retreat'&&outcome>=3)s.report.failedRetreats++;}
}
function actionFeedback(s){const rows=s.log.filter(x=>x.turn===s.turns);const player=s.last?.playerText||rows[0]?.text||'';const i=rows.findIndex(x=>x.text===player);return {player,context:rows.slice(i<0?0:i+1).map(x=>x.text)}}
function hurt(s,n){const before=s.hp;s.hp=Math.max(0,s.hp-damage(s,n));if(s.report)s.report.damage+=before-s.hp}
function finish(s,status){
 s.status=status;s.enemy=null;if(s.tactics)s.tactics.observed=0;
 s.recovered=s.loot.filter(x=>status==='escaped'||s.safe.includes(x.tid));
 s.forfeited=s.loot.filter(x=>!s.recovered.some(y=>y.tid===x.tid));
}
function step(source,action,catalog=[]){
 const p=preview(source,action);if(!p?.allowed)return null;
 const s=JSON.parse(JSON.stringify(source));
 if(p.mapTarget){
  const old=depth(s),t=p.mapTarget;s.turns++;s.remaining-=p.cost;s.fatigue=clamp(s.fatigue+(t.depth>old?6:3)+cargoState(s).moveFatigue,0,100);s.world.depth=t.depth;s.world.positions[t.depth]=t.room;if(t.depth>old)s.alert=clamp(s.alert+(mapTier(s)>=2?2:4),0,100);
  log(s,'地図の近道：'+DEPTH[t.depth].name+'・'+site(s).name+'へ移動'+(s.remaining===0?'／時間切れ・緊急撤退へ':''));recordAction(s,action,1,100,p.cost);npcAdvance(s,catalog);environmentAdvance(source,s);return s;
 }
 if(['move','deeper','back'].includes(action)){
  const old=depth(s);s.turns++;s.remaining-=p.cost;s.fatigue=clamp(s.fatigue+(action==='deeper'?(p.descent?.fatigue??6):3)+cargoState(s).moveFatigue,0,100);
  if(action==='move')s.world.positions[old]=(s.world.positions[old]+1)%s.world.layers[old].length;
  else s.world.depth+=action==='deeper'?1:-1;
  if(action==='deeper')s.alert=clamp(s.alert+(p.descent?.alert??4),0,100);
  log(s,DEPTH[depth(s)].name+'・'+site(s).name+'へ移動'+(p.descent&&!p.descent.prepared?'／未調査の経路で警戒・疲労が増加':'')+(s.remaining===0?'／時間切れ・緊急撤退へ':''));recordAction(s,action,1,100,p.cost);npcAdvance(s,catalog);environmentAdvance(source,s);return s;
 }
 const roll=rng(s)*100;let cursor=0,outcome=4;
 for(let i=0;i<p.odds.length;i++){cursor+=p.odds[i];if(roll<cursor){outcome=i;break}}
 s.turns++;const oldTime=s.remaining;s.remaining=Math.max(0,s.remaining-p.cost);
 const label=CFG.names[outcome];let msg='';
 if(p.tool){
  if(s.gear.fieldTool===p.toolId)s.tactics.toolUsed=true;else s.tactics.extraUsed.push(p.toolId);s.fatigue+=3;
  if(p.tool.action==='map-route'){if(!s.events.flags.includes('exit'))s.events.flags.push('exit');msg=p.tool.tier?'地図を解読。'+p.tool.text:'施設案内図から非常出口の位置を特定した'}
  else if(p.tool.action==='compass-route'){s.tactics.routeBonus=12;msg='帰路を確認した。次の通常撤退＋12ポイント'}
  else{const loc=site(s);loc.searches++;s.alert+=outcome<=1?5:12;if(outcome<=2){const a=reward(s,catalog,0,undefined,s.roomSearch?roomProfile(s):null);if(a)loc.stock--;msg=a?'明かりで財宝を発見：'+treasureName(a):'財宝なし'}else{msg='照らしたが財宝は見つからなかった';if(outcome===4)encounter(s)}}
 }else if(p.npc){
  const n=s.npcs.actors.find(x=>x.id===p.npc.id);n.interacted=true;
  if(p.kind==='recover'){
   const count=takeNpcLoot(s,n);msg=s.cargoBalance===1?'倒れた探索者の財宝を'+count+'点回収'+(n.loot.length?'／残り'+n.loot.length+'点は現場に残った':''):'倒れた探索者の残した財宝を回収した';
  }else if(p.kind==='trade'||p.kind==='ally'){
   if(outcome<=2){
    const i=s.loot.findIndex(x=>x.tid===p.payment),paid=s.loot.splice(i,1)[0];if(s.report)s.report.traded++;delete paid.tid;n.loot.push(paid);
    if(p.kind==='trade'){if(!s.events.flags.includes(n.offer))s.events.flags.push(n.offer);msg='探索者と財宝を交換し'+(n.offer==='key'?'金庫の鍵':'非常出口情報')+'を得た'}
    else{s.npcs.ally=n.id;msg='財宝を分けて協力を約束：次の戦闘＋12ポイント'}
   }else{s.alert+=8;msg='協力を断られた。財宝は手元に残った'}
  }else{
   s.alert+=20;s.fatigue+=12;
   if(outcome<=2){
    if(outcome>0)hurt(s,outcome===1?8:20);
    if(s.hp>0){n.hp=0;n.status='dead';const count=takeNpcLoot(s,n);if(!s.events.flags.includes(n.offer))s.events.flags.push(n.offer);msg=s.cargoBalance===1?'探索者を倒し財宝'+count+'点と情報を回収'+(n.loot.length?'／残り'+n.loot.length+'点は現場に残った':''):'探索者を倒し所持財宝と情報を回収'}
    else msg='探索者との戦闘で死亡'
   }else{hurt(s,outcome===3?25:40);n.hp=Math.max(1,n.hp-15);msg='探索者との戦闘に失敗・負傷'}
  }
  s.fatigue+=3;
 }else if(p.event){
  const c=p.choice,effect=outcome<=1?c.win:outcome===2?(c.partial||c.win):c.fail;
  s.events.done.push(p.event.id);
  if(effect){
   for(const flag of effect.flags||[])if(!s.events.flags.includes(flag))s.events.flags.push(flag);
   for(const flag of effect.consume||[])s.events.flags=s.events.flags.filter(x=>x!==flag);
   s.alert+=effect.alert||0;if(effect.hp<0)hurt(s,-effect.hp);
   if(effect.heal>0)s.hp=Math.min(100,s.hp+effect.heal);s.fatigue=Math.max(0,s.fatigue+(effect.fatigue||0));
   const found=[];
   if(s.hp>0)for(let i=0;i<(effect.reward||0);i++){const item=reward(s,catalog,0,effect.table);if(item)found.push(treasureName(item))}
   if(effect.enemy&&s.hp>0)encounter(s);
   msg=effect.msg+(found.length?'：'+found.join('・'):'')+(s.cargoBalance===1&&found.length<(effect.reward||0)&&!canAcquire(s)?'／積載限界で残りを回収できなかった':'');
  }else msg='何も得られなかった';
  s.fatigue+=3;
 }else if(action==='observe'){
  s.fatigue+=2;
  if(outcome<=2){s.tactics.observed=outcome===0?20:outcome===1?15:10;msg='弱点を確認：次の戦闘成功率+'+s.tactics.observed+'ポイント'}
  else{s.alert+=outcome===4?14:6;if(outcome===4)hurt(s,8);msg='観察に失敗'}
 }else if(action==='rest'){
  const recoveredFatigue=Math.min(28,s.fatigue),recoveredHp=Math.min(5,100-s.hp);s.fatigue-=recoveredFatigue;s.hp+=recoveredHp;s.alert+=3;msg='休息：疲労-'+recoveredFatigue+'、体力+'+recoveredHp+'、警戒+3'
 }else if(action==='search'||p.searchMode){
  const m=p.searchMode,profile=s.roomSearch?roomProfile(s):null;
  s.fatigue+=(m?.fatigue??5)+Math.ceil(Math.max(0,weight(s)-s.gear.capacity));
  const loc=site(s);if(loc)loc.searches++;
  if(outcome<=2){
   const a=reward(s,catalog,0,undefined,profile);if(loc&&a)loc.stock--;
   const double=action==='search:thorough'?outcome<=1:action==='search:quick'?false:outcome===0;
   const b=double&&(!loc||loc.stock>0)?reward(s,catalog,0,undefined,profile):null;if(loc&&b)loc.stock--;
   msg=[a,b].filter(Boolean).map(x=>treasureName(x)).join('・')||'財宝なし';if(s.cargoBalance===1&&double&&!b&&!canAcquire(s)&&(!loc||loc.stock>0))msg+='／残りは積載限界で未回収';s.alert+=outcome===2?(m?.partialAlert??12):(m?.successAlert??3);
  }else {s.alert+=outcome===4?20:10;if(outcome===4){hurt(s,13);msg='罠で負傷'}else{encounter(s);msg='敵に遭遇'}}
  if(!s.enemy&&s.hp>0&&rng(s)<encounterRisk(s)*(m?.risk??1))encounter(s);
  if(m)msg=m.name+'：'+msg;
 }else if(action==='stealth'||p.gearTactic?.base==='stealth'){
  s.fatigue+=4+cargoState(s).moveFatigue;
  if(outcome<=2){s.alert-=(outcome===0?24:outcome===1?16:8)+(p.gearTactic?6:0);s.enemy=null;if(s.tactics)s.tactics.observed=0;msg='警戒を低下、敵を回避'}
  else{s.alert+=outcome===4?20:12;encounter(s);if(outcome===4)hurt(s,12);msg='発見された'}
 }else if(action==='fight'||p.gearTactic?.base==='fight'){
  if(p.gearTactic)s.alert+=10;
  s.fatigue+=s.balance===1?8:12;s.alert+=(s.balance===1?(outcome===0?5:10):(outcome===0?12:20))+(s.gear.noise||0);if(s.npcs)s.npcs.ally=null;if(s.tactics)s.tactics.observed=0;
  if(outcome<=2){if(outcome>0)hurt(s,s.balance===1?(outcome===1?3:12):(outcome===1?8:24));if(s.hp>0){s.enemy=null;const loc=site(s),a=!loc||loc.guardLoot>0?reward(s,catalog,0,s.balance===1?'guard'+depth(s):undefined):null;if(loc&&a)loc.guardLoot--;msg='敵を排除'+(a?'・'+treasureName(a):s.cargoBalance===1&&!canAcquire(s)?'／積載限界で戦利品未回収':'')}else msg='相討ちで死亡・戦利品なし'}
  else{hurt(s,s.balance===1?(outcome===3?16:30):(outcome===3?26:45));msg='負傷・敵は残存'}
 }else{
  s.fatigue+=4;
  if(action==='retreat'&&s.tactics?.routeBonus)s.tactics.routeBonus=0;
  if(outcome<=2){if(outcome===2)hurt(s,8);if(s.hp>0){if(p.abandonOnSuccess){s.abandoned=s.loot.filter(x=>!s.safe.includes(x.tid));s.loot=s.loot.filter(x=>s.safe.includes(x.tid));msg='緊急離脱：通常バッグの財宝を放棄'}else msg='脱出に成功';finish(s,'escaped')}else msg='脱出直前に力尽きた'}
  else{s.alert+=12;hurt(s,outcome===3?14:27);encounter(s);msg='撤退失敗・再挑戦可能'}
  if(s.status==='playing'&&s.remaining===0){
   s.emergencyAttempts++;
   if(s.emergencyAttempts>=3&&s.hp>0){const dropped=s.loot.filter(x=>!s.safe.includes(x.tid));s.loot=s.loot.filter(x=>s.safe.includes(x.tid));s.abandoned=dropped;finish(s,'escaped');msg='緊急離脱：通常バッグの財宝を放棄'}
  }
 }
 s.alert=clamp(s.alert,0,100);s.fatigue=clamp(s.fatigue,0,100);
 if(s.hp===0)finish(s,'lost');
 if(oldTime>0&&s.remaining===0&&s.status==='playing')msg+='／時間切れ・緊急撤退へ';
 log(s,label+'：'+msg);recordAction(s,action,outcome,p.p,p.cost);npcAdvance(s,catalog);environmentAdvance(source,s);
 if(s.cargoDecision===1&&s.status==='playing'&&weight(s)>s.gear.capacity){const added=s.loot.filter(x=>x.tid>=source.nextTid).map(x=>x.tid);if(added.length)s.cargoReview=added;}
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
 const s=JSON.parse(JSON.stringify(source));if(s.report)s.report.discarded.push(s.loot.find(x=>x.tid===tid));s.loot=s.loot.filter(x=>x.tid!==tid);s.safe=s.safe.filter(x=>x!==tid);
 if(reviewCargo(s)){s.cargoReview=s.cargoReview.filter(x=>x!==tid);if(!s.cargoReview.length||weight(s)<=s.gear.capacity)delete s.cargoReview;}
 return s;
}
const api=Object.freeze({actionFeedback,estimateTotal,loadoutLimit,reviewCargo,acceptCargo,returnPlan,cargoState,canAcquire,armorPenalty,damage,gearOptions,CFG,DEPTH,ENVIRONMENTS,ENV_TRIGGER,environmentStart,environment,FIELD_TOOLS,toolIds,toolUsed,readMapId,toolOptions,mapTier,mapReady,mapRoutes,encounterRisk,ROOM_PROFILES,roomProfile,roomClue,roomItemWeight,SEARCH_MODES,searchOptions,EVENTS,SPECIAL_EVENTS,specialLocations,specialAt,EVENT_FLAGS,CARRY_FLAGS,carryFrom,jackpotLocation,eventStart,eventOptions,eventOutcomeDetails,NPC_ROLES,NPC_ADVANCED_ROLES,NPC_POLICY,npcStart,npcOptions,legacyBand,generateWorld,depth,site,buildGear,buildReplicaGear,buildRole,start,phase,preview,step,protect,discard,weight,value,QUALITY_FACTORS,QUALITY_NAMES,appraisalRoll,treasureName,estimate,displayValue,distribution});
root.TreasureChoiceCore=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
