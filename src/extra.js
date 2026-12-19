// 化身保留原武将头像，单独保存正在使用的技能。
const identity=p=>p.hero??p.id;
const canMorph=p=>p.hero===14&&p.round>1&&!p.formLocked&&!active(10)&&!active(4);
function recordFormUse(p,id){
 // 副技能和反客为主借到的对家技能不占用化身。
 if(p.hero===14&&p.id===id&&!active(10)&&!active(4))p.formUsed=true;
}
function transform(p,id){
 const openingForm=p.id===14&&!p.round&&!p.wine&&!G.assigning;
 if(p.id===21&&id!==21&&p.jujia){
   G.pile.push(...p.jujia);
   note('左慈 放弃「巨贾」，弃置 '+p.jujia.length+' 张存牌');
   delete p.jujia;
 }
 if(p.id===18&&id!==18)delete p.tian;
 // 化身改选不继承旧点数，左右逢源仍持有的副技能单独计点。
 if(p.id!==id)for(const [key,c] of Object.entries(charges))if(+key!==p.extra){
   p[c.key]=0;
   if(c.progress)p[c.progress]=0;
 }
 Object.assign(p,{id,map:null,next:0,broke:false});
 p.hand=sorted(p,p.hand);
 tableCue?.('form',{i:G.ps.indexOf(p),id});
 note('左慈 化身为'+HERO[id][0]+'，获得「'+HERO[id][2]+'」');
 skillCue?.(p,14);
 if(openingForm)initialCharge(p,id);
 if(id===21&&openingForm)dealJujia(p);
 if(id===1&&p!==mine())botMap(p);
 if(id===18&&p!==mine()&&p.tian==null)botTian(p);
}
function botMap(p){
 let scores=maps.map(map=>quality({...p,map},p.hand).score);
 setMap(p,maps[scores.indexOf(Math.max(...scores))]);
}
function formScore(p,id){
 if(id===21)return p.id===14&&!p.wine||p.jujia?quality(p,p.hand).score+65:-Infinity;
 if(id===18)return Math.max(...tianScores({...p,id,map:null}))+30;
 let s=quality({...p,id,map:null},p.hand).score;
 if(id===1)return Math.max(...maps.map(map=>quality({...p,id,map},p.hand).score))+35;
 return s+([0,2,3,4,5,15,27,28].includes(id)?30:10);
}
const canRecastForm=p=>blood()&&p.formRecasts>0&&canMorph(p)&&p.forms.includes(p.id);
function recastForm(p,id){
 if(!canRecastForm(p)||id===p.id||!p.forms.includes(id))return;
 const pool=seq(HERO.length).filter(k=>!G.ps.some(q=>q.hero===k)&&!p.forms.includes(k)&&
   k!==p.extra&&!(k===12&&p.extra===0)&&!(k===13&&p.extra===17));
 if(!pool.length)return;
 const next=randomOf(pool);
 p.forms[p.forms.indexOf(id)]=next;
 p.formRecasts--;
 note('左慈重铸化身：「'+HERO[id][2]+'」换为「'+HERO[next][2]+'」，剩余 '+p.formRecasts+' 次');
}
function botMorph(p){
 const rank=()=>p.forms.map(id=>[id,formScore(p,id)]).sort((a,b)=>b[1]-a[1]);
 let order=rank();
 if(canRecastForm(p)&&order[0][0]===p.id){
   recastForm(p,order.at(-1)[0]);
   order=rank();
 }
 if(p.id===14||order[0][1]>formScore(p,p.id)+100)transform(p,order[0][0]);
}
function pickForm(id){
 const p=mine();transform(p,id);
 if(id===1)G.phase='map';else finishForm();
}
function finishForm(){
 if(G.assigning){
   G.event=G.assigning;delete G.assigning;if(!G.cur)G.keepForm=true;
   return endEvent('你本局改用'+who(mine())+'的「'+HERO[mine().id][2]+'」');
 }
 if(!mine().round)begin(G.dealer);
 else {G.phase='draw';G.keepForm=true}
}
function dealJujia(p){
 if(p.jujia||!skilled(p,21))return;
 if(!requireWall(3,'巨贾'))return;
 p.jujia=G.deck.splice(0,3);
 note(who(p)+'「巨贾」开局获得三张额外手牌');
 skillCue?.(p,21);
}
function canJujia(p){
 return p===actor()&&G.phase==='turn'&&skilled(p,21)&&!!p.jujia?.length;
}
function canQuanji(p){
 return p===actor()&&['turn','quanjiPick'].includes(G.phase)&&readySkill(p,23)&&p.quanji>0&&raidTargets().length>0;
}
function startQuanji(i){
 const p=actor();
 if(!canQuanji(p)||!raidTargets().includes(i))return;
 const h=G.ps[i].hand,slots=shuffle(seq(h.length)).slice(0,2);
 p.quanji--;
 tableCue?.('charge',{id:23,delta:-1});
 startExchange(23,slots.map(j=>h[j]),i,slots);
 useSkill(p,'，消耗 1 点蓄力，查看'+label(i)+'的 '+slots.length+' 张手牌',23);
}
function botExchange(p){
 // 电脑只评估本次可见的牌，先减少向听数，再考虑搭子，不反复换回同一张。
 for(const id of [21,23]){
   if(id===21&&canJujia(p))startExchange(id,p.jujia);
   else if(id===23&&canQuanji(p))startQuanji(chooseTarget(raidTargets()));
   else continue;
   const k=G.keji;
   for(let n=0;n<k.n;n++){
     const h=k.hand.map(key=>k.cards[key]),before=shanten(p,h);
     let best=0,pick;
     if(winning(p,h))break;
     for(const [i,key] of G.order.entries())if(key<k.n){
       const t=k.cards[key];
       for(const [j,old] of h.entries())if(k.hand[j]>=k.n&&t!==old){
         const rest=without(h,j),s=shanten(p,rest.concat(t));
         const score=200*(before-s)+affinity(p,rest,t)-affinity(p,rest,old);
         if(score>best){best=score;pick=[i,j]}
       }
     }
     if(!pick)break;
     swapKeji(...pick);
   }
   finishKeji();
   if(winning(p))break;
 }
}
function swapLimit(p){return Math.min(4,p.hand.length)}
// 按原手牌下标从右往左移除，避免误删同牌面的公开牌。
function discardHand(p,indices){
 const lost=indices.map(j=>p.hand[j]);
 for(const j of indices.slice().sort((a,b)=>b-a)){
   forget(p,p.hand[j],j);p.hand.splice(j,1);
 }
 G.pile.push(...lost);
 return lost;
}
function discardAndDraw(p,indices,source,start=0){
 discardHand(p,indices);
 if(!requireWall(indices.length,source))return;
 const got=G.deck.splice(start,indices.length);
 p.hand=sorted(p,p.hand.concat(got));
 return got;
}
function startGanglie(from,type){
 const p=G.ps[from],slots=shuffle(seq(actor().hand.length)),n=Math.min(2,slots.length);
 G.ganglie={from,type,slots,n,picks:[]};
 G.phase='ganglie';G.selected=-1;
 useSkill(p,'，令'+label(G.cur)+'弃置 '+n+' 张手牌',24);
 if(from)finishGanglie(seq(n));
}
function finishGanglie(picks){
 if(G.phase!=='ganglie')return;
 const {from,type,slots,n}=G.ganglie,q=actor();
 if(!validOffer(q,picks,n))return;
 delete G.ganglie;
 const indices=picks.map(j=>slots[j]),lost=discardHand(q,indices);
 note('刚烈 · '+label(G.cur)+'弃置'+(active(11)?n+' 张手牌':faces(lost)));
 if(!requireWall(n,'刚烈'))return;
 const got=G.deck.splice(0,n);
 q.hand=sorted(q,q.hand.concat(got));
 tableCue?.('skill',{title:'刚烈',lost,indices,got,blind:picks});
 if(!G.cur)report(who(G.ps[from])+' · 刚烈','弃置'+faces(lost)+'，补摸'+faces(got),got);
 else if(!from)report('刚烈',label(G.cur)+'弃置'+faces(lost)+'，已补摸 '+n+' 张');
 // 对方成组后先结算刚烈，再继续通常的杠后补牌或吃碰奖励。
 finishClaim(type);
}
function startDujin(p){
 const n=p.melds.length;
 useSkill(p,'，额外摸取 '+n+' 张牌',26);
 if(!requireWall(n,'独进'))return;
 const start=p.hand.length-1;
 const got=G.deck.splice(0,n);
 tableCue?.('skill',{title:'独进',got,start:p.hand.length});
 p.hand.push(...got);
 G.drawn=false;G.phase='dujin';G.swaps=[];
 if(G.cur)return finishDujin(dujinAdvice(p));
 G.notice=null;G.changed=[];G.received=new Set(seq(n+1).map(i=>start+i));
}
function canLuoshen(p){
 return G.phase==='turn'&&p===actor()&&readySkill(p,27)&&afterDraw(p)&&availableWall()>0;
}
// 按亮出的实体牌比较。字牌同类，但不参与数字顺接。
function luoshenMatch(a,b){
 return suitIndex(a)===suitIndex(b)||a<27&&b<27&&(a+1)%9===b%9;
}
function startLuoshen(){
 const p=actor();
 if(!canLuoshen(p))return;
 G.luoshen={got:[],stop:null};
 G.phase='luoshenJudge';G.selected=-1;G.drawn=false;G.swaps=[];
 if(!G.cur){
   G.notice=null;G.changed=[];G.received=new Set();
 }
 judgeLuoshen();
}
function judgeLuoshen(){
 if(G.phase!=='luoshenJudge'||!requireWall(1,'洛神'))return;
 const p=actor(),{got}=G.luoshen,t=G.deck.shift();
 const ok=!got.length||luoshenMatch(got.at(-1),t);
 if(ok){
   got.push(t);
   if(!G.cur)G.received.add(p.hand.length);
   p.hand.push(t);
 }else{
   G.luoshen.stop=t;
   G.pile.push(t);
 }
 tableCue?.('skill',{title:'洛神',judge:true,got:ok?[t]:[],lost:ok?[]:[t],start:p.hand.length-1});
 useSkill(p,'，亮出'+name(t)+(ok?'并获得':'，判定中断并弃置'),27);
 if(!ok||!availableWall())G.phase='luoshen';
}
function endLuoshen(){
 if(G.phase!=='luoshenJudge')return;
 G.phase='luoshen';
 note(who(actor())+' 结束「洛神」，共获得 '+G.luoshen.got.length+' 张牌');
}
function luoshenAdvice(p){
 const n=G.luoshen.got.length;
 if(n<=2)return dujinAdvice(p,n);
 // 长连不枚举全部组合。逐张并入并记录原下标，每次只在常规手牌外多评估一张。
 const keep=seq(p.hand.length-n),drop=[];
 for(let j=keep.length;j<p.hand.length;j++){
   keep.push(j);
   const hand=keep.map(i=>p.hand[i]);
   const [k]=dujinAdvice({...p,hand},1);
   drop.push(keep.splice(k,1)[0]);
 }
 return drop;
}
function dujinAdvice(p,n=p.melds.length){
 // 优先保留能胡的组合，再按向听和搭子质量排序。
 let best=-Infinity,choice=[];
 function search(start,picks){
   if(picks.length===n){
     const keep=p.hand.filter((_,j)=>!picks.includes(j));
     const score=winning(p,keep)?Infinity:-200*shanten(p,keep)-picks.reduce((s,j)=>s+affinity(p,keep,p.hand[j]),0);
     if(score>best){best=score;choice=picks}
     return;
   }
   for(let i=start;i<p.hand.length&&best!==Infinity;i++)search(i+1,picks.concat(i));
 }
 search(0,[]);
 return choice;
}
function finishDujin(indices){
 if(G.phase==='dujin')finishSkillDiscard('独进',actor().melds.length,indices);
}
function finishLuoshen(indices){
 if(G.phase==='luoshen')finishSkillDiscard('洛神',G.luoshen.got.length,indices);
}
function finishSkillDiscard(skill,n,indices){
 const p=actor();
 if(!validOffer(p,indices,n))return;
 const lost=discardHand(p,indices);
 tableCue?.('skill',{title:skill,lost,indices});
 p.hand=sorted(p,p.hand);
 note(skill+' · '+label(G.cur)+'弃置'+(active(11)?lost.length+' 张手牌':faces(lost)));
 delete G.luoshen;
 G.phase='turn';G.swaps=[];G.received=null;G.selected=-1;
}
function canQiangxi(p){
 return G.phase==='turn'&&p===actor()&&readySkill(p,25)&&p.melds.length>0;
}
function qiangxi(picks){
 const p=actor(),order=[G.cur,...rivals(G.cur)];
 if(!canQiangxi(p)||!picks.has(G.cur))return;
 for(const [i,j] of picks)if(!order.includes(i)||!Number.isInteger(j)||!G.ps[i].melds[j])return;
 useSkill(p,'，弃置 '+picks.size+' 组副露',25);
 G.selected=-1;G.drawn=false;G.received=null;
 let wave=0;
 for(const i of order)if(picks.has(i)){
   if(!discardMelds(i,picks.get(i),1,'强袭',wave++))return;
 }
}
function botQiangxi(p){
 const targets=rivals(G.cur).filter(i=>G.ps[i].melds.length);
 const blocked=p.melds.findIndex(blockedGroup);
 if(!targets.length&&blocked<0)return false;
 if(blocked<0&&shanten(p)<=0&&targets.length===1)return false;
 const picks=new Map([[G.cur,blocked<0?0:blocked]]);
 for(const i of targets)picks.set(i,randomOf(seq(G.ps[i].melds.length)));
 qiangxi(picks);
 return true;
}
// 焚城和强袭共享副露结算。杠弃四补三，蛊惑弃实牌，公共牌不用于补摸。
function discardMelds(i,start,count,skill,wave){
 const q=G.ps[i],lost=q.melds.splice(start,count).flatMap(m=>m.tiles),n=3*count;
 G.pile.push(...lost);
 if(G.recent===i)G.recent=-1;
 if(!requireWall(n,skill))return false;
 const got=G.deck.splice(0,n);
 q.hand=sorted(q,q.hand.concat(got));
 note(skill+' · '+label(i)+'弃置副露 '+lost.length+' 张，摸取 '+got.length+' 张');
 tableCue?.('skill',{i,title:skill,lost,group:start,wave,refill:n});
 for(const t of got)transfer(skill,4,i,t,-1,-1,wave);
 if(!i)report(who(actor())+' · '+skill,'弃置 '+count+' 组副露，补摸 '+n+' 张牌',got);
 return true;
}
function canFencheng(p){
 return G.phase==='turn'&&p===actor()&&skilled(p,20)&&p.fencheng>=charges[20].cost&&
   rivals(G.cur).some(i=>G.ps[i].melds.length);
}
function fencheng(){
 const p=actor();
 if(!canFencheng(p))return;
 p.fencheng-=charges[20].cost;
 tableCue?.('charge',{id:20,delta:-charges[20].cost});
 useSkill(p,'，消耗 '+charges[20].cost+' 点蓄力',20);
 G.selected=-1;
 let wave=0;
 for(const i of rivals(G.cur)){
   const n=G.ps[i].melds.length;
   if(n&&!discardMelds(i,0,n,'焚城',wave++))return;
 }
}
function canGift(p){return readySkill(p,16)&&afterDraw(p)}
function gift(i,j){
 let p=actor(),q=G.ps[i];
 G.target=i;G.selected=-1;G.drawn=false;
 transfer('仁德',G.cur,i,p.hand[j],j,q.hand.length);
 forget(p,p.hand[j]);q.hand.push(p.hand.splice(j,1)[0]);
 const gained=gainCharge(p,16);
 useSkill(p,'，赠给'+label(i)+'一张牌'+(gained?'，蓄力 +1':'，蓄力已满'),16);
 G.phase='giftReturn';
 if(i&&canGiftWin())return giftWin();
 if(i)acceptGift(bestDiscard(q).i);
}
function canGiftWin(){
 const q=G.ps[G.target];
 return G.phase==='giftReturn'&&winning(q,q.hand,true);
}
function giftWin(){
 if(!canGiftWin())return;
 const i=G.target,t=G.ps[i].hand.at(-1);
 G.last={from:G.cur,t,gift:true};
 note(label(i)+' 胡了'+label(G.cur)+'赠送的'+name(t));
 settleDiscard([i]);
}
function acceptGift(j){
 const q=G.ps[G.target];
 if(G.phase!=='giftReturn'||!validOffer(q,[j],1))return;
 transfer('仁德',G.target,9,q.hand[j],j,-1,G.target===0?0:1);
 discardHand(q,[j]);
 note('仁德 · '+label(G.target)+'弃置一张手牌');
 q.hand=sorted(q,q.hand);G.selected=-1;fromWall('仁德');
}
function canChain(p,t){return skilled(p,11)&&(afterDraw(p)||skillSource()==='连营')&&t>=27}
// 正在处理额外弃牌时仍能亮牌。后续摸打依次进行，任何时候只欠一张额外弃牌。
function triggerFury(p){
 if(!skilled(p,8))return;
 const ongoing=G.phase==='fury';
 if(!ongoing)G.fury={bonus:G.source==='破釜沉舟',pending:0};
 useSkill(p,ongoing?'，追加一次摸打':'，额外摸打一张',8);
 if(ongoing)G.fury.pending++;
 else drawFury();
}
function drawFury(){
 G.roars=(G.roars||0)+1;
 fromWall('咆哮');if(G.phase!=='end')G.phase='fury';
}
function afterPass(){
 let p=actor();
 if(G.last.bonus){G.last=null;G.source='';G.drawn=false;if(checkNormalDraw())G.phase='draw';return}
 if(G.last.fury){
   if(G.fury.pending>0){G.fury.pending--;return drawFury()}
   G.last=null;G.phase='turn';G.source=G.fury.bonus?'破釜沉舟':'咆哮';G.drawn=false;G.fury=null;return;
 }
 if(G.last.chain){G.streak++;useSkill(p,'，本回合第 '+G.streak+' 次',11);fromWall('连营');return}
 if(G.last.normal){
   if(p.id===13&&!cooldown(p)){
     if(!requireWall(1,'闭月'))return;
     if(!G.cur){G.phase='moon';return}
     const pick=bestDiscard(p,p.hand.concat(G.deck[0]));
     if(pick.i<p.hand.length&&pick.s<shanten(p))return moon(3,pick.i);
     return moon(2,chooseTarget());
   }
   if(skilled(p,17)&&G.last.t>=27&&G.last.t<=30){
     if(!G.cur){G.phase='wind';return}
     return scatter(chooseTarget());
   }
 }
 begin(nextSeat(G.cur));
}
function bestFury(p){
 let i=0,s=-Infinity;
 for(let j=0;j<p.hand.length;j++){
   let a=without(p.hand,j),v=winning(p,a)?1e5:bestDiscard(p,a).score;
   if(v>s){i=j;s=v}
 }
 return i;
}


// 展示的手牌仅对技能参与者可见。
const suitNames=['万子','筒子','条子','字牌'];
const suitIndex=t=>Math.floor(t/9);
const rankNames=['一','二','三','四','五','六','七','八','九','风牌','三元牌'];
const rankIndex=t=>t<27?t%9:t<=30?9:10;
// 先由各技能排除不合法的目标，再按电脑 2、玩家 1 抽取。
function chooseTarget(targets=rivals(G.cur)){
 return randomOf(targets.flatMap(i=>i===0?[i]:[i,i]));
}
function canSwitchTian(p){
 return skilled(p,18)&&p.tian!=null&&!p.tian.wait&&p===actor()&&G.phase==='turn'&&G.normalDraw;
}
function setTian(p,suit){
 if(!skilled(p,18)||![0,1,2].includes(suit)||suit===p.tian?.suit)return false;
 const change=p.tian!=null;
 if(change&&!canSwitchTian(p))return false;
 p.tian={suit,wait:5,first:!p.round};
 note(who(p)+'「天香」'+(change?'切换为':'指定')+suitNames[suit]);
 if(change){recordFormUse(p,18);signal(p,'天香');skillCue?.(p,18)}
 return true;
}
function tianScores(p,drawn=false){
 return [0,1,2].map(suit=>{
   const q={...p,tian:{suit}};
   return drawn?(winning(q)?10000:bestDiscard(q).score):quality(q,q.hand).score;
 });
}
function botTian(p){
 const scores=tianScores(p,p.tian!=null),best=Math.max(...scores);
 if(p.tian==null||best>scores[p.tian.suit]+1)setTian(p,scores.indexOf(best));
}
function report(title,description,newTiles=[]){
 G.notice={title,description};G.changed=newTiles;
 note(title+' · '+description);
}
function markChange(i,skill,lost,gained){
 if(i===0)report(who(actor())+' · '+skill,'失去'+faces(lost)+'，获得'+faces(gained),gained);
}
// 交牌者只使用自己的手牌与公开牌，按失去某张后随机补牌的平均向听数选择。
function offerIndices(p,n){
 const h=p.hand,rem=stock(p),scores=new Map();
 if(h.length<=n)return seq(h.length);
 for(let i=0;i<h.length;i++){
   const t=h[i];if(scores.has(t))continue;
   const kept=without(h,i);
   let total=0;
   for(let x of types)if(rem[x]>0)total+=rem[x]*shanten(p,kept.concat(x));
   scores.set(t,total+affinity(p,kept,t)*.03);
 }
 return seq(h.length).sort((a,b)=>scores.get(h[a])-scores.get(h[b])||a-b).slice(0,n).sort((a,b)=>a-b);
}
function offerPhase(){return G.phase==='bluffOffer'}
function offerCount(p=mine()){return Math.max(0,Math.min(4-p.melds.length,p.hand.length))}
function bluffTargets(){return rivals(G.cur).filter(i=>offerCount(G.ps[i])>0)}
function validIndices(indices,length){
 return new Set(indices).size===indices.length&&indices.every(i=>Number.isInteger(i)&&i>=0&&i<length);
}
function validOffer(q,indices,n){
 return indices.length===n&&validIndices(indices,q.hand.length);
}
function selectOffer(i){
 if(!offerPhase()||!Number.isInteger(i)||i<0||i>=mine().hand.length)return;
 if(G.offers.includes(i))G.offers=G.offers.filter(j=>j!==i);

 else if(G.offers.length<offerCount())G.offers.push(i);
}
function confirmOffer(){
 if(!offerPhase()||!validOffer(mine(),G.offers,offerCount()))return;
 const selected=G.offers.slice().sort((a,b)=>a-b);
 G.offers=[];G.selected=-1;
 showBluffCards(selected);
}
function raidTargets(){
 return rivals(G.cur).filter(i=>G.ps[i].hand.length);
}
function raid(i){
 if(!['draw','raidPick'].includes(G.phase)||drawOptions(actor())!=='raid'||!raidTargets().includes(i))return;
 const p=actor(),q=G.ps[i],j=Math.floor(Math.random()*q.hand.length);
 const t=q.hand.splice(j,1)[0];
 forget(q,t);
 G.target=i;G.selected=-1;G.drawn=false;G.phase='return';
 useSkill(p,'，从'+label(i)+'抽取一张手牌');
 transfer('突袭',i,G.cur,t,j,p.hand.length);
 p.hand.push(t);
 if(G.cur){if(canRaidWin())raidWin();else returnCard(bestDiscard(p).i)}
 else{
   G.changed=[];G.notice=null;
   note('突袭 · 从'+label(i)+'抽到'+name(t));
 }
}
function canRaidWin(){return G.phase==='return'&&winning(actor(),actor().hand,true)}
function raidWin(){
 if(!canRaidWin())return;
 if(!requireWall(1,'突袭补牌'))return;
 const t=actor().hand.at(-1);
 G.last={from:G.target,t,raid:true};
 G.target=null;
 note(label(G.cur)+' 突袭胡了'+label(G.last.from)+'的'+name(t));
 settleDiscard([G.cur]);
}
function returnCard(j){
 const p=actor();
 if(G.phase!=='return'||!Number.isInteger(j)||j<0||j>=p.hand.length)return;
 const i=G.target,q=G.ps[i],incoming=p.hand.at(-1),original=j===p.hand.length-1;
 const v=p.hand.splice(j,1)[0];
 if(!original)forget(p,v);
 q.hand=sorted(q,q.hand.concat(v));
 transfer('突袭',G.cur,i,v,j,q.hand.indexOf(v),G.cur?1:0);
 markChange(i,'突袭',[incoming],[v]);
 if(!G.cur)report('突袭完成',original?'已将'+name(v)+'原样交还': '抽到'+name(incoming)+'，交还'+name(v),original?[]:[incoming]);
 G.target=null;G.selected=-1;
 fromWall();
}

// 声明时不预留牌。被识破时先补三张，再让质疑者依次摸一张、弃置一张。
function canGuhuo(p){
 return p===actor()&&['turn','fury'].includes(G.phase)&&skilled(p,22)&&
   !p.guFailed&&(p.opened||0)<2&&p.melds.length<4&&p.hand.length>=3;
}
function guGroups(p){
 const available=count(p.hand),choices=[];
 for(const target of publicGroups(p,null,true)){
   const declared=target.tiles;
   const add=tiles=>choices.push({...target,declared,tiles});
   if(declared.every((t,i)=>available[t]>declared.slice(0,i).filter(x=>x===t).length))add(declared);
   // 去掉声明中的一张，剩余两张必须在手。重复的牌面只枚举一次。
   for(let i=0;i<3;i++){
     if(i&&declared[i]===declared[i-1])continue;
     const [a,b]=without(declared,i);
     if(!available[a]||available[b]<=Number(a===b))continue;
     for(const t of types)if(t!==declared[i]&&!banned(t)&&available[t]>Number(t===a)+Number(t===b))
       add(copySort([a,b,t]));
   }
 }
 return choices;
}
const trueGroup=m=>m.tiles.every((t,i)=>t===m.declared[i]);
function declareGuhuo(m){
 const p=actor(),seats=rivals(G.cur);
 G.gu={m,seats,shown:[],resume:G.phase,votes:seats.filter(i=>i&&botDoubts(i,m.declared))};
 G.selected=-1;G.phase='guVote';
 useSkill(p,'，声明'+faces(m.declared)+'（'+p.opened+'/2）',22);
 if(!seats.includes(0))voteGuhuo(false);
}
function botDoubts(i,declared){
 // 只使用自己能看到的牌，扣除已公开的对方手牌时不能重复扣减。
 const left=stock(G.ps[i]);
 for(const t of exposed(actor()))left[t]++;
 return declared.some(t=>--left[t]<0)||Math.random()<.20;
}
function botGuhuo(p){
 const list=openChoices(p),before=shanten(p),scores=new Map();
 // 既可用不损进度的真牌引人质疑，也可冒险提速。能直接成胡时优先成胡。
 const preferReal=Math.random()<.65;
 let best=-Infinity,pick=-1;
 list.forEach((m,i)=>{
   const key=m.tiles.join();
   if(!scores.has(key))scores.set(key,shanten(p,withoutGroup(p,m),p.melds.length+1));
   const after=scores.get(key),gain=before-after,real=trueGroup(m);
   if(gain<0||!real&&!gain)return;
   const score=(after<0?50:0)+gain*10+(real?(preferReal?15:5):0)+Math.random();
   if(score>best){best=score;pick=i}
 });
 return pick>=0&&openGroup(pick);
}
function voteGuhuo(doubt){
 if(G.phase!=='guVote')return;
 const g=G.gu,m=g.m;
 if(doubt&&g.seats.includes(0))g.votes.push(0);
 g.queue=g.seats.filter(i=>g.votes.includes(i));
 g.caught=g.queue.length>0&&!trueGroup(m);
 G.phase='guReveal';
 note('蛊惑 · '+guhuoVotes(g)+'。实牌为'+faces(m.tiles)+(trueGroup(m)?'，声明属实':'，冒充'));
 if(!alive(0))resolveGuhuo();
}
function guhuoVotes(g){
 return g.seats.map(i=>label(i)+(g.votes.includes(i)?'质疑':'不质疑')).join('、');
}
function resolveGuhuo(){
 if(G.phase!=='guReveal')return;
 const g=G.gu,p=actor(),m=g.m;
 if(g.caught){
   p.guFailed=true;
   for(const t of m.tiles){forget(p,t);remove(p.hand,t)}
   G.pile.push(...m.tiles);G.recent=-1;G.last=null;
   note('蛊惑 · '+label(G.cur)+'被识破，弃掉三张实牌');
   if(!requireWall(3,'蛊惑补牌'))return;
   const got=G.deck.splice(0,3);
   p.hand=sorted(p,p.hand.concat(got));
   G.drawn=false;G.received=null;
   tableCue?.('skill',{title:'蛊惑',lost:m.tiles,got,fact:true});
   if(!G.cur){G.changed=got;G.notice=null;g.draw=got}
 }else{commitGroup(p,m);tableCue?.('meld',{j:p.melds.length-1})}
 nextGuhuoReply();
}
function nextGuhuoReply(){
 const g=G.gu;
 if(!g)return;
 while(g.queue.length){
   const i=g.queue.shift(),q=G.ps[i];
   if(g.caught){
     if(!requireWall(1,'蛊惑质疑'))return;
     const t=G.deck.shift();
     tableCue?.('skill',{i,title:'质疑成功',got:[t],start:q.hand.length});
     q.hand.push(t);
     if(!i){G.phase='guBottom';return}
     discardAfterDoubt(i,bestDiscard(q).i);
   }else if(q.hand.length){
     showGuhuo(i,shuffle(seq(q.hand.length)).slice(0,2));
     if(!G.cur||G.phase==='end')return;
   }
 }
 G.phase='guResult';
 if(!alive(0))endGuhuo();
}
function discardAfterDoubt(i,j){
 const p=G.ps[i],[t]=discardHand(p,[j]);
 p.hand=sorted(p,p.hand);
 tableCue?.('skill',{i,title:'质疑成功',lost:[t],indices:[j]});
 note('蛊惑 · '+label(i)+'质疑成功，摸一张并弃置一张');
 if(!i)G.gu.discarded=t;
}
function replyGuhuo(j){
 if(G.phase!=='guBottom'||!validOffer(mine(),[j],1))return;
 discardAfterDoubt(0,j);G.selected=-1;nextGuhuoReply();
}
function showGuhuo(i,indices){
 const tiles=indices.map(j=>G.ps[i].hand[j]);
 G.gu.offer={i,indices,tiles};G.phase='guPick';
 // 电脑于吉只看对方展示的牌，优先拆掉可能有用的中张。
 if(G.cur){
   const weight=t=>t>=27?0:5-Math.abs(t%9-4);
   discardGuhuo(tiles.length===2&&weight(tiles[1])>weight(tiles[0])?1:0);
 }
}
function discardGuhuo(k){
 if(G.phase!=='guPick'||!Number.isInteger(k))return;
 const g=G.gu,{i,indices,tiles}=g.offer,j=indices[k];
 if(j==null)return;
 const q=G.ps[i],t=q.hand[j];
 forget(q,t,j);q.hand.splice(j,1);G.pile.push(t);G.recent=-1;
 if(!requireWall(1,'蛊惑质疑'))return;
 const got=G.deck.shift();
 q.hand=sorted(q,q.hand.concat(got));
 if(!i){G.changed=[got];G.notice=null;g.draw=[got]}
 tableCue?.('skill',{i,title:'质疑失败',lost:[t],indices:[j],got:[got],choice:k});
 g.shown.push({i,tiles,t});delete g.offer;
 note('蛊惑 · '+label(i)+'质疑失败，弃置'+(active(11)?'一张手牌':name(t))+'并补摸一张');
 if(!G.cur)nextGuhuoReply();
}
function endGuhuo(){
 if(G.phase!=='guResult')return;
 const g=G.gu;
 G.gu=null;G.phase=g.resume;G.selected=-1;
 if(!g.caught)finishGroup(actor(),g.m);
}
function canBluff(p){return readySkill(p,3)&&afterDraw(p)&&bluffTargets().length>0}
function bluff(target,j){
 if(!bluffTargets().includes(target))return;
 const p=actor();G.selected=-1;
 G.bluff={target,j,t:p.hand[j]};useSkill(p,'，向'+label(target)+'扣下一张牌',3);
 if(!target){G.phase='guess';return}
 // 猜牌不读取发起者的牌面。
 guess(Math.floor(Math.random()*4));
}
function guess(s){
 const b=G.bluff,q=G.ps[b.target];
 b.guess=s;b.hit=suitIndex(b.t)===s;
 const reply=label(b.target)+'猜'+suitNames[s]+(b.hit?'，猜中了':'，没猜中');
 note('反间 · '+reply);
 if(b.hit){
   if(!G.cur||!b.target)report('反间 · '+name(b.t),reply+'，不交换');
   endBluff();return;
 }
 if(!b.target){
   G.phase='bluffOffer';G.offers=[];G.selected=-1;return;
 }
 showBluffCards(offerIndices(q,offerCount(q)));
}
function showBluffCards(indices){
 const p=actor(),b=G.bluff,q=G.ps[b.target];
 if(b.hit||!validOffer(q,indices,offerCount(q)))return;
 b.sample=indices.slice();
 if(!G.cur){G.phase='steal';return}
 const base=without(p.hand,b.j);
 let scores=b.sample.map(idx=>{
   const a=base.concat(q.hand[idx]);return winning(p,a)?10000:bestDiscard(p,a).score;
 });
 exchangeBluff(scores.indexOf(Math.max(...scores)));
}
function exchangeBluff(k){
 const b=G.bluff,p=actor();
 if(!b?.sample||!Number.isInteger(k)||k<0||k>=b.sample.length)return;
 const q=G.ps[b.target],i=b.sample[k],v=q.hand[i];
 forget(q,v,i);forget(p,b.t,b.j);p.hand.splice(b.j,1);p.hand=sorted(p,p.hand);p.hand.push(v);q.hand[i]=b.t;q.hand=sorted(q,q.hand);
 transfer('反间',b.target,G.cur,v,i,p.hand.length-1,G.cur?0:1);
 transfer('反间',G.cur,b.target,b.t,b.j,q.hand.indexOf(b.t),G.cur?1:0);
 G.drawn=true;G.source='反间';
 if(!G.cur)report('反间 · '+who(q)+'猜错','交出'+name(b.t)+'，换得'+name(v),[v]);
 if(!b.target)report(who(p)+' · 反间','拿走'+name(v)+'，给你'+name(b.t),[b.t]);
 endBluff();
}
function endBluff(){
 G.phase=G.bluff.target===0?'answer':'turn';
 if(G.phase==='turn')G.bluff=null;
}
function ingenuity(i){
 let idx=G.deck.findIndex(t=>rankIndex(t)===i);
 useSkill(actor(),'，指定'+rankNames[i]+(idx<0?'，没有匹配，改为正常摸牌':''));
 if(idx<0){if(!G.cur)report('集智','没有匹配，已正常摸牌');fromWall();return}
 take(G.deck.splice(idx,1)[0],'集智',rankNames[i]);
}
function botRank(p){
 const rem=stock(p),scores=rankNames.map(()=>[0,0]);
 for(let t of types)if(rem[t]>0){
   let g=scores[rankIndex(t)],v=shanten(p,p.hand.concat(t));
   g[0]+=rem[t]*(-200*v+affinity(p,p.hand,t));g[1]+=rem[t];
 }
 let values=scores.map(([s,n])=>n?s/n:-1e6);
 return values.indexOf(Math.max(...values));
}
function replaceRandom(i,n,skill,trick=false){
 const q=G.ps[i],amount=Math.min(n,q.hand.length);
 if(!trick)useSkill(actor(),'，令'+label(i)+'随机弃置并补摸 '+amount+' 张手牌',skill==='国色'?17:13);
 const indices=shuffle(seq(q.hand.length)).slice(0,amount);
 for(const j of indices)transfer(skill,i,9,q.hand[j],j);
 const lost=indices.map(j=>q.hand[j]),gained=discardAndDraw(q,indices,skill);
 if(!gained)return;
 gained.forEach(t=>transfer(skill,4,i,t,-1,-1,1));
 markChange(i,skill,lost,gained);
 if(!G.cur)report(skill+' · '+who(q),'随机弃置并补摸了 '+lost.length+' 张手牌');
}
function moon(mode,i){
 if(!requireWall(1,'闭月'))return;
 if(mode===1){
   const t=G.deck.shift();G.pile.push(t);
   transfer('闭月',4,9,t);
   useSkill(actor(),'，弃置牌顶一张牌');
 }
 if(mode===2)replaceRandom(i,1,'闭月');
 if(mode===3){
   const p=actor(),t=p.hand[i];
   if(t==null)return;
   useSkill(p,'，弃置一张手牌并摸走牌顶');
   transfer('闭月',G.cur,9,t,i);
   const got=discardAndDraw(p,[i],'闭月');
   if(!got)return;
   transfer('闭月',4,G.cur,got[0],-1,-1,1);
   markChange(G.cur,'闭月',[t],got);
 }
 begin(nextSeat(G.cur));
}
function scatter(i){
 if(i>=0)replaceRandom(i,2,'国色');
 if(G.phase!=='end')begin(nextSeat(G.cur));
}
