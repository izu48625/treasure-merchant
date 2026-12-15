'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const html=fs.readFileSync(path.join(__dirname,'..','index.html'),'utf8');
const pilot=require('../equipment-pilot.js');
const slice=(a,b)=>{const i=html.indexOf(a),j=html.indexOf(b,i+1);assert.ok(i>=0&&j>i,a);return html.slice(i,j)};
const a=html.indexOf('const ITEMS='),b=html.indexOf('];',a);
const catalog=[...JSON.parse(html.slice(a+12,b+1)),...pilot.items],byId=new Map(catalog.map(x=>[x.id,x]));
const code=slice('function equipmentShopStock(','function home(){'),receive=slice('function receive(','function gacha('),validate=slice('function validateMerchantSave(','function validateSaveFile(');
function harness(data={},approve=true){
 return new Function('data','approve','byId',`
 const item=id=>byId.get(id),state={cash:'5000',inv:[],disc:{},seq:1,merchantLevel:1,...data};
 let storageReady=true,storageReplacing=false,actionPersisting=false,cb=null,saves=0,renders=0,notices=[],puts=[];
 const window={confirm:()=>approve},merchantUpgradeBlocked=()=>!!state.blocked,now=()=>12345,markPut=x=>puts.push(x.uid),format=String,render=()=>renders++,toast=x=>notices.push(x);
 const title=(a,b)=>a+b,img=()=>'',esc=String,badge=String;
 const saveWithCommit=fn=>{saves++;actionPersisting=true;cb=fn};
 ${receive}
 ${code}
 return {state,equipmentShopStock,equipmentShopQuote,equipmentShopBuy,equipmentShop,status:()=>({saves,renders,notices,puts}),complete:ok=>{actionPersisting=false;if(ok)cb?.();else storageReady=false;cb=null}};
 `)(data,approve,byId);
}
test('V2.18C real stock is unique, common equipment only, and prices exceed standard-quality resale ceiling',()=>{
 const h=harness(),stock=h.equipmentShopStock();
 assert.equal(stock.length,16);assert.equal(new Set(stock.map(r=>r.id)).size,16);
 assert.deepEqual([1,2,3].map(l=>stock.filter(r=>r.level===l).length),[6,6,4]);
 for(const r of stock){
  const it=byId.get(r.id);assert.ok(it&&!it.v2Only&&['N','C','R'].includes(it.rarity));
  const q=h.equipmentShopQuote({...h.state,merchantLevel:3},r.id,1);
  assert.equal(q.fee,BigInt(it.base)*3n);
  assert.ok(Number(q.fee)>it.base*1.4*1.008*1.75);
 }
 assert.equal(h.equipmentShopQuote(h.state,'ITM-00905',1),null);
 assert.equal(h.equipmentShopQuote(h.state,'ITM-00457',1),null);
 assert.equal(h.equipmentShopQuote(h.state,'ITM-00340',1),null);
 assert.match(h.equipmentShop(),/Lv.2で解放/);
});
test('V2.18C payment and real inventory receipt share commit; stale clicks cannot purchase again',()=>{
 const h=harness();h.equipmentShopBuy('ITM-00304',1);
 assert.equal(h.state.cash,'4220');assert.equal(h.state.inv.length,1);
 const x=h.state.inv[0];assert.equal(x.q,1);assert.equal(x.replica,false);assert.equal(x.uid,1);
 assert.equal(h.state.disc[x.id].shopQty,1);assert.equal(h.state.disc[x.id].gachaQty,0);assert.equal(h.state.disc[x.id].exploreQty,0);
 assert.equal(h.status().saves,1);assert.equal(h.status().renders,0);
 h.equipmentShopBuy('ITM-00304',2);h.complete(true);h.equipmentShopBuy('ITM-00304',1);
 assert.equal(h.state.inv.length,1);assert.equal(h.status().renders,1);
 h.equipmentShopBuy('ITM-00304',2);h.complete(true);
 assert.equal(h.state.disc[x.id].shopQty,2);assert.equal(h.state.disc[x.id].qty,2);
 assert.deepEqual(h.status().puts,[1,2]);
 const check=new Function('byId',`const validSave=x=>x&&Array.isArray(x.inv)&&x.disc&&typeof x.cash==='string';const ITEM_BY_ID=byId,QNAME=[0,1,2,3];${validate};return validateMerchantSave`)(byId);
 assert.equal(check(h.state),h.state);
 const damaged=JSON.parse(JSON.stringify(h.state));damaged.disc[x.id].shopQty=1;
 assert.throws(()=>check(damaged),/内訳/);
});
test('V2.18C blocks insufficient cash, invalid requests, locked tier and interrupted settlements',()=>{
 for(const data of [{cash:'779'},{blocked:true},{seq:0},{seq:Number.MAX_SAFE_INTEGER},{inv:[{uid:1}]}]){
  const h=harness(data),before=JSON.stringify(h.state);h.equipmentShopBuy('ITM-00304',h.state.seq);
  assert.equal(JSON.stringify(h.state),before);assert.equal(h.status().saves,0);
 }
 const h=harness();h.equipmentShopBuy('ITM-00340',1);h.equipmentShopBuy('ITM-00905',1);assert.equal(h.status().saves,0);
 const no=harness({},false);no.equipmentShopBuy('ITM-00304',1);assert.equal(no.status().saves,0);
 h.equipmentShopBuy('ITM-00304',1);h.complete(false);h.equipmentShopBuy('ITM-00304',2);
 assert.equal(h.status().saves,1);assert.equal(h.status().renders,0);assert.deepEqual(h.status().notices,[]);
 assert.match(html,/shop:equipmentShop/);assert.match(html,/equipmentShopBuy\(t\.dataset\.shopBuy,Number\(t\.dataset\.shopSeq\)\)/);
});
