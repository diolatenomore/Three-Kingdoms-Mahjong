const $=s=>document.querySelector(s);
const main=$('#main'),overlay=$('#overlay'),pop=$('#pop');
let selection=0,timer=null,dialog='',speed=1,sound=true,context,flashTimer,lastFlash,showHints=false;
function audio(kind='tap'){
 if(!sound)return;
 try{
   context??=new (window.AudioContext||window.webkitAudioContext)();
   if(context.state==='suspended')context.resume();
   let tones={tap:[620],tile:[990,685],skill:[440,660,880],start:[330,440,495,660],win:[440,554,660,880,1108],lose:[440,330,294]}[kind];
   tones.forEach((v,i)=>{
     let short=kind==='tap'||kind==='tile',time=context.currentTime+i*(short?.021:.105);
     const o=context.createOscillator(),g=context.createGain();
     o.type=short?'triangle':'sine';o.frequency.setValueAtTime(v,time);
     if(short)o.frequency.exponentialRampToValueAtTime(v*.62,time+.05);
     g.gain.setValueAtTime(.0001,time);g.gain.exponentialRampToValueAtTime(short?.065:.09,time+.005);g.gain.exponentialRampToValueAtTime(.0001,time+(short?.09:.52));
     o.connect(g).connect(context.destination);o.start(time);o.stop(time+.6);
   });
 }catch{}
}
function btn(action,content,cls='',extra=''){return `<button type="button" class="${cls}" data-do="${action}" ${extra}>${content}</button>`}
function tool(a,ic,txt){return btn(a,icon(ic)+'<span>'+txt+'</span>','tool','title="'+txt+'" aria-label="'+txt+'"')}
function tools(inGame){
 return `<div class="tools">${inGame?btn('speed',speed+'×','tool rate','title="电脑速度"')+btn('pile','弃牌区','tool pile')+tool('log','log','牌谱'):''}${tool('music',musicLevel?'music':'silent','音乐与语音')}${tool('sound',sound?'sound':'mute',sound?'音效':'音效关')}${tool('rules','book','玩法')}</div>`;
}
const portraitClass={
 0:'sunquan',1:'zhaoyun',3:'zhouyu',5:'zhugeliang',6:'machao',7:'lubu',10:'zhangliao',11:'luxun',12:'lumeng',13:'diaochan',14:'zuoci',
 15:'huangyueying',16:'liubei',17:'daqiao',18:'xiaoqiao',19:'huatuo',
 20:'liru',21:'mizhu',22:'yuji',23:'zhonghui',24:'xiahoudun',25:'dianwei',26:'lingcao',27:'zhenji',28:'zhouchu',29:'jianyong',30:'wanglang'
};
const portrait=(id,cls='')=>`<span class="portrait ${cls} ${portraitClass[id]||(id>=8?'more':'')}" style="--cx:${id%4};--cy:${(id>=8?id-8:id)>>2}"></span>`;
const faction=['吴','蜀','魏','群'];
// 只处理展示文字，保留出牌、确认等按钮的原操作。
function linkRuleTerms(root){
 if(!root||!/亮牌|拼点/.test(root.textContent))return;
 const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),matches=[];
 while(walker.nextNode()){
   const node=walker.currentNode;
   if(/亮牌|拼点/.test(node.data)&&!node.parentElement.closest('button,a'))matches.push(node);
 }
 for(const node of matches){
   const parts=node.data.split(/(亮牌|拼点)/);
   for(let i=1;i<parts.length;i+=2){
     const term=parts[i],key=term==='拼点'?'pindianRules':'groupRules';
     const link=document.createElement('a');
     link.href='#'+key;link.className='groupLink';link.dataset.do=key;
     link.title='查看玩法中的'+term+'说明';link.textContent=term;
     parts[i]=link;
   }
   node.replaceWith(...parts);
 }
}
function heroInfo(){
 const h=HERO[selection];
 return '<div><b>'+h[0]+' · '+h[2]+'</b><span class="stamp">'+h[3]+'技</span><small>'+h[4]+'</small></div><p>'+h[5]+'</p>';
}
function showHero(i){
 const tray=$('.gallery'),cards=tray.children;
 cards[selection].classList.remove('selected');
 cards[selection].setAttribute('aria-pressed','false');
 selection=i;
 const card=cards[i];
 card.classList.add('selected');card.setAttribute('aria-pressed','true');
 $('.detail').innerHTML=heroInfo();
 linkRuleTerms($('.detail'));
 const left=card.offsetLeft-9,right=card.offsetLeft+card.offsetWidth+9-tray.clientWidth;
 if(left<tray.scrollLeft)tray.scrollLeft=left;
 else if(right>tray.scrollLeft)tray.scrollLeft=right;
}
let rosterObserver;
function bindRoster(){
 const tray=$('.gallery'),bar=$('#rosterBar'),prev=$('[data-do="slide -1"]'),next=$('[data-do="slide 1"]');
 function sync(){
   const max=tray.scrollWidth-tray.clientWidth;
   bar.disabled=max===0;bar.max=max;bar.value=tray.scrollLeft;
   bar.style.setProperty('--thumb',Math.max(36,Math.round(bar.clientWidth*tray.clientWidth/tray.scrollWidth))+'px');
   prev.disabled=tray.scrollLeft<=1;next.disabled=tray.scrollLeft>=max-1;
 }
 tray.addEventListener('scroll',sync,{passive:true});
 tray.addEventListener('wheel',e=>{
   if(e.ctrlKey||e.shiftKey||Math.abs(e.deltaX)>=Math.abs(e.deltaY))return;
   const before=tray.scrollLeft;
   tray.scrollLeft+=e.deltaY*(e.deltaMode===1?32:e.deltaMode===2?tray.clientWidth:1);
   if(tray.scrollLeft!==before)e.preventDefault();
 },{passive:false});
 bar.addEventListener('input',()=>tray.scrollLeft=+bar.value);
 const filters=$('.factions').children;
 for(const button of filters)button.addEventListener('click',()=>{
   if(button.getAttribute('aria-pressed')==='true')return;
   for(const item of filters)item.setAttribute('aria-pressed',String(item===button));
   const name=button.dataset.faction;
   const ids=seq(HERO.length).filter(i=>{
     const visible=name==='全部'||HERO[i][1]===name;
     tray.children[i].hidden=!visible;
     return visible;
   });
   tray.setAttribute('aria-label',`选择武将，共 ${ids.length} 名`);
   tray.scrollLeft=0;
   if(!ids.includes(selection))stopVoice();
   showHero(ids.includes(selection)?selection:ids[0]);
   sync();
 });
 rosterObserver=new ResizeObserver(sync);rosterObserver.observe(tray);rosterObserver.observe(tray.children[0]);rosterObserver.observe(bar);
 sync();
}
function lobby(){
 stopVoice();clearAction();clearTableFlights();
 draft=null;
 G=null;clearTimeout(timer);hideDialog();lastFlash=null;pop.className='';
 main.className='lobby';
 main.innerHTML=`
 <header><div class="mode"><i class="logoTile">中</i> 2–4 人麻将 <i></i> 人机对局</div>${tools(false)}</header>
 <section class="home">
 <div class="mast"><h1>三国雀弈<span class="seal">胡<br>胜</span></h1>
 <div class="flank">群英点将</div></div>
 <div class="roster">
 <div class="factions" role="group" aria-label="按势力筛选武将">${['全部','魏','蜀','吴','群'].map((name,i)=>`<button type="button" data-faction="${name}" aria-pressed="${i===0}">${name}</button>`).join('')}</div>
 <div class="gallery" role="group" aria-label="选择武将，共 ${HERO.length} 名">${HERO.map(([n,f,s],i)=>btn('hero '+i,`${portrait(i)}
 <span class="shade"></span><span class="flag f${faction.indexOf(f)}">${f}</span>
 <span class="title"><b>${n}</b><span>${s}</span></span><i class="chosen">${icon('check')}</i>`,
 'card','aria-label="'+n+' '+s+'" aria-pressed="false"')).join('')}</div>
 <div class="scroller">${btn('slide -1','‹','','aria-label="向左滚动武将"')}<input id="rosterBar" type="range" aria-label="横向滚动武将列表" min="0" value="0">${btn('slide 1','›','','aria-label="向右滚动武将"')}</div></div>
 <div class="detail" aria-live="polite"></div>
 ${campaign()}
 <div class="launch">${btn('custom','自订对局','custom')}${btn('start','<i>◆</i> 开始对局 <i>◆</i>','primary start')}${tool('random','dice','随机选将')}</div>
 </section>`;
 showHero(selection);bindRoster();
}
function discardPile(){
 const total=G.pile.length,visible=G.pileCover??total,hidden=total-visible;
 if(!total)return '<p>弃牌区暂无牌</p><p>余牌不足时，弃牌区的牌会洗入牌堆。</p>';
 const counts=count(G.pile.slice(0,visible));
 const items=counts.map((n,t)=>n?'<span>'+tile(t)+' × '+n+'</span>':'').join('');
 return '<p>非打出的牌 · 当前共 '+total+' 张，余牌不足时洗入牌堆。</p><div class="outs pileTiles">'+items+
   (hidden?'<span title="扣牌">'+backTile()+' × '+hidden+'</span>':'')+'</div>';
}
const seatNames=['你','右家','对家','左家'];
const windAt=(i,dealer)=>'东南西北'[(i-dealer+4)%4];
// 自订阵容以 null 保留空位，以 -1 标记开局时再抽取的随机武将。
let draft=null,matchSetup=null;
function customTable(){
 stopVoice();rosterObserver?.disconnect();
 draft={dealer:0,ids:[selection,null,null,null]};
 main.className='game setup';
 main.innerHTML=`<header>${tool('home','leave','返回选将')}<b>自订对局</b>${tools(false)}</header>
 <section class="table"><div class="inlay"></div><div class="lineup"></div></section>`;
 renderLineup();
}
function setupSeat(id,i){
 const pos=seatNames[i],dealer=draft.dealer===i,wind=windAt(i,draft.dealer);
 const open='editSeat '+i;
 let content;
 if(id==null){
   content=btn(open,'<span>＋</span>'+pos,'vacant','aria-label="'+pos+'添加武将"');
 }else{
   const name=id===-1?'随机武将':HERO[id][0];
   const face=id===-1?'<span class="portrait dice">'+icon('dice')+'</span>':portrait(id);
   content=btn(open,face+'<b>'+name+'</b>'+(i?'':'<i>你</i>'),'seated','aria-label="'+pos+'更换武将，当前'+name+'"')+
     (i?btn('removeSeat '+i,icon('close'),'unseat','aria-label="移除'+pos+'武将" title="移除武将"'):'')+
     btn('dealer '+i,dealer?'东 · 庄家':wind+' · 设为庄家','windPick',dealer?'disabled':'aria-label="设'+pos+'为庄家"');
 }
 return '<div class="place place'+i+'">'+content+'</div>';
}
function renderLineup(){
 const n=draft.ids.filter(id=>id!=null).length;
 $('.lineup').innerHTML='<div class="matchOptions">'+modeButtons()+warSwitch()+'</div>'+draft.ids.map(setupSeat).join('')+`
 <div class="readyTable"><b aria-live="polite">${modeTitle()} · ${n} / 4 人</b>
 ${btn('customStart','开始对局','primary',n<2?'disabled':'')}
 <small>${n<2?'点击 ＋ 添加对手':'点击头像更换武将'}</small></div>`;
}
function editSeat(i){
 const choices=HERO.map(([name,,skill],id)=>draft.ids.includes(id)?'':
   btn('seatHero '+i+' '+id,portrait(id)+'<span>'+name+'<small>'+skill+'</small></span>','','title="'+HERO[id][5]+'"')).join('');
 $('.lineup').inert=true;
 $('.table').insertAdjacentHTML('beforeend',`
 <div class="pickShade" data-do="cancelSeat ${i}"></div>
 <section class="seatPicker" aria-label="选择武将">
  <div><b>${seatNames[i]} · 选择武将</b>
  ${i?btn('seatHero '+i+' -1',icon('dice')+'随机武将','rollSeat','title="开局时从未上场的武将中随机选择"'):''}
  ${btn('cancelSeat '+i,'取消')}</div><div class="candidates">${choices}</div>
 </section>`);
 $('.seatPicker button').focus({preventScroll:true});
}
function closePicker(i){
 $('.pickShade')?.remove();$('.seatPicker')?.remove();
 $('.lineup').inert=false;
 $('[data-do="editSeat '+i+'"]').focus({preventScroll:true});
}
function configure(key,i,id){
 if(key==='customStart'){
   if(draft.ids.slice(1).some(id=>id!=null))start(draft);
   return;
 }
 if(key==='editSeat')return editSeat(i);
 if(key==='cancelSeat')return closePicker(i);
 if(key==='seatHero'){
   if(id===-1 && !i)return;
   if(id!==-1 && (!HERO[id]||draft.ids.includes(id)))return;
   draft.ids[i]=id;
 }else if(key==='removeSeat'&&i){
   draft.ids[i]=null;
   if(draft.dealer===i)draft.dealer=0;
 }else if(key==='dealer'&&draft.ids[i]!=null)draft.dealer=i;
 else return;
 renderLineup();closePicker(i);
}
function start(setup=null){
 stopVoice();clearAction();clearTableFlights();unlockVoice();
 rosterObserver?.disconnect();rosterObserver=null;
 clearTimeout(timer);hideDialog();lastFlash=null;showHints=false;
 matchSetup=setup;draft=null;
 let ids=null;
 if(setup){
   const pool=shuffle(seq(HERO.length).filter(id=>!setup.ids.includes(id)));
   ids=setup.ids.map(id=>id===-1?pool.pop():id);
   selection=ids[0];
 }
 init(selection,ids,mode,mode?opening():{id:-1},setup?.dealer,warEnabled);
 if(mode)showOpening();
 audio('start');pump();
}

const assaultPicks=new Map();
function assaultOptions(){
 assaultPicks.clear();
 return '<p>先选自己的一组副露，再任选对手，每家至多一组。每组补摸三张。</p>'+
 [0,...rivals(0)].map(i=>{
   const q=G.ps[i];
   if(!q.melds.length)return '';
   return '<div class="assaultRow"><b>'+portrait(identity(q))+label(i)+'</b><div>'+
     q.melds.map((m,j)=>btn('assaultPick '+i+' '+j,'<span>'+row(m.tiles)+'</span><b>'+m.type+'</b>','showOption',
       'aria-label="'+label(i)+' '+m.type+' '+faces(m.tiles)+'" aria-pressed="false"'+(i?' disabled':''))).join('')+'</div></div>';
 }).join('');
}
function assaultPick(i,j){
 if(assaultPicks.get(i)===j)assaultPicks.delete(i);
 else assaultPicks.set(i,j);
 const ready=assaultPicks.has(0);
 if(!ready)assaultPicks.clear();
 for(const button of overlay.querySelectorAll('.assaultRow button')){
   const [,seat,index]=button.dataset.do.split(' ').map(Number);
   button.disabled=!!seat&&!ready;
   button.setAttribute('aria-pressed',assaultPicks.get(seat)===index);
 }
 const confirm=overlay.querySelector('[data-do="assaultConfirm"]');
 confirm.disabled=!ready;
 confirm.textContent=!ready?'确认强袭':assaultPicks.size===1?'仅弃自己一组':'强袭 '+(assaultPicks.size-1)+' 家';
}
const formRule='从自己的第二次正常摸牌起，若上回合未主动使用借来的技能，摸牌前可改选。';
function formInfo(p){
 if(p.hero!==14||p.id===14)return '';
 let text=formRule;
 if(active(4)||active(10))text='当前事件期间暂停改选。';
 else if(p.formUsed)text='本回合已主动使用「'+HERO[p.id][2]+'」，下回合不能改选。';
 else if(p.formLocked)text='上回合主动使用了「'+HERO[p.id][2]+'」，本回合不能改选。';
 if(blood())text+=' 重铸剩余 '+(p.formRecasts||0)+' 次，每小局结束增加一次，可累积。';
 return '<p><b>化身</b>　'+text+'</p>';
}
function showDialog(type,arg){
 clearTimeout(timer);dialog=type;
 let title='',body='',foot='';
 if(type==='jujia'){
   const cards=mine().jujia||[];
   title='巨贾 · 存牌';
   body=cards.length?'<div class="vaultFace">'+row(cards)+'</div><p>轮到你出牌时可与手牌交换。</p>':'本局没有存牌。';
   foot=btn('close','返回牌桌','primary');
 }else if(type==='vault'||type==='trick'||type==='deploy'){
   const vault=type==='vault';
   picking=[];pickTarget=-1;
   if(type==='deploy')chosenTrick=0;
   else if(!vault)chosenTrick=arg??trickIds(mine())[0];
   title=vault?'暗度陈仓':mine().bag?'锦囊满袖':'锦囊 · '+tactics[chosenTrick][0];
   body=resourceContent(vault);
   if(type==='deploy'){title='调兵 · 已发动';foot=btn('skipDeploy','放弃换牌')+btn('commitBag','确认换牌','primary','disabled')}
   else if(!vault&&chosenTrick===0&&canTrick(mine()))foot=btn('close','取消')+btn('beginDeploy','发动调兵','primary');
   else if(vault||canTrick(mine()))foot=btn('close','取消')+btn('commitBag',vault?'确认交换':'使用锦囊','primary','disabled');
 }else if(type==='qiangxi'){
   title='强袭 · 选择副露';body=assaultOptions();
   foot=btn('close','取消')+btn('assaultConfirm','确认强袭','primary','disabled');
 }else if(type==='claims'){
   const action=G.choices[arg].type;
   title=action+' '+name(G.last.t)+' · 选择手牌';
   body='<div class="showOptions">'+G.choices.map((o,i)=>o.type!==action?'':btn('claim '+i,
     '<span>'+row(o.need)+'</span><b>'+action+skillLabel(o.skills)+'</b>','showOption',
     'aria-label="'+action+' '+faces(o.need)+'"')).join('')+'</div>';
   foot=btn('close','返回');
 }else if(type==='groups'){
   const gu=canGuhuo(mine());
   title=gu?'蛊惑 · 第 '+((mine().opened||0)+1)+' 次':'亮牌';
   body=gu?guPicker():groupPicker();
   foot=btn('close','取消')+btn('confirmGroup',gu?'确认声明':'确认亮牌','primary','disabled');
 }else if(type==='events'){title='天下大势 · 事件簿';body=eventGuide()}else if(type==='music'){
   title='音乐与语音';
   body=`<div class="mixer">
    <div><label for="volume">江上弈 · 背景音乐　<b id="percent">${musicLevel}%</b></label>${btn('muteSong',musicLevel?'关闭音乐':'开启音乐','','id="muteSong"')}</div>
    <input type="range" id="volume" min="0" max="100" value="${musicLevel}">
    <div><label for="voiceVolume">武将语音　<b id="voicePercent">${voiceLevel}%</b></label>${btn('muteVoice',voiceLevel?'关闭语音':'开启语音','','id="muteVoice"')}</div>
    <input type="range" id="voiceVolume" min="0" max="100" value="${voiceLevel}">
    <p class="dim">点击武将卡可试听台词。吃、碰、亮牌和胡的喊声共用语音音量。扬声器控制牌桌音效。</p></div>`;
   foot=btn('close','完成','primary');
 }else if(type==='rules'){
   title='对局玩法';
   body=`<div class="rules">
   <h3>开局与座位 · 两至四人</h3>
   <p>直接开始为四人局，随机坐庄。自订对局时，点击空位的 ＋ 添加一至三名电脑，点头像换将，点 × 移除。随机武将在开局时抽取，全场不重复。你默认坐庄，也可以指定其他人坐庄。</p>
   <p>共 136 张牌，每家 13 张，庄家先摸。你在下方，通常按右家、对家、左家的顺序轮转，跳过空位。</p>
   <h3>怎样胡牌</h3>
   <p>凑齐四组面子和一对雀头即可胡牌，无番数限制。面子包括同花色连续三张、三张相同牌或已开的杠。七对（四张一样算两对）、十三幺也能胡。支持自摸、点炮、抢加杠与一炮多响，最后一张仍可胡。余牌不足时，先把弃牌区的牌洗入牌堆，仍不够才流局。</p>
   <div class="example">${[[0,1,2],[13,13,13],[21,22,23],[31,31,31],[27,27]].map(a=>'<span>'+row(a)+'</span>').join('')}</div>
   <h3>操作与响应</h3>
   <p>点手牌选中，再点同一张或点「出牌」打出。也可用左右方向键选牌，按回车出牌。</p>
   <p>点「建议」查看推荐出牌。点开听牌提示可查看所有能胡的牌。选中一张手牌，可预览打出它后能胡哪些牌。</p>
   <p>只能吃上家打出的牌，空位和已淘汰的玩家跳过不计。任意对手打出的牌都可以碰、杠或胡。多人响应时，胡优先，其次是碰和杠，最后是吃。点「过」放弃响应。</p>
   <p>吃、碰后直接出牌，杠后补摸一张。暗杠也会亮出牌面。</p>
   <h3>对局模式</h3>
   ${modes.map((name,i)=>`<p><b>${name}</b>　${schedule[i]}</p>`).join("")}
   ${btn('events','查看事件簿 · '+catalog.length+' 种大势','primary')}
   ${bloodRules}
   <h3 id="groupRules" tabindex="-1">亮牌</h3>
   <p>轮到你出牌时，点击「亮牌」，选一组顺子或刻子并确认。用武将技能组成的牌组也可以亮出。每回合限一次。</p>
   <p><b>亮牌可以保护已经成组的手牌。</b>例如，周瑜的「反间」能换走你的手牌，张辽的「突袭」能抽走你的手牌。提前亮出顺子或刻子，就能防止这些技能拆散这组牌。只交换手牌的事件也不会动到它。</p>
   <h3 id="pindianRules" tabindex="-1">拼点</h3>
   <p>拼点时，双方须各有至少三张手牌。各自暗选三张，锁定后同时公开。万、筒、条按牌面数字计点，风牌和三元牌每张计 0.5 点。点击「建议」可快速计算最大点数。</p>
   <p>舌战群儒不设爆点上限，各家按点数从高到低选回三张，同点从庄家起按行牌顺序选。</p>
   <p>普通拼点超过 ${pindianLimit} 点就爆点。自己没爆，且对方爆点或点数比自己低，才算赢。同点或双方都爆，双方都没赢。拼点牌仍属原手牌，随后按发起的技能结算。</p>
   <h3 id="pileRules" tabindex="-1">弃牌区</h3>
   <p>每家打出的牌都放在自己的<b>牌河</b>里，被吃、碰或杠走后归入对方的牌组。</p>
   <p><b>弃牌区</b>由所有人共用，存放因技能或事件弃置的牌。这些牌不能被吃、碰、杠或胡。点牌桌上方的「弃牌区」可查看当前弃牌。</p>
   <p><b>回洗与流局</b>　摸牌、补牌或翻牌时，若牌堆张数不足，弃牌区的所有牌（包括扣牌）会与余牌一起洗匀。先弃后补时，刚弃置的牌也会参与回洗。牌河和公共牌保持不动。洗后仍不足才流局。</p>
   <h3>锦囊</h3>
   <p>摸牌后、出牌前，点击技能栏的「锦囊」即可选择发动。每份锦囊只能使用一次。</p>
   ${tactics.map(([name,desc])=>`<p><b>${name}</b>　${desc}</p>`).join('')}
   <h3>武将技能</h3>
   ${HERO.map((h,i)=>`<div class="entry">${portrait(i)}<div><b>${h[0]} · ${h[2]}　${h[4]}</b><p>${h[5]}</p></div></div>`).join('')}</div>`;
 }else if(type==='detail'){
   const p=G.ps[arg],h=HERO[p.id];title=who(p)+' · '+h[2];
   body=`<div class="entry big">${portrait(identity(p))}<div><b>${h[3]}技　${h[4]}</b><p>${h[5]}</p><strong>${skillState(p)}</strong></div></div>
    ${formInfo(p)}
    ${extraInfo(p)}${shownCards(p)?'<h3>公开手牌</h3>'+shownCards(p):''}<h3>已亮出的牌组</h3>${melds(p)||'暂无'}<h3>牌河</h3><div class="tiles">${riverHTML(p)||'暂无'}</div>`;
 }else if(type==='leave'){
   title='返回选将？';body='当前牌局会结束，本局进度不会保留。';foot=btn('close','继续对局')+btn('home','返回选将','primary');
 }else if(type==='pile'){
   title='弃牌区';body=discardPile();
 }else if(type==='log'){
   title='本局牌谱';body='<div class="logs">'+G.log.map((s,i)=>'<p><small>'+(G.log.length-i)+'</small>'+s+'</p>').join('')+'</div>';
 }else if(type==='outs'){
   const waits=waitingTiles();
   title=(G.selected>=0?'打出'+name(mine().hand[G.selected])+'后 · ':'')+'可胡的牌';
   body='<div class="outs">'+waits.map(t=>'<span>'+tile(t)+name(t)+'</span>').join('')+'</div>';
 }
 overlay.innerHTML=`<div class="dialog paper" role="dialog" aria-modal="true">${type==='deploy'?'':btn('close',icon('close'),'close','aria-label="关闭"')}<h2>${title}</h2><div class="scroll">${body}</div>${foot?'<footer>'+foot+'</footer>':''}</div>`;
 if(type!=='rules')linkRuleTerms(overlay);
 main.inert=pop.inert=true;overlay.hidden=false;overlay.querySelector(type==='deploy'?'[data-do^="tacticTop "]':'.close').focus({preventScroll:true});
}
function hideDialog(){main.inert=pop.inert=false;dialog='';overlay.hidden=true;overlay.innerHTML=''}
// 暂存原弹窗节点，返回时保留已选的牌组和阅读位置。
const helpTrail=[];
function openRuleSection(link){
 helpTrail.push({dialog,view:overlay.firstElementChild,top:overlay.querySelector('.scroll')?.scrollTop,link});
 showDialog('rules');
 const heading=$('#'+link.dataset.do);
 heading.focus({preventScroll:true});
 heading.scrollIntoView({block:'start'});
}
function closeDialog(){
 const previous=helpTrail.pop();
 if(!previous){hideDialog();return pump()}
 if(previous.view){
   dialog=previous.dialog;
   overlay.replaceChildren(previous.view);
   overlay.querySelector('.scroll').scrollTop=previous.top;
 }else{
   hideDialog();
   pump(true);
 }
 previous.link.focus({preventScroll:true});
}
function chargeState(p,id){
 const {key,limit}=charges[id];
 return p[key]+'/'+limit+' 点';
}
function tianState(p){
 return p.tian==null?'待指定':suitNames[p.tian.suit]+(p.tian.wait?' · 冷却 '+p.tian.wait+' 回合':' · 可切换');
}
function skillState(p){
 if(p.id===5&&!cooldown(p))return starCount(p)?'可看 '+starCount(p)+' 张':'本轮跳过';
 if(p.id===21)return p.jujia?'额外 '+p.jujia.length+' 张':'未获牌';
 if(p.id===22)return p.guFailed?'本回合已被识破':'已用 '+(p.opened||0)+'/2';
 if(p.id===18)return tianState(p);
 if(p.id===8)return '不限次';
 if(p.id===-1)return '整局';
 if(charges[p.id])return chargeState(p,p.id);
 if(p.id===11)return p===actor()&&G.streak?'连发 '+G.streak+' 次':'不限次';

 if(p.map)return mapping(p.map);
 if(!HERO[p.id][6])return p.id===1?'待指定':'常驻';
 return cooldown(p)?'本轮已用':'可用';
}
function melds(p){
 if(!p.melds.length)return '';
 return '<div class="melds">'+p.melds.map(m=>`<span class="${['明刻','明顺'].includes(m.type)?'declared':''}" title="${m.type}${skillLabel(m.skills)} · ${m.declared?'蛊惑 · 声明'+faces(m.declared)+' · 实牌':''}${faces(m.tiles)}">${row(m.tiles)}</span>`).join('')+'</div>';
}
function seat(i){
 if(!occupied(i))return '';
 const p=G.ps[i],h=HERO[p.id];
 const badge=btn('info '+i,`${portrait(identity(p))}<span class="bio"><b>${who(p)}${G.dealer===i?'<i>庄</i>':''}</b><small>${alive(i)?p.extra!=null?h[2]+" ＋ "+HERO[p.extra][2]:h[2]+" · "+skillState(p):"已淘汰"}</small>${health(p)}</span>`,'badge'+(alive(i)?'':' defeated'),'title="查看'+who(p)+'技能与弃牌"');
 if(!i)return badge;
 return `<div class="seat s${i} ${G.phase==='return'&&G.target===i?'recipient':G.cur===i?'active':''}">${badge}<div class="rack">${shownCards(p)}<div class="backs" aria-label="${p.hand.length} 张暗手">${'<i></i>'.repeat(p.hand.length)}</div>${melds(p)}</div></div>`;
}
function flash(){
 if(moving){lastFlash=G.effect;return}
 let f=G.effect;
 if(offerPhase()||G.gu||G.luoshen||G.pindian){lastFlash=f;pop.className='';return}
 if(!f||lastFlash===f||G.phase==='end')return;
 lastFlash=f;clearTimeout(flashTimer);
 if(shownVoice&&HERO[shownVoice.id][2]===f.text&&shownVoice.hero===identity(G.ps[f.i])){
   pop.className='';audio('skill');return;
 }
 pop.innerHTML=portrait(identity(G.ps[f.i]))+'<span>'+who(G.ps[f.i])+' · <b>'+f.text+'</b></span>';
 linkRuleTerms(pop);
 pop.className='';void pop.offsetWidth;pop.className='show';
 audio('skill');flashTimer=setTimeout(()=>pop.className='',1120);
}
function river(p,i){
 if(!occupied(i))return '';
 const size=p.river.length;
 return `<div class="river r${i} ${size>21?'dense':''}">${p.river.map((t,j)=>!visibleRiver(p,j)?backTile():tile(t,G.recent===i&&j===size-1?'hot':'')).join('')}</div>`;
}
function center(){
 return `<div class="field">${G.ps.map(river).join('')}<div class="compass"><span>余牌</span><b>${G.deck.length}</b>${seq(4).filter(occupied).map(i=>'<i class="wind w'+i+(G.cur===i?' lit':'')+'">'+windAt(i,G.dealer)+'</i>').join('')}</div></div>`;
}
function myTiles(){
 let p=mine(),k=G.keji,pick=myPindian(),seen=exposed(p).slice(),swap=['swap','dujin','luoshen','chuhaiDiscard','raosheDiscard'].includes(G.phase)&&!G.cur,raiding=G.phase==='return',newTiles=[...(G.changed||[])];
 return p.hand.map((t,i)=>{
   if(k)t=k.cards[k.hand[i]];
   let selected=pick?pick.indices.includes(i):G.event?G.event.sel.includes(i):offerPhase()?G.offers.includes(i):swap?G.swaps.includes(i):G.selected===i,x=mapped(p,t);
   let recent=newTiles.indexOf(t);if(recent>=0)newTiles.splice(recent,1);
   let publiclyKnown=active(25)||(!k||k.hand[i]>=k.n)&&seen.includes(t);if(publiclyKnown)remove(seen,t);
   let tag=lucky(t)?'祥瑞':banned(x)?'禁胡':t!==x?'→'+name(x):skilled(p,2)&&x===31?'赖子':'';
   if(raiding&&i===p.hand.length-1)tag='抽到';
   let drawn=!k&&((G.drawn&&G.cur===0)||['giftReturn','guBottom'].includes(G.phase))&&i===p.hand.length-1;
   const style=k?' kejiHand'+(k.pick===k.hand[i]?' picked':''):'';
   const key=k?'data-key="'+k.hand[i]+'" ':'';
   const received=k?k.hand[i]<k.n:G.received?.has(i)||recent>=0;
   if(k)selected=k.pick===k.hand[i];
   return btn('tile '+i,tile(t,'',tag),'handtile'+style+(publiclyKnown?' seen':'')+(selected&&!k?' raised':'')+(drawn?' drawn':'')+(raiding&&i===p.hand.length-1?' taken':'')+(received?' received':''),key+'aria-label="'+name(t)+(tag?' '+tag:'')+'" aria-pressed="'+selected+'"');
 }).join('');
}
function waitingTiles(){
 const p=mine(),sel=G.selected;
 let hand=p.hand;
 if(!G.cur&&G.phase==='turn'){
   if(sel>=0)hand=without(hand,sel);
   else if(G.drawn&&!winning(p))hand=hand.slice(0,-1);
 }
 if(hand.length+3*p.melds.length!==13||shanten(p,hand)!==0)return [];
 const held=count(p.hand.concat(p.melds.flatMap(m=>m.tiles)));
 return types.filter(t=>held[t]<(blood()?G.supply[t]:4)&&winning(p,hand.concat(t)));
}
function status(){
 if(!alive(0))return '<span class="forecast">已淘汰 · 观战中</span>';
 if(G.event)return '<span class="forecast">事件结算中</span>';
 if(G.pindian||G.chuhai||G.qiaoshui||G.raoshe)return '';
 if(G.phase==='dujin')return '<span class="forecast">多摸 '+mine().melds.length+' 张 · 弃完再出牌</span>';
 if(G.phase==='luoshenJudge'&&!G.cur)return '<span class="forecast">结束后须弃置等量手牌</span>';
 if(G.luoshen&&!G.cur)return '<span class="forecast">从全部手牌中选 '+G.luoshen.got.length+' 张弃置</span>';
 if(offerPhase())return '<span class="forecast">已选 '+G.offers.length+' / '+offerCount()+' 张</span>';
 if(G.phase==='fury'&&!G.cur||G.last?.fury&&!G.cur)return '<span class="forecast">咆哮 · 多打一张</span>';
 if(G.phase==='return')return '<span class="forecast">抽到 · '+name(mine().hand.at(-1))+'</span>';
 if(G.phase==='giftReturn')return '<span class="forecast">交接手牌</span>';
 if(G.gu||['end','map','tian','form','swap','kejiCost','keji'].includes(G.phase))return '';
 const waits=waitingTiles();
 if(!waits.length)return '';
 const label=(G.selected>=0?'打'+name(mine().hand[G.selected])+'后':'')+'可胡 '+faces(waits);
 return btn('outs','<span>'+label+'</span> 〉','forecast waits','title="'+label+'"');
}
function groupAction(p){
 let out=openChoices(p).length?btn('groups',canGuhuo(p)?'亮牌·蛊惑 ×'+(2-(p.opened||0)):'亮牌','action gold','title="保护暗手中的顺子或刻子"'):'';
 if(canRefresh(p))out+=btn('refresh',catalog[G.rule][0]+(G.rewards>1?' ×'+G.rewards:''),'action gold',G.selected<0?'disabled':'title="弃置所选手牌并补摸一张"');
 return out;
}
function actions(){
 if(G.event)return eventActions();
 if(!alive(0))return '<div class="bar"><div class="msg">观战 · '+who(actor())+' 正在行动</div><div class="acts">'+btn('leave','退出观战','action')+'</div></div>';
 let p=mine(),sel=G.selected,text='',out='',phase=G.phase;
 if(phase==='end')return '';
 if(duelPickId())text=HERO[duelPickId()][2]+' · 选择拼点对手';
 else if(phase==='qiaoshuiSwap')text='巧说 · 拖动换牌';
 else if(phase==='raosheChoice')text='饶舌 · 请选择一项';
 else if(phase==='pindian'){
   const n=myPindian().indices.length;
   text='拼点 · 已选 '+n+' / 3 张';
   out=btn('pindianHint','建议','action')+btn('pindianLock','锁定拼点','action gold',n===3?'':'disabled');
 }else if(phase==='pindianReveal')text=G.pindian.group?'舌战群儒 · 已亮牌':'拼点 · 双方已亮牌';
 else if(phase==='debatePick')text='舌战群儒 · 选回三张';
 else if(phase==='chuhaiPenalty')text='除害 · 选择弃牌类型';
 else if(phase==='chuhaiType')text='除害 · 指定要检索的牌类';
 else if(phase==='ganglie')text='刚烈 · 选择要弃置的牌';
 else if(phase==='luoshenJudge')text=G.cur?who(actor())+'正在判定…':'洛神 · 请选择结束或继续判定';
 else if(phase==='luoshen'&&G.cur)text=who(actor())+'正在选择弃牌…';
 else if(['dujin','luoshen','chuhaiDiscard','raosheDiscard'].includes(phase)){
   const n=G.raoshe?.got?.length??G.chuhai?.got.length??G.luoshen?.got.length??p.melds.length;
   text=(G.raoshe?'饶舌':G.chuhai?'除害':G.luoshen?'洛神':'独进')+' · 已选 '+G.swaps.length+' / '+n+' 张';
   out=btn(phase+'Hint','建议','action')+btn(phase+'Confirm','确认弃置','action gold',G.swaps.length===n?'':'disabled');
 }else if(phase==='guBottom'){
   text=sel>=0?'已选 '+name(p.hand[sel]):'摸到 '+name(p.hand.at(-1))+' · 请选择一张牌';
   out=btn('guReply','确认弃置','action gold',sel<0?'disabled':'');
 }else if(phase==='quanjiPick')text='权计 · 查看后可不换';
 else if(offerPhase()){
   const n=offerCount(),ready=G.offers.length===n;
   text='反间 · 选择展示的手牌';
   out=mine().hand.length===n&&!ready?btn('allOffers','全选','action'):btn('clearOffers','重选','action',G.offers.length?'':'disabled');
   out+=btn('confirmOffer','确认展示','action gold',ready?'':'disabled');
 }else if(G.gu)text=phase==='guVote'?'蛊惑 · 请决定是否质疑':phase==='guPick'?'蛊惑 · 请选择弃牌':'蛊惑 · 已翻牌';
 else if(phase==='raidPick'){
   text='突袭 · 指定一名对手';
 }else if(phase==='fury'&&!G.cur){
   text=G.fury.pending?'咆哮 · 先出一张，再摸打 '+G.fury.pending+' 次':'咆哮 · 先额外打出一张牌';
   out=btn('hint','建议','action')+groupAction(p)+btn('play','额外出牌','action gold',sel<0?'disabled':'');
 }else if(phase==='redirect'){
   text='仁德 · 选择点炮者';
 }else if(phase==='return'||phase==='giftReturn'){
   let raid=phase==='return';
   if(raid){
     if(canRaidWin())out=btn('raidWin','胡','action win');
     const place=['右家','对家','左家'][G.target-1];
     text='交给'+place+' · '+label(G.target)+(sel<0?'　请选择一张牌':'　'+name(p.hand[sel]));
   }else text='仁德收到 '+name(p.hand.at(-1))+' · 选一张弃置';
   if(!raid&&canGiftWin()){text='仁德 · 可胡 '+name(p.hand.at(-1))+' 或选牌弃置';out=btn('giftWin','胡','action win')}
   out+=btn('returnConfirm',raid?'交还并摸牌':'确认弃置','action gold',sel<0?'disabled':'');
 }else if(phase==='turn'&&!G.cur){
   text=G.source==='副露'?'请选择一张手牌打出':G.source==='克己'?'克己完成，请出牌':G.source==='制衡'?'换牌完成，请出牌':G.source==='咆哮'?'咆哮 · 正常出牌':G.source==='破釜沉舟'&&!G.drawn?'破釜沉舟 · 额外出牌':G.drawn?G.source+' · '+name(p.hand.at(-1)):'请选择手牌继续操作';
   if(sel<0)text+=canRefresh(p)?'<small>点选手牌后可换牌或打出</small>':'<small>点选手牌，再点一次打出</small>';
   else text=showHints?'建议打出 '+name(p.hand[sel]):'已选 '+name(p.hand[sel]);
   out=btn('hint',icon('tip')+'建议','action','title="推荐出牌"');
   if(skilled(p,18)&&G.normalDraw)out+=btn('switchTian','天香'+(p.tian.wait?' '+p.tian.wait:'·'+suits[p.tian.suit]),'action gold',canSwitchTian(p)?'title="切换花色"':'disabled title="'+tianState(p)+'"');
   out+=groupAction(p);
   for(const id of pindianSkills)if(canDuel(p,id))out+=btn(duelKeys[id],HERO[id][2],'action gold');
   if(canQuanji(p))out+=btn('quanji','权计','action gold');
   if(canLuoshen(p))out+=btn('luoshen','洛神','action gold');
   if(canQiangxi(p))out+=btn('qiangxi','强袭','action gold');
   if(canFencheng(p))out+=btn('fencheng','焚城','action gold','title="消耗 '+charges[20].cost+' 点蓄力，弃置其他角色的全部副露"');
   if(canSwap(p))out+=btn('swap',HERO[swapID(p)][2],'action gold');
   if(canBluff(p))out+=btn('bluff','反间','action gold',sel<0?'disabled':'');
   if(canChain(p,p.hand[sel]))out+=btn('chain','连营','action gold');
   if(canGift(p))out+=btn('gift','仁德','action gold',sel<0?'disabled':'');
   out+=kongs(p).map((o,k)=>btn('kong '+k,o.type+' '+name(o.t),'action gold')).join('');
   out+=btn('play',canChain(p,p.hand[sel])?'仅出牌':'出牌','action strong',sel<0?'disabled':'');
   if(G.source!=='副露'&&winning(p))out+=btn('hu','胡牌','action win');
 }else if(phase==='tian'){
   text='天香 · '+(p.tian==null?'指定':'切换')+'花色';
 }else if(phase==='kejiCost'){
   text='克己 · 选择消耗的蓄力点';
 }else if(phase==='keji'){
   text=G.keji.pick!=null?(G.order.includes(G.keji.pick)?'请选择手牌':'请选择上方的牌'):'也可依次点选两张牌';
   out=btn('resetKeji','恢复原样','action')+btn('finishKeji','确认','action gold');
 }else if(phase==='swap'){
   let max=swapLimit(p);
   text=HERO[swapID(p)][2]+' · 选择弃置的牌 '+G.swaps.length+' / '+max;
   out=btn('cancelSwap','取消','action')+btn('exchange','弃置并补摸','action gold',!G.swaps.length?'disabled':'');
 }else if(phase==='react'){
   text=G.canVault?'换入藏牌后可胡':label(G.cur)+(G.last.rob?' 加杠 ':' 打出 ')+lastName();
   out=G.choices.map((o,i)=>{
     const same=G.choices.filter(x=>x.type===o.type);
     if(same[0]!==o)return '';
     if(same.length>1)return btn('claims '+i,o.type+' · '+same.length+'组','action gold');
     const detail=o.type==='吃'||o.type==='碰'&&o.need.some(t=>t!==G.last.t);
     return btn('claim '+i,o.type+(detail?' '+faces(o.need):''),'action '+(o.type==='胡'?'win':'gold'));
   }).join('')+btn('pass','过','action');
 }else if(phase==='bonus'&&!G.cur){text='破釜沉舟 · 可额外摸打一张';out=btn('skipBonus','跳过','action')+btn('bonus','额外摸牌','action gold');
 }else if(phase==='drawChoice'){
   text='选择一张牌摸入手中';
 }else if(phase==='draw'&&!G.cur){
   text='摸牌前 · '+HERO[p.id][2]+'可用';
   out=btn('normal','正常摸牌','action')+btn('before','发动'+HERO[p.id][2],'action gold');
 }else if(['form','moon','wind','invent','gift','bluff','guess','answer','steal','map','stars','recover'].includes(phase)){
   text={form:'化身 · 选择技能',moon:'闭月 · 查看牌顶',wind:'国色 · 选择对手',invent:'集智 · 定向摸牌',gift:'仁德 · 赠送手牌',bluff:'反间 · 指定对手',guess:'反间 · 请猜牌',answer:'反间 · 揭晓',steal:'反间 · 选牌交换',map:'龙胆 · 指定花色',stars:'观星 · 安排摸牌顺序',recover:'奸雄 · 从牌河或弃牌区取牌'}[phase];
 }else{
   text=G.last&&sealedDiscard()?label(G.cur)+' 打出 '+lastName()+' · 鬼才封锁':G.last?label(G.cur)+(G.last.rob?' 加杠 ':' 打出 ')+lastName():who(actor())+(phase==='turn'?' 正在出牌…':' 正在摸牌…');
 }
 return `<div class="bar"><div class="msg" aria-live="polite">${text}</div><div class="acts">${merchantButton()}${trickButton()}${out}</div></div>`;
}

function targets(seats=[3,2,1].filter(alive)){
 return '<div class="targets">'+seats.map(i=>btn('target '+i,portrait(identity(G.ps[i]))+label(i))).join('')+'</div>';
}
const duelPickId=()=>pindianSkills.find(id=>G.phase===duelKeys[id]+'Pick');
function pindianPanel(){
 const d=G.pindian,c=G.chuhai,limit=pindianLimit;
 let title,sub,body,foot='';
 if(duelPickId()){
   title=HERO[duelPickId()][2]+' · 选择对手';
   sub='各选三张，超过 '+limit+' 点就爆点。双方没爆时比大小，只有一方没爆时该方赢。';
   body=targets(pindianTargets().reverse());
   foot=btn('cancelGift','取消');
 }else if(myPindian()){
   const pick=myPindian(),{total,bust,values,tiles}=pindianScore(mine(),pick,d.group);
   const boost=skilled(mine(),28),reduce=skilled(mine(),29),max=pindianBonus(mine());
   title=d.group?'舌战群儒 · 群体拼点':HERO[d.id][2]+' · 与'+label(d.seats.find(i=>i))+'拼点';
   sub=(d.group?'无上限，点数高者先选牌。':'')+'选三张手牌，字牌每张 0.5 点。'+(reduce?'减点最低为 0。':'')+(boost?'可逐张加半点。':'');
   if(skilled(mine(),30)){
     sub+='蓄力 '+max+' 点，加点不消耗。';
     if(max)foot=seq(max+1).map(n=>btn('pindianBonus '+n,'+'+n,'pdBoost pdBonus','aria-pressed="'+(n===(pick.bonus||0))+'"')).join('');
   }
   const cards=seq(3).map(j=>{
     const i=pick.indices[j];
     if(i==null)return '<i>'+('壹贰叁'[j])+'</i>';
     const toggle=(boost?btn('pindianBoost '+i,'+0.5','pdBoost','aria-pressed="'+pick.boost.includes(i)+'" aria-label="'+name(tiles[j])+'加半点"'):'')+
       (reduce?btn('pindianReduce '+i,'−1','pdBoost','aria-pressed="'+!!pick.reduce?.includes(i)+'" aria-label="'+name(tiles[j])+'减一点"'):'');
     return '<div>'+btn('tile '+i,tile(tiles[j],'',values[j]+'点'),'','aria-label="取消选择'+name(tiles[j])+'"')+toggle+'</div>';
   });
   body='<div class="pdSelect">'+cards.join('')+'<strong class="'+(bust?'pdBust':'')+'">'+total+(d.group?' 点':'<small> / '+limit+'</small>')+'<span>'+(d.group?'无上限':bust?'已爆点':tiles.length===3&&total===limit?'恰好满点':'当前点数')+'</span></strong></div>';
 }else if(G.phase==='debatePick'){
   title='舌战群儒 · 选回三张';
   sub='你第 '+(d.cursor+1)+' 位选牌，已选 '+d.sel.length+' / 3 张';
   body='<div class="pdHand debatePool">'+d.pool.map((t,j)=>btn('debateTile '+j,tile(t),'','aria-pressed="'+d.sel.includes(j)+'" aria-label="'+name(t)+'"')).join('')+'</div>';
   foot=btn('debateDone','收入手牌','primary',d.sel.length===3?'':'disabled');
 }else if(d?.group){
   title='舌战群儒 · 选牌顺序';
   sub='点数高者先选，同点从庄家起按行牌顺序选。';
   body='<div class="debateRank">'+d.order.map((k,n)=>{
     const {tiles,values,total,bonus}=d.results[k];
     return '<div><b>'+(n+1)+' · '+label(d.seats[k])+'</b><div>'+tiles.map((t,j)=>tile(t,'',values[j]+'点')).join('')+'</div><strong>'+(bonus?'(+'+bonus+') ':'')+total+' 点</strong></div>';
   }).join('')+'</div>';
   foot=btn('pindianDone',d.seats.includes(0)?'开始选牌':'继续','primary');
 }else if(d){
   title='拼点 · 上限 '+limit+' 点';
   const [a,b]=d.results;
   const target=label(d.seats[1]);
   sub=a.bust&&b.bust?'双方爆点，都没赢':a.total===b.total?'双方同点，都没赢':(a.won?label(G.cur):target)+'赢';
   if(d.id===28)sub+=a.won?'，可查看'+target+'的手牌':'，由'+target+'指定弃牌类型';
   if(d.id===29&&!b.won)sub+='，'+label(G.cur)+'可交换拼点牌';
   if(d.id===30)sub+='，'+d.seats.filter((_,k)=>!d.results[k].won).map(label).join('、')+'选择饶舌效果';
   body='<div class="pdResults">'+d.results.map(({tiles,values,bonus,total,bust,won},k)=>
     '<div class="'+(won?'pdWon':'')+'"><b>'+label(d.seats[k])+(bonus?' ＋'+bonus:'')+'</b><div>'+
       tiles.map((t,j)=>tile(t,'',values[j]+(values[j]>pindianValue(t)?'↑':values[j]<pindianValue(t)?'↓':'点'))).join('')+
     '</div><strong class="'+(bust?'pdBust':'')+'">'+total+' 点'+(bust?' · 爆':'')+'</strong><span>'+(won?'赢':'没赢')+'</span></div>'
   ).join('')+'</div>';
   foot=btn('pindianDone',d.id===28&&a.won&&!G.cur?'查看手牌':d.id===29&&!b.won&&!G.cur?'选择交换':'继续','primary');
 }else if(G.phase==='qiaoshuiSwap'){
   const {seats,results,rows,pending}=G.qiaoshui;
   title='巧说 · 交换拼点牌';
   sub='拖到对方的牌上互换，也可依次点两张牌。';
   body='<div class="pdResults pdSwap">'+rows.map((row,k)=>
     '<div data-side="'+k+'"><b>'+label(seats[k])+'最终获得</b><div>'+
       row.map((id,j)=>{
         const from=Math.floor(id/3),t=results[from].tiles[id%3];
         return btn('qiaoshuiTile '+k+' '+j,tile(t),from===k?'':'pdIncoming','aria-pressed="'+(pending?.side===k&&pending.j===j)+'" aria-label="'+label(seats[k])+'获得'+name(t)+'"');
       }).join('')+
     '</div></div>').join('')+'</div>';
   foot=btn('qiaoshuiPass','不交换')+btn('qiaoshuiHint','建议')+
     btn('qiaoshuiDone','确认交换','primary',qiaoshuiSent()[0].length?'':'disabled');
 }else if(G.phase==='raosheChoice'){
   title='饶舌 · 你没赢';
   sub='选择一项，立即结算。'+(G.raoshe.queue.length>1?'随后由'+label(G.raoshe.queue[1])+'选择。':'');
   if(!G.cur&&actor().raoshe===6)sub+=blood()?'结算后扣 1 血。':'结算后弃尽手牌和副露，重新摸牌。';
   body='<div class="pdChoices">'+btn('raosheChoice 1','自己随机弃一张，补摸一张')+
     btn('raosheChoice 2',(G.cur?'让'+label(G.cur):'自己')+'摸两张，再自选弃两张','primary')+'</div>';
 }else if(G.phase==='raosheDiscard'){
   title='饶舌 · 摸二弃二';
   sub='从手牌中弃置两张，可弃刚摸到的牌。';
   body='<div class="pdGain">'+row(G.raoshe.got)+'</div>';
 }else if(G.phase==='chuhaiPenalty'){
   title='除害 · 选择弃牌类型';
   sub='从下方拼点牌中选一类。'+label(G.cur)+'随机弃一张该类手牌（含拼点牌），再补摸一张。';
   body='<div class="pdGain">'+row(c.tiles)+'</div>';
   foot=c.types.map(k=>btn('chuhaiPenalty '+k,chuhaiTypes[k],'pdType')).join('');
 }else if(G.phase==='chuhaiType'){
   title='除害 · '+label(c.target)+'的手牌';
   sub='仅你可见。选一类，按牌堆顺序取至多两张，再弃等量手牌。';
   body='<div class="pdHand">'+row(copySort(G.ps[c.target].hand))+'</div>';
   foot=c.types.map(k=>btn('chuhaiType '+k,chuhaiTypes[k],'pdType')).join('');
 }else{
   title='除害 · 获得 '+c.got.length+' 张';
   sub='从下方手牌中弃置 '+c.got.length+' 张，可弃刚获得的牌。';
   body='<div class="pdGain">'+row(c.got)+'</div>';
 }
 return '<div class="skillbox paper pdPanel"><h2>'+title+'</h2><p>'+sub+'</p><div class="scroll">'+body+'</div>'+
   (foot?'<footer>'+foot+'</footer>':'')+'</div>';
}
function special(){
 if(G.event)return eventSheet();
 let p=mine(),title='',content='',sub='',foot='';
 if(G.pindian||G.chuhai||G.qiaoshui||G.raoshe||duelPickId())return pindianPanel();
 if(G.luoshen){
   const {got,stop}=G.luoshen;
   title=who(actor())+' · 洛神';
   const judging=G.phase==='luoshenJudge';
   sub='已获得 '+got.length+' 张';
   if(judging){
     if(!G.cur)foot=btn('luoshenEnd','结束','secondary')+btn('luoshenNext','继续判定','primary');
   }else sub+=' · '+(stop!=null?name(stop)+'中断，移入弃牌区':availableWall()?'主动结束':'牌堆已空');
   const cards=got.map((t,i)=>tile(t,'',!i?'首张':suitIndex(t)===suitIndex(got[i-1])?'同类':t%9?'顺接':'九接一'));
   if(stop!=null)cards.push(tile(stop,'luoStop','中断'));
   content='<div class="luoTiles">'+cards.join('')+'</div>';
 }else if(G.phase==='ganglie'){
   const {slots,n,picks}=G.ganglie;
   title='刚烈 · '+who(actor());
   sub='手牌已打乱，选 '+n+' 张弃置，对方立即补摸等量的牌。';
   content='<div class="blindTiles">'+slots.map((_,j)=>btn('blind '+j,backTile(),'',
     'aria-label="第 '+(j+1)+' 张牌背" aria-pressed="'+picks.includes(j)+'"')).join('')+'</div>';
   foot=btn('ganglieConfirm','确认弃置 '+picks.length+' / '+n,'primary',picks.length===n?'':'disabled');
 }else if(offerPhase()){
   const n=offerCount(),other=who(actor());
   title=other+' · 反间';
   sub='你猜错了。'+(p.hand.length===n?'请展示剩余的 '+n+' 张手牌。':'请从下方选出 '+n+' 张手牌。')+other+'只能从中选一张交换。';
   content='<div class="offerPreview">'+seq(n).map(i=>G.offers[i]==null?'<i>'+(i+1)+'</i>':btn('tile '+G.offers[i],tile(p.hand[G.offers[i]]),'','title="取消选择"')).join('')+'</div>';
 }else if(G.phase==='raidPick'){
   title='突袭 · 指定一名对手';
   sub='随机抽一张，可胡牌，由对方点炮并补摸一张。否则还一张，再正常摸牌。';
   content=targets([3,2,1].filter(i=>raidTargets().includes(i)));foot=btn('raidCancel','取消');
 }else if(G.phase==='drawChoice'){
   const choose=(tiles,key)=>'<div class="pick drawPick">'+tiles.map((t,i)=>btn(key+' '+i,tile(t),'','aria-label="摸取'+name(t)+'"')).join('')+'</div>';
   title=twoDraws()?'兵精粮足':'群雄逐鹿';
   if(twoDraws()){
     sub='牌顶二选一，弃置未选的牌。';
     content=choose(G.deck.slice(0,2),'pickTop');
   }else foot=btn('pickTop 0','摸牌堆顶','primary');
   if(G.market?.length)content+='<div class="poolName">'+(twoDraws()?'群雄逐鹿 · ':'')+'可改取一张公共牌</div>'+choose(G.market,'pickPublic');
 }else if(G.phase==='kejiCost'){
   title='克己 · 现有 '+p.charge+' 点蓄力';
   sub='选定后立即扣点并翻牌。'+(availableWall()<1+p.charge?'含弃牌区共 '+availableWall()+' 张，超出将流局。':G.deck.length<1+p.charge?'余牌不足时会洗入弃牌区的牌。':'');
   content='<div class="kejiCosts">'+seq(kejiLimit(p)).map(i=>btn('startKeji '+(i+1),'<b>'+(i+1)+' 点</b><small>看 '+kejiCount(i+1)+' 张</small>')).join('')+'</div>';
   foot=btn('cancelSwap','取消');
 }else if(G.phase==='keji'){
   const k=G.keji;
   title=k.id===21?'巨贾 · 额外手牌':k.id===23?'权计 · '+label(k.target)+'的手牌':'克己 · 重排牌堆';
   sub=k.id===12?'左右拖动排序，拖到手牌上松开即可交换。':'点选或拖动，与下方手牌反复交换。'+(k.id===23?'已扣 1 点，可直接确认不换。':'');
   content=starRail();
 }else if(G.phase==='quanjiPick'){
   title='权计 · 选择对手';
   sub='选定后立即消耗 1 点蓄力，随机查看两张手牌，不足两张则全看。';
   content=targets(raidTargets().reverse());foot=btn('cancelGift','取消');
 }else if(G.phase==='guVote'){
   title=who(actor())+' · 蛊惑';
   sub='全员表态后公开实牌。质疑成功，你摸一张再弃置一张。失败则随机向对方展示两张手牌，由对方指定你弃一张，再补摸一张。';
   content='<div class="moonCard guFact"><b>声明'+(G.gu.m.type==='明刻'?'刻子':'顺子')+'</b>'+row(G.gu.m.declared)+'</div>';
   foot=btn('doubt 0','不质疑')+btn('doubt 1','质疑','primary');
 }else if(G.phase==='guReveal'){
   const g=G.gu;
   title='蛊惑 · 公布实牌';
   sub=guhuoVotes(g)+'。';
   content='<div class="moonCard guFact"><b>声明</b>'+row(g.m.declared)+'<b>实牌</b>'+row(g.m.tiles)+'</div>'+
     '<p>'+(trueGroup(g.m)?'声明属实':g.caught?'冒充被识破':'冒充未被识破')+'，'+(g.caught?'于吉先弃三补三':'按声明成组')+'。</p>';
   foot=btn('guResolve','开始结算','primary');
 }else if(G.phase==='guPick'){
   const {i,tiles}=G.gu.offer;
   title='蛊惑 · '+label(i)+'质疑失败';
   sub='从随机展示的手牌中选一张弃掉，'+label(i)+'随后补摸一张。';
   content='<div class="pick guPick">'+tiles.map((t,j)=>btn('guDiscard '+j,tile(t)+'<small>弃'+name(t)+'</small>')).join('')+'</div>';
 }else if(G.gu){
   const g=G.gu,choosing=G.phase==='guBottom';
   title='蛊惑 · '+(choosing?'质疑成功':g.caught?'亮牌失败':'亮牌成功');
   sub=(g.votes.length?g.votes.map(label).join('、')+'质疑':'无人质疑')+'，'+label(G.cur)+(g.caught?'弃三补三，本回合不能再蛊惑。':'按声明成组。');
   content='<div class="moonCard guFact"><b>声明</b>'+row(g.m.declared)+'<b>实牌</b>'+row(g.m.tiles)+'</div>';
   if(choosing)content+='<p>你已摸一张，请选择一张手牌弃置。</p>';
   else{
     if(g.discarded!=null)content+='<p>你弃置了'+name(g.discarded)+'。</p>';
     const visible=g.shown.filter(x=>!G.cur||!x.i);
     if(visible.length)content+='<p>'+visible.map(({i,t})=>label(i)+'弃'+name(t)).join('，')+'</p>';
     if(G.cur&&visible.length)content+='<p>你随机展示了'+faces(visible[0].tiles)+'</p>';
     if(g.draw)content+='<p>你补摸了'+faces(g.draw)+'</p>';
     foot=btn('guContinue','继续','primary');
   }
 }else if(G.phase==='form'){
   title='化身 · 选择技能';sub=p.round&&!G.assigning?'改选会清空原技能及其蓄力。主动使用借来的技能后，下回合不能改选。':formRule;
   const recast=canRecastForm(p);
   if(blood()&&p.round&&!G.assigning)title+=' · 重铸 '+(p.formRecasts||0)+' 次';
   if(recast)sub+='重铸仅随机替换一项候选技能。';
   content='<div class="forms">'+p.forms.map(id=>{
     let h=HERO[id];
     if(id===21&&(p.round||G.assigning)&&p.id!==21)h=[...h.slice(0,5),'开局已过，改选巨贾不会获得额外手牌。'];
     return '<div class="formChoice">'+btn('form '+id,'','','aria-labelledby="form'+id+'" '+(id===p.id?'disabled':''))+
       portrait(id)+'<span id="form'+id+'"><b>'+h[0]+' · '+h[2]+'　'+(p.id===id?'当前':h[4])+'</b>'+h[5]+'</span>'+
       (recast&&id!==p.id?btn('recastForm '+id,'重铸','recastForm','aria-label="重铸'+h[2]+'"'):'')+'</div>';
   }).join('')+'</div>';
   if(p.round&&!G.assigning)foot=btn('keep','保留'+HERO[p.id][2]+'，继续摸牌','primary');
 }else if(G.phase==='moon'){
   title='闭月 · 牌堆顶';sub='点选自己的手牌弃置并摸走牌顶，或指定一名对手随机弃一张并摸走牌顶。';
   content='<div class="moonCard">'+tile(G.deck[0])+'<b>'+name(G.deck[0])+'</b></div>'+
     '<div class="resourceTiles guHand">'+mine().hand.map((t,i)=>btn('moon 3 '+i,tile(t),'','aria-label="弃置'+name(t)+'并摸走牌顶"')).join('')+'</div>'+targets();
   foot=btn('moon 0','留在牌顶')+btn('moon 1','弃置牌顶','primary');
 }else if(G.phase==='wind'){
   title='国色 · '+lastName();sub='指定一名对手，令其随机弃置最多两张手牌，再从牌顶补足。';
   content=targets();foot=btn('skipWind','放弃发动');
 }else if(G.phase==='invent'){
   title='集智 · 指定牌型';sub='从牌堆中取出第一张符合条件的牌。点数不限花色，未找到则正常摸牌。';
   content='<div class="ranks">'+rankNames.map((r,i)=>btn('invent '+i,r)).join('')+'</div>';
   foot=btn('normal','正常摸牌');
 }else if(G.phase==='redirect'){
   title='仁德 · 转移点炮';
   sub=G.last.winners.map(label).join('、')+'胡了'+name(G.last.t)+'，可消耗 10 点蓄力，指定一名未胡对手承担点炮。';
   content=targets(redirectTargets(G.last.winners));
   foot=btn('keepPayer','自己点炮，保留蓄力');
 }else if(G.phase==='bluff'||G.phase==='gift'){
   let attack=G.phase==='bluff';
   title=(attack?'反间 · 扣下':'仁德 · 赠送')+name(p.hand[G.selected]);
   sub=attack?'对手猜错后自选四张手牌展示，每有一组副露少亮一张。你选一张交换。':(p.rende===10?'蓄力已满。':'赠牌后蓄力 +1。')+'对方可胡，未胡则弃置一张，你补摸一张。';
   content=attack?targets([3,2,1].filter(i=>bluffTargets().includes(i))):targets();foot=btn('cancelGift','取消');
 }else if(G.phase==='guess'){
   title=who(actor())+' · 反间';sub='猜猜扣下的这张牌属于哪一类。猜错后，由你自选 '+offerCount()+' 张手牌展示，对方从中挑一张交换。';
   content='<div class="secret">？</div><div class="guesses">'+suitNames.map((s,i)=>btn('guess '+i,s)).join('')+'</div>';
 }else if(G.phase==='answer'){
   title=G.bluff.hit?'猜中了 · 保留手牌':'猜错了 · 交换完成';
   sub='你猜的是'+suitNames[G.bluff.guess]+'，对方扣下的是'+name(G.bluff.t)+'。';
   content='<div class="moonCard">'+tile(G.bluff.t)+'<b>'+G.notice.description+'</b></div>';
   foot=btn('continue','继续','primary');
 }else if(G.phase==='steal'){
   const b=G.bluff,q=G.ps[b.target];
   title=who(q)+'猜错了';sub='对方猜了'+suitNames[b.guess]+'。请从对方自选的手牌中挑一张，用你的'+name(b.t)+'交换。';
   content='<div class="pick">'+b.sample.map((j,i)=>btn('steal '+i,tile(q.hand[j])+'<small>'+name(q.hand[j])+'</small>')).join('')+'</div>';
 }else if(G.phase==='tian'){
   const first=p.tian==null;
   title=first?'天香 · 指定花色':'天香 · 当前为'+suitNames[p.tian.suit];
   sub=first?'选定花色的一三五等也算顺子。'+(p.round<=1?'你的第 6 回合起可切换。':'冷却 5 个个人回合后可切换。'):'切换后冷却 5 个自己的回合，已亮出的牌组保留。';
   content='<div class="maps">'+[0,1,2].map(i=>btn('tian '+i,suitNames[i]+'<small>'+(p.tian?.suit===i?'当前花色':'一三五'+suits[i])+'</small>','',p.tian?.suit===i?'disabled':'')).join('')+'</div>';
   if(!first)foot=btn('cancelTian','取消');
 }else if(G.phase==='map'){
   title='龙胆 · 指定花色';sub='先看下方手牌，再选择整局生效的转化。';
   content='<div class="maps">'+maps.map((m,i)=>btn('map '+i,mapping(m))).join('')+'</div>';
 }else if(G.phase==='stars'){
    title='观星 · 牌顶 '+starCount()+' 张';sub='拖动排序，左起先摸 · <b id="starHint">'+starHint(G.order)+'</b>';
    content=starRail();
    foot=btn('resetOrder','恢复原序')+btn('confirmStars',starConfirm(G.order[0]),'primary');
 }else if(G.phase==='recover'){
   title='奸雄 · 取牌';sub='从牌河或弃牌区选一张明牌代替摸牌。';
   content=recoverySources().map(({tiles,visible},i)=>tiles.length?'<div class="recover"><b>'+(i===4?'弃牌区':label(i))+'</b><div class="tiles">'+tiles.map((t,j)=>j>=visible?backTile():btn('take '+i+' '+j,tile(t))).join('')+'</div></div>':'').join('');
   foot=btn('normal','改为正常摸牌');
 }else return '';
 return `<div class="skillbox paper"><h2>${title}</h2><p>${sub}</p><div class="scroll">${content}</div>${foot?'<footer>'+foot+'</footer>':''}</div>`;
}
function results(){
 if(G.battle?.final&&!G.results.length)return bloodResult('','');
 if(!G.results.length){
   const keep=blood()?'保留蓄力点和当前血量，余牌加入一套新牌后重新发牌。':'保留阵容和蓄力点，重新发牌。';
   return '<div class="cover"><div class="paper dialog result drawResult'+(blood()?' warResult':'')+'" role="dialog" aria-modal="true" aria-label="荒牌流局">'+
     '<div class="flank settled">'+G.reason+'</div><h2>流局</h2><div class="scroll">'+
     (G.shortage?'<b>'+G.shortage+'</b>':'')+'<p>'+keep+'</p></div><footer>'+
     btn('leave','退出对局')+btn('redeal','确认，下一小局','primary')+'</footer></div></div>';
 }
 let won=G.results.some(r=>!r.i);
 const title=G.results.length>1?'一炮多响':won?'你胡了':who(G.ps[G.results[0].i])+'胡牌';
 let list=G.results.map(({i,win,hand,tile:t,as})=>{
  let p=as||G.ps[i],effective=win.groups.flat();
  let diff=copySort(effective).join()!==copySort(hand).join();
  return `<article><h3>${label(i)}${as?'（本局化身'+who(as)+'）':''} · ${HERO[p.id][2]}${p.extra!=null?' ＋ '+HERO[p.extra][2]:''}　${win.kind}${t!=null?'　胡 '+name(t):''}</h3>
   <div class="resultTiles">${melds(p)}${win.groups.map(g=>'<div>'+row(g)+'</div>').join('')}</div>
   ${diff?'<p>'+(active(3)&&hand.includes(G.value)?'祥瑞 · '+name(G.value)+'为赖，当前技能为'+HERO[p.id][2]:G.alias&&hand.includes(G.alias[0])?eventName(19,G.alias):p.map?'龙胆 '+mapping(p.map):skilled(p,19)?'青囊 · 三元牌通用':'武圣 · 红中为赖子')+'，上方为生效后的组合</p><div class="tiles raw">实际手牌　'+row(hand)+'</div>':''}</article>`;
 }).join('');
 if(blood())return bloodResult(title,list);
 return `<div class="cover"><div class="paper dialog result"><div class="flank">${G.reason}</div><h2>${title}</h2><div class="scroll">${list}</div><footer>${btn('home','重新选将')}${btn('start','再来一局','primary')}</footer></div></div>`;
}
function handArea(p){
 const cols=Math.max(7,Math.ceil(p.hand.length/2));
 const hand=`<div class="hand${G.phase==='return'?' raid-hand':(G.luoshen||G.raoshe?.got||G.chuhai?.got)&&!G.cur?' luoHand':''}" style="--cols:${cols};--count:${p.hand.length}">${myTiles()}</div>`;
 if(p.vault==null)return hand;
 const vault=btn('vault','藏牌'+tile(p.vault),'vaultBtn',canVault()?'title="与手牌交换"':'disabled');
 return `<div class="handWithVault">${hand}${vault}</div>`;
}
const groupTipKey='sanguoQueYi.groupTipSeen',pileTipKey='sanguoQueYi.pileTipSeen';
const pindianTipKey='sanguoQueYi.pindianTipSeen';
let groupTipSeen=false,pileTipSeen=false,pindianTipSeen=false;
try{
 pindianTipSeen=localStorage.getItem(pindianTipKey)==='1';
 groupTipSeen=localStorage.getItem(groupTipKey)==='1';
 pileTipSeen=localStorage.getItem(pileTipKey)==='1';
}catch{}
function showFirstTip(){
 if(moving||dialog)return;
 const pd=!pindianTipSeen&&G.pindian&&!G.pindian.group;
 const pile=!pd&&!pileTipSeen&&G.pile.length>0;
 if(!pd&&!pile&&(groupTipSeen||!$('.acts [data-do="groups"]')))return;
 clearTimeout(timer);
 dialog=pd?'pindianTip':pile?'pileTip':'groupTip';
 const message=pd
  ?'拼点时，双方各暗选三张手牌，同时亮出。字牌每张 0.5 点，数牌按牌面计点。超过 '+pindianLimit+' 点就爆点。没爆且点数更高，或只有自己没爆，才算赢。点击「建议」可快速计算最大点数。'
  :pile
  ?'技能或事件弃置的牌进入公共<a href="#pileRules" class="groupLink" data-do="pileRules">弃牌区</a>，不能吃、碰、杠或胡。余牌不足时会洗入牌堆，仍不够才流局。'
  :'亮牌能保护顺子或刻子，亮出后不能拆开。也可以直接出牌。';
 overlay.innerHTML=`<div class="dialog paper scrollIn ${dialog}" role="dialog" aria-modal="true" aria-labelledby="tipTitle" aria-describedby="tipText">
  <div class="flank">玩法提示</div><h2 id="tipTitle">${pd?'拼点':pile?'弃牌区':'亮牌'}</h2>
  <div class="scroll"><p id="tipText">${message}</p></div>
  <footer>${btn('dismissTip','确定','primary')}</footer></div>`;
 if(!pile)linkRuleTerms($('#tipText'));
 main.inert=pop.inert=true;overlay.hidden=false;
 overlay.querySelector('button').focus({preventScroll:true});
}
// 只在状态变化时强调一次，避免选牌、关闭弹窗时再次闪烁。
let lastTableState;
function highlightTable(){
 const waits=$('.summary .waits'),wall=$('.compass b'),low=G.deck.length<=10;
 const prev=lastTableState?.game===G?lastTableState:null;
 const cur=G.event||G.phase==='end'?null:G.cur;
 lastTableState={game:G,cur,low,waiting:!!waits};
 wall?.classList.toggle('lowWall',low);
 if(active(4))for(const node of document.querySelectorAll('.badge:not(.defeated)'))node.classList.add('sealed');
 if(!canAnimate()||dialog)return;
 const rate=Math.sqrt(speed);
 if(cur!=null&&cur!==prev?.cur)avatarSpot(cur)?.el.animate([
   {filter:'brightness(.87)'},{filter:'brightness(1.42) drop-shadow(0 0 8px #fbd481)',offset:.45},{filter:'none'}
 ],{duration:400/rate});
 if(low&&!prev?.low)wall?.animate([{transform:'scale(1)'},{transform:'scale(1.32)',color:'#fff5b5'},{transform:'scale(1)'}],{duration:420/rate,iterations:2});
 if(waits&&!prev?.waiting)waits.animate([{opacity:0,transform:'translateX(-7px)'},{opacity:1,transform:'none'}],{duration:270/rate,easing:'ease-out'});
}
function render(deferMotion=false){
 const p=mine();
 const animateTable=prepareTableMotion();
 const luoScroll=$('.luoHand')?.scrollTop||0;
 if(!$('#arena')){main.className='game';
 main.innerHTML=`<header>${tool('leave','leave','退出')}<b>三国雀弈</b>${tools(true)}</header><div id="arena"></div>`;
 }
 $('#arena').innerHTML=`${hud()}${resources()}<section class="table"><div class="inlay"></div>${center()}${seat(1)}${seat(2)}${seat(3)}${special()}</section>
  <section class="me">${G.notice&&!offerPhase()&&!['answer','guess','steal','swap','kejiCost','keji','tian','moon','wind','return'].includes(G.phase)?'<div class="notice" role="status"><b>'+G.notice.title+'</b> '+G.notice.description+btn('dismiss',icon('close'),'','title="收起提示"')+'</div>':''}<div class="mine">${seat(0)}<div class="summary">${p.round?'第 '+p.round+' 回合':alive(0)?'起手牌':''}　${status()}</div>${melds(p)}</div>
  ${actions()}${handArea(p)}</section>${G.phase==='end'?results():''}`;
 linkRuleTerms($('.skillbox'));
 highlightTable();
 if(G.luoshen){
   const strip=$('.luoTiles');
   if(lastFlash!==G.effect)strip.classList.add('revealing');
   strip.parentElement.scrollTop=strip.parentElement.scrollHeight;
 }
 if(luoScroll&&$('.luoHand'))$('.luoHand').scrollTop=luoScroll;
 linkRuleTerms($('.notice'));
 showFirstTip();
 flash();
 if(deferMotion)return animateTable;
 animateTable?.();
}
function pump(afterMove=false){
 clearTimeout(timer);if(!G||dialog||moving)return;
 const events=pendingTable.filter(c=>c.game===G&&c.kind==='event');
 if(events.length){
   pendingTable=pendingTable.filter(c=>c.kind!=='event');
   if(!G.shortage&&canAnimate())return playEvents(events);
 }
 // 开局换牌、化身或获得副技能后，在任何人摸牌前先选花色。
 if(['draw','bonus'].includes(G.phase)&&alive(0)&&skilled(mine(),18)&&mine().tian==null){
   G.tianReturn=G.phase;G.phase='tian';
 }
 if(G.phase==='bonus'&&G.cur)fromWall('破釜沉舟');
 if(G.phase==='draw'&&!G.cur){
   let op=drawOptions(mine());
   if(canMorph(mine())&&!G.keepForm)G.phase='form';else if(!op)fromWall();
 }
 // 弃牌与可选响应一同显示。进入 react 后，闭月、国色等后续技能必须等玩家决定。
 if(!afterMove&&G.phase==='discard')collectClaims();
 const moves=G.movements?.splice(0);
 if(moves?.length&&canAnimate())return playMoves(moves);
 if(!afterMove)render();else showFirstTip();
 if(dialog)return;
 let next,delay;
 if(G.phase==='end'){
   pop.className='';if(G.results.length||G.battle?.final)audio((blood()&&G.battle.final?alive(0):G.results.some(r=>r.i===0))?'win':'lose');return;
 }
 if(G.phase==='fury'&&G.cur){next=()=>play(bestFury(actor()));delay=760}
 else if(G.phase==='discard'){
   const pending=G.last;
   next=()=>{if(G.phase==='discard'&&G.last===pending)resolveClaim()};delay=820;
 }
 else if(G.phase==='draw'&&G.cur){next=()=>botDraw(actor());delay=340}
 else if(G.phase==='luoshenJudge'&&G.cur){next=judgeLuoshen;delay=1200}
 else if(G.phase==='luoshen'&&G.cur){next=()=>finishLuoshen(luoshenAdvice(actor()));delay=1400}
 else if(G.phase==='turn'&&G.cur){next=()=>botTurn(actor());delay=660}
 if(next)timer=setTimeout(()=>{
   next();
   if(G.phase==='discard')audio('tile');
   pump();
 },delay/speed);
}
function selectTile(i){
 if(G.event){eventSelect(i);return pump()}
 if(myPindian())selectPindian(i);
 else if(offerPhase()){
   selectOffer(i);
 }else if(['return','giftReturn','guBottom'].includes(G.phase)){

   G.selected=i;
 }else if(!G.cur&&['swap','dujin','luoshen','chuhaiDiscard','raosheDiscard'].includes(G.phase)){
   const limit=G.raoshe?.got?.length??G.chuhai?.got.length??G.luoshen?.got.length??(G.phase==='dujin'?mine().melds.length:swapLimit(mine()));
   if(G.swaps.includes(i))G.swaps=G.swaps.filter(j=>j!==i);
   else if(G.swaps.length<limit)G.swaps.push(i);
 }else if(!G.cur&&['turn','fury'].includes(G.phase)){
   if(G.selected===i){play(i,true);audio('tile')}
   else{G.selected=i;showHints=false}
 }else return;
 pump();
}
function click(code,el){
 if(moving||dragStar)return;
 let [key,a,b]=code.split(' ');a=Number(a);b=Number(b);
 if(dialog==='deploy')return resourcePick(key,a);
 musicStart();
 if(key==='muteVoice')return setVoiceLevel(voiceLevel?0:rememberVoice);
 if(key==='music')return showDialog('music');
 if(key==='muteSong')return setVolume(musicLevel?0:rememberLevel);
 if(key==='sound'){sound=!sound;if(sound)audio();$('.tools').outerHTML=tools(!!G);return}
 audio();
 if(key==='start')return start(G?matchSetup:null);
 if(key==='custom')return customTable();
 if(key==='pile')return showDialog(key);
 if(key==='home')return lobby();
 if(key==='mode'||key==='war'){
   if(key==='war')warEnabled=!warEnabled;else mode=a;
   if(draft)renderLineup();
   else $('.campaign').outerHTML=campaign();
   $(key==='war'?'.warSwitch':'.modes .on').focus({preventScroll:true});
   return;
 }
 if(key==='groupRules'||key==='pileRules'||key==='pindianRules'||key==='warRules')return openRuleSection(el);
 if(key==='events')return helpTrail.at(-1)?.dialog==='events'?closeDialog():showDialog('events');
 if(dialog==='groupTip'||dialog==='pileTip'||dialog==='pindianTip'){
   if(key!=='dismissTip')return;
   const pile=dialog==='pileTip',pd=dialog==='pindianTip';
   if(pd)pindianTipSeen=true;else if(pile)pileTipSeen=true;else groupTipSeen=true;
   try{localStorage.setItem(pd?pindianTipKey:pile?pileTipKey:groupTipKey,'1')}catch{}
   hideDialog();
   if(pd||pile)pump(true);
   if(!dialog)$(pd?'.pdPanel button, .hand button':pile?'[data-do="pile"]':'.acts [data-do="groups"]')?.focus({preventScroll:true});
   return;
 }
 if(key==='close')return closeDialog();
 if(key==='rules'||key==='leave'||key==='log'||key==='outs'||key==='info')return showDialog(key==='info'?'detail':key,a);
 if(draft)return configure(key,a,b);
 if(key==='slide'){
   const tray=$('.gallery');
   const [first,second]=tray.querySelectorAll('.card:not([hidden])');
   if(second)tray.scrollLeft+=a*(second.offsetLeft-first.offsetLeft)*Math.max(1,Math.floor(tray.clientWidth/first.offsetWidth/2));
   return;
 }
 if(key==='hero'||key==='random'){
   showHero(key==='hero'?a:randomOf(seq(HERO.length).filter(i=>i!==selection&&!$('.gallery').children[i].hidden)));
   return playVoice(selection,selection,true);
 }
 if(dialog==='trick'&&key==='chooseTrick'&&trickIds(mine()).includes(a))return showDialog('trick',a);
 if(G&&(dialog==='vault'||dialog==='trick'))return resourcePick(key,a);
 if(G&&dialog==='groups'&&!G.cur){
   if(key==='guTile')return pickGuTile(a);
   if(key==='pickGroup')return selectGroup(a);
   if(key==='confirmGroup'&&openGroup(a)){showHints=false;hideDialog();return pump()}
 }
 if(dialog==='claims'&&key==='claim')hideDialog();
 if(dialog==='qiangxi'){
   if(key==='assaultPick')return assaultPick(a,b);
   if(key==='assaultConfirm'){hideDialog();qiangxi(assaultPicks);return pump()}
 }
 if(!G||dialog)return;
 let p=mine();
 switch(key){
  case 'vault':if(canVault())return showDialog('vault');break;
  case 'trick':if(trickIds(p).length)return showDialog('trick');break;
  case 'extra':pickExtra(a);break;
  case 'skipSwap':openingSwap(true);break;
  case 'refresh':refreshHand(G.selected);showHints=false;break;
  case 'pickTop':chooseDraw(a);break;
  case 'pickPublic':chooseDraw(a,true);break;
  case 'skipVault':saveVault(true);break;
  case 'omen':startEvent();break;
  case 'recommendKeep':return markKeep();
  case 'recastAll':case 'refitCard':case 'refitGroup':case 'resetRefit':return selectRefit(key,a);
  case 'reserve':return markKeep(a);
  case 'redeal':{
    stopVoice();clearAction();clearTableFlights();showHints=false;
    const old=G,replay=blood()&&canAnimate()?captureRefit():null;
    redeal(replay?.round);lastFlash=null;audio('start');
    if(replay&&old!==G)return playEvents([replay]);
    break;
  }
  case 'market':G.event.pick=a;break;
  case 'eventSubmit':eventSubmit();break;
  case 'bonus':fromWall('破釜沉舟');break;
  case 'skipBonus':G.phase='draw';break;
  case 'speed':speed=speed===1?2:speed===2?4:1;$('.rate').textContent=speed+'×';break;
  case 'recastForm':if(G.phase==='form'&&!G.assigning)recastForm(p,a);break;
  case 'form':pickForm(a);break;
  case 'keep':G.keepForm=true;G.phase='draw';break;
  case 'map':setMap(p,maps[a]);finishForm();break;
  case 'switchTian':
   if(canSwitchTian(p)){G.tianReturn=G.phase;G.phase='tian'}
   break;
  case 'cancelTian':
  case 'tian':
   if(G.phase!=='tian'||key==='cancelTian'&&p.tian==null)return;
   G.phase=G.tianReturn;
   if(key==='tian'&&!setTian(p,a)){G.phase='tian';return}
   delete G.tianReturn;
   if(key==='tian'){G.selected=-1;showHints=false}
   break;
  case 'bluff':G.phase='bluff';break;
  case 'guess':guess(a);break;
  case 'confirmOffer':confirmOffer();break;
  case 'clearOffers':if(offerPhase())G.offers=[];break;
  case 'allOffers':if(offerPhase()&&mine().hand.length===offerCount())G.offers=seq(mine().hand.length);break;
  case 'continue':G.bluff=null;G.phase='turn';break;
  case 'steal':exchangeBluff(a);break;
  case 'skipWind':scatter(-1);break;
  case 'dismiss':G.notice=null;G.changed=[];break;
  case 'invent':ingenuity(a);break;
  case 'raidWin':raidWin();break;
  case 'giftWin':giftWin();break;
  case 'keepPayer':redirect(0);break;
  case 'chuhai':case 'qiaoshui':case 'raoshe':{
   const id=pindianSkills.find(i=>duelKeys[i]===key);
   if(canDuel(p,id)){showHints=false;G.phase=key+'Pick'}
   break;
  }
  case 'pindianReduce':selectPindian(a,false,true);break;
  case 'pindianBonus':setPindianBonus(a);break;
  case 'qiaoshuiTile':pickQiaoshui(a,b);break;
  case 'qiaoshuiPass':finishQiaoshui([[],[]]);break;
  case 'qiaoshuiHint':suggestQiaoshui();break;
  case 'qiaoshuiDone':finishQiaoshui();break;
  case 'raosheChoice':chooseRaoshe(a);break;
  case 'raosheDiscardHint':if(G.phase==='raosheDiscard')G.swaps=dujinAdvice(p,2);break;
  case 'raosheDiscardConfirm':finishRaoshe(G.swaps);break;
  case 'pindianBoost':selectPindian(a,true);break;
  case 'pindianHint':if(myPindian())Object.assign(myPindian(),pindianAdvice(p,G.pindian.group));break;
  case 'debateTile':selectDebateTile(a);break;
  case 'debateDone':confirmDebate();break;
  case 'pindianLock':revealPindian();break;
  case 'pindianDone':finishPindian();break;
  case 'chuhaiPenalty':resolveChuhaiPenalty(a);break;
  case 'chuhaiType':searchChuhai(a);break;
  case 'chuhaiDiscardHint':if(G.phase==='chuhaiDiscard')G.swaps=dujinAdvice(p,G.chuhai.got.length);break;
  case 'chuhaiDiscardConfirm':finishChuhai(G.swaps);break;
  case 'target':
   if(duelPickId()){startDuel(duelPickId(),a);break}
   if(G.phase==='quanjiPick'){startQuanji(a);break}
   if(G.phase==='redirect'){redirect(a);break}
   if(G.phase==='raidPick'){raid(a);break}
   if(G.phase==='eventTarget'){pickOpponent(a);G.phase='eventExchange';break}
   if(G.phase==='bluff')bluff(a,G.selected);
   else if(G.phase==='moon')moon(2,a);
   else if(G.phase==='wind')scatter(a);
   else gift(a,G.selected);
   break;
  case 'returnConfirm':if(G.phase==='return')returnCard(G.selected);else acceptGift(G.selected);break;
  case 'moon':moon(a,b);break;
  case 'gift':G.phase='gift';break;
  case 'cancelGift':G.phase='turn';break;
  case 'chain':play(G.selected,true);audio('tile');break;
  case 'jujia':
    if(canJujia(p)){showHints=false;startExchange(21,p.jujia)}
    else if(skilled(p,21)&&G.keji?.id!==21)return showDialog('jujia');
    break;
  case 'quanji':if(canQuanji(p)){showHints=false;G.phase='quanjiPick'}break;
  case 'qiangxi':if(canQiangxi(p)){showHints=false;return showDialog('qiangxi')}break;
  case 'blind':{
   const g=G.ganglie;
   if(!g||g.slots[a]==null)return;
   if(g.picks.includes(a))remove(g.picks,a);
   else if(g.picks.length<g.n)g.picks.push(a);
   break;
  }
  case 'ganglieConfirm':if(G.ganglie)finishGanglie(G.ganglie.picks);break;
  case 'dujinHint':if(G.phase==='dujin')G.swaps=dujinAdvice(p);break;
  case 'dujinConfirm':finishDujin(G.swaps);showHints=false;break;
  case 'luoshen':if(!G.cur){showHints=false;startLuoshen()}break;
  case 'luoshenNext':if(!G.cur)judgeLuoshen();break;
  case 'luoshenEnd':if(!G.cur)endLuoshen();break;
  case 'luoshenHint':if(G.phase==='luoshen'&&!G.cur)G.swaps=luoshenAdvice(p);break;
  case 'luoshenConfirm':if(!G.cur)finishLuoshen(G.swaps);break;
  case 'guDiscard':discardGuhuo(a);break;
  case 'doubt':voteGuhuo(!!a);break;
  case 'guReply':replyGuhuo(G.selected);break;
  case 'guResolve':resolveGuhuo();break;
  case 'guContinue':endGuhuo();break;
  case 'fencheng':if(!G.cur){showHints=false;fencheng()}break;
  case 'normal':fromWall();break;
  case 'raidCancel':G.phase='draw';break;
  case 'before':if(p.id===5)startStars();else G.phase=({4:'recover',10:'raidPick',15:'invent'})[p.id];break;
  case 'take':recover(a,b);break;


  case 'resetOrder':G.order=seq(starCount());break;
  case 'confirmStars':stars(G.order.slice());break;
  case 'swap':if(canSwap(p)){G.selected=-1;G.phase=p.id===12?'kejiCost':'swap'}break;
  case 'startKeji':startKeji(a);break;
  case 'resetKeji':resetKeji();break;
  case 'finishKeji':finishKeji();break;
  case 'cancelSwap':G.swaps=[];G.phase='turn';break;
  case 'exchange':swap(G.swaps);break;
  case 'hint':G.selected=G.phase==='fury'?bestFury(p):bestDiscard(p).i;showHints=true;break;
  case 'tile':return selectTile(a);
  case 'play':if(G.selected>=0){play(G.selected);audio('tile')}break;
  case 'groups':if(!G.cur&&openChoices(p).length)return showDialog('groups');break;
  case 'kong':kong(kongs(p)[a]);break;
  case 'hu':selfWin();break;
  case 'claims':return showDialog('claims',a);
  case 'claim':if(G.phase!=='react'||!G.choices[a])return;resolveClaim(G.choices[a]);break;
  case 'pass':
    if(G.phase!=='react')return;
    note('你选择过，放弃'+[...new Set(G.choices.map(o=>o.type).concat(G.canVault?['换藏牌']:[]))].join('、'));
    resolveClaim();break;
  default:return;
 }
 pump();
}
document.addEventListener('click',e=>{
 let el=e.target.closest('[data-do]');
 if(e.detail&&el?.closest('.pdSwap'))return; // 拖动与点按由 pointerup 处理，保留键盘点击。
 if(el?.classList.contains('groupLink'))e.preventDefault();
 if(el&&!el.disabled)click(el.dataset.do,el);
 else if(e.target===overlay)click('close');
});
document.addEventListener('keydown',e=>{
 if(moving||dragStar)return;
 if(e.key==='Escape'){
  if(dialog)click('close');
  else if(draft&&$('.pickShade'))click($('.pickShade').dataset.do);
  else if(draft)lobby();
  else if(G?.phase==='tian')click('cancelTian');
  else if(['swap','kejiCost'].includes(G?.phase))click('cancelSwap');
  else if(G&&(G.phase==='quanjiPick'||duelPickId()))click('cancelGift');
  else if(G?.phase==='turn'&&!G.cur){G.selected=-1;render()}
  return;
 }
 if(dialog||e.target.closest?.('.groupLink')||!G||G.cur||!['turn','fury'].includes(G.phase)||e.altKey||e.ctrlKey)return;
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
   e.preventDefault();let n=mine().hand.length;
   G.selected=G.selected<0?(e.key==='ArrowRight'?0:n-1):(G.selected+n+(e.key==='ArrowRight'?1:-1))%n;showHints=false;render();
 }else if(e.key==='Enter'&&G.selected>=0&&!e.repeat){e.preventDefault();click(canChain(mine(),mine().hand[G.selected])?'chain':'play')}
});
let hover;
document.addEventListener('pointerover',e=>{
 if(moving||dragStar||e.pointerType==='touch'||!G)return;
 const el=e.target.closest('.tile');
 if(hover===el)return;
 hover=el;
 document.querySelectorAll('.match').forEach(x=>x.classList.remove('match'));
 if(el)main.querySelectorAll('.tile[data-t="'+el.dataset.t+'"]').forEach(x=>x.classList.add('match'));
});
lobby();
