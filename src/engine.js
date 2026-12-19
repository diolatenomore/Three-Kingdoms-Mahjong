let G,skillCue,actionCue,tableCue;
const who=p=>HERO[identity(p)][0], actor=()=>G.ps[G.cur], mine=()=>G.ps[0], label=i=>i===0?'你':who(G.ps[i]);
const cooldown=p=>Math.max(0,p.next-p.round);
function note(s){G.log.unshift(s)}
// 座位 0 是自己，4 是牌堆，5 至 8 是各家的牌河，9 是弃牌区。传递手牌时不给旁观者传递牌值。
function transfer(skill,from,to,t,src=-1,dst=-1,wave=0){
 const visible=from===0||to===0||from>=5;
 (G.movements??=[]).push({skill,owner:G.cur,from,to,t:visible?t:null,src:from===0||from>=5?src:-1,dst:to===0?dst:-1,wave});
}
function signal(p,action){G.effect={i:G.ps.indexOf(p),text:action,num:G.log.length}}
// 各技能独立计点。仅开新场和临时换将初始化，血战续局沿用现有点数。
const charges={
 12:{key:'charge',limit:5,passive:true},
 16:{key:'rende',limit:10},
 20:{key:'fencheng',progress:'rivalMelds',initial:4,limit:6,cost:4,passive:true},
 23:{key:'quanji',progress:'quanjiTurns',initial:2,limit:5,passive:true},
 30:{key:'raoshe',limit:7}
};
const chargeKeys=Object.values(charges).flatMap(c=>c.progress?[c.key,c.progress]:[c.key]);
const emptyCharges=Object.fromEntries(chargeKeys.map(k=>[k,0]));
function initialCharge(p,id){
 const c=charges[id];
 if(c?.initial)p[c.key]=c.initial;
}
function countForCharge(p,id){
 if(!skilled(p,id))return;
 const key=charges[id].progress;
 p[key]=(p[key]+1)%3;
 if(!p[key])gainCharge(p,id);
}
function chargeOnMeld(p){
 gainCharge(p,20);
 for(const i of rivals(G.cur))countForCharge(G.ps[i],20);
}
function gainCharge(p,id,amount=1){
 const {key,limit,passive}=charges[id];
 if(!skilled(p,id)||p[key]>=limit)return false;
 const gained=Math.min(amount,limit-p[key]);
 p[key]+=gained;
 tableCue?.('charge',{i:G.ps.indexOf(p),id,delta:gained});
 if(passive){
   note(who(p)+'「'+HERO[id][2]+'」蓄力 +'+gained+'（'+p[key]+'/'+limit+'）');
   skillCue?.(p,id,gained===1?true:gained);
 }
 return true;
}
function useSkill(p,detail='',id=p.id){
 // 咆哮、鬼才、刚烈、独进自动结算。国色选目标、连营追加摸牌等由玩家决定。
 if(![8,9,24,26].includes(id))recordFormUse(p,id);
 let h=HERO[id];p[id===p.id?'next':'extraNext']=p.round+h[6];note(who(p)+' 发动「'+h[2]+'」'+detail);signal(p,h[2]);
 skillCue?.(p,id);
}

function init(chosen,fixed=null,gameMode=0,rule={id:-1},firstDealer=null,war=gameMode===3){
 const ids=fixed||[chosen,...shuffle(seq(HERO.length).filter(i=>i!==chosen)).slice(0,3)];
 const seats=seq(4).filter(i=>ids[i]!=null);
 if(seats.length<2||ids[0]==null)throw Error('至少需要你和一名对手');
 const deck=shuffle(seq(136).map(i=>i>>2)),dealer=seats.includes(firstDealer)?firstDealer:randomOf(seats);
 // 保留四个方位的下标，空位没有武将，也不从牌堆取牌。
 const ps=ids.map(id=>({id:rule.id===4?-1:id,hero:id,...emptyCharges,broke:false,
   hand:id==null?[]:copySort(deck.splice(0,13)),melds:[],river:[],round:0,next:0,map:null}));
 G={mode:gameMode===3?1:gameMode,war,...eventState(gameMode),rule:rule.id,value:rule.v,ps,deck,dealer,cur:dealer,phase:'map',log:[],effect:null,last:null,selected:-1,swaps:[],drawn:false,source:'',order:[]};
 if(blood())initialBlood();
 note(who(actor())+' 坐庄，牌局开始');if(gameMode)note('开局 · '+eventName(G.rule,G.value));
 for(let p of G.ps){
   initialCharge(p,p.hero);
   if(p.id===21)dealJujia(p);
   if(p.id===14){
     p.forms=shuffle(seq(HERO.length).filter(id=>!ids.includes(id))).slice(0,3);
     if(p!==mine())botMorph(p);
   }else if(p.id===1&&p!==mine())botMap(p);
   else if(p.id===18&&p!==mine())botTian(p);
 }
 if(mine().id===14)G.phase='form';else if(mine().id!==1)begin(dealer);
}
function setMap(p,m){p.map=m;p.hand=sorted(p,p.hand);note(who(p)+'指定 '+mapping(m));skillCue?.(p,1)}
function sorted(p,a){return a.slice().sort((x,y)=>mapped(p,x)-mapped(p,y)||x-y)}
function begin(i){
 if(!requireWall(1,'正常摸牌'))return;
 G.rewards=0;G.normalDraw=false;
 const ready=cooldown(G.ps[i])===1||G.ps[i].extraNext===G.ps[i].round+1;
 G.cur=i;let p=actor();p.round++;p.opened=0;p.guFailed=false;
 countForCharge(p,23);
 // 只在个人回合开始时结转一次。额外摸打和杠后补牌均不推进化身。
 if(p.hero===14){
   p.formLocked=!!p.formUsed;p.formUsed=false;
   if(p.formLocked&&!i)note('上回合主动使用了「'+HERO[p.id][2]+'」，本回合不能改选化身');
 }
 // 只影响下一次正常摸牌，即使当轮放弃观星也会到期。
 p.starLoss=p.nextStarLoss||0;p.nextStarLoss=0;
 // 开局选花色可能发生在本人的首次 begin 前或后，首回合都保留 5 回合冷却。
 if(skilled(p,18)&&p.tian?.wait){
   if(p.tian.first)p.tian.first=false;
   else{
     p.tian.wait--;
     if(!p.tian.wait)tableCue?.('ready',{title:'天香 · 可切换'});
   }
 }
 if(ready)tableCue?.('ready',{});
 G.streak=0;G.roars=0;G.keepForm=false;G.drawn=false;G.phase='draw';G.selected=-1;G.source='';G.last=null;worldTurn();
}
// 取牌来源 0–3 对应四家牌河，4 对应本小局弃牌区。扣牌只能展示牌背。
function recoverySources(){
 const sources=G.ps.map(p=>({tiles:p.river,visible:p.cover??p.river.length}));
 sources.push({tiles:G.pile,visible:G.pileCover??G.pile.length});
 return sources;
}
function drawOptions(p){
 if(!cooldown(p)){
   if(p.id===10&&raidTargets().length)return 'raid';
   if(p.id===15)return 'invent';
   if(p.id===4&&recoverySources().some(s=>s.visible>0))return 'cao';
   if(p.id===5&&starCount(p))return 'zhu';
 }
 return '';
}
function take(t,source='摸牌',rank='',choice=null){
 const normal=['摸牌','观星','奸雄','集智'].includes(source);
 if(normal)G.normalDraw=true;
 if(choice||source==='摸牌'||source==='杠后补牌'||source==='破釜沉舟'){
   tableCue?.('draw',{t,index:actor().hand.length,choice,bonus:source==='破釜沉舟',peek:active(17)&&source==='摸牌'});
 }
 if(['集智','连营','咆哮','仁德'].includes(source)){
   const count=source==='连营'?G.streak:source==='咆哮'?G.roars:0;
   tableCue?.('skill',{title:source+(count?' ×'+count:rank?' · '+rank:''),got:[t],start:actor().hand.length,after:source==='仁德'});
 }
 let p=actor();p.hand=sorted(p,p.hand);p.hand.push(t);G.drawn=true;G.source=source;G.last=null;G.selected=-1;G.phase='turn';
 if(normal&&skilled(p,26)&&p.melds.length)startDujin(p);
}
function remainingTiles(){return G.deck.length+(G.market?.length||0)}
// 试算时只看总数。真正摸牌、补牌或翻牌时才将弃牌洗回牌堆，牌河和公共牌保持原样。
function availableWall(){return G.deck.length+G.pile.length}
function wallDraw(source,n,left){
 const shortage='需要 '+n+' 张，牌堆仅余 '+left+' 张';
 note(source+' · '+shortage+'，流局');
 Object.assign(G,{shortage,last:null,gu:null,fury:null,event:null,pending:0,offers:[],swaps:[],order:[],movements:[],notice:null});
 finish([],source+' · 荒牌流局');
 return false;
}
function requireWall(n,source){
 if(G.deck.length<n&&G.pile.length){
   const count=G.pile.length;
   G.deck=shuffle(G.deck.concat(G.pile));
   G.pile.length=0;
   if(G.pileCover!=null)G.pileCover=0;
   note(source+' · 弃牌区 '+count+' 张洗入牌堆，洗后共 '+G.deck.length+' 张');
   tableCue?.('reshuffle',{count});
 }
 return G.deck.length>=n||wallDraw(source,n,G.deck.length);
}
const twoDraws=()=>active(30);
function checkNormalDraw(){
 return twoDraws()?requireWall(2,'兵精粮足'):requireWall(1,'正常摸牌');
}
function chooseDraw(index,market=false){
 if(G.phase!=='drawChoice')return;
 if(!checkNormalDraw())return;
 const source=G.drawSource,stack=market?G.market:G.deck;
 if(!stack||!Number.isInteger(index)||index<0||index>=stack.length||!market&&index>Number(twoDraws()))return;
 const t=stack.splice(index,1)[0];
 if(market){
   G.market.splice(index,0,G.deck.shift());
   note(label(G.cur)+' 取走公共牌 '+name(t));
 }else if(twoDraws())G.pile.push(G.deck.shift());
 const choice=market?{market,index,refill:G.market[index]}:twoDraws()?{index,discard:G.pile.at(-1)}:null;
 if(!choice&&!G.cur&&source==='观星')transfer('观星',4,0,t,-1,actor().hand.length);
 take(t,source,'',choice);
}
function fromWall(source){
 if(source==='破釜沉舟'&&!requireWall(2,source))return;
 if(!source||source==='观星'){
   if(!checkNormalDraw())return;
   if(G.market?.length||twoDraws()){
     G.phase='drawChoice';G.drawSource=source;
     if(!G.cur)return;
     const p=actor(),opts=(G.market||[]).map((t,i)=>({t,i,market:true}));
     const visibleTop=twoDraws()||active(17)||source==='观星';
     if(visibleTop){
       G.deck.slice(0,twoDraws()?2:1).forEach((t,i)=>opts.push({t,i}));
     }
     const best=opts.map(o=>({...o,score:valueDraw(p,o.t)})).sort((a,b)=>b.score-a.score)[0];
     if(!visibleTop&&G.deck.length&&best.score<=quality(p,p.hand).score+1)return chooseDraw(0);
     return chooseDraw(best.i,best.market);
   }
 }
 if(!requireWall(1,source||'摸牌'))return;
 if(!G.cur&&source==='观星')transfer('观星',4,0,G.deck[0],-1,actor().hand.length);
 take(G.deck.shift(),source);
}
const starCount=(p=actor())=>Math.max(0,living().length+1-(p.starLoss||0));
const starChanges=order=>order.filter((key,i)=>G.deck[key]!==G.deck[i]).length;
function startStars(){
 if(!starCount())return false;
 useSkill(actor());
 if(!requireWall(starCount(),'观星'))return false;
 G.phase='stars';G.order=seq(starCount());return true;
}
function stars(order){
 if(!order.length||order.length!==starCount()||new Set(order).size!==order.length||order.some(i=>!Number.isInteger(i)||i<0||i>=order.length))return;
 if(!requireWall(order.length,'观星'))return;
 actor().nextStarLoss=starChanges(order);
 const a=G.deck.splice(0,order.length);G.deck.unshift(...order.map(i=>a[i]));G.order=[];fromWall('观星');
}
function recover(i,j){
 const src=recoverySources()[i];
 if(!src||!Number.isInteger(j)||j<0||j>=src.visible)return;
 if(i===4){
   if(G.pileCover!=null)G.pileCover--;
 }else{
   if(G.ps[i].cover!=null)G.ps[i].cover--;
   if(G.recent===i&&j===src.tiles.length-1)G.recent=-1;
 }
 const t=src.tiles.splice(j,1)[0];
 transfer('奸雄',5+i,G.cur,t,j,actor().hand.length);
 useSkill(actor(),'，从'+(i===4?'弃牌区':label(i)+'的牌河')+'取回'+name(t));
 take(t,'奸雄');
}
function canSwap(p){
 return readySkill(p,swapID(p))&&afterDraw(p)&&(p.id===12?kejiLimit(p)>0:swapLimit(p)>0);
}
function swap(indices){
 const p=actor();
 if(!indices.length||indices.length>swapLimit(p)||!validOffer(p,indices,indices.length))return;
 useSkill(p,'，弃置并补摸 '+indices.length+' 张牌',0);
 const lost=indices.map(j=>p.hand[j]);
 const r=discardAndDraw(p,indices,'制衡');
 if(!r)return;
 tableCue?.('skill',{title:'制衡',lost,indices,got:r});
 G.phase='turn';G.swaps=[];G.drawn=false;G.source='制衡';G.selected=-1;
 if(!G.cur){let indices=new Set();for(let x of r)indices.add(p.hand.findIndex((t,i)=>t===x&&!indices.has(i)));G.received=indices}
}
// 克己先付费，再翻牌。用不同的索引区分同牌面，确认前不改动实体牌。
const kejiLimit=p=>p.charge;
const kejiCount=cost=>cost+1;
function startKeji(cost){
 const p=actor();
 if(!['turn','kejiCost'].includes(G.phase)||p.id!==12||!canSwap(p)||!Number.isInteger(cost)||cost<1||cost>kejiLimit(p))return;
 const n=kejiCount(cost);
 p.charge-=cost;
 tableCue?.('charge',{id:12,delta:-cost});
 useSkill(p,'，消耗 '+cost+' 点蓄力，查看牌顶 '+n+' 张牌');
 if(!requireWall(n,'克己'))return;
 startExchange(12,G.deck.slice(0,n));
}
// 克己、巨贾、权计共用交换草稿。上排牌与手牌保留原始编号，确认才移动实体牌。
function startExchange(id,row,target,slots){
 if(id===21&&(!canJujia(actor())||row!==actor().jujia))return;
 G.keji={id,n:row.length,cards:row.concat(actor().hand),target,slots};
 G.phase='keji';G.selected=-1;
 resetKeji();
}
function resetKeji(){
 const k=G.keji;
 G.order=seq(k.n);k.hand=seq(actor().hand.length).map(i=>k.n+i);k.pick=null;
}
function swapKeji(top,hand){
 const k=G.keji;
 if(G.order[top]==null||k.hand[hand]==null)return;
 [G.order[top],k.hand[hand]]=[k.hand[hand],G.order[top]];
 k.pick=null;
}
function finishKeji(){
 if(G.phase!=='keji'||!G.keji)return;
 const p=actor(),{id,n,cards,hand,target,slots}=G.keji;
 const incoming=hand.filter(i=>i<n),outgoing=G.order.filter(i=>i>=n);
 const row=G.order.map(i=>cards[i]);
 if(id!==23)tableCue?.('skill',{title:HERO[id][2],to:id===21?'store':'top',exchange:true,
   lost:outgoing.map(key=>cards[key]),keys:outgoing,got:incoming.map(key=>cards[key])});
 delete G.keji;G.order=[];G.phase='turn';
 if(id!==12&&!incoming.length)return;
 for(const key of outgoing)forget(p,cards[key]);
 if(id===12){
   G.deck.splice(0,n,...row);
   G.source='克己';
 }else if(id===21){
   p.jujia=row;
   useSkill(p,'，调换 '+incoming.length+' 张牌',21);
 }else{
   const q=G.ps[target],lost=incoming.map(i=>cards[i]),got=outgoing.map(i=>cards[i]);
   // 只结算跨区的牌，拖动上排换序不会改变未选中的手牌。
   incoming.forEach((key,j)=>{
     forget(q,cards[key],slots[key]);q.hand[slots[key]]=got[j];
     if(G.cur){
       transfer('权计',target,G.cur,lost[j],slots[key]);
       transfer('权计',G.cur,target,got[j],outgoing[j]-n,-1,1);
     }
   });
   q.hand=sorted(q,q.hand);
   note('权计 · 与'+label(target)+'调换 '+lost.length+' 张牌');
   markChange(target,'权计',lost,got);
 }
 const rank=i=>mapped(p,cards[i]);
 hand.sort((a,b)=>rank(a)-rank(b)||cards[a]-cards[b]);
 p.hand=hand.map(i=>cards[i]);
 if(!G.cur){G.received=new Set(seq(hand.length).filter(i=>hand[i]<n));G.changed=[];G.notice=null}
 G.drawn=false;
}
const afterClaim=()=>G.source==='副露'||G.source==='论功行赏';
function play(i,chain=false){
 if(G.phase!=='fury'){G.normalDraw=false;G.rewards=0}
 tableCue?.('discard',{index:i,fury:G.phase==='fury'});
 const p=actor(),t=p.hand.splice(i,1)[0];
 if(!G.cur){G.notice='';G.changed=[]}
 p.hand=sorted(p,p.hand);p.river.push(t);forget(p,t);
 const restriction=active(11)?'兵不厌诈':active(2)?'闭关锁国':'';
 note(label(G.cur)+' 打出 '+(active(11)?'一张手牌':name(t))+(restriction?'（'+restriction+'，不能吃碰杠）':''));
 const normal=G.source!=='破釜沉舟'&&!afterClaim()&&G.phase!=='fury';
 if(p.id===12&&normal){
   if(!p.broke)gainCharge(p,12);
   p.broke=false;
 }
 G.last={t,from:G.cur,rob:false,bonus:G.source==='破釜沉舟',normal,chain:chain&&canChain(p,t),fury:G.phase==='fury'};G.recent=G.cur;G.selected=-1;G.drawn=false;G.phase='discard';G.received=null;
}
// from 始终是实际出牌人，payer 只决定点炮归属和血战扣血。
function redirectTargets(winners){
 return rivals(G.last.from).filter(i=>!winners.includes(i));
}
function settleDiscard(winners){
 const p=G.ps[G.last.from],targets=redirectTargets(winners);
 if(skilled(p,16)&&p.rende===10&&targets.length){
   G.last.winners=winners;
   G.phase='redirect';G.selected=-1;
   if(!G.last.from)return;
   return redirect(chooseTarget(targets));
 }
 finish(winners,discardReason());
}
function redirect(i){
 if(G.phase!=='redirect')return;
 const {from,winners}=G.last;
 if(i!==from){
   if(!redirectTargets(winners).includes(i))return;
   G.ps[from].rende-=10;
   tableCue?.('charge',{i:from,id:16,delta:-10});
   G.last.payer=i;
   tableCue?.('redirect',{i,source:from});
   note(label(from)+' 消耗 10 点蓄力发动「仁德」，改由'+label(i)+'点炮');
 }
 finish(winners,discardReason());
}
function discardReason(){
 const {from,payer,gift}=G.last;
 return (payer!=null?'仁德转移 · ':gift?'仁德赠牌 · ':G.last.raid?'突袭 · ':'')+label(payer??from)+' 点炮';
}
function finish(winners,reason){
 const winningTile=G.last?.t;
 if(winners.length&&G.last&&!G.last.rob)gainCharge(G.ps[G.last.payer??G.last.from],23,3*winners.length);
 G.results=winners.map(i=>{
   let p=G.ps[i],a=G.last&&!G.last.gift&&!G.last.raid?[...p.hand,winningTile]:p.hand;
   return {i,hand:a,win:winning(p,a,!!G.last),tile:winningTile??(G.drawn?a.at(-1):null)}
 });
 G.reason=reason;G.phase='end';G.selected=-1;
 if(winners.length)tableCue?.('win',{});
 if(winners.length)actionCue?.('胡',winners.map(i=>G.ps[i]));
 // 只在结算时检查暗手技能，避免提示和电脑试算触发台词。此时煮酒武将尚未还原。
 if(skillCue)for(const {i,hand,win} of G.results){
   const p=G.ps[i];
   if(win)for(const key of ['id','extra']){
     if([2,6,7,17,18,19].includes(p[key])&&!winning({...p,[key]:0},hand,!!G.last)){
       skillCue(p,p[key]);
     }
   }
 }
 if(active(20)){
   for(const r of G.results)r.as={...G.ps[r.i]};
   if(active(10)){skillSwap();delete G.effects[10]}
   for(const p of G.ps)if(p.wine){Object.assign(p,p.wine);delete p.wine}
   if(winners.length&&G.last&&!G.last.rob)G.reason=discardReason();
   delete G.effects[20];
   note('煮酒论英雄结束，恢复原武将');
 }
 if(blood())resolveBlood();
 // 等点炮归属确定后再补牌，仁德转移不改变被抽牌者。
 if(G.last?.raid){
   const i=G.last.from,p=G.ps[i],t=G.deck.shift();
   p.hand=sorted(p,p.hand.concat(t));
   note(label(i)+' 因突袭补摸'+(i?'一张牌':name(t)));
 }
}
function selfWin(){finish([G.cur],G.source==='杠后补牌'?'杠上开花':G.source==='摸牌'?'自摸':G.source+' · 自摸')}
function kongs(p){
 if(afterClaim()||G.source==='破釜沉舟')return [];
 let c=count(p.hand),list=[];
 for(let t of types)if(c[t]>=4&&!blockedMeld(t))list.push({t,type:'暗杠'});
 p.melds.forEach((m,j)=>{let t=m.tiles[0];if(!active(2)&&(m.type==='碰'||m.type==='明刻')&&m.tiles.every(x=>x===t)&&c[t]&&!blockedMeld(t))list.push({t,type:'加杠',j})});
 return list;
}
function kong(k){
 if(blockedMeld(k.t)||active(2)&&k.type!=='暗杠')return;
 let p=actor(),t=k.t;p.broke=true;G.drawn=false;G.received=null;G.selected=-1;
 if(k.type==='加杠'){
   tableCue?.('offer',{t,j:k.j});
   G.last={t,from:G.cur,rob:true,j:k.j};G.phase='discard';note(who(p)+' 要加杠 '+name(t));return;
 }
 for(let i=0;i<4;i++){forget(p,t);remove(p.hand,t)}
 p.melds.push({type:'暗杠',tiles:Array(4).fill(t)});note(who(p)+' 暗杠 '+name(t));signal(p,'暗杠');tableCue?.('meld',{j:p.melds.length-1});completeKong(skillSource());
}
// 鬼才仅封锁弃牌。加杠不是弃牌，仍可抢杠胡。
function sealedDiscard(){return !G.last.rob&&skilled(G.ps[G.last.from],9)}
function options(i){
 const {t,from,rob}=G.last,p=G.ps[i],c=count(p.hand),o=[];
 if(!alive(i)||i===from||sealedDiscard())return [];
 if(winning(p,p.hand.concat(t),true))o.push({type:'胡',need:[],prio:3});
 if(rob||G.last.bonus||active(2)||active(11)||blockedMeld(t)||G.last.fury||!availableWall())return o;
 if(c[t]>=3)o.push({type:'杠',need:[t,t,t],prio:2});
 const canEat=active(1)||i===nextSeat(from);
 for(const {type,tiles,skills} of publicGroups(p,t)){
   const pong=type==='明刻';
   if(!pong&&!canEat)continue;
   o.push({type:pong?'碰':'吃',need:without(tiles,tiles.indexOf(t)),prio:pong?2:1,skills});
 }
 return o.sort((a,b)=>b.prio-a.prio);
}
function collectClaims(){
 if(!sealedDiscard())for(const i of rivals(G.cur)){
   if(!i||G.ps[i].vault==null||options(i).some(o=>o.type==='胡'))continue;
   const j=vaultWin(G.ps[i],G.last.t);
   if(j>=0)switchVault(G.ps[i],j);
 }
 let choices=seq(4).map(options),ai=[];
 for(const i of rivals(G.cur)){
   if(i&&choices[i].length){
     let o=botResponse(G.ps[i],choices[i]);if(o)ai.push({...o,i});
   }
 }
 ai.sort((a,b)=>b.prio-a.prio);
 G.ai=ai;G.choices=choices[0].filter(o=>o.prio===3||!ai.length||o.prio>ai[0].prio||o.prio===ai[0].prio&&distance(G.cur,0)<distance(G.cur,ai[0].i));
 G.canVault=!!G.cur&&mine().vault!=null&&!sealedDiscard()&&!G.choices.some(o=>o.type==='胡')&&vaultWin(mine(),G.last.t)>=0;
 if(G.choices.length||G.canVault){G.phase='react';return true}
 return false;
}
function prepare(){
 if(!collectClaims())resolveClaim();
}
function resolveClaim(o){
 if(sealedDiscard()){
   const {from,t}=G.last;
   tableCue?.('seal',{i:from});
   useSkill(G.ps[from],'，'+(active(11)?'手牌':name(t))+'不可吃、碰、杠、胡',9);
   if(G.last.bonus||G.last.fury||G.last.chain||G.ps[from].extra!=null){afterPass();return}
   begin(nextSeat(from));
   return;
 }
 let claims=G.ai.slice(),{t,from,rob,j}=G.last;
 if(o)claims.unshift({...o,i:0});
 let win=claims.filter(c=>c.type==='胡').map(c=>c.i).sort((a,b)=>distance(from,a)-distance(from,b));
 if(win.length)return rob?finish(win,'抢杠胡'):settleDiscard(win);
 let p=actor();
 if(rob){
   forget(p,t);remove(p.hand,t);p.melds[j]={type:'加杠',tiles:Array(4).fill(t)};
   tableCue?.('add',{j});
   note(who(p)+' 加杠 '+name(t));signal(p,'加杠');completeKong();return;
 }
 if(!claims.length){afterPass();return}
 let {i,type,need,skills}=claims[0],q=G.ps[i];
 if(i===0){G.changed=[];G.notice=''}
 gainCharge(p,23);
 p.river.pop();G.last=null;G.recent=-1;G.cur=i;
 for(let x of need){forget(q,x);remove(q.hand,x)}
 q.broke=true;q.melds.push({type,tiles:copySort(need.concat(t)),skills});
 note(who(q)+skillLabel(skills)+' '+type+'了'+label(from)+'的'+name(t));signal(q,type);
 tableCue?.('meld',{from,t,j:q.melds.length-1});
 if(type==='吃'||type==='碰')actionCue?.(type,[q]);
 for(const id of skills||[])skillCue?.(q,id);
 if(skilled(p,24)&&q.hand.length)return startGanglie(from,type);
 finishClaim(type);
}
function finishClaim(type){
 const q=actor();
 if(type==='杠')completeKong();
 else{
   G.source='副露';G.phase='turn';G.drawn=false;G.selected=-1;
   if(type==='吃'||type==='碰'){
     chargeOnMeld(q);
     rewardGroup(q);
   }
 }
}
// 估计余量只使用本家手牌、四家牌河、弃牌区与已亮出的牌组。
function stock(p){
 const c=blood()?G.supply.slice():Array(34).fill(4);
 for(let x of p.hand)c[x]--;if(p.vault!=null)c[p.vault]--;
 for(const x of p.jujia||[])c[x]--;
 for(let i=0;i<(G.pileCover??G.pile.length);i++)c[G.pile[i]]--;
 for(let q of G.ps){
   q.river.forEach((t,i)=>{if(visibleRiver(q,i))c[t]--});
   if(identity(p)!==identity(q))for(let x of exposed(q))c[x]--;
   for(let m of q.melds)for(let x of m.tiles)c[x]--;
 }
 return c;
}
function quality(p,a,open=p.melds.length,rem=stock(p)){
 const s=shanten(p,a,open),good=[];
 let n=0;
 for(let t of types){
   if(shanten(p,[...a,t],open)<s){good.push(t);n+=Math.max(0,rem[t])}
 }
 return {s,good,n,score:n-200*s};
}
function affinity(p,h,t){
 let x=mapped(p,t),val=x<27?0.5-Math.abs(x%9-4)*0.08:0;
 if(banned(x))return -30;if(lucky(t)||skilled(p,2)&&t===31)return 20;
 for(let u of h){
   let y=mapped(p,u),d=Math.abs(y-x);
   if(x===y)val+=4;
   else if(x<27&&y<27&&(x/9|0)===(y/9|0)){
     if(skilled(p,6))d=Math.min(d,9-d);
     val+=d===1?2:d===2?1:0;
   }else if((skilled(p,7)||active(18)||active(29))&&x<27&&y<27&&x%9===y%9)val+=1.3;
   else if(active(29)&&x>=27&&y>=27)val+=1.3;
 }
 return val;
}
function bestDiscard(p,a=p.hand,open=p.melds.length){
 let cand=[],min=100,seen=new Set(),rem=stock(p);
 for(let i=a.length-1;i>=0;i--){
   let t=a[i];if(seen.has(t))continue;seen.add(t);
   let h=without(a,i),s=shanten(p,h,open);
   if(s<min){cand=[];min=s}
   if(s===min)cand.push({i,h,t,s});
 }
 let best=null;
 for(let c of cand){
   let v=quality(p,c.h,open,rem);
   let score=v.score-affinity(p,c.h,c.t)*.025;
   if(active(25)&&G.phase==='turn'&&a===p.hand&&p===actor()&&!skilled(p,9)){
     for(const i of rivals(G.cur)){
       const q=G.ps[i];
       if(winning(q,q.hand.concat(c.t),true))score-=500;
     }
   }
   if(!best||score>best.score)best={i:c.i,s:c.s,score,n:v.n};
 }
 return best;
}
function valueDraw(p,t){
 let a=p.hand.concat(t),s=shanten(p,a);
 return s<0?10000:bestDiscard(p,a).score+affinity(p,p.hand,t)*.01;
}
function botDraw(p){
 if(canMorph(p))botMorph(p);
 if(G.market?.some(t=>winning(p,p.hand.concat(t))))return fromWall();
 if(active(17)&&G.deck.length&&winning(p,p.hand.concat(G.deck[0])))return fromWall();
 let skill=drawOptions(p);
 if(skill==='raid')return raid(chooseTarget(raidTargets()));
 if(skill==='invent')return ingenuity(botRank(p));
 if(skill==='zhu'){
   if(!startStars())return;
   let order=seq(starCount()).map(i=>[i,valueDraw(p,G.deck[i])]).sort((a,b)=>b[1]-a[1]).map(a=>a[0]);
   if(order.length>living().length)order.push(...order.splice(1,1));return stars(order);
 }
 if(skill==='cao'){
   let best=quality(p,p.hand).score,target=null,used=new Set();
   recoverySources().forEach(({tiles,visible},i)=>tiles.forEach((t,j)=>{
     if(j>=visible||used.has(t))return;used.add(t);
     if(shanten(p,p.hand.concat(t))>=shanten(p))return;
     let s=valueDraw(p,t);if(s>best){best=s;target=[i,j]}
   }));
   if(target)return recover(...target);
 }
 fromWall();
}
function botTurn(p){
 if(G.source!=='副露'&&winning(p))return selfWin();
 for(const id of pindianSkills)if(canDuel(p,id))return startDuel(id,chooseTarget(pindianTargets()));
 if(canLuoshen(p))return startLuoshen();
 if(canFencheng(p))return fencheng();
 if(canQiangxi(p)&&botQiangxi(p))return;
 if(canSwitchTian(p)){
   botTian(p);if(winning(p))return selfWin();
 }
 botVault(p);if(G.source!=='副露'&&winning(p))return selfWin();
 if(canJujia(p)||canQuanji(p)){
   botExchange(p);
   if(G.source!=='副露'&&winning(p))return selfWin();
 }
 if(canGuhuo(p)&&!winning(p)&&botGuhuo(p))return;
 if(canRefresh(p)&&!winning(p))refreshHand(bestDiscard(p).i);
 if(G.phase==='end')return;
 if(G.source!=='副露'&&winning(p))return selfWin();
 botTrick(p);if(G.phase==='end')return;
 if(G.source!=='副露'&&winning(p))return selfWin();
 if(G.source==='破釜沉舟')return play(bestDiscard(p).i);
 if(canBluff(p)){
   bluff(chooseTarget(bluffTargets()),bestDiscard(p).i);
   if(G.phase!=='turn')return;
   if(winning(p))return selfWin();
 }
 if(canGift(p)){
   gift(chooseTarget(),bestDiscard(p).i);
   if(G.phase!=='turn')return;
   if(winning(p))return selfWin();
 }
 if(canSwap(p)&&p.id===12){
   // 先确定开销，只从本次翻开的牌中挑选。可用手牌数可能少于牌顶张数。
   const base=bestDiscard(p);
   startKeji(kejiLimit(p));
   if(G.phase==='end')return;
   const k=G.keji,hand=p.hand.slice(),rank=seq(k.n);
   let risk=shanten(p);
   for(let n=0;n<Math.min(k.n,hand.length)&&!winning(p,hand);n++){
     const avail=seq(hand.length).filter(i=>k.hand[i]>=k.n);
     const j=n===0?base.i:avail.sort((i,j)=>affinity(p,without(hand,i),hand[i])-affinity(p,without(hand,j),hand[j]))[0];
     const h=without(hand,j);
     const scores=rank.filter(i=>G.order[i]<k.n).map(i=>({i,s:shanten(p,h.concat(k.cards[i])),v:affinity(p,h,k.cards[i])})).sort((a,b)=>a.s-b.s||b.v-a.v);
     const top=scores[0];
     if(!top||top.s>risk||top.s===risk&&top.v<=affinity(p,h,hand[j]))break;
     risk=top.s;hand[j]=k.cards[top.i];swapKeji(top.i,j);
   }
   // 将对自己最有用的剩余牌排到下次轮到自己摸牌的位置。
   const next=living().length-1;
   if(next<k.n){
     const best=G.order.slice().sort((i,j)=>affinity(p,hand,k.cards[j])-affinity(p,hand,k.cards[i]))[0];
     G.order.splice(G.order.indexOf(best),1);G.order.splice(next,0,best);
   }
   finishKeji();if(winning(p))return selfWin();
 }
 if(canSwap(p)&&skilled(p,0)&&shanten(p)>0){
   let a=p.hand.slice(),indices=[],limit=Math.min(swapLimit(p),shanten(p)+1);
   for(let n=0;n<limit;n++){
     let k=n===0?bestDiscard(p).i:seq(a.length).sort((i,j)=>affinity(p,without(a,i),a[i])-affinity(p,without(a,j),a[j]))[0];
     if(n&&affinity(p,without(a,k),a[k])>2.6)break;
     indices.push(p.hand.findIndex((x,i)=>x===a[k]&&!indices.includes(i)));a.splice(k,1);
   }
   swap(indices);if(G.phase==='end')return;
   if(winning(p))return selfWin();
 }
 for(let k of kongs(p)){
   let a=p.hand.slice();for(let j=0;j<(k.type==='暗杠'?4:1);j++)remove(a,k.t);
   if(shanten(p,a,p.melds.length+(k.type==='暗杠'?1:0))<=shanten(p))return kong(k);
 }
 protectHand(p);
 if(G.phase!=='turn')return;
 if(G.source!=='副露'&&winning(p))return selfWin();
 let discard=bestDiscard(p);
 if(skilled(p,11)){
   let choices=seq(p.hand.length).filter(i=>canChain(p,p.hand[i])&&shanten(p,without(p.hand,i))===discard.s);
   if(choices.length)discard.i=choices.sort((i,j)=>affinity(p,without(p.hand,i),p.hand[i])-affinity(p,without(p.hand,j),p.hand[j]))[0];
 }
 play(discard.i,true);
}
function botResponse(p,opts){
 if(!opts.length)return;
 if(opts[0].prio===3)return opts[0];
 if(active(17)&&G.deck.length&&p===G.ps[nextSeat(G.cur)]&&winning(p,p.hand.concat(G.deck[0])))return;
 let current=quality(p,p.hand),best=current.score,choice;
 for(let o of opts){
   let a=p.hand.slice();for(let t of o.need)remove(a,t);
   let s=o.type==='杠'?quality(p,a,p.melds.length+1).score+4:bestDiscard(p,a,p.melds.length+1).score;
   if(skilled(p,20)&&p.fencheng<charges[20].limit)s+=8;
   if(skilled(p,26)||skilled(p,25)&&rivals(G.ps.indexOf(p)).some(i=>G.ps[i].melds.length))s+=9;
   if(skilled(actor(),24))s-=22;
   if((skilled(p,8)||active(27))&&(o.type==='吃'||o.type==='碰'))s+=9;
   if(s>best+(o.type==='杠'?0:3)){best=s;choice=o}
 }
 return choice;
}


// 吃碰和亮牌使用同一份面子表。按有效牌找候选，实际扣牌、展示和禁色检查都用实体牌。
const blockedMeld=t=>!blood()&&banned(t);
const blockedGroup=m=>(m.converted||m.tiles).some(blockedMeld);
const skillLabel=skills=>skills?.length?'「'+skills.map(id=>HERO[id][2]).join('·')+'」':'';
function publicGroups(p,claim=null,all=false){
 // 蛊惑先枚举合法声明，再用真实手牌检查至少两张相符。
 const c=all?Array(34).fill(3):count(p.hand),found=new Map();
 if(claim!==null)c[claim]++;
 const available=types.filter(t=>c[t]&&(claim===null||!banned(t)));
 function match(sources,group,type,skills){
   const [a,b,d]=group;
   if(!sources[a].length||!sources[b].length||!sources[d].length)return;
   for(const x of sources[a])for(const y of sources[b])for(const z of sources[d]){
     if(claim!==null&&claim!==x&&claim!==y&&claim!==z)continue;
     const tiles=copySort([x,y,z]);
     const [first,mid,last]=tiles;
     const required=first===last?3:first===mid||mid===last?2:1;
     if(c[mid]<required)continue;
     const key=type+tiles.join();
     if(!found.has(key)||found.get(key).skills.length>skills.length)found.set(key,{type,tiles,skills,
       ...(claim===null&&skills.includes(1)?{converted:[a,b,d]}:{})});
   }
 }
 // 先试原牌，再试龙胆或青囊。武圣与天降祥瑞的赖子均不得在这里代牌。
 function scan(convert){
   const sources=types.map(()=>[]),skills=convert?[convert]:[];
   for(const t of available){
     const x=(convert===1&&t<27||convert===19&&t>=31)?heroTile(p,t):t;
     if(claim===null&&banned(x))continue;
     sources[x].push(t);
   }
   for(const group of tables[0].sets)match(sources,group,group[0]===group[1]?'明刻':'明顺',skills);
   for(const id of [p.id,p.extra]){
     const rule=ruleID(p,id);
     if(rule)for(const group of tables[rule].sets)match(sources,group,id===7?'明刻':'明顺',skills.concat(id));
   }
   if(active(18))for(let n=0;n<9;n++){
     const mates=peachMates(n);
     for(const a of mates)for(const b of mates)for(const d of mates)if(a<=b&&b<=d&&a!==d)match(sources,[a,b,d],'明刻',skills);
   }
 }
 scan();
 if(p.map)scan(1);
 if(skilled(p,19))scan(19);
 return [...found.values()];
}
function openChoices(p){
 if(!G||p!==actor()||!['turn','fury'].includes(G.phase)||p.melds.length>=4)return [];
 if(skilled(p,22)){
   if(p.guFailed||(p.opened||0)>=2)return [];
   if(canGuhuo(p))return guGroups(p);
 }else if(p.opened&&!skilled(p,8))return [];
 return publicGroups(p);
}
function withoutGroup(p,m){
 const h=p.hand.slice();for(const t of m.tiles)remove(h,t);return h;
}
function openGroup(index){
 const p=actor(),m=openChoices(p)[index];
 if(!m)return false;
 p.opened=(p.opened||0)+1;
 if(m.declared)declareGuhuo(m);
 else{commitGroup(p,m);tableCue?.('meld',{j:p.melds.length-1});finishGroup(p,m)}
 return true;
}
function commitGroup(p,m){
 const h=withoutGroup(p,m);
 for(const t of m.tiles)forget(p,t);
 const last=p.hand.at(-1);p.hand=h;p.melds.push(m);
 // 若用到了刚摸的那一张，清掉摸牌间隔，保持原始摸牌来源和技能可用状态。
 if(G.drawn&&!h.includes(last))G.drawn=false;
 G.selected=-1;G.received=null;G.changed=[];
 if(!G.cur)G.notice=null;
 note(label(G.cur)+skillLabel(m.skills)+' 亮牌 · '+(m.type==='明刻'?'刻子':'顺子')+' · '+faces(m.tiles)+(m.declared&&!trueGroup(m)?'（按'+faces(m.declared)+'成组）':''));
}
// 蛊惑要等质疑者全部结算完，再播放亮牌特效并触发咆哮、论功行赏。
function finishGroup(p,m){
 actionCue?.('亮牌',[p]);
 for(const id of m.skills)skillCue?.(p,id);
 signal(p,'亮牌');
 rewardGroup(p);
}
function protectHand(p){
 if(canGuhuo(p))return;
 const threatened=rivals(G.cur).some(i=>[3,10,13,16,17,23].some(id=>skilled(G.ps[i],id)));
 const canRoar=skilled(p,8);
 const advance=skilled(p,26)||readySkill(p,25)&&rivals(G.cur).some(i=>G.ps[i].melds.length);
 if(!threatened&&!canRoar&&!active(27)&&!advance)return;
 while(p.melds.length<4){
   const before=shanten(p),c=count(p.hand);
   let pick=-1,best=-Infinity;
   openChoices(p).forEach((m,i)=>{
     const h=withoutGroup(p,m);
     if((!canRoar&&!advance&&h.length<5)||m.tiles.some(t=>lucky(t)||skilled(p,2)&&t===31))return;
     if(m.type==='明刻'&&m.tiles[0]===m.tiles[2]&&c[m.tiles[0]]>=4)return;
     const after=shanten(p,h,p.melds.length+1);
     if(after>before)return;
     const score=(before-after)*100+(m.type==='明刻'?3:0);
     if(score>best){best=score;pick=i}
   });
   if(pick<0||!openGroup(pick)||G.phase!=='turn'||winning(p))return;
 }
}
function completeKong(origin=''){
 const p=actor();
 chargeOnMeld(p);
 if(blood()&&p.hp>0&&p.hp<4){
   p.hp=Math.min(4,p.hp+.5);
   tableCue?.('heal',{});
   note(label(G.cur)+' 杠牌回复 0.5 血，现有 '+p.hp+' 血');
   signal(p,'杠牌 · +0.5 血');
 }
 // 只有暗杠沿用原摸牌阶段。补牌本身仍按杠后补牌结算。
 G.kongOrigin=origin;
 fromWall('杠后补牌');
 if(G.phase==='turn')grantRefresh(p);
}
