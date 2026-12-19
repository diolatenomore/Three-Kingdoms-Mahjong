const bloodRules='<h3 id="warRules" tabindex="-1">血战</h3>'+
 '<p>经典、风云、乱世都可以开启血战。每人初始 4 血，胡牌后继续下一小局，直到只剩一人存活。血量归零即淘汰，你被淘汰后可以继续观战。</p>'+
 '<p><b>回血</b>　暗杠、明杠或加杠成功后回复 0.5 血，最高 4 血。被抢杠不回复。</p>'+
 '<p><b>扣血</b>　点炮或被抢杠者扣 1 血，一炮多响只扣一次。自摸时，其余存活玩家各扣 1 血。</p>'+
 '<p><b>胡牌者留牌</b>　每位胡牌者各留 3 张，拆掉原有牌组。若手牌不足 3 张，可从亮出的牌组中补选。一炮多响时不能保留共用的胡牌。</p>'+
 '<p><b>其余存活者重铸</b>　可重铸任意张原手牌，从洗好的牌堆等量补回。也可同时收回任意组副露，杠牌的第四张自动弃置。收回的副露不能重铸，已回复的血量保留。</p>'+
 '<p><b>下一小局</b>　清空牌河和弃牌区，将剩余牌与一套 136 张新牌合在一起洗匀。胡牌者补至 13 张，随后由首位胡牌者先摸。流局不扣血，所有存活者重新发牌。蓄力点跨小局保留，流局也不清零。</p>';
function health(p,lost=false){
 if(!blood())return '';
 const heart='<path d="M12 21C9 18 1.6 13.1 1.6 7.5 1.6 1.7 8.3.3 12 5 15.7.3 22.4 1.7 22.4 7.5 22.4 13.1 15 18 12 21Z"/>';
 const text='剩余 '+p.hp+' / 4 血';
 return '<span role="img" class="vital" aria-label="'+text+'" title="'+text+'">'+seq(4).map(i=>'<svg viewBox="0 0 24 24" class="'+(i+1<=p.hp?'full':i<p.hp?'half':i===Math.ceil(p.hp)&&lost?'lost':'')+'">'+heart+(i<p.hp&&i+1>p.hp?heart:'')+'</svg>').join('')+'</span>';
}
function keepPane(){
 const b=G.battle;
 if(!b.pool.length)return '';
 const desc=b.trim?'咆哮被截胡，请完成本回合的正常弃牌。':G.results.find(r=>!r.i).fromMelds?'手牌不足，可从原牌组中选取':'';
 return '<div class="keepPane"><b>'+(b.trim?'补弃一张牌　':'保留三张牌　')+b.keep.length+(b.trim?' / 1':' / 3')+'</b>'+btn('recommendKeep',b.trim?'推荐弃牌':'推荐留牌','keepTip')+
 (desc?'<p>'+desc+'</p>':'')+'<div class="reserve '+(b.trim?'trim':'')+'">'+b.pool.map((t,i)=>btn('reserve '+i,tile(t),b.keep.includes(i)?'picked':'','aria-label="'+(b.trim?'弃置':'保留')+name(t)+'" aria-pressed="'+b.keep.includes(i)+'"')).join('')+'</div></div>';
}
function markKeep(i){
 const b=G.battle;
 if(!b?.pool.length)return;
 if(i==null)b.keep=b.trim?[bestDiscard(mine()).i]:bestKeep(b.pool);
 else if(b.keep.includes(i))b.keep=b.keep.filter(x=>x!==i);
 else if(b.trim)b.keep=[i];else if(b.keep.length<3)b.keep.push(i);
 $('.keepPane').outerHTML=keepPane();
 highlightPicks('.reserve:not(.recast)',i);
 if(b.trim)selectRefit('resetRefit');
 $('[data-do="redeal"]').disabled=b.keep.length!==(b.trim?1:3);
}
function refitPane(){
 const b=G.battle;
 if(!canRefit(0)||b.trim&&!b.keep.length)return '';
 const h=carryHand(0),ms=mine().melds;
 const hand=h.map((t,j)=>{
   const on=b.recast.includes(j);
   return btn('refitCard '+j,tile(t),on?'picked':'','aria-pressed="'+on+'" aria-label="重铸'+name(t)+'"');
 }).join('');
 const groups=ms.map((m,j)=>{
   const on=b.groups.includes(j);
   return btn('refitGroup '+j,m.type+m.tiles.map(t=>tile(t)).join(''),on?'picked':'','aria-pressed="'+on+'"');
 }).join('');
 return '<div class="keepPane refit"><b>重铸手牌　'+b.recast.length+' / '+h.length+'</b>'+
   btn('recastAll',b.recast.length===h.length?'取消全选':'全选','keepTip')+btn('resetRefit','原样保留','keepTip')+
   '<div class="reserve recast">'+hand+'</div>'+
   (groups?'<p><b>收回副露　'+b.groups.length+' / '+ms.length+'</b></p><div class="refitGroups">'+groups+'</div>'+
     '<p>每组收回三张，本次不可重铸。'+(ms.some(m=>m.tiles.length===4)?'杠牌的第四张自动弃置。':'')+'</p>':'')+'</div>';
}
function selectRefit(key,j){
 const b=G.battle;
 if(!canRefit(0))return;
 if(key==='resetRefit'){
   b.recast=[];b.groups=[];
 }else{
   if(b.trim&&!b.keep.length)return;
   const n=carryHand(0).length;
   if(key==='recastAll')b.recast=b.recast.length===n?[]:seq(n);
   else{
     const group=key==='refitGroup',list=group?b.groups:b.recast;
     if(!Number.isInteger(j)||j<0||j>=(group?mine().melds.length:n))return;
     if(list.includes(j))remove(list,j);else list.push(j);
   }
 }
 $('.refitSlot').innerHTML=refitPane();
 if(key!=='resetRefit')highlightPicks(key==='refitGroup'?'.refitGroups':'.recast',j);
}
function bloodResult(title,list){
 const b=G.battle,champ=living()[0];
 const score=G.ps.map((p,i)=>{
   if(!occupied(i))return '';
   const hit=b.hurt.includes(i);
   return '<div class="standing '+(!p.hp?'fallen':hit?'hit':'')+'">'+portrait(p.hero)+'<b>'+label(i)+'</b>'+health(p,hit)+'<small>'+(hit?'−1 · ':'')+(!p.hp?'已淘汰':b.final?'胜者':(hit?'余 ':'')+p.hp+' 血')+'</small></div>';
 }).join('');
 const info=b.final?'历经 '+G.stage+' 局，'+label(champ)+' 胡牌 '+G.ps[champ].victories+' 次，成为最后的存活者。':
 '余牌 '+remainingTiles()+' 张 + 新牌 136 张，'+(b.winners.length>1?'胡牌者各':b.winners.map(label).join('、'))+'留三张补至十三张。未胡的存活者可重铸任意张手牌，同时收回任意组副露。';
 const buttons=b.final?btn('home','重新选将')+btn('start','再战一场','primary'):
 btn('leave','退出血战')+btn('redeal',!alive(0)?'继续观战':b.trim?'确认弃牌，继续':b.pool.length?'确认留牌，继续':'进入下一局','primary',b.pool.length&&b.keep.length!==(b.trim?1:3)?'disabled':'');
 return '<div class="cover"><div class="paper dialog result warResult" role="dialog" aria-label="血战结算">'+
 '<div class="flank">血战 · 第 '+G.stage+' 局</div><h2>'+(b.final?(champ===0?'你赢得了血战':who(G.ps[champ])+'获胜'):title)+'</h2>'+
 '<div class="scroll"><div class="settled">'+(b.winners.length?b.winners.map(label).join('、')+'胡牌 · '+G.reason:G.reason)+'</div>'+
 '<div class="standings">'+score+'</div><p class="carry">'+info+'</p>'+keepPane()+'<div class="refitSlot">'+refitPane()+'</div>'+list+'</div><footer>'+buttons+'</footer></div></div>';
}
