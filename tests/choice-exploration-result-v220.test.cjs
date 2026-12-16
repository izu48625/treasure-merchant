'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../choice-exploration-core.js'),S=require('../choice-exploration-session.js');
const items=['N','C','R','SR','SSR','UR','EX'].map((rarity,i)=>({id:'T'+i,name:'検証財宝'+i,rarity,kg:1,base:100*10**i})),lookup=id=>items.find(x=>x.id===id);
const window={TreasureChoiceCore:C,confirm:()=>true};
new Function('window',fs.readFileSync(path.join(__dirname,'..','choice-exploration-ui.js'),'utf8'))(window);
const copy=x=>JSON.parse(JSON.stringify(x));
function fixture(){
 for(let i=1;i<2000;i++){
  let c=S.begin(null,'raid',Math.imul(i,2654435761)>>>0,{},[],true,true,true,true,true,6);
  c.catalogVersion=1;c.gearRiskValue=500;
  c=S.advance(c,0,'search',null,items).checkpoint;
  const x=c.run.loot.find(x=>x.unappraised);if(!x)continue;
  c=S.advance(c,c.rev,'protect',x.tid,items).checkpoint;
  for(let j=0;j<20&&S.active(c);j++){const n=S.advance(c,c.rev,'retreat',null,items);if(!n)break;c=n.checkpoint}
  if(S.pending(c)&&S.valid(c,lookup))return c;
 }
 throw Error('missing pending fixture');
}
function uiFor(c,callbacks={}){
 return window.TreasureChoiceUI.create(items,{get:()=>c,valid:()=>true,loadout:()=>'',history:()=>[],...callbacks});
}
test('V2.20B pending appraisal masks identity and uses a value range; no premature next raid or merchant shortcuts',()=>{
 const c=fixture(),before=JSON.stringify(c),ui=uiFor(c),html=ui.view();
 assert.match(html,/売却前の基準評価純増/);assert.match(html,/現金収入ではなく/);
 assert.match(html,/まとめて鑑定する（無料）/);assert.match(html,/未鑑定の財宝/);
 assert.match(html,/通常品 .*登録済み/);assert.doesNotMatch(html,/もう一度探索|data-tab="shop"|data-tab="inventory"/);
 const section=html.split('<h3>持ち帰った財宝</h3>')[1].split('<p class="choice-note">')[0];
 for(const x of c.run.recovered.filter(x=>x.unappraised)){
  if(!c.run.recovered.some(y=>!y.unappraised&&y.name===x.name))assert.ok(!section.includes(x.name));
 }
 assert.equal(JSON.stringify(c),before);
});
test('V2.20B appraisal reveals sealed values, updates summary, restores shortcuts, cannot repeat',()=>{
 let c=fixture(),calls=0,starts=0;
 const ui=uiFor(c,{get:()=>c,appraise:rev=>{calls++;const n=S.appraise(c,rev);if(n)c=n.checkpoint},begin:()=>starts++});
 ui.action('start');assert.equal(starts,0);ui.action('appraise',{rev:c.rev-1});assert.ok(S.pending(c));
 ui.action('appraise',{rev:c.rev});assert.ok(!S.pending(c));const before=JSON.stringify(c);
 const h=ui.view();assert.match(h,/鑑定完了/);assert.match(h,/鑑定済/);assert.match(h,/保存状態：/);assert.match(h,/data-tab="shop"/);assert.match(h,/data-tab="inventory"/);assert.match(h,/もう一度探索/);
 assert.match(h,/探索レポート・失った財宝の明細/);assert.match(h,/次回の装備・持込道具を変更/);
 ui.action('appraise',{rev:c.rev});assert.equal(calls,2);assert.equal(JSON.stringify(c),before);
 assert.equal(S.appraise(c,c.rev),null);
});
test('V2.20B lost raid displays negative net and distinguishes unknown legacy loss from zero',()=>{
 const c=copy(fixture());c.appraised=true;c.run.status='lost';c.riskUids=[1,2];c.gearRiskValue=C.estimateTotal(c.run.recovered,true)[0]+500;
 let h=uiFor(c).view();assert.match(h,/-500G/);assert.match(h,/装備損失<\/small><strong>2点/);
 delete c.gearRiskValue;h=uiFor(c).view();assert.match(h,/装備損失額<\/small><strong>未記録/);assert.match(h,/売却前の基準評価純増<\/span><strong>未記録/);
});
