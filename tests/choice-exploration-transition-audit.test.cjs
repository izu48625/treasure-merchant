'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../choice-exploration-core.js'),S=require('../choice-exploration-session.js');
// Synthetic catalogue deliberately spans all rarity bands and both light/heavy loot.
// This is a state-machine stress test, NOT measured production economics or human play.
const catalog=['N','C','R','SR','SSR','UR','EX'].flatMap((rarity,i)=>[.2,1.5,9,24].map((kg,j)=>({id:'audit-'+i+'-'+j,name:'検証財宝'+i+'-'+j,rarity,base:(i+1)*1000*(j+1),kg,group:['骨董・道具','現代・生活','宝石・宝飾','歴史・武具'][j]})));
const lookup=id=>catalog.find(x=>x.id===id);
const profiles=[
 {name:'mixed',gear:{}},
 {name:'deep',gear:{search:20,capacity:24,stealth:12,carriedKg:3}},
 {name:'combat',gear:{fight:30,defense:20,armorBonus:10,noise:8,carriedKg:5}},
 {name:'social',gear:{fight:15,stealth:20,defense:5,retreat:10,carriedKg:2}},
 {name:'tools',gear:{search:16,stealth:12,capacity:18,fieldTool:'ITM-00905',extraTools:['ITM-00011','ITM-00012'],carriedKg:5}}
];
function random(seed){let v=seed>>>0||1;return ()=>{v^=v<<13;v^=v>>>17;v^=v<<5;return (v>>>0)/4294967296}}
function inventoryCount(s){return s.loot.length+(s.npcs?.actors||[]).reduce((n,a)=>n+a.loot.length,0)}
function finite(s){return s.world.layers.flat().reduce((a,r)=>[a[0]+r.stock,a[1]+r.guardLoot],[0,0])}
function options(s){
 const keys=['search','search:quick','search:quiet','search:thorough','stealth','fight','retreat','move','deeper','back','observe','rest','escape-exit','escape-secret','gear:breach','gear:quiet'];
 keys.push(...C.toolOptions(s).map(p=>p.action),...C.mapRoutes(s).map(p=>p.action),...C.eventOptions(s).flatMap(e=>e.choices.map(p=>p.action)),...C.npcOptions(s).flatMap(n=>n.choices.map(p=>p.action)));
 return [...new Set(keys)].map(a=>C.preview(s,a)).filter(p=>p?.allowed);
}
function select(s,profile,r){
 const actions=options(s);
 assert.ok(actions.length,'at least emergency retreat remains');
 if(s.remaining===0)return {action:'retreat'};
 // No repeated pouch toggles; free inventory actions can only make finite progress.
 const pouch=s.loot.filter(x=>!s.safe.includes(x.tid)&&x.kg+s.loot.filter(y=>s.safe.includes(y.tid)).reduce((n,y)=>n+y.kg,0)<=2+1e-9);
 if(s.safe.length<2&&pouch.length&&r()<.16)return {action:'protect',tid:pouch[Math.floor(r()*pouch.length)].tid};
 const drop=s.loot.filter(x=>!s.safe.includes(x.tid));
 if(drop.length&&(!C.canAcquire(s)||r()<.035)&&r()<.7){drop.sort((a,b)=>a.value/a.kg-b.value/b.kg);return {action:'discard',tid:drop[0].tid}}
 const weighted=actions.map(p=>{
  let w=1;
  if(p.action==='retreat'||p.action.startsWith('escape-'))w=s.remaining<65?7:s.remaining<110?2:.12;
  if(p.action.startsWith('search'))w=3;
  if(p.action==='deeper'&&profile==='deep')w=12;
  if(p.action==='fight'||p.action==='gear:breach')w=profile==='combat'?12:3;
  if(p.action.startsWith('npc:'))w=profile==='social'?12:4;
  if(p.action.startsWith('event:'))w=4;
  if(p.action.startsWith('tool:')||p.action.startsWith('map:'))w=profile==='tools'?7:2;
  return [p,w];
 });
 let roll=r()*weighted.reduce((n,x)=>n+x[1],0);
 for(const [p,w] of weighted){roll-=w;if(roll<0)return p}
 return weighted.at(-1)[0];
}
function runSuite(t,profile,version,count,offset){
 let previous=null,transitions=0,settlements=0,appraisals=0;
 const coverage=new Map();
 for(let i=1;i<=count;i++){
  const seed=offset+i*7919,r=random(seed^0x91abf357),trace=[];
  try{
   let c=S.begin(previous,'audit-'+seed,seed,profile.gear,[11,12],true,true,true,true,true,version);
   assert.ok(c);c.catalogVersion=1;assert.ok(S.valid(c,lookup),'initial checkpoint');
   for(let step=0;S.active(c)&&step<120;step++){
    const before=c.run,p=select(before,profile.name,r),action=p.action,tid=p.tid??null;
    trace.push(action+(tid===null?'':':'+tid));coverage.set(action,(coverage.get(action)||0)+1);
    const serial=JSON.stringify(c);
    const next=S.advance(c,c.rev,action,tid,catalog);
    assert.ok(next,'legal action rejected');
    assert.equal(JSON.stringify(c),serial,'source checkpoint mutated');
    assert.equal(next.checkpoint.rev,c.rev+1);
    assert.equal(S.advance(next.checkpoint,c.rev,action,tid,catalog),null,'stale revision accepted');
    if(step%7===0)assert.deepEqual(S.advance(JSON.parse(serial),c.rev,action,tid,catalog),next,'non-deterministic replay');
    const after=next.checkpoint.run;
    assert.ok(after.remaining<=before.remaining,'time increased');
    if(!['protect','discard'].includes(action))assert.ok(after.remaining<before.remaining||after.remaining===0,'action consumed no time');
    assert.ok(after.nextTid>=before.nextTid,'TID reused');
    assert.ok(new Set(after.loot.map(x=>x.tid)).size===after.loot.length,'duplicate player TID');
    const oldFinite=finite(before),newFinite=finite(after);
    assert.ok(newFinite.every((n,j)=>n<=oldFinite[j]),'finite stock increased');
    const eventMax=p.event?Math.max(0,...[p.choice.win,p.choice.partial,p.choice.fail].map(x=>x?.reward||0)):0;
    assert.ok(inventoryCount(after)-inventoryCount(before)<=oldFinite[0]-newFinite[0]+oldFinite[1]-newFinite[1]+eventMax,'unexplained treasure generation');
    c=JSON.parse(JSON.stringify(next.checkpoint));
    assert.ok(S.valid(c,lookup),'invalid checkpoint after '+action);
    transitions++;
    if(next.settlement){
     settlements++;
     assert.equal(c.settled,true);
     assert.deepEqual(next.settlement.reward,after.recovered.filter(x=>!x.unappraised).map(x=>({id:x.id,q:x.q})));
     assert.deepEqual(next.settlement.lostUids,after.status==='lost'?[11,12]:[]);
     assert.equal(S.advance(c,c.rev,'retreat',null,catalog),null,'double settlement');
    }
   }
   assert.equal(c.settled,true,'raid did not terminate within 120 operations');
   if(S.pending(c)){
    const a=S.appraise(c,c.rev);assert.ok(a);assert.deepEqual(a.reward,c.run.recovered.filter(x=>x.unappraised).map(x=>({id:x.id,q:x.q})));
    c=JSON.parse(JSON.stringify(a.checkpoint));assert.ok(S.valid(c,lookup));assert.equal(S.appraise(c,c.rev),null,'double appraisal');appraisals++;
   }
   previous=c;
  }catch(e){throw Error('profile='+profile.name+' version='+version+' seed='+seed+' trace='+trace.join(' > ')+'\n'+e.message,{cause:e})}
 }
 assert.equal(settlements,count);
 t.diagnostic(JSON.stringify({profile:profile.name,version,raids:count,transitions,settlements,appraisals,actionTypes:coverage.size,coverage:Object.fromEntries(coverage)}));
}
for(const [i,p] of profiles.entries())test('A04 deterministic transition audit '+p.name,t=>runSuite(t,p,4,200,1000000*(i+1)));
test('A04 prior V2.15.3 runs retain legal transitions',t=>runSuite(t,profiles[4],3,100,9000000));
