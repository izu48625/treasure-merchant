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
const npcBehavior={'慎重型':'早めの撤退を優先','財宝型':'財宝を集め、奥へ進む','戦闘型':'警備や他の探索者と争いやすい','略奪型':'財宝を持つ探索者を狙いやすい','熟練型':'奥の部屋を目指しやすい','協力型':'協力交渉が得意','ギャンブラー':'深部と長時間の探索を好む'};
const signed=n=>n>0?'＋'+n:String(n);
function effectText(e){
 const parts=[];
 if(e.reward)parts.push((e.minBand+'以上')+' 最大'+e.reward+'点');
 if(e.flags.length)parts.push('取得：'+intelText(e.flags));
 if(e.known.length)parts.push('取得済：'+intelText(e.known));
 if(e.consume.length)parts.push('消費：'+intelText(e.consume));
 if(e.hp)parts.push('体力'+signed(e.hp));
 if(e.alert)parts.push('警戒'+signed(e.alert));
 if(e.fatigue)parts.push('疲労'+signed(e.fatigue));
 if(e.enemy)parts.push('敵出現');
 return parts.join('／')||'変化なし';
}
function eventDetails(s,choices){
 const rows=choices.filter(c=>c.allowed).map(c=>'<div class="choice-effect-row"><b>'+esc(c.label)+'</b>'+Core.eventOutcomeDetails(s,c).map(e=>'<p>'+e.label+' '+e.rate+'%：'+effectText(e)+'</p>').join('')+'</div>');
 return rows.length?'<details class="choice-effects"><summary>結果別の報酬・代償</summary><p>行動直後の変化（NPC・環境を除く）。回収数は生存・積載状況によります。</p>'+rows.join('')+'</details>':'';
}
function create(items,session=null){
 const catalog=items.filter(it=>it&&typeof it.id==='string'&&Core.legacyBand[it.rarity]!==undefined);
 let trialRun=null,panel='',panelRaid=null,trialAppraised=false,gearSlot='',gearPage=0,guideOpen=null,historyOpen=false;
 const current=()=>session?session.get()?.run||null:trialRun;
 const revision=()=>session?.get()?.rev;
 function start(){trialAppraised=false;const seed=root.crypto?.getRandomValues?root.crypto.getRandomValues(new Uint32Array(1))[0]:Date.now();if(session)session.begin(seed);else trialRun=Core.start(seed,{},Core.carryFrom(trialRun),true,true,true,true,true,5);panel='';panelRaid=null}
 function button(action,label,disabled=false,extra=''){return '<button type="button" data-explore="choice-'+action+'" '+extra+(session&&revision()!==undefined?' data-rev="'+revision()+'"':'')+(disabled?' disabled':'')+'>'+label+'</button>'}
 function needsAppraisal(){const r=current();return !!(r&&r.status!=='playing'&&r.recovered?.some(x=>x.unappraised)&&!(session?session.get()?.appraised:trialAppraised))}
 function action(type,data={}){
  const run=current();
  if(type==='guide'){if(run?.status==='playing'){panelRaid=session?.get()?.id??run.initialSeed;panel=panel==='guide'?'':'guide'}else guideOpen=!(guideOpen??!(session?.history?.()||[]).length);return}
  if(type==='history'){if(run?.status==='playing'){panelRaid=session?.get()?.id??run.initialSeed;panel=panel==='history'?'':'history'}else historyOpen=!historyOpen;return}
  if(type.startsWith('gear-slot:')){if(!run||run.status!=='playing'){const slot=type.slice(10);gearSlot=gearSlot===slot?'':slot;gearPage=0}return}
  if(type==='gear-page-prev'||type==='gear-page-next'){gearPage=Math.max(0,gearPage+(type==='gear-page-next'?1:-1));return}
  if(type.startsWith('equip:')){if(!run||run.status!=='playing'){const [,slot,id]=type.split(':');session?.equip?.(slot,Number(id))}return}
  if(type.startsWith('extra:')){if(!run||run.status!=='playing')session?.toggleExtra?.(Number(type.slice(6)));return}
  if(type==='appraise'){if(needsAppraisal()){if(session)session.appraise?.(Number(data.rev));else trialAppraised=true}return}
  if(type==='start'){if(!needsAppraisal()&&(!run||run.status!=='playing'))start();return}
  if(!run)return;
  if(type==='acceptCargo'){if(session)session.advance(Number(data.rev),type);else trialRun=Core.acceptCargo(run)||run;return}
  if(['details','bag','events','map','journal','menu','search-methods','panel-close'].includes(type)){panelRaid=session?.get()?.id??run.initialSeed;panel=type==='panel-close'||panel===type?'':type;return}
  if(type==='protect'||type==='discard'){
   const tid=Number(data.tid);
   if(type==='discard'&&(!root.confirm||!root.confirm('この財宝を放棄しますか？')))return;
   if(session)session.advance(Number(data.rev),type,tid);else trialRun=Core[type](run,tid)||run;return;
  }
  if(type==='retreat'&&Core.preview(run,'retreat')?.abandonOnSuccess&&(!root.confirm||!root.confirm('通常バッグの財宝を放棄して緊急撤退しますか？ 安全ポーチの財宝は持ち帰れます。')))return;
  if(labels[type]||['move','deeper','back','observe','rest','escape-exit','escape-secret'].includes(type)||type.startsWith('event:')||type.startsWith('npc:')||type.startsWith('tool:')||type.startsWith('map:')||type.startsWith('search:')||type.startsWith('gear:')){if(session)session.advance(Number(data.rev),type);else trialRun=Core.step(run,type,catalog)||run;panel='';}
 }
 function metric(label,num,max,kind=''){return '<div class="choice-meter '+kind+'"><span>'+label+'</span><strong>'+num+'</strong><meter min="0" max="'+max+'" value="'+num+'"></meter></div>'}
 function extraPanel(){if(!session?.extras)return '';const data=session.extras();return '<details class="choice-profile"><summary>追加探索道具 '+data.selected.length+'/2</summary><p>出撃時の追加重量・死亡ロスト対象。同系統の道具は重複不可。選択は保存され、生還後も維持されます。外すには選択中の道具をタップ。</p>'+data.options.map(x=>button('extra:'+x.uid,esc(x.name)+' '+x.kg.toFixed(1)+'kg'+(x.selected?' ／ 選択中':' ／ 追加'),x.disabled&&!x.selected)).join('')+'</details>'}
 function guide(){
  return '<section class="choice-guide"><h2>初めての財宝探索</h2><ol><li><b>探索</b>：財宝を発見。敵が出たら隠密・戦闘を選択。</li><li><b>保護</b>：バッグを開き、大切な財宝を安全ポーチへ（2点・合計2kg）。</li><li><b>撤退</b>：帰路の必要時間と成功率を確認。時間切れでは通常財宝を放棄する場合があります。</li><li><b>鑑定・売却</b>：帰還後は未鑑定品を鑑定して図鑑へ登録。売却は商会の所持品から。</li></ol><p>死亡すると持込装備を失います。まずは無装備・浅層で早めに帰りましょう。考えている間は時間が進みません。</p></section>';
 }
 function guidePanel(){const open=guideOpen??!(session?.history?.()||[]).length;return button('guide',open?'初心者ガイドを閉じる':'初心者ガイドを見る')+(open?guide():'')}
 const range=v=>!v?'未記録':v[0]===v[1]?v[0].toLocaleString()+'G':v.map(n=>n.toLocaleString()).join('〜')+'G';
 function historyPanel(){
  const rows=session?.history?.()||[];if(!rows.length)return '<p>まだ周回成績はありません。今回以降の精算済み探索を記録します。</p>';
  const alive=rows.filter(r=>r.status==='escaped').length,full=rows.filter(r=>r.status==='escaped'&&!r.abandoned).length,known=rows.filter(r=>!r.waiting&&r.net!==null),mean=known.length?Math.round(known.reduce((n,r)=>n+r.net[0],0)/known.length):null;
  return '<section class="choice-event"><h2>直近 '+rows.length+'周の成績</h2><div class="choice-report-grid"><div><small>生還率</small><strong>'+Math.round(alive/rows.length*100)+'%</strong></div><div><small>放棄なし生還率</small><strong>'+Math.round(full/rows.length*100)+'%</strong></div><div><small>平均推定純増（確定 '+known.length+'周）</small><strong>'+(mean===null?'未記録':mean.toLocaleString()+'G')+'</strong></div></div><p>基準評価額。市場の実現利益ではありません。最大30周、鑑定待ちは平均から除外。</p>'+rows.map(r=>'<div class="choice-history-row"><strong>'+esc(r.role)+' ／ '+(r.status==='escaped'?(r.abandoned?'緊急離脱':'生還'):'死亡')+'</strong><small>'+r.turns+'行動・'+r.seconds+'秒／'+(r.depth===null?'深度未記録':esc(Core.DEPTH[r.depth].name))+'／持帰り '+r.recovered+'点／純増 '+esc(range(r.net))+(r.waiting?'（鑑定待ち）':'')+'</small></div>').join('')+'</section>';
 }
 function historyControl(){return session?.history?button('history',historyOpen?'周回成績を閉じる':'周回成績を見る')+(historyOpen?historyPanel():''):''}
 function resultSummary(s,pending,reveal){
  const c=session?.get(),lost=s.status==='lost',hidden=s.recovered.filter(x=>x.unappraised),known=s.recovered.filter(x=>!x.unappraised);
  const risk=c?.gearRiskValue??null,loss=lost?risk:0,values=Core.estimateTotal(s.recovered,reveal),net=loss===null?null:values.map(v=>v-loss);
  const signed=v=>v===null?'未記録':v.map(n=>(n>0?'+':'')+n.toLocaleString()).filter((n,i,a)=>i===0||n!==a[0]).join('〜')+'G';
  const kg=s.recovered.reduce((n,x)=>n+x.kg,0);
  const stat=(label,value)=>'<div><small>'+label+'</small><strong>'+value+'</strong></div>';
  const row=x=>'<div class="choice-loot"><div><strong>'+esc(Core.treasureName(x,reveal))+(x.unappraised&&reveal?' <span class="choice-appraised-tag">鑑定済</span>':'')+'</strong><small>'+esc(x.unappraised&&!reveal?'希少性・保存状態不明':x.band+' ／ 保存状態：'+Core.QUALITY_NAMES[x.q])+' ／ '+x.kg.toFixed(1)+'kg ／ '+Core.displayValue([x],reveal)+'G</small></div></div>';
  return '<div class="choice-result"><div class="choice-result-hero '+(lost?'is-lost':'is-alive')+'"><small>探索結果 ／ '+(pending?'鑑定待ち':session?'精算済み':'試遊')+'</small><h2>'+(lost?'探索失敗':s.abandoned?.length?'緊急離脱':'生還成功')+'</h2><span>売却前の基準評価純増</span><strong>'+esc(signed(net))+'</strong><p>現金収入ではなく、持ち帰り評価額から装備損失を差し引いた額です。</p></div>'+
   '<div class="choice-report-grid">'+stat('持ち帰り評価額',range(values))+stat('装備損失額',loss===null?'未記録':loss.toLocaleString()+'G')+stat('持ち帰り財宝',s.recovered.length+'点・'+kg.toFixed(1)+'kg')+stat('装備損失',session?(lost?c.riskUids.length:0)+'点':'試遊')+'</div>'+
   '<p class="choice-note">持込装備の基準評価額：'+(risk===null?'未記録':risk.toLocaleString()+'G')+' ／ 回収不能 '+(s.forfeited.length+(s.abandoned?.length||0))+'点 ／ 自分で放棄 '+(s.report?.discarded.length??'未記録')+'</p>'+
   (pending?'<section class="choice-appraisal-box"><h3>未鑑定 '+hidden.length+'点</h3><p>通常品 '+known.length+'点は'+(session?'登録済み':'回収済み')+'。未鑑定品の正体と品質はすでに確定しています。無料で鑑定し、'+(session?'所持品・図鑑へ登録します。':'試遊結果を表示します。')+'</p>'+button('appraise','まとめて鑑定する（無料）',false,'class="choice-result-primary"')+'</section>':hidden.length?'<section class="choice-appraisal-box"><h3>鑑定完了：'+hidden.length+'点</h3><p>鑑定品の基準評価額 '+range(Core.estimateTotal(hidden,true))+'。再抽選はありません。</p></section>':'')+
   '<h3>持ち帰った財宝</h3>'+(s.recovered.length?[...s.recovered].sort((a,b)=>Core.estimate(b,reveal)[0]-Core.estimate(a,reveal)[0]||a.tid-b.tid).map(row).join(''):'<p>持ち帰りはありません。</p>')+
   '<p class="choice-note">'+(session?(pending?'未鑑定品の登録は鑑定後です。':'精算済み。所持品・図鑑に反映しました。'):'試遊結果は商会の資産に反映されません。')+'</p><p>次回への持ち越し：'+intelText(Core.carryFrom(s))+'</p><p class="choice-note">'+(lost?'死亡：新規情報と持込鍵は失われます。既に保存済みの未消費情報は保持。':'生還：鍵・金庫情報・罠の知識・未消費目録を保存。経路情報は今回限り。')+'</p></div>';
 }
 function resultReport(s,reveal){
  const r=s.report,c=session?.get(),lost=[...s.forfeited,...(s.abandoned||[])],discarded=r?.discarded||[];
  const rows=(items)=>items.map(x=>'<div class="choice-history-row"><strong>'+esc(Core.treasureName(x,false))+'</strong><small>'+x.kg.toFixed(1)+'kg／'+Core.displayValue([x],false)+'G</small></div>').join('');
  const cause=Core.actionFeedback(s).player;
  const labels={search:'探索',stealth:'隠密',fight:'戦闘',move:'移動',retreat:'撤退',other:'その他'};
  return '<section class="choice-event choice-report"><h2>今回の探索レポート</h2><p><b>終了理由：</b>'+esc(cause||'記録なし')+'</p><div class="choice-report-grid"><div><small>行動数</small><strong>'+s.turns+'</strong></div><div><small>消費時間</small><strong>'+(300-s.remaining)+'秒</strong></div><div><small>到達最深層</small><strong>'+(r?esc(Core.DEPTH[r.maxDepth].name):'未記録')+'</strong></div><div><small>被ダメージ合計</small><strong>'+(r?r.damage:'未記録')+'</strong></div></div>'+(r?'<p>'+Object.entries(r.actions).map(([k,v])=>labels[k]+' '+v+'回').join(' ／ ')+'<br>撤退失敗 '+r.failedRetreats+'回・NPCへの交換 '+r.traded+'点</p>':'<p>旧出撃では一部の成績が未記録です。</p>')+'<p>回収できなかった財宝 '+lost.length+'点 ／ 自分で放棄 '+(r?discarded.length+'点':'未記録')+' ／ 装備損失 '+(s.status==='lost'?(c?.riskUids.length??0):0)+'点</p>'+(lost.length?'<h3>死亡・緊急離脱で失った財宝</h3>'+rows(lost):'')+(discarded.length?'<h3>探索中に放棄した財宝</h3>'+rows(discarded):'')+'<p class="choice-note">'+(s.abandoned?.length?'次回は再挑戦の時間を確保して早めに撤退しましょう。':s.status==='lost'?'次回は体力・警戒・装備損失に注意し、危険を感じたら早めに帰りましょう。':'持ち帰り額と装備リスクを比較し、次回の深度や持込道具を選びましょう。')+'</p></section>';
 }
 function equipmentPanel(){
  if(!session?.equipment)return '';
  const data=session.equipment(gearSlot),size=20,max=Math.max(0,Math.ceil(data.candidates.length/size)-1);gearPage=Math.min(gearPage,max);
  const slots=data.slots.map(x=>button('gear-slot:'+x.slot,esc(x.label)+'<small>'+esc(x.name||'装備なし')+'</small>',false,'class="choice-menu-item" aria-expanded="'+(gearSlot===x.slot)+'"')).join('');
  const list=gearSlot?'<div class="choice-gear-list"><p>候補 '+data.candidates.length+'点 ／ '+(gearPage+1)+'/'+(max+1)+'ページ</p>'+button('equip:'+gearSlot+':0','装備を外す')+data.candidates.slice(gearPage*size,(gearPage+1)*size).map(x=>button('equip:'+gearSlot+':'+x.uid,esc(x.name)+(x.selected?'（装備中）':'')+'<small>'+esc(x.rarity)+'／'+esc(Core.QUALITY_NAMES[x.q])+'／'+x.kg.toFixed(1)+'kg／'+x.value.toLocaleString()+'G'+(x.replica?'／複製':'')+(x.blocked?'／選択不可':'')+'</small>',x.blocked)).join('')+(max?'<div class="choice-moves">'+button('gear-page-prev','前へ',gearPage===0)+button('gear-page-next','次へ',gearPage===max)+'</div>':'')+'</div>':'';
  return '<section class="choice-event"><h2>出撃装備</h2><p>枠を選んで変更。保護中・別枠装備中の財宝は選択できません。死亡時は持込装備を失います。</p>'+slots+list+'</section>';
 }
 function loadoutWarning(){const g=session?.gear?.();return g&&Core.loadoutLimit(g)?'<p class="choice-note">積載限界：装備だけで150%以上です。装備を軽くしてから出撃してください。</p>':''}
 function blockedLoadout(){const g=session?.gear?.();return !!g&&Core.loadoutLimit(g)}
 // Only describe established room weighting, never inspect sealed rewards or hidden stock.
 function roomTendency(s,name){
  const p=s.roomSearch&&Core.ROOM_PROFILES[name];
  return p?(p[0]==='地図'?'地図・見取り図':p[0])+'が見つかりやすい':'';
 }
 function roomGuide(s){
  const loc=Core.site(s);if(!loc||!s.roomSearch)return '';
  return '<div class="choice-room-guide"><span>財宝傾向：'+esc(roomTendency(s,loc.name)||'特定なし')+'</span><span>地点危険度：'+['低','中','高'][loc.danger]+'</span></div>';
 }
 function searchComparison(s){
  const normal=Core.preview(s,'search'),methods=[{...normal,name:'通常探索',text:'標準の時間・警戒・発見率。'},...Core.searchOptions(s)];
  const loc=Core.site(s);
  return '<section class="choice-search-compare"><p class="choice-note">同じ部屋でも探索方法で成功率・時間・偶発遭遇リスクが変わります。成功率は部分成功を含みます。</p>'+roomGuide(s)+
   (loc?.stock===1?'<p class="choice-note">残り1点：徹底探索でも通常の残存財宝からは最大1点です。</p>':'')+
   methods.map(m=>'<div class="choice-method-row"><div><strong>'+esc(m.name)+'</strong><small>'+esc(m.text)+'</small></div>'+button(m.action,m.p+'% ／ '+m.cost+'秒'+(!m.allowed?'<small>実行不可</small>':''),!m.allowed,'class="choice-method-select" aria-label="'+esc(m.name+' '+m.p+'% '+m.cost+'秒')+'"')+'</div>').join('')+'</section>';
 }
 function view(){
  const run=current();
  if(session&&session.get()!=null&&!session.valid())return '<section class="choice-screen"><h1>探索記録の確認が必要</h1><p>探索記録の異常または持込装備の不足を検出しました。復旧では今回の探索記録・未精算報酬を破棄し、商会の現金・所持品・図鑑は維持します。復旧前にバックアップを出力します。</p>'+button('recover','探索記録だけを復旧する')+'<button type="button" data-tab="home">商会へ戻る</button></section>';
  if(!run)return '<section class="choice-screen"><div class="choice-heading"><small>VER.2 / '+(session?'PHASE 1B':'PHASE 1A')+'</small><h1>財宝探索'+(session?'':'・試遊')+'</h1><p>放棄された豪邸。行動を選び、財宝を持ち帰る。時間は行動時のみ進む。</p></div><p class="choice-note">'+(session?'生還で財宝を所持品へ登録。死亡で持込装備と未保護財宝を失います。行動ごとに保存します。装備はこの画面から変更できます。複製品の追加性能は60%（端数切捨て）、専用道具・対装甲の固有効果は本物のみ。重量と騒音、死亡ロストは同じです。':'独立試遊です。本番の資産・図鑑・装備は増減しません。ページ再読み込みで試遊はリセットされます。')+'</p>'+(session?'<p>'+esc(session.loadout())+'</p>':'')+guidePanel()+historyControl()+equipmentPanel()+extraPanel()+loadoutWarning()+button('start',session?'出撃する':'試遊を開始',blockedLoadout())+button('close','旧探索へ戻る')+'</section>';
  const s=run,ended=s.status!=='playing',emergency=Core.phase(s)==='emergency',pending=needsAppraisal(),reveal=ended&&!pending;
  const raid=session?.get()?.id??s.initialSeed;if(panelRaid!==raid){panel='';panelRaid=raid}
  const header='<div class="choice-heading"><small>VER.2 / 初級・'+Core.DEPTH[Core.depth(s)].name+'</small><h1>放棄された豪邸</h1><p>'+(ended?(s.status==='escaped'?'生還成功':'探索失敗'):emergency?'時間切れ：緊急撤退のみ可能':s.enemy?'遭遇：'+esc(s.enemy.kind):'探索中・判断中は時間停止')+'</p></div>';
  const stats='<div class="choice-metrics">'+metric('体力',s.hp,100,'hp')+metric('残り時間',s.remaining,300)+metric('警戒度',s.alert,100,'alert')+metric('疲労度',s.fatigue,100,'fatigue')+'</div><div class="choice-totals"><span>財宝推定額 <strong>'+Core.displayValue(s.loot,reveal)+'</strong></span><span>重量 <strong>'+Core.weight(s).toFixed(1)+' / '+s.gear.capacity+'kg</strong></span></div>';
  const rows=s.loot.map(x=>'<div class="choice-loot"><div><strong>'+esc(Core.treasureName(x,reveal))+(s.cargoReview?.includes(x.tid)?'（新発見）':'')+'</strong><small>'+esc(x.unappraised&&!reveal?'希少性・品質不明':x.band)+' ・ '+x.kg.toFixed(1)+'kg ・ '+Core.displayValue([x],reveal)+' ／ '+Core.estimate(x,reveal).map(v=>Math.round(v/x.kg).toLocaleString()).filter((v,i,a)=>i===0||v!==a[0]).join('〜')+'G/kg'+'</small></div>'+(ended?'':button('protect',s.safe.includes(x.tid)?'解除':'保護',false,'data-tid="'+x.tid+'"')+button('discard','放棄',false,'data-tid="'+x.tid+'"'))+'</div>').join('');
  const logs='<div class="choice-log" role="log" aria-live="polite">'+s.log.slice(-5).reverse().map(x=>'<p>'+esc(x.text)+'</p>').join('')+'</div>';
  const cargo=Core.cargoState(s),cargoNote=s.cargoBalance===1?'<p class="choice-note">'+cargo.name+'（'+Math.round(cargo.ratio*100)+'%）・積載限界150%。限界未満なら重い財宝1点も回収可能。限界到達後は財宝を捨てるまで追加回収不可。移動＋'+cargo.moveTime+'秒・疲労＋'+cargo.moveFatigue+'／隠密−'+cargo.stealthPenalty+'pt／撤退＋'+cargo.returnTime+'秒・−'+cargo.returnPenalty+'pt。</p>':'';
  const bagPanel='<div class="choice-bag">'+cargoNote+'<p>財宝推定額 '+Core.displayValue(s.loot,reveal)+' ／ 重量 '+Core.weight(s).toFixed(1)+' / '+s.gear.capacity+'kg</p><p>安全ポーチ：'+s.safe.length+'/2点・合計2kgまで。保護品も荷重に含みます。</p>'+(rows||'<p>まだ財宝がありません。</p>')+'</div>';
  if(!ended&&Core.reviewCargo(s))return '<section class="choice-screen">'+header+stats+'<h2>財宝の取捨選択</h2><p class="choice-note">新しい財宝を発見し容量を超えました。現在の財宝と比較して不要なものを放棄するか、超過したまま進めます。選択中は時間が進みません。</p>'+bagPanel+button('acceptCargo','この重量で続行')+'</section>';
  if(ended)return '<section class="choice-screen choice-ended">'+header+resultSummary(s,pending,reveal)+
   '<details class="choice-result-details"><summary>探索レポート・失った財宝の明細</summary>'+resultReport(s,reveal)+logs+'</details>'+historyControl()+
   (pending?'':(session?'<div class="choice-next-actions"><button type="button" data-tab="inventory">所持品・売却へ</button><button type="button" data-tab="shop">装備店へ</button></div>':'')+button('start','もう一度探索',blockedLoadout(),'class="choice-result-primary"')+loadoutWarning()+'<details class="choice-result-details"><summary>次回の装備・持込道具を変更</summary>'+equipmentPanel()+extraPanel()+'</details>'+guidePanel()+button('close','旧探索へ戻る'))+'</section>';
  const d=Core.depth(s),loc=Core.site(s);
  const routes=Core.mapRoutes(s);
  const mapped=Core.mapReady(s),tier=Core.mapTier(s);
  const mapIntel=mapped?'<section class="choice-event"><h3>'+esc(Core.FIELD_TOOLS[Core.readMapId(s)].name)+'</h3><p>低危険度の偶発遭遇率 '+[0,20,60,70,80][tier]+'%減'+(tier>=3?'／中危険度 '+(tier===3?35:50)+'%減':'')+'。敵・罠の完全回避は不可。</p>'+(tier>=4&&s.events&&!s.events.done.includes('cache')?'<p>罠付き小箱の手がかり：'+esc(Core.DEPTH[s.events.cacheDepth].name)+'</p>':'')+routes.map(r=>button(r.action,esc(Core.DEPTH[r.depth].name+'・'+r.name)+'<small>'+(r.stock===null?'財宝未確認':'残存財宝 '+r.stock+'点')+' ／ 危険度 '+['低','中','高'][r.danger]+' ／ '+r.cost+'秒'+(r.jackpot?' ／ 隠し箱の手がかり':'')+(r.stock>=3?' ／ 財宝豊富':'')+(roomTendency(s,r.name)?' ／ '+esc(roomTendency(s,r.name)):'')+'</small>',!r.allowed)).join('')+'</section>':'';
  const worldPanel=s.world?'<div class="choice-depth"><div class="choice-depth-track">'+Core.DEPTH.map((x,i)=>'<span class="'+(i===d?'current':'')+'"'+(i===d?' aria-current="step"':'')+'>'+x.name+'</span>').join('')+'</div><h2>'+esc(loc.name)+'</h2><p>残存財宝 '+loc.stock+'/'+loc.initialStock+'点'+(loc.npcTaken?'（他の探索者が'+loc.npcTaken+'点回収）':'')+(loc.npcCleared?'・警備兵排除の痕跡':'')+' ｜ 地点危険度 '+['低','中','高'][loc.danger]+'</p>'+roomGuide(s)+'<div class="choice-sites">'+s.world.layers[d].map((x,i)=>'<span class="'+(i===s.world.positions[d]?'current':'')+'">'+esc(x.name)+' '+(tier>=2||i===s.world.positions[d]?(x.stock?x.stock+'点':'回収済'):'未確認')+(roomTendency(s,x.name)?'<small>'+esc(roomTendency(s,x.name))+'</small>':'')+'</span>').join('')+'</div><div class="choice-moves">'+[['move','次の部屋：'+s.world.layers[d][(s.world.positions[d]+1)%s.world.layers[d].length].name],['deeper','奥へ進む'],['back','手前へ戻る']].map(([a,n])=>{const p=Core.preview(s,a);return button(a,esc(n)+' '+p.cost+'秒'+(p.descent&&p.allowed?'<small>警戒＋'+p.descent.alert+'・疲労＋'+p.descent.fatigue+(p.descent.prepared?'／経路確認済':'／未調査')+'</small>':''),!p.allowed)}).join('')+'</div>'+(s.routeBalance===1?'<p class="choice-note">この階を一度探索するか地図を解読すると、奥へ進む際の警戒・疲労を抑えられます。'+(d===0?' 浅層は探索道具を見つけやすい傾向があります。':'')+'</p>':'')+'<details><summary>現在の層の通常財宝確率</summary><p>装備にかかわらず、どの深度でも最高レアが出現します。表示は通常財宝1点のレア度抽選率。部屋の傾向は同じレア度内の品物の選ばれやすさに影響し、レア度自体は上がりません。</p><p>'+Core.DEPTH[d].weights.map((v,i)=>Core.CFG.bands[i]+' '+(v/10)+'%').join(' ／ ')+'</p></details></div>':'<p class="choice-note">旧探索記録：この出撃は従来の浅層ルールで続行します。次の出撃から深度・地点が有効になります。</p>';
  const gearActions=Core.gearOptions(s);
  const gearPanel=gearActions.map(p=>button(p.action,esc(p.gearTactic.title)+' '+p.p+'%・'+p.cost+'秒<small>'+esc(p.gearTactic.hint)+'</small>')).join('');
  const tactical=s.tactics?'<div class="choice-tactical">'+(s.tactics.observed?'<p>弱点確認済み：次の戦闘＋'+s.tactics.observed+'ポイント</p>':'')+[['observe','敵を観察','弱点発見で次の戦闘が有利'],['rest','休息','疲労−28／体力＋5／警戒＋3']].map(([a,n,desc])=>{const p=Core.preview(s,a);return p.allowed?button(a,n+' '+p.p+'%・'+p.cost+'秒<small>'+desc+'</small>'):''}).join('')+'</div>':'';
  const profile='<details class="choice-profile"><summary>'+esc(Core.buildRole(s.gear))+'・装備性能</summary><p>探索 '+s.gear.search+' ／ 隠密 '+s.gear.stealth+' ／ 戦闘 '+s.gear.fight+' ／ 撤退 '+s.gear.retreat+' ／ 索敵 '+(s.gear.scan||0)+' ／ 防御 '+s.gear.defense+' ／ 装備重量 '+s.gear.carriedKg+'kg'+(s.gear.armorBonus?' ／ 対重装＋'+s.gear.armorBonus:'')+(s.gear.noise?' ／ 戦闘時警戒＋'+s.gear.noise:'')+(s.gearBalance===1?' ／ ダメージ軽減 '+s.gear.defense*2.5+'%'+(Core.armorPenalty(s)?' ／ 重装による隠密−'+Core.armorPenalty(s)+'pt':''):'')+'</p></details>';
  const eventPanel=s.events?'<div class="choice-events">'+Core.eventOptions(s).map(e=>'<section class="choice-event"><h3>'+esc(e.title)+'</h3><p>'+esc(e.text)+'</p>'+e.choices.map(c=>button(c.action,esc(c.label)+' '+c.p+'%・'+c.cost+'秒<small>'+esc(c.hint)+(c.allowed?'':'／'+esc(c.reason||'条件不足'))+'</small>',!c.allowed)).join('')+eventDetails(s,e.choices)+'</section>').join('')+'</div>':'';
  const intel=s.events?'<p class="choice-intel">取得情報：'+intelText(s.events.flags)+'</p>'+(s.events.inherited?.length?'<p class="choice-intel">持込情報・鍵：'+intelText(s.events.inherited.filter(f=>s.events.flags.includes(f)))+'</p>':'')+(s.events.flags.includes('dossier')?'<p class="choice-note">'+(s.events.inherited?.includes('dossier')?'最深層の秘蔵品の間を探索できます。':'目録は生還後、次回の探索から使用可能。')+'</p>':''):'';
  const routePanel=s.events?'<div class="choice-routes">'+[['escape-exit','非常出口','警戒75以上で封鎖（解除済みを除く）'],['escape-secret','隠し通路','短時間で帰還']].map(([a,n,h],i)=>{if(!s.events.flags.includes(i===0?'exit':'secret'))return '';const p=Core.preview(s,a);return button(a,n+' '+p.p+'%・'+p.cost+'秒<small>'+h+'</small>',!p.allowed)}).join('')+'</div>':'';
  const rivals=s.npcs?'<div class="choice-npcs">'+Core.npcOptions(s).map(n=>'<section class="choice-event"><h3>探索者 '+n.id+' ／ '+esc(n.role)+(n.dead?'（倒れている）':'')+'</h3><p>体力 '+n.hp+'% ・ 所持財宝 '+n.count+'点'+(n.dead?'':' ・ '+(n.offer==='exit'?'非常出口情報':'金庫の鍵')+'を所持')+'</p>'+(!n.dead&&s.npcs.v===2?'<p>'+esc(npcBehavior[n.role]||'')+'</p>':'')+n.choices.map(c=>{const title=c.kind==='recover'?'残された財宝を回収':c.kind==='trade'?'財宝と情報を交換':c.kind==='ally'?'協力を依頼':'敵対する';const desc=c.kind==='recover'?'現場に残る財宝のみ／重量増加':c.kind==='attack'?'勝利で財宝・情報を回収／警戒＋20・疲労＋15／失敗時体力−'+Core.damage(s,25)+'〜'+Core.damage(s,40):(c.kind==='trade'?'情報入手':'次の戦闘＋12pt（NPC撤退で消失）')+'／成功時の代価：'+(c.paymentName?c.paymentName+'（基準評価 '+c.paymentValue.toLocaleString()+'G）':'交換財宝なし')+(c.kind==='ally'?'／失敗時は財宝を消費せず警戒＋8':'');return button(c.action,title+' '+c.p+'%・'+c.cost+'秒<small>'+esc(desc)+(c.allowed?'':'／'+esc(c.reason||'条件不足'))+'</small>',!c.allowed)}).join('')+'</section>').join('')+(s.npcs.ally?'<p>探索者'+s.npcs.ally+'の協力：次の戦闘＋12pt</p>':'')+'</div>':'';
  const tools=Core.toolOptions(s),toolPanel=tools.map(t=>'<section class="choice-event"><h3>'+esc(t.name)+'</h3><p>'+esc(t.text)+'</p>'+button(t.action,esc(t.title)+' '+t.p+'%・'+t.cost+'秒')+'</section>').join('');
  const events=Core.eventOptions(s),npcEvents=s.npcs?Core.npcOptions(s):[];
  const availableEvents=events.filter(e=>e.choices.some(c=>c.allowed)),availableNpcs=npcEvents.filter(n=>n.choices.some(c=>c.allowed));
  const specialRoutes=['escape-exit','escape-secret','rest'].filter(a=>Core.preview(s,a)?.allowed);
  const eventCount=availableEvents.length+availableNpcs.length+specialRoutes.length+tools.length+gearActions.length;
  const env=Core.environment(s),envActive=env!==Core.ENVIRONMENTS.normal;
  const envClass=envActive?' env-'+s.environment.kind:'';
  const danger=emergency||s.enemy||s.alert>=75?'danger':s.alert>=45?'warning':'calm';
  const last=s.last,outcome=last?Core.CFG.names[last.outcome]:'探索開始';
  const feedback=Core.actionFeedback(s),recent=feedback.player;
  const outcomeClass=last?(last.outcome<2?'good':last.outcome===2?'partial':'bad'):'neutral';
  const roomName=loc?.name||'豪邸入口';
  const clue=Core.roomClue(s);
  const methodPanel=searchComparison(s);
  function mainAction(a,n){
   const p=Core.preview(s,a);
   return button(a,'<strong>'+n+' <b>'+p.p+'%</b></strong><small>'+p.cost+'秒・'+esc(({search:'敵・罠',stealth:'失敗で警戒↑',fight:'負傷・警戒↑',observe:'失敗で警戒↑',retreat:late?'通常財宝放棄':'失敗で負傷'})[a]||'')+'</small>',!p.allowed,'class="choice-action choice-'+a+'"');
  }
  const moving=!!s.world&&['move','deeper','back'].some(a=>Core.preview(s,a)?.allowed);
  const moveAction=button('map','<strong>移動 <b>›</b></strong><small>探索場所を選ぶ</small>',!moving,'class="choice-action choice-move"');
  const retreatPreview=Core.preview(s,'retreat'),late=retreatPreview?.abandonOnSuccess;
  const retreatLabel=late?'緊急撤退':'撤退';
  const actions=emergency?mainAction('retreat','緊急撤退'):s.enemy?[mainAction('observe','観察'),mainAction('stealth','隠密'),mainAction('fight','戦闘'),mainAction('retreat',retreatLabel)].join(''):[mainAction('search','探索'),mainAction('stealth','隠密'),moveAction,mainAction('retreat',retreatLabel)].join('');
  const chanceDetails='<div class="choice-odds"><p>成功率は大成功・成功・部分成功の合計。部分成功では負傷や警戒上昇が起こることがあります。</p>'+Object.keys(labels).concat(['observe','rest']).map(a=>{const p=Core.preview(s,a);return '<section><h3>'+({observe:'観察',rest:'休息'}[a]||labels[a])+' '+p.p+'%（部分成功含む）</h3><p>'+Core.CFG.names.map((n,i)=>n+' '+p.odds[i]+'%').join(' ／ ')+'</p><p>'+Object.entries(p.modifiers).filter(([,v])=>v).map(([k,v])=>k+(v>0?'+':'')+v).join('・')+'</p></section>'}).join('')+'</div>';
  const pause=session?'<button type="button" class="choice-menu-item" data-tab="home">探索を中断して商会へ</button>':button('close','探索を中断',false,'class="choice-menu-item"');
  const menu='<div class="choice-menu-items">'+button('journal','探索記録・取得情報',false,'class="choice-menu-item"')+button('details','装備・確率詳細',false,'class="choice-menu-item"')+button('map','探索地図',false,'class="choice-menu-item"')+button('events','特殊行動・撤退経路',false,'class="choice-menu-item"')+button('guide','初心者ガイド',false,'class="choice-menu-item"')+(session?.history?button('history','周回成績',false,'class="choice-menu-item"'):'')+pause+'</div><p class="choice-note">判断中は時間が進みません。</p>';
  const panels={guide:['初心者ガイド',guide()],history:['周回成績',historyPanel()],'search-methods':['探索方法',methodPanel],bag:['バッグ・安全ポーチ',bagPanel],map:['移動・探索地図',mapIntel+worldPanel],journal:['探索記録',logs+intel],details:['装備・確率詳細',(envActive?'<p class="choice-note">環境：'+esc(env.name)+' ／ '+esc(env.text)+'</p>':'')+profile+chanceDetails],events:['周囲の状況',toolPanel+rivals+eventPanel+routePanel+gearPanel+tactical+(!eventCount?'<p>今は特別な行動はありません。</p>':'')],menu:['探索メニュー',menu]};
  const sheet=panel&&panels[panel]?'<div class="choice-sheet-shade">'+button('panel-close','閉じる',false,'class="choice-sheet-backdrop" aria-label="詳細を閉じる"')+'<section class="choice-sheet" role="dialog" aria-modal="true" aria-label="'+panels[panel][0]+'"><header><h2>'+panels[panel][0]+'</h2>'+button('panel-close','×',false,'aria-label="閉じる"')+'</header><div class="choice-sheet-content">'+panels[panel][1]+'</div></section></div>':'';
  const eventTitle=availableEvents[0]?.title||tools[0]?.title||gearActions[0]?.gearTactic.title||(availableNpcs.length?'他の探索者がいる':specialRoutes.includes('escape-secret')?'隠し通路が使える':specialRoutes.includes('escape-exit')?'非常出口が使える':'休息できる');
  const eventButton=eventCount&&!emergency?button('events','<span>'+esc(eventTitle)+(eventCount>1?' <small>＋'+(eventCount-1)+'</small>':'')+'</span><b>›</b>',false,'class="choice-context"'):'';
  const hud='<div class="choice-metrics">'+metric('体力',s.hp,100,'hp')+metric('警戒',s.alert,100,'alert')+metric('疲労',s.fatigue,100,'fatigue')+'</div>';
  const plan=s.cargoDecision===1?Core.returnPlan(s):null,routeName={retreat:'通常撤退','escape-exit':'非常出口','escape-secret':'隠し通路'};
  const returnWarning=plan?(plan.level==='emergency'?'通常の持ち帰り経路なし。緊急撤退では安全ポーチ内のみ回収。':(plan.level==='return'?'撤退推奨：':plan.level==='caution'?'注意：':'帰路：')+routeName[plan.action]+' '+plan.p+'%・'+plan.cost+'秒／余裕 '+plan.margin+'秒（再挑戦を含む目安 '+plan.reserve+'秒）'):s.balance===1?(late?'通常撤退に必要な時間が不足。成功しても安全ポーチ内のみ回収。':'通常撤退の必要時間 '+retreatPreview.cost+'秒') : '';
  const bagButton=button('bag','<span>バッグ '+s.loot.length+'点 <small>'+Core.weight(s).toFixed(1)+' / '+s.gear.capacity+'kg'+(s.cargoBalance===1?' ・ '+cargo.name:'')+'</small></span><strong>'+Core.displayValue(s.loot,reveal)+' <b>›</b></strong>',false,'class="choice-bagbar"');
  return '<section class="choice-screen choice-raid choice-minimal '+danger+envClass+'" data-depth="'+d+'"><div class="choice-raid-inner"><header class="choice-raid-top"><div><small>放棄された豪邸</small><h1>'+Core.DEPTH[d].name+' <span> '+(d+1)+'/4</span></h1></div><div class="choice-timer '+(s.remaining<=60?'urgent':'')+'"><small>残り時間</small><strong>'+Math.floor(s.remaining/60)+':'+String(s.remaining%60).padStart(2,'0')+'</strong></div>'+button('menu','⋯',false,'class="choice-pause" aria-label="探索メニュー"')+'</header>'+hud+'<div class="choice-scene" aria-label="'+esc(roomName)+'"><div class="choice-scene-art" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div><div class="choice-scene-top">'+(envActive?'<span class="choice-environment" title="'+esc(env.text)+'">'+esc(env.name)+'</span>':'')+(danger!=='calm'?'<span class="choice-threat">'+(emergency?'TIME OUT':s.enemy?'ENEMY CONTACT':s.alert>=75?'HIGH ALERT':'CAUTION')+'</span>':'')+'</div><div class="choice-scene-info"><h2>'+esc(roomName)+'</h2><p>'+(emergency?'時間切れ：緊急撤退のみ':s.enemy?'敵接近：'+esc(s.enemy.kind):loc?'残存財宝 '+loc.stock+'点'+(loc.npcTaken?' ／ 他の探索者の痕跡':''):'探索中')+'</p>'+(!emergency&&!s.enemy?roomGuide(s):'')+(s.cargoBalance===1&&!Core.canAcquire(s)?'<p class="choice-note">積載限界：バッグで財宝を放棄すると追加回収できます。</p>':'')+(returnWarning?'<p class="choice-note">'+esc(returnWarning)+'</p>':'')+(clue&&!emergency&&!s.enemy?'<p class="choice-note">'+esc(clue)+'</p>':'')+(s.roomSearch&&!emergency&&!s.enemy&&loc?.stock>0?button('search-methods','探索方法を選ぶ ›',false,'class="choice-menu-item"'):'')+'<div class="choice-feedback '+outcomeClass+'" role="status"><strong>'+esc(outcome)+'</strong><p>'+esc(recent)+'</p></div>'+(feedback.context.length?'<p class="choice-context-log" aria-label="周囲の動き">周囲：'+esc(feedback.context[feedback.context.length-1])+(feedback.context.length>1?' 他'+(feedback.context.length-1)+'件':'')+'</p>':'')+'</div></div>'+eventButton+'<p class="choice-odds-hint">成功率は部分成功を含みます</p><div class="choice-actions '+(emergency?'single':'')+'" aria-label="主要行動">'+actions+'</div>'+bagButton+'</div>'+sheet+'</section>';
 }
 return {view,action,get state(){return current()}};
}
root.TreasureChoiceUI=Object.freeze({create});
})(window);
