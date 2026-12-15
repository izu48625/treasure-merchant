'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const C=require('../choice-exploration-core.js'),S=require('../choice-exploration-session.js');
const items=['N','C','R','SR','SSR','UR','EX'].map((rarity,i)=>({id:'T'+i,name:'財宝'+i,rarity,base:100,kg:1}));
const lookup=id=>items.find(x=>x.id===id);
const window={TreasureChoiceCore:C};
new Function('window',fs.readFileSync(path.join(__dirname,'..','choice-exploration-ui.js'),'utf8'))(window);
test('V2.16 player result survives NPC/environment logs, JSON reload and stale action rejection',()=>{
 let matched=null;
 for(let seed=1;seed<=100&&!matched;seed++){
  let c=S.begin(null,'raid',seed,{},[],true,true,true,true,true,5);c.catalogVersion=1;
  for(let i=0;i<10&&S.active(c);i++){
   const s=c.run,a=s.enemy?'stealth':C.preview(s,'search').allowed?'search':'move';
   const n=S.advance(c,c.rev,a,null,items);if(!n)break;
   c=JSON.parse(JSON.stringify(n.checkpoint));assert.ok(S.valid(c,lookup));
   const f=C.actionFeedback(c.run);
   if(f.context.length&&c.run.status==='playing'&&!C.reviewCargo(c.run)){matched=c;break}
  }
 }
 assert.ok(matched,'expected an NPC/environment log on same turn');
 const f=C.actionFeedback(matched.run);assert.equal(f.player,matched.run.last.playerText);
 assert.notEqual(f.player,matched.run.log.at(-1).text);
 const ui=window.TreasureChoiceUI.create(items,{get:()=>matched,valid:()=>true});
 const html=ui.view();assert.ok(html.includes(f.player));assert.ok(html.includes('周囲：'));assert.match(html,/成功率は部分成功を含みます/);
 assert.equal(S.advance(matched,matched.rev-1,'retreat',null,items),null);
});
test('V2.16 legacy checkpoints use first same-turn log instead of the last context message',()=>{
 const s=C.start(1);s.turns=1;s.last={action:'search',outcome:3,p:82,cost:15};s.log=[{turn:1,text:'失敗：敵に遭遇'},{turn:1,text:'探索者3が財宝を回収'}];
 assert.deepEqual(C.actionFeedback(s),{player:'失敗：敵に遭遇',context:['探索者3が財宝を回収']});
});
