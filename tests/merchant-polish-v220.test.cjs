'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8'),html=read('index.html'),arcade=read('arcade.js');
const slice=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+1);assert.ok(i>=0&&j>i,a);return s.slice(i,j)};
const merchant=slice(html,'function sell(uuids){','function esc('),selection=slice(html,'function selectDuplicates(){','function delegate('),group=slice(arcade,'function arcadeGroups(){','function arcadeStake(');
function harness(){
 return new Function(`
 const state={cash:'5000',inv:[{uid:1,id:'A',q:1},{uid:2,id:'A',q:1},{uid:3,id:'B',q:1},{uid:4,id:'C',q:1,locked:true,museum:true},{uid:5,id:'A',q:1}],exploreEquip:{weapon:1},favorites:[],sells:0};
 const selected=new Set(),deleted=[],messages=[],window={TreasureChoiceSession:{merchantReserved:(s,u)=>u===3}},RARITY=['N','C','R','SR','SSR','UR','EX'],QM=[700,1000,1600,2800];
 const item=id=>({id,rarity:'N',base:100}),price=()=>200n,cash=()=>BigInt(state.cash),setCash=v=>state.cash=String(v),ownedValue=()=>BigInt(state.inv.length)*200n,markDelete=u=>deleted.push(u),markPut=()=>{},short=String,save=()=>{},render=()=>{},toast=m=>messages.push(m),day=()=>'',confirm=()=>{throw Error('must not prompt for reserved item')};
 let pullModal=null,detailModal=null;
 ${merchant}
 ${selection}
 ${group}
 return {state,selected,deleted,messages,sell,lock,duplicate,selectDuplicates,selectBoom,arcadeGroups};
 `)();
}
test('V2.20A prepared and reserved equipment is excluded from sale, batch selection and challenge stakes',()=>{
 const h=harness();
 h.selectBoom();assert.deepEqual([...h.selected],[2,5]);
 h.selectDuplicates();assert.equal(h.selected.size,1);assert.ok([2,5].includes([...h.selected][0]));
 assert.deepEqual(h.arcadeGroups().flatMap(g=>g.uids),[2,5]);
 h.sell([1,2,3,4]);assert.deepEqual(h.deleted,[2]);assert.equal(h.state.cash,'5200');assert.deepEqual(h.state.inv.map(r=>r.uid),[1,3,4,5]);
 h.lock(1);assert.equal(h.state.inv[0].locked,undefined);
 h.duplicate(3);
 h.state.exploreEquip.weapon=0;h.sell([1]);assert.deepEqual(h.deleted,[2,1]);
});
test('V2.20A legacy equipped locked items may be unlocked; museum protection still cannot be removed',()=>{
 const h=harness();h.state.inv[0].locked=true;h.lock(1);assert.equal(h.state.inv[0].locked,false);
 h.lock(4);assert.equal(h.state.inv.find(r=>r.uid===4).locked,true);
});
test('V2.20A inventory counts and facility navigation are consistent with action guards',()=>{
 const guard=/Object\.values\(state\.exploreEquip\|\|\{\}\)\.includes\(x\.uid\)/;
 for(const [start,end] of [['function groupTile(','function inventory('],['function inventory(','function detailHTML('],['function groupDetailHTML(','function renderOverlay('],['function sellConfirm(','const tabs=']])assert.match(slice(html,start,end),guard);
 assert.match(html,/data-tab="explore">装備を選んで探索へ/);assert.match(html,/data-tab="inventory">所持品を管理/);
 assert.match(arcade,/fresh\.ids\.some\(uid=>Object\.values\(state\.exploreEquip\|\|\{\}\)\.includes\(uid\)/);
});
