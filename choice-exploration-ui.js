/* V2 Phase 1A preview UI. Deliberately isolated from merchant inventory/settlement. */
(function(root){
'use strict';
const Core=root.TreasureChoiceCore;
if(!Core)throw Error('Choice exploration core missing');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const labels={search:'探索',stealth:'隠密',fight:'戦闘',retreat:'撤退'};
const desc={search:'財宝発見／敵・罠の危険',stealth:'警戒低下・敵回避／時間消費',fight:'敵の排除・戦利品／負傷',retreat:'持ち帰り／失敗時は負傷・再挑戦'};
const intelNames={clue:'金庫情報',key:'金庫の鍵',exit:'非常出口',secret:'隠し通路',trapKnown:'罠の知識',panelOff:'警報解除',dossier:'家宝の目録'};
const intelText=flags=>flags.map(f=>esc(intelNames[f]||f)).join('・')||'なし';
function create(items,session=null){
 const catalog=items.filter(it=>it&&typeof it.id==='string'&&Core.legacyBand[it.rarity]!==undefined);
 let trialRun=null,details=false,bag=false;
 const current=()=>session?session.get()?.run||null:trialRun;
 const revision=()=>session?.get()?.rev;
 function start(){const seed=root.crypto?.getRandomValues?root.crypto.getRandomValues(new Uint32Array(1))[0]:Date.now();if(session)session.begin(seed);else trialRun=Core.start(seed,{},Core.carryFrom(trialRun));details=false;bag=false}
 function button(action,label,disabled=false,extra=''){return '<button type="button" data-explore="choice-'+action+'" '+extra+(session&&revision()!==undefined?' data-rev="'+revision()+'"':'')+(disabled?' disabled':'')+'>'+label+'</button>'}
 function action(type,data={}){
  const run=current();
  if(type==='start'){if(!run||run.status!=='playing')start();return}
  if(!run)return;
  if(type==='details'){details=!details;return}
  if(type==='bag'){bag=!bag;return}
  if(type==='protect'||type==='discard'){
   const tid=Number(data.tid);
   if(type==='discard'&&(!root.confirm||!root.confirm('この財宝を放棄しますか？')))return;
   if(session)session.advance(Number(data.rev),type,tid);else trialRun=Core[type](run,tid)||run;return;
  }
  if(labels[type]||['move','deeper','back','observe','rest','escape-exit','escape-secret'].includes(type)||type.startsWith('event:')||type.startsWith('npc:')){if(session)session.advance(Number(data.rev),type);else trialRun=Core.step(run,type,catalog)||run;}
 }
 function metric(label,num,max,kind=''){return '<div class="choice-meter '+kind+'"><span>'+label+'</span><strong>'+num+'</strong><meter min="0" max="'+max+'" value="'+num+'"></meter></div>'}
 function view(){
  const run=current();
  if(session&&session.get()&&!session.valid())return '<section class="choice-screen"><h1>探索記録の確認が必要</h1><p>不正な探索状態を検出したため、資産を変更せず停止しました。設定からセーブを書き出してください。</p></section>';
  if(!run)return '<section class="choice-screen"><div class="choice-heading"><small>VER.2 / '+(session?'PHASE 1B':'PHASE 1A')+'</small><h1>財宝探索'+(session?'':'・試遊')+'</h1><p>放棄された豪邸。行動を選び、財宝を持ち帰る。時間は行動時のみ進む。</p></div><p class="choice-note">'+(session?'生還で財宝を所持品へ登録。死亡で持込装備と未保護財宝を失います。行動ごとに保存します。装備は旧探索ロビーで変更できます。':'独立試遊です。本番の資産・図鑑・装備は増減しません。ページ再読み込みで試遊はリセットされます。')+'</p>'+(session?'<p>'+esc(session.loadout())+'</p>':'')+button('start',session?'出撃する':'試遊を開始')+button('close','旧探索へ戻る')+'</section>';
  const s=run,ended=s.status!=='playing',emergency=Core.phase(s)==='emergency';
  const header='<div class="choice-heading"><small>VER.2 / 初級・'+Core.DEPTH[Core.depth(s)].name+'</small><h1>放棄された豪邸</h1><p>'+(ended?(s.status==='escaped'?'生還成功':'探索失敗'):emergency?'時間切れ：緊急撤退のみ可能':s.enemy?'遭遇：'+esc(s.enemy.kind):'探索中・判断中は時間停止')+'</p></div>';
  const stats='<div class="choice-metrics">'+metric('体力',s.hp,100,'hp')+metric('残り時間',s.remaining,300)+metric('警戒度',s.alert,100,'alert')+metric('疲労度',s.fatigue,100,'fatigue')+'</div><div class="choice-totals"><span>財宝評価額 <strong>'+Core.value(s).toLocaleString()+'</strong></span><span>重量 <strong>'+Core.weight(s).toFixed(1)+' / '+s.gear.capacity+'kg</strong></span></div>';
  const rows=s.loot.map(x=>'<div class="choice-loot"><div><strong>'+esc(x.name)+'</strong><small>'+esc(x.band)+' ・ '+x.kg.toFixed(1)+'kg ・ '+x.value.toLocaleString()+'</small></div>'+(ended?'':button('protect',s.safe.includes(x.tid)?'解除':'保護',false,'data-tid="'+x.tid+'"')+button('discard','放棄',false,'data-tid="'+x.tid+'"'))+'</div>').join('');
  const logs='<div class="choice-log" role="log" aria-live="polite">'+s.log.slice(-5).reverse().map(x=>'<p>'+esc(x.text)+'</p>').join('')+'</div>';
  const bagPanel=button('bag',(bag?'バッグを閉じる':'バッグ・安全ポーチ')+'（'+s.loot.length+'点／保護'+s.safe.length+'/2）')+(bag?'<div class="choice-bag"><p>安全ポーチは最大2点・合計2kg。保護品も荷重に含みます。</p>'+(rows||'<p>まだ財宝がありません。</p>')+'</div>':'');
  if(ended)return '<section class="choice-screen">'+header+stats+'<div class="choice-result"><h2>持ち帰り '+s.recovered.length+'点</h2><p>評価額 '+s.recovered.reduce((n,x)=>n+x.value,0).toLocaleString()+' ／ 失った財宝 '+(s.forfeited.length+(s.abandoned?.length||0))+'点</p>'+s.recovered.map(x=>'<p>'+esc(x.name)+'</p>').join('')+'<p>次回への持ち越し：'+intelText(Core.carryFrom(s))+'</p><p class="choice-note">'+(s.status==='lost'?'死亡：新規情報と持込鍵は失われます。既に保存済みの未消費情報は保持。':'生還：鍵・金庫情報・罠の知識・未消費目録を保存。経路情報は今回限り。')+'</p><p class="choice-note">'+(session?'精算済み。所持品・図鑑へ反映しました。死亡時の持込装備消失：'+(s.status==='lost'?session.get().riskUids.length:0)+'点。':'試遊の結果です。商会の所持品へは付与しません。')+'</p></div>'+logs+button('start','もう一度探索')+button('close','旧探索へ戻る')+'</section>';
  const d=Core.depth(s),loc=Core.site(s);
  const worldPanel=s.world?'<div class="choice-depth"><div class="choice-depth-track">'+Core.DEPTH.map((x,i)=>'<span class="'+(i===d?'current':'')+'"'+(i===d?' aria-current="step"':'')+'>'+x.name+'</span>').join('')+'</div><h2>'+esc(loc.name)+'</h2><p>残存財宝 '+loc.stock+'/'+loc.initialStock+'点'+(loc.npcTaken?'（他の探索者が'+loc.npcTaken+'点回収）':'')+(loc.npcCleared?'・警備兵排除の痕跡':'')+' ｜ 地点危険度 '+['低','中','高'][loc.danger]+'</p><div class="choice-sites">'+s.world.layers[d].map((x,i)=>'<span class="'+(i===s.world.positions[d]?'current':'')+'">'+esc(x.name)+' '+(x.stock?x.stock+'点':'回収済')+'</span>').join('')+'</div><div class="choice-moves">'+[['move','別の部屋'],['deeper','奥へ進む'],['back','手前へ戻る']].map(([a,n])=>{const p=Core.preview(s,a);return button(a,n+' '+p.cost+'秒',!p.allowed)}).join('')+'</div><details><summary>現在の層の通常財宝確率</summary><p>装備にかかわらず、どの深度でも最高レアが出現します。表示は財宝1点の抽選率です。</p><p>'+Core.DEPTH[d].weights.map((v,i)=>Core.CFG.bands[i]+' '+(v/10)+'%').join(' ／ ')+'</p></details></div>':'<p class="choice-note">旧探索記録：この出撃は従来の浅層ルールで続行します。次の出撃から深度・地点が有効になります。</p>';
  const tactical=s.tactics?'<div class="choice-tactical">'+(s.tactics.observed?'<p>弱点確認済み：次の戦闘＋'+s.tactics.observed+'ポイント</p>':'')+[['observe','敵を観察','弱点発見で次の戦闘が有利'],['rest','休息','疲労−28／体力＋5／警戒＋3']].map(([a,n,desc])=>{const p=Core.preview(s,a);return p.allowed?button(a,n+' '+p.p+'%・'+p.cost+'秒<small>'+desc+'</small>'):''}).join('')+'</div>':'';
  const profile='<details class="choice-profile"><summary>'+esc(Core.buildRole(s.gear))+'・装備性能</summary><p>探索 '+s.gear.search+' ／ 隠密 '+s.gear.stealth+' ／ 戦闘 '+s.gear.fight+' ／ 撤退 '+s.gear.retreat+' ／ 索敵 '+(s.gear.scan||0)+' ／ 防御 '+s.gear.defense+' ／ 装備重量 '+s.gear.carriedKg+'kg'+(s.gear.armorBonus?' ／ 対重装＋'+s.gear.armorBonus:'')+(s.gear.noise?' ／ 戦闘時警戒＋'+s.gear.noise:'')+'</p></details>';
  const eventPanel=s.events?'<div class="choice-events">'+Core.eventOptions(s).map(e=>'<section class="choice-event"><h3>'+esc(e.title)+'</h3><p>'+esc(e.text)+'</p>'+e.choices.map(c=>button(c.action,esc(c.label)+' '+c.p+'%・'+c.cost+'秒<small>'+esc(c.hint)+(c.allowed?'':'／条件不足')+'</small>',!c.allowed)).join('')+'</section>').join('')+'</div>':'';
  const intel=s.events?'<p class="choice-intel">取得情報：'+intelText(s.events.flags)+'</p>'+(s.events.inherited?.length?'<p class="choice-intel">持込情報・鍵：'+intelText(s.events.inherited.filter(f=>s.events.flags.includes(f)))+'</p>':'')+(s.events.flags.includes('dossier')?'<p class="choice-note">'+(s.events.inherited?.includes('dossier')?'最深層の秘蔵品の間を探索できます。':'目録は生還後、次回の探索から使用可能。')+'</p>':''):'';
  const routePanel=s.events?'<div class="choice-routes">'+[['escape-exit','非常出口','警戒75以上で封鎖（解除済みを除く）'],['escape-secret','隠し通路','短時間で帰還']].map(([a,n,h],i)=>{if(!s.events.flags.includes(i===0?'exit':'secret'))return '';const p=Core.preview(s,a);return button(a,n+' '+p.p+'%・'+p.cost+'秒<small>'+h+'</small>',!p.allowed)}).join('')+'</div>':'';
  const rivals=s.npcs?'<div class="choice-npcs">'+Core.npcOptions(s).map(n=>'<section class="choice-event"><h3>探索者 '+n.id+' ／ '+esc(n.role)+'</h3><p>体力 '+n.hp+'% ・ 所持財宝 '+n.count+'点 ・ '+(n.offer==='exit'?'非常出口情報':'金庫の鍵')+'を所持</p>'+n.choices.map(c=>{const title=c.kind==='trade'?'財宝と情報を交換':c.kind==='ally'?'協力を依頼':'敵対する';const desc=c.kind==='attack'?'勝利で財宝・情報を回収／負傷・警戒上昇':(c.kind==='trade'?'情報入手':'次の戦闘＋12pt（NPC撤退で消失）')+'／代価：'+(c.paymentName||'交換財宝なし');return button(c.action,title+' '+c.p+'%・'+c.cost+'秒<small>'+esc(desc)+'</small>',!c.allowed)}).join('')+'</section>').join('')+(s.npcs.ally?'<p>探索者'+s.npcs.ally+'の協力：次の戦闘＋12pt</p>':'')+'</div>':'';
  const actions=Object.keys(labels).map(a=>{const p=Core.preview(s,a);return button(a,'<strong>'+labels[a]+' <b>'+p.p+'%</b></strong><small>'+p.cost+'秒｜'+(a==='search'&&loc&&loc.stock===0?'この部屋の財宝は枯渇':desc[a])+'</small>'+(details?'<small>'+Core.CFG.names.map((n,i)=>n+' '+p.odds[i]+'%').join(' / ')+'</small><small>'+Object.entries(p.modifiers).filter(([,v])=>v).map(([k,v])=>k+(v>0?'+':'')+v).join('・')+'</small>':''),!p.allowed,'class="choice-action choice-'+a+'"')}).join('');
  return '<section class="choice-screen">'+header+stats+worldPanel+logs+intel+rivals+eventPanel+routePanel+tactical+profile+bagPanel+button('details',details?'確率詳細を閉じる':'確率・補正の内訳')+'<div class="choice-actions">'+actions+'</div><p class="choice-note">成功率＝大成功＋成功＋部分成功。'+(session?'行動ごとに保存。画面を閉じても探索時間は進みません。':'試遊モード・本番資産には影響しません。')+'</p>'+(session?'':button('close','試遊を一時中断して旧探索へ'))+'</section>';
 }
 return {view,action,get state(){return current()}};
}
root.TreasureChoiceUI=Object.freeze({create});
})(window);
