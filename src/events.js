// 每轮正常摸牌次数等于在场人数，事件在上家所有响应结束后结算。
const modes=['经典','风云','乱世'],tiers=['普通','策略','强力','史诗'];
const catalog=[
 ['三分天下','揭晓禁色后可弃置最多两张手牌并补摸等量的牌。胡牌时不能含指定花色。手牌和亮牌按技能转化后判定，吃碰杠不能使用禁色原牌。',0],
 ['连横合纵','可吃任意一家打出的牌。胡、碰杠仍优先，多人争吃按出牌顺序决定。',0],
 ['闭关锁国','禁止吃、碰和明杠，可暗杠、自摸和点炮。',0],
 ['天降祥瑞','指定牌在暗手中可替代任意牌。打出后恢复原义，吃碰杠仍按实体牌。',0],
 ['太平盛世','本局全员封印武将技能，按普通麻将规则组牌。天下大势照常发生。',0],
 ['斗转星移','各家手牌混合洗匀，按各家原手牌数重发。所有已亮牌组保留。',3],
 ['驱虎吞狼','与对家同时交换三张自选手牌。若任一方不足三张，双方按较少的一方等量交换。',1],
 ['乾坤挪移','各家将所有手牌和副露交给左家。你接收右家的牌，武将和弃牌留在原座。',2],
 ['借刀杀人','随机决定顺序。每人指定一名对手，从对方随机亮给自己的五张手牌中，选一张与自己的牌交换。',1],
 ['水淹七军','各家手中指定花色的所有手牌洗回牌堆，再各自补足原数。',2],
 ['反客为主','与对家互换当前技能及花色指定，期间暂停改选化身。下次切换事件时恢复原技能。',2,'interval'],
 ['兵不厌诈','打出的牌扣放，系统判定是否点炮，结束后统一翻开。',0,'interval'],
 ['明察秋毫','各家随机亮出五张手牌。公开的手牌仍可正常使用，离开手牌后不再公开。',0,'interval'],
 ['偷梁换柱','每家扣下一张手牌，混合后随机分回每家一张。',0],
 ['火烧赤壁','每人选五张手牌，不足则全选。一起洗回牌堆，重新摸取等量的牌。',2],
 ['破釜沉舟','正常摸牌前可额外摸打一张，打出的牌不能被吃/碰/杠。',2,Infinity],
 ['逐鹿中原','亮出六张公共牌。按随机顺序，每家用一张手牌换取一张公共牌。交换结束后弃置剩余公共牌。',1],
 ['未卜先知','牌堆顶最多五张牌对所有人公开，左边第一张最先摸到。摸牌或调整牌序后立即更新。',0,'interval'],
 ['桃园结义','血战中，所有存活玩家立即回复 1 血，最高 4 血。已阵亡者不回复。非血战抽到此事件时重抽。',2],
 ['指鹿为马','随机指定一种数牌视作另一种数牌。按新牌面计算手牌与胡牌，吃碰杠和亮牌仍按原牌面。',1,'interval'],
 ['煮酒论英雄','每名存活玩家换成一名新的随机武将，保留手牌、牌组和血量。小局结束后恢复原武将。',2,Infinity],
 ['左右逢源','各家从三个随机副技能中选一项，本局与原技能同时生效，主动技能分别计次。点头像可查看双技能。',2],
 ['锦囊妙计','每人获得一项随机锦囊。可在自己的摸牌后选择时机发动，使用一次后消失，未用的保留至本局结束。',1,Infinity],
 ['顺水推舟','出牌方向反转，上家和下家对调。吃牌、争牌优先级及按座次执行的技能也随之反转。',0,Infinity],
 ['暗度陈仓','开局可秘密保留一张手牌，立即补摸一张。点击手牌区右侧的藏牌即可与暗手交换，不额外摸牌。结算中的牌不能交换。',1],
 ['知己知彼','所有存活玩家的手牌实时公开，包括刚摸到的牌。秘密藏牌仍不可见。',0,'interval'],
 ['厉兵秣马','每次正常摸牌后，可弃置一张手牌，再补摸一张。',1],
 ['论功行赏','每次吃、碰、杠或主动亮牌后，可弃置一张手牌并补摸一张。次数可累积，须在正常出牌前使用。',1],
 ['锦囊满袖','开局各得调兵、离间、整军各一份。每种限用一次，每个正常回合最多使用一个。',2],
 ['成双成对','普通胡牌时，同点数的两张数牌可跨花色作将，任意两张字牌也可作将。七对、十三幺及面子规则不变。',1],
 ['兵精粮足','正常摸牌时从牌顶两张中任选一张，弃置另一张。',2,Infinity],
 ['群雄逐鹿','亮出四张公共牌。正常摸牌时可改拿一张公共牌，从牌顶补位。',2,Infinity],
 ['舌战群儒','每轮开始时，至少两名存活角色各有三张以上手牌才进行。符合条件者各暗选三张，同时亮出，无爆点上限。点数从高到低依次从全部拼点牌中选三张收回手牌，同点从庄家起按当前行牌顺序决定。',2,'interval']
];
const randomOf=a=>a[Math.floor(Math.random()*a.length)];
const openingIds=[0,1,2,3,4,21,24,26,27,28,29];
const openingPool=openingIds.flatMap(id=>id===4?[id]:[id,id]);
function opening(previous=-1){
 const id=randomOf(openingPool.filter(i=>i!==previous));
 return {id,v:id===0?randomOf([0,1,2]):id===3?randomOf(types):null};
}
let mode=0,warEnabled=false;
const eventInterval=m=>m===2?3:5;
function eventState(m){
 return {pile:[],pileCover:null,world:1,turnNo:0,nextEvent:3,effects:{},previousEvents:[],currentEvents:[],pending:0,event:null};
}
const active=id=>!!G&&(G.rule===id||!!G.effects?.[id]);
const banned=t=>active(0)&&Math.floor(t/9)===G.value;
const lucky=t=>active(3)&&t===G.value;

const visibleRiver=(p,i)=>i<(p.cover??Infinity);
const riverHTML=p=>p.river.map((t,i)=>visibleRiver(p,i)?tile(t):backTile()).join('');
const backTile=()=>'<span class="tile facedown" aria-label="扣牌"></span>';
function skillSwap(){
 const returning=!!G.swapPairs;
 if(!G.swapPairs)G.swapPairs=living().length===2?[living()]:[[0,2],[1,3]];
 for(const [i,j] of G.swapPairs){
   let a=G.ps[i],b=G.ps[j],ca=cooldown(a),cb=cooldown(b);
   for(let k of ['id','map',...chargeKeys,'starLoss','nextStarLoss','broke','tian','jujia'])[a[k],b[k]]=[b[k],a[k]];
   a.next=a.round+cb;b.next=b.round+ca;
 }
 if(returning)G.swapPairs=null;
 for(let p of G.ps)p.hand=sorted(p,p.hand);
}
function exposed(p){
 if(active(25))return p.hand;
 if(!p.shown?.length)return [];
 let c=count(p.hand);
 p.shown=p.shown.filter(t=>c[t]-->0);
 return p.shown;
}
function forget(p,t,j=0){
 if(!p.shown?.includes(t))return;
 if(!j||p.hand.slice(0,j).filter(x=>x===t).length<p.shown.filter(x=>x===t).length)remove(p.shown,t);
}
function expire(){
 for(let [key,until] of Object.entries(G.effects)){
   if(until>G.world)continue;
   let id=+key;delete G.effects[id];
   if(id===10){skillSwap();tableCue?.('event',{id,restore:true})}
   if(id===11){
     tableCue?.('reveal',{cover:G.ps.map(p=>p.cover)});
     G.pileCover=null;for(let p of G.ps)delete p.cover;
   }
   if(id===12)for(let p of G.ps)p.shown=[];
   if(id===19)delete G.alias;
   if(id===19)for(let p of G.ps)p.hand=sorted(p,p.hand);
   note('「'+catalog[id][0]+'」结束');
 }
}
function eventPool(){
 return seq(catalog.length).filter(id=>eligibleEvent(id)&&!active(id)
    &&!G.previousEvents.includes(id)&&!G.currentEvents.includes(id)
    &&!([6,10].includes(id)&&living().length===3)&&!(id===10&&active(4))
    &&!(id===11&&(active(1)||active(2)))
    &&!(id===9&&!G.ps.some(p=>p.hand.some(t=>t<27))));
}
function rollEvent(){
 const pool=eventPool(),id=randomOf(pool);
 return id===18&&!blood()?randomOf(pool.filter(i=>i!==18)):id;
}
function worldTurn(){
 G.turnNo++;
 const perRound=living().length;
 if(G.mode&&(G.turnNo-1)%perRound===0){
   G.world=1+((G.turnNo-1)/perRound);expire();
   if(G.world===G.nextEvent){
     G.nextEvent+=eventInterval(G.mode);
     G.previousEvents=G.currentEvents;
     G.currentEvents=[];
     G.pending=G.mode===2&&G.previousEvents.length===1?2:1;
     return announce(rollEvent());
   }
 }
 resumeTurn();
}
function resumeTurn(){
 if(active(32)&&G.debateRound!==G.world){
   G.debateRound=G.world;
   if(startDebate())return;
 }
 if(active(15)&&!requireWall(2,'破釜沉舟'))return;
 if(!checkNormalDraw())return;
 G.phase=active(15)?'bonus':'draw';
 G.last=null;G.selected=-1;G.source='';G.drawn=false;
}
function announce(id){
 let value=id===19?newAlias():id===9?randomOf([...new Set(G.ps.flatMap(p=>p.hand.filter(t=>t<27).map(suitIndex)))]):null;
 G.event={id,value,sel:[],pool:[],pick:-1,order:[],target:-1};
 G.phase='announce';G.currentEvents.push(id);
 G.notice=null;G.changed=[];G.effect=null;
 note('第 '+G.world+' 轮 · '+eventName(id,value));
}
function eventName(id,v){
 if(id==null||id<0)return '无初始事件';
 let ext=id===19&&v?' · '+name(v[0])+' → '+name(v[1]):id===0?' · 禁'+suits[v]:id===3?' · '+name(v)+'为赖':id===9?' · '+suits[v]+'子':'';
 return catalog[id][0]+ext;
}
function endEvent(detail=''){
 const e=G.event;
 if(![5,6,7,8,9,13,14,16,20].includes(e.id)){
   tableCue?.('event',{id:e.id,value:e.value});
 }
 for(let p of G.ps){p.hand=sorted(p,p.hand);exposed(p)}
 if(detail)report(catalog[e.id][0],detail,G.changed);
 G.event=null;
 if(e.openingPhase){G.phase=e.openingPhase;return}
 if(--G.pending>0){
   const detailText=detail||'已生效';
   announce(rollEvent());
   G.event.previous=eventName(e.id,e.value)+' · '+detailText;
 }else resumeTurn();
}
function startEvent(){
 const e=G.event,id=e.id,ps=G.ps;
 if(e.openingPhase)return startOpening(e);
 // 抽中时不足就中止本批，结算完成后还需防止另一事件消耗了所需牌数。
 const required={15:2,16:6,30:2,31:4}[id];
 if(required&&!requireWall(required,catalog[id][0]))return;
 if(id===18){
   const healed=[];
   if(blood())for(const i of living()){
     const p=ps[i],delta=Math.min(1,4-p.hp);
     if(delta<=0)continue;
     p.hp+=delta;
     tableCue?.('heal',{i,delta});
     healed.push(label(i)+' +'+delta+' 血');
   }
   return endEvent(healed.join('，')||'无人需要回血');
 }
 if(catalog[id][3]){
   G.effects[id]=catalog[id][3]==='interval'?G.nextEvent:Infinity;
   if(id>=17)return startNewEvent(e);
   if(id===10)skillSwap();
   if(id===11){G.pileCover=G.pile.length;for(let p of ps)p.cover=p.river.length}
   if(id===12)for(let p of ps)p.shown=copySort(shuffle(p.hand.slice()).slice(0,5));
   return endEvent();
 }
 if(id===5){
   tableCue?.('event',{id,counts:ps.map(p=>p.hand.length)});
   const a=shuffle(ps.flatMap(p=>p.hand));
   for(let p of ps){p.shown=[];p.hand=a.splice(0,p.hand.length)}
   return endEvent('各家手牌已重新分配');
 }
 if(id===7){
   let sets=ps.map(p=>({hand:p.hand,melds:p.melds,shown:p.shown}));
   for(const i of living()){
     const src=[1,2,3].map(d=>(i+d)%4).find(alive);
     tableCue?.('event',{id,i,src,count:sets[src].hand.length,groups:sets[src].melds.length});
     Object.assign(ps[i],sets[src]);
   }
   return endEvent(alive(0)?'你接收了'+label([1,2,3].find(alive))+'的手牌和副露':'存活玩家已轮换手牌和副露');
 }
 if(id===9){
   let picks=ps.map(p=>seq(p.hand.length).filter(i=>suitIndex(p.hand[i])===e.value));
   if(!requireWall(picks.reduce((n,a)=>n+a.length,0),catalog[id][0]))return;
   return eventTrade(picks);
 }
 if([6,13,14].includes(id)){
   e.n=ps.map((p,i)=>!alive(i)?0:id===6?Math.min(3,p.hand.length,ps[opposite(i)].hand.length):id===13?1:Math.min(5,p.hand.length));
   if(id===14&&!requireWall(e.n.reduce((n,k)=>n+k,0),catalog[id][0]))return;
   e.gifts=ps.map((p,i)=>i?offerIndices(p,e.n[i]):[]);
   if(!alive(0))return eventTrade(e.gifts);
   G.phase='eventGive';return;
 }
 e.order=shuffle(living());e.full=e.order.slice();
 if(id===16){
   e.pool=G.deck.splice(0,6);
   tableCue?.('event',{id,deal:e.pool.slice()});
 }
 nextExchange();
}
function eventTrade(picks){
 let id=G.event.id;
 let sent=G.ps.map((p,i)=>{
   const cards=picks[i].map(j=>p.hand[j]);
   cards.forEach(t=>forget(p,t));p.hand=p.hand.filter((_,j)=>!picks[i].includes(j));return cards;
 });
 let incoming;
 if(id===6)incoming=sent.map((_,i)=>alive(i)?sent[opposite(i)]:[]);
 else if(id===13){const piles=shuffle(sent.filter(a=>a.length));incoming=sent.map(a=>a.length?piles.pop():[])}
 else{
   G.deck=shuffle(G.deck.concat(sent.flat()));
   incoming=sent.map(a=>G.deck.splice(0,a.length));
 }
 G.ps.forEach((p,i)=>p.hand.push(...incoming[i]));
 tableCue?.('event',{id,counts:sent.map(a=>a.length),indices:picks[0].slice(),sent:sent[0],got:incoming[0]});
 G.changed=incoming[0].slice();
 if(sent[0].length)note('你交出'+faces(sent[0])+'，收到'+faces(incoming[0]));
 endEvent(!alive(0)?'存活玩家已完成换牌':!sent[0].length?'你没有该花色，其余各家已换牌':incoming[0].length<=5?'收到'+faces(incoming[0]):'你换回了 '+incoming[0].length+' 张牌');
}
function exchangeOptions(i){
 const e=G.event;
 return e.id===16?e.pool:e.slots.map(k=>G.ps[e.target].hand[k]);
}
function exchangeOne(i,j,k){
 const e=G.event,p=G.ps[i],t=p.hand[j],v=exchangeOptions(i)[k];
 const visible=e.id===16||!i||!e.target;
 tableCue?.('event',{id:e.id,i,target:e.target,k,index:!i?j:!e.target?e.slots[k]:-1,
   give:visible?t:null,get:visible?v:null,pool:e.pool.slice()});
 forget(p,t);
 if(e.id===16){
   e.pool[k]=t;note(label(i)+'用'+name(t)+'换取公共牌'+name(v));
 }else{
   let q=G.ps[e.target];forget(q,v);q.hand[e.slots[k]]=t;q.hand=sorted(q,q.hand);
   note(label(i)+'与'+label(e.target)+'交换一张牌'+(!i||!e.target?'，你交出'+name(i?v:t)+'，获得'+name(i?t:v):''));
   if(!e.target){e.receipt='被'+who(p)+'换走'+name(v)+'，收到'+name(t)}
 }
 p.hand[j]=v;p.hand=sorted(p,p.hand);
 if(!i)e.gain='你用'+name(t)+'换得'+name(v);
 e.order.shift();e.pick=-1;e.sel=[];e.target=-1;
}
function pickOpponent(i){
 let e=G.event;e.target=i;e.slots=shuffle(seq(G.ps[i].hand.length)).slice(0,5);
}
function nextExchange(){
 const e=G.event;
 while(e.order.length){
   const i=e.order[0],p=G.ps[i];
   if(!i){G.phase=e.id===8?'eventTarget':'eventExchange';return}
   if(e.id===8)pickOpponent(chooseTarget(rivals(i)));
   const j=offerIndices(p,1)[0],a=without(p.hand,j),opts=exchangeOptions(i);
   const scores=opts.map(t=>-200*shanten(p,a.concat(t))+affinity(p,a,t));
   exchangeOne(i,j,scores.indexOf(Math.max(...scores)));
 }
 if(e.id===16){
   tableCue?.('event',{id:16,remaining:e.pool.slice()});
   G.pile.push(...e.pool);e.pool=[];
 }
 endEvent([e.gain,e.receipt].filter(Boolean).join(' · '));
}
function eventSelect(i){
 const e=G.event;if(!e||!['eventGive','eventExchange'].includes(G.phase))return;
 const limit=G.phase==='eventGive'?e.n[0]:1;
 if(e.sel.includes(i))e.sel=e.sel.filter(j=>j!==i);
 else if(limit===1)e.sel=[i];
 else if(e.sel.length<limit)e.sel.push(i);
}
function eventSubmit(){
 if(G.event?.id===0)return openingSwap(false);
 if(G.event?.id===24)return saveVault(false);
 const e=G.event;
 if(G.phase==='eventGive'&&validOffer(mine(),e.sel,e.n[0])){
   e.gifts[0]=e.sel.slice();return eventTrade(e.gifts);
 }
 if(G.phase==='eventExchange'&&e.pick>=0&&e.sel.length===1){
   exchangeOne(0,e.sel[0],e.pick);nextExchange();
 }
}


// 各次结算只在原有摸牌边界执行，保留座位、牌组、回合数和血量。
const extraPool=[0,2,3,6,7,8,9,11,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30];
const skilled=(p,id)=>p.id===id||p.extra===id;
const readySkill=(p,id)=>skilled(p,id)&&(p.id===id?!cooldown(p):!(p.extraNext>p.round));
const swapID=p=>p.id===12?12:0;
const skillSource=()=>G.source==='杠后补牌'?G.kongOrigin:G.source;
function afterDraw(p){
 const source=skillSource();
 return source==='摸牌'||p.extra!=null&&['制衡','反间','仁德','观星','奸雄','突袭','集智','克己','咆哮','连营'].includes(source);
}
const tactics=[
 ['调兵','查看牌堆顶五张牌，可选一张换入并弃置一张原手牌。放弃换牌也会消耗锦囊。'],
 ['离间','指定一名对手，令其随机弃置最多两张手牌，再补摸等量的牌。'],
 ['整军','弃置一至三张自选手牌，补摸等量的牌。']
];
const fields=['hero','id','map','forms','formUsed','formLocked',...chargeKeys,'starLoss','nextStarLoss','broke','next','tian','jujia'];
function resetNewEvents(){
 for(const p of G.ps){
   if(p.wine)Object.assign(p,p.wine);
   if(p.extra===18)delete p.tian;
   for(const k of ['wine','extra','extraNext','trick','bag','trickRound','vault','jujia'])delete p[k];
 }
 delete G.alias;delete G.assigning;delete G.stow;delete G.canVault;delete G.market;
}
function eligibleEvent(id){
 if(openingIds.includes(id))return false;
 if(id===20&&(active(4)||active(10)))return false;
 if(id===10&&active(21)||id===20&&active(21))return false;
 if(id===22&&(active(28)||G.ps.some(p=>p.trick!=null)))return false;
 // 扣牌、部分公开、全公开三者互斥。先洗牌再公开可行，反向会清空所有公开标记。
 const visibility=[11,12,25];
 if(visibility.includes(id)&&visibility.some(active))return false;
 if(id===5&&active(12))return false;
 if(id===23&&living().length<3)return false;
 return true;
}
function newAlias(){
 const a=randomOf(seq(27));
 return [a,randomOf(seq(27).filter(t=>t!==a))];
}
function assignWine(){
 const pool=shuffle(seq(HERO.length).filter(id=>!G.ps.some(p=>p.hero===id)));
 const seats=living();
 for(let i of seats){
   const p=G.ps[i],id=pool.pop();
   p.wine=Object.fromEntries(fields.map(k=>[k,p[k]]));
   delete p.tian;delete p.jujia;
   Object.assign(p,{id,hero:id,map:null,forms:null,formUsed:false,formLocked:false,...emptyCharges,starLoss:0,nextStarLoss:0,broke:false,next:0});
 }
 for(let i of seats){
   const p=G.ps[i];
   if(p.id===14){p.forms=shuffle(pool.slice()).slice(0,3);if(i)botMorph(p)}
   if(i&&p.id===1&&!p.map)botMap(p);
   if(i&&p.id===18&&p.tian==null)botTian(p);
   note(HERO[p.wine.hero][0]+' 改任 '+who(p));
 }
 tableCue?.('event',{id:20});
 if(alive(0)&&[1,14].includes(mine().id)){
   G.assigning=G.event;G.event=null;G.phase=mine().id===14?'form':'map';return;
 }
 endEvent(alive(0)?'你本局改用'+who(mine())+'的「'+HERO[mine().id][2]+'」':'存活玩家已更换武将');
}
function equipExtra(p,id){
 p.extra=id;p.extraNext=0;
 if(id===21)dealJujia(p);
 note(who(p)+' 额外获得 '+HERO[id][0]+'的「'+HERO[id][2]+'」');
 if(id===18&&p!==mine())botTian(p);
}
function pickExtra(id){
 if(G.phase!=='extraChoice'||!G.event?.choices.includes(id))return;
 equipExtra(mine(),id);
 if(G.phase!=='end')endEvent('获得「'+HERO[id][2]+'」 · 点头像查看双技能');
}
function startOpening(e){
 if(e.id===21){
   for(const i of living()){
     const p=G.ps[i],main=[p.id,...(p.forms||[])];
     const choices=shuffle(extraPool.filter(id=>!main.includes(id)&&!(id===0&&main.includes(12))&&!(id===17&&main.includes(13)))).slice(0,3);
     if(!i)e.choices=choices;
     else{
       const score=id=>id===18?Math.min(...[0,1,2].map(suit=>shanten({...p,extra:id,tian:{suit}}))):shanten({...p,extra:id});
       equipExtra(p,choices.sort((a,b)=>score(a)-score(b))[0]);
       if(G.phase==='end')return;
     }
   }
   if(alive(0)){G.phase='extraChoice';return}
 }
 if(e.id===28)for(const i of living())G.ps[i].bag=seq(tactics.length);
 if(e.id===0||e.id===24){
   e.n=G.ps.map((p,i)=>alive(i)?Math.min(e.id===0?2:1,p.hand.length):0);
   e.gifts=G.ps.map((p,i)=>i&&alive(i)?offerIndices(p,e.n[i]):[]);
   G.phase='eventGive';
   if(!alive(0))return e.id===0?openingSwap(true):saveVault(true);
   return;
 }
 endEvent();
}
function openingSwap(skip){
 const e=G.event;
 if(G.phase!=='eventGive'||e?.id!==0)return;
 if(!skip){
   if(!e.sel.length||e.sel.length>e.n[0]||!validOffer(mine(),e.sel,e.sel.length))return;
   e.gifts[0]=e.sel;
 }
 for(const i of [G.dealer,...rivals(G.dealer)]){
   if(!e.gifts[i].length)continue;
   const indices=e.gifts[i],lost=indices.map(j=>G.ps[i].hand[j]);
   const got=discardAndDraw(G.ps[i],indices,'三分天下');
   if(!got)return;
   tableCue?.('skill',{i,title:'三分天下',lost,indices,got});
   if(!i)G.changed=got;
   else note(label(i)+' 换了 '+got.length+' 张牌');
 }
 endEvent(skip?'':'换得'+faces(G.changed));
}
function startNewEvent(e){
 const id=e.id;
 if(id===20)return assignWine();
 if(id===19)G.alias=e.value;
 if(id===31)G.market=G.deck.splice(0,4);
 if(id===22)for(let i of living())G.ps[i].trick=randomOf(seq(tactics.length));
 const me=mine();
 const detail=!alive(0)?'':id===22?'获得「'+tactics[me.trick][0]+'」 · 在出牌时打开锦囊':id===23?'现在轮到'+label(G.cur)+'，下一位是'+label(nextSeat(G.cur)):'';
 endEvent(detail);
}
function saveVault(skip){
 const e=G.event;
 if(e?.id!==24||!skip&&alive(0)&&!validOffer(mine(),e.sel,1))return;
 if(!skip&&alive(0))e.gifts[0]=e.sel;
 const order=living().sort((i,j)=>distance(G.cur,i)-distance(G.cur,j));
 for(let i of order){
   const p=G.ps[i],j=e.gifts[i][0];
   if(j==null)continue;
   if(!requireWall(1,'暗度陈仓'))return;
   forget(p,p.hand[j]);p.vault=p.hand.splice(j,1)[0];const t=G.deck.shift();p.hand.push(t);
   tableCue?.('skill',{i,title:'暗度陈仓',to:'vault',lost:[p.vault],indices:[j],got:[t]});
   if(!i)G.changed=[t];
 }
 endEvent(!alive(0)?'存活玩家已藏牌':skip?'你放弃了本次藏牌':'藏入'+name(mine().vault)+'，补摸'+name(G.changed[0])+'。点击手牌区右侧的藏牌可以换回。');
}
function canVault(){
 if(!G||!alive(0)||mine().vault==null||G.event||G.assigning)return false;
 return ['draw','turn','fury','bonus','discard','react','moon','wind','invent','recover','form','map'].includes(G.phase);
}
function switchVault(p,j){
 if(p.vault==null||p.hand[j]==null)return;
 tableCue?.('skill',{i:G.ps.indexOf(p),title:'暗度陈仓',to:'vault',retrieve:true,lost:[p.hand[j]],indices:[j],got:[p.vault]});
 const t=p.hand[j];forget(p,t,j);p.hand[j]=p.vault;p.vault=t;
 p.hand=sorted(p,p.hand);
 if(p===actor()){G.drawn=false;G.selected=-1;G.received=null}
 if(p===mine()){G.changed=[];G.notice=null}
}
function vaultWin(p,t){
 if(p.vault==null)return -1;
 return p.hand.findIndex((_,i)=>!!winning(p,without(p.hand,i).concat(p.vault,t),true));
}
function botVault(p){
 if(p.vault==null||winning(p))return;
 let score=shanten(p),best=-1;
 for(let i=0;i<p.hand.length;i++){
   let h=without(p.hand,i).concat(p.vault),s=shanten(p,h);
   if(s<score){score=s;best=i}
 }
 if(best>=0)switchVault(p,best);
}
function rewardGroup(p){
 triggerFury(p);
 grantRefresh(p);
}
function grantRefresh(p){
 if(active(27)&&G.phase!=='end'){
   G.rewards=(G.rewards||0)+1;
   if(G.cur&&G.phase!=='fury'&&!winning(p))refreshHand(bestDiscard(p).i);
 }
}
function canRefresh(p){
 if(p!==actor()||!['turn','fury'].includes(G.phase))return false;
 return active(26)&&G.normalDraw&&p.trained!==p.round||active(27)&&G.rewards>0;
}
function refreshHand(i){
 const p=actor();
 if(!canRefresh(p)||!validOffer(p,[i],1))return;
 if(active(26))p.trained=p.round;else G.rewards--;
 const title=catalog[G.rule][0],t=p.hand[i],got=discardAndDraw(p,[i],title);
 if(!got)return;
 tableCue?.('skill',{title,lost:[t],indices:[i],got});
 G.selected=-1;G.drawn=false;G.received=null;
 if(G.source==='副露')G.source='论功行赏';
 if(!G.cur)report(title,'弃置'+name(t)+'，补摸'+name(got[0]),got);
 else note(label(G.cur)+' 发动「'+title+'」换了一张牌');
}
const trickIds=p=>p.bag??(p.trick!=null?[p.trick]:[]);
function canTrick(p){
 return !!trickIds(p).length&&G.phase==='turn'&&p===actor()&&!afterClaim()&&
   (!p.bag||G.normalDraw&&p.trickRound!==p.round);
}
function consumeTrick(p,id){
 if(p.bag){remove(p.bag,id);p.trickRound=p.round}
 else delete p.trick;
 note(who(p)+' 发动一次性锦囊「'+tactics[id][0]+'」');signal(p,tactics[id][0]);
 if(!G.ps.some(q=>q.trick!=null))delete G.effects[22];
}
function beginDeploy(p){
 if(!canTrick(p)||!trickIds(p).includes(0)||!p.hand.length)return false;
 consumeTrick(p,0);
 return requireWall(5,tactics[0][0]);
}
function exchangeTrick(p,list,k,id){
   const lost=list.map(j=>p.hand[j]),got=discardAndDraw(p,list,tactics[id][0],id===0?k:0);
   if(!got)return;
   tableCue?.('skill',{title:tactics[id][0],lost,indices:list,got});
   G.drawn=false;G.selected=-1;G.received=null;
   if(!G.cur)report(tactics[id][0],'换得'+faces(got),got);

}
function spendTrick(p,list,k,id=p.trick){
 if(!canTrick(p)||!trickIds(p).includes(id))return;
 if(id===1){
   if(!rivals(G.cur).includes(k))return;
   replaceRandom(k,2,tactics[id][0],true);
   if(G.phase==='end')return;
 }else{
   if(!list.length||list.length>(id===0?1:3)||!validOffer(p,list,list.length))return;
   if(id===0){
     if(!Number.isInteger(k)||k<0||k>=5||!beginDeploy(p))return;
     return exchangeTrick(p,list,k,id);
   }
   exchangeTrick(p,list,k,id);
   if(G.phase==='end')return;
 }
 consumeTrick(p,id);
}
function botTrick(p){
 if(!canTrick(p))return;
 const ids=trickIds(p);
 if(ids.includes(0)&&availableWall()>=5&&!winning(p)){
   const i=bestDiscard(p).i,base=without(p.hand,i);
   if(!beginDeploy(p))return;
   const scores=G.deck.slice(0,5).map(t=>-100*shanten(p,base.concat(t))+affinity(p,base,t));
   const k=scores.indexOf(Math.max(...scores));
   if(scores[k]>-100*shanten(p)+affinity(p,base,p.hand[i]))return exchangeTrick(p,[i],k,0);
   return;
 }
 if(ids.includes(2)&&shanten(p)>0)return spendTrick(p,offerIndices(p,Math.min(p.hand.length,3,shanten(p))),null,2);
 if(ids.includes(1))spendTrick(p,[],chooseTarget(),1);
}
function sameRank(t){return [t%9,9+t%9,18+t%9]}
function distance(from,to){return ((to-from)*(active(23)?-1:1)+4)%4}
