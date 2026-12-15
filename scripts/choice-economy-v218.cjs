'use strict';
// V2.18 baseline: hypothetical fixed-price shop and optional investment, not production features.
// All recovered loot is liquidated at base x quality. No gacha, market swings or upkeep.
function raid(C,items,seed,policy,gear={},carry=[]){
   let botSeed=(seed^0x2d98c123)>>>0;
   const rand=()=>{botSeed^=botSeed<<13;botSeed^=botSeed>>>17;botSeed^=botSeed<<5;return (botSeed>>>0)/4294967296};
   let s=C.start(seed,gear,carry,true,true,true,true,true,6),maxD=0,visited=new Map();
   for(let guard=0;guard<90&&s.status==='playing';guard++){
    if(C.reviewCargo(s)){const drop=s.loot.filter(x=>!s.safe.includes(x.tid)).sort((a,b)=>C.estimate(a)[0]/Math.max(.1,a.kg)-C.estimate(b)[0]/Math.max(.1,b.kg))[0];if(drop&&policy!=='greedy'&&C.weight(s)>s.gear.capacity){s=C.discard(s,drop.tid);continue} s=C.acceptCargo(s);}
    const d=C.depth(s),loc=C.site(s);visited.set(d+':'+s.world.positions[d],loc.stock);const ret=C.preview(s,'retreat'),v=s.loot.reduce((sum,x)=>sum+C.estimate(x)[0],0),w=C.weight(s);
    // Protect known or conservatively estimated valuable lightweight pieces.
    if(policy!=='random'&&s.safe.length<2){
     const x=s.loot.filter(x=>!s.safe.includes(x.tid)&&x.kg+s.loot.filter(y=>s.safe.includes(y.tid)).reduce((n,y)=>n+y.kg,0)<=2+1e-9).sort((a,b)=>C.estimate(b)[0]-C.estimate(a)[0])[0];
     if(x){const n=C.protect(s,x.tid);if(n)s=n}
    }
    const p=a=>C.preview(s,a),ok=a=>p(a)?.allowed,first=arr=>arr.find(ok);
    const events=C.eventOptions(s).flatMap(e=>e.choices).filter(x=>x.allowed);
    const npcs=C.npcOptions(s).flatMap(n=>n.choices).filter(x=>x.allowed);
    const methods=C.searchOptions(s).filter(x=>x.allowed);
    const special=['escape-secret','escape-exit'].filter(ok).sort((a,b)=>p(b).p-p(a).p||p(a).cost-p(b).cost);
    const plan=C.returnPlan(s),exit=plan.action;
    let action;
    if(s.remaining===0)action='retreat';
    else if(policy==='random'){
     const choices=['search','stealth','fight','retreat','move','deeper','back','observe','rest',...special,...events.map(x=>x.action),...methods.map(x=>x.action),...npcs.map(x=>x.action)].filter(ok);
     action=choices[Math.floor(rand()*choices.length)];
    }else if(s.enemy){
     action=s.remaining<=ret.cost+10||s.hp<24?exit:policy==='combat'&&p('fight').p>=45?'fight':p('stealth').p>=40?'stealth':exit;
    }else{
     const target=policy==='shallow'?0:policy==='deep'?3:policy==='greedy'?3:policy==='stealth'?1:policy==='combat'?2:2;
     const adaptive=policy==='adaptive'||(policy==='equipped'||policy==='combat');
     const safeMargin=policy==='greedy'?0:policy==='deep'?10:20;
     const exitCost=p(exit).cost;
     const enough=policy==='shallow'?s.loot.length>=3:policy==='stealth'?s.loot.length>=4:adaptive?v>=40000||s.loot.length>=5:policy==='combat'?s.loot.length>=5:s.loot.length>=8;
     if((policy!=='greedy'&&plan.level==='return')||s.remaining<=exitCost+safeMargin||s.hp<35||w>s.gear.capacity+2||enough||adaptive&&s.alert>=75&&s.loot.length>0)action=exit;
     else if((policy==='equipped'||policy==='combat')&&ok('tool:map-route'))action='tool:map-route';
     else if((policy==='equipped'||policy==='combat')&&s.remaining<100&&ok('tool:compass-route'))action='tool:compass-route';
     else if(policy==='deep'&&d<target&&ok('deeper'))action='deeper';
     else {
      const priorities=events.filter(x=>{const effect=x.choice.win||{};return (effect.reward||0)>0||effect.heal&&s.hp<70||effect.flags?.includes('secret')&&!s.events.flags.includes('secret')||adaptive&&effect.flags?.includes('dossier')&&!s.events.flags.includes('dossier')}).sort((a,b)=>{
       const score=x=>((x.choice.win?.reward||0)*x.p+(x.choice.win?.heal||0)*(s.hp<70?3:0)+(x.choice.win?.flags?.includes('secret')?40:0)+(x.choice.win?.flags?.includes('dossier')?25:0))/x.cost;
       return score(b)-score(a);
      });
      const recovery=npcs.find(x=>x.kind==='recover');
      if(recovery)action=recovery.action;
      else if(policy==='combat'&&npcs.some(x=>x.kind==='attack'&&x.p>=55&&x.npc.loot.length>0))action=npcs.find(x=>x.kind==='attack'&&x.p>=55&&x.npc.loot.length>0).action;
      else if(priorities.length&&priorities[0].p>=65&&s.remaining>=exitCost+priorities[0].cost+safeMargin)action=priorities[0].action;
      else if(s.alert>=45&&ok('stealth')&&p('stealth').p>=55&&policy!=='greedy')action='stealth';
      else if((policy==='equipped'||policy==='combat')&&ok('tool:light-search')&&loc.stock>0&&d>=1)action='tool:light-search';
      else if(loc.stock>0&&d<target&&(policy==='greedy'||adaptive&&d<1)&&ok('deeper'))action='deeper';
      else if(loc.stock>0&&ok('search')){
       action=policy==='stealth'&&ok('search:quiet')?'search:quiet':adaptive&&loc.stock>=2&&p('search:thorough')?.p>=85&&s.remaining>exitCost+50?'search:thorough':'search';
      }else if(d<target&&ok('deeper'))action='deeper';
      else if(s.world.layers[d].some((r,j)=>j!==s.world.positions[d]&&(visited.get(d+':'+j)??1)>0)&&ok('move'))action='move';
      else action=exit;
     }
    }
    if((policy==='equipped'||policy==='combat')&&action==='deeper'&&C.mapReady(s)){const routes=C.mapRoutes(s).filter(r=>r.allowed&&r.depth===d+1).sort((a,b)=>(b.stock||0)-(a.stock||0)||a.danger-b.danger);if(routes.length)action=routes[0].action;}
    if(!ok(action))action='retreat';
    
    const next=C.step(s,action,items);
    if(!next)throw Error('invalid action '+action)
    s=next;maxD=Math.max(maxD,C.depth(s));
   }

 if(s.status==='playing')throw Error('unfinished raid');
 return s;
}
const INVESTMENTS=[50000,250000,1000000,5000000];
function benchmark(C,items,pilot,accounts=6,rounds=500,invest=false){
 if(!Number.isSafeInteger(accounts)||accounts<1||accounts>100||!Number.isSafeInteger(rounds)||rounds<1||rounds>100000)throw Error('invalid simulation size');
 const byId=new Map(items.map(x=>[x.id,x]));
 const definitions={
  naked:[],
  budget:[['tool','ITM-00011'],['extraTool','ITM-00012'],['legs','ITM-00527']],
  map:[['tool','ITM-00903'],['extraTool','ITM-00011'],['extraTool','ITM-00012'],['legs','ITM-00527']],
  combat:[['weapon','ITM-00340'],['head','ITM-00463'],['body','ITM-00489'],['legs','ITM-00527'],['tool','ITM-00012']],
  premiumCombat:[['weapon','ITM-00457'],['head','ITM-00463'],['body','ITM-00489'],['legs','ITM-00527'],['tool','ITM-00012']]
 };
 function setup(name){
  const entries=definitions[name].map(([slot,id])=>{const p=pilot.forItem(id);return {slot,id,kg:byId.get(id).kg,effect:p?.effect,style:p?.style}});
  const ps=entries.map(e=>pilot.forItem(e.id)).filter(Boolean),weapon=ps.find(p=>p.slot==='weapon'),armor=ps.filter(p=>['head','body','legs'].includes(p.slot));
  const gear=C.buildGear({weapons:weapon?[{attack:weapon.attack}]:[],defense:armor.reduce((n,p)=>n+p.defense,0),speed:118+ps.reduce((n,p)=>n+p.speed,0),weightLimit:12+(ps.find(p=>p.slot==='tool')?.carry||0)},entries);
  return {name,gear,cost:entries.reduce((n,e)=>n+byId.get(e.id).base,0),ids:entries.map(e=>e.id)};
 }
 const kits=Object.fromEntries(Object.keys(definitions).map(n=>[n,setup(n)]));
 const strategies=[['無装備・状況判断','adaptive','naked'],['無装備・最深層','deep','naked'],['低価格探索装備','equipped','budget'],['段階的に地図装備','equipped','map'],['段階的に戦闘装備','combat','premiumCombat']];
 const all=[];
 for(const [name,policy,target] of strategies){
  const runs=[];
  for(let a=0;a<accounts;a++){
   let cash=5000,held='naked',carry=[],deaths=0,loss=0,purchases=0,shallowFallback=0,firstUpgrade=null,netAt={},gross=0,maxLossStreak=0,streak=0,lowestCash=cash,biggest=0,emptyCash=0,kitRuns={},early=0,level=1,spent=0,milestones={},affordable={};
   for(let i=1;i<=rounds;i++){
    if(held==='naked'&&target!=='naked'){
     const candidate=target==='map'?(cash>=kits.map.cost*1.25?'map':'budget'):target==='premiumCombat'?(cash>=kits.premiumCombat.cost*1.25?'premiumCombat':'combat'):target;
     if(cash>=kits[candidate].cost*1.25){held=candidate;cash-=kits[held].cost;purchases+=kits[held].cost}
    }else if((held==='budget'&&target==='map'||held==='combat'&&target==='premiumCombat')&&cash+kits[held].cost>=kits[target].cost*1.25){
     cash+=kits[held].cost;cash-=kits[target].cost;purchases+=kits[target].cost;held=target;
    }
    if(held===target&&target!=='naked'&&firstUpgrade===null)firstUpgrade=i;
    const seed=Math.imul(a*1000003+i,2654435761)>>>0,actual=held==='naked'&&target!=='naked'?'shallow':policy;
    if(actual==='shallow')shallowFallback++;
    kitRuns[held]=(kitRuns[held]||0)+1;
    const s=raid(C,items,seed,actual,kits[held].gear,carry);
    const reward=s.recovered.reduce((n,x)=>n+x.value,0);cash+=reward;gross+=reward;biggest=Math.max(biggest,reward);
    carry=C.carryFrom(s);
    if(s.status==='lost'){deaths++;streak++;loss+=kits[held].cost;held='naked'}else streak=0;
    maxLossStreak=Math.max(maxLossStreak,streak);
    for(let j=0;j<INVESTMENTS.length;j++)if(affordable[j+2]===undefined&&cash>=INVESTMENTS[j]+Math.max(5000,kits[held].cost))affordable[j+2]=i;
    if(invest&&level<=INVESTMENTS.length){const fee=INVESTMENTS[level-1];if(cash>=fee+Math.max(5000,kits[held].cost)){cash-=fee;spent+=fee;level++;milestones[level]=i;}}
    if(cash<0||!Number.isSafeInteger(cash))throw Error('invalid cash');
    lowestCash=Math.min(lowestCash,cash);if(cash<1000)emptyCash++;
    if([10,30,100,500,rounds].includes(i))netAt[i]=cash+kits[held].cost;
   }
   runs.push({cash,net:cash+kits[held].cost,deaths,loss,purchases,shallowFallback,firstUpgrade,netAt,gross,maxLossStreak,lowestCash,biggest,emptyCash,kitRuns,level,spent,milestones,affordable});
  }
  const q=(arr,p)=>{const v=arr.slice().sort((a,b)=>a-b);return v[Math.floor((v.length-1)*p)]};
  const avg=key=>Math.round(runs.reduce((n,r)=>n+r[key],0)/accounts*100)/100;
  const progress=Object.fromEntries([...new Set([10,30,100,500,rounds])].filter(n=>n<=rounds).map(n=>[n,{median:q(runs.map(r=>r.netAt[n]),.5),min:Math.min(...runs.map(r=>r.netAt[n])),max:Math.max(...runs.map(r=>r.netAt[n]))}]));
  const upgrades=runs.map(r=>r.firstUpgrade).filter(n=>n!==null);
  all.push({name,policy,target,accounts,rounds,progress,meanNet:avg('net'),meanGross:avg('gross'),meanLoss:avg('loss'),meanPurchases:avg('purchases'),meanInvestment:avg('spent'),levels:Object.fromEntries([2,3,4,5].map(l=>{const xs=runs.map(r=>r[invest?'milestones':'affordable'][l]).filter(x=>x!==undefined);return [l,{reached:xs.length,medianRound:xs.length?q(xs,.5):null}]})),deathRate:avg('deaths')/rounds,meanFallback:avg('shallowFallback'),meanLowCashRounds:avg('emptyCash'),medianUpgrade:upgrades.length?q(upgrades,.5):null,upgraded:upgrades.length,maxLossStreak:Math.max(...runs.map(r=>r.maxLossStreak)),runs});
 }
 return {version:'V2.18A',catalog:items.length,initialCash:5000,accounts,rounds,invest,investments:INVESTMENTS,kits,strategies:all};
}
function catalogFrom(html,exp,pilot,map){
 const a=html.indexOf('const ITEMS='),b=html.indexOf('];',a),w=exp.indexOf('const ITEM_WEIGHT_TENTHS='),z=exp.indexOf('};',w);
 if(a<0||b<0||w<0||z<0)throw Error('catalog not found');
 const weights=new Function('return ('+exp.slice(w+'const ITEM_WEIGHT_TENTHS='.length,z+1)+')')();
 const items=[...JSON.parse(html.slice(a+12,b+1)),...pilot.items,map.item,...map.variants].map(({id,name,rarity,group,base})=>({id,name,rarity,group,base,kg:(weights[id]??Math.round((pilot.forItem(id)?.weight??1)*10))/10}));
 if(new Set(items.map(x=>x.id)).size!==items.length||items.some(x=>!Number.isFinite(x.base)||x.base<=0||!Number.isFinite(x.kg)||x.kg<=0))throw Error('invalid catalog');return items;
}
module.exports={raid,benchmark,catalogFrom};

if(require.main===module){
 const fs=require('node:fs'),path=require('node:path'),root=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
 const C=require('../choice-exploration-core.js'),pilot=require('../equipment-pilot.js'),map=require('../exploration-map-item.js');
 const items=catalogFrom(read('index.html'),read('exploration.js'),pilot,map);
 const n=Number(process.argv[2]||500);if(!Number.isSafeInteger(n)||n<1||n>100000)throw Error('invalid run count');
 console.log(JSON.stringify(benchmark(C,items,pilot,Number(process.argv[3]||6),n,process.argv.includes('--invest')),null,2));
}
