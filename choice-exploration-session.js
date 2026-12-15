/* Ver.2 Phase1B: checkpoint contract and settlement plan. No DOM/storage. */
(function(root){
'use strict';
const Core=root.TreasureChoiceCore||(typeof require==='function'?require('./choice-exploration-core.js'):null);
const integer=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const unique=a=>new Set(a).size===a.length;
// Allow a transient development snapshot of the original map; production remains Uncommon.
function rarityMatches(x,it){return x.rarity===it.rarity||x.id==='ITM-00901'&&x.rarity==='SR'&&it.rarity==='C'}
function active(c){return c!=null&&c.run?.status==='playing'}
function pending(c){return !!(c?.settled&&c.run?.appraisal===1&&c.run.recovered?.some(x=>x.unappraised)&&c.appraised!==true)}
// Invalid JSON must fail closed, not crash rendering or import.
function valid(c,lookup){try{return validate(c,lookup)}catch(_){return false}}
function reserved(c,uid){return active(c)&&Array.isArray(c.riskUids)&&c.riskUids.includes(uid)}
function merchantReserved(state,uid){const old=state?.exploreRun;return reserved(state?.choiceRun,uid)||!!(old&&(old.status==='playing'||old.status==='claimed')&&Array.isArray(old.riskUids)&&old.riskUids.includes(uid))}
// Strict validation is opt-in only for new raids; never retroactively invalidate old weights.
function catalogMatches(row,it){return !!it&&row.rarity===it.rarity&&Number.isFinite(it.kg)&&Number.isFinite(it.base)&&Math.abs(row.kg-Math.max(.1,it.kg))<1e-9&&row.value===Math.max(0,Math.round(it.base*Core.QUALITY_FACTORS[row.q]))}
function recoveryNeeded(c,lookup,inventory){return c!=null&&(!valid(c,lookup)||active(c)&&(!Array.isArray(inventory)||!c.riskUids.every(uid=>inventory.some(row=>row?.uid===uid))))}
// Never award loot or delete assets during repair. A healthy raid or pending appraisal cannot be abandoned by this path.
function recoveryPlan(state,lookup){if(!state||!recoveryNeeded(state.choiceRun,lookup,state.inv))return null;return {...state,choiceRun:null}}
function validate(c,lookup){
 if(!c||c.v!==1||typeof c.id!=='string'||!c.id||c.id.length>96||!integer(c.rev,0,Number.MAX_SAFE_INTEGER-1)||typeof c.settled!=='boolean')return false;
 if(!Array.isArray(c.riskUids)||c.riskUids.length>9||!unique(c.riskUids)||!c.riskUids.every(x=>integer(x,1,Number.MAX_SAFE_INTEGER)))return false;
 if(c.catalogVersion!==undefined&&c.catalogVersion!==1)return false;
 const s=c.run;
 if(!s||s.v!==1||!['playing','escaped','lost'].includes(s.status)||c.settled!==(s.status!=='playing'))return false;
 if(!integer(s.seed,1,4294967295)||!integer(s.initialSeed,1,4294967295)||!integer(s.hp,0,100)||!integer(s.remaining,0,300)||!integer(s.alert,0,100)||!integer(s.fatigue,0,100)||!integer(s.turns,0,63)||!integer(s.emergencyAttempts,0,3)||!integer(s.nextTid,1,100))return false;
 if((s.status==='lost')!==(s.hp===0)||s.status==='playing'&&s.emergencyAttempts>=3)return false;
 if(s.enemy!==null&&!['巡回型:0','追跡型:10','重装型:18'].includes(s.enemy?.kind+':'+s.enemy?.penalty))return false;
 if(s.balance!==undefined&&(s.balance!==1||!s.world))return false;
 if(s.routeBalance!==undefined&&(s.routeBalance!==1||s.balance!==1||!s.world))return false;
 if(s.gearBalance!==undefined&&(s.gearBalance!==1||s.routeBalance!==1))return false;
 if(s.cargoBalance!==undefined&&(s.cargoBalance!==1||s.gearBalance!==1))return false;
 if(s.cargoDecision!==undefined&&(s.cargoDecision!==1||s.cargoBalance!==1))return false;
 if(c.gearRiskValue!==undefined&&!integer(c.gearRiskValue,0,Number.MAX_SAFE_INTEGER))return false;
 if(s.appraisal!==undefined&&(s.appraisal!==1||!s.world))return false;
 if(c.appraised!==undefined&&(c.appraised!==true||!c.settled||s.appraisal!==1||!Array.isArray(s.recovered)||!s.recovered.some(x=>x?.unappraised===true)))return false;
 if(s.specialEvents!==undefined&&(s.specialEvents!==1||!s.world||!s.events))return false;
 if(s.roomSearch!==undefined&&(s.roomSearch!==1||!s.world))return false;
 if(s.environment!==undefined){const e=s.environment;if(!e||!s.world||e.v!==1||e.kind!==Core.environmentStart(s.initialSeed).kind)return false;}
 // Historical Phase1B runs finish under their original shallow rules; never reroll existing loot.
 if(s.world!==undefined){
  const w=s.world,expected=Core.generateWorld(s.initialSeed);
  if(!w||!integer(w.depth,0,3)||!Array.isArray(w.positions)||w.positions.length!==4||!Array.isArray(w.layers)||w.layers.length!==4)return false;
  for(let d=0;d<4;d++){
   const layer=w.layers[d],original=expected.layers[d];
   if(!Array.isArray(layer)||layer.length!==original.length||!integer(w.positions[d],0,layer.length-1))return false;
   for(let i=0;i<layer.length;i++){
    const a=layer[i],b=original[i];
    if(!a||a.name!==b.name||a.initialStock!==b.initialStock||a.danger!==b.danger||!integer(a.stock,0,b.initialStock)||!integer(a.searches,0,s.turns)||!integer(a.guardLoot,0,1))return false;
    if(a.npcTaken!==undefined&&(!s.npcs||!integer(a.npcTaken,0,b.initialStock))||a.npcCleared!==undefined&&(!s.npcs||a.npcCleared!==true||a.guardLoot!==0))return false;
    if(b.initialStock-a.stock>a.searches*2+(a.npcTaken||0)|| (a.npcTaken||0)>b.initialStock-a.stock)return false;
   }
  }
 }
 const g=s.gear;if(!g||!['search','stealth','fight','retreat'].every(k=>integer(g[k],-30,30))||!integer(g.capacity,6,30)||!integer(g.defense,0,20)||!Number.isFinite(g.carriedKg)||g.carriedKg<0||g.carriedKg>100)return false;
 if(g.fieldTool!==undefined&&(!Object.hasOwn(Core.FIELD_TOOLS,g.fieldTool)||!s.tactics||typeof s.tactics.toolUsed!=='boolean'||s.tactics.toolUsed&&s.turns===0))return false;
 if(g.fieldTool===undefined&&s.tactics?.toolUsed!==undefined)return false;
 if(g.extraTools!==undefined){
  if(!Array.isArray(g.extraTools)||g.extraTools.length<1||g.extraTools.length>2||!unique(g.extraTools)||!g.extraTools.every(id=>Object.hasOwn(Core.FIELD_TOOLS,id))||!s.tactics||!Array.isArray(s.tactics.extraUsed)||!unique(s.tactics.extraUsed)||!s.tactics.extraUsed.every(id=>g.extraTools.includes(id))||s.tactics.extraUsed.length+(s.tactics.toolUsed?1:0)>s.turns)return false;
  const ids=Core.toolIds(g);if(!unique(ids.map(id=>Core.FIELD_TOOLS[id].action)))return false;
 }else if(s.tactics?.extraUsed!==undefined)return false;
 if(g.fieldTool!==undefined||g.extraTools!==undefined){if(![0,12].includes(s.tactics.routeBonus)||s.tactics.routeBonus&&!Core.toolUsed(s,'ITM-00012'))return false;}
 else if(s.tactics?.routeBonus!==undefined)return false;
 // Older raids retain original gear and lack tactical actions.
 if(s.tactics!==undefined){
  if(!s.tactics||![0,10,15,20].includes(s.tactics.observed)||!s.enemy&&s.tactics.observed!==0||!integer(g.scan,0,30)||!integer(g.armorBonus,0,15)||!integer(g.noise,0,12))return false;
 }
 if(s.events!==undefined){
  const e=s.events;
  if(!s.world||!e||e.v!==1||e.cacheDepth!==Core.eventStart(s.initialSeed).cacheDepth||!Array.isArray(e.flags)||!unique(e.flags)||!e.flags.every(f=>Core.EVENT_FLAGS.includes(f))||!Array.isArray(e.done)||!unique(e.done)||!e.done.every(id=>Core.EVENTS.some(x=>x.id===id)||s.specialEvents===1&&Core.specialLocations(s.initialSeed).some(x=>x.id===id))||e.done.length>s.turns)return false;
  if(e.inherited!==undefined&&(!Array.isArray(e.inherited)||!unique(e.inherited)||!e.inherited.every(f=>Core.CARRY_FLAGS.includes(f))||s.turns===0&&(e.flags.length!==e.inherited.length||!e.flags.every(f=>e.inherited.includes(f)))||e.done.includes('heirloom')&&!e.inherited.includes('dossier')))return false;
  if(e.inherited===undefined&&e.done.includes('heirloom'))return false;
  if(e.jackpot!==undefined){const expected=Core.jackpotLocation(s.initialSeed);if(expected===null?e.jackpot!==null:!e.jackpot||e.jackpot.depth!==expected.depth||e.jackpot.room!==expected.room)return false;}
  if(e.done.includes('jackpot')&&!e.jackpot)return false;
 }
 if(s.npcs!==undefined){
  const sim=s.npcs;if(!sim||!s.world||!s.events||![1,2].includes(sim.v)||!integer(sim.seed,1,4294967295)||!integer(sim.tick,0,Math.floor((300-s.remaining)/20))||!Array.isArray(sim.actors))return false;
  const original=Core.npcStart(s.initialSeed,Core.generateWorld(s.initialSeed),sim.v===2).actors;
  if(sim.actors.length!==original.length)return false;
  for(let i=0;i<sim.actors.length;i++){
   const n=sim.actors[i],o=original[i];
   if(!n||n.id!==o.id||n.role!==o.role||n.offer!==o.offer||!integer(n.depth,0,3)||!integer(n.room,0,s.world.layers[n.depth].length-1)||!integer(n.hp,0,100)||!['active','escaped','dead'].includes(n.status)||(n.status==='dead')!==(n.hp===0)||typeof n.interacted!=='boolean'||!Array.isArray(n.loot)||n.loot.length>20)return false;
   if(!n.loot.every(x=>{const it=x&&lookup(x.id);return !!it&&(c.catalogVersion!==1||catalogMatches(x,it))&&integer(x.q,0,3)&&x.name===it.name&&rarityMatches(x,it)&&x.band===Core.CFG.bands[Core.legacyBand[x.rarity]]&&Number.isFinite(x.kg)&&x.kg>=.1&&x.kg<=100&&integer(x.value,0,Number.MAX_SAFE_INTEGER)&&x.tid===undefined}))return false;
  }
  if(sim.ally!==null&&!sim.actors.some(n=>n.id===sim.ally&&n.status==='active'&&n.interacted))return false;
 }
 function row(x){const it=x&&lookup(x.id);return !!it&&(c.catalogVersion!==1||catalogMatches(x,it))&&(x.unappraised===undefined||x.unappraised===true&&s.appraisal===1&&Core.appraisalRoll(s.initialSeed,x.tid)===x.q&&x.value===Math.max(0,Math.round(Number(it.base||0)*Core.QUALITY_FACTORS[x.q])))&&integer(x.tid,1,s.nextTid-1)&&integer(x.q,0,3)&&typeof x.name==='string'&&x.name===it.name&&rarityMatches(x,it)&&x.band===Core.CFG.bands[Core.legacyBand[x.rarity]]&&Number.isFinite(x.kg)&&x.kg>=.1&&x.kg<=100&&integer(x.value,0,Number.MAX_SAFE_INTEGER)}
 if(!Array.isArray(s.loot)||s.loot.length>80||!s.loot.every(row)||!unique(s.loot.map(x=>x.tid)))return false;
 if(s.cargoReview!==undefined&&(s.cargoDecision!==1||s.status!=='playing'||!Array.isArray(s.cargoReview)||!s.cargoReview.length||!unique(s.cargoReview)||!s.cargoReview.every(t=>s.loot.some(x=>x.tid===t))||Core.weight(s)<=s.gear.capacity))return false;
 if(s.report!==undefined){
  const r=s.report,keys=['search','stealth','fight','move','retreat','other'];
  if(s.cargoDecision!==1||!r||r.v!==1||!integer(r.maxDepth,Core.depth(s),3)||!integer(r.damage,0,6300)||!r.actions||Object.keys(r.actions).length!==keys.length||!keys.every(k=>integer(r.actions[k],0,s.turns))||keys.reduce((n,k)=>n+r.actions[k],0)!==s.turns||!integer(r.failedRetreats,0,r.actions.retreat)||!integer(r.traded,0,s.turns)||!Array.isArray(r.discarded)||r.discarded.length>99||!r.discarded.every(row)||!unique(r.discarded.map(x=>x.tid))||r.discarded.some(x=>s.loot.some(y=>x.tid===y.tid)||s.abandoned?.some(y=>x.tid===y.tid)))return false;
 }
 if(!Array.isArray(s.safe)||s.safe.length>2||!unique(s.safe)||!s.safe.every(t=>s.loot.some(x=>x.tid===t))||s.loot.filter(x=>s.safe.includes(x.tid)).reduce((n,x)=>n+x.kg,0)>2+1e-9)return false;
 if(s.last?.playerText!==undefined&&(typeof s.last.playerText!=='string'||s.last.playerText.length>300))return false;
  if(!Array.isArray(s.log)||s.log.length>40||!s.log.every(x=>integer(x.turn,0,s.turns)&&typeof x.text==='string'&&x.text.length<=300))return false;
 if(s.status==='playing')return s.recovered===undefined&&s.forfeited===undefined&&s.abandoned===undefined;
 if(!Array.isArray(s.recovered)||!Array.isArray(s.forfeited))return false;
 const want=s.loot.filter(x=>s.status==='escaped'||s.safe.includes(x.tid));
 const rest=s.loot.filter(x=>!want.some(y=>y.tid===x.tid));
 const same=(a,b)=>a.length===b.length&&a.every((x,i)=>row(x)&&x.tid===b[i].tid&&x.id===b[i].id&&x.q===b[i].q&&x.kg===b[i].kg&&x.value===b[i].value&&x.unappraised===b[i].unappraised);
 return same(s.recovered,want)&&same(s.forfeited,rest)&&(s.abandoned===undefined||Array.isArray(s.abandoned)&&s.abandoned.length<=80&&s.abandoned.every(row)&&unique(s.abandoned.map(x=>x.tid))&&s.abandoned.every(x=>!s.loot.some(y=>y.tid===x.tid)));
}
function begin(previous,id,seed,gear,riskUids,dynamicEnvironment=false,roomSearch=false,specialEvents=false,advancedNPC=false,appraisal=false,balance=false){
 if(previous!=null&&(!previous.settled||pending(previous)))return null;
 return {v:1,id,rev:0,riskUids:riskUids.slice(),settled:false,run:Core.start(seed,gear,Core.carryFrom(previous?.run),dynamicEnvironment,roomSearch,specialEvents,advancedNPC,appraisal,balance)};
}
function advance(c,rev,action,tid,catalog){
 if(!active(c)||c.settled||c.rev!==rev||c.rev>=Number.MAX_SAFE_INTEGER-1)return null;
 const next=action==='acceptCargo'?Core.acceptCargo(c.run):['protect','discard'].includes(action)?Core[action](c.run,tid):Core.step(c.run,action,catalog);
 if(!next)return null;
 const terminal=next.status!=='playing';
 const checkpoint={...c,rev:c.rev+1,run:next,settled:terminal};
 return {checkpoint,settlement:terminal?{reward:next.recovered.filter(x=>!x.unappraised).map(x=>({id:x.id,q:x.q})),lostUids:next.status==='lost'?c.riskUids.slice():[]}:null};
}
function appraise(c,rev){
 if(!pending(c)||c.rev!==rev||c.rev>=Number.MAX_SAFE_INTEGER-1)return null;
 return {checkpoint:{...c,rev:c.rev+1,appraised:true},reward:c.run.recovered.filter(x=>x.unappraised).map(x=>({id:x.id,q:x.q}))};
}
// Recent history is metadata only: never used to grant assets. Pending appraisal stores estimates.
function reportSummary(c){
 if(!c?.settled||!c.run||!Array.isArray(c.run.recovered))return null;
 const s=c.run,waiting=pending(c),r=s.report,risk=c.gearRiskValue??null,loss=s.status==='lost'?risk:0;
 const value=Core.estimateTotal(s.recovered,!waiting);
 return {id:c.id,status:s.status,waiting,turns:s.turns,seconds:300-s.remaining,depth:r?.maxDepth??null,damage:r?.damage??null,role:Core.buildRole(s.gear),recovered:s.recovered.length,forfeited:s.forfeited.length,abandoned:s.abandoned?.length||0,discarded:r?.discarded.length??null,gearLost:s.status==='lost'?c.riskUids.length:0,gearLoss:loss,value,net:loss===null?null:value.map(v=>v-loss)};
}
function historyValid(rows){
 try{return Array.isArray(rows)&&rows.length<=30&&unique(rows.map(x=>x.id))&&rows.every(x=>x&&typeof x.id==='string'&&x.id.length>0&&x.id.length<=96&&['escaped','lost'].includes(x.status)&&typeof x.waiting==='boolean'&&integer(x.turns,0,63)&&integer(x.seconds,0,300)&&(x.depth===null||integer(x.depth,0,3))&&(x.damage===null||integer(x.damage,0,6300))&&typeof x.role==='string'&&x.role.length<=80&&['recovered','forfeited','abandoned'].every(k=>integer(x[k],0,80))&&(x.discarded===null||integer(x.discarded,0,99))&&integer(x.gearLost,0,9)&&(x.gearLoss===null||integer(x.gearLoss,0,Number.MAX_SAFE_INTEGER))&&Array.isArray(x.value)&&x.value.length===2&&x.value.every(v=>integer(v,0,Number.MAX_SAFE_INTEGER))&&x.value[0]<=x.value[1]&&(x.gearLoss===null?x.net===null:Array.isArray(x.net)&&x.net.length===2&&x.net.every((v,i)=>v===x.value[i]-x.gearLoss)));}catch(_){return false}
}
function recordHistory(rows,c){
 const entry=reportSummary(c);if(!entry)return rows;
 const base=historyValid(rows)?rows:[],i=base.findIndex(x=>x.id===entry.id);
 if(i>=0){if(!base[i].waiting&&entry.waiting)return base;const next=base.slice();next[i]=entry;return next}
 return [entry,...base].slice(0,30);
}
const api=Object.freeze({reportSummary,historyValid,recordHistory,active,pending,valid,reserved,merchantReserved,recoveryNeeded,recoveryPlan,begin,advance,appraise});
root.TreasureChoiceSession=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
