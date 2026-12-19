const schedule=['无随机事件，使用原有武将技能。','开局抽大势，第 3 轮起每 5 轮切换事件。','开局抽大势，第 3 轮起每 3 轮切换，单双事件交替。'];
const modeTitle=()=>modes[mode]+(warEnabled?' · 血战':'');
function modeButtons(){
 return '<div class="modes" role="group" aria-label="对局模式">'+modes.map((s,i)=>
   btn('mode '+i,s,i===mode?'on':'','aria-pressed="'+(mode===i)+'" title="'+schedule[i]+'"')).join('')+
   '</div>';
}
function warSwitch(){
 return '<div class="warOptions">'+btn('warRules','<span>?</span>','warHelp','aria-label="查看血战玩法" title="查看血战玩法"')+
   btn('war','<b>血战</b><i></i>','warSwitch',
   'role="switch" aria-checked="'+warEnabled+'" title="三种模式均可开启血战。每人四血，最后存活者获胜"')+'</div>';
}
function campaign(){
 return '<div class="campaign">'+modeButtons()+
 btn('events','<b>'+modes[mode]+'对局</b><span>'+schedule[mode]+'</span><i>事件簿 〉</i>','omenInfo')+warSwitch()+'</div>';
}
const duration=id=>id===22?'限用一次':openingIds.includes(id)||catalog[id][3]===Infinity?'本局持续':catalog[id][3]?'持续至下次切换':'立即结算';
function eventGuide(){
 let h=G?.rule??-1;
 return '<div class="rules guide"><h3>'+modeTitle()+'模式'+(h>=0?' · '+eventName(h,G.value):'')+'</h3>'+
 (h>=0?'<p>'+ruleText(h)+'</p>':'')+((G?blood():warEnabled)?bloodRules:'')+
 (G?Object.entries(G.effects).map(([id,u])=>'<article><b>'+effectLabel(+id)+' · '+(catalog[id][3]===Infinity?duration(+id):'剩余 '+(u-G.world)+' 轮')+'</b><p>'+catalog[id][1]+'</p></article>').join(''):'')+
 modes.map((n,i)=>'<p><b>'+n+'</b>　'+schedule[i]+'</p>').join('')+
 (G&&active(23)?'<p><b>当前出牌顺序</b>　'+[G.cur,...rivals(G.cur)].map(label).join(' → ')+'</p>':'')+'<p>每轮的正常摸牌次数等于存活人数。跳过的座位不计，吃碰、杠后补牌、连营和额外摸牌也不计。新一轮在摸牌前结算。事件交换不触发吃碰杠胡。</p>'+
 '<p>每次切换都避开上一次的所有事件，隔一次后可再出现。双事件各不相同。限时效果持续到下次切换，风云为 5 轮，乱世为 3 轮。从首次切换起，所有符合当前局面条件的局中事件等概率抽取。普通、策略、强力、史诗仅表示分级。</p>'+
 [true,false].map(open=>(open?'<h3>开局大势 · 进入对局后揭晓</h3>':'<h3>局中事件</h3>')+
 catalog.map(([n,d,k],i)=>openingIds.includes(i)!==open?'':'<article><b>'+n+'</b>　<small>'+(open?'整局':tiers[k]+' · '+duration(i))+'</small><p>'+ruleText(i)+'</p></article>').join('')).join('')+'</div>';
}
function hud(){
 if(!G.mode)return blood()?btn('events','经典 · 血战　第 '+G.stage+' 局 〉','eventLine'):'';
 return btn('events','<b>'+modes[G.mode]+(blood()?' · 血战 '+G.stage+' 局':'')+' · 第 '+G.world+' 轮</b><span class="climate"><i>'+eventName(G.rule,G.value)+'</i>'+
 Object.entries(G.effects).map(([id,u])=>'<i>'+effectLabel(+id)+(u===Infinity?'':'（余'+(u-G.world)+'轮）')+'</i>').join('')+'</span><small>下一次切换事件　第 '+G.nextEvent+' 轮 〉</small>','eventLine');
}
let lastOmen;
function drum(e){
 if(lastOmen===e)return;
 lastOmen=e;
 if(!sound||!context)return;
 for(let i of [0,1]){
  const t=context.currentTime+i*.22,o=context.createOscillator(),g=context.createGain();
  o.frequency.setValueAtTime(i?142:198,t);o.frequency.exponentialRampToValueAtTime(46,t+.16);
  g.gain.setValueAtTime(.24,t);g.gain.exponentialRampToValueAtTime(.0001,t+.55);
  o.connect(g).connect(context.destination);o.start(t);o.stop(t+.56);
 }
}
function eventSheet(){
 const e=G.event,id=e.id,[n,d,k]=catalog[id];
 let sub=ruleText(id),content='',foot='',announce=G.phase==='announce';
 if(announce){
  drum(e);
  if(e.previous)content='<div class="priorEvent">上一事件　'+e.previous+'</div>';
  foot=btn('omen',G.pending===2?'结算第一件':e.previous?'结算第二件':'确定','primary');
 }else if(G.phase==='extraChoice'){
  sub='选择一项副技能，本局与主技能同时生效。';
  content='<div class="forms">'+e.choices.map(k=>btn('extra '+k,portrait(k)+'<span><b>'+HERO[k][0]+' · '+HERO[k][2]+'</b>'+HERO[k][5]+'</span>','formChoice')).join('')+'</div>';
 }else if(G.phase==='eventGive'){
  let m=e.n[0];
  sub=id===24?'任选一张手牌秘密保存，立即补摸一张。也可以放弃。':(id===6?'与对家「'+label(opposite(0))+'」交换':id===13?'各家混洗后随机分回':'洗回牌堆，换取等量新牌')+' · 从下方选择 '+m+' 张牌';
  if(id===0)sub='可弃置最多 '+m+' 张手牌，补摸等量的牌。不限花色。';
  content='<div class="offerPreview">'+seq(m).map(i=>e.sel[i]==null?'<i>'+(i+1)+'</i>':btn('tile '+e.sel[i],tile(mine().hand[e.sel[i]]))).join('')+'</div>';
 }else{
  sub='交换顺序　'+e.full.map(i=>i?label(i):'<b>你</b>').join(' → ');
  if(G.phase==='eventTarget')content=targets();
  else content='<div class="poolName">'+(id===16?'公共牌':label(e.target)+'的手牌')+' · 选一张换入</div><div class="pick market">'+exchangeOptions(0).map((t,i)=>btn('market '+i,tile(t),e.pick===i?'ordered':'','aria-pressed="'+(e.pick===i)+'"')).join('')+'</div>';
 }
 return '<div class="skillbox paper omens '+(announce?'scrollIn':'')+'">'+(announce?'<div class="flank">'+(e.openingPhase?(blood()?'第 '+G.stage+' 局 · 开局大势':'开局大势'):'第 '+G.world+' 轮 · '+tiers[k])+' · '+duration(id)+'</div>':'')+
 '<h2>'+eventName(id,e.value)+'</h2><p>'+sub+'</p>'+(content?'<div class="scroll">'+content+'</div>':'')+(foot?'<footer>'+foot+'</footer>':'')+'</div>';
}
function eventActions(){
 let e=G.event,msg='天下大势 · '+catalog[e.id][0],out='';
 if(G.phase==='eventGive'||G.phase==='eventExchange'){
  let give=G.phase==='eventGive',ready=give?e.sel.length===e.n[0]:e.sel.length&&e.pick>=0;
  msg=give?'已选 '+e.sel.length+' / '+e.n[0]+' 张':e.sel.length?'交出 '+name(mine().hand[e.sel[0]])+(e.pick<0?'，请选换入牌':'，换入 '+name(exchangeOptions(0)[e.pick])):'请点选一张手牌交出';
  out=(e.id===24?btn('skipVault','放弃藏牌','action'):'')+btn('eventSubmit',e.id===24?'确认藏牌':give?'确认交牌':'确认交换','action gold',ready?'':'disabled');
  if(e.id===0)out=btn('skipSwap','跳过','action')+btn('eventSubmit','确认换牌','action gold',e.sel.length?'':'disabled');
 }else if(G.phase==='eventTarget')msg='请选择交换对象';
 return '<div class="bar"><div class="msg">'+msg+'</div><div class="acts">'+merchantButton()+out+'</div></div>';
}
function shownCards(p){
 const visible=exposed(p);return visible.length?'<div class="openhand '+(active(25)?'allVisible':'')+'">'+row(visible)+'</div>':'';
}
const lastName=()=>active(11)&&!G.last.rob?'一张手牌':name(G.last.t);


function trickButton(){
 const p=mine(),ids=trickIds(p);
 if(!ids.length)return '';
 return btn('trick',p.bag?'锦囊 ×'+ids.length:'锦囊 · '+tactics[p.trick][0],'action'+(canTrick(p)?' gold':''));
}
function merchantButton(){
 const p=mine();
 if(!alive(0)||!skilled(p,21))return '';
 return btn('jujia','巨贾','action'+(canJujia(p)?' gold':''),G.keji?.id===21?'disabled':canJujia(p)?'title="查看并交换存牌"':'title="查看存牌"');
}
function guPicker(){
 const p=mine();
 return '<p class="showHelp">选三张手牌，再声明顺子或刻子。至少两张须与声明相符，被识破则弃三补三。</p>'+
 '<div class="resourceTiles guHand">'+p.hand.map((t,i)=>btn('guTile '+i,tile(t),'','aria-label="'+name(t)+'" aria-pressed="false"'+(banned(t)?' disabled':''))).join('')+'</div>'+
 '<p class="guPrompt" aria-live="polite">请选择三张手牌</p><div class="showOptions"></div>';
}
function pickGuTile(i){
 const p=mine(),buttons=Array.from(overlay.querySelectorAll('.guHand button'));
 if(!buttons[i]||buttons[i].disabled)return;
 const selected=buttons[i].getAttribute('aria-pressed')==='true';
 buttons[i].setAttribute('aria-pressed',String(!selected));
 const chosen=buttons.flatMap((el,j)=>el.getAttribute('aria-pressed')==='true'?[p.hand[j]]:[]);
 const options=openChoices(p).map((m,index)=>({m,index,rest:m.tiles.slice()})).filter(o=>
   chosen.every(t=>{const j=o.rest.indexOf(t);if(j<0)return false;o.rest.splice(j,1);return true}));
 buttons.forEach((el,j)=>el.disabled=el.getAttribute('aria-pressed')!=='true'&&!options.some(o=>o.rest.includes(p.hand[j])));
 const ready=chosen.length===3;
 overlay.querySelector('.guPrompt').textContent=ready?'选择要声明的牌组':'已选 '+chosen.length+' / 3 张 · 再次点选可取消';
 overlay.querySelector('.showOptions').innerHTML=ready?options.map(({m,index})=>
   btn('pickGroup '+index,'<span>'+row(m.declared)+'</span><b>'+(trueGroup(m)?'真牌':'冒充')+' · '+(m.type==='明刻'?'刻子':'顺子')+'</b>',
    'showOption','aria-pressed="false" aria-label="声明'+faces(m.declared)+'"')).join(''):'';
 const ok=overlay.querySelector('[data-do^="confirmGroup"]');
 ok.dataset.do='confirmGroup';ok.disabled=true;
 if(ready&&options.length===1)selectGroup(options[0].index);
}
function groupPicker(){
 const list=openChoices(mine());
 const help=active(0)?'本局禁'+suits[G.value]+'，该花色的顺子或刻子不能亮出。':'亮牌后不能拆回，针对暗手的技能无法换走这些牌。';
 const rule=!skilled(mine(),8)?'本回合限亮一组牌，亮牌不补牌。':
 G.phase==='fury'?'亮牌不限次数。先完成当前额外出牌，再追加一次摸打。':'亮牌不限次数，每组触发一次咆哮，额外摸打一张。';
 return '<p class="showHelp">'+rule+help+'</p>'+
 '<div class="showOptions">'+list.map((m,i)=>btn('pickGroup '+i,
 '<span>'+row(m.tiles)+'</span><b>'+(m.type==='明刻'?'刻子':'顺子')+skillLabel(m.skills)+'</b>',
 'showOption','aria-pressed="false" aria-label="'+m.type+' '+faces(m.tiles)+'"')).join('')+'</div>';
}
function selectGroup(i){
 const m=openChoices(mine())[i];
 if(!m)return;
 overlay.querySelectorAll('.showOption').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.do==='pickGroup '+i)));
 const ok=overlay.querySelector('[data-do^="confirmGroup"]');
 ok.dataset.do='confirmGroup '+i;ok.disabled=false;
}
function ruleText(i){
 if(i===21&&!G?.event)return catalog[i][1]+' 随机技能包括'+extraPool.map(id=>HERO[id][2]).join('、')+'。';
 if(i===22)return catalog[i][1]+' 可获得调兵、离间或整军。';
 if(i===0&&(G?blood():warEnabled))return '揭晓禁色后可弃置最多两张手牌并补摸等量的牌。亮牌按技能转化后判定，吃碰不能使用禁色原牌，仍可杠禁色牌。胡牌只检查技能转化后的暗手，已亮出的牌组不受影响。';
 return catalog[i][1];
}

function extraInfo(p){
 if(p.extra==null)return '';
 const h=HERO[p.extra];
 return '<div class="entry big">'+portrait(p.extra)+'<div><b>左右逢源 · '+h[0]+'的'+h[2]+'</b><p>'+h[5]+'</p><strong>本局持续'+(charges[p.extra]?' · '+chargeState(p,p.extra):p.extra===18?' · '+tianState(p):'')+(h[6]&&p.extraNext>p.round?' · 本轮已用':'')+'</strong></div></div>';
}
function effectLabel(id){
 if(id===19&&G.alias)return eventName(19,G.alias);
 if(id===23)return '顺水推舟 ↻';
 return catalog[id][0];
}
function resources(){
 const p=mine(),parts=[];
 if(active(17))parts.push('<div class="peek" aria-label="牌堆顶五张"><span>牌顶 ›</span>'+row(G.deck.slice(0,5))+'</div>');
 if(G.market?.length&&G.phase!=='drawChoice')parts.push('<div class="peek" aria-label="群雄逐鹿公共牌"><span>公共</span>'+row(G.market)+'</div>');
 return parts.length?'<div class="extras">'+parts.join('')+'</div>':'';
}
let picking=[],pickTarget=-1,chosenTrick;
function resourceContent(isVault){
 const p=mine(),id=chosenTrick,enabled=!isVault&&canTrick(p);
 const choices=(a,key)=>'<div class="resourceTiles">'+a.map((t,i)=>btn(key+' '+i,tile(t),'','aria-label="'+name(t)+'" aria-pressed="false"')).join('')+'</div>';
 let body='';
 if(isVault)body='<div class="vaultFace">秘密藏牌 '+tile(p.vault)+'</div><p>选择一张手牌与藏牌交换。可以反复交换，不会额外摸牌。</p>';
 else if(dialog==='deploy')body='<p>锦囊已消耗，可放弃换牌。</p><h3>选择换入的牌</h3>'+choices(G.deck.slice(0,5),'tacticTop');
 else{
   if(p.bag)body='<div class="tacticTabs">'+p.bag.map(k=>btn('chooseTrick '+k,tactics[k][0],k===id?'primary':'')).join('')+'</div>';
   body+='<p>'+tactics[id][1]+(id===0?'':' 发动后锦囊消失。')+'</p>';
   if(p.bag&&p.trickRound===p.round)return body+'<p class="dim">本回合已用过锦囊。</p>';
   if(!enabled)return body+'<p class="dim">在自己的摸牌后、正常出牌前可发动。</p>';
   if(id===0)return body+(availableWall()<5?'<p>含弃牌区仍不足五张，发动将流局。</p>':G.deck.length<5?'<p>发动后先将弃牌洗入牌堆。</p>':'');
   if(id===1)return body+'<div class="targets bagTargets">'+rivals(0).map(i=>btn('tacticAim '+i,portrait(identity(G.ps[i]))+label(i),'','aria-pressed="false"')).join('')+'</div>';
 }
 return body+'<h3>'+(isVault?'选择换出的手牌':'选择弃置的手牌')+'</h3>'+choices(p.hand,'bagTile');
}
function resourcePick(key,i){
 const p=mine(),vault=dialog==='vault';
 if(key==='skipDeploy'&&dialog==='deploy'){
   hideDialog();return pump();
 }
 if(key==='beginDeploy'&&dialog==='trick'&&chosenTrick===0){
   if(!beginDeploy(p)){hideDialog();return pump()}
   render();return showDialog('deploy');
 }
 if(key==='bagTile'){
   const n=!vault&&chosenTrick===2?3:1;
   if(picking.includes(i))picking=picking.filter(j=>j!==i);else if(n===1)picking=[i];else if(picking.length<n)picking.push(i);
 }else if(key==='tacticTop'||key==='tacticAim')pickTarget=i;
 else if(key==='commitBag'){
   if(vault&&canVault()&&picking.length===1){
     switchVault(p,picking[0]);showHints=false;
     if(G.phase==='react')prepare();
   }else if(dialog==='deploy'){
     if(!validOffer(p,picking,1)||!Number.isInteger(pickTarget)||pickTarget<0||pickTarget>=5)return;
     exchangeTrick(p,picking,pickTarget,0);
   }else if(!vault&&chosenTrick!==0)spendTrick(p,picking,pickTarget,chosenTrick);
   hideDialog();return pump();
 }else return;
 overlay.querySelectorAll('[aria-pressed]').forEach(el=>{
   const [action,k]=el.dataset.do.split(' ');
   el.setAttribute('aria-pressed',String(action==='bagTile'?picking.includes(+k):+k===pickTarget));
 });
 overlay.querySelector('[data-do="commitBag"]').disabled=!(vault?picking.length:chosenTrick===1?pickTarget>0:picking.length&&(chosenTrick===2||pickTarget>=0));
}
