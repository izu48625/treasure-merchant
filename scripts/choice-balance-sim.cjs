'use strict';
// Reproducible policies: no access to hidden appraisal results or unseen room stock.
function simulate(C,items,count=1000,offset=0){
 const byId=new Map(items.map(x=>[x.id,x]));
 const tools=['ITM-00903','ITM-00011','ITM-00012'];
 const gear=C.buildGear({},tools.map((id,i)=>({slot:i?'extraTool':'tool',id,kg:byId.get(id).kg})));
 const gearCost=tools.reduce((n,id)=>n+byId.get(id).base,0);
 const policies=arguments[4]||['random','shallow','deep','greedy','stealth','combat','adaptive','equipped'];
 const summaries=[];
 for(const policy of policies){
  let wins=0,dead=0,unfinished=0,earn=0,loss=0,turns=0,elapsed=0,rare=0,mythic=0,peak=0,depthSum=0,protectedSum=0,hidden=0,netRows=[],actionCounts={},invalid=0;
  for(let i=1;i<=count;i++){
   const seed=Math.imul(i+offset,2654435761)>>>0;let botSeed=(seed^0x2d98c123)>>>0;
   const rand=()=>{botSeed^=botSeed<<13;botSeed^=botSeed>>>17;botSeed^=botSeed<<5;return (botSeed>>>0)/4294967296};
   let s=C.start(seed,policy==='equipped'?gear:{},[],true,true,true,true,true),maxD=0,visited=new Map();
   for(let guard=0;guard<90&&s.status==='playing';guard++){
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
    const exit=special[0]&&p(special[0]).p>=ret.p-5?special[0]:'retreat';
    let action;
    if(s.remaining===0)action='retreat';
    else if(policy==='random'){
     const choices=['search','stealth','fight','retreat','move','deeper','back','observe','rest',...special,...events.map(x=>x.action),...methods.map(x=>x.action),...npcs.map(x=>x.action)].filter(ok);
     action=choices[Math.floor(rand()*choices.length)];
    }else if(s.enemy){
     action=s.remaining<=ret.cost+10||s.hp<24?exit:policy==='combat'&&p('fight').p>=45?'fight':p('stealth').p>=40?'stealth':exit;
    }else{
     const target=policy==='shallow'?0:policy==='deep'?3:policy==='greedy'?3:policy==='stealth'?1:policy==='combat'?2:2;
     const adaptive=policy==='adaptive'||policy==='equipped';
     const safeMargin=policy==='greedy'?0:policy==='deep'?10:20;
     const exitCost=p(exit).cost;
     const enough=policy==='shallow'?s.loot.length>=3:policy==='stealth'?s.loot.length>=4:adaptive?v>=40000||s.loot.length>=5:policy==='combat'?s.loot.length>=5:s.loot.length>=8;
     if(s.remaining<=exitCost+safeMargin||s.hp<35||w>s.gear.capacity+2||enough||adaptive&&s.alert>=75&&s.loot.length>0)action=exit;
     else if(policy==='equipped'&&ok('tool:map-route'))action='tool:map-route';
     else if(policy==='equipped'&&s.remaining<100&&ok('tool:compass-route'))action='tool:compass-route';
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
      else if(policy==='equipped'&&ok('tool:light-search')&&loc.stock>0&&d>=1)action='tool:light-search';
      else if(loc.stock>0&&d<target&&(policy==='greedy'||adaptive&&d<1)&&ok('deeper'))action='deeper';
      else if(loc.stock>0&&ok('search')){
       action=policy==='stealth'&&ok('search:quiet')?'search:quiet':adaptive&&loc.stock>=2&&p('search:thorough')?.p>=85&&s.remaining>exitCost+50?'search:thorough':'search';
      }else if(d<target&&ok('deeper'))action='deeper';
      else if(s.world.layers[d].some((r,j)=>j!==s.world.positions[d]&&(visited.get(d+':'+j)??1)>0)&&ok('move'))action='move';
      else action=exit;
     }
    }
    if(policy==='equipped'&&action==='deeper'&&C.mapReady(s)){const routes=C.mapRoutes(s).filter(r=>r.allowed&&r.depth===d+1).sort((a,b)=>(b.stock||0)-(a.stock||0)||a.danger-b.danger);if(routes.length)action=routes[0].action;}
    if(!ok(action))action='retreat';
    actionCounts[action.split(':')[0]]=(actionCounts[action.split(':')[0]]||0)+1;
    const next=C.step(s,action,items);
    if(!next){invalid++;break}
    s=next;maxD=Math.max(maxD,C.depth(s));
   }
   if(s.status==='escaped')wins++;else if(s.status==='lost')dead++;else unfinished++;
   const rows=s.recovered||[],gross=rows.reduce((n,x)=>n+x.value,0),lost=s.status==='lost'&&policy==='equipped'?gearCost:0;
   earn+=gross;loss+=lost;peak=Math.max(peak,gross);netRows.push(gross-lost);
   turns+=s.turns;elapsed+=300-s.remaining;depthSum+=maxD;protectedSum+=s.safe.length;hidden+=rows.filter(x=>x.unappraised).length;
   if(rows.some(x=>C.legacyBand[x.rarity]>=4))rare++;if(rows.some(x=>C.legacyBand[x.rarity]===5))mythic++;
  }
  netRows.sort((a,b)=>a-b);
  const mean=x=>Math.round(x/count*100)/100;
  summaries.push({policy,n:count,wins,dead,unfinished,invalid,gross:mean(earn),gearLoss:mean(loss),net:mean(earn-loss),median:netRows[Math.floor(count*.5)],p90:netRows[Math.floor(count*.9)],peak,turns:mean(turns),elapsed:mean(elapsed),maxDepth:mean(depthSum),legendaryRuns:rare,mythicRuns:mythic,hidden:mean(hidden),protected:mean(protectedSum),actions:actionCounts});
 }
 return {catalog:items.length,gearCost,offset,results:summaries};
}
if(typeof module!=='undefined')module.exports=simulate;
if(require.main===module){
 const fs=require('node:fs'),path=require('node:path'),root=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
 const C=require('../choice-exploration-core.js'),pilot=require('../equipment-pilot.js'),map=require('../exploration-map-item.js');
 const html=read('index.html'),a=html.indexOf('const ITEMS='),b=html.indexOf('];',a),exp=read('exploration.js');
 const weights=new Function('return ('+exp.match(/const ITEM_WEIGHT_TENTHS=(\\{[\\s\\S]*?\\});/)[1]+')')();
 const items=[...JSON.parse(html.slice(a+12,b+1)),...pilot.items,map.item,...map.variants].map(({id,name,rarity,group,base})=>({id,name,rarity,group,base,kg:(weights[id]??Math.round((pilot.forItem(id)?.weight??1)*10))/10}));
 const n=Number(process.argv[2]||1000);if(!Number.isSafeInteger(n)||n<1||n>100000)throw Error('invalid run count');
 console.log(JSON.stringify(simulate(C,items,n,Number(process.argv[3]||0)),null,2));
}
