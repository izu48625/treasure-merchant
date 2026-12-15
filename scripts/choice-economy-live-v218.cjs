'use strict';
// V2.18D: actual shop quotes and level gates, real raid engine and gear stat conversion.
// Model: liquidate all recovered loot at fixed scenario sale multiplier; no gacha or titles.
const {raid,catalogFrom}=require('./choice-economy-v218.cjs');
const RARITY=['N','C','R','SR','SSR','UR','EX'],QM=[700,1000,1600,2800];
const plans=[
 {name:'無装備・状況判断',policy:'adaptive',kits:[[]]},
 {name:'無装備・最深層',policy:'deep',kits:[[]]},
 {name:'探索型',policy:'equipped',kits:[[['legs','ITM-00527'],['tool','ITM-00011']],[['legs','ITM-00527'],['tool','ITM-00012']],[['legs','ITM-00527'],['tool','ITM-00566']]]},
 {name:'隠密・生存型',policy:'stealth',kits:[[['legs','ITM-00527'],['tool','ITM-00008']],[['legs','ITM-00527'],['tool','ITM-00012'],['head','ITM-00463']]]},
 {name:'戦闘型',policy:'combat',kits:[[['weapon','ITM-00305'],['legs','ITM-00527']],[['weapon','ITM-00340'],['head','ITM-00463'],['body','ITM-00490'],['legs','ITM-00527']],[['weapon','ITM-00340'],['head','ITM-00476'],['body','ITM-00489'],['legs','ITM-00527'],['tool','ITM-00012']]]}
];
function section(s,a,b){const i=s.indexOf(a),j=s.indexOf(b,i+1);if(i<0||j<=i)throw Error('missing source: '+a);return s.slice(i,j)}
function productionRules(html,exp,items,pilot,map){
 const byId=new Map(items.map(x=>[x.id,x])),item=id=>byId.get(id);
 const shop=section(html,'function equipmentShopStock(','function equipmentShop(){');
 const upgrade=section(html,'function merchantUpgradeQuote(','function merchantUpgradeBlocked(');
 const quotes=new Function('item','QM',shop+upgrade+';return {equipmentShopStock,equipmentShopQuote,merchantUpgradeQuote,merchantUpgradeReserve}')(item,QM);
 const statsCode=section(exp,'function gearStats(','function equippedUids(');
 const gearStats=new Function('state','gearItem','pilotDefinition','RARITY','MAP_ITEM_ID','clamp','weaponStyle','EQUIP_SLOTS','BASE_WEIGHT_KG','BACKPACK_BONUS_KG',statsCode+';return gearStats');
 return {...quotes,item,gear:(C,kit,inv)=>{
  const state={exploreEquip:Object.fromEntries(kit.map(([slot,id])=>[slot,inv.find(r=>r.id===id).uid]))};
  const fn=gearStats(state,(slot,equip)=>{const entry=inv.find(r=>r.uid===equip[slot]);return entry?{entry,it:item(entry.id)}:null},g=>g&&pilot.forItem(g.it.id),RARITY,map.item.id,(v,a,b)=>Math.min(b,Math.max(a,v)),()=>{throw Error('non-pilot weapon not modeled')},['weapon','weapon2','head','body','legs','accessory','tool'],12,6);
  const entries=kit.map(([slot,id])=>({slot,id,kg:item(id).kg,effect:pilot.forItem(id)?.effect,style:pilot.forItem(id)?.style}));
  return C.buildReplicaGear(fn(),entries,fn());
 }};
}
function benchmark(C,items,rules,{accounts=6,rounds=150,invest='all',saleBps=1000}={}){
 if(!Number.isSafeInteger(accounts)||accounts<1||accounts>100||!Number.isSafeInteger(rounds)||rounds<1||rounds>100000||!['all','needed'].includes(invest)||!Number.isSafeInteger(saleBps)||saleBps<1||saleBps>2469)throw Error('invalid parameters');
 const sale=v=>Math.floor(v*saleBps/1000),stock=rules.equipmentShopStock(),summary=[];
 for(const p of plans){
  const runs=[];
  for(let a=0;a<accounts;a++){
   const state={cash:'5000',merchantLevel:1,seq:1,inv:[],disc:{},exploreEquip:{}};
   let carry=[],gross=0,purchases=0,resales=0,spent=0,deaths=0,lostValue=0,low=0,minCash=5000,naked=0,firstKit=null,fullKit=null,levels={},progress={},kitCounts={};
   const set=v=>{if(v<0n)throw Error('negative cash');state.cash=String(v)};
   const add=v=>set(BigInt(state.cash)+BigInt(v));
   for(let i=1;i<=rounds;i++){
    const maxTier=Math.min(state.merchantLevel,p.kits.length);
    // Choose highest affordable unlocked whole kit, retaining already-owned pieces. Keep 500 G cash.
    let kit=[];
    for(let t=maxTier;t>=1;t--){
     const desired=p.kits[t-1],missing=desired.filter(([,id])=>!state.inv.some(r=>r.id===id));
     const qs=missing.map(([,id])=>rules.equipmentShopQuote(state,id,state.seq));
     if(qs.some(q=>!q))throw Error('invalid stock/tier');
     const fee=qs.reduce((v,q)=>v+q.fee,0n);
     if(fee>0n&&BigInt(state.cash)<fee+500n)continue;
     kit=desired;
     for(const [,id] of missing){
      const q=rules.equipmentShopQuote(state,id,state.seq);
      if(!q?.affordable)throw Error('invalid purchase');set(q.cashAfter);purchases+=Number(q.fee);
      state.inv.push({uid:state.seq++,id,q:1,replica:false});
     }
     break;
    }
    // Keep the kit and liquidate superseded equipment at the same scenario price.
    const ids=new Set(kit.map(([,id])=>id));
    for(const r of state.inv.filter(r=>!ids.has(r.id))){const v=sale(rules.item(r.id).base);add(v);resales+=v}
    state.inv=state.inv.filter(r=>ids.has(r.id));
    state.exploreEquip=Object.fromEntries(kit.map(([slot,id])=>[slot,state.inv.find(r=>r.id===id).uid]));
    if(kit.length&&!firstKit)firstKit=i;
    if(kit.length&&kit===p.kits.at(-1)&&!fullKit)fullKit=i;
    if(!kit.length)naked++;
    const key=kit.map(([,id])=>id).join(',')||'naked';kitCounts[key]=(kitCounts[key]||0)+1;
    const seed=Math.imul(a*1000003+i,2654435761)>>>0;
    const s=raid(C,items,seed,!kit.length&&p.kits[0].length?'shallow':p.policy,rules.gear(C,kit,state.inv),carry);
    const reward=s.recovered.reduce((n,x)=>n+sale(x.value),0);add(reward);gross+=reward;carry=C.carryFrom(s);
    if(s.status==='lost'){deaths++;lostValue+=state.inv.reduce((n,r)=>n+sale(rules.item(r.id).base),0);state.inv=[];state.exploreEquip={}}
    const cap=invest==='all'?5:p.kits.length;
    if(state.merchantLevel<cap){
     const q=rules.merchantUpgradeQuote(state,state.merchantLevel,rules.merchantUpgradeReserve(state));
     if(q?.affordable){set(q.cashAfter);spent+=Number(q.fee);state.merchantLevel=q.next;levels[q.next]=i}
    }
    const cash=Number(state.cash),equity=cash+state.inv.reduce((n,r)=>n+sale(rules.item(r.id).base),0);
    if(!Number.isSafeInteger(cash)||cash!==5000+gross+resales-purchases-spent)throw Error('cash conservation');
    minCash=Math.min(minCash,cash);if(cash<1000)low++;
    if([10,30,100,150,rounds].includes(i))progress[i]=equity;
   }
   runs.push({cash:Number(state.cash),gross,purchases,resales,spent,deaths,lostValue,low,minCash,naked,firstKit,fullKit,levels,progress,kitCounts,level:state.merchantLevel});
  }
  const median=xs=>{xs=xs.filter(x=>x!=null).sort((a,b)=>a-b);return xs.length?xs[Math.floor((xs.length-1)/2)]:null};
  const avg=k=>runs.reduce((n,r)=>n+r[k],0)/runs.length;
  summary.push({name:p.name,deathRate:avg('deaths')/rounds,medianFirstKit:median(runs.map(r=>r.firstKit)),medianFullKit:median(runs.map(r=>r.fullKit)),fullKitReached:runs.filter(r=>r.fullKit!==null).length,medianNet:median(runs.map(r=>r.progress[rounds])),meanSpent:avg('spent'),meanPurchases:avg('purchases'),lowCashRounds:runs.reduce((n,r)=>n+r.low,0),nakedRounds:runs.reduce((n,r)=>n+r.naked,0),levels:Object.fromEntries([2,3,4,5].map(l=>[l,{reached:runs.filter(r=>r.levels[l]!==undefined).length,medianRound:median(runs.map(r=>r.levels[l]))}])),runs});
 }
 return {version:'V2.18D',accounts,rounds,invest,saleBps,stock:stock.map(r=>({...r,price:Number(rules.equipmentShopQuote({cash:'999999999',merchantLevel:5,seq:1,inv:[],disc:{}},r.id,1).fee)})),strategies:summary};
}
// Analytical pre-pity valuation at base-quality prices; not a realized draw.
function gachaAudit(html,pilot,map){
 const a=html.indexOf('const ITEMS='),b=html.indexOf('];',a);
 const items=[...JSON.parse(html.slice(a+12,b+1)),...pilot.items,map.item,...map.variants].filter(x=>!x.v2Only);
 const w=JSON.parse(html.match(/const BASE_WEIGHTS=(\[[^\]]+\])/)[1]),total=w.reduce((n,x)=>n+x,0);
 const means=RARITY.map((r,i)=>{
  const pool=items.filter(x=>x.rarity===r);
  if(!pool.length)throw Error('empty rarity pool '+r);
  const quality=i>=4?1.24:1.066;
  return pool.reduce((n,x)=>n+x.base,0)/pool.length*quality;
 });
 const normalDrawExpectedBase=means.reduce((n,x,i)=>n+x*w[i]/total,0);
 return {testFree:/const TEST_FREE_GACHA\s*=\s*true/.test(html),normalDrawExpectedBase,luxuryTenExpectedBaseWithoutPity:9*normalDrawExpectedBase+.99*means[5]+.01*means[6]};
}
module.exports={benchmark,productionRules,plans,catalogFrom,gachaAudit};
if(require.main===module){
 const fs=require('node:fs'),path=require('node:path'),read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
 const C=require('../choice-exploration-core.js'),pilot=require('../equipment-pilot.js'),map=require('../exploration-map-item.js'),html=read('index.html'),exp=read('exploration.js'),items=catalogFrom(html,exp,pilot,map);
 console.log(JSON.stringify(benchmark(C,items,productionRules(html,exp,items,pilot,map),{rounds:Number(process.argv[2]||150),accounts:Number(process.argv[3]||6),invest:process.argv[4]||'all',saleBps:Number(process.argv[5]||1000)}),null,2));
}
