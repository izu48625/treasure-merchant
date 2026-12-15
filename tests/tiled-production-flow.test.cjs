'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const Tiled=require('../maps/indoor/tiled-runtime.js');
const Mall=require('../exploration-layout.js');
const MallV3=require('../exploration-layout-v3.js');
const MallV4=require('../exploration-layout-v4.js');
const Combat=require('../combat-rules.js');
const Equipment=require('../equipment-pilot.js');
const MapItem=require('../exploration-map-item.js');
const ITEMS=[
 {id:'ITM-00001',name:'古代の剣',rarity:'EX',category:'武具',group:'歴史・武具',base:400000,image:'data:mock'},
 {id:'ITM-00002',name:'家電製品',rarity:'N',category:'電化',group:'現代・生活',base:200,image:'data:mock'},
 {id:'ITM-00003',name:'宝石の首飾り',rarity:'UR',category:'宝石',group:'宝石・宝飾',base:10000,image:'data:mock'},
 {id:'ITM-00004',name:'古代の銀細工',rarity:'SSR',category:'宝石',group:'宝石・宝飾',base:3000,image:'data:mock'},
 {id:'ITM-09000',name:'テスト用汎用物資',rarity:'C',category:'現代・生活',group:'現代・生活',base:100,image:'data:mock'},
 ...Equipment.items,MapItem.item
];
const itemMap=new Map(ITEMS.map(it=>[it.id,it]));
async function harness(randomOverride=null,clock=null){
 const map=JSON.parse(read('maps/indoor/indoor.tmj'));
 const basementMap=JSON.parse(read('maps/basement/basement.tmj'));
 const researchMap=JSON.parse(read('maps/research/research.tmj'));
 const researchDeepMap=JSON.parse(read('maps/research/deep.tmj'));
 const tiles=JSON.parse(read('maps/indoor/tiles/warehouse.tsj'));
 const kenney=JSON.parse(read('maps/indoor/tiles/kenney-interior.tsj'));
 const industrial=JSON.parse(read('maps/indoor/tiles/warehouse-industrial.tsj'));
 const source=read('exploration-layout-v5.js');
 const V5Window={TreasureTiledMap:Tiled};
 class Image{
  constructor(){this.complete=true;this.naturalWidth=192}
  set src(url){this.url=url;queueMicrotask(()=>this.onload?.())}
 }
 new Function('window','fetch','Image',source)(
  V5Window,async p=>({ok:true,json:async()=>p.startsWith('maps/indoor/indoor.tmj')?map:p.startsWith('maps/basement/basement.tmj')?basementMap:p.startsWith('maps/research/research.tmj')?researchMap:p.startsWith('maps/research/deep.tmj')?researchDeepMap:p.includes('kenney-interior.tsj')?kenney:p.includes('warehouse-industrial.tsj')?industrial:tiles}),Image);
 const layout=await V5Window.TreasureIndoorLayoutV5.load();
 const basementLayout=await V5Window.TreasureIndoorLayoutV5.loadBasement();
 const researchLayout=await V5Window.TreasureIndoorLayoutV5.loadResearch();
 const researchDeepLayout=await V5Window.TreasureIndoorLayoutV5.loadResearchDeep();
 const state={inv:[],exploreArea:'mall',exploreEquip:{},exploreRun:null,bonusTickets:0};
 const dom=new Map();
 const documentEvents=new Map(),windowEvents=new Map(),rafQueue=[];
 const document={body:{classList:{add(){},remove(){},toggle(){}},addEventListener:(name,handler)=>documentEvents.set('body:'+name,handler)},
  getElementById:id=>dom.get(id)||null,querySelector:selector=>dom.get(selector)||null,
  addEventListener:(name,handler)=>documentEvents.set(name,handler),hidden:false};
 const window={TreasureMallLayout:Mall,TreasureMallLayoutV3:MallV3,TreasureFacilityLayoutV4:MallV4,
  TreasureIndoorLayoutV5:{load:()=>Promise.resolve(layout),loadBasement:()=>Promise.resolve(basementLayout),loadResearch:()=>Promise.resolve(researchLayout),loadResearchDeep:()=>Promise.resolve(researchDeepLayout)},TreasureReturnRoutes:require('../map-return-routes.js'),TreasureCombatRules:Combat,
  TreasureEquipmentPilot:Equipment,TreasureMapItem:MapItem,TreasureCampaign:require('../campaign.js'),
  TreasureChoiceCore:require('../choice-exploration-core.js'),TreasureChoiceSession:require('../choice-exploration-session.js'),
  crypto:{randomUUID:()=>String(Math.random()).slice(2)},confirm:()=>true,
  addEventListener:(name,handler)=>windowEvents.set(name,handler),
  visualViewport:{addEventListener:(name,handler)=>windowEvents.set('visualViewport:'+name,handler)}};
 new Function('window',read('choice-exploration-ui.js'))(window);
 let sourceGame=read('exploration.js');
 const end=sourceGame.lastIndexOf('})();');
 assert.ok(end>0);
 sourceGame=sourceGame.slice(0,end)+
  'window.__v5test={v5CollectionProgress,v5CollectionGoalHTML,v5CollectionCandidateHTML,containerPanel,startRun,runRef:()=>run,v5ExitDirection,v5BasementReturnChoices,v5BasementCurrentRoute,v5ExtractionDecision,v5ExtractionDecisionHTML,setB1RouteView:mode=>{v5B1RouteView=mode},v5ObjectiveText,v5IntroCoachHint,v5BagLossPreview,v5BagLossNote,v5GearPanelHTML,v5RestrictedCachePressure,v5RoomSupplyLedger,v5RoomLedgerHTML,v5ApproachPlans,v5ApproachChoicesHTML,nearBasementKey,nearBasementDoor,enterBasement,useBasementInteraction,takeAllContainerItems,startV5Search,updateV5Search,v5SearchProbe,facilityVisionContour,resetRun:()=>{run=null},snapshotRun,restoreRunIfNeeded,validCheckpoint,openContainer,takeContainerItem,closeContainer,bank,lose,exitPoint,restoreEnemy,enemyDefinition,enemyPatrol,updateEnemy,enemyHitPlayer,performAttack,facilityCanSeePlayer,facilityVisionClear,stealthSituation,v5InHidingAlcove,v5CompactHudBrief,updateHUD,contents,facilityNoticeReady,facilityNoticeThreshold,facilityPursuitSpeed,enemyMoveTowards,tick,advanceRaidFrame,V5_SUPPLY_WEIGHTS,v5SsrPlusPercent,v5CacheGrade,v5CacheReveal,containerReward,facilityPreviewPanel,setPreviewVariant:v=>facilityPreviewVariant=v,mapPanel,v5FacilityPlanSvg,hasDetailedMap,lootBaseValue,lootBaseTotal,lootSummary,lootOrder,lootRowsV5,lootSortControls,lootAutoProtectButton,weightLabel,carrySpeedFactor,v5CargoRisk,v5ReturnRisk,v5JettisonAdvice,v5JettisonAdviceHTML,v5CargoPreservationPlan,v5CargoPreservationPlanHTML,v5JettisonReturnDistance,v5PickupReturnImpact,v5ExtractionStakes,pausePanel,v5SessionDiagnosticReport,lastExploreReportHTML,weightTenths,solid,useVaultInteraction,sealVaultOnEntry,nearVaultKeycard,nearVaultGate,nearVaultHatch,reconcileIndoorCheckpoint,activateFacilityGuardPosts,v5AlarmVisual,bindStick,bindMultiTouchActions,syncV5Chrome,resizeField,viewSize:()=>({...VIEW}),remaining,togglePause,sampleFrame,perf,lastFrameRef:()=>lastFrame,setLastFrame:value=>{lastFrame=value},settleV5OverlayAfterViewportChange,refreshAfterPhoneRotation};'+sourceGame.slice(end);
 let nextUid=1000,received=[],renders=0,recoveryRequests=[];
 function receive(it,q){received.push({id:it.id,q});state.inv.push({id:it.id,q,uid:nextUid++,locked:false})}
 const deps=[
  window,document,state,ITEMS,itemMap,id=>itemMap.get(id),()=>1,
  ['N','C','R','SR','SSR','UR','EX'],['普通','良','優','特'],true,false,
  ()=>{},fn=>fn(),()=>{renders++},Image,
  s=>String(s).replace(/[&<>"]/g,''),()=>{},receive,()=>{}
 ];
 new Function('window','document','state','ITEMS','ITEM_BY_ID','item','quality','RARITY',
  'QNAME','storageReady','actionPersisting','save','saveWithCommit','render','Image',
  'esc','cancelAnimationFrame','receive','markDelete','Math','active','Date','requestAnimationFrame','replaceGameState',sourceGame)(...deps,
  Object.assign(Object.create(Math),randomOverride?{random:randomOverride}:{}),'explore',clock||Date,
  callback=>{rafQueue.push(callback);return rafQueue.length},async(candidate,reason)=>{recoveryRequests.push({candidate:JSON.parse(JSON.stringify(candidate)),reason});return true});
 await Promise.resolve();
 return {t:window.__v5test,layout,basementLayout,researchLayout,researchDeepLayout,state,received,dom,document,documentEvents,windowEvents,
  gameWindow:window,rafQueue,recoveryRequests,itemRarity:id=>itemMap.get(id)?.rarity,renderCount:()=>renders};
}
// R5.79: report diagnostics only from local observation, with no save-shape change.
test('R5.79 copyable V5 diagnostics preserve raid/settlement and label partial recording',async()=>{
 const {t,state,dom,gameWindow}=await harness(()=>.1);
 t.startRun();const r=t.runRef();
 const originalSnapshot=t.snapshotRun();
 assert.equal(originalSnapshot.mapVersion,5);
 assert.equal(Object.hasOwn(originalSnapshot,'diagnostics'),false);
 r.enemies=[];r.player.invuln=999;
 t.tick(.04);
 assert.ok(t.perf.sampledSeconds>0);
 assert.equal(t.perf.hits,0);
 const beforeSeconds=t.perf.sampledSeconds;
 const savedFields=t.snapshotRun();
 t.togglePause();assert.equal(r.paused,true);
 const report=t.v5SessionDiagnosticReport();
 assert.match(report,/R6.82/);
 assert.match(report,/40ms以上/);
 assert.match(report,/ページ再読み込みでリセット/);
 assert.match(report,/物資開封/);
 assert.match(t.pausePanel(),/data-explore="copy-diagnostics"/);
 let focused=false,selected=false;
 dom.set('exp-diagnostics-text',{value:report,focus(){focused=true},select(){selected=true}});
 const button={dataset:{explore:'copy-diagnostics'},textContent:''};
 gameWindow.explorationAction(button);
 assert.equal(focused,true);assert.equal(selected,true);
 assert.equal(button.textContent,'テキストを選択しました','clipboard-unavailable fallback selects text');
 assert.equal(t.perf.sampledSeconds,beforeSeconds,'diagnostic copy never advances time');
 for(const key of ['containers','loot','safeIds','riskUids','tickets','kills','stats'])
  assert.deepEqual(t.snapshotRun()[key],savedFields[key],'diagnostic copy must not mutate '+key);
 t.togglePause();
 t.lose('テスト');
 assert.equal(state.exploreLastResult.status,'lost');
 assert.match(t.lastExploreReportHTML(),/実機テスト記録を表示・コピー/,'end screen retains local snapshot');
 assert.equal(state.exploreRun,null,'existing claim settlement remains atomic');
});
// R5.77: a scripted, active-time scenario audit. Teleporting between
// objectives deliberately isolates time, spawn policy and transaction safety;
// it is NOT a measured player route, win rate or real five-minute rendering.
test('R5.77 scripted full 300-second V5 raid preserves loot and fixed-guard caps in A/B',async()=>{
 for(const [random,variant] of [[.1,'strict'],[.9,'cover']]){
  let now=1_000_000;
  const {t,layout,state,received}=await harness(()=>random,{now:()=>now});
  t.startRun();const r=t.runRef();
  assert.equal(r.escapeVariant,variant);
  const sealed=JSON.stringify(r.containers.map(c=>c.contents));
  const cache=r.containers.find(c=>c.contents.length);
  r.enemies=[];r.player.x=cache.x;r.player.y=cache.y;
  t.openContainer();assert.equal(r.paused,true);
  t.takeContainerItem({dataset:{container:cache.id,i:'0'}});
  t.closeContainer();
  assert.equal(r.loot.length,1,'loot must be picked up from actual sealed contents');
  const secured={...r.loot[0]};r.safeIds=[secured.tid];
  r.player.x=layout.start.x;r.player.y=layout.start.y;
  let maxNormal=0,maxAlarm=0;
  for(let second=1;second<300;second++){
   now+=1000;r.player.invuln=1000; // Isolate countdown and sentry pressure from combat.
   if(second===150){
    r.player.x=layout.vaultKeycard.x;r.player.y=layout.vaultKeycard.y;
    assert.equal(t.useVaultInteraction(),true);assert.equal(r.hasKeycard,true);
    r.player.x=layout.vaultGate.x;r.player.y=layout.vaultGate.y;
    assert.equal(t.useVaultInteraction(),true);assert.equal(r.vaultUnlocked,true);
    r.player.x=layout.vaultGate.x+layout.vaultGate.tileSize/2+16;
    r.player.y=layout.vaultGate.y;t.sealVaultOnEntry();
    assert.equal(r.vaultSealed,true);
   }
   if(second===205){
    r.player.x=layout.vaultHatch.x;r.player.y=layout.vaultHatch.y;
    assert.equal(t.useVaultInteraction(),true);
    assert.equal(r.vaultHatchUsed,true);assert.equal(r.vaultAlarm,true);
   }
   if(second===290){r.player.x=layout.fixedExit.x;r.player.y=layout.fixedExit.y}
   t.tick(.045); // 1 synthetic second / 45ms physics: not a measured human run.
   assert.equal(r.status,'playing','time remains before 300 active seconds');
   assert.ok(r.enemies.length<=(r.vaultAlarm?7:5),'no uncontrolled surprise V5 horde');
   if(r.vaultAlarm)maxAlarm=Math.max(maxAlarm,r.enemies.length);
   else maxNormal=Math.max(maxNormal,r.enemies.length);
   if(second%60===0){
    assert.ok(t.validCheckpoint(t.snapshotRun()),'valid 60s checkpoint at '+second);
    assert.equal(JSON.stringify(r.containers.map(c=>c.contents)),
     JSON.stringify(JSON.parse(sealed).map((v,i)=>i===r.containers.indexOf(cache)?v.slice(1):v)),
     'sealed loot stays unchanged except for the one deliberately claimed item');
   }
  }
  assert.ok(maxNormal>=1,'at least one authored guard enters the active area');
  assert.ok(maxNormal<=5&&maxAlarm<=7);
  assert.ok(maxAlarm>=2,'the alarm segment actually includes sentries');
  console.log('R5.77 '+variant+' staged 300s: normal active peak='+maxNormal+', alarm active peak='+maxAlarm);
  assert.equal(t.remaining(),1);
  t.bank();
  assert.equal(r.status,'escaped','bank at 299 seconds succeeds');
  assert.equal(state.exploreLastResult.status,'escaped');
  assert.equal(received.length,1);assert.equal(received[0].id,secured.id);
  assert.deepEqual(state.exploreLastResult.saved,[{id:secured.id,q:secured.q}]);
  t.bank();assert.equal(received.length,1,'claim is idempotent');
 }
});

test('R5.77 time-out at exactly five minutes retains only actually protected loot',async()=>{
 let now=1_000_000;
 const {t,state,received}=await harness(null,{now:()=>now});t.startRun();
 const r=t.runRef();r.player.invuln=1000;
 // Use the real container/open/pickup flow, not invented inventory entries.
 const caches=r.containers.filter(c=>c.contents.length).slice(0,2);
 assert.equal(caches.length,2,'two authored sealed caches are present');
 r.enemies=[];
 for(const cache of caches){
  r.player.x=cache.x;r.player.y=cache.y;
  t.openContainer();assert.equal(r.paused,true);
  t.takeContainerItem({dataset:{container:cache.id,i:'0'}});t.closeContainer();
 }
 assert.equal(r.loot.length,2);
 const rewards=r.loot.map(row=>({...row}));
 r.safeIds=[r.loot[0].tid];
 for(let second=1;second<=300;second++){
  now+=1000;r.player.invuln=1000;t.tick(.045);
  if(second<300)assert.equal(r.status,'playing');
 }
 assert.equal(r.status,'lost');
 assert.equal(state.exploreLastResult.status,'lost');
 assert.deepEqual(state.exploreLastResult.saved,[{id:rewards[0].id,q:rewards[0].q}]);
 assert.equal(received.length,1,'unprotected second item is not duplicated or returned');
 assert.equal(state.exploreRun,null);
 const count=received.length;t.tick(.045);assert.equal(received.length,count);
});

test('R5.77 actual V5 melee applies one-hit unarmored / two-hit low-armor loss',async()=>{
 for(const [defense,expectedHits] of [[0,1],[8,2]]){
  const {t,layout,state,received}=await harness();t.startRun();
  const r=t.runRef();r.enemies=[];r.stats.defense=defense;
  const caches=r.containers.filter(c=>c.contents.length).slice(0,2);
  for(const c of caches){
   r.player.x=c.x;r.player.y=c.y;
   t.openContainer();assert.equal(r.paused,true);
   t.takeContainerItem({dataset:{container:c.id,i:'0'}});t.closeContainer();
  }
  assert.equal(r.loot.length,2);
  const protectedReward={...r.loot[0]};r.safeIds=[protectedReward.tid];
  r.player.x=layout.start.x;r.player.y=layout.start.y;
  r.player.hp=100;r.player.invuln=0;
  const guard=t.restoreEnemy({x:r.player.x+24,y:r.player.y,
   homeX:r.player.x+24,homeY:r.player.y,
   kind:'normal',hp:92,mode:'windup',aimX:-1,aimY:0,facingX:-1,facingY:0,attackAt:0});
  const def=t.enemyDefinition('normal');
  assert.equal(t.facilityVisionClear(guard,r.player),true,'test strike has real unobstructed LOS');
  assert.equal(t.solid(guard.x,guard.y,def.radius),false,'guard stands on a walkable tile');
  for(let n=1;n<=expectedHits;n++){
   assert.equal(t.enemyHitPlayer(guard,def,r.player),true,'the real melee strike connects');
   if(n<expectedHits){
    assert.equal(r.status,'playing','basic armor must survive the first direct hit');
    r.player.invuln=0; // Advance past the ordinary post-hit invulnerability.
   }
  }
  assert.equal(r.status,'lost','lethal impact must end the raid');
  assert.deepEqual(state.exploreLastResult.saved,[{id:protectedReward.id,q:protectedReward.q}]);
  assert.equal(received.length,1,'only the protected item remains after death');
  const paid=received.length;t.enemyHitPlayer(guard,def,r.player);
  assert.equal(received.length,paid,'already-settled run cannot pay twice');
 }
});

test('R5.77 physical joystick navigation from alarm hatch reaches real exit in A/B',async()=>{
 for(const [random,variant] of [[.1,'strict'],[.9,'cover']]){
  let now=1_000_000;
  const {t,layout,state}=await harness(()=>random,{now:()=>now});t.startRun();
  const r=t.runRef();
  assert.equal(r.escapeVariant,variant);
  r.hasKeycard=true;r.vaultUnlocked=true;r.vaultEntered=true;
  r.vaultSealed=true;r.vaultHatchUsed=true;r.vaultAlarm=true;
  r.enemies=[];r.pendingGuardPosts=[];r.spawnAt=999;
  r.player.x=layout.vaultHatch.landing.x;r.player.y=layout.vaultHatch.landing.y;
  r.player.invuln=1000; // Test actual movement/collisions, not guard difficulty.
  let closest=Infinity,frames=0;
  for(;frames<2500;frames++){
   const next=layout.nextWaypoint(r.player,layout.fixedExit,true,variant);
   const dx=next.x-r.player.x,dy=next.y-r.player.y,dist=Math.hypot(dx,dy);
   r.joy={x:dist>1?dx/dist:0,y:dist>1?dy/dist:0};
   now+=40;t.advanceRaidFrame(40);
   assert.equal(t.solid(r.player.x,r.player.y,12),false,
    'real V5 player cannot cross blockers');
   closest=Math.min(closest,Math.hypot(r.player.x-layout.fixedExit.x,r.player.y-layout.fixedExit.y));
   if(closest<50)break;
  }
  assert.ok(closest<50,variant+' route should be navigable by actual joystick physics');
  assert.ok(frames*0.04<100,'isolated return route should fit within 100 active seconds');
  console.log('R5.77 '+variant+' isolated joystick return: '+((frames+1)*0.04).toFixed(2)+' simulated seconds');
  assert.ok(t.validCheckpoint(t.snapshotRun()),'return position and alarm state remain resumable');
  t.bank();assert.equal(r.status,'escaped');
  assert.equal(state.exploreLastResult.status,'escaped');
 }
});

test('R5.76 100ms foreground frames preserve player movement rather than losing 55% of it',async()=>{
 async function moveFor(frameMs,count){
  let now=1_000_000;
  const {t}=await harness(null,{now:()=>now});
  t.startRun();const r=t.runRef();
  r.enemies=[];r.pendingGuardPosts=[];r.spawnAt=999;
  r.joy={x:1,y:0};r.steer={x:1,y:0};
  const startX=r.player.x,speed=r.stats.speed*1.08;
  for(let i=0;i<count;i++){now+=frameMs;t.advanceRaidFrame(frameMs)}
  return {distance:r.player.x-startX,speed,checkpoint:t.snapshotRun(),t};
 }
 const fast=await moveFor(20,5),slow=await moveFor(100,1);
 assert.ok(fast.distance>fast.speed*.08,'control moves on the authored indoor floor');
 assert.ok(slow.distance>slow.speed*.08,'low-FPS foreground time is no longer clipped to 45ms');
 assert.ok(Math.abs(fast.distance-slow.distance)<.4,
  '100ms frame must match five 20ms frames in open space');
 assert.ok(slow.t.validCheckpoint(slow.checkpoint),'substeps preserve standard checkpoint');
});
test('R5.76 pauses and delayed frames cannot cause a multi-second physics teleport',async()=>{
 let now=1_000_000;
 const {t}=await harness(null,{now:()=>now});t.startRun();
 const r=t.runRef();r.enemies=[];r.pendingGuardPosts=[];r.spawnAt=999;
 r.joy={x:1,y:0};r.steer={x:1,y:0};
 const original={x:r.player.x,y:r.player.y};
 now+=5000;
 assert.equal(t.advanceRaidFrame(5000),.12,'foreground recovery caps at 120ms in three steps');
 assert.ok(Math.hypot(r.player.x-original.x,r.player.y-original.y)<=r.stats.speed*1.08*.12+.001,
  'long callback gap cannot propel the character several seconds through the facility');
 t.togglePause();
 const paused={x:r.player.x,y:r.player.y},remaining=t.remaining();
 now+=60_000;t.advanceRaidFrame(60_000);
 assert.deepEqual({x:r.player.x,y:r.player.y},paused,'paused gameplay remains immobile');
 assert.ok(Math.abs(t.remaining()-remaining)<.05,'background time does not spend raid clock');
 t.togglePause();assert.ok(t.validCheckpoint(t.snapshotRun()));
});
test('R5.70 existing clock warns about the last 90 and 45 seconds without blinking',async()=>{
 let now=1_000_000;
 const {t,dom}=await harness(null,{now:()=>now});
 const clock={dataset:{},textContent:''};dom.set('exp-clock',clock);
 t.startRun();const r=t.runRef(),start=now;
 t.updateHUD(true);assert.equal(clock.dataset.urgency,'normal');
 now=start+210_000;t.updateHUD(true);
 assert.equal(clock.dataset.urgency,'soon');assert.equal(clock.textContent,'01:30');
 now=start+255_000;t.updateHUD(true);
 assert.equal(clock.dataset.urgency,'critical');assert.equal(clock.textContent,'00:45');
 r.mapVersion=3;t.updateHUD(true);
 assert.equal(clock.dataset.urgency,'normal','legacy endless mode must not turn urgent');
 assert.equal(clock.textContent,'無制限');
 const css=read('exploration.css');
 assert.ok(css.includes('#exp-clock[data-urgency="soon"]'));
 assert.ok(css.includes('#exp-clock[data-urgency="critical"]'));
 assert.ok(read('index.html').includes('exploration.js?v=R6.28'));
});
test('R5.70 synthetic 5-minute raid protects sealed loot and cannot claim twice',async()=>{
 let now=1_000_000;
 const {t,state}=await harness(null,{now:()=>now});
 t.startRun();let run=t.runRef();
 const originalId=run.id;
 // Only the exercise clock is accelerated; this is not an FPS or difficulty measurement.
 const sealed=JSON.stringify(run.containers.map(c=>c.contents));
 state.inv.push({uid:81,id:'ITM-00001',q:1,locked:false});
 run.riskUids=[81];
 run.loot=[{id:'ITM-00003',q:2,tid:11},{id:'ITM-00002',q:1,tid:12}];
 run.safeIds=[11];run.lootSerial=13;
 for(let activeSecond=1;activeSecond<300;activeSecond++){
  now+=1000;
  run.player.invuln=1000; // Isolate timer/spawn/settlement from combat balance.
  t.tick(.045);
  assert.equal(run.status,'playing','must remain active before 300 game seconds');
  assert.ok(run.enemies.length<=20,'live actor list stays bounded');
  assert.ok(run.damageTexts.length<=18,'damage HUD remains bounded');
  if(activeSecond%60===0)assert.ok(t.validCheckpoint(t.snapshotRun()),
   'checkpoint is valid after '+activeSecond+' active seconds');
  if(activeSecond===160){
   t.togglePause();
   const frozen=t.remaining(),checkpoint=t.snapshotRun();
   assert.ok(t.validCheckpoint(checkpoint));
   now+=600_000; // Ten minutes on another app must not use raid time.
   assert.ok(Math.abs(t.remaining()-frozen)<.05);
   state.exploreRun=checkpoint;t.resetRun();t.restoreRunIfNeeded();
   run=t.runRef();
   assert.equal(run.id,originalId);assert.equal(run.paused,true);
   assert.equal(JSON.stringify(run.containers.map(c=>c.contents)),sealed,
    'sealed loot must not re-roll on reload');
   assert.deepEqual(run.safeIds,[11]);
   t.togglePause();
   assert.ok(Math.abs(t.remaining()-frozen)<.05);
  }
 }
 now+=1000;run.player.invuln=1000;t.tick(.045);
 assert.equal(run.status,'lost','five-minute cutoff must settle only once');
 assert.equal(state.exploreLastResult.status,'lost');
 assert.deepEqual(state.exploreLastResult.saved,[{id:'ITM-00003',q:2}],
  'only safe-pouch loot comes back on timeout');
 assert.equal(state.exploreLastResult.lost.length,1);
 assert.equal(state.inv.some(v=>v.uid===81),false,'risky gear was removed');
 const count=state.inv.length,settlement=JSON.stringify(state.exploreLastResult);
 t.tick(.045);
 assert.equal(state.inv.length,count,'timeout must not duplicate protected loot');
 assert.equal(JSON.stringify(state.exploreLastResult),settlement,'claim must be idempotent');
});
test('R5.72 high-rarity extraction stakes expose only unprotected real rewards',async()=>{
 const {t,state}=await harness();t.startRun();const r=t.runRef();
 r.loot=[{id:'ITM-00001',q:0,tid:11},{id:'ITM-00003',q:1,tid:12},
  {id:'ITM-00002',q:0,tid:13}];
 r.lootSerial=14;r.safeIds=[12];
 const before=JSON.stringify({containers:r.containers,loot:r.loot,safeIds:r.safeIds,lootSerial:r.lootSerial}),a=t.v5ExtractionStakes();
 assert.equal(a.unsecuredCount,1,'only unprotected EX rarity is exposed');
 assert.equal(a.protectedRare,1);
 assert.equal(a.exposedValue,t.lootBaseValue(r.loot[0]));
 assert.equal(a.pouchFree,1);
 assert.equal(a.progress,null,'return progress is not shown before using the hatch');
 assert.equal(JSON.stringify({containers:r.containers,loot:r.loot,safeIds:r.safeIds,lootSerial:r.lootSerial}),before,'read-only HUD may not edit sealed loot or protection');
 r.safeIds=[11,12];
 const b=t.v5ExtractionStakes();
 assert.equal(b.unsecuredCount,0);assert.equal(b.exposedValue,0);assert.equal(b.pouchFree,0);
 assert.ok(t.validCheckpoint(t.snapshotRun()));
 state.exploreRun=t.snapshotRun();t.resetRun();t.restoreRunIfNeeded();
 assert.equal(t.v5ExtractionStakes().unsecuredCount,0,'protected rarity survives reload');
});
test('R5.72 escape progress uses the Tiled-authored route in either A/B lockdown',async()=>{
 for(const [random,variant] of [[.1,'strict'],[.9,'cover']]){
  const {t,layout,dom}=await harness(()=>random);t.startRun();
  const r=t.runRef(),route=layout.escapeRoute;
  assert.equal(r.escapeVariant,variant);
  r.hasKeycard=true;r.vaultUnlocked=true;r.vaultEntered=true;r.vaultSealed=true;
  r.vaultHatchUsed=true;r.vaultAlarm=true;
  r.player.x=route[0].x;r.player.y=route[0].y;
  assert.equal(t.v5ExtractionStakes().progress,0);
  const objective={textContent:''},stage={dataset:{}};dom.set('exp-vault-objective',objective);
  dom.set('exp-vault-stage',stage);
  t.updateHUD(true);assert.match(objective.textContent,/帰還路約0%/);
  assert.equal(stage.dataset.alarm,'true');
  r.player.x=route[route.length-1].x;r.player.y=route[route.length-1].y;
  assert.equal(t.v5ExtractionStakes().progress,100);
  t.updateHUD(true);assert.match(objective.textContent,/帰還路約100%/);
  assert.ok(t.validCheckpoint(t.snapshotRun()),'no new field is required for progress');
 }
});
test('R5.72 HUD exposes the rare loss risk without changing combat or map overlay',async()=>{
 const {t,dom}=await harness();t.startRun();const r=t.runRef();
 const banner={textContent:'',dataset:{}};const bag={textContent:''};
 dom.set('exp-extraction-stakes',banner);dom.set('exp-bag-rare-risk',bag);
 r.loot=[{id:'ITM-00001',q:0,tid:31}];r.lootSerial=32;r.safeIds=[];
 t.updateHUD(true);
 assert.match(banner.textContent,/未保護SSR以上 1点/);
 assert.match(bag.textContent,/ポーチ空き 2/);
 assert.equal(banner.dataset.risk,'exposed');
 r.safeIds=[31];t.updateHUD(true);
 assert.equal(banner.dataset.risk,'none');
 assert.match(banner.textContent,/出口の直線方向/);
 assert.equal(banner.dataset.direction,'true');
 assert.ok(t.validCheckpoint(t.snapshotRun()));
});
test('R5.69 iPhone second-finger touch activates both AUTO and attack, never double-clicks',async()=>{
 const {t,dom,gameWindow}=await harness();t.startRun();
 const run=t.runRef();const listeners=new Map();
 const actionHost={dataset:{},addEventListener:(type,fn)=>listeners.set(type,fn),
  contains:button=>!!button&&['auto','attack','bag'].includes(button.dataset.explore)};
 dom.set('.exp-playing .exp-control-actions',actionHost);
 const mkButton=type=>({dataset:{explore:type},disabled:false,closest:selector=>
   selector==='button[data-explore]'?mkCache[type]:null});
 const mkCache=Object.fromEntries(['auto','attack','bag'].map(type=>[type,null]));
 for(const type of Object.keys(mkCache))mkCache[type]=mkButton(type);
 t.bindMultiTouchActions();t.bindMultiTouchActions();
 assert.equal(listeners.size,4,'touchstart/end/cancel and click listeners registered once for action buttons');
 const sendTouch=type=>{
  let prevented=false;
  listeners.get('touchstart')({target:mkCache[type],cancelable:true,preventDefault(){prevented=true}});
  assert.ok(prevented,'second finger suppresses WebKit gesture while steering');
 };
 const duplicate=type=>{
  let prevented=false,stopped=false;
  listeners.get('click')({target:mkCache[type],detail:1,preventDefault(){prevented=true},
   stopPropagation(){stopped=true}});
  assert.ok(prevented&&stopped,'synthetic touch click is suppressed without a second action');
 };
 run.joy={x:.8,y:0};assert.equal(run.autoAttack,false);
 sendTouch('auto');assert.equal(run.autoAttack,true);
 assert.equal(run.joy.x,.8,'AUTO second finger leaves joystick state intact');
 duplicate('auto');assert.equal(run.autoAttack,true);
 run.attackAt=0;sendTouch('attack');
 assert.ok(run.attackAt>0,'touch Attack executes while virtual joystick is held');
 assert.equal(run.joy.x,.8);duplicate('attack');
 let keyboardPrevented=false;
 listeners.get('click')({target:mkCache.auto,detail:0,preventDefault(){keyboardPrevented=true},
  stopPropagation(){}});
 assert.equal(keyboardPrevented,false,'keyboard click remains delegated normally');
 // Opening the bag deliberately releases steering so the player can inspect loot.
 const bag={classList:{toggle(v){this.open=v}}};
 dom.set('exp-backpack',bag);sendTouch('bag');assert.equal(bag.classList.open,'exp-bag-open');
 duplicate('bag');
});
test('R5.69 final mobile CSS restores 44px auxiliary and loot tap targets',()=>{
 const css=read('exploration.css'),end=css.slice(css.lastIndexOf('/* R5.69 mobile audit:'));
 assert.match(end,/\.exp-action-bottom button\s*\{[^}]*height:44px!important;min-height:44px!important/);
 assert.match(end,/\.exp-loot-valued \.exp-safe-toggle,/);
 assert.match(end,/\.exp-loot-valued \[data-explore="drop"\],/);
 assert.match(end,/\.exp-loot-sort button,/);
 assert.match(end,/\.exp-auto-protect,/);
 const html=read('index.html');
 assert.match(html,/exploration\.css\?v=R6\.28/);
 assert.match(html,/exploration\.js\?v=R6\.28/);
 assert.match(html,/exploration-layout-v5\.js\?v=R6\.18/);
});
test('R5.69b blur and pagehide freeze raid once and save the exact remaining time',async()=>{
 const {t,state,windowEvents,documentEvents,document}=await harness();
 t.startRun();const r=t.runRef();
 r.start=Date.now()-60000;r.joy={x:.8,y:.2};r.steer={x:.8,y:.2};
 t.setLastFrame(99999);
 windowEvents.get('blur')();
 assert.equal(r.paused,true);
 assert.equal(r.joy.x,0);assert.equal(r.steer.x,0);
 const frozen=t.remaining(),id=r.id;
 assert.ok(frozen>235&&frozen<245);
 assert.equal(state.exploreRun.id,id);
 assert.ok(Math.abs(state.exploreRun.remaining-frozen)<.3);
 windowEvents.get('pagehide')();
 assert.equal(r.paused,true,'pagehide must not resume an already paused raid');
 assert.ok(Math.abs(t.remaining()-frozen)<.05);
 assert.ok(t.validCheckpoint(state.exploreRun));
 t.togglePause();
 assert.equal(r.paused,false);
 assert.equal(t.lastFrameRef(),0,'no synthetic huge frame gap after resuming');
 assert.ok(Math.abs(t.remaining()-frozen)<.1);
 document.hidden=true;documentEvents.get('visibilitychange')();
 assert.equal(r.paused,true);
});
test('R5.69b alarm-only performance diagnostics ignore background-sized frames',async()=>{
 const {t}=await harness();t.startRun();const r=t.runRef();
 t.sampleFrame(1000,16.7);
 t.sampleFrame(1040,45);
 assert.equal(t.perf.slow,1);
 assert.equal(t.perf.alarmFrames,0);
 r.vaultAlarm=true;
 t.sampleFrame(1080,45);
 t.sampleFrame(1110,16.7);
 t.sampleFrame(5000,4000);
 assert.equal(t.perf.alarmFrames,2);
 assert.equal(t.perf.alarmSlow,1);
 r.paused=true;r.pausedAt=Date.now();
 assert.match(t.pausePanel(),/警報中40ms以上：1\/2フレーム/);
});
test('R5.78 near-cache button reveals supply grade and odds, never sealed item identity',async()=>{
 const {t,layout,dom}=await harness(()=>.99);t.startRun();
 const r=t.runRef();r.enemies=[];
 const interact={dataset:{},textContent:'',attributes:{},setAttribute(name,v){this.attributes[name]=v}};
 dom.set('exp-interact',interact);
 const ultra=r.containers.find(c=>layout.supplyTierForContainer(c)==='ultra'&&c.contents.length);
 assert.ok(ultra,'authored ultra cache must be present');
 r.player.x=ultra.x;r.player.y=ultra.y;
 const before=JSON.stringify(ultra.contents);
 t.updateHUD(true);
 assert.equal(interact.dataset.context,'container');
 assert.equal(interact.textContent,'調べる 赤金');
 assert.ok(interact.attributes['aria-label'].includes('55.5%'));
 assert.doesNotMatch(interact.attributes['aria-label'],/古代の剣|宝石の首飾り/,'pre-open label hides sealed item');
 assert.equal(JSON.stringify(ultra.contents),before,'scouting is read-only');
 const ordinary=r.containers.find(c=>layout.supplyTierForContainer(c)==='standard'&&c.contents.length);
 assert.ok(ordinary);r.player.x=ordinary.x;r.player.y=ordinary.y;
 t.updateHUD(true);assert.equal(interact.textContent,'調べる 一般');
 assert.ok(interact.attributes['aria-label'].includes('1.3%'));
 assert.equal(t.v5SsrPlusPercent('high'),28);
 assert.equal(t.v5SsrPlusPercent('mid'),5.2);
});
test('R5.78 opening sealed cache reveals only remaining grade, real value and weight',async()=>{
 const {t,layout}=await harness(()=>.99);t.startRun();
 const r=t.runRef();r.enemies=[];
 const c=r.containers.find(c=>layout.supplyTierForContainer(c)==='ultra'&&c.contents.length);
 assert.ok(c);r.player.x=c.x;r.player.y=c.y;
 const sealed=JSON.stringify(c.contents);
 const expected=t.v5CacheReveal(c);
 const preview=t.facilityPreviewPanel();
 assert.doesNotMatch(preview,/高レア発見！/,'pre-raid map should not reveal jackpot');
 t.openContainer();assert.equal(r.paused,true);
 const html=t.pausePanel();
 assert.match(html,/class="exp-cache-reveal"/);
 assert.match(html,/data-reveal="rare"/);
 assert.match(html,/高レア発見！/);
 assert.match(html,new RegExp('SSR以上 '+expected.rareCount+'点'));
 assert.ok(expected.rareCount>0&&expected.value>0);
 assert.ok(html.includes(expected.value.toLocaleString('ja-JP')),'real sealed sum appears after opening');
 assert.ok(html.includes((expected.weight/10).toFixed(1)+'kg'));
 assert.equal(JSON.stringify(c.contents),sealed,'reveal cannot alter sealed contents');
 const snapshot=t.snapshotRun();assert.ok(t.validCheckpoint(snapshot));
 t.takeContainerItem({dataset:{container:c.id,i:'0'}});
 const remaining=t.v5CacheReveal(c);assert.equal(remaining.count,expected.count-1);
 assert.equal(remaining.value,expected.value-t.lootBaseValue(snapshot.containers.find(v=>v.id===c.id).contents[0]));
 assert.ok(t.validCheckpoint(t.snapshotRun()),'ordinary pickup still checkpoint-safe');
});
test('V5 full raid uses production containers and resumes exact sealed loot',async()=>{
 const {t,layout,state}=await harness();
 t.startRun();const run=t.runRef();
 assert.equal(run.mapVersion,5);
 assert.equal(run.duration,300);
 assert.equal(run.exitId,layout.fixedExit.id);
 assert.equal(run.containers.length,11);
 assert.equal(run.pendingGuardPosts.length<=9,true);
 assert.ok(t.validCheckpoint(t.snapshotRun()),'new V5 checkpoint should validate');
 const cache=run.containers.find(c=>c.contents.length);
 run.enemies=[];run.player.x=cache.x;run.player.y=cache.y;
 const first=JSON.stringify(cache.contents[0]);
 t.openContainer();assert.equal(run.paused,true);
 assert.equal(run.lootOpenId,cache.id);
 t.takeContainerItem({dataset:{container:cache.id,i:'0'}});
 assert.equal(JSON.stringify(run.loot[0]).includes(JSON.parse(first).id),true);
 assert.ok(t.validCheckpoint(t.snapshotRun()),'checkpoint after loot must validate');
 const saved=t.snapshotRun();
 state.exploreRun=saved;t.resetRun();t.restoreRunIfNeeded();
 const restored=t.runRef();
 assert.equal(restored.mapVersion,5);
 assert.equal(restored.paused,true);
 assert.equal(restored.loot.length,1);
 assert.equal(restored.containers.find(x=>x.id===cache.id).contents.length,cache.contents.length);
 assert.equal(restored.loot[0].id,JSON.parse(first).id);
});
test('V5 successful extraction commits retrieved item to merchant inventory once',async()=>{
 const {t,layout,state,received}=await harness();
 t.startRun();const run=t.runRef(),cache=run.containers[0];
 run.enemies=[];run.player.x=cache.x;run.player.y=cache.y;
 t.openContainer();
 t.takeContainerItem({dataset:{container:cache.id,i:'0'}});
 t.closeContainer();
 run.player.x=layout.fixedExit.x;run.player.y=layout.fixedExit.y;
 t.bank();
 assert.equal(run.status,'escaped');
 assert.equal(received.length,1);
 assert.equal(state.inv.length,1);
 assert.equal(state.exploreRun,null);
 assert.equal(state.exploreLastResult.status,'escaped');
 assert.equal(state.exploreLastResult.saved.length,1);
});
test('V5 death protects only safety pouch loot',async()=>{
 const {t,state,received}=await harness();
 t.startRun();const run=t.runRef();
 run.loot=[{id:'ITM-00002',q:1,tid:1},{id:'ITM-00003',q:2,tid:2}];
 run.safeIds=[2];run.lootSerial=3;
 assert.ok(t.validCheckpoint(t.snapshotRun()));
 t.lose('test loss');
 assert.equal(received.length,1);
 assert.equal(received[0].id,'ITM-00003');
 assert.equal(state.exploreLastResult.status,'lost');
 assert.equal(state.exploreLastResult.saved.length,1);
 assert.equal(state.exploreRun,null);
});

test('R5.51 vault sentry steps aside so a stealth player can use the obligatory corridor',async()=>{
 const {t,layout}=await harness();t.startRun();
 const run=t.runRef(),post=layout.guardPosts.find(p=>p.id==='tiled-guard-15');
 assert.ok(post,'authored vault sentry');
 assert.equal(run.autoAttack,false,'stealth should not cause automatic attacks without player opt-in');
 assert.equal(post.route.length,4,'authored map patrol, not fallback wandering');
 assert.ok(post.pauses[1]>=2.5,'sentry waits at the alcove, making crossing timing readable');
 const parking=post.route[1];
 assert.ok(parking.x>post.x+70,'sentry vacates the central lane to the right');
 for(const waypoint of post.route)assert.ok(!layout.solid(waypoint.x,waypoint.y,17),'no patrol waypoint overlaps a wall');
 for(let y=post.y+240;y>=post.y-120;y-=4){
  assert.ok(!layout.solid(post.x,y,12),'the checkpoint corridor stays player-passable at '+Math.round(y));
  assert.ok(Math.hypot(parking.x-post.x,parking.y-y)>t.enemyDefinition('normal').radius+12,
   'the parked sentry does not physically seal the mandatory corridor');
 }
 const e=t.restoreEnemy({x:post.x,y:post.y,homeX:post.x,homeY:post.y,
  kind:'normal',hp:t.enemyDefinition('normal').hp,mode:'patrol',facingX:1,facingY:0,attackAt:99});
 run.enemies=[e];assert.equal(e.guardRoute.length,4);
 t.enemyPatrol(e,t.enemyDefinition(e.kind),0,.05);
 for(let n=1;n<=80;n++){
  t.enemyPatrol(e,t.enemyDefinition(e.kind),.3+n*.05,.05);
  assert.ok(!layout.solid(e.x,e.y,t.enemyDefinition(e.kind).radius),'patrol does not clip the alcove');
 }
 assert.ok(Math.hypot(e.x-parking.x,e.y-parking.y)<17,'sentry reaches and pauses in its alcove');
});

test('R5.51 stealth reacts to facing and walls, then abandons a hidden player',async()=>{
 const {t,layout}=await harness();t.startRun();
 const run=t.runRef(),post=layout.guardPosts.find(p=>p.id==='tiled-guard-15');
 const make=()=>t.restoreEnemy({x:post.x,y:post.y,homeX:post.x,homeY:post.y,
  kind:'normal',hp:t.enemyDefinition('normal').hp,mode:'patrol',facingX:0,facingY:1,attackAt:99});
 const guard=make();run.enemies=[guard];
 run.player.x=post.x;run.player.y=post.y+96;
 assert.equal(layout.visionClear(guard,run.player),true,'the guard can see straight down the hallway');
 guard.patrolUntil=100; // watch a fixed guard for a deterministic recognition window
 for(let i=0;i<2;i++)t.updateEnemy(guard,1+i*.1,.1);
 assert.equal(guard.mode,'patrol','a brief glimpse alone must not trigger pursuit');
 for(let i=2;i<5;i++)t.updateEnemy(guard,1+i*.1,.1);
 assert.equal(guard.mode,'alert','sustained exposed movement must be detected');
 const hidden={x:598*3,y:229*3};
 assert.equal(layout.solid(hidden.x,hidden.y,12),false,'cover position is walkable');
 assert.equal(layout.visionClear(guard,hidden),false,'wall blocks the enemy sight ray');
 run.player.x=hidden.x;run.player.y=hidden.y;
 guard.mode='chase';guard.lastSeen=0;
 t.updateEnemy(guard,4,.1);
 assert.equal(guard.mode,'search','cover breaks pursuit after its last-seen grace period');
 t.updateEnemy(guard,7.3,.1);
 assert.equal(guard.mode,'search','V5 now checks the last sighting and nearby covers rather than instantly giving up');
 t.updateEnemy(guard,guard.searchUntil+.1,.1);
 assert.equal(guard.mode,'patrol','guard eventually returns to normal patrol instead of tracking through cover');
 const parked=make();parked.x=post.route[1].x;parked.y=post.route[1].y;
 parked.facingX=1;parked.facingY=0;parked.patrolUntil=100;
 run.player.x=post.x;run.player.y=post.y;
 run.enemies=[parked];
 t.updateEnemy(parked,7,.4);
 assert.equal(parked.mode,'patrol','player crossing behind the guard in the side alcove is not spotted');
});

test('R5.52 V5 awareness HUD reflects real detection, search and pursuit states',async()=>{
 const {t,dom}=await harness();t.startRun();
 const run=t.runRef();run.enemies=[];
 const status={dataset:{}};
 const text={textContent:''};
 const fill={style:{width:''}};
 const meter={attributes:{},setAttribute(name,value){this.attributes[name]=value}};
 dom.set('exp-stealth-status',status);
 dom.set('exp-stealth-label',text);
 dom.set('exp-stealth-fill',fill);
 dom.set('exp-stealth-meter',meter);
 assert.equal(t.stealthSituation().mode,'hidden');
 t.updateHUD(true);
 assert.equal(status.dataset.state,'hidden');
 assert.equal(text.textContent,'未発見');
 assert.equal(meter.attributes['aria-valuenow'],'0');
 assert.equal(run.autoAttack,false,'the V5 player begins in stealth mode');
 const e=t.restoreEnemy({x:run.player.x+90,y:run.player.y,
  homeX:run.player.x+90,homeY:run.player.y,
  kind:'normal',hp:92,mode:'patrol',attackAt:10});
 run.enemies=[e];e.notice=.24;
 assert.equal(t.stealthSituation().mode,'notice');
 assert.equal(t.stealthSituation().percent,50,'half of the V5 .48s notice threshold');
 t.updateHUD(true);
 assert.equal(status.dataset.state,'notice');
 assert.equal(fill.style.width,'50%');
 e.mode='search';e.notice=0;
 assert.equal(t.stealthSituation().mode,'search');
 t.updateHUD(true);
 assert.match(text.textContent,/捜索中/);
 e.mode='chase';e.x=run.player.x;e.y=run.player.y;
 assert.equal(t.stealthSituation().percent,100);
 t.updateHUD(true);
 assert.equal(status.dataset.state,'chase');
 assert.match(text.textContent,/発見中/);
 e.mode='patrol';e.notice=0;
 e.x=run.player.x+250;e.y=run.player.y+250;
 t.updateHUD(true);
 assert.equal(status.dataset.state,'hidden');
 assert.equal(fill.style.width,'0%');
});

test('R5.52 actual V5 raid UI shows the new northeast briefing and stealth controls',async()=>{
 const {t}=await harness();t.startRun();
 const html=t.contents();
 assert.match(html,/id="exp-stealth-status"/);
 assert.match(html,/id="exp-stealth-label"/);
 assert.match(html,/id="exp-stealth-meter"/);
 assert.match(html,/商業施設 1F/);
 assert.match(html,/AUTO OFF/);
 const css=read('exploration.css');
 assert.match(css,/\.exp-playing \.exp-stealth-status\{/);
 assert.match(css,/pointer-events:none/);
});

test('R5.53 V5 exposure is forgiving briefly, but prolonged sight still triggers pursuit',async()=>{
 const {t,layout}=await harness();t.startRun();
 const run=t.runRef(),post=layout.guardPosts.find(p=>p.id==='tiled-guard-15');
 assert.equal(t.facilityNoticeThreshold(),.48);
 const guard=t.restoreEnemy({
  x:post.x,y:post.y,homeX:post.x,homeY:post.y,
  kind:'normal',hp:t.enemyDefinition('normal').hp,mode:'patrol',
  facingX:0,facingY:1,attackAt:99,patrolUntil:100
 });
 run.player.x=post.x;run.player.y=post.y+96;run.enemies=[guard];
 for(let i=0;i<4;i++)t.updateEnemy(guard,1+i*.1,.1);
 assert.equal(guard.mode,'patrol','four short frames do not instantly expose a distant player');
 assert.ok(guard.notice>.35&&guard.notice<.45);
 t.updateEnemy(guard,1.4,.1);
 assert.equal(guard.mode,'alert','five continuous visible frames exceed the new warning period');
 const reset=t.restoreEnemy({
  x:post.x,y:post.y,homeX:post.x,homeY:post.y,kind:'normal',
  hp:t.enemyDefinition('normal').hp,mode:'patrol',facingX:0,facingY:1,attackAt:99
 });
 assert.equal(t.facilityNoticeReady(reset,.2,true),false);
 assert.equal(t.facilityNoticeReady(reset,.1,false),false);
 assert.equal(reset.notice,0,'moving into cover clears brief exposure');
 assert.equal(t.facilityNoticeReady(reset,.48,true),true);
});

test('R5.53 V5 runs faster than a normal pursuer, while fast guards remain dangerous',async()=>{
 const {t}=await harness();t.startRun();const run=t.runRef();
 assert.equal(run.stats.speed,118,'saved player stats stay unchanged');
 const normal=t.enemyDefinition('normal'),fast=t.enemyDefinition('fast'),heavy=t.enemyDefinition('heavy');
 const escapeSpeed=run.stats.speed*1.08;
 assert.ok(escapeSpeed>normal.chaseSpeed,'unencumbered player can create distance from a normal sentry');
 assert.ok(fast.chaseSpeed>escapeSpeed,'the fast enemy remains capable of catching a straight runner');
 assert.ok(heavy.chaseSpeed<normal.chaseSpeed,'heavy sentries are dangerous at close range, not in sprints');
 for(const [kind,def] of [['normal',normal],['fast',fast],['heavy',heavy]]){
  const e={kind};
  assert.equal(t.facilityPursuitSpeed(e,def,true),def.chaseSpeed,'no hidden pursuit multiplier for '+kind);
  assert.ok(t.facilityPursuitSpeed(e,def,false)<def.chaseSpeed,'cover slows pursuit for '+kind);
 }
 const before=run.player.x;
 run.enemies=[];run.joy={x:1,y:0};run.steer={x:1,y:0};
 run.spawnAt=999;
 t.tick(.1);
 assert.ok(Math.abs(run.player.x-before-escapeSpeed*.1)<.3,'tick applies real movement factor in the live map');
 assert.ok(t.stealthSituation().mode==='hidden');
});

test('R5.53 V5 cover interrupts chase after a short but real grace interval',async()=>{
 const {t,layout}=await harness();t.startRun();
 const run=t.runRef(),post=layout.guardPosts.find(p=>p.id==='tiled-guard-15');
 const e=t.restoreEnemy({
  x:post.x,y:post.y,homeX:post.x,homeY:post.y,
  kind:'normal',hp:t.enemyDefinition('normal').hp,
  mode:'chase',lastSeen:0,lastX:post.x,lastY:post.y,attackAt:999
 });
 const hidden={x:598*3,y:229*3};
 assert.equal(layout.visionClear(e,hidden),false);
 run.player.x=hidden.x;run.player.y=hidden.y;run.enemies=[e];
 t.updateEnemy(e,2.3,.1);
 assert.equal(e.mode,'chase','guard still checks the last known location during short cover breaks');
 t.updateEnemy(e,2.5,.1);
 assert.equal(e.mode,'search','guard stops chasing after the V5 memory interval');
 t.updateEnemy(e,5.8,.1);
 assert.equal(e.mode,'search','new V5 search investigates nearby cover rather than instantly resetting');
 t.updateEnemy(e,e.searchUntil+.1,.1);
 assert.equal(e.mode,'patrol','bounded search eventually expires rather than locking enemies into pursuit');
});

test('R5.53 V5 save/resume retains sentry patrol, speed profile and warning progress',async()=>{
 const {t,layout,state}=await harness();t.startRun();
 const run=t.runRef(),post=layout.guardPosts.find(p=>p.id==='tiled-guard-15');
 assert.ok(post?.pauses?.length,'authored guard route includes pauses');
 run.pendingGuardPosts=run.pendingGuardPosts.filter(id=>id!==post.id);
 const guard=t.restoreEnemy({x:post.x,y:post.y,homeX:post.x,homeY:post.y,
  kind:'normal',hp:75,mode:'patrol',facingX:1,facingY:0,
  guardStep:2,notice:.51,patrolUntil:3,attackAt:99
 });
 run.enemies=[guard];assert.ok(t.validCheckpoint(t.snapshotRun()));
 state.exploreRun=t.snapshotRun();t.resetRun();t.restoreRunIfNeeded();
 const resumed=t.runRef();
 assert.equal(resumed.mapVersion,5);
 assert.equal(resumed.paused,true);
 assert.equal(resumed.enemies.length,1);
 const restored=resumed.enemies[0];
 assert.equal(restored.hp,75);
 assert.equal(restored.maxHp,92,'V5 enemy HP reference must survive run recreation');
 assert.equal(restored.notice,.51,'near-complete warning remains in the checkpoint');
 assert.equal(restored.guardStep,2);
 assert.deepEqual(Array.from(restored.guardRoute,x=>[x.x,x.y]),
  Array.from(post.route,x=>[x.x,x.y]),'the Tiled guard patrol must survive reloading');
 assert.deepEqual(Array.from(restored.guardPause),Array.from(post.pauses));
 assert.ok(t.validCheckpoint(t.snapshotRun()));
});

test('R5.54 V5 reward tiers are normalized, distinct and contain a yellow jackpot',async()=>{
 const {t}=await harness();
 const w=t.V5_SUPPLY_WEIGHTS;
 assert.deepEqual(Array.from(w.standard),[490,310,150,37,11,2,0]);
 assert.deepEqual(Array.from(w.mid),[220,310,260,158,46,6,0]);
 assert.deepEqual(Array.from(w.high),[55,115,210,340,225,52,3]);
 for(const tier of ['standard','mid','high']){
  assert.equal(w[tier].length,7);
  assert.equal(w[tier].reduce((sum,v)=>sum+v,0),1000);
  assert.ok(w[tier].every(v=>v>=0),'no negative rarity weights');
 }
 assert.equal(t.v5SsrPlusPercent('standard'),1.3);
 assert.equal(t.v5SsrPlusPercent('mid'),5.2);
 assert.equal(t.v5SsrPlusPercent('high'),28);
 assert.ok(w.standard[5]>0,'yellow supplies retain a nonzero UR jackpot');
 assert.ok(w.high[6]>0,'vaults retain an exceptional EX chance');
});

test('R5.54 V5-only grade probability affects actual reward rolls without changing V4',async()=>{
 // .75 falls into SSR for the new violet table but SR in the historic V4 safe.
 const {t,itemRarity}=await harness(()=>.75);
 const high=t.containerReward('safe','jewelry','high',5);
 const old=t.containerReward('safe','jewelry','high',4);
 assert.equal(itemRarity(high.id),'SSR');
 assert.equal(itemRarity(old.id),'SR');
 const medium=t.containerReward('safe','jewelry','mid',5);
 const yellow=t.containerReward('safe','jewelry','standard',5);
 assert.ok(medium&&yellow,'all authored grades still produce actual inventory item IDs');
});

test('R5.54 seeded simulated draws confirm rare value increases with danger',async()=>{
 let seed=20261029;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const {t,itemRarity}=await harness(random);
 const n=1500,rates={};
 for(const tier of ['standard','mid','high']){
  let successes=0;
  for(let i=0;i<n;i++){
   const r=t.containerReward('safe','jewelry',tier,5);
   if(['SSR','UR','EX'].includes(itemRarity(r.id)))successes++;
  }
  rates[tier]=successes/n*100;
 }
 assert.ok(rates.standard>=.2&&rates.standard<3.3,'yellow SSR+ odds: '+rates.standard);
 assert.ok(rates.mid>3.3&&rates.mid<8,'blue SSR+ odds: '+rates.mid);
 assert.ok(rates.high>23&&rates.high<33,'violet SSR+ odds: '+rates.high);
 assert.ok(rates.high>rates.mid*3&&rates.mid>rates.standard,'risk premium should be pronounced');
});

test('R5.56 pre-raid map shows 3 yellow, 4 blue, 2 violet, 2 red-gold and the access card',async()=>{
 const {t,layout}=await harness();
 const preview=t.facilityPreviewPanel();
 const groundSvg=t.v5FacilityPlanSvg(layout,null);
 assert.equal(layout.authoredContainers.length,11);
 assert.equal(layout.authoredContainers.filter(c=>c.tier==='standard').length,3);
 assert.equal(layout.authoredContainers.filter(c=>c.tier==='mid').length,4);
 assert.equal(layout.authoredContainers.filter(c=>c.tier==='high').length,2);
 assert.equal(layout.authoredContainers.filter(c=>c.tier==='ultra').length,2);
 for(const [color,count] of [['#e6c66b',3],['#6bb9e5',4],['#ba8bf5',2],['#ff856e',2]]){
  assert.equal(groundSvg.split('fill="'+color+'"').length-1,count,'ground supply markers '+color);
 }
 assert.match(preview,/黄 1\.3%/);
 assert.match(preview,/青 5\.2%/);
 assert.match(preview,/紫 28\.0%/);
 assert.match(preview,/赤金 55\.5%/);
 assert.match(preview,/レア度は確定ではありません/);
 assert.match(preview,/カードキー入手/);
 const {t:live}=await harness();live.startRun();
 const run=live.runRef(),gold=run.containers.filter(c=>c.tier==='high');
 assert.equal(gold.length,2,'high-value contents are still sealed when sortie begins');
 assert.ok(gold.every(c=>c.contents.length>=2&&c.contents.length<=4));
 const snapshot=live.snapshotRun();
 assert.ok(live.validCheckpoint(snapshot),'new reward profiles do not break saved raid validation');
});

test('R5.55 valuable loot appears with consistent base totals, protected totals and sorted bag rows',async()=>{
 const {t}=await harness();t.startRun();
 const run=t.runRef();run.enemies=[];
 run.loot=[
  {id:'ITM-00002',q:0,tid:1},
  {id:'ITM-00003',q:2,tid:2},
  {id:'ITM-00001',q:1,tid:3}
 ];run.safeIds=[2];run.lootSerial=4;
 assert.deepEqual({...t.lootSummary()},{total:410200,secured:10000,weight:45,protectedCount:1});
 assert.deepEqual(Array.from(t.lootOrder(),v=>v.i),[2,1,0],'value per kg sorts display, not saved rows');
 assert.deepEqual(Array.from(run.loot,v=>v.tid),[1,2,3],'sorting must never mutate checkpoint item indices');
 const lines=t.lootRowsV5();
 assert.match(lines,/売却基準 400,000/);
 assert.match(lines,/価値\/kg/);
 assert.match(lines,/data-i="2"/,'click index must point to original saved loot row after sorting');
 assert.match(lines,/data-i="1"/);
 assert.match(lines,/aria-pressed="true"/);
 assert.ok(t.validCheckpoint(t.snapshotRun()));
 run.paused=true;run.pausedAt=Date.now();
 const paused=t.pausePanel();
 assert.match(paused,/売却基準合計 410,200/);
 assert.match(paused,/保護済 10,000/);
 assert.match(paused,/荷重速度/);
 assert.match(paused,/空き枠に高額品を保護/);
 assert.match(paused,/価値\/kg順/);
});

test('R5.55 sorting by weight or recency keeps real item identities and safe-pouch slots',async()=>{
 const {t,gameWindow}=await harness();t.startRun();
 const run=t.runRef();
 run.loot=[{id:'ITM-00002',q:0,tid:1},{id:'ITM-00003',q:1,tid:2},{id:'ITM-00001',q:2,tid:3}];
 run.safeIds=[1];run.lootSerial=4;
 const saved=JSON.stringify(run.loot);
 gameWindow.explorationAction({dataset:{explore:'bag-sort',sort:'recent'}});
 assert.equal(run.lootSort,'recent');
 assert.deepEqual(Array.from(t.lootOrder(),v=>v.i),[2,1,0]);
 gameWindow.explorationAction({dataset:{explore:'bag-sort',sort:'weight'}});
 assert.equal(run.lootSort,'weight');
 const weights=Array.from(t.lootOrder(),v=>v.v.id).map(id=>t.weightTenths(id));
 assert.ok(weights.every((v,i)=>i===0||weights[i-1]>=v));
 assert.equal(JSON.stringify(run.loot),saved);
 assert.deepEqual(Array.from(run.safeIds),[1]);
 gameWindow.explorationAction({dataset:{explore:'bag-sort',sort:'bad-value'}});
 assert.equal(run.lootSort,'weight','invalid sort input cannot change state');
 assert.ok(t.validCheckpoint(t.snapshotRun()));
});

test('R5.55 one-tap safe-pouch filling preserves chosen protection and survives reload',async()=>{
 const {t,gameWindow,state}=await harness();t.startRun();
 const run=t.runRef();
 run.loot=[{id:'ITM-00002',q:1,tid:1},{id:'ITM-00003',q:2,tid:2},{id:'ITM-00001',q:1,tid:3}];
 run.safeIds=[1];run.lootSerial=4;
 gameWindow.explorationAction({dataset:{explore:'auto-protect'}});
 assert.deepEqual(Array.from(run.safeIds),[1,3],'user protected item stays, highest-value unprotected fills the other slot');
 gameWindow.explorationAction({dataset:{explore:'auto-protect'}});
 assert.deepEqual(Array.from(run.safeIds),[1,3],'repeated tap never replaces protected inventory');
 assert.ok(t.validCheckpoint(t.snapshotRun()));
 state.exploreRun=t.snapshotRun();t.resetRun();t.restoreRunIfNeeded();
 assert.deepEqual(Array.from(t.runRef().safeIds),[1,3]);
 t.lose('test protected settlement');
 assert.deepEqual(Array.from(state.exploreLastResult.saved,v=>v.id),['ITM-00002','ITM-00001']);
});

test('R5.55 protected loot cannot be accidentally dropped; regular loot can be discarded',async()=>{
 const {t,gameWindow}=await harness();t.startRun();
 const run=t.runRef();
 run.loot=[{id:'ITM-00002',q:1,tid:1},{id:'ITM-00003',q:1,tid:2}];
 run.safeIds=[2];run.lootSerial=3;
 gameWindow.confirm=()=>false;
 gameWindow.explorationAction({dataset:{explore:'drop',i:'1'}});
 assert.equal(run.loot.length,2,'denied confirmation leaves protected item in the bag');
 assert.deepEqual(Array.from(run.safeIds),[2]);
 const ordinaryDrop={dataset:{explore:'drop',i:'0'}};
 gameWindow.explorationAction(ordinaryDrop);
 assert.equal(run.loot.length,2,'first tap must not discard ordinary items');
 gameWindow.explorationAction(ordinaryDrop);
 assert.equal(run.loot.length,1,'second timely tap discards ordinary loot');
 gameWindow.confirm=()=>true;
 gameWindow.explorationAction({dataset:{explore:'drop',i:'0'}});
 assert.equal(run.loot.length,0);
 assert.equal(run.safeIds.length,0,'dropping a confirmed protected item clears its token');
 assert.ok(t.validCheckpoint(t.snapshotRun()));
});

test('R5.55 V5 progressive weight penalty begins at 70% capacity, V4 formula unchanged',async()=>{
 const {t}=await harness();t.startRun();
 const run=t.runRef();
 const reward={id:'ITM-09000',q:0},capacity=12;
 const make=n=>Array.from({length:n},(_,i)=>({...reward,tid:i+1}));
 assert.equal(t.carrySpeedFactor(make(8),capacity),1);
 const ten=t.carrySpeedFactor(make(10),capacity),twelve=t.carrySpeedFactor(make(12),capacity);
 const sixteen=t.carrySpeedFactor(make(16),capacity);
 assert.ok(ten<.94&&ten>.90,'70-100% load visibly slows movement');
 assert.ok(twelve<ten&&twelve>=.84-.001,'full load is still runnable but dangerous');
 assert.ok(sixteen<twelve&&sixteen<=.37&&sixteen>=.35,'heavy load is a serious extraction risk');
 run.loot=make(16);run.lootSerial=17;
 assert.equal(t.weightLabel().pct,Math.round(sixteen*100));
 run.mapVersion=4;
 assert.equal(t.carrySpeedFactor(make(10),capacity),1);
 assert.equal(t.carrySpeedFactor(make(12),capacity),1);
 assert.equal(t.carrySpeedFactor(make(16),capacity),.76,'historic V4 overweight balance remains untouched');
});

test('R5.56 guaranteed key pickup, card-lock and permanent one-way entrance are playable',async()=>{
 const {t,layout,gameWindow,state}=await harness();t.startRun();
 const run=t.runRef(),key=layout.vaultKeycard,gate=layout.vaultGate,hatch=layout.vaultHatch;
 assert.ok(key&&gate&&hatch,'Tiled objects are available to the actual game');
 assert.equal(run.hasKeycard,false);
 assert.equal(run.vaultUnlocked,false);
 assert.equal(t.solid(gate.x,gate.y,12),true,'entrance physically blocks keyless movement');
 run.enemies=[];run.spawnAt=999;
 run.player.x=gate.x-55;run.player.y=gate.y;
 assert.equal(t.nearVaultGate()?.id,gate.id);
 assert.equal(t.useVaultInteraction(),true);
 assert.equal(run.vaultUnlocked,false,'touching a gate without the card never unlocks it');
 run.player.x=key.x;run.player.y=key.y;
 assert.equal(t.nearVaultKeycard()?.id,key.id);
 assert.equal(t.useVaultInteraction(),true,'key can be collected without a random loot roll');
 assert.equal(run.hasKeycard,true);
 assert.equal(state.inv.length,0,'card is a raid key, not merchant sale inventory');
 run.player.x=gate.x-55;run.player.y=gate.y;
 assert.equal(t.useVaultInteraction(),true);
 assert.equal(run.vaultUnlocked,true);
 assert.equal(t.solid(gate.x,gate.y,12),false,'a valid card opens the physical gate');
 run.player.x=gate.x+gate.tileSize/2+16;run.player.y=gate.y;
 t.sealVaultOnEntry();
 assert.equal(run.vaultEntered,true);
 assert.equal(run.vaultSealed,true);
 assert.equal(t.solid(gate.x,gate.y,12),true,'gate physically reseals permanently');
 run.joy={x:-1,y:0};run.steer={x:-1,y:0};
 const before=run.player.x;
 for(let i=0;i<24;i++)t.tick(.09);
 assert.ok(run.player.x>=gate.x+gate.tileSize/2+11,'return toward original entrance cannot cross the sealed door');
 assert.ok(run.player.x<=before,'leftward movement still approaches the barred doorway');
 assert.ok(t.validCheckpoint(t.snapshotRun()),'one-way entry state can be saved');
});

test('R5.56 the only return from premium vault is a hatch triggering alarm-only guards',async()=>{
 const {t,layout,state}=await harness();t.startRun();
 const run=t.runRef(),gate=layout.vaultGate,key=layout.vaultKeycard,hatch=layout.vaultHatch;
 run.enemies=[];run.spawnAt=999;
 run.player.x=key.x;run.player.y=key.y;t.useVaultInteraction();
 run.player.x=gate.x-55;run.player.y=gate.y;t.useVaultInteraction();
 run.player.x=gate.x+gate.tileSize/2+17;run.player.y=gate.y;t.sealVaultOnEntry();
 assert.equal(run.vaultSealed,true);
 assert.equal(t.nearVaultHatch(),null);
 run.player.x=hatch.x;run.player.y=hatch.y;
 assert.equal(t.nearVaultHatch()?.id,hatch.id);
 assert.equal(t.useVaultInteraction(),true);
 assert.equal(run.vaultHatchUsed,true);
 assert.equal(run.vaultAlarm,true);
 assert.equal(run.vaultSealed,true);
 assert.equal(run.player.x,hatch.landing.x);
 assert.equal(run.player.y,hatch.landing.y);
 assert.equal(t.solid(run.player.x,run.player.y,12),false,'landing is safely walkable');
 const alarmPosts=layout.guardPosts.filter(p=>p.alarmOnly);
 assert.equal(alarmPosts.length,2);
 for(const post of alarmPosts)assert.ok(
  run.enemies.some(e=>Math.hypot(e.homeX-post.x,e.homeY-post.y)<4),
  'alarm must spawn both guard types immediately for a hard return route');
 assert.equal(t.nearVaultHatch(),null,'the one-way hatch cannot be reused from outside');
 const saved=t.snapshotRun();assert.ok(t.validCheckpoint(saved));
 state.exploreRun=saved;t.resetRun();t.restoreRunIfNeeded();
 const restored=t.runRef();
 assert.equal(restored.vaultHatchUsed,true);
 assert.equal(restored.vaultAlarm,true);
 assert.equal(restored.vaultSealed,true);
 assert.equal(restored.hasKeycard,true);
 assert.equal(restored.paused,true);
 assert.equal(t.solid(layout.vaultGate.x,layout.vaultGate.y,12),true);
});

test('R5.56 previous V5 raids migrate moved caches without rerolling sealed contents',async()=>{
 const {t,layout,state}=await harness();t.startRun();
 const run=t.runRef(),original=t.snapshotRun();
 const moved=original.containers.find(c=>c.id==='tiled-loot-12');
 const sealed=JSON.stringify(moved.contents);
 moved.x=696*3;moved.y=120*3;moved.tier='high';
 for(const name of ['hasKeycard','vaultUnlocked','vaultEntered','vaultSealed','vaultHatchUsed','vaultAlarm'])delete original[name];
 state.exploreRun=original;
 t.resetRun();t.restoreRunIfNeeded();
 const newRun=t.runRef();
 assert.ok(newRun,'the previous checkpoint must not be erased');
 const updated=newRun.containers.find(c=>c.id==='tiled-loot-12');
 const authored=layout.authoredContainers.find(c=>c.id==='tiled-loot-12');
 assert.equal(updated.x,authored.x);
 assert.equal(updated.y,authored.y);
 assert.equal(updated.tier,'ultra');
 assert.equal(JSON.stringify(updated.contents),sealed,'all sealed item rolls remain untouched');
 assert.equal(newRun.hasKeycard,false,'a migrated player outside vault must find the card');
 assert.ok(t.validCheckpoint(t.snapshotRun()));
});

test('R5.56 the southeast ultra cache odds beat the accessible northwest high caches',async()=>{
 const {t,layout}=await harness();
 assert.deepEqual(Array.from(t.V5_SUPPLY_WEIGHTS.ultra),[20,45,100,280,350,170,35]);
 assert.equal(t.v5SsrPlusPercent('ultra'),55.5);
 assert.ok(t.v5SsrPlusPercent('ultra')>t.v5SsrPlusPercent('high'));
 let seed=20261029,rr=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const {t:roll,itemRarity}=await harness(rr);
 let n=0;for(let i=0;i<1200;i++){
  const reward=roll.containerReward('safe','jewelry','ultra',5);
  if(['SSR','UR','EX'].includes(itemRarity(reward.id)))n++;
 }
 assert.ok(n>580&&n<750,'ultra should yield SSR+ around 55%, observed '+n/12+'%');
 assert.equal(layout.authoredContainers.filter(o=>o.tier==='high'&&o.x<layout.w/2).length,2);
 assert.equal(layout.authoredContainers.filter(o=>o.tier==='ultra'&&o.x>layout.w*.65).length,2);
});

test('R5.57 hatch lockdown blocks physical shortcuts and survives checkpoint restore',async()=>{
 const {t,layout,state}=await harness();
 t.startRun();
 const run=t.runRef(),hatch=layout.vaultHatch,shutter=layout.escapeShutters[0];
 const blocked={x:shutter.x+shutter.w/2,y:shutter.y+shutter.h/2};
 assert.equal(t.solid(blocked.x,blocked.y,12),false,'before hatch, the facility is still freely explorable');
 run.enemies=[];run.spawnAt=999;
 run.hasKeycard=true;run.vaultUnlocked=true;run.vaultEntered=true;run.vaultSealed=true;
 run.player.x=hatch.x;run.player.y=hatch.y;
 assert.equal(t.useVaultInteraction(),true);
 assert.equal(run.vaultHatchUsed,true);
 assert.equal(t.solid(blocked.x,blocked.y,12),true,
  'using the hatch physically locks each shortcut, not only on the map image');
 assert.equal(t.solid(hatch.landing.x,hatch.landing.y,12),false);
 assert.equal(t.solid(layout.fixedExit.x,layout.fixedExit.y,12),false);
 assert.match(t.facilityPreviewPanel(),/<polyline/,'pre-raid preview shows the same escape corridor');
 const checkpoint=t.snapshotRun();
 assert.ok(t.validCheckpoint(checkpoint));
 state.exploreRun=checkpoint;t.resetRun();t.restoreRunIfNeeded();
 assert.equal(t.runRef().vaultHatchUsed,true);
 assert.equal(t.solid(blocked.x,blocked.y,12),true,'sealed bypass remains blocked after reload');
});

test('R5.58 random evacuation layout is fixed per raid and survives reload',async()=>{
 for(const [random,expected] of [[.1,'strict'],[.9,'cover']]){
  const {t,layout,state}=await harness(()=>random);
  t.startRun();const run=t.runRef();
  assert.equal(run.escapeVariant,expected);
  const original=t.snapshotRun();assert.ok(t.validCheckpoint(original));
  assert.equal(original.escapeVariant,expected);
  run.hasKeycard=true;run.vaultUnlocked=true;run.vaultEntered=true;run.vaultSealed=true;
  run.player.x=layout.vaultHatch.x;run.player.y=layout.vaultHatch.y;
  assert.equal(t.useVaultInteraction(),true);
  assert.equal(run.vaultAlarm,true);
  const niche=layout.escapeNiches[0];
  assert.equal(t.solid(niche.x,niche.y,1),expected==='strict',
   'strict hatch closes hiding alcoves, cover hatch opens them');
  const checkpoint=t.snapshotRun();state.exploreRun=checkpoint;
  t.resetRun();t.restoreRunIfNeeded();
  const resumed=t.runRef();
  assert.equal(resumed.escapeVariant,expected);
  assert.equal(resumed.vaultHatchUsed,true);
  assert.equal(t.solid(niche.x,niche.y,1),expected==='strict');
 }
});

test('R5.61 full detailed map opens in V5 exploration without the map item and matches pre-raid Tiled plan',async()=>{
 const {t,layout}=await harness();t.startRun();
 const run=t.runRef();
 assert.equal(t.hasDetailedMap(),true,'V5 full map must not require equipping a paid/loot map item');
 const preview=t.facilityPreviewPanel(),live=t.mapPanel();
 assert.match(live,/施設詳細地図/);
 assert.match(live,/map-zoom-in/);
 assert.match(live,/map-zoom-out/);
 assert.match(live,/exp-map-scroll/);
 assert.match(live,/現在地/);
 assert.match(preview,/出撃前の施設図/);
 assert.match(preview,/v5/);
 assert.ok(layout.mapBlueprint.floors.length>10);
 assert.ok(layout.mapBlueprint.walls.length>10);
 assert.ok(layout.mapBlueprint.fixtures.length>10);
 assert.ok(layout.mapBlueprint.dressing.length>10);
 const exampleWall=layout.mapBlueprint.walls[0];
 const rect='<rect x="'+exampleWall.x+'" y="'+exampleWall.y+'" width="'+exampleWall.w+'" height="'+exampleWall.h+'"';
 assert.ok(preview.includes(rect),'pre-raid blueprint displays real Tiled walls');
 assert.ok(live.includes(rect),'in-raid blueprint displays exactly those same walls');
 for(const name of ['薬局','警備室','最上位金庫'])
  assert.ok(preview.includes(name)&&live.includes(name),'room label '+name+' is shared');
 assert.match(preview,/<polyline/,'preview retains the authored hatch escape route');
 assert.match(live,/<polyline/,'in-raid map retains the authored hatch escape route');
 assert.match(live,/map-back/,'back closes map without abandoning raid');
 run.paused=true;run.showMap=true;
 assert.match(t.pausePanel(),/施設詳細地図/,'pause overlay presents the full blueprint');
 assert.equal(run.status,'playing');
});
test('R5.61 in-raid plan reflects actual loot/gate/key and STRICT or COVER hatch shutters',async()=>{
 for(const [random,variant] of [[.1,'strict'],[.9,'cover']]){
  const {t,layout}=await harness(()=>random);t.startRun();
  const run=t.runRef();assert.equal(run.escapeVariant,variant);
  const before=t.mapPanel();
  assert.match(before,/KEY/,'key must be available on the planning map');
  const loot=run.containers[0];assert.ok(before.includes('cx="'+loot.x+'" cy="'+loot.y+'"'));
  loot.opened=true;let changed=t.mapPanel();
  assert.match(changed,/×：開封済み/);
  assert.notEqual(changed,before,'opening a cache changes the map marker');
  run.hasKeycard=true;run.vaultUnlocked=true;
  changed=t.mapPanel();
  assert.doesNotMatch(changed,/>KEY</,'key marker is hidden after collecting it');
  run.vaultEntered=true;run.vaultSealed=true;
  run.player.x=layout.vaultHatch.x;run.player.y=layout.vaultHatch.y;
  assert.equal(t.useVaultInteraction(),true);
  const after=t.mapPanel();
  assert.match(after,/シャッター/);
  const sealed=(variant==='cover'?layout.escapeCoverShutters:layout.escapeShutters)[0];
  const blocked='<rect x="'+sealed.x+'" y="'+sealed.y+'" width="'+sealed.w+'" height="'+sealed.h+'" fill="#b84446"';
  assert.ok(after.includes(blocked),'selected variant draws physically closed shutters');
  assert.match(after,variant==='cover'?/広い一本道＋遮蔽物9個＋隠れ場所5か所/:/完全一本道/);
  assert.ok(after.includes('cx="'+run.player.x+'" cy="'+run.player.y+'"'),'live blue marker follows hatch landing');
  const snapshot=t.snapshotRun();assert.ok(t.validCheckpoint(snapshot));
 }
});

test('R5.62 pre-raid displays both real shutter masks, five walkable hide pockets and furniture covers',async()=>{
 const {t,layout}=await harness();t.startRun();
 const covers=layout.mapBlueprint.covers;
 assert.equal(covers.length,7);
 const pre=t.facilityPreviewPanel(),raid=t.mapPanel();
 for(const c of covers){
  const spec='<rect class="exp-map-physical-cover" x="'+c.x+'" y="'+c.y+'" width="'+c.w+'" height="'+c.h+'"';
  assert.ok(pre.includes(spec),'pre-raid map shows collider '+c.name);
  assert.ok(raid.includes(spec),'live map shows same collider '+c.name);
 }
 assert.match(pre,/preview-variant-strict/);
 assert.match(pre,/preview-variant-cover/);
 t.setPreviewVariant('strict');
 const strict=t.facilityPreviewPanel();
 assert.match(strict,/A：完全一本道/);
 for(const c of layout.escapeShutters.slice(0,4))
  assert.ok(strict.includes('<rect x="'+c.x+'" y="'+c.y+'" width="'+c.w+'" height="'+c.h+'" fill="#b84446"'));
 assert.doesNotMatch(strict,/exp-map-hiding-cover/,'strict has no hide cover bays');
 t.setPreviewVariant('cover');
 const hidden=t.facilityPreviewPanel();
 assert.match(hidden,/B：拡幅＋障害物/);
 assert.match(hidden,/exp-map-hiding-cover/);
 assert.equal(layout.escapeCoverLaneCells.length,24);
 assert.equal(layout.escapeLaneObjects.length,9);
 assert.match(hidden,/exp-map-wide-corridor/,'preview shows increased corridor width');
 assert.match(hidden,/exp-map-lane-obstacle/,'preview shows physical obstruction placements');
 assert.doesNotMatch(strict,/exp-map-lane-obstacle/,'A route retains no new obstacles');
 for(const c of layout.escapeCoverObjects){
  assert.ok(hidden.includes('<rect class="exp-map-hiding-cover" x="'+c.x+'" y="'+c.y+'" width="'+c.w+'" height="'+c.h+'"'),
   'hide-cover bin placement on schematic matches physical collider');
 }
 const run=t.runRef();
 // Enter through the real hatch so its save-state and sealed gate match
 // the lockdown map, instead of inventing an impossible checkpoint.
 run.escapeVariant='cover';run.hasKeycard=true;run.vaultUnlocked=true;
 run.vaultEntered=true;run.vaultSealed=true;
 run.player.x=layout.vaultHatch.x;run.player.y=layout.vaultHatch.y;
 assert.equal(t.useVaultInteraction(),true);
 const map=t.mapPanel();
 assert.match(map,/広い一本道＋遮蔽物9個＋隠れ場所5か所/);
 assert.match(map,/exp-map-hiding-cover/);
 assert.match(map,/exp-map-wide-corridor/,'live map shows true widened B geometry');
 assert.match(map,/exp-map-lane-obstacle/,'live map shows actual B collision furniture');
 assert.ok(t.validCheckpoint(t.snapshotRun()));
});

test('R5.64 V5 pursuers respect facing, detection range, and hard cover instead of seeing 360 degrees',async()=>{
 const {t,layout}=await harness();t.startRun();
 const run=t.runRef(),post=layout.guardPosts.find(p=>p.id==='tiled-guard-15');
 const guard=t.restoreEnemy({
  x:post.x,y:post.y,homeX:post.x,homeY:post.y,
  kind:'normal',hp:92,mode:'chase',facingX:0,facingY:1,attackAt:99
 });
 run.enemies=[guard];
 const player={x:post.x,y:post.y+96};
 assert.equal(layout.visionClear(guard,player),true,'sight setup uses open corridor');
 assert.equal(t.facilityCanSeePlayer(guard,player,t.enemyDefinition('normal'),true),true,
  'guard tracks a visible player in front');
 guard.facingX=0;guard.facingY=-1;
 assert.equal(t.facilityCanSeePlayer(guard,player,t.enemyDefinition('normal'),true),false,
  'a guard must not track a player behind itself');
 guard.facingY=1;
 const far={x:post.x,y:post.y+290};
 assert.equal(t.facilityCanSeePlayer(guard,far,t.enemyDefinition('normal'),true),false,
  'V5 guards cannot track at the old extreme lose radius');
 const blocked={x:598*3,y:229*3};
 assert.equal(layout.visionClear(guard,blocked),false);
 assert.equal(t.facilityCanSeePlayer(guard,blocked,t.enemyDefinition('normal'),true),false,
  'vision cannot penetrate the authored furniture or steel walls');
 const beam=t.facilityVisionContour(guard,t.enemyDefinition('normal'),performance.now());
 assert.equal(beam.length,13,'rendered tracking cone matches actual perception logic');
});

test('R5.64 lost contact leads to a bounded last-seen investigation, probes and return to patrol',async()=>{
 const {t,layout}=await harness();t.startRun();
 const run=t.runRef(),post=layout.guardPosts.find(p=>p.id==='tiled-guard-15');
 const guard=t.restoreEnemy({
  x:post.x,y:post.y,homeX:post.x,homeY:post.y,
  kind:'normal',hp:92,mode:'chase',facingX:0,facingY:1,attackAt:99,
  lastX:post.x,lastY:post.y+96,lastSeen:0
 });
 run.enemies=[guard];
 run.player.x=598*3;run.player.y=229*3;
 assert.equal(layout.visionClear(guard,run.player),false,'the player is fully occluded');
 t.updateEnemy(guard,4,.1);
 assert.equal(guard.mode,'search','guard transitions to searching only after contact is lost');
 assert.equal(guard.searchStep,0);
 assert.ok(guard.searchUntil>=10&&guard.searchUntil<=13,'search is long enough to investigate but capped');
 const originalLast={x:guard.lastX,y:guard.lastY};
 const checkpoint=t.snapshotRun();assert.ok(t.validCheckpoint(checkpoint));
 const snapEnemy=checkpoint.enemies[0];
 assert.equal(snapEnemy.searchStep,0);
 assert.equal(snapEnemy.lastX,originalLast.x);
 assert.equal(snapEnemy.searchUntil,guard.searchUntil);
 const restored=t.restoreEnemy(snapEnemy,5);
 assert.equal(restored.searchUntil,guard.searchUntil);
 assert.equal(restored.searchTargetX,guard.searchTargetX);
 assert.equal(restored.searchStep,0);
 guard.x=guard.lastX;guard.y=guard.lastY;
 t.updateV5Search(guard,4.1,.1,t.enemyDefinition('normal'));
 assert.equal(guard.searchStep,1,'guard reaches the actual last-observed point and scans');
 t.updateV5Search(guard,5.3,.1,t.enemyDefinition('normal'));
 assert.equal(guard.searchStep,2,'guard picks first cover-probe target');
 assert.ok(Number.isFinite(guard.searchTargetX)&&Number.isFinite(guard.searchTargetY));
 guard.x=guard.searchTargetX;guard.y=guard.searchTargetY;
 t.updateV5Search(guard,5.4,.1,t.enemyDefinition('normal'));
 assert.equal(guard.searchStep,3,'guard checks the other side of the cover');
 guard.x=guard.searchTargetX;guard.y=guard.searchTargetY;
 t.updateV5Search(guard,5.5,.1,t.enemyDefinition('normal'));
 assert.equal(guard.searchStep,4,'guard scans a final time before patrolling');
 t.updateV5Search(guard,guard.searchUntil+.1,.1,t.enemyDefinition('normal'));
 assert.equal(guard.mode,'patrol','finite search cannot pin a hidden player forever');
});

test('R5.64 older V5 search checkpoint without the new fields restores safely',async()=>{
 const {t,state}=await harness();t.startRun();
 const run=t.runRef();
 const guard=t.restoreEnemy({
  x:run.player.x+100,y:run.player.y,homeX:run.player.x+100,homeY:run.player.y,
  kind:'normal',hp:92,mode:'search',phaseUntil:20,lastSeen:3
 });
 const old={...guard};for(const name of ['searchStep','searchUntil','searchPhaseUntil','searchTargetX','searchTargetY','searchAxisX','searchAxisY'])delete old[name];
 run.enemies=[guard];
 const c=t.snapshotRun();
 c.enemies=[old];
 assert.ok(t.validCheckpoint(c));
 state.exploreRun=c;t.resetRun();t.restoreRunIfNeeded();
 const enemy=t.runRef().enemies[0];
 assert.ok(enemy);
 assert.equal(enemy.searchStep,0);
 assert.equal(enemy.searchUntil,20);
 assert.ok(Number.isFinite(enemy.searchTargetX)&&Number.isFinite(enemy.searchTargetY));
});

test('R5.75 immutable B-layout obstacle queries preserve 9 cover props and all escape gates',async()=>{
 const {t,layout}=await harness(()=>.9);t.startRun();
 const r=t.runRef();r.vaultHatchUsed=true;r.vaultSealed=true;r.vaultAlarm=true;
 assert.equal(layout.escapeLaneObjects.length,9);
 assert.equal(layout.escapeNiches.length,5);
 const before=JSON.stringify({lane:layout.escapeLaneObjects,niches:layout.escapeNiches,route:layout.escapeRoute});
 const pallet=layout.escapeLaneObjects.find(o=>o.kind==='pallet');
 const p={x:pallet.x+pallet.w/2,y:pallet.y+pallet.h/2};
 for(let i=0;i<300;i++){
  assert.equal(layout.escapeBarrierSolid(p.x,p.y,12,'cover'),true);
  assert.equal(layout.escapeBarrierSolid(p.x,p.y,12,'strict'),true,'A closes this B-only detour with a shutter');
  layout.visionClear(layout.escapeRoute[0],layout.escapeRoute.at(-1),true,'cover');
  layout.nearestEscapePoint({x:p.x+120,y:p.y+80},17,'cover');
 }
 assert.equal(JSON.stringify({lane:layout.escapeLaneObjects,niches:layout.escapeNiches,route:layout.escapeRoute}),before,'reuse must not mutate layout');
 const source=read('exploration-layout-v5.js');
 assert.match(source,/const escapeCoverBlockers=escapeCoverObjects\.concat\(escapeLaneObjects\)/);
 assert.match(source,/return escapeCoverBlockers\.some/);
});
test('R5.75 heavy sentries can find the real escape corridor in both lockdown variants',async()=>{
 for(const [random,variant] of [[.1,'strict'],[.9,'cover']]){
  const {t,layout}=await harness(()=>random);t.startRun();const r=t.runRef();
  r.enemies=[];r.pendingGuardPosts=[];r.vaultHatchUsed=true;r.vaultSealed=true;r.vaultAlarm=true;
  const start=layout.escapeRoute[0],end=layout.escapeRoute.at(-1);
  const e={x:start.x,y:start.y,homeX:start.x,homeY:start.y,facingX:1,facingY:0};
  const radius=t.enemyDefinition('heavy').radius;
  assert.equal(t.solid(e.x,e.y,radius),false);
  let best=Infinity;
  for(let i=0;i<1900;i++){
   t.enemyMoveTowards(e,end.x,end.y,100,.045,radius);
   assert.equal(t.solid(e.x,e.y,radius),false,'heavy must not cross a shut escape wall');
   best=Math.min(best,Math.hypot(e.x-end.x,e.y-end.y));
   if(best<30)break;
  }
  assert.ok(best<30,variant+' heavy sentry became stuck '+best.toFixed(0)+'px from extraction');
 }
});
test('R5.75 sight-breaking pallet lets patrol route around without moving through cover',async()=>{
 const {t,layout}=await harness(()=>.9);t.startRun();const r=t.runRef();
 r.enemies=[];r.pendingGuardPosts=[];r.vaultHatchUsed=true;r.vaultSealed=true;r.vaultAlarm=true;
 const y=(24+.5)*48,from={x:(38+.5)*48,y},target={x:(40+.5)*48,y};
 assert.equal(layout.visionClear(from,target,true,'cover'),false);
 for(const kind of ['normal','fast','heavy']){
  const radius=t.enemyDefinition(kind).radius;
  const e={x:from.x,y:from.y,homeX:from.x,homeY:from.y,facingX:1,facingY:0};
  let reached=false;
  for(let i=0;i<180;i++){
   t.enemyMoveTowards(e,target.x,target.y,125,.045,radius);
   assert.equal(t.solid(e.x,e.y,radius),false,'AI must not cut through pallet');
   if(Math.hypot(e.x-target.x,e.y-target.y)<28){reached=true;break}
  }
  assert.ok(reached,kind+' must route around the visual/physical pallet');
 }
});
test('R5.74 A/B return path is physically traversable by a full-radius sentry',async()=>{
 for(const [random,variant] of [[.1,'strict'],[.9,'cover']]){
  const {t,layout}=await harness(()=>random);t.startRun();
  const run=t.runRef();run.enemies=[];run.pendingGuardPosts=[];
  run.vaultHatchUsed=true;run.vaultAlarm=true;run.vaultSealed=true;
  assert.equal(run.escapeVariant,variant);
  const route=layout.escapeRoute;
  const start=route[0],end=route.at(-1);
  assert.equal(t.solid(start.x,start.y,12),false);
  assert.equal(t.solid(end.x,end.y,12),false);
  const e={x:start.x,y:start.y,homeX:start.x,homeY:start.y,facingX:1,facingY:0};
  let closest=Infinity;
  for(let step=0;step<2400;step++){
   t.enemyMoveTowards(e,end.x,end.y,125,.045,12);
   assert.equal(t.solid(e.x,e.y,12),false,'navigation must not phase through A/B shutters or physical obstacles');
   closest=Math.min(closest,Math.hypot(e.x-end.x,e.y-end.y));
   if(closest<30)break;
  }
  assert.ok(closest<30,variant+' guard must be able to walk hatch-to-exit, remaining '+closest.toFixed(0)+'px');
 }
});
test('R5.74 B-route hide pockets stay physically accessible from trunk',async()=>{
 const {t,layout}=await harness(()=>.9);t.startRun();const run=t.runRef();
 run.enemies=[];run.pendingGuardPosts=[];run.vaultHatchUsed=true;run.vaultAlarm=true;run.vaultSealed=true;
 for(const niche of layout.escapeNiches){
  assert.equal(t.solid(niche.x,niche.y,12),false,'niche center must hold a full-radius player');
  const trunk={x:niche.x+48,y:niche.y};
  assert.equal(t.solid(trunk.x,trunk.y,12),false,'all five alcoves must have an open trunk entrance');
  const e={x:trunk.x,y:trunk.y,homeX:trunk.x,homeY:trunk.y,facingX:-1,facingY:0};
  for(let step=0;step<40;step++)t.enemyMoveTowards(e,niche.x,niche.y,120,.045,12);
  assert.ok(Math.hypot(e.x-niche.x,e.y-niche.y)<18,'alcove '+niche.cell+' must be entered from the corridor');
  assert.equal(t.solid(e.x,e.y,12),false);
 }
});
test('R5.64 B-only alternating obstacles can genuinely hide the player from a pursuing sentry',async()=>{
 const {t,layout,state}=await harness(()=>.9);
 t.startRun();const run=t.runRef();
 assert.equal(run.escapeVariant,'cover');
 run.enemies=[];run.pendingGuardPosts=[];
 run.hasKeycard=true;run.vaultUnlocked=true;run.vaultEntered=true;run.vaultSealed=true;
 run.player.x=layout.vaultHatch.x;run.player.y=layout.vaultHatch.y;
 assert.equal(t.useVaultInteraction(),true);
 run.enemies=[];run.pendingGuardPosts=[];
 const y=(24+.5)*48;
 const from={x:(38+.5)*48,y},hidden={x:(40+.5)*48,y};
 const obstacle=layout.escapeLaneObjects.find(o=>o.cell===24*48+39);
 assert.ok(obstacle,'central passing lane has an authored pallet blocker');
 assert.equal(layout.solid(from.x,from.y,12),false);
 assert.equal(layout.solid(hidden.x,hidden.y,12),false);
 assert.equal(layout.escapeBarrierSolid(from.x,from.y,12,'cover'),false);
 assert.equal(layout.escapeBarrierSolid(hidden.x,hidden.y,12,'cover'),false);
 assert.equal(layout.visionClear(from,hidden,false),true,'base Tiled corridor does not block sight');
 assert.equal(layout.visionClear(from,hidden,true,'cover'),false,
  'the added B-only physical pallet completely obscures the direct ray');
 run.player.x=hidden.x;run.player.y=hidden.y;
 const guard=t.restoreEnemy({x:from.x,y:from.y,homeX:from.x,homeY:from.y,
  lastX:from.x,lastY:from.y,lastSeen:0,
  kind:'normal',hp:92,mode:'chase',facingX:1,facingY:0,attackAt:999});
 run.enemies=[guard];
 assert.equal(t.facilityCanSeePlayer(guard,run.player,t.enemyDefinition('normal'),true),false,
  'cover blocks the live enemy vision implementation');
 t.updateEnemy(guard,2.7,.1);
 assert.equal(guard.mode,'search','enemy switches to investigating instead of tracking through cover');
 assert.equal(t.stealthSituation().mode,'search','player HUD reports searching, not full detection');
 const c=t.snapshotRun();
 assert.ok(t.validCheckpoint(c),'new search state and B variant are safe to save');
 state.exploreRun=c;t.resetRun();t.restoreRunIfNeeded();
 const resumed=t.runRef();
 assert.equal(resumed.escapeVariant,'cover');
 assert.equal(resumed.enemies[0].mode,'search');
 assert.equal(resumed.enemies[0].searchUntil,guard.searchUntil);
 assert.equal(resumed.vaultHatchUsed,true);
});

test('R5.73 B-route pallet cover distinguishes lost sight from a still-active pursuit',async()=>{
 const {t,layout,state,dom}=await harness(()=>.9);t.startRun();
 const r=t.runRef();r.enemies=[];r.pendingGuardPosts=[];
 r.hasKeycard=true;r.vaultUnlocked=true;r.vaultEntered=true;r.vaultSealed=true;
 r.vaultHatchUsed=true;r.vaultAlarm=true;
 assert.equal(r.escapeVariant,'cover');
 const y=(24+.5)*48,from={x:(38+.5)*48,y},hidden={x:(40+.5)*48,y};
 assert.equal(layout.visionClear(from,hidden,true,'cover'),false);
 const guard=t.restoreEnemy({x:from.x,y:from.y,homeX:from.x,homeY:from.y,
  kind:'normal',hp:92,mode:'chase',lastX:from.x,lastY:from.y,lastSeen:0,
  facingX:1,facingY:0,attackAt:99});
 r.enemies=[guard];r.player.x=from.x;r.player.y=from.y;
 guard.lastSeen=(Date.now()-r.start)/1000;
 assert.equal(t.stealthSituation().mode,'chase','close optical contact is still dangerous');
 r.player.x=hidden.x;r.player.y=hidden.y;
 assert.equal(t.facilityCanSeePlayer(guard,r.player,t.enemyDefinition('normal'),true),false);
 const status=t.stealthSituation();
 assert.equal(status.mode,'evade');assert.equal(status.percent,0);
 assert.match(status.label,/視線切断・追跡残り/);
 const pill={dataset:{}},label={textContent:''};
 dom.set('exp-stealth-status',pill);dom.set('exp-stealth-label',label);
 t.updateHUD(true);assert.equal(pill.dataset.state,'evade');
 assert.match(label.textContent,/視線切断/);
 t.updateEnemy(guard,guard.lastSeen+2.5,.1);
 assert.equal(guard.mode,'search','guard examines last-seen cover instead of tracking hidden player');
 assert.equal(t.stealthSituation().mode,'search');
 const saved=t.snapshotRun();assert.ok(t.validCheckpoint(saved));
 state.exploreRun=saved;t.resetRun();t.restoreRunIfNeeded();
 assert.equal(t.runRef().enemies[0].mode,'search','search persists through checkpoint');
});
test('R5.74 nook optics warn before notice accrues but respect hard pallet cover',async()=>{
 const {t,layout,dom}=await harness(()=>.9);t.startRun();const r=t.runRef();
 r.enemies=[];r.pendingGuardPosts=[];
 r.hasKeycard=true;r.vaultUnlocked=true;r.vaultEntered=true;
 r.vaultHatchUsed=true;r.vaultSealed=true;r.vaultAlarm=true;
 assert.equal(r.escapeVariant,'cover');
 const niche=layout.escapeNiches[0];r.player.x=niche.x;r.player.y=niche.y;
 const e=t.restoreEnemy({x:niche.x+48,y:niche.y,homeX:niche.x+48,homeY:niche.y,
  kind:'normal',hp:92,mode:'patrol',facingX:-1,facingY:0,attackAt:99});
 r.enemies=[e];e.notice=0;
 assert.equal(t.facilityCanSeePlayer(e,r.player,t.enemyDefinition('normal')),true);
 let status=t.stealthSituation();
 assert.equal(status.mode,'notice','nook must not claim clear sight while an enemy directly looks inside');
 assert.match(status.label,/隠れ場所・視線内/);assert.ok(status.percent>=1);
 const pill={dataset:{}},label={textContent:''};dom.set('exp-stealth-status',pill);dom.set('exp-stealth-label',label);
 t.updateHUD(true);assert.equal(pill.dataset.state,'notice');assert.match(label.textContent,/視線内/);
 const y=(24+.5)*48;
 e.x=(38+.5)*48;e.y=y;e.facingX=1;e.facingY=0;
 r.player.x=(40+.5)*48;r.player.y=y;
 assert.equal(t.facilityCanSeePlayer(e,r.player,t.enemyDefinition('normal')),false);
 status=t.stealthSituation();assert.equal(status.mode,'hidden','real pallet LOS break has no false exposure');
 assert.ok(t.validCheckpoint(t.snapshotRun()));
});
test('R5.73 genuine B-route hiding nook reports a location, not free invisibility',async()=>{
 const {t,layout}=await harness(()=>.9);t.startRun();const r=t.runRef();
 r.enemies=[];r.hasKeycard=true;r.vaultUnlocked=true;r.vaultEntered=true;
 r.vaultHatchUsed=true;r.vaultSealed=true;r.vaultAlarm=true;
 r.player.x=layout.escapeNiches[0].x;r.player.y=layout.escapeNiches[0].y;
 assert.equal(t.v5InHidingAlcove(),true);
 assert.equal(t.stealthSituation().mode,'hidden');
 assert.match(t.stealthSituation().label,/隠れ場所・敵の視線なし/);
 const enemy=t.restoreEnemy({x:r.player.x,y:r.player.y,homeX:r.player.x,homeY:r.player.y,
  kind:'normal',hp:92,mode:'chase',facingX:1,facingY:0,attackAt:99});
 r.enemies=[enemy];
 assert.equal(t.stealthSituation().mode,'chase','a guard in the nook overrides the hiding label');
 enemy.mode='search';enemy.searchUntil=(Date.now()-r.start)/1000+4;
 assert.equal(t.stealthSituation().mode,'notice','a guard physically inside the nook can still see the player');
 enemy.x+=400; // Outside the V5 sight range: real last-seen investigation.
 assert.equal(t.stealthSituation().mode,'search');
 assert.match(t.stealthSituation().label,/隠れ場所・残り/);
 assert.ok(t.validCheckpoint(t.snapshotRun()),'hiding UI adds no save fields');
});
test('R5.65 V5 warnings become readable without retuning V3/V4, loot or player speed',async()=>{
 const {t}=await harness();t.startRun();const run=t.runRef();
 const normal=t.enemyDefinition('normal'),fast=t.enemyDefinition('fast'),heavy=t.enemyDefinition('heavy');
 assert.equal(normal.windup,.76);assert.equal(fast.windup,.57);assert.equal(heavy.windup,1.28);
 assert.equal(normal.cooldown,1.80);assert.equal(fast.cooldown,1.90);assert.equal(heavy.cooldown,3.00);
 assert.ok(normal.windup>fast.windup,'fast guards remain faster than standard ones');
 assert.ok(fast.windup>=.55,'fast lethal hit is visible long enough to react on mobile');
 assert.equal(run.duration,300,'five-minute time limit unchanged');
 assert.equal(t.carrySpeedFactor([],run.stats.weightLimit),1,'empty bag has no extra movement penalty');
 assert.equal(t.facilityNoticeThreshold(),.48,'existing hide/detect response preserved');
 run.mapVersion=4;
 assert.equal(t.enemyDefinition('normal').windup,.58);
 assert.equal(t.enemyDefinition('fast').windup,.43);
 assert.equal(t.enemyDefinition('heavy').windup,1.12);
});

test('R5.65 chasing sentry does not initiate a melee telegraph while looking away',async()=>{
 const {t,layout}=await harness();t.startRun();const run=t.runRef();
 const post=layout.guardPosts.find(g=>g.id==='tiled-guard-15');
 const enemy=t.restoreEnemy({x:post.x,y:post.y,homeX:post.x,homeY:post.y,kind:'normal',
  hp:92,mode:'chase',facingX:0,facingY:-1,lastX:post.x,lastY:post.y+46,lastSeen:0,attackAt:0});
 run.enemies=[enemy];run.player.x=post.x;run.player.y=post.y+46;
 assert.equal(layout.visionClear(enemy,run.player),true,'open mandatory corridor');
 assert.equal(t.facilityCanSeePlayer(enemy,run.player,t.enemyDefinition('normal'),true),false,
  'behind the guard and outside the very close 40px alert radius');
 t.updateEnemy(enemy,1,.08);
 assert.notEqual(enemy.mode,'windup','mere unoccluded proximity does not trigger unfair blindside');
 enemy.facingX=0;enemy.facingY=1;
 t.updateEnemy(enemy,1.1,.08);
 assert.equal(enemy.mode,'windup','guard facing a visible player enters warning state');
 assert.equal(enemy.phaseUntil,1.1+.76,'V5 normal telegraph lasts the full visible interval');
});

test('R5.65 an accurately timed manual hit interrupts a normal windup with meaningful recovery',async()=>{
 const {t,layout}=await harness();t.startRun();const run=t.runRef();
 const post=layout.guardPosts.find(g=>g.id==='tiled-guard-15');
 run.player.x=post.x;run.player.y=post.y+34;run.facing={x:0,y:-1};
 const guard=t.restoreEnemy({x:post.x,y:post.y,homeX:post.x,homeY:post.y,
  kind:'normal',hp:92,mode:'windup',phaseUntil:1.76,attackAt:0,staggerResistUntil:0,
  facingX:0,facingY:1,aimX:0,aimY:1});
 run.enemies=[guard];run.attackAt=0;
 assert.ok(layout.visionClear(run.player,guard));
 assert.equal(t.performAttack(true,1),true,'manual strike works during a warning');
 assert.equal(guard.mode,'recover','player interrupts standard enemy strike');
 assert.equal(guard.phaseUntil,1.52,'V5 recovery is longer than previous .36s');
 assert.ok(guard.attackAt>=2.10,'attack interruption grants a larger reposition window');
 assert.ok(guard.hp>0&&guard.hp<92,'damage actually applied');
 assert.ok(t.validCheckpoint(t.snapshotRun()),'interrupted attack persists in saved raid');
});

test('R5.65 two attacking guards are dangerous, but a third cannot start a simultaneous windup',async()=>{
 const {t,layout}=await harness();t.startRun();const run=t.runRef();
 const post=layout.guardPosts.find(g=>g.id==='tiled-guard-15');
 run.player.x=post.x;run.player.y=post.y+30;
 run.enemies=[-8,0,8].map(dx=>t.restoreEnemy({
  x:post.x+dx,y:post.y,homeX:post.x+dx,homeY:post.y,
  kind:'normal',hp:92,mode:'chase',lastSeen:0,lastX:run.player.x,
  lastY:run.player.y,facingX:0,facingY:1,attackAt:0
 }));
 for(const e of run.enemies)t.updateEnemy(e,1,.04);
 assert.equal(run.enemies.filter(e=>e.mode==='windup').length,2,
  'only two telegraphs can be active; third enemy waits/positions');
 assert.ok(t.validCheckpoint(t.snapshotRun()),'multiple engaged guards checkpoint safely');
});

test('R5.65 a dodged melee warning avoids damage, while armor preserves the two-hit rule',async()=>{
 const {t,layout}=await harness();t.startRun();const run=t.runRef();
 const post=layout.guardPosts.find(g=>g.id==='tiled-guard-15');
 const enemy=t.restoreEnemy({x:post.x,y:post.y,homeX:post.x,homeY:post.y,
  kind:'normal',hp:92,mode:'windup',aimX:0,aimY:1});
 run.enemies=[enemy];run.player.x=post.x;run.player.y=post.y+34;
 const maxHp=run.stats.maxHp;assert.equal(maxHp,100);
 assert.equal(t.enemyHitPlayer(enemy,t.enemyDefinition('normal'),run.player),true,
  'unarmored raider dies to a clean hit as originally intended');
 assert.equal(run.status,'lost');
 const {t:t2,layout:l2}=await harness();t2.startRun();const r2=t2.runRef();
 const p=l2.guardPosts.find(g=>g.id==='tiled-guard-15');
 const e=t2.restoreEnemy({x:p.x,y:p.y,homeX:p.x,homeY:p.y,
  kind:'normal',hp:92,mode:'windup',aimX:0,aimY:1});
 r2.enemies=[e];r2.player.x=p.x;r2.player.y=p.y+34;
 r2.stats.defense=8;
 assert.equal(t2.enemyHitPlayer(e,t2.enemyDefinition('normal'),r2.player),true);
 assert.equal(r2.status,'playing','basic armor survives first strike');
 assert.ok(r2.player.hp>0&&r2.player.hp<r2.stats.maxHp);
 r2.player.invuln=0;
 assert.equal(t2.enemyHitPlayer(e,t2.enemyDefinition('normal'),r2.player),true);
 assert.equal(r2.status,'lost','second clean strike remains fatal');
});

test('R5.68 V5 knife pierces heavy without replacing existing equipment UIDs or save format',async()=>{
 const {t,layout,state}=await harness();
 const knife=Equipment.items.find(x=>x.name==='投げナイフ');
 state.inv=[{uid:71,id:knife.id,q:1,locked:false}];
 state.exploreEquip={weapon:71};
 t.startRun();const run=t.runRef(),post=layout.guardPosts.find(g=>g.id==='tiled-guard-15');
 run.player.x=post.x;run.player.y=post.y+34;run.facing={x:0,y:-1};
 const enemy=t.restoreEnemy({x:post.x,y:post.y,homeX:post.x,homeY:post.y,
  kind:'heavy',hp:175,mode:'patrol',attackAt:99});
 run.enemies=[enemy];run.attackAt=0;
 assert.ok(layout.visionClear(run.player,enemy));
 const profile=run.stats.weapons[0],base=Combat.hitDamage(profile.attack,profile.style,'heavy');
 assert.equal(profile.effect,'pierce');
 assert.equal(t.performAttack(true,1),true);
 assert.equal(enemy.hp,175-Combat.equipmentDamage(base,profile,'heavy',5));
 const saved=t.snapshotRun();
 assert.ok(t.validCheckpoint(saved),'pierce needs no new save fields');
 assert.equal(saved.stats.weapons[0].uid,71);
});
test('R5.66 V5 cargo risk is measurable and progressively slows heavy valuables without touching V4',async()=>{
 const {t}=await harness();t.startRun();const run=t.runRef();
 const item={id:'ITM-09000',q:0},rows=n=>Array.from({length:n},(_,i)=>({...item,tid:i+1}));
 const factors=[0,8,10,12,13,14,16,20].map(n=>t.carrySpeedFactor(rows(n),12));
 assert.deepEqual(factors.map(v=>Math.round(v*100)),[100,100,93,84,72,60,36,35]);
 for(let i=1;i<factors.length;i++)assert.ok(factors[i]<=factors[i-1],'more kg never increases V5 speed');
 run.loot=rows(16);run.lootSerial=17;
 const risk=t.v5CargoRisk();
 assert.equal(risk.weight,160);assert.equal(risk.limit,120);assert.equal(risk.over,40);
 assert.equal(risk.pct,36);assert.equal(risk.grade,'危険な重量超過');
 assert.match(risk.text,/4\.0kg超過/);
 assert.ok(t.validCheckpoint(t.snapshotRun()),'overweight loot uses unchanged checkpoint format');
 const restored=t.snapshotRun();
 assert.equal(restored.loot.length,16);
 run.mapVersion=4;
 assert.equal(t.carrySpeedFactor(rows(16),12),.76,'V4 is not affected by new V5 curve');
});

test('R5.71 hypothetical loot preview shows true post-pickup lower bound without mutation',async()=>{
 const {t,layout}=await harness();t.startRun();const run=t.runRef();
 const rows=n=>Array.from({length:n},(_,i)=>({id:'ITM-09000',q:0,tid:i+1}));
 run.loot=rows(8);run.lootSerial=9;run.enemies=[];
 run.player.x=layout.start.x;run.player.y=layout.start.y;
 const sealed=JSON.stringify(run.containers),original=JSON.stringify(run.loot);
 const before=t.v5ReturnRisk(),projected=t.v5ReturnRisk(rows(16));
 assert.ok(projected.straightSeconds>before.straightSeconds,
  'carrying 16kg requires strictly more straight-line travel time than 8kg');
 assert.equal(projected.cargo.pct,36);
 assert.equal(JSON.stringify(run.containers),sealed,'preview must not re-roll sealed contents');
 assert.equal(JSON.stringify(run.loot),original,'preview must never collect loot or change risk UIDs');
 assert.ok(t.validCheckpoint(t.snapshotRun()),'hypothetical preview adds no save fields');
});
test('R5.71 cache preview explains value per kg, return time and urgency',async()=>{
 const {t}=await harness();t.startRun();const run=t.runRef();
 const c=run.containers.find(row=>row.contents.length);
 run.enemies=[];run.player.x=c.x;run.player.y=c.y;
 run.loot=Array.from({length:10},(_,i)=>({id:'ITM-09000',q:0,tid:i+1}));
 run.lootSerial=11;
 const sealed=JSON.stringify(c.contents);
 run.start=Date.now()-(run.duration-28)*1000;
 t.openContainer();assert.equal(run.paused,true);
 const panel=t.pausePanel();
 assert.match(panel,/価値\/kg/);
 assert.match(panel,/帰還の直線下限 \d+秒以上/);
 assert.match(panel,/今より\+?\d+秒/);
 assert.match(panel,/data-risk="urgent"/);
 assert.match(panel,/帰還優先/);
 assert.match(panel,/1Fの帰還下限は出口までの直線距離/);
 assert.match(panel,/敵の巡回・戦闘・曲がり角での操作時間は含みません/);
 assert.equal(JSON.stringify(c.contents),sealed,'decision aid does not alter secured loot');
 assert.ok(t.validCheckpoint(t.snapshotRun()));
});
test('R5.66 pickup choices disclose post-pickup speed, capacity and real cargo risk without reroll',async()=>{
 const {t}=await harness();t.startRun();const run=t.runRef();
 const c=run.containers.find(c=>c.contents.length);assert.ok(c);
 run.enemies=[];run.loot=[];run.player.x=c.x;run.player.y=c.y;
 const locked=JSON.stringify(c.contents);
 t.openContainer();assert.equal(run.paused,true);
 const panel=t.pausePanel();
 assert.match(panel,/現在の荷重：軽量・移動100%/);
 assert.match(panel,/回収後.*残容量/);
 assert.equal(JSON.stringify(c.contents),locked,'opening preview must never reroll sealed item contents');
 const chosen=c.contents[0];
 t.takeContainerItem({dataset:{container:c.id,i:'0'}});
 assert.equal(run.loot.length,1);assert.equal(run.loot[0].id,chosen.id);
 assert.ok(t.validCheckpoint(t.snapshotRun()),'pickup remains atomic and resumable');
});

test('R5.66 retreat indicator identifies minimum straight-line time, not a false routed ETA',async()=>{
 const {t,layout}=await harness();t.startRun();const run=t.runRef();
 run.enemies=[];run.player.x=layout.start.x;run.player.y=layout.start.y;
 const initial=t.v5ReturnRisk();
 assert.ok(initial.straightSeconds>0);
 assert.equal(initial.urgent,false,'full raid starts with breathing room');
 assert.match(initial.text,/出口まで直線最短\d+秒以上/);
 run.loot=Array.from({length:16},(_,i)=>({id:'ITM-09000',q:0,tid:i+1}));
 run.lootSerial=17;
 const heavy=t.v5ReturnRisk();
 assert.ok(heavy.straightSeconds>initial.straightSeconds,'same distance takes longer under heavy load');
 // The game timer is authoritative; this estimate must not extend it.
 run.start=Date.now()-(run.duration-28)*1000;
 const urgent=t.v5ReturnRisk();
 assert.equal(urgent.urgent,true);
 assert.match(urgent.text,/帰還を優先/);
 run.paused=true;run.pausedAt=Date.now();
 assert.match(t.pausePanel(),/直線最短は経路・戦闘を含まない下限/);
 assert.ok(t.validCheckpoint(t.snapshotRun()));
});

test('R5.66 protecting or dropping loot does not fabricate extra inventory value or undo sealed reward IDs',async()=>{
 const {t,gameWindow}=await harness();t.startRun();const run=t.runRef();
 run.loot=[
  {id:'ITM-09000',q:0,tid:1},
  {id:'ITM-00001',q:1,tid:2},
  {id:'ITM-00002',q:0,tid:3}
 ];run.lootSerial=4;run.safeIds=[2];
 const before=t.lootSummary(),value=t.lootBaseValue(run.loot[1]);
 assert.equal(before.secured,value);
 assert.equal(t.v5CargoRisk().weight,t.lootSummary().weight);
 const ordinaryDrop={dataset:{explore:'drop',i:'0'}};
 gameWindow.explorationAction(ordinaryDrop);
 assert.equal(run.loot.length,3,'confirmation prompt has no inventory effect');
 gameWindow.explorationAction(ordinaryDrop);
 assert.equal(run.loot.length,2);
 assert.deepEqual(run.loot.map(x=>x.tid),[2,3],'surviving loot IDs are not reassigned');
 assert.equal(t.lootSummary().secured,value);
 assert.ok(t.v5CargoRisk().weight<before.weight,'drop actually reduces burden');
 assert.ok(t.validCheckpoint(t.snapshotRun()));
});

test('R5.67 alarm visual depends only on the existing saved hatch state, not a new timer or random flag',async()=>{
 const {t,state,layout}=await harness(()=>.9);
 t.startRun();const run=t.runRef();
 assert.deepEqual(t.v5AlarmVisual(0,false),{alarm:false,pulse:0});
 assert.deepEqual(t.v5AlarmVisual(0,true),{alarm:false,pulse:0});
 const before=t.snapshotRun();
 assert.equal(before.vaultAlarm,false);
 run.hasKeycard=true;run.vaultUnlocked=true;run.vaultEntered=true;run.vaultSealed=true;
 run.player.x=layout.vaultHatch.x;run.player.y=layout.vaultHatch.y;
 assert.equal(t.useVaultInteraction(),true,'real authored hatch enables actual security lockdown');
 assert.equal(run.vaultAlarm,true);
 const first=t.v5AlarmVisual(.2,false),later=t.v5AlarmVisual(1.6,false);
 assert.equal(first.alarm,true);assert.equal(later.alarm,true);
 assert.ok(first.pulse>=0&&first.pulse<=1&&later.pulse>=0&&later.pulse<=1);
 assert.notEqual(first.pulse,later.pulse,'active raid time determines modest breathing effect');
 assert.deepEqual(t.v5AlarmVisual(.2,true),{alarm:true,pulse:.5});
 assert.deepEqual(t.v5AlarmVisual(1.6,true),{alarm:true,pulse:.5},
  'reduced motion uses steady alarm, no flashing');
 const saved=t.snapshotRun();
 assert.ok(t.validCheckpoint(saved));
 assert.equal(saved.vaultAlarm,true);
 assert.equal(saved.alarmPulse,undefined,'visual-only state does not pollute checkpoints');
 state.exploreRun=saved;t.resetRun();t.restoreRunIfNeeded();
 assert.equal(t.runRef().vaultAlarm,true,'restored raid retains its real alarm state');
 assert.equal(t.v5AlarmVisual(.5,true).pulse,.5);
});

test('R5.67 camera passes alarm lighting only to V5 map before sight cones and entities',async()=>{
 const source=read('exploration.js'),layout=read('exploration-layout-v5.js'),css=read('exploration.css');
 assert.match(source,/mapFor\(5\)\.drawScene\(ctx,ox,oy,v5AlarmVisual\(\)\)/,
  'V5 receives its actual alarm lighting state');
 assert.ok(layout.includes('model.drawAmbience(ctx,cam,SCALE,false,{...visual,hideZoneBanners:true});'),
  'single actual Tiled lighting layer reads the state');
 assert.ok(source.indexOf('drawFacilityVision(ox,oy,w,h);')>source.indexOf('drawVaultMarkers(ox,oy,w,h);'));
 assert.match(css,/#exp-vault-stage\[data-alarm="true"\]/,
  'alarm state remains legible in HUD as an additional nonblocking signal');
 assert.match(css,/@media\(prefers-reduced-motion:reduce\)[^{]*\{[^}]*animation:none/,
  'alarm warning respects reduced motion');
});


test('R6.00 V5 confirmed detection alerts only the nearest visible idle ally to search',async()=>{
 const {t,layout}=await harness();t.startRun();
 const run=t.runRef(),post=layout.guardPosts.find(p=>p.id==='tiled-guard-15');
 const make=(dy,facingY=1)=>t.restoreEnemy({
  x:post.x,y:post.y+dy,homeX:post.x,y:post.y+dy,
  kind:'normal',hp:t.enemyDefinition('normal').hp,mode:'patrol',
  facingX:0,facingY,patrolUntil:100,attackAt:99
 });
 const spotter=make(0,1),first=make(32,-1),second=make(64,-1);
 const target={x:post.x,y:post.y+96};
 for(const e of [spotter,first,second]){
  assert.equal(layout.solid(e.x,e.y,12),false,'guard is on real passable floor');
 }
 assert.equal(layout.visionClear(spotter,target),true,'spotter has optical contact');
 assert.equal(layout.visionClear(spotter,first),true,'ally is in the same open corridor');
 run.enemies=[spotter,first,second];
 run.player.x=target.x;run.player.y=target.y;
 // Recognition still needs the ORIGINAL 0.48s of sustained visual contact.
 for(let i=0;i<4;i++)t.updateEnemy(spotter,1+i*.1,.1);
 assert.equal(spotter.mode,'patrol','a brief glimpse cannot activate backup');
 assert.equal(first.mode,'patrol','no relay before confirmed sighting');
 t.updateEnemy(spotter,1.4,.1);
 assert.equal(spotter.mode,'alert','confirmed spotting has the original state transition');
 assert.equal(first.mode,'search','nearest ally investigates instead of magically chasing');
 assert.equal(second.mode,'patrol','one detection does not mobilize a whole squad');
 assert.equal(first.searchStep,0);
 assert.equal(first.lastX,target.x);assert.equal(first.lastY,target.y);
 assert.ok(first.searchUntil>1.4&&first.searchUntil<=10.4,'search has a finite deadline');
 assert.ok(t.validCheckpoint(t.snapshotRun()),'existing checkpoint contract is unchanged');
 // Sharing cannot happen again for the same already-alerted spotter.
 t.updateEnemy(spotter,1.5,.1);
 assert.equal(second.mode,'patrol');
});

test('R6.00 V5 guards cannot relay sightings through walls or beyond the local range',async()=>{
 const {t,layout}=await harness();t.startRun();
 const run=t.runRef(),post=layout.guardPosts.find(p=>p.id==='tiled-guard-15');
 const make=(point)=>t.restoreEnemy({
  ...point,homeX:point.x,homeY:point.y,
  kind:'normal',hp:t.enemyDefinition('normal').hp,
  mode:'patrol',facingX:0,facingY:1,patrolUntil:100,attackAt:99
 });
 const spotter=make({x:post.x,y:post.y});
 const player={x:post.x,y:post.y+96};
 assert.equal(layout.visionClear(spotter,player),true);
 let blocked=null;
 for(let dy=-168;dy<=168&&!blocked;dy+=12)for(let dx=-168;dx<=168;dx+=12){
  const point={x:post.x+dx,y:post.y+dy};
  const d=Math.hypot(dx,dy);
  if(d<38||d>180||layout.solid(point.x,point.y,12))continue;
  if(!layout.visionClear(spotter,point)){blocked=point;break}
 }
 assert.ok(blocked,'real Tiled facility has a nearby walkable area behind a wall');
 const hiddenAlly=make(blocked);
 const distantAlly=make({x:post.x,y:post.y+228});
 assert.ok(!layout.solid(distantAlly.x,distantAlly.y,12),'distant ally stands in an actual hallway');
 assert.equal(layout.visionClear(spotter,distantAlly),true);
 run.enemies=[spotter,hiddenAlly,distantAlly];
 run.player.x=player.x;run.player.y=player.y;
 for(let i=0;i<5;i++)t.updateEnemy(spotter,1+i*.1,.1);
 assert.equal(spotter.mode,'alert');
 assert.equal(hiddenAlly.mode,'patrol','wall prevents transmitting the sighting');
 assert.equal(distantAlly.mode,'patrol','local support cannot turn into map-wide alarm');
});

test('R6.01 V5 manual misses show feedback without inventing hits, loot or save fields',async()=>{
 const {t}=await harness();t.startRun();
 const r=t.runRef(),before=t.snapshotRun();
 r.enemies=[];r.attackAt=0;r.damageTexts=[];r.facing={x:1,y:0};
 assert.equal(t.performAttack(true,1),true,'manual attack is valid even if no target is present');
 assert.equal(r.lastAttackHits,0);
 assert.equal(r.damageTexts.length,1);
 assert.equal(r.damageTexts[0].miss,true);
 assert.equal(r.damageTexts[0].color,'#c4c9be');
 assert.equal(r.attackAt,1+Combat.styleFor('unarmed').cooldown,'miss still consumes cooldown');
 assert.equal(r.attackCycle,Combat.styleFor('unarmed').cooldown);
 const saved=t.snapshotRun();
 assert.ok(t.validCheckpoint(saved));
 assert.equal(saved.loot.length,before.loot.length);
 assert.equal(saved.kills,before.kills);
 assert.equal('damageTexts' in saved,false,'transient hit feedback never becomes save data');
 assert.equal('attackCycle' in saved,false,'readiness indicator does not alter checkpoints');
 r.mapVersion=4;r.attackAt=0;r.damageTexts=[];
 assert.equal(t.performAttack(true,2),true);
 assert.equal(r.damageTexts.length,0,'V4 has no new miss text');
});

test('R6.01 V5 weapon families show real status, advantage and defeat without changing combat formula',async()=>{
 const {t,layout}=await harness();t.startRun();
 const r=t.runRef(),post=layout.guardPosts.find(g=>g.id==='tiled-guard-15');
 r.player.x=post.x;r.player.y=post.y+40;r.facing={x:0,y:-1};
 const make=(kind,hp)=>t.restoreEnemy({
  x:post.x,y:post.y,homeX:post.x,homeY:post.y,
  kind,hp,mode:'patrol',attackAt:99
 });
 assert.equal(layout.visionClear({x:r.player.x,y:r.player.y},{x:post.x,y:post.y}),true);
 r.stats.weapons[0]={uid:0,name:'チェーン',style:'whip',attack:20};
 const normal=make('normal',92);r.enemies=[normal];r.attackAt=0;
 assert.equal(t.performAttack(true,1),true);
 const expected=Combat.hitDamage(20,'whip','normal');
 assert.equal(normal.hp,92-expected,'damage matches the established weapon calculation');
 assert.equal(r.damageTexts.at(-1).value,expected);
 assert.equal(r.damageTexts.at(-1).impactStyle,'whip');
 assert.equal(r.damageTexts.at(-1).statusText,'鈍足','the true applied status is shown');
 assert.equal(r.damageTexts.at(-1).finisher,false);
 assert.ok(normal.slowUntil>1,'the visual label describes a real gameplay effect');
 r.stats.weapons[0]={uid:0,name:'釘バット',style:'strike',attack:20};
 const heavy=make('heavy',175);r.enemies=[heavy];r.attackAt=0;
 assert.equal(t.performAttack(true,2),true);
 assert.equal(heavy.hp,175-Combat.hitDamage(20,'strike','heavy'));
 assert.equal(r.damageTexts.at(-1).advantage,true,'heavy affinity uses actual damage advantage');
 assert.equal(r.damageTexts.at(-1).impactStyle,'strike');
 const doomed=make('normal',8);r.enemies=[doomed];r.attackAt=0;
 const kills=r.kills;
 assert.equal(t.performAttack(true,3),true);
 assert.equal(r.damageTexts.at(-1).finisher,true);
 assert.equal(r.kills,kills+1);
 assert.equal(r.enemies.length,0);
 assert.ok(t.validCheckpoint(t.snapshotRun()),'all combat changes fit existing save format');
});

test('R6.01 V5 attack button shows weapon identity and real cooldown while remaining tappable',async()=>{
 const {t,dom}=await harness();t.startRun();const r=t.runRef();
 const attack={dataset:{},style:{setProperty(name,value){this[name]=value}},
  setAttribute(name,value){this[name]=value},title:''};
 dom.set('exp-attack',attack);
 r.stats.weapons[0]={uid:0,name:'竹刀',style:'rapid',attack:15};
 r.attackAt=2;r.attackCycle=.30;r.manualAttack=true;
 t.updateHUD(true);
 assert.equal(attack.dataset.weaponStyle,'rapid');
 assert.equal(attack.dataset.recharging,'true');
 assert.equal(attack.dataset.queued,'true','the pending manual strike is shown');
 assert.equal(attack.style['--exp-attack-charge'],'0%');
 assert.match(attack.title,/射程49px・1体・間隔0\.30秒/);
 r.attackAt=0;r.manualAttack=false;
 t.updateHUD(true);
 assert.equal(attack.dataset.recharging,'false');
 assert.equal(attack.dataset.queued,'false');
 assert.equal(attack.style['--exp-attack-charge'],'100%');
 const css=read('exploration.css');
 assert.match(css,/R6\.01 V5 weapon feedback/);
 assert.match(css,/\.exp-v5-bottomdock \.exp-action-grid #exp-attack::after/);
 assert.match(css,/prefers-reduced-motion:reduce/);
 assert.ok(!css.includes('#exp-attack:disabled{'),'the feedback does not disable queued attacks');
 assert.ok(read('index.html').includes('exploration.js?v=R6.28'));
 assert.ok(read('index.html').includes('exploration.css?v=R6.28'));
});

test('R6.02 authored room ledger exposes only grade/location, stays read-only, and updates after pickup',async()=>{
 const {t,layout}=await harness(()=>.99);t.startRun();
 const run=t.runRef();run.enemies=[];
 const before=JSON.stringify(run.containers),rows=t.v5RoomSupplyLedger(layout);
 assert.equal(rows.length,layout.themeZones.length,'all nine authored zones are represented');
 assert.equal(rows.length,9);
 assert.equal(rows.reduce((n,v)=>n+v.unopened,0),11,'all eleven caches start unsearched');
 assert.equal(rows.find(v=>v.name==='北西書庫').tierCounts.high,2);
 assert.equal(rows.find(v=>v.name==='最上位金庫').tierCounts.ultra,2);
 assert.equal(rows.find(v=>v.name==='脱出検問').unopened,0);
 const info=t.v5RoomLedgerHTML(layout);
 assert.match(info,/区画別の探索台帳/);
 assert.match(info,/未調査 11か所/);
 assert.match(info,/未開封の中身やレア確定数は分かりません/);
 assert.doesNotMatch(info,/ITM-\d{5}/,'ledger does not leak sealed item IDs');
 assert.equal(JSON.stringify(run.containers),before,'scouting cannot change the sealed inventory');
 assert.match(t.mapPanel(),/exp-v5-room-ledger/,'actual in-raid detailed map carries the ledger');
 const cache=run.containers.find(c=>c.contents.length>=2);
 assert.ok(cache,'authored map has a multi-item cache');
 const room=layout.themeAt(cache),previous=t.v5RoomSupplyLedger(layout).find(v=>v.name===room);
 run.player.x=cache.x;run.player.y=cache.y;
 t.openContainer();assert.equal(run.paused,true);
 assert.match(t.pausePanel(),/この区画：未調査/,'the cache dialog shows area progress');
 t.takeContainerItem({dataset:{container:cache.id,i:'0'}});
 const next=t.v5RoomSupplyLedger(layout).find(v=>v.name===room);
 assert.equal(next.unopened,previous.unopened-1);
 assert.equal(next.openedWithLoot,previous.openedWithLoot+1);
 assert.equal(next.tierCounts[layout.supplyTierForContainer(cache)],
  previous.tierCounts[layout.supplyTierForContainer(cache)]-1);
 assert.ok(t.validCheckpoint(t.snapshotRun()));
});

test('R6.02 batch pickup previews burden, preserves all sealed outcomes and cannot collect twice',async()=>{
 const {t,layout,state}=await harness(()=>.99);t.startRun();
 const run=t.runRef();run.enemies=[];
 const cache=run.containers.find(c=>c.contents.length>=2);
 assert.ok(cache);run.player.x=cache.x;run.player.y=cache.y;
 const beforeRewards=cache.contents.map(v=>({...v}));
 const count=beforeRewards.length,oldSerial=run.lootSerial,oldLoot=run.loot.length;
 const allSealed=JSON.stringify(run.containers);
 t.openContainer();assert.equal(run.paused,true);
 const modal=t.pausePanel();
 assert.match(modal,/data-explore="loot-take-all"/);
 assert.match(modal,/まとめて取る/);
 assert.match(modal,/出口まで直線下限/);
 assert.match(modal,/移動速度/);
 assert.equal(JSON.stringify(run.containers),allSealed,'preview cannot reroll sealed rewards');
 t.takeAllContainerItems({dataset:{container:cache.id}});
 assert.equal(cache.contents.length,0);
 assert.equal(cache.opened,true);
 assert.deepEqual(run.loot.slice(oldLoot).map(v=>({id:v.id,q:v.q})),beforeRewards.map(v=>({id:v.id,q:v.q})));
 assert.deepEqual(run.loot.slice(oldLoot).map(v=>v.tid),Array.from({length:count},(_,i)=>oldSerial+i));
 assert.equal(run.lootSerial,oldSerial+count);
 assert.equal(run.paused,true,'the cache dialog stays paused until the user closes it');
 assert.equal(run.safeIds.length,0,'bulk collection does not silently protect items');
 assert.ok(t.validCheckpoint(t.snapshotRun()));
 t.takeAllContainerItems({dataset:{container:cache.id}});
 assert.equal(run.loot.length,oldLoot+count,'repeat taps cannot duplicate rewards');
 t.closeContainer();
 const saved=t.snapshotRun();assert.ok(t.validCheckpoint(saved));
 state.exploreRun=saved;t.resetRun();t.restoreRunIfNeeded();
 const restored=t.runRef();
 assert.deepEqual(restored.loot.map(v=>({id:v.id,q:v.q,tid:v.tid})),
  run.loot.map(v=>({id:v.id,q:v.q,tid:v.tid})), 'reload preserves the exact set of collected items');
 assert.equal(restored.containers.find(v=>v.id===cache.id).contents.length,0);
 assert.ok(t.validCheckpoint(t.snapshotRun()));
});

test('R6.02 take-all ignores wrong cache, unpaused state and legacy maps',async()=>{
 const {t}=await harness(()=>.99);t.startRun();
 const run=t.runRef();run.enemies=[];
 const cache=run.containers.find(c=>c.contents.length>=2);
 assert.ok(cache);run.player.x=cache.x;run.player.y=cache.y;
 const before=JSON.stringify(run.containers),lootBefore=JSON.stringify(run.loot);
 t.takeAllContainerItems({dataset:{container:cache.id}});
 assert.equal(JSON.stringify(run.containers),before,'cannot loot without opening the box');
 t.openContainer();assert.equal(run.paused,true);
 t.takeAllContainerItems({dataset:{container:'wrong-cache'}});
 assert.equal(JSON.stringify(run.containers),before,'cannot loot an unrelated box');
 run.mapVersion=4;
 t.takeAllContainerItems({dataset:{container:cache.id}});
 assert.equal(JSON.stringify(run.containers),before,'V4 cannot use the V5 batch action');
 assert.equal(JSON.stringify(run.loot),lootBefore);
 run.mapVersion=5;
 const css=read('exploration.css'),html=read('index.html');
 assert.match(css,/exp-v5-room-ledger-list/);
 assert.match(css,/exp-container-batch button/);
 assert.match(html,/exploration\.js\?v=R6\.28/);
 assert.match(html,/exploration\.css\?v=R6\.28/);
 assert.match(read('exploration.js'),/if\(type==='loot-take-all'\)/,'the real UI action is routed');
});

test('R6.02 room ledger reads only authored grades, never the sealed reward identity',async()=>{
 const {t,layout}=await harness(()=>.99);t.startRun();
 const r=t.runRef(),before=JSON.stringify(r.containers);
 const ledger=t.v5RoomSupplyLedger();
 assert.equal(ledger.length,9,'all nine Tiled themes are represented, even with no loot');
 assert.equal(ledger.reduce((sum,zone)=>sum+zone.unopened,0),11,'11 authored unopened caches');
 const archive=ledger.find(row=>row.name==='北西書庫');
 const vault=ledger.find(row=>row.name==='最上位金庫');
 const checkpoint=ledger.find(row=>row.name==='脱出検問');
 assert.equal(archive.unopened,2);
 assert.equal(archive.tierCounts.high,2);
 assert.equal(vault.unopened,2);
 assert.equal(vault.tierCounts.ultra,2);
 assert.equal(checkpoint.unopened,0,'empty extraction checkpoint remains shown');
 assert.ok(!JSON.stringify(ledger).includes('ITM-'));
 assert.ok(!t.v5RoomLedgerHTML(layout).includes('古代の剣'));
 assert.equal(JSON.stringify(r.containers),before,'scouting is read-only');
 const map=t.mapPanel();
 assert.match(map,/区画別の探索台帳/);
 assert.match(map,/未調査 11か所/);
 assert.match(map,/紫 2/);
 assert.match(map,/赤金 2/);
 const originalContents=r.containers[0].contents;
 r.containers[0].contents=[{id:'ITM-00001',q:0}];
 assert.deepEqual(t.v5RoomSupplyLedger(),ledger,'grade ledger cannot reveal sealed identity');
 r.containers[0].contents=originalContents;
 assert.ok(t.validCheckpoint(t.snapshotRun()));
});

test('R6.02 one-tap collection uses sealed cache exactly once, then resumes without duplicate loot',async()=>{
 const {t,layout,state}=await harness(()=>.99);t.startRun();
 const r=t.runRef();r.enemies=[];
 const c=r.containers.find(v=>v.contents.length>=2);
 assert.ok(c,'a real authored cache has multiple sealed items');
 const contents=JSON.parse(JSON.stringify(c.contents));
 const initialSerial=r.lootSerial;
 const initialCount=r.loot.length;
 r.player.x=c.x;r.player.y=c.y;
 t.openContainer();
 assert.equal(r.paused,true);
 const popup=t.pausePanel();
 assert.match(popup,/data-explore="loot-take-all"/);
 assert.match(popup,/回収後/);
 assert.match(popup,/出口まで直線下限/);
 assert.match(popup,/詳細地図の探索台帳/);
 assert.deepEqual(c.contents,contents,'opening still does not reroll any rewards');
 t.takeAllContainerItems({dataset:{container:c.id}});
 assert.equal(c.contents.length,0,'all remaining sealed contents removed together');
 assert.equal(c.opened,true);
 assert.equal(r.loot.length,initialCount+contents.length);
 assert.equal(r.lootSerial,initialSerial+contents.length);
 assert.deepEqual(r.loot.slice(initialCount).map(({id,q})=>({id,q})),contents.map(({id,q})=>({id,q})));
 assert.deepEqual(r.loot.slice(initialCount).map(v=>v.tid),contents.map((_,i)=>initialSerial+i));
 assert.ok(t.validCheckpoint(t.snapshotRun()),'batch pickup preserves existing checkpoint schema');
 const after=JSON.stringify({loot:r.loot,containers:r.containers,serial:r.lootSerial});
 t.takeAllContainerItems({dataset:{container:c.id}});
 t.takeAllContainerItems({dataset:{container:'wrong-id'}});
 assert.equal(JSON.stringify({loot:r.loot,containers:r.containers,serial:r.lootSerial}),after,
  'double tap and forged ID never duplicate a reward');
 const ledger=t.v5RoomSupplyLedger();
 assert.ok(ledger.some(zone=>zone.cleared>=1));
 const saved=t.snapshotRun();
 assert.ok(saved.containers.some(v=>v.id===c.id&&v.opened&&!v.contents.length));
 state.exploreRun=saved;t.resetRun();t.restoreRunIfNeeded();
 const restored=t.runRef();
 assert.deepEqual(restored.loot,r.loot,'all reward IDs and tokens survive resume');
 assert.deepEqual(restored.containers.find(v=>v.id===c.id).contents,[]);
 assert.ok(t.validCheckpoint(t.snapshotRun()));
 assert.ok(t.v5RoomSupplyLedger().some(zone=>zone.cleared>=1));
 assert.equal(t.v5RoomSupplyLedger().reduce((n,v)=>n+v.unopened+v.openedWithLoot+v.cleared,0),11);
});

test('R6.02 partially looted cache retains correct room progress and shows only remaining items',async()=>{
 const {t,layout}=await harness(()=>.99);t.startRun();
 const r=t.runRef();r.enemies=[];
 const c=r.containers.find(v=>v.contents.length>=2);
 assert.ok(c);
 r.player.x=c.x;r.player.y=c.y;
 const before=JSON.stringify(r.containers);
 t.openContainer();assert.equal(r.paused,true);
 const pick=c.contents[0],oldCount=c.contents.length;
 t.takeContainerItem({dataset:{container:c.id,i:'0'}});
 assert.equal(c.contents.length,oldCount-1);
 assert.ok(c.opened);
 const room=t.v5RoomSupplyLedger().find(v=>v.name===layout.themeAt(c));
 assert.equal(room.openedWithLoot,1);
 const html=t.pausePanel();
 assert.match(html,/開封済・回収途中 1か所/);
 if(oldCount>=3)assert.match(html,/まとめて取る/);
 else assert.doesNotMatch(html,/data-explore="loot-take-all"/,'single remaining item uses ordinary pickup');
 assert.ok(t.validCheckpoint(t.snapshotRun()));
 assert.notEqual(JSON.stringify(r.containers),before);
 assert.ok(r.loot.some(v=>v.id===pick.id&&v.q===pick.q));
});

test('R6.02 bulk pickup remains V5-only and honors pause, capacity and token guards',async()=>{
 const {t}=await harness(()=>.99);t.startRun();
 const r=t.runRef();r.enemies=[];
 const c=r.containers.find(v=>v.contents.length>=2);
 assert.ok(c);const button={dataset:{container:c.id}};
 const before=JSON.stringify(r.containers);
 t.takeAllContainerItems(button);
 assert.equal(JSON.stringify(r.containers),before,'unpaused button cannot claim');
 r.player.x=c.x;r.player.y=c.y;t.openContainer();
 assert.equal(r.paused,true);
 r.lootSerial=1000;
 const saved=JSON.stringify(r.containers);
 t.takeAllContainerItems(button);
 assert.equal(JSON.stringify(r.containers),saved,'token overflow leaves cache intact');
 r.lootSerial=1;
 r.mapVersion=4;
 t.takeAllContainerItems(button);
 assert.equal(JSON.stringify(r.containers),saved,'V4 cannot trigger new V5 behavior');
 r.mapVersion=5;
 assert.ok(t.validCheckpoint(t.snapshotRun()));
});

test('R6.03 restricted-cache pressure starts only AFTER a confirmed high-grade pickup, and restores from existing checkpoint',async()=>{
 const {t,layout,state}=await harness(()=>.9);t.startRun();
 const r=t.runRef();r.enemies=[];
 const initial=t.v5RestrictedCachePressure();
 assert.deepEqual(initial,{tier:'none',extraRange:0,label:''},'unopened high caches must not increase threat');
 const high=r.containers.find(c=>layout.supplyTierForContainer(c)==='high'&&c.contents.length);
 assert.ok(high);
 r.player.x=high.x;r.player.y=high.y;
 const sealed=JSON.stringify(high.contents);
 t.openContainer();assert.equal(r.paused,true);
 const popup=t.pausePanel();
 assert.match(popup,/制限区画：物資を回収すると/,'player is warned before any pickup');
 assert.match(popup,/敵の総数上限・攻撃力は変わりません/);
 assert.equal(JSON.stringify(high.contents),sealed,'warning does not reseal or reroll contents');
 assert.deepEqual(t.v5RestrictedCachePressure(),initial,'opening a dialog is not a pickup');
 t.takeContainerItem({dataset:{container:high.id,i:'0'}});
 assert.equal(t.v5RestrictedCachePressure().tier,'high');
 assert.equal(t.v5RestrictedCachePressure().extraRange,90);
 assert.match(t.v5ReturnRisk().text,/紫物資回収・巡回警備強化/);
 assert.ok(t.validCheckpoint(t.snapshotRun()));
 const saved=t.snapshotRun();
 assert.equal(saved.securityPressure,undefined,'no new save fields');
 state.exploreRun=saved;t.resetRun();t.restoreRunIfNeeded();
 assert.equal(t.v5RestrictedCachePressure().tier,'high','restored opened cache recreates same guard pressure');
 assert.equal(t.v5RestrictedCachePressure().extraRange,90);
 const restored=t.runRef();
 restored.vaultAlarm=true;
 assert.deepEqual(t.v5RestrictedCachePressure(),initial,'hatch alarm supersedes pre-alarm security');
 restored.mapVersion=4;
 assert.deepEqual(t.v5RestrictedCachePressure(),initial,'V4 remains unaffected');
});

test('R6.03 ultra cache has stronger bounded pressure but never adds new enemy spawns or a seventh guard',async()=>{
 const {t,layout}=await harness(()=>.9);t.startRun();
 const r=t.runRef();
 assert.ok(layout.guardPosts.filter(p=>!p.alarmOnly).length>=5,'authored facility has fixed patrol posts');
 const high=r.containers.find(c=>layout.supplyTierForContainer(c)==='high');
 const ultra=r.containers.find(c=>layout.supplyTierForContainer(c)==='ultra');
 assert.ok(high&&ultra);
 high.opened=true;
 assert.equal(t.v5RestrictedCachePressure().extraRange,90);
 ultra.opened=true;
 assert.equal(t.v5RestrictedCachePressure().extraRange,120);
 assert.equal(t.v5RestrictedCachePressure().tier,'ultra');
 assert.match(t.v5ReturnRisk().text,/赤金物資回収・巡回警備強化/);
 assert.ok(t.validCheckpoint(t.snapshotRun()));
 assert.match(read('exploration.js'),/if\(run\?\.mapVersion===5\)return false; \/\/ no surprise enemy spawns/);
 assert.match(read('exploration.js'),/if\(run\?\.mapVersion===5\)return run\.vaultAlarm\?7:5/);
 assert.equal(r.vaultAlarm,false);
});

test('R6.03 collected restricted cache wakes one existing nearby sentry earlier, without instant detection',async()=>{
 const {t,layout}=await harness(()=>.9);t.startRun();
 const r=t.runRef();r.enemies=[];
 let candidate=null;
 for(const post of layout.guardPosts){
  if(post.alarmOnly)continue;
  for(let y=24;y<layout.h&&!candidate;y+=48)for(let x=24;x<layout.w;x+=48){
   const player={x,y},d=Math.hypot(x-post.x,y-post.y);
   if(d<510||d>575||layout.solid(x,y,12)||layout.roomAt(player)===post.zone)continue;
   candidate={post,player,d};break;
  }
  if(candidate)break;
 }
 assert.ok(candidate,'actual V5 floor has a post 510–575px away across zone boundaries');
 r.player.x=candidate.player.x;r.player.y=candidate.player.y;
 r.pendingGuardPosts=[candidate.post.id];
 assert.equal(t.v5RestrictedCachePressure().extraRange,0);
 assert.equal(t.activateFacilityGuardPosts(),0,'the unalerted post stays asleep beyond 490px');
 assert.equal(r.enemies.length,0);
 const high=r.containers.find(c=>layout.supplyTierForContainer(c)==='high');
 high.opened=true;
 assert.equal(t.activateFacilityGuardPosts(),1,'after restricted pickup this pre-authored patrol becomes active');
 assert.equal(r.enemies.length,1,'no swarm or extra enemy is invented');
 assert.equal(r.enemies[0].homeX,candidate.post.x);
 assert.equal(r.enemies[0].homeY,candidate.post.y);
 assert.equal(r.enemies[0].mode,'patrol','patrol wakes without a wallhack alert');
 assert.equal(r.enemies[0].notice,0);
 assert.ok(r.enemies[0].attackAt>0,'newly active patrol gets a grace period before attack');
 assert.ok(t.validCheckpoint(t.snapshotRun()));
});

test('R6.03 restricted pressure is bounded and reportable without changing damage, loot or V3/V4',async()=>{
 const {t,layout}=await harness(()=>.9);t.startRun();
 const r=t.runRef();const before=JSON.stringify(r.containers);
 const report=t.v5SessionDiagnosticReport();
 assert.match(report,/Treasure Merchant R6\.82/);
 assert.match(report,/警戒配置 通常/);
 const ultra=r.containers.find(c=>layout.supplyTierForContainer(c)==='ultra');
 ultra.opened=true;
 assert.match(t.v5SessionDiagnosticReport(),/警戒配置 赤金物資回収・巡回警備強化/);
 assert.ok(t.v5RestrictedCachePressure().extraRange<=120);
 const current=JSON.stringify(r.containers);
 assert.notEqual(current,before,'only test setup changes the cache opened flag');
 assert.equal(r.stats.maxHp,100);
 assert.equal(r.kills,0);
 assert.equal(r.loot.length,0);
 const snap=t.snapshotRun();
 assert.ok(t.validCheckpoint(snap));
 assert.equal(snap.securityPressure,undefined);
 assert.match(read('exploration.css'),/R6\.03: restricted supply warning/);
 assert.match(read('index.html'),/exploration\.js\?v=R6\.28/);
 assert.match(read('index.html'),/exploration\.css\?v=R6\.28/);
});

test('R6.04 bag preview calculates protected and exposed value without changing loot, RNG or checkpoints',async()=>{
 const {t,dom,gameWindow}=await harness(()=>.9);t.startRun();
 const r=t.runRef();r.loot=[
  {id:'ITM-00001',q:0,tid:1},{id:'ITM-00003',q:1,tid:2},
  {id:'ITM-00002',q:0,tid:3}
 ];r.safeIds=[2];r.lootSerial=4;
 const before=JSON.stringify({loot:r.loot,safeIds:r.safeIds});
 assert.deepEqual(t.v5BagLossPreview(),{
  total:410200,secured:10000,exposed:400200,exposedCount:2,protectedCount:1
 });
 assert.match(t.v5BagLossNote(),/失敗時の未保護ロスト：2点・売却基準 400,200/);
 const exposure={textContent:''},exposureCount={textContent:''};
 dom.set('exp-loot-base-exposed',exposure);
 dom.set('exp-loot-exposed-count',exposureCount);
 t.updateHUD(true);
 assert.equal(exposure.textContent,'400,200');
 assert.equal(exposureCount.textContent,'2点');
 const html=t.contents();
 assert.match(html,/id="exp-loot-base-exposed"/);
 assert.match(html,/id="exp-loot-exposed-count"/);
 assert.match(html,/data-explore="bag-close"/);
 assert.equal(JSON.stringify({loot:r.loot,safeIds:r.safeIds}),before,'display must never mutate inventory');
 assert.ok(t.validCheckpoint(t.snapshotRun()));
 const bag={classList:{removed:null,remove(c){this.removed=c}}};
 dom.set('exp-backpack',bag);
 gameWindow.explorationAction({dataset:{explore:'bag-close'}});
 assert.equal(bag.classList.removed,'exp-bag-open');
});

test('R6.04 seven-slot loadout expands on demand and stays open through actual paused equipment changes',async()=>{
 const {t,state,documentEvents,gameWindow,dom}=await harness(()=>.9);
 state.inv.push({uid:77,id:'ITM-00001',q:2,locked:false});
 t.startRun();const r=t.runRef();t.togglePause();
 assert.equal(r.paused,true);
 assert.match(t.pausePanel(),/data-explore="gear-toggle"/);
 assert.match(t.pausePanel(),/aria-expanded="false"/);
 assert.doesNotMatch(t.v5GearPanelHTML(),/data-exp-gear="weapon"/,'no selectors clutter the collapsed menu');
 const card={scrollTop:68};
 const layer={innerHTML:'',querySelector(){return card}};
 dom.set('exp-pause-layer',layer);
 gameWindow.explorationAction({dataset:{explore:'gear-toggle'}});
 assert.equal(r.gearPanelOpen,true);
 assert.match(layer.innerHTML,/aria-expanded="true"/);
 assert.match(layer.innerHTML,/data-exp-gear="weapon"/);
 assert.match(layer.innerHTML,/data-exp-gear="tool"/);
 assert.equal(card.scrollTop,68,'gear expansion keeps vertical position');
 const change=documentEvents.get('body:change');
 assert.equal(typeof change,'function');
 const select={dataset:{expGear:'weapon'},value:'77',
  matches:sel=>sel==='[data-exp-gear]'};
 change({target:select});
 assert.equal(state.exploreEquip.weapon,77);
 assert.equal(r.stats.weapons[0].name,'古代の剣');
 assert.equal(r.gearPanelOpen,true,'selector stays visible after change and save');
 assert.match(layer.innerHTML,/主 古代の剣/);
 assert.ok(r.riskUids.includes(77),'newly equipped item is still at risk of loss');
 assert.ok(t.validCheckpoint(t.snapshotRun()));
 assert.equal(t.snapshotRun().gearPanelOpen,undefined,'expanded state does not alter saved run schema');
 gameWindow.explorationAction({dataset:{explore:'gear-toggle'}});
 assert.equal(r.gearPanelOpen,false);
 assert.doesNotMatch(layer.innerHTML,/data-exp-gear="tool"/);
});

test('R6.04 failed raid receipt distinguishes actually recovered loot, uninsured loss and lost gear',async()=>{
 const {t,state,received}=await harness(()=>.9);t.startRun();
 const r=t.runRef();r.enemies=[];
 state.inv.push({uid:88,id:'ITM-00002',q:0,locked:false});
 r.riskUids=[88];
 r.loot=[
  {id:'ITM-00001',q:0,tid:1},{id:'ITM-00003',q:2,tid:2},
  {id:'ITM-00002',q:0,tid:3}
 ];r.lootSerial=4;r.safeIds=[2];
 const before=t.snapshotRun();assert.ok(t.validCheckpoint(before));
 assert.equal(before.receipt,undefined);
 t.lose('test settlement');
 const report=state.exploreLastResult;
 assert.equal(report.status,'lost');
 assert.equal(report.receipt.savedCount,1);
 assert.equal(report.receipt.savedBase,10000);
 assert.equal(report.receipt.lostLootCount,2);
 assert.equal(report.receipt.lostLootBase,400200);
 assert.equal(report.receipt.lostGearCount,1);
 assert.equal(report.receipt.lostGearBase,200);
 assert.deepEqual(report.receipt.lostTop.map(row=>row.id),['ITM-00001','ITM-00002']);
 assert.equal(received.length,1,'receipt has no authority to award extra goods');
 assert.equal(state.inv.some(v=>v.uid===88),false,'existing gear-loss transaction remains authoritative');
 const end=t.lastExploreReportHTML();
 assert.match(end,/持ち帰った戦利品/);
 assert.match(end,/未保護で失った戦利品/);
 assert.match(end,/失った持込装備/);
 assert.match(end,/売却基準 400,200/);
 assert.match(end,/古代の剣、家電製品/);
 assert.match(end,/実際の売却収入ではありません/);
 const count=state.inv.length;
 t.lose('duplicate');
 assert.equal(state.inv.length,count,'repeat settlement cannot pay twice');
});

test('R6.04 victory receipt and pre-R6.04 saved reports render without fabricated loss',async()=>{
 const {t,state,received}=await harness(()=>.9);t.startRun();
 const r=t.runRef();r.enemies=[];
 r.loot=[{id:'ITM-00003',q:1,tid:1},{id:'ITM-00002',q:0,tid:2}];
 r.safeIds=[];r.lootSerial=3;
 const exit=t.exitPoint();r.player.x=exit.x;r.player.y=exit.y;
 t.bank();
 assert.equal(state.exploreLastResult.status,'escaped');
 assert.equal(state.exploreLastResult.receipt.savedCount,2);
 assert.equal(state.exploreLastResult.receipt.savedBase,10200);
 assert.equal(state.exploreLastResult.receipt.lostLootCount,0);
 assert.equal(state.exploreLastResult.receipt.lostLootBase,0);
 assert.equal(state.exploreLastResult.receipt.lostGearBase,0);
 assert.equal(received.length,2);
 const won=t.lastExploreReportHTML();
 assert.match(won,/帰還成功/);
 assert.match(won,/売却基準 10,200/);
 assert.match(won,/未保護で失った戦利品.*0点/);
 state.exploreLastResult={
  id:'pre-r604',status:'lost',at:Date.now(),saved:[],lost:[],tickets:0
 };
 const old=t.lastExploreReportHTML();
 assert.match(old,/探索失敗/);
 assert.doesNotMatch(old,/exp-v5-settlement-ledger/,'old reports remain readable');
 const css=read('exploration.css');
 assert.match(css,/R6\.04: V5 inventory and settlement docket/);
 assert.match(css,/\.exp-v5-loadout-panel>button\s*\{[^}]*min-height:46px/);
 assert.match(css,/\.exp-bag-close\s*\{[^}]*min-height:44px/);
 assert.match(read('index.html'),/exploration\.js\?v=R6\.28/);
 assert.match(read('index.html'),/exploration\.css\?v=R6\.28/);
});


test('R6.05 manual chest pickup respects existing 250-item and 1000-token checkpoint bounds',async()=>{
 const {t}=await harness(()=>.9);t.startRun();
 const run=t.runRef();run.enemies=[];
 const c=run.containers.find(v=>v.contents.length>=2);
 assert.ok(c,'real V5 authored chest still has a sealed reward');
 run.player.x=c.x;run.player.y=c.y;
 run.loot=Array.from({length:250},(_,i)=>({id:'ITM-09000',q:0,tid:i+1}));
 run.lootSerial=251;
 assert.ok(t.validCheckpoint(t.snapshotRun()),'250/250 is a valid saved state');
 const sealed=JSON.stringify(c.contents),prior=JSON.stringify(run.loot);
 t.openContainer();
 assert.equal(run.paused,true);
 const panel=t.pausePanel();
 assert.match(panel,/バッグの保存上限です/);
 assert.match(panel,/data-explore="loot-take"[^>]*disabled/,'full capacity disables individual pickup');
 assert.doesNotMatch(panel,/data-explore="loot-take-all"/,'bulk option is hidden at cap');
 t.takeContainerItem({dataset:{container:c.id,i:'0'}});
 t.takeAllContainerItems({dataset:{container:c.id}});
 assert.equal(JSON.stringify(run.loot),prior);
 assert.equal(JSON.stringify(c.contents),sealed,'failed capacity attempt never destroys sealed loot');
 assert.equal(run.lootSerial,251);
 assert.ok(t.validCheckpoint(t.snapshotRun()),'no invalid save after over-cap tap');
 // Even when the bag itself is not full, the checkpoint token must fit.
 run.loot=[];run.lootSerial=1000;
 assert.ok(t.validCheckpoint(t.snapshotRun()));
 assert.match(t.pausePanel(),/バッグの保存上限です/);
 t.takeContainerItem({dataset:{container:c.id,i:'0'}});
 t.takeAllContainerItems({dataset:{container:c.id}});
 assert.equal(run.loot.length,0);
 assert.equal(run.lootSerial,1000);
 assert.equal(JSON.stringify(c.contents),sealed);
 assert.ok(t.validCheckpoint(t.snapshotRun()));
});

test('R6.05 stale V5 single-item touch is rejected after the modal has re-rendered',async()=>{
 const {t}=await harness(()=>.9);t.startRun();
 const run=t.runRef();run.enemies=[];
 const c=run.containers.find(v=>v.contents.length>=2);
 assert.ok(c,'at least one authored chest has multiple sealed items');
 run.player.x=c.x;run.player.y=c.y;t.openContainer();
 const firstRevision=String(run.lootOpenRevision);
 const panel=t.pausePanel();
 assert.match(panel,new RegExp('data-explore="loot-take"[^>]+data-revision="'+firstRevision+'"'));
 const old={dataset:{container:c.id,i:'0',revision:firstRevision}};
 const initial=c.contents.map(v=>({id:v.id,q:v.q}));
 t.takeContainerItem(old);
 assert.equal(run.loot.length,1);
 assert.deepEqual(run.loot.map(({id,q})=>({id,q})),initial.slice(0,1));
 const count=c.contents.length;
 t.takeContainerItem(old);
 assert.equal(c.contents.length,count,'stale second click does not take the next item');
 assert.equal(run.loot.length,1);
 assert.notEqual(String(run.lootOpenRevision),firstRevision);
 const secondRevision=String(run.lootOpenRevision);
 t.takeAllContainerItems({dataset:{container:c.id,revision:firstRevision}});
 assert.equal(c.contents.length,count,'stale one-tap collect-all cannot bypass revision');
 t.takeAllContainerItems({dataset:{container:c.id,revision:secondRevision}});
 assert.equal(c.contents.length,0,'fresh button collects exactly the sealed remainder');
 assert.deepEqual(run.loot.map(({id,q})=>({id,q})),initial);
 assert.equal(run.lootSerial,initial.length+1);
 assert.ok(t.validCheckpoint(t.snapshotRun()));
 assert.equal('lootOpenRevision' in t.snapshotRun(),false,'volatile touch revision not saved');
});

test('R6.05 bag protects and drops by identity, not the stale sorted row index',async()=>{
 const {t,gameWindow}=await harness(()=>.9);t.startRun();
 const run=t.runRef();run.loot=[
  {id:'ITM-00002',q:0,tid:1},
  {id:'ITM-00003',q:1,tid:2},
  {id:'ITM-00001',q:0,tid:3}
 ];run.safeIds=[];run.lootSerial=4;
 const html=t.lootRowsV5();
 assert.match(html,/data-explore="protect" data-i="2" data-tid="3"/);
 assert.match(html,/data-explore="drop" data-i="2" data-tid="3"/);
 gameWindow.explorationAction({dataset:{explore:'protect',i:'0',tid:'999'}});
 assert.deepEqual(run.safeIds,[],'stale protection cannot protect a different item');
 gameWindow.explorationAction({dataset:{explore:'drop',i:'1',tid:'999'}});
 assert.equal(run.loot.length,3,'stale drop cannot discard a different item');
 gameWindow.explorationAction({dataset:{explore:'protect',i:'1',tid:'2'}});
 assert.deepEqual(run.safeIds,[2]);
 const ordinaryDrop={dataset:{explore:'drop',i:'0',tid:'1'}};
 gameWindow.explorationAction(ordinaryDrop);
 assert.equal(run.loot.length,3,'first tap only confirms requested token');
 gameWindow.explorationAction(ordinaryDrop);
 assert.equal(run.loot.length,2);
 assert.deepEqual(run.loot.map(row=>row.tid),[2,3]);
 // A formerly valid second-row button would now refer to a different token.
 gameWindow.explorationAction({dataset:{explore:'drop',i:'1',tid:'2'}});
 assert.deepEqual(run.loot.map(row=>row.tid),[2,3]);
 assert.deepEqual(run.safeIds,[2]);
 assert.ok(t.validCheckpoint(t.snapshotRun()));
});

test('R6.05 keyboard Escape closes the active cache and map instead of retaining hidden pause state',async()=>{
 const {t,layout,documentEvents,gameWindow}=await harness(()=>.9);t.startRun();
 const run=t.runRef();run.enemies=[];
 const c=run.containers.find(v=>v.contents.length);assert.ok(c);
 run.player.x=c.x;run.player.y=c.y;t.openContainer();
 assert.equal(run.paused,true);
 assert.equal(run.lootOpenId,c.id);
 const onKey=documentEvents.get('keydown');
 assert.equal(typeof onKey,'function');
 let prevented=0;
 const key=k=>onKey({key:k,target:{tagName:'DIV'},preventDefault(){prevented++}});
 key('Escape');
 assert.equal(run.paused,false,'closing a chest resumes the game');
 assert.equal(run.lootOpenId,null,'closing via keyboard clears the selected chest');
 t.togglePause();
 assert.equal(run.paused,true);
 assert.doesNotMatch(t.pausePanel(),/回収品を選ぶ/,'next pause shows the normal pause menu');
 key('p');assert.equal(run.paused,false);
 gameWindow.explorationAction({dataset:{explore:'field-map'}});
 assert.equal(run.paused,true);
 assert.equal(run.showMap,true);
 assert.equal(run.mapDirect,true);
 key('Escape');
 assert.equal(run.paused,false,'direct map exits back to gameplay');
 assert.equal(run.showMap,false);
 assert.equal(run.mapDirect,false);
 t.togglePause();assert.equal(run.paused,true);
 gameWindow.explorationAction({dataset:{explore:'map'}});
 assert.equal(run.showMap,true);
 assert.equal(run.mapDirect,false);
 key('Escape');
 assert.equal(run.paused,true,'map opened from pause goes back one level');
 assert.equal(run.showMap,false);
 assert.match(t.pausePanel(),/探索を再開/);
 assert.ok(prevented>=4);
 assert.ok(t.validCheckpoint(t.snapshotRun()));
});

test('R6.05 V5 loot edge-case protections preserve R6.04 report and old map layout',async()=>{
 const {t,state}=await harness(()=>.9);t.startRun();
 const run=t.runRef();
 assert.equal(run.mapVersion,5);
 assert.match(t.v5SessionDiagnosticReport(),/Treasure Merchant R6\.82/);
 assert.ok(t.validCheckpoint(t.snapshotRun()));
 const source=read('exploration.js'),css=read('exploration.css'),html=read('index.html');
 assert.match(source,/function canStoreContainerRewards\(count=1\)/);
 assert.match(source,/if\(run\.mapVersion===5\)run\.lootOpenRevision=/);
 assert.match(css,/R6\.05: preserve checkpoint integrity/);
 assert.match(html,/exploration\.js\?v=R6\.28/);
 assert.match(html,/exploration\.css\?v=R6\.28/);
 state.exploreLastResult={id:'legacy',status:'lost',at:Date.now(),saved:[],lost:[],tickets:0};
 assert.doesNotMatch(t.lastExploreReportHTML(),/exp-v5-settlement-ledger/,'pre-receipt report remains supported');
});

test('R6.06 Safari long-press touchend prevents a second synthesized action',async()=>{
 let now=1_000_000;
 const {t,dom}=await harness(()=>.9,{now:()=>now});
 t.startRun();const run=t.runRef();
 const events=new Map();
 const buttons={};
 for(const type of ['attack','auto','bag'])buttons[type]={
  disabled:false,dataset:{explore:type},
  closest(selector){return selector==='button[data-explore]'?this:null}
 };
 const actions={dataset:{},addEventListener:(name,fn)=>events.set(name,fn),
  contains(button){return Object.values(buttons).includes(button)}};
 dom.set('.exp-playing .exp-control-actions',actions);
 t.bindMultiTouchActions();
 t.bindMultiTouchActions();
 assert.deepEqual([...events.keys()],['touchstart','touchend','touchcancel','click'],
  'exactly one set of mobile handlers even if mount retries');
 const target=buttons.auto;
 let prevented=0,stopped=0;
 const touch=(type)=>events.get(type)({target,cancelable:true,preventDefault(){prevented++}});
 assert.equal(run.autoAttack,false);
 touch('touchstart');assert.equal(run.autoAttack,true);
 assert.equal(prevented,1);
 now+=1900;
 touch('touchend');
 events.get('click')({target,detail:1,preventDefault(){prevented++},stopPropagation(){stopped++}});
 assert.equal(prevented,2,'a 1.9-second press still blocks the duplicate Safari click');
 assert.equal(stopped,1);
 assert.equal(run.autoAttack,true,'only one toggle is possible');
 // Browser hardware keyboard clicks are detail=0 and are not suppressed.
 now+=10;
 let keyboardSuppressed=false;
 events.get('click')({target,detail:0,preventDefault(){keyboardSuppressed=true},stopPropagation(){}});
 assert.equal(keyboardSuppressed,false);
 now+=1000;
 touch('touchstart');assert.equal(run.autoAttack,false);
 now+=2500;touch('touchcancel');
 events.get('click')({target,detail:1,preventDefault(){prevented++},stopPropagation(){stopped++}});
 assert.equal(run.autoAttack,false,'cancelled long touch does not execute a second action');
 assert.equal(stopped,2);
});

test('R6.06 iPhone bag closes on pause and Escape, without a hidden overlay after resume',async()=>{
 const {t,dom,gameWindow,documentEvents}=await harness(()=>.9);
 t.startRun();const run=t.runRef();
 const bag={classList:{
  open:false,contains(key){return key==='exp-bag-open'&&this.open},
  toggle(key){if(key==='exp-bag-open')this.open=!this.open;return this.open},
  remove(key){if(key==='exp-bag-open')this.open=false}
 }};
 dom.set('exp-backpack',bag);
 gameWindow.explorationAction({dataset:{explore:'bag'}});
 assert.equal(bag.classList.open,true);
 t.togglePause();
 assert.equal(run.paused,true);
 assert.equal(bag.classList.open,false,'pause must dismiss the unpaused bag');
 t.togglePause();
 assert.equal(run.paused,false);
 assert.equal(bag.classList.open,false);
 gameWindow.explorationAction({dataset:{explore:'bag'}});
 assert.equal(bag.classList.open,true);
 const keyDown=documentEvents.get('keydown');let prevented=0;
 keyDown({key:'Escape',target:{tagName:'DIV'},preventDefault(){prevented++}});
 assert.equal(bag.classList.open,false,'Escape closes bag');
 assert.equal(run.paused,false,'Escape does not unexpectedly pause while closing bag');
 assert.equal(prevented,1);
 keyDown({key:'Escape',target:{tagName:'DIV'},preventDefault(){prevented++}});
 assert.equal(run.paused,true,'another Escape after bag close opens pause');
 assert.ok(t.validCheckpoint(t.snapshotRun()));
});

test('R6.06 viewport rail measurements keep a positive native canvas at common phone sizes',async()=>{
 const {t,dom}=await harness(()=>.9);t.startRun();
 let viewport={w:360,h:740,top:188,bottom:135};
 const vars={};
 const shell={
  querySelector(sel){return sel==='.exp-v5-toprail'?rail:sel==='.exp-v5-bottomdock'?dock:null},
  getBoundingClientRect(){return {top:0,bottom:viewport.h}},
  style:{getPropertyValue(key){return vars[key]||''},setProperty(key,val){vars[key]=val}}
 };
 const rail={getBoundingClientRect(){return {bottom:viewport.top}}};
 const dock={getBoundingClientRect(){return {top:viewport.h-viewport.bottom}}};
 dom.set('.exp-shell.exp-playing.exp-v5-layout',shell);
 const field={
  getBoundingClientRect(){return {width:viewport.w,height:viewport.h-viewport.top-viewport.bottom}},
  width:0,height:0
 };
 dom.set('exp-field',field);
 for(const [w,h,top,bottom] of [[360,740,188,135],[390,844,210,142],[430,932,212,145],[360,620,180,124]]){
  viewport={w,h,top,bottom};
  t.resizeField();
  assert.equal(vars['--v5-canvas-top'],top+'px');
  assert.equal(vars['--v5-action-dock'],bottom+'px');
  assert.equal(field.width,w,'native backing canvas matches CSS width');
  assert.equal(field.height,h-top-bottom,'native backing canvas matches visible height');
  assert.ok(t.viewSize().h>=300,'portrait screen still has a meaningful playable viewport');
 }
 assert.ok(t.validCheckpoint(t.snapshotRun()),'geometry recalculation is view-only');
 assert.match(read('exploration.js'),/if\(v5ChromeObserver\)\{v5ChromeObserver\.disconnect\(\);v5ChromeObserver=null\}/,
  'old observer is disconnected with old playfield DOM');
 assert.match(read('exploration.js'),/window\.visualViewport\.addEventListener\('resize'/,
  'Safari viewport resize is handled separately from window resize');
});

test('R6.07 pre-raid and paused detailed maps show the same actual physical obstacles, not fake decorative furniture',async()=>{
 const {t,layout}=await harness(()=>.9);t.startRun();
 const run=t.runRef();run.enemies=[];
 const before=JSON.stringify({containers:run.containers,loot:run.loot,player:run.player,
  stats:run.stats,guards:run.pendingGuardPosts,keys:run.hasKeycard});
 const preview=t.facilityPreviewPanel(),live=t.mapPanel();
 assert.ok(layout.mapBlueprint.blockingFurniture.length>0);
 assert.ok(layout.mapBlueprint.walls.length>0);
 assert.ok(layout.mapBlueprint.covers.length>0);
 const proof=layout.mapBlueprint.blockingFurniture[0];
 const tag='<rect x="'+proof.x+'" y="'+proof.y+'" width="'+proof.w+'" height="'+proof.h+'"';
 assert.ok(preview.includes(tag),'same blocking furniture in pre-raid plan');
 assert.ok(live.includes(tag),'same blocking furniture in paused tactical plan');
 assert.match(preview,/exp-map-physical-cover/);
 assert.match(live,/exp-map-physical-cover/);
 assert.doesNotMatch(preview,/font-size="19" font-weight="bold" text-anchor="middle"/,
  'decorative prop glyphs are removed');
 assert.doesNotMatch(live,/font-size="19" font-weight="bold" text-anchor="middle"/);
 const names=['北西書庫','薬局','警備室','最上位金庫','脱出検問'];
 for(const name of names){assert.ok(preview.includes(name));assert.ok(live.includes(name))}
 assert.equal(JSON.stringify({containers:run.containers,loot:run.loot,player:run.player,
  stats:run.stats,guards:run.pendingGuardPosts,keys:run.hasKeycard}),before,
  'opening either map does not change any gameplay field');
 assert.ok(t.validCheckpoint(t.snapshotRun()));
 for(const route of ['strict','cover']){
  run.vaultUnlocked=true;run.vaultEntered=true;run.vaultSealed=true;
  run.vaultHatchUsed=true;run.vaultAlarm=true;run.escapeVariant=route;
  assert.match(t.mapPanel(),/exp-map-v5-svg/,'A and B maps continue to render');
  assert.match(t.mapPanel(),/fill="#b84446"/,'the actual shutter rectangles remain on the live plan');
  assert.ok(t.validCheckpoint(t.snapshotRun()));
 }
});

test('R6.08 floating joystick starts at the actual touch point and keeps right-hand actions independent',async()=>{
 const {t,dom,gameWindow}=await harness(()=>.9);
 t.startRun();const run=t.runRef();
 const listeners=new Map(),activeClasses=new Set();
 const shell={getBoundingClientRect(){return {left:0,top:0,right:390,bottom:844}}};
 let captured=null;
 const zone={
  addEventListener:(name,handler)=>listeners.set(name,handler),
  classList:{add:name=>activeClasses.add(name),remove:name=>activeClasses.delete(name)},
  getBoundingClientRect(){return {left:0,top:422,right:195,bottom:844}},
  closest:selector=>selector==='.exp-playing'?shell:null,
  setPointerCapture:id=>{captured=id},
  hasPointerCapture:id=>captured===id,
  releasePointerCapture:id=>{if(captured===id)captured=null}
 };
 const stick={style:{},offsetWidth:108},thumb={style:{},offsetWidth:34};
 dom.set('exp-stick-zone',zone);
 dom.set('exp-stick',stick);
 dom.set('exp-stick-thumb',thumb);
 t.bindStick();
 let prevented=0;
 const finger=(id,x,y)=>({
  pointerType:'touch',pointerId:id,clientX:x,clientY:y,
  preventDefault(){prevented++}
 });
 listeners.get('pointerdown')(finger(7,78,640));
 assert.ok(activeClasses.has('is-active'));
 assert.equal(captured,7);
 assert.equal(stick.style.left,'78px');
 assert.equal(stick.style.top,'218px');
 listeners.get('pointermove')(finger(7,130,640));
 assert.ok(run.joy.x>.9,'dragging from touch origin moves right');
 assert.ok(Math.abs(run.joy.y)<.01);
 gameWindow.explorationAction({dataset:{explore:'auto'}});
 assert.equal(run.autoAttack,true,'right thumb can toggle AUTO while left finger is steering');
 assert.ok(run.joy.x>.9,'right action must not reset movement finger');
 listeners.get('pointerup')(finger(7,130,640));
 assert.equal(run.joy.x,0);assert.equal(run.joy.y,0);
 assert.equal(captured,null);
 assert.equal(activeClasses.has('is-active'),false);
 assert.ok(prevented>=3);
 assert.ok(t.validCheckpoint(t.snapshotRun()));
});

test('R6.08 full-viewport V5 native backing canvas matches phone display, not the gap between HUD rails',async()=>{
 const {t,dom}=await harness(()=>.9);t.startRun();
 const bounds={width:390,height:844};
 const canvas={width:0,height:0,getBoundingClientRect(){return {...bounds}}};
 dom.set('exp-field',canvas);
 for(const [width,height] of [[360,740],[390,844],[430,932],[360,620]]){
  bounds.width=width;bounds.height=height;
  t.resizeField();
  assert.equal(canvas.width,width,'full-screen canvas width follows viewport');
  assert.equal(canvas.height,height,'full-screen canvas height follows viewport, including behind controls');
  assert.equal(t.viewSize().w,width);
  assert.equal(t.viewSize().h,height);
 }
 assert.ok(t.validCheckpoint(t.snapshotRun()),'resizing view does not alter checkpoint invariants');
});

test('R6.09 V5 exactly four fixed, three area and two cross-zone patrols retain all authored posts',async()=>{
 const {t,layout}=await harness(()=>.85);t.startRun();
 const posts=layout.guardPosts,modes=Object.groupBy(posts,p=>p.patrolMode);
 assert.equal(posts.length,9);
 assert.equal(modes.fixed.length,4);
 assert.equal(modes.area.length,3);
 assert.equal(modes.wide.length,2);
 assert.deepEqual(modes.fixed.map(p=>p.id).sort(),['tiled-guard-15','tiled-guard-40','tiled-guard-41','tiled-guard-42']);
 assert.deepEqual(modes.area.map(p=>p.id).sort(),['tiled-guard-16','tiled-guard-17','tiled-guard-18']);
 assert.deepEqual(modes.wide.map(p=>p.id).sort(),['tiled-guard-14','tiled-guard-19']);
 for(const post of posts){
  assert.equal(post.routeVariants.length,post.patrolMode==='fixed'?1:2);
  for(const route of post.routeVariants){
   assert.ok(route.length>=2);
   assert.deepEqual([route[0].x,route[0].y],[post.x,post.y]);
   for(const pt of route)assert.equal(layout.solid(pt.x,pt.y,t.enemyDefinition(post.kind).radius),false,
    post.id+' route anchor must not be inside a wall or prop');
  }
 }
 assert.equal(posts.filter(p=>p.alarmOnly).length,2);
 assert.equal(posts.filter(p=>p.alarmOnly).every(p=>p.patrolMode==='fixed'),true,
  'the two guarded one-way escape routes retain their authored patrol timing');
 assert.equal(t.runRef().pendingGuardPosts.length,9,'no new active enemies at the start');
 assert.equal(t.validCheckpoint(t.snapshotRun()),true);
});

test('R6.09 patrol routes are raid-specific, stable and do not reroll on save/resume',async()=>{
 const {t,layout,state}=await harness(()=>.9);t.startRun();const run=t.runRef();
 const post=layout.guardPosts.find(p=>p.id==='tiled-guard-19');
 const make=(id,oldRoute=null)=>t.restoreEnemy({
  x:post.x,y:post.y,homeX:post.x,homeY:post.y,kind:post.kind,
  hp:t.enemyDefinition(post.kind).hp,mode:'patrol',
  ...(oldRoute?{guardRoute:oldRoute}:{}),guardStep:2
 },5,id);
 let a=null,b=null,firstId=null,secondId=null;
 for(let i=0;i<100;i++){
  const candidate=make('raid-'+i);
  if(!a){a=candidate;firstId='raid-'+i}
  else if(JSON.stringify(candidate.guardRoute)!==JSON.stringify(a.guardRoute)){
   b=candidate;secondId='raid-'+i;break;
  }
 }
 assert.ok(b,'different raids must sometimes choose different wide patrol circuits');
 assert.equal(a.guardMode,'wide');
 assert.equal(b.guardMode,'wide');
 assert.deepEqual(make(firstId).guardRoute,a.guardRoute,'same raid ID must always select identical loop');
 assert.deepEqual(make(secondId).guardRoute,b.guardRoute);
 assert.equal(make(firstId).guardStep,2,'patrol progress survives route selection');
 // A checkpoint from R6.08 includes the former compact patrol route.
 const old=make(firstId,post.route);
 assert.deepEqual(old.guardRoute,post.route,'older raid patrol remains intact instead of teleporting to a new circuit');
 run.id=secondId;
 run.pendingGuardPosts=run.pendingGuardPosts.filter(id=>id!==post.id);
 run.enemies=[b];
 const checkpoint=t.snapshotRun();
 assert.equal(t.validCheckpoint(checkpoint),true);
 state.exploreRun=checkpoint;t.resetRun();t.restoreRunIfNeeded();
 const restored=t.runRef();
 assert.equal(restored.paused,true);
 assert.equal(restored.id,secondId);
 assert.equal(restored.enemies.length,1);
 assert.deepEqual(restored.enemies[0].guardRoute,b.guardRoute,'save/resume never rerolls an active enemy circuit');
 assert.equal(restored.enemies[0].guardStep,2);
 assert.equal(t.validCheckpoint(t.snapshotRun()),true);
});

test('R6.09 local and cross-zone patrols walk between actual Tiled rooms without clipping walls',async()=>{
 const {t,layout}=await harness(()=>.85);t.startRun();const run=t.runRef();
 const roaming=layout.guardPosts.filter(p=>p.patrolMode!=='fixed');
 for(const post of roaming){
  for(const candidate of post.routeVariants){
   const guard=t.restoreEnemy({
    x:post.x,y:post.y,homeX:post.x,homeY:post.y,kind:post.kind,
    hp:t.enemyDefinition(post.kind).hp,mode:'patrol',guardRoute:candidate,
    facingX:1,facingY:0,attackAt:999
   },5,'route-test');
   assert.deepEqual(guard.guardRoute,candidate);
   const seen=new Set([guard.guardStep]);
   const zones=new Set([layout.themeAt(guard)]);
   let distanceMoved=0;
   for(let i=0;i<850;i++){
    const x=guard.x,y=guard.y;
    t.enemyPatrol(guard,t.enemyDefinition(guard.kind),i*.1,.1);
    distanceMoved+=Math.hypot(guard.x-x,guard.y-y);
    assert.equal(layout.solid(guard.x,guard.y,t.enemyDefinition(guard.kind).radius),false,
     post.id+' '+post.patrolMode+' guard crossed an impassable Tiled wall');
    seen.add(guard.guardStep);
    zones.add(layout.themeAt(guard));
   }
   assert.ok(seen.size>=3,post.id+' must traverse more than one route leg: '+[...seen]);
   assert.ok(distanceMoved>220,post.id+' must actually roam instead of camping');
   if(post.patrolMode==='wide')
    assert.ok(zones.size>=2,post.id+' must cross between named map zones');
  }
 }
 assert.equal(run.enemies.length,0,'route simulation does not spawn or mutate other enemies');
 assert.ok(t.validCheckpoint(t.snapshotRun()));
});

test('R6.09 pre-sighting route variation does not alter combat, loot, geometry or phone controls',async()=>{
 const {t,layout}=await harness(()=>.85);t.startRun();const run=t.runRef();
 const old=t.snapshotRun();
 assert.equal(run.mapVersion,5);
 assert.equal(layout.authoredContainers.length,11);
 assert.equal(layout.mapBlueprint.walls.length>10,true);
 assert.equal(run.containers.length,11);
 assert.equal(run.enemies.length,0);
 assert.equal(t.spawnEnemy?.(),undefined,'normal V5 random enemy spawns remain disabled');
 assert.ok(t.validCheckpoint(old));
 const code=read('exploration.js'),html=read('index.html'),css=read('exploration.css');
 assert.match(code,/function v5GuardRouteChoice/);
 assert.match(code,/enemies:c.enemies.map\(v=>restoreEnemy\(v,c.mapVersion,c.id,savedLayout\)\)/);
 assert.match(html,/exploration\.js\?v=R6\.28/);
 assert.match(html,/exploration-layout-v5\.js\?v=R6\.18/);
 assert.match(html,/exploration\.css\?v=R6\.28/);
 assert.match(css,/R6\.08: return V5 to a full-viewport tactical field/);
});

test('R6.10 V5 discard advice compares real speed recovery and never removes or exposes protected loot',async()=>{
 const {t}=await harness(()=>.1);
 t.startRun();const r=t.runRef();
 assert.equal(r.mapVersion,5);
 assert.equal(t.v5JettisonAdvice(),null,'no loot means no suggested discard');
 r.loot=Array.from({length:6},(_,i)=>({id:'ITM-00001',q:1,tid:100+i}));
 r.loot.push({id:'ITM-00002',q:1,tid:200});
 r.safeIds=[100,101];
 const original=JSON.stringify({loot:r.loot,safeIds:r.safeIds,stats:r.stats});
 const choice=t.v5JettisonAdvice();
 assert.ok(choice,'an overloaded backpack has a meaningful tradeoff');
 assert.equal(choice.tid,102,'protected items are excluded');
 assert.equal(choice.lostBase,400000,'displayed loss is base value, not sale price');
 assert.equal(choice.lostWeight,30,'weight uses existing tenths-of-kilogram data');
 assert.ok(choice.gain>=2 && choice.afterPct>choice.beforePct);
 assert.match(t.v5JettisonAdviceHTML(),/重量調整の候補/);
 r.paused=true;r.pausedAt=Date.now();
 assert.match(t.pausePanel(),/重量調整の候補/,'decision is visible while paused');
 assert.equal(JSON.stringify({loot:r.loot,safeIds:r.safeIds,stats:r.stats}),original,
  'hypothetical discard must not mutate live loot, protection or capacity');
 r.mapVersion=4;
 assert.equal(t.v5JettisonAdvice(),null,'legacy maps do not inherit V5 balance UI');
});

test('R6.11 three risk/reward choices match authored grades, show only public odds and remain save-neutral',async()=>{
 const {t,layout}=await harness(()=>.1);
 const base=t.v5ApproachPlans(layout,null);
 assert.deepEqual(base.map(p=>[p.id,p.total]),[
  ['ordinary',7],['archive',2],['vault',2]]);
 assert.deepEqual(base[0].grades.map(g=>[g.amount,g.ssrPlus]),[[3,1.3],[4,5.2]]);
 assert.equal(base[1].grades[0].ssrPlus,28);
 assert.equal(base[2].grades[0].ssrPlus,55.5);
 const pre=t.facilityPreviewPanel();
 assert.match(pre,/3つの探索方針/);
 assert.match(pre,/南東金庫/);
 t.startRun();
 const r=t.runRef();
 const initial=JSON.stringify({containers:r.containers,loot:r.loot,safeIds:r.safeIds});
 const view=t.v5ApproachPlans(layout);
 assert.equal(view[0].unopened,7);
 assert.equal(view[1].unopened,2);
 assert.equal(view[2].unopened,2);
 assert.match(t.mapPanel(),/3つの探索方針/);
 assert.equal(JSON.stringify({containers:r.containers,loot:r.loot,safeIds:r.safeIds}),initial,
  'map UI must not mutate sealed rewards, loot or protection; wall clock advances normally');
 const high=r.containers.find(c=>layout.supplyTierForContainer(c)==='high');
 assert.ok(high);
 high.opened=true;high.contents=[];
 const updated=t.v5ApproachPlans(layout);
 assert.equal(updated[1].unopened,1);
 assert.equal(updated[1].cleared,1);
 assert.equal(updated[2].unopened,2,'unrelated vault remains untouched');
 assert.ok(t.v5ApproachChoicesHTML(layout).includes('未開封 1 ／ 開封・残あり 0 ／ 回収済 1'));
 assert.match(t.v5ApproachChoicesHTML(layout),/カードキー未取得/);
 r.hasKeycard=true;
 assert.match(t.v5ApproachChoicesHTML(layout),/カードキー所持/);
 r.vaultSealed=true;
 assert.match(t.v5ApproachChoicesHTML(layout),/非常ハッチへ/);
 r.vaultHatchUsed=true;
 assert.match(t.v5ApproachChoicesHTML(layout),/警報帰還中：寄り道できません/);
});

test('R6.12 B1 floor is real Tiled geometry with nine caches, nine guards and its own exit',async()=>{
 const {t,layout,basementLayout}=await harness(()=>.1);
 assert.equal(basementLayout.isBasement,true);
 assert.equal(basementLayout.w,40*16*3);
 assert.equal(basementLayout.h,36*16*3);
 assert.equal(basementLayout.authoredContainers.length,9);
 assert.equal(basementLayout.guardPosts.length,9);
 assert.equal(basementLayout.rooms.length,6);
 assert.equal(layout.authoredContainers.length,11,'existing ground keeps all prior caches');
 assert.ok(!basementLayout.solid(basementLayout.start.x,basementLayout.start.y,12));
 assert.ok(!basementLayout.solid(basementLayout.fixedExit.x,basementLayout.fixedExit.y,12));
 const floorMap=t.facilityPreviewPanel();
 assert.match(floorMap,/B1｜地下保管庫の地図を見る/);
 assert.match(floorMap,/地下専用脱出口/);
 assert.match(floorMap,/B1 KEY/,'ground planning map marks entry key');
});
test('R6.12 basement key and door add +120 seconds exactly once, keep loot and save on B1',async()=>{
 const {t,layout,basementLayout,state}=await harness(()=>.2);
 t.startRun();const r=t.runRef();
 const before=t.snapshotRun();
 assert.equal(before.undergroundEntered,false);
 const gate={x:(24.5*16*3),y:(27.5*16*3)};
 const key={x:(27.5*16*3),y:(17.5*16*3)};
 r.player.x=gate.x;r.player.y=gate.y;
 assert.equal(t.nearBasementDoor(),true);
 t.useBasementInteraction();
 assert.equal(r.undergroundEntered,false,'locked door cannot enter');
 r.player.x=key.x;r.player.y=key.y;
 assert.equal(t.nearBasementKey(),true);
 t.useBasementInteraction();
 assert.equal(r.basementKeyTaken,true);
 const seized={id:'ITM-00001',q:1,tid:1};
 r.loot.push(seized);r.safeIds.push(1);r.lootSerial=2;
 r.player.x=gate.x;r.player.y=gate.y;
 assert.equal(t.useBasementInteraction(),true);
 assert.equal(r.undergroundEntered,true);
 assert.equal(r.duration,420);
 assert.equal(r.containers.length,9);
 assert.equal(r.pendingGuardPosts.length,9);
 assert.equal(r.exitId,basementLayout.fixedExit.id);
 assert.equal(r.loot[0].id,seized.id);
 assert.equal(r.safeIds[0],1);
 assert.equal(r.player.x,basementLayout.start.x);
 assert.match(t.mapPanel(),/B1 地下保管庫/);
 assert.match(t.mapPanel(),/地下脱出区画/);
 assert.ok(t.validCheckpoint(t.snapshotRun()),'valid one-way B1 checkpoint');
 const sealed=JSON.stringify(r.containers.map(c=>c.contents));
 assert.equal(t.enterBasement(),false,'second entry is refused');
 assert.equal(r.duration,420,'time bonus cannot stack');
 const checkpoint=t.snapshotRun();
 t.resetRun();state.exploreRun=checkpoint;
 t.restoreRunIfNeeded();
 const restored=t.runRef();
 assert.ok(restored,'restores B1 without erasing raid');
 assert.equal(restored.undergroundEntered,true);
 assert.equal(restored.duration,420);
 assert.equal(restored.exitId,basementLayout.fixedExit.id);
 assert.equal(JSON.stringify(restored.containers.map(c=>c.contents)),sealed,'same sealed items after reload');
 assert.equal(restored.safeIds[0],1);
 assert.equal(restored.loot[0].id,seized.id);
 assert.equal(t.nearBasementDoor(),false,'cannot return upstairs');
});
test('R6.12 basement extraction pays ground and B1 loot only once, with original pouch policy',async()=>{
 const {t,basementLayout,state,received}=await harness(()=>.3);
 t.startRun();const r=t.runRef();
 r.basementKeyTaken=true;
 r.player.x=24.5*48;r.player.y=27.5*48;
 assert.equal(t.enterBasement(),true);
 r.loot=[{id:'ITM-00001',q:1,tid:1},{id:'ITM-00002',q:1,tid:2}];
 r.safeIds=[1];r.lootSerial=3;
 r.player.x=basementLayout.fixedExit.x;r.player.y=basementLayout.fixedExit.y;
 t.bank();
 assert.equal(received.length,2,'both loot items were brought home');
 assert.equal(state.exploreLastResult.status,'escaped');
 t.bank();assert.equal(received.length,2,'no double claim');
});

test('R6.14 previously saved B1 sortie survives room-layout change, with sealed items and 120s bonus intact',async()=>{
 const {t,state,basementLayout}=await harness(()=>.2);
 t.startRun();
 const player=t.runRef().player;
 const entrance=t.runRef().mapVersion===5?{x:24.5*48,y:27.5*48}:null;
 assert.ok(entrance);
 t.runRef().basementKeyTaken=true;
 player.x=entrance.x;player.y=entrance.y;
 assert.equal(t.enterBasement(),true);
 const active=t.runRef();
 const unchanged=active.containers.map(c=>({id:c.id,contents:JSON.stringify(c.contents),opened:c.opened}));
 const token=active.id;
 active.loot.push({id:'ITM-00002',q:1,tid:1});active.lootSerial=2;active.safeIds=[1];
 const old=t.snapshotRun();
 assert.equal(old.undergroundEntered,true);
 assert.equal(old.remaining<=420,true);
 // Simulate a pre-R6.14 checkpoint with the prior room centres; this must
 // not invalidate sealed items, reset the floor/time, or discard a live sortie.
 old.containers.forEach(c=>{c.room=(c.room+1)%basementLayout.rooms.length});
 assert.equal(t.validCheckpoint(old),false,'old room metadata differs from new Tiled source');
 old.player.x=(29.5)*48;old.player.y=(20.5)*48; // newly partitioned wall
 state.exploreRun=old;t.resetRun();t.restoreRunIfNeeded();
 const resumed=t.runRef();
 assert.ok(resumed,'old underground sortie migrated without loss');
 assert.equal(resumed.id,token);
 assert.equal(resumed.undergroundEntered,true);
 assert.equal(resumed.duration,420);
 assert.equal(resumed.safeIds[0],1);
 assert.equal(resumed.loot[0].id,'ITM-00002');
 assert.equal(basementLayout.solid(resumed.player.x,resumed.player.y,17),false,'player relocated to traversable floor');
 assert.ok(t.validCheckpoint(t.snapshotRun()));
 assert.deepEqual(resumed.containers.map(c=>({id:c.id,contents:JSON.stringify(c.contents),opened:c.opened})),unchanged,
  'no extra roll or cache reset during old floor migration');
});


// R6.17: synthetic WALKTHROUGH using actual V5 movement, Tiled collision,
// map switching, cache collection, checkpoint restore, and settlement.
// Enemies are deliberately isolated for the geometry/transaction smoke test;
// this is NOT an estimate of survival rate or combat difficulty.
const ReturnRoutesR617=require('../map-return-routes.js');
const R617_TILE=48;
function r617Path(layout,origin,destination){
 const cols=layout.w/R617_TILE,rows=layout.h/R617_TILE;
 const index=(x,y)=>y*cols+x,cell=p=>index(Math.floor(p.x/R617_TILE),Math.floor(p.y/R617_TILE));
 const start=cell(origin),end=cell(destination),prev=new Int32Array(cols*rows).fill(-1),queue=[start];
 prev[start]=start;
 for(let i=0;i<queue.length&&prev[end]<0;i++){
  const pos=queue[i],x=pos%cols,y=Math.floor(pos/cols);
  for(const n of [x>0?pos-1:-1,x<cols-1?pos+1:-1,y>0?pos-cols:-1,y<rows-1?pos+cols:-1]){
   if(n<0||prev[n]>=0)continue;
   const px=((n%cols)+.5)*R617_TILE,py=(Math.floor(n/cols)+.5)*R617_TILE;
   if(layout.solid(px,py,12))continue;
   prev[n]=pos;queue.push(n);
  }
 }
 assert.ok(prev[end]>=0,'B1 spawn must connect to final red-gold loot');
 const route=[];
 for(let at=end;;at=prev[at]){
  route.push({x:((at%cols)+.5)*R617_TILE,y:(Math.floor(at/cols)+.5)*R617_TILE});
  if(at===start)break;
 }
 return route.reverse();
}
function r617Drive(t,layout,waypoints,advance){
 const run=t.runRef(),dt=.04;
 let frames=0;
 // Isolate the geometry/transactions; previous R6.15 tests separately check guard patrols.
 run.enemies=[];run.pendingGuardPosts=[];run.spawnAt=1000000;
 for(let i=1;i<waypoints.length;i++){
  const destination=waypoints[i];let localFrames=0;
  while(Math.hypot(run.player.x-destination.x,run.player.y-destination.y)>3.8){
   const dx=destination.x-run.player.x,dy=destination.y-run.player.y;
   run.joy=Math.abs(dx)>Math.abs(dy)?{x:Math.sign(dx),y:0}:{x:0,y:Math.sign(dy)};
   advance(40);t.tick(dt);frames++;localFrames++;
   assert.equal(run.status,'playing','unexpected settlement before B1 exit');
   assert.equal(layout.solid(run.player.x,run.player.y,12),false,
    'actual player collision entered solid geometry');
   assert.ok(localFrames<600,'stuck trying to reach B1 tile '+i);
   assert.ok(frames<14000,'B1 navigation exceeded synthetic frame budget');
  }
 }
 run.joy={x:0,y:0};run.steer={x:0,y:0};
 return frames*dt;
}
for(const routeName of ['central','northern']){
 test('R6.17 full B1 ' + routeName + ' waypoint walkthrough banks only once after reload',async()=>{
  let now=1_000_000;
  const {t,layout,basementLayout,state,received}=await harness(()=>.3,{now:()=>now});
  const advance=milliseconds=>{now+=milliseconds};
  t.startRun();
  let r=t.runRef();
  const raidId=r.id;
  r.player.x=layout.basementKey.x;r.player.y=layout.basementKey.y;
  assert.equal(t.useBasementInteraction(),true,'grab authored surface key');
  assert.equal(r.basementKeyTaken,true);
  r.player.x=layout.basementEntrance.x;r.player.y=layout.basementEntrance.y;
  assert.equal(t.useBasementInteraction(),true,'enter authored B1 staircase');
  assert.equal(r.undergroundEntered,true);
  assert.equal(r.duration,420);
  const rare=basementLayout.authoredContainers.filter(c=>c.tier==='ultra')
   .sort((a,b)=>b.y-a.y)[0];
  const inwards=r617Path(basementLayout,basementLayout.start,rare);
  const outward=ReturnRoutesR617.plan(basementLayout).routes.find(v=>v.id===routeName);
  assert.ok(outward);
  const inwardSeconds=r617Drive(t,basementLayout,inwards,advance);
  assert.ok(Math.hypot(r.player.x-rare.x,r.player.y-rare.y)<6);
  t.openContainer();
  const cache=r.containers.find(c=>c.id===r.lootOpenId);
  assert.ok(cache&&r.paused,'loot must open in reachable map location');
  const quantity=cache.contents.length;
  assert.ok(quantity>0,'fixed scenario includes loot to extract');
  t.takeAllContainerItems({dataset:{container:cache.id,revision:String(r.lootOpenRevision||0)}});
  assert.equal(cache.contents.length,0);
  assert.equal(r.loot.length,quantity);
  t.closeContainer();
  assert.equal(r.paused,false);
  const afterLoot=t.snapshotRun();
  assert.ok(t.validCheckpoint(afterLoot));
  const remainingAtSave=t.remaining();
  state.exploreRun=afterLoot;t.resetRun();t.restoreRunIfNeeded();
  r=t.runRef();
  assert.ok(r&&r.paused,'restored B1 sortie waits for resume');
  assert.equal(r.id,raidId);
  assert.equal(r.undergroundEntered,true);
  assert.equal(r.duration,420);
  assert.equal(r.loot.length,quantity);
  assert.equal(r.containers.find(c=>c.id===cache.id).contents.length,0,
   'opened cache cannot refill after reload');
  assert.ok(Math.abs(t.remaining()-remainingAtSave)<.01);
  t.togglePause();
  const outwardSeconds=r617Drive(t,basementLayout,outward.points,advance);
  assert.ok(Math.hypot(r.player.x-basementLayout.fixedExit.x,
   r.player.y-basementLayout.fixedExit.y)<8,'actual joystick reaches the B1 extraction');
  assert.ok(inwardSeconds+outwardSeconds<90,
   'no-combat walkthrough should fit well inside the 120s B1 time bonus');
  assert.ok(t.remaining()>0);
  assert.equal(t.validCheckpoint(t.snapshotRun()),true);
  t.bank();
  assert.equal(state.exploreLastResult.status,'escaped');
  assert.equal(received.length,quantity,'all B1 cache items banked');
  t.bank();
  assert.equal(received.length,quantity,'no duplicate reward on repeated exit');
 });
}



// R6.18: Unlike R6.17 movement-only smoke tests, this comparison keeps
// authored patrols, visual detection, chasing and attack logic ON.
// It is a controlled straight-running bot, not real-player survival data.
function r618LiveWalk(t,layout,waypoints,advance){
 const run=t.runRef(),dt=.04;
 let frames=0,alertFrames=0,nearFrames=0,hits=0,maxGuards=0;
 let previousHp=run.player.hp;
 for(let i=1;i<waypoints.length;i++){
  const waypoint=waypoints[i];let local=0;
  while(Math.hypot(run.player.x-waypoint.x,run.player.y-waypoint.y)>3.8){
   const dx=waypoint.x-run.player.x,dy=waypoint.y-run.player.y;
   run.joy=Math.abs(dx)>Math.abs(dy)?{x:Math.sign(dx),y:0}:{x:0,y:Math.sign(dy)};
   advance(40);t.tick(dt);frames++;local++;
   assert.equal(layout.solid(run.player.x,run.player.y,12),false,
    'B1 live-AI movement may not cross a wall');
   if(run.enemies.some(e=>['alert','chase','windup','recover'].includes(e.mode)))
    alertFrames++;
   if(run.enemies.some(e=>Math.hypot(e.x-run.player.x,e.y-run.player.y)<180))
    nearFrames++;
   if(run.player.hp<previousHp)hits++;
   previousHp=run.player.hp;
   maxGuards=Math.max(maxGuards,run.enemies.length);
   assert.ok(local<600,'live enemy benchmark got stuck at waypoint '+i);
   assert.ok(frames<15000,'live enemy benchmark exceeded finite frame budget');
   assert.equal(run.status,'playing','the particular fixed-seed sprint died before returning');
  }
 }
 run.joy={x:0,y:0};run.steer={x:0,y:0};
 return {seconds:+(frames*dt).toFixed(2),alertSeconds:+(alertFrames*dt).toFixed(2),
  nearSeconds:+(nearFrames*dt).toFixed(2),hits,maxGuards};
}
for(const routeName of ['central','northern']){
 test('R6.18 live B1 guards are simulated on '+routeName+' return without duplicating loot',async tctx=>{
  let now=1_000_000;
  const {t,layout,basementLayout,state,received}=await harness(()=>.3,{now:()=>now});
  const advance=ms=>{now+=ms};
  t.startRun();const run=t.runRef();
  run.player.x=layout.basementKey.x;run.player.y=layout.basementKey.y;
  assert.equal(t.useBasementInteraction(),true);
  run.player.x=layout.basementEntrance.x;run.player.y=layout.basementEntrance.y;
  assert.equal(t.useBasementInteraction(),true);
  assert.equal(run.undergroundEntered,true);
  assert.equal(run.pendingGuardPosts.length,9);
  const rare=basementLayout.authoredContainers.filter(c=>c.tier==='ultra')
   .sort((a,b)=>b.y-a.y)[0];
  const inbound=r618LiveWalk(t,basementLayout,
   r617Path(basementLayout,basementLayout.start,rare),advance);
  t.openContainer();
  const cache=run.containers.find(c=>c.id===run.lootOpenId);
  assert.ok(cache&&run.paused,'the heavy sentry must allow a timed opening window');
  const count=cache.contents.length;
  assert.ok(count>0);
  t.takeAllContainerItems({dataset:{container:cache.id,revision:String(run.lootOpenRevision||0)}});
  t.closeContainer();
  const route=ReturnRoutesR617.plan(basementLayout).routes.find(r=>r.id===routeName);
  assert.ok(route);
  const outbound=r618LiveWalk(t,basementLayout,route.points,advance);
  assert.ok(outbound.maxGuards>=1,'guard AI must remain active rather than being removed');
  assert.ok(outbound.alertSeconds>1,'the new heavy patrol must register actual combat attention');
  assert.ok(outbound.seconds>inbound.seconds*.7,'return path must be traversed, not teleported');
  assert.ok(t.remaining()>0);
  assert.equal(t.validCheckpoint(t.snapshotRun()),true);
  t.bank();assert.equal(state.exploreLastResult.status,'escaped');
  assert.equal(received.length,count);
  t.bank();assert.equal(received.length,count);
  tctx.diagnostic('B1 enemy-ON '+routeName+': '+JSON.stringify({inbound,outbound,
   routeTiles:route.steps,remainingSeconds:+t.remaining().toFixed(2)}));
 });
}


// R6.19: reproduce the exact movement/AI under cargo and differing guard phases.
// The synthetic cargo exists only in the test run, not in the shipped loot pool.
function r619MeasureReturn(t,layout,points,advance,onFrame=null){
 const r=t.runRef(),dt=.04;
 let frames=0,alert=0,near=0,hits=0,lastHp=r.player.hp;
 let reached=0;
 for(let i=1;i<points.length;i++){
  let local=0;
  while(Math.hypot(points[i].x-r.player.x,points[i].y-r.player.y)>3.8){
   const dx=points[i].x-r.player.x,dy=points[i].y-r.player.y;
   r.joy=Math.abs(dx)>Math.abs(dy)?{x:Math.sign(dx),y:0}:{x:0,y:Math.sign(dy)};
   advance(40);t.tick(dt);frames++;local++;
   if(onFrame&&r.status==='playing')onFrame(r,frames);
   if(r.enemies.some(e=>['alert','chase','windup','recover'].includes(e.mode)))alert++;
   if(r.enemies.some(e=>Math.hypot(e.x-r.player.x,e.y-r.player.y)<180))near++;
   if(r.player.hp<lastHp)hits++;
   lastHp=r.player.hp;
   assert.equal(layout.solid(r.player.x,r.player.y,12),false,'R6.19 cargo route crosses wall');
   assert.ok(local<1100&&frames<15000,'R6.19 route stuck at waypoint '+i);
   if(r.status!=='playing'){
    r.joy={x:0,y:0};
    return {completed:false,seconds:+(frames*dt).toFixed(2),alertSeconds:+(alert*dt).toFixed(2),
     nearSeconds:+(near*dt).toFixed(2),hits,reached,reason:r.status};
   }
  }
  reached=i;
 }
 r.joy={x:0,y:0};r.steer={x:0,y:0};
 return {completed:true,seconds:+(frames*dt).toFixed(2),alertSeconds:+(alert*dt).toFixed(2),
  nearSeconds:+(near*dt).toFixed(2),hits,reached};
}
test('R6.19 cargo and guard-phase matrix uses live B1 AI and preserves cargo speed',async tctx=>{
 const matrix=[];
 for(const phase of [0,12]){
  for(const load of ['light','heavy']){
   for(const routeName of ['central','northern']){
    let now=1_000_000;
    const {t,layout,basementLayout}=await harness(()=>.3,{now:()=>now});
    const advance=ms=>{now+=ms};
    t.startRun();const r=t.runRef();
    r.player.x=layout.basementKey.x;r.player.y=layout.basementKey.y;
    assert.equal(t.useBasementInteraction(),true);
    r.player.x=layout.basementEntrance.x;r.player.y=layout.basementEntrance.y;
    assert.equal(t.useBasementInteraction(),true);
    const rare=basementLayout.authoredContainers.filter(c=>c.tier==='ultra')
     .sort((a,b)=>b.y-a.y)[0];
    // Controlled route start: keep all authored posts available, and advance AI
    // in place before setting the return waypoint to sample different patrol phases.
    r.player.x=rare.x;r.player.y=rare.y;
    for(let j=0;j<phase*25;j++){advance(40);t.tick(.04);if(r.status!=='playing')break;}
    assert.equal(r.status,'playing','pre-return guard phase killed stationary benchmark');
    if(load==='heavy'){
     const id='ITM-00002',weight=t.weightTenths(id),limit=Math.round(r.stats.weightLimit*10);
     assert.ok(weight>0);
     r.loot=Array.from({length:Math.ceil((limit+30)/weight)},(_,i)=>({id,q:0,tid:'r619-'+i}));
     assert.ok(t.v5CargoRisk().over>0,'heavy scenario exceeds actual carrying limit');
    }
    const factor=t.carrySpeedFactor(r.loot,r.stats.weightLimit);
    const route=ReturnRoutesR617.plan(basementLayout).routes.find(v=>v.id===routeName);
    const result=r619MeasureReturn(t,basementLayout,route.points,advance);
    matrix.push({phase,load,route:routeName,speedFactor:+factor.toFixed(3),...result});
    assert.ok(result.seconds>0);
    assert.ok(result.reached>0);
   }
  }
 }
 for(const phase of [0,12]){
  for(const route of ['central','northern']){
   const light=matrix.find(m=>m.phase===phase&&m.route===route&&m.load==='light');
   const heavy=matrix.find(m=>m.phase===phase&&m.route===route&&m.load==='heavy');
   assert.ok(heavy.speedFactor<light.speedFactor,'cargo must actually reduce movement speed');
   if(light.completed&&heavy.completed)assert.ok(heavy.seconds>light.seconds,
    'same route with heavier cargo must take longer');
  }
 }
 tctx.diagnostic('R6.19 B1 cargo x patrol-phase (synthetic): '+JSON.stringify(matrix));
});


// R6.20: actual sealed U08 rewards, no synthetic preloaded inventory.
// The pause-menu discard must change speed, preserve the protected item and
// survive a checkpoint restore before an AI-on northern extraction.
test('R6.20 sealed B1 cache loot -> manual discard -> restored northern escape',async tctx=>{
 let now=1_000_000;
 const {t,layout,basementLayout,state,received,gameWindow}=await harness(()=>.3,{now:()=>now});
 const advance=ms=>{now+=ms};
 t.startRun();const r=t.runRef();
 r.player.x=layout.basementKey.x;r.player.y=layout.basementKey.y;
 assert.equal(t.useBasementInteraction(),true);
 r.player.x=layout.basementEntrance.x;r.player.y=layout.basementEntrance.y;
 assert.equal(t.useBasementInteraction(),true);
 const rare=basementLayout.authoredContainers.filter(c=>c.tier==='ultra')
  .sort((a,b)=>b.y-a.y)[0];
 r.player.x=rare.x;r.player.y=rare.y;
 t.openContainer();
 const cache=r.containers.find(c=>c.id===r.lootOpenId);
 assert.ok(cache&&cache.contents.length>0&&r.paused);
 const sealed=cache.contents.map(c=>({...c}));
 t.takeAllContainerItems({dataset:{container:cache.id,revision:String(r.lootOpenRevision||0)}});
 assert.equal(cache.contents.length,0);
 assert.equal(r.loot.length,sealed.length);
 t.closeContainer();
 const original=r.loot.map(v=>({...v}));
 const initial=t.v5CargoRisk();
 const keep=original.reduce((a,b)=>t.lootBaseValue(a)>=t.lootBaseValue(b)?a:b);
 gameWindow.explorationAction({dataset:{explore:'protect',i:String(r.loot.findIndex(v=>v.tid===keep.tid)),tid:String(keep.tid)}});
 assert.ok(r.safeIds.includes(keep.tid));
 // Reduce carrying capacity only in the test; rewards and item weights remain real.
 r.stats.weightLimit=Math.max(1,initial.weight/10-1);
 const before=t.v5CargoRisk();
 assert.ok(before.over>0,'actual cache must be overweight under test-only capacity');
 const candidates=r.loot.filter(v=>v.tid!==keep.tid).map(v=>({
  tid:v.tid,id:v.id,weight:t.weightTenths(v.id),value:t.lootBaseValue(v)
 })).sort((a,b)=>b.weight-a.weight);
 assert.ok(candidates.length>0,'need an unprotected actual reward to discard');
 const dropped=candidates[0],i=r.loot.findIndex(v=>v.tid===dropped.tid);
 const dropButton={dataset:{explore:'drop',i:String(i),tid:String(dropped.tid)}};
 gameWindow.explorationAction(dropButton);
 assert.ok(r.loot.some(v=>v.tid===dropped.tid),'first tap cannot lose real B1 reward');
 gameWindow.explorationAction(dropButton);
 assert.ok(!r.loot.some(v=>v.tid===dropped.tid));
 assert.ok(r.loot.some(v=>v.tid===keep.tid));
 assert.ok(r.safeIds.includes(keep.tid),'protected valuable item remains protected');
 const after=t.v5CargoRisk();
 assert.ok(after.weight<before.weight);
 assert.ok(after.pct>=before.pct,'discard must not slow the player');
 assert.equal(t.validCheckpoint(t.snapshotRun()),true);
 const snap=t.snapshotRun();
 state.exploreRun=snap;t.resetRun();t.restoreRunIfNeeded();
 const restored=t.runRef();
 assert.ok(restored&&restored.paused);
 assert.equal(restored.loot.length,original.length-1);
 assert.ok(restored.safeIds.includes(keep.tid));
 assert.equal(restored.containers.find(c=>c.id===cache.id).contents.length,0);
 t.togglePause();
 const route=ReturnRoutesR617.plan(basementLayout).routes.find(v=>v.id==='northern');
 const outcome=r619MeasureReturn(t,basementLayout,route.points,advance);
 assert.ok(outcome.reached>0);
 if(outcome.completed){
  t.bank();assert.equal(state.exploreLastResult.status,'escaped');
  assert.equal(received.length,original.length-1);
  t.bank();assert.equal(received.length,original.length-1);
 }
 tctx.diagnostic('R6.20 actual sealed loot discard: '+JSON.stringify({
  original:original.length,initialWeight:initial.weight,before,after,
  discardedId:dropped.id,keptProtected:keep.id,outcome
 }));
});


// R6.21: ordinary V5 loot is not destroyed by a stray mobile thumb press.
// Confirmation expires, is item-bound, and does not change the raid format.
test('R6.21 V5 bag discard needs two taps on the same item within four seconds',async()=>{
 let now=1_000_000;
 const {t,gameWindow}=await harness(()=>.5,{now:()=>now});
 t.startRun();const r=t.runRef();
 r.loot=[{id:'ITM-00002',q:0,tid:1},{id:'ITM-00003',q:1,tid:2}];
 r.lootSerial=3;r.safeIds=[];
 assert.match(t.lootRowsV5(),/aria-label="家電製品を捨てる（確認が必要）">捨てる/);
 const button={dataset:{explore:'drop',i:'0',tid:'1'},textContent:'捨てる',setAttribute(){}};
 gameWindow.explorationAction(button);
 assert.equal(r.loot.length,2,'first tap must never discard');
 assert.equal(button.textContent,'確認');
 assert.equal(button.dataset.confirm,'true');
 assert.ok(t.validCheckpoint(t.snapshotRun()));
 now+=4100;
 gameWindow.explorationAction(button);
 assert.equal(r.loot.length,2,'expired confirmation cannot discard');
 gameWindow.explorationAction(button);
 assert.deepEqual(r.loot.map(v=>v.tid),[2],'second timely tap discards only that item');
 assert.ok(t.validCheckpoint(t.snapshotRun()));
});
test('R6.21 stale V5 bag token cannot arm another item; protected item stays confirmed',async()=>{
 let now=2_000_000;
 const {t,gameWindow}=await harness(()=>.5,{now:()=>now});
 t.startRun();const r=t.runRef();
 r.loot=[{id:'ITM-00003',q:1,tid:5},{id:'ITM-00002',q:0,tid:6}];
 r.lootSerial=7;r.safeIds=[5];
 const stale={dataset:{explore:'drop',i:'1',tid:'5'},textContent:'捨てる'};
 gameWindow.explorationAction(stale);
 assert.equal(stale.dataset.confirm,undefined);
 assert.deepEqual(r.loot.map(v=>v.tid),[5,6]);
 const protectedButton={dataset:{explore:'drop',i:'0',tid:'5'}};
 gameWindow.explorationAction(protectedButton);
 assert.deepEqual(r.loot.map(v=>v.tid),[6],
  'existing protected-item native confirmation remains unchanged');
 assert.deepEqual(r.safeIds,[]);
 assert.ok(t.validCheckpoint(t.snapshotRun()));
});


// R6.22: briefing is part of the ordinary pre-sortie render, never a
// blocking tutorial or a new saved raid field. V4 keeps its old presentation.
test('R6.22 V5 new player sees three clear actions without blocking sortie',async()=>{
 const {t,gameWindow,state}=await harness(()=>.4);
 const before=JSON.stringify({equip:state.exploreEquip,inv:state.inv,save:state.exploreRun});
 const html=t.contents();
 assert.match(html,/class="exp-sortie-guide"/);
 assert.match(html,/id="exp-sortie-guide-title"/);
 assert.match(html,/装備なしでも出撃できます/);
 assert.match(html,/左下をタッチして移動/);
 assert.match(html,/右下「調べる」→開封画面で「取る」→「探索に戻る」/);
 assert.match(html,/安全ポーチに最大2点保護/);
 assert.match(html,/地下は任意の高リスクエリア/);
 assert.match(html,/<details class="exp-rules-details"><summary>/);
 assert.match(html,/<details class="exp-guide-tools"><summary>/);
 assert.ok(html.indexOf('exp-sortie-guide')<html.indexOf('exp-loadout'),
  'the first instructions must appear before 7 equipment slots');
 assert.match(html,/data-explore="preview-map"/);
 assert.match(html,/data-explore="start"/);
 assert.equal(JSON.stringify({equip:state.exploreEquip,inv:state.inv,save:state.exploreRun}),before,
  'reading the guide may not mutate saves or equipment');
 gameWindow.explorationAction({dataset:{explore:'start'}});
 assert.equal(t.runRef().mapVersion,5,'no equipment or tutorial completion required');
 assert.ok(t.validCheckpoint(t.snapshotRun()));
 assert.equal(Object.hasOwn(t.snapshotRun(),'tutorial'),false);
});
test('R6.22 V4 old sortie remains guide-free while V5 advanced links stay accessible',async()=>{
 const {t,gameWindow}=await harness(()=>.4);
 gameWindow.explorationAction({dataset:{explore:'layout-classic'}});
 const old=t.contents();
 assert.doesNotMatch(old,/class="exp-sortie-guide"/);
 assert.doesNotMatch(old,/class="exp-rules-details"/);
 assert.match(old,/7枠装備を選ぶ/);
 gameWindow.explorationAction({dataset:{explore:'layout-tiled'}});
 const v5=t.contents();
 assert.match(v5,/class="exp-sortie-guide"/);
 assert.match(v5,/href="map-inspector.html\?floor=1f"/);
 assert.match(v5,/href="maps\/indoor\/demo.html"/);
 assert.ok(v5.indexOf('exp-sortie-guide')<v5.indexOf('exp-guide-tools'));
 assert.ok(v5.indexOf('exp-guide-tools')<v5.indexOf('exp-loadout'));
 const css=read('exploration.css');
 assert.match(css,/R6\.22: briefing first/);
 assert.match(css,/\.exp-rules-details>summary,.exp-guide-tools>summary\{[^}]*min-height:44px/);
});


// R6.23: inspect real new-run state and HUD without assuming actual device taps.
test('R6.23 new V5 sortie teaches movement, nearby loot and extraction without extra HUD',async()=>{
 let now=1_000_000;
 const {t,layout,dom}=await harness(()=>.3,{now:()=>now});
 const toast={dataset:{},textContent:''};
 dom.set('exp-action-toast',toast);
 t.startRun();const r=t.runRef();
 assert.equal(r.mapVersion,5);
 assert.ok(r.introCoach);
 assert.match(t.v5IntroCoachHint(),/左下をタッチして移動/);
 const before=t.snapshotRun();
 assert.equal(Object.hasOwn(before,'introCoach'),false,'coaching cannot change checkpoint format');
 now+=3000;t.updateHUD(true);
 assert.equal(toast.dataset.active,'true');
 assert.equal(toast.dataset.guide,'true');
 assert.match(toast.textContent,/左下をタッチして移動/);
 const cache=r.containers.find(c=>c.contents.length);
 assert.ok(cache);
 r.player.x=cache.x;r.player.y=cache.y;
 t.updateHUD(true);
 assert.match(toast.textContent,/右下「調べる」→開封画面で「取る」/);
 assert.equal(r.loot.length,0,'guidance must never collect or create loot');
 assert.ok(t.validCheckpoint(t.snapshotRun()));
 r.player.x=layout.start.x;r.player.y=layout.start.y;
 now+=18000;t.updateHUD(true);
 assert.equal(t.v5IntroCoachHint(),'','intro hints expire after 20 active seconds');
 assert.equal(toast.dataset.active,'false');
 assert.equal(toast.dataset.guide,'false');
});
test('R6.23 first loot guidance respects notifications, combat, bag, pause and restore',async()=>{
 let now=2_000_000;
 const {t,dom,state,gameWindow}=await harness(()=>.4,{now:()=>now});
 const toast={dataset:{},textContent:''};
 dom.set('exp-action-toast',toast);
 t.startRun();const r=t.runRef();
 r.enemies=[];r.pendingGuardPosts=[];
 const cache=r.containers.find(c=>c.contents.length);
 r.player.x=cache.x;r.player.y=cache.y;
 t.openContainer();assert.ok(r.paused);
 t.takeContainerItem({dataset:{container:cache.id,i:'0'}});
 assert.ok(r.loot.length>0);
 assert.equal(t.v5IntroCoachHint(),'','no hints while container is open');
 t.closeContainer();assert.equal(r.paused,false);
 t.updateHUD(true);
 assert.match(t.v5IntroCoachHint(),/⏸で停止→安全ポーチに最大2点保護/);
 now+=3000;t.updateHUD(true);
 assert.equal(toast.dataset.guide,'true');
 assert.match(toast.textContent,/出口で「脱出する」/);
 // A normal notice is more important than onboarding.
 r.message='実際の操作通知';r.messageUntil=now+2000;t.updateHUD(true);
 assert.equal(toast.dataset.guide,'false');
 assert.equal(toast.textContent,'実際の操作通知');
 // Even after notification, an open backpack hides the guide.
 r.messageUntil=0;
 const bag={classList:{open:false,toggle(v){this.open=!this.open;return this.open},
  contains(v){return this.open},remove(v){this.open=false}}};
 dom.set('exp-backpack',bag);
 gameWindow.explorationAction({dataset:{explore:'bag'}});
 assert.equal(bag.classList.open,true);
 assert.equal(toast.dataset.active,'false');
 gameWindow.explorationAction({dataset:{explore:'bag-close'}});
 assert.equal(toast.dataset.guide,'true');
 r.enemies=[{mode:'chase'}];t.updateHUD(true);
 assert.equal(toast.dataset.active,'false','combat takes priority over tips');
 r.enemies=[];t.togglePause();assert.equal(toast.dataset.active,'false');
 t.togglePause();
 now+=10000;t.updateHUD(true);
 assert.equal(toast.dataset.active,'false','first loot tip expires');
 const saved=t.snapshotRun();
 assert.equal(Object.hasOwn(saved,'introCoach'),false);
 state.exploreRun=saved;t.resetRun();t.restoreRunIfNeeded();
 const restored=t.runRef();
 assert.ok(restored.paused);
 assert.equal(restored.introCoach,undefined);
 t.togglePause();assert.equal(t.v5IntroCoachHint(),'','restore never restarts onboarding');
 assert.ok(t.validCheckpoint(t.snapshotRun()));
});
test('R6.23 old V4 uses no first-sortie coach and CSS keeps thumb controls clear',async()=>{
 const {t,gameWindow}=await harness(()=>.7);
 gameWindow.explorationAction({dataset:{explore:'layout-classic'}});
 t.startRun();assert.equal(t.runRef().mapVersion,4);
 assert.equal(t.v5IntroCoachHint(),'');
 assert.equal(Object.hasOwn(t.snapshotRun(),'introCoach'),false);
 const css=read('exploration.css');
 assert.match(css,/R6\.23: short, touch-transparent coaching/);
 assert.match(css,/\.exp-action-toast\[data-guide="true"\]\{[^}]*pointer-events:none!important/);
 const html=t.contents();assert.doesNotMatch(html,/data-guide="true"/);
});


// R6.24: return orientation is derived from the actual current-floor exit,
// never a guessed route through walls, patrols or hatch shutters.
test('R6.24 1F exit hint uses the real Tiled exit and prioritizes final interaction',async()=>{
 let now=1_000_000;
 const {t,layout,dom,state}=await harness(()=>.3,{now:()=>now});
 const objective={textContent:''},risk={textContent:'',dataset:{}};
 dom.set('exp-vault-objective',objective);dom.set('exp-extraction-stakes',risk);
 t.startRun();const run=t.runRef();
 const initial=t.v5ExitDirection();
 assert.equal(initial.floor,'1F出口');
 assert.equal(initial.near,false);
 assert.ok(initial.distancePx>58);
 assert.match(initial.detail,/直線/);
 assert.match(initial.detail,/壁・シャッター・警備を考慮しない/);
 assert.match(t.mapPanel(),/exp-map-exit-guide/);
 assert.match(t.mapPanel(),/緑の印がこの階の実際の出口/);
 run.loot=[{id:'ITM-00002',q:0,tid:99}];run.lootSerial=100;
 t.updateHUD(true);
 assert.match(risk.textContent,/出口の直線方向：1F出口/);
 assert.equal(risk.dataset.risk,'none');
 assert.equal(risk.dataset.direction,'true');
 run.player.x=layout.fixedExit.x;run.player.y=layout.fixedExit.y;
 t.updateHUD(true);
 assert.equal(t.v5ExitDirection().near,true);
 assert.match(objective.textContent,/脱出口に到着：右下「脱出する」/);
 assert.match(risk.textContent,/脱出口に到着/);
 assert.ok(t.validCheckpoint(t.snapshotRun()));
 assert.equal(Object.hasOwn(t.snapshotRun(),'exitDirection'),false);
 now=run.start+270000;run.player.x=layout.start.x;run.player.y=layout.start.y;
 t.updateHUD(true);
 assert.match(objective.textContent,/帰還優先/);
 assert.match(objective.textContent,/経路は詳細地図/);
 assert.equal(state.exploreRun?.mapVersion,5);
});
test('R6.24 sealed vault warns of hatch before exit; alarm keeps route progress',async()=>{
 const {t,layout,dom}=await harness(()=>.1);
 const objective={textContent:''};dom.set('exp-vault-objective',objective);
 t.startRun();const run=t.runRef();
 run.vaultSealed=true;run.vaultEntered=true;
 run.player.x=layout.vaultHatch.x;run.player.y=layout.vaultHatch.y;
 assert.equal(t.v5ExitDirection().blocked,true);
 assert.match(t.v5ExitDirection().detail,/非常ハッチ/);
 assert.match(t.mapPanel(),/非常ハッチから警報下の帰路/);
 t.updateHUD(true);
 assert.match(objective.textContent,/入口封鎖：非常ハッチ/);
 run.vaultHatchUsed=true;run.vaultAlarm=true;
 const route=layout.escapeRoute;
 run.player.x=route[0].x;run.player.y=route[0].y;
 t.updateHUD(true);
 assert.match(objective.textContent,/帰還路約0%/);
 run.player.x=route[route.length-1].x;run.player.y=route[route.length-1].y;
 t.updateHUD(true);
 assert.match(objective.textContent,/帰還路約100%/);
 assert.match(objective.textContent,/脱出口に到着/);
});
test('R6.24 B1 direction targets underground exit; legacy V4 and saves stay untouched',async()=>{
 const {t,layout,basementLayout,gameWindow,state}=await harness(()=>.2);
 t.startRun();const r=t.runRef();
 r.player.x=layout.basementKey.x;r.player.y=layout.basementKey.y;
 assert.equal(t.useBasementInteraction(),true);
 r.player.x=layout.basementEntrance.x;r.player.y=layout.basementEntrance.y;
 assert.equal(t.useBasementInteraction(),true);
 assert.equal(r.undergroundEntered,true);
 const guide=t.v5ExitDirection();
 assert.equal(guide.floor,'B1専用出口');
 assert.equal(guide.near,false);
 assert.ok(Math.abs(guide.distancePx-Math.hypot(basementLayout.fixedExit.x-r.player.x,
  basementLayout.fixedExit.y-r.player.y))<.01);
 const map=t.mapPanel();
 assert.match(map,/exp-map-exit-guide/);
 assert.match(map,/B1専用出口/);
 assert.ok(map.includes('cx="'+basementLayout.fixedExit.x+'" cy="'+basementLayout.fixedExit.y+'"'),
  'underground map must mark the real basement exit');
 const before=t.snapshotRun();
 assert.equal(Object.hasOwn(before,'exitDirection'),false);
 state.exploreRun=before;t.resetRun();t.restoreRunIfNeeded();
 assert.equal(t.v5ExitDirection().floor,'B1専用出口');
 assert.equal(t.validCheckpoint(t.snapshotRun()),true);
 const legacy=await harness(()=>.2);
 legacy.gameWindow.explorationAction({dataset:{explore:'layout-classic'}});
 legacy.t.startRun();
 assert.equal(legacy.t.runRef().mapVersion,4);
 assert.equal(legacy.t.v5ExitDirection(),null);
 assert.equal(legacy.t.v5ObjectiveText(),'');
 assert.doesNotMatch(legacy.t.mapPanel(),/exp-map-exit-guide/);
});


// R6.30: audible cache inspection is finite, uses only authored high/ultra
// cache coordinates, and survives checkpoints via existing enemy search fields.
function r630PatrolNear(t,layout,cache,offset){
 const x=cache.x+offset<=layout.w-24?cache.x+offset:cache.x-offset;
 const y=cache.y;
 const def=t.enemyDefinition('normal');
 return t.restoreEnemy({x,y,kind:'normal',hp:def.hp,mode:'patrol',
  homeX:x,homeY:y,facingX:1,facingY:0,attackAt:99,lastSeen:-999});
}
test('R6.30 high cache pickup draws one nearby idle guard to cache, never live player, and restores safely',async()=>{
 const {t,layout,state}=await harness(()=>.9);
 t.startRun();const r=t.runRef();
 const cache=r.containers.find(c=>layout.supplyTierForContainer(c)==='high'&&c.contents.length);
 assert.ok(cache,'actual purple Tiled cache has sealed reward');
 const near=r630PatrolNear(t,layout,cache,72);
 const far=t.restoreEnemy({x:cache.x<layout.w/2?layout.w-24:24,
  y:cache.y<layout.h/2?layout.h-24:24,kind:'normal',
  hp:t.enemyDefinition('normal').hp,mode:'patrol',homeX:24,homeY:24,
  facingX:1,facingY:0,attackAt:99,lastSeen:-999});
 assert.ok(Math.hypot(far.x-cache.x,far.y-cache.y)>340);
 r.enemies=[near,far];r.pendingGuardPosts=[];r.player.x=cache.x;r.player.y=cache.y;
 const initialEnemies=r.enemies.length,initialContents=cache.contents.length;
 t.openContainer();assert.equal(r.lootOpenId,cache.id);
 assert.equal(r.paused,true,'inspection begins only upon successful pickup, not opening menu');
 assert.equal(near.mode,'patrol');
 assert.match(t.pausePanel(),/回収地点を調査する場合があります/);
 t.takeContainerItem({dataset:{container:cache.id,i:'0'}});
 assert.equal(cache.contents.length,initialContents-1);
 assert.equal(r.loot.length,1);
 assert.equal(r.enemies.length,initialEnemies,'no spawned guards');
 assert.equal(near.mode,'search','idle guard must investigate physical noise');
 assert.equal(near.lastX,cache.x);
 assert.equal(near.lastY,cache.y);
 assert.equal(near.lastSeen,-999,'audible noise is NOT visual player detection');
 assert.equal(near.notice,0);
 assert.equal(near.attackAt,99,'no instant attack permission');
 assert.equal(far.mode,'patrol','out-of-earshot patrol keeps original route');
 assert.equal(r.player.x,cache.x);
 assert.equal(r.player.y,cache.y);
 assert.ok(t.validCheckpoint(t.snapshotRun()));
 assert.equal(Object.hasOwn(t.snapshotRun(),'cacheNoiseNote'),false);
 const frozenEnd=near.searchUntil;
 t.closeContainer();
 assert.equal(r.paused,false);
 assert.match(r.message,/回収音に反応/);
 assert.equal(near.searchUntil,frozenEnd,'resuming does not duplicate search');
 const saved=t.snapshotRun();
 state.exploreRun=saved;t.resetRun();t.restoreRunIfNeeded();
 const restored=t.runRef();
 assert.ok(restored.paused);
 const scout=restored.enemies.find(e=>e.mode==='search');
 assert.ok(scout);
 assert.equal(scout.lastX,cache.x);
 assert.equal(scout.lastY,cache.y);
 assert.equal(scout.searchUntil,frozenEnd,'bounded search survives checkpoint');
 assert.ok(t.validCheckpoint(t.snapshotRun()));
});
test('R6.30 normal pickup and already-open high cache never cause a second noise investigation',async()=>{
 const {t,layout}=await harness(()=>.9);
 t.startRun();const r=t.runRef();
 const ordinary=r.containers.find(c=>!['high','ultra'].includes(layout.supplyTierForContainer(c))&&c.contents.length);
 const high=r.containers.find(c=>layout.supplyTierForContainer(c)==='high'&&c.contents.length);
 assert.ok(ordinary&&high);
 const guard=r630PatrolNear(t,layout,ordinary,70);
 r.enemies=[guard];r.pendingGuardPosts=[];
 r.player.x=ordinary.x;r.player.y=ordinary.y;
 t.openContainer();assert.equal(r.lootOpenId,ordinary.id);
 t.takeContainerItem({dataset:{container:ordinary.id,i:'0'}});
 assert.equal(guard.mode,'patrol','ordinary items are quiet');
 t.closeContainer();
 assert.doesNotMatch(r.message,/回収音に反応/);
 // A cache can be opened yet retain sealed contents; subsequent pickup is quiet.
 high.opened=true;
 guard.x=high.x+60<=layout.w-24?high.x+60:high.x-60;
 guard.y=high.y;guard.homeX=guard.x;guard.homeY=guard.y;
 r.player.x=high.x;r.player.y=high.y;
 t.openContainer();assert.equal(r.lootOpenId,high.id);
 t.takeContainerItem({dataset:{container:high.id,i:'0'}});
 assert.equal(guard.mode,'patrol','only first actual pickup may cause inspection');
 assert.equal(r.cacheNoiseNote,undefined);
 assert.ok(t.validCheckpoint(t.snapshotRun()));
});
test('R6.30 red-gold batch pickup has longer 340px hearing radius but no extra spawns',async()=>{
 const {t,layout}=await harness(()=>.9);
 t.startRun();const r=t.runRef();
 const ultra=r.containers.find(c=>layout.supplyTierForContainer(c)==='ultra'&&c.contents.length);
 assert.ok(ultra,'actual ultra Tiled cache must contain sealed loot');
 const guard=r630PatrolNear(t,layout,ultra,310);
 assert.ok(Math.hypot(guard.x-ultra.x,guard.y-ultra.y)<=340);
 assert.ok(Math.hypot(guard.x-ultra.x,guard.y-ultra.y)>270);
 r.enemies=[guard];r.pendingGuardPosts=[];
 r.player.x=ultra.x;r.player.y=ultra.y;
 const sealed=ultra.contents.map(c=>({...c}));
 t.openContainer();assert.equal(r.lootOpenId,ultra.id);
 t.takeAllContainerItems({dataset:{container:ultra.id}});
 assert.equal(ultra.contents.length,0);
 assert.equal(r.loot.length,sealed.length,'all loot is preserved without rerolls');
 assert.equal(guard.mode,'search','nearby patrol hears red-gold cache');
 assert.equal(r.enemies.length,1);
 assert.equal(guard.lastX,ultra.x);
 assert.equal(guard.lastY,ultra.y);
 assert.equal(guard.lastSeen,-999);
 assert.ok(t.validCheckpoint(t.snapshotRun()));
 t.closeContainer();
 assert.match(r.message,/回収音に反応/);
 assert.equal(r.enemies.length,1);
});


// R6.31: the preview follows the SAME B1 Tiled passability as the audit
// routes; its travel seconds are theoretical movement bounds, NOT a live ETA.
test('R6.31 underground detailed map compares two real Tiled return routes without overlaying controls',async()=>{
 const {t,layout,basementLayout}=await harness(()=>.31);
 t.startRun();const r=t.runRef();
 assert.equal(t.v5BasementReturnChoices(),null,'surface map has no B1-only overlay');
 assert.doesNotMatch(t.mapPanel(),/exp-b1-return-guide/);
 assert.doesNotMatch(t.v5FacilityPlanSvg(basementLayout,null),/data-b1-route/,'pre-sortie map stays unchanged');
 r.basementKeyTaken=true;r.player.x=layout.basementEntrance.x;r.player.y=layout.basementEntrance.y;
 assert.equal(t.enterBasement(),true);
 assert.equal(r.undergroundEntered,true);
 const choices=t.v5BasementReturnChoices();
 assert.ok(choices);
 const plan=ReturnRoutesR617.plan(basementLayout);
 assert.equal(plan.complete,true);
 assert.deepEqual(choices.routes.map(q=>[q.id,q.steps]),plan.routes.map(q=>[q.id,q.steps]));
 assert.deepEqual(choices.routes.map(q=>q.steps),[41,63],'central is shorter than northern by actual passability');
 for(const route of choices.routes){
  assert.ok(route.secondsAtCurrentLoad>0);
  assert.ok(Number.isInteger(route.nearbyPosts)&&route.nearbyPosts>=0&&route.nearbyPosts<=basementLayout.guardPosts.length);
  assert.deepEqual(route.points,plan.routes.find(q=>q.id===route.id).points);
 }
 t.setB1RouteView('compare'); // R6.31's original two-branch comparison now lives behind a map-only switch.
 const html=t.mapPanel();
 assert.match(html,/exp-b1-return-guide/);
 assert.match(html,/41タイル/);
 assert.match(html,/63タイル/);
 assert.match(html,/data-b1-route="central"/);
 assert.match(html,/data-b1-route="northern"/);
 assert.match(html,/赤金保管地点/);
 assert.match(html,/現在地からの最短案内ではありません/);
 assert.match(html,/敵の巡回位置・索敵/);
 assert.ok(t.validCheckpoint(t.snapshotRun()));
 const snapshot=t.snapshotRun();
 assert.equal(Object.hasOwn(snapshot,'returnRoute'),false,'route comparison is display only');
 assert.equal(Object.hasOwn(snapshot,'routeEstimate'),false);
});

test('R6.31 heavier recovered cargo lengthens both route lower bounds and survives checkpoint reload',async()=>{
 const {t,layout,basementLayout,state}=await harness(()=>.31);
 t.startRun();const r=t.runRef();
 r.basementKeyTaken=true;r.player.x=layout.basementEntrance.x;r.player.y=layout.basementEntrance.y;
 assert.equal(t.enterBasement(),true);
 const before=t.v5BasementReturnChoices(),baseSpeed=before.cargo.pct;
 const rare=basementLayout.authoredContainers.filter(c=>c.tier==='ultra').sort((a,b)=>b.y-a.y)[0];
 r.player.x=rare.x;r.player.y=rare.y;
 t.openContainer();
 assert.equal(r.paused,true);
 const chest=r.containers.find(c=>c.id===r.lootOpenId);
 assert.ok(chest&&chest.contents.length);
 const original=chest.contents.map(v=>({...v}));
 t.takeAllContainerItems({dataset:{container:chest.id,revision:String(r.lootOpenRevision||0)}});
 assert.equal(r.loot.length,original.length);
 t.closeContainer();
 r.stats.weightLimit=Math.max(1,t.v5CargoRisk().weight/10-2.5); // test-only heavy load
 const heavier=t.v5BasementReturnChoices();
 assert.ok(heavier.cargo.pct<baseSpeed,'actual sealed B1 loot and test-only smaller bag limit affect speed');
 for(let i=0;i<2;i++)assert.ok(heavier.routes[i].secondsAtCurrentLoad>before.routes[i].secondsAtCurrentLoad,
  'both branches must become slower under increased load');
 assert.ok(t.validCheckpoint(t.snapshotRun()));
 const saved=t.snapshotRun();
 state.exploreRun=saved;t.resetRun();t.restoreRunIfNeeded();
 assert.ok(t.runRef().paused);
 const restored=t.v5BasementReturnChoices();
 assert.deepEqual(restored.routes.map(v=>v.secondsAtCurrentLoad),heavier.routes.map(v=>v.secondsAtCurrentLoad));
 assert.deepEqual(restored.routes.map(v=>v.nearbyPosts),heavier.routes.map(v=>v.nearbyPosts));
 assert.equal(t.runRef().loot.length,original.length);
 assert.ok(t.validCheckpoint(t.snapshotRun()));
});

test('R6.31 multiple sealed-loot seeds compare B1 patrol-on escapes for both cargo loads',async tctx=>{
 const readings=[];
 for(const seed of [.23,.73]){
  for(const load of ['normal','heavy']){
   for(const routeId of ['central','northern']){
    let now=1_000_000;
    const {t,layout,basementLayout}=await harness(()=>seed,{now:()=>now});
    const advance=ms=>{now+=ms};
    t.startRun();const r=t.runRef();
    r.basementKeyTaken=true;r.player.x=layout.basementEntrance.x;r.player.y=layout.basementEntrance.y;
    assert.equal(t.enterBasement(),true);
    const rare=basementLayout.authoredContainers.filter(c=>c.tier==='ultra').sort((a,b)=>b.y-a.y)[0];
    r.player.x=rare.x;r.player.y=rare.y;
    t.activateFacilityGuardPosts(); // retain live, Tiled-authored patrols
    t.openContainer();
    assert.equal(r.paused,true,'controlled cache must be reachable before return test');
    const chest=r.containers.find(c=>c.id===r.lootOpenId);
    assert.ok(chest&&chest.contents.length);
    t.takeAllContainerItems({dataset:{container:chest.id,revision:String(r.lootOpenRevision||0)}});
    t.closeContainer();
    assert.ok(r.loot.length>=2,'use actual sealed U08 items, not synthetic earnings');
    if(load==='heavy')r.stats.weightLimit=Math.max(1,t.v5CargoRisk().weight/10-2.5);
    const factor=t.carrySpeedFactor(r.loot,r.stats.weightLimit);
    const route=ReturnRoutesR617.plan(basementLayout).routes.find(x=>x.id===routeId);
    assert.ok(route);
    const result=r619MeasureReturn(t,basementLayout,route.points,advance);
    readings.push({seed,load,route:routeId,weightKg:t.v5CargoRisk().weight/10,
     speedFactor:Number(factor.toFixed(3)),guardsAtEnd:r.enemies.length,...result});
    assert.ok(result.seconds>0,'real AI and collision must be simulated for some duration');
    assert.ok(result.reached>0,'player must make progress');
   }
  }
 }
 for(const seed of [.23,.73])for(const routeId of ['central','northern']){
  const normal=readings.find(v=>v.seed===seed&&v.route===routeId&&v.load==='normal');
  const heavy=readings.find(v=>v.seed===seed&&v.route===routeId&&v.load==='heavy');
  assert.ok(heavy.speedFactor<normal.speedFactor,'more cargo cannot be faster');
  if(normal.completed&&heavy.completed)assert.ok(heavy.seconds>normal.seconds,
   'same route with heavier load must take longer');
 }
 tctx.diagnostic('R6.31 B1 real sealed loot / cargo / patrol AI matrix: '+JSON.stringify(readings));
});


// R6.32 adds an ACTUAL current-player-tile shortest path, separate from
// R6.31's two historical red-gold-origin routes. It never sees live guards.
test('R6.32 current-position B1 path uses only real Tiled walkable four-neighbour cells',async()=>{
 const {layout,basementLayout}=await harness(()=>.21);
 const routes=require('../map-return-routes.js');
 assert.equal(routes.planFrom(layout,layout.start),null,'1F cannot ask the B1 planner');
 const rare=basementLayout.authoredContainers.filter(c=>c.tier==='ultra').sort((a,b)=>b.y-a.y)[0];
 const live=routes.planFrom(basementLayout,{x:rare.x,y:rare.y});
 assert.ok(live);
 assert.equal(live.steps,41,'shortest red-gold-origin path equals the 41-tile central option');
 assert.equal(live.points.length,live.steps+1);
 assert.equal(live.cells.length,live.points.length);
 assert.equal(live.points[0].x,Math.floor(rare.x/48)*48+24);
 assert.equal(live.points[0].y,Math.floor(rare.y/48)*48+24);
 assert.deepEqual(live.exit,{x:basementLayout.fixedExit.x,y:basementLayout.fixedExit.y});
 for(let i=0;i<live.points.length;i++){
  const p=live.points[i];
  assert.equal(basementLayout.solid(p.x,p.y,12),false,'each path tile must be traversable');
  if(i>0)assert.equal(Math.abs(p.x-live.points[i-1].x)+Math.abs(p.y-live.points[i-1].y),48,
   'no diagonal wall-cutting or teleportation');
 }
 const exitPath=routes.planFrom(basementLayout,basementLayout.fixedExit);
 assert.equal(exitPath.steps,0,'standing on exit should show zero travel tiles');
 assert.equal(routes.planFrom(basementLayout,{x:-1,y:24}),null);
 assert.equal(routes.planFrom(basementLayout,{x:Infinity,y:24}),null);
 assert.equal(routes.planFrom(basementLayout,{x:24,y:basementLayout.h+1}),null);
 const w=basementLayout.w/48,h=basementLayout.h/48;
 let wall=null;
 for(let y=0;y<h&&!wall;y++)for(let x=0;x<w;x++){
  const p={x:(x+.5)*48,y:(y+.5)*48};
  if(basementLayout.solid(p.x,p.y,12)){wall=p;break}
 }
 assert.ok(wall);
 assert.equal(routes.planFrom(basementLayout,wall),null,'player inside blocked tile has no valid route');
});

test('R6.32 B1 map defaults to clean white current-position path, with a large-tap two-route switch',async()=>{
 let now=1_000_000;
 const {t,layout,basementLayout,gameWindow,dom}=await harness(()=>.61,{now:()=>now});
 t.startRun();const r=t.runRef();
 assert.equal(t.v5BasementCurrentRoute(),null);
 assert.doesNotMatch(t.mapPanel(),/data-b1-route="current"/);
 assert.doesNotMatch(t.v5FacilityPlanSvg(basementLayout,null),/data-b1-route="current"/);
 r.basementKeyTaken=true;r.player.x=layout.basementEntrance.x;r.player.y=layout.basementEntrance.y;
 assert.equal(t.enterBasement(),true);
 const current=t.v5BasementCurrentRoute();
 assert.ok(current);
 let screen=t.mapPanel();
 assert.match(screen,/現在地からの経路/);
 assert.match(screen,/data-b1-route="current"/);
 assert.doesNotMatch(screen,/data-b1-route="central"/,'default shows one route, not 3 overlapping paths');
 assert.match(screen,/aria-pressed="true">現在地からの経路/);
 assert.match(screen,/敵の巡回・視線・戦闘/);
 // Actual touch handler: only allows switch inside a paused B1 map.
 const layer={innerHTML:''};dom.set('exp-pause-layer',layer);
 const scroll={scrollLeft:34,scrollTop:72};
 dom.set('exp-map-scroll',scroll);
 r.showMap=true;r.paused=true;r.pausedAt=now;
 const snap=JSON.stringify(t.snapshotRun());
 gameWindow.explorationAction({dataset:{explore:'map-b1-route',routeMode:'compare'}});
 assert.match(layer.innerHTML,/data-b1-route="central"/);
 assert.match(layer.innerHTML,/data-b1-route="northern"/);
 assert.doesNotMatch(layer.innerHTML,/data-b1-route="current"/);
 assert.deepEqual([scroll.scrollLeft,scroll.scrollTop],[34,72],'preserves map pan position');
 assert.match(layer.innerHTML,/aria-pressed="true">中央・北側を比較/);
 assert.equal(JSON.stringify(t.snapshotRun()),snap,'map toggle never changes gameplay checkpoint');
 gameWindow.explorationAction({dataset:{explore:'map-b1-route',routeMode:'current'}});
 assert.match(layer.innerHTML,/data-b1-route="current"/);
 assert.doesNotMatch(layer.innerHTML,/data-b1-route="central"/);
 assert.equal(JSON.stringify(t.snapshotRun()),snap);
 assert.match(read('exploration.css'),/\.exp-b1-route-switch button\{min-height:44px/);
 assert.match(read('index.html'),/map-return-routes\.js\?v=R6\.32/);
 assert.match(read('index.html'),/exploration\.js\?v=R6\.28&amp;balance=R6\.\d+/);
 assert.ok(t.validCheckpoint(t.snapshotRun()));
});

test('R6.32 live shortest route updates after player movement, cargo speed and checkpoint restore',async()=>{
 const {t,layout,basementLayout,state}=await harness(()=>.27);
 t.startRun();const r=t.runRef();
 r.basementKeyTaken=true;r.player.x=layout.basementEntrance.x;r.player.y=layout.basementEntrance.y;
 assert.equal(t.enterBasement(),true);
 const atEntry=t.v5BasementCurrentRoute();
 assert.ok(atEntry);
 const rare=basementLayout.authoredContainers.filter(c=>c.tier==='ultra').sort((a,b)=>b.y-a.y)[0];
 r.player.x=rare.x;r.player.y=rare.y;
 const atRare=t.v5BasementCurrentRoute();
 assert.equal(atRare.steps,41);
 assert.notEqual(atEntry.steps,atRare.steps,'different player tiles must change real exit distance');
 t.openContainer();const cache=r.containers.find(c=>c.id===r.lootOpenId);
 assert.ok(cache&&cache.contents.length>0);
 t.takeAllContainerItems({dataset:{container:cache.id,revision:String(r.lootOpenRevision||0)}});
 t.closeContainer();
 const withLoot=t.v5BasementCurrentRoute();
 assert.equal(withLoot.steps,41,'loot affects travel speed, not real geometry');
 // Test-only capacity reduction to force a clearly heavier movement penalty.
 r.stats.weightLimit=Math.max(1,t.v5CargoRisk().weight/10-2.5);
 const heavy=t.v5BasementCurrentRoute();
 assert.ok(heavy.secondsAtCurrentLoad>withLoot.secondsAtCurrentLoad);
 assert.ok(heavy.cargo.pct<withLoot.cargo.pct);
 assert.ok(t.validCheckpoint(t.snapshotRun()));
 const old=t.snapshotRun();
 state.exploreRun=old;t.resetRun();t.restoreRunIfNeeded();
 const after=t.v5BasementCurrentRoute();
 assert.ok(t.runRef().paused);
 assert.equal(after.steps,heavy.steps);
 assert.equal(after.secondsAtCurrentLoad,heavy.secondsAtCurrentLoad);
 assert.deepEqual(after.cells,heavy.cells);
 assert.equal(Object.hasOwn(t.snapshotRun(),'routeView'),false);
 assert.ok(t.validCheckpoint(t.snapshotRun()));
});


// R6.33: Pause-only extraction decision integrates existing sealed loot
// stakes and the theoretical return floor WITHOUT mutating a checkpoint.
test('R6.33 1F extraction decision is readable, conservative and pause-only',async()=>{
 const {t,layout}=await harness(()=>.21);
 t.startRun();const r=t.runRef();
 r.player.x=layout.start.x;r.player.y=layout.start.y;
 const d=t.v5ExtractionDecision();
 assert.ok(d);
 assert.equal(d.floor,'1F');
 assert.equal(d.routeBasis,'1F直線距離のみ');
 assert.equal(d.lowerBound,t.v5ReturnRisk().straightSeconds);
 assert.equal(d.planningWindow,Math.ceil(d.lowerBound*3+30));
 assert.equal(d.difference,d.timeLeft-d.planningWindow);
 assert.equal(d.stakes.total,0);
 assert.equal(d.stakes.exposed,0);
 assert.equal(d.pouchFree,2);
 assert.ok(['explore','consider','return'].includes(d.phase));
 assert.doesNotMatch(t.contents(),/exp-raid-decision/,'no extra HUD overlay while moving');
 r.paused=true;r.pausedAt=Date.now();
 const stableCheckpoint=()=>{const saved=t.snapshotRun();delete saved.savedAt;return JSON.stringify(saved)};
 const before=stableCheckpoint(),sealed=JSON.stringify(r.containers);
 const html=t.pausePanel();
 assert.match(html,/今帰る？ もう少し探索？/);
 assert.match(html,/判断用の仮の帰還枠/);
 assert.match(html,/直線最短は経路・戦闘を含まない下限/);
 assert.match(html,/敵の位置や戦利品の将来価値は予測しません/);
 assert.match(html,/失敗時に失う未保護 0点/);
 assert.doesNotMatch(html,/直線下限は絶対安全/);
 assert.equal(stableCheckpoint(),before,'read-only decision cannot modify checkpoint apart from wall-clock savedAt');
 assert.equal(JSON.stringify(r.containers),sealed,'no sealed loot reroll');
 assert.equal(t.pausePanel(),html,'pure display stable while paused');
 assert.ok(t.validCheckpoint(t.snapshotRun()));
});

test('R6.33 pressing on near time and sealed vault warns return/hatch instead of promising safety',async()=>{
 const {t,layout}=await harness(()=>.27);
 t.startRun();const r=t.runRef();
 r.player.x=layout.start.x;r.player.y=layout.start.y;
 r.loot=[{id:'ITM-00001',q:0,tid:1},{id:'ITM-00002',q:0,tid:2}];
 r.lootSerial=3;
 r.safeIds=[1];
 r.start=Date.now()-(r.duration-16)*1000;
 r.paused=true;r.pausedAt=Date.now();
 let d=t.v5ExtractionDecision();
 assert.equal(d.phase,'return');
 assert.equal(d.stakes.total,400200);
 assert.equal(d.stakes.secured,400000);
 assert.equal(d.stakes.exposed,200);
 assert.equal(d.stakes.exposedCount,1);
 assert.equal(d.pouchFree,1);
 assert.equal(d.label,'帰還を優先');
 let html=t.pausePanel();
 assert.match(html,/失敗時に失う未保護 1点・200/);
 assert.match(html,/ポーチ空き 1枠/);
 assert.match(html,/荷重速度/);
 assert.ok(t.validCheckpoint(t.snapshotRun()));
 r.vaultSealed=true;r.vaultHatchUsed=false;
 d=t.v5ExtractionDecision();
 assert.equal(d.phase,'hatch');
 assert.equal(d.lowerBound,null,'sealed hatch cannot pretend straight-line extraction is available');
 assert.equal(d.planningWindow,null);
 assert.match(t.v5ExtractionDecisionHTML(),/まず非常ハッチ/);
 assert.doesNotMatch(t.v5ExtractionDecisionHTML(),/判断用の仮の帰還枠/);
});

test('R6.33 B1 extraction decision uses live Tiled walkable route, slows with cargo, and restores',async()=>{
 const {t,layout,basementLayout,state}=await harness(()=>.34);
 t.startRun();const r=t.runRef();
 r.basementKeyTaken=true;r.player.x=layout.basementEntrance.x;r.player.y=layout.basementEntrance.y;
 assert.equal(t.enterBasement(),true);
 const origin=t.v5ExtractionDecision(),route=t.v5BasementCurrentRoute();
 assert.equal(origin.floor,'B1');
 assert.equal(origin.routeBasis,'B1実地形の最短セル');
 assert.equal(origin.lowerBound,route.secondsAtCurrentLoad);
 assert.ok(route.steps>0);
 // The sealed surface vault state must NOT block B1's independent exit.
 r.vaultSealed=true;r.vaultHatchUsed=false;
 assert.notEqual(t.v5ExtractionDecision().phase,'hatch');
 // Restore a normal B1 checkpoint before testing save/reload. A sealed
 // surface vault with no hatch is intentionally an inconsistent test fixture.
 r.vaultSealed=false;
 r.loot=Array.from({length:16},(_,i)=>({id:'ITM-09000',q:0,tid:i+1}));
 r.lootSerial=17;
 const heavy=t.v5ExtractionDecision();
 assert.ok(heavy.lowerBound>origin.lowerBound);
 assert.ok(heavy.cargo.pct<origin.cargo.pct);
 assert.equal(heavy.lowerBound,t.v5BasementCurrentRoute().secondsAtCurrentLoad);
 r.paused=true;r.pausedAt=Date.now();
 const before=t.snapshotRun();
 const html=t.pausePanel();
 assert.match(html,/B1実地形の最短セル/);
 assert.match(html,/売却基準合計 1,600/);
 const after=t.snapshotRun();
 // The snapshot's savedAt timestamp naturally changes while wall clock runs.
 // Compare immutable gameplay state rather than a volatile save timestamp.
 delete before.savedAt;delete after.savedAt;
 assert.deepEqual(after,before);
 assert.ok(t.validCheckpoint(t.snapshotRun()));
 state.exploreRun=t.snapshotRun();
 t.resetRun();t.restoreRunIfNeeded();
 assert.ok(t.runRef().paused);
 const restored=t.v5ExtractionDecision();
 assert.equal(restored.floor,'B1');
 assert.equal(restored.lowerBound,heavy.lowerBound);
 assert.equal(restored.stakes.total,heavy.stakes.total);
 assert.equal(restored.pouchFree,heavy.pouchFree);
 assert.ok(t.validCheckpoint(t.snapshotRun()));
 // Test-only impossible tile: do not fabricate a safety/ETA estimate.
 t.runRef().player.x=-100;
 const unknown=t.v5ExtractionDecision();
 assert.equal(unknown.phase,'unknown');
 assert.equal(unknown.lowerBound,null);
 assert.match(t.v5ExtractionDecisionHTML(),/経路を計算できません/);
});

test('R6.33 legacy modes never inherit extraction decision or snapshot fields',async()=>{
 const {t}=await harness(()=>.44);t.startRun();const r=t.runRef();
 assert.equal(Object.hasOwn(t.snapshotRun(),'extractionDecision'),false);
 assert.equal(Object.hasOwn(t.snapshotRun(),'planningWindow'),false);
 r.mapVersion=4;
 assert.equal(t.v5ExtractionDecision(),null);
 assert.equal(t.v5ExtractionDecisionHTML(),'');
 assert.doesNotMatch(t.contents(),/exp-raid-decision/);
 assert.match(read('exploration.css'),/\.exp-raid-decision-heading/);
});


// R6.35: compare route exposure to the real authored B1 patrol circuits.
// This is a spatial planning audit, never a live-guard tracker or win rate.
test('R6.35 B1 patrol-lane proximity compares real Tiled routes without changing guards or checkpoints',async tctx=>{
 const {t,layout,basementLayout}=await harness(()=>.31);
 t.startRun();const r=t.runRef();
 assert.equal(t.v5BasementCurrentRoute(),null,'ground floor never inherits B1 patrol guide');
 r.basementKeyTaken=true;
 r.player.x=layout.basementEntrance.x;r.player.y=layout.basementEntrance.y;
 assert.equal(t.enterBasement(),true);
 assert.equal(basementLayout.guardPosts.length,9);
 t.togglePause();
 const snapshot=()=>{
  const c=t.snapshotRun();delete c.savedAt;return JSON.stringify(c);
 };
 const before=snapshot();
 const guardBefore=JSON.stringify(r.enemies),pendingBefore=JSON.stringify(r.pendingGuardPosts);
 const current=t.v5BasementCurrentRoute(),choices=t.v5BasementReturnChoices();
 assert.ok(current&&current.patrolExposure);
 assert.equal(current.patrolExposure.totalPoints,current.steps+1);
 assert.ok(current.patrolExposure.nearPoints<=current.patrolExposure.totalPoints);
 assert.equal(choices.routes.length,2);
 for(const choice of choices.routes){
  assert.ok(choice.patrolExposure);
  assert.equal(choice.patrolExposure.totalPoints,choice.steps+1);
  assert.ok(choice.patrolExposure.nearPoints<=choice.patrolExposure.totalPoints);
  assert.ok(choice.patrolExposure.nearbyPatrols<=9);
 }
 t.setB1RouteView('current');
 const currentHTML=t.mapPanel();
 assert.match(currentHTML,/固定巡回経路との近接（120px以内）/);
 assert.match(currentHTML,/初期巡回計画に基づく参考値/);
 assert.doesNotMatch(currentHTML,/data-route="central"/,'current route remains uncluttered');
 t.setB1RouteView('compare');
 const compared=t.mapPanel();
 assert.match(compared,/固定巡回経路120px以内/);
 assert.match(compared,/現在の敵位置や発見確率ではありません/);
 assert.match(compared,/警備初期配置の近接/,'R6.31 comparison remains intact');
 assert.equal(snapshot(),before,'map-only audit cannot mutate checkpoint, excluding savedAt drift');
 assert.equal(JSON.stringify(r.enemies),guardBefore,'route audit never moves or reveals active guards');
 assert.equal(JSON.stringify(r.pendingGuardPosts),pendingBefore,'route audit cannot wake sentries');
 assert.ok(t.validCheckpoint(t.snapshotRun()));
 tctx.diagnostic('R6.35 authored B1 patrol geometry (not survival odds): '+
  JSON.stringify(choices.routes.map(q=>({route:q.id,steps:q.steps,patrol:q.patrolExposure}))));
});


// R6.36: money/time trade-offs from the CURRENT exit-distance basis, but
// decisions are still the player's. These audits never discard sealed loot.
test('R6.36 1F discard weighs the actual forfeited reference value against straight-line travel seconds',async()=>{
 const {t,layout}=await harness(()=>.24);
 t.startRun();const r=t.runRef();
 r.loot=Array.from({length:6},(_,i)=>({id:'ITM-00001',q:1,tid:i+1}));
 r.lootSerial=7;r.safeIds=[1,2];
 r.player.x=layout.start.x;r.player.y=layout.start.y;
 const original=JSON.stringify({loot:r.loot,safeIds:r.safeIds,stats:r.stats,containers:r.containers});
 const choice=t.v5JettisonAdvice();
 assert.ok(choice&&choice.savedSeconds>0,'the heavy pack should have a measurable distance-based return trade-off');
 assert.equal(choice.routeBasis,'1F出口までの直線');
 assert.ok(!r.safeIds.includes(choice.tid),'insured treasure must never be recommended for discard');
 assert.equal(choice.lostBase,400000);
 assert.equal(choice.beforeSeconds,t.v5ReturnRisk().straightSeconds);
 const hypothetical=r.loot.filter((_,i)=>i!==choice.index);
 assert.equal(choice.afterSeconds,t.v5ReturnRisk(hypothetical).straightSeconds);
 assert.equal(choice.savedSeconds,choice.beforeSeconds-choice.afterSeconds);
 assert.ok(choice.afterSeconds<choice.beforeSeconds);
 assert.match(t.v5JettisonAdviceHTML(),/移動だけの理論下限は約/);
 assert.match(t.v5JettisonAdviceHTML(),/1F出口までの直線/);
 assert.match(t.v5JettisonAdviceHTML(),/捨てた財宝は戻せず/);
 assert.equal(JSON.stringify({loot:r.loot,safeIds:r.safeIds,stats:r.stats,containers:r.containers}),original,
  'the suggestion cannot mutate real loot, protection, capacity or sealed rewards');
 assert.ok(t.validCheckpoint(t.snapshotRun()));
});

test('R6.36 B1 discard uses real current-position walkable route and preserves alarm, map and save',async()=>{
 const {t,layout,basementLayout}=await harness(()=>.34);
 t.startRun();const r=t.runRef();
 r.basementKeyTaken=true;r.player.x=layout.basementEntrance.x;r.player.y=layout.basementEntrance.y;
 assert.equal(t.enterBasement(),true);
 const ultra=basementLayout.authoredContainers.filter(c=>c.tier==='ultra').sort((a,b)=>b.y-a.y)[0];
 r.player.x=ultra.x;r.player.y=ultra.y;
 r.loot=Array.from({length:6},(_,i)=>({id:'ITM-00001',q:0,tid:i+1}));
 r.lootSerial=7;r.safeIds=[1,2];
 r.paused=true;r.pausedAt=Date.now(); // freeze active raid time during read-only comparison
 const route=t.v5BasementCurrentRoute();
 assert.ok(route&&route.steps>10);
 const before=t.snapshotRun();delete before.savedAt;
 const choice=t.v5JettisonAdvice();
 assert.ok(choice&&choice.savedSeconds>0);
 assert.equal(choice.routeBasis,'B1実地形の最短セル');
 assert.equal(choice.beforeSeconds,route.secondsAtCurrentLoad);
 const original=r.loot;
 r.loot=r.loot.filter((_,i)=>i!==choice.index); // only this test's hypothetical control
 const after=t.v5BasementCurrentRoute();
 r.loot=original;
 assert.equal(choice.afterSeconds,after.secondsAtCurrentLoad);
 assert.match(t.v5JettisonAdviceHTML(),/B1実地形の最短セル/);
 const restored=t.snapshotRun();delete restored.savedAt;
 assert.deepEqual(restored,before,'the actual advice must not touch map, guards, loot, time or checkpoint data');
 assert.ok(t.validCheckpoint(t.snapshotRun()));
});

test('R6.36 locked hatch and unreachable map never invent an extraction time saving',async()=>{
 const {t,layout}=await harness(()=>.44);
 t.startRun();const r=t.runRef();
 r.loot=Array.from({length:6},(_,i)=>({id:'ITM-00001',q:0,tid:i+1}));
 r.lootSerial=7;
 r.vaultSealed=true;r.vaultHatchUsed=false;
 const sealed=t.v5JettisonAdvice();
 assert.ok(sealed);
 assert.equal(sealed.routeBasis,null);
 assert.equal(sealed.savedSeconds,null);
 assert.equal(sealed.beforeSeconds,null);
 assert.match(t.v5JettisonAdviceHTML(),/現在の出口経路を計算できない/);
 assert.doesNotMatch(t.v5JettisonAdviceHTML(),/秒短縮/);
 r.vaultSealed=false;
 r.player.x=layout.fixedExit.x;r.player.y=layout.fixedExit.y;
 const atExit=t.v5JettisonAdvice();
 assert.ok(atExit);
 assert.equal(atExit.savedSeconds,0,'at exit a speed recovery does not shorten travel');
 assert.match(t.v5JettisonAdviceHTML(),/秒単位で短縮しません/);
 r.mapVersion=4;
 assert.equal(t.v5JettisonAdvice(),null,'V4 saved sorties stay unaffected');
});

test('R6.36 sorts the one-item loss by reference value per recoverable second, never discards automatically',async()=>{
 const {t,layout}=await harness(()=>.13);t.startRun();const r=t.runRef();
 // Four very valuable 3kg relics plus one less valuable 1.4kg jewel.
 r.loot=[
  ...Array.from({length:4},(_,i)=>({id:'ITM-00001',q:0,tid:i+1})),
  {id:'ITM-00003',q:0,tid:5}
 ];
 r.lootSerial=6;r.player.x=layout.start.x;r.player.y=layout.start.y;
 const before=JSON.stringify(r.loot);
 const advice=t.v5JettisonAdvice();
 assert.ok(advice&&advice.savedSeconds>0);
 assert.equal(advice.name,'宝石の首飾り','smaller sacrificed base value beats expensive relics when saving travel time');
 assert.equal(advice.lostBase,10000);
 assert.equal(advice.tid,5,'only the lower-value jewel beats the costly relics');
 assert.equal(JSON.stringify(r.loot),before);
 assert.ok(t.validCheckpoint(t.snapshotRun()));
});


// R6.37: the open-cache decision is calculated only from contents ALREADY
// revealed on this paused panel. No preview of other sealed caches or RNG.
test('R6.37 B1 opened cache previews movement cost along real Tiled route, singly and in batch',async()=>{
 const {t,layout,basementLayout}=await harness(()=>.39);
 t.startRun();const r=t.runRef();
 r.basementKeyTaken=true;r.player.x=layout.basementEntrance.x;r.player.y=layout.basementEntrance.y;
 assert.equal(t.enterBasement(),true);
 const ultra=basementLayout.authoredContainers.filter(c=>c.tier==='ultra').sort((a,b)=>b.y-a.y)[0];
 r.player.x=ultra.x;r.player.y=ultra.y;
 assert.equal(t.openContainer(),undefined);
 assert.ok(r.paused&&r.lootOpenId);
 const c=r.containers.find(v=>v.id===r.lootOpenId);
 assert.ok(c&&c.contents.length>=2);
 // Test only: add six existing weight-bearing treasures, enough that another
 // pickup changes the encumbrance and thus the theoretical travel time.
 r.loot=Array.from({length:6},(_,i)=>({id:'ITM-00001',q:0,tid:i+1}));
 r.lootSerial=7;
 const original=JSON.stringify({loot:r.loot,containers:r.containers,safe:r.safeIds,guards:r.enemies});
 const distance=t.v5JettisonReturnDistance();
 const live=t.v5BasementCurrentRoute();
 assert.equal(distance.basis,'B1実地形の最短セル');
 assert.equal(distance.distancePx,live.steps*48);
 const impact=t.v5PickupReturnImpact([...r.loot,c.contents[0]],distance);
 assert.ok(impact&&impact.afterSeconds>=impact.beforeSeconds);
 assert.equal(impact.beforeSeconds,live.secondsAtCurrentLoad);
 const batch=t.v5PickupReturnImpact([...r.loot,...c.contents],distance);
 assert.ok(batch&&batch.afterSeconds>=batch.beforeSeconds);
 const panel=t.pausePanel();
 assert.match(panel,/B1の帰還下限は実地形で通れる最短セル経路/);
 assert.match(panel,new RegExp('帰還のB1実地形下限 '+impact.afterSeconds+'秒以上'));
 assert.match(panel,new RegExp('出口までB1実地形下限'+batch.afterSeconds+'秒以上'));
 assert.match(panel,/data-explore="loot-take-all"/);
 assert.doesNotMatch(panel,/帰還の直線下限/);
 assert.doesNotMatch(panel,/出口まで直線下限/);
 assert.equal(JSON.stringify({loot:r.loot,containers:r.containers,safe:r.safeIds,guards:r.enemies}),original,
  'reading a revealed cache cannot take loot, reroll, or wake guards');
 assert.ok(t.validCheckpoint(t.snapshotRun()));
});

test('R6.37 surface cache keeps conservative straight bound and never invents a routed ETA',async()=>{
 const {t}=await harness(()=>.11);
 t.startRun();const r=t.runRef();
 const c=r.containers.find(c=>c.contents.length>=2);
 assert.ok(c);
 r.player.x=c.x;r.player.y=c.y;
 t.openContainer();
 assert.ok(r.paused);
 const route=t.v5JettisonReturnDistance(),v=c.contents[0];
 assert.equal(route.basis,'1F出口までの直線');
 const impact=t.v5PickupReturnImpact([...r.loot,v],route);
 assert.ok(impact);
 assert.equal(impact.afterSeconds,t.v5ReturnRisk([...r.loot,v]).straightSeconds);
 assert.equal(impact.beforeSeconds,t.v5ReturnRisk().straightSeconds);
 const panel=t.pausePanel();
 assert.match(panel,new RegExp('帰還の直線下限 '+impact.afterSeconds+'秒以上'));
 assert.match(panel,/1Fの帰還下限は出口までの直線距離/);
 assert.doesNotMatch(panel,/B1実地形下限/);
 assert.ok(t.validCheckpoint(t.snapshotRun()));
});

test('R6.37 sealed vault and invalid B1 route suppress imaginary return seconds in the open cache',async()=>{
 const {t,layout,basementLayout}=await harness(()=>.41);
 t.startRun();const r=t.runRef();
 const box=r.containers.find(c=>c.contents.length>=2);
 r.player.x=box.x;r.player.y=box.y;
 t.openContainer();
 assert.ok(r.paused);
 r.vaultSealed=true;r.vaultHatchUsed=false;
 const sealed=t.pausePanel();
 assert.equal(t.v5JettisonReturnDistance(),null);
 assert.match(sealed,/出口への経路未確定（非常ハッチ利用後に帰還経路を確認）/);
 assert.match(sealed,/帰還経路未確定（非常ハッチ利用後に帰還経路を確認）/);
 assert.doesNotMatch(sealed,/出口まで直線下限/);
 assert.doesNotMatch(sealed,/帰還の直線下限/);
 assert.doesNotMatch(sealed,/秒以上（今より/);
 r.vaultSealed=false;
 t.closeContainer();
 r.basementKeyTaken=true;r.player.x=layout.basementEntrance.x;r.player.y=layout.basementEntrance.y;
 assert.equal(t.enterBasement(),true);
 const ultra=basementLayout.authoredContainers.filter(c=>c.tier==='ultra').sort((a,b)=>b.y-a.y)[0];
 r.player.x=ultra.x;r.player.y=ultra.y;t.openContainer();
 assert.ok(r.paused);
 r.player.x=-100; // deliberately invalid tile; no plausible path can be computed
 assert.equal(t.v5JettisonReturnDistance(),null);
 const invalid=t.pausePanel();
 assert.match(invalid,/帰還経路未確定（詳細地図で帰還経路を確認）/);
 assert.doesNotMatch(invalid,/帰還のB1実地形下限/);
 assert.doesNotMatch(invalid,/出口までB1実地形下限/);
});

test('R6.37 pickup preview is V5-only and read-only without new checkpoint fields',async()=>{
 const {t}=await harness(()=>.18);
 t.startRun();const r=t.runRef();
 const c=r.containers.find(c=>c.contents.length>=2);
 r.player.x=c.x;r.player.y=c.y;t.openContainer();
 assert.ok(r.paused);
 r.loot=Array.from({length:6},(_,i)=>({id:'ITM-00001',q:0,tid:i+1}));
 r.lootSerial=7;
 const before=t.snapshotRun();delete before.savedAt;
 const route=t.v5JettisonReturnDistance();
 const impact=t.v5PickupReturnImpact([...r.loot,c.contents[0]],route);
 assert.ok(impact&&impact.addedSeconds>=0);
 const panel=t.pausePanel();
 assert.match(panel,/価値\/kg/);
 assert.match(panel,/data-explore="loot-take"/);
 const after=t.snapshotRun();delete after.savedAt;
 assert.deepEqual(after,before);
 assert.equal(Object.hasOwn(after,'pickupReturnImpact'),false);
 assert.equal(Object.hasOwn(after,'returnDistance'),false);
 assert.ok(t.validCheckpoint(t.snapshotRun()));
 r.mapVersion=4;
 assert.equal(t.v5JettisonReturnDistance(),null);
 assert.equal(t.v5PickupReturnImpact(r.loot,route),null);
});


// R6.38: exact Tiled-derived cache accessibility, not a made-up danger score.
// All data is available from the authored grade and geometry before opening.
test('R6.38 real B1 risk/reward audit covers all nine authored caches and stays save-neutral',async tctx=>{
 const {t,layout,basementLayout,state}=await harness(()=>.24);
 const audit=ReturnRoutesR617.auditCacheAccess(basementLayout);
 assert.ok(audit);
 assert.equal(audit.tileSize,48);
 assert.equal(audit.rows.length,9);
 assert.deepEqual(['mid','high','ultra'].map(tier=>audit.rows.filter(row=>row.tier===tier).length),[3,4,2]);
 const authored=new Map(basementLayout.authoredContainers.map(c=>[c.id,c]));
 for(const row of audit.rows){
  const cache=authored.get(row.id);
  assert.ok(cache);
  assert.ok(Number.isInteger(row.entrySteps)&&row.entrySteps>=0,
   row.id+' must have a valid walkable path from the B1 entry');
  assert.ok(Number.isInteger(row.exitSteps)&&row.exitSteps>=0,
   row.id+' must have a valid walkable path to the B1 extraction');
  assert.equal(row.entrySteps,ReturnRoutesR617.planFrom(
   {...basementLayout,fixedExit:cache},basementLayout.start).steps,
   row.id+' entry cost must agree with R6.32 Tiled pathfinding');
  assert.equal(row.exitSteps,ReturnRoutesR617.planFrom(basementLayout,cache).steps,
   row.id+' return cost must agree with R6.32 Tiled pathfinding');
  const seen=ReturnRoutesR617.auditPatrolProximity(basementLayout,{points:[cache]});
  assert.equal(row.nearbyPatrols,seen.nearbyPatrols,
   row.id+' static patrol exposure must agree with R6.35');
  assert.ok(row.nearbyPatrols>=0&&row.nearbyPatrols<=9);
 }
 assert.equal(ReturnRoutesR617.auditCacheAccess(layout),null,
  'surface layout must never inherit B1-only audit');
 const pre=t.v5ApproachPlans(basementLayout,null);
 assert.deepEqual(pre.map(x=>[x.id,x.total]),[['ordinary',3],['archive',4],['vault',2]]);
 assert.ok(pre.every(x=>x.spatial&&x.spatial.cacheCount===x.total));
 const preHTML=t.v5ApproachChoicesHTML(basementLayout,null);
 assert.equal((preHTML.match(/class="exp-v5-risk-lane"/g)||[]).length,3);
 assert.match(preHTML,/入口→物資：/);
 assert.match(preHTML,/物資→出口：/);
 assert.match(preHTML,/固定巡回120px以内/);
 assert.match(preHTML,/発見率ではありません/);
 assert.doesNotMatch(t.v5ApproachChoicesHTML(layout,null),/class="exp-v5-risk-lane"/,
  '1F uses special gate/hatch progression and cannot claim these B1 metrics');
 t.startRun();const r=t.runRef();
 r.basementKeyTaken=true;r.player.x=layout.basementEntrance.x;r.player.y=layout.basementEntrance.y;
 assert.equal(t.enterBasement(),true);
 t.togglePause();
 const snap=()=>{const c=t.snapshotRun();delete c.savedAt;return c};
 const before=snap();
 const guardBefore=JSON.stringify(r.enemies),pendingBefore=JSON.stringify(r.pendingGuardPosts);
 const live=t.v5ApproachPlans(basementLayout);
 assert.deepEqual(live.map(v=>v.spatial),pre.map(v=>v.spatial));
 const map=t.mapPanel();
 assert.equal((map.match(/class="exp-v5-risk-lane"/g)||[]).length,3,
  'in-raid B1 detailed map shows identical static accessibility stats');
 assert.deepEqual(snap(),before,'read-only planning cannot touch treasure, gameplay or checkpoint');
 assert.equal(JSON.stringify(r.enemies),guardBefore);
 assert.equal(JSON.stringify(r.pendingGuardPosts),pendingBefore);
 assert.ok(t.validCheckpoint(t.snapshotRun()));
 tctx.diagnostic('R6.38 B1 authored placement audit: '+JSON.stringify(audit.rows));
});


test('R6.39 U09 is an optional mid-grade extraction-area detour, not a free pickup or distant vault',async()=>{
 const {t,layout,basementLayout}=await harness(()=>.22);
 const b1Map=JSON.parse(read('maps/basement/basement.tmj'));
 const authored=b1Map.layers.filter(l=>l.type==='objectgroup')
  .flatMap(l=>l.objects||[]).find(o=>o.id===11&&o.type==='loot');
 assert.equal(authored.name,'U09 脱出前の補助物資');
 assert.deepEqual([authored.x,authored.y],[56,424],
  'the Tiled source, not an alternate drawing, owns the new exit-side cache position');
 assert.equal(authored.properties.find(p=>p.name==='grade')?.value,'mid');
 const cache=basementLayout.authoredContainers.find(c=>c.id==='tiled-loot-11');
 assert.ok(cache);
 assert.deepEqual([cache.x,cache.y],[168,1272],'scaled gameplay and map overlay follow the source');
 assert.equal(basementLayout.themeAt(cache),'地下脱出区画');
 assert.equal(basementLayout.solid(cache.x,cache.y,12),false,'full actor can reach the cache');
 const access=ReturnRoutesR617.auditCacheAccess(basementLayout);
 const metrics=access.rows.find(x=>x.id===cache.id);
 assert.equal(metrics.exitSteps,5,'support cache is five walkable cells from the B1 exit alcove');
 assert.ok(metrics.entrySteps>=30,'not an early-zone reward reachable for free at entry');
 const ultras=access.rows.filter(x=>x.tier==='ultra');
 assert.ok(ultras.every(x=>x.exitSteps>metrics.exitSteps+20),
  'high reward still requires the long return from the deeper special storage');
 assert.ok(basementLayout.authoredContainers.filter(c=>c.id!==cache.id)
  .every(c=>Math.hypot(c.x-cache.x,c.y-cache.y)>200),
  'reserve cache must not overlap or crowd the other loot prompts');
 assert.match(t.v5FacilityPlanSvg(basementLayout,null),/cx="168" cy="1272"/,
  'shared pre-raid and in-raid map use the migrated Tiled marker');
 assert.equal(layout.authoredContainers.length,11,'surface map remains untouched');
});

test('R6.38 resumes a pre-move B1 checkpoint without rerolling U09, protected loot or time',async()=>{
 const {t,layout,basementLayout,state}=await harness(()=>.28);
 t.startRun();const r=t.runRef();
 r.basementKeyTaken=true;
 r.player.x=layout.basementEntrance.x;r.player.y=layout.basementEntrance.y;
 assert.equal(t.enterBasement(),true);
 const u09=r.containers.find(c=>c.id==='tiled-loot-11');
 assert.ok(u09&&u09.contents.length);
 const recovered={...u09.contents.shift(),tid:1};
 u09.opened=true;r.loot=[recovered];r.safeIds=[1];r.lootSerial=2;
 const original=t.snapshotRun();
 assert.ok(t.validCheckpoint(original));
 const old=structuredClone(original);
 const savedCache=old.containers.find(c=>c.id==='tiled-loot-11');
 savedCache.x=424*3;savedCache.y=520*3; // R6.37 and earlier Tiled position
 const pending=JSON.stringify(savedCache.contents),remaining=old.remaining;
 state.exploreRun=old;t.resetRun();t.restoreRunIfNeeded();
 const restored=t.runRef();
 assert.ok(restored&&restored.paused,'old B1 run must remain resumeable');
 assert.ok(t.validCheckpoint(t.snapshotRun()));
 const migrated=restored.containers.find(c=>c.id==='tiled-loot-11');
 const authored=basementLayout.authoredContainers.find(c=>c.id==='tiled-loot-11');
 assert.deepEqual([migrated.x,migrated.y],[authored.x,authored.y]);
 assert.equal(JSON.stringify(migrated.contents),pending,'uncollected sealed rewards remain unchanged');
 assert.equal(migrated.opened,true);
 assert.deepEqual(restored.loot.map(v=>v.id),[recovered.id]);
 assert.deepEqual(restored.safeIds,[1],'protected pickup must not be lost');
 assert.ok(Math.abs(t.remaining()-remaining)<2,'migrating metadata must not reset the raid timer');
 assert.equal(restored.undergroundEntered,true);
 assert.equal(restored.duration,420);
});


// R6.39: actual source-map movement + active patrol/detection + sealed loot
// pickup + extraction, not an inferred win-rate or imaginary return ETA.
// Compare direct U08 with the U09 reserve on the final approach, and U09-only.
test('R6.39 B1 full-route enemy-on extraction benchmark covers low/deep/detour loot decisions',async tctx=>{
 const readings=[];
 for(const seed of [.23,.73]){
  for(const objective of ['reserve','deep','deep+reserve']){
   for(const load of ['normal','overweight']){
    let now=1_000_000;
    const {t,layout,basementLayout,state,received}=await harness(()=>seed,{now:()=>now});
    const advance=ms=>{now+=ms};
    t.startRun();const r=t.runRef();
    r.basementKeyTaken=true;r.player.x=layout.basementEntrance.x;r.player.y=layout.basementEntrance.y;
    assert.equal(t.enterBasement(),true,'the real one-way underground transition runs');
    assert.equal(r.duration,420,'B1 gives its one-time 120s extension');
    const byId=new Map(basementLayout.authoredContainers.map(c=>[c.id,c]));
    const reserve=byId.get('tiled-loot-11'),deep=byId.get('tiled-loot-10');
    assert.ok(reserve&&deep&&reserve.tier==='mid'&&deep.tier==='ultra');
    const stops=objective==='reserve'?[reserve]:
     objective==='deep'?[deep]:[deep,reserve];
    const log={seed,objective,load,legs:[],looted:[],state:'moving',remaining:null};
    let cursor=basementLayout.start,expectedLoot=0;
    for(const target of [...stops,basementLayout.fixedExit]){
     if(r.status!=='playing'){log.state='dead-before-next-leg';break}
     const waypoints=r617Path(basementLayout,cursor,target);
     const result=r619MeasureReturn(t,basementLayout,waypoints,advance);
     log.legs.push({target:target.id||'exit',tiles:waypoints.length-1,...result});
     if(!result.completed){
      log.state='failed-route';break;
     }
     cursor=target;
     if(target===basementLayout.fixedExit){
      log.remaining=+t.remaining().toFixed(2);
      t.bank();log.state=state.exploreLastResult?.status||'unsettled';
      assert.equal(log.state,'escaped','arrival at B1 exit should settle once');
      assert.equal(received.length,expectedLoot,'only already-sealed pickup rewards are banked');
      t.bank();assert.equal(received.length,expectedLoot,'double exit never duplicates rewards');
      break;
     }
     t.openContainer();
     const opened=r.containers.find(c=>c.id===r.lootOpenId);
     if(!r.paused||!opened||opened.id!==target.id){
      log.state='cache-blocked-by-live-guard';break;
     }
     const sealed=opened.contents.map(v=>({id:v.id,q:v.q}));
     assert.ok(sealed.length>0,'the authored cache contains pre-rolled loot');
     const oldCount=r.loot.length;
     t.takeAllContainerItems({dataset:{container:opened.id,revision:String(r.lootOpenRevision||0)}});
     assert.deepEqual(r.loot.slice(oldCount).map(v=>({id:v.id,q:v.q})),sealed,
      'the route benchmark may take sealed items only, never reroll');
     assert.equal(opened.contents.length,0);
     expectedLoot+=sealed.length;
     log.looted.push({id:target.id,items:sealed.length,tier:target.tier});
     t.closeContainer();
     if(load==='overweight'&&log.looted.length===1){
      const total=t.v5CargoRisk().weight/10;
      // Test-only smaller bag capacity: no shipped balance or item definitions change.
      r.stats.weightLimit=Math.max(1,total-2.5);
     }
    }
    if(log.remaining===null)log.remaining=+(r.status==='playing'?t.remaining():0).toFixed(2);
    log.maxAlertSeconds=+log.legs.reduce((sum,l)=>sum+l.alertSeconds,0).toFixed(2);
    log.totalSeconds=+log.legs.reduce((sum,l)=>sum+l.seconds,0).toFixed(2);
    log.totalHits=log.legs.reduce((sum,l)=>sum+l.hits,0);
    log.progressTiles=log.legs.reduce((sum,l)=>sum+l.reached,0);
    if(r.status==='playing')assert.ok(t.validCheckpoint(t.snapshotRun()));
    assert.ok(log.legs.length>0&&log.progressTiles>0,
     'real guards and player physics must advance for each scenario');
    readings.push(log);
   }
  }
 }
 assert.equal(readings.length,12);
 for(const seed of [.23,.73]){
  const normal=readings.filter(r=>r.seed===seed&&r.load==='normal');
  assert.deepEqual(normal.map(r=>r.objective),['reserve','deep','deep+reserve']);
  assert.ok(normal.some(r=>r.maxAlertSeconds>0),
   'AI-on routes must activate authentic patrol detection');
 }
 const {basementLayout}=await harness(()=>.3);
 const deep=basementLayout.authoredContainers.find(c=>c.id==='tiled-loot-10');
 const reserve=basementLayout.authoredContainers.find(c=>c.id==='tiled-loot-11');
 const direct=r617Path(basementLayout,deep,basementLayout.fixedExit).length-1;
 const via=r617Path(basementLayout,deep,reserve).length-1+
  r617Path(basementLayout,reserve,basementLayout.fixedExit).length-1;
 assert.ok(via-direct>=6&&via-direct<=12,
  'U09 must need a meaningful optional side-alcove detour, not a near-free 2-cell bonus');
 tctx.diagnostic('R6.39 actual AI-on B1 full sortie matrix: '+JSON.stringify({
  directU08ExitTiles:direct,viaU09ExitTiles:via,additionalTiles:via-direct,
  readings
 }));
});


test('R6.39 R6.38-era U09 save migrates intact to the optional exit-side alcove',async()=>{
 let now=1_000_000;
 const {t,layout,basementLayout,state}=await harness(()=>.41,{now:()=>now});
 t.startRun();const r=t.runRef();
 r.basementKeyTaken=true;r.player.x=layout.basementEntrance.x;r.player.y=layout.basementEntrance.y;
 assert.equal(t.enterBasement(),true);
 const authored=basementLayout.authoredContainers.find(c=>c.id==='tiled-loot-11');
 assert.deepEqual([authored.x,authored.y],[168,1272]);
 const original=r.containers.find(c=>c.id===authored.id);
 assert.ok(original&&original.contents.length>=1);
 const sealed=JSON.stringify(original.contents);
 const previous=t.snapshotRun(),remaining=t.remaining();
 assert.ok(t.validCheckpoint(previous));
 const stale=previous.containers.find(c=>c.id===authored.id);
 stale.x=104*3;stale.y=472*3; // Published R6.38 location, prior to R6.39
 state.exploreRun=previous;t.resetRun();t.restoreRunIfNeeded();
 const restored=t.runRef();
 assert.ok(restored&&restored.paused);
 const migrated=restored.containers.find(c=>c.id===authored.id);
 assert.deepEqual([migrated.x,migrated.y],[authored.x,authored.y]);
 assert.equal(JSON.stringify(migrated.contents),sealed,'pre-rolled loot must not be re-drawn');
 assert.equal(migrated.opened,false);
 assert.equal(restored.duration,420);
 assert.ok(Math.abs(t.remaining()-remaining)<.01);
 assert.ok(t.validCheckpoint(t.snapshotRun()));
 t.togglePause();
 restored.player.x=authored.x;restored.player.y=authored.y;
 t.openContainer();
 assert.equal(restored.paused,true);
 assert.equal(restored.lootOpenId,authored.id,
  'migrated cache remains physically pickable, not a ghost at the old location');
 t.takeAllContainerItems({dataset:{container:authored.id,revision:String(restored.lootOpenRevision||0)}});
 assert.equal(migrated.contents.length,0);
 assert.ok(restored.loot.length>=1);
 assert.ok(t.validCheckpoint(t.snapshotRun()),'post-migration collection remains checkpointable');
});


// R6.40: the R6.39 benchmark began INSIDE B1 after teleporting to the
// staircase. Here we actually walk from the 1F spawn to the key and stair,
// then collect in B1 and extract, with both floors' Tiled collision and live
// AI enabled. This is one scripted no-evasion bot, not a player win-rate.
test('R6.40 surface-to-B1 enemy-on complete raid measures real key/stair bottlenecks and shared clock',async tctx=>{
 const readings=[];
 for(const seed of [.23,.73]){
  for(const objective of ['reserve','ultra']){
   let now=1_000_000;
   const {t,layout,basementLayout,state,received}=await harness(()=>seed,{now:()=>now});
   const advance=ms=>{now+=ms};
   t.startRun();const r=t.runRef();
   const row={seed,objective,legs:[],state:'started',surfaceSeconds:0,b1Seconds:0,
    keysTaken:0,lootCount:0,clockBeforeB1:null,clockAfterB1:null};
   const walk=(world,from,to,label)=>{
    const path=r617Path(world,from,to),out=r619MeasureReturn(t,world,path,advance);
    row.legs.push({label,steps:path.length-1,...out,guardsAfter:r.enemies.length,hpAfter:r.player.hp});
    return out;
   };
   const key=layout.basementKey,door=layout.basementEntrance;
   assert.ok(key&&door&&layout.start);
   const toKey=walk(layout,layout.start,key,'1F key');
   if(!toKey.completed){row.state='failed-to-reach-key';readings.push(row);continue}
   assert.equal(t.nearBasementKey(),true,'arrived by walking, no teleport to key');
   assert.equal(t.useBasementInteraction(),true);
   row.keysTaken=+(r.basementKeyTaken===true);
   assert.equal(row.keysTaken,1);
   const toDoor=walk(layout,key,door,'1F stair');
   if(!toDoor.completed){row.state='failed-to-reach-stair';readings.push(row);continue}
   assert.equal(t.nearBasementDoor(),true,'arrived by walking, no teleport to B1');
   row.surfaceSeconds=+(row.legs.reduce((a,l)=>a+l.seconds,0)).toFixed(2);
   row.clockBeforeB1=+t.remaining().toFixed(2);
   assert.equal(t.useBasementInteraction(),true);
   assert.equal(r.undergroundEntered,true,'the actual one-way basement interaction fires');
   row.clockAfterB1=+t.remaining().toFixed(2);
   assert.ok(Math.abs(row.clockAfterB1-row.clockBeforeB1-120)<.1,
    'B1 must add exactly 120 seconds to the SAME elapsed sortie clock');
   assert.equal(r.duration,420);
   const cache=basementLayout.authoredContainers.find(c=>c.id===
    (objective==='reserve'?'tiled-loot-11':'tiled-loot-10'));
   assert.ok(cache);
   const inbound=walk(basementLayout,basementLayout.start,cache,'B1 cache');
   if(!inbound.completed){row.state='failed-before-B1-loot';readings.push(row);continue}
   t.openContainer();
   assert.equal(r.paused,true);
   const opened=r.containers.find(c=>c.id===r.lootOpenId);
   assert.equal(opened?.id,cache.id);
   const sealed=opened.contents.map(v=>({id:v.id,q:v.q}));
   t.takeAllContainerItems({dataset:{container:opened.id,revision:String(r.lootOpenRevision||0)}});
   assert.deepEqual(r.loot.map(v=>({id:v.id,q:v.q})),sealed,'sealed B1 rewards not rerolled');
   row.lootCount=sealed.length;
   t.closeContainer();
   const toExit=walk(basementLayout,cache,basementLayout.fixedExit,'B1 exit');
   row.b1Seconds=+(row.legs.slice(2).reduce((a,l)=>a+l.seconds,0)).toFixed(2);
   if(!toExit.completed){row.state='failed-during-B1-exit';readings.push(row);continue}
   row.remainingBeforeBank=+t.remaining().toFixed(2);
   t.bank();row.state=state.exploreLastResult?.status||'unsettled';
   assert.equal(row.state,'escaped');
   assert.equal(received.length,sealed.length);
   t.bank();assert.equal(received.length,sealed.length,'idempotent bank with both floors traversed');
   readings.push(row);
  }
 }
 tctx.diagnostic('R6.40 full 1F key/stair → B1 pickup/exit (no-evasion live AI): '+JSON.stringify(readings));
 assert.equal(readings.length,4);
 for(const r of readings){
  assert.ok(r.legs.length>=1);
  assert.ok(r.legs.every(l=>l.steps>0&&l.reached>=0));
  assert.ok(r.legs.some(l=>l.guardsAfter>0),'at least one authored guard must be present after reaching a real movement leg');
 }
});


test('R6.40 remote basement transition cannot bypass surface guards, time or sealed loot',async()=>{
 let now=1_000_000;
 const {t,layout,basementLayout}=await harness(()=>.34,{now:()=>now});
 t.startRun();const r=t.runRef();
 const firstId=r.id,firstDuration=r.duration,firstContainers=JSON.stringify(r.containers);
 const firstGuards=JSON.stringify(r.enemies),firstPending=JSON.stringify(r.pendingGuardPosts);
 assert.equal(r.mapVersion,5);assert.equal(r.undergroundEntered,false);
 assert.equal(t.nearBasementDoor(),false);
 r.basementKeyTaken=true; // legitimate key already collected elsewhere
 const original=t.snapshotRun();
 assert.ok(t.validCheckpoint(original));
 assert.equal(t.enterBasement(),false,'direct helper call from spawn cannot teleport to B1');
 assert.equal(r.undergroundEntered,false);
 assert.equal(r.id,firstId);assert.equal(r.duration,firstDuration);
 assert.equal(JSON.stringify(r.containers),firstContainers,'remote action must not reseal/re-roll rewards');
 assert.equal(JSON.stringify(r.enemies),firstGuards,'no security patrol reset from remote action');
 assert.equal(JSON.stringify(r.pendingGuardPosts),firstPending);
 assert.ok(t.validCheckpoint(t.snapshotRun()));
 now+=1500; // elapsed surface time is still payable, even after rejected entry
 r.player.x=layout.basementEntrance.x;r.player.y=layout.basementEntrance.y;
 assert.equal(t.nearBasementDoor(),true);
 const remaining=t.remaining();
 assert.equal(t.enterBasement(),true,'same key grants a real one-way entry only at the stairs');
 assert.equal(r.undergroundEntered,true);
 assert.equal(r.id,firstId);
 assert.equal(r.duration,420);
 assert.ok(Math.abs(t.remaining()-remaining-120)<.01);
 assert.equal(r.containers.length,basementLayout.authoredContainers.length);
 assert.ok(t.validCheckpoint(t.snapshotRun()));
 assert.equal(t.enterBasement(),false,'cannot re-enter to stack the bonus');
});


// R6.41: Actual sealed ground-floor loot is carried through the locked,
// one-way B1 transition and out again. Unlike synthetic overweight tests,
// this matrix never alters capacity, item weights, rewards or enemy AI.
test('R6.41 sealed 1F cargo → key/stair → B1 U08 → real AI-on extraction, with 0/1/2 ground pickups',async tctx=>{
 const matrix=[];
 for(const seed of [.23,.73]){
  for(const surfaceCount of [0,1,2]){
   let now=1_000_000;
   const {t,layout,basementLayout,state,received}=await harness(()=>seed,{now:()=>now});
   const advance=ms=>{now+=ms};
   t.startRun();const r=t.runRef(),initialId=r.id;
   const sources=['tiled-loot-8','tiled-loot-3'].slice(0,surfaceCount)
    .map(id=>layout.authoredContainers.find(c=>c.id===id));
   assert.equal(sources.length,surfaceCount);
   assert.ok(sources.every(Boolean));
   const row={seed,surfaceCount,status:'started',legs:[],surfaceLoot:[],basementLoot:[],
    cargoBeforeStair:null,cargoAfterStair:null,cargoAtExit:null,pendingAtStair:0};
   let cursor=layout.start,planned=0;
   const walk=(world,target,label)=>{
    const path=r617Path(world,cursor,target),out=r619MeasureReturn(t,world,path,advance);
    row.legs.push({label,tiles:path.length-1,...out});
    if(out.completed)cursor=target;
    return out.completed;
   };
   const collect=(target,floor)=>{
    t.openContainer();
    const box=r.containers.find(c=>c.id===r.lootOpenId);
    if(!r.paused||box?.id!==target.id)return false; // live guard can block interaction
    const sealed=box.contents.map(v=>({id:v.id,q:v.q}));
    assert.ok(sealed.length>0);
    const before=r.loot.length;
    t.takeAllContainerItems({dataset:{container:box.id,revision:String(r.lootOpenRevision||0)}});
    assert.deepEqual(r.loot.slice(before).map(v=>({id:v.id,q:v.q})),sealed,
     'real cache pickup must not change the pre-sealed ID/quality');
    assert.equal(box.contents.length,0);
    row[floor].push({cache:box.id,items:sealed.length});
    planned+=sealed.length;
    t.closeContainer();
    assert.equal(r.paused,false);
    return true;
   };
   let failed=false;
   for(const surface of sources){
    if(!walk(layout,surface,'1F '+surface.id)||!collect(surface,'surfaceLoot')){
     row.status='1F loot blocked/lost';failed=true;break;
    }
   }
   if(failed){matrix.push(row);continue}
   if(!walk(layout,layout.basementKey,'1F key')){
    row.status='lost before key';matrix.push(row);continue;
   }
   assert.equal(t.nearBasementKey(),true);
   assert.equal(t.useBasementInteraction(),true);
   assert.equal(r.basementKeyTaken,true);
   if(!walk(layout,layout.basementEntrance,'1F stair')){
    row.status='lost before stair';matrix.push(row);continue;
   }
   assert.equal(t.nearBasementDoor(),true);
   const groundPicked=r.loot.map(v=>({...v}));
   row.cargoBeforeStair=t.v5CargoRisk();
   const beforeTime=t.remaining(),beforeId=r.id;
   assert.ok(t.validCheckpoint(t.snapshotRun()));
   assert.equal(t.useBasementInteraction(),true);
   assert.equal(r.undergroundEntered,true);
   assert.equal(r.id,initialId);
   assert.equal(r.id,beforeId);
   assert.equal(r.duration,420);
   assert.ok(Math.abs(t.remaining()-beforeTime-120)<.05,
    'the full ground raid has already consumed real in-game time');
   assert.deepEqual(r.loot,groundPicked,
    'ground treasures cannot disappear or re-roll at one-way B1 entry');
   row.cargoAfterStair=t.v5CargoRisk();
   assert.deepEqual(row.cargoAfterStair,row.cargoBeforeStair,
    'the same carried loot and bag capacity must maintain the exact speed penalty');
   row.pendingAtStair=r.pendingGuardPosts.length;
   assert.equal(r.containers.length,9);
   assert.equal(t.validCheckpoint(t.snapshotRun()),true);
   cursor=basementLayout.start;
   const ultra=basementLayout.authoredContainers.find(c=>c.id==='tiled-loot-10');
   assert.ok(ultra&&ultra.tier==='ultra');
   if(!walk(basementLayout,ultra,'B1 red-gold')){
    row.status='lost before red-gold';matrix.push(row);continue;
   }
   if(!collect(ultra,'basementLoot')){
    row.status='B1 pickup blocked';matrix.push(row);continue;
   }
   row.cargoAtExit=t.v5CargoRisk();
   assert.ok(row.cargoAtExit.weight>=row.cargoAfterStair.weight,
    'new B1 loot cannot reduce the load from 1F');
   if(!walk(basementLayout,basementLayout.fixedExit,'B1 exit')){
    row.status='lost on B1 return';matrix.push(row);continue;
   }
   row.remaining=+t.remaining().toFixed(2);
   assert.ok(t.validCheckpoint(t.snapshotRun()));
   t.bank();
   row.status=state.exploreLastResult?.status||'unknown';
   assert.equal(row.status,'escaped');
   assert.equal(received.length,planned,
    'ground and B1 loot must be credited once, not merely B1 loot');
   t.bank();assert.equal(received.length,planned,'repeated exit cannot grant duplicate cargo');
   matrix.push(row);
  }
 }
 assert.equal(matrix.length,6);
 for(const seed of [.23,.73]){
  const same=matrix.filter(r=>r.seed===seed);
  assert.deepEqual(same.map(v=>v.surfaceCount),[0,1,2]);
  assert.equal(same[0].status,'escaped','empty bag baseline should match R6.40');
  const reached=same.filter(v=>v.cargoBeforeStair);
  for(const scenario of reached){
   assert.equal(scenario.surfaceLoot.length,scenario.surfaceCount);
   assert.ok(scenario.cargoAfterStair.pct<=100);
   assert.ok(scenario.legs.some(l=>l.alertSeconds>0),
    'live patrols should detect the player on at least one leg');
  }
  for(let i=1;i<reached.length;i++){
   assert.ok(reached[i].cargoAfterStair.weight>=reached[i-1].cargoAfterStair.weight,
    'additional actually-recovered 1F items increase or maintain cargo weight');
   assert.ok(reached[i].cargoAfterStair.pct<=reached[i-1].cargoAfterStair.pct,
    'real cargo never makes the player run faster');
  }
 }
 tctx.diagnostic('R6.41 real sealed 1F cargo / B1 enemy-on 0-1-2 pickup matrix: '+JSON.stringify(matrix));
});


test('R6.41 overweight surface bag can cancel B1 entry without losing sealed 1F loot, patrol state or raid time',async()=>{
 let now=1_000_000;
 const {t,layout,basementLayout,state,gameWindow,dom}=await harness(()=>.73,{now:()=>now});
 t.startRun();const r=t.runRef();
 for(const id of ['tiled-loot-8','tiled-loot-3']){
  const authored=layout.authoredContainers.find(c=>c.id===id);
  assert.ok(authored);
  r.player.x=authored.x;r.player.y=authored.y; // focused gate fixture, full walking covered above
  t.openContainer();
  assert.equal(r.lootOpenId,id);
  const cache=r.containers.find(c=>c.id===id),sealed=cache.contents.map(v=>({id:v.id,q:v.q}));
  assert.ok(sealed.length);
  t.takeAllContainerItems({dataset:{container:id,revision:String(r.lootOpenRevision||0)}});
  assert.equal(cache.contents.length,0);
  assert.deepEqual(r.loot.slice(-sealed.length).map(v=>({id:v.id,q:v.q})),sealed);
  t.closeContainer();
 }
 r.safeIds=[r.loot[0].tid]; // one actual surface pickup is pouch-protected
 const cargo=t.v5CargoRisk();
 assert.ok(cargo.over>0,'fixed real rewards produce an overloaded bag with no synthetic loot');
 assert.ok(cargo.pct<100);
 r.basementKeyTaken=true;r.player.x=layout.basementEntrance.x;r.player.y=layout.basementEntrance.y;
 assert.equal(t.nearBasementDoor(),true);
 const btn={dataset:{},textContent:'',setAttribute(key,value){this[key]=value}};
 dom.set('exp-interact',btn);
 t.updateHUD(true);
 assert.match(btn.textContent,/B1へ入る ⚠/);
 assert.match(btn['aria-label'],/kg超過、移動速度/);
 const original=t.snapshotRun(),id=r.id,guards=JSON.stringify(r.enemies),
  pending=JSON.stringify(r.pendingGuardPosts),containers=JSON.stringify(r.containers);
 const confirmations=[],timeBeforeQuestion=t.remaining();
 gameWindow.confirm=message=>{confirmations.push(message);now+=30_000;return false};
 assert.equal(t.useBasementInteraction(),true,'cancelled gate action is consumed');
 assert.ok(Math.abs(t.remaining()-timeBeforeQuestion)<.01,
  '30 seconds of native confirmation wall time must be excluded from the active raid');
 assert.equal(confirmations.length,1);
 assert.match(confirmations[0],/地下は一方通行/);
 assert.match(confirmations[0],/さらに減速/);
 assert.match(confirmations[0],/未保護の戦利品を失います/);
 assert.match(confirmations[0],/移動速度/);
 assert.equal(r.undergroundEntered,false);
 assert.equal(r.id,id);assert.equal(r.duration,300);
 assert.equal(JSON.stringify(r.enemies),guards);
 assert.equal(JSON.stringify(r.pendingGuardPosts),pending);
 assert.equal(JSON.stringify(r.containers),containers);
 assert.deepEqual(t.v5CargoRisk(),cargo,'cancellation must not silently discard treasures');
 const after=t.snapshotRun();delete after.savedAt;delete original.savedAt;
 assert.deepEqual(after,original,'no sealed reward, timer, loot, pouch or checkpoint fields change');
 assert.equal(state.exploreLastResult?.status,undefined);
 assert.ok(t.validCheckpoint(t.snapshotRun()));
 const timeBeforeAcceptance=t.remaining();
 gameWindow.confirm=()=>{now+=12_000;return true};
 assert.equal(t.useBasementInteraction(),true,'explicit acceptance now permits entry');
 assert.ok(Math.abs(t.remaining()-timeBeforeAcceptance-120)<.01,
  'accepting after a 12s blocking dialog adds only the real B1 +120s bonus');
 assert.equal(r.undergroundEntered,true);
 assert.equal(r.id,id);assert.equal(r.duration,420);
 assert.deepEqual(t.v5CargoRisk(),cargo,'one-way entry keeps the actual overloaded surface bag');
 assert.equal(r.containers.length,basementLayout.authoredContainers.length);
 assert.ok(t.validCheckpoint(t.snapshotRun()));
});

test('R6.41 light surface bag enters B1 without a disruptive extra confirmation',async()=>{
 const {t,layout,gameWindow,dom}=await harness(()=>.23);
 t.startRun();const r=t.runRef();
 const authored=layout.authoredContainers.find(c=>c.id==='tiled-loot-8');
 assert.ok(authored);r.player.x=authored.x;r.player.y=authored.y;
 t.openContainer();assert.equal(r.lootOpenId,authored.id);
 t.takeAllContainerItems({dataset:{container:authored.id,revision:String(r.lootOpenRevision||0)}});
 t.closeContainer();
 assert.equal(t.v5CargoRisk().over,0);
 r.basementKeyTaken=true;r.player.x=layout.basementEntrance.x;r.player.y=layout.basementEntrance.y;
 const btn={dataset:{},textContent:'',setAttribute(key,value){this[key]=value}};
 dom.set('exp-interact',btn);t.updateHUD(true);
 assert.equal(btn.textContent,'B1へ入る');
 assert.doesNotMatch(btn['aria-label'],/kg超過/);
 gameWindow.confirm=()=>{throw Error('a normal-weight user must not be interrupted by an entry dialog')};
 const saved=r.loot.map(v=>({...v}));
 assert.equal(t.useBasementInteraction(),true);
 assert.equal(r.undergroundEntered,true);
 assert.deepEqual(r.loot,saved);
 assert.ok(t.validCheckpoint(t.snapshotRun()));
});


// R6.42: Revisit the R6.41 .73 seed that died with 18.6 kg after U08.
// Unlike the earlier test-only reduced-capacity benchmark, every piece of
// cargo is picked up from its real sealed 1F/B1 container, with actual V5
// weight, authored AI and walking collision. No enemy or loot is fabricated.
test('R6.42 full 1F cargo -> B1 U08 -> two-tap discard -> checkpoint -> live-AI extraction',async tctx=>{
 let now=1_000_000;
 const {t,layout,basementLayout,state,received,gameWindow}=await harness(()=>.73,{now:()=>now});
 const advance=ms=>{now+=ms};
 t.startRun();let r=t.runRef();
 const sortieId=r.id,legs=[],recovered=[];
 let cursor=layout.start;
 const walk=(world,target,label)=>{
  const path=r617Path(world,cursor,target);
  const result=r619MeasureReturn(t,world,path,advance);
  legs.push({label,tiles:path.length-1,...result});
  assert.equal(result.completed,true,label+' must be reached through live Tiled collisions and real guards');
  cursor=target;
 };
 const collect=target=>{
  t.openContainer();
  assert.equal(r.paused,true,'opened real authored cache at '+target.id);
  const box=r.containers.find(c=>c.id===r.lootOpenId);
  assert.equal(box?.id,target.id);
  const sealed=box.contents.map(v=>({id:v.id,q:v.q}));
  assert.ok(sealed.length>0,'real source needs sealed loot');
  const before=r.loot.length;
  t.takeAllContainerItems({dataset:{container:box.id,revision:String(r.lootOpenRevision||0)}});
  assert.deepEqual(r.loot.slice(before).map(v=>({id:v.id,q:v.q})),sealed,
   'collecting cannot reroll sealed items');
  assert.equal(box.contents.length,0);
  recovered.push(...r.loot.slice(before).map(v=>({...v})));
  t.closeContainer();
  assert.equal(r.paused,false);
 };
 for(const id of ['tiled-loot-8','tiled-loot-3']){
  const cache=layout.authoredContainers.find(c=>c.id===id);
  assert.ok(cache);
  walk(layout,cache,'1F '+id);
  collect(cache);
 }
 walk(layout,layout.basementKey,'1F basement key');
 assert.equal(t.nearBasementKey(),true);
 assert.equal(t.useBasementInteraction(),true);
 walk(layout,layout.basementEntrance,'1F basement stair');
 assert.equal(t.nearBasementDoor(),true);
 assert.ok(t.v5CargoRisk().over>0,'real 1F pickups should exceed the normal 12 kg capacity');
 const clockAtStair=t.remaining();
 assert.equal(t.useBasementInteraction(),true);
 assert.equal(r.undergroundEntered,true);
 assert.equal(r.id,sortieId);
 assert.ok(Math.abs(t.remaining()-clockAtStair-120)<.05,'B1 adds time only once');
 cursor=basementLayout.start;
 const ultra=basementLayout.authoredContainers.find(c=>c.id==='tiled-loot-10');
 assert.ok(ultra&&ultra.tier==='ultra');
 walk(basementLayout,ultra,'B1 red-gold U08');
 collect(ultra);
 const heavy=t.v5CargoRisk();
 assert.ok(heavy.over>0&&heavy.pct<50,'the real U08 return starts severely overloaded');
 assert.ok(heavy.weight>=180,'actual seed should carry about 18.6 kg, not test-injected ballast');
 assert.ok(t.validCheckpoint(t.snapshotRun()));
 const sealedOtherCaches=JSON.stringify(r.containers.map(c=>({id:c.id,contents:c.contents})));
 const activeGuards=r.enemies.length,pending=r.pendingGuardPosts.length;
 // Protect ONE real pickup. The player can jettison other valuables but must
 // never accidentally throw away the pouch-protected item.
 const protectedItem=r.loot.reduce((a,b)=>t.weightTenths(a.id)<=t.weightTenths(b.id)?a:b);
 t.togglePause();
 assert.equal(r.paused,true);
 const protectIndex=r.loot.findIndex(v=>v.tid===protectedItem.tid);
 gameWindow.explorationAction({dataset:{explore:'protect',i:String(protectIndex),tid:String(protectedItem.tid)}});
 assert.ok(r.safeIds.includes(protectedItem.tid));
 const dropped=[];
 // Real item selection by weight, not synthetic entries or test-only changes
 // to carrying capacity; use the actual paused-bag two-tap action.
 while(t.v5CargoRisk().pct<84){
  const candidates=r.loot.filter(v=>!r.safeIds.includes(v.tid))
   .sort((a,b)=>t.weightTenths(b.id)-t.weightTenths(a.id));
  assert.ok(candidates.length,'sufficient real unprotected cargo must be available to regain speed');
  const chosen=candidates[0],i=r.loot.findIndex(v=>v.tid===chosen.tid);
  const button={dataset:{explore:'drop',i:String(i),tid:String(chosen.tid)},
   textContent:'捨てる',setAttribute(){}};
  const quantity=r.loot.length,clock=t.remaining();
  gameWindow.explorationAction(button);
  assert.equal(r.loot.length,quantity,'first tap must not drop valuable loot');
  assert.equal(button.dataset.dropConfirmTid,String(chosen.tid));
  gameWindow.explorationAction(button);
  assert.equal(r.loot.length,quantity-1,'second tap drops exactly the selected identity');
  assert.ok(!r.loot.some(v=>v.tid===chosen.tid));
  assert.ok(r.safeIds.includes(protectedItem.tid),'protected cargo survives each drop');
  assert.ok(Math.abs(t.remaining()-clock)<.01,'inventory management while paused cannot drain raid time');
  dropped.push({...chosen});
  assert.ok(dropped.length<=recovered.length,'discard loop must terminate');
 }
 const light=t.v5CargoRisk();
 assert.ok(dropped.length>0);
 assert.ok(light.weight<heavy.weight&&light.pct>heavy.pct,
  'giving up real loot must recover actual movement speed');
 assert.equal(r.stats.weightLimit,12,'do not cheat by changing the carrying capacity');
 assert.equal(JSON.stringify(r.containers.map(c=>({id:c.id,contents:c.contents}))),sealedOtherCaches,
  'manual discard may not reseal or reroll any cache');
 assert.equal(r.enemies.length,activeGuards,'pausing and dropping do not create enemies');
 assert.equal(r.pendingGuardPosts.length,pending,'patrol activation state stays intact');
 const expected=r.loot.map(v=>({...v}));
 const checkpoint=t.snapshotRun();
 assert.equal(t.validCheckpoint(checkpoint),true);
 state.exploreRun=checkpoint;
 t.resetRun();t.restoreRunIfNeeded();
 r=t.runRef();
 assert.ok(r&&r.paused,'checkpoint resumes safely paused at the same spot');
 assert.equal(r.id,sortieId);
 assert.deepEqual(r.loot,expected,'dropped items must not return after checkpoint restoration');
 assert.deepEqual(r.safeIds,[protectedItem.tid],'protected pouch must preserve exact token');
 assert.deepEqual(t.v5CargoRisk(),light,'speed recovery persists after restoration');
 assert.equal(r.containers.find(c=>c.id===ultra.id).contents.length,0);
 assert.ok(Math.hypot(r.player.x-ultra.x,r.player.y-ultra.y)<30);
 t.togglePause();
 assert.equal(r.paused,false);
 walk(basementLayout,basementLayout.fixedExit,'B1 extraction after actual discard');
 assert.ok(legs.some(v=>v.alertSeconds>0),'patrol detection must actually run in the full route');
 assert.ok(r.enemies.length>0,'B1 extraction cannot silently turn off enemies');
 assert.ok(t.remaining()>0);
 assert.ok(t.validCheckpoint(t.snapshotRun()));
 t.bank();
 assert.equal(state.exploreLastResult?.status,'escaped','reduced cargo should reach B1 exit alive');
 assert.equal(received.length,expected.length,'only retained cargo is paid out');
 assert.deepEqual(received.map(v=>({id:v.id,q:v.q})),
  expected.map(v=>({id:v.id,q:v.q})),'claimed cargo matches retained sealed rewards');
 for(const gone of dropped)assert.ok(!expected.some(v=>v.tid===gone.tid));
 const credits=received.length;
 t.bank();assert.equal(received.length,credits,'repeated settlement cannot duplicate rewards');
 tctx.diagnostic('R6.42 real cargo jettison and AI-on extraction: '+JSON.stringify({
  seed:.73,heavy,light,protectedId:protectedItem.id,
  discarded:dropped.map(v=>({id:v.id,tid:v.tid})),
  retained:expected.length,legs:legs.map(v=>({label:v.label,seconds:v.seconds,
   alertSeconds:v.alertSeconds,hits:v.hits,maxGuards:v.maxGuards})),
  result:state.exploreLastResult.status
 }));
});


// R6.43: Simulate two mobile screen edges on the real pointer handler.
// The rendered ring should never cross from the joystick's left safe-area
// box into the action buttons or the home gesture strip. Movement input
// remains free to reach full strength without relying on visual position.
test('R6.43 floating joystick ring stays within the safe thumb zone at screen edges',async()=>{
 const {t,dom}=await harness(()=>.23);
 t.startRun();
 const r=t.runRef(),events=new Map();
 const area={left:49,top:245,right:390,bottom:620,width:341,height:375};
 const classes=new Set();
 const zone={
  addEventListener:(name,handler)=>events.set(name,handler),
  getBoundingClientRect:()=>area,
  closest:()=>({getBoundingClientRect:()=>({left:0,top:0,right:780,bottom:650})}),
  classList:{add:x=>classes.add(x),remove:x=>classes.delete(x)},
  setPointerCapture(){},hasPointerCapture:()=>false
 };
 const stick={offsetWidth:112,style:{}},thumb={offsetWidth:36,style:{}};
 dom.set('exp-stick-zone',zone);dom.set('exp-stick',stick);dom.set('exp-stick-thumb',thumb);
 t.bindStick();
 const assertRingInZone=label=>{
  const cx=area.left+parseFloat(stick.style.left);
  const cy=area.top+parseFloat(stick.style.top);
  const radius=stick.offsetWidth/2;
  assert.ok(cx-radius>=area.left-0.01,label+' ring crosses left safe inset');
  assert.ok(cx+radius<=area.right+0.01,label+' ring crosses the action-button half');
  assert.ok(cy-radius>=area.top-0.01,label+' ring crosses top of left touch quadrant');
  assert.ok(cy+radius<=area.bottom+0.01,label+' ring crosses the home gesture inset');
 };
 const send=(name,point)=>events.get(name)({pointerId:7,pointerType:'touch',
  clientX:point[0],clientY:point[1],preventDefault(){}});
 send('pointerdown',[area.right-1,area.bottom-1]);
 assert.ok(classes.has('is-active'));assertRingInZone('bottom/right');
 send('pointermove',[area.right+36,area.bottom+25]);
 assert.ok(r.joy.x>0&&r.joy.y>0,'dragging beyond hitbox continues to steer via pointer capture');
 send('pointerup',[area.right+36,area.bottom+25]);
 assert.ok(!classes.has('is-active'));
 assert.deepEqual(r.joy,{x:0,y:0},'finger release must stop movement');
 send('pointerdown',[area.left+1,area.top+1]);
 assertRingInZone('top/left');
 send('pointercancel',[area.left+1,area.top+1]);
 assert.deepEqual(r.joy,{x:0,y:0},'cancelled gesture must stop movement');
 // Simulate a narrow portrait phone with the 34px home gesture strip excluded.
 Object.assign(area,{left:0,top:422,right:195,bottom:810,width:195,height:388});
 send('pointerdown',[area.right-1,area.bottom-1]);
 assertRingInZone('portrait bottom/right');
 send('pointerup',[area.right-1,area.bottom-1]);
 send('pointerdown',[area.left+1,area.top+1]);
 assertRingInZone('portrait top/left');
 send('pointerup',[area.left+1,area.top+1]);
 assert.deepEqual(r.joy,{x:0,y:0});
 const css=read('exploration.css');
 assert.match(css,/R6\.43: The floating joystick/);
 assert.match(css,/width:calc\(50vw - env\(safe-area-inset-left\)\)!important/);
 assert.match(css,/height:calc\(50dvh - env\(safe-area-inset-bottom\)\)!important/);
});


// R6.44: On a phone the pause dialog can contain many loot rows, and the
// detailed Tiled map contains legends and extra route information below the
// image. A back/resume action must remain at the TOP of each scrollable panel.
// The existing footer action remains for desktop and screen readers. These
// buttons reuse known actions; no new raid, timer or save state is introduced.
test('R6.44 mobile overlays keep reachable top actions without changing map/pause transitions',async()=>{
 const {t,gameWindow,state}=await harness(()=>.31);
 t.startRun();
 const r=t.runRef(),raidId=r.id,originalEnemies=JSON.stringify(r.enemies);
 assert.equal(r.paused,false);
 gameWindow.explorationAction({dataset:{explore:'field-map'}});
 assert.equal(r.paused,true);
 assert.equal(r.showMap,true);
 assert.equal(r.mapDirect,true);
 const direct=t.pausePanel();
 assert.match(direct,/class="exp-overlay-close exp-map-close" data-explore="map-back" aria-label="探索へ戻る"/);
 assert.match(direct,/class="exp-resume" data-explore="map-back"/,'existing bottom back remains');
 assert.equal((direct.match(/data-explore="map-back"/g)||[]).length,2);
 gameWindow.explorationAction({dataset:{explore:'map-back'}});
 assert.equal(r.paused,false,'top map action returns to active exploration when directly opened');
 assert.equal(r.showMap,false);
 assert.equal(r.mapDirect,false);
 t.togglePause();
 assert.equal(r.paused,true);
 const paused=t.pausePanel();
 assert.match(paused,/class="exp-pause-heading"/);
 assert.match(paused,/class="exp-overlay-close exp-pause-close" data-explore="pause" aria-label="探索を再開"/);
 assert.match(paused,/class="exp-resume" data-explore="pause"/,'existing resume remains');
 gameWindow.explorationAction({dataset:{explore:'map'}});
 assert.equal(r.paused,true);
 assert.equal(r.showMap,true);
 assert.equal(r.mapDirect,false);
 const nested=t.pausePanel();
 assert.match(nested,/class="exp-overlay-close exp-map-close" data-explore="map-back" aria-label="一時停止メニューへ戻る"/);
 gameWindow.explorationAction({dataset:{explore:'map-back'}});
 assert.equal(r.paused,true,'top map back returns to pause when opened from pause');
 assert.equal(r.showMap,false);
 gameWindow.explorationAction({dataset:{explore:'pause'}});
 assert.equal(r.paused,false,'top pause resume closes the dialog');
 assert.equal(r.id,raidId);
 assert.equal(JSON.stringify(r.enemies),originalEnemies);
 assert.ok(t.validCheckpoint(t.snapshotRun()));
 assert.equal(state.exploreLastResult?.status,undefined,'opening overlays never settles the raid');
});

test('R6.44 bag, pause and map scrolling retain sticky 44px exits and small-landscape map',async()=>{
 const css=read('exploration.css');
 const patch=css.slice(css.indexOf('/* R6.44: The mobile bag'));
 assert.ok(patch.startsWith('/* R6.44:'),'mobile overlay rules are present');
 assert.match(patch,/\.exp-backpack\.exp-bag-open \.exp-bag-title\{\s*position:sticky;top:0;z-index:3/);
 assert.match(patch,/\.exp-pause-card \.exp-pause-heading,[\s\S]*?\.exp-map-v5-heading\{\s*position:sticky;top:0/);
 assert.match(patch,/\.exp-pause-card \.exp-overlay-close\{[\s\S]*?min-height:44px/);
 assert.match(patch,/@media \(orientation:landscape\) and \(max-height:650px\) and \(max-width:1100px\)/);
 assert.match(patch,/\.exp-map-v5-card \.exp-map-v5-scroll\{\s*min-height:116px;max-height:min\(40dvh,210px\)/);
 const html=read('index.html');
 assert.equal((html.match(/overlay=R6\.44/g)||[]).length,2,
  'Safari must refresh both the CSS and JS layout when using cached PWA assets');
 // Legacy V3/V4 markup remains untouched: every new sticky rule is V5-scoped.
 assert.doesNotMatch(patch,/body\.exp-immersive \.exp-playing(?!\.exp-v5-layout) \.exp-pause-card/);
});


// R6.45: Safari fires resize/orientationchange while an open V5 bag or
// detailed map scrolls, sometimes followed by a second visualViewport resize.
// The same run/clock/save continues; only invalid DOM scroll offsets clamp.
test('R6.45 portrait to landscape bag rotation clamps scroll without pausing or losing cargo',async()=>{
 let now=1_000_000;
 const {t,dom,gameWindow,windowEvents,rafQueue,state}=await harness(()=>.31,{now:()=>now});
 t.startRun();const r=t.runRef();
 const runId=r.id,original=t.snapshotRun(),originalPlayer={...r.player};
 let viewport={w:390,h:844,top:50,bottom:110};
 const shell={
  querySelector(sel){return sel==='.exp-v5-toprail'?rail:sel==='.exp-v5-bottomdock'?dock:null},
  getBoundingClientRect(){return {top:0,bottom:viewport.h}},
  style:{getPropertyValue(){return ''},setProperty(){}}
 };
 const rail={getBoundingClientRect(){return {bottom:viewport.top}}};
 const dock={getBoundingClientRect(){return {top:viewport.h-viewport.bottom}}};
 const canvas={getBoundingClientRect(){return {width:viewport.w,height:viewport.h}},width:0,height:0};
 dom.set('.exp-shell.exp-playing.exp-v5-layout',shell);
 dom.set('exp-field',canvas);
 const bag={
  classList:{open:false,contains(x){return x==='exp-bag-open'&&this.open},
   toggle(x){if(x==='exp-bag-open')this.open=!this.open;return this.open},
   remove(x){if(x==='exp-bag-open')this.open=false}},
  scrollWidth:340,clientWidth:340,scrollLeft:0,
  scrollHeight:1400,clientHeight:480,scrollTop:875
 };
 dom.set('exp-backpack',bag);
 gameWindow.explorationAction({dataset:{explore:'bag'}});
 assert.equal(bag.classList.open,true);
 viewport={w:844,h:390,top:48,bottom:75};
 bag.scrollHeight=1060;bag.clientHeight=350;
 assert.equal(windowEvents.has('orientationchange'),true);
 windowEvents.get('orientationchange')();
 assert.equal(canvas.width,844);
 assert.equal(canvas.height,390);
 assert.equal(bag.scrollTop,710,'out-of-bounds portrait bag scroll clamps to landscape view');
 assert.equal(rafQueue.length,1,'delayed Safari geometry pass is scheduled');
 bag.clientHeight=480; // Safari toolbar/visual viewport settles one frame later
 rafQueue.shift()();
 assert.equal(bag.scrollTop,580,'second pass clamps to final Safari viewport');
 assert.equal(r.paused,false);
 assert.equal(r.showMap,false);
 assert.equal(r.id,runId);
 assert.deepEqual(r.player,originalPlayer);
 const final=t.snapshotRun();delete final.savedAt;delete original.savedAt;
 assert.deepEqual(final,original,'rotation may not change loot, enemy state, raid time or checkpoint');
 assert.equal(state.exploreLastResult?.status,undefined);
 assert.equal(windowEvents.has('visualViewport:resize'),true);
 windowEvents.get('visualViewport:resize')();
 assert.equal(rafQueue.length,1);
 rafQueue.shift()();
 assert.equal(bag.classList.open,true,'visual viewport reflow must not dismiss the bag');
});

test('R6.45 zoomed detailed map stays open on rotation and clamps both scroll axes',async()=>{
 let now=1_000_000;
 const {t,dom,gameWindow,windowEvents,rafQueue}=await harness(()=>.31,{now:()=>now});
 t.startRun();const r=t.runRef();
 let viewport={w:844,h:390};
 const rail={getBoundingClientRect(){return {bottom:50}}};
 const dock={getBoundingClientRect(){return {top:viewport.h-80}}};
 const shell={querySelector(sel){return sel==='.exp-v5-toprail'?rail:sel==='.exp-v5-bottomdock'?dock:null},
  getBoundingClientRect(){return {top:0,bottom:viewport.h}},
  style:{getPropertyValue(){return ''},setProperty(){}}};
 const canvas={getBoundingClientRect(){return {width:viewport.w,height:viewport.h}},width:0,height:0};
 dom.set('.exp-shell.exp-playing.exp-v5-layout',shell);dom.set('exp-field',canvas);
 const panel={scrollTop:670,scrollLeft:0,scrollWidth:700,clientWidth:700,
  scrollHeight:1900,clientHeight:800};
 dom.set('exp-pause-layer',{innerHTML:'',querySelector:()=>panel});
 const map={scrollLeft:1600,scrollTop:1300,scrollWidth:2250,scrollHeight:1700,
  clientWidth:650,clientHeight:400};
 dom.set('exp-map-scroll',map);
 gameWindow.explorationAction({dataset:{explore:'field-map'}});
 assert.equal(r.paused,true);assert.equal(r.showMap,true);assert.equal(r.mapDirect,true);
 r.mapZoom=2.5;
 const snapshot=t.snapshotRun();
 viewport={w:390,h:844};
 panel.clientHeight=1200;map.clientWidth=1080;map.clientHeight=800;
 windowEvents.get('resize')();
 assert.equal(canvas.width,390);
 assert.equal(canvas.height,844);
 assert.equal(panel.scrollTop,670,'valid scroll is preserved until Safari finishes resizing');
 assert.equal(map.scrollLeft,1170,'horizontal zoom pan clamps to new viewport');
 assert.equal(map.scrollTop,900,'vertical zoom pan clamps to new viewport');
 panel.clientHeight=1400;map.clientWidth=1300;map.clientHeight=900;
 rafQueue.shift()();
 assert.equal(panel.scrollTop,500,'pause/map pane scroll follows final viewport');
 assert.equal(map.scrollLeft,950);assert.equal(map.scrollTop,800);
 assert.equal(r.mapZoom,2.5);
 assert.equal(r.paused,true);assert.equal(r.showMap,true);assert.equal(r.mapDirect,true);
 const restored=t.snapshotRun();delete restored.savedAt;delete snapshot.savedAt;
 assert.deepEqual(restored,snapshot,'map rotation changes no persistent run fields');
 assert.ok(t.validCheckpoint(t.snapshotRun()));
});

test('R6.45 short portrait phone bag can use whole safe visible area without affecting V3/V4',()=>{
 const css=read('exploration.css'),part=css.slice(css.indexOf('/* R6.45: On very short'));
 assert.ok(part.startsWith('/* R6.45:'),'short portrait fallback is defined');
 assert.match(part,/@media \(orientation:portrait\) and \(max-height:650px\) and \(max-width:1100px\)/);
 assert.match(part,/body\.exp-immersive \.exp-shell\.exp-playing\.exp-v5-layout \.exp-backpack/);
 assert.match(part,/top:calc\(env\(safe-area-inset-top\) \+ 5px\)!important/);
 assert.match(part,/bottom:calc\(env\(safe-area-inset-bottom\) \+ 5px\)!important/);
 assert.match(read('exploration.js'),/if\(run\.showMap\)clampScroll\(document\.getElementById\('exp-map-scroll'\)\)/);
 assert.match(read('exploration.js'),/requestAnimationFrame\(\(\)=>\{[\s\S]*?settleV5OverlayAfterViewportChange\(\)/);
});


// R6.46: Real Safari touchstart may arrive again for a second finger (or an
// already-held touch identifier). One physical button hold must activate at
// most once, and the delayed click can be delivered AFTER the target changes.
test('R6.46 held action fingers never toggle AUTO twice or leak synthetic clicks',async()=>{
 let now=1_000_000;
 const {t,dom,gameWindow}=await harness(()=>.31,{now:()=>now});
 t.startRun();const r=t.runRef(),listeners=new Map();
 const mk=type=>({disabled:false,dataset:{explore:type},
  closest(sel){return sel==='button[data-explore]'?this:null}});
 const buttons={auto:mk('auto'),attack:mk('attack'),bag:mk('bag')};
 const actions={dataset:{},addEventListener:(name,fn)=>listeners.set(name,fn),
  contains:b=>Object.values(buttons).includes(b)};
 dom.set('.exp-playing .exp-control-actions',actions);
 t.bindMultiTouchActions();t.bindMultiTouchActions();
 assert.deepEqual([...listeners.keys()],['touchstart','touchend','touchcancel','click']);
 let prevented=0,stopped=0;
 const start=(button,id)=>listeners.get('touchstart')({target:button,cancelable:true,
  changedTouches:[{identifier:id}],preventDefault(){prevented++}});
 const end=(id,target)=>listeners.get('touchend')({target:target||buttons.auto,
  changedTouches:[{identifier:id}]});
 const cancel=(id,target)=>listeners.get('touchcancel')({target:target||buttons.auto,
  changedTouches:[{identifier:id}]});
 const click=(button,detail=1)=>listeners.get('click')({target:button,detail,
  preventDefault(){prevented++},stopPropagation(){stopped++}});
 assert.equal(r.autoAttack,false);
 start(buttons.auto,21);assert.equal(r.autoAttack,true);
 start(buttons.auto,21); // duplicated touch identifier
 start(buttons.auto,22); // another finger while original is still held
 assert.equal(r.autoAttack,true,'held AUTO must not toggle twice');
 assert.equal(prevented,3,'all redundant touchscreen gestures still prevent Safari scroll');
 end(21,{closest:()=>null}); // bag/modal replacement may alter touchend.target
 click(buttons.auto);click(buttons.auto);
 assert.equal(stopped,2,'both synthetic clicks are suppressed, not just the first');
 assert.equal(r.autoAttack,true);
 click(buttons.auto,0);
 assert.equal(stopped,2,'keyboard synthesized click detail=0 must remain accessible');
 // Ignored secondary finger does not own the button, and can release safely.
 end(22,{closest:()=>null});
 now+=651;click(buttons.auto);
 assert.equal(stopped,2,'suppression expires after the native click window');
 start(buttons.auto,23);assert.equal(r.autoAttack,false,'fresh physical tap works');
 now+=1900;
 cancel(23,{closest:()=>null});
 click(buttons.auto);
 assert.equal(stopped,3,'long-press cancellation suppresses late synthetic click');
 assert.equal(r.autoAttack,false);
 assert.ok(t.validCheckpoint(t.snapshotRun()));
});

test('R6.46 left joystick stays independent of Attack/AUTO and stops on Bag touch',async()=>{
 let now=1_000_000;
 const {t,dom}=await harness(()=>.31,{now:()=>now});
 t.startRun();const r=t.runRef(),joystick=new Map(),actionsEvents=new Map();
 const area={left:0,top:410,right:195,bottom:810,width:195,height:400};
 const classes=new Set(),captured=new Set();
 const zone={addEventListener:(name,fn)=>joystick.set(name,fn),
  getBoundingClientRect:()=>area,
  classList:{add:v=>classes.add(v),remove:v=>classes.delete(v)},
  setPointerCapture:id=>captured.add(id),hasPointerCapture:id=>captured.has(id),
  releasePointerCapture:id=>captured.delete(id)};
 const stick={offsetWidth:100,style:{}},thumb={offsetWidth:36,style:{}};
 const buttons=Object.fromEntries(['attack','auto','bag'].map(type=>
  [type,{disabled:false,dataset:{explore:type},
   closest(sel){return sel==='button[data-explore]'?this:null}}]));
 const actions={dataset:{},addEventListener:(name,fn)=>actionsEvents.set(name,fn),
  contains:b=>Object.values(buttons).includes(b)};
 const bag={classList:{open:false,contains(v){return v==='exp-bag-open'&&this.open},
  toggle(v){this.open=!this.open;return this.open},
  remove(){this.open=false}}};
 dom.set('exp-stick-zone',zone);dom.set('exp-stick',stick);dom.set('exp-stick-thumb',thumb);
 dom.set('.exp-playing .exp-control-actions',actions);
 dom.set('exp-backpack',bag);
 t.bindStick();t.bindMultiTouchActions();
 let prevented=0;
 const sendJoy=(name,x,y,id=1)=>joystick.get(name)({
  pointerId:id,pointerType:'touch',clientX:x,clientY:y,
  preventDefault(){prevented++}});
 const touch=(type,id)=>actionsEvents.get('touchstart')({
  target:buttons[type],changedTouches:[{identifier:id}],cancelable:true,
  preventDefault(){prevented++}});
 sendJoy('pointerdown',70,710);
 sendJoy('pointermove',100,690);
 assert.ok(r.joy.x>.4&&r.joy.y<-.3,'first finger steers the real joystick');
 const before={...r.joy};
 touch('auto',44);
 assert.equal(r.autoAttack,true,'AUTO is toggled by the second finger');
 assert.deepEqual(r.joy,before,'AUTO does not interrupt steering');
 r.attackAt=0;touch('attack',45);
 assert.ok(r.attackAt>0,'attack fires while the first finger keeps steering');
 assert.deepEqual(r.joy,before,'manual Attack preserves the original joystick vector');
 actionsEvents.get('touchend')({target:buttons.attack,changedTouches:[{identifier:45}]});
 actionsEvents.get('touchend')({target:buttons.auto,changedTouches:[{identifier:44}]});
 touch('bag',46);
 assert.equal(bag.classList.open,true);
 assert.deepEqual(r.joy,{x:0,y:0},'opening the bag explicitly stops movement');
 assert.equal(classes.has('is-active'),false,'joystick ring is hidden on bag open');
 assert.equal(captured.size,0,'old pointer capture released when bag opens');
 sendJoy('pointerdown',70,710,2);
 assert.deepEqual(r.joy,{x:0,y:0},'bag disallows starting a new joystick gesture');
 // Duplicate Safari click cannot close the newly opened bag.
 actionsEvents.get('touchend')({target:{closest:()=>null},
  changedTouches:[{identifier:46}]});
 let stopped=0;
 actionsEvents.get('click')({target:buttons.bag,detail:1,preventDefault(){},
  stopPropagation(){stopped++}});
 assert.equal(stopped,1);
 assert.equal(bag.classList.open,true);
 sendJoy('pointerup',100,690);
 assert.deepEqual(r.joy,{x:0,y:0});
 assert.ok(t.validCheckpoint(t.snapshotRun()));
});


test('R6.46 second-finger Interact opens one real cache while releasing the first joystick finger',async()=>{
 let now=1_000_000;
 const {t,dom}=await harness(()=>.31,{now:()=>now});
 t.startRun();const r=t.runRef(),zoneEvents=new Map(),actionEvents=new Map();
 const cache=r.containers.find(c=>!c.opened);
 assert.ok(cache,'a sealed physical Tiled cache exists');
 r.player.x=cache.x;r.player.y=cache.y;
 const zone={addEventListener:(name,fn)=>zoneEvents.set(name,fn),
  getBoundingClientRect:()=>({left:0,top:400,right:195,bottom:820}),
  classList:{add(){},remove(){}},setPointerCapture(){},hasPointerCapture:()=>false};
 const stick={offsetWidth:100,style:{}},thumb={offsetWidth:36,style:{}};
 const button={disabled:false,dataset:{explore:'context',context:'container'},
  closest(sel){return sel==='button[data-explore]'?this:null}};
 const actions={dataset:{},addEventListener:(name,fn)=>actionEvents.set(name,fn),
  contains:b=>b===button};
 dom.set('exp-stick-zone',zone);dom.set('exp-stick',stick);dom.set('exp-stick-thumb',thumb);
 dom.set('.exp-playing .exp-control-actions',actions);
 t.bindStick();t.bindMultiTouchActions();
 const move=(name,x,y)=>zoneEvents.get(name)({pointerId:8,pointerType:'touch',
  clientX:x,clientY:y,preventDefault(){}});
 move('pointerdown',70,700);move('pointermove',100,700);
 assert.ok(r.joy.x>.4,'the left finger is actively walking before Interact');
 const beforeId=r.id,originalContents=JSON.stringify(cache.contents);
 let stopped=0;
 actionEvents.get('touchstart')({target:button,changedTouches:[{identifier:77}],
  cancelable:true,preventDefault(){}});
 assert.equal(r.paused,true,'real Interact opens the existing loot pause dialog');
 assert.equal(r.lootOpenId,cache.id,'the selected physical cache is the one opened');
 assert.deepEqual(r.joy,{x:0,y:0},'loot modal releases the first moving finger');
 actionEvents.get('touchend')({target:{closest:()=>null},
  changedTouches:[{identifier:77}]});
 for(let i=0;i<2;i++)actionEvents.get('click')({target:button,detail:1,
  preventDefault(){},stopPropagation(){stopped++}});
 assert.equal(stopped,2,'duplicate click events cannot activate Interact again');
 assert.equal(r.paused,true);
 assert.equal(r.lootOpenId,cache.id);
 assert.equal(JSON.stringify(cache.contents),originalContents,'open alone does not reroll or collect sealed rewards');
 assert.equal(r.id,beforeId);
 t.closeContainer();
 assert.equal(r.paused,false);
 assert.equal(r.lootOpenId,null);
 assert.ok(t.validCheckpoint(t.snapshotRun()));
});


// R6.47: An unpaused bag is *not* a combat control. Previously it released
// run.joy but retained eased run.steer and any held keyboard keys; those could
// move the player while the inventory covered the world. Hidden controls
// beneath the overlay could also still respond to dispatched actions.
test('R6.47 opening the V5 bag stops all movement and blocks hidden combat controls',async()=>{
 const {t,dom,gameWindow,documentEvents}=await harness(()=>.31);
 t.startRun();const r=t.runRef();
 r.enemies=[];
 const bag={classList:{
  open:false,contains(v){return v==='exp-bag-open'&&this.open},
  toggle(){this.open=!this.open;return this.open},
  remove(){this.open=false}
 }};
 dom.set('exp-backpack',bag);
 const onKey=documentEvents.get('keydown');
 onKey({key:'w',target:{tagName:'DIV'},preventDefault(){}});
 r.joy={x:0.8,y:-0.3};
 r.steer={x:0.87,y:-0.35};
 gameWindow.explorationAction({dataset:{explore:'bag'}});
 assert.equal(bag.classList.open,true);
 assert.deepEqual(r.joy,{x:0,y:0},'bag clears virtual movement');
 assert.deepEqual(r.steer,{x:0,y:0},'bag stops eased movement inertia');
 const x=r.player.x,y=r.player.y,auto=r.autoAttack,attack=r.attackAt;
 t.tick(.05);
 assert.equal(r.player.x,x,'bag does not drift sideways after joystick release');
 assert.equal(r.player.y,y,'held w key must not continue moving behind the bag');
 gameWindow.explorationAction({dataset:{explore:'auto'}});
 gameWindow.explorationAction({dataset:{explore:'attack'}});
 gameWindow.explorationAction({dataset:{explore:'swap'}});
 gameWindow.explorationAction({dataset:{explore:'context',context:'exit'}});
 assert.equal(r.autoAttack,auto,'AUTO cannot toggle through inventory');
 assert.equal(r.attackAt,attack,'attack cannot fire through inventory');
 assert.equal(r.status,'playing','hidden exit interaction cannot bank loot');
 onKey({key:'j',target:{tagName:'DIV'},preventDefault(){}});
 onKey({key:'w',target:{tagName:'DIV'},preventDefault(){}});
 t.tick(.05);
 assert.equal(r.player.x,x,'keyboard w remains blocked while bag open');
 assert.equal(r.player.y,y);
 assert.equal(r.attackAt,attack,'keyboard attack remains blocked');
 gameWindow.explorationAction({dataset:{explore:'bag-close'}});
 assert.equal(bag.classList.open,false);
 gameWindow.explorationAction({dataset:{explore:'auto'}});
 assert.equal(r.autoAttack,!auto,'normal AUTO works immediately after closing the bag');
 assert.ok(t.validCheckpoint(t.snapshotRun()));
});

test('R6.47 stale touch hold retires across bag and pause but keeps late click protection',async()=>{
 let now=1_000_000;
 const {t,dom,gameWindow}=await harness(()=>.31,{now:()=>now});
 t.startRun();const r=t.runRef();
 const listeners=new Map();
 const buttons=Object.fromEntries(['bag','auto'].map(type=>[type,{
  disabled:false,dataset:{explore:type},closest(sel){return sel==='button[data-explore]'?this:null}
 }]));
 const actions={dataset:{},addEventListener:(name,fn)=>listeners.set(name,fn),
  contains:b=>Object.values(buttons).includes(b)};
 const bag={classList:{open:false,
  contains(v){return v==='exp-bag-open'&&this.open},
  toggle(){this.open=!this.open;return this.open},
  remove(){this.open=false}}};
 dom.set('.exp-playing .exp-control-actions',actions);dom.set('exp-backpack',bag);
 t.bindMultiTouchActions();
 let syntheticBlocked=0;
 const touch=(type,id)=>listeners.get('touchstart')({target:buttons[type],
  changedTouches:[{identifier:id}],cancelable:true,preventDefault(){}});
 const finish=(type,id,target={closest:()=>null})=>listeners.get(type)({
  target,changedTouches:[{identifier:id}]});
 const click=type=>listeners.get('click')({target:buttons[type],detail:1,
  preventDefault(){},stopPropagation(){syntheticBlocked++}});
 touch('bag',9);assert.equal(bag.classList.open,true);
 // The old touchend was dispatched to a detached modal target after a long hold.
 now+=1900;finish('touchend',9);click('bag');click('bag');
 assert.equal(syntheticBlocked,2,'long hold ending elsewhere still blocks click burst');
 assert.equal(bag.classList.open,true,'stale Safari click cannot close the inventory');
 gameWindow.explorationAction({dataset:{explore:'bag-close'}});
 assert.equal(bag.classList.open,false);
 const autoBefore=r.autoAttack;
 touch('auto',9);assert.equal(r.autoAttack,!autoBefore,'recycled touch ID works after bag');
 gameWindow.explorationAction({dataset:{explore:'field-map'}});
 assert.equal(r.paused,true);assert.equal(r.showMap,true);
 gameWindow.explorationAction({dataset:{explore:'map-back'}});
 assert.equal(r.paused,false);assert.equal(r.showMap,false);
 now+=1900;finish('touchcancel',9);click('auto');
 assert.equal(syntheticBlocked,3,'touch cancelled after leaving map still blocks late synthetic click');
 assert.equal(r.autoAttack,!autoBefore);
 // Even if WebKit never sent touchcancel, pause clears the hold ID before a new press.
 touch('auto',23);assert.equal(r.autoAttack,autoBefore);
 t.togglePause();assert.equal(r.paused,true);
 t.togglePause();assert.equal(r.paused,false);
 touch('auto',23);
 assert.equal(r.autoAttack,!autoBefore,'no stale hold survives pause/resume');
 finish('touchend',23);
 assert.ok(t.validCheckpoint(t.snapshotRun()));
});


// R6.48: Reproduce Safari's third finger: pointer 1 keeps moving while
// two independent changedTouches target AUTO and Attack. Duplicate touch
// starts/long holds/click bursts must never change the AUTO state twice.
test('R6.48 three-finger steering plus AUTO and Attack tolerates long holds and rapid taps',async()=>{
 let now=1_000_000;
 const {t,dom}=await harness(()=>.31,{now:()=>now});
 t.startRun();const r=t.runRef();
 const pointerEvents=new Map(),actionEvents=new Map(),captures=new Set();
 const zone={addEventListener:(k,v)=>pointerEvents.set(k,v),
  getBoundingClientRect:()=>({left:0,top:410,right:195,bottom:810}),
  classList:{add(){},remove(){}},setPointerCapture:id=>captures.add(id),
  hasPointerCapture:id=>captures.has(id),releasePointerCapture:id=>captures.delete(id)};
 const stick={style:{},offsetWidth:100},thumb={style:{},offsetWidth:36};
 const buttons=Object.fromEntries(['auto','attack'].map(type=>[type,{
  dataset:{explore:type},disabled:false,
  closest(sel){return sel==='button[data-explore]'?this:null}
 }]));
 const actions={dataset:{},addEventListener:(k,v)=>actionEvents.set(k,v),
  contains:b=>Object.values(buttons).includes(b)};
 dom.set('exp-stick-zone',zone);dom.set('exp-stick',stick);dom.set('exp-stick-thumb',thumb);
 dom.set('.exp-playing .exp-control-actions',actions);
 t.bindStick();t.bindMultiTouchActions();
 const point=(name,x,y,id=1)=>pointerEvents.get(name)({pointerType:'touch',pointerId:id,
  clientX:x,clientY:y,preventDefault(){}});
 let prevented=0,blocked=0;
 const start=(type,id)=>actionEvents.get('touchstart')({target:buttons[type],
  changedTouches:[{identifier:id}],cancelable:true,preventDefault(){prevented++}});
 const finish=(name,type,id)=>actionEvents.get(name)({target:buttons[type],
  changedTouches:[{identifier:id}]});
 const click=type=>actionEvents.get('click')({target:buttons[type],detail:1,
  preventDefault(){},stopPropagation(){blocked++}});
 point('pointerdown',70,710);point('pointermove',104,684);
 assert.ok(r.joy.x>.5&&r.joy.y<-.4);
 const direction={...r.joy};
 start('auto',12);assert.equal(r.autoAttack,true);
 r.attackAt=0;start('attack',13);
 assert.ok(r.attackAt>0,'third finger attacks while AUTO finger remains down');
 assert.deepEqual(r.joy,direction,'neither right-hand finger can move the left joystick');
 start('auto',14);start('attack',13);
 assert.equal(r.autoAttack,true,'another finger on held AUTO cannot toggle');
 now+=2200;
 finish('touchend','attack',13);
 finish('touchcancel','auto',12);
 click('auto');click('auto');click('attack');
 assert.equal(blocked,3,'all delayed Safari synthetic clicks are discarded');
 assert.equal(r.autoAttack,true);
 assert.deepEqual(r.joy,direction,'long holds do not release the moving finger');
 // An ignored third touch was never registered as a held AUTO action.
 finish('touchend','auto',14);
 now+=50;start('auto',15);assert.equal(r.autoAttack,false,'first rapid fresh tap works');
 finish('touchend','auto',15);
 now+=50;start('auto',16);assert.equal(r.autoAttack,true,'second rapid fresh tap works');
 finish('touchend','auto',16);click('auto');
 assert.equal(blocked,4);
 point('pointerup',104,684);
 assert.deepEqual(r.joy,{x:0,y:0});
 assert.equal(captures.size,0,'left thumb pointer capture is released');
 assert.ok(prevented>=6);
 assert.ok(t.validCheckpoint(t.snapshotRun()));
});

test('R6.48 covered action touches do not poison the next tap after closing the bag',async()=>{
 let now=1_000_000;
 const {t,dom,gameWindow}=await harness(()=>.31,{now:()=>now});
 t.startRun();const r=t.runRef(),events=new Map();
 const buttons=Object.fromEntries(['auto','bag','attack'].map(type=>[type,{
  disabled:false,dataset:{explore:type},
  closest(sel){return sel==='button[data-explore]'?this:null}
 }]));
 const actions={dataset:{},addEventListener:(k,v)=>events.set(k,v),
  contains:b=>Object.values(buttons).includes(b)};
 const bag={classList:{open:false,contains(v){return v==='exp-bag-open'&&this.open},
  toggle(){this.open=!this.open;return this.open},
  remove(){this.open=false}}};
 dom.set('.exp-playing .exp-control-actions',actions);dom.set('exp-backpack',bag);
 t.bindMultiTouchActions();
 let prevented=0,blocked=0;
 const touch=(type,id)=>events.get('touchstart')({target:buttons[type],
  changedTouches:[{identifier:id}],cancelable:true,preventDefault(){prevented++}});
 const end=(type,id)=>events.get('touchend')({target:buttons[type],
  changedTouches:[{identifier:id}]});
 const click=type=>events.get('click')({target:buttons[type],detail:1,
  preventDefault(){},stopPropagation(){blocked++}});
 touch('bag',31);assert.equal(bag.classList.open,true);
 end('bag',31);
 const autoBefore=r.autoAttack,attackBefore=r.attackAt;
 touch('auto',54);touch('attack',55);
 assert.equal(r.autoAttack,autoBefore,'AUTO hidden under inventory must stay unchanged');
 assert.equal(r.attackAt,attackBefore,'Attack hidden under inventory cannot fire');
 assert.ok(prevented>=3,'hidden third-finger gestures are cancelled');
 // WebKit never sent either touchend. Those IDs must not be reserved.
 gameWindow.explorationAction({dataset:{explore:'bag-close'}});
 assert.equal(bag.classList.open,false);
 touch('auto',54);assert.equal(r.autoAttack,!autoBefore,'same fresh ID works outside the bag');
 end('auto',54);click('auto');
 assert.equal(blocked,1,'fresh tap still suppresses its delayed synthetic click');
 r.attackAt=0;touch('attack',55);
 assert.ok(r.attackAt>0,'previously covered attack ID is now available');
 end('attack',55);
 assert.ok(t.validCheckpoint(t.snapshotRun()));
});

test('R6.48 blur visibilitychange pagehide freeze timer and permit a clean 3-finger restart',async()=>{
 let now=1_000_000;
 const {t,dom,state,document,documentEvents,windowEvents}=await harness(()=>.31,{now:()=>now});
 t.startRun();const r=t.runRef(),startId=r.id;
 const actionEvents=new Map(),pointerEvents=new Map(),captured=new Set();
 const buttons={auto:{dataset:{explore:'auto'},disabled:false,
  closest(sel){return sel==='button[data-explore]'?this:null}}};
 dom.set('.exp-playing .exp-control-actions',{dataset:{},
  addEventListener:(k,v)=>actionEvents.set(k,v),contains:b=>b===buttons.auto});
 dom.set('exp-stick-zone',{addEventListener:(k,v)=>pointerEvents.set(k,v),
  getBoundingClientRect:()=>({left:0,top:420,right:195,bottom:810}),
  classList:{add(){},remove(){}},setPointerCapture:id=>captured.add(id),
  hasPointerCapture:id=>captured.has(id),releasePointerCapture:id=>captured.delete(id)});
 dom.set('exp-stick',{style:{},offsetWidth:100});
 dom.set('exp-stick-thumb',{style:{},offsetWidth:36});
 t.bindStick();t.bindMultiTouchActions();
 const p=(name,id,x,y)=>pointerEvents.get(name)({pointerId:id,pointerType:'touch',
  clientX:x,clientY:y,preventDefault(){}});
 const touch=id=>actionEvents.get('touchstart')({target:buttons.auto,
  changedTouches:[{identifier:id}],cancelable:true,preventDefault(){}});
 p('pointerdown',1,80,700);p('pointermove',1,120,700);
 assert.ok(r.joy.x>.6);
 touch(40);assert.equal(r.autoAttack,true);
 const beforeTime=t.remaining();
 windowEvents.get('blur')();
 assert.equal(r.paused,true,'app blur freezes the current raid');
 assert.deepEqual(r.joy,{x:0,y:0});
 assert.deepEqual(r.steer,{x:0,y:0});
 assert.equal(captured.size,0);
 now+=120000; // app was in background for two minutes
 document.hidden=true;documentEvents.get('visibilitychange')();
 windowEvents.get('pagehide')();
 assert.equal(r.paused,true,'repeated iOS background events must not unpause');
 assert.equal(t.remaining(),beforeTime,'pause timer excludes all background time');
 assert.equal(r.id,startId);
 assert.ok(t.validCheckpoint(t.snapshotRun()));
 assert.equal(state.exploreRun?.id,startId,'pagehide retains the same raid checkpoint');
 document.hidden=false;documentEvents.get('visibilitychange')();
 t.togglePause();assert.equal(r.paused,false);
 assert.equal(t.remaining(),beforeTime,'resuming advances start to exclude background time');
 touch(40);
 assert.equal(r.autoAttack,false,'finger identifier can be reused after background resume');
 actionEvents.get('touchend')({target:buttons.auto,changedTouches:[{identifier:40}]});
 p('pointerdown',2,80,700);p('pointermove',2,120,700);
 assert.ok(r.joy.x>.6,'fresh left thumb steers after foreground resume');
 p('pointerup',2,120,700);
 assert.deepEqual(r.joy,{x:0,y:0});
 assert.ok(t.validCheckpoint(t.snapshotRun()));
});


// R6.49: Compare an early extraction with a near-deadline one using the SAME
// actual 1F Tiled cache, sealed rewards, real movement collisions and live AI.
// Only the decision-only elapsed clock is advanced artificially in the late
// branch; movement and enemy simulation on both legs remain unmodified.
// A scripted no-evasion bot is not evidence of a human win rate.
test('R6.49 on-foot early versus two-second 1F return tests the real 300s deadline',async tctx=>{
 const outcomes=[];
 for(const deadline of ['early','two-seconds']){
  let now=1_000_000;
  const {t,layout,state,received,gameWindow}=await harness(()=>.23,{now:()=>now});
  const advance=ms=>{now+=ms};
  t.startRun();const r=t.runRef(),raidId=r.id;
  assert.match(t.v5ObjectiveText(),/まず物資を調べよう／鍵と地下は任意/,
   'first live objective explains the optional key rather than requiring it');
  assert.equal(r.duration,300,'1F must start with exactly five active minutes');
  const cache=layout.authoredContainers.find(c=>c.id==='tiled-loot-8');
  assert.ok(cache&&layout.fixedExit);
  const outboundPath=r617Path(layout,layout.start,cache);
  const outbound=r619MeasureReturn(t,layout,outboundPath,advance);
  assert.equal(outbound.completed,true,'real guards and Tiled collision must permit first cache');
  t.openContainer();assert.equal(r.paused,true);
  assert.match(t.pausePanel(),/data-explore="loot-take"/,
   'first-time player can see the real pickup action after opening a chest');
  assert.match(t.pausePanel(),/data-explore="loot-close"/);
  const opened=r.containers.find(c=>c.id===r.lootOpenId);
  assert.equal(opened?.id,cache.id);
  const sealed=opened.contents.map(v=>({id:v.id,q:v.q}));
  assert.ok(sealed.length>0);
  t.takeAllContainerItems({dataset:{container:opened.id,revision:String(r.lootOpenRevision||0)}});
  assert.deepEqual(r.loot.map(v=>({id:v.id,q:v.q})),sealed,'actual 1F rewards must be sealed');
  const keep=r.loot.reduce((a,b)=>t.lootBaseValue(a)>=t.lootBaseValue(b)?a:b);
  const i=r.loot.findIndex(v=>v.tid===keep.tid);
  gameWindow.explorationAction({dataset:{explore:'protect',i:String(i),tid:String(keep.tid)}});
  assert.ok(r.safeIds.includes(keep.tid));
  const protectedRow={id:keep.id,q:keep.q};
  const pauseRemaining=t.remaining();
  now+=30_000;t.tick(.04);
  assert.equal(t.remaining(),pauseRemaining,'deciding which loot to protect is a real pause');
  t.closeContainer();
  assert.equal(r.paused,false);
  assert.ok(t.validCheckpoint(t.snapshotRun()));
  const initial=t.v5ExtractionDecision();
  assert.equal(initial.floor,'1F');
  assert.equal(initial.routeBasis,'1F直線距離のみ');
  assert.equal(initial.planningWindow,Math.ceil(initial.lowerBound*3+30));
  assert.ok(initial.planningWindow>0);
  if(deadline==='two-seconds'){
   now+=Math.max(0,Math.round((t.remaining()-2)*1000));
   assert.ok(t.remaining()>1.9&&t.remaining()<2.1);
  }
  const choice=t.v5ExtractionDecision();
  if(deadline==='two-seconds'){
   assert.equal(choice.phase,'return','the displayed decision must warn when only two seconds remain');
   assert.ok(choice.lowerBound>choice.timeLeft,'real cache must be too far to escape in two seconds');
  }else{
   assert.ok(choice.timeLeft>choice.planningWindow,'early sortie should have spare time');
  }
  const returnPath=r617Path(layout,cache,t.exitPoint());
  assert.ok(returnPath.length>=3);
  const inbound=r619MeasureReturn(t,layout,returnPath,advance);
  const row={deadline,initial,choice,
   traveledTiles:outboundPath.length-1+returnPath.length-1,
   outbound,inbound,alerts:+(outbound.alertSeconds+inbound.alertSeconds).toFixed(2),
   actualLoot:sealed.length,finalStatus:null,
   remainingAfterReturn:+t.remaining().toFixed(2)};
  assert.equal(r.id,raidId);
  if(deadline==='early'){
   assert.equal(inbound.completed,true,'early on-foot return should reach the real 1F exit');
   assert.ok(t.remaining()>0);
   // The label on the real right-hand context button is "脱出する";
   // complete the same action rather than bypassing the UI dispatcher.
   gameWindow.explorationAction({dataset:{explore:'context',context:'exit'}});

   assert.equal(state.exploreLastResult?.status,'escaped');
   assert.equal(received.length,sealed.length,'only authentic sealed cargo is banked');
   t.bank();assert.equal(received.length,sealed.length,'bank remains idempotent');
  }else{
   assert.equal(inbound.completed,false,'two seconds cannot cover the real return route');
   assert.equal(state.exploreLastResult?.status,'lost');
   assert.equal(r.reason,'時間切れで戦利品を失いました');
   assert.deepEqual(received.map(v=>({id:v.id,q:v.q})),[protectedRow],
    'only the protected authentic treasure is returned on timeout');
   assert.equal(state.exploreLastResult.receipt.lostLootCount,sealed.length-1);
   t.bank();assert.equal(received.length,1,'late bank cannot grant a second payout');
  }
  row.finalStatus=state.exploreLastResult.status;
  outcomes.push(row);
 }
 assert.deepEqual(outcomes.map(r=>r.finalStatus),['escaped','lost']);
 assert.ok(outcomes.every(r=>r.traveledTiles>0&&r.outbound.seconds>0));
 tctx.diagnostic('R6.49 fixed-seed AI-on 1F early/late return (only late clock is advanced): '+
  JSON.stringify(outcomes));
});

// Timer and failure settlements must work after a REAL sealed Tiled pickup.
// To see the full 300-second clock instead of an early death from waiting
// beside an alerted guard, only this clock-isolation section removes guards;
// the R6.49 return comparison above keeps live AI enabled.
test('R6.49 full 300 active seconds end once, preserve pouch and never reward forfeited cache loot',async tctx=>{
 let now=1_000_000;
 const {t,layout,state,received,gameWindow}=await harness(()=>.73,{now:()=>now});
 const advance=ms=>{now+=ms};
 t.startRun();const r=t.runRef(),raidId=r.id;
 const cache=layout.authoredContainers.find(c=>c.id==='tiled-loot-8');
 const route=r617Path(layout,layout.start,cache);
 const leg=r619MeasureReturn(t,layout,route,advance);
 assert.equal(leg.completed,true);
 t.openContainer();assert.equal(r.paused,true);
 const opened=r.containers.find(c=>c.id===r.lootOpenId);
 assert.equal(opened?.id,cache.id);
 const sealed=opened.contents.map(v=>({id:v.id,q:v.q}));
 assert.ok(sealed.length>0);
 t.takeAllContainerItems({dataset:{container:opened.id,revision:String(r.lootOpenRevision||0)}});
 const retained=r.loot.reduce((a,b)=>t.lootBaseValue(a)>=t.lootBaseValue(b)?a:b);
 const i=r.loot.findIndex(v=>v.tid===retained.tid);
 gameWindow.explorationAction({dataset:{explore:'protect',i:String(i),tid:String(retained.tid)}});
 assert.equal(r.safeIds.length,1);
 const duringPause=t.remaining(),snapshot=t.snapshotRun();
 assert.equal(t.validCheckpoint(snapshot),true);
 now+=120_000;t.tick(.04);
 assert.equal(t.remaining(),duringPause,'2 minutes in the paused menu are not consumed');
 t.closeContainer();
 assert.equal(r.id,raidId);
 // Clock-isolation fixture only; the first real cache walk above used AI.
 // V5 has no randomized ambush spawns, so clearing outstanding posts allows
 // a stationary, unarmed subject to reach the five-minute clock boundary.
 r.enemies=[];r.pendingGuardPosts=[];
 const sampled=[];
 let steps=0,finalDecision=null;
 while(r.status==='playing'&&steps<8000){
  now+=40;t.tick(.04);steps++;
  if(steps%750===0&&r.status==='playing'){
   const dec=t.v5ExtractionDecision();
   sampled.push({elapsed:+((now-r.start)/1000).toFixed(2),phase:dec.phase,
    secondsLeft:dec.timeLeft,unprotected:dec.stakes.exposedCount});
  }
  if(r.status==='playing'&&t.remaining()<=2.04)finalDecision=t.v5ExtractionDecision();
 }
 assert.equal(r.status,'lost','an uninterrupted 1F five-minute clock must settle to lost');
 assert.equal(r.reason,'時間切れで戦利品を失いました');
 assert.ok(steps>4000,'the clock fixture actually advanced thousands of 40ms frames');
 assert.ok(finalDecision&&finalDecision.phase==='return',
  'the risk notice warns to return as the actual time expires');
 assert.equal(state.exploreLastResult?.status,'lost');
 assert.deepEqual(received.map(v=>({id:v.id,q:v.q})),[{id:retained.id,q:retained.q}]);
 assert.equal(state.exploreLastResult.receipt.savedCount,1);
 assert.equal(state.exploreLastResult.receipt.lostLootCount,sealed.length-1);
 assert.equal(state.exploreLastResult.receipt.savedBase,t.lootBaseValue(retained));
 assert.equal(state.exploreRun,null,'claim marker is cleared once after settlement');
 t.lose('late second timeout');
 t.bank();
 assert.equal(received.length,1,'repeated failed settlement cannot duplicate protected rewards');
 assert.ok(sampled.length>=5,'decision phases were sampled across several active minutes');
 tctx.diagnostic('R6.49 actual 300s 1F clock with isolated guards AFTER authentic pickup: '+
  JSON.stringify({pickupSeconds:leg.seconds,frames:steps,pausedWallSeconds:120,
   totalActiveSeconds:+((now-r.start)/1000).toFixed(2),sampled,finalDecision,
   sealedCount:sealed.length,paid:received.length,reason:r.reason}));
});

test('R6.49 entering B1 with one second left extends one raid once; expired entry never buys time',async tctx=>{
 let now=1_000_000;
 const {t,layout,state}=await harness(()=>.23,{now:()=>now});
 const advance=ms=>{now+=ms};
 t.startRun();const r=t.runRef(),raidId=r.id;
 const key=layout.basementKey,door=layout.basementEntrance;
 const toKey=r619MeasureReturn(t,layout,r617Path(layout,layout.start,key),advance);
 assert.equal(toKey.completed,true);
 assert.equal(t.nearBasementKey(),true);assert.equal(t.useBasementInteraction(),true);
 const toDoor=r619MeasureReturn(t,layout,r617Path(layout,key,door),advance);
 assert.equal(toDoor.completed,true);
 assert.equal(t.nearBasementDoor(),true);
 assert.equal(r.duration,300);
 now+=Math.round((t.remaining()-1)*1000);
 assert.ok(t.remaining()>.9&&t.remaining()<1.1);
 const before=t.remaining(),savedLoot=JSON.stringify(r.loot);
 assert.equal(t.useBasementInteraction(),true);
 assert.equal(r.undergroundEntered,true);
 assert.equal(r.duration,420,'the single B1 bonus is 120 seconds, not a new 5-minute raid');
 assert.ok(Math.abs(t.remaining()-before-120)<.02);
 assert.equal(r.id,raidId);
 assert.equal(JSON.stringify(r.loot),savedLoot);
 assert.equal(t.enterBasement(),false,'a second tap cannot stack more time');
 assert.ok(t.validCheckpoint(t.snapshotRun()));
 const firstResult={keySeconds:toKey.seconds,doorSeconds:toDoor.seconds,
  lastSurfaceSeconds:before,firstB1Seconds:t.remaining(),idPreserved:r.id===raidId};
 // Boundary isolation: position at the authored stair with a previously
 // acquired key. Do not claim this second scenario walked through the guards.
 let lateNow=2_000_000;
 const other=await harness(()=>.23,{now:()=>lateNow});
 other.t.startRun();const late=other.t.runRef();
 late.basementKeyTaken=true;late.player.x=other.layout.basementEntrance.x;
 late.player.y=other.layout.basementEntrance.y;
 assert.equal(other.t.nearBasementDoor(),true);
 lateNow+=300_000;
 assert.equal(other.t.remaining(),0);
 assert.equal(other.t.enterBasement(),false,'an expired run cannot obtain B1 bonus before ticking');
 assert.equal(late.undergroundEntered,false);assert.equal(late.duration,300);
 other.t.tick(.04);
 assert.equal(other.state.exploreLastResult?.status,'lost');
 assert.equal(late.reason,'時間切れで戦利品を失いました');
 tctx.diagnostic('R6.49 last-second underground entry vs expired entry: '+JSON.stringify(firstResult));
});


// R6.50: The guard-pressure label is based on actual live Tiled AI
// encounters, not predicted hidden routes or a fabricated enemy fixture.
// This fixed-seed scripted bot does not represent human success rates.
test('R6.50 real 1F patrol alert changes extra-room advice while live walking home',async tctx=>{
 let now=1_000_000;
 const {t,layout,state,received}=await harness(()=>.23,{now:()=>now});
 const advance=ms=>{now+=ms};
 t.startRun();const r=t.runRef(),cache=layout.authoredContainers.find(c=>c.id==='tiled-loot-8');
 assert.ok(cache);
 const outbound=r619MeasureReturn(t,layout,r617Path(layout,layout.start,cache),advance);
 assert.equal(outbound.completed,true,'real cache reached through Tiled collision');
 t.openContainer();assert.equal(r.paused,true);
 const box=r.containers.find(c=>c.id===r.lootOpenId);
 assert.equal(box?.id,cache.id);
 const sealed=box.contents.map(v=>({id:v.id,q:v.q}));
 t.takeAllContainerItems({dataset:{container:box.id,revision:String(r.lootOpenRevision||0)}});
 t.closeContainer();assert.equal(r.paused,false);
 const quiet=t.v5ExtractionDecision();
 assert.equal(quiet.observed.engaged,false,'real early path begins outside close alert');
 assert.equal(quiet.slowed,false);
 assert.equal(quiet.timePhase,'explore');
 assert.equal(quiet.phase,'explore');
 let alertSample=null;
 const inbound=r619MeasureReturn(t,layout,r617Path(layout,cache,layout.fixedExit),advance,()=>{
  if(alertSample)return;
  const decision=t.v5ExtractionDecision();
  if(!decision.observed.engaged)return;
  alertSample={decision,html:t.v5ExtractionDecisionHTML(),
   nearbyModes:r.enemies.filter(e=>Math.hypot(e.x-r.player.x,e.y-r.player.y)<=360)
    .map(e=>e.mode)};
 });
 assert.equal(inbound.completed,true,'same real AI-on return can be walked');
 assert.ok(inbound.alertSeconds>0,'authored security noticed the scripted walker');
 assert.ok(alertSample,'a live alert/chase within 360px must be observable');
 assert.equal(alertSample.decision.timePhase,'explore','the time-only plan still has room');
 assert.equal(alertSample.decision.phase,'consider','live guard pressure discourages a detour');
 assert.equal(alertSample.decision.observed.engaged,true);
 assert.match(alertSample.html,/data-phase="consider"/);
 assert.match(alertSample.html,/data-alert="engaged"/);
 assert.match(alertSample.html,/近くで警備が警戒・追跡中/);
 assert.doesNotMatch(alertSample.html,/生還確率|安全を保証します/);
 assert.ok(t.remaining()>0);
 t.bank();assert.equal(state.exploreLastResult?.status,'escaped');
 assert.equal(received.length,sealed.length);
 t.bank();assert.equal(received.length,sealed.length,'observed danger must not duplicate any reward');
 tctx.diagnostic('R6.50 live 1F guard observation: '+JSON.stringify({
  inboundSeconds:inbound.seconds,alertSeconds:inbound.alertSeconds,
  nearSeconds:inbound.nearSeconds,hits:inbound.hits,
  phaseWithoutAlert:quiet.phase,alertPhase:alertSample.decision.phase,
  modes:alertSample.nearbyModes
 }));
});

test('R6.50 authentic 1F plus B1 heavy loot raises caution; dropping cargo restores time margin',async tctx=>{
 let now=1_000_000;
 const {t,layout,basementLayout,gameWindow,state}=await harness(()=>.73,{now:()=>now});
 const advance=ms=>{now+=ms};
 t.startRun();const r=t.runRef(),raidId=r.id;
 let cursor=layout.start;
 const walk=(world,target)=>{
  const result=r619MeasureReturn(t,world,r617Path(world,cursor,target),advance);
  assert.equal(result.completed,true,'real Tiled route must be traversable with guards enabled');
  cursor=target;
  return result;
 };
 const collect=cache=>{
  t.openContainer();
  assert.equal(r.paused,true,'authored cache can be opened during live raid');
  const opened=r.containers.find(c=>c.id===r.lootOpenId);
  assert.equal(opened?.id,cache.id);
  const sealed=opened.contents.map(v=>({id:v.id,q:v.q}));
  assert.ok(sealed.length>0);
  const start=r.loot.length;
  t.takeAllContainerItems({dataset:{container:opened.id,revision:String(r.lootOpenRevision||0)}});
  assert.deepEqual(r.loot.slice(start).map(v=>({id:v.id,q:v.q})),sealed);
  t.closeContainer();assert.equal(r.paused,false);
 };
 for(const id of ['tiled-loot-8','tiled-loot-3']){
  const source=layout.authoredContainers.find(c=>c.id===id);
  assert.ok(source);walk(layout,source);collect(source);
 }
 walk(layout,layout.basementKey);
 assert.equal(t.useBasementInteraction(),true,'actual ground-floor key');
 walk(layout,layout.basementEntrance);
 assert.equal(t.useBasementInteraction(),true,'real one-way B1 entry');
 assert.equal(r.undergroundEntered,true);
 assert.equal(r.id,raidId);
 cursor=basementLayout.start;
 const ultra=basementLayout.authoredContainers.find(c=>c.id==='tiled-loot-10');
 assert.ok(ultra&&ultra.tier==='ultra');
 walk(basementLayout,ultra);collect(ultra);
 const heavy=t.v5ExtractionDecision(),timeBefore=t.remaining();
 assert.ok(heavy.cargo.over>0&&heavy.cargo.pct<70,'authentic 1F+B1 cargo must be badly overweight');
 assert.equal(heavy.slowed,true);
 assert.equal(heavy.lowerBound,t.v5BasementCurrentRoute().secondsAtCurrentLoad);
 assert.ok(['explore','consider','return'].includes(heavy.timePhase));
 if(heavy.timePhase==='explore')assert.equal(heavy.phase,'consider');
 assert.match(t.v5ExtractionDecisionHTML(),/荷物で速度/);
 const sealedCaches=JSON.stringify(r.containers.map(c=>({id:c.id,contents:c.contents})));
 const beforeSnapshot=t.snapshotRun(),beforeHtml=t.v5ExtractionDecisionHTML();
 const afterSnapshot=t.snapshotRun();delete beforeSnapshot.savedAt;delete afterSnapshot.savedAt;
 assert.deepEqual(afterSnapshot,beforeSnapshot,'live advice is read-only and cannot mutate raid state');
 assert.ok(beforeHtml.includes('参考の帰還枠はゲームの安全判定ではありません'));
 t.togglePause();
 assert.equal(r.paused,true);
 const protectedItem=r.loot.reduce((a,b)=>t.weightTenths(a.id)<=t.weightTenths(b.id)?a:b);
 gameWindow.explorationAction({dataset:{explore:'protect',
  i:String(r.loot.findIndex(v=>v.tid===protectedItem.tid)),tid:String(protectedItem.tid)}});
 assert.ok(r.safeIds.includes(protectedItem.tid));
 let drops=0;
 while(t.v5CargoRisk().pct<85){
  const item=r.loot.filter(v=>!r.safeIds.includes(v.tid))
   .sort((a,b)=>t.weightTenths(b.id)-t.weightTenths(a.id))[0];
  assert.ok(item,'enough real unprotected cargo to regain speed');
  const i=r.loot.findIndex(v=>v.tid===item.tid);
  const button={dataset:{explore:'drop',i:String(i),tid:String(item.tid)},
   textContent:'捨てる',setAttribute(){}};
  gameWindow.explorationAction(button);
  assert.ok(r.loot.some(v=>v.tid===item.tid),'first tap is a confirmation only');
  gameWindow.explorationAction(button);
  assert.ok(!r.loot.some(v=>v.tid===item.tid));
  drops++;
  assert.ok(drops<8);
 }
 const light=t.v5ExtractionDecision();
 assert.equal(light.slowed,false);
 assert.ok(light.cargo.pct>=85);
 assert.ok(light.lowerBound<heavy.lowerBound,'walking-only return lower bound must shrink');
 assert.ok(light.planningWindow<heavy.planningWindow,'decision buffer improves with real discard');
 assert.equal(light.timeLeft,heavy.timeLeft,'planning and paused dropping may not drain clock');
 assert.deepEqual(light.observed,heavy.observed,'paused inventory changes cannot move guards');
 assert.equal(JSON.stringify(r.containers.map(c=>({id:c.id,contents:c.contents}))),sealedCaches);
 assert.ok(r.safeIds.includes(protectedItem.tid));
 assert.equal(r.stats.weightLimit,12,'normal capacity may not be changed for the benchmark');
 const order={explore:0,consider:1,return:2};
 assert.ok(order[light.phase]<=order[heavy.phase],
  'less cargo may not make the same observed return scenario more urgent');
 assert.ok(t.validCheckpoint(t.snapshotRun()));
 t.togglePause();assert.equal(r.paused,false);
 assert.equal(r.id,raidId);
 assert.ok(Math.abs(t.remaining()-timeBefore)<.01);
 tctx.diagnostic('R6.50 real sealed cargo advice before/after voluntary jettison: '+
  JSON.stringify({heavy:{speed:heavy.cargo.pct,phase:heavy.phase,clock:heavy.timeLeft,
   theoreticalSeconds:heavy.lowerBound,window:heavy.planningWindow},
   light:{speed:light.cargo.pct,phase:light.phase,clock:light.timeLeft,
    theoreticalSeconds:light.lowerBound,window:light.planningWindow},
   retained:r.loot.length,dropped:drops,liveThreat:light.observed}));
});

test('R6.50 nearby search gives caution, unreachable exits keep priority, legacy V4 stays unchanged',async()=>{
 const {t,layout}=await harness(()=>.23);
 t.startRun();const r=t.runRef();
 r.player.x=layout.start.x;r.player.y=layout.start.y;
 const clear=t.v5ExtractionDecision();
 assert.equal(clear.timePhase,clear.phase);
 assert.equal(clear.observed.engaged,false);
 assert.equal(clear.slowed,false);
 assert.equal(Object.hasOwn(t.snapshotRun(),'observed'),false);
 // Isolated mode/display fixture only: 1F's live alert was tested separately.
 // A nearby searching enemy is NOT an active pursuer.
 const genuine=r.enemies[0];
 const virtual={...(genuine||{}),x:r.player.x+60,y:r.player.y,mode:'search'};
 r.enemies.push(virtual);
 let d=t.v5ExtractionDecision();
 assert.equal(d.observed.searching,true);
 assert.equal(d.observed.engaged,false);
 assert.equal(d.timePhase,'explore','ample time without nearby pressure');
 assert.equal(d.phase,'consider','R6.61 search warning and headline agree');
 assert.match(t.v5ExtractionDecisionHTML(),/近くに捜索中の警備/);
 virtual.mode='chase';
 d=t.v5ExtractionDecision();
 assert.equal(d.observed.engaged,true);
 assert.equal(d.phase,'consider');
 virtual.x+=600;
 d=t.v5ExtractionDecision();
 assert.equal(d.observed.engaged,false,'distant guard is not claimed as immediate pressure');
 assert.equal(d.phase,d.timePhase);
 r.vaultSealed=true;r.vaultHatchUsed=false;
 d=t.v5ExtractionDecision();
 assert.equal(d.phase,'hatch','sealed vault escape takes priority over patrol hints');
 assert.equal(d.lowerBound,null);
 r.mapVersion=4;
 assert.equal(t.v5ExtractionDecision(),null);
 assert.equal(t.v5ExtractionDecisionHTML(),'');
 assert.doesNotMatch(t.contents(),/exp-raid-decision-live/);
});


// R6.51: Compare CENTRAL/NORTHERN return corridors with the same actual
// sealed 1F+B1 loot seed, active patrols and genuine weight. The two light
// branches voluntarily discard the heaviest unprotected treasure. The bot
// follows tile-center waypoints and does not play like a human: these are
// observed fixed-seed outcomes, never a prediction of safe extraction.
test('R6.51 real B1 cargo matrix compares central/northern live-guard return after U08',async tctx=>{
 const report=[];
 const seed=.73;
 for(const cargoMode of ['heavy','after-discard']){
  for(const routeId of ['central','northern']){
   let now=1_000_000;
   const {t,layout,basementLayout,gameWindow,state,received}=await harness(()=>seed,{now:()=>now});
   const advance=ms=>{now+=ms};
   t.startRun();const run=t.runRef(),raidId=run.id;
   let cursor=layout.start;
   const walk=(world,target,label)=>{
    const path=r617Path(world,cursor,target);
    const result=r619MeasureReturn(t,world,path,advance);
    assert.equal(result.completed,true,'live Tiled '+label+' reaches its waypoint');
    cursor=target;
    return result;
   };
   const collect=source=>{
    t.openContainer();
    assert.equal(run.paused,true,'real cache has an interactive loot panel');
    const cache=run.containers.find(c=>c.id===run.lootOpenId);
    assert.equal(cache?.id,source.id);
    const sealed=cache.contents.map(v=>({id:v.id,q:v.q}));
    assert.ok(sealed.length>0,'cache really rolled sealed loot');
    const start=run.loot.length;
    t.takeAllContainerItems({dataset:{container:cache.id,revision:String(run.lootOpenRevision||0)}});
    assert.deepEqual(run.loot.slice(start).map(v=>({id:v.id,q:v.q})),sealed);
    t.closeContainer();
    return sealed.length;
   };
   for(const id of ['tiled-loot-8','tiled-loot-3']){
    const source=layout.authoredContainers.find(c=>c.id===id);
    assert.ok(source);walk(layout,source,'1F '+id);collect(source);
   }
   walk(layout,layout.basementKey,'key');
   assert.equal(t.useBasementInteraction(),true);
   walk(layout,layout.basementEntrance,'stairs');
   assert.equal(t.useBasementInteraction(),true,'same sortie enters B1 and gains 120 seconds');
   assert.equal(run.undergroundEntered,true);
   assert.equal(run.duration,420);
   cursor=basementLayout.start;
   const ultra=basementLayout.authoredContainers.find(c=>c.id==='tiled-loot-10');
   assert.ok(ultra&&ultra.tier==='ultra');
   walk(basementLayout,ultra,'B1 U08');
   collect(ultra);
   const sourceCount=run.loot.length,original=t.v5CargoRisk();
   assert.ok(original.over>0&&original.pct<50,'real cargo must severely burden the runner');
   assert.equal(run.stats.weightLimit,12,'normal 12kg limit must be used');
   t.togglePause();assert.equal(run.paused,true);
   const saved=run.loot.reduce((a,b)=>t.weightTenths(a.id)<=t.weightTenths(b.id)?a:b);
   gameWindow.explorationAction({dataset:{explore:'protect',
    i:String(run.loot.findIndex(v=>v.tid===saved.tid)),tid:String(saved.tid)}});
   assert.ok(run.safeIds.includes(saved.tid));
   const containersBefore=JSON.stringify(run.containers.map(c=>({id:c.id,contents:c.contents})));
   const clockBefore=t.remaining();
   let dropped=0;
   if(cargoMode==='after-discard'){
    while(t.v5CargoRisk().pct<85){
     const candidate=run.loot.filter(v=>!run.safeIds.includes(v.tid))
      .sort((a,b)=>t.weightTenths(b.id)-t.weightTenths(a.id))[0];
     assert.ok(candidate,'must use authentic unprotected items only');
     const i=run.loot.findIndex(v=>v.tid===candidate.tid);
     const button={dataset:{explore:'drop',i:String(i),tid:String(candidate.tid)},
      textContent:'捨てる',setAttribute(){}};
     gameWindow.explorationAction(button);
     assert.ok(run.loot.some(v=>v.tid===candidate.tid),'first tap only confirms');
     gameWindow.explorationAction(button);
     assert.ok(!run.loot.some(v=>v.tid===candidate.tid),'second tap drops exactly one real item');
     dropped++;assert.ok(dropped<=sourceCount);
    }
   }
   const cargo=t.v5CargoRisk(),retained=run.loot.map(v=>({id:v.id,q:v.q}));
   assert.equal(JSON.stringify(run.containers.map(c=>({id:c.id,contents:c.contents}))),containersBefore);
   assert.ok(Math.abs(t.remaining()-clockBefore)<.01,'route planning and inventory must not consume paused time');
   assert.equal(t.validCheckpoint(t.snapshotRun()),true);
   const choices=t.v5BasementReturnChoices();
   assert.ok(choices&&choices.routes.length===2);
   t.setB1RouteView('compare');
   const before=t.snapshotRun();delete before.savedAt;
   const html=t.mapPanel();
   const after=t.snapshotRun();delete after.savedAt;
   assert.deepEqual(after,before,'viewing route tradeoffs cannot alter saved raid data');
   assert.match(html,/class="exp-b1-return-tradeoff"/);
   assert.match(html,/移動距離：/);
   assert.match(html,/初期巡回との近接：/);
   assert.match(html,/距離と近接は別指標/);
   assert.match(html,/現在の敵位置・発見確率・生還率を表しません/);
   assert.doesNotMatch(html,/一番安全|必ず生還|推奨ルート/);
   const choice=choices.routes.find(x=>x.id===routeId);
   assert.ok(choice&&choice.patrolExposure&&choice.steps>0);
   t.togglePause();assert.equal(run.paused,false);
   const activeBefore=run.enemies.length,pendingBefore=run.pendingGuardPosts.length;
   const activeClock=t.remaining();
   const result=r619MeasureReturn(t,basementLayout,choice.points,advance);
   assert.ok(result.seconds>0&&result.reached>0,'scripted player really moved in live level');
   const mode=run.status;
   if(result.completed){
    assert.equal(mode,'playing');
    assert.ok(t.remaining()>0,'arrived in time');
    t.bank();
    assert.equal(state.exploreLastResult?.status,'escaped');
    assert.deepEqual(received.map(v=>({id:v.id,q:v.q})),retained);
   }else{
    assert.equal(mode,'lost','failed route must have died or reached real timeout');
    assert.equal(state.exploreLastResult?.status,'lost');
    assert.deepEqual(received.map(v=>({id:v.id,q:v.q})),[{id:saved.id,q:saved.q}],
     'failure can return only the one protected real reward');
   }
   const receivedCount=received.length;
   t.bank();assert.equal(received.length,receivedCount,'no duplicate settlement');
   assert.equal(run.id,raidId);
   report.push({route:routeId,cargoMode,from:{weight:original.weight,pct:original.pct},
    cargo:{weight:cargo.weight,pct:cargo.pct,retained:retained.length,dropped},
    approachGuards:activeBefore,pendingGuards:pendingBefore,
    routeSteps:choice.steps,plannedSeconds:choice.secondsAtCurrentLoad,
    patrolNearby:choice.patrolExposure.nearPoints,
    patrolCells:choice.patrolExposure.totalPoints,
    activeClock:+activeClock.toFixed(2),...result,
    settlement:state.exploreLastResult.status});
  }
 }
 assert.equal(report.length,4);
 assert.deepEqual(report.map(x=>x.route),['central','northern','central','northern']);
 for(const routeId of ['central','northern']){
  const heavy=report.find(x=>x.route===routeId&&x.cargoMode==='heavy');
  const light=report.find(x=>x.route===routeId&&x.cargoMode==='after-discard');
  assert.ok(light.cargo.pct>heavy.cargo.pct);
  assert.ok(light.cargo.dropped>0);
  assert.ok(light.plannedSeconds<heavy.plannedSeconds,
   'same Tiled route has a smaller movement-only lower bound after real discard');
  assert.equal(light.routeSteps,heavy.routeSteps);
  assert.equal(light.patrolNearby,heavy.patrolNearby,
   'discarding cannot rewrite authored guard paths');
  if(light.completed&&heavy.completed)assert.ok(light.seconds<heavy.seconds,
   'lighter real cargo must improve same-route movement time');
 }
 tctx.diagnostic('R6.51 real sealed 1F+B1 route x weight live-AI comparison: '+JSON.stringify(report));
});

test('R6.51 authored route tradeoff compares only steps and patrol share, not live guard snapshots',async()=>{
 const now=1_000_000;
 const {t,layout}=await harness(()=>.37,{now:()=>now});
 t.startRun();const r=t.runRef();
 r.basementKeyTaken=true;r.player.x=layout.basementEntrance.x;r.player.y=layout.basementEntrance.y;
 assert.equal(t.enterBasement(),true);
 const snapshot=()=>{const s=t.snapshotRun();delete s.savedAt;return JSON.stringify(s)};
 const before=snapshot(),guards=JSON.stringify(r.enemies),pending=JSON.stringify(r.pendingGuardPosts);
 const choices=t.v5BasementReturnChoices();
 assert.equal(choices?.routes.length,2);
 t.setB1RouteView('compare');
 const html=t.mapPanel();
 assert.match(html,/class="exp-b1-return-tradeoff"/);
 const [a,b]=choices.routes;
 const shorter=a.steps===b.steps?'移動距離は同じ':
  (a.steps<b.steps?a.label:b.label)+'の方が'+Math.abs(a.steps-b.steps)+'タイル短い';
 assert.ok(html.includes(shorter),'distance claim must use actual Tiled route steps');
 const ratio=r=>r.patrolExposure.nearPoints/r.patrolExposure.totalPoints;
 const near=Math.abs(ratio(a)-ratio(b))<.005?'巡回軌道120px以内の地点割合はほぼ同じ':
  (ratio(a)<ratio(b)?a.label:b.label)+'の方が固定巡回軌道120px以内の地点割合が少ない';
 assert.ok(html.includes(near),'patrol claim must compare normalized authored proximity');
 assert.equal(snapshot(),before,'route panel must not change raid/checkpoint contents');
 assert.equal(JSON.stringify(r.enemies),guards,'must not reveal or move active enemy locations');
 assert.equal(JSON.stringify(r.pendingGuardPosts),pending,'must not activate sleeping guards');
 t.setB1RouteView('current');assert.doesNotMatch(t.mapPanel(),/exp-b1-return-tradeoff/);
 r.mapVersion=4;
 assert.doesNotMatch(t.mapPanel(),/exp-b1-return-tradeoff/,'legacy panel stays as before');
});


// R6.52: Run the same genuine 1F -> B1 U08 -> escape mission at three
// departure times. Unlike R6.19, weight and rewards come from real sealed
// caches, the normal 12kg limit, and deliberate two-tap discards. Waiting
// is active in-game time: it can attract guards or kill the player BEFORE
// the chosen corridor is even entered. The fixed bot never dodges/attacks;
// these observations are not survival probabilities or route advice.
test('R6.52 real 1F+B1 cargo compares 0/1/12s active B1 departure with live patrols',async tctx=>{
 const matrix=[];
 for(const waitSeconds of [0,1,12]){
  for(const routeId of ['central','northern']){
   let now=1_000_000;
   const {t,layout,basementLayout,gameWindow,state,received}=await harness(()=>.73,{now:()=>now});
   const advance=ms=>{now+=ms};
   t.startRun();const r=t.runRef(),raidId=r.id;
   let cursor=layout.start;
   const walk=(world,target,label)=>{
    const path=r617Path(world,cursor,target);
    const result=r619MeasureReturn(t,world,path,advance);
    assert.equal(result.completed,true,'real AI and collision: '+label);
    cursor=target;
   };
   const collect=source=>{
    t.openContainer();
    assert.equal(r.paused,true,'pickup must open the real container');
    const c=r.containers.find(x=>x.id===r.lootOpenId);
    assert.equal(c?.id,source.id);
    const sealed=c.contents.map(x=>({id:x.id,q:x.q}));
    assert.ok(sealed.length>0,'actual sealed items required');
    const count=r.loot.length;
    t.takeAllContainerItems({dataset:{container:c.id,revision:String(r.lootOpenRevision||0)}});
    assert.deepEqual(r.loot.slice(count).map(x=>({id:x.id,q:x.q})),sealed);
    t.closeContainer();
   };
   for(const id of ['tiled-loot-8','tiled-loot-3']){
    const source=layout.authoredContainers.find(x=>x.id===id);
    assert.ok(source);walk(layout,source,'1F '+id);collect(source);
   }
   walk(layout,layout.basementKey,'1F basement key');
   assert.equal(t.useBasementInteraction(),true);
   walk(layout,layout.basementEntrance,'1F stairs');
   assert.equal(t.useBasementInteraction(),true);
   assert.equal(r.undergroundEntered,true);
   assert.equal(r.duration,420);
   cursor=basementLayout.start;
   const ultra=basementLayout.authoredContainers.find(x=>x.id==='tiled-loot-10');
   assert.ok(ultra&&ultra.tier==='ultra');
   walk(basementLayout,ultra,'B1 U08');
   collect(ultra);
   const original=t.v5CargoRisk(),sealedContainers=JSON.stringify(r.containers.map(x=>({id:x.id,contents:x.contents})));
   assert.equal(r.stats.weightLimit,12,'never alter production carrying capacity');
   assert.ok(original.over>0&&original.pct<50,'real collected cargo must be heavy');
   t.togglePause();assert.equal(r.paused,true);
   const protectedItem=r.loot.reduce((a,b)=>t.weightTenths(a.id)<=t.weightTenths(b.id)?a:b);
   gameWindow.explorationAction({dataset:{explore:'protect',
    i:String(r.loot.findIndex(x=>x.tid===protectedItem.tid)),tid:String(protectedItem.tid)}});
   assert.ok(r.safeIds.includes(protectedItem.tid));
   let dropped=0;
   while(t.v5CargoRisk().pct<85){
    const candidate=r.loot.filter(x=>!r.safeIds.includes(x.tid))
     .sort((a,b)=>t.weightTenths(b.id)-t.weightTenths(a.id))[0];
    assert.ok(candidate,'no synthetic items may be inserted');
    const i=r.loot.findIndex(x=>x.tid===candidate.tid);
    const button={dataset:{explore:'drop',i:String(i),tid:String(candidate.tid)},
     textContent:'捨てる',setAttribute(){}};
    gameWindow.explorationAction(button);
    assert.ok(r.loot.some(x=>x.tid===candidate.tid),'first tap confirms only');
    gameWindow.explorationAction(button);
    assert.ok(!r.loot.some(x=>x.tid===candidate.tid),'second tap discards');
    dropped++;
    assert.ok(dropped<=10);
   }
   const cargo=t.v5CargoRisk();
   assert.ok(cargo.pct>=85&&cargo.pct>original.pct&&dropped>0);
   const retained=r.loot.map(x=>({id:x.id,q:x.q}));
   assert.equal(JSON.stringify(r.containers.map(x=>({id:x.id,contents:x.contents}))),sealedContainers);
   assert.equal(t.validCheckpoint(t.snapshotRun()),true);
   const choice=t.v5BasementReturnChoices().routes.find(x=>x.id===routeId);
   assert.ok(choice&&choice.points.length>1,'use real Tiled central/northern routes');
   const clockBefore=t.remaining();
   t.togglePause();assert.equal(r.paused,false);
   let waitedFrames=0,waitAlerts=0,waitNear=0,maxGuards=r.enemies.length;
   while(waitedFrames<waitSeconds*25&&r.status==='playing'){
    r.joy={x:0,y:0};r.steer={x:0,y:0};
    advance(40);t.tick(.04);waitedFrames++;
    maxGuards=Math.max(maxGuards,r.enemies.length);
    if(r.enemies.some(x=>['alert','chase','windup','recover'].includes(x.mode)))waitAlerts++;
    if(r.enemies.some(x=>Math.hypot(x.x-r.player.x,x.y-r.player.y)<180))waitNear++;
   }
   assert.equal(waitSeconds===0,waitedFrames===0,'no hidden delay in immediate case');
   const diedWhileWaiting=r.status!=='playing';
   let routeResult=null;
   if(!diedWhileWaiting){
    assert.ok(Math.abs((clockBefore-t.remaining())-waitedFrames*.04)<.15,
     'active waiting costs only actual elapsed raid time');
    routeResult=r619MeasureReturn(t,basementLayout,choice.points,advance);
    assert.ok(routeResult.seconds>0&&routeResult.reached>0,'actual return traversal required');
    if(routeResult.completed){
     assert.ok(t.remaining()>0);
     t.bank();
     assert.equal(state.exploreLastResult?.status,'escaped');
     assert.deepEqual(received.map(x=>({id:x.id,q:x.q})),retained,
      'successful sortie banks only the still-carried original loot');
    }
   }
   if(diedWhileWaiting||!routeResult.completed){
    assert.equal(r.status,'lost','waiting/return failure must really settle a loss');
    assert.equal(state.exploreLastResult?.status,'lost');
    assert.deepEqual(received.map(x=>({id:x.id,q:x.q})),
     [{id:protectedItem.id,q:protectedItem.q}],'only the protected real item survives');
   }
   const settledCount=received.length;
   t.bank();assert.equal(received.length,settledCount,'settlement is idempotent');
   assert.equal(r.id,raidId);
   assert.equal(JSON.stringify(r.containers.map(x=>({id:x.id,contents:x.contents}))),sealedContainers);
   matrix.push({waitSeconds,route:routeId,realWeightKg:original.weight/10,
    carriedKg:cargo.weight/10,speedPct:cargo.pct,dropped,
    routeSteps:choice.steps,patrolNearby:choice.patrolExposure.nearPoints,
    waitElapsed:+(waitedFrames*.04).toFixed(2),
    waitAlertSeconds:+(waitAlerts*.04).toFixed(2),
    waitNearSeconds:+(waitNear*.04).toFixed(2),
    maxGuards,diedWhileWaiting,routeResult,settlement:state.exploreLastResult.status});
  }
 }
 assert.deepEqual(matrix.map(x=>[x.waitSeconds,x.route]),
  [[0,'central'],[0,'northern'],[1,'central'],[1,'northern'],[12,'central'],[12,'northern']]);
 for(const routeId of ['central','northern']){
  const immediate=matrix.find(x=>x.waitSeconds===0&&x.route===routeId);
  const shortWait=matrix.find(x=>x.waitSeconds===1&&x.route===routeId);
  const delayed=matrix.find(x=>x.waitSeconds===12&&x.route===routeId);
  assert.equal(immediate.carriedKg,delayed.carriedKg,'same sealed loot and manual discard');
  assert.equal(immediate.carriedKg,shortWait.carriedKg,'one-second wait carries same loot');
  assert.equal(immediate.speedPct,delayed.speedPct,'departure speed is controlled');
  assert.equal(immediate.speedPct,shortWait.speedPct,'one-second departure has identical load');
  assert.equal(immediate.routeSteps,delayed.routeSteps,'same real corridor geometry');
  assert.equal(immediate.routeSteps,shortWait.routeSteps,'one-second wait keeps route geometry');
  assert.equal(immediate.patrolNearby,delayed.patrolNearby,'authored proximity is static');
  assert.ok(shortWait.waitElapsed>0&&shortWait.waitElapsed<=1);
  assert.ok(delayed.waitElapsed>0&&delayed.waitElapsed<=12);
  assert.ok(['escaped','lost'].includes(delayed.settlement));
 }
 tctx.diagnostic('R6.52 authentic cargo x active 0/1/12s patrol-phase departure (fixed seed, no dodge): '+
  JSON.stringify(matrix));
});

test('R6.52 pause is not a twelve-second patrol phase advance or loot mutation',async()=>{
 let now=1_000_000;
 const {t,layout}=await harness(()=>.73,{now:()=>now});
 t.startRun();const r=t.runRef();
 r.player.x=layout.basementKey.x;r.player.y=layout.basementKey.y;
 assert.equal(t.useBasementInteraction(),true);
 r.player.x=layout.basementEntrance.x;r.player.y=layout.basementEntrance.y;
 assert.equal(t.useBasementInteraction(),true);
 const guardsBefore=JSON.stringify(r.enemies),pendingBefore=JSON.stringify(r.pendingGuardPosts);
 const sealedBefore=JSON.stringify(r.containers),lootBefore=JSON.stringify(r.loot);
 const left=t.remaining(),raidId=r.id;
 t.togglePause();assert.equal(r.paused,true);
 for(let i=0;i<300;i++){now+=40;t.tick(.04);}
 assert.equal(t.remaining(),left,'clock must stay frozen for 12 seconds of paused wall time');
 assert.equal(JSON.stringify(r.enemies),guardsBefore,'pause must not advance active patrols');
 assert.equal(JSON.stringify(r.pendingGuardPosts),pendingBefore,'pause must not spawn guards');
 assert.equal(JSON.stringify(r.containers),sealedBefore,'pause must not reroll real loot');
 assert.equal(JSON.stringify(r.loot),lootBefore,'pause must not grant/lose items');
 assert.equal(r.id,raidId);
 t.togglePause();assert.equal(r.paused,false);
 assert.equal(t.validCheckpoint(t.snapshotRun()),true);
});


// R6.53: Test whether leaving the exposed U08 pickup tile for a physically
// reachable corridor waypoint can create a different waiting opportunity.
// "Cover" is strictly a LOS check against the AUTHORED heavy guard origin
// using the actual Tiled blockers, not a promise of concealment from any
// live moving guard. Each attempt obtains genuine sealed 1F+B1 loot and
// voluntarily lightens it under the unchanged 12 kg carrying limit.
// Fixed-waypoint bots do not dodge or fight; no rate or safety inference.
test('R6.53 real U08 cover-retreat x active patrol, two loot seeds and both B1 corridors',async tctx=>{
 const scenarios=['immediate','exposed-1s','retreat-1s','retreat-8s'];
 const results=[];
 for(const seed of [.23,.73]){
  for(const routeId of ['central','northern']){
   for(const strategy of scenarios){
    let now=1_000_000;
    const {t,layout,basementLayout,gameWindow,state,received}=await harness(()=>seed,{now:()=>now});
    const advance=ms=>{now+=ms};
    t.startRun();const r=t.runRef(),raidId=r.id;
    let cursor=layout.start;
    const walk=(world,destination,label)=>{
     const route=r617Path(world,cursor,destination);
     const moved=r619MeasureReturn(t,world,route,advance);
     assert.equal(moved.completed,true,'real AI must permit approach to '+label);
     cursor=destination;
    };
    const collect=source=>{
     t.openContainer();
     assert.equal(r.paused,true,'real container opens at its physical position');
     const cache=r.containers.find(c=>c.id===r.lootOpenId);
     assert.equal(cache?.id,source.id);
     const sealed=cache.contents.map(x=>({id:x.id,q:x.q}));
     assert.ok(sealed.length>0,'no artificial cargo or empty container');
     if(source.id==='tiled-loot-10')assert.doesNotMatch(t.pausePanel(),
      /data-alert="u08-resume"/,'before taking U08 the return control has no post-loot warning');
     const oldCount=r.loot.length;
     t.takeAllContainerItems({dataset:{container:cache.id,revision:String(r.lootOpenRevision||0)}});
     assert.deepEqual(r.loot.slice(oldCount).map(x=>({id:x.id,q:x.q})),sealed);
     if(source.id==='tiled-loot-10'){
      const panel=t.pausePanel();
      assert.match(panel,/data-alert="u08-resume"/,'genuinely reached U08 warns in actual chest');
      assert.match(panel,/探索へ戻ると警備・時間も動きます/);
      assert.ok(panel.indexOf('data-alert="u08-resume"')<panel.indexOf('data-explore="loot-close"'),
       'the warning appears immediately before the 49px chest resume control');
     }
     t.closeContainer();
    };
    for(const id of ['tiled-loot-8','tiled-loot-3']){
     const source=layout.authoredContainers.find(x=>x.id===id);
     assert.ok(source);walk(layout,source,'surface '+id);collect(source);
    }
    walk(layout,layout.basementKey,'basement key');
    assert.equal(t.useBasementInteraction(),true);
    walk(layout,layout.basementEntrance,'basement stairs');
    assert.equal(t.useBasementInteraction(),true);
    assert.equal(r.undergroundEntered,true);
    assert.equal(r.duration,420,'one fixed clock plus basement bonus');
    cursor=basementLayout.start;
    const ultra=basementLayout.authoredContainers.find(x=>x.id==='tiled-loot-10');
    assert.ok(ultra&&ultra.tier==='ultra');
    walk(basementLayout,ultra,'B1 U08');
    collect(ultra);
    assert.equal(r.stats.weightLimit,12,'production weight limit is unchanged');
    const initial=t.v5CargoRisk();
    assert.ok(r.loot.length>=2,'real haul includes multiple items');

    t.togglePause();assert.equal(r.paused,true);
    const keep=r.loot.reduce((a,b)=>t.weightTenths(a.id)<=t.weightTenths(b.id)?a:b);
    gameWindow.explorationAction({dataset:{explore:'protect',
     i:String(r.loot.findIndex(x=>x.tid===keep.tid)),tid:String(keep.tid)}});
    assert.ok(r.safeIds.includes(keep.tid));
    let discarded=0;
    while(t.v5CargoRisk().pct<85){
     const candidate=r.loot.filter(x=>!r.safeIds.includes(x.tid))
      .sort((a,b)=>t.weightTenths(b.id)-t.weightTenths(a.id))[0];
     assert.ok(candidate,'must lighten genuine unprotected loot, not edit load stats');
     const i=r.loot.findIndex(x=>x.tid===candidate.tid);
     const button={dataset:{explore:'drop',i:String(i),tid:String(candidate.tid)},
      textContent:'捨てる',setAttribute(){}};
     gameWindow.explorationAction(button);
     assert.ok(r.loot.some(x=>x.tid===candidate.tid),'first tap only confirms');
     gameWindow.explorationAction(button);
     assert.ok(!r.loot.some(x=>x.tid===candidate.tid),'second tap actually discards');
     discarded++;assert.ok(discarded<12);
    }
    const cargo=t.v5CargoRisk();
    assert.ok(cargo.pct>=85&&cargo.pct>=initial.pct);
    const actualLoot=r.loot.map(x=>({id:x.id,q:x.q}));
    const protectedLoot={id:keep.id,q:keep.q};
    const sealedBefore=JSON.stringify(r.containers.map(c=>({id:c.id,contents:c.contents})));
    assert.equal(t.validCheckpoint(t.snapshotRun()),true);

    const choice=t.v5BasementReturnChoices().routes.find(x=>x.id===routeId);
    assert.ok(choice&&choice.points.length>16,'real route has enough waypoints for a fallback');
    const heavy=basementLayout.guardPosts.find(g=>g.kind==='heavy');
    assert.ok(heavy,'use real authored G08 heavy guard, never spawn a fake one');
    const firstHidden=choice.points.findIndex((p,i)=>
     i>=3&&i<=Math.min(16,choice.points.length-2)&&
     !basementLayout.visionClear(heavy,p));
    const spotIndex=firstHidden>=3?firstHidden:8;
    const spot=choice.points[spotIndex];
    const occludedFromHeavyHome=!basementLayout.visionClear(heavy,spot);
    assert.equal(occludedFromHeavyHome,true,
     'retreat point must actually sit behind a blocking Tiled obstacle from G08 home');
    assert.equal(basementLayout.solid(spot.x,spot.y,12),false,'retreat tile is physically walkable');
    assert.ok(spotIndex>=3,'relocation really leaves U08 behind');
    // R6.64: this is a fully walked, actually looted U08 position.
    // The pause view must warn against standing still here without promising
    // the geometrically occluded waypoint will be safe against live guards.
    const liveDecision=t.v5ExtractionDecisionHTML();
    assert.match(liveDecision,/data-alert="u08-hold"/);
    assert.match(liveDecision,/壁の陰も安全を保証しません/);
    const planSnapshot=t.snapshotRun();delete planSnapshot.savedAt;
    const same=t.snapshotRun();delete same.savedAt;
    assert.deepEqual(same,planSnapshot,'planning must be read-only');

    const clockBefore=t.remaining();
    t.togglePause();assert.equal(r.paused,false);
    let relocation=null,waitingFrames=0,waitAlerts=0,waitNear=0;
    const wantsRetreat=strategy.startsWith('retreat-');
    const plannedWait=strategy==='immediate'?0:strategy.endsWith('8s')?8:1;
    if(wantsRetreat){
     relocation=r619MeasureReturn(t,basementLayout,choice.points.slice(0,spotIndex+1),advance);
    }
    const reachedSpot=wantsRetreat&&relocation?.completed===true;
    if(!wantsRetreat||reachedSpot){
     while(waitingFrames<Math.round(plannedWait/.04)&&r.status==='playing'){
      r.joy={x:0,y:0};r.steer={x:0,y:0};
      advance(40);t.tick(.04);waitingFrames++;
      if(r.enemies.some(e=>['alert','chase','windup','recover'].includes(e.mode)))waitAlerts++;
      if(r.enemies.some(e=>Math.hypot(e.x-r.player.x,e.y-r.player.y)<180))waitNear++;
     }
    }
    const waitSeconds=+(waitingFrames*.04).toFixed(2);
    const diedBeforeReturn=r.status!=='playing';
    let outbound=null;
    if(!diedBeforeReturn){
     const rest=wantsRetreat?choice.points.slice(spotIndex):choice.points;
     outbound=r619MeasureReturn(t,basementLayout,rest,advance);
     assert.ok(outbound.seconds>0,'the player actually attempts real return steps');
     if(outbound.completed){
      assert.equal(r.status,'playing');
      assert.ok(t.remaining()>0);
      t.bank();
      assert.equal(state.exploreLastResult?.status,'escaped');
      assert.deepEqual(received.map(x=>({id:x.id,q:x.q})),actualLoot,
       'bank only remaining genuine loot on successful extraction');
     }
    }
    if(diedBeforeReturn||!outbound.completed){
     assert.equal(r.status,'lost','interrupted retreat/wait/return must really fail');
     assert.equal(state.exploreLastResult?.status,'lost');
     assert.deepEqual(received.map(x=>({id:x.id,q:x.q})),[protectedLoot],
      'only the genuinely protected treasure survives a loss');
    }
    const receivedCount=received.length;
    t.bank();assert.equal(received.length,receivedCount,'no duplicate settlement');
    assert.equal(r.id,raidId);
    assert.equal(JSON.stringify(r.containers.map(c=>({id:c.id,contents:c.contents}))),sealedBefore);
    const elapsed=+(clockBefore-t.remaining()).toFixed(2);
    const expectedWalk=(relocation?.seconds||0)+(outbound?.seconds||0)+waitSeconds;
    assert.ok(Math.abs(elapsed-expectedWalk)<.20,'only real active walking/waiting costs raid time');
    results.push({seed,route:routeId,strategy,
     initialKg:initial.weight/10,retainedKg:cargo.weight/10,movePct:cargo.pct,discarded,
     spotIndex,spot:{x:spot.x,y:spot.y},occludedFromHeavyHome,
     relocation,plannedWait,waitSeconds,waitAlertSeconds:+(waitAlerts*.04).toFixed(2),
     waitNearSeconds:+(waitNear*.04).toFixed(2),
     diedBeforeReturn,outbound,settlement:state.exploreLastResult.status,
     actualWalkAndWait:elapsed});
   }
  }
 }
 assert.equal(results.length,16,'2 real loot seeds x 2 corridors x 4 strategies');
 for(const seed of [.23,.73]){
  for(const routeId of ['central','northern']){
   const four=results.filter(x=>x.seed===seed&&x.route===routeId);
   assert.deepEqual(four.map(x=>x.strategy),scenarios);
   assert.equal(new Set(four.map(x=>x.retainedKg)).size,1,'same-seed loot load stays controlled');
   assert.equal(new Set(four.map(x=>x.movePct)).size,1,'same-seed speed stays controlled');
   assert.equal(new Set(four.map(x=>x.spotIndex)).size,1,'same static candidate per route');
   const immediate=four[0];
   assert.equal(immediate.plannedWait,0);
   assert.equal(immediate.waitSeconds,0);
   assert.equal(four[1].plannedWait,1);
   assert.equal(four[2].plannedWait,1);
   assert.equal(four[3].plannedWait,8);
   for(const row of four)assert.ok(['escaped','lost'].includes(row.settlement));
   // R6.64: protect the risk/reward contrast observed with real active
   // guards and real U08 loot. This is NOT a general win-rate assertion.
   assert.equal(four[0].settlement,'escaped','leave U08 immediately: baseline exits');
   assert.equal(four[1].settlement,'lost','1s exposed wait permits a guard hit');
   assert.equal(four[2].settlement,'escaped','reach authored cover first, then wait 1s');
   assert.equal(four[2].relocation.completed,true,'cover is reached by actual joystick walking');
   assert.equal(four[2].occludedFromHeavyHome,true,'cover blocks G08 home sightline');
   assert.equal(four[3].settlement,'lost','8s behind one obstacle is not permanently safe');
  }
 }
 tctx.diagnostic('R6.53 exposed/retreated waiting under real B1 guards, two fixed loot seeds (not human survival probabilities): '+
  JSON.stringify(results));
});


// R6.54: On a narrow phone, show the actual Tiled map (not a wall of route
// statistics) immediately after the route/zoom controls. Long static patrol
// estimates remain available below it. No alleged live guard position or
// R6.53 one-second success rate is displayed as navigation guidance.
test('R6.54 paused B1 map shows toggles and live Tiled floor before long audit notes',async()=>{
 let now=1_000_000;
 const {t,layout,basementLayout}=await harness(()=>.73,{now:()=>now});
 t.startRun();const r=t.runRef();
 r.basementKeyTaken=true;
 r.player.x=layout.basementEntrance.x;r.player.y=layout.basementEntrance.y;
 assert.equal(t.enterBasement(),true);
 r.player.x=basementLayout.authoredContainers.find(x=>x.id==='tiled-loot-10').x;
 r.player.y=basementLayout.authoredContainers.find(x=>x.id==='tiled-loot-10').y;
 const html=t.mapPanel();
 const where=(x)=>{const p=html.indexOf(x);assert.ok(p>=0,'missing map feature '+x);return p;};
 assert.ok(where('class="exp-map-v5-heading"')<where('class="exp-b1-route-switch"'));
 assert.ok(where('class="exp-b1-route-switch"')<where('class="exp-map-v5-tools"'));
 assert.ok(where('class="exp-map-v5-tools"')<where('id="exp-map-scroll"'));
 assert.ok(where('id="exp-map-scroll"')<where('class="exp-b1-return-guide"'),
  'route report goes below the actual navigable floor plan');
 assert.ok(where('id="exp-map-scroll"')<where('class="exp-map-inspect-link"'),
  'optional map inspector link must not hide the map on short landscape');
 assert.match(html,/data-b1-route="current"/);
 assert.match(html,/初期巡回計画に基づく参考値/);
 assert.match(html,/安全とは限りません/);
 assert.doesNotMatch(html,/退避地点を推奨|1秒なら安全|必ず帰還/);
 const oldVersion=r.mapVersion;
 r.mapVersion=4;
 const old=t.mapPanel();
 assert.doesNotMatch(old,/class="exp-b1-route-switch"/);
 assert.doesNotMatch(old,/class="exp-b1-return-guide"/);
 r.mapVersion=oldVersion;
 assert.equal(t.validCheckpoint(t.snapshotRun()),true);
});

// Short landscape can scroll the OUTER modal as well as its zoomed floor
// separately. Simulate re-created DOM nodes on innerHTML assignment, as
// actual Safari does. Route changes preserve both scroll offsets; zoom keeps
// the same floorplan point under the centre of the map viewport.
test('R6.54 route toggle and zoom keep both scrolling layers and the map centre',async()=>{
 let now=1_000_000;
 const {t,layout,gameWindow,dom}=await harness(()=>.37,{now:()=>now});
 t.startRun();const r=t.runRef(),id=r.id;
 r.basementKeyTaken=true;
 r.player.x=layout.basementEntrance.x;r.player.y=layout.basementEntrance.y;
 assert.equal(t.enterBasement(),true);
 r.paused=true;r.pausedAt=now;r.showMap=true;r.mapDirect=true;
 let card={scrollTop:320},map={scrollLeft:150,scrollTop:110,clientWidth:300,clientHeight:180};
 let html='',renders=0;
 const layer={
  get innerHTML(){return html;},
  set innerHTML(v){
   html=v;renders++;
   card={scrollTop:0};
   map={scrollLeft:0,scrollTop:0,clientWidth:300,clientHeight:180};
   dom.set('exp-map-scroll',map);
  },
  querySelector(selector){return selector==='.exp-map-v5-card'?card:null}
 };
 dom.set('exp-pause-layer',layer);
 dom.set('exp-map-scroll',map);
 const before=t.snapshotRun();
 const clock=t.remaining();
 gameWindow.explorationAction({dataset:{explore:'map-b1-route',routeMode:'compare'}});
 assert.ok(renders===1);
 assert.match(html,/aria-pressed="true">中央・北側を比較/);
 assert.deepEqual([card.scrollTop,map.scrollLeft,map.scrollTop],[320,150,110]);
 assert.equal(t.remaining(),clock);
 const unchanged=t.snapshotRun();
 delete before.savedAt;delete unchanged.savedAt;
 assert.deepEqual(unchanged,before,'route view is strictly presentation-only');
 gameWindow.explorationAction({dataset:{explore:'map-zoom-in'}});
 assert.ok(renders===2);
 assert.equal(r.mapZoom,1.5);
 assert.equal(card.scrollTop,320);
 assert.ok(Math.abs(map.scrollLeft-300)<.01,
  'zoom retains world-coordinate centre instead of multiplying its top-left offset');
 assert.ok(Math.abs(map.scrollTop-210)<.01);
 assert.equal(t.remaining(),clock);
 gameWindow.explorationAction({dataset:{explore:'map-b1-route',routeMode:'current'}});
 assert.ok(renders===3);
 assert.match(html,/aria-pressed="true">現在地からの経路/);
 assert.deepEqual([card.scrollTop,map.scrollLeft,map.scrollTop],[320,300,210]);
 gameWindow.explorationAction({dataset:{explore:'map-zoom-out'}});
 assert.ok(renders===4);
 assert.equal(r.mapZoom,1);
 assert.equal(card.scrollTop,320);
 assert.ok(Math.abs(map.scrollLeft-150)<.01&&Math.abs(map.scrollTop-110)<.01);
 assert.equal(r.id,id);
 assert.equal(r.status,'playing');
 assert.equal(r.paused,true);
 assert.equal(r.showMap,true);
 assert.equal(t.validCheckpoint(t.snapshotRun()),true);
 const css=read('exploration.css');
 assert.match(css,/R6\.54: the paused V5 map is now above/);
 assert.match(css,/\.exp-b1-route-switch button\{\s*min-height:44px/);
 const index=read('index.html');
 assert.equal((index.match(/mobilemap=R6\.54/g)||[]).length,2,
  'CSS and JS must both bypass cached iPhone PWA responses');
});


// R6.55: Safari may cancel the joystick pointer during a layout reflow but
// never dispatch a matching touchend for held right-hand controls. A new tap
// on the SAME button must remain possible immediately after rotating.
// Do not swallow native keyboard clicks, replay action taps, or change the
// ongoing raid's saved inventory, clock, AI or loot.
test('R6.55 viewport rotation retires held multi-touch actions without cancelling gameplay',async()=>{
 let now=1_000_000;
 const {t,dom,windowEvents,gameWindow}=await harness(()=>.31,{now:()=>now});
 t.startRun();const r=t.runRef(),raidId=r.id;
 const a=new Map(),p=new Map(),captures=new Set();
 const buttons=Object.fromEntries(['auto','attack','bag'].map(type=>[type,{
  dataset:{explore:type},disabled:false,
  closest(selector){return selector==='button[data-explore]'?this:null}
 }]));
 const actions={dataset:{},addEventListener:(k,fn)=>a.set(k,fn),
  contains:b=>Object.values(buttons).includes(b)};
 const zone={addEventListener:(k,fn)=>p.set(k,fn),
  getBoundingClientRect:()=>({left:0,top:420,right:195,bottom:810}),
  classList:{add(){},remove(){}},
  setPointerCapture:id=>captures.add(id),
  hasPointerCapture:id=>captures.has(id),
  releasePointerCapture:id=>captures.delete(id)};
 dom.set('.exp-playing .exp-control-actions',actions);
 dom.set('exp-stick-zone',zone);
 dom.set('exp-stick',{style:{},offsetWidth:100});
 dom.set('exp-stick-thumb',{style:{},offsetWidth:36});
 t.bindStick();t.bindMultiTouchActions();
 const pointer=(kind,id,x,y)=>p.get(kind)({pointerId:id,pointerType:'touch',
  clientX:x,clientY:y,preventDefault(){}});
 let prevented=0,blocked=0;
 const touch=(type,id)=>a.get('touchstart')({target:buttons[type],
  changedTouches:[{identifier:id}],cancelable:true,preventDefault(){prevented++}});
 const click=(type,detail=1)=>a.get('click')({target:buttons[type],detail,
  preventDefault(){prevented++},stopPropagation(){blocked++}});
 pointer('pointerdown',1,70,710);pointer('pointermove',1,109,680);
 assert.ok(r.joy.x>.5&&r.joy.y<-.3);
 touch('auto',41);
 assert.equal(r.autoAttack,true);
 r.attackAt=0;touch('attack',42);
 assert.ok(r.attackAt>0,'third finger fires while steering and AUTO is held');
 const clock=t.remaining(),saved=t.snapshotRun(),ai=JSON.stringify(r.enemies);
 // Safari reflows portrait/landscape while neither 41 nor 42 has ended.
 windowEvents.get('orientationchange')();
 assert.deepEqual(r.joy,{x:0,y:0},'original steering finger is retired');
 assert.deepEqual(r.steer,{x:0,y:0},'no leftover movement inertia');
 assert.equal(captures.size,0);
 assert.equal(r.autoAttack,true,'rotation must not synthesize a button press');
 assert.equal(r.paused,false,'rotation is not a pause');
 // WebKit can deliver a resize after orientationchange with no touchend.
 windowEvents.get('visualViewport:resize')();
 touch('auto',43);
 assert.equal(r.autoAttack,false,'new physical AUTO tap cannot be blocked by held ID 41');
 // A new Attack tap must also work after ID 42 was stranded.
 r.attackAt=0;touch('attack',44);
 assert.ok(r.attackAt>0,'new Attack tap is available after rotation');
 a.get('touchend')({target:{closest:()=>null},changedTouches:[{identifier:41},{identifier:42}]});
 click('auto');click('attack');
 assert.equal(blocked,2,'late synthesized clicks do not replay the old actions');
 click('auto',0);
 assert.equal(blocked,2,'keyboard click remains available');
 a.get('touchend')({target:buttons.auto,changedTouches:[{identifier:43}]});
 a.get('touchend')({target:buttons.attack,changedTouches:[{identifier:44}]});
 assert.equal(r.id,raidId);assert.equal(r.paused,false);
 assert.equal(t.remaining(),clock,'rotation does not spend the raid timer');
 assert.equal(JSON.stringify(r.enemies),ai,'rotation does not step any guard AI');
 const after=t.snapshotRun();
 // The only intended persisted change was AUTO state and manual attack time.
 assert.deepEqual(after.containers,saved.containers);
 assert.deepEqual(after.loot,saved.loot);
 assert.deepEqual(after.safeIds,saved.safeIds);
 assert.ok(t.validCheckpoint(after));
 assert.ok(prevented>=4);
});

test('R6.55 opening a live-time V5 bag suppresses transient HUD brief and restores it on close',async()=>{
 let now=1_000_000;
 const {t,dom,gameWindow}=await harness(()=>.61,{now:()=>now});
 t.startRun();const r=t.runRef(),raidId=r.id;
 r.enemies=[];
 const exit=t.exitPoint();
 r.player.x=exit.x;r.player.y=exit.y;
 const brief={textContent:'',dataset:{active:'',level:''}};
 const bag={classList:{open:false,
  contains(v){return v==='exp-bag-open'&&this.open},
  toggle(v){this.open=!this.open;return this.open},
  remove(){this.open=false}
 }};
 dom.set('exp-backpack',bag);dom.set('exp-v5-brief',brief);
 t.updateHUD(true);
 assert.match(brief.textContent,/出口に到着/,'main HUD shows real exit brief when visible');
 assert.equal(brief.dataset.active,'true');
 const before=t.snapshotRun(),remaining=t.remaining();
 gameWindow.explorationAction({dataset:{explore:'bag'}});
 assert.equal(bag.classList.open,true);
 assert.equal(brief.textContent,'','transient gameplay toast must not cover inventory');
 assert.equal(brief.dataset.active,'false');
 t.updateHUD(true);
 assert.equal(brief.textContent,'','forced HUD refresh must not resurrect brief over bag');
 gameWindow.explorationAction({dataset:{explore:'bag-close'}});
 assert.equal(bag.classList.open,false);
 assert.match(brief.textContent,/出口に到着/,'brief returns based on actual live state');
 assert.equal(brief.dataset.active,'true');
 assert.equal(r.paused,false,'bag remains live-time, not a hidden pause');
 assert.equal(r.id,raidId);
 assert.equal(t.remaining(),remaining);
 const after=t.snapshotRun();delete before.savedAt;delete after.savedAt;
 assert.deepEqual(after,before,'opening and closing bag changes no persistent raid state');
 assert.ok(t.validCheckpoint(t.snapshotRun()));
 const html=read('index.html');
 assert.equal((html.match(/touchguard=R6\.55/g)||[]).length,1,
  'new exploration.js reaches old Safari/PWA caches without changing CSS');
});


// R6.56: V5's visible inventory toggle must disclose the actual overlay state
// to VoiceOver/screen readers. In particular, closing from the inventory's
// own close button or an unrelated pause must not leave aria-expanded="true".
// This audit changes no touch hit targets, save schema, or enemy behaviour.
test('R6.56 bag expanded state is exposed on the V5 trigger and stays in sync across close/pause',async()=>{
 let now=1_000_000;
 const {t,dom,gameWindow}=await harness(()=>.31,{now:()=>now});
 t.startRun();const r=t.runRef(),id=r.id;
 let focused=0,focusOptions=null;
 const attrs={};
 const opener={dataset:{},textContent:'',setAttribute(k,v){attrs[k]=v},
  focus(options){focused++;focusOptions=options}};
 const bag={classList:{open:false,
  contains(k){return k==='exp-bag-open'&&this.open},
  toggle(){this.open=!this.open;return this.open},
  remove(){this.open=false}
 }};
 dom.set('exp-bag-button',opener);
 dom.set('exp-backpack',bag);
 const markup=t.contents();
 assert.match(markup,/id="exp-bag-button" data-explore="bag" aria-controls="exp-backpack" aria-expanded="false"/,
  'assistive tech identifies which inventory region will expand');
 assert.match(markup,/id="exp-backpack" role="region" aria-label="戦利品バッグ"/);
 t.updateHUD(true);
 assert.equal(attrs['aria-expanded'],'false');
 const before=t.snapshotRun(),time=t.remaining();
 gameWindow.explorationAction({dataset:{explore:'bag'}});
 assert.equal(bag.classList.open,true);
 assert.equal(attrs['aria-expanded'],'true');
 gameWindow.explorationAction({dataset:{explore:'bag-close'}});
 assert.equal(bag.classList.open,false);
 assert.equal(attrs['aria-expanded'],'false','explicit close updates expanded flag');
 assert.equal(focused,1,'assistive focus returns to the original toggle');
 assert.deepEqual(focusOptions,{preventScroll:true});
 gameWindow.explorationAction({dataset:{explore:'bag'}});
 assert.equal(attrs['aria-expanded'],'true');
 t.togglePause();assert.equal(r.paused,true);
 assert.equal(bag.classList.open,false,'pause closes a live inventory');
 assert.equal(attrs['aria-expanded'],'false','pause also retires expanded state');
 t.togglePause();assert.equal(r.paused,false);
 assert.equal(attrs['aria-expanded'],'false','resume cannot revive hidden inventory');
 assert.equal(r.id,id);
 assert.equal(t.remaining(),time,'reading or opening the bag itself consumes no synthetic time');
 const after=t.snapshotRun();
 for(const key of ['loot','containers','safeIds','riskUids','stats'])
  assert.deepEqual(after[key],before[key],'inventory accessibility does not change '+key);
 assert.ok(t.validCheckpoint(after));
});

test('R6.56 Escape closes inventory immediately with focus and live HUD restored, without unpausing',async()=>{
 let now=1_000_000;
 const {t,dom,documentEvents,gameWindow}=await harness(()=>.61,{now:()=>now});
 t.startRun();const r=t.runRef(),id=r.id;
 r.enemies=[];const exit=t.exitPoint();r.player.x=exit.x;r.player.y=exit.y;
 let focusCount=0,prevented=0;
 const attributes={};
 const opener={dataset:{},textContent:'',setAttribute(k,v){attributes[k]=v},focus(){focusCount++}};
 const bag={classList:{open:false,
  contains(k){return k==='exp-bag-open'&&this.open},
  toggle(){this.open=!this.open;return this.open},
  remove(){this.open=false}
 }};
 const brief={textContent:'',dataset:{active:'',level:''}};
 dom.set('exp-bag-button',opener);dom.set('exp-backpack',bag);dom.set('exp-v5-brief',brief);
 const key=documentEvents.get('keydown');
 t.updateHUD(true);
 assert.match(brief.textContent,/出口に到着/);
 const saved=t.snapshotRun(),time=t.remaining();
 gameWindow.explorationAction({dataset:{explore:'bag'}});
 assert.equal(brief.textContent,'');
 assert.equal(attributes['aria-expanded'],'true');
 const onEscape={key:'Escape',target:{tagName:'DIV'},preventDefault(){prevented++}};
 key(onEscape);
 assert.equal(prevented,1);
 assert.equal(bag.classList.open,false,'Escape dismisses the inventory only');
 assert.equal(attributes['aria-expanded'],'false','screen-reader state changes immediately');
 assert.match(brief.textContent,/出口に到着/,'live HUD returns without needing another frame');
 assert.equal(brief.dataset.active,'true');
 assert.equal(focusCount,1);
 assert.equal(r.paused,false,'Escape on an open inventory must not pause or resume the raid');
 assert.equal(r.id,id);
 assert.equal(t.remaining(),time);
 const after=t.snapshotRun();delete after.savedAt;delete saved.savedAt;
 assert.deepEqual(after,saved,'keyboard dismissal does not mutate gameplay or sealed loot');
 assert.ok(t.validCheckpoint(t.snapshotRun()));
 assert.equal((read('index.html').match(/bagaccess=R6\.56/g)||[]).length,1,
  'Safari must fetch the updated exploration.js without needing a CSS cache bust');
});


// R6.57: Source-level mobile layout audit, NOT a screenshot or measured
// Safari layout. The R6.28 single-row right action dock allocated 3/5 of
// half the viewport to three buttons: at 360px portrait the calculated width
// was only ~34px, despite a 44px HEIGHT. A portrait-only second row gives
// each action a full 3-column share while keeping the joystick untouched.
test('R6.57 portrait action dock gives each of five buttons at least 44px width',()=>{
 const css=read('exploration.css');
 const patch=css.slice(css.lastIndexOf('/* R6.57: The R6.28'));
 assert.ok(patch.startsWith('/* R6.57:'),'last cascade rule for phone portrait is present');
 assert.match(patch,/@media \(orientation:portrait\) and \(max-width:540px\)/);
 assert.match(patch,/\.exp-v5-bottomdock>\.exp-control-actions\{[\s\S]*?grid-template-columns:minmax\(0,1fr\)!important;[\s\S]*?grid-template-rows:44px 44px!important;/);
 assert.match(patch,/\.exp-v5-bottomdock \.exp-action-grid\{[\s\S]*?grid-column:1!important;grid-row:1!important;[\s\S]*?grid-template-columns:repeat\(3,minmax\(44px,1fr\)\)!important;/);
 assert.match(patch,/\.exp-v5-bottomdock \.exp-action-bottom\{[\s\S]*?grid-column:1!important;grid-row:2!important;[\s\S]*?grid-template-columns:repeat\(2,minmax\(44px,1fr\)\)!important;/);
 assert.match(patch,/\.exp-action-bottom button\{[\s\S]*?min-width:44px!important;min-height:44px!important;/);
 assert.match(patch,/\.exp-action-toast\{[\s\S]*?bottom:calc\(env\(safe-area-inset-bottom\) \+ 106px\)!important;/);
 assert.doesNotMatch(patch,/#exp-stick-zone\{/,'portrait action patch must not modify the floating joystick hitbox');
 assert.doesNotMatch(patch,/\.exp-v5-toprail\{/,'portrait action patch must not enlarge the top HUD');
 // Analytic widths from the declared CSS grid, assuming 8px side padding
 // and zero portrait side safe-area insets. Browser painting is NOT simulated.
 for(const viewport of [320,360,390,430]){
  const rightDock=(viewport-16)*.5;
  const actionCell=(rightDock-2*3)/3;
  const auxiliaryCell=(rightDock-3)/2;
  const oldActionCell=(rightDock*3/5-2*3)/3;
  assert.ok(oldActionCell<44,'one-row prior layout could undersize Attack at '+viewport+'px');
  assert.ok(actionCell>=44,'portrait primary actions must have >=44px at '+viewport+'px');
  assert.ok(auxiliaryCell>=44,'portrait Bag/AUTO must have >=44px at '+viewport+'px');
 }
 const html=read('index.html');
 assert.equal((html.match(/portraitactions=R6\.57/g)||[]).length,1,
  'updated CSS must bypass iPhone Safari/PWA cached style');
 assert.ok(html.includes('bagaccess=R6.56'),
  'do not invalidate earlier JS input/accessibility revisions');
});

test('R6.57 actual V5 raid keeps all five right-hand actions and identical gameplay state',async()=>{
 const {t}=await harness(()=>.23);
 t.startRun();
 const r=t.runRef(),id=r.id;
 const markup=t.contents();
 for(const name of ['attack','swap','context','bag','auto']){
  assert.match(markup,new RegExp('data-explore="'+name+'"'),
   'all five existing real actions remain available');
 }
 assert.match(markup,/class="exp-action-grid"/);
 assert.match(markup,/class="exp-action-bottom"/);
 assert.match(markup,/id="exp-stick-zone"/);
 assert.match(markup,/id="exp-v5-brief"/);
 const initial=t.snapshotRun();
 t.togglePause();
 assert.equal(r.paused,true);
 t.togglePause();
 assert.equal(r.paused,false);
 const final=t.snapshotRun();
 assert.equal(r.id,id);
 for(const key of ['containers','loot','safeIds','stats','enemies','basementKeyTaken']){
  assert.deepEqual(final[key],initial[key],key+' is unaffected by CSS-only dock fix');
 }
 assert.ok(t.validCheckpoint(final));
});


// R6.58: A V5 inventory is NOT paused. R6.55 rightly hides the floating
// status brief behind it, but it must not make an active guard invisible
// to the player. Reuse stealthSituation's actual visibility / state model;
// no artificial threat prediction, reveal of distant guard positions, or
// changes to patrol, player input, the 5-minute clock or sealed rewards.
test('R6.58 live V5 bag shows real chase/search warning in its sticky title, never over action dock',async()=>{
 let now=1_000_000;
 const {t,dom,gameWindow}=await harness(()=>.31,{now:()=>now});
 t.startRun();const r=t.runRef(),raidId=r.id;
 const markup=t.contents();
 assert.match(markup,/id="exp-bag-guard-alert" class="exp-bag-guard-alert" role="status" aria-live="polite" aria-atomic="true" data-state="hidden" hidden/);
 assert.ok(markup.indexOf('class="exp-bag-title"')<markup.indexOf('id="exp-bag-guard-alert"'));
 assert.ok(markup.indexOf('id="exp-bag-guard-alert"')<markup.indexOf('id="exp-weight-meter"'),
  'critical live warning is at top of the inventory, not below long loot list');
 const css=read('exploration.css');
 const patch=css.slice(css.indexOf('/* R6.58: open V5 inventory'));
 assert.ok(patch.startsWith('/* R6.58:'));
 assert.match(patch,/\.exp-bag-guard-alert:not\(\[hidden\]\)/);
 assert.match(patch,/flex:1 0 100%/,'status gets its own row under the Bag title and close button');
 assert.doesNotMatch(patch,/\.exp-action-grid\{|#exp-stick-zone\{|\.exp-v5-toprail\{/,
  'warning patch must not move gameplay touch targets or the top HUD');
 const bag={classList:{open:false,
  contains(v){return v==='exp-bag-open'&&this.open},
  toggle(){this.open=!this.open;return this.open},
  remove(){this.open=false}
 }};
 let writeCount=0,shownText='';
 const alert={hidden:true,dataset:{state:'hidden'},
  get textContent(){return shownText},
  set textContent(v){writeCount++;shownText=v}};
 const brief={textContent:'',dataset:{}};
 dom.set('exp-backpack',bag);
 dom.set('exp-bag-guard-alert',alert);
 dom.set('exp-v5-brief',brief);
 r.enemies=[];r.pendingGuardPosts=[];
 const guard=t.restoreEnemy({x:r.player.x,y:r.player.y,
  homeX:r.player.x,homeY:r.player.y,kind:'normal',hp:92,
  mode:'chase',facingX:1,facingY:0,attackAt:99});
 r.enemies=[guard];
 assert.equal(t.stealthSituation().mode,'chase');
 const saved=t.snapshotRun(),clock=t.remaining(),enemyBefore=JSON.stringify(r.enemies);
 t.updateHUD(true);
 assert.equal(alert.hidden,true,'normal floating brief is still the only warning when Bag is closed');
 gameWindow.explorationAction({dataset:{explore:'bag'}});
 assert.equal(bag.classList.open,true);
 assert.equal(r.paused,false,'opening inventory does not freeze time or enemy AI');
 assert.equal(brief.textContent,'','R6.55 floating HUD brief still hides beneath inventory');
 assert.equal(alert.hidden,false);
 assert.equal(alert.dataset.state,'chase');
 assert.match(alert.textContent,/発見中.*退避.*進行中/);
 const once=writeCount;
 t.updateHUD(true);t.updateHUD(true);
 assert.equal(writeCount,once,'per-frame render does not repeat polite screen-reader announcement');
 guard.mode='search';guard.notice=0;guard.x+=400;
 guard.searchUntil=10;
 assert.equal(t.stealthSituation().mode,'search');
 t.updateHUD(true);
 assert.equal(alert.dataset.state,'search');
 assert.match(alert.textContent,/捜索中/);
 r.enemies=[];
 t.updateHUD(true);
 assert.equal(alert.hidden,true,'no warning claims an unseen guard when state becomes hidden');
 assert.equal(alert.textContent,'');
 gameWindow.explorationAction({dataset:{explore:'bag-close'}});
 assert.equal(bag.classList.open,false);
 assert.equal(alert.hidden,true);
 assert.equal(r.id,raidId);
 assert.equal(t.remaining(),clock,'UI-only observation does not advance game clock');
 assert.equal(saved.containers.length,t.snapshotRun().containers.length);
 assert.deepEqual(saved.loot,t.snapshotRun().loot);
 assert.deepEqual(saved.safeIds,t.snapshotRun().safeIds);
 assert.ok(enemyBefore.includes('"mode":"chase"'),'test started from a genuine restored guard mode');
 assert.ok(t.validCheckpoint(t.snapshotRun()));
});

test('R6.58 B1 inventory alert clears on pause and never leaks to old map versions',async()=>{
 let now=1_000_000;
 const {t,layout,basementLayout,dom,gameWindow}=await harness(()=>.73,{now:()=>now});
 t.startRun();const r=t.runRef(),id=r.id;
 r.basementKeyTaken=true;
 r.player.x=layout.basementEntrance.x;r.player.y=layout.basementEntrance.y;
 assert.equal(t.enterBasement(),true,'real authored underground transfer');
 assert.equal(r.undergroundEntered,true);
 r.enemies=[];r.pendingGuardPosts=[];
 r.player.x=basementLayout.start.x;r.player.y=basementLayout.start.y;
 const guard=t.restoreEnemy({x:r.player.x,y:r.player.y,
  homeX:r.player.x,homeY:r.player.y,kind:'normal',hp:92,
  mode:'chase',facingX:1,facingY:0,attackAt:999});
 r.enemies=[guard];
 assert.equal(t.stealthSituation().mode,'chase');
 const bag={classList:{open:false,
  contains(v){return v==='exp-bag-open'&&this.open},
  toggle(){this.open=!this.open;return this.open},
  remove(){this.open=false}
 }};
 const alert={textContent:'',hidden:true,dataset:{}};
 dom.set('exp-backpack',bag);dom.set('exp-bag-guard-alert',alert);
 const clock=t.remaining();
 gameWindow.explorationAction({dataset:{explore:'bag'}});
 assert.equal(alert.hidden,false);
 assert.match(alert.textContent,/発見中/);
 t.togglePause();
 assert.equal(r.paused,true,'pause closes inventory');
 assert.equal(bag.classList.open,false);
 assert.equal(alert.hidden,true,'no exposed warning under a paused inventory');
 assert.equal(t.remaining(),clock);
 const checkpoint=t.snapshotRun();
 assert.ok(t.validCheckpoint(checkpoint));
 t.togglePause();
 assert.equal(r.paused,false);
 assert.equal(r.id,id);
 assert.equal(alert.hidden,true,'inventory remains closed after resume');
 const old=r.mapVersion;
 r.mapVersion=4;
 assert.doesNotMatch(t.contents(),/id="exp-bag-guard-alert"/,'V4 has no new bag status');
 r.mapVersion=old;
 assert.equal(t.validCheckpoint(t.snapshotRun()),true);
 const page=read('index.html');
 assert.equal((page.match(/livebag=R6\.58/g)||[]).length,2,
  'CSS and JS must both bypass stale Safari responses');
});


// R6.59 CSS contract: the 44px close occupies its own grid column in
// mobile sticky inventory; headline/counter/live chase warning can wrap.
test('R6.59 sticky V5 mobile bag close remains top-right under narrow and zoomed text',()=>{
 const css=read('exploration.css');
 const patch=css.slice(css.indexOf('/* R6.59: bag close stays pinned'));
 assert.ok(patch.startsWith('/* R6.59:'));
 assert.match(css,/\.exp-backpack\.exp-bag-open \.exp-bag-title\{\s*position:sticky;top:0;z-index:3/);
 assert.match(patch,/@media \(max-width:1100px\)/);
 assert.match(patch,/\.exp-backpack\.exp-bag-open \.exp-bag-title\{\s*display:grid!important;/);
 assert.match(patch,/grid-template-columns:minmax\(0,1fr\) 72px!important;/);
 assert.match(patch,/grid-template-areas:"heading close" "count close" "alert alert"!important;/);
 assert.match(patch,/\.exp-bag-title>strong\{[^}]*grid-area:heading!important;[^}]*overflow-wrap:anywhere!important/s);
 assert.match(patch,/\.exp-bag-title>span\{[^}]*grid-area:count!important;[^}]*white-space:normal!important;[^}]*overflow-wrap:anywhere!important/s);
 assert.match(patch,/\.exp-bag-title>\.exp-bag-close\{[^}]*grid-area:close!important;[^}]*width:72px!important;min-width:72px!important;min-height:44px!important/s);
 assert.match(patch,/\.exp-bag-title>\.exp-bag-guard-alert:not\(\[hidden\]\)\{[^}]*grid-area:alert!important;[^}]*white-space:normal!important;[^}]*overflow-wrap:anywhere!important/s);
 assert.doesNotMatch(patch,/\.exp-v5-bottomdock|#exp-stick-zone|\.exp-v5-toprail|\.exp-map-v5-card/);
 for(const width of [320,360,390,430,844]){
  const titleColumn=width-2*8-2*10-72-8; // CSS arithmetic, not browser measurement
  assert.ok(titleColumn>180,'wrapping column remains at '+width+' CSS px');
 }
 const js=read('exploration.js');
 const head=js.slice(js.indexOf('class="exp-bag-title"'),js.indexOf('id="exp-weight-meter"'));
 assert.ok(head.indexOf('exp-bag-close')>=0&&head.indexOf('exp-bag-close')<head.indexOf('exp-bag-guard-alert'));
 const html=read('index.html');
 assert.equal((html.match(/bagclose=R6\.59/g)||[]).length,1);
 assert.equal((html.match(/livebag=R6\.58/g)||[]).length,2);
});


test('R6.59 live chase warning stays open across Safari bag rotation and clears on close',async()=>{
 let now=1_000_000;
 const {t,dom,gameWindow,windowEvents,rafQueue}=await harness(()=>.31,{now:()=>now});
 t.startRun();const r=t.runRef(),raidId=r.id;
 r.enemies=[];r.pendingGuardPosts=[];
 const guard=t.restoreEnemy({x:r.player.x,y:r.player.y,
  homeX:r.player.x,homeY:r.player.y,kind:'normal',hp:92,
  mode:'chase',facingX:1,facingY:0,attackAt:999});
 r.enemies=[guard];assert.equal(t.stealthSituation().mode,'chase');
 let viewport={w:390,h:844,top:50,bottom:110};
 const rail={getBoundingClientRect(){return {bottom:viewport.top}}};
 const dock={getBoundingClientRect(){return {top:viewport.h-viewport.bottom}}};
 const shell={querySelector(x){return x==='.exp-v5-toprail'?rail:x==='.exp-v5-bottomdock'?dock:null},
  getBoundingClientRect(){return {top:0,bottom:viewport.h}},
  style:{getPropertyValue(){return ''},setProperty(){}}};
 const canvas={getBoundingClientRect(){return {width:viewport.w,height:viewport.h}},width:0,height:0};
 dom.set('.exp-shell.exp-playing.exp-v5-layout',shell);dom.set('exp-field',canvas);
 const bag={classList:{open:false,
  contains(x){return x==='exp-bag-open'&&this.open},
  toggle(x){if(x==='exp-bag-open')this.open=!this.open;return this.open},
  remove(x){if(x==='exp-bag-open')this.open=false}},
  scrollWidth:330,clientWidth:330,scrollLeft:0,
  scrollTop:860,scrollHeight:1400,clientHeight:480};
 const alert={hidden:true,dataset:{state:'hidden'},textContent:''};
 dom.set('exp-backpack',bag);dom.set('exp-bag-guard-alert',alert);
 const saved=t.snapshotRun(),clock=t.remaining();
 gameWindow.explorationAction({dataset:{explore:'bag'}});
 assert.equal(bag.classList.open,true);
 assert.equal(alert.hidden,false);assert.equal(alert.dataset.state,'chase');
 viewport={w:844,h:390,top:48,bottom:75};
 bag.scrollHeight=1060;bag.clientHeight=350;
 windowEvents.get('orientationchange')();
 assert.equal(bag.scrollTop,710,'bag scroll clamps to landscape');
 assert.equal(canvas.width,844);
 assert.equal(alert.hidden,false,'real chase still shown');
 assert.equal(rafQueue.length,1);
 bag.clientHeight=480;rafQueue.shift()();
 assert.equal(bag.scrollTop,580,'second Safari viewport pass clamps scroll');
 assert.equal(alert.hidden,false);
 gameWindow.explorationAction({dataset:{explore:'bag-close'}});
 assert.equal(bag.classList.open,false);
 assert.equal(alert.hidden,true);
 assert.equal(r.paused,false);assert.equal(r.id,raidId);
 assert.equal(t.remaining(),clock);
 const after=t.snapshotRun();delete saved.savedAt;delete after.savedAt;
 assert.deepEqual(after,saved,'CSS-only layout must not change the raid');
 assert.ok(t.validCheckpoint(t.snapshotRun()));
});


// R6.60: CSS/source audit, not a real Safari focus screenshot.
test('R6.60 V5 bag close has an explicit keyboard focus ring and fresh mobile assets',()=>{
 const css=read('exploration.css');
 const focusStart=css.indexOf('/* R6.60: Focus indicator');
 const patch=css.slice(focusStart,css.indexOf('}',focusStart)+1);
 assert.ok(patch.startsWith('/* R6.60:'),'explicit V5 keyboard ring exists');
 assert.ok(patch.includes('.exp-shell.exp-v5-layout .exp-bag-close:focus-visible{'));
 assert.ok(patch.includes('outline:3px solid #ffdfa4;outline-offset:2px;'));
 assert.doesNotMatch(patch,/\.exp-v5-bottomdock|#exp-stick-zone|\.exp-v5-toprail/,
  'focus styling may not change gameplay touch targets');
 const html=read('index.html');
 assert.equal((html.match(/bagfocus=R6\.60/g)||[]).length,2,
  'Safari must reload both the changed CSS and the changed JS');
 const js=read('exploration.js');
 assert.ok(js.includes("button?.matches?.(':focus-visible')===true"),'keyboard modality is checked');
 assert.ok(js.includes("bag.querySelector?.('.exp-bag-close')?.focus?.({preventScroll:true})"),
  'opening via keyboard moves focus to accessible close without scrolling');
});

test('R6.60 keyboard opens V5 bag onto close, touch leaves focus alone and Escape returns to trigger',async()=>{
 let now=1_000_000;
 const {t,dom,gameWindow,documentEvents}=await harness(()=>.31,{now:()=>now});
 t.startRun();const r=t.runRef(),id=r.id;
 const attrs={};let keyboard=true,closeFocus=0,triggerFocus=0,closeOptions=null;
 const opener={dataset:{explore:'bag'},textContent:'',
  setAttribute(k,v){attrs[k]=v},
  matches(selector){assert.equal(selector,':focus-visible');return keyboard},
  focus(){triggerFocus++}};
 const close={focus(opts){closeFocus++;closeOptions=opts}};
 const bag={classList:{open:false,
  contains(k){return k==='exp-bag-open'&&this.open},
  toggle(){this.open=!this.open;return this.open},
  remove(){this.open=false}},
  querySelector(sel){assert.equal(sel,'.exp-bag-close');return close}};
 dom.set('exp-bag-button',opener);dom.set('exp-backpack',bag);
 const saved=t.snapshotRun(),clock=t.remaining();
 gameWindow.explorationAction(opener);
 assert.equal(bag.classList.open,true);
 assert.equal(attrs['aria-expanded'],'true');
 assert.equal(closeFocus,1,'keyboard entry focuses the reachable close button');
 assert.deepEqual(closeOptions,{preventScroll:true},'do not jump the bag scroll');
 documentEvents.get('keydown')({key:'Escape',target:{tagName:'BUTTON'},preventDefault(){}});
 assert.equal(bag.classList.open,false);
 assert.equal(attrs['aria-expanded'],'false');
 assert.equal(triggerFocus,1,'Escape restores opener as before');
 keyboard=false;
 gameWindow.explorationAction(opener);
 assert.equal(bag.classList.open,true);
 assert.equal(closeFocus,1,'finger opening must not steal focus');
 gameWindow.explorationAction({dataset:{explore:'bag-close'}});
 assert.equal(bag.classList.open,false);
 assert.equal(triggerFocus,2,'closing with button restores opener');
 assert.equal(r.paused,false);assert.equal(r.id,id);
 assert.equal(t.remaining(),clock);
 const after=t.snapshotRun();delete saved.savedAt;delete after.savedAt;
 assert.deepEqual(after,saved,'focus-only changes do not alter loot, guards, timer or save');
 assert.ok(t.validCheckpoint(t.snapshotRun()));
});


// R6.61: This reads real V5 decision logic with restored guard states, but
// is a fixed policy fixture, not an empirical human extraction/survival test.
test('R6.61 nearby searching patrol makes optional exploration cautious; distant patrol does not',async()=>{
 let now=1_000_000;
 const {t,layout}=await harness(()=>.23,{now:()=>now});
 t.startRun();const r=t.runRef(),raidId=r.id;
 r.enemies=[];r.pendingGuardPosts=[];
 r.player.x=layout.start.x;r.player.y=layout.start.y;
 const guard=t.restoreEnemy({x:r.player.x+120,y:r.player.y,
  homeX:r.player.x+120,homeY:r.player.y,kind:'normal',hp:92,
  mode:'search',facingX:1,facingY:0,attackAt:999,searchUntil:20});
 r.enemies=[guard];
 const saved=t.snapshotRun(),time=t.remaining();
 const near=t.v5ExtractionDecision(),nearHTML=t.v5ExtractionDecisionHTML();
 assert.equal(near.timePhase,'explore');
 assert.equal(near.observed.searching,true);
 assert.equal(near.observed.engaged,false);
 assert.equal(near.phase,'consider');
 assert.match(nearHTML,/data-phase="consider"/);
 assert.match(nearHTML,/data-alert="searching"/);
 assert.match(nearHTML,/近くに捜索中の警備/);
 assert.doesNotMatch(nearHTML,/近くで警備が警戒・追跡中|生還確率/);
 guard.x=r.player.x+260;
 const far=t.v5ExtractionDecision();
 assert.equal(far.observed.searching,false,'search outside 240px is not immediate pressure');
 assert.equal(far.phase,far.timePhase,'distant guards do not change optional exploration');
 guard.x=r.player.x+120;
 const buffer=near.planningWindow;
 assert.ok(buffer>30&&buffer<280,'valid 1F return buffer for marginal decision');
 now+=(300-(buffer+20))*1000;
 const marginal=t.v5ExtractionDecision();
 assert.equal(marginal.timePhase,'consider');
 assert.equal(marginal.phase,'consider','search alone must not escalate to forced return');
 const oldSealed=r.vaultSealed,oldHatch=r.vaultHatchUsed;
 r.vaultSealed=true;r.vaultHatchUsed=false;
 const blocked=t.v5ExtractionDecision();
 assert.equal(blocked.phase,'hatch','sealed-vault exit priority remains unchanged');
 assert.equal(blocked.lowerBound,null);
 r.vaultSealed=oldSealed;r.vaultHatchUsed=oldHatch;
 assert.equal(r.id,raidId);
 assert.ok(t.remaining()<time);
 const after=t.snapshotRun();
 // The test deliberately advances the wall clock to inspect a time-margin
 // boundary, so elapsed/remaining are expected to change here.
 for(const field of ['savedAt','elapsedSeconds','remaining']){
  delete saved[field];delete after[field];
 }
 assert.deepEqual(after,saved,'read-only advisory never changes guarded loot, patrol or checkpoint');
 assert.ok(t.validCheckpoint(t.snapshotRun()));
 r.mapVersion=4;
 assert.equal(t.v5ExtractionDecision(),null,'older V4 is not affected');
});


// R6.62 decision fork: two policies face the SAME pre-rolled caches, Tiled
// corridors, active guard phases and 1F/B1 clock, with no teleport, reroll,
// fabricated enemy, immunity, artificial heavy inventory or new save field.
// "More loot" is not automatically better: compare returned (not just picked)
// sealed rewards, danger, elapsed time and failures. A scripted no-dodge bot
// under two fixed RNG samples is NOT a human survival-rate estimate.
async function r662AuditFork(floor,seed,choice,clockAtFork=null,phaseWaitSeconds=0){
 let now=1_000_000;
 const {t,layout,basementLayout,state,received,gameWindow}=await harness(()=>seed,{now:()=>now});
 const advance=ms=>{now+=ms};
 t.startRun();
 const r=t.runRef(),raidId=r.id;
 const log={floor,seed,choice,phaseWaitSeconds,phaseWaitAlertSeconds:0,phaseWaitNearSeconds:0,
  legs:[],startLootCount:0,optionalLootCount:0,
  optionalBlocked:false,postForkSeconds:0,postForkAlertSeconds:0,postForkHits:0,
  finalStatus:'pending',received:0,receivedValue:0};
 let cursor=layout.start,world=layout;
 const walk=(destination,label)=>{
  const path=r617Path(world,cursor,destination);
  const move=r619MeasureReturn(t,world,path,advance);
  log.legs.push({label,tiles:path.length-1,...move});
  if(move.completed)cursor=destination;
  return move;
 };
 const collect=(destination,label)=>{
  assert.equal(r.status,'playing',label+' must start alive');
  t.openContainer();
  if(!r.paused){log.optionalBlocked=true;return 0}
  const box=r.containers.find(x=>x.id===r.lootOpenId);
  assert.equal(box?.id,destination.id,'only the physically reached sealed cache opens');
  const sealed=box.contents.map(x=>({id:x.id,q:x.q}));
  assert.ok(sealed.length>0,'real seeded sealed reward is nonempty');
  const existing=r.loot.length;
  const sameCacheBefore=JSON.stringify(box.contents);
  t.takeAllContainerItems({dataset:{container:box.id,revision:String(r.lootOpenRevision||0)}});
  assert.equal(JSON.stringify(sealed),sameCacheBefore,
   'this run does not replace or reroll the pre-sealed rewards');
  assert.deepEqual(r.loot.slice(existing).map(x=>({id:x.id,q:x.q})),sealed);
  assert.equal(box.contents.length,0,'claimed sealed items cannot duplicate');
  t.closeContainer();
  assert.equal(r.paused,false);
  return sealed.length;
 };
 // R6.63: Spend ACTIVE play time at the real pickup position, with guard
 // ticks/collision enabled, rather than merely jumping the Date clock. This
 // advances patrol phases but neither edits enemy coordinates nor unseals
 // any loot. Delays begin only after guards have had real route exposure.
 const phaseWait=worldLabel=>{
  assert.ok(phaseWaitSeconds>=0&&phaseWaitSeconds<=12&&phaseWaitSeconds*25===
   Math.round(phaseWaitSeconds*25));
  const frames=phaseWaitSeconds*25;
  let alerts=0,near=0;
  for(let i=0;i<frames&&r.status==='playing';i++){
   r.joy={x:0,y:0};r.steer={x:0,y:0};
   advance(40);t.tick(.04);
   if(r.enemies.some(e=>['alert','chase','windup','recover'].includes(e.mode)))alerts++;
   if(r.enemies.some(e=>Math.hypot(e.x-r.player.x,e.y-r.player.y)<180))near++;
  }
  log.phaseWaitAlertSeconds=+(alerts*.04).toFixed(2);
  log.phaseWaitNearSeconds=+(near*.04).toFixed(2);
  log.phaseWaitPoint=worldLabel;
  return r.status==='playing';
 };
 const first=layout.authoredContainers.find(x=>x.id==='tiled-loot-8');
 assert.ok(first,'use the actual 1F initial crate');
 assert.equal(walk(first,'1F first crate').completed,true);
 collect(first,'1F first crate');
 assert.ok(r.loot.length>0);
 if(floor==='B1'){
  const surfaceExtra=layout.authoredContainers.find(x=>x.id==='tiled-loot-3');
  assert.equal(walk(surfaceExtra,'1F second crate').completed,true);
  collect(surfaceExtra,'1F second crate');
  assert.equal(walk(layout.basementKey,'1F card key').completed,true);
  assert.equal(t.useBasementInteraction(),true);
  assert.equal(r.basementKeyTaken,true);
  assert.equal(walk(layout.basementEntrance,'1F basement stairs').completed,true);
  const beforeEntry=t.remaining();
  assert.equal(t.useBasementInteraction(),true,'use the real one-way underground entrance');
  assert.equal(r.undergroundEntered,true);
  assert.equal(r.duration,420);
  assert.ok(Math.abs(t.remaining()-beforeEntry-120)<.1,'one basement time extension');
  world=basementLayout;cursor=basementLayout.start;
  const deep=basementLayout.authoredContainers.find(x=>x.id==='tiled-loot-10');
  assert.ok(deep&&deep.tier==='ultra');
  assert.equal(walk(deep,'B1 deep U08').completed,true);
  collect(deep,'B1 deep U08');
  assert.equal(r.stats.weightLimit,12);
  // The same real loot management is used BEFORE either decision fork.
  // Secure the lightest actual item and manually shed unprotected weight
  // only if needed, exactly as in prior real-return tests.
  t.togglePause();assert.equal(r.paused,true);
  const keep=r.loot.reduce((a,b)=>t.weightTenths(a.id)<=t.weightTenths(b.id)?a:b);
  gameWindow.explorationAction({dataset:{explore:'protect',
   i:String(r.loot.findIndex(x=>x.tid===keep.tid)),tid:String(keep.tid)}});
  assert.ok(r.safeIds.includes(keep.tid));
  let dropped=0;
  while(t.v5CargoRisk().pct<85){
   const candidate=r.loot.filter(x=>!r.safeIds.includes(x.tid))
    .sort((a,b)=>t.weightTenths(b.id)-t.weightTenths(a.id))[0];
   assert.ok(candidate,'real unsecured cargo available to lighten B1 load');
   const i=r.loot.findIndex(x=>x.tid===candidate.tid);
   const button={dataset:{explore:'drop',i:String(i),tid:String(candidate.tid)},
    textContent:'捨てる',setAttribute(){}};
   gameWindow.explorationAction(button);
   assert.ok(r.loot.some(x=>x.tid===candidate.tid),'discard first asks for confirmation');
   gameWindow.explorationAction(button);
   assert.ok(!r.loot.some(x=>x.tid===candidate.tid),'second tap actually discards');
   dropped++;assert.ok(dropped<12);
  }
  log.beforeForkDiscard=dropped;
  t.togglePause();assert.equal(r.paused,false);
 }
 // Optional deadline stress: artificially shorten only the already-running
 // clock AT the identical fork, without a patrol/physics tick. This isolates
 // the time trade-off; it is NOT a naturally elapsed 5/7-minute human run.
 if(clockAtFork!==null){
  assert.ok(clockAtFork>0&&clockAtFork<t.remaining());
  now+=(t.remaining()-clockAtFork)*1000;
 }
 // R6.63: Guard posts often activate only when approached. Advance live
 // guards AFTER the shared real pickup instead of waiting at a distant
 // start where no relevant posts have activated yet.
 if(phaseWaitSeconds>0&&!phaseWait(floor==='B1'?'B1 U08 pickup':'1F first crate pickup')){
  // R6.63: A guard killing an exposed player BEFORE the decision is a
  // meaningful observed result. Both choices share this identical failure
  // and no fictional "return" or "extra" decision takes place.
  assert.equal(r.status,'lost');
  assert.equal(state.exploreLastResult?.status,'lost');
  log.preForkLost=true;
  log.finalStatus='lost';
  log.received=received.length;
  log.receivedValue=received.reduce((sum,row)=>sum+t.lootBaseValue(row),0);
  assert.equal(r.id,raidId);
  const count=received.length;t.bank();
  assert.equal(received.length,count,'pre-decision loss may not pay twice');
  return log;
 }
 const forkSnapshot=t.snapshotRun();
 assert.ok(t.validCheckpoint(forkSnapshot));
 const decision=t.v5ExtractionDecision();
 // R6.72: the exact same authentic fork must get the same TIME-only
 // return verdict in the live HUD and paused decision, regardless of
 // nearby guard pressure or how much loot is protected.
 const liveRisk=t.v5ReturnRisk();
 assert.equal(liveRisk.planningWindow,decision.planningWindow,
  'same Tiled/straight distance and cargo must produce one return window');
 assert.equal(liveRisk.urgent,decision.timePhase==='return',
  'live return hint and time-only pause verdict must agree at the real fork');
 const basis={
  loot:r.loot.map(x=>({id:x.id,q:x.q,tid:x.tid})),
  safe:[...r.safeIds],
  sealed:r.containers.map(x=>({id:x.id,contents:x.contents.map(v=>({id:v.id,q:v.q}))})),
  guards:r.enemies.map(x=>({kind:x.kind,mode:x.mode,x:+x.x.toFixed(2),y:+x.y.toFixed(2)})),
  remaining:+t.remaining().toFixed(2),
  cargoPct:t.v5CargoRisk().pct,phase:decision?.phase,timePhase:decision?.timePhase,
  duration:r.duration
 };
 log.fork=basis;
 log.startLootCount=r.loot.length;
 const preForkLegs=log.legs.length;
 const optional=floor==='B1'?
  basementLayout.authoredContainers.find(x=>x.id==='tiled-loot-11'):
  layout.authoredContainers.find(x=>x.id==='tiled-loot-3');
 assert.ok(optional,'optional authored cache exists');
 // Compare Tiled shortest-cell travel from this SAME fork, ignoring enemies.
 const direct=r617Path(world,cursor,world.fixedExit).length-1;
 const via=r617Path(world,cursor,optional).length-1+
  r617Path(world,optional,world.fixedExit).length-1;
 assert.ok(via>direct,'genuine extra pickup entails a longer walking route');
 log.plannedDirectTiles=direct;
 log.plannedViaTiles=via;
 if(choice==='extra'){
  const approached=walk(optional,'optional cache');
  if(approached.completed&&r.status==='playing'){
   log.optionalLootCount=collect(optional,'optional cache');
   if(log.optionalBlocked)assert.equal(log.optionalLootCount,0);
  }
 }
 if(r.status==='playing'){
  const arrived=walk(world.fixedExit,'exit');
  if(arrived.completed){
   assert.ok(t.remaining()>0,'active raid time remains at the escape interaction');
   const owned=r.loot.map(x=>({id:x.id,q:x.q}));
   t.bank();
   assert.equal(state.exploreLastResult?.status,'escaped');
   assert.deepEqual(received.map(x=>({id:x.id,q:x.q})),owned,
    'bank may pay only loot retained at the actual exit');
   t.bank();assert.equal(received.length,owned.length,'bank cannot duplicate rewards');
  }
 }
 log.finalStatus=state.exploreLastResult?.status||(r.status==='playing'?'unsettled':r.status);
 log.received=received.length;
 log.receivedValue=received.reduce((sum,row)=>sum+t.lootBaseValue(row),0);
 log.heldCount=r.loot.length;
 log.endCargoPct=t.v5CargoRisk().pct;
 log.postForkSeconds=+(log.legs.slice(preForkLegs)
  .reduce((sum,x)=>sum+x.seconds,0)).toFixed(2);
 log.postForkAlertSeconds=+(log.legs.slice(preForkLegs)
  .reduce((sum,x)=>sum+x.alertSeconds,0)).toFixed(2);
 log.postForkHits=log.legs.slice(preForkLegs).reduce((sum,x)=>sum+x.hits,0);
 log.postForkReachedTiles=log.legs.slice(preForkLegs).reduce((sum,x)=>sum+x.reached,0);
 log.timeLeft=Math.round(t.remaining());
 log.raidIdUnchanged=r.id===raidId;
 assert.equal(log.raidIdUnchanged,true);
 if(r.status==='playing')assert.ok(t.validCheckpoint(t.snapshotRun()));
 assert.ok(log.postForkReachedTiles>0||log.finalStatus==='lost',
  'choice follows real guarded movement or an actual defeat');
 return log;
}

test('R6.62 1F same-seed first-cache decision: bank now vs risk another sealed crate',async tctx=>{
 const rows=[];
 for(const seed of [.23,.73]){
  for(const choice of ['return','extra'])rows.push(await r662AuditFork('1F',seed,choice));
  const [direct,extra]=rows.slice(-2);
  assert.deepEqual(extra.fork,direct.fork,'both alternatives begin with identical loot, guards, clock and decision');
  assert.ok(extra.plannedViaTiles>direct.plannedDirectTiles);
  assert.equal(direct.optionalLootCount,0,'early return never opens the extra crate');
  assert.equal(direct.finalStatus,'escaped','the baseline route reaches a real exit');
  assert.ok(['escaped','lost','unsettled'].includes(extra.finalStatus));
  if(extra.finalStatus==='escaped'&&extra.optionalLootCount>0){
   assert.ok(extra.received>=direct.received,'the extra cache adds held sealed loot on success');
   assert.ok(extra.receivedValue>=direct.receivedValue,'extra successful loot cannot reduce received base value');
  }
 }
 assert.equal(rows.length,4);
 assert.ok(rows.some(x=>x.legs.some(l=>l.alertSeconds>0)),
  'normal world patrols must meaningfully run in at least one 1F branch');
 tctx.diagnostic('R6.62 real 1F return-or-loot decision: '+JSON.stringify(rows));
});

test('R6.62 B1 same-seed U08 decision: leave now vs U09 near-exit detour',async tctx=>{
 const rows=[];
 for(const seed of [.23,.73]){
  for(const choice of ['return','extra'])rows.push(await r662AuditFork('B1',seed,choice));
  const [direct,extra]=rows.slice(-2);
  assert.deepEqual(extra.fork,direct.fork,'the U08 fork must start with identical pre-rolled cargo, guards and time');
  assert.ok(direct.fork.safe.length>0,'real protected pouch survives both policies');
  assert.equal(direct.fork.duration,420,'B1 extra 120s is counted only once');
  assert.equal(direct.optionalLootCount,0);
  assert.ok(extra.plannedViaTiles>direct.plannedDirectTiles);
  assert.ok(extra.plannedViaTiles-direct.plannedDirectTiles>=6,
   'U09 detour must involve meaningful additional walking');
  assert.equal(direct.finalStatus,'escaped','the real lightened U08 haul can return directly');
  assert.ok(['escaped','lost','unsettled'].includes(extra.finalStatus));
  if(extra.finalStatus==='escaped'&&extra.optionalLootCount>0){
   assert.ok(extra.received>=direct.received,'successful extra pickup increases banked item count');
   assert.ok(extra.receivedValue>=direct.receivedValue,'the reserve cannot reduce the already-held sale basis');
  }
 }
 assert.equal(rows.length,4);
 assert.ok(rows.some(x=>x.legs.some(l=>l.alertSeconds>0)),
  'active B1 security must be present; this is not a no-enemy geometry trial');
 tctx.diagnostic('R6.62 real B1 U08 vs optional U09: '+JSON.stringify(rows));
});


// R6.62: Artificial late-decision clock boundary. All movement after the
// fork still uses the SAME physical Tiled corridors, active guards, real
// sealed rewards and settlement. We deliberately move Date without moving
// guards before the fork: results isolate clock pressure, NOT a real route
// someone safely survived for ~5 minutes.
test('R6.62 late-clock 1F fork loses optional loot but permits immediate extraction',async tctx=>{
 const rows=[];
 for(const seed of [.23,.73]){
  const direct=await r662AuditFork('1F',seed,'return',28);
  const extra=await r662AuditFork('1F',seed,'extra',28);
  assert.deepEqual(direct.fork,extra.fork);
  assert.equal(direct.fork.phase,'return','time-limited HUD tells player to prioritize extraction');
  assert.equal(direct.finalStatus,'escaped');
  assert.equal(extra.finalStatus,'lost','additional crate uses too much of a 28-second deadline');
  assert.ok(extra.optionalLootCount>0,'late branch really attempted to earn more sealed loot');
  assert.equal(extra.received,0,'unprotected loot is genuinely lost on timeout');
  assert.ok(direct.receivedValue>extra.receivedValue);
  rows.push({seed,limit:28,direct:{time:direct.postForkSeconds,receivedValue:direct.receivedValue,
   status:direct.finalStatus},extra:{time:extra.postForkSeconds,receivedValue:extra.receivedValue,
    picked:extra.optionalLootCount,status:extra.finalStatus}});
 }
 tctx.diagnostic('R6.62 artificial 1F late-clock stress: '+JSON.stringify(rows));
});

test('R6.62 late-clock B1 fork may bank the U09 bonus or lose it despite protecting one item',async tctx=>{
 const rows=[];
 for(const seed of [.23,.73]){
  const direct=await r662AuditFork('B1',seed,'return',20);
  const extra=await r662AuditFork('B1',seed,'extra',20);
  assert.deepEqual(direct.fork,extra.fork);
  assert.equal(direct.fork.phase,'return','short time urges early extraction');
  assert.equal(direct.fork.safe.length,1,'pre-fork protected pouch exists in actual gameplay');
  assert.equal(direct.finalStatus,'escaped');
  assert.ok(extra.optionalLootCount>0,'the bot really opened optional U09 before the final escape attempt');
  if(seed===.23){
   assert.equal(extra.finalStatus,'escaped','short 1-item optional pickup can barely bank on this fixed seed');
   assert.ok(extra.receivedValue>direct.receivedValue);
  }else{
   assert.equal(extra.finalStatus,'lost','heavier 3-item detour times out after U09 at 20 seconds');
   assert.equal(extra.received,1,'defeat retains only the legitimately protected item');
   assert.ok(direct.receivedValue>extra.receivedValue,'early return preserves the full real sealed haul');
  }
  rows.push({seed,limit:20,direct:{time:direct.postForkSeconds,receivedValue:direct.receivedValue,
   status:direct.finalStatus},extra:{time:extra.postForkSeconds,receivedValue:extra.receivedValue,
    picked:extra.optionalLootCount,status:extra.finalStatus}});
 }
 tctx.diagnostic('R6.62 artificial B1 late-clock stress: '+JSON.stringify(rows));
});


// R6.63: R6.62's same-seed fork is repeated with actual patrol ticks at
// the start of the selected floor, not an artificial clock jump. The patrol
// phase is a controlled *schedule offset*, NOT a randomized player survival
// rate. Real walls/guard modes/loot/exit remain authoritative. No enemy is
// disabled, fabricated, teleported or made invulnerable.
test('R6.63 active patrol schedule changes return-vs-extra risk on actual 1F/B1 routes',async tctx=>{
 const readings=[];
 for(const floor of ['1F','B1']){
  for(const seed of [.23,.73]){
   for(const delay of [0,1,2]){
    const direct=await r662AuditFork(floor,seed,'return',null,delay);
    const extra=await r662AuditFork(floor,seed,'extra',null,delay);
    assert.equal(Boolean(extra.preForkLost),Boolean(direct.preForkLost),
     'before a choice is available, the same guard state must produce the same loss');
    if(direct.preForkLost){
     assert.equal(direct.finalStatus,'lost');
     assert.equal(extra.finalStatus,'lost');
     assert.equal(direct.receivedValue,extra.receivedValue);
     readings.push({floor,seed,patrolDelay:delay,preForkLost:true,
      phaseWaitAlertSeconds:direct.phaseWaitAlertSeconds,
      phaseWaitNearSeconds:direct.phaseWaitNearSeconds,
      receivedValue:direct.receivedValue});
     continue;
    }
    assert.deepEqual(extra.fork,direct.fork,
     'both choices must branch with exactly the same patrol state, clock, cargo, and sealed loot');
    assert.equal(direct.phaseWaitSeconds,delay);
    assert.equal(extra.phaseWaitSeconds,delay);
    assert.equal(direct.raidIdUnchanged,true);
    assert.equal(extra.raidIdUnchanged,true);
    assert.ok(direct.fork.remaining<= (floor==='B1'?420:300)-delay,
     'real active wait must subtract elapsed raid seconds');
    assert.ok(extra.plannedViaTiles>direct.plannedDirectTiles);
    assert.equal(direct.optionalLootCount,0);
    assert.ok(['escaped','lost'].includes(direct.finalStatus));
    assert.ok(['escaped','lost'].includes(extra.finalStatus));
    if(extra.finalStatus==='escaped'&&extra.optionalLootCount>0&&direct.finalStatus==='escaped')
     assert.ok(extra.receivedValue>=direct.receivedValue,
      'successful additional real loot cannot reduce returned sealed base value');
    readings.push({floor,seed,patrolDelay:delay,
     fork:{remaining:direct.fork.remaining,phase:direct.fork.phase,
      enemies:direct.fork.guards,items:direct.fork.loot.length},
     direct:{status:direct.finalStatus,seconds:direct.postForkSeconds,
      alertSeconds:direct.postForkAlertSeconds,hits:direct.postForkHits,
      receivedValue:direct.receivedValue},
     extra:{status:extra.finalStatus,seconds:extra.postForkSeconds,
      alertSeconds:extra.postForkAlertSeconds,hits:extra.postForkHits,
      receivedValue:extra.receivedValue,picked:extra.optionalLootCount,
      blocked:extra.optionalBlocked},
     waitAlertSeconds:direct.phaseWaitAlertSeconds});
   }
   const phases=readings.filter(x=>x.floor===floor&&x.seed===seed);
   assert.equal(phases.length,3);
   const survived=phases.filter(x=>x.fork);
   assert.ok(survived.length>=1,'the zero-delay baseline reaches a decision');
   assert.ok(new Set(survived.map(x=>x.fork.remaining)).size>=2||
    phases.some(x=>x.preForkLost),'patrol waiting costs real game time or kills before the choice');
   assert.ok(new Set(survived.map(x=>JSON.stringify(x.fork.enemies))).size>=2||
    phases.some(x=>x.preForkLost),
    'waiting must change live guard state or demonstrate a real pre-choice guard defeat');
  }
 }
 assert.equal(readings.length,12,'two floors, two sealed seeds, three live patrol phases');
 assert.ok(readings.some(x=>x.direct?.alertSeconds>0||x.extra?.alertSeconds>0),
  'live AI guards must meaningfully warn during at least one return route');
 const b1=readings.filter(x=>x.floor==='B1');
 assert.ok(b1.some(x=>x.preForkLost),
  'R6.63 fixed patrol timing must expose genuine guards capable of defeating a stationary U08 looter');
 assert.ok(b1.some(x=>!x.preForkLost&&x.direct.status==='lost'),
  'a player who survives U08 waiting can still lose during the escape');
 assert.ok(b1.some(x=>x.direct?.status==='escaped'&&x.extra?.status==='escaped'),
  'the same deep loot route must also permit escape if the patrol phase differs');
 assert.ok(readings.some(x=>x.floor==='1F'&&x.direct?.status==='escaped'),
  'surface baseline should remain independently executable');
 tctx.diagnostic('R6.63 real 1F/B1 guard-phase decision matrix: '+JSON.stringify(readings));
});


// R6.64: UI-only context regression. The fixed Tiled B1 source of truth
// determines whether the red-gold room is nearby. Player placement here
// isolates read-only pause advice; the R6.53 test above separately walks the
// full authentic route under live AI and verifies cover-vs-exposure outcomes.
test('R6.64 U08 pause warning appears after genuine pickup, disappears away, never alters V4 or save',async()=>{
 let now=1_000_000;
 const {t,layout,basementLayout,state}=await harness(()=>.23,{now:()=>now});
 t.startRun();
 const r=t.runRef(),raidId=r.id;
 assert.doesNotMatch(t.v5ExtractionDecisionHTML(),/data-alert="u08-hold"/,
  'surface-level pause must not suggest the B1 special storage is nearby');
 r.player.x=layout.basementKey.x;r.player.y=layout.basementKey.y;
 assert.equal(t.useBasementInteraction(),true);
 r.player.x=layout.basementEntrance.x;r.player.y=layout.basementEntrance.y;
 assert.equal(t.useBasementInteraction(),true);
 assert.equal(r.undergroundEntered,true);
 const special=basementLayout.authoredContainers.find(c=>c.id==='tiled-loot-10');
 assert.ok(special&&special.tier==='ultra');
 r.player.x=special.x;r.player.y=special.y; // isolate advisory position only
 assert.doesNotMatch(t.v5ExtractionDecisionHTML(),/data-alert="u08-hold"/,
  'mere proximity before opening U08 must not trigger the warning');
 t.openContainer();
 assert.ok(r.paused&&r.lootOpenId===special.id);
 const box=r.containers.find(c=>c.id===special.id);
 const sealed=box.contents.map(x=>({id:x.id,q:x.q}));
 assert.ok(sealed.length>0);
 t.takeAllContainerItems({dataset:{container:box.id,revision:String(r.lootOpenRevision||0)}});
 assert.equal(box.contents.length,0);
 assert.deepEqual(r.loot.map(x=>({id:x.id,q:x.q})),sealed);
 t.closeContainer();
 assert.equal(r.paused,false);
 const before=t.snapshotRun(),remaining=t.remaining();
 assert.ok(t.validCheckpoint(before));
 const near=t.v5ExtractionDecisionHTML();
 assert.match(near,/data-alert="u08-hold"/);
 assert.match(near,/赤金物資の回収地点付近/);
 assert.match(near,/再開後はその場に長く留まらず/);
 assert.match(near,/壁の陰も安全を保証しません/);
 t.togglePause();
 assert.match(t.pausePanel(),/data-alert="u08-hold"/,
  'real paused inventory should include the existing decision-panel warning');
 t.togglePause();
 r.player.x=basementLayout.fixedExit.x;r.player.y=basementLayout.fixedExit.y;
 assert.ok(Math.hypot(special.x-r.player.x,special.y-r.player.y)>192);
 assert.doesNotMatch(t.v5ExtractionDecisionHTML(),/data-alert="u08-hold"/,
  'after leaving the collection tile, the context-specific note goes away');
 r.player.x=special.x;r.player.y=special.y;
 const after=t.snapshotRun();
 for(const key of ['savedAt']){delete before[key];delete after[key]}
 assert.deepEqual(after,before,
  'read-only pause advice and menu open/close never alter loot, clock, guards, or checkpoint');
 assert.equal(t.remaining(),remaining);
 assert.equal(r.id,raidId);
 assert.ok(t.validCheckpoint(t.snapshotRun()));
 r.mapVersion=4;
 assert.doesNotMatch(t.v5ExtractionDecisionHTML(),/u08-hold/,
  'legacy V4 is not given a B1 advice card');
 assert.ok(state.exploreLastResult==null,'read-only advice cannot settle or fabricate a run');
});


test('R6.64 cache bust serves the new pause warning JS without touching CSS or old game modes',()=>{
 const html=read('index.html'),script=html.match(/<script src="exploration\.js[^"]*"><\/script>/)?.[0];
 assert.ok(script,'the actual gameplay script is included');
 assert.match(script,/u08cover=R6\.64/,'iPhone Safari must request the new JS after update');
 assert.doesNotMatch(html.match(/exploration\.css[^"]*"/)?.[0]||'',/u08cover=R6\.64/,
  'no CSS style was changed, so it needs no unrelated cache suffix');
 assert.match(read('exploration.js'),/data-alert="u08-hold"/);
});


// R6.65: A real U08 chest closes directly to live guards; users should not
// need to open an unrelated pause menu to discover the documented risk.
// This is strictly a paused-view display audit, not an iPhone user test.
test('R6.65 chest resume is visible after actual U08 claim, hidden before and away',async()=>{
 let now=1_000_000;
 const {t,layout,basementLayout,state}=await harness(()=>.23,{now:()=>now});
 t.startRun();const r=t.runRef(),id=r.id;
 const surface=layout.authoredContainers.find(c=>c.id==='tiled-loot-8');
 r.player.x=surface.x;r.player.y=surface.y;
 t.openContainer();assert.equal(r.lootOpenId,surface.id);
 assert.doesNotMatch(t.pausePanel(),/data-alert="u08-resume"/,'1F chest is unaffected');
 t.closeContainer();
 r.player.x=layout.basementKey.x;r.player.y=layout.basementKey.y;
 assert.equal(t.useBasementInteraction(),true);
 r.player.x=layout.basementEntrance.x;r.player.y=layout.basementEntrance.y;
 assert.equal(t.useBasementInteraction(),true);
 assert.equal(r.undergroundEntered,true);
 const u08=basementLayout.authoredContainers.find(c=>c.id==='tiled-loot-10');
 r.player.x=u08.x;r.player.y=u08.y;
 t.openContainer();assert.equal(r.lootOpenId,u08.id);assert.equal(r.paused,true);
 const originalPanel=t.pausePanel();
 assert.doesNotMatch(originalPanel,/data-alert="u08-resume"/,'unopened U08 does not falsely claim pickup danger');
 const box=r.containers.find(c=>c.id===u08.id),loot=box.contents.map(v=>({id:v.id,q:v.q}));
 t.takeAllContainerItems({dataset:{container:box.id,revision:String(r.lootOpenRevision||0)}});
 assert.equal(box.opened,true);assert.ok(loot.length>0);
 assert.deepEqual(r.loot.map(v=>({id:v.id,q:v.q})),loot);
 const saved=t.snapshotRun(),clock=t.remaining(),guards=JSON.stringify(r.enemies);
 const warning=t.pausePanel();
 assert.match(warning,/<p class="exp-container-u08-resume" data-alert="u08-resume" role="note">/);
 assert.match(warning,/探索へ戻ると警備・時間も動きます/);
 assert.match(warning,/壁の陰も安全を保証しません/);
 assert.ok(warning.indexOf('data-alert="u08-resume"')>
  warning.indexOf('class="exp-container-footer"'),'warning follows the real loot inventory summary');
 assert.ok(warning.indexOf('data-alert="u08-resume"')<
  warning.indexOf('data-explore="loot-close"'),'warning is just before the actual resume button');
 assert.equal((warning.match(/data-explore="loot-close"/g)||[]).length,1,'never add another resume action');
 r.player.x=basementLayout.fixedExit.x;r.player.y=basementLayout.fixedExit.y;
 assert.doesNotMatch(t.pausePanel(),/data-alert="u08-resume"/,'distance outside U08 removes contextual chest warning');
 r.player.x=u08.x;r.player.y=u08.y;
 const v5=r.mapVersion;r.mapVersion=4;
 assert.doesNotMatch(t.pausePanel(),/data-alert="u08-resume"/,'old V4 checkpoint remains untouched');
 r.mapVersion=v5;
 const after=t.snapshotRun();delete saved.savedAt;delete after.savedAt;
 assert.deepEqual(after,saved,'reading the warning never modifies loot, security or checkpoint');
 assert.equal(JSON.stringify(r.enemies),guards);
 assert.equal(t.remaining(),clock,'paused warning adds no gameplay time');
 assert.equal(r.id,id);assert.ok(t.validCheckpoint(t.snapshotRun()));
 t.closeContainer();assert.equal(r.paused,false);
});

test('R6.65 mobile chest warning preserves one 49px resume control and refreshes Safari resources',()=>{
 const css=read('exploration.css'),html=read('index.html'),js=read('exploration.js');
 const freshCss=css.slice(css.indexOf('/* R6.65: a small, readable reminder'));
 assert.ok(freshCss.startsWith('/* R6.65:'));
 assert.match(freshCss,/\.exp-pause-layer \.exp-container-card \.exp-container-u08-resume\{/);
 assert.match(freshCss,/overflow-wrap:anywhere/);
 assert.match(css,/\.exp-pause-card \.exp-resume\{width:100%;min-height:49px/);
 assert.doesNotMatch(freshCss,/\.exp-v5-bottomdock|#exp-stick-zone|\.exp-v5-toprail/,
  'notice must not interfere with mobile joystick or action locations');
 assert.equal((html.match(/u08resume=R6\.65/g)||[]).length,2,'both new CSS and JS bypass stale Safari cache');
 assert.match(html,/(exploration\.css[^"]*u08resume=R6\.65)/);
 assert.match(html,/(exploration\.js[^"]*u08resume=R6\.65)/);
 assert.match(js,/function v5NearOpenedU08\(\)/);
 assert.match(js,/const u08HoldRisk=v5NearOpenedU08\(\)/,'pause and chest use the same condition');
 assert.match(js,/data-alert="u08-resume"/);
});


// R6.66: Focus and scroll in a narrow chest modal after the DOM is fully
// re-created by a committed loot pickup. The mocked nodes simulate Safari's
// innerHTML replacement, NOT actual WebKit paint/VoiceOver behavior.
test('R6.66 committed U08 pickups preserve both scroll areas and keyboard path to resume',async()=>{
 let now=1_000_000;
 const {t,layout,basementLayout,dom,document}=await harness(()=>.73,{now:()=>now});
 t.startRun();const r=t.runRef(),id=r.id;
 r.player.x=layout.basementKey.x;r.player.y=layout.basementKey.y;
 assert.equal(t.useBasementInteraction(),true);
 r.player.x=layout.basementEntrance.x;r.player.y=layout.basementEntrance.y;
 assert.equal(t.useBasementInteraction(),true);
 const deep=basementLayout.authoredContainers.find(c=>c.id==='tiled-loot-10');
 r.player.x=deep.x;r.player.y=deep.y;
 t.openContainer();
 assert.equal(r.paused,true);assert.equal(r.lootOpenId,deep.id);
 const box=r.containers.find(c=>c.id===deep.id);
 assert.ok(box.contents.length>=3,'the fixed high-reward seed provides several actual sealed items');
 let keyboard=true;
 const focusCalls=[];
 const makeButton=(name,i)=>{
  const b={dataset:{explore:name,...(i===undefined?{}:{i:String(i)})},
   disabled:false,matches:(selector)=>{assert.equal(selector,':focus-visible');return keyboard},
   focus:options=>focusCalls.push({name,i,options})};
  return b;
 };
 const makeCard=(scroll=0,itemScroll=0)=>{
  const buttons=[
   ...box.contents.map((_,i)=>makeButton('loot-take',i)),
   ...(box.contents.length>=2?[makeButton('loot-take-all')]:[]),
   makeButton('loot-close')];
  const list={scrollTop:itemScroll};
  return {scrollTop:scroll,buttons,
   contains:el=>buttons.includes(el),
   querySelector:sel=>sel==='.exp-container-items'?list:null,
   querySelectorAll:sel=>sel==='button[data-explore]'?buttons:[]};
 };
 let card=makeCard(188,64);
 const layer={_html:'',
  querySelector:selector=>selector==='.exp-container-card'?card:null,
  set innerHTML(html){this._html=html;card=makeCard()},
  get innerHTML(){return this._html}};
 dom.set('exp-pause-layer',layer);
 document.activeElement=card.buttons[0];
 const clock=t.remaining();
 t.takeContainerItem({dataset:{container:box.id,i:'0',revision:String(r.lootOpenRevision||0)}});
 assert.equal(r.paused,true);
 assert.equal(card.scrollTop,188,'outer compact modal must not jump to its heading');
 assert.equal(card.querySelector('.exp-container-items').scrollTop,64,'nested loot rows keep their offset');
 assert.deepEqual(focusCalls.at(-1),{name:'loot-take',i:0,options:{preventScroll:true}},
  'keyboard moves to the next actual loot button without scrolling elsewhere');
 assert.ok(box.contents.length>=2);
 const afterFirstEnemies=JSON.stringify(r.enemies);
 assert.match(layer.innerHTML,/data-alert="u08-resume"/,'committed U08 item exposes the resume warning');
 card.scrollTop=115;
 card.querySelector('.exp-container-items').scrollTop=26;
 document.activeElement=card.buttons.find(b=>b.dataset.explore==='loot-take-all');
 t.takeAllContainerItems({dataset:{container:box.id,revision:String(r.lootOpenRevision||0)}});
 assert.equal(box.contents.length,0);
 assert.equal(card.scrollTop,115,'remaining modal position is preserved across take-all');
 assert.equal(card.querySelector('.exp-container-items').scrollTop,26);
 assert.deepEqual(focusCalls.at(-1),{name:'loot-close',i:undefined,options:undefined},
  'after taking the last item, keyboard focuses the existing resume button and can scroll it into view');
 assert.match(layer.innerHTML,/data-alert="u08-resume"/);
 assert.equal((layer.innerHTML.match(/data-explore="loot-close"/g)||[]).length,1);
 assert.equal(r.id,id);assert.equal(r.status,'playing');
 assert.equal(t.remaining(),clock,'redraw and focus do not advance the paused raid clock');
 assert.equal(JSON.stringify(r.enemies),afterFirstEnemies,
  'second pickup redraw cannot advance guard AI or reposition guards');
 assert.ok(t.validCheckpoint(t.snapshotRun()));
});

test('R6.66 touch pickup does not steal focus; chest closes to a fresh working stick gesture',async()=>{
 let now=1_000_000;
 const {t,layout,dom,document,gameWindow}=await harness(()=>.73,{now:()=>now});
 t.startRun();const r=t.runRef(),id=r.id;
 const cache=layout.authoredContainers.find(c=>c.id==='tiled-loot-8');
 assert.ok(cache);
 r.player.x=cache.x;r.player.y=cache.y;
 const events=new Map(),captures=new Set(),classes=new Set();
 const zone={
  addEventListener:(name,listener)=>events.set(name,listener),
  getBoundingClientRect:()=>({left:0,top:400,right:195,bottom:810}),
  classList:{add:name=>classes.add(name),remove:name=>classes.delete(name)},
  setPointerCapture:id=>captures.add(id),
  hasPointerCapture:id=>captures.has(id),
  releasePointerCapture:id=>captures.delete(id)};
 const stick={offsetWidth:100,style:{}},thumb={offsetWidth:36,style:{}};
 dom.set('exp-stick-zone',zone);dom.set('exp-stick',stick);dom.set('exp-stick-thumb',thumb);
 t.bindStick();
 const finger=(name,id,x=80,y=710)=>events.get(name)({
  pointerId:id,pointerType:'touch',clientX:x,clientY:y,preventDefault(){}});
 finger('pointerdown',7);finger('pointermove',7,115,710);
 assert.ok(r.joy.x>.5,'the left finger was steering before the chest opened');
 t.openContainer();
 assert.equal(r.paused,true);assert.equal(r.lootOpenId,cache.id);
 assert.deepEqual(r.joy,{x:0,y:0},'chest pause releases held steering');
 assert.equal(captures.size,0,'the old pointer capture is retired on pause');
 const box=r.containers.find(c=>c.id===cache.id);
 assert.ok(box.contents.length>=2);
 let stoleFocus=0;
 const oldButton={dataset:{explore:'loot-take-all'},matches:()=>false};
 let card={scrollTop:138,buttons:[oldButton],
  contains:el=>el===oldButton,
  querySelector:sel=>sel==='.exp-container-items'?{scrollTop:37}:null,
  querySelectorAll:()=>[]};
 const layer={_html:'',
  querySelector:selector=>selector==='.exp-container-card'?card:null,
  set innerHTML(value){this._html=value;card={scrollTop:0,
   inner:{scrollTop:0},querySelector(sel){return sel==='.exp-container-items'?this.inner:null},
   querySelectorAll(){return [{dataset:{explore:'loot-close'},focus(){stoleFocus++}}]}};},
  get innerHTML(){return this._html}};
 dom.set('exp-pause-layer',layer);
 document.activeElement=oldButton;
 const startClock=t.remaining();
 t.takeAllContainerItems({dataset:{container:cache.id,revision:String(r.lootOpenRevision||0)}});
 assert.equal(card.scrollTop,138);
 assert.equal(card.inner.scrollTop,37);
 assert.equal(stoleFocus,0,'finger pickup never forces keyboard focus');
 assert.equal(r.paused,true);assert.equal(box.contents.length,0);
 gameWindow.explorationAction({dataset:{explore:'loot-close'}});
 assert.equal(r.paused,false,'the actual resume action starts the live game');
 assert.equal(r.lootOpenId,null);
 assert.equal(t.remaining(),startClock,'resume does not take extra time or add a grace period');
 assert.deepEqual(r.joy,{x:0,y:0});
 finger('pointerdown',8);
 finger('pointermove',8,115,710);
 assert.ok(r.joy.x>.5,'the very first fresh left-hand touch can steer after resume');
 assert.equal(captures.has(8),true);
 finger('pointerup',8,115,710);
 assert.deepEqual(r.joy,{x:0,y:0});
 assert.equal(captures.size,0);
 gameWindow.explorationAction({dataset:{explore:'loot-close'}});
 assert.equal(r.paused,false,'a duplicate close tap never pauses the raid again');
 assert.equal(r.id,id);assert.equal(r.status,'playing');
 assert.ok(t.validCheckpoint(t.snapshotRun()));
});

test('R6.66 Safari loads the focused V5 chest redraw without invalidating CSS',()=>{
 const page=read('index.html');
 const js=read('exploration.js');
 assert.equal((page.match(/chestfocus=R6\.66/g)||[]).length,1);
 assert.match(page,/exploration\.js[^"]*chestfocus=R6\.66/);
 assert.doesNotMatch(page.match(/exploration\.css[^"]*"/)?.[0]||'',/chestfocus=R6\.66/);
 assert.match(js,/function refreshV5ContainerPanel\(\)/);
 const patched=js.slice(js.indexOf('function takeContainerItem('),
  js.indexOf('function closeContainer('));
 assert.equal((patched.match(/refreshV5ContainerPanel\(\)/g)||[]).length,2);
 assert.match(patched,/if\(run\?\.mapVersion===5\)refreshV5ContainerPanel\(\)/);
});


// R6.67: Test the *entry* choice in underground storage, not only the U08
// return corridor. From exactly the same real B1 entry, choose either the
// nearest-exit U09 cache, deeper U08, or attempt both. The player walks actual
// Tiled cells, opens pre-sealed stock through real container UI and obeys
// weight / safety pouch / active patrol / actual bank or death settlement.
// These fixed-seed deterministic bot sorties are NOT human survival odds.
async function r667B1FirstLootDecision(seed,strategy,clockAtFork=null,loadPolicy='trim'){
 let now=1_000_000;
 const {t,layout,basementLayout,gameWindow,state,received}=await harness(()=>seed,{now:()=>now});
 const advance=ms=>{now+=ms};
 t.startRun();
 const r=t.runRef(),raidId=r.id;
 let world=layout,cursor=layout.start;
 assert.ok(['trim','retain'].includes(loadPolicy));
 const log={seed,strategy,clockAtFork,loadPolicy,legs:[],opened:[],discarded:0,b1Guides:[]};
 const observeB1=(at)=>{
  if(!r.undergroundEntered||r.status!=='playing')return;
  const map=t.v5BasementCurrentRoute(),hud=t.v5ReturnRisk();
  assert.ok(map,'actual B1 walkthrough should have an exit path: '+at);
  assert.equal(hud.routeSteps,map.steps,'B1 HUD and paused map share exact Tiled route: '+at);
  assert.equal(hud.routeSeconds,map.secondsAtCurrentLoad,
   'B1 live cargo/time estimate equals the actual map basis: '+at);
  assert.match(hud.text,/B1出口へ実通路の移動目安約/);
  log.b1Guides.push({at,steps:map.steps,routeSeconds:hud.routeSeconds,
   straightSeconds:hud.straightSeconds,cargo:hud.cargo.pct,urgent:hud.urgent});
 };
 const walk=(target,label)=>{
  assert.equal(r.status,'playing','cannot start a physical walk after settlement');
  const path=r617Path(world,cursor,target);
  const result=r619MeasureReturn(t,world,path,advance);
  log.legs.push({label,tiles:path.length-1,...result});
  if(result.completed)cursor=target;
  return result.completed;
 };
 const claim=(cache,label)=>{
  assert.equal(r.status,'playing');
  t.openContainer();assert.equal(r.paused,true,'cache opens via ordinary interaction: '+label);
  const stored=r.containers.find(v=>v.id===r.lootOpenId);
  assert.equal(stored?.id,cache.id,'only reached authored cache is opened');
  const sealed=stored.contents.map(v=>({id:v.id,q:v.q}));
  assert.ok(sealed.length>0,'genuine pre-sealed loot is available');
  const previous=r.loot.length;
  t.takeAllContainerItems({dataset:{container:stored.id,revision:String(r.lootOpenRevision||0)}});
  assert.deepEqual(r.loot.slice(previous).map(v=>({id:v.id,q:v.q})),sealed);
  assert.equal(stored.contents.length,0,'sealed rewards cannot be re-collected');
  t.closeContainer();assert.equal(r.paused,false);
  log.opened.push({cache:stored.id,tier:cache.tier,count:sealed.length,
   base:sealed.reduce((sum,v)=>sum+t.lootBaseValue(v),0)});
  if(r.undergroundEntered)observeB1('after '+stored.id);
 };
 for(const id of ['tiled-loot-8','tiled-loot-3']){
  const cache=layout.authoredContainers.find(c=>c.id===id);
  assert.ok(cache);
  assert.ok(walk(cache,id),'surface preparation reaches real box');
  claim(cache,id);
 }
 assert.ok(walk(layout.basementKey,'1F key'));
 assert.equal(t.useBasementInteraction(),true);
 assert.ok(walk(layout.basementEntrance,'1F stairs'));
 const beforeEntry=t.remaining();
 assert.equal(t.useBasementInteraction(),true);
 assert.equal(r.undergroundEntered,true);
 assert.equal(r.duration,420);
 assert.ok(Math.abs(t.remaining()-beforeEntry-120)<.1);
 world=basementLayout;cursor=basementLayout.start;
 const u08=basementLayout.authoredContainers.find(c=>c.id==='tiled-loot-10');
 const u09=basementLayout.authoredContainers.find(c=>c.id==='tiled-loot-11');
 assert.ok(u08&&u09&&u08.tier==='ultra');
 assert.notEqual(u08.id,u09.id);
 // Shared pre-decision inventory policy: protect ONE genuine item and
 // shed excessive non-protected cargo, without editing the weight stat.
 t.togglePause();assert.equal(r.paused,true);
 const keep=r.loot.reduce((a,b)=>t.weightTenths(a.id)<=t.weightTenths(b.id)?a:b);
 gameWindow.explorationAction({dataset:{explore:'protect',i:String(r.loot.findIndex(v=>v.tid===keep.tid)),tid:String(keep.tid)}});
 assert.ok(r.safeIds.includes(keep.tid));
 const shed=()=>{
  let count=0;
  while(t.v5CargoRisk().pct<85){
   const chosen=r.loot.filter(v=>!r.safeIds.includes(v.tid))
    .sort((a,b)=>t.weightTenths(b.id)-t.weightTenths(a.id))[0];
   assert.ok(chosen,'only genuine unprotected cargo can be discarded');
   const i=r.loot.findIndex(v=>v.tid===chosen.tid);
   const button={dataset:{explore:'drop',i:String(i),tid:String(chosen.tid)},
    textContent:'捨てる',setAttribute(){}};
   gameWindow.explorationAction(button);
   assert.ok(r.loot.some(v=>v.tid===chosen.tid),'first tap only confirms dropping');
   gameWindow.explorationAction(button);
   assert.ok(!r.loot.some(v=>v.tid===chosen.tid),'second tap drops actual cargo');
   log.discarded++;count++;
   assert.ok(count<20,'weight management must terminate');
  }
 };
 if(loadPolicy==='trim')shed();
 t.togglePause();assert.equal(r.paused,false);
 if(loadPolicy==='trim')assert.ok(t.v5CargoRisk().pct>=85);
 // A deliberately artificial clock-only jump at the authentic B1 entry.
 // Patrols do not move while the clock is jumped; all walking, loot,
 // combat and settlement AFTER this fork remain the live production code.
 // This is a deadline stress, not a naturally survived 5-minute approach.
 if(clockAtFork!==null){
  assert.ok(clockAtFork>0&&clockAtFork<t.remaining());
  now+=(t.remaining()-clockAtFork)*1000;
 }
 const snapshot=t.snapshotRun();assert.ok(t.validCheckpoint(snapshot));
 observeB1('B1 entry');
 log.fork={remaining:+t.remaining().toFixed(2),
  guards:r.enemies.map(v=>({mode:v.mode,x:+v.x.toFixed(2),y:+v.y.toFixed(2),kind:v.kind})),
  pending:r.pendingGuardPosts.map(v=>v.id||v.kind),
  cargo:r.loot.map(v=>({id:v.id,q:v.q,tid:v.tid})),
  safe:[...r.safeIds],
  sealed:r.containers.map(v=>({id:v.id,opened:v.opened,
   contents:v.contents.map(x=>({id:x.id,q:x.q}))})),
  speed:t.v5CargoRisk().pct};
 log.distanceCandidates={
  u08EntryTiles:r617Path(world,cursor,u08).length-1,
  u09EntryTiles:r617Path(world,cursor,u09).length-1,
  u08ExitTiles:r617Path(world,u08,world.fixedExit).length-1,
  u09ExitTiles:r617Path(world,u09,world.fixedExit).length-1};
 const preForkLegs=log.legs.length;
 const selected=strategy==='u09'?[u09]:strategy==='u08'?[u08]:[u08,u09];
 assert.ok(['u08','u09','both'].includes(strategy));
 for(const cache of selected){
  if(r.status!=='playing')break;
  if(!walk(cache,'B1 '+cache.id))break;
  claim(cache,cache.id);
  // Same tactical policy on every route: protected item stays protected and
  // excess weight may be discarded; no reward roll or extra safe pouch.
  if(loadPolicy==='trim'&&t.v5CargoRisk().pct<85){
   t.togglePause();shed();t.togglePause();
   assert.equal(r.paused,false);
  }
 }
 if(r.status==='playing'&&
   (log.legs.at(-1)?.completed===true)){
  if(walk(world.fixedExit,'B1 exit')){
   const owned=r.loot.map(v=>({id:v.id,q:v.q}));
   t.bank();
   assert.equal(state.exploreLastResult?.status,'escaped');
   assert.deepEqual(received.map(v=>({id:v.id,q:v.q})),owned,
    'only real possessed loot is paid at the actual exit');
  }
 }
 assert.ok(['escaped','lost'].includes(state.exploreLastResult?.status),
  'each live route must physically settle at exit or die/timeout');
 const beforeSecondBank=received.length;
 t.bank();assert.equal(received.length,beforeSecondBank,'no duplicate bank');
 assert.equal(r.id,raidId);
 log.settlement=state.exploreLastResult.status;
 log.returnedCount=received.length;
 log.returnedValue=received.reduce((sum,v)=>sum+t.lootBaseValue(v),0);
 log.endSpeed=t.v5CargoRisk().pct;
 log.postForkSeconds=+(log.legs.slice(preForkLegs).reduce((sum,v)=>sum+v.seconds,0)).toFixed(2);
 log.postForkAlert=+(log.legs.slice(preForkLegs).reduce((sum,v)=>sum+v.alertSeconds,0)).toFixed(2);
 log.postForkHits=log.legs.slice(preForkLegs).reduce((sum,v)=>sum+v.hits,0);
 return log;
}

test('R6.67 same B1 entry: choose nearby U09, deeper U08 or both with active patrols and genuine loot',async tctx=>{
 const rows=[];
 for(const seed of [.23,.73]){
  const alternatives=[];
  for(const strategy of ['u09','u08','both']){
   const result=await r667B1FirstLootDecision(seed,strategy);
   alternatives.push(result);
   rows.push(result);
   assert.ok(result.distanceCandidates.u08EntryTiles>0&&result.distanceCandidates.u09EntryTiles>0);
   assert.ok(result.postForkSeconds>0,'strategy physically spends time after B1 entry');
   assert.ok(result.legs.slice(-1).every(v=>v.seconds>0));
   assert.ok(['escaped','lost'].includes(result.settlement));
   assert.equal(result.fork.safe.length,1);
   assert.ok(result.fork.speed>=85);
  }
  const basis=alternatives[0].fork;
  assert.deepEqual(alternatives[1].fork,basis,'U08 and U09 begin with identical guards, clock and sealed inventory');
  assert.deepEqual(alternatives[2].fork,basis,'both-cache experiment shares exact same initial conditions');
  assert.deepEqual(alternatives[0].distanceCandidates,alternatives[1].distanceCandidates);
  assert.deepEqual(alternatives[1].distanceCandidates,alternatives[2].distanceCandidates);
  assert.ok(alternatives[0].opened.some(v=>v.cache==='tiled-loot-11')||
   alternatives[0].settlement==='lost','U09 attempt must really reach cache or die');
  assert.ok(alternatives[1].opened.some(v=>v.cache==='tiled-loot-10')||
   alternatives[1].settlement==='lost','U08 attempt must really reach cache or die');
  assert.ok(alternatives.some(x=>x.postForkAlert>0),
   'at least one path observes a genuinely active underground guard');
 }
 assert.equal(rows.length,6,'2 real sealed loot seeds x 3 alternative first-cache strategies');
 tctx.diagnostic('R6.67 B1 first cache real entry-route decisions: '+JSON.stringify(rows));
});


// R6.67 clock-only boundary, NOT a natural route with five minutes of
// guard ticks elapsed. Its purpose is to test whether the shorter B1 exit
// leg after U09 can actually bank genuine loot while U08 is still far away.
test('R6.67 B1 late-entry 30s deadline distinguishes U09 exit from longer U08 haul',async tctx=>{
 const observations=[];
 for(const seed of [.23,.73]){
  const nearby=await r667B1FirstLootDecision(seed,'u09',30);
  const deep=await r667B1FirstLootDecision(seed,'u08',30);
  const both=await r667B1FirstLootDecision(seed,'both',30);
  assert.deepEqual(nearby.fork,deep.fork,'same seeded stock and current guards at artificial deadline');
  assert.deepEqual(deep.fork,both.fork,'the two-cache choice shares the same deadline and stock');
  assert.ok(Math.abs(nearby.fork.remaining-30)<.1);
  assert.equal(nearby.settlement,'escaped','U09 nearer the exit can bank its real loot within 30 seconds');
  assert.equal(deep.settlement,'lost','the U08 return leg is too long for the same deadline');
  assert.equal(both.settlement,'lost','opening both cannot solve the same 30-second deadline');
  assert.ok(nearby.opened.some(x=>x.cache==='tiled-loot-11'));
  assert.ok(deep.opened.some(x=>x.cache==='tiled-loot-10'));
  assert.ok(nearby.returnedValue>deep.returnedValue,
   'the reliably banked U09-only goods exceed just the protected pouch on failed U08');
  assert.equal(deep.returnedCount,1,'legitimate safety pouch alone survives timed-out U08');
  assert.equal(both.returnedCount,1,'same protected item alone survives timed-out double route');
  observations.push({seed,nearby:{status:nearby.settlement,value:nearby.returnedValue,
    seconds:nearby.postForkSeconds,opened:nearby.opened.slice(2).map(x=>x.cache)},
   deep:{status:deep.settlement,value:deep.returnedValue,
    seconds:deep.postForkSeconds,opened:deep.opened.slice(2).map(x=>x.cache)},
   both:{status:both.settlement,value:both.returnedValue,
    seconds:both.postForkSeconds,opened:both.opened.slice(2).map(x=>x.cache)}});
 }
 tctx.diagnostic('R6.67 artificial 30-second B1 entry clock pressure: '+JSON.stringify(observations));
});


// R6.67: The B1 entry trade-off should be legible in the map itself using
// ONLY authored Tiled passability and publicly known chest tiers. The
// previous group-level ranges obscured that the entry cost to U08 and U09
// is the same while the return leg is very different.
test('R6.67 B1 preview and map distinguish U09/U08 exact Tiled entry and exit distances',async()=>{
 let now=1_000_000;
 const {t,layout,basementLayout}=await harness(()=>.23,{now:()=>now});
 const audit=ReturnRoutesR617.auditCacheAccess(basementLayout);
 const u09=audit.rows.find(v=>v.id==='tiled-loot-11');
 const u08=audit.rows.find(v=>v.id==='tiled-loot-10');
 assert.ok(u08&&u09&&u09.tier==='mid'&&u08.tier==='ultra');
 assert.equal(u09.entrySteps,u08.entrySteps,'B1 entry distance is the same despite disparate exit legs');
 assert.ok(u08.exitSteps>u09.exitSteps*3,'red-gold room requires much longer escape walk');
 const preview=t.v5ApproachChoicesHTML(basementLayout,null);
 const block=preview.slice(preview.indexOf('class="exp-v5-b1-cache-choice"'));
 assert.match(block,/地下で何を狙う？ 出口までの距離を比較/);
 assert.match(block,/data-cache="tiled-loot-11"/);
 assert.match(block,/data-cache="tiled-loot-10"/);
 assert.match(block,new RegExp('U09・出口寄りの青物資[\\s\\S]*?B1入口→箱 '+u09.entrySteps+
  'マス ／ 箱→出口 '+u09.exitSteps+'マス'));
 assert.match(block,new RegExp('U08・奥の赤金物資[\\s\\S]*?B1入口→箱 '+u08.entrySteps+
  'マス ／ 箱→出口 '+u08.exitSteps+'マス'));
 assert.match(block,/未開封の中身や報酬額は表示しません/);
 assert.doesNotMatch(block,/ITM-\d{5}/,'do not expose any pre-sealed item identifiers');
 assert.doesNotMatch(t.v5ApproachChoicesHTML(layout,null),/exp-v5-b1-cache-choice/,
  '1F planning screen is unchanged');
 t.startRun();
 const r=t.runRef();
 r.player.x=layout.basementKey.x;r.player.y=layout.basementKey.y;
 assert.equal(t.useBasementInteraction(),true);
 r.player.x=layout.basementEntrance.x;r.player.y=layout.basementEntrance.y;
 assert.equal(t.useBasementInteraction(),true);
 const saved=t.snapshotRun(),clock=t.remaining();
 const live=t.v5ApproachChoicesHTML(basementLayout);
 assert.match(live,/class="exp-v5-b1-cache-choice"/);
 assert.match(live,/data-cache="tiled-loot-11"[^>]*>[\s\S]*?未開封/);
 const map=t.mapPanel();
 assert.match(map,/class="exp-v5-b1-cache-choice"/);
 const unchanged=t.snapshotRun();
 delete saved.savedAt;delete unchanged.savedAt;
 assert.deepEqual(unchanged,saved,'B1 route comparison cannot reroll sealed loot, change guards or save');
 assert.equal(t.remaining(),clock,'map inquiry never spends the paused game clock');
 assert.ok(t.validCheckpoint(t.snapshotRun()));
 r.mapVersion=4;
 assert.doesNotMatch(t.mapPanel(),/exp-v5-b1-cache-choice/);
 r.mapVersion=5;
});

test('R6.67 B1 U09 pickup updates only its own public completion status, no secret cargo peek',async()=>{
 let now=1_000_000;
 const {t,layout,basementLayout}=await harness(()=>.73,{now:()=>now});
 t.startRun();
 const r=t.runRef();
 r.player.x=layout.basementKey.x;r.player.y=layout.basementKey.y;
 assert.equal(t.useBasementInteraction(),true);
 r.player.x=layout.basementEntrance.x;r.player.y=layout.basementEntrance.y;
 assert.equal(t.useBasementInteraction(),true);
 const target=basementLayout.authoredContainers.find(c=>c.id==='tiled-loot-11');
 r.player.x=target.x;r.player.y=target.y; // UI fixture; AI-on walking covered by the R6.67 route test above
 t.openContainer();
 assert.equal(r.lootOpenId,target.id);
 const box=r.containers.find(c=>c.id===target.id);
 assert.equal(box.opened,false);
 const sealed=box.contents.map(v=>({id:v.id,q:v.q}));
 assert.ok(sealed.length>0);
 t.takeAllContainerItems({dataset:{container:box.id,revision:String(r.lootOpenRevision||0)}});
 assert.equal(box.opened,true);
 assert.equal(box.contents.length,0);
 t.closeContainer();
 const saved=t.snapshotRun(),clock=t.remaining();
 const choice=t.v5ApproachChoicesHTML(basementLayout);
 const part=choice.slice(choice.indexOf('class="exp-v5-b1-cache-choice"'));
 const u09=part.slice(part.indexOf('data-cache="tiled-loot-11"'),part.indexOf('data-cache="tiled-loot-10"'));
 const u08=part.slice(part.indexOf('data-cache="tiled-loot-10"'));
 assert.match(u09,/回収済み/,'only the truly emptied U09 is complete');
 assert.match(u08,/未開封/,'unopened distant U08 stays unopened');
 assert.doesNotMatch(part,/ITM-\d{5}/);
 const after=t.snapshotRun();delete saved.savedAt;delete after.savedAt;
 assert.deepEqual(after,saved,'route comparison does not alter actual item receipts, guards or save');
 assert.equal(t.remaining(),clock);
 assert.ok(t.validCheckpoint(t.snapshotRun()));
});

test('R6.67 B1 decision panel reuses compact map styles and bypasses cached iPhone JS/CSS',()=>{
 const css=read('exploration.css'),html=read('index.html'),js=read('exploration.js');
 assert.match(css,/\.exp-v5-plan-compare \.exp-v5-b1-cache-choice\{/);
 assert.match(css,/margin-top:10px;padding-top:9px;border-top:1px solid/);
 assert.match(js,/function v5B1CacheChoiceHTML\(layout,live=null\)/);
 assert.match(js,/const audit=window\.TreasureReturnRoutes\?\.auditCacheAccess\?\.\(layout\)/);
 assert.match(js,/v5B1CacheChoiceHTML\(layout,live\)/);
 assert.equal((html.match(/b1choices=R6\.67/g)||[]).length,2,
  'Safari needs both updated CSS and JS, without invalidating the sealed run state');
 assert.match(html,/exploration\.js[^"]*b1choices=R6\.67/);
 assert.match(html,/exploration\.css[^"]*b1choices=R6\.67/);
});


// R6.68: sealed chest items are visible only after opening the real chest;
// compare their REFERENCE value, unprotected loss and cargo speed without
// touching sealed contents or checkpoint state while the user considers.
test('R6.68 U08 chest compares real sealed reward value and cargo slowdown without changing save',async()=>{
 let now=1_000_000;
 const {t,layout,basementLayout}=await harness(()=>.73,{now:()=>now});
 t.startRun();const r=t.runRef();
 r.player.x=layout.basementKey.x;r.player.y=layout.basementKey.y;
 assert.equal(t.useBasementInteraction(),true);
 r.player.x=layout.basementEntrance.x;r.player.y=layout.basementEntrance.y;
 assert.equal(t.useBasementInteraction(),true);
 const u08=basementLayout.authoredContainers.find(c=>c.id==='tiled-loot-10');
 r.player.x=u08.x;r.player.y=u08.y;
 t.openContainer();
 assert.equal(r.lootOpenId,u08.id);
 const chest=r.containers.find(c=>c.id===u08.id);
 assert.ok(chest.contents.length>=2,'fixed seed has genuinely sealed multiple U08 items');
 const sealed=chest.contents.map(v=>({id:v.id,q:v.q}));
 const snapshot=t.snapshotRun(),seconds=t.remaining();
 const preview=t.pausePanel();
 const gain=t.lootBaseTotal(chest.contents).toLocaleString('ja-JP');
 const expectedSpeed=Math.round(t.carrySpeedFactor([...r.loot,...chest.contents],r.stats.weightLimit)*100);
 const currentSpeed=Math.round(t.carrySpeedFactor(r.loot,r.stats.weightLimit)*100);
 assert.match(preview,new RegExp('追加の売却基準 \\+'+gain+'（回収直後は未保護）'));
 assert.match(preview,new RegExp('回収後の未保護合計 '+gain));
 assert.match(preview,new RegExp('速度 '+currentSpeed+'%→'+expectedSpeed+'%'));
 assert.match(preview,/data-explore="loot-take-all"/);
 assert.match(preview,/価値\/kg /,'individual pickup comparisons remain available');
 assert.match(preview,/回収後の未保護合計 /,'the single-item choice also shows exposed stake');
 assert.match(preview,/失敗時の未保護ロスト：0点/);
 assert.match(preview,/探索に戻る必要があり、敵と時計が再開します/);
 assert.deepEqual(chest.contents.map(v=>({id:v.id,q:v.q})),sealed,
  'rendering the trade-off cannot change sealed chest goods');
 assert.deepEqual(t.snapshotRun(),snapshot,'preview cannot alter any saved raid state');
 assert.equal(t.remaining(),seconds,'pause-only read never consumes clock');
 t.takeAllContainerItems({dataset:{container:chest.id,revision:String(r.lootOpenRevision||0)}});
 assert.equal(chest.contents.length,0);
 assert.equal(r.loot.length,sealed.length);
 assert.deepEqual(r.loot.map(v=>({id:v.id,q:v.q})),sealed);
 const after=t.pausePanel();
 assert.match(after,new RegExp('未保護ロスト：'+sealed.length+'点・売却基準 '+gain));
 assert.doesNotMatch(after,/class="exp-container-tradeoff"/,
  'no hypothetical pickup claim appears after the chest has been emptied');
 assert.ok(t.validCheckpoint(t.snapshotRun()),'pickup still commits valid sealed goods exactly once');
});

test('R6.68 chest tradeoff is V5-only, wraps on phones and busts cached Safari assets',()=>{
 const js=read('exploration.js'),css=read('exploration.css'),html=read('index.html');
 assert.match(js,/function v5PickupTradeoffHTML\(proposed\)/);
 assert.match(js,/run\?\.mapVersion!==5/);
 assert.match(js,/const newItems=proposed\.slice\(run\.loot\.length\)/);
 assert.match(js,/const secured=lootSummary\(\)\.secured/);
 assert.match(js,/v5PickupTradeoffHTML\(proposed\)/);
 assert.match(js,/run\.mapVersion===5\?'<p class="exp-container-owned-risk">/);
 assert.match(css,/body\.exp-immersive \.exp-shell\.exp-playing\.exp-v5-layout \.exp-pause-layer \.exp-container-card \.exp-container-tradeoff\{/);
 assert.match(css,/\.exp-container-owned-risk\{[\s\S]*?overflow-wrap:anywhere/);
 assert.equal((html.match(/chesttradeoff=R6\.68/g)||[]).length,2);
 assert.match(html,/exploration\.js[^"]*chesttradeoff=R6\.68/);
 assert.match(html,/exploration\.css[^"]*chesttradeoff=R6\.68/);
});

// R6.69: Preview actual U08 goods in the V5 chest. Optional reference
// paragraphs must not push the collection controls down a long phone modal.
// This tests DOM structure and saved-state purity, not WebKit pixel painting.
test('R6.69 actual U08 chest keeps loot and real resume outside collapsed secondary help',async()=>{
 let now=1_000_000;
 const {t,layout,basementLayout}=await harness(()=>.73,{now:()=>now});
 t.startRun();const r=t.runRef();
 r.player.x=layout.basementKey.x;r.player.y=layout.basementKey.y;
 assert.equal(t.useBasementInteraction(),true);
 r.player.x=layout.basementEntrance.x;r.player.y=layout.basementEntrance.y;
 assert.equal(t.useBasementInteraction(),true);
 const target=basementLayout.authoredContainers.find(c=>c.id==='tiled-loot-10');
 r.player.x=target.x;r.player.y=target.y;
 t.openContainer();assert.equal(r.lootOpenId,target.id);
 const chest=r.containers.find(c=>c.id===target.id);
 const stock=chest.contents.map(v=>({id:v.id,q:v.q}));
 const checkpoint=t.snapshotRun(),clock=t.remaining();
 const html=t.pausePanel();
 const referenceStart=html.indexOf('<details class="exp-container-reference">');
 const referenceEnd=html.indexOf('</details>',referenceStart);
 const warning=html.indexOf('class="exp-restricted-cache-notice"');
 const goods=html.indexOf('class="exp-container-items"');
 const dock=html.indexOf('class="exp-container-exit-dock"');
 const resume=html.indexOf('data-explore="loot-close"');
 assert.ok(referenceStart>0&&referenceEnd>referenceStart);
 assert.match(html.slice(referenceStart,referenceEnd),/<summary>帰還計算・抽選確率・区画の補足<\/summary>/);
 assert.doesNotMatch(html.slice(referenceStart,referenceEnd),/<details[^>]* open/,'secondary help starts collapsed');
 assert.ok(warning>referenceEnd&&warning<goods,'important restricted-cache warning stays visible, outside optional details');
 assert.ok(goods>referenceEnd&&dock>goods&&resume>dock,'real goods and a single resume are outside collapsed help');
 assert.equal((html.match(/data-explore="loot-close"/g)||[]).length,1);
 assert.deepEqual(chest.contents.map(v=>({id:v.id,q:v.q})),stock,'optional help cannot reroll stock');
 assert.deepEqual(t.snapshotRun(),checkpoint,'render cannot change the raid save');
 assert.equal(t.remaining(),clock);
 t.takeAllContainerItems({dataset:{container:chest.id,revision:String(r.lootOpenRevision||0)}});
 const after=t.pausePanel();
 assert.match(after,/class="exp-container-exit-dock"/);
 assert.match(after,/data-alert="u08-resume"/);
 assert.match(after,/探索へ戻ると警備・時間も動きます/);
 assert.ok(after.indexOf('data-alert="u08-resume"')<after.indexOf('data-explore="loot-close"'));
 assert.equal((after.match(/data-explore="loot-close"/g)||[]).length,1);
 assert.ok(t.validCheckpoint(t.snapshotRun()),'real claimed loot remains restorable');
 const version=r.mapVersion;r.mapVersion=4;
 assert.doesNotMatch(t.pausePanel(),/exp-container-reference|exp-container-exit-dock/,'V4 does not receive V5 additions');
 r.mapVersion=version;
});

test('R6.69 expanded chest reference survives a committed pickup and mobile rules use one scroller',async()=>{
 let now=1_000_000;
 const {t,layout,dom,document}=await harness(()=>.23,{now:()=>now});
 t.startRun();const r=t.runRef();
 const target=layout.authoredContainers.find(c=>c.id==='tiled-loot-8');
 r.player.x=target.x;r.player.y=target.y;
 t.openContainer();assert.equal(r.lootOpenId,target.id);
 const chest=r.containers.find(c=>c.id===target.id);
 assert.ok(chest.contents.length>0);
 const original=chest.contents.map(v=>({id:v.id,q:v.q}));
 const makeCard=expanded=>{
  const reference={open:expanded},items={scrollTop:0};
  return {scrollTop:0,reference,items,
   contains:()=>false,
   querySelector:sel=>sel==='.exp-container-reference'?reference:
    sel==='.exp-container-items'?items:null,
   querySelectorAll:()=>[]};
 };
 let card=makeCard(true);card.scrollTop=154;card.items.scrollTop=55;
 const layer={_html:'',
  querySelector:sel=>sel==='.exp-container-card'?card:null,
  set innerHTML(html){this._html=html;card=makeCard(false)},
  get innerHTML(){return this._html}};
 dom.set('exp-pause-layer',layer);document.activeElement=null;
 const clock=t.remaining();
 t.takeContainerItem({dataset:{container:chest.id,i:'0',revision:String(r.lootOpenRevision||0)}});
 assert.equal(card.reference.open,true,'already-open help must remain open after the save redraw');
 assert.equal(card.scrollTop,154,'outer card retains scroll position after help is restored');
 assert.equal(card.items.scrollTop,55,'desktop nested-list scroll fallback still retains its position');
 assert.deepEqual(r.loot.map(v=>({id:v.id,q:v.q})),original.slice(0,1));
 assert.equal(t.remaining(),clock,'paused pickup and help restore cannot advance raid time');
 assert.ok(t.validCheckpoint(t.snapshotRun()));
 const css=read('exploration.css'),js=read('exploration.js'),index=read('index.html');
 assert.match(js,/const referenceOpen=old\?\.querySelector\?\.\('\.exp-container-reference'\)\?\.open===true/);
 assert.match(js,/if\(reference&&referenceOpen\)reference.open=true/);
 assert.match(css,/@media \(max-width:1100px\)\{/);
 assert.match(css,/\.exp-container-card \.exp-container-items\{[\s\S]*?max-height:none!important;overflow:visible!important/);
 assert.match(css,/\.exp-container-card \.exp-container-exit-dock\{[\s\S]*?position:sticky;bottom:0;z-index:2/);
 assert.match(css,/\.exp-container-card \.exp-container-reference summary\{[\s\S]*?min-height:44px/);
 assert.match(css,/\.exp-container-exit-dock \.exp-resume\{[\s\S]*?min-height:49px/);
 assert.match(css,/\.exp-container-card \.exp-container-exit-dock \.exp-container-u08-resume\{/);
 assert.equal((index.match(/chestmobile=R6\.69/g)||[]).length,2);
 assert.match(index,/exploration\.css[^\"]*chestmobile=R6\.69/);
 assert.match(index,/exploration\.js[^\"]*chestmobile=R6\.69/);
 assert.doesNotMatch(css.slice(css.indexOf('/* R6.69:')),/\.exp-v5-bottomdock|#exp-stick-zone|\.exp-v5-toprail/,
  'the chest patch cannot shift live movement or attack controls');
});


// R6.70: a real V5 batch contains TWO different small summaries. CSS must
// never place both in the old row-2 grid cell. This is a source/DOM audit,
// NOT an iPhone screenshot or WebKit layout measurement.
test('R6.70 U08 batch tradeoff gets its own grid row and small screens retain pickup/exit targets',async()=>{
 let now=1_000_000;
 const {t,layout,basementLayout}=await harness(()=>.73,{now:()=>now});
 t.startRun();const r=t.runRef();
 r.player.x=layout.basementKey.x;r.player.y=layout.basementKey.y;
 assert.equal(t.useBasementInteraction(),true);
 r.player.x=layout.basementEntrance.x;r.player.y=layout.basementEntrance.y;
 assert.equal(t.useBasementInteraction(),true);
 const u08=basementLayout.authoredContainers.find(c=>c.id==='tiled-loot-10');
 r.player.x=u08.x;r.player.y=u08.y;
 t.openContainer();assert.equal(r.lootOpenId,u08.id);
 const c=r.containers.find(v=>v.id===u08.id);
 assert.ok(c.contents.length>=2);
 const sealed=c.contents.map(v=>({id:v.id,q:v.q}));
 const checkpoint=t.snapshotRun(),clock=t.remaining();
 const html=t.pausePanel();
 const start=html.indexOf('class="exp-container-batch"'),end=html.indexOf('data-explore="loot-take-all"',start);
 assert.ok(start>0&&end>start,'batch actually appears for sealed U08 loot');
 const part=html.slice(start,end);
 assert.match(part,/<small>回収後 /,'original route / cargo summary still exists');
 assert.match(part,/<small class="exp-container-tradeoff" data-slowed=/,'new value and loss summary exists');
 assert.match(part,/追加の売却基準 /);
 assert.deepEqual(c.contents.map(v=>({id:v.id,q:v.q})),sealed);
 assert.deepEqual(t.snapshotRun(),checkpoint);
 assert.equal(t.remaining(),clock);
 const css=read('exploration.css'),js=read('exploration.js'),index=read('index.html');
 const fix=css.slice(css.indexOf('/* R6.70: R6.68 introduced'));
 assert.ok(fix.startsWith('/* R6.70:'));
 assert.match(css,/\.exp-container-card \.exp-container-batch small\{[\s\S]*?grid-column:1;grid-row:2/);
 assert.match(css,/\.exp-container-card \.exp-container-batch button\{[\s\S]*?grid-column:2;grid-row:1\/3;min-height:44px/);
 assert.match(fix,/\.exp-container-batch>\.exp-container-tradeoff\{[\s\S]*?grid-column:1 \/ -1;grid-row:3/);
 assert.match(fix,/\.exp-container-line button\{[\s\S]*?align-self:flex-start;[\s\S]*?scroll-margin-block-end:/);
 assert.match(fix,/scroll-padding-bottom:max\(108px,min\(43dvh,185px\)\)!important/);
 assert.match(fix,/@media \(orientation:landscape\) and \(max-height:430px\) and \(max-width:1100px\)/);
 assert.match(fix,/\.exp-container-exit-dock \.exp-resume\{[\s\S]*?min-height:49px!important/);
 assert.match(fix,/\.exp-container-exit-dock \.exp-container-u08-resume\{[\s\S]*?overflow-wrap:anywhere/);
 assert.doesNotMatch(fix,/\.exp-v5-bottomdock|#exp-stick-zone|\.exp-v5-toprail/,
  'short landscape patch must never touch live movement / action HUD');
 assert.match(js,/赤金地点では即移動・遮蔽を検討/);
 assert.equal((index.match(/chestshort=R6\.70/g)||[]).length,2);
 assert.match(index,/exploration\.css[^"]*chestshort=R6\.70/);
 assert.match(index,/exploration\.js[^"]*chestshort=R6\.70/);
});

test('R6.70 keyboard pickup on mobile scrolls next control above sticky dock, desktop preserves offset, touch does not steal focus',async()=>{
 let now=1_000_000;
 const {t,layout,basementLayout,dom,document,gameWindow}=await harness(()=>.73,{now:()=>now});
 t.startRun();const r=t.runRef();
 r.player.x=layout.basementKey.x;r.player.y=layout.basementKey.y;
 assert.equal(t.useBasementInteraction(),true);
 r.player.x=layout.basementEntrance.x;r.player.y=layout.basementEntrance.y;
 assert.equal(t.useBasementInteraction(),true);
 const u08=basementLayout.authoredContainers.find(c=>c.id==='tiled-loot-10');
 r.player.x=u08.x;r.player.y=u08.y;t.openContainer();
 const box=r.containers.find(c=>c.id===u08.id);
 assert.ok(box.contents.length>=3,'actual sealed cache needed for two keyboard pickups plus touch');
 let mobile=true;
 gameWindow.matchMedia=query=>({matches:query==='(max-width:1100px)'&&mobile});
 const focusCalls=[];
 const makeButton=(action,i)=>{
  const b={dataset:{explore:action,...(i===undefined?{}:{i:String(i)})},
   disabled:false,matches:selector=>selector===':focus-visible',
   focus:options=>focusCalls.push({action,i,options})};
  return b;
 };
 const makeCard=()=>{
  const buttons=[...box.contents.map((_,i)=>makeButton('loot-take',i)),makeButton('loot-close')];
  const items={scrollTop:0},reference={open:false};
  return {scrollTop:0,buttons,
   contains:el=>buttons.includes(el),
   querySelector:sel=>sel==='.exp-container-items'?items:sel==='.exp-container-reference'?reference:null,
   querySelectorAll:sel=>sel==='button[data-explore]'?buttons:[]};
 };
 let card=makeCard(),html='';
 const layer={querySelector:selector=>selector==='.exp-container-card'?card:null,
  get innerHTML(){return html},
  set innerHTML(value){html=value;card=makeCard()}};
 dom.set('exp-pause-layer',layer);
 const clock=t.remaining(),id=r.id;
 document.activeElement=card.buttons[0];
 t.takeContainerItem({dataset:{container:box.id,i:'0',revision:String(r.lootOpenRevision||0)}});
 assert.deepEqual(focusCalls.at(-1),{action:'loot-take',i:0,options:undefined},
  'mobile keyboard focus uses native scrolling to reveal the next action');
 assert.equal(r.paused,true);
 const count=focusCalls.length;
 mobile=false;document.activeElement=card.buttons[0];
 t.takeContainerItem({dataset:{container:box.id,i:'0',revision:String(r.lootOpenRevision||0)}});
 assert.equal(focusCalls.length,count+1);
 assert.deepEqual(focusCalls.at(-1),{action:'loot-take',i:0,options:{preventScroll:true}},
  'desktop keeps the earlier stable scroll behavior');
 const beforeTouch=focusCalls.length;
 mobile=true;document.activeElement=null;
 t.takeContainerItem({dataset:{container:box.id,i:'0',revision:String(r.lootOpenRevision||0)}});
 assert.equal(focusCalls.length,beforeTouch,'finger tapping does not move keyboard focus');
 assert.equal(r.id,id);assert.equal(t.remaining(),clock,'paused UI never advances enemies or raid clock');
 assert.ok(t.validCheckpoint(t.snapshotRun()));
});


// R6.71: A real 1F -> key -> B1 -> opened cache -> live guard route ->
// exit/death uses the SAME path distance in HUD and paused map at each B1
// decision point. Fixed seeds test code, not human success probabilities.
test('R6.71 full 1F-key-B1-U08/U09-escape run keeps live return and map Tiled distance consistent',async tctx=>{
 const observations=[];
 for(const strategy of ['u08','u09','both']){
  const run=await r667B1FirstLootDecision(.73,strategy);
  assert.equal(run.settlement,'escaped','known fixed-seed real sortie still finishes');
  assert.equal(run.fork.safe.length,1,'actual safe pouch protection remains');
  assert.ok(run.b1Guides.length>=2,'B1 entry plus real cache claim must have live map comparisons');
  assert.equal(run.b1Guides[0].at,'B1 entry');
  const last=run.b1Guides.at(-1);
  assert.ok(last.routeSeconds>=0&&last.steps>=0,'live map distances are available after the pickup');
  assert.ok(run.b1Guides.some(x=>x.at.includes('tiled-loot-1')),'the actual selected cache was reached');
  for(const guide of run.b1Guides){
   assert.ok(guide.routeSeconds>=0);
   assert.ok(guide.cargo>0&&guide.cargo<=100);
  }
  observations.push({strategy,guide:run.b1Guides,returned:run.returnedValue,
   alerts:run.postForkAlert,seconds:run.postForkSeconds});
 }
 tctx.diagnostic('R6.71 full-loop existing mechanics route/HUD audit: '+JSON.stringify(observations));
});

test('R6.71 B1 live guide uses routed urgency, reuses cell cache and recalculates cargo without saving a hint',async()=>{
 let now=1_000_000;
 const {t,layout,basementLayout,gameWindow,state}=await harness(()=>.73,{now:()=>now});
 t.startRun();const r=t.runRef();
 r.player.x=layout.basementKey.x;r.player.y=layout.basementKey.y;
 assert.equal(t.useBasementInteraction(),true);
 r.player.x=layout.basementEntrance.x;r.player.y=layout.basementEntrance.y;
 assert.equal(t.useBasementInteraction(),true);
 const u08=basementLayout.authoredContainers.find(c=>c.id==='tiled-loot-10');
 r.player.x=u08.x;r.player.y=u08.y;
 const unladen=t.v5ReturnRisk(),map=t.v5BasementCurrentRoute();
 assert.equal(unladen.routeSteps,41,'real high cache has a 41-tile B1 exit route');
 assert.equal(unladen.routeSeconds,map.secondsAtCurrentLoad);
 assert.ok(unladen.routeSeconds>unladen.straightSeconds,
  'straight-line HUD previously understated this winding basement walk');
 let calls=0;
 const oldRoutes=gameWindow.TreasureReturnRoutes;
 gameWindow.TreasureReturnRoutes={...oldRoutes,planFrom:(...args)=>{calls++;return oldRoutes.planFrom(...args)}};
 const first=t.v5ReturnRisk();
 assert.equal(calls,1);
 assert.equal(first.routeSteps,map.steps);
 const snapshot=t.snapshotRun(),sealed=JSON.stringify(r.containers),enemies=JSON.stringify(r.enemies);
 t.v5ReturnRisk();t.v5ReturnRisk();t.v5ReturnRisk([]);
 assert.equal(calls,1,'same B1 tile must not rerun Tiled BFS every HUD refresh');
 r.loot=Array.from({length:5},(_,i)=>({id:'ITM-00001',q:1,tid:i+1}));
 r.lootSerial=6;r.stats.weightLimit=5;
 const heavy=t.v5ReturnRisk();
 assert.equal(calls,1,'cargo change should recompute speed but reuse walkable geometry');
 assert.equal(heavy.routeSteps,41);
 assert.ok(heavy.routeSeconds>first.routeSeconds,'heavier bag increases route return time');
 assert.ok(heavy.routeSeconds>heavy.straightSeconds);
 const routedTrigger=Math.max(75,heavy.routeSeconds*3);
 const straightTrigger=Math.max(75,heavy.straightSeconds*3);
 assert.ok(routedTrigger>straightTrigger+2,
  'real walled route, unlike straight line, is costly enough to change an urgency decision');
 const remainingAt=Math.max(straightTrigger+1,Math.min(routedTrigger-1,(straightTrigger+routedTrigger)/2));
 r.start=now-(r.duration-remainingAt)*1000;
 const urgent=t.v5ReturnRisk();
 assert.equal(urgent.urgent,true,'routed B1 travel warns before the old straight-line heuristic');
 assert.match(urgent.text,/B1出口へ実通路の移動目安約/);
 assert.match(urgent.text,/帰還を優先/);
 assert.equal(t.v5ObjectiveText().includes('帰還優先'),true);
 const checkpoint=t.snapshotRun();
 assert.equal(Object.hasOwn(checkpoint,'b1HudPath'),false);
 assert.equal(Object.hasOwn(checkpoint,'routeSeconds'),false);
 assert.equal(Object.hasOwn(checkpoint,'routeSteps'),false);
 assert.equal(JSON.stringify(r.containers),sealed);
 assert.equal(JSON.stringify(r.enemies),enemies);
 assert.ok(t.validCheckpoint(checkpoint));
 // If the physical route cannot be calculated, do not show straight-line
 // distance as a safe underground corridor or pretend to have a route.
 gameWindow.TreasureReturnRoutes={...oldRoutes,planFrom:()=>null};
 const unknown=t.v5ReturnRisk();
 assert.equal(unknown.routeUnknown,true);
 assert.equal(unknown.routeSeconds,null);
 assert.match(unknown.text,/B1出口の実通路経路を計算できません/);
 assert.doesNotMatch(unknown.text,/出口まで直線最短/);
 assert.match(t.v5ObjectiveText(),/B1帰路を計算できません：詳細地図を確認/);
 // Old ground-floor mode remains conservative straight-distance only.
 const other=await harness(()=>.23,{now:()=>now});
 other.t.startRun();
 const surface=other.t.v5ReturnRisk();
 assert.equal(surface.routeSteps,null);
 assert.equal(surface.routeSeconds,null);
 assert.equal(surface.routeUnknown,false);
 assert.match(surface.text,/出口まで直線最短/);
 other.t.runRef().mapVersion=4;
 assert.equal(other.t.v5ReturnRisk(),null);
});


test('R6.71 B1 only live HUD route uses same authored planner and Safari loads fresh JavaScript',()=>{
 const js=read('exploration.js'),html=read('index.html');
 assert.match(js,/function v5B1HudReturnSteps\(\)/);
 assert.match(js,/const planned=planner\(floor,run\.player\)/);
 assert.match(js,/const routeSeconds=routeSteps===null\?null:Math\.ceil\(routeSteps\*48\/speed\)/);
 assert.match(js,/const travelFloor=blocked\?null:b1\?routeSeconds:straightSeconds/);
 assert.match(js,/if\(risk\?\.routeUnknown\)return \{text:'B1の帰路不明：詳細地図を確認'/);
 assert.equal((html.match(/b1liveroute=R6\.71/g)||[]).length,1);
 assert.match(html,/exploration\.js[^"]*b1liveroute=R6\.71/);
 assert.doesNotMatch(html,/exploration\.css[^"]*b1liveroute=R6\.71/,
  'CSS stays unchanged; no needless cache-busting on map art');
});


// R6.72: the time-only "return now" threshold is the same on the live
// HUD, in the paused stakes, and in the sealed-loot pickup preview. The
// stronger pause-only guard/cargo advice may still say "consider" early.
test('R6.72 real 1F sealed-cache claim matches live/paused/pickup thresholds and pouch loss without ticking',async()=>{
 let now=1_000_000;
 const {t,layout,gameWindow}=await harness(()=>.73,{now:()=>now});
 t.startRun();const r=t.runRef();
 r.enemies=[];
 const cache=layout.authoredContainers.find(c=>c.id==='tiled-loot-8');
 r.player.x=cache.x;r.player.y=cache.y;
 t.openContainer();assert.equal(r.paused,true);assert.equal(r.lootOpenId,cache.id);
 const box=r.containers.find(c=>c.id===cache.id);
 assert.ok(box.contents.length>=2,'use real pre-sealed surface loot');
 const sealed=box.contents.map(x=>({id:x.id,q:x.q}));
 const route=t.v5JettisonReturnDistance();
 assert.equal(route.basis,'1F出口までの直線');
 const impact=t.v5PickupReturnImpact([...r.loot,...box.contents],route);
 assert.equal(impact.planningWindow,Math.ceil(impact.afterSeconds*3+30));
 assert.ok(impact.planningWindow<r.duration);
 for(const [offset,urgent] of [[1.25,false],[.25,true]]){
  r.start=now-(r.duration-(impact.planningWindow+offset))*1000;
  const preview=t.v5PickupReturnImpact([...r.loot,...box.contents],route);
  assert.equal(preview.urgent,urgent,'pre-pickup hint uses floor-of-clock boundary');
  assert.deepEqual(box.contents.map(x=>({id:x.id,q:x.q})),sealed,'preview cannot reroll');
 }
 const pausedAt=now;
 const checkpoint=t.snapshotRun(),timer=t.remaining();
 t.takeAllContainerItems({dataset:{container:box.id,revision:String(r.lootOpenRevision||0)}});
 assert.equal(r.loot.length,sealed.length);
 assert.deepEqual(r.loot.map(x=>({id:x.id,q:x.q})),sealed);
 assert.equal(t.remaining(),timer,'real pickup while paused does not drain clock');
 assert.equal(r.pausedAt,pausedAt);
 let live=t.v5ReturnRisk(),pause=t.v5ExtractionDecision();
 assert.equal(live.planningWindow,impact.planningWindow);
 assert.equal(pause.planningWindow,live.planningWindow);
 assert.equal(live.urgent,pause.timePhase==='return');
 assert.equal(live.urgent,true);
 assert.equal(pause.stakes.exposedCount,r.loot.length);
 assert.equal(pause.stakes.secured,0);
 const speed=live.cargo.pct,travel=live.straightSeconds;
 // Protection changes what will be lost, not travel physics or clock.
 const protectedId=r.loot[0].tid,protectedBase=t.lootBaseValue(r.loot[0]);
 gameWindow.explorationAction({dataset:{explore:'protect',i:'0',tid:String(protectedId)}});
 pause=t.v5ExtractionDecision();live=t.v5ReturnRisk();
 assert.equal(pause.pouchFree,1);
 assert.equal(pause.stakes.secured,protectedBase);
 assert.equal(pause.stakes.exposedCount,r.loot.length-1);
 assert.equal(live.cargo.pct,speed);
 assert.equal(live.straightSeconds,travel);
 assert.equal(live.planningWindow,impact.planningWindow);
 assert.equal(t.remaining(),timer);
 assert.ok(t.validCheckpoint(t.snapshotRun()));
 // A sealed surface vault has no real route until its hatch is used.
 r.vaultSealed=true;r.vaultHatchUsed=false;
 const sealedExit=t.v5ReturnRisk();
 assert.equal(sealedExit.blocked,true);
 assert.equal(sealedExit.planningWindow,null);
 assert.equal(sealedExit.urgent,false);
 assert.match(sealedExit.text,/まず非常ハッチを確認/);
 assert.doesNotMatch(sealedExit.text,/出口まで直線最短/);
 assert.equal(t.v5ExtractionDecision().phase,'hatch');
 r.vaultSealed=false;
 assert.ok(t.validCheckpoint(t.snapshotRun()));
 assert.deepEqual(checkpoint.containers.map(c=>({id:c.id,contents:c.contents})).find(c=>c.id===cache.id).contents,
  sealed,'the before-pickup saved cache contains the original sealed items');
});

test('R6.72 B1 U08 choice aligns live and paused clock at both sides of threshold, including a protected pouch',async()=>{
 let now=1_000_000;
 const {t,layout,basementLayout,gameWindow}=await harness(()=>.73,{now:()=>now});
 t.startRun();const r=t.runRef();
 r.player.x=layout.basementKey.x;r.player.y=layout.basementKey.y;
 assert.equal(t.useBasementInteraction(),true);
 r.player.x=layout.basementEntrance.x;r.player.y=layout.basementEntrance.y;
 assert.equal(t.useBasementInteraction(),true);
 assert.equal(r.undergroundEntered,true);assert.equal(r.duration,420);
 const ultra=basementLayout.authoredContainers.find(c=>c.id==='tiled-loot-10');
 r.player.x=ultra.x;r.player.y=ultra.y;
 t.openContainer();assert.equal(r.paused,true);
 const chest=r.containers.find(c=>c.id===ultra.id);
 assert.ok(chest.contents.length>=2);
 const sealed=chest.contents.map(x=>({id:x.id,q:x.q}));
 const path=t.v5JettisonReturnDistance();
 assert.equal(path.basis,'B1実地形の最短セル');
 const preview=t.v5PickupReturnImpact([...r.loot,...chest.contents],path);
 assert.ok(preview.afterSeconds>0&&preview.planningWindow<r.duration);
 for(const [offset,expectUrgent] of [[1.25,false],[.25,true]]){
  r.start=now-(r.duration-(preview.planningWindow+offset))*1000;
  const result=t.v5PickupReturnImpact([...r.loot,...chest.contents],path);
  assert.equal(result.urgent,expectUrgent,'open chest urgency mirrors pause threshold');
 }
 t.takeAllContainerItems({dataset:{container:chest.id,revision:String(r.lootOpenRevision||0)}});
 assert.deepEqual(r.loot.map(x=>({id:x.id,q:x.q})),sealed);
 const live=t.v5ReturnRisk(),decision=t.v5ExtractionDecision();
 assert.equal(live.routeSeconds,preview.afterSeconds,'live route uses the same actual sealed cargo');
 assert.equal(decision.lowerBound,preview.afterSeconds);
 assert.equal(decision.planningWindow,preview.planningWindow);
 assert.equal(live.planningWindow,preview.planningWindow);
 assert.equal(live.urgent,decision.timePhase==='return');
 assert.equal(live.urgent,true);
 // Guard may begin investigating the CACHE as a legitimate pickup effect;
 // protection and read-only previews must not advance those guard phases.
 const afterPickupEnemies=JSON.stringify(r.enemies),clock=t.remaining();
 for(let i=0;i<2;i++){
  const reward=r.loot[i];
  gameWindow.explorationAction({dataset:{explore:'protect',i:String(i),tid:String(reward.tid)}});
 }
 const secured=t.v5ExtractionDecision();
 assert.equal(secured.pouchFree,0);
 assert.equal(secured.stakes.protectedCount,2);
 assert.equal(secured.stakes.exposedCount,r.loot.length-2);
 assert.equal(t.v5ReturnRisk().planningWindow,live.planningWindow);
 assert.equal(t.v5ReturnRisk().routeSeconds,live.routeSeconds);
 assert.equal(t.remaining(),clock,'protection cannot extend the B1 clock');
 assert.equal(JSON.stringify(r.enemies),afterPickupEnemies,'protect does not move guards');
 assert.match(t.v5ExtractionDecisionHTML(),/保護済 /);
 assert.doesNotMatch(t.v5ExtractionDecisionHTML(),/ポーチ空き \d+枠/,'full pouch is never advertised as free');
 assert.ok(t.validCheckpoint(t.snapshotRun()));
});

test('R6.72 only one return window source, and Safari loads updated script',()=>{
 const js=read('exploration.js'),index=read('index.html');
 assert.match(js,/function v5ReturnPlanningWindow\(seconds\)/);
 assert.match(js,/const planningWindow=v5ReturnPlanningWindow\(travelFloor\)/);
 assert.match(js,/const planningWindow=blocked\?null:travel\.planningWindow/);
 assert.match(js,/planningWindow:v5ReturnPlanningWindow\(afterSeconds\)/);
 assert.match(js,/Math\.floor\(remaining\(\)\)<=v5ReturnPlanningWindow\(afterSeconds\)/);
 assert.match(js,/const urgent=planningWindow!==null&&Math\.floor\(remainingSeconds\)<=planningWindow/);
 assert.doesNotMatch(js,/remaining\(\)<Math\.max\(75,afterSeconds\*3\)/);
 assert.equal((index.match(/returnchoice=R6\.72/g)||[]).length,1);
 assert.match(index,/exploration\.js[^"]*returnchoice=R6\.72/);
 assert.doesNotMatch(index,/exploration\.css[^"]*returnchoice=R6\.72/);
});


// R6.73: A small, view-only first-run hint should teach the real control
// order and respond to actual protected inventory. It must NEVER become a
// tutorial checkpoint or pause the active-raid bag behind the player's back.
test('R6.73 first V5 sortie coaches real open-take-protect-extract controls and optional keys',async()=>{
 let now=1_000_000;
 const {t,layout,dom,gameWindow,state,received}=await harness(()=>.23,{now:()=>now});
 const pre=t.contents(),starting=JSON.stringify(state.exploreRun);
 assert.match(pre,/鍵や地下は任意です/);
 assert.match(pre,/右下「調べる」→開封画面で「取る」→「探索に戻る」/);
 assert.match(pre,/バッグを開いている間は敵・時計が動きます/);
 assert.match(pre,/緑の出口で「脱出する」/);
 assert.match(pre,/地上は5分。地下は任意/);
 assert.doesNotMatch(pre,/5分以内に出口で「調べる」/);
 assert.equal(JSON.stringify(state.exploreRun),starting,'reading first-run briefing is pure');
 t.startRun();const r=t.runRef();
 r.enemies=[];r.pendingGuardPosts=[];
 assert.match(t.v5ObjectiveText(),/まず物資を調べよう／鍵と地下は任意/);
 assert.match(t.v5IntroCoachHint(),/左下をタッチして移動/);
 const cache=layout.authoredContainers.find(c=>c.id==='tiled-loot-8');
 r.player.x=cache.x;r.player.y=cache.y;
 assert.match(t.v5IntroCoachHint(),/開封画面で「取る」/);
 t.openContainer();assert.equal(r.paused,true);
 const opened=r.containers.find(c=>c.id===r.lootOpenId);
 assert.equal(opened.id,cache.id);
 const sealed=opened.contents.map(v=>({id:v.id,q:v.q}));
 assert.ok(sealed.length>0);
 const chestHTML=t.pausePanel();
 assert.match(chestHTML,/data-explore="loot-take"/);
 assert.match(chestHTML,/data-explore="loot-close"/);
 assert.equal(t.v5IntroCoachHint(),'','opening loot is a real pause, not a tooltip');
 t.takeContainerItem({dataset:{container:opened.id,i:'0',revision:String(r.lootOpenRevision||0)}});
 assert.equal(r.loot.length,1);
 assert.deepEqual(r.loot.map(v=>({id:v.id,q:v.q})),sealed.slice(0,1));
 assert.equal(t.v5IntroCoachHint(),'');
 t.closeContainer();assert.equal(r.paused,false);
 const fresh=t.v5IntroCoachHint();
 assert.match(fresh,/⏸で停止→安全ポーチに最大2点保護→出口で「脱出する」/);
 assert.match(t.v5ObjectiveText(),/財宝を保護して出口へ／鍵と地下は任意/);
 const clock=t.remaining();
 t.togglePause();assert.equal(r.paused,true);
 assert.match(t.pausePanel(),/data-explore="auto-protect"/);
 assert.match(t.pausePanel(),/data-explore="protect"/);
 gameWindow.explorationAction({dataset:{explore:'auto-protect'}});
 assert.equal(r.safeIds.length,1,'actual single acquired item receives pouch protection');
 assert.equal(r.safeIds[0],r.loot[0].tid);
 assert.equal(t.remaining(),clock,'pause-menu protection never spends active time');
 t.togglePause();assert.equal(r.paused,false);
 assert.match(t.v5IntroCoachHint(),/保護できた！ 緑の出口で「脱出する」/);
 r.player.x=t.exitPoint().x;r.player.y=t.exitPoint().y;
 assert.match(t.v5IntroCoachHint(),/緑の出口に到着：右下「脱出する」で帰還/,
  'real exit action takes priority over still-active protection instructions');
 const action={dataset:{},textContent:'',disabled:true,setAttribute(name,value){this[name]=value}};
 dom.set('exp-interact',action);
 t.updateHUD(true);
 assert.equal(action.textContent,'脱出する','right-hand control matches first-run guide');
 assert.equal(action.dataset.context,'exit');
 assert.equal(Object.hasOwn(t.snapshotRun(),'introCoach'),false);
 assert.ok(t.validCheckpoint(t.snapshotRun()));
 gameWindow.explorationAction({dataset:{explore:'context',context:'exit'}});
 assert.equal(state.exploreLastResult?.status,'escaped');
 assert.deepEqual(received.map(v=>({id:v.id,q:v.q})),sealed.slice(0,1));
 assert.ok(!Object.hasOwn(state.exploreLastResult||{},'introCoach'));
});

test('R6.73 first-run coach does not revive after expiry/restore or leak into V4; Safari script refreshed',async()=>{
 let now=1_000_000;
 const {t,layout,state,gameWindow}=await harness(()=>.23,{now:()=>now});
 t.startRun();const r=t.runRef();
 r.enemies=[];r.pendingGuardPosts=[];
 const cache=r.containers.find(c=>c.contents.length);
 r.player.x=cache.x;r.player.y=cache.y;
 t.openContainer();
 t.takeContainerItem({dataset:{container:cache.id,i:'0',revision:String(r.lootOpenRevision||0)}});
 t.closeContainer();
 assert.match(t.v5IntroCoachHint(),/⏸で停止/);
 now+=9000;
 assert.equal(t.v5IntroCoachHint(),'','pickup coaching disappears after eight active seconds');
 const saved=t.snapshotRun();
 assert.equal(Object.hasOwn(saved,'introCoach'),false);
 state.exploreRun=saved;t.resetRun();t.restoreRunIfNeeded();
 assert.ok(t.runRef().paused);
 t.togglePause();
 assert.equal(t.v5IntroCoachHint(),'','restored raids cannot restart first-run coaching');
 const legacy=await harness(()=>.23,{now:()=>now});
 legacy.gameWindow.explorationAction({dataset:{explore:'layout-classic'}});
 legacy.t.startRun();
 assert.equal(legacy.t.runRef().mapVersion,4);
 assert.equal(legacy.t.v5IntroCoachHint(),'');
 assert.equal(legacy.t.v5ObjectiveText(),'');
 const index=read('index.html'),js=read('exploration.js'),css=read('exploration.css');
 assert.equal((index.match(/firstsortie=R6\.73/g)||[]).length,1);
 assert.match(index,/exploration\.js[^"]*firstsortie=R6\.73/);
 assert.doesNotMatch(index,/exploration\.css[^"]*firstsortie=R6\.73/);
 assert.match(js,/緑の出口に到着：右下「脱出する」で帰還/);
 assert.match(js,/バッグを開いている間は敵・時計が動きます/);
 assert.match(css,/\.exp-action-toast\[data-guide="true"\]\{[^}]*pointer-events:none!important/);
});


// R6.74: first-time players use the existing 1F/B1 map, not a fictional
// arrow straight through walls. Opening it freezes the real sortie clock.
test('R6.74 first sortie explains exact paused map exit lookup on both real floors',async()=>{
 let now=1_000_000;
 const {t,layout,basementLayout,gameWindow}=await harness(()=>.73,{now:()=>now});
 const intro=t.contents();
 assert.match(intro,/画面上部「詳細地図」の青＝現在地・緑＝脱出口/);
 assert.match(intro,/地図を開いている間は時間停止/);
 assert.match(intro,/保護品を捨てると財宝そのものも失います/);
 assert.match(intro,/data-explore="preview-map"/);
 t.startRun();const r=t.runRef();
 assert.match(t.contents(),/id="exp-map-toggle"[^>]*data-explore="field-map"/);
 const before=t.remaining();
 gameWindow.explorationAction({dataset:{explore:'field-map'}});
 assert.equal(r.paused,true);
 assert.equal(r.showMap,true);
 const groundMap=t.pausePanel();
 assert.match(groundMap,/施設詳細地図｜地上1F/);
 assert.match(groundMap,/青＝現在地、緑＝この階の脱出口/);
 assert.match(groundMap,/地図を開いている間は探索時間が止まります/);
 assert.ok(groundMap.includes('cx="'+layout.fixedExit.x+'" cy="'+layout.fixedExit.y+'"'),
  'real Tiled 1F exit must be marked in green');
 assert.match(groundMap,/data-explore="map-back"/);
 now+=8000;
 assert.equal(t.remaining(),before,'reading ground map freezes clock');
 gameWindow.explorationAction({dataset:{explore:'map-back'}});
 assert.equal(r.paused,false);
 assert.equal(r.showMap,false);
 assert.equal(t.remaining(),before);
 r.player.x=layout.basementKey.x;r.player.y=layout.basementKey.y;
 assert.equal(t.useBasementInteraction(),true);
 r.player.x=layout.basementEntrance.x;r.player.y=layout.basementEntrance.y;
 assert.equal(t.useBasementInteraction(),true);
 assert.equal(r.undergroundEntered,true);
 const b1Snapshot=t.snapshotRun();
 const b1Before=t.remaining();
 gameWindow.explorationAction({dataset:{explore:'field-map'}});
 const underground=t.pausePanel();
 assert.match(underground,/施設詳細地図｜B1 地下保管庫/);
 assert.match(underground,/B1専用出口/);
 assert.ok(underground.includes('cx="'+basementLayout.fixedExit.x+'" cy="'+basementLayout.fixedExit.y+'"'),
  'real B1 exit is distinct from surface exit and uses shared Tiled map');
 now+=6000;assert.equal(t.remaining(),b1Before,'reading B1 map freezes clock');
 gameWindow.explorationAction({dataset:{explore:'map-back'}});
 assert.equal(r.paused,false);
 assert.equal(t.remaining(),b1Before);
 const after=t.snapshotRun();
 for(const key of ['containers','loot','safeIds','riskUids'])
  assert.deepEqual(after[key],b1Snapshot[key],'map explanation must not mutate '+key);
 assert.ok(t.validCheckpoint(after));
});

test('R6.74 real protected loot discard states named stakes and requires explicit yes before releasing pouch',async()=>{
 let now=1_000_000;
 const {t,layout,gameWindow,received,state}=await harness(()=>.73,{now:()=>now});
 t.startRun();const r=t.runRef();
 r.enemies=[];r.pendingGuardPosts=[];
 const cache=layout.authoredContainers.find(c=>c.id==='tiled-loot-8');
 r.player.x=cache.x;r.player.y=cache.y;
 t.openContainer();assert.equal(r.paused,true);
 const chest=r.containers.find(c=>c.id===r.lootOpenId);
 const sealed=chest.contents.map(v=>({id:v.id,q:v.q}));
 assert.ok(sealed.length>=2,'real pre-rolled surface loot gives two protected choices');
 t.takeAllContainerItems({dataset:{container:chest.id,revision:String(r.lootOpenRevision||0)}});
 t.closeContainer();assert.equal(r.paused,false);
 assert.deepEqual(r.loot.map(v=>({id:v.id,q:v.q})),sealed);
 gameWindow.explorationAction({dataset:{explore:'auto-protect'}});
 assert.equal(r.safeIds.length,2);
 const chosen=r.loot.find(x=>r.safeIds.includes(x.tid));
 const i=r.loot.findIndex(x=>x.tid===chosen.tid),name=ITEMS.find(x=>x.id===chosen.id).name;
 const rows=t.lootRowsV5();
 assert.match(rows,/は安全ポーチに保護中。捨てると財宝自体が失われ、保護枠が1枠空く。確認画面あり/);
 assert.match(rows,/🔒捨てる/,'protected discard should not look like ordinary discard');
 const button={dataset:{explore:'drop',i:String(i),tid:String(chosen.tid)},textContent:'🔒捨てる',setAttribute(){}};
 const untouched=()=>({loot:JSON.stringify(r.loot),safe:JSON.stringify(r.safeIds),
  sealed:JSON.stringify(r.containers),guard:JSON.stringify(r.enemies),time:t.remaining()});
 const before=untouched();
 const messages=[];
 gameWindow.confirm=prompt=>{messages.push(prompt);return false};
 gameWindow.explorationAction(button);
 assert.deepEqual(untouched(),before,'cancelled native confirmation never loses protected loot');
 assert.equal(messages.length,1);
 assert.ok(messages[0].includes(name));
 assert.match(messages[0],/売却基準/);
 assert.match(messages[0],/財宝そのものが失われ/);
 assert.match(messages[0],/安全ポーチの空きが1枠増えます/);
 assert.match(messages[0],/保護を外すだけなら「🔒」/);
 gameWindow.confirm=undefined;
 gameWindow.explorationAction(button);
 assert.deepEqual(untouched(),before,'if native confirmation is unavailable, protected loot must fail CLOSED');
 assert.match(r.message,/確認画面が必要/);
 gameWindow.confirm=()=>true;
 gameWindow.explorationAction(button);
 assert.equal(r.safeIds.length,1,'confirmed destruction releases exactly one protected slot');
 assert.equal(r.loot.some(x=>x.tid===chosen.tid),false);
 assert.equal(r.safeIds.includes(chosen.tid),false);
 assert.equal(chest.contents.length,0,'permanent discard does not refill opened container');
 assert.match(r.message,/保護品を破棄/);
 assert.equal(t.remaining(),before.time,'confirmation itself cannot secretly advance clock');
 assert.ok(t.validCheckpoint(t.snapshotRun()));
 const protectedLeft=r.loot.filter(x=>r.safeIds.includes(x.tid)).map(v=>({id:v.id,q:v.q}));
 assert.equal(protectedLeft.length,1);
 t.lose('検証用の脱出失敗');
 assert.equal(state.exploreLastResult.status,'lost');
 assert.deepEqual(received.map(v=>({id:v.id,q:v.q})),protectedLeft,
  'only remaining protected actual loot pays on failure, never the discarded treasure');
 t.lose('二度目');assert.equal(received.length,1,'failed raid cannot pay twice');
});

test('R6.74 protected discard is a named V5 risk; normal discard still uses two taps and V4 stays unchanged',async()=>{
 const {t,gameWindow}=await harness(()=>.31);
 t.startRun();const r=t.runRef();
 r.loot=[{id:'ITM-00001',q:0,tid:1},{id:'ITM-00002',q:0,tid:2}];
 r.lootSerial=3;r.safeIds=[1];
 assert.match(t.lootRowsV5(),/🔒捨てる/);
 assert.match(t.lootRowsV5(),/家電製品を捨てる（確認が必要）">捨てる/);
 const normal={dataset:{explore:'drop',i:'1',tid:'2'},textContent:'捨てる',setAttribute(){}};
 gameWindow.explorationAction(normal);
 assert.equal(r.loot.length,2);
 assert.equal(normal.textContent,'確認');
 gameWindow.explorationAction(normal);
 assert.deepEqual(r.loot.map(x=>x.tid),[1]);
 assert.deepEqual(r.safeIds,[1]);
 assert.ok(t.validCheckpoint(t.snapshotRun()));
 const legacy=await harness(()=>.31);
 legacy.gameWindow.explorationAction({dataset:{explore:'layout-classic'}});
 legacy.t.startRun();const old=legacy.t.runRef();
 old.loot=[{id:'ITM-00001',q:0,tid:1}];old.lootSerial=2;old.safeIds=[1];
 assert.doesNotMatch(legacy.t.contents(),/exp-sortie-guide/);
 assert.ok(legacy.t.validCheckpoint(legacy.t.snapshotRun()));
 const index=read('index.html');
 assert.equal((index.match(/exitpouch=R6\.74/g)||[]).length,1);
 assert.match(index,/exploration\.js[^"]*exitpouch=R6\.74/);
 assert.doesNotMatch(index,/exploration\.css[^"]*exitpouch=R6\.74/);
 const css=read('exploration.css');
 assert.match(css,/\.exp-playing \.exp-loot-valued \[data-explore="drop"\][^{}]*\{[^}]*min-height:42px/);
 assert.match(css,/\.exp-playing \.exp-loot-valued \.exp-safe-toggle,[\s\S]*?\.exp-playing \.exp-loot-valued \[data-explore="drop"\],[\s\S]*?\{\s*min-height:44px;/);
});


// R6.75: all three views should tell one true story. The paused decision
// contains stakes/weight once; the live bag explains its *unpaused* nature;
// the map identifies the current floor's actual exit. No new panel or save.
test('R6.75 1F live bag and paused return summary agree on straight-only basis without repeated warnings',async()=>{
 let now=1_000_000;
 const {t,layout,dom,gameWindow}=await harness(()=>.73,{now:()=>now});
 t.startRun();const r=t.runRef();
 const running=t.contents(),startDecision=t.v5ExtractionDecision();
 assert.equal(startDecision.floor,'1F');
 assert.match(running,/id="exp-vault-objective">まず物資を調べよう／鍵と地下は任意/);
 assert.doesNotMatch(running,/id="exp-vault-objective">🔑警備室でカードキーを探せ/);
 assert.match(running,/バッグ中も敵と時間は進行。安全に整理するなら⏸で一時停止/);
 assert.match(running,/容量の70%超から減速し、🔒保護品にも重量があります/);
 assert.match(running,/id="exp-loot-exit-distance">1F出口への直線距離を計算中/);
 const text={textContent:''};dom.set('exp-loot-exit-distance',text);
 t.updateHUD(true);
 assert.match(text.textContent,/出口まで直線最短/);
 assert.equal(t.v5ReturnRisk().planningWindow,startDecision.planningWindow);
 const clock=t.remaining(),saved=t.snapshotRun();
 t.togglePause();assert.equal(r.paused,true);
 const paused=t.pausePanel(),decision=t.v5ExtractionDecision();
 assert.match(paused,/直線最短は経路・戦闘を含まない下限です。1Fは壁の迂回を含みません/);
 assert.doesNotMatch(paused,/B1は壁を避けた最短セル経路の移動下限/);
 assert.match(paused,/参考の帰還枠はゲームの安全判定ではありません/);
 assert.equal((paused.match(/現在の移動速度：/g)||[]).length,0,
  'V5 must not repeat cargo pct beneath its main decision/stakes section');
 assert.equal((paused.match(/死亡・時間切れ・途中撤退では/g)||[]).length,1,
  'pouch and equipment failure summary belongs in one compact row');
 assert.match(paused,/🔒保護品も重量に含まれます/);
 assert.match(paused,/持込装備を失い、保護した最大2点だけ回収できます/);
 assert.match(paused,/data-explore="map"/);
 const map=t.mapPanel();
 assert.match(map,/緑の印がこの階の実際の出口/);
 assert.match(map,/直線方角は進める道を保証しません/);
 assert.ok(map.includes('cx="'+layout.fixedExit.x+'" cy="'+layout.fixedExit.y+'"'));
 now+=5_000;assert.equal(t.remaining(),clock,'reading paused screens never advances time');
 const check=t.snapshotRun();
 for(const key of ['loot','containers','safeIds','stats','enemies'])
  assert.deepEqual(check[key],saved[key],'help copy cannot alter '+key);
 assert.ok(t.validCheckpoint(check));
 const old=await harness(()=>.31,{now:()=>now});
 old.gameWindow.explorationAction({dataset:{explore:'layout-classic'}});
 old.t.startRun();old.t.togglePause();
 assert.match(old.t.pausePanel(),/現在の移動速度：/,'V4 retains its original reference');
 assert.doesNotMatch(old.t.contents(),/バッグ中も敵と時間は進行/);
});

test('R6.75 B1 paused route and baggage hints use same walkable-cell basis and do not deny mapped turns',async()=>{
 let now=1_000_000;
 const {t,layout,basementLayout,dom}=await harness(()=>.73,{now:()=>now});
 t.startRun();const r=t.runRef();
 r.enemies=[];r.pendingGuardPosts=[];
 r.player.x=layout.basementKey.x;r.player.y=layout.basementKey.y;
 assert.equal(t.useBasementInteraction(),true);
 r.player.x=layout.basementEntrance.x;r.player.y=layout.basementEntrance.y;
 assert.equal(t.useBasementInteraction(),true);
 assert.equal(r.undergroundEntered,true);
 const active=t.contents();
 assert.match(active,/id="exp-vault-objective">B1一方通行：地下専用脱出口へ/);
 assert.match(active,/id="exp-loot-exit-distance">B1出口への実通路距離を計算中/);
 assert.doesNotMatch(active,/id="exp-loot-exit-distance">1F出口への直線距離/);
 // Genuine sealed B1 cache gives cargo; force test-only carrying capacity
 // low enough to exercise an actual optional discard, without rerolling loot.
 const cache=basementLayout.authoredContainers.find(c=>c.id==='tiled-loot-10');
 r.player.x=cache.x;r.player.y=cache.y;
 t.openContainer();assert.equal(r.paused,true);
 const source=r.containers.find(c=>c.id===r.lootOpenId);
 const sealed=source.contents.map(v=>({id:v.id,q:v.q}));
 assert.ok(sealed.length>=2);
 t.takeAllContainerItems({dataset:{container:source.id,revision:String(r.lootOpenRevision||0)}});
 assert.deepEqual(r.loot.map(v=>({id:v.id,q:v.q})),sealed);
 t.closeContainer();
 r.stats.weightLimit=Math.max(1,t.v5CargoRisk().weight/10-1);
 const risk=t.v5ReturnRisk(),pause=t.v5ExtractionDecision();
 assert.equal(pause.lowerBound,risk.routeSeconds);
 assert.equal(pause.planningWindow,risk.planningWindow);
 assert.ok(risk.routeSeconds>risk.straightSeconds,'B1 actual shortest corridor is longer than straight line');
 t.togglePause();assert.equal(r.paused,true);
 const html=t.pausePanel();
 assert.match(html,/B1は壁を避けた最短セル経路の移動下限です/);
 assert.doesNotMatch(html,/直線最短は経路・戦闘を含まない下限です/,
  'B1 should not be described as a straight line');
 const route=t.v5BasementCurrentRoute();
 assert.equal(route.secondsAtCurrentLoad,pause.lowerBound);
 assert.match(t.mapPanel(),/現在地 → B1専用出口：通れるセルの最短経路/);
 const drop=t.v5JettisonAdvice(),dropHTML=t.v5JettisonAdviceHTML();
 assert.ok(drop,'genuine B1 sealed loot at low capacity yields a discretionary discard');
 assert.match(dropHTML,/実際の敵・戦闘・曲がる際の操作時間・立ち止まりは含みません/);
 assert.doesNotMatch(dropHTML,/実際の敵・戦闘・曲がり角・操作時間は含みません/);
 const display={textContent:''};dom.set('exp-loot-exit-distance',display);
 t.updateHUD(true);
 assert.match(display.textContent,/B1出口へ実通路の移動目安約/);
 assert.doesNotMatch(display.textContent,/出口まで直線最短/);
 const before=t.snapshotRun(),time=t.remaining();
 t.mapPanel();t.pausePanel();t.v5ReturnRisk();t.v5ExtractionDecision();
 const after=t.snapshotRun();
 for(const key of ['loot','containers','safeIds','enemies','stats'])
  assert.deepEqual(after[key],before[key],'reference views must not mutate '+key);
 assert.equal(t.remaining(),time);
 assert.ok(t.validCheckpoint(after));
});

test('R6.75 single-floor copy is in the shipped Safari JS only; V5 HUD remains touch-neutral',()=>{
 const js=read('exploration.js'),html=read('index.html'),css=read('exploration.css');
 assert.match(js,/const distanceCaveat=d\.floor==='B1'/);
 assert.match(js,/const travelCaveat=run\.undergroundEntered/);
 assert.match(js,/バッグ中も敵と時間は進行。安全に整理するなら⏸で一時停止/);
 assert.match(js,/id="exp-vault-objective">'\+escapeHTML\(v5ObjectiveText\(\)\)/);
 assert.doesNotMatch(js,/id="exp-vault-objective">🔑警備室でカードキーを探せ/);
 assert.match(css,/\.exp-action-toast\[data-guide="true"\]\{[^}]*pointer-events:none!important/);
 assert.equal((html.match(/crosspanel=R6\.75/g)||[]).length,1);
 assert.match(html,/exploration\.js[^"]*crosspanel=R6\.75/);
 assert.doesNotMatch(html,/exploration\.css[^"]*crosspanel=R6\.75/);
});

 
// R6.76: first-minutes threat/exit priority is gameplay-facing. Keep the
// real V5 run, sealed return clock and HUD computation; only the sight
// situation is explicitly supplied to isolate priority without moving AI.
test('R6.76 urgent extraction outranks searching, never an actual sighting or pursuit',async()=>{
 let now=1_000_000;
 const {t,layout}=await harness(()=>.73,{now:()=>now});
 t.startRun();const r=t.runRef();
 r.enemies=[];r.pendingGuardPosts=[];
 r.player.x=layout.fixedExit.x-100;r.player.y=layout.fixedExit.y;
 assert.ok(!t.v5ExitDirection().near,'position must be outside actual exit button range');
 assert.equal(t.v5ReturnRisk().urgent,false,'with time to spare, ordinary search remains visible');
 const search={mode:'search',label:'捜索中・残り6秒'};
 const normal=t.v5CompactHudBrief(null,search,now);
 assert.equal(normal.level,'warning');
 assert.equal(normal.text,search.label);
 now+=280_000;
 assert.equal(t.v5ReturnRisk().urgent,true,'clock is now inside the shared return planning window');
 const before=t.snapshotRun();
 const urgent=t.v5CompactHudBrief(null,search,now);
 assert.equal(urgent.level,'urgent');
 assert.match(urgent.text,/帰還優先/);
 for(const [mode,level] of [['chase','danger'],['notice','warning'],['evade','warning']]){
  const active=t.v5CompactHudBrief(null,{mode,label:'危険 '+mode},now);
  assert.deepEqual(active,{text:'危険 '+mode,level},mode+' takes precedence over the clock');
 }
 assert.deepEqual(t.snapshotRun(),before,'checking advice cannot alter real raid, enemies, clock, or loot');
 assert.ok(t.validCheckpoint(before));
});

test('R6.76 optional first-sortie hints stop for nearby searching guards but not distant ones',async()=>{
 const {t}=await harness(()=>.73);
 t.startRun();const r=t.runRef();
 assert.ok(r.introCoach,'a new V5 sortie has the transient first-run guide');
 r.enemies=[];r.pendingGuardPosts=[];
 const original=t.v5IntroCoachHint();
 assert.ok(original,'the ordinary first-movement hint remains');
 const p=r.player;
 r.enemies=[{mode:'search',x:p.x+100,y:p.y}];
 const before=JSON.stringify(r.enemies);
 assert.equal(t.v5IntroCoachHint(),'','nearby searching guard suppresses optional advice');
 assert.equal(JSON.stringify(r.enemies),before,'coaching must never touch searching AI');
 r.enemies[0].x=p.x+600;
 assert.ok(t.v5IntroCoachHint(),'distant search must not erase useful first-run onboarding');
 r.enemies[0].mode='chase';
 assert.equal(t.v5IntroCoachHint(),'','active pursuit always suppresses onboarding');
});

test('R6.76 Safari delivery retains existing controls and isolates the new HUD logic',()=>{
 const script=read('exploration.js'),index=read('index.html');
 assert.match(script,/if\(stealth&&stealth\.mode!=='hidden'&&stealth\.mode!=='search'\)/);
 assert.match(script,/if\(v5ObservedReturnPressure\(\)\.searching\)return ''/);
 assert.equal((index.match(/gameplayalert=R6\.76/g)||[]).length,1);
 assert.match(index,/exploration\.js[^"]*gameplayalert=R6\.76/);
 assert.doesNotMatch(index,/exploration\.css[^"]*gameplayalert=R6\.76/);
 assert.match(script,/id="exp-stick-zone"/);
 assert.match(script,/id="exp-map-toggle"/);
});


// R6.77: actual sealed goods + real joystick/Tiled collision + live sentries.
// The same surface and B1 pre-choice conditions are shared; only voluntary
// cargo disposal differs. Scripted bots are not human win-rate estimates.
test('R6.77 natural 1F-to-B1 U08/U09/both compares trim-vs-retain cargo without changing guard AI',async tctx=>{
 const readings=[];let sawSlow=false,sawAlert=false;
 for(const seed of [.23,.73]){
  for(const strategy of ['u09','u08','both']){
   const light=await r667B1FirstLootDecision(seed,strategy,null,'trim');
   const full=await r667B1FirstLootDecision(seed,strategy,null,'retain');
   assert.deepEqual(light.fork.guards,full.fork.guards,'same real guards at fork');
   assert.deepEqual(light.fork.pending,full.fork.pending,'same authored sentry posts');
   assert.deepEqual(light.fork.sealed,full.fork.sealed,'same sealed contents');
   assert.equal(light.fork.remaining,full.fork.remaining,'paused sorting freezes the clock');
   assert.deepEqual(light.fork.safe,full.fork.safe,'safe pouch unchanged');
   assert.ok(light.fork.speed>=full.fork.speed);
   assert.ok(light.fork.speed>=85);
   for(const row of [light,full]){
    assert.ok(row.legs.some(v=>v.label.startsWith('B1')&&v.seconds>0),'real B1 navigation occurs');
    assert.ok(row.opened.some(v=>v.cache==='tiled-loot-8'),'first real surface box collected');
    assert.ok(row.opened.some(v=>v.cache==='tiled-loot-3'),'second real surface box collected');
    assert.ok(['escaped','lost'].includes(row.settlement));
    assert.ok(row.postForkSeconds>0);
    assert.ok(row.b1Guides.some(g=>g.steps>=0),'real mapped return information remains available');
    sawAlert ||= row.postForkAlert>0;
   }
   sawSlow ||= light.endSpeed>full.endSpeed||light.fork.speed>full.fork.speed;
   const compact=row=>({status:row.settlement,seconds:row.postForkSeconds,
    alert:row.postForkAlert,hits:row.postForkHits,entrySpeed:row.fork.speed,
    endSpeed:row.endSpeed,discarded:row.discarded,value:row.returnedValue,
    guides:row.b1Guides});
   readings.push({seed,strategy,light:compact(light),full:compact(full)});
  }
 }
 assert.equal(readings.length,6);
 assert.ok(sawSlow,'genuine cargo makes a measurable mobility tradeoff on at least one route');
 assert.ok(sawAlert,'the real guards must become alert on at least one route');
 tctx.diagnostic('R6.77 natural live-guard return and cargo matrix (not win rates): '+JSON.stringify(readings));
});


test('R6.77 actual sealed 1F loot gives the same exact travel floor in HUD, chest preview and pause',async()=>{
 // Use a deterministic clock: a 1ms wall-clock tick is not a gameplay
 // mutation and must not make a pure-display snapshot comparison flaky.
 const {t,layout}=await harness(()=>.73,{now:()=>1_000_000});
 t.startRun();const r=t.runRef();
 r.enemies=[];r.pendingGuardPosts=[];
 const cache=layout.authoredContainers.find(c=>c.id==='tiled-loot-8');
 r.player.x=cache.x;r.player.y=cache.y;
 t.openContainer();assert.equal(r.paused,true);
 const opened=r.containers.find(c=>c.id===r.lootOpenId);
 assert.equal(opened?.id,cache.id);
 t.takeAllContainerItems({dataset:{container:opened.id,revision:String(r.lootOpenRevision||0)}});
 assert.ok(r.loot.length>0,'real sealed ground-floor loot is carried');
 t.closeContainer();assert.equal(r.paused,false);
 let fractional=0;
 for(const limit of [3.7,5.9,8.3,10.7,15.1]){
  r.stats.weightLimit=limit;
  const factor=t.carrySpeedFactor(r.loot,limit);
  if(Math.abs(factor*100-Math.round(factor*100))>.001)fractional++;
  const old=t.snapshotRun();
  const route=t.v5JettisonReturnDistance();
  assert.equal(route.basis,'1F出口までの直線');
  const preview=t.v5PickupReturnImpact(r.loot,route);
  const hud=t.v5ReturnRisk(),pause=t.v5ExtractionDecision();
  assert.equal(hud.straightSeconds,preview.beforeSeconds,'HUD must not round speed before timing');
  assert.equal(pause.lowerBound,hud.straightSeconds,'paused and live travel use identical speed');
  assert.equal(hud.planningWindow,preview.planningWindow,'return decision buffer matches');
  assert.equal(pause.timePhase,hud.urgent?'return':pause.timePhase,
   'if live time is urgent the paused time verdict must also be return');
  assert.deepEqual(t.snapshotRun(),old,'display calculations cannot change sealed loot or game state');
 }
 assert.ok(fractional>0,'fixture exercises real non-integer load percent');
});
test('R6.77 Safari refresh only the changed JS, not map, input or loot rules',()=>{
 const game=read('exploration.js'),html=read('index.html');
 assert.match(game,/carrySpeedFactor\(loot,run\.stats\.weightLimit\)/);
 assert.equal((html.match(/routefactor=R6\.77/g)||[]).length,1);
 assert.match(html,/exploration\.js[^"]*routefactor=R6\.77/);
 assert.doesNotMatch(html,/exploration\.css[^"]*routefactor=R6\.77/);
 assert.match(game,/id="exp-stick-zone"/);
 assert.match(game,/id="exp-map-toggle"/);
});


// R6.78: B1 real sealed cargo, current paused inventory, and the exact
// unprotected item token must all agree. This is a navigation affordance,
// not an auto-discard, weight change, extra RNG roll or a new save field.
test('R6.78 paused B1 weight advice points to exactly one real unprotected bag item across sorts',async()=>{
 const {t,layout,basementLayout,gameWindow,dom}=await harness(()=>.73);
 t.startRun();const r=t.runRef();
 r.enemies=[];r.pendingGuardPosts=[];
 r.player.x=layout.basementKey.x;r.player.y=layout.basementKey.y;
 assert.equal(t.useBasementInteraction(),true);
 r.player.x=layout.basementEntrance.x;r.player.y=layout.basementEntrance.y;
 assert.equal(t.useBasementInteraction(),true);
 assert.equal(r.undergroundEntered,true);
 const cache=basementLayout.authoredContainers.find(c=>c.id==='tiled-loot-10');
 r.player.x=cache.x;r.player.y=cache.y;
 t.openContainer();assert.equal(r.paused,true);
 const source=r.containers.find(c=>c.id===r.lootOpenId);
 assert.equal(source.id,cache.id);
 t.takeAllContainerItems({dataset:{container:source.id,revision:String(r.lootOpenRevision||0)}});
 assert.ok(r.loot.length>=2,'genuine U08 items');
 t.closeContainer();
 r.stats.weightLimit=Math.max(1,t.v5CargoRisk().weight/10-1);
 const candidate=t.v5JettisonAdvice();
 assert.ok(candidate&&candidate.gain>=2,'genuine sealed U08 bag offers a speed recovery');
 assert.ok(!r.safeIds.includes(candidate.tid));
 t.togglePause();assert.equal(r.paused,true);
 const before=t.snapshotRun(),clock=t.remaining();
 const html=t.pausePanel();
 assert.match(html,/data-explore="jettison-find">候補を一覧で確認/);
 assert.equal((html.match(/data-jettison-candidate="true"/g)||[]).length,1);
 assert.match(html,/重量調整候補・破棄は自分で判断/);
 assert.match(html,new RegExp('data-jettison-candidate="true"[^>]*>[\\s\\S]*?data-explore="protect"[^>]*data-tid="'+candidate.tid+'"'));
 assert.doesNotMatch(t.lootRowsV5(),/data-jettison-candidate|重量調整候補/,'live bag has no paused discard marker');
 for(const mode of ['weight','recent','value']){
  gameWindow.explorationAction({dataset:{explore:'bag-sort',sort:mode}});
  assert.equal(t.v5JettisonAdvice().tid,candidate.tid);
  const again=t.pausePanel();
  assert.equal((again.match(/data-jettison-candidate="true"/g)||[]).length,1);
  assert.match(again,new RegExp('data-jettison-candidate="true"[^>]*>[\\s\\S]*?data-explore="protect"[^>]*data-tid="'+candidate.tid+'"'));
 }
 let focused=0,scrolled=0;
 dom.set('exp-pause-layer',{querySelector(selector){
  assert.equal(selector,'.exp-pause-loot [data-jettison-candidate="true"]');
  return {scrollIntoView(opts){scrolled++;assert.deepEqual(opts,{block:'nearest',behavior:'auto'})},
   focus(opts){focused++;assert.deepEqual(opts,{preventScroll:true})}};
 }});
 gameWindow.explorationAction({dataset:{explore:'jettison-find'}});
 assert.equal(scrolled,1);
 assert.equal(focused,1);
 assert.deepEqual(t.snapshotRun().loot,before.loot,'navigation cannot discard a single item');
 assert.deepEqual(t.snapshotRun().safeIds,before.safeIds,'navigation cannot change pouch protection');
 assert.deepEqual(t.snapshotRun().containers,before.containers,'navigation cannot reroll sealed loot');
 assert.deepEqual(t.snapshotRun().enemies,before.enemies,'navigation cannot alert an enemy');
 assert.equal(t.remaining(),clock,'paused navigation never advances the clock');
 assert.ok(t.validCheckpoint(t.snapshotRun()));
 // After the recommended item is protected, the old candidate MUST NOT be
 // highlighted or proposed for disposal as an unprotected item.
 dom.delete('exp-pause-layer');
 gameWindow.explorationAction({dataset:{explore:'protect',i:String(candidate.index),tid:String(candidate.tid)}});
 assert.ok(r.safeIds.includes(candidate.tid));
 const revised=t.v5JettisonAdvice();
 assert.notEqual(revised?.tid,candidate.tid,'protected item cannot be nominated');
 const revisedHtml=t.pausePanel();
 assert.equal((revisedHtml.match(/data-jettison-candidate="true"/g)||[]).length,revised?1:0);
});

test('R6.78 mobile pause candidate jump is 44px, scoped to V5, and Safari loads fresh JS/CSS',async()=>{
 const js=read('exploration.js'),css=read('exploration.css'),html=read('index.html');
 assert.match(js,/if\(type==='jettison-find'&&run\?\.mapVersion===5&&run\.paused/);
 assert.match(js,/row\?\.scrollIntoView\?\.\(\{block:'nearest',behavior:'auto'\}\)/);
 assert.match(css,/\.exp-shell\.exp-v5-layout \.exp-v5-jettison-note \.exp-jettison-find\{[^}]*min-height:44px/);
 assert.match(css,/\.exp-shell\.exp-v5-layout \.exp-pause-loot \.exp-jettison-candidate\{/);
 assert.match(css,/\.exp-shell\.exp-v5-layout \.exp-pause-loot \.exp-jettison-marker\{/);
 assert.equal((html.match(/jettisonnav=R6\.78/g)||[]).length,2,'both JS and CSS must invalidate Safari caches');
 assert.match(html,/exploration\.css[^"]*jettisonnav=R6\.78/);
 assert.match(html,/exploration\.js[^"]*jettisonnav=R6\.78/);
 const old=await harness(()=>.31);
 old.gameWindow.explorationAction({dataset:{explore:'layout-classic'}});
 old.t.startRun();old.t.togglePause();
 assert.doesNotMatch(old.t.pausePanel(),/jettison-find|data-jettison-candidate/);
});


// R6.79: the game resolves sight every active tick, but the canvas keeps
// each cone for <=120ms. Cache reuse is only valid until the optical regime
// or the physically occluding B-route pallets change.
test('R6.79 optical drawing invalidates immediately on live V5 patrol-to-pursuit phase',async()=>{
 const {t,layout}=await harness(()=>.31,{now:()=>1_000_000});
 t.startRun();const r=t.runRef();
 r.enemies=[];r.pendingGuardPosts=[];
 const post=layout.guardPosts.find(p=>p.id==='tiled-guard-15');
 assert.ok(post);
 const e=t.restoreEnemy({x:post.x,y:post.y,homeX:post.x,homeY:post.y,
  kind:'normal',hp:92,mode:'patrol',facingX:0,facingY:1,attackAt:999});
 r.enemies=[e];const def=t.enemyDefinition('normal');
 const base=t.facilityVisionContour(e,def,1000);
 assert.equal(base.length,13);
 assert.strictEqual(t.facilityVisionContour(e,def,1040),base,
  'unchanged optics still use a cheap cached polygon');
 e.mode='alert';
 const alerted=t.facilityVisionContour(e,def,1041);
 assert.notStrictEqual(alerted,base,'alert cone cannot inherit a 120ms stale patrol polygon');
 const expected=t.facilityVisionContour({...e},def,1041);
 assert.deepEqual(alerted,expected,'new cone must match fresh tracking optics');
 assert.notDeepEqual(alerted,base,'this authored corridor shows a distinct tracking cone');
 assert.strictEqual(t.facilityVisionContour(e,def,1070),alerted,'same engaged optics remain cached');
 e.mode='search';e.notice=0;e.searchUntil=10;
 const search=t.facilityVisionContour(e,def,1071);
 assert.notStrictEqual(search,alerted,'return to scanning restores patrol-sized optics immediately');
 assert.deepEqual(search,base,'same position and facing as patrol returns to identical polygon');
 const snapshot=t.snapshotRun();assert.ok(t.validCheckpoint(snapshot));
});

test('R6.79 switching on authored B-route pallet cover invalidates same-frame guard vision drawing',async()=>{
 const {t,layout}=await harness(()=>.9,{now:()=>1_000_000});
 t.startRun();const r=t.runRef();
 assert.equal(r.escapeVariant,'cover');
 r.enemies=[];r.pendingGuardPosts=[];
 const y=(24+.5)*48,from={x:(38+.5)*48,y},hidden={x:(40+.5)*48,y};
 assert.equal(layout.visionClear(from,hidden,false),true);
 assert.equal(layout.visionClear(from,hidden,true,'cover'),false);
 const e=t.restoreEnemy({x:from.x,y:from.y,homeX:from.x,homeY:from.y,
  kind:'normal',hp:92,mode:'patrol',facingX:1,facingY:0,attackAt:999});
 r.enemies=[e];const def=t.enemyDefinition('normal');
 const before=t.facilityVisionContour(e,def,5000);
 const length=polygon=>Math.hypot(polygon[6].x-e.x,polygon[6].y-e.y);
 assert.ok(length(before)>96,'baseline cone sees beyond the currently unblocked pallet lane');
 r.hasKeycard=true;r.vaultUnlocked=true;r.vaultEntered=true;r.vaultSealed=true;
 r.player.x=layout.vaultHatch.x;r.player.y=layout.vaultHatch.y;
 assert.equal(t.useVaultInteraction(),true,'activate the real authored emergency hatch');
 assert.equal(r.vaultHatchUsed,true);
 const state=t.snapshotRun(),post=t.facilityVisionContour(e,def,5001);
 assert.notStrictEqual(post,before,'new pallet cover cannot reuse the old open corridor cone');
 assert.ok(length(post)<length(before),'rendered cone actually stops at the pallet');
 assert.deepEqual(post,t.facilityVisionContour({...e},def,5001),'fresh geometry matches drawing');
 assert.deepEqual(t.snapshotRun().loot,state.loot,'drawing does not touch sealed loot');
 assert.deepEqual(t.snapshotRun().enemies,state.enemies,'drawing never moves or alerts a guard');
 assert.ok(t.validCheckpoint(state),'actual hatch/cover transition remains saveable');
});

test('R6.79 scripted first 1F crate and return monitor real guards, visual sight phases and elapsed time',async tctx=>{
 const outcomes=[];
 for(const seed of [.23,.73]){
  let now=1_000_000;
  const {t,layout,state,received,gameWindow}=await harness(()=>seed,{now:()=>now});
  const advance=ms=>{now+=ms};
  t.startRun();const r=t.runRef();
  const observed=new WeakMap(),transitions=[];
  let visibleFrames=0,alertFrames=0;
  const watch=()=>{
   if(r.status!=='playing')return;
   if(r.enemies.some(e=>['alert','chase','windup','recover'].includes(e.mode)))alertFrames++;
   const nearest=r.enemies.filter(e=>Math.hypot(e.x-r.player.x,e.y-r.player.y)<=250)
    .sort((a,b)=>Math.hypot(a.x-r.player.x,a.y-r.player.y)-Math.hypot(b.x-r.player.x,b.y-r.player.y))[0];
   if(!nearest)return;
   const def=t.enemyDefinition(nearest.kind);
   const sight=t.facilityCanSeePlayer(nearest,r.player,def,
    ['alert','chase','windup','recover'].includes(nearest.mode));
   if(sight)visibleFrames++;
   const previous=observed.get(nearest);
   const draw=t.facilityVisionContour(nearest,def,now);
   if(previous&&previous!==nearest.mode){
    assert.deepEqual(draw,t.facilityVisionContour({...nearest},def,now),
     'optical phase transition drawn with the current actual Tiled geometry');
    transitions.push(previous+'→'+nearest.mode);
   }
   observed.set(nearest,nearest.mode);
  };
  const cache=layout.authoredContainers.find(x=>x.id==='tiled-loot-8');
  const outward=r619MeasureReturn(t,layout,r617Path(layout,layout.start,cache),advance,watch);
  assert.equal(outward.completed,true,'scripted guard-on first cache must remain attainable');
  t.openContainer();assert.equal(r.paused,true);
  const box=r.containers.find(x=>x.id===r.lootOpenId);
  assert.equal(box?.id,cache.id);
  const sealed=box.contents.map(x=>({id:x.id,q:x.q}));
  t.takeAllContainerItems({dataset:{container:box.id,revision:String(r.lootOpenRevision||0)}});
  t.closeContainer();assert.equal(r.paused,false);
  const inbound=r619MeasureReturn(t,layout,r617Path(layout,cache,layout.fixedExit),advance,watch);
  assert.equal(inbound.completed,true,'first return remains reachable with unmodified enemies');
  gameWindow.explorationAction({dataset:{explore:'context',context:'exit'}});
  assert.equal(state.exploreLastResult.status,'escaped');
  assert.deepEqual(received.map(x=>({id:x.id,q:x.q})),sealed);
  outcomes.push({seed,seconds:+(outward.seconds+inbound.seconds).toFixed(2),
   activeAlerts:+(outward.alertSeconds+inbound.alertSeconds).toFixed(2),
   visibleSeconds:+(visibleFrames*.04).toFixed(2),
   alertFrames,transitions,claimed:sealed.length,status:'escaped'});
 }
 assert.equal(outcomes.length,2,'two original RNG seeds with real movement, rewards and guards');
 assert.ok(outcomes.every(v=>v.seconds>0&&v.claimed>0));
 tctx.diagnostic('R6.79 authentic first 1F raid optical transition audit (scripted; not human performance): '+JSON.stringify(outcomes));
});

test('R6.79 Safari uses new cone-drawing JS only; no terrain or legacy changes',()=>{
 const js=read('exploration.js'),html=read('index.html');
 assert.match(js,/last\.layout===layout&&last\.engaged===engaged&&/);
 assert.match(js,/last\.hatch===hatch&&last\.variant===variant&&/);
 assert.equal((html.match(/visionphase=R6\.79/g)||[]).length,1);
 assert.match(html,/exploration\.js[^"]*visionphase=R6\.79/);
 assert.doesNotMatch(html,/exploration\.css[^"]*visionphase=R6\.79/);
});


// R6.80: distinguish optical contact from the short residual notice decay.
// The live AI keeps its existing .48s notice / 2.5x decay; hiding is not free
// invisibility and first-run teaching cannot override a REAL detection cue.
test('R6.80 real 1F wall separates seeing, residual notice decay, and resumed first-run coaching at three patrol phases',async tctx=>{
 const observations=[];
 for(const [seed,visibleSeconds] of [[.23,.08],[.73,.22],[.9,.39]]){
  let now=1_000_000;
  const {t,layout}=await harness(()=>seed,{now:()=>now});
  t.startRun();const r=t.runRef();
  r.enemies=[];r.pendingGuardPosts=[];
  const post=layout.guardPosts.find(p=>p.id==='tiled-guard-15');
  assert.ok(post);
  const guard=t.restoreEnemy({x:post.x,y:post.y,homeX:post.x,homeY:post.y,
   kind:'normal',hp:92,mode:'patrol',facingX:0,facingY:1,attackAt:999});
  r.enemies=[guard];
  const seen={x:post.x,y:post.y+96};
  const hidden={x:598*3,y:229*3};
  assert.equal(layout.visionClear(guard,seen),true);
  assert.equal(layout.visionClear(guard,hidden),false,'actual authored wall stops sight');
  r.player.x=seen.x;r.player.y=seen.y;
  assert.equal(t.facilityCanSeePlayer(guard,r.player,t.enemyDefinition('normal')),true);
  assert.ok(t.v5IntroCoachHint()==='','do not teach optional pickup while directly watched');
  t.facilityNoticeReady(guard,visibleSeconds,true);
  const visible=t.stealthSituation();
  assert.equal(visible.mode,'notice');
  assert.match(visible.label,/視線内/);
  assert.ok(visible.percent>0);
  r.player.x=hidden.x;r.player.y=hidden.y;
  assert.equal(t.facilityCanSeePlayer(guard,r.player,t.enemyDefinition('normal')),false);
  const occluded=t.stealthSituation();
  assert.equal(occluded.mode,'notice','notice decays rather than resetting magically behind cover');
  assert.match(occluded.label,/視線切断・警戒低下中/);
  assert.doesNotMatch(occluded.label,/視線注意・隠れよう|敵の視線内/);
  assert.ok(occluded.percent>0,'the meter retains genuine incomplete detection');
  assert.equal(t.v5IntroCoachHint(),'','optional coaching stays quiet until the notice meter clears');
  const afterCover=[];
  for(let i=0;i<8;i++){
   t.facilityNoticeReady(guard,.025,false);
   afterCover.push(t.stealthSituation().percent);
  }
  assert.ok(afterCover.every((v,i)=>i===0||v<=afterCover[i-1]),
   'genuine guard notice must monotonically decay when no optical ray exists');
  assert.equal(guard.notice,0,'8 x .025 x 2.5s decay clears each fixed early notice');
  assert.equal(t.stealthSituation().mode,'hidden');
  assert.ok(t.v5IntroCoachHint(),'after safety settles, optional learning hints may return');
  const checkpoint=t.snapshotRun();assert.ok(t.validCheckpoint(checkpoint));
  observations.push({seed,noticeBefore:visible.percent,residual:occluded.percent,
   afterCover,final:t.stealthSituation().label});
 }
 tctx.diagnostic('R6.80 authentic Tiled 1F loss-of-sight, three notice phases: '+JSON.stringify(observations));
});

test('R6.80 a second currently watching sentry overrides another sentry fading behind cover',async()=>{
 const {t,layout}=await harness(()=>.23,{now:()=>1_000_000});
 t.startRun();const r=t.runRef();
 r.enemies=[];r.pendingGuardPosts=[];
 const post=layout.guardPosts.find(p=>p.id==='tiled-guard-15');
 const e=t.restoreEnemy({x:post.x,y:post.y,homeX:post.x,homeY:post.y,
  kind:'normal',hp:92,mode:'patrol',facingX:0,facingY:1,notice:.24,attackAt:999});
 r.player.x=post.x;r.player.y=post.y+96;
 const other=t.restoreEnemy({x:post.x+8,y:post.y+8,homeX:post.x+8,homeY:post.y+8,
  kind:'normal',hp:92,mode:'patrol',facingX:0,facingY:1,notice:0,attackAt:999});
 e.x=598*3;e.y=229*3;e.facingX=-1;e.facingY=0;
 r.enemies=[e,other];
 assert.equal(t.facilityCanSeePlayer(e,r.player,t.enemyDefinition('normal')),false);
 assert.equal(t.facilityCanSeePlayer(other,r.player,t.enemyDefinition('normal')),true);
 assert.match(t.stealthSituation().label,/視線内/,'real visible guard must override another guard fading notice');
 assert.equal(t.v5IntroCoachHint(),'');
 assert.ok(t.validCheckpoint(t.snapshotRun()));
});

test('R6.80 B-route physical cover defeats live chasing sight, then bounded memory/search at six independent patrol phases',async tctx=>{
 const readings=[];
 for(const seed of [.73,.9]){
  for(const phase of [0,.9,1.8]){
   let now=1_000_000;
   const {t,layout}=await harness(()=>seed,{now:()=>now});
   t.startRun();const r=t.runRef();
   // Select the existing B variant without adding fictional walls or enemies.
   r.escapeVariant='cover';r.hasKeycard=true;r.vaultUnlocked=true;
   r.vaultEntered=true;r.vaultSealed=true;
   r.player.x=layout.vaultHatch.x;r.player.y=layout.vaultHatch.y;
   assert.equal(t.useVaultInteraction(),true);
   assert.equal(r.vaultHatchUsed,true);
   r.enemies=[];r.pendingGuardPosts=[];
   const y=(24+.5)*48,from={x:(38+.5)*48,y};
   const hidden={x:(40+.5)*48,y};
   assert.equal(layout.visionClear(from,hidden,false),true);
   assert.equal(layout.visionClear(from,hidden,true,'cover'),false);
   r.player.x=hidden.x;r.player.y=hidden.y;
   const guard=t.restoreEnemy({x:from.x,y:from.y,homeX:from.x,homeY:from.y,
    kind:'normal',hp:92,mode:'chase',facingX:1,facingY:0,
    lastX:from.x,lastY:from.y,lastSeen:phase,attackAt:999});
   r.enemies=[guard];
   const firstSeen={x:guard.lastX,y:guard.lastY};
   const def=t.enemyDefinition('normal');
   assert.equal(t.facilityCanSeePlayer(guard,r.player,def,true),false,
    'the actual pallet obstructs tracking');
   now+=Math.round((phase+1.2)*1000);
   t.updateEnemy(guard,phase+1.2,.04);
   assert.equal(guard.mode,'chase','guard remembers last seen point before 2.4s memory expires');
   let status=t.stealthSituation();
   assert.equal(status.mode,'evade');
   assert.match(status.label,/視線切断・追跡残り/);
   assert.equal(guard.lastX,firstSeen.x);
   assert.equal(guard.lastY,firstSeen.y,'hidden player position must not update last-seen target');
   now=1_000_000+Math.round((phase+2.5)*1000);
   t.updateEnemy(guard,phase+2.5,.04);
   assert.equal(guard.mode,'search','guard falls back to bounded local investigation');
   assert.equal(t.stealthSituation().mode,'search');
   assert.ok(guard.searchUntil>phase+2.5&&guard.searchUntil<=phase+11.5);
   assert.equal(guard.lastX,firstSeen.x);
   assert.equal(guard.lastY,firstSeen.y);
   const saved=t.snapshotRun();assert.ok(t.validCheckpoint(saved));
   t.updateV5Search(guard,guard.searchUntil+.01,.04,def);
   assert.equal(guard.mode,'patrol','search does not persist forever behind cover');
   readings.push({seed,phase,memoryEnd:2.5,searchSeconds:+(saved.enemies[0].searchUntil-(phase+2.5)).toFixed(2),
    hidden:!t.facilityCanSeePlayer(guard,r.player,def,true)});
  }
 }
 assert.equal(readings.length,6);
 assert.ok(readings.every(v=>v.searchSeconds>0&&v.searchSeconds<=9));
 tctx.diagnostic('R6.80 six real-pallet cover and finite-chase-memory phase checks (controlled patrol offsets): '+JSON.stringify(readings));
});

test('R6.80 decaying awareness reuses actual V5 optics and only busts exploration JS cache',()=>{
 const js=read('exploration.js'),html=read('index.html');
 assert.match(js,/label:'視線切断・警戒低下中'/);
 assert.match(js,/if\(stealthSituation\(\)\.mode==='notice'\)return ''/);
 assert.equal((html.match(/coverawareness=R6\.80/g)||[]).length,1);
 assert.match(html,/exploration\.js[^"]*coverawareness=R6\.80/);
 assert.doesNotMatch(html,/exploration\.css[^"]*coverawareness=R6\.80/);
});


// R6.81: continuously drive the real V5 joystick with dynamic Tiled B-route
// navigation; no player/enemy teleport occurs after the hatch. This models a
// deliberately scripted, no-attack evasive decision, NOT a human success rate.
// R6.84: Test-only knapsack over genuine, already-sealed rewards. Keep pouch
// items fixed and use the production V5 cargo-speed calculation as the limit.
// Same-weight states are dominated by higher value/fewer discards, so this is
// an exact max-retained-base-value policy for these small ordinary hauls.
function r684ValuePreservingPlan(rows,protectedTids,limitKg,targetPct,t){
 const secured=new Set(protectedTids);
 const optional=rows.filter(row=>!secured.has(row.tid));
 const dp=new Map([[0,{value:0,kept:[]}]]);
 for(const row of optional){
  const prior=[...dp.entries()];
  const weight=t.weightTenths(row.id),value=t.lootBaseValue(row);
  for(const [sum,old] of prior){
   const total=sum+weight;
   const candidate={value:old.value+value,kept:[...old.kept,row.tid]};
   const current=dp.get(total);
   if(!current||candidate.value>current.value||
     (candidate.value===current.value&&candidate.kept.length>current.kept.length))
    dp.set(total,candidate);
  }
 }
 let best=null;
 for(const state of dp.values()){
  const keptTids=new Set([...protectedTids,...state.kept]);
  const kept=rows.filter(row=>keptTids.has(row.tid));
  const speed=t.v5CargoRisk(kept,limitKg).pct;
  if(speed<targetPct)continue;
  const worth=t.lootBaseTotal(kept);
  if(!best||worth>best.value||
    (worth===best.value&&kept.length>best.keptCount)||
    (worth===best.value&&kept.length===best.keptCount&&speed>best.speedPct))
   best={keptTids,value:worth,keptCount:kept.length,speedPct:speed};
 }
 return best;
}

async function r681WalkEscape(seed,delay,policy,loadPolicy='empty'){
 let now=1_000_000;
 const {t,layout,state,received,gameWindow}=await harness(()=>seed,{now:()=>now});
 const advance=ms=>{now+=ms};
 t.startRun();const r=t.runRef();
 assert.equal(r.escapeVariant,'cover','only the authored B pallet/niche geometry is compared');
 const regularMatch=/^(regular|value)([123])$/.exec(loadPolicy);
 const regularCount=regularMatch?Number(regularMatch[2]):0;
 const valuePreserving=regularMatch?.[1]==='value';
 assert.ok(['empty','retain','trim'].includes(loadPolicy)||regularCount>0);
 let initialSealed=null,discardedBase=0,discardedCount=0,sourceCacheIds=[];
 const discardedTids=[];
 // R6.82: before the hatch ONLY, set up the genuinely sealed 1F loot
 // through the production chest pickup UI. The later escape never teleports.
 if(loadPolicy!=='empty'){
  const rank=c=>c.tier==='ultra'?0:c.tier==='high'?1:2;
  const caches=regularCount?
   layout.authoredContainers.filter(c=>['standard','mid'].includes(c.tier)).slice(0,regularCount):
   layout.authoredContainers.slice().sort((a,b)=>rank(a)-rank(b)).slice(0,7);
  assert.equal(caches.length,regularCount||7,'real authored surface chests, not synthetic cargo');
  for(const cache of caches){
   r.player.x=cache.x;r.player.y=cache.y;
   t.openContainer();
   assert.equal(r.paused,true,'setup opens actual Tiled sealed chest '+cache.id);
   const chest=r.containers.find(c=>c.id===r.lootOpenId);
   assert.equal(chest?.id,cache.id);
   assert.ok(chest.contents.length>0,'real presealed source loot in '+cache.id);
   const sealed=chest.contents.map(({id,q})=>({id,q}));
   const before=r.loot.length;
   t.takeAllContainerItems({dataset:{container:chest.id,
    revision:String(r.lootOpenRevision||0)}});
   assert.deepEqual(r.loot.slice(before).map(({id,q})=>({id,q})),sealed);
   assert.equal(chest.contents.length,0,'all sealed items were taken once');
   t.closeContainer();assert.equal(r.paused,false);
   sourceCacheIds.push(chest.id);
  }
  assert.ok(r.loot.length>=(regularCount||7),
   'every opened real chest must contribute at least one sealed item');
  const originalIds=r.loot.map(({id,q,tid})=>({id,q,tid}));
  const originalValue=t.lootBaseTotal(r.loot);
  const originalLoad=t.v5CargoRisk();
  initialSealed={originalIds,originalValue,weightTenths:originalLoad.weight,
   capacityTenths:originalLoad.limit,pct:originalLoad.pct};
  // One real premium item is placed in the protected pouch so a death/timeout
  // outcome still respects the game's normal loss and settlement policy.
  const keep=r.loot.reduce((a,b)=>t.lootBaseValue(a)>=t.lootBaseValue(b)?a:b);
  t.togglePause();assert.equal(r.paused,true);
  gameWindow.explorationAction({dataset:{explore:'protect',
   i:String(r.loot.findIndex(v=>v.tid===keep.tid)),tid:String(keep.tid)}});
  assert.deepEqual(r.safeIds,[keep.tid]);
  if(loadPolicy==='trim'||regularCount){
   // The only difference between policies is choosing what to discard.
   // The actual drop is the existing player's two-tap action while paused.
   const targetPct=regularCount?70:85;
   const originalSafe=[...r.safeIds],originalRows=r.loot.slice();
   const plan=valuePreserving&&t.v5CargoRisk().pct<targetPct?
    r684ValuePreservingPlan(originalRows,originalSafe,r.stats.weightLimit,targetPct,t):null;
   if(valuePreserving&&t.v5CargoRisk().pct<targetPct)
    assert.ok(plan,'a speed-feasible plan must keep protected items');
   const plannedDrops=plan?originalRows.filter(v=>!plan.keptTids.has(v.tid)):[];
   let attempts=0;
   while(t.v5CargoRisk().pct<targetPct||(valuePreserving&&plannedDrops.length>0)){
    const candidate=valuePreserving?plannedDrops.shift():
     r.loot.filter(v=>!r.safeIds.includes(v.tid))
      .sort((a,b)=>t.weightTenths(b.id)-t.weightTenths(a.id))[0];
    if(!candidate)break;
    assert.ok(!r.safeIds.includes(candidate.tid),'never discard protected pouch item');
    const index=r.loot.findIndex(v=>v.tid===candidate.tid);
    assert.ok(index>=0,'discard candidate exists in actual inventory');
    const button={dataset:{explore:'drop',i:String(index),tid:String(candidate.tid)},
     textContent:'捨てる',setAttribute(){}};
    const previous=r.loot.length;
    gameWindow.explorationAction(button);
    assert.equal(r.loot.length,previous,'first touch is only a discard confirmation');
    gameWindow.explorationAction(button);
    assert.equal(r.loot.length,previous-1,'second touch actually disposes selected genuine item');
    discardedBase+=t.lootBaseValue(candidate);discardedCount++;
    discardedTids.push(candidate.tid);
    attempts++;assert.ok(attempts<40,'bounded real discard selection');
   }
   assert.deepEqual(r.safeIds,originalSafe,'pouch stays protected under both policies');
   if(valuePreserving&&plan){
    assert.equal(t.v5CargoRisk().pct,plan.speedPct);
    assert.equal(t.lootBaseTotal(r.loot),plan.value);
    assert.equal(r.loot.length,plan.keptCount);
    assert.ok(r.loot.every(row=>plan.keptTids.has(row.tid)));
   }
  }
  t.togglePause();assert.equal(r.paused,false);
  assert.ok(t.validCheckpoint(t.snapshotRun()));
 }
 // The hatch transition is the game's own real interaction. These prerequisites
 // mirror completing the vault before the branch, not an instant escape.
 r.hasKeycard=true;r.vaultUnlocked=true;r.vaultEntered=true;r.vaultSealed=true;
 r.player.x=layout.vaultHatch.x;r.player.y=layout.vaultHatch.y;
 assert.equal(t.useVaultInteraction(),true);
 assert.equal(r.vaultHatchUsed,true);
 assert.ok(r.enemies.length>0,'normal authored alarm sentries must be active');
 assert.ok(r.pendingGuardPosts.length>=0);
 const start={x:r.player.x,y:r.player.y};
 const niche=layout.escapeNiches.find(n=>n.cell===25*48+37);
 assert.ok(niche,'real first escape-lane hiding pocket');
 assert.equal(t.solid(niche.x,niche.y,12),false);
 assert.equal(t.solid(layout.fixedExit.x,layout.fixedExit.y,12),false);
 const firstEnemies=r.enemies.map(e=>({kind:e.kind,mode:e.mode,x:e.x,y:e.y,homeX:e.homeX,homeY:e.homeY}));
 const beforeLoot=JSON.stringify(r.containers.map(c=>c.contents));
 const timeline={modes:{},chaseSeconds:0,searchSeconds:0,
  visuallySeenSeconds:0,coverEvadeSeconds:0,visionCutFrames:0,nearSeconds:0,
  damageEvents:0,deepestHealth:r.player.hp,lastMode:'',transitions:[],
  lastKnownUpdatesBehindCover:0};
 let frames=0,stalled=0,lastHealth=r.player.hp;
 function frame(){
  if(r.status!=='playing')return;
  frames++;
  const mode=t.stealthSituation().mode;
  timeline.modes[mode]=(timeline.modes[mode]||0)+1;
  if(mode!==timeline.lastMode){
   timeline.transitions.push({at:+((now-1_000_000)/1000).toFixed(2),mode});
   timeline.lastMode=mode;
  }
  if(mode==='chase')timeline.chaseSeconds+=.04;
  if(mode==='search')timeline.searchSeconds+=.04;
  if(mode==='evade')timeline.coverEvadeSeconds+=.04;
  const enemies=r.enemies||[];
  if(enemies.some(e=>['alert','chase','windup','recover'].includes(e.mode)&&
   !t.facilityCanSeePlayer(e,r.player,t.enemyDefinition(e.kind),true)))
   timeline.visionCutFrames++;
  if(enemies.some(e=>t.facilityCanSeePlayer(e,r.player,t.enemyDefinition(e.kind),
   ['alert','chase','windup','recover'].includes(e.mode))))
   timeline.visuallySeenSeconds+=.04;
  if(enemies.some(e=>Math.hypot(e.x-r.player.x,e.y-r.player.y)<180))
   timeline.nearSeconds+=.04;
  if(r.player.hp<lastHealth)timeline.damageEvents++;
  lastHealth=r.player.hp;
  timeline.deepestHealth=Math.min(timeline.deepestHealth,r.player.hp);
 }
 function step(joy){
  if(r.status!=='playing')return;
  r.joy=joy;
  const previousHealth=r.player.hp;
  advance(40);t.tick(.04);frame();
  // A lethal hit settles within the tick and skips frame(), so record it.
  if(r.status!=='playing'&&r.player.hp<previousHealth){
   frames++;timeline.damageEvents++;
   timeline.deepestHealth=Math.min(timeline.deepestHealth,r.player.hp);
  }
  if(r.status==='playing')assert.equal(t.solid(r.player.x,r.player.y,12),false,
   'actual player input must respect physical 1F Tiled walls and escape pallets');
 }
 for(let i=0;i<Math.round(delay*25)&&r.status==='playing';i++)step({x:0,y:0});
 const initial={remaining:+t.remaining().toFixed(2),health:r.player.hp,
  player:{x:r.player.x,y:r.player.y},enemies:firstEnemies,plannedRoute:policy,
  cargo:t.v5CargoRisk(),protectedCount:r.safeIds.length,heldValue:t.lootBaseTotal(r.loot),
  sealed:initialSealed,openedCacheIds:sourceCacheIds,discardedCount,discardedBase,
  discardedTids,protectedTids:[...r.safeIds]};
 const cargoAtFork={...initial.cargo,heldValue:initial.heldValue};
 const carriedBefore=r.loot.map(({id,q,tid})=>({id,q,tid}));
 const protectedBefore=r.loot.filter(v=>r.safeIds.includes(v.tid))
  .map(({id,q})=>({id,q}));
 assert.ok(t.validCheckpoint(t.snapshotRun()));
 const navigate=target=>{
  let local=0,closest=Infinity;
  while(r.status==='playing'&&Math.hypot(r.player.x-target.x,r.player.y-target.y)>14){
   const waypoint=layout.nextWaypoint(r.player,target,true,'cover');
   assert.ok(waypoint&&Number.isFinite(waypoint.x)&&Number.isFinite(waypoint.y));
   const dx=waypoint.x-r.player.x,dy=waypoint.y-r.player.y,d=Math.hypot(dx,dy);
   step(d>.1?{x:dx/d,y:dy/d}:{x:0,y:0});
   local++;
   const remaining=Math.hypot(r.player.x-target.x,r.player.y-target.y);
   if(remaining+3<closest){closest=remaining;stalled=0}
   else stalled++;
   if(local>=1850||stalled>=260)break;
  }
  return Math.hypot(r.player.x-target.x,r.player.y-target.y)<=14;
 };
 let reachedNiche=false;
 if(policy==='niche'&&r.status==='playing'){
  reachedNiche=navigate(niche);
  if(reachedNiche)for(let i=0;i<25&&r.status==='playing';i++)step({x:0,y:0});
 }
 const reachedExit=r.status==='playing'?navigate(layout.fixedExit):false;
 r.joy={x:0,y:0};r.steer={x:0,y:0};
 if(r.status==='playing'){
  const diag=t.v5SessionDiagnosticReport();
  assert.match(diag,/このページで計測した警戒表示：発見中/);
  assert.match(diag,/視線切断・追跡残り/);
  assert.match(diag,/捜索中/);
  assert.match(diag,/視線切断への移行/);
  assert.ok(Math.abs(t.perf.foundSeconds-timeline.chaseSeconds)<.001,
   'page-local real-tick found duration agrees with every measured path frame');
  assert.ok(Math.abs(t.perf.cutSightSeconds-timeline.coverEvadeSeconds)<.001,
   'page-local sight-break duration agrees with physical movement frames');
  assert.ok(Math.abs(t.perf.searchingSeconds-timeline.searchSeconds)<.001,
   'page-local search duration agrees with live guard mode');
  assert.ok(t.perf.sightBreaks>=0);
  const snapshot=t.snapshotRun();
  assert.ok(t.validCheckpoint(snapshot));
  for(const key of ['foundSeconds','cutSightSeconds','searchingSeconds','sightBreaks','lastAwareness'])
   assert.equal(Object.hasOwn(snapshot,key),false,'ephemeral visual diagnostics never serialize '+key);
 }
 if(reachedExit&&r.status==='playing')t.bank();
 const settled=state.exploreLastResult?.status||r.status;
 const bankedItems=received.map(({id,q})=>({id,q}));
 const expectedItems=settled==='escaped'?carriedBefore.map(({id,q})=>({id,q})):
  settled==='lost'?protectedBefore:null;
 if(expectedItems!==null)
  assert.deepEqual(bankedItems,expectedItems,'the genuine secured/forfeited items follow settlement rules');
 if(settled==='escaped'){
  t.bank();assert.deepEqual(received.map(({id,q})=>({id,q})),bankedItems,
   'repeated bank after extraction cannot duplicate loot');
 }
 const reportSource=(settled==='lost'||settled==='escaped')?
  t.lastExploreReportHTML():t.v5SessionDiagnosticReport();
 const burdenMatches=reportSource.match(/移動速度85%未満 ([0-9.]+)秒 \/ 60%未満 ([0-9.]+)秒 \/ 最低速度表示 ([0-9]+)%/);
 assert.ok(burdenMatches,'active load diagnostics are included in final outcome');
 const burdenSeconds=Number(burdenMatches[1]);
 const criticalSeconds=Number(burdenMatches[2]);
 const minCarryPct=Number(burdenMatches[3]);
 const report={seed,delay,policy,loadPolicy,initial,start,frames,
  seconds:+(frames*.04).toFixed(2),reachedNiche,reachedExit,
  status:settled,remaining:+t.remaining().toFixed(2),
  end:{x:+r.player.x.toFixed(1),y:+r.player.y.toFixed(1)},
  aiModeCounts:timeline.modes,transitions:timeline.transitions,
  chaseSeconds:+timeline.chaseSeconds.toFixed(2),
  searchSeconds:+timeline.searchSeconds.toFixed(2),
  visuallySeenSeconds:+timeline.visuallySeenSeconds.toFixed(2),
  coverEvadeSeconds:+timeline.coverEvadeSeconds.toFixed(2),
  visionCutSeconds:+(timeline.visionCutFrames*.04).toFixed(2),
  nearSeconds:+timeline.nearSeconds.toFixed(2),
  hits:timeline.damageEvents,lowestHp:timeline.deepestHealth,stalled,
  carriedBefore,bankedItems,bankedValue:t.lootBaseTotal(bankedItems),
  cargoAtFork,burdenSeconds,criticalSeconds,minCarryPct,lostReason:r.reason||null};
 assert.equal(JSON.stringify(r.containers.map(c=>c.contents)),beforeLoot,
  'choice to flee never opens, edits or rerolls any sealed treasure');
 assert.equal(received.length,bankedItems.length,'banked rewards remain an exact genuine item count');
 assert.ok(['escaped','lost','playing'].includes(settled),'the only allowed outcomes');
 if(r.status==='playing')assert.ok(t.validCheckpoint(t.snapshotRun()),
  'a surviving interrupted chase can still save');
 return report;
}
test('R6.81 real V5 B-escape joystick: straight extraction vs niche detour at three alarm phases',async tctx=>{
 const rows=[];
 for(const seed of [.73,.9]){
  for(const delay of [0,1.2,2.4]){
   const direct=await r681WalkEscape(seed,delay,'direct');
   const niche=await r681WalkEscape(seed,delay,'niche');
   rows.push({seed,delay,direct,niche});
   assert.equal(direct.policy,'direct');assert.equal(niche.policy,'niche');
   assert.ok(direct.frames>0&&niche.frames>0);
   assert.ok(direct.initial.enemies.length>0&&niche.initial.enemies.length>0);
   assert.deepEqual(direct.start,niche.start,'identical physical hatch landing for both tactics');
   assert.ok(direct.visuallySeenSeconds>=0&&niche.visuallySeenSeconds>=0);
   assert.ok(direct.visionCutSeconds>=0&&niche.visionCutSeconds>=0);
   assert.ok(direct.seconds<=74&&niche.seconds<=74,'finite scripted B-run');
  }
 }
 assert.equal(rows.length,6,'2 sealed seeds x 3 live alarm offsets x 2 tactics; guard placement can still be identical');
 assert.ok(rows.some(row=>row.direct.chaseSeconds>0||row.niche.chaseSeconds>0||
  row.direct.visuallySeenSeconds>0||row.niche.visuallySeenSeconds>0),
  'the authored alarm patrols really expose at least one route');
 tctx.diagnostic('R6.81 genuine joystick/Tiled escape comparison (no attack; not human win rates): '+
  JSON.stringify(rows));
});


test('R6.81 actual-tick stealth diagnostics survive pause and settlement only in temporary report',async()=>{
 let now=1_000_000;
 const {t,layout,state}=await harness(()=>.73,{now:()=>now});
 t.startRun();const r=t.runRef();
 r.enemies=[];r.pendingGuardPosts=[];
 const post=layout.guardPosts.find(p=>p.id==='tiled-guard-15');
 assert.ok(post);
 r.player.x=post.x;r.player.y=post.y+96;
 const guard=t.restoreEnemy({x:post.x,y:post.y,homeX:post.x,homeY:post.y,
  kind:'normal',hp:92,mode:'chase',facingX:0,facingY:1,
  lastX:r.player.x,lastY:r.player.y,lastSeen:0,attackAt:999});
 r.enemies=[guard];
 for(let i=0;i<12;i++){now+=40;t.tick(.04)}
 assert.ok(t.perf.foundSeconds>.2);
 assert.equal(t.perf.cutSightSeconds,0);
 const initial=t.perf.foundSeconds;
 t.togglePause();const remaining=t.remaining();
 now+=6000;t.tick(.04);
 assert.equal(t.perf.foundSeconds,initial,'pause cannot add exposure seconds');
 assert.equal(t.remaining(),remaining,'pause freezes run time');
 t.togglePause();
 assert.match(t.v5SessionDiagnosticReport(),/このページで計測した警戒表示/);
 const snap=t.snapshotRun();
 assert.ok(t.validCheckpoint(snap));
 for(const key of ['foundSeconds','cutSightSeconds','searchingSeconds','sightBreaks','lastAwareness'])
  assert.equal(Object.hasOwn(snap,key),false);
 t.lose('診断監査');
 assert.equal(state.exploreLastResult.status,'lost');
 assert.match(t.lastExploreReportHTML(),/このページで計測した警戒表示/);
 assert.equal(t.perf.foundSeconds,0,'next sortie must not inherit ended raid diagnostics');
 t.startRun();assert.equal(t.perf.sightBreaks,0);
 assert.equal(t.perf.searchingSeconds,0);
});
test('R6.81 opt-in diagnostics only refresh the exploration JS cache',()=>{
 const game=read('exploration.js'),html=read('index.html');
 assert.match(game,/foundSeconds:0,cutSightSeconds:0,searchingSeconds:0,sightBreaks:0/);
 assert.match(game,/if\(perf\.lastAwareness==='chase'&&mode==='evade'\)perf\.sightBreaks\+\+/);
 assert.equal((html.match(/evasiontrace=R6\.81/g)||[]).length,1);
 assert.match(html,/exploration\.js[^"]*evasiontrace=R6\.81/);
 assert.doesNotMatch(html,/exploration\.css[^"]*evasiontrace=R6\.81/);
});


// R6.82: same 1F pre-sealed cargo and same authored alert guards, but a
// voluntary real two-step discard changes carrying speed on the B escape.
test('R6.82 genuine sealed cargo: keep vs voluntary shed across physical direct/niche escapes and alarm phases',async tctx=>{
 const rows=[];
 for(const seed of [.73,.9]){
  for(const delay of [0,1.2,2.4]){
   for(const policy of ['direct','niche']){
    const retain=await r681WalkEscape(seed,delay,policy,'retain');
    const trim=await r681WalkEscape(seed,delay,policy,'trim');
    assert.deepEqual(retain.initial.sealed,trim.initial.sealed,
     'identical pre-sealed surface rewards are the control between load choices');
    assert.deepEqual(retain.initial.enemies,trim.initial.enemies,
     'authored alarm enemy states start identically after both loot policies');
    assert.deepEqual(retain.start,trim.start);
    assert.deepEqual(retain.initial.openedCacheIds,trim.initial.openedCacheIds);
    assert.ok(retain.initial.openedCacheIds.length>=7);
    assert.ok(retain.initial.sealed.originalValue>0);
    assert.ok(retain.initial.sealed.weightTenths>0);
    assert.ok(trim.initial.cargo.pct>=retain.initial.cargo.pct,
     'voluntary discard can never make the same real treasure load heavier');
    assert.ok(retain.criticalSeconds>0,
     '35% extreme carrying load must be counted in the real active-time report');
    assert.equal(trim.criticalSeconds,0,
     'after hand-discard to 85% or more, there is no critical cargo time');
    assert.ok(retain.minCarryPct<=trim.minCarryPct,
     'real report records the lowest speed of the identical extraction fork');
    if(retain.status==='lost'){
     assert.ok(retain.hits>=1,'the terminal attack is a real hit, not a zero-hit fast return');
     assert.equal(retain.lowestHp,0,'unarmored lethal strike really empties HP');
    }
    assert.ok(trim.initial.heldValue<=retain.initial.heldValue,
     'speed is purchased only by deliberately sacrificing a real sealed reward');
    assert.ok(trim.initial.discardedCount>0,
     'actual carrying load must be heavy enough to require some disposal');
    assert.ok(retain.initial.cargo.pct<85,'genuine seven-chest haul must constrain speed');
    assert.ok(['escaped','lost','playing'].includes(retain.status));
    assert.ok(['escaped','lost','playing'].includes(trim.status));
    assert.ok(retain.seconds>0&&trim.seconds>0);
    assert.equal(trim.stalled<260,true,'no stuck or teleporting scripted route');
    rows.push({seed,delay,policy,
     initialValue:retain.initial.sealed.originalValue,
     burden:{retain:retain.burdenSeconds,trim:trim.burdenSeconds,
      criticalRetain:retain.criticalSeconds,criticalTrim:trim.criticalSeconds,
      minRetain:retain.minCarryPct,minTrim:trim.minCarryPct},
     fatal:{retainReason:retain.lostReason,retainHits:retain.hits},
     originalWeightKg:+(retain.initial.sealed.weightTenths/10).toFixed(1),
     retained:{pct:retain.initial.cargo.pct,value:retain.initial.heldValue,
      time:retain.seconds,found:retain.chaseSeconds,seen:retain.visuallySeenSeconds,
      hits:retain.hits,status:retain.status,banked:retain.bankedValue},
     trimmed:{pct:trim.initial.cargo.pct,value:trim.initial.heldValue,
      discardedCount:trim.initial.discardedCount,discardedBase:trim.initial.discardedBase,
      time:trim.seconds,found:trim.chaseSeconds,seen:trim.visuallySeenSeconds,
      hits:trim.hits,status:trim.status,banked:trim.bankedValue}});
   }
  }
 }
 assert.equal(rows.length,12,'2 sealed seeds x 3 alarm offsets x 2 real routes x 2 real carry choices');
 tctx.diagnostic('R6.82 real 1F sealed high-value cargo -> B physical evasion, 24 runs: '+
  JSON.stringify(rows));
 // If a loaded sortie dies early, elapsed-to-death MUST NOT be mistaken
 // for a fast completion of the route.
 assert.ok(rows.some(r=>r.retained.status==='lost'&&r.trimmed.status==='escaped'),
  'actual weight reduction must permit an exit where full carry loses');
 assert.ok(rows.some(r=>r.trimmed.banked>r.retained.banked),
  'banked value after real extraction can exceed a larger lost haul');
});


test('R6.82 heavy-cargo exposure in diagnostic is temporary, paused time does not count and V4 stays isolated',async()=>{
 let now=1_000_000;
 const {t,layout,state,gameWindow}=await harness(()=>.73,{now:()=>now});
 t.startRun();const r=t.runRef();
 r.enemies=[];r.pendingGuardPosts=[];
 const c=layout.authoredContainers.find(v=>v.id==='tiled-loot-8');
 r.player.x=c.x;r.player.y=c.y;
 t.openContainer();assert.equal(r.paused,true);
 const saved=r.containers.find(x=>x.id===r.lootOpenId);
 t.takeAllContainerItems({dataset:{container:saved.id,revision:String(r.lootOpenRevision||0)}});
 t.closeContainer();
 assert.ok(r.loot.length>0,'uses actual pre-sealed inventory');
 // Control carrying capacity, not the game's rewards: a 1kg stress fixture
 // isolates the diagnostic threshold without fabricating a treasure.
 r.stats.weightLimit=1;
 const load=t.v5CargoRisk();
 assert.ok(load.pct<85,'genuine chest loot must slow this stress fixture');
 for(let i=0;i<6;i++){now+=40;t.tick(.04)}
 const measured=t.perf.burdenSeconds;
 assert.ok(Math.abs(measured-.24)<1e-8);
 const danger=t.perf.criticalBurdenSeconds;
 assert.ok(danger>=0&&danger<=measured);
 assert.equal(t.perf.minCarryPct,load.pct);
 const savedRun=t.snapshotRun();assert.ok(t.validCheckpoint(savedRun));
 assert.ok(!Object.hasOwn(savedRun,'burdenSeconds'));
 assert.ok(!Object.hasOwn(savedRun,'criticalBurdenSeconds'));
 assert.ok(!Object.hasOwn(savedRun,'minCarryPct'));
 t.togglePause();const remaining=t.remaining();
 now+=12000;t.tick(.04);
 assert.equal(t.perf.burdenSeconds,measured,'paused time cannot artificially increase cargo danger');
 assert.equal(t.remaining(),remaining);
 t.togglePause();
 assert.match(t.v5SessionDiagnosticReport(),/このページで計測した荷重：移動速度85%未満/);
 assert.match(t.v5SessionDiagnosticReport(),/最低速度表示/);
 t.lose('重量診断の検証');
 assert.equal(state.exploreLastResult.status,'lost');
 assert.match(t.lastExploreReportHTML(),/このページで計測した荷重：移動速度85%未満/);
 t.startRun();assert.equal(t.perf.burdenSeconds,0,'restarts must not inherit transient cargo metrics');
 assert.equal(t.perf.minCarryPct,100);
 const classic=await harness(()=>.23);
 classic.gameWindow.explorationAction({dataset:{explore:'layout-classic'}});
 classic.t.startRun();classic.t.tick(.04);
 assert.equal(classic.t.perf.burdenSeconds,0,'the modern load diagnostic only records V5');
});
test('R6.82 Safari invalidates JS (not CSS) for cargo active-time diagnostics',()=>{
 const js=read('exploration.js'),html=read('index.html');
 assert.match(js,/burdenSeconds:0,criticalBurdenSeconds:0,minCarryPct:100/);
 assert.match(js,/const cargoFactor=run\.mapVersion===5\?carrySpeedFactor\(run\.loot,run\.stats\.weightLimit\):null/);
 assert.equal((html.match(/cargoactive=R6\.82/g)||[]).length,1);
 assert.match(html,/exploration\.js[^"]*cargoactive=R6\.82/);
 assert.doesNotMatch(html,/exploration\.css[^"]*cargoactive=R6\.82/);
});


// R6.83: realistic small-haul comparison. Setup opens only 1-3 ordinary
// authored, already-sealed chests (standard/mid), and a player can voluntarily
// discard unprotected items through the real two-tap action if overburdened.
// Only the post-hatch B escape is walked; this is NOT an end-to-end player
// run, representative win rate, or a claim that every ordinary chest is safe.
test('R6.83 ordinary 1-3 sealed chests: real 70-100% load direct vs cover retreat',async tctx=>{
 const rows=[];
 for(const seed of [.73,.9]){
  for(const alarmDelay of [0,1.2]){
   for(const boxCount of [1,2,3]){
    const direct=await r681WalkEscape(seed,alarmDelay,'direct','regular'+boxCount);
    const niche=await r681WalkEscape(seed,alarmDelay,'niche','regular'+boxCount);
    assert.equal(direct.initial.openedCacheIds.length,boxCount);
    assert.equal(niche.initial.openedCacheIds.length,boxCount);
    assert.deepEqual(direct.initial.openedCacheIds,niche.initial.openedCacheIds);
    assert.deepEqual(direct.initial.sealed,niche.initial.sealed,
     'the same genuine sealed items must be drawn before tactic selection');
    assert.deepEqual(direct.initial.enemies,niche.initial.enemies,
     'alarm guards have identical initial state for this matched fork');
    assert.deepEqual(direct.start,niche.start,'same physical hatch landing');
    assert.deepEqual(direct.initial.cargo,niche.initial.cargo,'same retained carrying load');
    assert.equal(direct.initial.heldValue,niche.initial.heldValue);
    assert.equal(direct.initial.discardedCount,niche.initial.discardedCount);
    assert.deepEqual(direct.carriedBefore,niche.carriedBefore,
     'both routes keep exactly the same selected items and protective pouch');
    for(const run of [direct,niche]){
     assert.ok(run.initial.cargo.pct>=70&&run.initial.cargo.pct<=100,
      'real chest loot and voluntary two-tap discards stay in 70-100% speed band');
     assert.ok(run.initial.sealed.originalValue>0);
     assert.ok(run.initial.cargo.weight<=run.initial.sealed.weightTenths);
     assert.equal(run.initial.cargo.limit,run.initial.sealed.capacityTenths);
     assert.ok(run.initial.discardedCount<=run.initial.sealed.originalIds.length-1);
     assert.ok(run.seconds>0&&run.seconds<=74);
     assert.ok(run.criticalSeconds===0,
      '70% or faster normal hauls cannot spend active time below 60%');
     assert.ok(run.burdenSeconds>=0);
     assert.ok(['escaped','lost','playing'].includes(run.status));
     if(run.status==='lost')assert.ok(run.hits>0,'early fatal finish must count the real hit');
    }
    rows.push({seed,alarmDelay,boxCount,
     sourceIds:direct.initial.openedCacheIds,
     openedKg:+(direct.initial.sealed.weightTenths/10).toFixed(1),
     retainedKg:+(direct.initial.cargo.weight/10).toFixed(1),
     speedPct:direct.initial.cargo.pct,
     discarded:direct.initial.discardedCount,
     retainedValue:direct.initial.heldValue,
     direct:{status:direct.status,seconds:direct.seconds,hits:direct.hits,
      seen:direct.visuallySeenSeconds,chase:direct.chaseSeconds,
      cover:direct.coverEvadeSeconds,bankedValue:direct.bankedValue},
     niche:{status:niche.status,seconds:niche.seconds,hits:niche.hits,
      seen:niche.visuallySeenSeconds,chase:niche.chaseSeconds,
      cover:niche.coverEvadeSeconds,bankedValue:niche.bankedValue}});
   }
  }
 }
 assert.equal(rows.length,12,'2 fixed seeds x 2 alarm delays x 3 ordinary cargo sizes x 2 routes');
 assert.ok(rows.some(row=>row.direct.seen>0||row.niche.seen>0||
  row.direct.chase>0||row.niche.chase>0),
  'at least some authored guard vision/pressure must be active');
 tctx.diagnostic('R6.83 ordinary pre-sealed cargo on physical B escape (24 scripted runs): '+
  JSON.stringify(rows));
});


// R6.84: same physical B route, real sealed loot, fixed guard set, protected
// pouch and speed target. Knapsack is a test-only choice of real player taps.
test('R6.84 real 1-3 chest loot: heaviest-first vs maximum-value retained',async tctx=>{
 const results=[];
 for(const seed of [.73,.9]){
  for(const delay of [0,1.2]){
   for(const boxCount of [1,2,3]){
    for(const route of ['direct','niche']){
     const heavy=await r681WalkEscape(seed,delay,route,'regular'+boxCount);
     const value=await r681WalkEscape(seed,delay,route,'value'+boxCount);
     assert.deepEqual(heavy.initial.sealed,value.initial.sealed,
      'same genuine sealed content before both decisions');
     assert.deepEqual(heavy.initial.openedCacheIds,value.initial.openedCacheIds);
     assert.deepEqual(heavy.initial.enemies,value.initial.enemies);
     assert.deepEqual(heavy.start,value.start);
     assert.deepEqual(heavy.initial.protectedTids,value.initial.protectedTids);
     assert.equal(heavy.initial.remaining,value.initial.remaining);
     for(const row of [heavy,value]){
      assert.equal(row.initial.sealed.originalValue,
       row.initial.heldValue+row.initial.discardedBase);
      assert.ok(row.initial.cargo.pct>=70&&row.initial.cargo.pct<=100);
      assert.equal(row.initial.discardedTids.length,row.initial.discardedCount);
      assert.equal(new Set(row.initial.discardedTids).size,row.initial.discardedCount);
      for(const tid of row.initial.protectedTids){
       assert.ok(!row.initial.discardedTids.includes(tid));
       assert.ok(row.carriedBefore.some(item=>item.tid===tid));
      }
      assert.ok(row.seconds>0&&row.seconds<=74);
      assert.ok(['escaped','lost','playing'].includes(row.status));
      if(row.status==='lost')assert.ok(row.hits>0,'fatal attack logged');
     }
     assert.ok(value.initial.heldValue>=heavy.initial.heldValue,
      'best feasible base value cannot be worse than heaviest-first');
     assert.ok(value.initial.discardedBase<=heavy.initial.discardedBase);
     if(heavy.status==='escaped'&&value.status==='escaped')
      assert.ok(value.bankedValue>=heavy.bankedValue);
     results.push({seed,delay,boxCount,route,
      openedValue:heavy.initial.sealed.originalValue,
      heaviest:{speed:heavy.initial.cargo.pct,value:heavy.initial.heldValue,
       discards:heavy.initial.discardedCount,discardedBase:heavy.initial.discardedBase,
       status:heavy.status,seconds:heavy.seconds,hits:heavy.hits,banked:heavy.bankedValue},
      preserveValue:{speed:value.initial.cargo.pct,value:value.initial.heldValue,
       discards:value.initial.discardedCount,discardedBase:value.initial.discardedBase,
       status:value.status,seconds:value.seconds,hits:value.hits,banked:value.bankedValue}});
    }
   }
  }
 }
 assert.equal(results.length,24,'2 seeds x 2 phases x 3 box counts x 2 routes x 2 policies');
 assert.ok(results.some(row=>row.preserveValue.value>row.heaviest.value),
  'real sealed cargo must offer at least one genuine improvement');
 tctx.diagnostic('R6.84 heavy-first vs max-value, 48 real B escapes: '+JSON.stringify(results));
});


// R6.85: real sealed ordinary inventory; preview alone NEVER discards or
// changes the protected pouch, saved IDs, enemy state, clock or rewards.
test('R6.85 pause preview matches exact real 3-chest max-value plan and stays read-only',async()=>{
 for(const seed of [.73,.9]){
  let now=1_000_000;
  const {t,layout,gameWindow,dom}=await harness(()=>seed,{now:()=>now});
  t.startRun();
  const r=t.runRef();
  const caches=layout.authoredContainers.filter(c=>['standard','mid'].includes(c.tier)).slice(0,3);
  assert.equal(caches.length,3);
  for(const cache of caches){
   r.player.x=cache.x;r.player.y=cache.y;
   t.openContainer();assert.equal(r.paused,true);
   const chest=r.containers.find(v=>v.id===r.lootOpenId);
   assert.equal(chest.id,cache.id);
   t.takeAllContainerItems({dataset:{container:chest.id,
    revision:String(r.lootOpenRevision||0)}});
   t.closeContainer();
  }
  const secured=r.loot.reduce((a,b)=>t.lootBaseValue(a)>=t.lootBaseValue(b)?a:b);
  t.togglePause();
  gameWindow.explorationAction({dataset:{explore:'protect',
   i:String(r.loot.findIndex(row=>row.tid===secured.tid)),tid:String(secured.tid)}});
  assert.deepEqual(r.safeIds,[secured.tid]);
  assert.ok(t.v5CargoRisk().pct<70,'all three real chests require a speed decision');
  const original=JSON.stringify({loot:r.loot,safe:r.safeIds,containers:r.containers,
   enemies:r.enemies,stats:r.stats});
  const remaining=t.remaining();
  const snapshot=t.snapshotRun();
  const plan=t.v5CargoPreservationPlan();
  assert.ok(plan&&plan.discard.length>0);
  const oracle=r684ValuePreservingPlan(r.loot,r.safeIds,r.stats.weightLimit,70,t);
  assert.ok(oracle);
  assert.equal(plan.keptBase,oracle.value);
  assert.equal(plan.afterPct,oracle.speedPct);
  assert.deepEqual(new Set(r.loot.filter(row=>!oracle.keptTids.has(row.tid)).map(row=>row.tid)),
   plan.dropTids);
  assert.equal(plan.beforeBase,plan.keptBase+plan.lostBase);
  assert.equal(plan.beforeWeight,plan.afterWeight+plan.lostWeight);
  assert.equal(plan.protectedCount,1);
  assert.ok(plan.afterPct>=70);
  assert.ok(plan.discard.every(row=>!r.safeIds.includes(row.tid)));
  const html=t.pausePanel();
  assert.match(html,/価値を守る重量整理案/);
  assert.match(html,/移動速度70%以上/);
  assert.match(html,/売却基準/);
  assert.match(html,/自動で捨てません|ここでは何も捨てません/);
  assert.equal((html.match(/data-explore="preserve-find"/g)||[]).length,plan.discard.length);
  assert.equal((html.match(/data-preserve-candidate="/g)||[]).length,plan.discard.length);
  assert.equal((html.match(/class="exp-v5-preserve-plan"/g)||[]).length,1);
  assert.doesNotMatch(t.lootRowsV5(),/data-preserve-candidate|価値優先の整理候補/,
   'unpaused bag rows must never show this optional pause-only plan');
  assert.equal(JSON.stringify({loot:r.loot,safe:r.safeIds,containers:r.containers,
   enemies:r.enemies,stats:r.stats}),original);
  assert.deepEqual(t.snapshotRun(),snapshot);
  assert.equal(t.remaining(),remaining);
  for(const sort of ['recent','weight','value']){
   gameWindow.explorationAction({dataset:{explore:'bag-sort',sort}});
   const sorted=t.pausePanel();
   assert.equal((sorted.match(/data-preserve-candidate="/g)||[]).length,
    plan.discard.length,'changing list order never changes the selected safe drop candidates');
   assert.deepEqual(t.v5CargoPreservationPlan().dropTids,plan.dropTids);
  }
  const focusTid=plan.discard[0].tid;
  let scrolled=0,focused=0;
  dom.set('exp-pause-layer',{querySelectorAll(selector){
   assert.equal(selector,'.exp-pause-loot [data-preserve-candidate]');
   return [{dataset:{preserveCandidate:String(focusTid)},
    scrollIntoView(options){assert.deepEqual(options,{block:'nearest',behavior:'auto'});scrolled++},
    focus(options){assert.deepEqual(options,{preventScroll:true});focused++}}];
  }});
  gameWindow.explorationAction({dataset:{explore:'preserve-find',tid:String(focusTid)}});
  assert.equal(scrolled,1);assert.equal(focused,1);
  assert.equal(r.loot.some(v=>v.tid===focusTid),true);
  const count=r.loot.length;
  const drop={dataset:{explore:'drop',tid:String(focusTid),
    i:String(r.loot.findIndex(v=>v.tid===focusTid))},textContent:'捨てる',setAttribute(){}};
  gameWindow.explorationAction(drop);
  assert.equal(r.loot.length,count,'navigating and first tap never discard');
  gameWindow.explorationAction(drop);
  assert.equal(r.loot.length,count-1,'second explicit tap discards only chosen unprotected row');
  assert.deepEqual(r.safeIds,[secured.tid]);
  assert.equal(r.loot.some(v=>v.tid===focusTid),false);
  assert.ok(t.validCheckpoint(t.snapshotRun()));
  assert.equal(t.remaining(),remaining,'preview/confirmation cannot consume paused raid time');
  assert.equal(t.v5CargoPreservationPlan()?.dropTids.has(focusTid)||false,false,
   'the stale candidate is never presented after real inventory mutation');
 }
});
test('R6.85 no fake plan for empty/light/protected-only cargo; old V4 UI isolated',async()=>{
 const {t}=await harness(()=>.73);
 t.startRun();const r=t.runRef();
 r.paused=true;
 assert.equal(t.v5CargoPreservationPlan(),null);
 assert.doesNotMatch(t.pausePanel(),/exp-v5-preserve-plan/);
 r.loot=[{id:'ITM-00002',q:1,tid:101}];
 r.safeIds=[];
 assert.equal(t.v5CargoPreservationPlan(),null,'no discard suggestion when already fast');
 assert.doesNotMatch(t.pausePanel(),/exp-v5-preserve-plan/);
 r.loot=[{id:'ITM-00001',q:1,tid:102}];
 r.safeIds=[102];
 r.stats.weightLimit=1; // a protected 3kg item alone makes 70% unattainable
 assert.ok(t.v5CargoRisk().pct<70);
 assert.equal(t.v5CargoPreservationPlan(),null,'protected-only bag cannot be auto-replanned');
 assert.match(t.pausePanel(),/保護品を維持したまま移動速度70%以上にする整理案はありません/);
 const classic=await harness(()=>.31);
 classic.gameWindow.explorationAction({dataset:{explore:'layout-classic'}});
 classic.t.startRun();classic.t.togglePause();
 assert.equal(classic.t.v5CargoPreservationPlan(),null);
 assert.doesNotMatch(classic.t.pausePanel(),/exp-v5-preserve-plan|preserve-find|価値を守る重量整理案/);
});
test('R6.85 Safari cache and narrow-screen plan controls are explicit, not automatic',()=>{
 const js=read('exploration.js'),css=read('exploration.css'),html=read('index.html');
 assert.match(js,/function v5CargoPreservationPlan\(\)/);
 assert.match(js,/if\(type==='preserve-find'&&run\?\.mapVersion===5&&run\.paused/);
 assert.match(js,/preservePlan\?\.dropTids/);
 assert.match(js,/const preserveOpen=old\?\.querySelector\?\.\('\.exp-v5-preserve-plan'\)\?\.open===true/);
 assert.match(css,/\.exp-v5-preserve-list button\{[^}]*min-height:44px/);
 assert.match(css,/\.exp-v5-preserve-plan>summary\{[^}]*min-height:44px/);
 assert.equal((html.match(/preserveplan=R6\.85/g)||[]).length,2);
 assert.match(html,/exploration\.css[^"]*preserveplan=R6\.85/);
 assert.match(html,/exploration\.js[^"]*preserveplan=R6\.85/);
 assert.doesNotMatch(js,/data-explore="preserve-drop"/);
});


// R6.86: the pause panel has THREE independent scroll positions: outer card,
// real loot rows and the nested opt-in preservation list. Inventory changes
// must keep the expanded details and user position on narrow mobile screens.
test('R6.86 pause redraw keeps nested scroll and keyboard focus through sort and pouch edits',async()=>{
 const {t,gameWindow,dom,document}=await harness(()=>.73);
 t.startRun();const r=t.runRef();
 r.loot=Array.from({length:7},(_,i)=>({id:'ITM-00001',q:1,tid:100+i}));
 r.safeIds=[100];
 assert.ok(t.v5CargoRisk().pct<70);
 assert.ok(t.v5CargoPreservationPlan()?.discard.length>0);
 t.togglePause();assert.equal(r.paused,true);
 const snapshot=t.snapshotRun(),seconds=t.remaining();
 let focused=0,oldCard=null,card=null;
 const makeCard=(outer=0,lootY=0,preserveY=0,opened=false)=>{
  const loot={scrollTop:lootY},list={scrollTop:preserveY},details={open:opened};
  const controls=['weight','recent','value'].map(sort=>({
   dataset:{explore:'bag-sort',sort},disabled:false,
   focus(options){assert.deepEqual(options,{preventScroll:true});focused++;}
  }));
  const c={scrollTop:outer,loot,list,details,controls,
   contains:el=>controls.includes(el),
   querySelector(sel){
    if(sel==='.exp-pause-loot')return loot;
    if(sel==='.exp-v5-preserve-list')return list;
    if(sel==='.exp-v5-preserve-plan')return details;
    return null;
   },
   querySelectorAll(sel){return sel==='button,select'?controls:[];}};
  return c;
 };
 card=makeCard(172,64,93,true);
 const layer={_html:'',
  querySelector:selector=>selector==='.exp-pause-card'?card:null,
  set innerHTML(markup){this._html=markup;oldCard=card;card=makeCard();},
  get innerHTML(){return this._html}};
 dom.set('exp-pause-layer',layer);
 document.activeElement=card.controls[0];
 gameWindow.explorationAction({dataset:{explore:'bag-sort',sort:'weight'}});
 assert.equal(r.lootSort,'weight');
 assert.equal(card.details.open,true,'expanded cargo advice must remain expanded');
 assert.equal(card.scrollTop,172,'outer panel position must survive redraw');
 assert.equal(card.loot.scrollTop,64,'actual item-list scroll must survive redraw');
 assert.equal(card.list.scrollTop,93,'opt-in candidate list scroll must survive redraw');
 assert.equal(focused,1,'keyboard sort focus must land on matching new control');
 assert.equal(t.remaining(),seconds);
 assert.deepEqual(t.snapshotRun().loot,snapshot.loot);
 assert.deepEqual(t.snapshotRun().safeIds,snapshot.safeIds);
 // Pouch change updates the recommendations, but does not close the open
 // details, jump either scroll pane, or auto-drop previously planned items.
 card.scrollTop=139;card.loot.scrollTop=36;card.list.scrollTop=27;
 document.activeElement=card.controls[2];
 gameWindow.explorationAction({dataset:{explore:'protect',i:'1',tid:'101'}});
 assert.deepEqual(r.safeIds,[100,101]);
 assert.equal(card.details.open,true);
 assert.equal(card.scrollTop,139);
 assert.equal(card.loot.scrollTop,36);
 assert.equal(card.list.scrollTop,27);
 assert.equal(focused,2);
 assert.ok(!t.v5CargoPreservationPlan()?.dropTids.has(101),
  'newly protected item cannot remain a suggested discard');
 let accidentalNavigations=0;
 layer.querySelectorAll=()=>{accidentalNavigations++;return []};
 gameWindow.explorationAction({dataset:{explore:'preserve-find',tid:'101'}});
 assert.equal(accidentalNavigations,0,
  'stale candidate link must be ignored BEFORE reading any bag row');
 assert.equal(r.loot.length,7);
 assert.equal(t.remaining(),seconds);
 assert.ok(t.validCheckpoint(t.snapshotRun()));
});

test('R6.86 long-title mobile cargo list stays numbered, wrapped, optional and cache-safe',async()=>{
 const {t}=await harness(()=>.73);
 t.startRun();const r=t.runRef();
 r.loot=Array.from({length:18},(_,i)=>({id:i%2?'ITM-00002':'ITM-00001',q:1,tid:501+i}));
 r.safeIds=[501];
 r.paused=true;
 const plan=t.v5CargoPreservationPlan();
 assert.ok(plan&&plan.discard.length>=2);
 const markup=t.pausePanel();
 assert.match(markup,/整理するかは自由/);
 assert.match(markup,/提案を全部捨てる必要はなく/);
 assert.match(markup,/<ol class="exp-v5-preserve-list" aria-label="任意の重量整理候補一覧">/);
 assert.equal((markup.match(/class="exp-v5-preserve-line"/g)||[]).length,
  plan.discard.length,'every planned item gets a self-contained wrapping row');
 assert.equal((markup.match(/data-explore="preserve-find"/g)||[]).length,
  plan.discard.length);
 assert.equal((markup.match(/data-preserve-candidate="/g)||[]).length,
  plan.discard.length);
 assert.ok(plan.discard.every(v=>v.tid!==501));
 assert.equal(r.loot.length,18,'no pile of suggestions can trigger an automatic discard');
 const css=read('exploration.css'),js=read('exploration.js'),html=read('index.html');
 assert.match(css,/\.exp-v5-preserve-list li\{[^}]*display:list-item/);
 assert.match(css,/\.exp-v5-preserve-line\{[^}]*display:flex/);
 assert.match(css,/\.exp-v5-preserve-list strong,[\s\S]*?white-space:normal;overflow-wrap:anywhere;/);
 assert.match(css,/\.exp-v5-preserve-list button\{[^}]*min-height:44px/);
 assert.match(css,/@media \(max-width:390px\)\{[\s\S]*?\.exp-v5-preserve-line/);
 assert.match(css,/@media \(orientation:landscape\) and \(max-height:430px\) and \(max-width:1100px\)\{[\s\S]*?\.exp-v5-preserve-list/);
 assert.match(css,/max-height:min\(196px,38dvh\)/);
 assert.match(css,/max-height:min\(112px,32dvh\)/);
 assert.match(css,/\.exp-pause-loot \.exp-loot-item button\{[^}]*min-height:44px/);
 assert.match(js,/const preserveListY=old\?\.querySelector\?\.\('\.exp-v5-preserve-list'\)\?\.scrollTop\|\|0/);
 assert.match(js,/if\(preserveList\)preserveList\.scrollTop=preserveListY/);
 assert.equal((html.match(/cargoreview=R6\.86/g)||[]).length,2,
  'Safari must load both updated JS and updated CSS');
 assert.match(html,/exploration\.css[^"]*cargoreview=R6\.86/);
 assert.match(html,/exploration\.js[^"]*cargoreview=R6\.86/);
 assert.doesNotMatch(js,/data-explore="preserve-drop"/);
});


// R6.87: The on-screen instructions are real raid UI, not a simulation
// policy. Check the same authentic pickup, authored key, gate, one-way hatch,
// underground transition and real floor exits used by production gameplay.
test('R6.87 first-loot guidance follows real vault entry, hatch and 1F exit instead of blocked entry',async()=>{
 let now=1_000_000;
 const {t,layout}=await harness(()=>.73,{now:()=>now});
 t.startRun();const r=t.runRef();
 r.enemies=[];r.pendingGuardPosts=[];r.spawnAt=999;
 const cache=layout.authoredContainers.find(c=>['standard','mid'].includes(c.tier));
 assert.ok(cache);
 r.player.x=cache.x;r.player.y=cache.y;
 t.openContainer();assert.equal(r.paused,true);
 const chest=r.containers.find(c=>c.id===r.lootOpenId);
 const sealed=chest.contents.map(v=>({id:v.id,q:v.q}));
 t.takeContainerItem({dataset:{container:chest.id,i:'0',
  revision:String(r.lootOpenRevision||0)}});
 assert.deepEqual(r.loot.map(v=>({id:v.id,q:v.q})),sealed.slice(0,1));
 t.closeContainer();assert.equal(r.paused,false);
 assert.match(t.v5IntroCoachHint(),/安全ポーチに最大2点保護/);
 const originalLoot=JSON.stringify(r.loot),started=t.remaining();

 r.player.x=layout.vaultKeycard.x;r.player.y=layout.vaultKeycard.y;
 assert.equal(t.useVaultInteraction(),true);assert.equal(r.hasKeycard,true);
 assert.match(t.v5ObjectiveText(),/金庫は任意・入場後一方通行/);
 r.player.x=layout.vaultGate.x;r.player.y=layout.vaultGate.y;
 assert.equal(t.useVaultInteraction(),true);assert.equal(r.vaultUnlocked,true);
 assert.match(t.v5ObjectiveText(),/入ると入口封鎖（任意）/);
 r.player.x=layout.vaultGate.x+layout.vaultGate.tileSize/2+16;
 r.player.y=layout.vaultGate.y;
 t.sealVaultOnEntry();assert.equal(r.vaultSealed,true);
 assert.equal(t.v5ExitDirection().blocked,true);
 assert.match(t.v5ObjectiveText(),/入口封鎖：非常ハッチ/);
 assert.match(t.v5IntroCoachHint(),/入口封鎖中：詳細地図で東側の非常ハッチ/);
 assert.doesNotMatch(t.v5IntroCoachHint(),/緑の出口|鍵は任意/,
  'loot coach cannot send player into a now-blocked vault entry');

 r.player.x=layout.vaultHatch.x;r.player.y=layout.vaultHatch.y;
 assert.match(t.v5IntroCoachHint(),/右下「非常ハッチ」/);
 assert.equal(t.useVaultInteraction(),true);
 assert.equal(r.vaultHatchUsed,true);assert.equal(r.vaultAlarm,true);
 r.enemies=[];r.pendingGuardPosts=[];r.spawnAt=999; // isolate UI from newly activated pursuit
 assert.match(t.v5ObjectiveText(),/警報中：北東脱出口へ/);
 assert.match(t.v5IntroCoachHint(),/警報中.*1F.*脱出口/,
  'after hatch, guide the player to the separate real 1F escape rather than the key');
 r.player.x=layout.fixedExit.x;r.player.y=layout.fixedExit.y;
 assert.equal(t.v5ExitDirection().near,true);
 assert.match(t.v5IntroCoachHint(),/右下「脱出する」で帰還/);
 assert.match(t.v5ObjectiveText(),/脱出口に到着/);
 assert.equal(JSON.stringify(r.loot),originalLoot);
 assert.equal(t.remaining(),started,'reading one-way guidance cannot use raid time');
 assert.ok(t.validCheckpoint(t.snapshotRun()));
 assert.equal(Object.hasOwn(t.snapshotRun(),'coachStage'),false);
});

test('R6.87 B1 key is optional on 1F but a dedicated one-way exit after genuine entry',async()=>{
 let now=1_000_000;
 const {t,layout,basementLayout}=await harness(()=>.73,{now:()=>now});
 t.startRun();const r=t.runRef();
 r.enemies=[];r.pendingGuardPosts=[];r.spawnAt=999;
 const cache=layout.authoredContainers.find(c=>['standard','mid'].includes(c.tier));
 r.player.x=cache.x;r.player.y=cache.y;
 t.openContainer();assert.equal(r.paused,true);
 const chest=r.containers.find(c=>c.id===r.lootOpenId);
 t.takeContainerItem({dataset:{container:chest.id,i:'0',
  revision:String(r.lootOpenRevision||0)}});
 t.closeContainer();
 assert.ok(r.loot.length>0);
 assert.match(t.v5IntroCoachHint(),/出口で「脱出する」/);
 const original=JSON.stringify(r.loot),before=t.snapshotRun();
 r.player.x=layout.basementKey.x;r.player.y=layout.basementKey.y;
 assert.equal(t.useBasementInteraction(),true);
 assert.equal(r.basementKeyTaken,true);
 assert.match(t.v5ObjectiveText(),/地下は任意・一方通行/);
 assert.equal(t.v5ExitDirection().floor,'1F出口');
 r.player.x=layout.basementEntrance.x;r.player.y=layout.basementEntrance.y;
 assert.equal(t.useBasementInteraction(),true);
 assert.equal(r.undergroundEntered,true);
 r.enemies=[];r.pendingGuardPosts=[];r.spawnAt=999;
 assert.equal(t.v5ExitDirection().floor,'B1専用出口');
 assert.match(t.v5ObjectiveText(),/B1一方通行：地下専用脱出口/);
 assert.match(t.v5IntroCoachHint(),/B1で回収成功.*地下専用脱出口/);
 assert.doesNotMatch(t.v5IntroCoachHint(),/鍵は任意/);
 const b1Clock=t.remaining();
 r.player.x=basementLayout.fixedExit.x;r.player.y=basementLayout.fixedExit.y;
 assert.equal(t.v5ExitDirection().near,true);
 assert.match(t.v5IntroCoachHint(),/右下「脱出する」で帰還/);
 assert.match(t.v5ObjectiveText(),/脱出口に到着/);
 assert.equal(JSON.stringify(r.loot),original,'one-way explanatory labels never change sealed cargo');
 assert.equal(r.hasKeycard,false);
 assert.equal(r.vaultAlarm,false);
 assert.equal(t.remaining(),b1Clock);
 assert.ok(t.validCheckpoint(t.snapshotRun()));
 assert.deepEqual(t.snapshotRun().loot,before.loot);
});

test('R6.87 first-sortie nearby action tips use real context priority and remain ephemeral',async()=>{
 let now=1_000_000;
 const {t,layout,gameWindow,dom}=await harness(()=>.73,{now:()=>now});
 t.startRun();const r=t.runRef();
 r.enemies=[];r.pendingGuardPosts=[];r.spawnAt=999;
 const control={dataset:{},textContent:'',setAttribute(name,value){this[name]=value}};
 dom.set('exp-interact',control);
 r.player.x=layout.basementEntrance.x;r.player.y=layout.basementEntrance.y;
 t.updateHUD(true);assert.equal(control.dataset.context,'basement-gate');
 assert.match(t.v5IntroCoachHint(),/地下入口：鍵は中央.*地上の出口でも帰還可/);
 r.player.x=layout.basementKey.x;r.player.y=layout.basementKey.y;
 t.updateHUD(true);assert.equal(control.dataset.context,'basement-key');
 assert.match(t.v5IntroCoachHint(),/B1の鍵の前.*地下は任意/);
 assert.equal(t.useBasementInteraction(),true);
 assert.equal(r.basementKeyTaken,true);
 r.player.x=layout.vaultKeycard.x;r.player.y=layout.vaultKeycard.y;
 t.updateHUD(true);assert.equal(control.dataset.context,'keycard');
 assert.match(t.v5IntroCoachHint(),/カードキーの前.*金庫は任意/);
 assert.equal(t.useVaultInteraction(),true);
 assert.equal(r.hasKeycard,true);
 r.player.x=layout.vaultGate.x;r.player.y=layout.vaultGate.y;
 t.updateHUD(true);assert.equal(control.dataset.context,'gate');
 assert.match(t.v5IntroCoachHint(),/入場後は戻れない.*任意/);
 // These tips are short-lived: no extra floating UI while the player is
 // fighting, navigating an open map or a restored older V4 checkpoint.
 now+=21_000;
 assert.equal(t.v5IntroCoachHint(),'');
 const saved=t.snapshotRun();
 assert.equal(Object.hasOwn(saved,'introCoach'),false);
 assert.equal(Object.hasOwn(saved,'oneWayGuide'),false);
 assert.ok(t.validCheckpoint(saved));
 const legacy=await harness(()=>.73);
 legacy.gameWindow.explorationAction({dataset:{explore:'layout-classic'}});
 legacy.t.startRun();assert.equal(legacy.t.v5ObjectiveText(),'');
 assert.equal(legacy.t.v5IntroCoachHint(),'');
});

test('R6.87 first-person journey copy is V5-only and Safari reloads the real JS',()=>{
 const js=read('exploration.js'),html=read('index.html');
 assert.match(js,/if\(exit\?\.blocked\)return nearVaultHatch\(\)\?/);
 assert.match(js,/if\(run\.undergroundEntered\)return alreadyProtected\?/);
 assert.match(js,/if\(run\.vaultAlarm\)return alreadyProtected\?/);
 assert.match(js,/Match the existing real context button \/ interact\(\) priority exactly/);
 assert.match(js,/run\.basementKeyTaken\?'B1の鍵所持：中央南側の地下は任意・一方通行'/);
 assert.match(js,/run\.hasKeycard\?'🔑カード所持：右下の金庫は任意・入場後一方通行'/);
 assert.equal((html.match(/journeyguide=R6\.87/g)||[]).length,1);
 assert.match(html,/exploration\.js[^"]*journeyguide=R6\.87/);
 assert.doesNotMatch(html,/exploration\.css[^"]*journeyguide=R6\.87/);
 assert.doesNotMatch(js,/data-explore="auto-exit"|data-explore="auto-hatch"/);
});


// R6.88: returning from a route re-render can replace exp-field with a fresh
// 300x150 canvas while CSS dimensions stay exactly as before. Reuse of VIEW
// must never skip initializing the NEW backing surface/camera.
test('R6.88 same-size canvas remount repairs native backing without changing the run',async()=>{
 let now=1_000_000;
 const {t,dom,layout}=await harness(()=>.73,{now:()=>now});
 t.startRun();const r=t.runRef();
 r.player.x=layout.fixedExit.x;r.player.y=layout.fixedExit.y;
 const before=t.snapshotRun(),time=t.remaining();
 let dimensions={w:390,h:720};
 const makeCanvas=(w=300,h=150)=>({
  width:w,height:h,getBoundingClientRect(){return {width:dimensions.w,height:dimensions.h}}
 });
 const a=makeCanvas();dom.set('exp-field',a);
 t.resizeField();
 assert.deepEqual([a.width,a.height],[390,720]);
 assert.deepEqual(t.viewSize(),{w:390,h:720});
 const b=makeCanvas();dom.set('exp-field',b);
 t.resizeField(); // same VIEW, but completely new canvas element
 assert.deepEqual([b.width,b.height],[390,720],
  'a replacement backing store must not remain at the browser 300x150 default');
 assert.deepEqual(t.viewSize(),{w:390,h:720});
 dimensions={w:844,h:390};
 t.resizeField();assert.deepEqual([b.width,b.height],[844,390]);
 const c=makeCanvas();dom.set('exp-field',c);
 t.resizeField();
 assert.deepEqual([c.width,c.height],[844,390],
  'short landscape canvas replacement uses correct dimensions before first frame');
 assert.deepEqual(t.viewSize(),{w:844,h:390});
 assert.equal(r.paused,false);
 assert.equal(t.remaining(),time);
 assert.deepEqual(t.snapshotRun(),before,'resizing cannot change loot, player, exit or guard checkpoints');
 assert.ok(t.validCheckpoint(t.snapshotRun()));
});

// R6.88: exercise exact Tiled exits on both floors while the user opens the
// direct detailed-map modal, rotates, pans, and returns to the right-hand
// context button. Position is a controlled UI fixture, NOT proof of walk time.
test('R6.88 1F and B1 direct maps survive rotation with the actual exit button intact',async()=>{
 let now=1_000_000;
 const {t,dom,layout,basementLayout,gameWindow,windowEvents,rafQueue,state}=await harness(()=>.73,{now:()=>now});
 t.startRun();const r=t.runRef(),id=r.id;
 let viewport={w:390,h:844,top:46,bottom:104};
 const rail={getBoundingClientRect(){return {bottom:viewport.top}}};
 const dock={getBoundingClientRect(){return {top:viewport.h-viewport.bottom}}};
 const shell={
  querySelector(sel){return sel==='.exp-v5-toprail'?rail:sel==='.exp-v5-bottomdock'?dock:null},
  getBoundingClientRect(){return {top:0,bottom:viewport.h}},
  style:{getPropertyValue(){return ''},setProperty(){}}
 };
 const canvas={width:300,height:150,
  getBoundingClientRect(){return {width:viewport.w,height:viewport.h}}};
 dom.set('.exp-shell.exp-playing.exp-v5-layout',shell);dom.set('exp-field',canvas);
 const button={dataset:{},textContent:'',setAttribute(name,value){this[name]=value}};
 dom.set('exp-interact',button);
 const panel={scrollLeft:0,scrollTop:620,scrollWidth:600,clientWidth:600,
  scrollHeight:1400,clientHeight:720};
 const map={scrollLeft:900,scrollTop:700,scrollWidth:1600,clientWidth:400,
  scrollHeight:1200,clientHeight:300};
 let mapHtml='';
 const layer={
  set innerHTML(value){mapHtml=value},
  get innerHTML(){return mapHtml},
  querySelector(selector){
   if(selector==='.exp-pause-card, .exp-container-card, .exp-map-preview-card')return panel;
   return null;
  }
 };
 dom.set('exp-pause-layer',layer);dom.set('exp-map-scroll',map);
 t.resizeField();
 r.player.x=layout.fixedExit.x;r.player.y=layout.fixedExit.y;
 t.updateHUD(true);
 assert.equal(button.dataset.context,'exit');
 assert.equal(button.textContent,'脱出する');
 const groundBefore=t.snapshotRun(),groundTime=t.remaining();
 gameWindow.explorationAction({dataset:{explore:'field-map'}});
 assert.equal(r.paused,true);assert.equal(r.showMap,true);assert.equal(r.mapDirect,true);
 assert.match(mapHtml,/施設詳細地図｜地上1F/);
 assert.ok(mapHtml.includes('cx="'+layout.fixedExit.x+'" cy="'+layout.fixedExit.y+'"'));
 viewport={w:844,h:390,top:42,bottom:75};
 panel.clientHeight=950;map.clientWidth=800;map.clientHeight=520;
 windowEvents.get('orientationchange')();
 assert.deepEqual([canvas.width,canvas.height],[844,390]);
 assert.equal(panel.scrollTop,450);
 assert.deepEqual([map.scrollLeft,map.scrollTop],[800,680]);
 panel.clientHeight=1200;map.clientWidth=1100;map.clientHeight=700;
 assert.equal(rafQueue.length,1);
 rafQueue.shift()();
 assert.equal(panel.scrollTop,200);
 assert.deepEqual([map.scrollLeft,map.scrollTop],[500,500]);
 assert.equal(r.paused,true);assert.equal(t.remaining(),groundTime);
 gameWindow.explorationAction({dataset:{explore:'map-back'}});
 assert.equal(r.paused,false);assert.equal(r.showMap,false);
 assert.equal(r.id,id);assert.equal(button.dataset.context,'exit');
 assert.equal(button.textContent,'脱出する');
 assert.equal(t.remaining(),groundTime);
 assert.deepEqual(t.snapshotRun().loot,groundBefore.loot);
 assert.deepEqual(t.snapshotRun().enemies,groundBefore.enemies);

 // B1 is a real one-way Tiled floor and has its own fixed exit locator.
 r.basementKeyTaken=true;
 r.player.x=layout.basementEntrance.x;r.player.y=layout.basementEntrance.y;
 assert.equal(t.enterBasement(),true);
 assert.equal(r.undergroundEntered,true);
 r.player.x=basementLayout.fixedExit.x;r.player.y=basementLayout.fixedExit.y;
 t.updateHUD(true);
 assert.equal(button.dataset.context,'exit','B1 button must use the basement exit');
 assert.equal(button.textContent,'脱出する');
 const basementBefore=t.snapshotRun(),basementTime=t.remaining();
 gameWindow.explorationAction({dataset:{explore:'field-map'}});
 assert.equal(r.showMap,true);assert.equal(r.mapDirect,true);
 assert.match(mapHtml,/施設詳細地図｜B1 地下保管庫/);
 assert.ok(mapHtml.includes('cx="'+basementLayout.fixedExit.x+'" cy="'+basementLayout.fixedExit.y+'"'));
 map.scrollLeft=1500;map.scrollTop=1000;map.scrollWidth=1700;map.scrollHeight=1300;
 map.clientWidth=480;map.clientHeight=340;panel.scrollTop=800;panel.scrollHeight=1600;panel.clientHeight=480;
 viewport={w:390,h:844,top:62,bottom:128};
 map.clientWidth=1200;map.clientHeight=850;panel.clientHeight=1000;
 windowEvents.get('visualViewport:resize')();
 assert.deepEqual([canvas.width,canvas.height],[390,844]);
 assert.deepEqual([map.scrollLeft,map.scrollTop],[500,450]);
 assert.equal(panel.scrollTop,600);
 map.clientWidth=1400;map.clientHeight=1000;panel.clientHeight=1300;
 rafQueue.shift()();
 assert.deepEqual([map.scrollLeft,map.scrollTop],[300,300]);
 assert.equal(panel.scrollTop,300);
 assert.equal(r.paused,true);assert.equal(t.remaining(),basementTime);
 gameWindow.explorationAction({dataset:{explore:'field-map'}});
 assert.equal(r.paused,false);assert.equal(r.showMap,false);
 assert.equal(button.dataset.context,'exit');
 assert.equal(button.textContent,'脱出する');
 assert.equal(t.remaining(),basementTime);
 assert.deepEqual(t.snapshotRun().loot,basementBefore.loot);
 assert.deepEqual(t.snapshotRun().enemies,basementBefore.enemies);
 assert.equal(state.exploreLastResult?.status,undefined,'rotation/map return does not bank the raid');
 assert.ok(t.validCheckpoint(t.snapshotRun()));
});

test('R6.88 short landscape rotation clamps nested pause inventories but never destroys loot',async()=>{
 const {t,dom,gameWindow,windowEvents,rafQueue}=await harness(()=>.31,{now:()=>1_000_000});
 t.startRun();const r=t.runRef();
 r.loot=Array.from({length:12},(_,i)=>({id:'ITM-00001',q:1,tid:900+i}));
 r.safeIds=[900];
 const saved=t.snapshotRun(),time=t.remaining();
 t.togglePause();
 const nested=[
  {scrollTop:380,scrollLeft:0,scrollHeight:540,clientHeight:280,scrollWidth:300,clientWidth:300},
  {scrollTop:300,scrollLeft:0,scrollHeight:430,clientHeight:220,scrollWidth:300,clientWidth:300},
  {scrollTop:200,scrollLeft:0,scrollHeight:280,clientHeight:80,scrollWidth:300,clientWidth:300}
 ];
 const panel={scrollTop:720,scrollLeft:0,scrollHeight:1200,clientHeight:480,scrollWidth:400,clientWidth:400,
  querySelector(sel){return ({'.exp-pause-loot':nested[0],
   '.exp-v5-preserve-list':nested[1],'.exp-container-items':nested[2]})[sel]||null}};
 dom.set('exp-pause-layer',{querySelector:()=>panel,innerHTML:''});
 windowEvents.get('resize')();
 assert.equal(panel.scrollTop,720-0,'at the old viewport edge, no valid scroll is lost');
 assert.deepEqual(nested.map(v=>v.scrollTop),[260,210,200],
  'each nested scroll clamps its own geometry, not the outer card geometry');
 nested[0].clientHeight=440;nested[1].clientHeight=360;nested[2].clientHeight=260;
 panel.clientHeight=960;
 rafQueue.shift()();
 assert.equal(panel.scrollTop,240);
 assert.deepEqual(nested.map(v=>v.scrollTop),[100,70,20],
  'visualViewport settle pass re-clamps the scroll on a short rotated screen');
 assert.equal(r.paused,true);
 assert.equal(r.loot.length,12);assert.deepEqual(r.safeIds,[900]);
 assert.equal(t.remaining(),time);
 const after=t.snapshotRun();assert.deepEqual(after.loot,saved.loot);
 assert.deepEqual(after.safeIds,saved.safeIds);
 assert.deepEqual(after.enemies,saved.enemies);
 assert.ok(t.validCheckpoint(after));
});


// R6.89: a complete first-person CONTROL FLOW through actual Tiled corridors.
// Every movement frame uses the production joystick physics, solid walls,
// active guards and normal raid clock. Opening/claiming, optional one-way B1
// transition and the final green exit all use the REAL "context" button.
// No debug teleport or enemy deletion. The shortest-cell route is a scripted
// input policy rather than a guarantee that a human player will survive it.
async function r689PlayThrough(seed,floor){
 let now=1_000_000;
 const {t,layout,basementLayout,state,received,dom,gameWindow}=await harness(()=>seed,{now:()=>now});
 const advance=ms=>{now+=ms};
 t.startRun();
 const r=t.runRef(),runId=r.id;
 let world=layout,cursor=layout.start,elapsed=0,alert=0,guards=0,hits=0;
 const action={dataset:{explore:'context'},textContent:'',disabled:false,
  setAttribute(name,value){this[name]=value}};
 dom.set('exp-interact',action);
 const legs=[];
 const navigate=(place,label)=>{
  assert.equal(r.status,'playing','physical route must start alive: '+label);
  const points=r617Path(world,cursor,place);
  const result=r619MeasureReturn(t,world,points,advance);
  legs.push({label,tiles:points.length-1,...result});
  elapsed+=result.seconds;alert+=result.alertSeconds;
  hits+=result.hits;
  guards=Math.max(guards,r.enemies.length);
  assert.equal(result.completed,true,'Tiled joystick must reach '+label+' without a teleport/death');
  assert.ok(Math.hypot(place.x-r.player.x,place.y-r.player.y)<19,
   'final real position is near Tiled '+label);
  assert.equal(world.solid(r.player.x,r.player.y,12),false);
  cursor=place;
  assert.ok(t.remaining()>0);
 };
 const context=(expected,label)=>{
  t.updateHUD(true);
  assert.equal(action.dataset.context,expected,'actual right-hand context for '+label);
  const before=t.remaining();
  gameWindow.explorationAction(action);
  assert.ok(t.remaining()<=before+(expected==='basement-gate'?120.02:.02),
   'only the one-way B1 entrance may add its authored 120s: '+label);
 };
 const first=layout.authoredContainers.find(c=>c.id==='tiled-loot-8');
 assert.ok(first,'authored starting area crate');
 // A counterfeit remote "exit" input must not settle or conjure reward.
 const earliest=t.snapshotRun();
 gameWindow.explorationAction({dataset:{explore:'context',context:'exit'}});
 assert.equal(state.exploreLastResult?.status,undefined);
 assert.deepEqual(t.snapshotRun(),earliest);
 navigate(first,'1F ordinary crate');
 context('container','1F sealed chest');
 assert.equal(r.paused,true);
 const chest=r.containers.find(c=>c.id===r.lootOpenId);
 assert.equal(chest.id,first.id);
 const sealed=chest.contents.map(row=>({id:row.id,q:row.q}));
 assert.ok(sealed.length>0);
 t.takeAllContainerItems({dataset:{container:chest.id,revision:String(r.lootOpenRevision||0)}});
 assert.deepEqual(r.loot.map(row=>({id:row.id,q:row.q})),sealed,
  'all genuine pre-sealed chest rewards are granted once');
 assert.equal(chest.contents.length,0);
 t.closeContainer();assert.equal(r.paused,false);
 const firstLootCount=r.loot.length;
 const keep=r.loot.reduce((a,b)=>t.lootBaseValue(a)>=t.lootBaseValue(b)?a:b);
 t.togglePause();
 gameWindow.explorationAction({dataset:{explore:'protect',
  i:String(r.loot.findIndex(row=>row.tid===keep.tid)),tid:String(keep.tid)}});
 assert.deepEqual(r.safeIds,[keep.tid]);
 t.togglePause();
 assert.equal(r.paused,false);
 assert.equal(r.status,'playing');
 let B1Bonus=0;
 if(floor==='B1'){
  navigate(layout.basementKey,'1F B1 key');
  context('basement-key','actual basement key');
  assert.equal(r.basementKeyTaken,true);
  navigate(layout.basementEntrance,'1F B1 entrance');
  const before=t.remaining();
  context('basement-gate','actual one-way B1 door');
  assert.equal(r.undergroundEntered,true);
  assert.equal(r.duration,420);
  B1Bonus=+(t.remaining()-before).toFixed(2);
  assert.ok(Math.abs(B1Bonus-120)<.1,'exact one-time B1 entry bonus');
  assert.equal(r.id,runId);
  assert.equal(r.safeIds[0],keep.tid);
  assert.equal(r.loot.length,firstLootCount,'one-way transition preserves acquired surface loot');
  world=basementLayout;cursor=basementLayout.start;
  const u09=basementLayout.authoredContainers.find(c=>c.id==='tiled-loot-11');
  assert.ok(u09&&u09.tier==='mid');
  navigate(u09,'B1 real U09 cache');
  context('container','B1 U09 sealed chest');
  assert.equal(r.paused,true);
  const cache=r.containers.find(c=>c.id===r.lootOpenId);
  assert.equal(cache.id,u09.id);
  const beforeLoot=r.loot.length;
  const sealedU09=cache.contents.map(row=>({id:row.id,q:row.q}));
  assert.ok(sealedU09.length>0);
  t.takeAllContainerItems({dataset:{container:cache.id,revision:String(r.lootOpenRevision||0)}});
  assert.deepEqual(r.loot.slice(beforeLoot).map(row=>({id:row.id,q:row.q})),sealedU09);
  assert.equal(cache.contents.length,0);
  t.closeContainer();
  assert.equal(r.paused,false);
  const risk=t.v5ReturnRisk(),route=t.v5BasementCurrentRoute();
  assert.equal(risk.routeSteps,route.steps);
  assert.equal(risk.routeSeconds,route.secondsAtCurrentLoad);
  assert.match(risk.text,/B1出口へ実通路/);
 }
 // The guided map and camera are read-only: players can pause to locate a
 // REAL floor-specific exit and then keep walking from the same position.
 const checkpoint=t.snapshotRun(),beforeMap=t.remaining(),position={...r.player};
 gameWindow.explorationAction({dataset:{explore:'field-map'}});
 assert.equal(r.paused,true);
 assert.equal(r.showMap,true);
 const visible=t.pausePanel();
 assert.match(visible,floor==='B1'?/施設詳細地図｜B1 地下保管庫/:/施設詳細地図｜地上1F/);
 assert.ok(visible.includes('cx="'+world.fixedExit.x+'" cy="'+world.fixedExit.y+'"'),
  'map must mark the actual green exit on this Tiled floor');
 now+=5_000; // while modal is open, this must NOT cost the raid 5 seconds
 assert.equal(t.remaining(),beforeMap);
 gameWindow.explorationAction({dataset:{explore:'map-back'}});
 assert.equal(r.paused,false);assert.equal(r.showMap,false);
 assert.ok(Math.hypot(position.x-r.player.x,position.y-r.player.y)<.01);
 assert.equal(t.remaining(),beforeMap);
 const afterMap=t.snapshotRun();delete checkpoint.savedAt;delete afterMap.savedAt;
 assert.deepEqual(afterMap,checkpoint,'reading floor plan cannot reroll loot/guards or move player');

 navigate(world.fixedExit,floor+' actual green exit');
 assert.equal(t.v5ExitDirection().near,true);
 assert.match(t.v5ObjectiveText(),/脱出口に到着/);
 assert.equal(r.status,'playing');
 t.updateHUD(true);
 assert.equal(action.dataset.context,'exit','real exit must own the right-hand button');
 assert.equal(action.textContent,'脱出する');
 const owned=r.loot.map(row=>({id:row.id,q:row.q})),ownedValue=t.lootBaseTotal(r.loot);
 assert.ok(owned.length>=firstLootCount);
 assert.ok(t.validCheckpoint(t.snapshotRun()));
 gameWindow.explorationAction(action); // uses context='exit' => bank()
 assert.equal(state.exploreLastResult?.status,'escaped');
 assert.equal(state.exploreLastResult.id,runId);
 assert.deepEqual(received.map(row=>({id:row.id,q:row.q})),owned);
 const receipt=state.exploreLastResult.receipt;
 assert.deepEqual({count:receipt.savedCount,base:receipt.savedBase,lost:receipt.lostLootCount},
  {count:owned.length,base:ownedValue,lost:0},
  'real outcome ledger must match all actually held sealed loot');
 assert.equal(state.exploreRun,null,'claim marker cleaned after durable completion');
 const receivedBefore=received.length;
 gameWindow.explorationAction(action);
 assert.equal(received.length,receivedBefore,'a repeated exit tap must never bank again');
 assert.equal(r.id,runId);
 return {seed,floor,travelSeconds:+elapsed.toFixed(2),
  alertSeconds:+alert.toFixed(2),legs,guards,hits,
  opened:floor==='B1'?2:1,B1Bonus,
  returnedCount:received.length,returnedBase:ownedValue,protectedCount:r.safeIds.length};
}

test('R6.89 full 1F sortie: joystick physics, actual UI chest and context exit settle once',async tctx=>{
 const results=[];
 for(const seed of [.23,.73])results.push(await r689PlayThrough(seed,'1F'));
 assert.equal(results.length,2);
 assert.ok(results.every(row=>row.travelSeconds>0&&row.returnedCount>0));
 assert.ok(results.every(row=>row.legs.length===2&&row.guards>0));
 assert.ok(results.some(row=>row.alertSeconds>0),
  'normal surface guards must genuinely participate during a walked route');
 tctx.diagnostic('R6.89 real surface complete journey: '+JSON.stringify(results));
});

test('R6.89 full B1 sortie: one-way key/door, live patrol, U09, floor-specific exit settles once',async tctx=>{
 const results=[];
 for(const seed of [.23,.73])results.push(await r689PlayThrough(seed,'B1'));
 assert.equal(results.length,2);
 assert.ok(results.every(row=>row.travelSeconds>0&&row.returnedCount>0));
 assert.ok(results.every(row=>row.legs.length===5&&row.guards>0));
 assert.ok(results.every(row=>Math.abs(row.B1Bonus-120)<.1));
 assert.ok(results.some(row=>row.alertSeconds>0),
  'normal underground guards must genuinely participate during a walked route');
 tctx.diagnostic('R6.89 real underground complete journey: '+JSON.stringify(results));
});


// R6.90: walk the voluntary surface ultra-vault for real. Unlike earlier
// stage-label tests, this physically reaches the authored card, gate and
// ultra cache through live Tiled collisions, seals the entry during tick(),
// activates the hatch's actual alarm, then navigates the dynamically
// shuttered return corridor with the production joystick and guard AI.
// Fixed-seed scripted joystick inputs are NOT evidence of human win rates.
async function r690VaultJourney(seed,variant){
 let now=1_000_000;
 const {t,layout,state,received,gameWindow,dom}=await harness(()=>seed,{now:()=>now});
 const advance=ms=>{now+=ms};
 t.startRun();
 const r=t.runRef(),raidId=r.id;
 assert.equal(r.escapeVariant,variant,'cover/strict are created by the real seeded start roll');
 const action={dataset:{explore:'context'},textContent:'',disabled:false,
  setAttribute(name,value){this[name]=value}};
 dom.set('exp-interact',action);
 const sample={seed,variant,legs:[],physicalFrames:0,alertSeconds:0,
  hits:0,observedGuards:0,lootSources:[],sealedAt:null,alarmAt:null};
 const tally=step=>{
  sample.physicalFrames+=Math.round(step.seconds*25);
  sample.alertSeconds+=step.alertSeconds;
  sample.hits+=step.hits;
  sample.observedGuards=Math.max(sample.observedGuards,r.enemies.length);
 };
 const walk=(target,label)=>{
  assert.equal(r.status,'playing','must be alive to walk '+label);
  const from={x:r.player.x,y:r.player.y};
  const points=r617Path(layout,from,target);
  const result=r619MeasureReturn(t,layout,points,advance);
  sample.legs.push({label,tiles:points.length-1,...result});
  tally(result);
  assert.equal(result.completed,true,'real Tiled path must reach '+label+' with patrols enabled');
  assert.ok(Math.hypot(target.x-r.player.x,target.y-r.player.y)<70,
   'actual position is in interaction range for '+label);
  assert.equal(t.solid(r.player.x,r.player.y,12),false);
  return result;
 };
 const context=(expected,label)=>{
  t.updateHUD(true);
  assert.equal(action.dataset.context,expected,'the ACTUAL right-hand control at '+label);
  gameWindow.explorationAction(action);
 };
 const claim=(cache,label,one=false)=>{
  context('container',label);
  assert.equal(r.paused,true,'actual Tiled cache is open: '+label);
  const box=r.containers.find(c=>c.id===r.lootOpenId);
  assert.equal(box.id,cache.id);
  assert.ok(box.contents.length>0,'source cache was sealed before exploration');
  const contents=box.contents.map(v=>({id:v.id,q:v.q}));
  const before=r.loot.length;
  if(one)t.takeContainerItem({dataset:{container:box.id,i:'0',
   revision:String(r.lootOpenRevision||0)}});
  else t.takeAllContainerItems({dataset:{container:box.id,
   revision:String(r.lootOpenRevision||0)}});
  assert.deepEqual(r.loot.slice(before).map(v=>({id:v.id,q:v.q})),
   one?contents.slice(0,1):contents,'no rerolled item from '+label);
  assert.equal(box.contents.length,one?contents.length-1:0);
  sample.lootSources.push({id:box.id,claimed:r.loot.length-before,
   possible:contents.length});
  t.closeContainer();assert.equal(r.paused,false);
 };
 const first=layout.authoredContainers.find(c=>c.id==='tiled-loot-8');
 assert.ok(first);
 walk(first,'first ordinary chest');
 claim(first,'first ordinary chest');
 const gate=layout.vaultGate;
 assert.ok(layout.vaultKeycard&&gate&&layout.vaultHatch);
 assert.equal(r.hasKeycard,false);
 assert.equal(t.solid(gate.x,gate.y,12),true,'locked gate is solid before obtaining a key');
 walk(layout.vaultKeycard,'real Tiled security keycard');
 context('keycard','security keycard');
 assert.equal(r.hasKeycard,true);
 const outside={x:gate.x-55,y:gate.y};
 walk(outside,'outside locked vault gate');
 context('gate','vault authentication');
 assert.equal(r.vaultUnlocked,true);
 assert.equal(r.vaultSealed,false);
 assert.equal(t.solid(gate.x,gate.y,12),false,'authenticated gate opens physically');
 // The ONE-WAY change must happen because tick() walks the player across
 // the actual gate; never assign vaultSealed or warp inside the safe.
 let entrySteps=0,entryAlerts=0,entryHits=0;
 while(!r.vaultSealed&&r.status==='playing'&&entrySteps<115){
  const dx=(gate.x+gate.tileSize/2+22)-r.player.x,dy=gate.y-r.player.y;
  const mag=Math.hypot(dx,dy)||1;
  r.joy={x:dx/mag,y:dy/mag};
  const lastHp=r.player.hp;
  advance(40);t.tick(.04);entrySteps++;
  if(r.player.hp<lastHp)entryHits++;
  if(r.enemies.some(e=>['alert','chase','windup','recover'].includes(e.mode)))entryAlerts++;
  if(r.status==='playing')assert.equal(t.solid(r.player.x,r.player.y,12),false,
   'crossing the unlocked gate must never enter solid floor');
 }
 r.joy={x:0,y:0};r.steer={x:0,y:0};
 sample.legs.push({label:'live gate crossing',frames:entrySteps,
  seconds:+(entrySteps*.04).toFixed(2),alertSeconds:+(entryAlerts*.04).toFixed(2),hits:entryHits});
 sample.physicalFrames+=entrySteps;sample.alertSeconds+=entryAlerts*.04;
 sample.hits+=entryHits;
 assert.equal(r.status,'playing','vault crossing must not auto-defeat');
 assert.equal(r.vaultSealed,true,'crossing must actually trigger irreversible gate seal via tick()');
 assert.equal(r.vaultEntered,true);
 assert.equal(t.solid(gate.x,gate.y,12),true,'sealed vault gate is now impassable');
 assert.equal(t.v5ExitDirection().blocked,true);
 assert.match(t.v5ObjectiveText(),/入口封鎖：非常ハッチ/);
 assert.ok(t.validCheckpoint(t.snapshotRun()));
 sample.sealedAt={x:r.player.x,y:r.player.y};

 const ultra=layout.authoredContainers.filter(c=>c.tier==='ultra'&&c.x>gate.x)
  .sort((a,b)=>Math.hypot(a.x-r.player.x,a.y-r.player.y)-
   Math.hypot(b.x-r.player.x,b.y-r.player.y))[0];
 assert.ok(ultra,'real high-stakes ultra container exists on vault side');
 walk(ultra,'inside ultra cache');
 claim(ultra,'vault red-gold cache',true);
 assert.ok(r.loot.length>=2,'real ordinary and ultra cash-out can coexist');
 // Pick exactly one real high-value article for the safety pouch while
 // keeping already held loot; the remaining articles stay sealed in cache.
 const keep=r.loot.reduce((a,b)=>t.lootBaseValue(a)>=t.lootBaseValue(b)?a:b);
 t.togglePause();assert.equal(r.paused,true);
 gameWindow.explorationAction({dataset:{explore:'protect',
  i:String(r.loot.findIndex(row=>row.tid===keep.tid)),tid:String(keep.tid)}});
 assert.deepEqual(r.safeIds,[keep.tid]);
 t.togglePause();
 assert.equal(r.paused,false);

 walk(layout.vaultHatch,'real Tiled emergency hatch');
 context('hatch','emergency escape hatch');
 assert.equal(r.vaultHatchUsed,true);
 assert.equal(r.vaultAlarm,true);
 assert.equal(r.vaultSealed,true);
 assert.ok(Math.hypot(r.player.x-layout.vaultHatch.landing.x,
  r.player.y-layout.vaultHatch.landing.y)<1,
  'hatch itself teleports to the predefined landing; test never warps player');
 assert.match(t.v5ObjectiveText(),/警報中：北東脱出口へ/);
 assert.equal(t.v5ExitDirection().blocked,false);
 assert.equal(t.solid(gate.x,gate.y,12),true);
 sample.alarmAt={x:r.player.x,y:r.player.y,remaining:t.remaining()};
 const checkpoint=t.snapshotRun();
 assert.ok(t.validCheckpoint(checkpoint));
 const originalLoot=checkpoint.loot.map(v=>({id:v.id,q:v.q,tid:v.tid}));
 const clock=t.remaining();
 gameWindow.explorationAction({dataset:{explore:'field-map'}});
 assert.equal(r.paused,true);assert.equal(r.showMap,true);
 const html=t.pausePanel();
 assert.match(html,/施設詳細地図｜地上1F/);
 assert.match(html,/北東/);
 assert.ok(html.includes('cx="'+layout.fixedExit.x+'" cy="'+layout.fixedExit.y+'"'));
 now+=3000;
 assert.equal(t.remaining(),clock,'map reading must pause the 5-minute raid clock');
 gameWindow.explorationAction({dataset:{explore:'map-back'}});
 assert.equal(r.paused,false);assert.equal(r.showMap,false);
 assert.equal(t.remaining(),clock);
 assert.deepEqual(t.snapshotRun().loot.map(v=>({id:v.id,q:v.q,tid:v.tid})),originalLoot);

 // In alarm mode, new shutters/barriers are LIVE and static grid paths
 // would cut through them. Use the authored dynamic route planner instead.
 let frames=0,stall=0,closest=Infinity,alertFrames=0,hits=0;
 const exit=layout.fixedExit;
 while(r.status==='playing'&&Math.hypot(exit.x-r.player.x,exit.y-r.player.y)>14&&frames<1900&&stall<300){
  const next=layout.nextWaypoint(r.player,exit,true,r.escapeVariant);
  assert.ok(next&&Number.isFinite(next.x)&&Number.isFinite(next.y));
  const dx=next.x-r.player.x,dy=next.y-r.player.y,mag=Math.hypot(dx,dy);
  r.joy=mag>.1?{x:dx/mag,y:dy/mag}:{x:0,y:0};
  const previousHealth=r.player.hp;
  advance(40);t.tick(.04);frames++;
  if(r.player.hp<previousHealth)hits++;
  if(r.enemies.some(e=>['alert','chase','windup','recover'].includes(e.mode)))alertFrames++;
  if(r.status==='playing'){
   assert.equal(t.solid(r.player.x,r.player.y,12),false,
    'physical escape must obey BOTH original walls and new alarm shutters');
   const remaining=Math.hypot(exit.x-r.player.x,exit.y-r.player.y);
   if(remaining+3<closest){closest=remaining;stall=0}else stall++;
  }
 }
 r.joy={x:0,y:0};r.steer={x:0,y:0};
 sample.physicalFrames+=frames;sample.alertSeconds+=alertFrames*.04;sample.hits+=hits;
 sample.observedGuards=Math.max(sample.observedGuards,r.enemies.length);
 sample.legs.push({label:'live alarm return',frames,seconds:+(frames*.04).toFixed(2),
  alertSeconds:+(alertFrames*.04).toFixed(2),hits});
 sample.returnReached=r.status==='playing'&&Math.hypot(exit.x-r.player.x,exit.y-r.player.y)<=14;
 sample.resultBeforeBank=r.status;
 sample.remainingBeforeBank=t.remaining();
 if(sample.returnReached){
  t.updateHUD(true);
  assert.equal(action.dataset.context,'exit');
  assert.equal(action.textContent,'脱出する');
  const items=r.loot.map(row=>({id:row.id,q:row.q}));
  const base=t.lootBaseTotal(r.loot);
  gameWindow.explorationAction(action);
  assert.equal(state.exploreLastResult?.status,'escaped');
  assert.deepEqual(received.map(row=>({id:row.id,q:row.q})),items);
  assert.equal(state.exploreLastResult.receipt.savedBase,base);
  const receivedCount=received.length;
  gameWindow.explorationAction(action);
  assert.equal(received.length,receivedCount,'one-way vault cannot pay its sealed items twice');
 }else if(r.status==='lost'){
  assert.equal(state.exploreLastResult?.status,'lost');
  assert.deepEqual(received.map(row=>({id:row.id,q:row.q})),
   [keep].map(row=>({id:row.id,q:row.q})),
   'legitimate fatal interception returns protected pouch only');
 }else{
  assert.fail('live alarm path stalled before the green exit: '+JSON.stringify({
   seed,variant,frames,stall,remaining:Math.hypot(exit.x-r.player.x,exit.y-r.player.y)}));
 }
 sample.finalStatus=state.exploreLastResult?.status;
 sample.received=received.length;
 sample.receivedBase=t.lootBaseTotal(received);
 sample.elapsed=+(sample.physicalFrames*.04).toFixed(2);
 return sample;
}

test('R6.90 complete ultra-vault trips: real key/gate/loot/hatch and both alarm corridors',async tctx=>{
 const observations=[];
 for(const [seed,variant] of [[.23,'strict'],[.73,'cover']]){
  const result=await r690VaultJourney(seed,variant);
  observations.push(result);
  assert.ok(result.sealedAt&&result.alarmAt,'both one-way physical transitions happened');
  assert.ok(result.lootSources.some(v=>v.id==='tiled-loot-8'));
  assert.ok(result.lootSources.some(v=>v.claimed===1&&v.id!=='tiled-loot-8'));
  assert.ok(result.physicalFrames>0&&result.observedGuards>0);
  assert.ok(result.alertSeconds>0,'actual alarm guards become attentive');
  assert.ok(['escaped','lost'].includes(result.finalStatus),
   'only actual cash-out or legitimate loss is possible, not a silent reset');
 }
 tctx.diagnostic('R6.90 complete scripted ultra-vault journeys with live guards: '+JSON.stringify(observations));
});


test('R6.91 collection ledger counts distinct recorded exploration discoveries only and never mutates save',async()=>{
 const {t,state}=await harness(()=>.23);
 state.disc={
  'ITM-00001':{qty:4,exploreQty:0,gachaQty:4},
  'ITM-00002':{qty:8,exploreQty:5},
  'ITM-00003':{qty:2,replicaQty:2},
  'ITM-00004':{qty:2,exploreQty:2},
  'ITM-UNKNOWN':{qty:1,exploreQty:1}
 };
 const before=JSON.stringify(state);
 const p=t.v5CollectionProgress();
 assert.equal(p.rows.find(r=>r.group==='現代・生活').found,1);
 assert.equal(p.rows.find(r=>r.group==='宝石・宝飾').found,1);
 assert.equal(p.rows.find(r=>r.group==='歴史・武具').found,0);
 assert.equal(p.rows.reduce((sum,row)=>sum+row.found,0),2);
 assert.ok(p.focus&&p.focus.found===0);
 assert.match(t.contents(),/商会の探索収集台帳/);
 assert.match(t.v5CollectionGoalHTML(),/売却後も記録は残ります/);
 assert.equal(JSON.stringify(state),before);
 assert.match(read('index.html'),/collectiongoal=R6\.91/);
});

test('R6.91 opened V5 chest labels an unrecorded item until carried, independently of gacha history',async()=>{
 const {t,state,layout}=await harness(()=>.23);
 t.startRun();const r=t.runRef();
 const cache=r.containers.find(c=>c.contents.length);
 const reward=cache.contents[0];
 const beforeLoot=JSON.stringify(r.containers);
 const it=itemMap.get(reward.id);
 state.disc={[reward.id]:{qty:1,gachaQty:1,exploreQty:0}};
 const focus=t.v5CollectionProgress().focus;
 assert.match(t.v5CollectionCandidateHTML(it,focus,[]),/持ち帰ると記録/);
 assert.equal(t.v5CollectionCandidateHTML(it,focus,[{id:it.id}]),'');
 assert.equal(JSON.stringify(r.containers),beforeLoot);
 r.player.x=cache.x;r.player.y=cache.y;
 t.openContainer();
 const snapshot=t.snapshotRun();
 assert.match(t.containerPanel(),/exp-collection-candidate/);
 assert.deepEqual(t.snapshotRun().containers,snapshot.containers);
 assert.deepEqual(t.snapshotRun().loot,snapshot.loot);
 assert.equal(state.disc[reward.id].exploreQty,0);
 state.disc[reward.id].exploreQty=1;
 assert.equal(t.v5CollectionCandidateHTML(it,focus,[]),'');
});


test('R6.92 campaign panel starts with MAP1 and rejects boss challenges during live raids or unavailable maps',async()=>{
 const {t,state,gameWindow}=await harness(()=>.23);
 state.campaign={cleared:0,last:null};
 assert.match(t.contents(),/探索区域・ボス討伐/);
 assert.match(t.contents(),/MAP 2 研究施設/);
 const action=stage=>gameWindow.explorationAction({dataset:{explore:'campaign-boss',stage:String(stage)}});
 action(1);assert.equal(state.campaign.last,null);
 const inv=JSON.stringify(state.inv);
 action(0);assert.equal(state.campaign.last.won,false);
 assert.equal(state.campaign.cleared,0);
 assert.equal(JSON.stringify(state.inv),inv);
 t.startRun();const cp=JSON.stringify(state.campaign);
 action(0);assert.equal(JSON.stringify(state.campaign),cp);
});


test('R6.93 MAP2 is independently authored and every actual cache connects to entry and exit',async()=>{
 const {layout,researchLayout:m}=await harness(()=>.23);
 assert.equal(m.isResearch,true);
 assert.notEqual(m.w,layout.w);
 assert.equal(m.authoredContainers.length,12);
 assert.equal(m.guardPosts.length,8);
 assert.equal(m.themeZones.length,8);
 assert.ok(m.basementKey&&m.basementEntrance);
 for(const o of [...m.authoredContainers,...m.guardPosts,m.fixedExit]){
  assert.equal(m.solid(o.x,o.y,12),false);
  assert.ok(r617Path(m,m.start,o).length>1);
 }
 for(const g of m.guardPosts)assert.ok(g.route.length>=2);
});
test('R6.93 unlocked research deployment, real geometry pickup, checkpoint and correct exit settlement',async()=>{
 let now=1_000_000;
 const {t,state,gameWindow,researchLayout:m,received}=await harness(()=>.23,{now:()=>now});
 const select=stage=>gameWindow.explorationAction({dataset:{explore:'campaign-select',stage:String(stage)}});
 select(1);assert.doesNotMatch(t.contents(),/西から入り、東側非常出口へ/);
 state.campaign={cleared:1,last:null}; // isolate previously tested boss progression
 select(1);assert.match(t.contents(),/西から入り、東側非常出口へ/);
 assert.match(t.facilityPreviewPanel(),/MAP2 研究施設/);
 t.startRun();const r=t.runRef();
 assert.equal(r.campaignStage,1);
 assert.equal(r.player.x,m.start.x);assert.equal(r.player.y,m.start.y);
 assert.ok(r.enemies.length+r.pendingGuardPosts.length>0);
 assert.equal(t.nearBasementKey(),false);assert.equal(t.nearBasementDoor(),false);
 const cp=t.snapshotRun();assert.equal(cp.campaignStage,1);assert.ok(t.validCheckpoint(cp));
 assert.equal(t.validCheckpoint({...cp,campaignStage:0}),false);
 const cache=r.containers[0];const advance=ms=>{now+=ms};
 // Real 40ms game physics, isolated from guards for deterministic geometry/transaction regression.
 r617Drive(t,m,r617Path(m,r.player,cache),advance);
 t.openContainer();
 t.takeContainerItem({dataset:{container:cache.id,i:'0',revision:String(r.lootOpenRevision)}});
 t.closeContainer();
 assert.equal(r.loot.length,1);
 const loot=r.loot.map(v=>({id:v.id,q:v.q}));
 state.exploreRun=t.snapshotRun();t.resetRun();t.restoreRunIfNeeded();
 const restored=t.runRef();assert.equal(restored.campaignStage,1);assert.deepEqual(restored.loot.map(v=>({id:v.id,q:v.q})),loot);
 assert.equal(t.exitPoint().x,m.fixedExit.x);assert.match(t.contents(),/研究施設 MAP2/);
 t.togglePause();
 r617Drive(t,m,r617Path(m,restored.player,m.fixedExit),advance);
 t.bank();
 assert.equal(state.exploreLastResult.status,'escaped');
 assert.deepEqual(received,loot);
 select(0);t.startRun();assert.notEqual(t.runRef().campaignStage,1);
});


test('R6.94 research deep wing is a separate layout with all caches connected',async()=>{
 const {researchLayout:m,researchDeepLayout:d}=await harness(()=>.23);
 assert.notEqual(m.w,d.w);assert.equal(d.isResearch,true);assert.equal(d.isBasement,true);
 assert.equal(d.authoredContainers.length,8);assert.equal(d.guardPosts.length,6);
 assert.equal(d.authoredContainers.filter(c=>c.tier==='ultra').length,2);
 for(const o of [m.basementKey,m.basementEntrance])assert.ok(r617Path(m,m.start,o).length>1);
 for(const o of [...d.authoredContainers,...d.guardPosts,d.fixedExit]){
  assert.equal(d.solid(o.x,o.y,12),false);assert.ok(r617Path(d,d.start,o).length>1);
 }
});
test('R6.94 research key gate adds time once and restores actual deep geometry and loot',async()=>{
 let now=1_000_000;
 const {t,state,gameWindow,researchLayout:m,researchDeepLayout:d,received}=await harness(()=>.23,{now:()=>now});
 state.campaign={cleared:1,last:null};
 gameWindow.explorationAction({dataset:{explore:'campaign-select',stage:'1'}});
 assert.match(t.facilityPreviewPanel(),/隔離研究区画の地図/);
 t.startRun();const r=t.runRef();const advance=ms=>{now+=ms};
 const cache=r.containers[0];r617Drive(t,m,r617Path(m,r.player,cache),advance);
 t.openContainer();t.takeContainerItem({dataset:{container:cache.id,i:'0',revision:String(r.lootOpenRevision)}});t.closeContainer();
 const original=r.loot.map(v=>({id:v.id,q:v.q}));
 r617Drive(t,m,r617Path(m,r.player,m.basementEntrance),advance);
 const pre=t.remaining();assert.equal(t.useBasementInteraction(),true);
 assert.equal(r.undergroundEntered,false);assert.equal(t.remaining(),pre);
 r617Drive(t,m,r617Path(m,r.player,m.basementKey),advance);assert.equal(t.useBasementInteraction(),true);assert.equal(r.basementKeyTaken,true);
 r617Drive(t,m,r617Path(m,r.player,m.basementEntrance),advance);
 const before=t.remaining();assert.equal(t.useBasementInteraction(),true);
 assert.equal(r.undergroundEntered,true);assert.ok(Math.abs(t.remaining()-(before+120))<1e-9,'exact 120 seconds within floating-point precision');
 assert.equal(r.player.x,d.start.x);assert.equal(r.player.y,d.start.y);
 assert.deepEqual(r.loot.map(v=>({id:v.id,q:v.q})),original);
 assert.equal(t.useBasementInteraction(),false);
 assert.equal(t.exitPoint().x,d.fixedExit.x);
 state.exploreRun=t.snapshotRun();assert.ok(t.validCheckpoint(state.exploreRun));
 t.resetRun();t.restoreRunIfNeeded();const restored=t.runRef();
 assert.equal(restored.campaignStage,1);assert.equal(restored.undergroundEntered,true);
 assert.match(t.contents(),/隔離研究区画 MAP2/);
 t.togglePause();
 r617Drive(t,d,r617Path(d,restored.player,d.fixedExit),advance);t.bank();
 assert.equal(state.exploreLastResult.status,'escaped');assert.deepEqual(received,original);
});


test('R6.95 actual inventory gear can defeat both bosses and unlock MAP3 without losing gear',async()=>{
 const {t,state,gameWindow}=await harness(()=>.23);
 state.campaign={cleared:0,last:null};
 const action=stage=>gameWindow.explorationAction({dataset:{explore:'campaign-boss',stage:String(stage)}});
 const select=stage=>gameWindow.explorationAction({dataset:{explore:'campaign-select',stage:String(stage)}});
 action(1);assert.equal(state.campaign.last,null);
 const slots=[['weapon','ITM-00457'],['head','ITM-00463'],['body','ITM-00489'],['legs','ITM-00517']];
 state.inv=slots.map(([slot,id],i)=>({uid:i+1,id,q:3,locked:false}));
 state.exploreEquip=Object.fromEntries(slots.map(([slot,id],i)=>[slot,i+1]));
 const before=JSON.stringify(state.inv);
 action(0);assert.equal(state.campaign.cleared,1);assert.equal(state.campaign.last.won,true);
 assert.match(t.contents(),/隔離区画の追跡型警備機/);
 assert.match(t.contents(),/攻撃加速/);
 select(1);assert.match(t.contents(),/MAP 2 研究施設/);
 action(1);assert.equal(state.campaign.cleared,2);assert.equal(state.campaign.last.won,true);
 assert.match(t.contents(),/MAP 3 最終探索施設の解放条件を達成/);
 assert.doesNotMatch(t.contents(),/data-explore="campaign-select" data-stage="2"/);
 assert.equal(JSON.stringify(state.inv),before);
 state.exploreEquip={};
 action(1);assert.equal(state.campaign.last.won,false);assert.equal(state.campaign.cleared,2);
});

test('V2 Phase1B production lobby begins a saved raid, resumes it, rejects stale actions and settles exactly once',async()=>{
 const {t,state,gameWindow,received}=await harness(()=>.23);
 const act=(type,data={})=>gameWindow.explorationAction({dataset:{explore:'choice-'+type,...data}});
 gameWindow.crypto.getRandomValues=a=>{a[0]=174542;return a};
 act('open');assert.match(t.contents(),/PHASE 1B/);
 act('start');assert.equal(state.choiceRun.run.status,'playing');
 const c=state.choiceRun;assert.equal(c.rev,0);
 act('search',{rev:'0'});assert.equal(state.choiceRun.rev,1);assert.equal(state.choiceRun.run.remaining,285);
 const snapshot=JSON.parse(JSON.stringify(state.choiceRun));
 act('search',{rev:'0'});assert.deepEqual(state.choiceRun,snapshot);
 t.startRun();assert.equal(t.runRef(),null,'old 2D must not start while choice raid is active');
 const next=await harness(()=>.23);next.state.choiceRun=JSON.parse(JSON.stringify(snapshot));
 assert.match(next.t.contents(),/放棄された豪邸/);
 assert.equal(next.state.choiceRun.run.remaining,285);
 for(let i=0;i<10&&next.state.choiceRun.run.status==='playing';i++){
  next.gameWindow.explorationAction({dataset:{explore:'choice-retreat',rev:String(next.state.choiceRun.rev)}});
 }
 assert.notEqual(next.state.choiceRun.run.status,'playing');assert.equal(next.state.choiceRun.settled,true);
 const recovered=next.state.choiceRun.run.recovered,known=recovered.filter(x=>!x.unappraised).map(x=>({id:x.id,q:x.q})),hidden=recovered.filter(x=>x.unappraised).map(x=>({id:x.id,q:x.q}));
 assert.deepEqual(next.received,known);
 if(hidden.length){assert.match(next.t.contents(),/まとめて鑑定する/);const rev=String(next.state.choiceRun.rev);next.gameWindow.explorationAction({dataset:{explore:'choice-appraise',rev}});assert.equal(next.state.choiceRun.appraised,true);next.gameWindow.explorationAction({dataset:{explore:'choice-appraise',rev}});}
 assert.deepEqual(next.received,[...known,...hidden]);
 const before=JSON.stringify(next.state.inv),count=next.received.length;
 next.gameWindow.explorationAction({dataset:{explore:'choice-retreat',rev:String(next.state.choiceRun.rev)}});
 assert.equal(JSON.stringify(next.state.inv),before);assert.equal(next.received.length,count);
 const again=await harness(()=>.23);again.state.choiceRun=JSON.parse(JSON.stringify(next.state.choiceRun));again.state.inv=JSON.parse(before);
 again.gameWindow.explorationAction({dataset:{explore:'choice-open'}});
 assert.match(again.t.contents(),/精算済み/);
 assert.equal(again.received.length,0);
});
test('V2 Phase1B death removes only equipped at-risk UIDs and preserves protected treasure',async()=>{
 const {t,state,gameWindow,received}=await harness(()=>.23);
 gameWindow.crypto.getRandomValues=a=>{a[0]=174542;return a};
 state.inv=[{uid:10,id:'ITM-00457',q:3,locked:false},{uid:11,id:'ITM-00463',q:1,locked:false},{uid:12,id:'ITM-00489',q:1,locked:true}];
 state.exploreEquip={weapon:10,head:11};
 const act=(type,data={})=>gameWindow.explorationAction({dataset:{explore:'choice-'+type,...data}});
 act('open');act('start');assert.deepEqual(state.choiceRun.riskUids,[10,11]);
 const s=state.choiceRun.run,core=gameWindow.TreasureChoiceCore;
 assert.ok(s.gear.fight>0);assert.ok(s.gear.defense>0);
 const lootItem=ITEMS.find(it=>it.rarity==='N');
 const row=(tid)=>({tid,id:lootItem.id,q:1,name:lootItem.name,rarity:'N',band:'Common',kg:t.weightTenths(lootItem.id)/10,value:lootItem.base});
 s.loot=[row(1),row(2)];s.nextTid=3;s.safe=[1];s.hp=1;s.enemy={kind:'重装型',penalty:18};
 for(let seed=1;seed<100000;seed+=137){s.seed=seed;if(core.step(s,'fight',[])?.status==='lost')break;}
 act('fight',{rev:String(state.choiceRun.rev)});
 assert.equal(state.choiceRun.run.status,'lost');
 assert.deepEqual(state.inv.filter(x=>x.uid<1000).map(x=>x.uid),[12]);
 assert.equal(state.exploreEquip.weapon,0);assert.equal(state.exploreEquip.head,0);
 assert.deepEqual(received,[{id:lootItem.id,q:1}]);
});

test('V2 Phase2B production equipped pack and shoes modify saved odds, contextual rest uses durable action',async()=>{
 const {t,state,gameWindow}=await harness(()=>.23);
 state.inv=[{uid:31,id:'ITM-00565',q:1,locked:false},{uid:32,id:'ITM-00527',q:1,locked:false}];
 state.exploreEquip={tool:31,legs:32};
 gameWindow.crypto.getRandomValues=a=>{a[0]=174542;return a};
 const act=(type,data={})=>gameWindow.explorationAction({dataset:{explore:'choice-'+type,...data}});
 act('open');assert.match(t.contents(),/探索 3/);act('start');
 const c=state.choiceRun;assert.deepEqual(c.riskUids.slice().sort((a,b)=>a-b),[31,32]);
 assert.equal(c.run.gear.capacity,16);assert.equal(c.run.gear.search,3);assert.ok(c.run.gear.stealth>0);
 assert.equal(c.run.gear.carriedKg,1.5);
 act('deeper',{rev:'0'});assert.equal(state.choiceRun.run.routeBalance,1);assert.equal(state.choiceRun.run.fatigue,8);assert.equal(state.choiceRun.run.alert,10);
 act('events');assert.match(t.contents(),/休息 100%/);
 act('rest',{rev:'1'});assert.equal(state.choiceRun.run.fatigue,0);assert.equal(state.choiceRun.run.remaining,260);
 act('rest',{rev:'1'});assert.equal(state.choiceRun.rev,2);
});

// Production adapter exercises the recovery route; durable replacement is mocked here.
test('V2.15.1 production recovery requires an abnormal raid and confirmation',async()=>{
 const {t,state,gameWindow,recoveryRequests}=await harness(()=>.23);
 state.inv=[{uid:31,id:'ITM-00565',q:1,locked:false}];state.exploreEquip={tool:31};
 gameWindow.crypto.getRandomValues=a=>{a[0]=174542;return a};
 const act=(type,data={})=>gameWindow.explorationAction({dataset:{explore:'choice-'+type,...data}});
 act('open');act('start');assert.equal(state.choiceRun.run.status,'playing');
 act('recover');assert.equal(recoveryRequests.length,0);
 state.inv=[{uid:32,id:'ITM-00527',q:1,locked:false}];state.cash='1234';state.disc={T:{qty:1}};
 assert.match(t.contents(),/探索記録だけを復旧する/);
 gameWindow.confirm=()=>false;act('recover');assert.equal(recoveryRequests.length,0);
 gameWindow.confirm=()=>true;act('recover');assert.equal(recoveryRequests.length,1);
 const r=recoveryRequests[0];assert.equal(r.reason,'choice-recovery');assert.equal(r.candidate.choiceRun,null);
 assert.deepEqual(r.candidate.inv,state.inv);assert.equal(r.candidate.cash,state.cash);assert.deepEqual(r.candidate.disc,state.disc);
 assert.equal(state.choiceRun.run.status,'playing','no state mutation before durable replacement');
});

test('V2.16 production loadout pagination includes older inventory, rejects locked and duplicated UIDs, and saves changes',async()=>{
 const {t,state,gameWindow}=await harness(()=>.23);
 state.inv=Array.from({length:145},(_,i)=>({uid:i+1,id:'ITM-00457',q:1,locked:i===1}));
 state.exploreEquip={weapon2:3};
 const act=(type,data={})=>gameWindow.explorationAction({dataset:{explore:'choice-'+type,...data}});
 act('open');assert.match(t.contents(),/出撃装備/);
 act('gear-slot:weapon');assert.match(t.contents(),/候補 145点/);assert.match(t.contents(),/choice-equip:weapon:1"/);
 act('equip:weapon:2');assert.equal(state.exploreEquip.weapon,undefined);
 act('equip:weapon:3');assert.equal(state.exploreEquip.weapon,undefined);
 for(let i=0;i<7;i++)act('gear-page-next');
 assert.match(t.contents(),/8\/8ページ/);assert.match(t.contents(),/choice-equip:weapon:145"/);
 act('equip:weapon:145');assert.equal(state.exploreEquip.weapon,145);
 act('start');assert.ok(state.choiceRun.riskUids.includes(145));assert.ok(state.choiceRun.riskUids.includes(3));
 act('equip:weapon:1');assert.equal(state.exploreEquip.weapon,145);
});
