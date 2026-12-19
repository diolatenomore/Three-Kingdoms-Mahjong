// 观星、克己共用牌顶排序。以原位置标识实体牌，同牌面也可以独立拖动。
let dragStar=null,moving=false;
const reducedMotion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const starConfirm=i=>active(30)||active(31)?'确认牌序并选牌':'摸取'+name(G.deck[i]);
function starHint(order){
 const n=starChanges(order);
 return n?'下回合少看 '+n+' 张':'下回合不减张';
}
function starRail(){
 if(!G.order.length)G.order=seq(starCount());
 const k=G.keji,cards=k?k.cards:G.deck,area=k?.id===21?'存牌':k?.id===23?'对方':'';
 return '<div class="starRail'+(k?' kejiRail':'')+'" role="group" aria-label="'+(area||'从左至右的摸牌顺序')+'">'+G.order.map((key,i)=>
  '<div class="starSlot"><button type="button" class="starTile'+(k?.pick===key?' picked':'')+'" data-key="'+key+'" aria-label="第'+(i+1)+'张，'+name(cards[key])+'，拖动或按方向键排序" aria-keyshortcuts="ArrowLeft ArrowRight">'+tile(cards[key])+'</button><small>'+(area?(key<k.n?area:'换出'):k?i===0?'牌顶':i+1:i===0?'先摸':'第 '+(i+1)+' 张')+'</small></div>'
 ).join('')+'</div>';
}
function reorder(order,a,b){
 let r=order.slice();r.splice(b,0,r.splice(a,1)[0]);return r;
}
function pickKeji(key){
 const k=G.keji,top=G.order.indexOf(key),picked=G.order.indexOf(k.pick);
 if(k.pick!=null&&(top<0)!==(picked<0)){
   swapKeji(top<0?picked:top,k.hand.indexOf(top<0?key:k.pick));
   audio('tile');
 }else k.pick=k.pick===key?null:key;
}
// 牌桌和手牌区各自裁剪，跨区拖动时用悬浮牌跟随指针，原位置保留作落点。
function kejiPreview(d,e){
 const x=e.clientX,y=e.clientY;
 d.ghost.style.transform='translate('+(x-d.x)+'px,'+(y-d.y-7)+'px)';
 if(Math.hypot(x-d.x,y-d.y)>5)d.moved=true;
 const hit=document.elementFromPoint(x,y)?.closest(d.hand?'.starSlot':'.kejiHand');
 if(d.hit!==hit){
   d.hit?.classList.remove('kejiTarget');
   hit?.classList.add('kejiTarget');
   d.hit=hit;
 }
}
function starPreview(e){
 const d=dragStar;
 if(!d||e.pointerId!==d.pointer)return;
 if(d.ghost){
   kejiPreview(d,e);
   if(d.hand)return;
 }
 const dx=Math.min(d.step*(d.nodes.length-d.start-1)+10,Math.max(-d.step*d.start-10,e.clientX-d.x));
 const outside=d.ghost&&(e.clientY<d.bounds.top||e.clientY>d.bounds.bottom||e.clientX<d.bounds.left||e.clientX>d.bounds.right);
 const to=outside?d.start:Math.max(0,Math.min(d.nodes.length-1,d.start+Math.round(dx/d.step)));
 if(!d.ghost)d.tile.style.transform='translate3d('+dx+'px,-8px,0) scale(1.07)';
 if(d.to===to)return;
 d.to=to;
 const preview=reorder(G.order,d.start,to);
 d.nodes.forEach((node,i)=>{
    if(node!==d.tile)node.style.transform='translateX('+((preview.indexOf(G.order[i])-i)*d.step)+'px)';
    node.parentElement.classList.toggle('dropHere',i===to);
    node.classList.toggle('nextStar',+node.dataset.key===preview[0]);
 });
 if(!d.ghost){
   $('[data-do="confirmStars"]').textContent=starConfirm(preview[0]);
   $('#starHint').textContent=starHint(preview);
 }
 audio('tap');
}
function releaseStar(commit,e){
 const d=dragStar;
 if(!d||e?.pointerId!=null&&e.pointerId!==d.pointer)return;
 if(commit)starPreview(e);
 dragStar=null;
 if(d.rail.hasPointerCapture(d.pointer))d.rail.releasePointerCapture(d.pointer);
 const old=(d.ghost||d.tile).getBoundingClientRect();
 d.ghost?.remove();
 if(d.game!==G||G?.phase!==d.phase||dialog)return;
 if(commit){
   if(d.ghost&&!d.moved)pickKeji(d.key);
   else if(d.hit){
     if(d.hand)swapKeji(d.nodes.indexOf(d.hit.querySelector('.starTile')),d.start);
     else swapKeji(d.start,d.hands.indexOf(d.hit));
     audio('tile');
   }else if(d.start!==d.to){
     G.order=reorder(G.order,d.start,d.to);audio('tile');
     if(G.keji)G.keji.pick=null;
   }
 }
 render();
 const target=$('[data-key="'+d.key+'"]');
 if(target&&commit){
   const end=target.getBoundingClientRect();
   if(canAnimate())target.animate([{transform:'translate('+(old.left-end.left)+'px,'+(old.top-end.top)+'px) scale(1.07)'},{transform:'none'}],{duration:145,easing:'ease-out'});
   target.focus({preventScroll:true});
 }
}
document.addEventListener('pointerdown',e=>{
 const tile=e.target.closest('.starTile,.kejiHand');
 if(!tile||!['stars','keji'].includes(G?.phase)||moving||dialog||dragStar||!e.isPrimary||e.button!==0)return;
 const rail=$('.starRail'),nodes=Array.from(rail.querySelectorAll('.starTile'));
 const hand=tile.classList.contains('kejiHand'),hands=Array.from(document.querySelectorAll('.kejiHand'));
 const step=nodes.length<2?1:nodes[1].getBoundingClientRect().left-nodes[0].getBoundingClientRect().left;
 const start=(hand?hands:nodes).indexOf(tile);
 if(step<=0||start<0)return;
 e.preventDefault();
 rail.setPointerCapture(e.pointerId);
 const d=dragStar={game:G,phase:G.phase,pointer:e.pointerId,x:e.clientX,y:e.clientY,key:+tile.dataset.key,rail,tile,nodes,hands,hand,step,start,to:start};
 if(G.keji){
   d.bounds=rail.getBoundingClientRect();
   const box=tile.querySelector('.tile').getBoundingClientRect();
   d.ghost=document.createElement('div');d.ghost.className='kejiGhost';
   d.ghost.setAttribute('aria-hidden','true');
   d.ghost.style.cssText='left:'+box.left+'px;top:'+box.top+'px;--w:'+box.width+'px';
   d.ghost.append(tile.querySelector('.tile').cloneNode(true));document.body.append(d.ghost);
 }
 tile.classList.add('dragging');if(!hand)tile.parentElement.classList.add('dropHere');
});
// 由指针事件处理拖动与点选，避免触屏滑动后的合成点击吞掉下一次确认。
document.addEventListener('touchstart',e=>{
 if(dragStar&&e.cancelable&&e.target.closest('.starTile,.kejiHand'))e.preventDefault();
},{passive:false});
document.addEventListener('pointermove',starPreview);
document.addEventListener('pointerup',e=>releaseStar(true,e));
for(const ev of ['pointercancel','lostpointercapture'])document.addEventListener(ev,e=>releaseStar(false,e));
window.addEventListener('blur',()=>releaseStar(false));
window.addEventListener('resize',()=>releaseStar(false));
document.addEventListener('keydown',e=>{
 if(dragStar&&e.key==='Escape'){releaseStar(false);return}
 const node=e.target.closest?.('.starTile,.kejiHand');
 if(!node||dragStar||dialog||!['stars','keji'].includes(G?.phase))return;
 if(G.keji&&['Enter',' '].includes(e.key)){
   e.preventDefault();pickKeji(+node.dataset.key);render();
   $('[data-key="'+node.dataset.key+'"]').focus({preventScroll:true});return;
 }
 if(!node.matches('.starTile')||!['ArrowLeft','ArrowRight'].includes(e.key))return;
 e.preventDefault();
 const from=G.order.indexOf(+node.dataset.key),to=from+(e.key==='ArrowRight'?1:-1);
 if(to<0||to>=G.order.length)return;
 G.order=reorder(G.order,from,to);render();audio('tap');
 $('.starTile[data-key="'+node.dataset.key+'"]').focus({preventScroll:true});
});

// 换牌动画使用结算前的手牌位置和结算后的落点。动画仅用于展示，不重新执行技能。
function canAnimate(){return !document.hidden&&!reducedMotion()&&typeof Element.prototype.animate==='function'}
function spot(el){
 if(!el)return null;
 let r=el.getBoundingClientRect();
 return r.width?{x:r.left+r.width/2,y:r.top+r.height/2,w:r.width,el}:null;
}
function handSpots(){
 return Array.from(document.querySelectorAll('.hand .handtile .tile')).map(el=>({...spot(el),t:+el.dataset.t}));
}
function seatSpot(i,idx){
 if(i===9)return spot($('.tools .pile'));
 if(i>=5)return spot(document.querySelectorAll('.r'+(i-5)+' .tile')[idx])||spot($('.compass'));
 if(i===4)return spot($('.compass'));
 const row=$('.s'+i+' .backs');
 return spot(row?.children[Math.floor(row.children.length/2)])||spot($('.s'+i+' .portrait'));
}
function wayPoint(rect,scale,angle=0){
 return 'translate3d('+rect.x+'px,'+rect.y+'px,0) translate(-50%,-50%) rotate('+angle+'deg) scale('+scale+')';
}
function flyCard(layer,m,a,b,delay,duration,offset,midY,groupSize){
 const known=m.t!==null;
 const w=known?Math.round(Math.min(78,innerWidth*.143,innerHeight*.142)):33;
 const card=document.createElement('div');
 card.className='flyingTile'+(known?' litCard':' concealed');
 card.style.setProperty('--w',w+'px');
 card.innerHTML=known?tile(m.t):'<span class="hiddenBack"></span>';
 const text=document.createElement('div');text.className='travelLabel';
 if(known){
   const source=m.from===9?'弃牌区':m.from===4?(m.skill==='观星'?'牌顶':'牌堆'):m.from>=5?label(m.from-5)+'的牌河':label(m.from);
   const dest=m.to===9?'弃牌区':label(m.to);
   const compact=groupSize>1&&innerWidth<=660;
   if(groupSize>1)card.classList.add('grouped');
   text.textContent=source+' → '+dest+(compact?'\n':'　')+name(m.t);
   card.append(text);
 }
 layer.append(card);
 const center={x:Math.round(innerWidth/2+offset),y:Math.round(midY)};
 if(!known){center.x=(a.x+b.x)/2;center.y=(a.y+b.y)/2-22}
 const ease='cubic-bezier(.2,.65,.3,1)',tilt=(a.x>b.x?1:-1)*7;
 const startScale=m.from===0||m.from>=5?a.w/w:Math.min(.66,a.w/w);
 const endScale=m.to===0?b.w/w:Math.min(.65,Math.max(.18,b.w/w));
 const frames=[
  {offset:0,opacity:m.wave?0:1,transform:wayPoint(a,startScale)},
  {offset:.022,opacity:1,transform:wayPoint(a,startScale),easing:ease},
  {offset:.16,opacity:1,transform:wayPoint({x:a.x*.6+center.x*.4,y:a.y*.6+center.y*.4-12},.91,tilt),easing:ease},
  {offset:.3,opacity:1,transform:wayPoint(center,1)},
  {offset:.63,opacity:1,transform:wayPoint(center,1),easing:'cubic-bezier(.58,.04,.94,.56)'},
  {offset:.93,opacity:1,transform:wayPoint(b,endScale)},
  {offset:1,opacity:0,transform:wayPoint(b,endScale)}
 ];
 if(known)text.animate([{opacity:0},{offset:.24,opacity:0},{offset:.31,opacity:1},{offset:.65,opacity:1},{offset:.73,opacity:0},{opacity:0}],{delay,duration,fill:'both'});
 const flight=card.animate(frames,{delay,duration,fill:'both'});
 if(b.el){
   const hit=m.to===0?b.el:(m.to===4?b.el:b.el.closest('.backs')||b.el);
   hit.animate([{filter:'brightness(1)'},{filter:'brightness(1.7) drop-shadow(0 0 8px #ffd86f)'},{filter:'brightness(1)'}],{delay:delay+duration*.88,duration:260});
 }
 return flight.finished;
}
async function playMoves(moves){
 moving=true;
 const game=G,layer=document.createElement('div');
 layer.className='travelLayer';layer.setAttribute('aria-hidden','true');
 const alarms=[],hide=[],running=[];
 let finish,deadline;
 const interrupted=new Promise(resolve=>finish=resolve);
 const stop=()=>finish();
 try{
   if(G.effect&&G.effect!==lastFlash)audio('skill');
   pop.className='';clearTimeout(flashTimer);
   main.classList.add('inTransit');
   const before=handSpots();
   for(let m of moves){
     m.a=m.from===0?before[m.src]:m.skill==='观星'&&m.from===4?spot($('.starTile .tile')):seatSpot(m.from,m.src);
     if(m.from===0&&m.a)m.a.moved=true;
   }
   main.inert=true;
   const animateTable=render(true),waves=[];
   const skill=moves[0];
   const bar=$('.bar');
   if(bar)bar.dataset.skill=who(G.ps[skill.owner])+' · '+skill.skill;
   document.body.append(layer);
   const after=handSpots(),desk=spot($('.table')),midY=desk.y-10;
   for(let m of moves){
     if(m.to===0){
       const dest=after[m.dst];
       m.b=dest&&dest.t===m.t&&!dest.moved?dest:after.find(r=>!r.moved&&r.t===m.t);
       if(m.b){
         m.b.moved=true;hide.push(m.b.el);
         m.b.el.style.visibility='hidden';
       }
     }else m.b=seatSpot(m.to);
   }
   const visible=moves.some(m=>m.t!==null);
   const duration=visible?Math.max(635,1030/Math.sqrt(speed)):440/speed;
   let end=0,pileArrival=0;
   for(const wave of [...new Set(moves.map(m=>m.wave))].sort((a,b)=>a-b)){
     const batch=moves.filter(m=>m.wave===wave&&m.a&&m.b);
     if(!batch.length)continue;
     const faceUp=batch.filter(m=>m.t!==null),base=end;
     waves[wave]=base;
     const spacing=Math.min(202,innerWidth/(faceUp.length+.28));
     batch.forEach((m,i)=>{
       const j=faceUp.indexOf(m);
       const shift=j<0?0:(j-(faceUp.length-1)/2)*spacing;
       const delay=base+i*(visible?64:24);
       running.push(flyCard(layer,m,m.a,m.b,delay,duration,shift,midY,faceUp.length));
       if(m.to===0)alarms.push(setTimeout(()=>{m.b.el.style.visibility=''},delay+duration*.92));
       end=Math.max(end,delay+duration);
       if(m.to===9)pileArrival=delay+duration*.88;
     });
     alarms.push(setTimeout(()=>audio('tile'),base+duration*.9));
   }
   animateTable?.({waves,end,pileArrival,skill:skill.skill});
   // 其余手牌从真实旧位置滑入新位置，重复牌也只占用一个落点。
   for(const to of after){
     if(to.moved)continue;
     const from=before.find(x=>!x.moved&&x.t===to.t);
     if(!from)continue;
     from.moved=true;
     const dx=from.x-to.x,dy=from.y-to.y;
     if(Math.abs(dx)+Math.abs(dy)>1)to.el.animate([{transform:'translate('+dx+'px,'+dy+'px) scale('+from.w/to.w+')'},{transform:'none'}],{duration:260,easing:'ease-out'});
   }
   window.addEventListener('resize',stop);
   document.addEventListener('visibilitychange',stop);
   deadline=setTimeout(stop,end+300);
   await Promise.race([Promise.allSettled(running),interrupted]);
 }finally{
   clearTimeout(deadline);alarms.forEach(clearTimeout);
   window.removeEventListener('resize',stop);
   document.removeEventListener('visibilitychange',stop);
   hide.forEach(el=>el.style.visibility='');
   layer.remove();main.classList.remove('inTransit');moving=false;
   main.inert=!!dialog;
   if(G===game)pump(true);
 }
}


// 基础动作与原有响应窗口并行。只记录本次重绘所需的座位和索引，不阻塞输入。
let pendingTable=[],flightLayer,shuffleLayer;
tableCue=(kind,data)=>{
 const cue={game:G,kind,i:G.cur,...data};
 if(kind==='charge')cue.level=G.ps[cue.i][charges[cue.id].key];
 pendingTable.push(cue);
};
const rackSelector=i=>i?'.s'+i:'.mine';
const groupNode=(i,j)=>document.querySelectorAll(rackSelector(i)+' .melds>span')[j];
const lastRiver=i=>spot($('.r'+i+' .tile:last-child'));
const avatarSpot=i=>spot($(rackSelector(i)+' .portrait'));
function clearTableFlights(){
 flightLayer?.remove();flightLayer=null;
 shuffleLayer?.remove();shuffleLayer=null;
}
window.addEventListener('resize',clearTableFlights);
document.addEventListener('visibilitychange',clearTableFlights);
// 只展示牌背。连锁结算在同一次重绘中可能洗牌多次，合并显示总张数。
function showReshuffle(count,delay,rate){
 const from=seatSpot(9),to=seatSpot(4);
 if(!from||!to)return;
 shuffleLayer?.remove();
 const layer=document.createElement('div');
 shuffleLayer=layer;layer.className='travelLayer shuffleFlight';
 layer.setAttribute('aria-hidden','true');document.body.append(layer);
 const n=Math.min(count,7),w=Math.min(39,innerWidth*.08,innerHeight*.076);
 const mid={x:to.x,y:Math.max(from.y+w*1.3,to.y-w*1.6)};
 for(let j=0;j<n;j++){
   const card=document.createElement('div'),k=j-(n-1)/2;
   card.className='flyingTile';card.dataset.motion='reshuffle';
   card.style.setProperty('--w',w+'px');
   card.innerHTML='<span class="hiddenBack"></span>';layer.append(card);
   const fan={x:mid.x+k*w*.86,y:mid.y+Math.abs(k)*w*.12};
   const cross={x:mid.x-k*w*.47,y:mid.y+w*(j%2 ? .2 : -.2)};
   card.animate([
     {opacity:0,transform:wayPoint(from,.32)},
     {opacity:1,transform:wayPoint(fan,1,k*11),offset:.38},
     {opacity:1,transform:wayPoint(cross,.95,-k*8),offset:.66},
     {opacity:1,transform:wayPoint(to,.55),offset:.91},
     {opacity:0,transform:wayPoint(to,.25)}
   ],{duration:560/rate,delay:(delay+j*16)/rate,easing:'ease-in-out'});
 }
 const tip=document.createElement('span');
 tip.className='motionNote';tip.textContent='弃牌洗入牌堆 · '+count+' 张';layer.append(tip);
 tip.style.left=Math.max(4,Math.min(innerWidth-tip.offsetWidth-4,to.x-tip.offsetWidth/2))+'px';
 tip.style.top=Math.max(4,mid.y-w*1.05-tip.offsetHeight)+'px';
 to.el.animate([{filter:'none'},{filter:'brightness(1.65) drop-shadow(0 0 9px #ffd86f)'},{filter:'none'}],
   {delay:(delay+430)/rate,duration:390/rate});
 const pulse=tip.animate([{opacity:0},{opacity:1,offset:.15},{opacity:1,offset:.8},{opacity:0}],
   {duration:1020/rate,delay:delay/rate});
 pulse.onfinish=()=>{layer.remove();if(shuffleLayer===layer)shuffleLayer=null};
}
function prepareTableMotion(){
 flightLayer?.remove();flightLayer=null;
 const queued=pendingTable.filter(c=>c.game===G);
 pendingTable=[];
 if(!queued.length||!canAnimate())return;
 const shuffled=queued.reduce((n,c)=>c.kind==='reshuffle'?n+c.count:n,0);
 const cues=G.shortage?[]:queued.filter(c=>c.kind!=='reshuffle');
 if(!cues.length&&!shuffled)return;
 const old=cues.some(c=>!c.i)?handSpots():[],wall=spot($('.compass'));
 for(const c of cues){
   if(c.kind==='draw'){
     const pick=c.choice;
     if(pick?.market)c.start=marketSpot(pick.index);
     else if(pick){
       c.start=spot($('[data-do="pickTop '+pick.index+'"] .tile'));
       c.other=spot($('[data-do="pickTop '+(1-pick.index)+'"] .tile'));
     }else if(c.peek)c.start=spot($('.peek[aria-label="牌堆顶五张"] .tile'));
   }
   if(c.kind==='skill'){
     // 取旧画面上的真实起点，尤其是已经被移除的副露、盲选牌和换牌草稿。
     if(c.group!=null)c.sources=Array.from(document.querySelectorAll(rackSelector(c.i)+' .melds>span')).slice(c.group).flatMap(el=>Array.from(el.querySelectorAll('.tile'),spot));
     if(c.blind)c.sources=c.blind.map(j=>spot(document.querySelectorAll('.blindTiles .tile')[j]));
     if(c.choice!=null)c.sources=[spot(document.querySelectorAll('.guPick .tile')[c.choice])];
     if(c.fact)c.sources=Array.from(document.querySelectorAll('.guFact .tile'),spot).slice(-3);
     if(c.exchange&&!c.i)c.sources=c.keys.map(k=>spot($('[data-key="'+k+'"] .tile')));
   }
   if(c.from!=null)c.river=lastRiver(c.from);
   if(c.kind==='win'&&G.last&&!G.last.gift&&!G.last.raid){
     c.river=G.last.rob?spot(groupNode(G.last.from,G.last.j)):lastRiver(G.last.from);
   }
   if(c.kind==='discard'&&!c.i&&old[c.index])old[c.index].used=true;
 }
 return ({waves=[],end=0,pileArrival=0,skill}={})=>{
   const rate=Math.sqrt(speed);
   const refillDelay=shuffled?460:0;
   if(shuffled)showReshuffle(shuffled,Math.max(pileArrival*rate,cues.some(c=>c.lost?.length)?205:0),rate);
   if(!cues.length||dialog)return;
   const hand=cues.some(c=>!c.i)?handSpots():[],layer=document.createElement('div');
   flightLayer=layer;layer.className='travelLayer basicFlights';layer.setAttribute('aria-hidden','true');
   document.body.append(layer);
   const runs=[];
   function fly(kind,t,a,b,ms,delay=0,fade=false,spread=0){
     if(!a||!b)return;
     const node=document.createElement('div'),w=Math.min(64,innerWidth*.13,innerHeight*.12);
     node.className='flyingTile';node.dataset.motion=kind;
     node.style.setProperty('--w',w+'px');
     node.innerHTML=t==null?'<span class="hiddenBack"></span>':tile(t);
     layer.append(node);
     const duration=ms/rate,wait=delay/rate;
     const mid={x:Math.max(w/2,Math.min(innerWidth-w/2,(a.x+b.x)/2+spread)),y:(a.y+b.y)/2-12};
     const frames=[
       {transform:wayPoint(a,Math.min(1.6,a.w/w)),opacity:1},
       {transform:wayPoint(mid,kind==='win'?1.25:(kind==='draw'&&t==null ? .65 : 1)),opacity:1,offset:.46},
       {transform:wayPoint(b,Math.min(1.6,b.w/w)),opacity:fade?0:1}
     ];
     const anim=node.animate(frames,{duration,delay:wait,easing:'cubic-bezier(.24,.55,.32,1)'});
     runs.push(anim.finished);
     if(!fade){
       // 牌已可点，长延时的补牌先保留淡色牌面。
       const opacity=kind==='gain'&&wait>80 ? .42 : 0;
       b.el.animate([{opacity},{opacity,offset:.86},{opacity:1}],{duration:duration+wait});
     }
   }
   const consume=t=>{
     const a=old.find(x=>!x.used&&x.t===t);
     if(a)a.used=true;
     return a;
   };
   const forming=cues.some(c=>c.kind==='meld'||c.kind==='add');
   const center=wall||spot($('.compass')),pile=spot($('.tools .pile'))||center;
   const tail=Math.max(0,end*rate-225);
   const deskBottom=$('.table').getBoundingClientRect().bottom,lines=[0,0,0,0];
   function caption(i,text,delay=0,from=null,tone='',charge=null){
     const head=avatarSpot(i);
     if(!head)return;
     const tip=document.createElement('span');
     tip.className='motionNote';tip.textContent=text;
     if(tone)tip.classList.add(tone);
     if(charge){
       const {id,delta,level}=charge,limit=charges[id].limit;
       const bar=document.createElement('span'),fill=document.createElement('i');
       bar.className='chargeMeter';bar.append(fill);tip.append(bar);
       if(delta<0)fill.style.background='#ff986c';
       fill.animate([level-delta,level].map(n=>({transform:'scaleX('+n/limit+')'})),
         {delay:(delay+95)/rate,duration:330/rate,fill:'both',easing:'ease-out'});
     }
     layer.append(tip);
     const x=Math.max(8,Math.min(innerWidth-tip.offsetWidth-8,head.x-tip.offsetWidth/2));
     const row=lines[i];lines[i]+=tip.offsetHeight+2;
     const y=Math.max(4,Math.min(innerHeight-tip.offsetHeight-4,i?head.y+head.w*.6+row:deskBottom-tip.offsetHeight-8-row));
     tip.style.left=x+'px';tip.style.top=y+'px';
     const start=from?'translate('+(from.x-x-tip.offsetWidth/2)+'px,'+(from.y-y)+'px)':'translateY(6px)';
     runs.push(tip.animate([{opacity:0,transform:start},{opacity:1,transform:'none',offset:from ? .48 : .16},
       {opacity:1,offset:.78},{opacity:0,transform:'translateY(-5px)'}],{delay:delay/rate,duration:(from?900:680)/rate,easing:'ease-out'}).finished);
   }
   let offset=0;
   const retaliation=cues.some(c=>c.title==='刚烈');
   for(const c of cues){
     const {i,kind,t,j}=c,origin=i?seatSpot(i):avatarSpot(i);
     if(kind==='skill'){
       const {lost=[],got=[],to='pile',title}=c;
       const onTable=i?origin:avatarSpot(0);
       const store=i?avatarSpot(i):spot($(to==='vault'?'.vaultBtn .tile':'[data-do="jujia"]'));
       const dest=to==='pile'?pile:to==='store'||to==='vault'?store||onTable:center;
       const judge=c.judge&&spot($('.luoTiles .tile:last-child'));
       const base=c.wave!=null?(waves[c.wave]||0)*rate:c.after?tail:offset+(forming?180:judge?145:title==='独进'?90:0);
       const summary=to==='vault'?(c.retrieve?'交换藏牌':'藏一补一'):c.group!=null?'弃 '+lost.length+' · 补 '+c.refill:
         c.exchange?(got.length?'换 '+got.length+' 张':'重排牌顶'):
         lost.length?'弃 '+lost.length+(got.length?' 补 '+got.length:''):got.length>1?'摸 '+got.length:'';
       const paired=cues.some(x=>x!==c&&x.i===i&&x.title===title);
       if(!c.judge&&(lost.length||got.length||to==='top')){
         if(!paired)caption(i,title+(summary?' · '+summary:''),base);
         else if(got.length)caption(i,title+' · 摸 '+got.length+' 弃 '+got.length,base);
       }
       // 大批量弃牌用一叠牌和数量表示，避免焚城、洛神占满小屏。
       const n=Math.min(5,lost.length);
       for(let k=0;k<n;k++){
         const v=lost[k],index=c.indices?.[k];
         const own=!i&&!c.exchange&&c.group==null&&!judge;
         const slot=own&&old[index]?.t===v&&!old[index].used?old[index]:null;
         if(slot)slot.used=true;
         const a=judge||c.sources?.[k]||slot||(own&&consume(v))||onTable;
         const shown=!i||c.judge||c.fact||c.group!=null||to==='pile'&&!active(11);
         fly(to,shown?v:null,a,dest,250,base+16*k,true,(k-(n-1)/2)*Math.min(45,innerWidth*.09));
       }
       const delay=base+(lost.length?160:0)+refillDelay;
       for(const [k,v] of got.entries()){
         const fixed=hand[c.start+k];
         const b=i?origin:fixed?.t===v&&!fixed.used?fixed:
           hand.find(x=>!x.used&&x.t===v&&x.el.closest('.received'))||hand.find(x=>!x.used&&x.t===v);
         if(!b)continue;
         b.used=true;
         const a=judge||(to==='store'||c.retrieve?dest:center);
         fly('gain',!i||judge?v:null,a,b,230,delay+18*k,!!i,(k-(got.length-1)/2)*32);
       }
       if(!c.judge)offset+=110;
     }else if(kind==='reveal'){
       c.cover.forEach((n,s)=>{
         if(n!=null)flipTiles(Array.from(document.querySelectorAll('.r'+s+' .tile')).slice(n),rate);
       });
       caption(i,'兵不厌诈 · 揭开扣牌');
     }else if(kind==='redirect'){
       caption(i,'仁德 · 转移点炮',0,avatarSpot(c.source));
     }else if(kind==='seal'){
       const r=lastRiver(i);
       r?.el.animate([{filter:'brightness(1.7)'},{filter:'grayscale(1)'},{filter:'none'}],{duration:460/rate});
       caption(i,'鬼才 · 封锁');
     }else if(kind==='form'){
       caption(i,'化身 · '+HERO[c.id][0]+' '+HERO[c.id][2]);
       const a=avatarSpot(i);
       if(a){
         const ghost=document.createElement('div');
         ghost.className='motionForm';ghost.innerHTML=portrait(c.id);
         ghost.style.cssText='left:'+a.x+'px;top:'+a.y+'px;--size:'+a.w+'px';
         layer.append(ghost);
         runs.push(ghost.animate([{opacity:0},{opacity:1,offset:.18},{opacity:1,offset:.72},{opacity:0}],{duration:700/rate}).finished);
       }
     }else if(kind==='discard'){
       if(c.fury)caption(i,'咆哮 · 额外出牌');
       const dest=lastRiver(i);
       if(dest)fly(kind,dest.el.hasAttribute('data-t')?+dest.el.dataset.t:null,i?origin:old[c.index],dest,205,Math.max(Math.min(260,offset*2),forming?165:0));
     }else if(kind==='draw'){
       const dest=i?spot($('.s'+i+' .backs i:last-child')):hand[c.index];
       const pick=c.choice,delay=Math.max(refillDelay,skill==='突袭'?tail:retaliation?450:forming?200:0);
       if(pick?.market){
         caption(i,'群雄逐鹿 · 取'+name(t),delay);
         fly('refill',pick.refill,center,marketSpot(pick.index),260,delay+165);
       }else if(pick){
         caption(i,'兵精粮足 · 选一弃一',delay);
         fly('unpicked',i&&active(11)?null:pick.discard,c.other||center,pile,280,delay,true,-30);
       }else if(c.bonus)caption(i,'破釜沉舟 · 额外摸牌');
       if(!i&&dest?.t!==t)continue;
       if(!i)dest.used=true;
       fly(kind,i&&!pick?.market&&!c.peek?null:t,c.start||wall||center,dest||origin,pick?290:190,delay,i!==0);
     }else if(kind==='meld'||kind==='add'){
       const group=groupNode(i,j);
       if(!group)continue;
       const skills=G.ps[i].melds[j]?.skills;
       if(skills?.length){
         caption(i,skillLabel(skills)+'成组',150);
         group.animate([{filter:'none'},{filter:'brightness(1.45) drop-shadow(0 0 6px #ffd67d)'},{filter:'none'}],{delay:190/rate,duration:500/rate});
       }
       const nodes=Array.from(group.querySelectorAll('.tile'));
       if(nodes.length===4&&G.phase!=='end')showInk('杠');
       let claimed=c.river;
       nodes.forEach((el,k)=>{
         if(kind==='add'&&k!==3)return;
         const v=+el.dataset.t,river=v===t&&claimed;
         if(river)claimed=null;
         const src=river||(i?origin:consume(v));
         fly(river?'claim':kind,v,src,spot(el),river?290:230,k*15);
       });
     }else if(kind==='offer'){
       const b=spot(groupNode(i,j));
       if(b){
         fly(kind,active(11)?null:t,i?origin:old.find(x=>x.t===t),{...b,w:42},240,0,true);
         b.el.animate([{filter:'brightness(1.6) drop-shadow(0 0 6px #ffd86f)'},{filter:'none'}],{delay:150/rate,duration:440/rate});
       }
     }else if(kind==='win'){
       for(const r of G.results){
         const a=c.river||(G.last?avatarSpot(G.last.from):r.i?avatarSpot(r.i):hand.at(-1));
         if(r.tile!=null)fly(kind,r.tile,a,avatarSpot(r.i),580,0,true);
       }
       if(blood())for(const s of G.battle.hurt){
         const out=G.battle.out.includes(s),rack=rackSelector(s);
         caption(s,out?'−1 血 · 败退':'−1 血',255,null,'lifeDown');
         const badge=$(rack+' .badge');
         badge?.animate([{filter:'none',opacity:1},{filter:'sepia(1) saturate(5) brightness(1.5)',offset:.24},
           {filter:out?'grayscale(1)':'none',opacity:out ? .68 : 1}],{delay:235/rate,duration:610/rate,fill:'backwards'});
         if(out)for(const el of document.querySelectorAll(s?rack+' .rack':'.hand,.mine .melds'))
           el.animate([{opacity:1},{opacity:0}],{delay:350/rate,duration:470/rate,fill:'forwards'});
       }
     }
   }
   for(const cue of cues){
     const {kind,i,id,delta,title}=cue;
     const rack=rackSelector(i);
     if(kind==='heal'){
       caption(i,'+'+(delta??0.5)+' 血',210,null,'lifeUp');
       const heart=document.querySelectorAll(rack+' .vital svg')[Math.ceil(G.ps[i].hp)-1];
       heart?.animate([{transform:'scale(.7)'},{transform:'scale(1.65)',filter:'drop-shadow(0 0 5px #91ffc8)'},{transform:'none'}],{delay:180/rate,duration:450/rate});
     }else if(kind==='charge'||kind==='ready'){
       if(kind==='charge')caption(i,HERO[id][2]+' '+(delta>0?'+':'−')+Math.abs(delta),forming?140:0,null,'',cue);
       else if(title)caption(i,title);
       $(rack+' .bio small')?.animate([{color:'#fff4ce'},{color:delta<0?'#ffa784':'#ffdd74',textShadow:'0 0 8px #e29b38',offset:.32},{textShadow:'none'}],{duration:600/rate});
     }
   }
   if(!moving&&cues.some(c=>!c.i&&(['discard','meld','add'].includes(c.kind)||c.kind==='skill'&&c.lost?.length&&!c.judge))){
     for(const b of hand){
       if(b.used)continue;
       const a=consume(b.t);
       if(!a||!b.w||!a.w)continue;
       const dx=a.x-b.x,dy=a.y-b.y;
       if(Math.abs(dx)+Math.abs(dy)>1)b.el.animate([
         {transform:'translate('+dx+'px,'+dy+'px) scale('+a.w/b.w+')'},{transform:'none'}
       ],{duration:155/rate,easing:'ease-out'});
     }
   }
   Promise.allSettled(runs).then(()=>{layer.remove();if(flightLayer===layer)flightLayer=null});
 };
}
function marketSpot(k){
 return spot($('[data-do="pickPublic '+k+'"] .tile'))||spot(document.querySelectorAll('.peek[aria-label="群雄逐鹿公共牌"] .tile')[k]);
}
function flipTiles(nodes,rate){
 Array.from(nodes).forEach((el,k)=>el.animate([
   {transform:'perspective(300px) rotateY(90deg)',filter:'brightness(.5)'},
   {transform:'perspective(300px) rotateY(-8deg)',filter:'brightness(1.45)',offset:.74},
   {transform:'none',filter:'none'}
 ],{duration:320/rate,delay:Math.min(280,k*36)/rate,fill:'backwards'}));
}

function highlightPicks(selector,index){
 if(!canAnimate())return;
 const nodes=document.querySelectorAll(selector+' button');
 nodes.forEach((el,j)=>{
   if(!el.classList.contains('picked')||index!=null&&j!==index)return;
   el.animate([{filter:'brightness(1.5)',scale:'.92'},{scale:'1.05',offset:.56},{scale:'1'}],
     {duration:260/Math.sqrt(speed),easing:'ease-out'});
 });
}
// 只记录本人在结算面板中选过的实牌。滚出视口的选项从原座位出发。
function captureRefit(){
 const b=G.battle,clip=$('.warResult .scroll')?.getBoundingClientRect();
 const read=(key,j)=>Array.from(document.querySelectorAll('[data-do="'+key+' '+j+'"] .tile'),el=>{
   const a=spot(el);
   return {t:+el.dataset.t,a:a&&clip&&a.y>=clip.top&&a.y<=clip.bottom?a:null};
 });
 const keep=b.keep.flatMap(j=>read('reserve',j));
 const lost=b.recast.flatMap(j=>read('refitCard',j)),returned=[];
 if(b.trim)lost.push(...keep.splice(0));
 for(const j of b.groups){
   const tiles=read('refitGroup',j);
   returned.push(...tiles.slice(0,3));lost.push(...tiles.slice(3));
 }
 return {round:[],keep,lost,returned,draw:!b.winners.length};
}
// 事件和续局已经结算。仅按快照重放，按一下可以直接看结果。
async function playEvents(batch){
 const game=G,rate=Math.sqrt(speed),layer=document.createElement('div');
 const originalHand=$('.hand');
 const old=handSpots(),groups=G.ps.map((_,i)=>spot($(rackSelector(i)+' .melds')));
 const before=G.ps.map((_,i)=>$(rackSelector(i)+' .portrait')?.cloneNode(true));
 const runs=[];
 let finish,deadline,end=0;
 const interrupted=new Promise(resolve=>finish=resolve);
 const stop=()=>finish();
 const key=e=>{if(e.key==='Escape'||e.key===' '||e.key==='Enter'){e.preventDefault();stop()}};
 moving=true;
 try{
   main.inert=true;main.classList.add('inTransit');
   const animate=render(true);
   animate?.();
   const desk=$('.table').getBoundingClientRect(),x=desk.left+desk.width/2,y=desk.top+desk.height/2;
   const w=Math.min(59,innerWidth*.115,desk.height*.155);
   const mid={x,y,w},pile=seatSpot(9)||mid,hand=handSpots();
   const mineSpot=spot($('.hand'))||avatarSpot(0);
   const pos=i=>i?seatSpot(i)||avatarSpot(i):{...mineSpot,w};
   const dest=t=>{const b=hand.find(h=>!h.arrived&&h.t===t);if(b)b.arrived=true;return b||pos(0)};
   layer.className='travelLayer eventFlight';
   layer.innerHTML='<button type="button" aria-label="跳过事件动画">跳过 ›</button>';
   if(batch[0].round)layer.firstChild.setAttribute('aria-label','跳过续局动画');
   document.body.append(layer);
   layer.addEventListener('click',stop);
   window.addEventListener('resize',stop);
   document.addEventListener('visibilitychange',stop);
   document.addEventListener('keydown',key);
   function run(el,frames,at,ms){
     end=Math.max(end,at+ms);
     runs.push(el.animate(frames,{delay:at/rate,duration:ms/rate,easing:'ease-in-out'}).finished);
   }
   function tag(text,where,at,ms,from){
     if(!where)return;
     const el=document.createElement('span');el.className='motionNote';
     el.textContent=text;layer.append(el);
     const left=Math.max(5,Math.min(innerWidth-el.offsetWidth-5,where.x-el.offsetWidth/2));
     const top=Math.max(4,Math.min(innerHeight-el.offsetHeight-4,where.y-el.offsetHeight/2));
     el.style.left=left+'px';el.style.top=top+'px';
     run(el,[{opacity:0,transform:from?'translate('+(from.x-where.x)+'px,'+(from.y-where.y)+'px)':'translateY(6px)'},
       {opacity:1,offset:.14},{opacity:1,transform:'none',offset:from ? .57 : .28},{opacity:1,offset:.87},{opacity:0}],at,ms);
   }
   function card(kind,t,a,b,at,ms,bend=0,via=null){
     if(!a||!b)return;
     const el=document.createElement('div');
     el.className='flyingTile';el.dataset.motion=kind;el.style.setProperty('--w',w+'px');
     el.innerHTML=t==null?'<span class="hiddenBack"></span>':tile(t);
     layer.append(el);
     if(kind==='public'){
       const transform=wayPoint(a,1);
       run(el,[{transform,opacity:1},{transform,opacity:1}],at,ms);
       return;
     }
     const m=via||{x:(a.x+b.x)/2+bend,y:(a.y+b.y)/2-12};
     const scale=p=>Math.min(1,Math.max(.48,p.w/w));
     run(el,[{transform:wayPoint(a,scale(a)),opacity:0},
       {opacity:1,offset:.08},{transform:wayPoint(m,m.scale||1,via?0:bend*.12),offset:.36},
       {transform:wayPoint(m,m.scale||1),offset:.64},{opacity:1,offset:.92},
       {transform:wayPoint(b,scale(b)),opacity:0}],at,ms);
   }
   function pulse(el,at=0){
     if(el)run(el,[{filter:'none'},{filter:'brightness(1.65) drop-shadow(0 0 9px #ffc45a)'},{filter:'none'}],at,550);
   }
   const {id,counts,indices,sent,got,restore,value}=batch[0];
   const {round,keep,lost,returned,draw}=batch[0];
   const title=round?'血战 · 第 '+G.stage+' 局':catalog[id][0],above={x,y:y-w*1.34};
   const seatLabel=i=>{
     const a=avatarSpot(i);
     return {x:a.x,y:a.y+(i?a.w*.63:-a.w*.68)};
   };
   // 结算后的整副牌等移交完成再显示，避免新旧手牌同时出现。
   if(id===5||id===7){
     const nodes=document.querySelectorAll('.hand,.openhand'+(id===7?',.melds':''));
     nodes.forEach(el=>el.style.visibility='hidden');
   }
   $('.bar').dataset.skill=title+(restore?' · 恢复原技能':'');
   if(round){
     const local=round[0],first=lost.length||returned.length||keep.length;
     const dealAt=first?650:round.some(s=>s.groups||s.recast)?480:100;
     // 同牌面分配不同落点。保留、收回、补发的牌都在各自到达后显现。
     function arrive(kind,t,a,at,ms,bend){
       const b=dest(t);
       card(kind,t,a,b,at,ms,bend);
       b.el?.animate([{opacity:0},{opacity:1}],{delay:(at+ms-75)/rate,duration:95/rate,fill:'backwards'});
     }
     const spread=(k,n)=>(k-(n-1)/2)*Math.min(w*.9,innerWidth*.6/n);
     lost.forEach(({a,t},k)=>card('recast',t,a||pos(0),pile,k*20,365,spread(k,lost.length)));
     for(const list of [keep,returned])list.forEach(({a,t},k)=>
       arrive(list===keep?'keep':'returnGroup',t,a||groups[0]||pos(0),80+k*25,420,spread(k,list.length)));
     if(first){
       const details=[keep.length&&'留三张',lost.length&&'弃 '+lost.length+' 张',returned.length&&'收回 '+returned.length+' 张'];
       tag(details.filter(Boolean).join(' · '),above,0,640);
     }
     if(local)local.drawn.forEach((t,k)=>arrive('replenish',t,mid,dealAt+k*48,340,spread(k,local.drawn.length)));
     for(const i of living()){
       if(!i)continue;
       const {count,recast,groups:n}=round[i],total=count??recast;
       const desc=count?(draw?'发牌 13 张':'留三补十'):[recast&&'重铸 '+recast,n&&'收回 '+n+' 组'].filter(Boolean).join(' · ');
       if(desc){
         const where=seatLabel(i);
         if(Math.abs(where.x-above.x)<125&&Math.abs(where.y-above.y)<35)where.y=above.y-35;
         tag(desc,where,dealAt,700);
       }
       if(n)for(let k=0;k<3;k++)card('recoverBack',null,groups[i]||avatarSpot(i),pos(i),k*55,390,(k-1)*w);
       if(recast)for(let k=0;k<Math.min(recast,3);k++)card('recastBack',null,pos(i),pile,k*45,330,(k-1)*w);
       for(let k=0;k<Math.min(total,4);k++)card('dealBack',null,mid,pos(i),dealAt+k*65,360,(k-1.5)*w*.32);
     }
     const n=local?.drawn.length;
     tag(draw?'流局 · 重新发牌':n?'补摸 '+n+' 张':local?'保留手牌':'继续观战',above,dealAt,Math.max(720,(n||0)*48+350));
     pulse($('.compass'),dealAt);
   }else if(id===8||id===16){
     // 中途收到的牌可能马上又被换走。逐格更新旧手牌，播完才统一排序。
     const slots=[];
     if(originalHand){
       $('.hand')?.replaceWith(originalHand);
       originalHand.querySelectorAll('.raised,.received').forEach(el=>el.classList.remove('raised','received'));
       slots.push(...handSpots());
     }
     // 六个位置始终固定。每个交换动作使用当时的公共牌，避免提前显示后续结果。
     const slot=k=>({x:x+(k-2.5)*w*1.16,y,w});
     let at=0;
     for(const c of batch){
       if(c.deal||c.remaining){
         const deal=!!c.deal;
         (c.deal||c.remaining).forEach((t,k)=>card(deal?'deal':'clearPool',t,deal?mid:slot(k),deal?slot(k):pile,at+22*k,430));
         tag(deal?'亮出六张公共牌':'剩余公共牌 → 弃牌区',above,at,530);
         at+=540;continue;
       }
       const {i,target,k,give,get,index}=c,market=id===16;
       const own=!i||!market&&!target,ms=own?1050:market?720:560;
       const outgoing=i?get:give;
       const source=own&&(slots[index]?.t===outgoing?slots[index]:slots.find(s=>s.t===outgoing));
       const a=!i&&source||pos(i);
       const b=market?slot(k):!target&&source||pos(target);
       const left={x:x-w*.78,y},right={x:x+w*.78,y};
       if(market){
         c.pool.forEach((t,j)=>{if(j!==k)card('public',t,slot(j),slot(j),at,ms)});
         tag(label(i)+' · '+name(give)+' 换 '+name(get),above,at,ms);
       }else{
         tag(label(i)+' ⇄ '+label(target),above,at,ms);
         if(own)tag('你交出'+name(i?get:give)+' · 收到'+name(i?give:get),{x,y:y+w*1.23},at,ms);
       }
       card('give',give,a,b,at,ms,0,market?{x:b.x,y:y+w*1.1}:i&&own?right:left);
       card('receive',get,b,a,at,ms,0,market?{x:b.x,y:y-w*.38}:i&&own?left:right);
       if(source){
         const incoming=i?give:get;
         const parent=source.el.parentElement;
         source.el.animate([{opacity:1},{opacity:0}],{delay:at/rate,duration:80/rate,fill:'forwards'});
         parent.style.position='relative';
         parent.insertAdjacentHTML('beforeend',tile(incoming));
         source.el=parent.lastElementChild;source.t=incoming;
         source.el.style.cssText='position:absolute;inset:0';
         source.el.animate([{opacity:0},{opacity:1}],{delay:(at+ms-90)/rate,duration:90/rate,fill:'backwards'});
       }
       at+=ms;
     }
   }else if(id===0||id===24){
     // 先等各家弃补或藏牌飞完，再让庄家正常摸牌。
     const hint=id===0?'弃置换牌':'藏牌补摸';
     tag(hint,mid,0,900);
   }else if(id===7){
     for(const {src,i,count,groups:n} of batch){
       const a=pos(src),b=pos(i);
       const arc={x:x+((a.x+b.x)/2-x)*.8,y:y+((a.y+b.y)/2-y)*.75};
       for(let k=0;k<Math.min(4,count);k++)card('rotate',null,a,b,k*32,850,0,{x:arc.x+(k-1.5)*w*.38,y:arc.y});
       const target=spot($(rackSelector(i)+' .melds'))||b;
       G.ps[i].melds.forEach((m,j)=>m.tiles.forEach((t,k)=>card('rotateGroup',t,groups[src]||a,target,110+j*42,860,0,{x:arc.x+(k-1)*w*.68,y:arc.y+w*.66})));
       tag(count+' 张 · '+n+' 组',seatLabel(i),820,650);
     }
     tag(alive(0)?'你接收'+label(batch.find(c=>!c.i).src)+'的手牌和副露':'存活各家轮换手牌和副露',mid,0,1200);
   }else if(counts){
     const direct=id===6,all=id===5,arrivals=[];
     if(!all){
       // 相同牌面优先留给原本没离开手牌的实体牌。
       old.forEach((a,j)=>{if(!indices.includes(j))dest(a.t)});
       arrivals.push(...got.map(dest));
       arrivals.forEach((b,k)=>{
         if(!b?.el)return;
         b.el.animate([{opacity:0},{opacity:1}],{delay:((direct?930:1100)+24*k)/rate,duration:140/rate,fill:'backwards'});
       });
     }
     if(!direct)tag(all?'混洗手牌 · 保留副露':id===13?'扣牌混洗 · 随机分回':'洗回牌堆 · 等量补摸',{x,y:y+w*1.37},0,1370);
     else if(alive(0))$('.bar').dataset.skill=title+' · 与'+label(opposite(0))+'交换 '+counts[0]+' 张';
     for(const i of living()){
       const a=pos(i),n=Math.min(counts[i],5);
       for(let k=0;k<n;k++){
         const spread=(k-(n-1)/2)*w*.85;
         const src=!i&&!all?old[indices[k]]:a;
         if(direct){
           const j=opposite(i),t=!i?sent[k]:!j?got[k]:null;
           const via=t==null?{x:x+(i===1?1:-1)*w*2.46,y:y+spread*.65,scale:.58}:
             {x:x+(k-(n-1)/2)*w*1.15,y:y+(i?-.82:.82)*w};
           card('trade',t,src,j?pos(j):arrivals[k],k*30,1060,0,via);
         }else{
           const t=!i&&!all?got[k]:null;
           card('collect',!i&&!all?sent[k]:null,src,mid,k*28,475,spread);
           card('redeal',t,mid,t==null?a:arrivals[k],720+k*28,490,spread);
         }
       }
       if(!direct&&counts[i])tag(counts[i]+' 张',seatLabel(i),0,740);
     }
     if(!direct)for(let k=-2;k<=2;k++)card('mix',null,mid,mid,390+18*k,420,0,{x:x+k*w*.69,y});
   }else{
     const seats=living();
     if(id===23){
       const arrow=document.createElement('div');arrow.className='turnArrow';arrow.textContent='↻';
       arrow.style.cssText='left:'+x+'px;top:'+y+'px;font-size:'+w*2+'px';layer.append(arrow);
       run(arrow,[{opacity:0,transform:'translate(-50%,-50%) rotate(-160deg)'},{opacity:1,offset:.38},{opacity:1,offset:.77},{opacity:0,transform:'translate(-50%,-50%) rotate(50deg)'}],0,1080);
       tag(label(G.cur)+' → '+label(nextSeat(G.cur)),above,0,1080);
       pulse(avatarSpot(nextSeat(G.cur))?.el,440);
     }else if(id===19){
       const a={x:x-w,y,w},b={x:x+w,y,w};
       card('alias',value[0],a,a,0,980);card('alias',value[1],a,b,200,780);tag('→',mid,320,650);
     }else if([10,20,21,22,28,4].includes(id)){
       for(const i of seats){
         const p=G.ps[i],a=avatarSpot(i);
         if(!a)continue;
         if(id===20&&before[i]){
           const ghost=document.createElement('div');ghost.className='motionForm';ghost.append(before[i]);
           ghost.style.cssText='left:'+a.x+'px;top:'+a.y+'px;--size:'+a.w+'px';layer.append(ghost);
           run(ghost,[{opacity:1,transform:'translate(-50%,-50%) rotateY(0)'},{opacity:0,transform:'translate(-50%,-50%) rotateY(90deg)'}],0,360);
           flipTiles([a.el],rate);
         }
         const text=id===20?who(p)+' · '+HERO[p.id][2]:id===21?'获得 '+HERO[p.extra][2]:id===22?i?'锦囊':tactics[p.trick][0]:id===28?'锦囊 ×3':HERO[p.id][2];
         tag(text,{x:a.x,y:a.y+(i?a.w*.67:-a.w*.7)},0,1050,id===10?avatarSpot(opposite(i)):mid);
         pulse(a.el,320);
       }
     }else{
       const nodes=id===12||id===25?'.openhand .tile,.handtile.seen .tile':id===17?'.peek .tile':id===31?'.peek[aria-label="群雄逐鹿公共牌"] .tile':'';
       if(nodes)flipTiles(document.querySelectorAll(nodes),rate);
       pulse($('.eventLine'));
       const hints={1:'可吃任意一家',2:'禁吃、碰、明杠',11:'新弃牌扣放 · 仅可胡',12:'每家公开五张手牌',
         15:'摸牌前可额外摸打一次',17:'公开牌顶',18:'存活玩家回复 1 血',25:'手牌实时公开',
         26:'正常摸牌后可换一张',27:'吃、碰、杠、亮牌后可换一张',29:'同点数或任意字牌可作将',
         30:'牌顶二选一',31:'可改取公共牌'};
       tag(hints[id]||eventName(id,value),mid,0,nodes?760:680);
     }
   }
   deadline=setTimeout(stop,end/rate+240);
   await Promise.race([Promise.allSettled(runs),interrupted]);
 }finally{
   clearTimeout(deadline);
   window.removeEventListener('resize',stop);
   document.removeEventListener('visibilitychange',stop);
   document.removeEventListener('keydown',key);
   layer.remove();main.classList.remove('inTransit');main.inert=!!dialog;moving=false;
   if(game===G)pump();
 }
}

document.addEventListener('pointerdown',e=>{
 const card=e.target.closest('.pdSwap button');
 if(!card||!e.isPrimary||e.button!==0||dialog)return;
 const [,side,j]=card.dataset.do.split(' ').map(Number);
 const zone=card.closest('.pdSwap').children[1-side];
 const q=G.qiaoshui;
 let dragging=false,target;
 card.setPointerCapture(e.pointerId);
 function move(ev){
   if(ev.pointerId!==e.pointerId)return;
   const x=ev.clientX-e.clientX,y=ev.clientY-e.clientY;
   if(!dragging&&Math.hypot(x,y)<6)return;
   dragging=true;
   card.classList.add('pdDragging');
   card.style.transform='translate('+x+'px,'+y+'px) scale(1.06)';
   target?.classList.remove('pdTarget');
   target=null;
   const r=zone.getBoundingClientRect();
   if(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom)return;
   let best=Infinity;
   for(const b of zone.querySelectorAll('button')){
     const box=b.getBoundingClientRect(),dist=Math.abs(ev.clientX-box.left-box.width/2);
     if(dist<best){target=b;best=dist}
   }
   target?.classList.add('pdTarget');
 }
 function end(ev){
   if(ev.pointerId!==e.pointerId)return;
   card.removeEventListener('pointermove',move);
   card.removeEventListener('pointerup',end);
   card.removeEventListener('lostpointercapture',end);
   if(ev.type==='pointerup'&&dragging)move(ev);
   card.classList.remove('pdDragging');
   card.style.transform='';
   target?.classList.remove('pdTarget');
   if(ev.type!=='pointerup')return;
   if(!dragging&&card.isConnected&&G?.qiaoshui===q)return click(card.dataset.do,card);
   if(target&&G?.qiaoshui===q&&card.isConnected){
     swapQiaoshui(side,j,+target.dataset.do.split(' ')[2]);
     pump();
   }
 }
 card.addEventListener('pointermove',move);
 card.addEventListener('pointerup',end);
 card.addEventListener('lostpointercapture',end);
});
