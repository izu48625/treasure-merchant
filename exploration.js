(function explorationModule(){
'use strict';
// Independent, single-player extraction prototype. No gacha/arcade draw results are changed.
const WORLD={w:920,h:720}, VIEW={w:360,h:416}, DURATION=240, FACILITY_DURATION=300;
const ORIGINAL_WORLD={w:920,h:720},Mall=window.TreasureMallLayout,MallV3=window.TreasureMallLayoutV3,MallV4=window.TreasureFacilityLayoutV4;
let MallV5=null,MallBasement=null,ResearchV5=null,ResearchDeepV5=null,researchDeepError='',selectedCampaignStage=0,researchLoadError='',indoorModeSelected=!!window.TreasureIndoorLayoutV5,indoorLoadError='',basementLoadError='';
const tiledSource=window.TreasureIndoorLayoutV5;
// Basement uses the same Tiled render/physics source, loaded independently.
// Do not block a surface raid if the optional basement asset fails.
// Interactions follow the authored Tiled object coordinates, not parallel constants.
function basementKeyMarker(){return (run?.campaignStage===1?ResearchV5:MallV5)?.basementKey}
function basementDoorMarker(){return (run?.campaignStage===1?ResearchV5:MallV5)?.basementEntrance}
if(typeof tiledSource?.loadBasement==='function')tiledSource.loadBasement().then(m=>{
 MallBasement=m;if(typeof active!=='undefined'&&active==='explore')render();
}).catch(e=>{basementLoadError=String(e?.message||e);if(typeof active!=='undefined'&&active==='explore')render();});
if(tiledSource)tiledSource.load().then(m=>{
 MallV5=m;if(typeof active!=='undefined'&&active==='explore')render();
}).catch(e=>{
 indoorLoadError=String(e?.message||e);
 if(typeof active!=='undefined'&&active==='explore')render();
});
if(typeof tiledSource?.loadResearch==='function')tiledSource.loadResearch().then(m=>{
 ResearchV5=m;if(typeof active!=='undefined'&&active==='explore')render();
}).catch(e=>{researchLoadError=String(e?.message||e);if(typeof active!=='undefined'&&active==='explore')render()});
if(typeof tiledSource?.loadResearchDeep==='function')tiledSource.loadResearchDeep().then(m=>{
 ResearchDeepV5=m;if(typeof active!=='undefined'&&active==='explore')render();
}).catch(e=>{researchDeepError=String(e?.message||e);if(typeof active!=='undefined'&&active==='explore')render()});
function deepLayout(stage=run?.campaignStage){return stage===1?ResearchDeepV5:MallBasement}
function selectedSurface(){return selectedCampaignStage===1?ResearchV5:MallV5}
function mapFor(v){return v===5?(run?.undergroundEntered?deepLayout():run?.campaignStage===1?ResearchV5:MallV5):v===4?MallV4:v===3?MallV3:v===2?Mall:null}
function checkpointLayout(c){return c.mapVersion===5?(c.undergroundEntered?deepLayout(c.campaignStage):c.campaignStage===1?ResearchV5:MallV5):mapFor(c.mapVersion)}
function checkpointLoading(c){return c?.mapVersion===5&&(c.campaignStage===1?(!ResearchV5||(c.undergroundEntered&&!ResearchDeepV5)):!MallV5||(c.undergroundEntered&&!MallBasement))}
function useWorld(v,override=null){
 const m=override||mapFor(v);
 WORLD.w=m?m.w:ORIGINAL_WORLD.w;WORLD.h=m?m.h:ORIGINAL_WORLD.h;
 WALLS.splice(0,WALLS.length,...(m?m.walls:ORIGINAL_WALLS));
}
function isFixedFacilityExit(){return run?.mapVersion>=4&&run.exitId===mapFor(run.mapVersion)?.fixedExit?.id}
function exitPoint(){
 if(run?.mapVersion>=3&&run.exitId){
  const m=mapFor(run.mapVersion);return m?.exitById(run.exitId)||m?.exit||{x:88,y:100};
 }
 return mapFor(run?.mapVersion)?.exit||{x:88,y:100};
}
const MAP_ITEM_ID='ITM-00901';
const INTERACT_RANGE=78; // R5.15: forgiving touch proximity; also used by HUD.
function hasDetailedMap(){
 if(run?.mapVersion===5)return true; // V5 facility floorplan is always available while raiding.
 return !!(run?.mapVersion>=3&&(
  run.loot?.some(row=>row.id===MAP_ITEM_ID)||
  gearItem('tool')?.it.id===MAP_ITEM_ID
 ));
}
// Existing normal/premium chest artworks only; no asset replacement.
const TYPES=['normal','premium'];
const DEFAULT_AREA='mall';
const MAP_PROFILES={
 mall:{name:'廃商業区',description:'日用品や宝飾品が見つかりやすい',groupWeights:{'現代・生活':3,'宝石・宝飾':2.7,'骨董・道具':1.1,'歴史・武具':.8,'神話・伝説':.65},floor:'#202d2c',grid:'#344640',wall:'#52605f'},
 factory:{name:'廃工場',description:'工具・機械・武器が見つかりやすい',groupWeights:{'現代・生活':2.3,'宝石・宝飾':.55,'骨董・道具':2.8,'歴史・武具':2.3,'神話・伝説':.65},floor:'#292e32',grid:'#3e4b4b',wall:'#5c686a'},
 ruins:{name:'旧遺構',description:'骨董品・歴史的武具・伝説の品が見つかりやすい',groupWeights:{'現代・生活':.55,'宝石・宝飾':1.7,'骨董・道具':2.0,'歴史・武具':2.6,'神話・伝説':2.1},floor:'#282c27',grid:'#414b3a',wall:'#626a56'}
};
// Weights are integer tenths of kg, separate from original gacha/market definitions.
const ITEM_WEIGHT_TENTHS={
 'ITM-00001':30,'ITM-00002':1,'ITM-00003':14,'ITM-00004':15,
 'ITM-00005':50,'ITM-00006':2,'ITM-00007':5,'ITM-00008':25,
 'ITM-00009':20,'ITM-00010':18,'ITM-00011':12,'ITM-00012':2,
 'ITM-00013':15,'ITM-00014':10,'ITM-00015':6,'ITM-00016':1,
 'ITM-00017':17,'ITM-00018':45,'ITM-00019':35,'ITM-00020':22,'ITM-00901':2,'ITM-00902':2,'ITM-00903':2,'ITM-00904':2,'ITM-00905':2
};
const weightTenths=id=>ITEM_WEIGHT_TENTHS[id]??Math.round((window.TreasureEquipmentPilot?.forItem(id)?.weight??1)*10);
const formatWeight=tenth=>(tenth/10).toFixed(1);
const BASE_WEIGHT_KG=12,BACKPACK_BONUS_KG=6;
function lootWeightTenths(loot){return (loot||[]).reduce((sum,row)=>sum+weightTenths(row.id),0)}
function carryTier(loot,limitKg){
 const overweight=lootWeightTenths(loot)-Math.round(limitKg*10);
 return overweight<=0?0:overweight<=20?1:2;
}
function carrySpeedFactor(loot,limitKg){
 // Only the integrated facility uses smooth encumbrance. Old maps preserve
 // their original 40% / 20% breakpoints and restored save behavior.
 if(run?.mapVersion<4)return [1,.4,.2][carryTier(loot,limitKg)];
 const weight=lootWeightTenths(loot),limit=Math.round(limitKg*10);
 const extraTenths=Math.max(0,weight-limit);
 if(run?.mapVersion===5){
  // R5.66: sprint freely below 70%, slow to 84% at nominal capacity,
  // then lose 12 percentage points per extra kilogram (35% minimum).
  // Kept V5-only; no loot/rarity/item save changes.
  const preLoad=Math.max(0,weight-limit*.70);
  const nearFull=Math.min(1,preLoad/Math.max(1,limit*.30));
  return Math.max(.35,1-.16*nearFull-.012*extraTenths);
 }
 return Math.max(.60,1-extraTenths*.006);
}
// R5.66: no RNG and no saved fields. All feedback derives from the current
// sealed loot, current capacity and actual movement speed multiplier.
function v5CargoRisk(loot=run?.loot||[],limitKg=run?.stats?.weightLimit||BASE_WEIGHT_KG){
 const weight=lootWeightTenths(loot),limit=Math.round(limitKg*10);
 const factor=carrySpeedFactor(loot,limitKg),pct=Math.round(factor*100);
 const over=Math.max(0,weight-limit),headroom=Math.max(0,limit-weight);
 const grade=pct>=90?'軽量':pct>=70?'注意':pct>=50?'重量過多':'危険な重量超過';
 return {weight,limit,over,headroom,pct,grade,
  text:grade+'・移動'+pct+'%'+(over?'・'+formatWeight(over)+'kg超過':'・残容量'+formatWeight(headroom)+'kg')};
}
// R6.03: accessing a restricted-grade cache escalates activation of NEARBY
// authored patrol posts. This is derived solely from the saved cache.opened
// state; no extra random enemy spawns, new save field or player tracking.
function v5RestrictedCachePressure(){
 const empty={tier:'none',extraRange:0,label:''};
 if(run?.mapVersion!==5||run.vaultAlarm)return empty;
 const layout=mapFor(5);
 if(!layout)return empty;
 let rank=0;
 for(const c of run.containers||[]){
  if(!c.opened)continue;
  const grade=layout.supplyTierForContainer(c);
  if(grade==='ultra'){rank=2;break}
  if(grade==='high')rank=Math.max(rank,1);
 }
 return rank===2?{tier:'ultra',extraRange:120,label:'赤金物資回収・巡回警備強化'}:
  rank===1?{tier:'high',extraRange:90,label:'紫物資回収・巡回警備強化'}:empty;
}
// R6.30: First pickup from a high/ultra cache can draw ONE already-active,
// idle guard to investigate the CACHE'S position, never the player's live
// position. This uses the existing finite, walkable V5 search and checkpoint
// enemy fields. No spawns, damage increases, new RNG, or new saved run fields.
function v5InvestigateRestrictedCache(cache){
 if(run?.mapVersion!==5||run.vaultAlarm||!cache)return false;
 const tier=mapFor(5)?.supplyTierForContainer(cache);
 if(tier!=='high'&&tier!=='ultra')return false;
 let nearest=tier==='ultra'?340:270,guard=null;
 for(const enemy of run.enemies){
  if(enemy.mode!=='patrol')continue; // never interrupt a sighting or an attack
  const d=distance(enemy,cache);
  if(d<=nearest){nearest=d;guard=enemy}
 }
 if(!guard)return false;
 guard.lastX=cache.x;guard.lastY=cache.y;
 // This is an audible investigation, NOT an optical sighting. Do not
 // modify lastSeen, detection notice, attackAt or the player's position.
 startV5Search(guard,raidElapsed(),enemyDefinition(guard.kind));
 run.cacheNoiseNote=true; // transient HUD feedback; omitted from snapshots
 return true;
}
// R6.71: The live B1 cargo/HUD uses the SAME four-neighbour Tiled path as
// the paused detailed map. Cache the WALKABLE distance for one player cell;
// the live HUD refreshes several times per second and must not flood an
// iPhone with repeated pathfinding. Weight and remaining time are NEVER
// cached, and neither the memo nor its results are checkpoint fields.
let v5B1HudPathMemo=null;
function v5B1HudReturnSteps(){
 const floor=deepLayout();
 if(run?.mapVersion!==5||!run.undergroundEntered||!floor||!run.player)return null;
 const planner=window.TreasureReturnRoutes?.planFrom;
 if(typeof planner!=='function')return null;
 const x=Math.floor(run.player.x/48),y=Math.floor(run.player.y/48);
 const old=v5B1HudPathMemo;
 if(old?.run===run&&old.layout===floor&&old.planner===planner&&
  old.x===x&&old.y===y)return old.steps;
 const planned=planner(floor,run.player);
 const steps=Number.isInteger(planned?.steps)&&planned.steps>=0?planned.steps:null;
 v5B1HudPathMemo={run,layout:floor,planner,x,y,steps};
 return steps;
}
// R6.72: One conservative, EXPLICIT decision buffer shared by the live HUD,
// pause decision and pre-pickup chest preview. It is NOT a safe ETA or
// guaranteed time to extract. Keep the clock flooring identical at boundaries.
function v5ReturnPlanningWindow(seconds){
 return Number.isFinite(seconds)&&seconds>=0?Math.ceil(seconds*3+30):null;
}
// R5.71: hypothetical bag remains preview-only. R6.71 uses a B1 route
// estimate for live urgency; the ground-floor straight bound stays as-is.
// A walkable-cell distance is only a movement calculation, NEVER a
// predicted battle duration or guaranteed escape time.
function v5ReturnRisk(loot=run?.loot||[]){
 if(run?.mapVersion!==5)return null;
 const cargo=v5CargoRisk(loot),remainingSeconds=remaining();
 // R6.77: travel uses the same unrounded weight speed as movement, the
 // detailed B1 route and the chest/discard previews. cargo.pct is UI-only.
 const speed=Math.max(1,run.stats.speed*TILED_BALANCE.playerSpeedFactor*
  carrySpeedFactor(loot,run.stats.weightLimit));
 const straightSeconds=Math.ceil(distance(run.player,exitPoint())/speed);
 const b1=!!run.undergroundEntered;
 const routeSteps=b1?v5B1HudReturnSteps():null;
 const routeSeconds=routeSteps===null?null:Math.ceil(routeSteps*48/speed);
 const routeUnknown=b1&&routeSeconds===null;
 const blocked=!b1&&run.vaultSealed&&!run.vaultHatchUsed;
 // Never provide a straight-line "return window" through a sealed 1F
 // entrance. A closed vault needs its real hatch interaction first.
 const travelFloor=blocked?null:b1?routeSeconds:straightSeconds;
 const planningWindow=v5ReturnPlanningWindow(travelFloor);
 const urgent=planningWindow!==null&&Math.floor(remainingSeconds)<=planningWindow;
 const security=v5RestrictedCachePressure();
 const routeLabel=blocked?'1F出口への経路は封鎖中（まず非常ハッチを確認）':
  !b1?'出口まで直線最短'+straightSeconds+'秒以上':
  routeUnknown?'B1出口の実通路経路を計算できません（詳細地図で確認）':
  'B1出口へ実通路の移動目安約'+routeSeconds+'秒（最短セル）';
 return {cargo,straightSeconds,remainingSeconds,planningWindow,urgent,security,
  routeSteps,routeSeconds,routeUnknown,blocked,
  text:routeLabel+'・残り'+Math.floor(remainingSeconds)+'秒'+
   (urgent?'／帰還を優先':'')+(security.extraRange?'／'+security.label:'')};
}
// R6.24: position-only exit bearing. It deliberately ignores walls, shutters,
// patrols and locked doors; the Tiled-authored green marker remains authoritative.
function v5ExitDirection(){
 if(run?.mapVersion!==5)return null;
 const exit=exitPoint(),p=run.player;
 if(!exit||!p)return null;
 const dx=exit.x-p.x,dy=exit.y-p.y,distancePx=Math.hypot(dx,dy);
 const near=distancePx<=58,blocked=!!(run.vaultSealed&&!run.vaultHatchUsed);
 const sector=(Math.round(Math.atan2(dy,dx)/(Math.PI/4))+8)%8;
 const direction=['東→','南東↘','南↓','南西↙','西←','北西↖','北↑','北東↗'][sector];
 const floor=run.undergroundEntered?(run.campaignStage===1?'隔離区画専用出口':'B1専用出口'):'1F出口';
 return {floor,direction,near,blocked,distancePx,
  short:blocked?'非常ハッチが先':near?'出口に到着':floor+' '+direction,
  detail:blocked?'金庫内は入口封鎖中。非常ハッチから警報下の帰路へ進んでください。':
   near?'出口に到着しました。右下の「脱出する」で帰還できます。':
   floor+'は現在地から直線で'+direction+'。壁・シャッター・警備を考慮しない方角です。'};
}
// The objective takes priority over optional cache hunting when an exit is
// reachable at this position or the existing return-risk estimator is urgent.
function v5ObjectiveText(stakes=null){
 if(run?.mapVersion!==5)return '';
 const exit=v5ExitDirection();
 const progress=stakes?.progress===null||stakes?.progress===undefined?'':
  ' ・ 帰還路約'+stakes.progress+'%';
 if(exit?.blocked)return '⛔入口封鎖：非常ハッチから帰還';
 if(exit?.near)return '✅脱出口に到着：右下「脱出する」'+progress;
 const risk=v5ReturnRisk();
 if(risk.routeUnknown)return 'B1帰路を計算できません：詳細地図を確認'+progress;
 if(risk.urgent)return '⏳帰還優先：'+exit.short+'（経路は詳細地図）'+progress;
 return run.undergroundEntered?(run.campaignStage===1?'隔離区画：専用脱出口へ':'B1一方通行：地下専用脱出口へ'):
  run.campaignStage===1?(run.basementKeyTaken?'認証キー取得：南東の隔離区画は任意':'研究施設：認証キー・隔離区画は任意')+progress:
  run.vaultAlarm?'🚨警報中：北東脱出口へ'+progress:
  run.vaultUnlocked?'🔓金庫解錠：入ると入口封鎖（任意）':
  run.hasKeycard?'🔑カード所持：右下の金庫は任意・入場後一方通行':
  run.basementKeyTaken?'B1の鍵所持：中央南側の地下は任意・一方通行':
  run.loot.length?'財宝を保護して出口へ／鍵と地下は任意'+progress:
  'まず物資を調べよう／鍵と地下は任意';
}
function areaProfile(id){return MAP_PROFILES[id]||MAP_PROFILES[DEFAULT_AREA]}

// Enemy states are clocked by elapsed active-raid time; pause freezes AI and attacks.
const ENEMY_TYPES={
 normal:{name:'通常',hp:35,speed:46,detect:155,lose:245,leash:290,windup:.62,cooldown:1.50,recovery:.34,damage:9,range:26,radius:11},
 fast:{name:'高速',hp:23,speed:86,detect:175,lose:285,leash:350,windup:.38,cooldown:1.45,recovery:.55,damage:7,range:24,radius:10},
 heavy:{name:'重装',hp:94,speed:31,detect:145,lose:210,leash:220,windup:1.00,cooldown:2.35,recovery:.78,damage:20,range:39,radius:17}
};
// V4 facility tuning. Legacy V1–V3 sorties retain the old parameters.
const FACILITY_ENEMY_TYPES=Object.freeze({
 normal:{...ENEMY_TYPES.normal,hp:68,speed:68,chaseSpeed:142,detect:245,lose:520,leash:1080,visionHalfArc:Math.PI/3,windup:.58,cooldown:1.60,recovery:.46,damage:28,range:29},
 fast:{...ENEMY_TYPES.fast,hp:46,speed:105,chaseSpeed:166,detect:270,lose:590,leash:1250,visionHalfArc:Math.PI*165/360,windup:.43,cooldown:1.65,recovery:.72,damage:23,range:27},
 heavy:{...ENEMY_TYPES.heavy,hp:125,speed:43,chaseSpeed:110,detect:205,lose:430,leash:850,visionHalfArc:Math.PI*75/360,windup:1.12,cooldown:2.80,recovery:1.02,damage:36,range:44}
});
// R5.34: Apply the more dangerous, shorter-range profile only to the Tiled V5 map.
// V4's established combat contract stays unchanged for saved runs and regression tests.
// R5.53: only V5 changes. Existing V4 patrol/chase contracts stay intact.
const TILED_BALANCE=Object.freeze({
 noticeSeconds:.48, noticeDecay:2.5, closeAlertDistance:52,
 playerSpeedFactor:1.08, chaseMemory:2.4, searchDuration:6.4,
 trackingViewScale:1.35, trackingRangeScale:1.3, searchProbeDistance:58
});
const TILED_ENEMY_TYPES=Object.freeze({
 // R5.65: V5-only longer warning/recovery gives mobile players a fair chance
 // to dodge lethal melee. V3/V4 keep their historical profiles.
 // Normal sentries cannot indefinitely outrun an unencumbered player.
 normal:{...FACILITY_ENEMY_TYPES.normal,hp:92,damage:52,detect:155,lose:320,leash:690,chaseSpeed:126,windup:.76,cooldown:1.80,recovery:.56},
 // Fast sentries remain a threat; cover and corners are still important.
 fast:{...FACILITY_ENEMY_TYPES.fast,hp:68,damage:51,detect:170,lose:350,leash:760,chaseSpeed:146,windup:.57,cooldown:1.90,recovery:.74},
 heavy:{...FACILITY_ENEMY_TYPES.heavy,hp:175,damage:60,detect:135,lose:285,leash:600,chaseSpeed:100,windup:1.28,cooldown:3.00,recovery:1.10}
});
function enemyDefinition(kind){
 const types=run?.mapVersion===5?TILED_ENEMY_TYPES:run?.mapVersion>=4?FACILITY_ENEMY_TYPES:ENEMY_TYPES;
 return types[kind]||types.normal;
}
const ENEMY_CAP=12;
const ENEMY_WINDUP_CAP=2;
// R5.5c: a gentle early game and visible late danger, without guaranteed swarms.
function facilityThreatLevel(){
 if(!run||run.mapVersion<4)return 0;
 const start=mapFor(run.mapVersion)?.start||{x:340,y:2270};
 const dist=Math.hypot(run.player.x-start.x,run.player.y-start.y);
 const depth=run.mapVersion===5?(dist>=1250?3:dist>=850?2:dist>=420?1:0):(dist>=2250?3:dist>=1400?2:dist>=650?1:0);
 const loot=(run.loot||[]).length;
 const greed=loot>=16?3:loot>=8?2:loot>=3?1:0;
 return Math.max(depth,greed);
}
function liveEnemyCap(elapsed){
 // V5 uses authored sentries instead of an ever-growing random horde.
 if(run?.mapVersion===5)return run.vaultAlarm?7:5;
 if(run?.mapVersion>=4){
  // Exploration depth/loot still sets the base danger. A slow active-time
  // bonus ensures a stationary raider encounters additional patrols eventually.
  const timeBonus=elapsed>=210?2:elapsed>=90?1:0;
  return Math.min(11,[4,6,8,10][facilityThreatLevel()]+timeBonus);
 }
 return elapsed<45?4:elapsed<105?6:elapsed<170?8:10;
}
// Shared combat engine. Existing three weapon styles retain their exact parameters.
const Combat=window.TreasureCombatRules;
if(!Combat)throw new Error('combat-rules.js failed to load');
const affinityMultiplier=Combat.affinityMultiplier

// Semi-open layout: broad sightlines with scattered cover and two short partitions.
const WALLS=[
{x:228,y:92,w:85,h:45},{x:490,y:68,w:65,h:94},{x:735,y:122,w:90,h:42},
{x:135,y:313,w:88,h:45},{x:386,y:265,w:105,h:57},{x:670,y:330,w:75,h:85},
{x:255,y:531,w:80,h:42},{x:495,y:509,w:90,h:48},{x:764,y:557,w:83,h:49},
{x:330,y:174,w:12,h:90},{x:574,y:382,w:13,h:94}
];
// Old checkpoints can contain historical/modern types 1 and 2.
const LEGACY_CHEST_TYPES=[0,1,2,3,1,0,2,0,2,3,1,3];
const ORIGINAL_WALLS=WALLS.map(w=>({...w}));
const CHEST_SPOTS=[
[178,193,0],[369,191,0],[556,165,0],[838,202,3],
[270,390,0],[544,371,0],[776,405,0],[99,505,0],
[366,599,0],[592,606,3],[820,633,0],[62,653,3]
];
// Exactly seven worn slots. Old "charm" records are migrated by index.html.
const EQUIP_SLOTS=['weapon','weapon2','head','body','legs','accessory','tool'];
const SAFE_POUCH_CAP=2;
// Explicit slots supplied by the future equipment master take priority over name heuristics.
function equipmentMatches(it,slot,pattern){
 const declared=it.equipmentSlot||it.slot;
 if(typeof declared==='string'&&declared)return declared===slot||(slot==='weapon'&&declared==='weapon2');
 return pattern.test(String(it.category||'')+' '+String(it.name||''));
}
const WEAPON_NAME_MATCH=/武器|剣|刀|杖|フライパン|スコップ|村正|エクスカリバー|槍|バット|ナイフ|ヌンチャク|レンチ|ハンマー|チェーンソー|竹刀|物干し|チェーン|鞭|包丁|鎌|ボウガン|弓|ドリル|丸ノコ|警棒|トンファー|ノコギリ|斧|モップ|ほうき|釘打ち機/;
const GEAR_RULES={
 weapon:{name:'メイン武器',match:it=>equipmentMatches(it,'weapon',WEAPON_NAME_MATCH)},
 weapon2:{name:'サブ武器',match:it=>equipmentMatches(it,'weapon',WEAPON_NAME_MATCH)},
 head:{name:'頭防具',match:it=>equipmentMatches(it,'head',/冠|兜|ヘルメット|帽子|頭巾|マスク|面/)},
 body:{name:'胴防具',match:it=>equipmentMatches(it,'body',/鎧|装甲|防弾|胸当て|防具・胴|コート|ローブ|ジャケット|プロテクター|防護服|消防服/)},
 legs:{name:'脚防具',match:it=>equipmentMatches(it,'legs',/靴|ブーツ|脚甲|ズボン|レギンス|グリーブ|レガース|シューズ|垂/)},
 accessory:{name:'アクセサリー',match:it=>equipmentMatches(it,'accessory',/ペンダント|聖杯|護符|お守り|指輪|首飾り|ダイヤ|宝石|砂時計|天球儀/)},
 tool:{name:'探索道具',match:it=>equipmentMatches(it,'tool',/リュック|ロープ|方位磁石|ランタン|望遠鏡|道具・探検|道具・旅行|探知機|双眼鏡|懐中電灯|ドローン/)}
};
const WEAPON_STYLES=Combat.styles;
const weaponStyle=Combat.weaponStyle;
let run=null,raf=0,canvas=null,ctx=null,lastFrame=0,lastHud=0,lastCheckpointAt=0;
let pauseVisualDirty=true;
// R5.69b: local diagnostics split slow frames before/after vault alarm.
// R5.79: observation-only session counters; never part of inventory/checkpoints.
const perf={windowStart:0,frames:0,fps:0,slow:0,alarmFrames:0,alarmSlow:0,
 sampledSeconds:0,nearSeconds:0,threatSeconds:0,hits:0,
 // R6.81: ephemeral, page-local HUD awareness; never serialized in snapshots.
 foundSeconds:0,cutSightSeconds:0,searchingSeconds:0,sightBreaks:0,lastAwareness:'hidden',
 // R6.82: page-local carried burden, never serialized or used to detect players.
 burdenSeconds:0,criticalBurdenSeconds:0,minCarryPct:100};
let lastDiagnosticReport=null;
function sampleFrame(ts,rawMs){
 if(!run||run.paused)return;
 if(!perf.windowStart)perf.windowStart=ts;
 perf.frames++;
 if(rawMs>=40&&rawMs<250)perf.slow++;
 if(run.mapVersion===5&&run.vaultAlarm&&rawMs>0&&rawMs<250){
  perf.alarmFrames++;
  if(rawMs>=40)perf.alarmSlow++;
 }
 if(ts-perf.windowStart>=1100){
  perf.fps=Math.round(perf.frames*1000/(ts-perf.windowStart));
  perf.frames=0;perf.windowStart=ts;
 }
}
const keys=new Set(),images={};
const stickVisual={thumb:null,x:0,y:0,targetX:0,targetY:0,range:32,active:false,release:null};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
function gearItem(kind,equip=state.exploreEquip){
 const uid=equip&&equip[kind];
 const entry=state.inv.find(v=>v.uid===uid);
 const it=entry?item(entry.id):null;
 return entry&&it&&GEAR_RULES[kind].match(it)?{it,entry}:null;
}
function gearCandidates(kind){
 return state.inv.filter(row=>{const it=item(row.id);return it&&GEAR_RULES[kind].match(it)}).slice(-120).reverse();
}
function pilotDefinition(g){return g&&window.TreasureEquipmentPilot?.forItem(g.it.id)||null}
function gearStats(equip=state.exploreEquip){
 const gear=Object.fromEntries(EQUIP_SLOTS.map(kind=>[kind,gearItem(kind,equip)]));
 const bonus=g=>g?RARITY.indexOf(g.it.rarity)*3+g.entry.q*2+4:0;
 const legacy=g=>pilotDefinition(g)||g?.it.id===MAP_ITEM_ID||g?.it.v2Only?0:bonus(g);
 const qualityBonus=[.95,1,1.07,1.15];
 const profile=g=>{
  if(!g)return {uid:0,name:'素手',style:'unarmed',attack:14};
  const pilot=pilotDefinition(g);
  if(!pilot)return {uid:g.entry.uid,name:g.it.name,style:weaponStyle(g.it),attack:18+bonus(g)};
  const quality=qualityBonus[clamp(Number(g.entry.q)||0,0,3)];
  return {
   uid:g.entry.uid,name:g.it.name,style:pilot.style,
   attack:clamp(Math.round(pilot.attack*quality),1,150),
   pattern:{range:pilot.range,arc:pilot.arc,cooldown:pilot.interval,maxTargets:pilot.targets},
   effect:pilot.effect,chance:pilot.chance,effectAmount:pilot.effectAmount
  };
 };
 const main=gear.weapon,secondary=gear.weapon2&&gear.weapon2.entry.uid!==main?.entry.uid?gear.weapon2:null;
 const accessories=bonus(gear.accessory);
 const weapons=[profile(main),profile(secondary)];
 for(const weapon of weapons)weapon.attack+=Math.round(accessories*.18);
 const pilots=EQUIP_SLOTS.map(k=>pilotDefinition(gear[k])).filter(Boolean);
 const v2=pilots.length>0;
 const armor=['head','body','legs'].map(k=>pilotDefinition(gear[k])).filter(Boolean);
 const resistance={};
 for(const piece of armor){
  if(piece.resist!=='none')resistance[piece.resist]=Math.max(resistance[piece.resist]||0,piece.resistPct);
 }
 const legacyHp=Math.round(legacy(gear.head)*1.7+legacy(gear.body)*1.25+legacy(gear.accessory)*1.5);
 const legacyDefense=Math.round(legacy(gear.body)*.28+legacy(gear.head)*.08+legacy(gear.legs)*.06);
 const pilotTool=pilotDefinition(gear.tool),legacyBackpack=gear.tool&&!pilotTool&&/リュック/.test(gear.tool.it.name);
 const carry=pilotTool?pilotTool.carry:(legacyBackpack?BACKPACK_BONUS_KG:0);
 const result={
  attack:weapons[0].attack,weapons,
  speed:118+legacy(gear.tool)*.6+legacy(gear.legs)*1.1+pilots.reduce((n,p)=>n+p.speed,0),
  maxHp:100+legacyHp+pilots.reduce((n,p)=>n+p.hp,0),
  defense:legacyDefense+armor.reduce((n,p)=>n+p.defense,0),
  capacity:6+((pilotTool&&pilotTool.carry>0)||legacyBackpack?2:0),
  weightLimit:BASE_WEIGHT_KG+carry
 };
 if(v2){
  result.combatRulesVersion=2;
  result.maxHp=Math.min(250,result.maxHp);
  result.defense=Math.min(20,result.defense);
  result.speed=Math.max(1,Math.min(190,result.speed));
  result.weightLimit=Math.min(30,result.weightLimit);
  result.resists=resistance;
 }else result.defense=Math.min(12,result.defense);
 return result;
}
function equippedUids(equip=state.exploreEquip){
 return [...new Set(EQUIP_SLOTS.map(k=>Number(equip?.[k])||0).filter(uid=>uid>0&&state.inv.some(row=>row.uid===uid)))];
}
function duplicateEquipmentUid(equip){
 const uids=EQUIP_SLOTS.map(k=>Number(equip?.[k])||0).filter(v=>v>0);
 return new Set(uids).size!==uids.length;
}
function weaponProfile(slot=0){
 const gear=run&&run.stats&&run.stats.weapons;
 return gear&&gear[slot]&&WEAPON_STYLES[gear[slot].style]?gear[slot]:{uid:0,name:'素手',style:'unarmed',attack:14};
}
function escapeHTML(s){return esc(String(s))}
function gearSelect(kind){
 const chosen=gearItem(kind),opts=gearCandidates(kind),reserved=new Set();
 for(const k of EQUIP_SLOTS)if(k!==kind&&state.exploreEquip?.[k])reserved.add(Number(state.exploreEquip[k]));
 return '<label class="exp-equip"><span>'+GEAR_RULES[kind].name+'</span><select data-exp-gear="'+kind+'" aria-label="'+GEAR_RULES[kind].name+'">'+
 '<option value="0">装備なし'+(['weapon','weapon2'].includes(kind)?'（素手）':'')+'</option>'+
 opts.map(row=>{
  const it=item(row.id),type=['weapon','weapon2'].includes(kind)?' / '+WEAPON_STYLES[weaponStyle(it)].name:'';
  const blocked=reserved.has(row.uid)||!!row.locked;
  return '<option value="'+row.uid+'"'+(chosen&&chosen.entry.uid===row.uid?' selected':'')+
   (blocked?' disabled':'')+'>'+escapeHTML(it.name)+type+' / '+escapeHTML(it.rarity)+' / '+QNAME[row.q]+
   (row.locked?'（保護中・出撃不可）':'')+'</option>';
 }).join('')+
 '</select>'+(()=>{
  const p=pilotDefinition(chosen);
  if(chosen?.it.id===MAP_ITEM_ID)return '<small class="exp-equip-stats">基本案内図・非常口（出撃装備・ロスト対象）</small>';
  if(chosen?.it.v2Only&&window.TreasureChoiceCore?.FIELD_TOOLS[chosen.it.id])return '<small class="exp-equip-stats">'+escapeHTML(window.TreasureChoiceCore.FIELD_TOOLS[chosen.it.id].text)+'（V2専用・ロスト対象）</small>';
  if(!p)return '';
  const role=window.TreasureEquipmentPilot?.roleFor(chosen.it.id)||'';
  let info;
  if(p.slot==='weapon'){
   const active=gearStats().weapons[kind==='weapon2'?1:0];
   const pattern=active.pattern||WEAPON_STYLES[active.style];
   const normalDps=(Combat.hitDamage(active.attack,active.style,'normal')/pattern.cooldown).toFixed(1);
   const effects={bleed:'出血',stagger:'短時間の鈍足',slow:'鈍足',shock:'感電',
    armor_bonus:'重装特効',pierce:'重装貫通'};
   const effect=effects[active.effect]||'';
   info='威力 '+active.attack+' · 間隔 '+pattern.cooldown.toFixed(2)+'秒 · 射程 '+pattern.range+
    'px · '+pattern.maxTargets+'体 · 対通常型 '+normalDps+'/秒（状態異常を除く）'+
    (effect?' · '+effect+(active.chance>0&&active.chance<1?' '+Math.round(active.chance*100)+'%':''):'');
  }else{
   info='防御 +'+p.defense+' · HP +'+p.hp+' · 速度 '+(p.speed>=0?'+':'')+p.speed+
    (p.carry?' · 運搬 +'+p.carry+'kg':'');
   if(p.resist==='frontal')info+=' · 正面軽減 '+p.resistPct+'%（重複時最大）';
   if(p.resist==='melee')info+=' · 近接軽減 '+p.resistPct+'%（重複時最大）';
   if(p.resist==='fire')info+=' · 耐火（現施設では未使用）';
  }
  return '<small class="exp-equip-stats">'+escapeHTML(info)+'</small>'+
   (role?'<small class="exp-equip-stats">'+escapeHTML('用途：'+role)+'</small>':'');
 })()+'</label>';
}
function gearGrid(){return EQUIP_SLOTS.map(gearSelect).join('')}
// R6.04: a compact loadout docket hides the seven long selectors until asked.
// The expanded state is view-only and survives each equipment save/re-render,
// but never enters the expedition checkpoint.
function v5GearPanelHTML(){
 if(run?.mapVersion!==5)return '';
 const equipped=EQUIP_SLOTS.filter(slot=>!!gearItem(slot)).length;
 const open=!!run.gearPanelOpen;
 const main=run.stats.weapons?.[0]?.name||'素手';
 const sub=run.stats.weapons?.[1]?.name||'素手';
 const header='<button type="button" data-explore="gear-toggle" aria-expanded="'+open+
  '" aria-controls="exp-v5-loadout-selectors">'+
  '<span>装備変更（'+equipped+'/7枠）</span><b>'+(open?'閉じる':'装備を確認・変更')+'</b></button>';
 return '<section class="exp-v5-loadout-panel" aria-label="装備状況">'+header+
  '<p class="exp-v5-loadout-summary">主 '+escapeHTML(main)+' ／ 副 '+escapeHTML(sub)+
  '<small>HP上限 '+run.stats.maxHp+' ／ 防御 '+run.stats.defense+
  ' ／ 運搬上限 '+run.stats.weightLimit.toFixed(1)+'kg ／ 失敗時は持込装備ロスト</small></p>'+
  '<div id="exp-v5-loadout-selectors"'+(open?'':' hidden')+'>'+
  (open?'<div class="exp-pause-gears">'+gearGrid()+'</div>':'')+'</div></section>';
}
// R6.34: preserve both scroll containers and the tapped control when loot,
// protection or equipment changes redraw the short iPhone pause dialog.
// This is presentation state only; no raid data or save schema is changed.
function refreshV5PausePanel(){
 const layer=document.getElementById('exp-pause-layer');
 if(!layer)return;
 const old=layer.querySelector?.('.exp-pause-card');
 const scrollY=old?.scrollTop||0;
 const lootScrollY=old?.querySelector?.('.exp-pause-loot')?.scrollTop||0;
 const preserveOpen=old?.querySelector?.('.exp-v5-preserve-plan')?.open===true;
 const preserveListY=old?.querySelector?.('.exp-v5-preserve-list')?.scrollTop||0;
 const focused=old?.contains?.(document.activeElement)?document.activeElement:null;
 const focusKey=focused?.dataset?{
  action:focused.dataset.explore,tid:focused.dataset.tid,
  sort:focused.dataset.sort,gear:focused.dataset.expGear
 }:null;
 layer.innerHTML=pausePanel();
 const fresh=layer.querySelector?.('.exp-pause-card');
 if(!fresh)return;
 const freshPreserve=fresh.querySelector?.('.exp-v5-preserve-plan');
 if(freshPreserve&&preserveOpen)freshPreserve.open=true;
 const preserveList=fresh.querySelector?.('.exp-v5-preserve-list');
 if(preserveList)preserveList.scrollTop=preserveListY;
 fresh.scrollTop=scrollY;
 const loot=fresh.querySelector?.('.exp-pause-loot');
 if(loot)loot.scrollTop=lootScrollY;
 if(focusKey){
  const controls=Array.from(fresh.querySelectorAll?.('button,select')||[]);
  const match=controls.find(el=>{
   const data=el.dataset||{};
   const sameAction=focusKey.action?data.explore===focusKey.action:
    focusKey.gear?data.expGear===focusKey.gear:false;
   return sameAction&&(focusKey.tid===undefined||data.tid===focusKey.tid)&&
    (focusKey.sort===undefined||data.sort===focusKey.sort);
  });
  if(match&&!match.disabled)match.focus?.({preventScroll:true});
 }
}
// R6.66: Taking sealed chest loot redraws its modal after the save commit.
// On short portrait/landscape screens this used to reset BOTH scroll areas
// and drop keyboard focus on the tapped item. Preserve the view on redraw;
// after the final keyboard pickup, focus the existing resume button. Never
// steal focus from a finger tap or change any raid / save state.
function refreshV5ContainerPanel(){
 const layer=document.getElementById('exp-pause-layer');
 if(!layer)return;
 const old=layer.querySelector?.('.exp-container-card');
 const cardScroll=old?.scrollTop||0;
 const itemsScroll=old?.querySelector?.('.exp-container-items')?.scrollTop||0;
 // Native details state is view-only; do not reset expanded help on pickup.
 const referenceOpen=old?.querySelector?.('.exp-container-reference')?.open===true;
 const previous=old?.contains?.(document.activeElement)?document.activeElement:null;
 const keyboard=previous?.matches?.(':focus-visible')===true;
 const previousAction=keyboard?previous.dataset?.explore:null;
 const previousIndex=Number(previous?.dataset?.i);
 layer.innerHTML=pausePanel();
 const fresh=layer.querySelector?.('.exp-container-card');
 if(!fresh)return;
 const reference=fresh.querySelector?.('.exp-container-reference');
 if(reference&&referenceOpen)reference.open=true;
 fresh.scrollTop=cardScroll;
 const items=fresh.querySelector?.('.exp-container-items');
 if(items)items.scrollTop=itemsScroll;
 if(!previousAction)return;
 const buttons=Array.from(fresh.querySelectorAll?.('button[data-explore]')||[]);
 const remaining=buttons.filter(button=>button.dataset?.explore==='loot-take'&&!button.disabled);
 let target=null;
 if(previousAction==='loot-take')target=remaining[
  Number.isInteger(previousIndex)&&previousIndex>=0?
   Math.min(previousIndex,remaining.length-1):0];
 if(!target&&['loot-take','loot-take-all'].includes(previousAction))
  target=buttons.find(button=>button.dataset?.explore==='loot-close');
 if(!target)target=buttons.find(button=>button.dataset?.explore===previousAction);
 // When the final item is claimed with a keyboard, allow the browser to
 // scroll the real resume control into view on a short landscape screen.
 const mobileChest=window.matchMedia?.('(max-width:1100px)')?.matches===true;
 // With the mobile sticky exit dock, the next keyboard-only pickup can be
 // behind the dock after a commit. Let native focus scroll it into view;
 // desktop keeps its previous scroll position. Finger taps never get focus.
 if(target?.dataset?.explore==='loot-close'||
    (mobileChest&&target?.dataset?.explore==='loot-take'))target.focus?.();
 else target?.focus?.({preventScroll:true});
}
function areaPicker(){
 const selected=MAP_PROFILES[state.exploreArea]?state.exploreArea:DEFAULT_AREA;
 return '<div class="exp-area-picker"><h2>探索区域とドロップ傾向</h2>'+
  '<select data-exp-area aria-label="探索する区域を選ぶ">'+
  Object.entries(MAP_PROFILES).map(([key,p])=>
   '<option value="'+key+'"'+(selected===key?' selected':'')+'>'+p.name+' — '+p.description+'</option>'
  ).join('')+'</select>'+
  '<p><strong>新規出撃は下の地形切替から屋内ドット絵版・従来の一体型施設を選べます。</strong>区域選択では入手できる戦利品の傾向だけが変化します。旧途中セーブは旧地形のまま再開されます。</p></div>';
}
function itemWeightLine(it){
 return formatWeight(weightTenths(it.id))+'kg ・ 売却基準 '+(Number(it.base)||0).toLocaleString('ja-JP');
}
function weightLabel(){
 const weight=lootWeightTenths(run.loot),limit=run.stats.weightLimit;
 const tier=carryTier(run.loot,limit),pct=Math.round(carrySpeedFactor(run.loot,limit)*100);
 return {weight,limit,tier,pct,text:formatWeight(weight)+' / '+limit.toFixed(1)+'kg'};
}
// R5.55: sale reference value, not a promise of actual selling price.
// The original saved {id,q,tid} item rows remain unchanged.
function lootBaseValue(reward){return Math.max(0,Math.round(Number(item(reward.id)?.base)||0))}
function lootBaseTotal(rows){return (rows||[]).reduce((sum,v)=>sum+lootBaseValue(v),0)}
function lootCurrency(value){return Math.max(0,Math.round(value)).toLocaleString('ja-JP')}
function lootSummary(){
 const safe=new Set(run?.safeIds||[]),rows=run?.loot||[];
 const protectedRows=rows.filter(v=>safe.has(v.tid));
 return {total:lootBaseTotal(rows),secured:lootBaseTotal(protectedRows),
  weight:lootWeightTenths(rows),protectedCount:protectedRows.length};
}
// R6.04: read-only outcome preview, based exclusively on already owned loot.
// "Exposed" is what the player loses on failure, not an actual realized loss.
function v5BagLossPreview(){
 if(run?.mapVersion!==5)return null;
 const sums=lootSummary(),protectedCount=sums.protectedCount;
 return {total:sums.total,secured:sums.secured,
  exposed:Math.max(0,sums.total-sums.secured),
  exposedCount:Math.max(0,run.loot.length-protectedCount),
  protectedCount};
}
function v5BagLossNote(){
 const preview=v5BagLossPreview();
 return preview?'失敗時の未保護ロスト：'+preview.exposedCount+
  '点・売却基準 '+lootCurrency(preview.exposed)+' ／ 保護済 '+preview.protectedCount+
  '点・基準 '+lootCurrency(preview.secured)+'（取引価格ではありません）':'';
}
// R6.50: Count only CURRENT, nearby guard AI modes. This is an observed
// close-encounter warning, not a prediction of unseen patrols, enemy routes
// or survival odds. Keep it out of saves and the live gameplay HUD.
function v5ObservedReturnPressure(){
 if(run?.mapVersion!==5||!run.player)return {engaged:false,searching:false};
 let engaged=false,searching=false;
 for(const guard of run.enemies||[]){
  const d=distance(guard,run.player);
  if(d<=360&&['alert','chase','windup','recover'].includes(guard.mode))engaged=true;
  if(d<=240&&guard.mode==='search')searching=true;
 }
 return {engaged,searching};
}
// R6.33: Pause-only, read-only decision cues for "one more cache or
// extract now?". A theoretical travel LOWER BOUND is never a guaranteed ETA.
// No predicted enemy encounters, loot probabilities, RNG or save changes.
function v5ExtractionDecision(){
 if(run?.mapVersion!==5||run.status!=='playing')return null;
 const timeLeft=Math.max(0,Math.floor(remaining())),cargo=v5CargoRisk();
 const stakes=v5BagLossPreview(),blocked=!!(!run.undergroundEntered&&run.vaultSealed&&!run.vaultHatchUsed);
 const b1=!!run.undergroundEntered;
 // Reuse the same live Tiled-cell basis and buffer in the pause decision.
 // Reading this never changes the snapshot, guard state or time.
 const travel=v5ReturnRisk();
 const lowerBound=blocked?null:b1?travel.routeSeconds:travel.straightSeconds;
 const planningWindow=blocked?null:travel.planningWindow;
 const difference=planningWindow===null?null:timeLeft-planningWindow;
 const timePhase=blocked?'hatch':lowerBound===null?'unknown':difference<=0?'return':difference<=45?'consider':'explore';
 // The existing time-based recommendation is conservative but cannot show
 // that a heavy bag or an ACTIVE nearby pursuer makes one more detour risky.
 // R6.61: Nearby searching guards warrant the same caution as the visible
 // warning below. Searching alone is weaker than an active chase: do not
 // promote to forced return without time pressure or chase + heavy cargo.
 // Do not alter the theoretical clock buffer or predict unseen patrols.
 const observed=v5ObservedReturnPressure(),slowed=cargo.pct<70;
 const phase=timePhase==='explore'&&(slowed||observed.engaged||observed.searching)?'consider':
  timePhase==='consider'&&slowed&&observed.engaged?'return':timePhase;
 const label={hatch:'まず非常ハッチ',unknown:'帰路を地図で確認',
  return:'帰還を優先',consider:'追加探索は慎重に',explore:'探索続行も選択肢'}[phase];
 return {floor:b1?'B1':'1F',timeLeft,lowerBound,planningWindow,difference,
  routeBasis:b1?'B1実地形の最短セル':'1F直線距離のみ',
  phase,timePhase,label,cargo,observed,slowed,stakes,
  pouchFree:Math.max(0,SAFE_POUCH_CAP-(run.safeIds||[]).length)};
}
// R6.65: share a read-only condition between the decision pause panel and
// the actual chest resume control; both read the already-opened authored U08.
function v5NearOpenedU08(){
 return !!run&&run.mapVersion===5&&run.undergroundEntered&&
  (run.containers||[]).some(c=>c.id==='tiled-loot-10'&&c.opened&&
   distance(run.player,c)<=192);
}
function v5ExtractionDecisionHTML(){
 const d=v5ExtractionDecision();
 if(!d)return '';
 const timing=d.phase==='hatch'
  ?'金庫入口が封鎖されています。まず非常ハッチを使い、脱出口までの道を確認。'
  :d.phase==='unknown'
  ?'現在地から脱出口への地形経路を計算できません。詳細地図で通路を確認。'
  :'<span>残り '+d.timeLeft+'秒 ／ '+d.routeBasis+'で移動下限 '+d.lowerBound+'秒以上</span>'+
   '<span>判断用の仮の帰還枠 '+d.planningWindow+'秒（下限×3＋30秒） ／ 差 '+(d.difference>=0?'+':'')+d.difference+'秒</span>';
 const protectHint=d.stakes.exposedCount&&d.pouchFree?
  '<p class="exp-raid-decision-protect">ポーチ空き '+d.pouchFree+'枠：未保護品のうち高額品を優先して保護する選択肢があります。</p>':'';
 const observedNote=d.observed.engaged?'近くで警備が警戒・追跡中。寄り道より退路と遮蔽物の確認を優先。':
  d.observed.searching?'近くに捜索中の警備。追加探索は周囲を確認してから。':'';
 const loadNote=d.slowed?'荷物で速度'+d.cargo.pct+
  '%まで低下。必要なら保護状況と手動破棄を確認。':'';
 const liveHint=observedNote||loadNote?
  '<p class="exp-raid-decision-live" data-alert="'+(d.observed.engaged?'engaged':
   d.observed.searching?'searching':'none')+'">'+observedNote+
   (observedNote&&loadNote?' ':'')+loadNote+'</p>':'';
 // R6.64: pause-only, position-specific reminder after opening the real
 // U08 deep B1 cache. The exposed pickup tile can be lethal on resume.
 // Cover is useful for brief decisions but NEVER a guaranteed safe square.
 // Read authored cache/position only: no live enemy prediction, saved flag,
 // timer or additional noise/combat behavior.
 const u08HoldRisk=v5NearOpenedU08();
 const holdRiskHint=u08HoldRisk?
  '<p class="exp-raid-decision-live" data-alert="u08-hold">赤金物資の回収地点付近：再開後はその場に長く留まらず、出口方向への移動か遮蔽物への退避を検討。壁の陰も安全を保証しません。</p>':'';
 // R6.75: pause and bag must describe the CURRENT floor's actual distance
 // basis. 1F is straight only; B1 already follows a walkable Tiled route.
 const distanceCaveat=d.floor==='B1'?
  'B1は壁を避けた最短セル経路の移動下限です。':
  '直線最短は経路・戦闘を含まない下限です。1Fは壁の迂回を含みません。';

 return '<section class="exp-raid-decision" data-phase="'+d.phase+
  '" role="note" aria-label="帰還か追加探索かの参考情報">'+
  '<div class="exp-raid-decision-heading"><strong>今帰る？ もう少し探索？</strong>'+
  '<b>'+d.label+'</b></div>'+
  '<p class="exp-raid-decision-time">'+timing+'</p>'+
  '<p class="exp-raid-decision-stakes">現時点の戦利品：売却基準合計 '+lootCurrency(d.stakes.total)+
  ' ／ 失敗時に失う未保護 '+d.stakes.exposedCount+'点・'+lootCurrency(d.stakes.exposed)+
  ' ／ 保護済 '+lootCurrency(d.stakes.secured)+' ／ 荷重速度 '+d.cargo.pct+'%</p>'+
  liveHint+protectHint+holdRiskHint+
  '<small>参考の帰還枠はゲームの安全判定ではありません。'+distanceCaveat+
  '警備の巡回・戦闘・実際の操作で必要時間は増えます。敵の位置や戦利品の将来価値は予測しません。</small>'+
  '</section>';
}
// R6.36: Read-only distance basis for a hypothetical one-item discard.
// Ground-floor distance is only a straight lower bound; the B1 distance uses
// the SAME Tiled walkable-cell route as the detailed map. A sealed surface
// vault cannot honestly promise an exit distance before using its hatch.
function v5JettisonReturnDistance(){
 if(run?.mapVersion!==5||run.status!=='playing')return null;
 if(!run.undergroundEntered&&run.vaultSealed&&!run.vaultHatchUsed)return null;
 if(run.undergroundEntered){
  const route=window.TreasureReturnRoutes?.planFrom?.(deepLayout(),run.player);
  return route?{distancePx:route.steps*48,basis:'B1実地形の最短セル'}:null;
 }
 const exit=exitPoint();
 if(!exit||!run.player)return null;
 return {distancePx:distance(run.player,exit),basis:'1F出口までの直線'};
}
// R6.37: A sealed, already-open cache uses the SAME exit-distance basis as
// R6.36's discard advice. Calculate once per opened panel, then project each
// owned+visible item without touching real loot, RNG, guards or checkpoints.
// Theoretical travel only; no obstacle-handling time or guaranteed safe ETA.
function v5PickupReturnImpact(proposed,route){
 if(run?.mapVersion!==5||!route||!Array.isArray(proposed))return null;
 const speed=run.stats.speed*TILED_BALANCE.playerSpeedFactor;
 const seconds=loot=>Math.ceil(route.distancePx/
  Math.max(1,speed*carrySpeedFactor(loot,run.stats.weightLimit)));
 const beforeSeconds=seconds(run.loot),afterSeconds=seconds(proposed);
 return {beforeSeconds,afterSeconds,
  addedSeconds:Math.max(0,afterSeconds-beforeSeconds),
  urgent:Math.floor(remaining())<=v5ReturnPlanningWindow(afterSeconds),
  planningWindow:v5ReturnPlanningWindow(afterSeconds),
  basis:route.basis};
}
// R6.85: Pause-only, read-only multi-item cargo preview. The protected pouch
// is fixed and excluded from every possible discard. Optimize retained
// *reference* value at a speed of at least 70%; this does not predict survival.
// The upper bound is deliberately generous (capacity + 6kg); at 70% speed,
// no heavier V5 load can be feasible under R5.66's movement curve.
// Store only the best value per weight, keeping work bounded on a phone.
function v5CargoPreservationPlan(){
 if(run?.mapVersion!==5||!run.loot?.length||!run.stats)return null;
 const before=v5CargoRisk();
 const targetPct=70;
 if(before.pct>=targetPct)return null;
 const protectedIds=new Set(run.safeIds||[]);
 const lockedRows=run.loot.filter(v=>protectedIds.has(v.tid));
 const optional=run.loot.filter(v=>!protectedIds.has(v.tid));
 if(!optional.length)return null;
 const maxOptionalWeight=Math.max(0,Math.round(run.stats.weightLimit*10)+60-
  lootWeightTenths(lockedRows));
 const dp=new Map([[0,{value:0,tids:[]}]]);
 for(const row of optional){
  const weight=weightTenths(row.id),base=lootBaseValue(row);
  for(const [sum,previous] of [...dp.entries()]){
   const nextWeight=sum+weight;
   if(nextWeight>maxOptionalWeight)continue;
   const next={value:previous.value+base,tids:[...previous.tids,row.tid]};
   const current=dp.get(nextWeight);
   if(!current||next.value>current.value||
    (next.value===current.value&&next.tids.length>current.tids.length))
    dp.set(nextWeight,next);
  }
 }
 let best=null;
 for(const state of dp.values()){
  const retainedIds=new Set([...protectedIds,...state.tids]);
  const kept=run.loot.filter(v=>retainedIds.has(v.tid));
  const risk=v5CargoRisk(kept,run.stats.weightLimit);
  if(risk.pct<targetPct)continue;
  const value=lootBaseTotal(kept);
  if(!best||value>best.value||
    (value===best.value&&kept.length>best.count)||
    (value===best.value&&kept.length===best.count&&risk.pct>best.speed)){
   best={ids:retainedIds,value,count:kept.length,speed:risk.pct,weight:risk.weight};
  }
 }
 if(!best)return null;
 const discard=run.loot.filter(v=>!best.ids.has(v.tid));
 if(!discard.length)return null;
 return {targetPct,beforePct:before.pct,afterPct:best.speed,
  beforeWeight:before.weight,afterWeight:best.weight,
  beforeBase:lootBaseTotal(run.loot),keptBase:best.value,
  lostWeight:lootWeightTenths(discard),lostBase:lootBaseTotal(discard),
  protectedCount:lockedRows.length,discard,dropTids:new Set(discard.map(v=>v.tid))};
}
function v5CargoPreservationPlanHTML(plan=v5CargoPreservationPlan()){
 if(run?.mapVersion!==5||!run.loot?.length||v5CargoRisk().pct>=70)return '';
 if(!plan)return '<p class="exp-pause-note exp-v5-preserve-unavailable">'+
  '安全ポーチの保護品を維持したまま移動速度70%以上にする整理案はありません。'+
  '保護品は自動で外しません。</p>';
 return '<details class="exp-v5-preserve-plan" data-target-speed="'+plan.targetPct+'">'+
  '<summary>価値を守る重量整理案：移動'+plan.beforePct+'% → '+plan.afterPct+
  '% ／ 候補'+plan.discard.length+'点（整理するかは自由）</summary>'+
  '<p class="exp-v5-preserve-stats">捨てる合計 '+formatWeight(plan.lostWeight)+
  'kg・売却基準 '+lootCurrency(plan.lostBase)+' ／ 残る財宝の売却基準 '+
  lootCurrency(plan.keptBase)+'（整理前 '+lootCurrency(plan.beforeBase)+'）。'+
  '目標は移動速度'+plan.targetPct+'%以上です。</p>'+
  '<ol class="exp-v5-preserve-list" aria-label="任意の重量整理候補一覧">'+plan.discard.map(v=>
   '<li><div class="exp-v5-preserve-line"><span><strong>'+escapeHTML(item(v.id)?.name||v.id)+'</strong>'+
   '<small>'+formatWeight(weightTenths(v.id))+'kg・失う売却基準 '+
   lootCurrency(lootBaseValue(v))+'</small></span>'+
   '<button type="button" data-explore="preserve-find" data-tid="'+v.tid+
   '" aria-label="'+escapeHTML(item(v.id)?.name||v.id)+'の捨てるボタンを戦利品欄で探す">'+
   '戦利品欄へ</button></div></li>').join('')+'</ol>'+
  '<p class="exp-v5-preserve-warning">これは保持できる売却基準価値の試算で、実売却額・生還・必要時間の保証ではありません。'+
  '🔒安全ポーチの保護品は候補から除外。提案を全部捨てる必要はなく、判断は自分でできます。<strong>ここでは何も捨てません。</strong>'+
  '必要な品だけ下の戦利品欄で一つずつ「捨てる」→4秒以内に「確認」を押してください。'+
  '財宝を捨てると戻せず、残りの候補は再計算されます。</p></details>';
}
// R6.10's optional one-item trade-off now includes theoretical return-time
// improvement. This has no RNG, automatic discard or checkpoint fields and
// runs in the pause menu only, never on an animation frame.
function v5JettisonAdvice(){
 if(run?.mapVersion!==5||!run.loot?.length)return null;
 const limit=run.stats.weightLimit;
 const beforeFactor=carrySpeedFactor(run.loot,limit);
 const oldPct=Math.round(beforeFactor*100);
 const route=v5JettisonReturnDistance();
 const baseSpeed=run.stats.speed*TILED_BALANCE.playerSpeedFactor;
 const seconds=factor=>route?Math.ceil(route.distancePx/Math.max(1,baseSpeed*factor)):null;
 const beforeSeconds=seconds(beforeFactor);
 const protectedIds=new Set(run.safeIds||[]);
 const candidates=[];
 for(let i=0;i<run.loot.length;i++){
  const row=run.loot[i];
  if(protectedIds.has(row.tid))continue;
  const proposed=run.loot.filter((_,j)=>j!==i);
  const nextFactor=carrySpeedFactor(proposed,limit);
  const nextPct=Math.round(nextFactor*100);
  const gain=nextPct-oldPct;
  if(gain<2)continue;
  const afterSeconds=seconds(nextFactor);
  candidates.push({index:i,tid:row.tid,name:item(row.id)?.name||row.id,
   beforePct:oldPct,afterPct:nextPct,gain,
   lostWeight:weightTenths(row.id),lostBase:lootBaseValue(row),
   beforeSeconds,afterSeconds,savedSeconds:route?Math.max(0,beforeSeconds-afterSeconds):null,
   routeBasis:route?.basis||null});
 }
 // When at least one real time difference is visible at THIS distance, rank
 // by reference-value sacrifice per theoretical second recovered. Otherwise
 // preserve R6.10's value-per-speed-point policy (e.g. when next to the exit).
 const byTime=candidates.filter(a=>a.savedSeconds>0);
 const pool=byTime.length?byTime:candidates;
 pool.sort((a,b)=>{
  const aUnit=byTime.length?a.savedSeconds:a.gain;
  const bUnit=byTime.length?b.savedSeconds:b.gain;
  return a.lostBase/aUnit-b.lostBase/bUnit||
   bUnit-aUnit||a.lostBase-b.lostBase||a.index-b.index;
 });
 return pool[0]||null;
}
function v5JettisonAdviceHTML(a=v5JettisonAdvice()){
 if(!a)return '';
 const time=a.savedSeconds>0?
  'この位置の'+a.routeBasis+'で、移動だけの理論下限は約'+a.beforeSeconds+'秒 → '+
   a.afterSeconds+'秒（'+a.savedSeconds+'秒短縮）。':
  a.savedSeconds===0?
   'この位置では移動時間の理論下限は秒単位で短縮しません。':
   '現在の出口経路を計算できないため、帰還時間の短縮は表示しません。';
 const travelCaveat=run.undergroundEntered?
  '実際の敵・戦闘・曲がる際の操作時間・立ち止まりは含みません。':
  '壁や曲がり角の迂回・敵・戦闘・操作時間は含みません。';
 return '<p class="exp-pause-note exp-v5-jettison-note" data-risk="tradeoff"><strong>重量調整の候補（自動では捨てません）</strong>：'+escapeHTML(a.name)+
  'を1点捨てると移動速度 '+a.beforePct+'% → '+a.afterPct+'%（+'+a.gain+'ポイント）。'+
  '失うのは '+formatWeight(a.lostWeight)+'kg・売却基準 '+lootCurrency(a.lostBase)+'。'+
  time+' '+travelCaveat+'必要なら下の戦利品欄から選んでください。'+
  '捨てた財宝は戻せず、経路や生還の安全を保証するものではありません。'+
  '<button type="button" class="exp-jettison-find" data-explore="jettison-find">候補を一覧で確認</button></p>';
}
// R5.72: information-only escape stakes. No new RNG, enemy behavior or save fields.
function v5ExtractionStakes(){
 if(run?.mapVersion!==5)return null;
 const safe=new Set(run.safeIds||[]);
 const rare=(run.loot||[]).filter(v=>['SSR','UR','EX'].includes(item(v.id)?.rarity));
 const unsecured=rare.filter(v=>!safe.has(v.tid));
 const protectedRare=rare.length-unsecured.length;
 const exposedValue=lootBaseTotal(unsecured);
 const route=run.vaultHatchUsed?vaultLayout()?.escapeRoute:null;
 let progress=null;
 if(route?.length>1){
  let nearest=0,best=Infinity;
  for(let i=0;i<route.length;i++){
   const d=(route[i].x-run.player.x)**2+(route[i].y-run.player.y)**2;
   if(d<best){best=d;nearest=i}
  }
  // A and B share an authored route trunk. This is a POSITION GUIDE only,
  // not a safe ETA, obstacle-free path or an estimate of guard encounters.
  progress=Math.round(nearest/(route.length-1)*100);
 }
 return {unsecuredCount:unsecured.length,protectedRare,exposedValue,
  pouchFree:Math.max(0,SAFE_POUCH_CAP-safe.size),progress};
}
function lootOrder(){
 if(!run)return [];
 const mode=run.lootSort||'value';
 return run.loot.map((v,i)=>({v,i})).sort((a,b)=>{
  if(mode==='recent')return b.i-a.i;
  if(mode==='weight')return weightTenths(b.v.id)-weightTenths(a.v.id)||lootBaseValue(b.v)-lootBaseValue(a.v)||a.i-b.i;
  const av=lootBaseValue(a.v)/Math.max(1,weightTenths(a.v.id));
  const bv=lootBaseValue(b.v)/Math.max(1,weightTenths(b.v.id));
  return bv-av||lootBaseValue(b.v)-lootBaseValue(a.v)||a.i-b.i;
 });
}
function lootSortControls(){
 if(run?.mapVersion!==5)return '';
 const mode=run.lootSort||'value';
 return '<div class="exp-loot-sort" role="group" aria-label="戦利品の並べ替え">'+
  [['value','価値/kg順'],['weight','重い順'],['recent','入手順']].map(([id,label])=>
   '<button type="button" data-explore="bag-sort" data-sort="'+id+'" aria-pressed="'+(mode===id)+'">'+label+'</button>').join('')+'</div>';
}
function lootAutoProtectButton(){
 if(run?.mapVersion!==5)return '';
 const available=Math.max(0,SAFE_POUCH_CAP-(run.safeIds||[]).length);
 return '<button type="button" class="exp-auto-protect" data-explore="auto-protect"'+(available?'':' disabled')+'>'+
  '🔒 空き枠に高額品を保護'+(available?'（残り'+available+'）':'（満杯）')+'</button>';
}
function lootRowsV5(candidateTid=null,preserveTids=null){
 const protectedIds=new Set(run.safeIds||[]);
 return lootOrder().map(({v,i})=>{
  const it=item(v.id),safe=protectedIds.has(v.tid),value=lootBaseValue(v),weight=weightTenths(v.id);
  // R6.78: label only the suggested unprotected item in the paused list.
  const suggested=!safe&&candidateTid!==null&&candidateTid===v.tid;
  const planned=!safe&&preserveTids?.has(v.tid)===true;
  const density=weight>0?lootCurrency(value/(weight/10)):'—';
  return '<div class="exp-loot-item exp-loot-valued'+(safe?' exp-protected':'')+
   (suggested?' exp-jettison-candidate':'')+(planned?' exp-preserve-candidate':'')+'"'+
   (suggested?' data-jettison-candidate="true"':'')+
   (planned?' data-preserve-candidate="'+v.tid+'"':'')+
   ((suggested||planned)?' tabindex="-1" role="group" aria-label="'+
    escapeHTML(it.name)+(planned?'：価値優先の整理候補':'：重量調整の候補')+'"':'')+'>'+
   '<img src="'+it.image+'" alt=""><span><b>'+escapeHTML(it.name)+'</b>'+
   '<small>'+escapeHTML(it.rarity)+'・'+QNAME[v.q]+' ／ '+formatWeight(weight)+'kg</small>'+
   '<small>売却基準 '+lootCurrency(value)+' ／ 価値/kg '+density+'</small>'+
   (suggested?'<small class="exp-jettison-marker">重量調整候補・破棄は自分で判断</small>':'')+
   (planned?'<small class="exp-preserve-marker">価値優先の整理候補・自動破棄なし</small>':'')+'</span>'+
   '<button type="button" class="exp-safe-toggle" data-explore="protect" data-i="'+i+'" data-tid="'+v.tid+'" aria-pressed="'+safe+'" aria-label="'+escapeHTML(it.name)+(safe?'の保護を解除':'を安全ポーチに保護')+'">'+(safe?'🔒':'保護')+'</button>'+
   '<button type="button" data-explore="drop" data-i="'+i+'" data-tid="'+v.tid+'"'+
   ' aria-label="'+escapeHTML(it.name)+(safe?
    'は安全ポーチに保護中。捨てると財宝自体が失われ、保護枠が1枠空く。確認画面あり':
    'を捨てる（確認が必要）')+'">'+(safe?'🔒捨てる':'捨てる')+'</button></div>';
 }).join('')||'<p>まだ戦利品はありません</p>';
}

// R5.8: four approved, corner-bracket-free sprites in one transparent WebP.
 // Atlas coordinates: wood closed(0,0) / open(0,96);
 // iron closed(96,0) / open(96,96). The box base remains bottom-aligned.
const CHEST_ATLAS_SRC='assets/exploration/chest_atlas_r58.webp';
const CHEST_SPRITE_SIZE=96;
function chestAsset(){return CHEST_ATLAS_SRC}
function preload(){
 if(images[CHEST_ATLAS_SRC])return;
 const img=new Image();img.src=CHEST_ATLAS_SRC;images[CHEST_ATLAS_SRC]=img;
}
function pickWeighted(rows,weight){
 let total=0;
 for(const row of rows)total+=Math.max(0,weight(row));
 if(total<=0)return rows[0]||null;
 let roll=Math.random()*total;
 for(const row of rows){roll-=Math.max(0,weight(row));if(roll<0)return row}
 return rows[rows.length-1]||null;
}
function chooseLoot(type,areaId=DEFAULT_AREA){
 const weights=[4300,2800,1700,900,245,50,5];
 let tier=pickWeighted(weights.map((_,i)=>i),i=>weights[i]);
 if(!Number.isInteger(tier))tier=0;
 const rarity=RARITY[clamp(tier+(type===3?1:0),0,RARITY.length-1)];
 let pool=ITEMS.filter(it=>!it.v2Only&&it.rarity===rarity);
 if(!pool.length)pool=ITEMS.filter(it=>!it.v2Only);
 const area=areaProfile(areaId);
 const picked=pickWeighted(pool,it=>area.groupWeights[it.group]||1);
 return {id:picked.id,q:quality(picked.rarity)};
}
// R5.54: risk/reward is tied to the authored V5 supply grade, not merely the
// graphical chest model. Yellow still has an exceptionally rare UR jackpot;
// violet vaults are lucrative on average, but SSR+ is never guaranteed.
// Order: N, C, R, SR, SSR, UR, EX. Each profile totals 1000.
const V5_SUPPLY_WEIGHTS=Object.freeze({
 standard:Object.freeze([490,310,150,37,11,2,0]),
 mid:Object.freeze([220,310,260,158,46,6,0]),
 high:Object.freeze([55,115,210,340,225,52,3]),
 ultra:Object.freeze([20,45,100,280,350,170,35])
});
function v5SsrPlusPercent(tier){
 const weights=V5_SUPPLY_WEIGHTS[tier]||V5_SUPPLY_WEIGHTS.standard;
 // Round at one decimal place so odds shown in the map match stable test/UI text.
 return Math.round(weights.slice(4).reduce((sum,v)=>sum+v,0)/weights.reduce((sum,v)=>sum+v,0)*1000)/10;
}
// R5.78: only the grade is public before opening. The reveal uses sealed
// remaining contents and never consumes RNG, re-rolls or changes saved loot.
function v5CacheGrade(tier){
 return {standard:'一般物資',mid:'中級物資',high:'高級物資',ultra:'最上位物資'}[tier]||'一般物資';
}
function v5CacheReveal(c){
 const rewards=Array.isArray(c?.contents)?c.contents:[];
 const rare=rewards.filter(v=>['SSR','UR','EX'].includes(item(v.id)?.rarity));
 const top=rewards.reduce((best,v)=>{
  const rarity=item(v.id)?.rarity;
  return RARITY.indexOf(rarity)>RARITY.indexOf(best)?rarity:best;
 },'N');
 return {count:rewards.length,rareCount:rare.length,top,
  value:lootBaseTotal(rewards),weight:lootWeightTenths(rewards)};
}
// R6.02: expose only authored cache grades and investigation progress.
// Never inspect sealed reward IDs, quality or RNG while scouting rooms.
function v5RoomSupplyLedger(layout=vaultLayout()){
 if(run?.mapVersion!==5||!layout)return [];
 const rows=(layout.themeZones||[]).map(z=>({name:z.name,style:z.style,
  unopened:0,openedWithLoot:0,cleared:0,
  tierCounts:{standard:0,mid:0,high:0,ultra:0}}));
 const byName=new Map(rows.map(v=>[v.name,v]));
 for(const c of run.containers||[]){
  const name=layout.themeAt(c);
  let row=byName.get(name);
  if(!row){
   row={name,style:'corridor',unopened:0,openedWithLoot:0,cleared:0,
    tierCounts:{standard:0,mid:0,high:0,ultra:0}};
   rows.push(row);byName.set(name,row);
  }
  if(!Array.isArray(c.contents)||c.contents.length===0)row.cleared++;
  else if(c.opened)row.openedWithLoot++;
  else{
   row.unopened++;
   const tier=layout.supplyTierForContainer(c);
   row.tierCounts[tier]=(row.tierCounts[tier]||0)+1;
  }
 }
 return rows;
}
function v5RoomLedgerHTML(layout){
 if(run?.mapVersion!==5)return '';
 const rows=v5RoomSupplyLedger(layout),current=layout.themeAt(run.player);
 const count=rows.reduce((total,r)=>total+r.unopened,0);
 const tags=[['ultra','赤金'],['high','紫'],['mid','青'],['standard','黄']];
 return '<section class="exp-v5-room-ledger" aria-label="区画別の物資調査状況">'+
  '<h3>区画別の探索台帳 <small>未調査 '+count+'か所</small></h3>'+
  '<p>表示するのは物資の配置・等級だけ。未開封の中身やレア確定数は分かりません。</p>'+
  '<div class="exp-v5-room-ledger-list">'+rows.map(r=>{
   const grades=tags.filter(([grade])=>r.tierCounts[grade]).map(([grade,label])=>label+' '+r.tierCounts[grade]).join(' / ');
   return '<div class="exp-v5-room-ledger-row" data-current="'+(r.name===current?'true':'false')+'">'+
    '<strong>'+escapeHTML(r.name)+'</strong>'+
    '<span>未調査 '+r.unopened+' ／ 開封済・残あり '+r.openedWithLoot+' ／ 回収済 '+r.cleared+'</span>'+
    '<small>'+(grades?'未調査物資：'+grades:'未調査物資なし')+'</small></div>';
  }).join('')+'</div></section>';
}
// R6.11 Phase 3: tactical choice summary, based ONLY on authored cache grades
// and the existing open/cleared flags. Never inspect sealed reward IDs or rolls.
// These are three optional objectives, NOT measured win-rate/ETA estimates.
function v5ApproachPlans(layout,active=run){
 if(!layout?.authoredContainers)return [];
 const live=active?.mapVersion===5&&layout===mapFor(5)?active:null;
 const containers=live?.containers||layout.authoredContainers;
 // Static B1 geometry is cached per Tiled layout and reads authored grades,
 // never the sealed rewards inside each cache.
 const access=layout.isBasement?window.TreasureReturnRoutes?.auditCacheAccess?.(layout):null;
 const accessById=new Map((access?.rows||[]).map(row=>[row.id,row]));
 const defs=layout.isBasement?[
  {id:'ordinary',name:'地下の一般保管区',tiers:['standard','mid'],
   note:'通常物資と基礎素材。出口脇の青い補助物資は横道へ寄り道して回収する。'},
  {id:'archive',name:'封鎖資材庫',tiers:['high'],
   note:'高級物資と強化素材。通路の警備を避けて回収する。'},
  {id:'vault',name:'特別保管室',tiers:['ultra'],
   note:'赤金の物資は高報酬。重装警備を避け、地下出口へ帰還。'}
 ]:[
  {id:'ordinary',name:'通常回収',tiers:['standard','mid'],
   note:'金庫へ入らず北東出口へ。敵は巡回するので安全確定ではない。'},
  {id:'archive',name:'北西書庫',tiers:['high'],
   note:'高級物資を取りに寄り道。紫回収後は近くの巡回警備が強まる。'},
  {id:'vault',name:'南東金庫',tiers:['ultra'],
   note:'警備室の鍵が必要。入場後は入口封鎖、非常ハッチ後は警報帰還。'}
 ];
 return defs.map(def=>{
  const group=containers.filter(c=>def.tiers.includes(layout.supplyTierForContainer(c)));
  const grades=def.tiers.map(tier=>({
   tier,amount:group.filter(c=>layout.supplyTierForContainer(c)===tier).length,
   ssrPlus:v5SsrPlusPercent(tier)
  }));
  const unopened=live?group.filter(c=>!c.opened&&c.contents.length>0).length:group.length;
  const openedWithLoot=live?group.filter(c=>c.opened&&c.contents.length>0).length:0;
  const cleared=live?group.filter(c=>c.contents.length===0).length:0;
  const paths=group.map(c=>accessById.get(c.id));
  const known=!!group.length&&paths.every(p=>p&&p.entrySteps!==null&&
   p.exitSteps!==null&&p.nearbyPatrols!==null);
  const spatial=known?{
   entryMin:Math.min(...paths.map(p=>p.entrySteps)),
   entryMax:Math.max(...paths.map(p=>p.entrySteps)),
   exitMin:Math.min(...paths.map(p=>p.exitSteps)),
   exitMax:Math.max(...paths.map(p=>p.exitSteps)),
   patrolClose:paths.filter(p=>p.nearbyPatrols>0).length,
   cacheCount:paths.length
  }:null;
  let state='未出撃';
  if(live){
   if(live.vaultHatchUsed)state='警報帰還中：寄り道できません';
   else if(live.vaultSealed)state='金庫に入場済み：非常ハッチへ';
   else if(def.id==='vault')state=layout.isBasement?'特別保管室への寄り道':live.hasKeycard?'カードキー所持':'カードキー未取得';
   else state=unopened+openedWithLoot?'選択可能':'物資回収済み';
  }
  return {...def,total:group.length,unopened,openedWithLoot,cleared,grades,state,spatial};
 });
}
// R6.67: Make the real B1 U08-vs-U09 entry choice legible. The counts
// come from the SAME authored Tiled passability audit as other planning
// summaries. Cache grades are public; sealed contents, enemy positions,
// paths taken after combat and survival predictions are NEVER inspected.
function v5B1CacheChoiceHTML(layout,live=null){
 if(!layout?.isBasement)return '';
 const audit=window.TreasureReturnRoutes?.auditCacheAccess?.(layout);
 if(!audit?.rows)return '';
 const rows=[{id:'tiled-loot-11',label:'U09・出口寄りの青物資',plan:'ordinary'},
  {id:'tiled-loot-10',label:'U08・奥の赤金物資',plan:'vault'}].map(def=>{
  const distance=audit.rows.find(v=>v.id===def.id);
  const c=(live?.containers||layout.authoredContainers||[]).find(v=>v.id===def.id);
  if(!distance||!c||distance.entrySteps===null||distance.exitSteps===null)return null;
  const tier=layout.supplyTierForContainer(c);
  const expected=def.id==='tiled-loot-11'?'mid':'ultra';
  if(tier!==expected)return null;
  const progress=live?(c.opened?(c.contents?.length?'開封済・回収途中':'回収済み'):'未開封'):'配置情報';
  return '<div class="exp-v5-plan-row" data-cache="'+def.id+'" data-plan="'+def.plan+'">'+
   '<strong>'+def.label+'</strong><span>'+progress+
   ' ／ B1入口→箱 '+distance.entrySteps+'マス ／ 箱→出口 '+distance.exitSteps+'マス</span></div>';
 }).filter(Boolean);
 if(rows.length!==2)return '';
 return '<div class="exp-v5-b1-cache-choice" aria-label="地下B1の個別物資の距離比較">'+
  '<h3>地下で何を狙う？ 出口までの距離を比較</h3>'+
  '<p>入口・出口からの最短マス数です。敵の巡回・荷物の速度低下・回収にかかる時間・'+
  '安全は含みません。未開封の中身や報酬額は表示しません。</p>'+
  '<div class="exp-v5-plan-list">'+rows.join('')+'</div></div>';
}
function v5ApproachChoicesHTML(layout,active=run){
 const plans=v5ApproachPlans(layout,active);
 if(!plans.length)return '';
 const live=active?.mapVersion===5&&layout===mapFor(5)?active:null;
 const gradeLabels={standard:'黄',mid:'青',high:'紫',ultra:'赤金'};
 return '<section class="exp-v5-plan-compare" aria-label="通常回収・北西書庫・南東金庫の攻略方針比較">'+
  '<h3>3つの探索方針</h3>'+
  '<p>物資の公開等級と鍵・警報条件を比較します。SSR以上の確率は<strong>1点ごと</strong>で、回収品・生還を保証しません。'+
  '危険度と所要時間は実機での検証前です。'+
  (layout.isBasement?'地下距離は実通路の最短タイル数（48px/マス）。'+
   '巡回近接は保管地点から固定巡回軌道120px以内の拠点数で、敵の現在位置・発見率ではありません。':'')+
  '</p>'+
  '<div class="exp-v5-plan-list">'+plans.map(p=>{
   const gradeLine=p.grades.filter(g=>g.amount).map(g=>
    gradeLabels[g.tier]+g.amount+'か所（SSR以上 '+g.ssrPlus.toFixed(1)+'%／点）').join('、');
   const progress=live?'未開封 '+p.unopened+' ／ 開封・残あり '+p.openedWithLoot+' ／ 回収済 '+p.cleared:
    '配置 '+p.total+'か所';
   return '<div class="exp-v5-plan-row" data-plan="'+p.id+'">'+
    '<strong>'+p.name+'</strong><span>'+progress+'</span>'+
    '<small>'+gradeLine+'</small>'+
    (p.spatial?'<small class="exp-v5-risk-lane">入口→物資：'+p.spatial.entryMin+'～'+
     p.spatial.entryMax+'マス / 物資→出口：'+p.spatial.exitMin+'～'+
     p.spatial.exitMax+'マス / 固定巡回120px以内 '+p.spatial.patrolClose+'/'+
     p.spatial.cacheCount+'か所</small>':'')+
    '<small>'+p.note+'</small>'+
    (live?'<em>'+p.state+'</em>':'')+'</div>';
  }).join('')+'</div>'+v5B1CacheChoiceHTML(layout,live)+'</section>';
}
// New mall loot is sealed before the sortie checkpoint, never on opening.
function containerReward(kind,theme,supplyTier,mapVersion=4){
 const all={
  shelf:[480,320,170,27,3,0,0],locker:[360,320,240,65,13,2,0],
  crate:[400,330,200,58,10,2,0],register:[420,310,210,52,7,1,0],
  wood:[240,270,310,140,35,5,0],iron:[100,160,290,335,95,19,1],
  safe:[65,130,255,365,145,38,2]
 };
 // Preserve V4's existing drop tables. Only V5 uses the authored
 // yellow/blue/violet risk ladder, regardless of shelf/locker/safe artwork.
 let weights=mapVersion===5?
  (V5_SUPPLY_WEIGHTS[supplyTier]||V5_SUPPLY_WEIGHTS.standard):all[kind];
 if(mapVersion!==5&&supplyTier==='mid'&&(kind==='iron'||kind==='safe')){
  // Nearer iron caches are blue, not guaranteed violet-class vaults.
  weights=[255,300,290,125,25,5,0];
 }else if(mapVersion!==5&&supplyTier==='standard'){
  // Even yellow supplies retain a tiny UR jackpot chance.
  weights=weights.map((v,i)=>i===5?Math.max(1,v):v);
 }
 const tier=pickWeighted(weights.map((_,i)=>i),i=>weights[i]);
 const pool=ITEMS.filter(it=>!it.v2Only&&it.rarity===RARITY[tier]);
 const themes={sports:/バット|竹刀|木刀|スポーツ|シューズ|防具/,
  hardware:/ハンマー|レンチ|チェーンソー|スコップ|チェーン|工具/,
  clinic:/薬|医療|包帯|マスク/,jewelry:/宝石|ダイヤ|指輪|ペンダント|冠|金/,
  food:/缶詰|フライパン|食品|調理/,appliance:/家電|電動|炊飯器/,
  office:/時計|紙|ロープ/,storage:/リュック|工具|ロープ/};
 const regex=themes[theme],picked=pickWeighted(pool.length?pool:ITEMS,it=>regex&&regex.test(it.name+' '+it.category)?4:1);
 return {id:picked.id,q:quality(picked.rarity)};
}
function createMallContainers(layout){
 const mapVersion=(layout===MallV5||layout===MallBasement||layout===ResearchV5||layout===ResearchDeepV5)?5:4;
 return layout.rollContainers().map(c=>{
  const spec=layout.types[c.kind],n=spec.min+Math.floor(Math.random()*(spec.max-spec.min+1));
  const tier=layout.supplyTierForContainer?layout.supplyTierForContainer(c):undefined;
  return {...c,contents:Array.from({length:n},()=>containerReward(c.kind,c.theme,tier,mapVersion))};
 });
}
function nearContainer(){return (run?.containers||[]).filter(c=>c.contents.length&&distance(c,run.player)<INTERACT_RANGE&&
  (run.mapVersion!==5||canSeeBetween(run.player,c))).sort((a,b)=>distance(a,run.player)-distance(b,run.player))[0]||null}
// R6.12: an optional one-way basement sortie INSIDE the same raid. The key
// is always obtainable in the surface's central security/corridor area; no
// paid item, rare roll, item duplication or combat skip is required.
function nearBasementKey(){
 const key=basementKeyMarker();
 return !!(key&&run?.mapVersion===5&&!run.undergroundEntered&&!run.basementKeyTaken&&
  distance(run.player,key)<INTERACT_RANGE);
}
function nearBasementDoor(){
 const door=basementDoorMarker();
 return !!(door&&run?.mapVersion===5&&!run.undergroundEntered&&
  distance(run.player,door)<INTERACT_RANGE);
}
function enterBasement(){
 if(!run||run.mapVersion!==5||run.undergroundEntered||run.paused||run.status!=='playing')return false;
 // R6.40: the transition itself enforces actual proximity. The action UI
 // already checks it, but calling this helper directly must never bypass the
 // surface route, its patrols or the five-minute raid clock.
 if(!nearBasementDoor())return false;
 if(!run.basementKeyTaken){notify(run.campaignStage===1?'深部認証キーが必要。実験研究棟を探してください':'地下保管庫の鍵が必要。中央の保安区画を探してください');return true}
 const deep=deepLayout();
 if(!deep){notify('深部の地形を読み込めません。'+(run.campaignStage===1?researchDeepError:basementLoadError)+' 地上から脱出できます');return true}
 if(remaining()<=0)return false;
 // R6.41: an actual 1F-to-B1 run can already exceed carrying capacity.
 // Only an OVERLOADED player is asked before committing to the one-way
 // transition. Rejecting the warning consumes the button tap, without
 // sealing B1 loot, resetting patrols, granting time or modifying cargo.
 const baggage=v5CargoRisk();
 if(baggage.over>0&&typeof window.confirm==='function'){
  // Native confirm() freezes input/AI while the player's decision is pending.
  // Exclude that blocked wall time from the shared five-minute raid clock,
  // just like the existing pause screen. No new persistent timer field.
  const askedAt=Date.now();
  const go=window.confirm(
   '地下進入前の荷物確認：すでに '+formatWeight(baggage.over)+'kg 超過、移動速度 '+
   baggage.pct+'%です。\n地下は一方通行で地上に戻れません。'+
   '追加の財宝を拾うとさらに減速し、失敗時は未保護の戦利品を失います。\n'+
   '荷物を整理せず、このまま地下へ進みますか？'
  );
  run.start+=Math.max(0,Date.now()-askedAt);
  if(!go){
   notify('地下への進入を取りやめました。バッグで荷物を整理してから再挑戦できます');
   return true;
  }
 }
 // Explicit one-way transition: preserve collected loot, safety pouch, stats,
 // gear exposure and the SAME run id. Seal new caches once before checkpoint.
 const containers=createMallContainers(deep);
 run.undergroundEntered=true;
 run.containers=containers;
 run.enemies=[];
 run.pendingGuardPosts=deep.guardPosts.map(p=>p.id);
 run.visitedRooms=[deep.roomAt(deep.start)];
 run.exitId=deep.fixedExit.id;
 run.player.x=deep.start.x;run.player.y=deep.start.y;
 run.player.invuln=0;
 run.duration=FACILITY_DURATION+120; // one-time +120; never on reload/door taps
 run.lootOpenId=null;run.showMap=false;run.mapDirect=false;run.mapZoom=1;
 v5B1RouteView='current'; // fresh B1 visit starts with actionable current-position route
 run.joy={x:0,y:0};run.steer={x:0,y:0};
 if(stickVisual.release)stickVisual.release();
 useWorld(5);
 activateFacilityGuardPosts();
 notify(run.campaignStage===1?'🔓隔離研究区画へ侵入。残り時間+120秒！専用出口へ':'🔓地下保管庫へ侵入。残り時間+120秒！地下出口から脱出せよ');
 saveRunCheckpoint(true);
 render();
 return true;
}
function useBasementInteraction(){
 if(run?.mapVersion!==5||run.undergroundEntered||run.paused||run.status!=='playing')return false;
 if(nearBasementDoor())return enterBasement();
 if(nearBasementKey()){
  run.basementKeyTaken=true;
  notify(run.campaignStage===1?'深部認証キーを入手。南東の隔離区画入口へ':'地下保管庫の鍵を入手。中央通路南側の地下入口へ');
  saveRunCheckpoint(true);updateHUD(true);return true;
 }
 return false;
}
// R5.56: the keycard and emergency hatch are authored Tiled map interactions,
// independent of random loot, and persist across checkpoint restores.
function vaultLayout(){return run?.mapVersion===5?mapFor(5):null}
function nearVaultKeycard(){
 const key=vaultLayout()?.vaultKeycard;
 return key&&!run.hasKeycard&&distance(key,run.player)<INTERACT_RANGE?key:null;
}
function nearVaultGate(){
 const gate=vaultLayout()?.vaultGate;
 return gate&&distance(gate,run.player)<INTERACT_RANGE?gate:null;
}
function nearVaultHatch(){
 const hatch=vaultLayout()?.vaultHatch;
 return hatch&&!run.vaultHatchUsed&&distance(hatch,run.player)<INTERACT_RANGE?hatch:null;
}
function useVaultInteraction(){
 if(run?.mapVersion!==5||run.paused||run.status!=='playing')return false;
 const key=nearVaultKeycard();
 if(key){
  run.hasKeycard=true;
  notify('🔑マスターカードキーを入手！右下の最上位金庫へ向かおう');
  saveRunCheckpoint(true);updateHUD(true);return true;
 }
 const hatch=nearVaultHatch();
 if(hatch){
  if(!run.vaultSealed){notify('非常ハッチは最上位金庫への入場後に利用できます');return true}
  run.vaultHatchUsed=true;run.vaultAlarm=true;
  run.player.x=hatch.landing.x;run.player.y=hatch.landing.y;
  // R5.57: escape side passages seal only after this one-way hatch is used.
  run.joy={x:0,y:0};run.steer={x:0,y:0};
  // Older checkpoints can predate the new alarm-only guard posts.
  for(const post of vaultLayout().guardPosts.filter(p=>p.alarmOnly)){
   if(!run.pendingGuardPosts.includes(post.id)&&
    !run.enemies.some(e=>Math.hypot(e.homeX-post.x,e.homeY-post.y)<4))run.pendingGuardPosts.push(post.id);
  }
  activateFacilityGuardPosts();
  notify(run.escapeVariant==='cover'?'🚨警報！帰還通路に隠れ場所あり。警備をかいくぐれ！':'🚨警報！完全一本道の警備通路を突破して脱出せよ！');
  saveRunCheckpoint(true);updateHUD(true);return true;
 }
 const gate=nearVaultGate();
 if(gate){
  if(run.vaultSealed){notify('⛔入場した扉は完全封鎖。金庫室の非常ハッチを使ってください');return true}
  if(!run.hasKeycard){notify('🔒カードキーが必要。中央の警備室に保管されています');return true}
  if(!run.vaultUnlocked){
   run.vaultUnlocked=true;
   notify('🔓カード認証成功。通過すると入口が閉まります');
   saveRunCheckpoint(true);
  }else notify('扉は開いています。通過すると封鎖されます');
  updateHUD(true);return true;
 }
 return false;
}
function sealVaultOnEntry(){
 if(run?.mapVersion!==5||!run.vaultUnlocked||run.vaultSealed)return;
 const gate=vaultLayout()?.vaultGate;
 if(!gate)return;
 if(run.player.x>gate.x+gate.tileSize/2+12 &&
  Math.abs(run.player.y-gate.y)<gate.tileSize*1.5){
  run.vaultEntered=true;run.vaultSealed=true;
  notify('⛔金庫入口が閉鎖！帰還は東側の非常ハッチから');
  saveRunCheckpoint(true);
 }
}
// R5.4: a small checkpoint is stored in the same IndexedDB metadata as the merchant save.
// The final claim and the claim marker are committed atomically in bank().
const CHECKPOINT_INTERVAL_MS=3000;
function rewardValid(v){
 return !!(v&&ITEM_BY_ID.has(v.id)&&Number.isInteger(v.q)&&v.q>=0&&v.q<QNAME.length);
}
function pointValid(v,w=WORLD.w,h=WORLD.h){
 return !!(v&&Number.isFinite(v.x)&&Number.isFinite(v.y)&&v.x>=0&&v.y>=0&&v.x<=w&&v.y<=h);
}
function directionValid(v){return !!(v&&Number.isFinite(v.x)&&Number.isFinite(v.y)&&Math.hypot(v.x,v.y)>.01&&Math.hypot(v.x,v.y)<1.1)}
function validCheckpoint(c){
 if(!c||c.v!==1||c.status!=='playing'||typeof c.id!=='string'||c.id.length>96||!c.id)return false;
 if(c.campaignStage!==undefined&&(![0,1].includes(c.campaignStage)||c.mapVersion!==5))return false;
 if(c.campaignStage===1&&(c.hasKeycard||c.vaultUnlocked||c.vaultEntered||c.vaultSealed||c.vaultHatchUsed||c.vaultAlarm||!window.TreasureCampaign?.canDeploy(state.campaign,1)))return false;
 if(!Number.isFinite(c.remaining)||c.remaining<0||c.remaining>(c.mapVersion>=4?FACILITY_DURATION+(c.undergroundEntered?120:0):DURATION))return false;
 if(c.mapVersion>=4&&c.timeLimitVersion!==undefined&&c.timeLimitVersion!==1)return false;
 const layout=checkpointLayout(c),indoor=c.mapVersion>=2&&c.mapVersion<=5;
 if(c.mapVersion!==undefined&&c.mapVersion!==2&&c.mapVersion!==3&&c.mapVersion!==4&&c.mapVersion!==5)return false;
 if(indoor&&(!layout||!layout.validContainers(c.containers,rewardValid)))return false;
 if(c.mapVersion>=3&&(!Number.isFinite(c.elapsedSeconds)||c.elapsedSeconds<0||c.elapsedSeconds>86400||
   (c.visitedRooms!==undefined&&(!Array.isArray(c.visitedRooms)||c.visitedRooms.length>layout.rooms.length||
    new Set(c.visitedRooms).size!==c.visitedRooms.length||
    !c.visitedRooms.every(i=>Number.isInteger(i)&&i>=0&&i<layout.rooms.length)))))return false;
 if(c.mapVersion>=3&&c.exitId!==undefined&&(!layout?.exitById(c.exitId)))return false;
 if(c.mapVersion>=4&&c.pendingGuardPosts!==undefined){
  const allowed=new Set(layout?.guardPosts?.map(p=>p.id)||[]);
  if(!Array.isArray(c.pendingGuardPosts)||c.pendingGuardPosts.length>allowed.size||
   new Set(c.pendingGuardPosts).size!==c.pendingGuardPosts.length||
   !c.pendingGuardPosts.every(id=>typeof id==='string'&&allowed.has(id)))return false;
 }
 if(c.mapVersion===5){
  const bools=['hasKeycard','vaultUnlocked','vaultEntered','vaultSealed','vaultHatchUsed','vaultAlarm','basementKeyTaken','undergroundEntered'];
  if(bools.some(name=>c[name]!==undefined&&typeof c[name]!=='boolean'))return false;
  if(c.escapeVariant!==undefined&&!['strict','cover'].includes(c.escapeVariant))return false;
  if(c.vaultSealed&&!c.vaultUnlocked)return false;
  if(c.vaultHatchUsed&&!c.vaultSealed)return false;
  if(c.vaultAlarm&&!c.vaultHatchUsed)return false;
  if(c.undergroundEntered&&!c.basementKeyTaken)return false;
 }
 const bounds=layout||ORIGINAL_WORLD;
 if(!pointValid(c.player,bounds.w,bounds.h)||!Number.isFinite(c.player.hp)||c.player.hp<=0||!c.stats||c.stats.maxHp<1||c.stats.maxHp>5000)return false;
 if(!['attack','speed','capacity'].every(k=>Number.isFinite(c.stats[k])&&c.stats[k]>=0)||c.stats.capacity>50)return false;
 if(c.stats.weightLimit!==undefined&&(!Number.isFinite(c.stats.weightLimit)||c.stats.weightLimit<1||c.stats.weightLimit>100))return false;
 if(c.area!==undefined&&!Object.prototype.hasOwnProperty.call(MAP_PROFILES,c.area))return false;
 if(c.stats.weapons!==undefined&&(!Array.isArray(c.stats.weapons)||c.stats.weapons.length!==2||!c.stats.weapons.every(w=>w&&Number.isSafeInteger(w.uid)&&w.uid>=0&&typeof w.name==='string'&&w.name.length<=100&&Object.prototype.hasOwnProperty.call(WEAPON_STYLES,w.style)&&Number.isFinite(w.attack)&&w.attack>=0&&w.attack<=5000)))return false;
 if(indoor){if(!Array.isArray(c.chests)||c.chests.length!==0)return false}
 else if(!Array.isArray(c.chests)||c.chests.length!==CHEST_SPOTS.length||!c.chests.every((v,i)=>v&&v.i===i&&v.x===CHEST_SPOTS[i][0]&&v.y===CHEST_SPOTS[i][1]&&(v.type===CHEST_SPOTS[i][2]||v.type===LEGACY_CHEST_TYPES[i])&&typeof v.opened==='boolean'&&(v.ticket===undefined||typeof v.ticket==='boolean')&&rewardValid(v.reward)))return false;
 if(!Array.isArray(c.enemies)||c.enemies.length>20||!c.enemies.every(v=>pointValid(v,bounds.w,bounds.h)&&Number.isFinite(v.hp)&&v.hp>0&&v.hp<=1000&&(!v.kind||Object.prototype.hasOwnProperty.call(ENEMY_TYPES,v.kind))))return false;
 if(!Array.isArray(c.loot)||c.loot.length>(indoor?250:CHEST_SPOTS.length)||!c.loot.every(rewardValid))return false;
 const lootTokens=c.loot.map((row,i)=>row.tid===undefined?i+1:row.tid);
 if(lootTokens.some(tid=>!Number.isSafeInteger(tid)||tid<1)||new Set(lootTokens).size!==lootTokens.length)return false;
 if(c.riskUids!==undefined&&(!Array.isArray(c.riskUids)||c.riskUids.length>100||
  new Set(c.riskUids).size!==c.riskUids.length||
  !c.riskUids.every(uid=>Number.isSafeInteger(uid)&&uid>0)))return false;
 if(c.safeIds!==undefined&&(!Array.isArray(c.safeIds)||c.safeIds.length>SAFE_POUCH_CAP||
  new Set(c.safeIds).size!==c.safeIds.length||
  !c.safeIds.every(tid=>Number.isSafeInteger(tid)&&tid>0&&c.loot.some((row,i)=>(row.tid||i+1)===tid))))return false;
 if(c.lootSerial!==undefined&&(!Number.isSafeInteger(c.lootSerial)||c.lootSerial<1||c.lootSerial>1000))return false;
 if(!Number.isInteger(c.tickets)||c.tickets<0||c.tickets>1000)return false;
 if(!Number.isFinite(c.spawnAt)||!Number.isFinite(c.attackAt)||!Number.isInteger(c.weaponSlot)||![0,1].includes(c.weaponSlot))return false;
 return true;
}
function snapshotRun(){
 if(!run||run.status!=='playing')return null;
 return {
  v:1,status:'playing',id:run.id,area:run.area||DEFAULT_AREA,mapVersion:run.mapVersion>=2?run.mapVersion:undefined,
  ...(run.campaignStage===1?{campaignStage:1}:{}),
   containers:run.mapVersion>=2?run.containers.map(c=>({...c,contents:c.contents.map(v=>({...v}))})):undefined,
   elapsedSeconds:run.mapVersion>=3?raidElapsed():undefined,
   timeLimitVersion:run.mapVersion>=4?1:undefined,
   visitedRooms:run.mapVersion>=3?[...(run.visitedRooms||[])]:undefined,
   exitId:run.mapVersion>=3?run.exitId:undefined,
   pendingGuardPosts:run.mapVersion>=4?[...run.pendingGuardPosts]:undefined,
   savedAt:Date.now(),remaining:remaining(),
  player:{...run.player},stats:{...run.stats},
  chests:run.chests.map(c=>({...c,reward:{...c.reward}})),
  enemies:run.enemies.map(e=>({...e})),loot:run.loot.map(v=>({...v})),
  tickets:run.tickets,kills:run.kills,spawnAt:run.spawnAt,attackAt:run.attackAt,
  autoAttack:run.autoAttack,weaponSlot:run.weaponSlot,facing:{...run.facing},
  hasKeycard:run.mapVersion===5?!!run.hasKeycard:undefined,
  vaultUnlocked:run.mapVersion===5?!!run.vaultUnlocked:undefined,
  vaultEntered:run.mapVersion===5?!!run.vaultEntered:undefined,
  vaultSealed:run.mapVersion===5?!!run.vaultSealed:undefined,
  vaultHatchUsed:run.mapVersion===5?!!run.vaultHatchUsed:undefined,
  vaultAlarm:run.mapVersion===5?!!run.vaultAlarm:undefined,
  escapeVariant:run.mapVersion===5?run.escapeVariant:undefined,
   basementKeyTaken:run.mapVersion===5?!!run.basementKeyTaken:undefined,
   undergroundEntered:run.mapVersion===5?!!run.undergroundEntered:undefined,
  riskUids:[...(run.riskUids||[])],safeIds:[...(run.safeIds||[])],lootSerial:run.lootSerial||1
 };
}
function stageRunCheckpoint(){
 if(run&&run.status==='playing')state.exploreRun=snapshotRun();
}
function saveRunCheckpoint(force=false){
 if(!run||run.status!=='playing'||!storageReady||actionPersisting)return;
 const now=Date.now();
 if(!force&&now-lastCheckpointAt<CHECKPOINT_INTERVAL_MS)return;
 lastCheckpointAt=now;
 stageRunCheckpoint();
 save();
}
// Keep active V5 prototype saves intact when the authored caches move.
// Never re-roll sealed contents or the user's protected/collected inventory.
function reconcileIndoorCheckpoint(c){
 if(c.campaignStage===1)return; // Never migrate research geometry using MAP1 IDs.
 // R6.14: B1 is an authored Tiled layout too. The structural redesign moves
 // room centres (and the exit), so pre-R6.14 underground checkpoints need
 // container *metadata* migration. Never re-roll sealed rewards, reset opened
 // caches, change the player's remaining time, gear, or protected inventory.
 if(c.undergroundEntered){
  const layout=MallBasement;
  if(!layout||!Array.isArray(c.containers))return;
  const current=new Map(layout.authoredContainers.map(o=>[o.id,o]));
  if(c.containers.length===current.size&&c.containers.every(o=>current.has(o?.id))){
   c.containers=c.containers.map(old=>{
    const latest=current.get(old.id);
    return {...old,x:latest.x,y:latest.y,kind:latest.kind,room:latest.room,
     theme:latest.theme,tier:latest.tier};
   });
  }
  return;
 }
 const layout=MallV5;
 if(!layout||!Array.isArray(c.containers))return;
 const current=new Map(layout.authoredContainers.map(o=>[o.id,o]));
 if(c.containers.length===current.size&&c.containers.every(o=>current.has(o?.id))){
  c.containers=c.containers.map(old=>{
   const latest=current.get(old.id);
   return {...old,x:latest.x,y:latest.y,kind:latest.kind,room:latest.room,
    theme:latest.theme,tier:latest.tier};
  });
 }
 const keys=['hasKeycard','vaultUnlocked','vaultEntered','vaultSealed','vaultHatchUsed','vaultAlarm'];
 for(const key of keys)if(c[key]===undefined)c[key]=false;
 if(!['strict','cover'].includes(c.escapeVariant))c.escapeVariant='strict'; // migration, no re-roll
 const gate=layout.vaultGate;
 // Previous map saves can place a player inside what is now a sealed vault.
 // Grant the required state instead of trapping or deleting their old raid.
 if(gate&&c.player?.x>gate.x+gate.tileSize/2+12&&
    c.player.y>=29*gate.tileSize&&c.player.y<36*gate.tileSize){
  c.hasKeycard=true;c.vaultUnlocked=true;c.vaultEntered=true;c.vaultSealed=true;
 }
}
function restoreRunIfNeeded(){
 if(run||!storageReady)return;
 const c=state.exploreRun;
 if(!c)return;
 // Wait for Tiled before validating V5 checkpoint: never erase it during loading.
 if(checkpointLoading(c))return;
 if(c.mapVersion===5)reconcileIndoorCheckpoint(c);
 if(!validCheckpoint(c)){
  // Invalid or already claimed checkpoints are never credited or resumed.
  state.exploreRun=null;save();return;
 }
 const now=Date.now();
 // Unlimited-era V4 checkpoints may have elapsed for hours; grant at least
 // two minutes on their first migration without resetting new timed saves.
 const resumeElapsed=c.mapVersion>=4&&c.timeLimitVersion!==1?
  Math.min(c.elapsedSeconds,FACILITY_DURATION-120):c.elapsedSeconds;
 const savedLayout=checkpointLayout(c);
 useWorld(c.mapVersion||1,savedLayout);
 if(c.undergroundEntered&&savedLayout){
  WORLD.w=savedLayout.w;WORLD.h=savedLayout.h;
  WALLS.splice(0,WALLS.length,...savedLayout.walls);
 }
 run={
  mapVersion:c.mapVersion||1,...(c.campaignStage===1?{campaignStage:1}:{}),containers:c.mapVersion>=2?c.containers.map(v=>({...v,contents:v.contents.map(p=>({...p}))})):[],
  lootOpenId:null,showMap:false,mapDirect:false,exitId:c.mapVersion>=3?c.exitId:undefined,
   pendingGuardPosts:c.mapVersion>=4?(Array.isArray(c.pendingGuardPosts)?
    c.pendingGuardPosts.slice():savedLayout.guardPosts.map(p=>p.id)):[],
   visitedRooms:c.mapVersion>=3?(Array.isArray(c.visitedRooms)?c.visitedRooms.slice():[savedLayout.roomAt(c.player)]):[],
  id:c.id,status:'playing',paused:true,pausedAt:now,
  start:now-(c.mapVersion>=3?resumeElapsed:DURATION-c.remaining)*1000,
   duration:c.mapVersion>=4?FACILITY_DURATION+(c.undergroundEntered?120:0):DURATION,
  player:{...c.player,invuln:0},
   area:MAP_PROFILES[c.area]?c.area:DEFAULT_AREA,
   stats:{...c.stats,weightLimit:Number.isFinite(c.stats.weightLimit)?c.stats.weightLimit:(c.stats.capacity>6?18:12),
    weapons:Array.isArray(c.stats.weapons)?c.stats.weapons.map(w=>({...w})):gearStats().weapons},
  enemies:c.enemies.map(v=>restoreEnemy(v,c.mapVersion,c.id,savedLayout)),chests:c.chests.map(v=>({...v,reward:{...v.reward}})),
  loot:c.loot.map((v,i)=>({...v,tid:v.tid||i+1})),tickets:c.tickets,kills:c.kills||0,
  // Legacy checkpoints began before equipment loss existed, so they remain grandfathered.
  riskUids:Array.isArray(c.riskUids)?c.riskUids.slice():[],
  safeIds:Array.isArray(c.safeIds)?c.safeIds.slice():[],
  lootSerial:Math.max(c.lootSerial||1,...c.loot.map((v,i)=>(v.tid||i+1)+1)),
  spawnAt:c.spawnAt,attackAt:c.attackAt,autoAttack:c.autoAttack!==false,
  hasKeycard:c.mapVersion===5?!!c.hasKeycard:false,
  vaultUnlocked:c.mapVersion===5?!!c.vaultUnlocked:false,
  vaultEntered:c.mapVersion===5?!!c.vaultEntered:false,
  vaultSealed:c.mapVersion===5?!!c.vaultSealed:false,
  vaultHatchUsed:c.mapVersion===5?!!c.vaultHatchUsed:false,
  vaultAlarm:c.mapVersion===5?!!c.vaultAlarm:false,
  escapeVariant:c.mapVersion===5?c.escapeVariant:'strict',
   basementKeyTaken:c.mapVersion===5?!!c.basementKeyTaken:false,
   undergroundEntered:c.mapVersion===5?!!c.undergroundEntered:false,
  manualAttack:false,dodgeCooldown:0,dodgeTime:0,facing:directionValid(c.facing)?{...c.facing}:{x:1,y:0},
  weaponSlot:c.weaponSlot,slash:null,damageTexts:[],joy:{x:0,y:0},steer:{x:0,y:0},
  message:'探索を復元しました。▶で再開してください',messageUntil:now+9000
 };
 if(run.undergroundEntered||run.campaignStage===1)useWorld(5);
 if(run.campaignStage===1){selectedCampaignStage=1;indoorModeSelected=true}
  // Migrate only actors whose former checkpoint position is obstructed by
 // the new corridor partitions. Preserve inventory, sealed loot and raid time.
 if(run.mapVersion>=4&&mapFor(run.mapVersion)?.nearestWalkablePoint){
  let moved=0;
  const playerPos=run.mapVersion===5&&run.vaultHatchUsed?
   mapFor(5).nearestEscapePoint(run.player,17,run.escapeVariant):mapFor(run.mapVersion).nearestWalkablePoint(run.player,17);
  if(Math.hypot(run.player.x-playerPos.x,run.player.y-playerPos.y)>.1){
   run.player.x=playerPos.x;run.player.y=playerPos.y;moved++;
  }
  for(const enemy of run.enemies){
   const radius=Math.min(21,enemyDefinition(enemy.kind).radius+2);
   const pos=run.mapVersion===5&&run.vaultHatchUsed&&
    mapFor(5).escapeBarrierSolid(enemy.x,enemy.y,radius,run.escapeVariant)?
    mapFor(5).nearestEscapePoint(enemy,radius,run.escapeVariant):mapFor(run.mapVersion).nearestWalkablePoint(enemy,radius);
   if(Math.hypot(pos.x-enemy.x,pos.y-enemy.y)>.1){
    enemy.x=pos.x;enemy.y=pos.y;
    enemy.homeX=pos.x;enemy.homeY=pos.y;
    enemy.targetX=pos.x;enemy.targetY=pos.y;
    enemy.lastX=pos.x;enemy.lastY=pos.y;
    enemy.mode='patrol';enemy.notice=0;moved++;
   }
  }
  if(moved){
   run.message='間仕切りの更新に合わせて安全な通路へ移動しました';
   run.messageUntil=now+9000;
  }
 }
 lastDiagnosticReport=null;
 lastCheckpointAt=now;preload();
}
function endCheckpoint(){
 if(!storageReady)return;
 state.exploreRun=null;save();
}
function protectedLoot(){
 if(!run)return [];
 const ids=new Set(run.safeIds||[]);
 return run.loot.filter(v=>ids.has(v.tid));
}
function settlementSummary(result){
 const lost=result.lost||[],saved=result.saved||[];
 return (lost.length?'装備 '+lost.length+'点消失。':'装備ロストなし。')+
  (saved.length?' 保護した戦利品 '+saved.length+'点を回収。':'');
}
function settleRun(outcome,reason=''){
 if(!run||run.status!=='playing'||!storageReady||actionPersisting)return false;
 const endedRun=run,claimId=run.id,won=outcome==='escaped';
 if(run.mapVersion===5)lastDiagnosticReport={id:claimId,text:v5SessionDiagnosticReport()};
 const recovered=won?run.loot.slice():protectedLoot();
 // R6.04: persist only a bounded settlement receipt. The sealed loot and
 // claim marker are still settled exactly once by the existing transaction.
 const safeTokens=new Set(run.safeIds||[]);
 const forfeited=won?[]:run.loot.filter(row=>!safeTokens.has(row.tid));
 const tickets=won?run.tickets:0;
 const exposed=new Set(won?[]:run.riskUids||[]);
 const lost=state.inv.filter(row=>exposed.has(row.uid)).map(row=>({
  uid:row.uid,id:row.id,q:row.q,name:item(row.id)?.name||'所持品'
 }));
 // The claim marker, inventory delta, protected loot and result are one atomic commit.
 endedRun.status='saving';
 document.body.classList.remove('exp-immersive');
 stopLoop();
 state.exploreRun={v:1,status:'claimed',id:claimId,outcome,claimedAt:Date.now()};
 const receipt=run.mapVersion===5?{
  savedCount:recovered.length,lostLootCount:forfeited.length,
  savedBase:lootBaseTotal(recovered),lostLootBase:lootBaseTotal(forfeited),
  lostGearCount:lost.length,lostGearBase:lootBaseTotal(lost),
  // Only the three most valuable lost names are retained for the receipt.
  // No item is duplicated or restored from these display-only references.
  lostTop:forfeited.slice().sort((a,b)=>lootBaseValue(b)-lootBaseValue(a))
   .slice(0,3).map(row=>({id:row.id,q:row.q}))
 }:null;
 state.exploreLastResult={
  id:claimId,status:outcome,at:Date.now(),
  saved:recovered.map(row=>({id:row.id,q:row.q})),
  lost:lost.map(row=>({uid:row.uid,id:row.id,q:row.q,name:row.name})),
  tickets,...(receipt?{receipt}:{})
 };
 if(exposed.size){
  state.inv=state.inv.filter(row=>{
   if(!exposed.has(row.uid))return true;
   markDelete(row.uid);return false;
  });
  for(const slot of EQUIP_SLOTS)if(exposed.has(Number(state.exploreEquip?.[slot])))state.exploreEquip[slot]=0;
  if(state.exploreExtraUids?.length)state.exploreExtraUids=state.exploreExtraUids.filter(uid=>!exposed.has(uid));
 }
 for(const reward of recovered){
  const it=item(reward.id);
  if(it)receive(it,reward.q,false,'explore');
 }
 state.bonusTickets=Math.min(1000000,(state.bonusTickets||0)+tickets);
 saveWithCommit(()=>{
  if(!run||run.id!==claimId)return;
  // The claim is already durable; this follow-up save merely removes its marker.
  state.exploreRun=null;save();
  endedRun.status=won?'escaped':'lost';
  endedRun.reason=reason;
  endedRun.banked=recovered;
  endedRun.bankedTickets=tickets;
  endedRun.lostItems=lost;
  if(outcome==='abandon'){run=null;render()}
  else render();
 });
 return true;
}
function startRun(){
 if(!storageReady||actionPersisting||choiceBlocked())return;
 if(indoorModeSelected&&selectedCampaignStage===1&&!window.TreasureCampaign?.canDeploy(state.campaign,1))return;
 if(indoorModeSelected&&!selectedSurface()){const n=document.getElementById('exp-start-notice');if(n)n.textContent='新屋内マップを読み込めません。'+indoorLoadError+' 従来施設へ切り替えられます。';return}
 const gearUids=equippedUids();
 const locked=gearUids.map(uid=>state.inv.find(v=>v.uid===uid)).filter(row=>row&&row.locked);
 if(duplicateEquipmentUid(state.exploreEquip)||locked.length){
  const msg=locked.length?'🔒 保護中の財宝を出撃装備にできません。所持品で保護解除するか、装備を外してください。':'同じ財宝を複数枠に同時装備できません';
  const note=document.getElementById('exp-start-notice');if(note)note.textContent=msg;
  return;
 }
 if(gearUids.length&&typeof window.confirm==='function'&&!window.confirm(
  '出撃確認：装備中の'+gearUids.length+'点は、死亡・時間切れ・途中撤退で所持品から消失します。\\n安全ポーチは戦利品2点だけを守り、装備は守れません。\\n出撃しますか？'
 ))return;
 facilityPreviewOpen=false;
  lastDiagnosticReport=null;stopLoop();preload();const stats=gearStats();
 const area=MAP_PROFILES[state.exploreArea]?state.exploreArea:DEFAULT_AREA;
 // The V4 complex is the shared venue for all NEW sorties; area only selects loot tables.
 const layout=indoorModeSelected?selectedSurface():(MallV4||(area==='mall'?(MallV3||Mall):null));
  if(indoorModeSelected&&!layout){const note=document.getElementById('exp-start-notice');if(note)note.textContent='屋内地形の読み込み中です。従来施設も選択できます。'+indoorLoadError;return}
 const mapVersion=layout?((layout===MallV5||layout===ResearchV5)?5:layout===MallV4?4:layout===MallV3?3:2):1;useWorld(mapVersion,layout);
 const selectedExit=mapVersion>=3?layout.pickExit():null;
 run={
  mapVersion,...(layout&&layout===ResearchV5?{campaignStage:1}:{}),containers:layout?createMallContainers(layout):[],lootOpenId:null,showMap:false,mapDirect:false,
   pendingGuardPosts:mapVersion>=4?layout.guardPosts.map(p=>p.id):[],
  exitId:selectedExit?selectedExit.id:undefined,
  visitedRooms:mapVersion>=3?[layout.roomAt(layout.start)]:[],
  id:(window.crypto&&typeof window.crypto.randomUUID==='function'?window.crypto.randomUUID():Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)),
  status:'playing',paused:false,pausedAt:0,start:Date.now(),duration:mapVersion>=4?FACILITY_DURATION:DURATION,
   area,player:{x:layout?layout.start.x:88,y:layout?layout.start.y:100,hp:stats.maxHp,invuln:0},
  stats,enemies:[],chests:(layout?[]:CHEST_SPOTS.map(([x,y,type],i)=>({
    x,y,type,i,opened:false,reward:chooseLoot(type,area),ticket:Math.random()<.10
   }))),
  loot:[],safeIds:[],lootSerial:1,riskUids:gearUids,
  hasKeycard:false,vaultUnlocked:false,vaultEntered:false,vaultSealed:false,vaultHatchUsed:false,vaultAlarm:false,
   basementKeyTaken:false,undergroundEntered:false,
  escapeVariant:mapVersion===5?(Math.random()<.5?'strict':'cover'):'strict',
  tickets:0,kills:0,spawnAt:mapVersion>=4?12:15,attackAt:0,autoAttack:mapVersion===5?false:true,manualAttack:false,dodgeCooldown:0,dodgeTime:0,facing:{x:1,y:0},weaponSlot:0,slash:null,damageTexts:[],joy:{x:0,y:0},steer:{x:0,y:0},message:layout&&layout===ResearchV5?'研究施設：東側非常出口から帰還せよ':mapVersion===5?'左上に高レア。右下の最上位金庫は警備室のカードキー必須・入場後は戻れません':mapVersion>=4?'5分以内に西側の固定脱出口へ帰還せよ':'施設を探索して脱出口を探せ',messageUntil:Date.now()+2500
 };
 if(mapVersion===5&&run.campaignStage!==1)run.introCoach={lootAt:null}; // R6.23 ephemeral; excluded from checkpoints.
 if(mapVersion>=4)activateFacilityGuardPosts();
  if(mapVersion!==5){spawnEnemy('normal');spawnEnemy('normal')}
  saveRunCheckpoint(true);render();
}
function notify(s){
 if(!run)return;
 run.message=s;run.messageUntil=Date.now()+2300;
 const e=document.getElementById('exp-note');if(e)e.textContent=s;
 const feedback=document.getElementById('exp-action-toast');
 if(feedback){feedback.textContent=s;feedback.dataset.active='true';feedback.dataset.guide='false'}
}
function stopLoop(keepDiagnostics=false){
 // R6.06: release element observers with their old Canvas/DOM. A suspended
 // Safari page can otherwise retain detached rails after a route change.
 if(v5ChromeObserver){v5ChromeObserver.disconnect();v5ChromeObserver=null}
 if(stickVisual.release)stickVisual.release();
 clearActiveActionTouches();clearActiveActionTouches=()=>{};
 stickVisual.release=null;stickVisual.active=false;
 if(raf)cancelAnimationFrame(raf);
 raf=0;canvas=null;ctx=null;lastFrame=0;keys.clear();
 stickVisual.thumb=null;stickVisual.x=0;stickVisual.y=0;stickVisual.targetX=0;stickVisual.targetY=0;
 if(run){run.joy={x:0,y:0};run.steer={x:0,y:0}}
 pauseVisualDirty=true;perf.windowStart=0;perf.frames=0;perf.fps=0;
 if(!keepDiagnostics){
  perf.slow=0;perf.alarmFrames=0;perf.alarmSlow=0;
  perf.sampledSeconds=0;perf.nearSeconds=0;perf.threatSeconds=0;perf.hits=0;
   perf.foundSeconds=0;perf.cutSightSeconds=0;perf.searchingSeconds=0;
   perf.sightBreaks=0;perf.lastAwareness='hidden';
   perf.burdenSeconds=0;perf.criticalBurdenSeconds=0;perf.minCarryPct=100;
 }
}
function leaveRun(){
 if(!run||run.status!=='playing'){stopLoop();run=null;return true}
 return settleRun('abandon','途中撤退のため装備と未保護の戦利品を失いました');
}
function confirmLeaveRun(){
 if(!run||run.status!=='playing')return true;
 const warning='探索を途中で放棄しますか？\\n出撃時・探索中に持ち込んだ装備が消失し、安全ポーチに保護した財宝以外は失います。';
 if(typeof window.confirm==='function'&&!window.confirm(warning))return false;
 return leaveRun();
}
function solid(x,y,r=12){
 if(run?.mapVersion===5){
  if(run.vaultHatchUsed&&vaultLayout()?.escapeBarrierSolid(x,y,r,run.escapeVariant))return true;
  const gate=vaultLayout()?.vaultGate;
  if(gate&&(!run.vaultUnlocked||run.vaultSealed)){
   const half=gate.tileSize/2;
   if(x+r>gate.x-half&&x-r<gate.x+half&&
    y+r>gate.y-half&&y-r<gate.y+half)return true;
  }
 }
 if(run?.mapVersion>=4&&mapFor(run.mapVersion))return mapFor(run.mapVersion).solid(x,y,r);
 if(x<r||y<r||x>WORLD.w-r||y>WORLD.h-r)return true;
 return WALLS.some(b=>x+r>b.x&&x-r<b.x+b.w&&y+r>b.y&&y-r<b.y+b.h);
}
function move(actor,vx,vy,dt,r=11){
 const x=actor.x+vx*dt,y=actor.y+vy*dt;
 if(!solid(x,actor.y,r))actor.x=x;
 if(!solid(actor.x,y,r))actor.y=y;
}
// R6.09: pick a patrol circuit from the saved raid ID rather than from
// frame-time randomness. The same run always resumes on the same route.
function v5GuardRouteChoice(post,raidId,savedRoute){
 const choices=post.routeVariants?.length?post.routeVariants:[post.route];
 const same=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&
  a.every((p,i)=>Number.isFinite(p.x)&&Number.isFinite(p.y)&&
   Math.abs(p.x-b[i].x)<.001&&Math.abs(p.y-b[i].y)<.001);
 // An R6.08 checkpoint can contain an old compact patrol. Accept ONLY the
 // original authored route; never trust arbitrary saved coordinates.
 if(same(savedRoute,post.route))return post.route;
 for(const candidate of choices)if(same(savedRoute,candidate))return candidate;
 if(choices.length<2||typeof raidId!=='string'||!raidId)return choices[0];
 let seed=2166136261;
 for(const char of raidId+'|'+post.id)seed=Math.imul(seed^char.charCodeAt(0),16777619)>>>0;
 return choices[seed%choices.length];
}
function restoreEnemy(e,sourceVersion=run?.mapVersion,raidId=run?.id,layoutOverride=null){
 // During checkpoint restore, run is not assigned yet: choose stats and patrol
 // data from the saved map version, not from the previous/default world.
 const kind=ENEMY_TYPES[e.kind]?e.kind:'normal';
 const def=sourceVersion===5?TILED_ENEMY_TYPES[kind]:sourceVersion>=4?FACILITY_ENEMY_TYPES[kind]:ENEMY_TYPES[kind];
 const safe=(v,fallback)=>Number.isFinite(v)?v:fallback;
 const restored={
  x:e.x,y:e.y,kind,mode:['patrol','alert','chase','windup','recover','search'].includes(e.mode)?e.mode:'patrol',
  hp:e.hp,maxHp:def.hp,
  homeX:clamp(safe(e.homeX,e.x),18,WORLD.w-18),homeY:clamp(safe(e.homeY,e.y),18,WORLD.h-18),
  targetX:clamp(safe(e.targetX,e.x),18,WORLD.w-18),targetY:clamp(safe(e.targetY,e.y),18,WORLD.h-18),
  lastX:clamp(safe(e.lastX,e.x),18,WORLD.w-18),lastY:clamp(safe(e.lastY,e.y),18,WORLD.h-18),
  lastSeen:safe(e.lastSeen,-999),phaseUntil:safe(e.phaseUntil,0),attackAt:safe(e.attackAt,0),
  patrolUntil:safe(e.patrolUntil,0),facingX:safe(e.facingX,1),facingY:safe(e.facingY,0),
  aimX:safe(e.aimX,1),aimY:safe(e.aimY,0),hitUntil:safe(e.hitUntil,0),
   notice:clamp(safe(e.notice,0),0,sourceVersion===5?TILED_BALANCE.noticeSeconds+.08:.45),staggerResistUntil:Math.max(0,safe(e.staggerResistUntil,0)),
   // R5.64: deterministic investigation state survives task-kill and legacy
   // V5 checkpoints which have no search fields still restore safely.
   searchStep:Math.max(0,Math.min(4,Math.trunc(safe(e.searchStep,0)))),
   searchUntil:safe(e.searchUntil,e.mode==='search'?safe(e.phaseUntil,0):0),
   searchPhaseUntil:safe(e.searchPhaseUntil,0),
   searchTargetX:clamp(safe(e.searchTargetX,e.lastX??e.x),18,WORLD.w-18),
   searchTargetY:clamp(safe(e.searchTargetY,e.lastY??e.y),18,WORLD.h-18),
   searchAxisX:safe(e.searchAxisX,1),searchAxisY:safe(e.searchAxisY,0)
 };
 if(sourceVersion===5){
  const post=(layoutOverride||mapFor(5))?.guardPosts?.find(p=>Math.hypot(p.x-restored.homeX,p.y-restored.homeY)<4);
  if(post?.route?.length){
   const route=v5GuardRouteChoice(post,raidId,e.guardRoute);
   restored.guardRoute=route;
   restored.guardMode=post.patrolMode||'fixed';
   // Longer circuits have short predictable inspection windows at each stop.
   // B1 Tiled patrol pauses are deliberate inspection windows at the short
   // checkpoint; honor them without changing surface patrol balance.
   restored.guardPause=post.authoredPatrol&&post.pauses?.length===route.length?post.pauses:
    restored.guardMode==='fixed'?(post.pauses||[]):
    route.map((_,i)=>i===0?1.05:restored.guardMode==='wide'?.85:.7);
   restored.guardStep=Math.max(0,Math.min(route.length-1,Math.trunc(safe(e.guardStep,0))));
  }
 }

 return Combat.restoreEffects(e,restored);
}
function enemyKindForTime(elapsed){
 const r=Math.random();
 if(run?.mapVersion>=4){
  const level=facilityThreatLevel();
  if(level===0)return 'normal';
  if(level===1)return r<.72?'normal':'fast';
  if(level===2)return r<.54?'normal':r<.88?'fast':'heavy';
  return r<.39?'normal':r<.76?'fast':'heavy';
 }
 if(elapsed<35)return 'normal';
 if(elapsed<95)return r<.73?'normal':'fast';
 if(elapsed<170)return r<.57?'normal':r<.88?'fast':'heavy';
 return r<.45?'normal':r<.78?'fast':'heavy';
}
function spawnEnemy(forcedKind){
 if(run?.mapVersion===5)return false; // no surprise enemy spawns in stealth corridors
 if(!run||run.enemies.length>=Math.min(ENEMY_CAP,liveEnemyCap(raidElapsed())))return false;
 const elapsed=raidElapsed();
 let kind=forcedKind||enemyKindForTime(elapsed);
 // A late-run armored threat is guaranteed when there is still a free slot.
 if(!forcedKind&&(run.mapVersion>=4?facilityThreatLevel()>=3:elapsed>=105)&&
  !run.enemies.some(e=>e.kind==='heavy'))kind='heavy';
 if(kind==='heavy'&&run.enemies.filter(e=>e.kind==='heavy').length>=2)kind='normal';
 if(kind==='fast'&&run.enemies.filter(e=>e.kind==='fast').length>=4)kind='normal';
 const def=enemyDefinition(kind);
 for(let k=0;k<(run.mapVersion>=4?40:22);k++){
  const angle=Math.random()*Math.PI*2,radius=210+Math.random()*130;
  const x=clamp(run.player.x+Math.cos(angle)*radius,26,WORLD.w-26);
  const y=clamp(run.player.y+Math.sin(angle)*radius,26,WORLD.h-26);
  if(solid(x,y,def.radius+3)||distance({x,y},run.player)<195||distance({x,y},exitPoint())<128)continue;
  if(run.enemies.some(e=>distance(e,{x,y})<103))continue;
  run.enemies.push(restoreEnemy({x,y,kind,hp:def.hp,mode:'patrol',homeX:x,homeY:y,
   facingX:Math.cos(angle),facingY:Math.sin(angle),attackAt:elapsed+1}));
  return true;
 }
 return false;
}
// A fixed sentry post is reserved for every authored zone from the beginning.
// Wake nearby posts as the player approaches: prevents empty far-off wings while
// keeping only a few active enemy AI / radar cones on mobile devices.
function activateFacilityGuardPosts(){
 if(run?.mapVersion<4||!Array.isArray(run.pendingGuardPosts))return 0;
 const posts=mapFor(run.mapVersion)?.guardPosts||[],byId=new Map(posts.map(p=>[p.id,p]));
 const remaining=run.pendingGuardPosts.map(id=>byId.get(id)).filter(Boolean);
 const playerZone=mapFor(run.mapVersion).roomAt(run.player);
 // Only a local wake-up radius changes after a high-grade cache is taken.
 // Direct sight, detection time, melee damage and the five-guard cap are intact.
 const restrictedRange=run.mapVersion===5?v5RestrictedCachePressure().extraRange:0;
 const due=remaining.filter(p=>{
  if(run.mapVersion===5&&p.alarmOnly&&!run.vaultAlarm)return false;
  const d=distance(p,run.player);
  if(run.mapVersion===5&&p.alarmOnly&&run.vaultAlarm)return d>=90&&d<=650;
  return d>=170&&(d<=490+restrictedRange||(p.zone===playerZone&&d<=650));
 }).sort((a,b)=>{
  // Escape alarm reinforcements take priority over ordinary background patrols.
  const alarmA=run.mapVersion===5&&run.vaultAlarm&&a.alarmOnly?0:1;
  const alarmB=run.mapVersion===5&&run.vaultAlarm&&b.alarmOnly?0:1;
  const az=a.zone===playerZone?0:1,bz=b.zone===playerZone?0:1;
  return alarmA-alarmB||az-bz||distance(a,run.player)-distance(b,run.player);
 });
 let activated=0;
 for(const post of due){
  const def=enemyDefinition(post.kind),d=distance(post,run.player);
  if(run.enemies.some(e=>distance(e,post)<def.radius+90))continue;
  if(run.enemies.length>=Math.min(ENEMY_CAP,liveEnemyCap(raidElapsed()))){
   // Replace only an offscreen/disengaged guard far behind the player,
   // never a pursuer or a guard who currently sees the player.
   const i=run.enemies.findIndex(e=>['patrol','search'].includes(e.mode)&&
    distance(e,run.player)>720&&!facilityVisionClear(e,run.player));
   if(i<0)continue;
   const removed=run.enemies.splice(i,1)[0];
   if(run.mapVersion===5){
    const previous=posts.find(p=>Math.hypot(p.x-removed.homeX,p.y-removed.homeY)<4);
    if(previous&&!run.pendingGuardPosts.includes(previous.id))run.pendingGuardPosts.push(previous.id);
   }
  }
  const elapsed=raidElapsed();
  run.enemies.push(restoreEnemy({
   x:post.x,y:post.y,kind:post.kind,hp:def.hp,mode:'patrol',
   homeX:post.x,homeY:post.y,
   // The sentry is already patrolling; give a player entering the area a
   // fair chance to see its cone before it can detect them.
   facingX:(post.x-run.player.x)/d,facingY:(post.y-run.player.y)/d,
   attackAt:elapsed+1.2
  }));
  run.pendingGuardPosts.splice(run.pendingGuardPosts.indexOf(post.id),1);
  activated++;
 }
 return activated;
}

// Live V4 sentries can fill the population cap while remaining far behind the
// player in an enormous facility. Recycle ONLY distant, disengaged patrols;
// a visible or actively pursuing enemy must never disappear to ease escape.
function recycleDistantFacilityGuards(){
 if(!run||run.mapVersion<4||run.mapVersion===5)return 0;
 let removed=0;
 for(let i=run.enemies.length-1;i>=0;i--){
  const e=run.enemies[i];
  if(!['patrol','search'].includes(e.mode)||distance(e,run.player)<=950||
   facilityVisionClear(e,run.player))continue;
  run.enemies.splice(i,1);removed++;
 }
 return removed;
}
// Sample along the segment: partitions obstruct detection instead of wall-hacking.
// Exact segment/rectangle intersection over 11 fixed walls; no per-ray sampling.
function canSeeBetween(a,b){
 if(run?.mapVersion>=4&&mapFor(run.mapVersion))return mapFor(run.mapVersion).lineClear(a,b,run.mapVersion===5&&run.vaultHatchUsed,run.escapeVariant);
 const dx=b.x-a.x,dy=b.y-a.y;
 for(const wall of WALLS){
  const left=wall.x-3,right=wall.x+wall.w+3,top=wall.y-3,bottom=wall.y+wall.h+3;
  if(Math.max(a.x,b.x)<left||Math.min(a.x,b.x)>right||
     Math.max(a.y,b.y)<top||Math.min(a.y,b.y)>bottom)continue;
  let near=0,far=1;
  if(Math.abs(dx)<1e-9){
   if(a.x<left||a.x>right)continue;
  }else{
   const t1=(left-a.x)/dx,t2=(right-a.x)/dx;
   near=Math.max(near,Math.min(t1,t2));far=Math.min(far,Math.max(t1,t2));
  }
  if(Math.abs(dy)<1e-9){
   if(a.y<top||a.y>bottom)continue;
  }else{
   const t1=(top-a.y)/dy,t2=(bottom-a.y)/dy;
   near=Math.max(near,Math.min(t1,t2));far=Math.min(far,Math.max(t1,t2));
  }
  if(near<=far&&far>0&&near<1)return false;
 }
 return true;
}
// Detection and painted radar must use the same unpadded optical geometry.
 // Physical navigation still uses padded body-collision lineClear().
 function facilityVisionClear(a,b){
  const layout=mapFor(run?.mapVersion);
   return layout?.visionClear?layout.visionClear(a,b,run?.mapVersion===5&&run.vaultHatchUsed,run?.escapeVariant):canSeeBetween(a,b);
 }
 function facilityCanSeePlayer(e,p,def,tracking=false){
 const d=distance(e,p),v5=run?.mapVersion===5;
 // R5.64: engaged V5 guards cannot see 360° behind themselves or across
 // an entire hall. Both first acquisition and pursuit need real line of sight.
 const range=tracking&&v5?Math.min(def.lose,def.detect*TILED_BALANCE.trackingRangeScale):
  tracking?def.lose:def.detect;
 if(d>range||!facilityVisionClear(e,p))return false;
 if(!v5&&tracking||d<=(v5?40:32))return true;
 const f=Math.hypot(e.facingX,e.facingY),faceX=f>.01?e.facingX/f:1,faceY=f>.01?e.facingY/f:0;
 const arc=v5&&tracking?Math.min(Math.PI*.86,def.visionHalfArc*TILED_BALANCE.trackingViewScale):def.visionHalfArc;
 return ((p.x-e.x)*faceX+(p.y-e.y)*faceY)/Math.max(d,.001)>=Math.cos(arc);
}
function facilityNoticeThreshold(){
 return run?.mapVersion===5?TILED_BALANCE.noticeSeconds:.32;
}
function facilityNoticeReady(e,dt,visible){
 // V5 allows a longer response to a brief glimpse, but remains dangerous up close.
 const v5=run?.mapVersion===5,dtSafe=Math.max(0,dt);
 e.notice=clamp((e.notice||0)+(visible?dtSafe:-dtSafe*(v5?TILED_BALANCE.noticeDecay:2)),
  0,v5?TILED_BALANCE.noticeSeconds+.08:.45);
 return visible&&e.notice>=facilityNoticeThreshold();
}
const visionConeCache=new WeakMap();
function facilityVisionContour(e,def,now){
 const last=visionConeCache.get(e),angle=Math.atan2(e.facingY,e.facingX);
 const engaged=run?.mapVersion===5&&['alert','chase','windup','recover'].includes(e.mode);
 const layout=mapFor(run.mapVersion);
 const hatch=run?.mapVersion===5&&!!run.vaultHatchUsed;
 const variant=hatch?run.escapeVariant:null;
 // R6.79: gameplay uses new pursuit sight and cover walls immediately. A
 // brief render memo must be invalidated on optical mode or barrier changes.
 if(last&&last.layout===layout&&last.engaged===engaged&&
  last.hatch===hatch&&last.variant===variant&&
  now-last.at<120&&distance(e,last.pos)<3&&
  Math.abs(Math.atan2(Math.sin(angle-last.angle),Math.cos(angle-last.angle)))<.055)return last.points;
 const points=[];
 const range=engaged?Math.min(def.lose,def.detect*TILED_BALANCE.trackingRangeScale):def.detect;
 const arc=engaged?Math.min(Math.PI*.86,def.visionHalfArc*TILED_BALANCE.trackingViewScale):def.visionHalfArc;
 for(let i=0;i<=12;i++){
  const ray=angle+(i/6-1)*arc,dx=Math.cos(ray),dy=Math.sin(ray);
  let reach=range;
  if(layout?.visionRayDistance){
   // Narrow hallways: exact optical geometry, without the 17px actor padding.
   reach=layout.visionRayDistance(e,{x:dx,y:dy},range,hatch,run.escapeVariant);
  }else if(!facilityVisionClear(e,{x:e.x+dx*reach,y:e.y+dy*reach})){
   let lo=0,hi=reach;
   for(let j=0;j<7;j++){
    const mid=(lo+hi)/2;
    if(facilityVisionClear(e,{x:e.x+dx*mid,y:e.y+dy*mid}))lo=mid;
    else hi=mid;
   }
   reach=lo;
  }
  points.push({x:e.x+dx*reach,y:e.y+dy*reach});
 }
 visionConeCache.set(e,{at:now,angle,pos:{x:e.x,y:e.y},points,layout,engaged,hatch,variant});
 return points;
}
function drawFacilityVision(ox,oy,w,h){
 if(run.mapVersion<4)return;
 const now=Date.now();
 for(const e of run.enemies){
  const def=enemyDefinition(e.kind),x=e.x-ox,y=e.y-oy;
  if(x< -def.detect||y< -def.detect||x>w+def.detect||y>h+def.detect)continue;
  const points=facilityVisionContour(e,def,now);
  const fighting=['alert','chase','windup','recover'].includes(e.mode);
  const color=e.kind==='fast'?'rgba(243,157,76,.15)':e.kind==='heavy'?'rgba(186,166,235,.15)':'rgba(243,214,102,.15)';
  const edge=e.kind==='fast'?'rgba(246,170,87,.64)':e.kind==='heavy'?'rgba(196,179,249,.65)':'rgba(245,215,120,.62)';
  ctx.beginPath();ctx.moveTo(x,y);
  for(const pt of points)ctx.lineTo(pt.x-ox,pt.y-oy);
  ctx.closePath();
  ctx.fillStyle=fighting?'rgba(255,108,81,.15)':e.mode==='search'?'rgba(255,185,92,.13)':color;
  ctx.fill();
  ctx.strokeStyle=fighting?'rgba(255,139,112,.70)':edge;
  ctx.lineWidth=1.3;ctx.stroke();
  // R5.37: V5 melee tell shows the actual locked strike direction and reach.
  if(run.mapVersion===5&&e.mode==='windup'){
   const reach=def.range+19,angle=Math.atan2(e.aimY||0,e.aimX||1);
   const pulse=.18+.13*Math.sin(now/75);
   ctx.beginPath();ctx.moveTo(x,y);ctx.arc(x,y,reach,angle-.68,angle+.68);ctx.closePath();
   ctx.fillStyle='rgba(255,65,61,'+Math.max(.12,pulse)+')';ctx.fill();
   ctx.strokeStyle='#ff6961';ctx.lineWidth=2.5;ctx.stroke();
   ctx.beginPath();ctx.arc(x,y,def.radius+7,0,Math.PI*2);
   ctx.strokeStyle='#fff0d8';ctx.lineWidth=2.5;ctx.stroke();
  }
  // Keep the sensing indicator legible at a tight doorway even when the
  // actual cone is reduced to a narrow sliver. This ring is not extra sight.
  ctx.beginPath();ctx.arc(x,y,32,0,Math.PI*2);
  ctx.strokeStyle=fighting?'rgba(255,139,112,.46)':edge;ctx.lineWidth=1.3;ctx.stroke();
  const angle=Math.atan2(e.facingY,e.facingX);
  ctx.beginPath();ctx.moveTo(x,y);
  ctx.lineTo(x+Math.cos(angle)*14,y+Math.sin(angle)*14);
  ctx.lineWidth=2.5;ctx.strokeStyle=fighting?'rgba(255,175,137,.85)':edge;ctx.stroke();
 }
}
// R5.26: an alerted guard sprints while it can see the fleeing player.
 // Cover cuts that sprint: pursuers still check last known positions but do
 // not run full speed through walls or indefinitely track a hidden player.
 function facilityPursuitSpeed(e,def,visible){
  if(run?.mapVersion<4)return def.speed;
  const slowed=def.speed/Math.max(.001,enemyDefinition(e.kind).speed);
  return (visible?def.chaseSpeed:Math.min(def.chaseSpeed,enemyDefinition(e.kind).speed*1.3))*slowed;
 }
 function enemyMoveTowards(e,x,y,speed,dt,radius){
 const d=Math.hypot(x-e.x,y-e.y);if(d<1)return false;
 if(run?.mapVersion>=3&&!canSeeBetween(e,{x,y})){
  const nav=mapFor(run.mapVersion);
  const next=nav?.nextWaypoint(e,{x,y},run.mapVersion===5&&run.vaultHatchUsed,run.escapeVariant);
  if(next){x=next.x;y=next.y}
 }
 const adjusted=Math.hypot(x-e.x,y-e.y);
 if(adjusted<1)return false;
 const dx=(x-e.x)/adjusted,dy=(y-e.y)/adjusted;
 const bx=e.x,by=e.y;
 e.facingX=dx;e.facingY=dy;move(e,dx*speed,dy*speed,dt,radius);
  if(run?.mapVersion>=4&&Math.hypot(e.x-bx,e.y-by)<.1){
   // A route waypoint can graze the edge of shelving. Try a short tangent
   // instead of freezing in place until the next full navigation update.
   const side=(Math.round(e.homeX/40)%2)?1:-1;
   for(const sign of [side,-side]){
    const angle=sign*Math.PI/3,c=Math.cos(angle),si=Math.sin(angle);
    const tx=dx*c-dy*si,ty=dx*si+dy*c;
    move(e,tx*speed*.7,ty*speed*.7,dt,radius);
    if(Math.hypot(e.x-bx,e.y-by)>.1){e.facingX=tx;e.facingY=ty;break}
   }
  }
 return Math.hypot(e.x-bx,e.y-by)>.1;
}
// Keep same-type (and mixed-type) enemies from visually merging and blocking
// each other's targeting. Zero-distance pairs use a deterministic split direction.
function separateOverlappingEnemies(dt){
 if(!run||run.enemies.length<2)return;
 const enemies=run.enemies;
 const step=Math.min(65*Math.max(0,dt),4);
 if(step<=0)return;
 for(let i=0;i<enemies.length;i++){
  const a=enemies[i],ar=enemyDefinition(a.kind).radius;
  for(let j=i+1;j<enemies.length;j++){
   const b=enemies[j],br=enemyDefinition(b.kind).radius;
   let dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);
   const spacing=ar+br+5;
   if(d>=spacing)continue;
   if(d<.001){
    // Stable across frames, including a restored raid with overlapping enemies.
    const angle=((i*7+j*11)%16)*Math.PI/8;
    dx=Math.cos(angle);dy=Math.sin(angle);d=1;
   }else{dx/=d;dy/=d}
   const push=Math.min(step,(spacing-d)*.5);
   // A wind-up may shift by at most 4px/frame, small enough to keep its tell legible.
   move(a,-dx*push,-dy*push,1,ar);
   move(b,dx*push,dy*push,1,br);
  }
 }
}
function enemyPatrol(e,def,elapsed,dt){
 if(run.mapVersion===5&&e.guardRoute){
  const route=e.guardRoute;
  if(elapsed<e.patrolUntil){
   // Predictable slow scan gives the player a readable window to slip past.
   const turn=dt*.38,co=Math.cos(turn),si=Math.sin(turn);
   const x=e.facingX,y=e.facingY;
   e.facingX=x*co-y*si;e.facingY=x*si+y*co;
   return;
  }
  const target=route[e.guardStep%route.length];
  if(distance(e,target)<16){
   const arrived=e.guardStep%route.length;
   e.guardStep=(arrived+1)%route.length;
   e.patrolUntil=elapsed+(e.guardPause?.[arrived]??1.1);
   return;
  }
  if(!enemyMoveTowards(e,target.x,target.y,def.speed*.55,dt,def.radius)){
   e.guardStep=(e.guardStep+1)%route.length;e.patrolUntil=elapsed+.8;
  }
  return;
 }

 if(elapsed<e.patrolUntil){
  if(run.mapVersion>=4){
   const turn=Math.max(0,dt)*.48,c=Math.cos(turn),s=Math.sin(turn);
   const x=e.facingX,y=e.facingY;
   e.facingX=x*c-y*s;e.facingY=x*s+y*c;
  }
  return;
 }
 if(Math.hypot(e.targetX-e.x,e.targetY-e.y)<10){
  e.targetX=e.x;e.targetY=e.y;e.patrolUntil=elapsed+.6+Math.random()*1.2;
  const a=Math.random()*Math.PI*2,r=run.mapVersion===5?(e.kind==='heavy'?14+Math.random()*24:20+Math.random()*34):25+Math.random()*56;
  const tx=clamp(e.homeX+Math.cos(a)*r,23,WORLD.w-23);
  const ty=clamp(e.homeY+Math.sin(a)*r,23,WORLD.h-23);
  if(!solid(tx,ty,def.radius+3)){e.targetX=tx;e.targetY=ty}
 }else if(!enemyMoveTowards(e,e.targetX,e.targetY,def.speed*.46,dt,def.radius)){
  e.targetX=e.x;e.targetY=e.y;e.patrolUntil=elapsed+.8;
 }
}
function enemyHitPlayer(e,def,p){
 // The direction is locked at telegraph start; moving behind/outside evades.
 const dx=p.x-e.x,dy=p.y-e.y,d=Math.hypot(dx,dy);
 if(d>def.range+(run.mapVersion===5?19:12)||p.invuln>0)return false;
 if(d>.001&&(dx*e.aimX+dy*e.aimY)/d<(run.mapVersion===5?.15:.55))return false;
  // Breaking line of sight behind facility cover avoids a telegraphed hit.
  // Historical maps retain their previous melee collision semantics.
  if(run.mapVersion>=4&&!(run.mapVersion===5?facilityVisionClear(e,p):canSeeBetween(e,p)))return false;
 // R5.40: V5 entry-level raid: no protective defense is lethal in one hit;
 // even basic protective gear normally survives the first clean strike.
 const raidDamage=run.mapVersion===5?(Number(run.stats.defense||0)>0?Math.max(def.damage,76):Math.max(def.damage,110)):def.damage;
 let applied;
 if(run.stats.combatRulesVersion===2){
  const defVal=Math.min(20,Math.max(0,Number(run.stats.defense)||0));
  const physical=defVal/(defVal+20);
  const f=run.facing||{x:1,y:0};
  const front=d>.001&&((e.x-p.x)*f.x+(e.y-p.y)*f.y)/d>=.25;
  const resists=run.stats.resists||{};
  const situational=Math.max(Number(resists.melee)||0,front?(Number(resists.frontal)||0):0)/100;
  const reduction=Math.min(.5,1-(1-physical)*(1-Math.min(.6,situational)));
  applied=Math.max(1,Math.round(raidDamage*(1-reduction)));
 }else applied=Math.max(1,raidDamage-Math.min(12,Math.max(0,run.stats.defense||0)));
 p.hp=Math.max(0,p.hp-applied);p.invuln=.85;
 if(run.mapVersion===5)perf.hits++;
 if(p.hp<=0){lose('敵の攻撃を受け、戦利品を失いました');return true}
 notify(def.name+'型から '+applied+' ダメージ');
 return true;
}
// R5.64: V5-only finite search. An enemy remembers the last *seen* position,
// checks it, scans, then investigates nearby cover. No player-coordinate
// sampling happens after visual contact is lost, so cover really breaks pursuit.
function startV5Search(e,elapsed,def){
 e.mode='search';e.notice=0;e.searchStep=0;
 const d=Math.hypot(e.lastX-e.x,e.lastY-e.y);
 const axis=Math.hypot(e.facingX,e.facingY)||1;
 e.searchAxisX=e.facingX/axis;e.searchAxisY=e.facingY/axis;
 e.searchTargetX=e.lastX;e.searchTargetY=e.lastY;
 e.searchPhaseUntil=0;
 e.searchUntil=elapsed+Math.min(9,Math.max(TILED_BALANCE.searchDuration,d/Math.max(35,def.speed*.65)+3.5));
 e.phaseUntil=e.searchUntil;
}
function v5SearchProbe(e,sign){
 const sideX=-e.searchAxisY*sign,sideY=e.searchAxisX*sign;
 const radius=TILED_BALANCE.searchProbeDistance;
 const desired={x:e.lastX+sideX*radius,y:e.lastY+sideY*radius};
 const layout=mapFor(5);
 const target=run.vaultHatchUsed?layout?.nearestEscapePoint(desired,18,run.escapeVariant):
  layout?.nearestWalkablePoint(desired,18);
 const p=target||desired;
 e.searchTargetX=p.x;e.searchTargetY=p.y;
}
function updateV5Search(e,elapsed,dt,def){
 if(elapsed>=e.searchUntil){
  e.mode='patrol';e.targetX=e.x;e.targetY=e.y;
  e.patrolUntil=elapsed+.55;e.notice=0;e.searchStep=0;return;
 }
 if(e.searchStep===0){
  if(Math.hypot(e.x-e.lastX,e.y-e.lastY)>20){
   enemyMoveTowards(e,e.lastX,e.lastY,def.speed*.72,dt,def.radius);
  }else{
   e.searchStep=1;e.searchPhaseUntil=elapsed+1.1;
  }
  return;
 }
 if(e.searchStep===1||e.searchStep===4){
  // Stand still and sweep the cone. Scanning does not magically reveal
  // players through shelves or through the B-route's nine obstacles.
  const turn=dt*(e.searchStep===1?1.25:.65),c=Math.cos(turn),si=Math.sin(turn);
  const x=e.facingX,y=e.facingY;
  e.facingX=x*c-y*si;e.facingY=x*si+y*c;
  if(e.searchStep===1&&elapsed>=e.searchPhaseUntil){
   e.searchStep=2;v5SearchProbe(e,1);e.searchPhaseUntil=elapsed+1.9;
  }
  return;
 }
 if(e.searchStep===2||e.searchStep===3){
  const reached=Math.hypot(e.x-e.searchTargetX,e.y-e.searchTargetY)<24;
  if(reached||elapsed>=e.searchPhaseUntil){
   if(e.searchStep===2){
    e.searchStep=3;v5SearchProbe(e,-1);e.searchPhaseUntil=elapsed+2;
   }else e.searchStep=4;
  }else enemyMoveTowards(e,e.searchTargetX,e.searchTargetY,def.speed*.55,dt,def.radius);
 }
}
// R6.00: A confirmed V5 sighting can prompt ONE nearby idle guard to
// investigate the LAST seen location. No radio-wide alarm, telepathic
// tracking, instant melee, added spawns or checkpoint fields. Only guards
// with an unobstructed optical path to the spotter can receive the cue.
const V5_SIGHTING_RELAY_RANGE=180;
function relayV5GuardSighting(spotter,elapsed){
 if(run?.mapVersion!==5||!Array.isArray(run.enemies))return false;
 let closest=null,nearest=V5_SIGHTING_RELAY_RANGE;
 for(const ally of run.enemies){
  if(ally===spotter||ally.mode!=='patrol')continue;
  const d=distance(spotter,ally);
  if(d>nearest||d<.001||!facilityVisionClear(spotter,ally))continue;
  closest=ally;nearest=d;
 }
 if(!closest)return false;
 // Copy the confirmed sighting ONCE, not a live player pointer. Its existing
 // bounded search uses normal facing, vision and physical pathfinding.
 closest.lastX=spotter.lastX;
 closest.lastY=spotter.lastY;
 closest.lastSeen=elapsed;
 startV5Search(closest,elapsed,enemyDefinition(closest.kind));
 return true;
}
function updateEnemy(e,elapsed,dt){
 const rawDef=enemyDefinition(e.kind);
 const slow=Combat.speedFactor(e,elapsed);
 const def=slow===1?rawDef:{...rawDef,speed:rawDef.speed*slow};
 const p=run.player,d=distance(e,p);
 if(e.mode==='windup'){
  if(elapsed>=e.phaseUntil){
   enemyHitPlayer(e,def,p);
   e.mode='recover';e.phaseUntil=elapsed+def.recovery;e.attackAt=elapsed+def.cooldown;
  }
  return;
 }
 if(e.mode==='recover'){
  if(elapsed<e.phaseUntil)return;
  if(run.mapVersion>=4&&facilityCanSeePlayer(e,p,rawDef,true)){
   // An enemy that has already landed a strike remains engaged; forcing
   // search after every hit previously created long, harmless pauses.
   e.mode='chase';e.lastSeen=elapsed;e.lastX=p.x;e.lastY=p.y;
  }else{
   if(run.mapVersion===5)startV5Search(e,elapsed,rawDef);
   else{
    e.mode='search';
    if(run.mapVersion>=4)e.notice=0;
    e.phaseUntil=elapsed+(run.mapVersion>=4?3.6:1.2);
   }
  }
 }
 const facility=run.mapVersion>=4,scouting=e.mode==='patrol'||e.mode==='search';
 const sight=facility?facilityCanSeePlayer(e,p,rawDef,!scouting):d<=def.detect&&canSeeBetween(e,p);
 const tooFar=d>def.lose||distance(e,{x:e.homeX,y:e.homeY})>def.leash;
 if(sight){e.lastSeen=elapsed;e.lastX=p.x;e.lastY=p.y}
 if(e.mode==='patrol'){
  if(sight&&(!facility||(run.mapVersion===5&&d<=TILED_BALANCE.closeAlertDistance)||facilityNoticeReady(e,dt,true))){
   e.mode='alert';e.phaseUntil=elapsed+(run.mapVersion===5?.12:.28);
   e.facingX=(p.x-e.x)/Math.max(d,1);e.facingY=(p.y-e.y)/Math.max(d,1);
   if(run.mapVersion===5)relayV5GuardSighting(e,elapsed);
   if(facility)notify('敵に見つかった！遮蔽物に逃げろ');
  }else{
   if(facility&&!sight)facilityNoticeReady(e,dt,false);
   enemyPatrol(e,def,elapsed,dt);
  }
  return;
 }
 if(e.mode==='alert'){
  if(tooFar){
   if(run.mapVersion===5)startV5Search(e,elapsed,rawDef);
   else{e.mode='search';if(facility)e.notice=0;e.phaseUntil=elapsed+(facility?3.6:1.4)}
   return;
  }
  if(elapsed>=e.phaseUntil)e.mode='chase';
  else return;
 }
 if(e.mode==='search'){
  if(sight&&!tooFar&&(!facility||(run.mapVersion===5&&d<=TILED_BALANCE.closeAlertDistance)||facilityNoticeReady(e,dt,true))){
   e.mode='alert';e.phaseUntil=elapsed+.17;
   if(facility)notify('敵に再発見された！');
   return;
  }
  if(facility&&(!sight||tooFar))facilityNoticeReady(e,dt,false);
  if(run.mapVersion===5){updateV5Search(e,elapsed,dt,def);return}
  const reached=distance(e,{x:e.lastX,y:e.lastY})<12;
  if(elapsed>=e.phaseUntil||(!facility&&reached)){
   e.mode='patrol';e.targetX=e.x;e.targetY=e.y;return;
  }
  if(facility&&reached){
   // Inspect the last known location for a few seconds, rather than
   // immediately forgetting the player upon reaching their last position.
   const turn=dt*.85,c=Math.cos(turn),si=Math.sin(turn);
   const fx=e.facingX,fy=e.facingY;
   e.facingX=fx*c-fy*si;e.facingY=fx*si+fy*c;
  }else enemyMoveTowards(e,e.lastX,e.lastY,def.speed*.72,dt,def.radius);
  return;
 }
 if(e.mode==='chase'){
  if(tooFar||elapsed-e.lastSeen>(run.mapVersion===5?TILED_BALANCE.chaseMemory:facility?4.3:2.1)){
   if(run.mapVersion===5)startV5Search(e,elapsed,rawDef);
   else{
    e.mode='search';if(facility)e.notice=0;
    e.phaseUntil=elapsed+(facility?3.6:1.7);
   }
   return;
  }
  const warnings=run.enemies.reduce((n,enemy)=>n+(enemy.mode==='windup'?1:0),0);
  // R5.65: visible, facing-aware windups; a clear ray alone is not awareness.
  if(d<=def.range+(run.mapVersion===5?19:12)&&elapsed>=e.attackAt&&warnings<ENEMY_WINDUP_CAP&&
    (run.mapVersion===5?sight:canSeeBetween(e,p))){
   e.mode='windup';e.phaseUntil=elapsed+def.windup;
   // At point-blank overlap, normalize using the last valid facing vector.
   // Never store a (0,0) strike direction.
   if(d>.001){e.aimX=(p.x-e.x)/d;e.aimY=(p.y-e.y)/d}
   else{
    const fd=Math.hypot(e.facingX,e.facingY);
    e.aimX=fd>.001?e.facingX/fd:1;
    e.aimY=fd>.001?e.facingY/fd:0;
   }
   return;
  }
  if(d>def.range*.83){
   // Fast enemies briefly sidestep close to a visible player, but return to
   // direct pursuit. All movement still obeys the collision geometry.
   if(run.mapVersion>=4&&e.kind==='fast'&&sight&&d>def.range+24&&d<102&&elapsed%4<1.0){
    const side=Math.round(e.homeX/40)%2===0?1:-1;
    const tx=p.x+(e.y-p.y)/Math.max(d,1)*side*65;
    const ty=p.y+(p.x-e.x)/Math.max(d,1)*side*65;
    enemyMoveTowards(e,tx,ty,facilityPursuitSpeed(e,def,sight)*.86,dt,def.radius);
   }else{
    const target=sight?p:{x:e.lastX,y:e.lastY};
    const chaseBoost=1; // V5 no longer adds a hidden sprint multiplier on top of chaseSpeed.
    enemyMoveTowards(e,target.x,target.y,facilityPursuitSpeed(e,def,sight)*chaseBoost,dt,def.radius);
   }
  }
 }
}
function raidElapsed(){return run?Math.max(0,((run.paused?run.pausedAt:Date.now())-run.start)/1000):0}
function remaining(){return run?run.mapVersion===3?DURATION:Math.max(0,run.duration-raidElapsed()):0}
function lose(reason){
 if(!run||run.status!=='playing')return;
 settleRun('lost',reason);
}
function openContainer(){
 if(!run||run.status!=='playing'||run.paused||run.mapVersion<2)return;
 const c=nearContainer();
 if(!c){notify('棚やロッカーに近づいてください');return}
 // Do not allow an instant freeze while an enemy is attacking at point blank.
 const threatened=run.enemies.some(e=>distance(e,run.player)<115&&['chase','windup'].includes(e.mode));
 if(threatened){notify('敵に追われている間は調べられません');return}
 run.lootOpenId=c.id;
 if(run.mapVersion===5)run.lootOpenRevision=(run.lootOpenRevision||0)+1;
 togglePause();
}
// R6.05: V5 inventory can hold at most 250 entries and the next token
// must fit the existing <=1000 checkpoint contract. Previously single
// pickup skipped both guards and could make its own checkpoint unrestorable.
function canStoreContainerRewards(count=1){
 return !!run&&Number.isSafeInteger(count)&&count>0&&
  Number.isSafeInteger(run.lootSerial)&&run.lootSerial>=1&&
  run.loot.length+count<=250&&run.lootSerial+count<=1000;
}
// R6.68: Compare the additional sale REFERENCE value against the entire
// unprotected stake and the loss of movement speed BEFORE taking sealed loot.
// The newly taken items have no pouch protection yet. Reading this never
// changes the roll, chest, bag, guards, clock or checkpoint.
function v5PickupTradeoffHTML(proposed){
 if(run?.mapVersion!==5||!Array.isArray(proposed)||proposed.length<=run.loot.length)return '';
 const newItems=proposed.slice(run.loot.length);
 const secured=lootSummary().secured;
 const gain=lootBaseTotal(newItems);
 const exposed=Math.max(0,lootBaseTotal(proposed)-secured);
 const before=Math.round(carrySpeedFactor(run.loot,run.stats.weightLimit)*100);
 const after=Math.round(carrySpeedFactor(proposed,run.stats.weightLimit)*100);
 return '<small class="exp-container-tradeoff" data-slowed="'+(after<before)+'">'+
  '追加の売却基準 +'+lootCurrency(gain)+'（回収直後は未保護）'+
  ' ／ 回収後の未保護合計 '+lootCurrency(exposed)+
  ' ／ 速度 '+before+'%→'+after+'%'+
  (after<before?'。重い場合は必要な品だけ選ぶ方法もあります。':'')+
  '</small>';
}
function containerPanel(){
 const c=(run.containers||[]).find(v=>v.id===run.lootOpenId);
 if(!c){run.lootOpenId=null;return ''}
 const layout=mapFor(run.mapVersion),specs=layout.types[c.kind],room=layout.rooms.find(r=>r.id===c.room),name=room?.name||'店内';
 const tier=run.mapVersion>=4?mapFor(run.mapVersion).supplyTierForContainer(c):null;
 const expectation=run.mapVersion===5?v5CacheGrade(tier):
  tier==='ultra'?'最上位物資':tier==='high'?'高級物資':tier==='mid'?'中級物資':'一般物資';
 const reveal=run.mapVersion===5?v5CacheReveal(c):null;
 const revealLine=reveal?'<div class="exp-cache-reveal" data-reveal="'+
  (reveal.rareCount?'rare':'ordinary')+'" role="status"><strong>'+
  (reveal.rareCount?'高レア発見！ '+reveal.top+'／SSR以上 '+reveal.rareCount+'点':
   '今回の残り物資 '+reveal.count+'点')+'</strong><small>残りの売却基準総額 '+
  lootCurrency(reveal.value)+' ／ 重量 '+formatWeight(reveal.weight)+'kg</small></div>':'';
 const chanceLine=run.mapVersion===5&&tier?
  'SSR以上の抽選確率：1点あたり約'+v5SsrPlusPercent(tier).toFixed(1)+'%。中身は出撃時に確定・結果の保証なし。':'';
 const restrictedNote=run.mapVersion===5&&!c.opened&&['high','ultra'].includes(tier)?
  '<p class="exp-restricted-cache-notice">⚠ 制限区画：物資を回収すると付近の警備兵が早めに活動します。近くで巡回中の警備兵1体が回収地点を調査する場合があります（プレイヤーの位置は追跡しません）。敵の総数上限・攻撃力は変わりません。</p>':'';
 const roomRecord=run.mapVersion===5?v5RoomSupplyLedger(layout).find(v=>v.name===layout.themeAt(c)):null;
 const roomLine=roomRecord?'<p class="exp-container-room-progress">'+
  'この区画：未調査 '+roomRecord.unopened+'か所 ／ 開封済・回収途中 '+roomRecord.openedWithLoot+
  'か所。詳細地図の探索台帳で他区画と比較できます。</p>':'';
 const returnDistance=run.mapVersion===5?v5JettisonReturnDistance():null;
 const routeLabel=returnDistance?.basis==='B1実地形の最短セル'?'B1実地形':'直線';
 const closedExit=!run.undergroundEntered&&run.vaultSealed&&!run.vaultHatchUsed;
 const unknownRouteNote=closedExit?'非常ハッチ利用後に帰還経路を確認':'詳細地図で帰還経路を確認';
 const revision=run.mapVersion===5?String(run.lootOpenRevision||0):'';
 const full=!canStoreContainerRewards();
 const batch=run.mapVersion===5&&c.contents.length>=2&&canStoreContainerRewards(c.contents.length)?
  (()=>{const proposed=[...run.loot,...c.contents];
   const cargo=v5CargoRisk(proposed),impact=v5PickupReturnImpact(proposed,returnDistance);
   const speed=Math.round(carrySpeedFactor(proposed,run.stats.weightLimit)*100);
   const travel=impact?' ／ 出口まで'+routeLabel+'下限'+impact.afterSeconds+'秒以上'+
    '（今より+'+impact.addedSeconds+'秒）'+(impact.urgent?'・帰還を優先':''):
    ' ／ 出口への経路未確定（'+unknownRouteNote+'）';
   return '<div class="exp-container-batch" data-risk="'+(impact?.urgent?'urgent':impact?'normal':'unknown')+'">'+
    '<strong>まとめて回収 '+c.contents.length+'点</strong><small>回収後 '+cargo.text+
    ' ／ 移動速度'+speed+'%'+travel+'</small>'+
    v5PickupTradeoffHTML(proposed)+
    '<button type="button" data-explore="loot-take-all" data-container="'+escapeHTML(c.id)+
    '" data-revision="'+revision+'" aria-label="中身'+c.contents.length+'点をまとめて回収">まとめて取る</button></div>';
  })():'';
 // R6.65: A chest closes straight back into live combat, unlike the
 // separate pause menu. Warn immediately beside the resume button only
 // after this exact high-risk U08 cache has been opened.
 const u08ResumeNote=c.id==='tiled-loot-10'&&v5NearOpenedU08()?
  '<p class="exp-container-u08-resume" data-alert="u08-resume" role="note">'+
   '<strong>探索へ戻ると警備・時間も動きます。</strong>'+
   ' 赤金地点では即移動・遮蔽を検討。'+
   '壁の陰も安全を保証しません。</p>':'';
 const collectionFocus=run.mapVersion===5?v5CollectionProgress().focus:null;
 const contents=c.contents.map((v,i)=>{
  const it=item(v.id);
  const proposed=run.mapVersion===5?[...run.loot,v]:null;
  const after=proposed?Math.round(carrySpeedFactor(proposed,run.stats.weightLimit)*100):null;
  const extra=proposed?' ／ 回収後 '+v5CargoRisk(proposed).text+
   (after<Math.round(carrySpeedFactor(run.loot,run.stats.weightLimit)*100)?'（減速）':''):'';
  const impact=proposed?v5PickupReturnImpact(proposed,returnDistance):null;
  const density=lootBaseValue(v)*10/Math.max(1,weightTenths(v.id));
  const returnText=impact?
   ' ／ 帰還の'+routeLabel+'下限 '+impact.afterSeconds+'秒以上'+
   '（今より+'+impact.addedSeconds+'秒）'+(impact.urgent?' ・ 帰還優先':''):
   ' ／ 帰還経路未確定（'+unknownRouteNote+'）';
  const returnHint=proposed?'<small class="exp-pickup-return" data-risk="'+
   (impact?.urgent?'urgent':impact?'normal':'unknown')+'">'+
   '価値/kg '+lootCurrency(density)+returnText+'</small>'+
   v5PickupTradeoffHTML(proposed):'';
  return '<div class="exp-container-line"><img src="'+it.image+'" alt=""><span><strong>'+escapeHTML(it.name)+'</strong><small>'+it.rarity+' ・ '+QNAME[v.q]+' ・ '+itemWeightLine(it)+extra+'</small>'+(run.mapVersion===5?v5CollectionCandidateHTML(it,collectionFocus,run.loot):'')+returnHint+'</span>'+
   '<button type="button" data-explore="loot-take" data-container="'+escapeHTML(c.id)+'" data-i="'+i+
   '"'+(run.mapVersion===5?' data-revision="'+revision+'"':'')+
   (run.mapVersion===5&&full?' disabled aria-label="バッグの保存上限に達したため回収できません"':
    ' aria-label="'+escapeHTML(it.name)+'を回収"')+'>'+(full&&run.mapVersion===5?'満杯':'取る')+'</button></div>';
 }).join('')||'<p class="exp-container-empty">中身はすべて回収済みです</p>';
 return '<div class="exp-pause-overlay exp-container-overlay" role="dialog" aria-modal="true" aria-label="回収品を選ぶ"><div class="exp-pause-card exp-container-card">'+
 '<small class="exp-container-location">'+escapeHTML(name)+(tier?' ／ '+expectation:'')+'</small><h2>'+escapeHTML(specs.name)+'</h2>'+
 '<p>選んでいる間は敵・戦闘・時間が完全停止。欲しいものだけ回収できます。</p>'+
 (run.mapVersion===5?'<p class="exp-container-risk">現在の荷重：'+v5CargoRisk().text+'。拾った後もバッグから捨てられます。</p>':'')+
 // Secondary facts remain accessible without pushing actual loot below long paragraphs.
 (run.mapVersion===5?'<details class="exp-container-reference"><summary>帰還計算・抽選確率・区画の補足</summary>':'')+
 (run.mapVersion===5?'<p class="exp-container-return-note">'+
  (returnDistance?(run.undergroundEntered?
   'B1の帰還下限は実地形で通れる最短セル経路。':'1Fの帰還下限は出口までの直線距離。')+
   '敵の巡回・戦闘・曲がり角での操作時間は含みません。':
   '出口までの帰路を確定できません。'+unknownRouteNote+'。移動時間を推測表示しません。')+
  ' 計算上の下限であり、安全や生還時間を保証しません。</p>':'')+
 (chanceLine?'<p class="exp-container-odds">'+chanceLine+'</p>':'')+
 (run.mapVersion===5?roomLine+'</details>':roomLine)+
 restrictedNote+revealLine+batch+
 (run.mapVersion===5&&full&&c.contents.length?
  '<p class="exp-container-capacity-warning" role="status">バッグの保存上限です。回収せずに戻ってください。既に持っている財宝の整理はバッグから行えます。</p>':'')+
 '<div class="exp-container-items">'+contents+'</div>'+
 '<div class="exp-container-footer"><strong>'+weightLabel().text+'</strong><span>バッグ '+run.loot.length+'点</span></div>'+
 (run.mapVersion===5?'<p class="exp-container-owned-risk">'+v5BagLossNote()+
  '。回収後に整理する場合は探索に戻る必要があり、敵と時計が再開します。</p>':'')+
 // Keep exactly one resume control next to the U08 risk text. Mobile CSS
 // pins this dock to the bottom of the *outer* (single) chest scroller.
 (run.mapVersion===5?'<div class="exp-container-exit-dock">':'')+
 u08ResumeNote+
 '<button type="button" class="exp-resume" data-explore="loot-close">探索に戻る</button>'+
 (run.mapVersion===5?'</div>':'')+'</div></div>';
}
function takeContainerItem(button){
 if(!run||run.status!=='playing'||run.mapVersion<2||!run.paused||
  !run.lootOpenId||actionPersisting)return;
 const c=run.containers.find(v=>v.id===run.lootOpenId);
 if(!c||button.dataset.container!==c.id)return;
 if(run.mapVersion===5&&button.dataset.revision!==undefined&&
  button.dataset.revision!==String(run.lootOpenRevision||0))return;
 const i=Number(button.dataset.i);if(!Number.isInteger(i)||i<0||i>=c.contents.length)return;
 const reward=c.contents[i];if(!rewardValid(reward)||!canStoreContainerRewards())return;
 const firstPickup=run.mapVersion===5&&!c.opened;
 // Item removal and addition are checkpointed together, preserving the sealed outcome.
 c.contents.splice(i,1);c.opened=true;
 run.loot.push({...reward,tid:run.lootSerial++});
 if(firstPickup)v5InvestigateRestrictedCache(c);
 if(run.mapVersion===5)run.lootOpenRevision=(run.lootOpenRevision||0)+1;
 stageRunCheckpoint();
 saveWithCommit(()=>{
  if(run?.mapVersion===5)refreshV5ContainerPanel();
  else{const layer=document.getElementById('exp-pause-layer');if(layer)layer.innerHTML=pausePanel();}
  updateHUD(true);
 });
}
// R6.02: atomic collection of already-sealed rewards. No reroll or
// duplicate from repeated taps, and no extra fields in the raid checkpoint.
function takeAllContainerItems(button){
 if(!run||run.status!=='playing'||run.mapVersion!==5||!run.paused||
  !run.lootOpenId||actionPersisting)return;
 const c=run.containers.find(v=>v.id===run.lootOpenId);
 if(!c||button.dataset.container!==c.id||!Array.isArray(c.contents)||
  !c.contents.length||!c.contents.every(rewardValid))return;
 if(button.dataset.revision!==undefined&&
  button.dataset.revision!==String(run.lootOpenRevision||0))return;
 const n=c.contents.length;
 if(!canStoreContainerRewards(n))return;
 const firstPickup=!c.opened;
 const rewards=c.contents.map((v,i)=>({...v,tid:run.lootSerial+i}));
 c.contents=[];c.opened=true;run.loot.push(...rewards);run.lootSerial+=n;
 if(firstPickup)v5InvestigateRestrictedCache(c);
 run.lootOpenRevision=(run.lootOpenRevision||0)+1;
 stageRunCheckpoint();
 saveWithCommit(()=>{
  if(run?.mapVersion===5)refreshV5ContainerPanel();
  else{const layer=document.getElementById('exp-pause-layer');if(layer)layer.innerHTML=pausePanel();}
  updateHUD(true);
 });
}
function closeContainer(){
 if(!run||!run.lootOpenId||!run.paused)return;
 run.lootOpenId=null;
 togglePause();
 if(run.cacheNoiseNote){
  run.cacheNoiseNote=false;
  notify('警備兵が回収音に反応！物資置き場を調査中。遮蔽物から迂回しよう');
  updateHUD(true);
 }
}
function interact(){
 if(!run||run.status!=='playing'||run.paused)return;
 if(useBasementInteraction())return;
 if(useVaultInteraction())return;
 if(run.mapVersion>=2){openContainer();return}
 let near=run.chests.filter(c=>!c.opened&&distance(c,run.player)<INTERACT_RANGE).sort((a,b)=>distance(a,run.player)-distance(b,run.player))[0];
 if(!near){notify('宝箱に近づいてください');return}
 near.opened=true;
 const reward=near.reward; // Selected when the raid began, not during animation.
 run.loot.push({...reward,tid:run.lootSerial++});
 // R5.7 raids seal the ticket roll at sortie. Legacy checkpoints retain
 // their former single opening roll when the ticket field is absent.
 if(near.ticket===true||(near.ticket===undefined&&Math.random()<.10))run.tickets++;
 const tier=carryTier(run.loot,run.stats.weightLimit);
 notify('獲得：'+item(reward.id).name+(tier?' ⚠重量超過・速度'+Math.round(carrySpeedFactor(run.loot,run.stats.weightLimit)*100)+'%':''));
 saveRunCheckpoint(true);draw();updateHUD(true);
}
function bank(){
 if(!run||run.status!=='playing'||actionPersisting||!storageReady)return;
 if(run.mapVersion>=4&&remaining()<=0){
  lose('制限時間を過ぎたため戦利品を失いました');return;
 }
 if(distance(run.player,exitPoint())>58){notify('緑色の出口まで戻ってください');return}
 settleRun('escaped');
}
function performAttack(manual,elapsed){
 if(!run||run.status!=='playing'||run.paused||elapsed<run.attackAt)return false;
 const p=run.player,profile=weaponProfile(run.weaponSlot),style=profile.pattern?{...WEAPON_STYLES[profile.style],...profile.pattern}:WEAPON_STYLES[profile.style];
 const assistedManual=manual&&run.mapVersion>=4;
 const facing=directionValid(run.facing)?run.facing:{x:1,y:0};
 let closest=null,closestDist=Infinity;
 for(const e of run.enemies){
  const d=distance(e,p);
  if(d>style.range+enemyDefinition(e.kind).radius||!canSeeBetween(p,e))continue;
  const dot=d<.001?1:((e.x-p.x)*facing.x+(e.y-p.y)*facing.y)/d;
  if(manual&&!assistedManual&&dot<Math.cos(style.arc))continue;
  const score=manual&&!assistedManual?d-dot*14:d;
  if(score<closestDist){closest=e;closestDist=score}
 }
 if(!closest&&!manual)return false;
 // Manual attacks respect player facing. Auto attacks rotate towards the nearest visible enemy.
 const aim=(manual&&!assistedManual)||!closest||distance(closest,p)<.001?{x:facing.x,y:facing.y}:
  {x:(closest.x-p.x)/distance(closest,p),y:(closest.y-p.y)/distance(closest,p)};
 const hitList=Combat.attackTargets(p,run.enemies,aim,profile.style,canSeeBetween,
  run.mapVersion===5?TILED_ENEMY_TYPES:run.mapVersion>=4?FACILITY_ENEMY_TYPES:ENEMY_TYPES,profile.pattern);
 // Do not let weapon switching reset this cooldown.
 run.manualAttack=false;
 // V4 manual timing is the skill reward; AUTO stays convenient but fires
  // 20% fewer attacks per second than a player repeatedly tapping.
  run.attackCycle=style.cooldown*(run.mapVersion>=4&&!manual?1.25:1);
 run.attackAt=elapsed+run.attackCycle;
 const now=Date.now();
 run.slash={x:p.x,y:p.y,dx:aim.x,dy:aim.y,style:profile.style,range:style.range,arc:style.arc,until:now+style.animationMs};
 if(!Array.isArray(run.damageTexts))run.damageTexts=[];
 // R6.01: visuals are transient and never written into a raid checkpoint.
 // A missed V5 manual swing still costs the normal cooldown; AUTO never swings at air.
 if(run.mapVersion===5&&!hitList.length)run.damageTexts.push({
  x:p.x+aim.x*Math.min(style.range,80),y:p.y+aim.y*Math.min(style.range,80)-22,
  miss:true,color:'#c4c9be',until:now+440
 });
 run.lastAttackHits=hitList.length;
 for(const target of hitList){
  const affinity=affinityMultiplier(profile.style,target.kind);
  const baseDamage=Combat.hitDamage(profile.attack,profile.style,target.kind);
  const damage=Combat.equipmentDamage(baseDamage,profile,target.kind,run.mapVersion);
  target.hp-=damage;target.hitUntil=elapsed+.22;
  let statusText='';
  if(target.hp>0){
   if(profile.effect&&profile.effect!=='none')statusText=Combat.applyEquipmentEffect(profile,target,elapsed,Math.random);
   else statusText=Combat.applyHitEffect(profile.style,target,elapsed,Math.random);
  }
  // A well-timed strike interrupts standard/fast windups, not heavy armor.
  if(run.mapVersion>=4&&target.mode==='windup'&&target.kind!=='heavy'&&target.hp>0&&elapsed>=(target.staggerResistUntil||0)){
   target.mode='recover';target.phaseUntil=elapsed+(run.mapVersion===5?.52:.36);
   target.attackAt=Math.max(target.attackAt,elapsed+(run.mapVersion===5?1.10:.85));
    target.staggerResistUntil=elapsed+2.4; // Cannot interrupt every consecutive attack.
  }
  if(target.mode==='patrol'||target.mode==='search'){
   const d=distance(target,p);
   target.mode='alert';target.phaseUntil=elapsed+.15;
   target.lastSeen=elapsed;target.lastX=p.x;target.lastY=p.y;
   target.facingX=(p.x-target.x)/Math.max(d,1);target.facingY=(p.y-target.y)/Math.max(d,1);
  }
  if(profile.style==='strike'&&target.kind!=='heavy'&&target.hp>0){
   const d=Math.max(1,distance(target,p));
   move(target,(target.x-p.x)/d*10,(target.y-p.y)/d*10,1,enemyDefinition(target.kind).radius);
  }
  run.damageTexts.push({x:target.x,y:target.y-22,value:damage,color:style.effect,
   advantage:affinity>1||damage>baseDamage,
   impactStyle:run.mapVersion===5?profile.style:null,
   statusText:run.mapVersion===5?statusText:'',
   finisher:run.mapVersion===5&&target.hp<=0,until:now+560});
  if(target.hp<=0){run.enemies.splice(run.enemies.indexOf(target),1);run.kills++}
 }
 if(run.damageTexts.length>18)run.damageTexts=run.damageTexts.slice(-18);
 return true;
}
function swapWeapon(){
 if(!run||run.status!=='playing'||run.paused)return;
 run.weaponSlot=1-run.weaponSlot;
 run.manualAttack=false;
 const profile=weaponProfile(run.weaponSlot);
 notify((run.weaponSlot===0?'メイン':'サブ')+'：'+profile.name+'（'+WEAPON_STYLES[profile.style].name+'）');
 saveRunCheckpoint(true);updateHUD(true);
}
function requestManualAttack(){
 if(!run||run.status!=='playing'||run.paused)return;
 const elapsed=raidElapsed();
 if(!performAttack(true,elapsed)){
  // Queue a single press while the current strike is cooling down.
  run.manualAttack=true;
  notify('攻撃準備中…');
 }else notify(run.mapVersion===5?(run.lastAttackHits?'命中！':'空振り'):'攻撃！');
}
function tick(dt){
 if(!run||run.status!=='playing'||run.paused)return;
 const elapsed=(Date.now()-run.start)/1000;
 if((run.mapVersion<3||run.mapVersion>=4)&&elapsed>=run.duration){
  lose('時間切れで戦利品を失いました');return;
 }
 const p=run.player;
 // Use exactly the same non-rounded factor as actual V5 movement.
 const cargoFactor=run.mapVersion===5?carrySpeedFactor(run.loot,run.stats.weightLimit):null;
 // Active simulation seconds (not wall clock or background/pause time).
 if(run.mapVersion===5){
  perf.sampledSeconds+=dt;
  const pct=Math.round(cargoFactor*100);
  if(pct<85)perf.burdenSeconds+=dt;
  if(pct<60)perf.criticalBurdenSeconds+=dt;
  perf.minCarryPct=Math.min(perf.minCarryPct,pct);
  if(run.enemies.some(e=>distance(e,p)<240))perf.nearSeconds+=dt;
  if(run.enemies.some(e=>['alert','chase','windup','recover'].includes(e.mode)&&distance(e,p)<650))
   perf.threatSeconds+=dt;
 }
 let vx=(keys.has('d')||keys.has('ArrowRight')?1:0)-(keys.has('a')||keys.has('ArrowLeft')?1:0)+run.joy.x;
 let vy=(keys.has('s')||keys.has('ArrowDown')?1:0)-(keys.has('w')||keys.has('ArrowUp')?1:0)+run.joy.y;
 // Analog joystick: partial tilt gives partial speed; keyboard still reaches full speed.
 const length=Math.hypot(vx,vy);
 if(length>1){vx/=length;vy/=length}
 // Fast, frame-rate-independent ease-in/out (about 40ms) removes abrupt velocity changes.
 const steer=run.steer||(run.steer={x:0,y:0});
 const follow=1-Math.exp(-dt*(length>.01?25:30));
 steer.x+=(vx-steer.x)*follow;steer.y+=(vy-steer.y)*follow;
 const steerLength=Math.hypot(steer.x,steer.y);
 if(steerLength>.008){
  run.facing={x:steer.x/steerLength,y:steer.y/steerLength};
  const speed=run.stats.speed*(run.mapVersion===5?TILED_BALANCE.playerSpeedFactor:1)*(run.mapVersion===5?cargoFactor:carrySpeedFactor(run.loot,run.stats.weightLimit));
   move(p,steer.x*speed,steer.y*speed,dt,12);
 }
 if(run.mapVersion===5)sealVaultOnEntry();
 if(run.mapVersion>=3){
  const zone=mapFor(run.mapVersion).roomAt(p);
  if(zone>=0&&!run.visitedRooms.includes(zone))run.visitedRooms.push(zone);
 }
 if(run.mapVersion>=4)activateFacilityGuardPosts();
 run.dodgeCooldown=Math.max(0,run.dodgeCooldown-dt);run.dodgeTime=Math.max(0,run.dodgeTime-dt);
 if(elapsed>=run.spawnAt){
  // Recycle abandoned guards beyond the encounter area, never active pursuers.
  if(run.mapVersion>=4)recycleDistantFacilityGuards();
  // Gradual pressure: one enemy per interval rather than instantaneous waves.
  spawnEnemy();
  // Faster periodic reinforcements, but no instantaneous wave or endless
  // mob: liveEnemyCap is still hard-bounded and all spawns require free floor.
  run.spawnAt=elapsed+(run.mapVersion>=4?(facilityThreatLevel()>=2?14:16):Math.max(11,20-elapsed/32));
 }
 p.invuln=Math.max(0,p.invuln-dt);
 // Status timers use active raid elapsed time, not wall-clock time.
 for(let i=run.enemies.length-1;i>=0;i--){
  const e=run.enemies[i],dot=Combat.advanceEffects(e,elapsed);
  if(dot>0){
   e.hp-=dot;e.hitUntil=elapsed+.16;
   run.damageTexts.push({x:e.x,y:e.y-22,value:dot,color:'#f6a6a3',advantage:false,until:Date.now()+560});
   if(e.hp<=0){run.enemies.splice(i,1);run.kills++}
  }
 }
 if(run.damageTexts.length>18)run.damageTexts=run.damageTexts.slice(-18);
 for(const enemy of run.enemies){
  updateEnemy(enemy,elapsed,dt);
  if(run.status!=='playing')return;
 }
 separateOverlappingEnemies(dt);
 if(run.manualAttack&&elapsed>=run.attackAt)performAttack(true,elapsed);
 else if(run.autoAttack&&elapsed>=run.attackAt)performAttack(false,elapsed);
 // R6.81: derive exposure only AFTER live enemy AI and combat. The
 // existing HUD state is authoritative; these numbers change no AI rules.
 if(run.mapVersion===5){
  const aware=run.enemies.some(e=>e.mode!=='patrol'||(e.notice||0)>.025);
  const mode=aware?stealthSituation().mode:'hidden';
  if(mode==='chase')perf.foundSeconds+=dt;
  if(mode==='evade')perf.cutSightSeconds+=dt;
  if(mode==='search')perf.searchingSeconds+=dt;
  if(perf.lastAwareness==='chase'&&mode==='evade')perf.sightBreaks++;
  perf.lastAwareness=mode;
 }
}
function drawVaultMarkers(ox,oy,w,h){
 if(run?.mapVersion!==5)return;
 const layout=vaultLayout();
 const key=layout?.vaultKeycard,gate=layout?.vaultGate,hatch=layout?.vaultHatch;
 if(key&&!run.hasKeycard){
  const x=key.x-ox,y=key.y-oy;
  if(x>-40&&x<w+40&&y>-40&&y<h+40){
   ctx.fillStyle='rgba(54,216,219,.23)';ctx.fillRect(x-21,y-18,42,36);
   ctx.strokeStyle='#a2ffff';ctx.lineWidth=2;ctx.strokeRect(x-21,y-18,42,36);
   ctx.fillStyle='#e5ffff';ctx.font='bold 12px system-ui';ctx.textAlign='center';ctx.fillText('KEY',x,y+4);
  }
 }
 if(gate){
  const x=gate.x-ox,y=gate.y-oy;
  if(x>-60&&x<w+60&&y>-60&&y<h+60){
   const locked=run.vaultSealed||!run.vaultUnlocked;
   ctx.fillStyle=run.vaultSealed?'rgba(174,48,53,.93)':locked?'rgba(215,151,55,.90)':'rgba(67,166,110,.65)';
   ctx.fillRect(x-21,y-21,42,42);
   ctx.strokeStyle=run.vaultSealed?'#ffb4b4':'#fff4b2';ctx.lineWidth=3;ctx.strokeRect(x-21,y-21,42,42);
   ctx.fillStyle='#fff';ctx.font='bold 10px system-ui';ctx.textAlign='center';
   ctx.fillText(run.vaultSealed?'CLOSED':locked?'KEY':'OPEN',x,y+4);
  }
 }
 if(hatch&&!run.vaultHatchUsed){
  const x=hatch.x-ox,y=hatch.y-oy;
  if(x>-40&&x<w+40&&y>-40&&y<h+40){
   ctx.fillStyle='rgba(51,119,143,.72)';ctx.fillRect(x-20,y-20,40,40);
   ctx.strokeStyle='#c5fcfa';ctx.lineWidth=2;ctx.strokeRect(x-20,y-20,40,40);
   ctx.fillStyle='#d9ffff';ctx.font='bold 11px system-ui';ctx.textAlign='center';ctx.fillText('↗',x,y+4);
  }
 }
 if(!run.undergroundEntered){
  const mark=(p,label,color)=>{
   const x=p.x-ox,y=p.y-oy;
   if(x< -40||y< -40||x>w+40||y>h+40)return;
   ctx.fillStyle='rgba(18,42,49,.87)';ctx.fillRect(x-21,y-21,42,42);
   ctx.strokeStyle=color;ctx.lineWidth=2;ctx.strokeRect(x-21,y-21,42,42);
   ctx.fillStyle='#f0f8f1';ctx.font='bold 10px system-ui';ctx.textAlign='center';
   ctx.fillText(label,x,y+4);
  };
  if(!run.basementKeyTaken&&basementKeyMarker())mark(basementKeyMarker(),'B1 KEY','#f9cf76');
  if(basementDoorMarker())mark(basementDoorMarker(),'B1','#72d1ba');
 }
}
// R5.67: alarm lighting reads saved vaultAlarm; visual pulse is derived from
// active raid time and never written to a checkpoint. Motion-sensitive
// players see a steady warning lamp instead of a flashing effect.
function v5AlarmVisual(elapsed=raidElapsed(),reduced=!!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches){
 if(run?.mapVersion!==5||!run.vaultAlarm)return {alarm:false,pulse:0};
 return {alarm:true,pulse:reduced?.5:.5+.5*Math.sin(Math.max(0,elapsed)*Math.PI*2/2.8)};
}
// R6.27: rendering-only mobile camera. More world pixels fit in the SAME
// full-screen canvas; world physics, enemy notice, loot and collision do not
// depend on this scale. Touch devices only: desktop stays 1:1.
function v5CameraScale(){
 if(run?.mapVersion!==5||!(window.navigator?.maxTouchPoints>0))return 1;
 if(VIEW.w>1100||VIEW.h>1000)return 1;
 return VIEW.w>VIEW.h?.82:.89; // landscape +22%, portrait +12% visible area per axis
}
function draw(){
 if(!ctx||!run||run.status!=='playing')return;
 const zoom=typeof ctx.setTransform==='function'?v5CameraScale():1;
 const p=run.player,w=VIEW.w/zoom,h=VIEW.h/zoom;
 const ox=clamp(p.x-w/2,0,Math.max(0,WORLD.w-w)),oy=clamp(p.y-h/2,0,Math.max(0,WORLD.h-h));
 // Reset before every frame: Safari resizes the backing canvas on rotation.
 if(typeof ctx.setTransform==='function')ctx.setTransform(zoom,0,0,zoom,0,0);
 ctx.clearRect(0,0,w,h);
 const area=areaProfile(run.area);
 if(run.mapVersion===5&&mapFor(5))mapFor(5).drawScene(ctx,ox,oy,v5AlarmVisual());
 else if(run.mapVersion>=3&&mapFor(run.mapVersion))mapFor(run.mapVersion).drawScene(ctx,ox,oy,w,h);
 else{
  ctx.fillStyle=area.floor;ctx.fillRect(0,0,w,h);
  ctx.lineWidth=1;ctx.strokeStyle=area.grid;
  for(let x=-ox%40;x<w;x+=40){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke()}
  for(let y=-oy%40;y<h;y+=40){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke()}
  for(const b of WALLS){
   ctx.fillStyle='#111c21';ctx.fillRect(b.x-ox+5,b.y-oy+7,b.w,b.h);
   ctx.fillStyle=area.wall;ctx.fillRect(b.x-ox,b.y-oy,b.w,b.h);
   ctx.fillStyle='#74837b';ctx.fillRect(b.x-ox+5,b.y-oy+5,b.w-10,7);
  }
 }
 if(run.mapVersion===5&&run.vaultHatchUsed)vaultLayout()?.drawEscapeShutters(ctx,ox,oy,w,h,run.escapeVariant);
 drawVaultMarkers(ox,oy,w,h);
 drawFacilityVision(ox,oy,w,h);
 if(run.mapVersion>=2&&mapFor(run.mapVersion)){
  for(const room of (run.mapVersion>=3?[]:Mall.rooms)){
   const x=room.x-ox,y=room.y-oy;
   if(x+room.w<0||y+room.h<0||x>w||y>h)continue;
   ctx.fillStyle='rgba(65,88,80,.18)';ctx.fillRect(x+12,y+12,room.w-24,room.h-24);
   ctx.font='bold 11px system-ui';ctx.fillStyle='#b5c6bc';ctx.textAlign='center';
   ctx.fillText(room.name,x+room.w/2,y+28);
  }
  const colors={shelf:'#789d8c',locker:'#8aa6c8',crate:'#a48257',register:'#a8aaa5',
   wood:'#bc9459',iron:'#8798ac',safe:'#bd9cce'};
  const cacheColors={standard:'#e6c66b',mid:'#6bb9e5',high:'#bd91e8',ultra:'#ff856e'};
  for(const c of run.containers){
   const x=c.x-ox,y=c.y-oy;
   if(x<-25||x>w+25||y<-25||y>h+25)continue;
   const empty=c.contents.length===0;
   ctx.globalAlpha=empty?.32:1;
   ctx.fillStyle=colors[c.kind]||'#aaa';
   if(run.mapVersion>=4){
    const tier=mapFor(run.mapVersion).supplyTierForContainer(c);
    const shade=empty?'#69776e':cacheColors[tier];
    ctx.fillStyle=shade;
    if(tier==='high'||tier==='ultra'){
     // Diamond symbol: violet high loot, crimson-gold keycard vault loot.
     ctx.beginPath();ctx.moveTo(x,y-8);ctx.lineTo(x+8,y);
     ctx.lineTo(x,y+8);ctx.lineTo(x-8,y);ctx.closePath();ctx.fill();
     if(!empty){ctx.strokeStyle=tier==='ultra'?'#ffe4a2':'#e6d5ff';ctx.lineWidth=tier==='ultra'?2:1.4;ctx.stroke()}
    }else if(tier==='mid'){
     ctx.fillRect(x-6,y-6,12,12);
     if(!empty){ctx.strokeStyle='#d2edff';ctx.lineWidth=1;ctx.strokeRect(x-6,y-6,12,12)}
    }else ctx.fillRect(x-5,y-5,10,10);
   }else if(['shelf','locker','register'].includes(c.kind)){ctx.fillRect(x-13,y-10,26,20);ctx.fillStyle='#293834';ctx.fillRect(x-8,y-6,16,3)}
   else{ctx.fillRect(x-11,y-11,22,22);ctx.strokeStyle='#dfddd0';ctx.lineWidth=1;ctx.strokeRect(x-11,y-11,22,22)}
   if(!empty&&distance(c,p)<INTERACT_RANGE){ctx.strokeStyle='#d8d4a0';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,22,0,Math.PI*2);ctx.stroke()}
   ctx.globalAlpha=1;
  }
 }
 const exit=exitPoint();
 ctx.fillStyle='rgba(82,226,150,.13)';ctx.fillRect(exit.x-ox-38,exit.y-oy-35,76,70);
 ctx.strokeStyle='#55d39b';ctx.lineWidth=3;ctx.strokeRect(exit.x-ox-38,exit.y-oy-35,76,70);
 ctx.fillStyle='#a1f3c8';ctx.font='bold 10px system-ui';ctx.textAlign='center';
 ctx.fillText('EXIT',exit.x-ox,exit.y-oy-23);
 for(const c of run.chests){
  const x=c.x-ox,y=c.y-oy,src=chestAsset(c.type,c.opened),img=images[src];
  if(x<-50||x>w+50||y<-50||y>h+50)continue;
  if(!c.opened&&distance(c,p)<56){ctx.strokeStyle='rgba(244,210,125,.75)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,29,0,Math.PI*2);ctx.stroke()}
  if(img&&img.complete&&img.naturalWidth>=CHEST_SPRITE_SIZE*2){
   // Same on-screen anchor for both opened/closed poses; preserve full lid height.
   const sourceX=c.type===3?CHEST_SPRITE_SIZE:0;
   const sourceY=c.opened?CHEST_SPRITE_SIZE:0;
   ctx.drawImage(img,sourceX,sourceY,CHEST_SPRITE_SIZE,CHEST_SPRITE_SIZE,
    x-30,y-40,60,60);
  }else{
   ctx.fillStyle=c.type===3?'#63737c':'#ad8457';
   ctx.fillRect(x-19,y-12,38,25);
  }
 }
 // Attack cones are painted under silhouettes so the player can sidestep them.
 const elapsed=raidElapsed();
 for(const e of run.enemies){
  const def=enemyDefinition(e.kind);
  if(e.mode!=='windup')continue;
  const x=e.x-ox,y=e.y-oy,angle=Math.atan2(e.aimY,e.aimX);
  if(x<-70||x>w+70||y<-70||y>h+70)continue;
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);
  ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,def.range+12,-.99,.99);ctx.closePath();
  ctx.fillStyle=e.kind==='heavy'?'rgba(255,65,51,.33)':'rgba(255,139,72,.27)';ctx.fill();
  ctx.strokeStyle=e.kind==='heavy'?'rgba(255,102,89,.92)':'rgba(255,187,117,.9)';
  ctx.lineWidth=2;ctx.stroke();
  // Countdown line shortens to the hit frame.
  const progress=clamp(1-(e.phaseUntil-elapsed)/def.windup,0,1);
  ctx.strokeStyle='#fff0c9';ctx.lineWidth=3;
  ctx.beginPath();ctx.arc(0,0,def.range+17,-.94,-.94+1.88*progress);ctx.stroke();
  ctx.restore();
 }
 for(const e of run.enemies){
  const x=e.x-ox,y=e.y-oy,kind=e.kind||'normal',def=enemyDefinition(kind);
  if(x<-50||x>w+50||y<-50||y>h+50)continue;
  ctx.save();
  ctx.translate(x,y);
  ctx.fillStyle='rgba(0,0,0,.32)';ctx.beginPath();ctx.ellipse(2,5,def.radius+3,def.radius*.64,0,0,Math.PI*2);ctx.fill();
  const hit=e.hitUntil>elapsed;
  if(kind==='fast'){
   // Angular orange predator: visually different from the regular round enemy.
   ctx.fillStyle=hit?'#fff2d1':'#e6a14d';
   ctx.beginPath();ctx.moveTo(0,-15);ctx.lineTo(12,-1);ctx.lineTo(0,13);ctx.lineTo(-12,-1);ctx.closePath();ctx.fill();
   ctx.strokeStyle='#79432b';ctx.lineWidth=2;ctx.stroke();
   ctx.fillStyle='#422322';ctx.fillRect(-5,-2,3,3);ctx.fillRect(3,-2,3,3);
  }else if(kind==='heavy'){
   // Large, rectangular armored silhouette and plated shoulders.
   ctx.fillStyle=hit?'#f5eaff':'#6e668d';ctx.fillRect(-16,-17,32,33);
   ctx.fillStyle='#9891b3';ctx.fillRect(-20,-10,7,20);ctx.fillRect(13,-10,7,20);
   ctx.fillStyle='#443b60';ctx.fillRect(-10,-12,20,14);
   ctx.fillStyle='#d6bfdc';ctx.fillRect(-6,-8,4,4);ctx.fillRect(3,-8,4,4);
   ctx.strokeStyle='#b8a9c4';ctx.lineWidth=2;ctx.strokeRect(-16,-17,32,33);
  }else{
   ctx.fillStyle=hit?'#ffd5c5':'#b96b67';ctx.beginPath();ctx.arc(0,0,12,0,Math.PI*2);ctx.fill();
   ctx.fillStyle='#d89a8c';
   ctx.beginPath();ctx.moveTo(-10,-7);ctx.lineTo(-11,-16);ctx.lineTo(-3,-11);ctx.fill();
   ctx.beginPath();ctx.moveTo(10,-7);ctx.lineTo(11,-16);ctx.lineTo(3,-11);ctx.fill();
   ctx.fillStyle='#281d22';ctx.fillRect(-6,-3,3,3);ctx.fillRect(3,-3,3,3);
  }
  // Compact warning icons only when the enemy changes state.
  if(e.mode==='alert'||e.mode==='windup'||e.mode==='search'){
   ctx.font='bold 14px system-ui';ctx.textAlign='center';
   ctx.fillStyle=e.mode==='windup'?'#ffe1b3':e.mode==='alert'?'#ffe07f':'#c4d1cb';
   ctx.fillText(e.mode==='search'?'?':'!',0,-def.radius-16);
  }
  if(e.hp<def.hp){
   const bar=kind==='heavy'?35:27;
   ctx.fillStyle='#171b1b';ctx.fillRect(-bar/2,-def.radius-11,bar,4);
   ctx.fillStyle='#dc8874';ctx.fillRect(-bar/2,-def.radius-11,bar*Math.max(0,e.hp/def.hp),4);
  }
  ctx.restore();
 }
 ctx.fillStyle=p.invuln>0?'#b8dafa':'#58a8df';
 ctx.beginPath();ctx.arc(p.x-ox,p.y-oy,13,0,Math.PI*2);ctx.fill();
 ctx.strokeStyle='#ddf4ff';ctx.lineWidth=run.mapVersion===5?3.5:2;ctx.stroke();
 if(run.mapVersion===5){ctx.beginPath();ctx.arc(p.x-ox,p.y-oy,19,0,Math.PI*2);ctx.strokeStyle='rgba(84,193,255,.7)';ctx.lineWidth=2;ctx.stroke();}
 ctx.fillStyle='#e3f5ff';ctx.beginPath();ctx.moveTo(p.x-ox,p.y-oy-9);ctx.lineTo(p.x-ox-6,p.y-oy+6);ctx.lineTo(p.x-ox+6,p.y-oy+6);ctx.fill();
 if(run.slash&&Date.now()<run.slash.until){
  const v=run.slash,baseStyle=WEAPON_STYLES[v.style]||WEAPON_STYLES.unarmed;
  const style=v.range?{...baseStyle,range:v.range,arc:v.arc}:baseStyle;
  const remaining=(v.until-Date.now())/style.animationMs;
  const angle=Math.atan2(v.dy,v.dx),px=v.x-ox,py=v.y-oy;
  ctx.save();ctx.translate(px,py);ctx.rotate(angle);
  ctx.globalAlpha=clamp(remaining*.9,.06,.9);
  ctx.strokeStyle=style.effect;ctx.lineCap='round';
  if(v.style==='reach'||v.style==='ranged'){
   ctx.lineWidth=v.style==='ranged'?3:5;ctx.beginPath();ctx.moveTo(13,0);ctx.lineTo(style.range+7,0);ctx.stroke();
   ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(style.range-4,-7);ctx.lineTo(style.range+11,0);
   ctx.lineTo(style.range-4,7);ctx.stroke();
  }else if(v.style==='rapid'||v.style==='machine'){
   ctx.lineWidth=v.style==='machine'?5:3;
   ctx.beginPath();ctx.arc(0,0,style.range,-style.arc,style.arc);ctx.stroke();
   ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,style.range-10,-style.arc*.8,style.arc*.6);ctx.stroke();
  }else if(v.style==='slash'){
   ctx.lineWidth=5;ctx.beginPath();ctx.arc(0,0,style.range,-style.arc,style.arc);ctx.stroke();
   ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,style.range-7,-style.arc*.5,style.arc*.8);ctx.stroke();
  }else if(v.style==='whip'){
   ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,0,style.range,-style.arc,style.arc);ctx.stroke();
   ctx.beginPath();ctx.arc(0,0,style.range-12,-style.arc*.7,style.arc*.9);ctx.stroke();
  }else if(v.style==='special'){
   ctx.lineWidth=4;ctx.beginPath();ctx.arc(0,0,style.range,-style.arc,style.arc);ctx.stroke();
   ctx.lineWidth=2;ctx.beginPath();ctx.arc(style.range*.55,0,style.range*.26,0,Math.PI*2);ctx.stroke();
  }else{
   ctx.lineWidth=v.style==='strike'?7:4;
   ctx.beginPath();ctx.arc(0,0,style.range,-style.arc,style.arc);ctx.stroke();
  }
  ctx.restore();
 }
 if(Array.isArray(run.damageTexts)&&run.damageTexts.length){
  const now=Date.now();
  run.damageTexts=run.damageTexts.filter(v=>v.until>now);
  ctx.textAlign='center';ctx.font='bold 14px system-ui';
  const reduced=run.mapVersion===5&&!!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  for(const v of run.damageTexts){
   const duration=v.miss?440:560;
   const t=clamp((v.until-now)/duration,0,1);
   const shift=reduced?0:(1-t)*20;
   // Weapon-family-specific impact silhouette, drawn around the REAL hit
   // position. Only existing damage events produce a spark; no new hit roll.
   if(run.mapVersion===5&&v.impactStyle){
    const style=v.impactStyle,x=v.x-ox,y=v.y+22-oy;
    const radius=6+(reduced?0:(1-t)*9);
    ctx.save();ctx.translate(x,y);
    ctx.globalAlpha=Math.min(.85,t*1.7);
    ctx.strokeStyle=v.color;ctx.lineWidth=style==='strike'?3:2;
    ctx.beginPath();
    if(style==='rapid'||style==='slash'){
     ctx.moveTo(-radius,-radius*.65);ctx.lineTo(radius,radius*.65);
     ctx.moveTo(-radius*.55,radius);ctx.lineTo(radius*.75,-radius);
    }else if(style==='reach'||style==='ranged'){
     ctx.moveTo(-radius,0);ctx.lineTo(radius,0);
     ctx.moveTo(0,-radius);ctx.lineTo(0,radius);
    }else if(style==='machine'||style==='special'){
     for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      ctx.moveTo(Math.cos(a)*radius*.5,Math.sin(a)*radius*.5);
      ctx.lineTo(Math.cos(a)*radius*1.3,Math.sin(a)*radius*1.3);
     }
    }else if(style==='whip'){
     ctx.arc(0,0,radius,-2.5,1.3);
    }else ctx.arc(0,0,radius,0,Math.PI*2);
    ctx.stroke();ctx.restore();
   }
   ctx.globalAlpha=Math.min(1,t*2);
   const label=v.miss?'空振り':'-'+v.value;
   ctx.font=v.miss?'bold 11px system-ui':'bold 14px system-ui';
   ctx.lineWidth=3;ctx.strokeStyle='rgba(22,24,27,.85)';
   ctx.strokeText(label,v.x-ox,v.y-oy-shift);
   ctx.fillStyle=v.color;ctx.fillText(label,v.x-ox,v.y-oy-shift);
   const detail=run.mapVersion===5?
    (v.finisher?'撃破':v.statusText|| (v.advantage?'特効':'')):(v.advantage?'有利':'');
   if(detail&&!v.miss){
    ctx.font='bold 9px system-ui';
    ctx.fillText(detail,v.x-ox,v.y-oy+10-shift);
   }
  }
  ctx.font='bold 14px system-ui';
  ctx.globalAlpha=1;
 }
 // Never leak camera zoom into future drawing outside this raid frame.
 if(typeof ctx.setTransform==='function')ctx.setTransform(1,0,0,1,0,0);
}
// R5.52: a single stable, readable stealth indicator; player awareness is
// derived from existing guard state, never a separate invisible detection rule.
// R5.73: a B-route nook is recognizable cover, not automatic invisibility.
function v5InHidingAlcove(){
 return !!(run?.mapVersion===5&&run.vaultHatchUsed&&run.escapeVariant==='cover'&&
  vaultLayout()?.escapeNiches?.some(n=>distance(n,run.player)<24));
}
function stealthSituation(){
 if(!run||run.mapVersion!==5)return {mode:'hidden',percent:0,label:'未発見'};
 const enemies=run.enemies||[],p=run.player,elapsed=raidElapsed();
 const engaged=enemies.filter(e=>['alert','chase','windup','recover'].includes(e.mode));
 // Actual optics, not just the state name: guards may remember our position
 // even after cover blocks the ray. Telegraphs still pose a danger while
 // their locked strike has an unobstructed path.
 if(engaged.some(e=>(e.mode==='windup'&&facilityVisionClear(e,p))||
  facilityCanSeePlayer(e,p,enemyDefinition(e.kind),true)))
  return {mode:'chase',percent:100,label:'発見中・遮蔽物へ'};
 if(engaged.length){
  const tracking=engaged.filter(e=>e.mode==='alert'||e.mode==='chase');
  const left=tracking.length?Math.max(0,...tracking.map(e=>
   TILED_BALANCE.chaseMemory-Math.max(0,elapsed-(Number(e.lastSeen)||0)))):0;
  return {mode:'evade',percent:0,label:tracking.length&&left>0?
   '視線切断・追跡残り'+Math.ceil(left)+'秒':'視線切断・まだ警戒中'};
 }
 const notice=enemies.reduce((max,e)=>Math.max(max,Math.max(0,Number(e.notice)||0)),0);
 // R5.74: even a briefly visible patrol/search guard has real optical contact
 // before the notice meter accumulates. A nook is not automatic invisibility.
 // Read the same sight predicate as the enemy AI, without revealing hidden
 // player coordinates to guards or modifying their notice/attack state.
 const scoutingSight=enemies.some(e=>(e.mode==='patrol'||e.mode==='search')&&
  facilityCanSeePlayer(e,p,enemyDefinition(e.kind),false));
 if(scoutingSight)return {mode:'notice',percent:Math.max(1,Math.min(99,Math.round(notice/facilityNoticeThreshold()*100))),
  label:v5InHidingAlcove()?'隠れ場所・視線内！':'敵の視線内・隠れよう'};
 // R6.80: residual notice decays behind true cover. The meter must not
 // claim a CURRENT optical ray when no scouting guard can see the player.
 if(notice>.025)return {mode:'notice',percent:Math.min(99,Math.round(notice/facilityNoticeThreshold()*100)),label:'視線切断・警戒低下中'};
 const searching=enemies.filter(e=>e.mode==='search');
 if(searching.length){
  const left=Math.max(0,...searching.map(e=>Math.max(0,(Number(e.searchUntil)||elapsed)-elapsed)));
  return {mode:'search',percent:0,label:(v5InHidingAlcove()?'隠れ場所・':'捜索中・')+
   (left>0?'残り'+Math.ceil(left)+'秒':'捜索中')};
 }
 return {mode:'hidden',percent:0,label:v5InHidingAlcove()?'隠れ場所・敵の視線なし':'未発見'};
}

// R6.23: non-interactive first-sortie hints reuse the existing lightweight toast.
// This transient state lives only on a NEW V5 run and is deliberately omitted
// from snapshotRun(). Restored runs, old maps, and combat never show a guide.
function v5IntroCoachHint(){
 if(!run||run.mapVersion!==5||!run.introCoach||run.status!=='playing'||
  run.paused||run.showMap||run.lootOpenId)return '';
 const bag=document.getElementById('exp-backpack');
 if(bag?.classList?.contains?.('exp-bag-open'))return '';
 if(run.enemies.some(e=>['alert','chase','windup','recover'].includes(e.mode)))return '';
 // R6.76: a nearby searching guard suppresses optional pickup coaching.
 // This is transient presentation only, with no new AI or checkpoint state.
 if(v5ObservedReturnPressure().searching)return '';
 // Suppress optional first-sortie coaching while a sentry has optical sight
 // (or its notice meter is still decaying after cover). Use the exact HUD
 // awareness predicate; never create a second AI/detection rule.
 if(stealthSituation().mode==='notice')return '';
 const elapsed=raidElapsed(),exit=v5ExitDirection();
 // R6.87: The first-loot toast once said "use the green exit" even when
 // the irreversible vault door had sealed, or the player had entered B1.
 // Take the SAME real hatch/floor state as the persistent objective. Never
 // suggest crossing a blocked doorway or imply the optional wings are required.
 if(exit?.near&&!exit.blocked)return '緑の出口に到着：右下「脱出する」で帰還';
 if(run.loot.length>0){
  if(run.introCoach.lootAt===null)run.introCoach.lootAt=elapsed;
  if(elapsed-run.introCoach.lootAt>=8)return '';
  const alreadyProtected=run.loot.some(v=>(run.safeIds||[]).includes(v.tid));
  if(exit?.blocked)return nearVaultHatch()?
   '⛔入口封鎖中：右下「非常ハッチ」で帰還路へ':
   '⛔入口封鎖中：詳細地図で東側の非常ハッチへ';
  if(run.undergroundEntered)return alreadyProtected?
   'B1は一方通行：緑の地下専用脱出口へ':
   'B1で回収成功：⏸で保護を確認→地下専用脱出口へ';
  if(run.vaultAlarm)return alreadyProtected?
   '🚨警報中：緑の1F脱出口へ。警備を避けて帰還':
   '🚨警報中：⏸で保護を確認→1Fの緑の脱出口へ';
  return alreadyProtected?
   '保護できた！ 緑の出口で「脱出する」（鍵は任意）':
   '回収成功！ ⏸で停止→安全ポーチに最大2点保護→出口で「脱出する」';
 }
 if(elapsed>=20)return '';
 if(exit?.blocked)return nearVaultHatch()?
  '⛔入口封鎖中：右下「非常ハッチ」で帰還路へ':
  '⛔入口封鎖中：詳細地図で東側の非常ハッチへ';
 if(run.undergroundEntered)return 'B1は一方通行：詳細地図で地下専用脱出口を確認';
 if(run.vaultAlarm)return '🚨警報中：詳細地図で北東の脱出口へ';
 // Match the existing real context button / interact() priority exactly:
 // B1 gate → B1 key → vault card → hatch → vault gate → ordinary cache.
 if(nearBasementDoor())return run.basementKeyTaken?
  '地下入口：B1は任意・一方通行。右下「B1へ入る」':
  '地下入口：鍵は中央の保安区画。地上の出口でも帰還可';
 if(nearBasementKey())return 'B1の鍵の前：右下「B1の鍵を拾う」／地下は任意';
 if(nearVaultKeycard())return 'カードキーの前：右下「🔑拾う」／金庫は任意';
 if(nearVaultHatch())return '非常ハッチ：金庫に入るまで使用できません';
 if(nearVaultGate())return run.hasKeycard?
  '金庫扉：入場後は戻れない（任意）・右下で認証':
  '金庫扉：保安室のカードキーが必要（探索は任意）';
 if(nearContainer())return '物資の前：右下「調べる」→開封画面で「取る」';
 const start=mapFor(5)?.start;
 if(elapsed<10&&start&&distance(run.player,start)<110)
  return '左下をタッチして移動。棚や箱を探そう';
 return '棚や箱に近づき、右下の「調べる」で開封';
}
// R6.28: one short context message in place of persistent status strips.
// State is presentation-only and never stored in a checkpoint or used by AI.
const v5BriefState={run:null,room:'',roomUntil:0,phase:'',phaseUntil:0,highRisk:0,riskUntil:0};
function v5CompactHudBrief(stakes=null,stealth=null,now=Date.now(),bagOpen=false){
 if(!run||run.mapVersion!==5||run.status!=='playing'||run.paused||run.showMap||run.lootOpenId)
  return {text:'',level:'none'};
 // R6.55: The bag is live-time but covers the gameplay HUD. Keep its
 // transient location/threat brief out of the inventory while it is open.
 // Pass this DOM-only fact from updateHUD so the warning policy remains pure.
 if(bagOpen)return {text:'',level:'none'};
 const state=v5BriefState,room=vaultLayout()?.themeAt(run.player)||'共用通路';
 if(state.run!==run){
  state.run=run;state.room=room;state.roomUntil=now+1400;
  state.phase='';state.phaseUntil=0;state.highRisk=0;state.riskUntil=0;
 }else if(state.room!==room){
  state.room=room;state.roomUntil=now+1800;
 }
 const phase=[
  run.undergroundEntered,run.hasKeycard,run.basementKeyTaken,run.vaultUnlocked,
  run.vaultSealed,run.vaultHatchUsed,run.vaultAlarm,run.loot.length>0
 ].map(Boolean).join(':');
 if(state.phase!==phase){state.phase=phase;state.phaseUntil=now+2500}
 const highRisk=Math.max(0,Number(stakes?.unsecuredCount)||0);
 if(highRisk!==state.highRisk){
  state.highRisk=highRisk;state.riskUntil=highRisk>0?now+3000:0;
 }
 const exit=v5ExitDirection(),risk=v5ReturnRisk();
 if(exit?.near)return {text:'出口に到着：右下「脱出する」',level:'exit'};
 if(exit?.blocked)return {text:'入口封鎖：非常ハッチから帰還',level:'urgent'};
 // R6.76: actual visual danger/active pursuit comes first, but the
 // extraction clock outranks a search-only warning without current sighting.
 if(stealth&&stealth.mode!=='hidden'&&stealth.mode!=='search')
  return {text:stealth.label,level:stealth.mode==='chase'?'danger':'warning'};
 if(risk?.routeUnknown)return {text:'B1の帰路不明：詳細地図を確認',level:'warning'};
 if(risk?.urgent)return {text:'帰還優先：'+(exit?.short||'詳細地図で出口を確認'),level:'urgent'};
 if(stealth?.mode==='search')return {text:stealth.label,level:'warning'};
 if(now<state.riskUntil&&highRisk>0)
  return {text:'未保護の高レア財宝 '+highRisk+'点：バッグで保護を確認',level:'warning'};
 if(now<state.roomUntil)return {text:room,level:'room'};
 if(now<state.phaseUntil)return {text:v5ObjectiveText(stakes),level:'goal'};
 return {text:'',level:'none'};
}
function updateHUD(force=false){
 if(!run||run.status!=='playing')return;
 if(!force&&Date.now()-lastHud<110)return;
 lastHud=Date.now();
 const txt=(id,value)=>{const e=document.getElementById(id);if(e&&e.textContent!==String(value))e.textContent=value};
 const m=remaining(),min=Math.floor(m/60),sec=Math.floor(m%60);
 txt('exp-clock',run.mapVersion===3?'無制限':String(min).padStart(2,'0')+':'+String(sec).padStart(2,'0'));
 // R5.70: warn inside the existing clock, never obstructing the map with banners.
 // Only timed facility raids use 90s/45s indicators; old endless mode remains neutral.
 const clock=document.getElementById('exp-clock');
 if(clock)clock.dataset.urgency=run.mapVersion>=4?(m<=45?'critical':m<=90?'soon':'normal'):'normal';
 txt('exp-health',run.player.hp+'/'+run.stats.maxHp);
 const burden=weightLabel();
 const stakes=run.mapVersion===5?v5ExtractionStakes():null;
 txt('exp-bag',run.loot.length+'点');
 if(run.mapVersion===5){
  // R6.56: Keep the Bag button's accessible expanded state in sync with
  // the real overlay, including after pause, resume and keyboard dismissal.
  const bagToggle=document.getElementById('exp-bag-button');
  if(bagToggle)bagToggle.setAttribute('aria-expanded',String(Boolean(
   document.getElementById('exp-backpack')?.classList?.contains?.('exp-bag-open'))));
  const amounts=lootSummary();
  txt('exp-loot-base-total',lootCurrency(amounts.total));
  txt('exp-loot-base-protected',lootCurrency(amounts.secured));
  const exposure=v5BagLossPreview();
  txt('exp-loot-base-exposed',lootCurrency(exposure.exposed));
  txt('exp-loot-exposed-count',exposure.exposedCount+'点');
  txt('exp-loot-exit-distance',v5ReturnRisk().text);
  // Live stakes are scoped above both the bag and objective HUD branches.
  const rareLine=stakes.unsecuredCount?
   '未保護SSR以上 '+stakes.unsecuredCount+'点・基準 '+lootCurrency(stakes.exposedValue)+
   ' ／ ポーチ空き '+stakes.pouchFree:'';
  const bearing=v5ExitDirection(),urgent=v5ReturnRisk().urgent;
  // Use the existing small second line when no rare-loss warning occupies it.
  // Straight bearing is not route advice; the full map includes real walls.
  txt('exp-extraction-stakes',rareLine||
   ((run.loot.length>0||urgent||bearing?.near)&&bearing?
    (bearing.blocked?'先に非常ハッチを使用':bearing.near?'脱出口に到着':
     '出口の直線方向：'+bearing.short+'（通路は地図）'):''));
  const riskBadge=document.getElementById('exp-extraction-stakes');
  if(riskBadge){
   riskBadge.dataset.risk=stakes.unsecuredCount?'exposed':'none';
   riskBadge.dataset.direction=String(!stakes.unsecuredCount&&
    !!(run.loot.length>0||urgent||bearing?.near));
  }
  txt('exp-bag-rare-risk',rareLine);
  txt('exp-room-label',vaultLayout()?.themeAt(run.player)||'共用通路');
  const regionTag=document.getElementById('exp-room-label');
  if(regionTag)regionTag.dataset.theme=vaultLayout()?.themeStyleAt(run.player)||'corridor';
 }
 txt('exp-weight',burden.text);
 txt('exp-weight-status',run.mapVersion===5?v5CargoRisk().text:burden.tier?'重量超過・移動速度'+burden.pct+'%':'移動速度100%');
 const bar=document.getElementById('exp-weight-fill');
 if(bar)bar.style.width=Math.min(100,burden.weight/(burden.limit*10)*100).toFixed(1)+'%';
 const meter=document.getElementById('exp-weight-meter');
 if(meter){meter.dataset.tier=String(burden.tier);meter.setAttribute('aria-valuenow',formatWeight(burden.weight))}
 const bagButton=document.getElementById('exp-bag-button');
 if(bagButton){bagButton.dataset.tier=String(burden.tier);bagButton.textContent='バッグ '+formatWeight(burden.weight)+'kg'}
 txt('exp-safe-count',(run.safeIds||[]).length+'/'+SAFE_POUCH_CAP);
 txt('exp-enemies',run.enemies.length+'体');
 if(run.mapVersion===5){
  const stage=document.getElementById('exp-vault-stage');
  if(stage)stage.dataset.alarm=run.vaultAlarm?'true':'false';
  txt('exp-vault-objective',v5ObjectiveText(stakes));
 }
 // Wider vision can start offscreen; provide a legible pre-detection hint.
  const pursued=run.enemies.some(e=>['alert','chase','windup','recover'].includes(e.mode));
  const watched=run.enemies.some(e=>run.mapVersion>=4&&['patrol','search'].includes(e.mode)&&(e.notice||0)>.05);
  txt('exp-danger-label',run.mapVersion>=4?
   '警戒'+(facilityThreatLevel()+1)+(pursued?'・発見中':watched?'・視線注意':'・未発見'):'敵');
 if(run.mapVersion===5){
  const stealth=stealthSituation();
  const panel=document.getElementById('exp-stealth-status');
  if(panel)panel.dataset.state=stealth.mode;
  txt('exp-stealth-label',stealth.label);
  const fill=document.getElementById('exp-stealth-fill');
  if(fill)fill.style.width=stealth.percent+'%';
  const meter=document.getElementById('exp-stealth-meter');
  if(meter)meter.setAttribute('aria-valuenow',String(stealth.percent));
  // R6.58: the inventory is NOT paused. R6.55 deliberately hides the
  // floating HUD brief behind an open bag, but that also obscured live
  // guard exposure on narrow phones. Surface only real, already-computed
  // stealth states inside the sticky bag header. Do not create a second
  // detection rule or change enemy AI. Stable text avoids per-frame
  // VoiceOver announcements while a chasing guard's timer counts down.
  const bagOpen=!!document.getElementById('exp-backpack')?.classList?.contains?.('exp-bag-open');
  const bagAlert=document.getElementById('exp-bag-guard-alert');
  if(bagAlert){
   const warning=bagOpen&&!run.paused?({
    chase:'発見中！ バッグを閉じて退避（探索は進行中）',
    evade:'追跡警戒中・バッグを閉じて移動',
    notice:'敵の視線に注意・バッグを閉じて確認',
    search:'周囲を捜索中・バッグを閉じて警戒'
   }[stealth.mode]||''):'';
   if(bagAlert.textContent!==warning)bagAlert.textContent=warning;
   if(bagAlert.hidden!==!warning)bagAlert.hidden=!warning;
   if(bagAlert.dataset.state!==stealth.mode)bagAlert.dataset.state=stealth.mode;
  }
  const briefEl=document.getElementById('exp-v5-brief');
  if(briefEl){
   const brief=v5CompactHudBrief(stakes,stealth,Date.now(),bagOpen);
   if(briefEl.textContent!==brief.text)briefEl.textContent=brief.text;
   briefEl.dataset.active=String(Boolean(brief.text));
   briefEl.dataset.level=brief.level;
  }
 }
 const hp=document.getElementById('exp-hp-fill');if(hp)hp.style.width=(run.player.hp/run.stats.maxHp*100)+'%';
 const nearby=run.mapVersion>=2?nearContainer():null;
 const near=run.mapVersion>=2?!!nearby:run.chests.some(c=>!c.opened&&distance(c,run.player)<INTERACT_RANGE);
 const atExit=distance(run.player,exitPoint())<=58;
 const b1Key=run.mapVersion===5?nearBasementKey():false;
 const b1Gate=run.mapVersion===5?nearBasementDoor():false;
 const b1Over=b1Gate&&run.basementKeyTaken?v5CargoRisk():null;
 const card=run.mapVersion===5?nearVaultKeycard():null;
 const gate=run.mapVersion===5?nearVaultGate():null;
 const hatch=run.mapVersion===5?nearVaultHatch():null;
 const btn=document.getElementById('exp-interact');
 if(btn){
  const canExit=atExit;
  btn.dataset.context=canExit?'exit':b1Gate?'basement-gate':b1Key?'basement-key':card?'keycard':hatch?'hatch':gate?'gate':near?(run.mapVersion>=2?'container':'chest'):'none';
  // Always receive the tap: out-of-range interactions show an explanation instead of appearing broken.
   btn.disabled=false;
  const tier=run.mapVersion===5&&nearby?vaultLayout().supplyTierForContainer(nearby):null;
  const grade=tier?v5CacheGrade(tier):'';
  const shortGrade={standard:'一般',mid:'中級',high:'高級',ultra:'赤金'}[tier]||'一般';
  const label=canExit?'脱出する':b1Gate?(run.campaignStage===1?(run.basementKeyTaken?(b1Over?.over?'隔離区画へ ⚠':'隔離区画へ'):'隔離扉'):(run.basementKeyTaken?(b1Over?.over?'B1へ入る ⚠':'B1へ入る'):'地下扉')):b1Key?(run.campaignStage===1?'認証キーを拾う':'B1の鍵を拾う'):card?'🔑拾う':hatch?'非常ハッチ':gate?(run.vaultSealed?'扉が閉鎖':run.vaultUnlocked?'扉通行可':'カード認証'):near?(run.mapVersion===5?'調べる '+shortGrade:run.mapVersion>=2?'調べる':'開ける'):'調べる';
  if(btn.textContent!==label)btn.textContent=label;
  const gradeHint=tier?grade+'を調べる。SSR以上の抽選確率は1点あたり約'+v5SsrPlusPercent(tier).toFixed(1)+'%。内容は未確認。':'';
  btn.setAttribute('aria-label',canExit?'探索を終了して帰還する':b1Gate?
   '地下保管庫の扉を調べる。進入後は地上へ戻れず、残り時間が120秒加算されます'+
   (b1Over?.over?'。現在の荷物は'+formatWeight(b1Over.over)+'kg超過、移動速度'+
    b1Over.pct+'%。進入前に確認があります':''):b1Key?'地下保管庫の鍵を拾う':card?'マスターカードキーを拾う':hatch?'非常ハッチから警備強化された別通路へ脱出する':gate?'カードキー扉を操作する':near?(run.mapVersion===5?gradeHint:run.mapVersion>=2?'近くの棚やロッカーを調べる':'近くの宝箱を開ける'):'近くに調べられるものはありません');
 }
 const list=document.getElementById('exp-loot');
 if(list){
  const signature=run.loot.map(v=>v.id+':'+v.q+':'+v.tid+':'+(run.safeIds||[]).includes(v.tid)).join(',')+
   (run.mapVersion===5?'|'+(run.lootSort||'value'):'');
  if(list.dataset.signature!==signature){
   list.dataset.signature=signature;
   list.innerHTML=run.mapVersion===5?lootRowsV5():run.loot.map((v,i)=>{
    const it=item(v.id),safe=(run.safeIds||[]).includes(v.tid);
    return '<div class="exp-loot-item'+(safe?' exp-protected':'')+'"><img src="'+it.image+'" alt=""><span><b>'+escapeHTML(it.name)+'</b><small>'+it.rarity+' ・ '+QNAME[v.q]+' ・ '+itemWeightLine(it)+(safe?' ・ 安全ポーチ':'')+'</small></span>'+
     '<button type="button" class="exp-safe-toggle" data-explore="protect" data-i="'+i+'" aria-pressed="'+safe+'" aria-label="'+escapeHTML(it.name)+(safe?'の保護解除':'を安全ポーチに保護')+'">'+(safe?'🔒':'保護')+'</button>'+
     '<button type="button" data-explore="drop" data-i="'+i+'" aria-label="'+escapeHTML(it.name)+'を捨てる">×</button></div>';
   }).join('')||'<p>まだ戦利品はありません</p>';
  }
 }
 txt('exp-note',Date.now()<run.messageUntil?run.message:'');
 const feedback=document.getElementById('exp-action-toast');
 if(feedback){
  const messageVisible=Date.now()<run.messageUntil;
  const guide=v5IntroCoachHint(),showGuide=!messageVisible&&!!guide;
  const visible=messageVisible||showGuide;
  const content=messageVisible?run.message:guide;
  feedback.dataset.active=String(visible);
  feedback.dataset.guide=String(showGuide);
  if(visible&&feedback.textContent!==content)feedback.textContent=content;
 }
 const ab=document.getElementById('exp-auto');if(ab){
  const label=run.autoAttack?'AUTO ON':'AUTO OFF';
  if(ab.textContent!==label)ab.textContent=label;
  ab.setAttribute('aria-pressed',String(run.autoAttack));
 }
 const wb=document.getElementById('exp-swap');
 if(wb){
  const current=weaponProfile(run.weaponSlot),next=weaponProfile(1-run.weaponSlot);
  const label=(run.weaponSlot===0?'主':'副')+'·'+WEAPON_STYLES[current.style].name;
  if(wb.textContent!==label)wb.textContent=label;
  wb.setAttribute('aria-label','使用中：'+current.name+'（'+WEAPON_STYLES[current.style].name+'）。切替先：'+next.name);
  wb.title='武器切替：'+next.name;
 }
 const attack=document.getElementById('exp-attack');
 if(attack){
  const current=weaponProfile(run.weaponSlot),style=current.pattern?
   {...WEAPON_STYLES[current.style],...current.pattern}:WEAPON_STYLES[current.style];
  attack.setAttribute('aria-label','攻撃：'+current.name+'、'+WEAPON_STYLES[current.style].name);
  attack.title=current.name+'（'+WEAPON_STYLES[current.style].name+'）射程'+style.range+
   'px・'+style.maxTargets+'体・間隔'+style.cooldown.toFixed(2)+'秒';
  if(run.mapVersion===5){
   // Keep the 44px button tappable during cooldown: a tap queues ONE swing.
   // Never synthesize a hit from this visual indicator.
   const remaining=Math.max(0,run.attackAt-raidElapsed());
   const cycle=Math.max(.25,Number(run.attackCycle)||style.cooldown*(run.autoAttack?1.25:1));
   const charge=Math.round(clamp(1-remaining/cycle,0,1)*100);
   attack.dataset.weaponStyle=current.style;
   attack.dataset.recharging=remaining>.01?'true':'false';
   attack.dataset.queued=run.manualAttack?'true':'false';
   if(attack.style?.setProperty)attack.style.setProperty('--exp-attack-charge',charge+'%');
  }
 }
}
// R5.76: a 100ms foreground frame used to advance movement only 45ms,
// while the raid clock advanced all 100ms. Restore up to 120ms of foreground
// simulation with small collision-safe steps (<=40ms), without catching up
// a tab that was suspended for seconds. Background blur still pauses the raid.
function advanceRaidFrame(rawMs){
 const delta=clamp(rawMs/1000,0,.12);
 if(!run||run.status!=='playing'||run.paused)return delta;
 const steps=Math.max(1,Math.ceil(delta/.04));
 const dt=delta/steps;
 for(let i=0;i<steps&&run&&run.status==='playing'&&!run.paused;i++)tick(dt);
 return delta;
}
function frame(ts){
 if(!run||run.status!=='playing'||!canvas||!canvas.isConnected){stopLoop();return}
 const rawMs=lastFrame?ts-lastFrame:16.67;
 lastFrame=ts;
 sampleFrame(ts,rawMs);
 const dt=advanceRaidFrame(rawMs);if(!run||run.status!=='playing')return;
 if(!run.paused)saveRunCheckpoint();
 updateStickFeedback(dt);
 // Pause mode is visually static. Skip redundant drawing behind the dialog.
 if(!run.paused||pauseVisualDirty){draw();pauseVisualDirty=false}
 if(!run.paused)updateHUD();
 raf=requestAnimationFrame(frame);
}
function updateStickFeedback(dt){
 const ui=stickVisual;
 if(!ui.active||!ui.thumb||!ui.thumb.isConnected)return;
 // The virtual stick gently follows the finger; there is no fixed control at rest.
 const k=1-Math.exp(-Math.min(dt,.05)*33);
 ui.x+=(ui.targetX-ui.x)*k;ui.y+=(ui.targetY-ui.y)*k;
 if(Math.abs(ui.x-ui.targetX)<.002)ui.x=ui.targetX;
 if(Math.abs(ui.y-ui.targetY)<.002)ui.y=ui.targetY;
 ui.thumb.style.transform='translate3d('+(ui.x*ui.range).toFixed(1)+'px,'+(ui.y*ui.range).toFixed(1)+'px,0)';
}
// R5.6a: an invisible, full bottom-left screen quadrant starts a joystick
// exactly where the finger first lands. Multi-touch on right action buttons
// remains independent because we capture only the initiating pointer ID.
function bindStick(){
 const zone=document.getElementById('exp-stick-zone');
 const stick=document.getElementById('exp-stick');
 const thumb=document.getElementById('exp-stick-thumb');
 if(!zone||!stick||!thumb||!run)return;
 let pointer=null,originX=0,originY=0,radius=33;
 stickVisual.thumb=thumb;
 stickVisual.active=false;
 stickVisual.x=0;stickVisual.y=0;
 stickVisual.targetX=0;stickVisual.targetY=0;
 thumb.style.transform='translate3d(0,0,0)';
 function reset(){
  const old=pointer;pointer=null;
  stickVisual.active=false;
  stickVisual.targetX=0;stickVisual.targetY=0;
  stickVisual.x=0;stickVisual.y=0;
  if(run)run.joy={x:0,y:0};
  zone.classList.remove('is-active');
  thumb.style.transform='translate3d(0,0,0)';
  if(old!==null&&zone.hasPointerCapture&&zone.hasPointerCapture(old)){
   try{zone.releasePointerCapture(old)}catch(_){}
  }
 }
 stickVisual.release=reset;
 function update(e){
  if(pointer!==e.pointerId||!run||run.paused)return;
  const dx=e.clientX-originX,dy=e.clientY-originY;
  const dist=Math.hypot(dx,dy),tilt=Math.min(1,dist/radius);
  const unitX=dist>.001?dx/dist:0,unitY=dist>.001?dy/dist:0;
  const strength=tilt<.10?0:Math.pow((tilt-.10)/.90,.85);
  run.joy.x=unitX*strength;run.joy.y=unitY*strength;
  stickVisual.targetX=unitX*tilt;stickVisual.targetY=unitY*tilt;
 }
 zone.addEventListener('pointerdown',e=>{
  if(pointer!==null||!run||run.status!=='playing'||run.paused||active!=='explore')return;
  if(e.pointerType==='mouse'&&e.button!==0)return;
  const bag=document.getElementById('exp-backpack');
  if(bag&&bag.classList.contains('exp-bag-open'))return;
  pointer=e.pointerId;originX=e.clientX;originY=e.clientY;
  zone.classList.add('is-active');
  const zoneBox=zone.getBoundingClientRect();
  // R6.43: Keep the ring INSIDE the actual left-thumb hit zone rather
  // than the whole shell. On landscape phones the old shell-wide clamp let
  // a near-center or bottom-edge press paint the ring across right actions
  // or over the home indicator. The zone itself is safe-area inset by CSS.
  const visualPad=(stick.offsetWidth||100)/2+4;
  const fit=(position,min,max)=>min<=max?clamp(position,min,max):(min+max)/2;
  const ringX=fit(originX,zoneBox.left+visualPad,zoneBox.right-visualPad);
  const ringY=fit(originY,zoneBox.top+visualPad,zoneBox.bottom-visualPad);
  stick.style.left=(ringX-zoneBox.left)+'px';
  stick.style.top=(ringY-zoneBox.top)+'px';
  radius=Math.max(24,((stick.offsetWidth||100)-(thumb.offsetWidth||34))/2);
  stickVisual.range=radius;
  stickVisual.active=true;
  try{zone.setPointerCapture(pointer)}catch(_){}
  update(e);e.preventDefault();
 });
 zone.addEventListener('pointermove',e=>{
  if(pointer!==e.pointerId)return;
  update(e);e.preventDefault();
 });
 zone.addEventListener('pointerup',e=>{if(pointer===e.pointerId){reset();e.preventDefault()}});
 zone.addEventListener('pointercancel',e=>{if(pointer===e.pointerId)reset()});
 zone.addEventListener('lostpointercapture',e=>{if(pointer===e.pointerId)reset()});
}
// R6.47: Screen changes must retire held right-hand touch IDs even when
// WebKit never dispatches touchend to the old element. Keep the short-lived
// click suppression timestamp so a late synthetic click cannot reopen it.
let clearActiveActionTouches=()=>{};
// R5.69: A steering finger can suppress WebKit's click for ANY right-hand
// control, not only Attack/Swap/Interact. Capture native touchstart on both
// the action grid and the Bag/AUTO row, without touching the joystick pointer.
// Suppress only the synthesized duplicate click; keyboard taps still delegate.
function bindMultiTouchActions(){
 const actions=document.querySelector('.exp-playing .exp-control-actions');
 if(!actions||actions.dataset.multitouchBound==='true')return;
 actions.dataset.multitouchBound='true';
 const touchActivation=new WeakMap();
 // R6.46: A second touchstart can arrive while another action finger is
 // still held (or WebKit can repeat an identifier during a multi-touch
 // gesture). Track the real changedTouches identifiers: one held button
 // must never execute its AUTO/Bag/Interact action twice.
 const activeActionTouches=new Map();
 // Preserve identifier -> button until a late touchend, so even a 2-second
 // press ending AFTER the bag/modal opens refreshes its click guard.
 const retiredActionTouches=new Map();
 clearActiveActionTouches=()=>{
  for(const [id,button] of activeActionTouches){
   retiredActionTouches.set(id,button);
   touchActivation.set(button,Date.now());
  }
  activeActionTouches.clear();
  // A disappeared WebKit touchend must not accumulate unbounded stale IDs.
  if(retiredActionTouches.size>16)retiredActionTouches.clear();
 };
 actions.addEventListener('touchstart',event=>{
  if(!run||run.status!=='playing'||run.paused||active!=='explore')return;
  // R6.48: The inventory covers the right-side action grid. A stray
  // touchstart delivered to that covered grid must not claim a finger ID.
  // Otherwise a missing touchend can block the NEXT real tap after closing.
  if(run.mapVersion===5&&
   document.getElementById('exp-backpack')?.classList?.contains?.('exp-bag-open')){
   if(event.cancelable)event.preventDefault();
   return;
  }
  const button=event.target?.closest?.('button[data-explore]');
  if(!button||!actions.contains(button)||button.disabled)return;
  const changed=event.changedTouches?Array.from(event.changedTouches):[];
  if(changed.length){
   if(changed.some(t=>activeActionTouches.has(t.identifier))||
    [...activeActionTouches.values()].includes(button)){
    if(event.cancelable)event.preventDefault();
    return;
   }
   for(const t of changed){
    retiredActionTouches.delete(t.identifier); // recycled touch ID = new gesture
    activeActionTouches.set(t.identifier,button);
   }
  }
  // Stop Safari treating the two-finger gameplay gesture as scrolling/zoom
  // or synthesizing a delayed click. Do not interrupt the joystick finger.
  if(event.cancelable)event.preventDefault();
  touchActivation.set(button,Date.now());
  window.explorationAction(button);
 },{passive:false});
 // A long press may last longer than the old 650ms suppression window.
 // Refresh the timestamp on release even if Safari sends touchend to a
 // different DOM target (e.g. after the bag opens or the loot modal mounts).
 const touchFinished=event=>{
  const changed=event.changedTouches?Array.from(event.changedTouches):[];
  if(changed.length){
   for(const t of changed){
    const button=activeActionTouches.get(t.identifier)||retiredActionTouches.get(t.identifier);
    if(!button)continue;
    activeActionTouches.delete(t.identifier);
    retiredActionTouches.delete(t.identifier);
    touchActivation.set(button,Date.now());
   }
  }else{
   // Legacy WebKit/test events without changedTouches keep the original path.
   const button=event.target?.closest?.('button[data-explore]');
   if(button&&actions.contains(button)&&touchActivation.has(button)){
    touchActivation.set(button,Date.now());
   }
  }
 };
 actions.addEventListener('touchend',touchFinished,{passive:true});
 actions.addEventListener('touchcancel',touchFinished,{passive:true});
 actions.addEventListener('click',event=>{
  const button=event.target?.closest?.('button[data-explore]');
  if(!button)return;
  // Some WebKit builds generate a click despite preventDefault on touchstart.
  // Suppress ONLY its duplicate. Mouse and keyboard clicks remain delegated.
  const activated=touchActivation.get(button);
  if(activated&&event.detail!==0&&Date.now()-activated<650){
   // Keep this short-lived guard through the whole synthetic click burst.
   // Deleting it on the first click let a second WebKit click toggle AUTO
   // or the bag back immediately, despite only one physical touch.
   event.preventDefault();event.stopPropagation();
  }
 });
}
let v5ChromeObserver=null;
function syncV5Chrome(){
 // Read the ACTUAL rail heights, including text zoom and Safari safe areas.
 // Static offsets failed as soon as an objective wrapped or browser bars moved.
 if(run?.mapVersion!==5)return;
 const shell=document.querySelector('.exp-shell.exp-playing.exp-v5-layout');
 const rail=shell?.querySelector('.exp-v5-toprail');
 const dock=shell?.querySelector('.exp-v5-bottomdock');
 if(!shell||!rail||!dock)return;
 const frame=shell.getBoundingClientRect();
 const top=Math.max(0,Math.ceil(rail.getBoundingClientRect().bottom-frame.top));
 const bottom=Math.max(0,Math.ceil(frame.bottom-dock.getBoundingClientRect().top));
 if(shell.style.getPropertyValue('--v5-canvas-top')!==top+'px')shell.style.setProperty('--v5-canvas-top',top+'px');
 if(shell.style.getPropertyValue('--v5-action-dock')!==bottom+'px')shell.style.setProperty('--v5-action-dock',bottom+'px');
}
function observeV5Chrome(){
 if(v5ChromeObserver){v5ChromeObserver.disconnect();v5ChromeObserver=null}
 if(run?.mapVersion!==5||typeof ResizeObserver==='undefined')return;
 const shell=document.querySelector('.exp-shell.exp-playing.exp-v5-layout');
 const rail=shell?.querySelector('.exp-v5-toprail');
 const dock=shell?.querySelector('.exp-v5-bottomdock');
 if(!rail||!dock)return;
 v5ChromeObserver=new ResizeObserver(()=>resizeField());
 v5ChromeObserver.observe(rail);v5ChromeObserver.observe(dock);
}
function resizeField(){
 const el=document.getElementById('exp-field');if(!el)return;
 syncV5Chrome();
 const bounds=el.getBoundingClientRect();
 // R5.98: the iPhone V5 game canvas sits BETWEEN dedicated HUD and action rails.
 // Never render a 360px backing store into a shorter viewport: it distorts
 // player/enemy positions and makes on-screen overlap look even worse.
 const w=run?.mapVersion===5?Math.max(1,Math.round(bounds.width)):Math.max(280,Math.round(bounds.width));
 const h=run?.mapVersion===5?Math.max(1,Math.round(bounds.height)):Math.max(360,Math.round(bounds.height));
 // R6.88: the app can replace the canvas DOM node without changing CSS
 // dimensions. VIEW keeps the old numbers, but a new <canvas> starts at
 // 300x150 backing pixels: early-returning here distorts the camera and
 // obscures the exit/interaction area until the next real viewport resize.
 // Check the live backing store too; do not change world coordinates/zoom.
 if(VIEW.w===w&&VIEW.h===h&&el.width===w&&el.height===h)return;
 VIEW.w=w;VIEW.h=h;el.width=w;el.height=h;
 if(run&&run.status==='playing')draw();
}
function mount(){
 if(!run||run.status!=='playing'){stopLoop();return}
 document.body.classList.add('exp-immersive');
 const next=document.getElementById('exp-field');
 if(!next)return;
 if(canvas===next&&raf)return;
 stopLoop(true);canvas=next;ctx=next.getContext('2d');
 if(!ctx){notify('描画環境を使えません');return}
 resizeField();observeV5Chrome();bindStick();bindMultiTouchActions();lastHud=0;updateHUD(true);raf=requestAnimationFrame(frame);
}

 // R5.61: shared Tiled-derived plan for both pre-mission and in-raid maps.
 // Everything placed/blocked in Tiled is part of this *one* blueprint;
 // player markers / unlocked gates / rolled loot are the only live overlays.
const V5_MAP_COLORS={standard:'#e6c66b',mid:'#6bb9e5',high:'#ba8bf5',ultra:'#ff856e'};
const V5_ROOM_COLORS={archive:'#a77b59',pharmacy:'#3f9a8f',control:'#759bac',
 security:'#337ca5',corridor:'#a7995a',storage:'#a57b4d',receiving:'#be975d',
 vault:'#ac7c90',checkpoint:'#4caba5'};
// R6.31: choices are projected from the exact B1 Tiled collision, not a
// second hand-written map. Routes start at the deepest red/gold cache,
// NOT the player's arbitrary current location. Times are movement-only
// lower bounds; active guards, looting, turns and cover can extend them.
let cachedB1ReturnLayout=null,cachedB1ReturnPlan=null;
function v5BasementReturnChoices(){
 if(run?.mapVersion!==5||run.campaignStage===1||!run.undergroundEntered||!MallBasement)return null;
 const planner=window.TreasureReturnRoutes?.plan;
 if(typeof planner!=='function')return null;
 if(cachedB1ReturnLayout!==MallBasement){
  cachedB1ReturnLayout=MallBasement;
  cachedB1ReturnPlan=planner(MallBasement);
 }
 if(!cachedB1ReturnPlan?.complete)return null;
 const cargo=v5CargoRisk();
 const speed=Math.max(1,run.stats.speed*TILED_BALANCE.playerSpeedFactor*carrySpeedFactor(run.loot,run.stats.weightLimit));
 const routes=cachedB1ReturnPlan.routes.map(route=>{
  // Only authored patrol POSTS, not invisible live enemy coordinates.
  const posts=MallBasement.guardPosts.filter(post=>!post.alarmOnly&&route.points.some(
   point=>Math.hypot(post.x-point.x,post.y-point.y)<=120)).length;
  const patrolExposure=window.TreasureReturnRoutes?.auditPatrolProximity?.(MallBasement,route)||null;
  return {id:route.id,label:route.label,steps:route.steps,points:route.points,
   secondsAtCurrentLoad:Math.ceil(route.steps*48/speed),nearbyPosts:posts,patrolExposure};
 });
 return {source:cachedB1ReturnPlan.source,cargo,remainingSeconds:remaining(),routes};
}
// The view toggle belongs to the map overlay only: it is NOT checkpointed.
let v5B1RouteView='current';
function v5BasementCurrentRoute(){
 if(run?.mapVersion!==5||!run.undergroundEntered||!deepLayout())return null;
 const planned=window.TreasureReturnRoutes?.planFrom?.(deepLayout(),run.player);
 if(!planned)return null;
 const cargo=v5CargoRisk();
 const speed=Math.max(1,run.stats.speed*TILED_BALANCE.playerSpeedFactor*
  carrySpeedFactor(run.loot,run.stats.weightLimit));
 return {...planned,secondsAtCurrentLoad:Math.ceil(planned.steps*48/speed),
  cargo,remainingSeconds:remaining(),
  patrolExposure:window.TreasureReturnRoutes?.auditPatrolProximity?.(deepLayout(),planned)||null};
}
function v5BasementRouteOverlay(layout,live){
 if(!live?.player||!run?.undergroundEntered||layout!==deepLayout())return '';
 if(v5B1RouteView==='current'){
  const route=v5BasementCurrentRoute();
  if(!route)return '';
  return '<g class="exp-b1-current-route" pointer-events="none" aria-hidden="true">'+
   '<polyline data-b1-route="current" points="'+route.points.map(p=>p.x+','+p.y).join(' ')+
   '" fill="none" stroke="#f6faf6" stroke-width="12" stroke-dasharray="15 12" '+
   'stroke-linejoin="round" stroke-linecap="round" opacity=".85"/></g>';
 }
 const choices=v5BasementReturnChoices();
 if(!choices)return '';
 return '<g class="exp-b1-return-route-lines" pointer-events="none" aria-hidden="true">'+
  choices.routes.map(route=>'<polyline data-b1-route="'+route.id+
   '" points="'+route.points.map(p=>p.x+','+p.y).join(' ')+
   '" fill="none" stroke="'+(route.id==='central'?'#ffbd70':'#77dce5')+
   '" stroke-width="11" stroke-dasharray="'+(route.id==='central'?'24 13':'12 13')+
   '" stroke-linejoin="round" stroke-linecap="round" opacity=".73"/>').join('')+'</g>';
}
// R6.51: An explicitly TWO-AXIS comparison for authored B1 return routes.
// The route's initial patrol-proximity ratio does NOT describe current guards
// or predict detection; report it as a trade-off, never a recommended path.
function v5BasementRouteTradeoff(choices){
 if(!choices||choices.routes.length!==2)return '';
 const [a,b]=choices.routes;
 const speed=a.steps===b.steps?'移動距離は同じ':
  (a.steps<b.steps?a.label:b.label)+'の方が'+Math.abs(a.steps-b.steps)+'タイル短い';
 const ratio=r=>r.patrolExposure?.totalPoints>0?
  r.patrolExposure.nearPoints/r.patrolExposure.totalPoints:null;
 const ar=ratio(a),br=ratio(b);
 const exposure=ar===null||br===null?'比較に必要な巡回データが不足':
  Math.abs(ar-br)<.005?'巡回軌道120px以内の地点割合はほぼ同じ':
  (ar<br?a.label:b.label)+'の方が固定巡回軌道120px以内の地点割合が少ない';
 return '<p class="exp-b1-return-tradeoff" role="note">移動距離：'+escapeHTML(speed)+
  '。初期巡回との近接：'+escapeHTML(exposure)+
  '。距離と近接は別指標で、現在の敵位置・発見確率・生還率を表しません。</p>';
}
function v5BasementRouteSwitch(){
 if(!v5BasementReturnChoices())return '';
 return '<div class="exp-b1-route-switch" role="group" aria-label="B1の帰還経路表示を切り替える">'+
  '<button type="button" data-explore="map-b1-route" data-route-mode="current" aria-pressed="'+
   (v5B1RouteView==='current')+'">現在地からの経路</button>'+
  '<button type="button" data-explore="map-b1-route" data-route-mode="compare" aria-pressed="'+
   (v5B1RouteView==='compare')+'">中央・北側を比較</button></div>';
}
function v5BasementRouteGuide(){
 const choices=v5BasementReturnChoices();
 if(!choices)return '';
 const current=v5BasementCurrentRoute();
 if(v5B1RouteView==='current'){
  return '<section class="exp-b1-return-guide" aria-label="現在地から地下出口までの経路">'+
   '<strong>現在地 → B1専用出口：通れるセルの最短経路</strong>'+
   (current?'<p class="exp-b1-current-cost"><b>'+current.steps+'タイル</b> / 今の荷重なら移動だけで約'+
    current.secondsAtCurrentLoad+'秒の計算上の目安 / 残り'+Math.floor(current.remainingSeconds)+
    '秒 / 移動速度'+current.cargo.pct+'%</p>'+
    (current.patrolExposure?'<small class="exp-b1-patrol-proximity">固定巡回経路との近接（120px以内）：'+
     current.patrolExposure.nearPoints+'/'+current.patrolExposure.totalPoints+'地点 / 巡回軌道'+
     current.patrolExposure.nearbyPatrols+'本。初期巡回計画に基づく参考値です。</small>':'')+
    '<small>白い破線は現在地のタイルから出口までの壁を避けた最短セル経路。'+
    '敵の巡回・視線・戦闘・遮蔽物付近の操作・立ち止まりを含まず、安全とは限りません。'+
    '矢印や現在位置は地図を再び開くと更新されます。経路は自動移動ではありません。</small>':
    '<p class="exp-b1-current-cost">この位置から地図上で通れる経路を計算できません。'+
    '壁や現在地を確認してください。</p>')+'</section>';
 }
 return '<section class="exp-b1-return-guide" aria-label="地下B1の帰還2経路比較">'+
  '<strong>赤金保管地点 → 地下脱出口：帰還2経路</strong>'+
  '<div class="exp-b1-return-guide-rows">'+choices.routes.map(route=>
   '<div class="exp-b1-return-guide-row" data-route="'+route.id+'">'+
    '<b>'+escapeHTML(route.label)+'</b>'+
    '<span>'+route.steps+'タイル / 今の荷重なら移動だけで約'+route.secondsAtCurrentLoad+'秒以上'+
    ' / 警備初期配置の近接 '+route.nearbyPosts+'基</span>'+
    (route.patrolExposure?'<small class="exp-b1-patrol-proximity">固定巡回経路120px以内：'+
     route.patrolExposure.nearPoints+'/'+route.patrolExposure.totalPoints+'地点・巡回軌道'+
     route.patrolExposure.nearbyPatrols+'本</small>':'')+
    '</div>').join('')+'</div>'+
  v5BasementRouteTradeoff(choices)+
  '<small>橙の破線＝中央検問、青の破線＝北側迂回。どちらも赤金の物資置き場が起点で、現在地からの最短案内ではありません。'+
  '巡回軌道の近接は初期配置と固定巡回計画からの距離であり、現在の敵位置や発見確率ではありません。'+
  '予測時間は移動の下限目安。敵の巡回位置・索敵・立ち止まり・壁際の遠回りは含みません。残り'+
  Math.floor(choices.remainingSeconds)+'秒、荷重速度'+choices.cargo.pct+'%。安全な経路は保証されません。</small></section>';
}
function v5FacilityPlanSvg(layout,live=null){
 const plan=layout.mapBlueprint;
 if(!plan)return '';
 const rects=(items,fill,alpha='1')=>items.map(r=>'<rect x="'+r.x+'" y="'+r.y+'" width="'+r.w+
  '" height="'+r.h+'" fill="'+fill+'" opacity="'+alpha+'"/>').join('');
 const labels=layout.themeZones.map(z=>'<text x="'+(z.x+z.w/2)+'" y="'+(z.y+z.h/2)+
  '" text-anchor="middle" font-size="24" font-weight="800" fill="#f3efdc" stroke="#17252c" stroke-width="7" paint-order="stroke">'+escapeHTML(z.name)+'</text>').join('');
 const themed=layout.themeZones.map(z=>'<rect x="'+z.x+'" y="'+z.y+'" width="'+z.w+'" height="'+z.h+
  '" fill="'+(V5_ROOM_COLORS[z.style]||'#526e67')+'" opacity=".22"/>').join('');
 const physicalCovers=(plan.covers||[]).map(c=>
  '<rect class="exp-map-physical-cover" x="'+c.x+'" y="'+c.y+'" width="'+c.w+'" height="'+c.h+
  '" fill="#b5bfb8" opacity=".88" stroke="#142428" stroke-width="4"/>').join('');
 const fallback=layout.authoredContainers||[];
 const supplies=live?.containers||fallback;
 const loot=supplies.map(c=>{
  const color=V5_MAP_COLORS[c.tier]||V5_MAP_COLORS.standard,opened=!!c.opened;
  return '<circle cx="'+c.x+'" cy="'+c.y+'" r="'+(c.tier==='ultra'?19:15)+
   '" fill="'+(opened?'#20323a':color)+'" stroke="'+color+'" stroke-width="5"'+(opened?' opacity=".55"':'')+'/>'+
   (opened?'<path d="M'+(c.x-8)+' '+(c.y-8)+'l16 16m0 -16l-16 16" stroke="'+color+'" stroke-width="3"/>':'');
 }).join('');
 const alarm=!!live?.vaultHatchUsed;
 const route=layout.escapeRoute.length?
  '<polyline points="'+layout.escapeRoute.map(p=>p.x+','+p.y).join(' ')+'" fill="none" stroke="'+
   (alarm?'#f39a6d':'#deab66')+'" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"'+
   (alarm?'':' stroke-dasharray="16 13"')+' opacity=".88"/>':'';
 const shutterArray=alarm?(live.escapeVariant==='cover'?layout.escapeCoverShutters:layout.escapeShutters):[];
 const blocked=rects(shutterArray,'#b84446','.96');
 const hideouts=alarm&&live.escapeVariant==='cover'?
  layout.escapeNiches.map(n=>'<rect x="'+(n.x-23)+'" y="'+(n.y-23)+'" width="46" height="46" fill="#418a72" opacity=".82"/>'+
   '<circle cx="'+n.x+'" cy="'+n.y+'" r="12" fill="#b8efca"/>').join('')+
   layout.escapeCoverObjects.map(c=>'<rect class="exp-map-hiding-cover" x="'+c.x+'" y="'+c.y+
    '" width="'+c.w+'" height="'+c.h+'" fill="#a7b7a7" stroke="#2b4f47" stroke-width="3"/>').join(''):'';
 const wideCorridor=alarm&&live.escapeVariant==='cover'?
  layout.escapeCoverLaneCells.map(c=>'<rect class="exp-map-wide-corridor" x="'+(c.x-24)+
   '" y="'+(c.y-24)+'" width="48" height="48" fill="#5c9376" opacity=".63"/>').join(''):'';
 const laneBarriers=alarm&&live.escapeVariant==='cover'?
  layout.escapeLaneObjects.map(c=>'<rect class="exp-map-lane-obstacle" x="'+c.x+
   '" y="'+c.y+'" width="'+c.w+'" height="'+c.h+'" fill="'+
   (c.kind==='pallet'?'#ba995e':c.kind==='barrier'?'#aebcc3':'#8f9ea6')+
   '" stroke="#1e3338" stroke-width="4"/>').join(''):'';
 const guardPositions=layout.guardPosts.filter(g=>!g.alarmOnly).map(g=>'<circle cx="'+g.x+'" cy="'+g.y+
  '" r="14" fill="#ca6254" stroke="#ffe1cd" stroke-width="3" opacity=".85"/>').join('');
 const basementMarks=(layout===MallV5||layout===ResearchV5)&&layout.basementEntrance?
   (!live?.basementKeyTaken&&layout.basementKey?'<circle cx="'+layout.basementKey.x+'" cy="'+layout.basementKey.y+
    '" r="19" fill="#efd27a" stroke="#ffffff" stroke-width="5"/>'+
    '<text x="'+layout.basementKey.x+'" y="'+(layout.basementKey.y-27)+'" text-anchor="middle" font-size="24" fill="#f8e7b2">B1 KEY</text>':'')+
   '<rect x="'+(layout.basementEntrance.x-22)+'" y="'+(layout.basementEntrance.y-22)+
    '" width="44" height="44" fill="#297f7d" stroke="#acf2e0" stroke-width="5"/>'+
   '<text x="'+layout.basementEntrance.x+'" y="'+(layout.basementEntrance.y+43)+'" text-anchor="middle" font-size="24" fill="#d1fff3">B1</text>':'';
  const key=layout.vaultKeycard&&!live?.hasKeycard?
  '<circle cx="'+layout.vaultKeycard.x+'" cy="'+layout.vaultKeycard.y+
  '" r="20" fill="#56ced2" stroke="#e1ffff" stroke-width="5"/>'+
  '<text x="'+layout.vaultKeycard.x+'" y="'+(layout.vaultKeycard.y-29)+'" font-size="25" fill="#defbfa" text-anchor="middle">KEY</text>':'';
 const gate=layout.vaultGate?
  '<rect x="'+(layout.vaultGate.x-21)+'" y="'+(layout.vaultGate.y-21)+
  '" width="42" height="42" rx="4" fill="'+
  (live?.vaultSealed?'#ad3f45':live?.vaultUnlocked?'#4caa82':'#d09d4d')+
  '" stroke="#f9e2b4" stroke-width="5"/>':'';
 const hatch=layout.vaultHatch?
  '<rect x="'+(layout.vaultHatch.x-18)+'" y="'+(layout.vaultHatch.y-18)+
  '" width="36" height="36" fill="#479d9e" stroke="#d3f4f3" stroke-width="4"/>':'';
 const exit=live?.player?live.exit:null;
 const target=exit||layout.fixedExit;
 const markers='<circle cx="'+layout.start.x+'" cy="'+layout.start.y+'" r="23" fill="#a6b6ac" stroke="#f4f3dd" stroke-width="6"/>'+
  '<circle cx="'+target.x+'" cy="'+target.y+'" r="24" fill="#82d69e" stroke="#e2ffe7" stroke-width="8"/>'+
  '<text x="'+target.x+'" y="'+(target.y-34)+'" font-size="27" text-anchor="middle" fill="#d3ffe0" stroke="#1b3130" stroke-width="5" paint-order="stroke">EXIT</text>'+
  (live?.player?'<circle cx="'+live.player.x+'" cy="'+live.player.y+'" r="32" fill="#5cb4ff" stroke="white" stroke-width="10"/>'+
   '<circle cx="'+live.player.x+'" cy="'+live.player.y+'" r="10" fill="#eaf8ff"/>':'');
 return '<svg viewBox="0 0 '+layout.w+' '+layout.h+'" class="exp-map-sheet exp-map-v5-svg" role="img" aria-label="施設の床・壁・棚・部屋名・物資・ゲート・現在地を示す詳細地図">'+
  '<rect width="'+layout.w+'" height="'+layout.h+'" fill="#0e1b20"/>'+
  rects(plan.floors,'#314b40')+themed+
  rects(plan.walls,'#a5b6aa')+
  rects(plan.blockingFurniture||[],'#a28d70')+
  rects(plan.blockingDressing||[],'#9a866c')+
  physicalCovers+labels+wideCorridor+route+hideouts+laneBarriers+blocked+
  v5BasementRouteOverlay(layout,live)+guardPositions+loot+key+gate+hatch+basementMarks+markers+'</svg>';
}
function v5DetailedMapPanel(layout){
 const z=Math.max(1,Math.min(3,Number(run.mapZoom)||1));
 const live={player:run.player,exit:exitPoint(),containers:run.containers,
  basementKeyTaken:run.basementKeyTaken,hasKeycard:run.hasKeycard,vaultUnlocked:run.vaultUnlocked,vaultSealed:run.vaultSealed,
  vaultHatchUsed:run.vaultHatchUsed,escapeVariant:run.escapeVariant};
 const mode=run.campaignStage===1?(run.undergroundEntered?'隔離研究区画｜専用出口':'研究施設｜東側非常出口'):run.undergroundEntered?'地下保管庫｜地下専用脱出口へ':
  live.vaultHatchUsed?(live.escapeVariant==='cover'?'広い一本道＋遮蔽物9個＋隠れ場所5か所':'完全一本道'):
  '非常ハッチ後に帰還ルート確定';
 const back='<button type="button" class="exp-resume" data-explore="map-back">'+
  (run.mapDirect?'▶ 探索に戻る':'← 一時停止メニューへ')+'</button>';
 return '<div class="exp-pause-overlay exp-map-v5-overlay" role="dialog" aria-modal="true" aria-label="屋内施設の詳細な探索地図">'+
  '<div class="exp-pause-card exp-map-v5-card"><div class="exp-map-v5-heading"><h2>施設詳細地図｜'+(layout.isResearch?(run.undergroundEntered?'MAP2 隔離研究区画':'MAP2 研究施設'):run.undergroundEntered?'B1 地下保管庫':'地上1F')+'</h2>'+
  '<button type="button" class="exp-overlay-close exp-map-close" data-explore="map-back" aria-label="'+(run.mapDirect?'探索へ戻る':'一時停止メニューへ戻る')+'">← 戻る</button>'+
  '<span>現在地：'+escapeHTML(layout.themeAt(run.player))+'</span></div>'+
  '<div class="exp-map-exit-guide" role="note"><strong>'+escapeHTML(v5ExitDirection().detail)+'</strong>'+
   '<small>緑の印がこの階の実際の出口。直線方角は進める道を保証しません。壁・封鎖と帰路をこの地図で確認してください。</small></div>'+
  '<p class="exp-map-v5-description">ゲーム画面と共通の床・壁・遮蔽物。青＝現在地、緑＝この階の脱出口、赤＝警備の初期配置。地下入場後は地上へ戻れません。警備兵は巡回するため現在地とは限りません。'+
  '地図を開いている間は探索時間が止まります。</p>'+
  (run.undergroundEntered?v5BasementRouteSwitch():'')+
  '<div class="exp-map-v5-tools"><strong>'+mode+'</strong>'+
  '<button type="button" data-explore="map-zoom-out" aria-label="地図を縮小"'+(z===1?' disabled':'')+'>−</button>'+
  '<span>'+Math.round(z*100)+'%</span>'+
  '<button type="button" data-explore="map-zoom-in" aria-label="地図を拡大"'+(z===3?' disabled':'')+'>＋</button></div>'+
  '<div id="exp-map-scroll" class="exp-map-v5-scroll" tabindex="0" role="region" aria-label="拡大できる施設の全体図。拡大後は指でスクロール">'+
  '<div class="exp-map-v5-zoom" style="width:'+Math.round(z*100)+'%">'+v5FacilityPlanSvg(layout,live)+'</div></div>'+
  '<div class="exp-map-v5-legend"><span>● 青：現在地</span><span>● 緑：脱出口</span><span>● 黄青紫赤金：物資</span>'+
  '<span>□ 水色：カードキー／ハッチ</span><span>■ 灰：遮蔽物</span><span>■ 緑：Bの拡幅通路</span><span>■ 赤：閉鎖シャッター</span><span>×：開封済み</span></div>'+
  (layout.isResearch?'':'<a class="exp-map-inspect-link" href="map-inspector.html?floor='+(run.undergroundEntered?'b1':'1f')+
   '" target="_blank" rel="noopener">別画面で実地形を監査（拡大・移動・座標表示）</a>')+
  (layout.isResearch?'':v5BasementRouteGuide())+
  (layout.isResearch?'':v5ApproachChoicesHTML(layout))+
  v5RoomLedgerHTML(layout)+
  (!run.undergroundEntered&&run.campaignStage===1&&ResearchDeepV5?'<details class="exp-v5-basement-plan"><summary>隔離研究区画の地図</summary>'+v5FacilityPlanSvg(ResearchDeepV5,null)+'</details>':'')+
  (!run.undergroundEntered&&run.campaignStage!==1&&MallBasement?'<details class="exp-v5-basement-plan"><summary>地下保管庫 B1の平面図を見る（鍵で進入・時間+120秒）</summary>'+v5FacilityPlanSvg(MallBasement,null)+
   '<p>地下の物資9か所と専用脱出口。地上の位置は表示していません。</p></details>':'')+
  back+'</div></div>';
}
// R6.54: The modal and the inner map scroll independently on a short phone.
// Switching routes / zooming must not jump the *outer* dialog to the top.
// Keep the same map viewport centre during zoom, not its old top-left corner.
// No clock, enemy or save state is touched; V3/V4 still use their old paths.
function redrawV5MapPreservingScroll(scale=1){
 const layer=document.getElementById('exp-pause-layer');
 if(!layer)return;
 const oldCard=layer.querySelector?.('.exp-map-v5-card');
 const scroll=document.getElementById('exp-map-scroll');
 const outerTop=Math.max(0,Number(oldCard?.scrollTop)||0);
 const x=Math.max(0,Number(scroll?.scrollLeft)||0);
 const y=Math.max(0,Number(scroll?.scrollTop)||0);
 const w=Math.max(0,Number(scroll?.clientWidth)||0);
 const h=Math.max(0,Number(scroll?.clientHeight)||0);
 layer.innerHTML=pausePanel();
 const card=layer.querySelector?.('.exp-map-v5-card');
 if(card)card.scrollTop=outerTop;
 const fresh=document.getElementById('exp-map-scroll');
 if(fresh){
  const fw=Math.max(0,Number(fresh.clientWidth)||0);
  const fh=Math.max(0,Number(fresh.clientHeight)||0);
  fresh.scrollLeft=(x+w/2)*scale-(fw||w)/2;
  fresh.scrollTop=(y+h/2)*scale-(fh||h)/2;
 }
}
function mapPanel(){
 const layout=mapFor(run.mapVersion);
 if(run.mapVersion===5)return v5DetailedMapPanel(layout);
 const p=run.player,exit=exitPoint(),detailed=hasDetailedMap();
 const loc=(x,y)=>({col:Math.max(0,Math.min(3,Math.floor(x/layout.w*4))),
   row:Math.max(0,Math.min(2,Math.floor(y/layout.h*3)))});
 const regionNames=['北西','北部西','北部東','北東','西部','中央西','中央東','東部','南西','南部西','南部東','南東'];
 const reg=loc(exit.x,exit.y),coarseIndex=reg.row*4+reg.col;
 const button='<button type="button" class="exp-resume" data-explore="map-back">'+
  (run.mapDirect?'探索に戻る':'一時停止メニューへ戻る')+'</button>';
 if(!detailed){
  const tiles=Array.from({length:12},(_,i)=>{
   const x=(i%4)*90,y=Math.floor(i/4)*90;
   return '<rect x="'+(x+3)+'" y="'+(y+3)+'" width="84" height="84" fill="'+
    (i===coarseIndex?'#596d55':'#25392e')+'" stroke="'+(i===coarseIndex?'#c9c087':'#697b6a')+
    '" stroke-width="'+(i===coarseIndex?'2.5':'1')+'"/>';
  }).join('');
  const current=loc(p.x,p.y);
  return '<div class="exp-pause-overlay" role="dialog" aria-modal="true" aria-label="出口のおおまかな地図"><div class="exp-pause-card exp-visited-map">'+
   '<h2>出口の方角</h2><p>'+(isFixedFacilityExit()?'固定脱出口の区域を表示中。':'脱出口の候補区域を表示中。')+'正確な位置・通路は施設案内図が必要です。</p>'+
   '<svg viewBox="0 0 360 270" class="exp-map-sheet exp-map-coarse" role="img" aria-label="脱出口は'+regionNames[coarseIndex]+'付近">'+
   tiles+'<circle cx="'+(current.col*90+45)+'" cy="'+(current.row*90+45)+'" r="10" fill="#b1d8f5" stroke="#e3f6ff" stroke-width="3"/>'+
   '<path d="M'+(reg.col*90+45)+' '+(reg.row*90+30)+'l15 26h-30Z" fill="#efd0a0" stroke="#fff0c5" stroke-width="2"/></svg>'+
   '<p class="exp-map-hint"><strong>脱出口：'+regionNames[coarseIndex]+'付近</strong>（範囲表示）</p>'+
   '<div class="exp-map-legend"><span>青：自分がいる区域</span><span>黄：'+(isFixedFacilityExit()?'固定脱出区域':'脱出候補区域')+'</span></div>'+
   '<p>物資の色：黄＝一般、青＝中級、紫＝高級の期待度。黄色からもレア品は出ます。</p>'+'<p>施設案内図を探索道具に装備するか、探索中に拾うと詳細地図に切り替わります。</p>'+button+'</div></div>';
 }
 const visited=new Set(run.visitedRooms||[]);
 const cells=run.mapVersion>=4
  ?layout.floorRects.map(r=>'<rect x="'+r.x+'" y="'+r.y+'" width="'+r.w+'" height="'+r.h+'" fill="#536a5f"/>').join('')
  :layout.rooms.map((r,i)=>'<rect x="'+r.x+'" y="'+r.y+'" width="'+r.w+'" height="'+r.h+
   '" fill="'+(visited.has(i)?'#536a5f':'#28362f')+'" stroke="#77877a" stroke-width="14"/>').join('');
 const roomTints=run.mapVersion===5&&layout.themeZones?layout.themeZones.map(z=>'<rect x="'+z.x+'" y="'+z.y+'" width="'+z.w+'" height="'+z.h+'" fill="'+({archive:'#ac785b',pharmacy:'#59b9ac',control:'#7cacc0',security:'#4789b8',corridor:'#c4ae68',storage:'#ad875d',receiving:'#caa86c',vault:'#c18d9d',checkpoint:'#80c8c8'}[z.style]||'#59726e')+'" opacity=".32"/>').join(''):'';
 const routes=run.mapVersion>=4
  ?layout.walls.map(b=>'<rect x="'+b.x+'" y="'+b.y+'" width="'+b.w+'" height="'+b.h+'" fill="#17241f"/>').join('')+
   layout.fixtures.map(b=>'<rect x="'+b.x+'" y="'+b.y+'" width="'+b.w+'" height="'+b.h+'" fill="#839183" opacity=".65"/>').join('')
  :layout.links.map(([a,b])=>{
   const A=layout.rooms[a],B=layout.rooms[b];
   return '<line x1="'+(A.x+A.w/2)+'" y1="'+(A.y+A.h/2)+'" x2="'+(B.x+B.w/2)+'" y2="'+(B.y+B.h/2)+
    '" stroke="#a3b9a8" stroke-width="31" opacity=".88"/>';
  }).join('');
 return '<div class="exp-pause-overlay" role="dialog" aria-modal="true" aria-label="施設案内図の詳細マップ"><div class="exp-pause-card exp-visited-map">'+
  '<h2>施設案内図</h2><p>全'+layout.rooms.length+'区画の接続と今回の脱出口を表示。'+(run.vaultHatchUsed?'赤いシャッターが通行禁止。'+(run.escapeVariant==='cover'?'隠れ場所がある一本道です。':'完全な一本道です。'):'戦利品の中身や敵の位置は表示しません。')+'物資の色は黄＝一般、青＝中級、紫＝高級の期待度です。</p>'+
  '<svg viewBox="0 0 '+layout.w+' '+layout.h+'" class="exp-map-sheet" role="img" aria-label="区画と通路、正確な脱出口、現在地">'+
  cells+roomTints+routes+(run.mapVersion===5&&run.vaultHatchUsed&&run.escapeVariant==='cover'?layout.escapeNiches.map(n=>'<rect x="'+(n.x-23)+'" y="'+(n.y-23)+'" width="46" height="46" fill="#547464"/>').join(''):'')+(run.mapVersion===5&&run.vaultHatchUsed?(run.escapeVariant==='cover'?layout.escapeCoverShutters:layout.escapeShutters).map(b=>'<rect x="'+b.x+'" y="'+b.y+'" width="'+b.w+'" height="'+b.h+'" fill="#b14d48"/>').join(''):'')+'<circle cx="'+layout.start.x+'" cy="'+layout.start.y+'" r="48" fill="#abb5a2" stroke="#f1f0d6" stroke-width="12"/>'+
  '<path d="M'+exit.x+' '+(exit.y-100)+'l83 140h-166Z" fill="#efd0a0" stroke="#fff3cd" stroke-width="17"/>'+
  '<circle cx="'+p.x+'" cy="'+p.y+'" r="59" fill="#b1d8f5" stroke="#e3f6ff" stroke-width="17"/></svg>'+
  '<div class="exp-map-legend"><span>青：現在地</span><span>黄：脱出口</span><span>灰：入口</span><span>踏査 '+visited.size+'/'+layout.rooms.length+'エリア</span></div>'+
  button+'</div></div>';
}
let facilityPreviewOpen=false;
let facilityPreviewVariant='overview'; // shows the exact physical escape route shutters
function facilityPreviewPanel(){
 const m=indoorModeSelected?selectedSurface():MallV4;
 if(!m)return '';
 if(m===ResearchV5){return '<div class="exp-map-preview" role="dialog" aria-modal="true" aria-label="研究施設の出撃前地図"><div class="exp-map-preview-card exp-map-v5-preview"><h2>MAP2 研究施設｜出撃前の施設図</h2><p>実地形と同一の壁・物資・警備・出口。狭い連絡口と迂回路を確認。</p><div class="exp-map-v5-scroll">'+v5FacilityPlanSvg(m,null)+'</div>'+(ResearchDeepV5?'<details class="exp-v5-basement-plan"><summary>隔離研究区画の地図（認証キー・+120秒）</summary>'+v5FacilityPlanSvg(ResearchDeepV5,null)+'</details>':'')+'<button type="button" class="exp-map-preview-close" data-explore="preview-close">地図を閉じる</button></div></div>';}
 if(m===MallV5){
  return '<div class="exp-map-preview" role="dialog" aria-modal="true" aria-label="屋内施設の出撃前詳細地図">'+
   '<div class="exp-map-preview-card exp-map-v5-preview"><h2>屋内施設 V5｜出撃前の施設図</h2>'+
   '<p>探索中の簡素化マップと共通のTiledデータを使用。色分けした9区画と、通れない壁・遮蔽物を表示。'+
   '左上は高級物資、右下は警備室でカードキー入手後に開ける最上位金庫。赤点は警備の初期配置で、固定4・エリア巡回3・広域巡回2。'+
   'オレンジ点線はハッチ後の帰還ルート。地下への入口と鍵はB1で表示。下に地下保管庫図もあります。</p>'+
   '<a class="exp-map-inspect-link" href="map-inspector.html?floor=1f" target="_blank" rel="noopener">実地形ビューアを開く｜1F・B1・ドラッグ・ピンチ</a>'+
   '<div class="exp-map-variant-controls" role="group" aria-label="脱出経路を切り替え">'+
   '<button type="button" data-explore="preview-variant-overview" aria-pressed="'+(facilityPreviewVariant==='overview')+'">通常時</button>'+
   '<button type="button" data-explore="preview-variant-strict" aria-pressed="'+(facilityPreviewVariant==='strict')+'">A：完全一本道</button>'+
   '<button type="button" data-explore="preview-variant-cover" aria-pressed="'+(facilityPreviewVariant==='cover')+'">B：拡幅＋障害物</button></div>'+
   '<p class="exp-map-variant-note">'+(facilityPreviewVariant==='overview'?'出撃前：まだ封鎖されていません。':facilityPreviewVariant==='strict'?'A：ハッチ使用後。全ての分岐が封鎖された一本道。':'B：ハッチ使用後。中央は2〜3マス幅で、9個の遮蔽物を避けながら進みます。隠れ場所5か所は行き止まり。')+'</p>'+
   '<div class="exp-map-v5-scroll exp-map-v5-preview-scroll" role="region" aria-label="出撃前の施設詳細図">'+
   '<div class="exp-map-v5-zoom">'+v5FacilityPlanSvg(m,facilityPreviewVariant==='overview'?null:{vaultHatchUsed:true,escapeVariant:facilityPreviewVariant})+'</div></div>'+
   '<p class="exp-preview-rarity">SSR以上（1点あたり）：黄 '+v5SsrPlusPercent('standard').toFixed(1)+
   '% ／ 青 '+v5SsrPlusPercent('mid').toFixed(1)+'% ／ 紫 '+v5SsrPlusPercent('high').toFixed(1)+
   '% ／ 赤金 '+v5SsrPlusPercent('ultra').toFixed(1)+'%。レア度は確定ではありません。色は期待度を表します。</p>'+
   v5ApproachChoicesHTML(m,null)+
   (MallBasement?'<details class="exp-v5-basement-plan"><summary>B1｜地下保管庫の地図を見る（鍵で進入・時間+120秒）</summary>'+
    v5FacilityPlanSvg(MallBasement,null)+v5ApproachChoicesHTML(MallBasement,null)+
    '<p>9物資・9警備ポスト・地下専用脱出口。出撃時は地上で鍵を取得します。</p></details>':
    '<p>地下の地形を読み込み中です。</p>')+
   '<button type="button" class="exp-map-preview-close" data-explore="preview-close">地図を閉じる</button></div></div>';
 }
 const shapes=m.floorRects.map((r,i)=>'<rect x="'+r.x+'" y="'+r.y+'" width="'+r.w+'" height="'+r.h+
  '" fill="'+(['#34443b','#3e4740','#35463e','#3b4a42'][i%4])+'"/>').join('');
 const walls=m.walls.map(w=>'<rect x="'+w.x+'" y="'+w.y+'" width="'+w.w+'" height="'+w.h+'" fill="#a1a69a"/>').join('');
 const furniture=m.fixtures.map(o=>'<rect x="'+o.x+'" y="'+o.y+'" width="'+o.w+'" height="'+o.h+
  '" fill="'+(['shelf','locker'].includes(o.kind)?'#8b8f79':o.kind==='crate'?'#9a7859':'#b59b78')+'"/>').join('');
 const blockNames=m.floorRects.map(r=>'<text x="'+(r.x+r.w/2)+'" y="'+(r.y+r.h/2)+
  '" text-anchor="middle" fill="#dfd8bd" font-size="68" font-weight="700" stroke="#18241f" stroke-width="13" paint-order="stroke">'+
  escapeHTML(r.name)+'</text>').join('');
 return '<div class="exp-map-preview" role="dialog" aria-modal="true" aria-label="新しい一体型施設の下見"><div class="exp-map-preview-card">'+
 '<p class="exp-map-preview-eyebrow">NEW FACILITY / R5.30</p>'+
 '<h2>新施設の全体構造</h2>'+
 '<p>旧48区画のマップとは別の、全区域共通の新規出撃用地形。実際の床・壁・家具データを使った下見図です。閲覧しても現在の探索・持込装備・セーブは変更されません。</p>'+
 '<svg class="exp-map-preview-svg" viewBox="0 0 '+m.w+' '+m.h+'" role="img" aria-label="中央売場、北倉庫、管理室、搬入口をつないだ不規則な建物の全体図">'+
 '<rect width="'+m.w+'" height="'+m.h+'" fill="#121a17"/>'+
 shapes+furniture+walls+blockNames+
 '<circle cx="'+m.start.x+'" cy="'+m.start.y+'" r="80" fill="#9cd1f2" stroke="#fff" stroke-width="22"/>'+
 '</svg>'+
 '<p class="exp-map-preview-key">青い点＝入口　｜　灰色＝壁　｜　黄茶色＝棚・探索設備</p>'+
 '<p>'+(run?.mapVersion>=4&&!isFixedFacilityExit()?'復元中の旧探索では抽選された脱出口を維持します。':'新施設の脱出口は西サービス棟の固定地点です。正確な道順は探索用の施設案内図で確認できます。')+'</p>'+
 '<button type="button" class="exp-map-preview-close" data-explore="preview-close">下見を閉じる（セーブ維持）</button>'+
 '</div></div>';
}
// R5.79: non-persistent, selectable snapshot for an iPhone raid playtest.
// R6.25: read-only geometry snapshot for real iPhone viewport troubleshooting.
// Use rendered DOM rectangles, never estimates of Safari bars or CSS breakpoints.
function v5ViewportAuditLines(){
 const shell=document.querySelector('.exp-shell.exp-playing.exp-v5-layout');
 if(!shell)return ['画面配置：探索画面が見つからず測定不可'];
 const box=selector=>shell.querySelector(selector)?.getBoundingClientRect?.();
 const screen=shell.getBoundingClientRect();
 const rail=box('.exp-v5-toprail'),dock=box('.exp-v5-bottomdock');
 const field=box('.exp-map-frame'),stick=box('#exp-stick-zone');
 const actions=box('.exp-control-actions');
 if(!rail||!dock||!field||!stick||!actions)return ['画面配置：必要な操作部品が見つからず測定不可'];
 const px=v=>Math.round(v);
 const overlapArea=(a,b)=>{
  const w=Math.max(0,Math.min(a.right,b.right)-Math.max(a.left,b.left));
  const h=Math.max(0,Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top));
  return px(w*h);
 };
 const free=px(dock.top-rail.bottom);
 const touchOverlap=overlapArea(stick,actions);
 const fullField=Math.abs(field.width-screen.width)<=2&&Math.abs(field.height-screen.height)<=2;
 return [
  '画面配置 CSS '+px(screen.width)+'×'+px(screen.height)+'px / 描画 '+px(field.width)+'×'+px(field.height)+'px',
  '上部案内の下端 '+px(rail.bottom-screen.top)+'px / 右操作欄の上端 '+px(dock.top-screen.top)+'px / その間 '+free+'px',
  '左移動エリアと右操作ボタンの矩形重複 '+touchOverlap+'px² / 全画面マップ '+(fullField?'維持':'要確認'),
  free<0||touchOverlap>100||!fullField?
   '画面配置の注意：案内と操作が重なる、タッチ領域が重なる、またはマップが全画面ではない可能性があります。':
   '画面配置の注意：矩形上の大きな重なりは未検出。実際の文字・指操作・視認性は実機で確認してください。'
 ];
}
function v5SessionDiagnosticReport(){
 if(!run||run.mapVersion!==5)return '';
 const opened=(run.containers||[]).filter(c=>c.opened).length;
 const total=(run.containers||[]).length;
 const n=seconds=>Math.max(0,seconds).toFixed(1)+'秒';
 const alarm=run.vaultAlarm?'発動済み':'未発動';
 const route=run.vaultHatchUsed?(run.escapeVariant==='cover'?'B：遮蔽物あり':'A：完全一本道'):'未確定';
 const security=v5RestrictedCachePressure();
 return [
  'Treasure Merchant R6.82 / 屋内施設 V5 '+(run.undergroundEntered?'B1 地下保管庫':'1F 商業施設')+' 実機検証',
  '探索経過 '+n(raidElapsed())+' / 残り '+n(remaining()),
  '現在地 '+mapFor(5).themeAt(run.player)+' / 帰還経路 '+route+' / 警報 '+alarm,
  '警戒配置 '+(security.extraRange?security.label+'（既存巡回兵の配置を'+security.extraRange+'px前倒し）':'通常'),
  'HP '+Math.round(run.player.hp)+'/'+Math.round(run.stats.maxHp)+
   ' / 荷重 '+weightLabel().text+' / 移動速度 '+weightLabel().pct+'%',
  '物資開封 '+opened+'/'+total+' / バッグ '+run.loot.length+'点 / 保護 '+(run.safeIds||[]).length+
   '点 / 敵撃破 '+run.kills+'体',
  '現在の敵 '+run.enemies.length+'体 / 被弾 '+perf.hits+'回（このページで計測）',
  '描画 最終 '+(perf.fps?perf.fps+'FPS':'未計測')+' / 40ms以上 '+perf.slow+'フレーム',
  ...v5ViewportAuditLines(),
  '警報中の描画 40ms以上 '+perf.alarmSlow+'/'+perf.alarmFrames+'フレーム',
  'このページで計測した進行 '+n(perf.sampledSeconds)+
   ' / 敵が240px以内 '+n(perf.nearSeconds)+
   ' / 交戦状態の敵が650px以内 '+n(perf.threatSeconds),
   'このページで計測した荷重：移動速度85%未満 '+n(perf.burdenSeconds)+
    ' / 60%未満 '+n(perf.criticalBurdenSeconds)+
    ' / 最低速度表示 '+perf.minCarryPct+'%',
   'このページで計測した警戒表示：発見中 '+n(perf.foundSeconds)+
    ' / 視線切断・追跡残り '+n(perf.cutSightSeconds)+
    ' / 捜索中 '+n(perf.searchingSeconds)+' / 視線切断への移行 '+perf.sightBreaks+'回',
   '注意：近距離と交戦は重複する経過時間。荷重時間は停止中も含むゲーム進行時間。警戒表示はHUD判定をゲーム更新毎に集計した参考値で、敵の生の視認時間や勝率とは異なります。FPSは直近の表示値、40ms以上は累積。',
  '注意：描画・被弾・近距離の記録はページ再読み込みでリセット。途中復帰した場合は全探索の集計ではない。',
  '戦利品の名称や個人情報は記録しません。'
 ].join('\n');
}
function v5DiagnosticPanel(report){
 return '<details class="exp-raid-diagnostics"><summary>実機テスト記録を表示・コピー</summary>'+
  '<p>実機の手触りや帰還率を自動判定するものではありません。</p>'+
  '<textarea id="exp-diagnostics-text" readonly aria-label="実機テスト用の診断記録">'+escapeHTML(report)+'</textarea>'+
  '<button type="button" data-explore="copy-diagnostics">記録をコピー（失敗時は選択）</button></details>';
}
function pausePanel(){
 if(!run||!run.paused)return '';
 if(facilityPreviewOpen)return facilityPreviewPanel();
 if(run.lootOpenId)return containerPanel();
 if(run.showMap&&run.mapVersion>=3)return mapPanel();
 // Read the same recommendation for the note and candidate row.
 const jettison=run.mapVersion===5?v5JettisonAdvice():null;
 const preservePlan=run.mapVersion===5?v5CargoPreservationPlan():null;
 return '<div class="exp-pause-overlay" role="dialog" aria-modal="true" aria-label="探索を一時停止"><div class="exp-pause-card">'+
 '<div class="exp-pause-heading"><h2>⏸ 一時停止</h2>'+
 '<button type="button" class="exp-overlay-close exp-pause-close" data-explore="pause" aria-label="探索を再開">▶ 再開</button></div>'+
 '<p>敵・攻撃・探索の進行を停止中</p>'+
 (run.mapVersion<4&&MallV4?'<p class="exp-old-map-notice"><strong>旧マップを復帰中</strong>：途中セーブの地形を維持しています。新マップは次の廃商業区への新規出撃から適用されます。</p>'+
 '<button type="button" class="exp-preview-open" data-explore="preview-map">新施設の全体図を下見（途中セーブ維持）</button>':'')+
 (run.mapVersion>=3?'<button type="button" class="exp-map-open" data-explore="map">'+(run.mapVersion===5?'施設の詳細地図を開く':'踏査した区画の地図を見る')+'</button>':'')+

 '<p class="exp-pause-note">描画計測：'+(perf.fps?perf.fps+' FPS':'計測中')+
 ' ／ 40ms以上のフレーム：'+perf.slow+'回（このページで計測）'+
 (run.mapVersion===5&&run.vaultAlarm?' ／ 警報中40ms以上：'+perf.alarmSlow+'/'+perf.alarmFrames+'フレーム':'')+'</p>'+
 '<h3>戦利品 '+run.loot.length+'点 ・ '+weightLabel().text+' ・ 安全ポーチ '+(run.safeIds||[]).length+'/'+SAFE_POUCH_CAP+'</h3>'+
 (run.mapVersion===5?v5ExtractionDecisionHTML()+
  v5JettisonAdviceHTML(jettison)+
  v5CargoPreservationPlanHTML(preservePlan)+
  lootSortControls()+lootAutoProtectButton():'')+
 '<div class="exp-pause-loot">'+(run.mapVersion===5?lootRowsV5(jettison?.tid??null,preservePlan?.dropTids):run.loot.length?run.loot.map((v,i)=>{
  const it=item(v.id),safe=(run.safeIds||[]).includes(v.tid);
  return '<div class="exp-loot-item'+(safe?' exp-protected':'')+'"><img src="'+it.image+'" alt=""><span><b>'+escapeHTML(it.name)+'</b><small>'+escapeHTML(it.rarity)+' / '+QNAME[v.q]+' / '+itemWeightLine(it)+(safe?' ・ 保護中':'')+'</small></span>'+
    '<button type="button" class="exp-safe-toggle" data-explore="protect" data-i="'+i+'" aria-pressed="'+safe+'">'+(safe?'🔒':'保護')+'</button>'+
    '<button type="button" data-explore="drop" data-i="'+i+'">捨てる</button></div>';
 }).join(''):'<p>まだ戦利品はありません</p>')+'</div>'+
 (run.mapVersion===5?v5GearPanelHTML():
  '<h3>装備変更（7枠・全てロスト対象）</h3><div class="exp-pause-gears">'+gearGrid()+'</div>')+
 '<p class="exp-pause-note">有利な武器：打撃→重装、連撃→高速、長射程→通常。武器切替は探索中も可能です。</p>'+
 (run.mapVersion===5?
  // Avoid repeating the cargo speed, risk amount and optional jettison
  // analysis already shown above. Keep the distinct settlement rule once.
  '<p class="exp-pause-note">🔒保護品も重量に含まれます。死亡・時間切れ・途中撤退では持込装備を失い、保護した最大2点だけ回収できます。</p>':
  '<p class="exp-pause-note">現在の移動速度：'+weightLabel().pct+'%。超過が気になる場合は重い戦利品を捨てられます。安全ポーチの中身も重量に含まれます。</p>'+
  '<p class="exp-pause-note">死亡・時間切れ・途中撤退では、持込装備が消失します。安全ポーチの最大2点は回収できます。</p>')+
 (run.mapVersion===5?v5DiagnosticPanel(v5SessionDiagnosticReport()):'')+
 '<button type="button" class="exp-resume" data-explore="pause">▶ 探索を再開</button></div></div>';
}
function togglePause(){
 if(!run||run.status!=='playing')return;
 // The bag is an unpaused overlay. It must not remain over the game after
 // opening/closing a pause, chest, or map dialog on a narrow iPhone viewport.
 const bag=document.getElementById('exp-backpack');
 if(run.mapVersion===5){
  clearActiveActionTouches();
  bag?.classList?.remove('exp-bag-open');
 }
 if(run.paused){run.start+=Date.now()-run.pausedAt;run.paused=false;run.pausedAt=0;run.showMap=false;run.joy={x:0,y:0};perf.windowStart=0;perf.frames=0;lastFrame=0;keys.clear();}
 else{if(stickVisual.release)stickVisual.release();run.paused=true;run.pausedAt=Date.now();run.joy={x:0,y:0};run.steer={x:0,y:0};stickVisual.targetX=0;stickVisual.targetY=0;keys.clear();}
 pauseVisualDirty=true;
 const layer=document.getElementById('exp-pause-layer');if(layer)layer.innerHTML=pausePanel();
 saveRunCheckpoint(true);
 const btn=document.getElementById('exp-pause-toggle');if(btn){btn.textContent=run.paused?'▶':'⏸';btn.setAttribute('aria-label',run.paused?'探索を再開':'探索を一時停止')}
 updateHUD(true);
}
function lastExploreReportHTML(){
 const report=state.exploreLastResult;
 if(!report||!['escaped','lost','abandon'].includes(report.status))return '';
 const won=report.status==='escaped',saved=Array.isArray(report.saved)?report.saved:[],
  lost=Array.isArray(report.lost)?report.lost:[];
 const safeSaved=saved.length;
 // Old settlements (before R6.04) contain no receipt: render them intact.
 const receipt=report.receipt&&Number.isFinite(report.receipt.savedBase)&&
  Number.isFinite(report.receipt.lostLootBase)&&Number.isFinite(report.receipt.lostGearBase)?
  report.receipt:null;
 const receiptHTML=receipt?
  '<div class="exp-v5-settlement-ledger" aria-label="探索で確定した収支">'+
   '<div class="exp-v5-settlement-line" data-kind="returned"><span>持ち帰った戦利品</span><strong>'+
   receipt.savedCount+'点 ／ 売却基準 '+lootCurrency(receipt.savedBase)+'</strong></div>'+
   '<div class="exp-v5-settlement-line" data-kind="unsecured"><span>未保護で失った戦利品</span><strong>'+
   receipt.lostLootCount+'点 ／ 売却基準 '+lootCurrency(receipt.lostLootBase)+'</strong></div>'+
   '<div class="exp-v5-settlement-line" data-kind="equipment"><span>失った持込装備</span><strong>'+
   receipt.lostGearCount+'点 ／ 売却基準 '+lootCurrency(receipt.lostGearBase)+'</strong></div>'+
   '<small>上記はアイテムの売却基準価値。実際の売却収入ではありません。</small>'+
   (Array.isArray(receipt.lostTop)&&receipt.lostTop.length?
    '<p class="exp-v5-settlement-loss">失った主な戦利品：'+
    receipt.lostTop.map(row=>escapeHTML(item(row.id)?.name||'財宝')).join('、')+'</p>':'')+
   '</div>':'';
 const detail=saved.map(v=>{
  const it=item(v.id);
  return it?'<span class="exp-report-chip">✓ '+escapeHTML(it.name)+'</span>':'';
 }).join('');
 const lostDetail=lost.map(v=>'<span class="exp-report-chip exp-report-lost">✕ '+escapeHTML(v.name||item(v.id)?.name||'財宝')+'</span>').join('');
 return '<div class="exp-report" role="status"><strong class="'+(won?'success':'failure')+'">'+
  (won?'帰還成功':report.status==='abandon'?'途中撤退':'探索失敗')+'</strong>'+
  '<p>'+(won?'戦利品を全て持ち帰りました。':'安全ポーチ以外の戦利品と持込装備がロスト対象です。')+'</p>'+
  '<p>回収した戦利品 '+safeSaved+'点 / 失った装備 '+lost.length+'点 / ガチャ券 '+(report.tickets||0)+'枚</p>'+
  receiptHTML+
  (detail?'<div class="exp-report-chips">'+detail+'</div>':'')+
  (lostDetail?'<p class="exp-report-note">消失した装備</p><div class="exp-report-chips">'+lostDetail+'</div>':'')+
  (lastDiagnosticReport?.id===report.id?v5DiagnosticPanel(lastDiagnosticReport.text):'')+
  '</div>';
}
// R6.22: static, non-blocking first-sortie briefing. No saved tutorial flag.
function v5FirstSortieGuide(){
 return '<section class="exp-sortie-guide" aria-labelledby="exp-sortie-guide-title">'+
  '<span class="exp-guide-kicker">FIELD BRIEFING / はじめての探索</span>'+
  '<h2 id="exp-sortie-guide-title">財宝を拾って、出口まで生還する</h2>'+
  '<p>装備なしでも出撃できます。最初は近くの物資で操作を覚えましょう。鍵や地下は任意です。</p>'+
  '<ol class="exp-sortie-steps">'+
  '<li><b>01</b><div><strong>出撃準備</strong><p>装備は任意。持込装備は失敗・途中撤退で失います。</p></div></li>'+
  '<li><b>02</b><div><strong>移動と回収</strong><p>左下をタッチして移動。箱の近くで右下「調べる」→開封画面で「取る」→「探索に戻る」。開封中は時間停止。</p></div></li>'+
  '<li><b>03</b><div><strong>保護と脱出</strong><p>⏸で一時停止し、大切な財宝を安全ポーチに最大2点保護。バッグを開いている間は敵・時計が動きます。緑の出口で「脱出する」。</p></div></li>'+
  '</ol><p class="exp-guide-note">出口の場所：画面上部「詳細地図」の青＝現在地・緑＝脱出口。地図を開いている間は時間停止。地上は5分。地下は任意の高リスクエリア。鍵で入ると120秒加算されますが、地上には戻れません。保護品を捨てると財宝そのものも失います。</p></section>';
}
// R6.91: a collection goal derived only from durable discovery records.
 // No roll inspection, market mutation, rewards, or new saved fields.
function v5CollectionProgress(){
 const groups=['現代・生活','歴史・武具','宝石・宝飾','骨董・道具','神話・伝説'];
 const rows=groups.map(group=>{
  const items=ITEMS.filter(it=>it.group===group);
  return {group,total:items.length,found:items.filter(it=>state.disc?.[it.id]?.exploreQty>0).length};
 }).filter(row=>row.total>0);
 const focus=rows.filter(row=>row.found<row.total).sort((a,b)=>a.found/a.total-b.found/b.total)[0]||null;
 return {rows,focus};
}
function v5CollectionGoalHTML(){
 const {rows,focus}=v5CollectionProgress();
 if(!rows.length)return '';
 return '<section class="exp-intro exp-collection-goal" aria-label="探索収集の目標">'+
  '<h2>商会の探索収集台帳</h2>'+
  (focus?'<p>次のおすすめ：<strong>'+escapeHTML(focus.group)+'</strong>の未回収品を1種類持ち帰る（'+focus.found+'/'+focus.total+'種類）。</p>':
   '<p>記録対象の全種類を探索で回収しました。</p>')+
  '<div class="exp-checks">'+rows.map(row=>'<span>'+escapeHTML(row.group)+' '+row.found+'/'+row.total+'種類</span>').join('')+'</div>'+
  '<p class="exp-caption">探索での回収記録のみ集計。ガチャ・複製・記録のない旧入手は含みません。売却後も記録は残ります。目標は任意で追加報酬はありません。</p>'+
  '</section>';
}
function v5CollectionCandidateHTML(it,focus,loot){
 if(!it||!focus||state.disc?.[it.id]?.exploreQty>0||loot.some(row=>row.id===it.id))return '';
 return '<small class="exp-collection-candidate">'+(it.group===focus.group?'収集目標の候補':'探索回収記録なし')+
  ' ／ '+escapeHTML(it.group)+'（持ち帰ると記録）</small>';
}
// Campaign boss trials happen only at the base, never during a raid.
function campaignPanel(){
 const api=window.TreasureCampaign;
 if(!api)return '';
 const progress=api.normalize(state.campaign),stats=gearStats(),last=progress.last;
 return '<section class="exp-intro exp-campaign" aria-label="探索区域の進行">'+
  '<h2>探索区域・ボス討伐</h2><p>財宝と装備を集め、独立した自動戦闘で区域のボスに挑戦。勝利すると次の区域を永久解放します。</p>'+
  api.maps.map((m,i)=>{
   const unlocked=i<=progress.cleared,cleared=i<progress.cleared,boss=api.bosses[i];
   return '<div class="exp-v5-plan-row"><strong>'+escapeHTML(m.name)+'</strong><span>'+
    (cleared?'ボス撃破済み':unlocked?'解放済み':'前区域のボス撃破が必要')+
    (m.available?'':' ／ マップ制作中')+'</span><small>'+escapeHTML(m.boss)+(m.bossAvailable===false?'（制作中）':'')+'</small>'+
    (api.canChallenge(progress,i)?'<small>HP '+boss.hp+' ／ 攻撃 '+boss.damage+' ／ 攻撃間隔 '+(boss.interval/1000).toFixed(2)+'秒'+(boss.phaseInterval?'。残りHP '+boss.phaseHp+'以下で攻撃加速（'+(boss.phaseInterval/1000).toFixed(2)+'秒）。連撃系武器が有効。':'。打撃系武器が有効。')+'</small>':'')+
    (api.canDeploy(progress,i)?'<button type="button" class="exp-preview-open" data-explore="campaign-select" data-stage="'+i+'" aria-pressed="'+(selectedCampaignStage===i)+'">'+(selectedCampaignStage===i?'選択中':'この区域を選ぶ')+'</button>':'')+
    (api.canChallenge(progress,i)?'<button type="button" class="exp-preview-open" data-explore="campaign-boss" data-stage="'+i+'">ボスに挑戦（自動戦闘）</button>':'')+'</div>';
  }).join('')+
  '<p class="exp-caption">現在の装備：HP '+stats.maxHp+' ／ 防御 '+stats.defense+' ／ 武器 '+stats.weapons.map(w=>escapeHTML(w.name)+' 攻撃 '+w.attack).join('・')+'。高い有効DPSの武器を自動選択。挑戦で装備・財宝は失いません。現段階の数値は暫定です。</p>'+
  (last?'<div class="exp-report" role="status"><strong>'+escapeHTML(api.maps[last.stage].boss)+'：'+(last.won?'勝利':'敗北')+'</strong><p>戦闘 '+(last.ms/1000).toFixed(1)+'秒 ／ 自分の残りHP '+last.playerHp+' ／ ボスの残りHP '+last.bossHp+'</p>'+
   (last.won&&last.stage<2?'<p>'+escapeHTML(api.maps[last.stage+1].name)+'の解放条件を達成しました。'+(api.maps[last.stage+1].available?'この区域を選んで出撃できます。':'地形制作中のため出撃はまだできません。')+'</p>':'')+'</div>':'')+
  '<p id="exp-campaign-notice" role="status"></p></section>';
}
function challengeCampaignBoss(stage){
 if(choiceBlocked())return;
 const api=window.TreasureCampaign;
 if(!api||!storageReady||actionPersisting||run?.status==='playing'||run?.status==='saving'||state.exploreRun?.status==='playing'||state.exploreRun?.status==='claimed'||!indoorModeSelected)return;
 if(!api.canChallenge(state.campaign,stage))return;
 const locked=equippedUids().some(uid=>state.inv.find(row=>row.uid===uid)?.locked);
 if(locked||duplicateEquipmentUid(state.exploreEquip)){
  const n=document.getElementById('exp-campaign-notice');if(n)n.textContent='保護中の装備または重複装備を外してください。';return;
 }
 const next=api.challenge(state.campaign,stage,gearStats(),window.TreasureCombatRules);
 if(!next)return;
 state.campaign=next.progress;
 saveWithCommit(()=>render());
}
let choicePreview=null,choicePreviewOpen=false;
function choiceBlocked(){const c=state.choiceRun;return c!=null&&(!window.TreasureChoiceSession?.valid(c,choiceCatalogItem)||window.TreasureChoiceSession.active(c)||window.TreasureChoiceSession.pending(c))}
function choiceCatalogItem(id){const it=item(id);return it?{id:it.id,name:it.name,rarity:it.rarity,group:it.group,base:it.base,kg:weightTenths(it.id)/10}:undefined}
window.TreasureChoiceCatalogItem=choiceCatalogItem;
function choiceCatalog(){return ITEMS.map(it=>choiceCatalogItem(it.id))}
function choiceExtras(){
 const Core=window.TreasureChoiceCore,used=new Set(equippedUids()),tool=gearItem('tool'),primary=tool?.entry.replica?null:tool?.it.id,primaryAction=Core.FIELD_TOOLS[primary]?.action;
 const candidates=state.inv.filter(row=>!row.locked&&!row.replica&&!used.has(row.uid)&&Object.hasOwn(Core.FIELD_TOOLS,row.id)&&Core.FIELD_TOOLS[row.id].action!==primaryAction);
 const chosen=[],actions=new Set();
 for(const uid of (state.exploreExtraUids||[])){const r=candidates.find(x=>x.uid===uid),a=r&&Core.FIELD_TOOLS[r.id].action;if(r&&!actions.has(a)&&chosen.length<2){chosen.push(r);actions.add(a)}}
 const ids=chosen.map(r=>r.uid);
 return {selected:ids,options:candidates.map(r=>({uid:r.uid,name:item(r.id).name,kg:weightTenths(r.id)/10,selected:ids.includes(r.uid),disabled:!ids.includes(r.uid)&&(chosen.length>=2||actions.has(Core.FIELD_TOOLS[r.id].action))}))};
}
function choiceToggleExtra(uid){
 if(!storageReady||storageReplacing||choiceBlocked()||actionPersisting||['playing','claimed'].includes(state.exploreRun?.status)||run?.status==='playing'||run?.status==='saving')return;
 const data=choiceExtras(),x=data.options.find(r=>r.uid===uid);if(!x||(!x.selected&&x.disabled))return;
 state.exploreExtraUids=x.selected?data.selected.filter(v=>v!==uid):[...data.selected,uid];
 saveWithCommit(()=>render());
}
function choiceLoadout(){
 const entries=EQUIP_SLOTS.map(slot=>{const g=gearItem(slot);if(!g)return null;const p=pilotDefinition(g);return {slot,id:g.it.id,kg:weightTenths(g.it.id)/10,effect:p?.effect,style:p?.style,replica:!!g.entry.replica}}).filter(Boolean);
 for(const uid of choiceExtras().selected){const row=state.inv.find(r=>r.uid===uid);entries.push({slot:'extraTool',id:row.id,kg:weightTenths(row.id)/10})}
 const genuineEquip=Object.fromEntries(EQUIP_SLOTS.map(slot=>[slot,gearItem(slot)?.entry.replica?0:state.exploreEquip?.[slot]||0]));
 return window.TreasureChoiceCore.buildReplicaGear(gearStats(),entries,gearStats(genuineEquip));
}
function choiceGearValue(row){return Math.round(item(row.id).base*window.TreasureChoiceCore.QUALITY_FACTORS[row.q]*(row.replica?.45:1))}
function choiceEquipment(slot){
 const slots=EQUIP_SLOTS.map(k=>({slot:k,label:GEAR_RULES[k].name,name:gearItem(k)?.it.name||''}));
 if(!EQUIP_SLOTS.includes(slot))return {slots,candidates:[]};
 const reserved=new Set(EQUIP_SLOTS.filter(k=>k!==slot).map(k=>state.exploreEquip?.[k]));
 const candidates=state.inv.filter(row=>{const it=item(row.id);return it&&GEAR_RULES[slot].match(it)}).sort((a,b)=>RARITY.indexOf(item(b.id).rarity)-RARITY.indexOf(item(a.id).rarity)||b.q-a.q||a.uid-b.uid).map(row=>({uid:row.uid,name:item(row.id).name,rarity:item(row.id).rarity,q:row.q,kg:weightTenths(row.id)/10,value:choiceGearValue(row),replica:!!row.replica,selected:state.exploreEquip?.[slot]===row.uid,blocked:!!row.locked||reserved.has(row.uid)}));
 return {slots,candidates};
}
function choiceEquip(slot,uid){
 if(!storageReady||actionPersisting||choiceBlocked()||run?.status==='playing'||run?.status==='saving'||['playing','claimed'].includes(state.exploreRun?.status)||!EQUIP_SLOTS.includes(slot)||!Number.isSafeInteger(uid)||uid<0)return;
 const row=uid&&state.inv.find(x=>x.uid===uid),it=row&&item(row.id);
 if(uid&&(!row||row.locked||!it||!GEAR_RULES[slot].match(it)))return;
 const next={...(state.exploreEquip||{}),[slot]:uid};if(duplicateEquipmentUid(next))return;
 state.exploreEquip=next;state.exploreExtraUids=choiceExtras().selected;saveWithCommit(()=>render());
}
function choiceBegin(seed){
 const S=window.TreasureChoiceSession;if(!S||!storageReady||actionPersisting||choiceBlocked()||run?.status==='playing'||run?.status==='saving'||state.exploreRun?.status==='playing'||state.exploreRun?.status==='claimed')return;
 const risk=[...equippedUids(),...choiceExtras().selected];if(duplicateEquipmentUid(state.exploreEquip)||risk.some(uid=>state.inv.find(x=>x.uid===uid)?.locked)){if(typeof window.alert==='function')window.alert('重複装備または保護中の装備を外してください。');return;}
 const gear=choiceLoadout();if(window.TreasureChoiceCore.loadoutLimit(gear)){toast('装備重量が積載限界（150%）以上です。装備を軽くしてください。');return;}
 const riskValue=risk.reduce((sum,uid)=>{const row=state.inv.find(x=>x.uid===uid);return sum+(row?choiceGearValue(row):0)},0);
 if(risk.length&&(!window.confirm||!window.confirm('持込装備'+risk.length+'点（基準評価額 '+riskValue.toLocaleString()+'G）は死亡時に失います。出撃しますか？')))return;
 const id=window.crypto?.randomUUID?.()||String(Date.now())+'-'+String(seed);
 const c=S.begin(state.choiceRun,id,seed,gear,risk,true,true,true,true,true,6);
 if(!c)return;c.catalogVersion=1;c.gearRiskValue=riskValue;
 if(!S.valid(c,choiceCatalogItem))return;
 state.choiceRun=c;state.exploreExtraUids=choiceExtras().selected;saveWithCommit(()=>render());
}
function choiceAdvance(rev,action,tid){
 const S=window.TreasureChoiceSession,c=state.choiceRun;
 if(!S||!storageReady||actionPersisting||!S.valid(c,choiceCatalogItem)||!S.active(c)||state.exploreRun?.status==='playing'||run?.status==='playing')return;
 if(c.riskUids.some(uid=>!state.inv.some(x=>x.uid===uid)))return;
 const next=S.advance(c,rev,action,tid,choiceCatalog());if(!next||!S.valid(next.checkpoint,choiceCatalogItem))return;
 const result=next.settlement;
 if(result){
  const lost=new Set(result.lostUids);
  state.inv=state.inv.filter(row=>{if(!lost.has(row.uid))return true;markDelete(row.uid);return false});
  for(const slot of EQUIP_SLOTS)if(lost.has(Number(state.exploreEquip?.[slot])))state.exploreEquip[slot]=0;
  state.exploreExtraUids=(state.exploreExtraUids||[]).filter(uid=>!lost.has(uid));
  for(const reward of result.reward)receive(item(reward.id),reward.q,false,'explore');
 }
 // The terminal marker and inventory/collection delta are persisted in the same save transaction.
 state.choiceRun=next.checkpoint;if(result)state.choiceHistory=S.recordHistory(state.choiceHistory,state.choiceRun);saveWithCommit(()=>render());
}
function choiceAppraise(rev){
 const S=window.TreasureChoiceSession,c=state.choiceRun;
 if(!S||!storageReady||actionPersisting||!S.valid(c,choiceCatalogItem)||!S.pending(c))return;
 const result=S.appraise(c,rev);if(!result||!S.valid(result.checkpoint,choiceCatalogItem))return;
 for(const reward of result.reward)receive(item(reward.id),reward.q,false,'explore');
 state.choiceRun=result.checkpoint;state.choiceHistory=S.recordHistory(state.choiceHistory,state.choiceRun);saveWithCommit(()=>render());
}
function choiceUI(){
 if(!choicePreview&&window.TreasureChoiceUI&&window.TreasureChoiceSession)choicePreview=window.TreasureChoiceUI.create(choiceCatalog(),{get:()=>state.choiceRun,valid:()=>!window.TreasureChoiceSession.recoveryNeeded(state.choiceRun,choiceCatalogItem,state.inv),begin:choiceBegin,advance:choiceAdvance,appraise:choiceAppraise,extras:choiceExtras,toggleExtra:choiceToggleExtra,gear:choiceLoadout,equipment:choiceEquipment,equip:choiceEquip,history:()=>state.choiceHistory||[],loadout:()=>{const g=choiceLoadout();return window.TreasureChoiceCore.buildRole(g)+(window.TreasureChoiceCore.toolIds(g).length?' ／ 専用行動：'+window.TreasureChoiceCore.toolIds(g).map(id=>window.TreasureChoiceCore.FIELD_TOOLS[id].title).join('・'):'')+' ／ 装備 '+(equippedUids().length+choiceExtras().selected.length)+'点'+(EQUIP_SLOTS.some(slot=>gearItem(slot)?.entry.replica)?' ／ 複製品あり：増分性能60%、対装甲・専用道具の固有効果なし':'')+' ／ 探索 '+g.search+' ／ 隠密 '+g.stealth+' ／ 戦闘 '+g.fight+' ／ 撤退 '+g.retreat+' ／ 索敵 '+g.scan+' ／ 防御 '+g.defense+' ／ 容量 '+g.capacity+'kg ／ 装備重量 '+g.carriedKg.toFixed(1)+'kg'}});
 return choicePreview;
}
function contents(){
 if(!run)restoreRunIfNeeded();
 if((choicePreviewOpen||choiceBlocked())&&choiceUI()&&run?.status!=='playing'){choicePreviewOpen=true;return choicePreview.view();}
 if(!run&&checkpointLoading(state.exploreRun))return '<section class="exp-shell"><h1>屋内探索の復元準備中</h1><p>地形データを読み込んでいます。セーブは変更しません。'+escapeHTML(indoorLoadError)+'</p></section>';
 if(!run||run.status==='lost'||run.status==='escaped'){
  return '<section class="exp-shell">'+(window.TreasureChoiceUI?'<section class="exp-intro"><h2>新方式 Ver.2.0</h2><p>確率選択型探索。生還報酬と死亡ロストが所持品に反映されます。</p><button type="button" class="exp-preview-open" data-explore="choice-open">新しい財宝探索へ</button></section>':'')+'<div class="exp-hero"><div class="exp-eyebrow">EXTRACTION / PROTOTYPE</div><h1>財宝探索</h1>'+
   '<p>棚・ロッカー・宝箱を調べ、欲しい財宝を選んで帰還せよ。回収画面では時間が停止する。</p></div>'+
   lastExploreReportHTML()+
   (indoorModeSelected?campaignPanel():'')+
   (indoorModeSelected?v5CollectionGoalHTML():'')+
   (indoorModeSelected&&selectedCampaignStage===1?'<section class="exp-intro"><h2>MAP 2 研究施設</h2><p>複数の狭い連絡口で8区画を結ぶ別マップ。西から入り、東側非常出口へ。実験研究棟の認証キーで南東の隔離研究区画へ。進入は任意・一方通行、時間+120秒。制限5分。</p></section>':'')+
   (indoorModeSelected?(selectedCampaignStage===0?v5FirstSortieGuide():'')+'<details class="exp-rules-details"><summary>詳しい探索ルールと施設の仕組み</summary>':'')+
   '<div class="exp-intro"><h2>探索ルール</h2><p>'+
   (indoorModeSelected&&selectedCampaignStage===1?'研究施設は狭い連絡口と複数の迂回路を使って東側出口へ。':indoorModeSelected?'V5商業施設1Fは左上の高レア書庫と右下の最上位金庫が探索候補。金庫には警備室のカードキーが必要で、入場後は入口が封鎖され、非常ハッチから警報下の帰路へ。地下鍵を使ってB1へ入ると120秒加算されますが、地上へは戻れず地下専用出口から脱出します。1F固定脱出口は北東側。戦闘を避けることもできます。自動攻撃は初期OFF。':'V4：3,600×2,600pxの一体型施設で80物資を探索。中央売場と廊下を使って固定出口へ帰還する。')+
   '制限時間5分。敵3タイプ、手動/オート戦闘、装備、戦利品、地図、途中セーブ、ロスト、安全ポーチを共通利用。物資の黄/青/紫はレア度の期待値で、確定中身ではない。持込装備は失敗時に消失。重量が増えるほど移動速度が下がります。</p>'+
   '<div class="exp-checks"><span>1階：廊下・間仕切り・迂回路あり</span><span>物資：黄＝一般・青＝中級・紫＝高級・赤金＝最上位</span>'+(selectedCampaignStage===1&&indoorModeSelected?'<span>MAP2：狭い連絡口・東側非常出口</span>':'<span>V5：南西スタート・北東脱出口</span><span>V5：左上は高レア、右下はカードキー必須の最上位金庫</span>')+'<span>自動攻撃は切り替え可能（V5初期OFF）</span><span>移動：画面左下どこでもタッチ</span><span>重量超過：移動速度が低下</span><span>攻撃：自動／手動</span><span>敵：通常・高速・重装（後半）</span><span>警告範囲から離れて攻撃回避</span><span>宝箱：近づいて開封</span></div></div>'+(indoorModeSelected?'</details>':'')+
   areaPicker()+'<div class="exp-layout-choice" role="group" aria-label="出撃先の地形"><h3>出撃マップ</h3><button type="button" data-explore="layout-tiled" aria-pressed="'+indoorModeSelected+'">'+(selectedCampaignStage===1?'研究施設 MAP2':'簡素化屋内施設 V5')+' '+(selectedSurface()?'（プレイ可能）':(selectedCampaignStage===1?researchLoadError:indoorLoadError)?'（読込失敗）':'（読み込み中）')+'</button><button type="button" data-explore="layout-classic" aria-pressed="'+(!indoorModeSelected)+'">従来の一体型施設 V4</button></div>'+((indoorModeSelected?selectedSurface():MallV4)?'<button type="button" class="exp-preview-open" data-explore="preview-map">'+(indoorModeSelected?'🗺 出撃前に全体地図を見る':'新施設の全体図を下見する')+'</button>':'')+
   (indoorModeSelected?'<details class="exp-guide-tools"><summary>地図の監査・旧試遊版（開発用）</summary>':'')+
   '<a class="exp-map-inspect-link" href="map-inspector.html?floor=1f" target="_blank" rel="noopener">実際のマップを開いて監査｜1F・B1の拡大／縮小／ドラッグ移動</a>'+ 
   '<a class="exp-pilot-map-link" href="maps/indoor/demo.html">屋内マップの旧・独立試遊版 <small>R5.32 / 本編は上の切替から</small></a>'+(indoorModeSelected?'</details>':'')+
   '<div class="exp-loadout"><h2>7枠装備を選ぶ</h2>'+gearGrid()+'<p class="exp-caption">🔒保護中の財宝は出撃不可。同じ所持品を複数枠に装備できません。胴・脚の候補は今後の財宝追加に対応します。</p></div>'+
   '<p class="exp-risk-alert">⚠ 出撃装備は失敗・途中撤退で消失します。大切な財宝は装備せず保管してください。</p><p id="exp-start-notice" class="exp-start-notice" aria-live="polite"></p>'+ '<button class="exp-start" data-explore="start">リスクを確認して出撃 <span>→</span></button>'+
   '<p class="exp-caption">探索中は数秒おきに途中保存。再読み込み後は一時停止状態で再開可能。出撃装備は死亡・時間切れ・途中撤退で消失し、安全ポーチの2点は回収できます。</p>'+(facilityPreviewOpen?facilityPreviewPanel():'')+'</section>';
 }
 if(run.status==='saving')return '<section class="exp-shell"><h1>帰還処理中</h1><p>戦利品をセーブしています。保存完了後に結果を表示します。</p></section>';
 return '<section class="exp-shell exp-playing'+(run.mapVersion===5?' exp-v5-layout':'')+'">'+(run.mapVersion===5?'<div class="exp-v5-toprail">':'')+(run.mapVersion>=3?'<button type="button" id="exp-map-toggle" class="exp-map-toggle" data-explore="field-map" aria-label="'+(run.mapVersion===5?'施設の詳細地図を表示':'マップを表示')+'">'+(run.mapVersion===5?'詳細地図':'地図')+'</button>':'')+'<button type="button" id="exp-pause-toggle" class="exp-pause-toggle" data-explore="pause" aria-label="'+(run.paused?'探索を再開':'探索を一時停止')+'">'+(run.paused?'▶':'⏸')+'</button><div class="exp-hud"><button type="button" class="exp-leave" data-explore="leave">← 拠点</button><div><small>探索タイマー</small><strong id="exp-clock">'+(run.mapVersion===3?'無制限':run.mapVersion>=4?'05:00':'04:00')+'</strong></div><div><small>体力</small><strong id="exp-health">'+run.player.hp+'/'+run.stats.maxHp+'</strong><span class="exp-health-track"><i id="exp-hp-fill" style="width:100%"></i></span></div><div><small id="exp-danger-label">敵</small><strong id="exp-enemies">'+run.enemies.length+'体</strong></div></div>'+
 (run.mapVersion===5?'<div id="exp-stealth-status" class="exp-stealth-status" data-state="hidden" role="status" aria-live="polite"><span id="exp-stealth-label">未発見</span><span id="exp-stealth-meter" class="exp-stealth-meter" role="progressbar" aria-label="発見警戒ゲージ" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i id="exp-stealth-fill"></i></span></div>'+
 '<div id="exp-vault-stage" class="exp-vault-stage" role="status" data-alarm="'+(run.vaultAlarm?'true':'false')+'"><span id="exp-vault-objective">'+escapeHTML(v5ObjectiveText())+'</span><small id="exp-extraction-stakes" class="exp-vault-risk" data-risk="none"></small></div>':'')+
 '<span class="exp-region-tag" id="exp-room-label" data-theme="'+(run.mapVersion===5?vaultLayout().themeStyleAt(run.player):'corridor')+'">'+escapeHTML(run.mapVersion===5?vaultLayout().themeAt(run.player):areaProfile(run.area).name)+'</span>'+(run.mapVersion===5?'</div>':'')+'<div class="exp-map-frame"><span class="exp-terrain-tag '+(run.mapVersion>=4?'exp-terrain-new':'exp-terrain-old')+'">'+
 (run.mapVersion===5?(run.campaignStage===1?(run.undergroundEntered?'隔離研究区画 MAP2':'研究施設 MAP2'):run.undergroundEntered?'B1 地下保管庫':'商業施設 1F'):run.mapVersion===4?'新地形・一体型施設':run.mapVersion===3?'旧地形・48区画マップ':run.mapVersion===2?'旧地形・16室マップ':'旧試作マップ')+'</span><canvas id="exp-field" width="'+VIEW.w+'" height="'+VIEW.h+'" role="img" aria-label="見下ろし型の探索マップ。画面左下をタッチするかWASDキーで移動します"></canvas><span class="exp-map-brand">アプリ R6.14 / 実際の地形 V'+run.mapVersion+'</span></div>'+
 (run.mapVersion===5?'<div id="exp-v5-brief" class="exp-v5-brief" role="status" aria-live="polite" data-active="false" data-level="none"></div>':'')+
 (run.mapVersion===5?'<div class="exp-controls exp-v5-bottomdock">':'')+'<div id="exp-stick-zone" class="exp-stick-zone" aria-label="画面左下をタッチした位置に移動スティックを表示"><div id="exp-stick" class="exp-stick exp-stick-floating" aria-hidden="true"><div class="exp-stick-ring"></div><div id="exp-stick-thumb" class="exp-stick-thumb"></div></div></div>'+ 
 (run.mapVersion===5?'':'<div class="exp-controls">')+
 '<div class="exp-control-actions"><div class="exp-action-grid"><button type="button" id="exp-attack" data-explore="attack">攻撃</button><button type="button" id="exp-swap" data-explore="swap">武器 1 ⇄</button><button type="button" id="exp-interact" data-explore="context" disabled>調べる</button></div><div class="exp-action-bottom"><button type="button" id="exp-bag-button" data-explore="bag"'+(run.mapVersion===5?' aria-controls="exp-backpack" aria-expanded="false"':'')+'>バッグ</button><button type="button" id="exp-auto" data-explore="auto" aria-pressed="'+run.autoAttack+'">'+(run.autoAttack?'AUTO ON':'AUTO OFF')+'</button></div></div></div>'+
 '<div id="exp-action-toast" class="exp-action-toast" role="status" aria-live="polite"></div>'+
 '<div id="exp-pause-layer" class="exp-pause-layer">'+pausePanel()+'</div><div class="exp-backpack" id="exp-backpack"'+(run.mapVersion===5?' role="region" aria-label="戦利品バッグ"':'')+'>'+
  '<div class="exp-bag-title"><strong>戦利品バッグ</strong><span><b id="exp-bag">0点</b> ・ 🔒 <b id="exp-safe-count">0/2</b></span>'+
 (run.mapVersion===5?'<button type="button" class="exp-bag-close" data-explore="bag-close" aria-label="戦利品バッグを閉じる">閉じる</button>':'')+
 (run.mapVersion===5?'<small id="exp-bag-guard-alert" class="exp-bag-guard-alert" role="status" aria-live="polite" aria-atomic="true" data-state="hidden" hidden></small>':'')+'</div>'+
  '<div id="exp-weight-meter" class="exp-weight-meter" data-tier="0" role="progressbar" aria-label="バッグの重量" aria-valuemin="0" aria-valuemax="'+run.stats.weightLimit+'" aria-valuenow="0">'+
  '<div class="exp-weight-numbers"><strong id="exp-weight">0.0 / '+run.stats.weightLimit.toFixed(1)+'kg</strong><span id="exp-weight-status">移動速度100%</span></div>'+
  '<div class="exp-weight-track"><div id="exp-weight-fill"></div></div></div>'+
  '<p class="exp-safe-note">'+(run.mapVersion===5?'バッグ中も敵と時間は進行。安全に整理するなら⏸で一時停止。容量の70%超から減速し、🔒保護品にも重量があります。':'重量超過で移動速度が低下します。重い品を捨てればすぐ回復。🔒保護品も重量に含まれます。')+'</p>'+
 (run.mapVersion===5?'<div class="exp-bag-overview"><div>売却基準合計 <b id="exp-loot-base-total">0</b></div><div>保護済 <b id="exp-loot-base-protected">0</b></div>'+
  '<div class="exp-bag-exposure">失敗時に失う未保護品 <b id="exp-loot-base-exposed">0</b><small id="exp-loot-exposed-count">0点</small></div>'+
  '<small id="exp-loot-exit-distance">'+(run.undergroundEntered?'B1出口への実通路距離を計算中':'1F出口への直線距離を計算中')+'</small><small id="exp-bag-rare-risk" class="exp-bag-rare-risk"></small></div>'+
  lootSortControls()+lootAutoProtectButton():'')+
 '<div id="exp-loot" class="exp-loot-grid"><p>まだ戦利品はありません</p></div><p class="exp-notification" id="exp-note"></p></div>'+
 '<p class="exp-caption">出口から手ぶらでも脱出可能。再読み込み後は一時停止状態で復帰します。途中撤退は持込装備ロスト対象です。</p></section>';
}
// A successful save replacement/reload must retire old live exploration state without settling it against the new inventory.
window.explorationResetRuntime=()=>{stopLoop();run=null;choicePreview=null;choicePreviewOpen=false;facilityPreviewOpen=false;};
window.explorationScreen=contents;
window.explorationAfterRender=()=>{
 if(choicePreviewOpen&&active==='explore'){document.body.classList.remove('exp-immersive');stopLoop();return;}
 document.body.classList.toggle('exp-immersive',Boolean(active==='explore'&&run&&run.status==='playing'));
 if(active!=='explore'){if(run&&run.status==='playing')leaveRun();else stopLoop();return}
 Promise.resolve().then(()=>{if(active==='explore')mount()});
};
window.explorationLeave=confirmLeaveRun;
window.explorationAction=button=>{
 if(!storageReady||actionPersisting)return;
 const type=button.dataset.explore;
 if(type==='choice-open'){
  if(run?.status==='playing'||run?.status==='saving'||state.exploreRun?.status==='playing'||state.exploreRun?.status==='claimed'||!window.TreasureChoiceUI)return;
  if(!choiceUI())return;
  choicePreviewOpen=true;render();return;
 }
 if(type?.startsWith('choice-')){
  if(!choicePreviewOpen||!choicePreview)return;
  if(type==='choice-recover'){
   const candidate=window.TreasureChoiceSession?.recoveryPlan(state,choiceCatalogItem);
   if(!candidate||run?.status==='playing'||run?.status==='saving'||state.exploreRun?.status==='playing'||state.exploreRun?.status==='claimed')return;
   if(!window.confirm||!window.confirm('異常な探索記録だけを破棄します。今回の未精算報酬と探索情報は失われます。現金・所持品・図鑑は維持し、復旧前にバックアップを出力します。実行しますか？'))return;
   void replaceGameState(candidate,'choice-recovery');return;
  }
  if(type==='choice-close'){if(!choiceBlocked())choicePreviewOpen=false;}
  else choicePreview.action(type.slice(7),button.dataset);
  render();return;
 }
 if(choicePreviewOpen||choiceBlocked())return;
 if(type==='campaign-select'){
  const raw=button.dataset.stage;
  if(!/^[01]$/.test(raw||'')||run?.status==='playing'||run?.status==='saving'||state.exploreRun?.status==='playing'||state.exploreRun?.status==='claimed')return;
  const stage=Number(raw);if(!window.TreasureCampaign?.canDeploy(state.campaign,stage))return;
  selectedCampaignStage=stage;indoorModeSelected=true;facilityPreviewOpen=false;render();return;
 }
 if(type==='campaign-boss'){const raw=button.dataset.stage;if(/^[0-2]$/.test(raw||''))challengeCampaignBoss(Number(raw));return;}
 // R6.47: The bag is an active-raid inventory overlay. Its visible
 // contents are usable but the hidden battle controls behind it are not.
 if(run?.mapVersion===5&&run.status==='playing'&&!run.paused&&
  document.getElementById('exp-backpack')?.classList?.contains?.('exp-bag-open')&&
  ['attack','swap','context','interact','exit','auto'].includes(type))return;
 if(type==='preview-map'&&(indoorModeSelected?selectedSurface():MallV4)&&(!run||run.paused||run.status==='escaped'||run.status==='lost')){
  facilityPreviewOpen=true;facilityPreviewVariant='overview';
  if(run){const layer=document.getElementById('exp-pause-layer');if(layer)layer.innerHTML=pausePanel()}
  else render();
  return;
 }
 if(['preview-variant-overview','preview-variant-strict','preview-variant-cover'].includes(type)&&facilityPreviewOpen){
  facilityPreviewVariant=type.replace('preview-variant-','');
  if(run?.paused){const layer=document.getElementById('exp-pause-layer');if(layer)layer.innerHTML=pausePanel()}
  else render();
  return;
 }
 if(type==='preview-close'){
  facilityPreviewOpen=false;
  if(run?.paused){const layer=document.getElementById('exp-pause-layer');if(layer)layer.innerHTML=pausePanel()}
  else render();
  return;
 }
 if(type==='layout-tiled'||type==='layout-classic'){if(run?.status==='playing'||run?.status==='saving')return;indoorModeSelected=type==='layout-tiled';render();return}
 if(type==='start'){startRun();return}
 if(type==='leave'){if(!confirmLeaveRun())return;active='home';render();return}
 if(type==='loot-close'){closeContainer();return}
 if(type==='loot-take'){takeContainerItem(button);return}
 if(type==='loot-take-all'){takeAllContainerItems(button);return}
 if(type==='field-map'&&run?.mapVersion>=3&&run.status==='playing'&&!run.lootOpenId){
  if(run.paused&&run.showMap){
   const direct=!!run.mapDirect;run.showMap=false;run.mapDirect=false;
   if(direct)togglePause();
   else{const layer=document.getElementById('exp-pause-layer');if(layer)layer.innerHTML=pausePanel()}
   return;
  }
  if(!run.paused){togglePause();run.mapDirect=true}else run.mapDirect=false;
  run.showMap=true;const layer=document.getElementById('exp-pause-layer');if(layer)layer.innerHTML=pausePanel();return;
 }
 if(type==='map'&&run?.mapVersion>=3&&run.paused&&!run.lootOpenId){
  run.mapDirect=false;run.showMap=true;const layer=document.getElementById('exp-pause-layer');if(layer)layer.innerHTML=pausePanel();return;
 }
 if(type==='map-b1-route'&&run?.mapVersion===5&&run.undergroundEntered&&
  run.paused&&run.showMap&&!run.lootOpenId){
  const mode=button.dataset.routeMode;
  if(mode==='current'||mode==='compare'){
   v5B1RouteView=mode;
   redrawV5MapPreservingScroll();
  }
  return; // UI-only; never save, advance time or modify the raid
 }
 if((type==='map-zoom-in'||type==='map-zoom-out')&&run?.mapVersion===5&&run.paused&&run.showMap){
  const old=Math.max(1,Math.min(3,Number(run.mapZoom)||1));
  run.mapZoom=Math.max(1,Math.min(3,old+(type==='map-zoom-in'?0.5:-0.5)));
  redrawV5MapPreservingScroll(run.mapZoom/old);
  return;
 }
 if(type==='map-back'&&run?.mapVersion>=3&&run.paused){
  const direct=!!run.mapDirect;run.showMap=false;run.mapDirect=false;
  if(direct)togglePause();
  else{const layer=document.getElementById('exp-pause-layer');if(layer)layer.innerHTML=pausePanel()}
  return;
 }
 if(type==='pause'){if(run?.lootOpenId)closeContainer();else togglePause();return}
 if(type==='copy-diagnostics'){
  const field=document.getElementById('exp-diagnostics-text');
  if(!field)return;
  field.focus();field.select();
  const clipboard=window.navigator?.clipboard;
  if(typeof clipboard?.writeText==='function'){
   clipboard.writeText(field.value).then(
    ()=>{button.textContent='コピー完了';},
    ()=>{button.textContent='テキストを選択しました';}
   );
  }else button.textContent='テキストを選択しました';
  return;
 }
 if(type==='jettison-find'&&run?.mapVersion===5&&run.paused&&!run.lootOpenId&&!run.showMap){
  // Read-only navigation, with no drop, time, enemy or checkpoint mutation.
  const row=document.getElementById('exp-pause-layer')?.querySelector?.(
   '.exp-pause-loot [data-jettison-candidate="true"]');
  row?.scrollIntoView?.({block:'nearest',behavior:'auto'});
  row?.focus?.({preventScroll:true});
  return;
 }
 if(type==='preserve-find'&&run?.mapVersion===5&&run.paused&&!run.lootOpenId&&!run.showMap){
  // Read-only navigation; the actual discard still requires its own 2 taps.
  const tid=String(button.dataset.tid||'');
  // Ignore stale candidate buttons after the user changed the pouch or cargo.
  // This checks only the current read-only plan, and never selects a drop.
  if(!v5CargoPreservationPlan()?.dropTids.has(Number(tid)))return;
  const rows=document.getElementById('exp-pause-layer')?.querySelectorAll?.(
   '.exp-pause-loot [data-preserve-candidate]')||[];
  const row=Array.from(rows).find(v=>String(v.dataset?.preserveCandidate)===tid);
  row?.scrollIntoView?.({block:'nearest',behavior:'auto'});
  row?.focus?.({preventScroll:true});
  return;
 }
 if(type==='gear-toggle'&&run?.mapVersion===5&&run.paused&&!run.lootOpenId&&!run.showMap){
  run.gearPanelOpen=!run.gearPanelOpen;
  refreshV5PausePanel();
  return;
 }
 if(type==='bag-close'){
  const bag=document.getElementById('exp-backpack');
  if(bag){bag.classList.remove('exp-bag-open')}
  if(run?.mapVersion===5){
   updateHUD(true);
   // R6.56: Do not strand focus inside a now-hidden mobile inventory.
   document.getElementById('exp-bag-button')?.focus?.({preventScroll:true});
  }
  return;
 }
 if(run&&run.paused&&!['drop','protect','bag-sort','auto-protect'].includes(type))return;
 if(type==='bag-sort'&&run?.mapVersion===5&&run.status==='playing'){
  const sort=button.dataset.sort;
  if(!['value','weight','recent'].includes(sort))return;
  run.lootSort=sort;
  const bag=document.getElementById('exp-backpack');
  if(bag&&typeof bag.querySelectorAll==='function')for(const ctrl of bag.querySelectorAll('[data-explore="bag-sort"]'))
   ctrl.setAttribute('aria-pressed',String(ctrl.dataset.sort===sort));
  if(run.paused)refreshV5PausePanel()
  updateHUD(true);return;
 }
 if(type==='auto-protect'&&run?.mapVersion===5&&run.status==='playing'){
  if(!Array.isArray(run.safeIds))run.safeIds=[];
  let remaining=Math.max(0,SAFE_POUCH_CAP-run.safeIds.length);
  if(!remaining){notify('安全ポーチは満杯です');return}
  const secured=new Set(run.safeIds);
  const preferred=run.loot.filter(v=>!secured.has(v.tid)).sort((a,b)=>
   lootBaseValue(b)-lootBaseValue(a)||
   lootBaseValue(b)/Math.max(1,weightTenths(b.id))-lootBaseValue(a)/Math.max(1,weightTenths(a.id))||
   a.tid-b.tid);
  const newIds=preferred.slice(0,remaining).map(v=>v.tid);
  if(!newIds.length){notify('保護できる戦利品がありません');return}
  run.safeIds.push(...newIds);
  notify('高額品 '+newIds.length+'点を空きポーチに保護しました');
  saveRunCheckpoint(true);
  if(run.paused)refreshV5PausePanel()
  updateHUD(true);return;
 }
 if(type==='bag'){
  const bag=document.getElementById('exp-backpack');
  if(bag){
   // R6.60: Keep a keyboard-operated live inventory easy to dismiss.
   // Pointer/touch opening must not steal focus or scroll the inventory.
   const keyboardOpener=run?.mapVersion===5&&button?.matches?.(':focus-visible')===true;
   if(stickVisual.release)stickVisual.release();
   if(run?.mapVersion===5){
    clearActiveActionTouches();
    run.joy={x:0,y:0};run.steer={x:0,y:0};keys.clear();
   }
   const opened=bag.classList.toggle('exp-bag-open');
   if(opened&&keyboardOpener){
    bag.querySelector?.('.exp-bag-close')?.focus?.({preventScroll:true});
   }
  }
  if(run?.mapVersion===5)updateHUD(true);
  return;
 }
 if(run&&run.status==='playing'){
  if(type==='auto'){run.autoAttack=!run.autoAttack;saveRunCheckpoint(true);updateHUD(true);return}
  if(type==='attack'){requestManualAttack();return}
  if(type==='swap'){swapWeapon();return}
 }
 if(type==='context'){if(button.dataset.context==='exit')bank();else interact();return}
 if(type==='interact'){interact();return}
 if(type==='exit'){bank();return}
 if(type==='protect'&&run&&run.status==='playing'){
  const i=Number(button.dataset.i),loot=run.loot[i];
  if(!Number.isSafeInteger(i)||i<0||!loot)return;
  if(run.mapVersion===5&&button.dataset.tid!==undefined&&
   String(loot.tid)!==button.dataset.tid)return;
  if(!Array.isArray(run.safeIds))run.safeIds=[];
  if(run.safeIds.includes(loot.tid)){
   run.safeIds=run.safeIds.filter(id=>id!==loot.tid);
   notify('安全ポーチから取り出しました');
  }else{
   if(run.safeIds.length>=SAFE_POUCH_CAP){notify('安全ポーチは最大'+SAFE_POUCH_CAP+'点です');return}
   run.safeIds.push(loot.tid);notify('安全ポーチへ保護しました');
  }
  saveRunCheckpoint(true);
  if(run.paused)refreshV5PausePanel()
  updateHUD(true);return;
 }
 if(type==='drop'&&run&&run.status==='playing'){
  const i=Number(button.dataset.i);
  if(Number.isInteger(i)&&i>=0&&i<run.loot.length){
   const selected=run.loot[i];
   if(run.mapVersion===5&&button.dataset.tid!==undefined&&
    String(selected.tid)!==button.dataset.tid)return;
   // R6.21: deliberate 2-tap discard, scoped to one V5 inventory token.
   // No blocking modal, timeouts or persisted confirmation flags.
   if(run.mapVersion===5&&!(run.safeIds||[]).includes(selected.tid)){
    const now=Date.now(),token=String(selected.tid);
    if(button.dataset.dropConfirmTid!==token||
       !(Number(button.dataset.dropConfirmUntil)>now)){
     button.dataset.dropConfirmTid=token;
     button.dataset.dropConfirmUntil=String(now+4000);
     button.dataset.confirm='true';
     button.textContent='確認';
     button.setAttribute?.('aria-label',escapeHTML(item(selected.id)?.name||'戦利品')+
      'を本当に捨てる。4秒以内にもう一度押す');
     notify('破棄確認：4秒以内にもう一度「確認」を押すと失います');
     return;
    }
   }
   const protectedDrop=run.mapVersion===5&&(run.safeIds||[]).includes(selected.tid);
   if(protectedDrop){
    // R6.74: protected loot is at stake on failure and always needs an
    // explicit native yes/no confirmation. A missing dialog API must fail
    // CLOSED, never silently dispose of a supposedly protected treasure.
    if(typeof window.confirm!=='function'){
     notify('🔒保護品の破棄には確認画面が必要です');return;
    }
    const name=item(selected.id)?.name||'財宝';
    if(!window.confirm('🔒保護中の「'+name+'」（売却基準 '+lootCurrency(lootBaseValue(selected))+
     '）を完全に捨てますか？\n財宝そのものが失われ、戻せません。安全ポーチの空きが1枠増えます。\n保護を外すだけなら「🔒」を押してください。'))return;
   }
   const removed=run.loot.splice(i,1)[0];
   run.safeIds=(run.safeIds||[]).filter(id=>id!==removed.tid);
   notify(protectedDrop?'🔒保護品を破棄：財宝を失い、ポーチが1枠空きました':'戦利品をバッグから捨てた');
   saveRunCheckpoint(true);
   if(run.paused)refreshV5PausePanel()
   updateHUD(true);
  }
 }
};
document.body.addEventListener('change',e=>{
 const t=e.target;
 if(t.matches('[data-exp-area]')){
  if(!storageReady||actionPersisting||(run&&run.status==='playing'))return;
  if(!Object.prototype.hasOwnProperty.call(MAP_PROFILES,t.value))return;
  state.exploreArea=t.value;saveWithCommit(()=>render());return;
 }
 if(!t.matches('[data-exp-gear]')||!storageReady||actionPersisting||choiceBlocked()||(run&&run.status==='playing'&&!run.paused))return;
 const kind=t.dataset.expGear;if(!GEAR_RULES[kind])return;
 const uid=Number(t.value),entry=state.inv.find(v=>v.uid===uid),it=entry&&item(entry.id);
 if(uid&&(!entry||!it||!GEAR_RULES[kind].match(it)||entry.locked)){
  t.value=String(state.exploreEquip?.[kind]||0);
  if(entry?.locked&&run)notify('🔒保護中の財宝は装備できません');
  return;
 }
 if(run&&run.paused){
  const previous=run.stats;
  const proposed={...(state.exploreEquip||{}),[kind]:uid||0};
  if(duplicateEquipmentUid(proposed)){
   t.value=String(state.exploreEquip?.[kind]||0);notify('同じ財宝は複数枠に装備できません');return;
  }
  const next=gearStats(proposed);
  // Switching away from a backpack increases encumbrance instead of blocking equipment changes.
  state.exploreEquip=proposed;
 if(state.exploreExtraUids?.length)state.exploreExtraUids=choiceExtras().selected;
  run.stats=next;run.player.hp=Math.min(next.maxHp,Math.max(1,Math.round(run.player.hp/previous.maxHp*next.maxHp)));
  if(uid&&!(run.riskUids||[]).includes(uid))run.riskUids.push(uid);
  stageRunCheckpoint();
  saveWithCommit(()=>{
   if(run.mapVersion===5)refreshV5PausePanel();
   else{const layer=document.getElementById('exp-pause-layer');if(layer)layer.innerHTML=pausePanel()}
   updateHUD(true);
  });
  return;
 }
 const proposed={...(state.exploreEquip||{}),[kind]:uid||0};
 if(duplicateEquipmentUid(proposed)){
  t.value=String(state.exploreEquip?.[kind]||0);return;
 }
 state.exploreEquip=proposed;
 if(state.exploreExtraUids?.length)state.exploreExtraUids=choiceExtras().selected;
 saveWithCommit(()=>render());
});
document.addEventListener('keydown',e=>{
 if(!storageReady||actionPersisting||!run||run.status!=='playing'||active!=='explore'||/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;
 if(run.paused){
  if(e.key==='Escape'||e.key==='p'){
   // Match visible back/close buttons. A blind unpause leaves lootOpenId
   // pointing at an invisible dialog and breaks the next pause.
   if(run.lootOpenId)closeContainer();
   else if(facilityPreviewOpen)window.explorationAction({dataset:{explore:'preview-close'}});
   else if(run.showMap)window.explorationAction({dataset:{explore:'map-back'}});
   else togglePause();
   e.preventDefault();
  }
  return;
 }
 if(e.key==='Escape'||e.key==='p'){
  if(e.key==='Escape'&&run.mapVersion===5){
   const bag=document.getElementById('exp-backpack');
   if(bag?.classList?.contains('exp-bag-open')){
    bag.classList.remove('exp-bag-open');
    // R6.56: Escape must immediately restore both the transient status
    // and the accessible Bag expanded state, not wait for the next frame.
    updateHUD(true);
    document.getElementById('exp-bag-button')?.focus?.({preventScroll:true});
    e.preventDefault();return;
   }
  }
  togglePause();e.preventDefault();return;
 }
 // A focused inventory is not a combat/movement target, including keys
 // held before it opened. Escape/p above still dismisses or pauses as before.
 if(run.mapVersion===5&&document.getElementById('exp-backpack')?.classList?.contains?.('exp-bag-open'))return;
 if(['w','a','s','d','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)){keys.add(e.key);e.preventDefault()}
 if(e.key===' '||e.key==='e'){interact();e.preventDefault()}
 if(e.key==='j'){requestManualAttack();e.preventDefault()}
 if(e.key==='q'){swapWeapon();e.preventDefault()}
});
document.addEventListener('keyup',e=>keys.delete(e.key));
// R5.69b: WebKit can fire blur/pagehide before visibilitychange.
function suspendRaidForBackground(){
 keys.clear();
 if(run?.mapVersion===5)clearActiveActionTouches();
 if(stickVisual.release)stickVisual.release();
 stickVisual.targetX=0;stickVisual.targetY=0;
 if(run){run.joy={x:0,y:0};run.steer={x:0,y:0}}
 if(run&&run.status==='playing'&&!run.paused)togglePause();
}
window.addEventListener('blur',suspendRaidForBackground);
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspendRaidForBackground()});
window.addEventListener('pagehide',()=>{
 suspendRaidForBackground();
 if(run&&run.status==='playing')saveRunCheckpoint(true);
});
// R6.45: A rotated/shortened Safari viewport can leave an already-open
// bag, pause panel, or zoomed map with scroll offsets beyond the NEW scroll
// bounds. Clamp only out-of-range positions, preserving valid user panning.
// This is presentation-only; never rerender a modal, resume a paused raid,
// mutate mapZoom, or create a persisted orientation/scroll field.
function settleV5OverlayAfterViewportChange(){
 if(!run||run.status!=='playing'||run.mapVersion!==5)return;
 const clampScroll=el=>{
  if(!el)return;
  const axes=[['scrollLeft','scrollWidth','clientWidth'],['scrollTop','scrollHeight','clientHeight']];
  for(const [position,extent,visible] of axes){
   const value=Number(el[position]),total=Number(el[extent]),size=Number(el[visible]);
   if(![value,total,size].every(Number.isFinite)||size<0||total<0)continue;
   const valid=Math.max(0,Math.min(value,Math.max(0,total-size)));
   if(valid!==value)el[position]=valid;
  }
 };
 const bag=document.getElementById('exp-backpack');
 if(bag?.classList?.contains?.('exp-bag-open'))clampScroll(bag);
 if(!run.paused)return;
 const layer=document.getElementById('exp-pause-layer');
 const panel=layer?.querySelector?.('.exp-pause-card, .exp-container-card, .exp-map-preview-card');
 clampScroll(panel);
 // R6.88: on short landscape phones the nested loot/plan/chest panes can
 // shrink independently of their outer dialog. Leaving an out-of-range
 // scrollTop makes the next item or the resume button appear unreachable.
 // Recheck on both immediate and delayed visualViewport resize passes.
 for(const selector of ['.exp-pause-loot','.exp-v5-preserve-list','.exp-container-items'])
  clampScroll(panel?.querySelector?.(selector));
 if(run.showMap)clampScroll(document.getElementById('exp-map-scroll'));
}
// R6.26/R6.45: portrait and landscape share the SAME raid/run/save.
// Rotation ends a held joystick and resizes the native game canvas. Safari's
// toolbar / safe-area reflow may arrive one animation frame later; remeasure
// the overlays both immediately and once the browser's CSS has settled.
function refreshAfterPhoneRotation(){
 if(stickVisual.release)stickVisual.release();
 // R6.55: iOS can drop touchend/touchcancel for a right-hand button when
 // orientation or the visual viewport changes. Retire its held finger ID
 // just as we release the joystick, so the next real AUTO/Attack/Interact
 // tap is not blocked. Keep the late-click suppression timestamp intact.
 // Only V5 uses this multi-touch action binding; V3/V4 are untouched.
 if(run?.mapVersion===5)clearActiveActionTouches();
 if(run&&run.status==='playing'){
  run.joy={x:0,y:0};run.steer={x:0,y:0};
  resizeField();
  settleV5OverlayAfterViewportChange();
  requestAnimationFrame(()=>{
   if(run&&run.status==='playing'){
    resizeField();
    settleV5OverlayAfterViewportChange();
   }
  });
 }
}
window.addEventListener('resize',refreshAfterPhoneRotation);
window.addEventListener('orientationchange',refreshAfterPhoneRotation);
if(window.visualViewport)window.visualViewport.addEventListener('resize',refreshAfterPhoneRotation);
})();
