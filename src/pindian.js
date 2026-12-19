// 拼点只引用实体手牌下标。双方锁定后同时亮牌，过程不改变手牌或公开牌标记。
const pindianLimit=16.5;
const pindianValue=t=>t<27?t%9+1:.5;
function pindianTargets(){
 return alive(G.cur)&&actor().hand.length>=3?rivals(G.cur).filter(i=>G.ps[i].hand.length>=3):[];
}
function pindianScore(p,{indices,boost,reduce=[],bonus=0},group=false){
 const tiles=indices.map(i=>p.hand[i]);
 const values=indices.map((i,j)=>Math.max(0,pindianValue(tiles[j])+(boost.includes(i) ? .5 : 0)-Number(reduce.includes(i))));
 const total=values.reduce((a,b)=>a+b,bonus);
 return {indices,tiles,values,bonus,total,bust:!group&&total>pindianLimit};
}
function comparePindian(a,b){
 const result=(s,other)=>({...s,won:!s.bust&&(other.bust||s.total>other.total)});
 return [result(a,b),result(b,a)];
}
const pindianBonus=p=>skilled(p,30)?p.raoshe:0;
function pindianAdvice(p,group=false){
 if(group){
   const indices=seq(p.hand.length).sort((a,b)=>pindianValue(p.hand[b])-pindianValue(p.hand[a])).slice(0,3);
   return {indices,boost:skilled(p,28)?indices.slice():[],bonus:pindianBonus(p)};
 }
 // 只用本家手牌。先试逐张减点，再补整数和半点，保留最接近上限的合法组合。
 let best,rank=-Infinity;
 const less=skilled(p,29),more=skilled(p,28),max=pindianBonus(p);
 for(let i=0;i<p.hand.length;i++)for(let j=0;j<i;j++)for(let k=0;k<j;k++){
   const indices=[k,j,i];
   for(let mask=0;mask<(less?8:1);mask++){
     const reduce=indices.filter((_,n)=>mask>>n&1);
     const base=pindianScore(p,{indices,boost:[],reduce}).total;
     const room=Math.max(0,pindianLimit-base),bonus=Math.min(max,Math.floor(room));
     const n=more?Math.min(3,(room-bonus)*2):0;
     const score=base>pindianLimit?-base:base+bonus+n/2;
     if(score>rank){best={indices,boost:indices.slice(0,n),reduce,bonus};rank=score}
     if(rank===pindianLimit)return best;
   }
 }
 return best;
}
function startPindian(target,done,id){
 if(G.pindian||!pindianTargets().includes(target))return;
 const seats=[G.cur,target];
 G.pindian={seats,done,id,picks:seats.map(i=>i?pindianAdvice(G.ps[i]):{indices:[],boost:[]})};
 G.selected=-1;G.phase='pindian';
 if(!seats.includes(0))revealPindian();
}
function myPindian(){
 if(G.phase!=='pindian')return;
 const d=G.pindian;
 return d.picks[d.seats.indexOf(0)];
}
function selectPindian(i,boost=false,reduce=false){
 const pick=myPindian();
 if(!pick||!validOffer(mine(),[i],1))return;
 if(boost||reduce){
   if(!skilled(mine(),reduce?29:28)||!pick.indices.includes(i))return;
   const list=reduce?(pick.reduce??=[]):pick.boost;
   if(list.includes(i))remove(list,i);else list.push(i);
 }else if(pick.indices.includes(i)){
   remove(pick.indices,i);
   for(const list of [pick.boost,pick.reduce])if(list?.includes(i))remove(list,i);
 }else if(pick.indices.length<3)pick.indices.push(i);
}
function setPindianBonus(n){
 const pick=myPindian();
 if(pick&&Number.isInteger(n)&&n>=0&&n<=pindianBonus(mine()))pick.bonus=n;
}
function revealPindian(){
 if(G.phase!=='pindian')return;
 const d=G.pindian;
 for(const [k,i] of d.seats.entries()){
   const p=G.ps[i],{indices,boost,reduce=[],bonus=0}=d.picks[k];
   if(!validOffer(p,indices,3)||!Number.isInteger(bonus)||bonus<0||bonus>pindianBonus(p))return;
   for(const [list,id] of [[boost,28],[reduce,29]])if(list.length&&
     (!skilled(p,id)||!validIndices(list,p.hand.length)||!list.every(j=>indices.includes(j))))return;
 }
 const scores=d.seats.map((i,k)=>pindianScore(G.ps[i],d.picks[k],d.group));
 d.results=d.group?scores:comparePindian(...scores);
 G.phase='pindianReveal';
 for(let k=d.group?0:1;k<d.seats.length;k++){
   const defender=G.ps[d.seats[k]],pick=d.picks[k];
   if(pick.boost.length)skillCue?.(defender,28);
   if(pick.reduce?.length)skillCue?.(defender,29);
   if(pick.bonus)skillCue?.(defender,30);
 }
 if(d.group){
   // 稳定排序保留从庄家开始的座次。
   d.order=seq(scores.length).sort((a,b)=>scores[b].total-scores[a].total);
   note('舌战群儒 · '+d.order.map(k=>label(d.seats[k])+' '+faces(scores[k].tiles)+' '+scores[k].total+' 点').join(' → '));
   return;
 }
 note('拼点 · '+d.results.map(({tiles,values,bonus,total,bust,won},k)=>
   label(d.seats[k])+' '+tiles.map((t,j)=>name(t)+(values[j]>pindianValue(t)?'＋0.5':values[j]<pindianValue(t)?'→'+values[j]:'')).join('、')+
   (bonus?'，饶舌＋'+bonus:'')+
   ' 共 '+total+' 点'+(bust?'（爆点）':'')+' · '+(won?'赢':'没赢')).join(' ｜ '));
}
function finishPindian(){
 if(G.phase!=='pindianReveal')return;
 if(G.pindian.group)return openDebatePool();
 const {done,seats,results}=G.pindian;
 delete G.pindian;
 done(seats,results);
}

// 计分能力在应战时也生效，亮牌后的效果只结算发起的技能。
const chuhaiTypes=['万','筒','条','风牌','三元牌'];
const chuhaiType=t=>t<27?Math.floor(t/9):t<31?3:4;
const pindianSkills=[28,29,30],duelKeys={28:'chuhai',29:'qiaoshui',30:'raoshe'};
function canDuel(p,id){
 return p===actor()&&G.normalDraw&&!afterClaim()&&skillSource()!==''&&
   ['turn',duelKeys[id]+'Pick'].includes(G.phase)&&readySkill(p,id)&&pindianTargets().length>0;
}
function startDuel(id,target){
 if(!pindianSkills.includes(id)||!canDuel(actor(),id)||!pindianTargets().includes(target))return;
 if(!G.cur)G.notice=null;
 useSkill(actor(),'，与'+label(target)+'拼点',id);
 startPindian(target,{28:resolveChuhai,29:resolveQiaoshui,30:resolveRaoshe}[id],id);
}
const canChuhai=p=>canDuel(p,28),startChuhai=target=>startDuel(28,target);
function resolveChuhai([seat,target],[result]){
 G.phase='turn';
 if(!result.won){
   const tiles=result.tiles,types=[...new Set(tiles.map(chuhaiType))].sort();
   G.chuhai={target,types,tiles};G.phase='chuhaiPenalty';
   if(target)resolveChuhaiPenalty(randomOf(types));
   return;
 }
 const hand=G.ps[target].hand;
 const types=seq(5).filter(k=>hand.some(t=>chuhaiType(t)===k));
 G.chuhai={target,types};G.phase='chuhaiType';
 if(seat)searchChuhai(botChuhaiType(actor(),hand,types));
}
function resolveChuhaiPenalty(k){
 if(G.phase!=='chuhaiPenalty'||!G.chuhai.types.includes(k))return;
 const p=actor(),{target}=G.chuhai;
 const indices=[randomOf(seq(p.hand.length).filter(i=>chuhaiType(p.hand[i])===k))];
 const lost=[p.hand[indices[0]]],title='除害';
 delete G.chuhai;
 G.phase='turn';G.drawn=false;G.received=null;
 const msg=label(target)+'指定'+chuhaiTypes[k]+'，'+label(G.cur)+'随机弃置'+(active(11)?'一张手牌':faces(lost));
 note(title+' · '+msg);
 const got=discardAndDraw(p,indices,title);
 if(!got)return;
 tableCue?.('skill',{title,lost,indices,got});
 if(!G.cur)G.changed=got;
 if(!G.cur||!target)G.notice={title,description:msg+'，补摸'+(G.cur?'一张牌':faces(got))};
}
function botChuhaiType(p,seen,choices){
 // 按尚未出现的牌估计收益，不读取牌墙顺序或其他人的暗手。
 const left=stock(p),shown=exposed(G.ps[G.chuhai.target]);
 for(const t of seen)left[t]--;
 for(const t of shown)left[t]++;
 const scores=choices.map(k=>{
   let sum=0,n=0;
   for(const t of types)if(chuhaiType(t)===k&&left[t]>0){
     n+=left[t];sum+=left[t]*affinity(p,p.hand,t);
   }
   return n?sum/n*Math.min(2,n):-Infinity;
 });
 return choices[scores.indexOf(Math.max(...scores))];
}
function searchChuhai(k){
 if(G.phase!=='chuhaiType'||!G.chuhai.types.includes(k))return;
 const p=actor(),got=[];
 // 检索不触发补牌、弃牌区回洗或流局。跳过的牌保持原序。
 for(let j=0;j<G.deck.length&&got.length<2;){
   if(chuhaiType(G.deck[j])===k)got.push(G.deck.splice(j,1)[0]);
   else j++;
 }
 const title='除害',kind=chuhaiTypes[k];
 note(label(G.cur)+' 查看了'+label(G.chuhai.target)+'的手牌，检索'+kind+'，获得 '+got.length+' 张');
 if(!got.length){
   delete G.chuhai;G.phase='turn';
   if(!G.cur)G.notice={title,description:'牌堆中没有'+kind+'，无需弃牌。'};
   return;
 }
 const start=p.hand.length;
 p.hand.push(...got);
 G.chuhai.got=got;G.phase='chuhaiDiscard';G.drawn=false;G.swaps=[];
 tableCue?.('skill',{title,got,start});
 if(!G.cur){
   G.changed=[];G.received=new Set(got.map((_,i)=>start+i));
 }else finishChuhai(dujinAdvice(p,got.length));
}
function finishChuhai(indices){
 if(G.phase!=='chuhaiDiscard'||!validOffer(actor(),indices,G.chuhai.got.length))return;
 finishSkillDiscard('除害',G.chuhai.got.length,indices);
 delete G.chuhai;
}
// 巧说只交换本次亮出的实体牌。选中项是各自三张拼点牌中的位置。
function resolveQiaoshui(seats,results){
 G.phase='turn';
 if(results[1].won)return;
 G.qiaoshui={seats,results,rows:[[0,1,2],[3,4,5]]};G.phase='qiaoshuiSwap';
 if(G.cur)finishQiaoshui(qiaoshuiAdvice());
}
// 0–2 和 3–5 分别标识双方原牌，即使牌面相同也能追踪归属。
function qiaoshuiSent(){
 return G.qiaoshui.rows.map((_,k)=>G.qiaoshui.rows[1-k].filter(id=>Math.floor(id/3)===k).map(id=>id%3));
}
function swapQiaoshui(side,j,other){
 const q=G.qiaoshui;
 if(!q||![0,1].includes(side)||![j,other].every(n=>Number.isInteger(n)&&n>=0&&n<3))return;
 const a=q.rows[side],b=q.rows[1-side];
 [a[j],b[other]]=[b[other],a[j]];
 delete q.pending;
}
function pickQiaoshui(side,j){
 const q=G.qiaoshui;
 if(!q)return;
 const p=q.pending;
 if(p&&p.side!==side)swapQiaoshui(side,j,p.j);
 else q.pending=p?.j===j?null:{side,j};
}
function suggestQiaoshui(){
 const q=G.qiaoshui;
 if(!q)return;
 const [a,b]=qiaoshuiAdvice();
 q.rows=[[0,1,2],[3,4,5]];
 delete q.pending;
 a.forEach((j,n)=>swapQiaoshui(0,j,b[n]));
}
function qiaoshuiAdvice(){
 const p=actor(),[a,b]=G.qiaoshui.results;
 const sets=seq(8).map(mask=>seq(3).filter(j=>mask>>j&1));
 let best=-Infinity,sel;
 for(const give of sets)for(const take of sets){
   if(give.length!==take.length)continue;
   const hand=p.hand.slice();
   give.forEach((j,n)=>hand[a.indices[j]]=b.tiles[take[n]]);
   const score=winning(p,hand)?Infinity:-200*shanten(p,hand)+
     hand.reduce((s,t,j)=>s+affinity(p,without(hand,j),t),0);
   if(score>best){best=score;sel=[give.slice(),take.slice()]}
 }
 return sel;
}
function finishQiaoshui(sel=G.qiaoshui&&qiaoshuiSent()){
 if(G.phase!=='qiaoshuiSwap'||sel.length!==2||sel[0].length!==sel[1].length||!sel.every(a=>validIndices(a,3)))return;
 const {seats,results}=G.qiaoshui;
 delete G.qiaoshui;G.phase='turn';
 if(!sel[0].length)return note('巧说 · '+label(G.cur)+'没有换牌');
 const sent=sel.map((list,k)=>list.map(j=>results[k].tiles[j]));
 for(const [k,i] of seats.entries()){
   const p=G.ps[i],indices=sel[k].map(j=>results[k].indices[j]);
   for(const j of indices.slice().sort((a,b)=>b-a)){
     transfer('巧说',i,seats[1-k],p.hand[j],j);
     forget(p,p.hand[j],j);p.hand.splice(j,1);
   }
   p.hand=sorted(p,p.hand.concat(sent[1-k]));
   if(!i)markChange(i,'巧说',sent[k],sent[1-k]);
 }
 note('巧说 · '+label(G.cur)+'用'+faces(sent[0])+'换取'+label(seats[1])+'的'+faces(sent[1]));
 G.drawn=false;G.received=null;
}

// 饶舌先结算发起者，再结算对手。每一轮摸二弃二均独立完成后才进入下一项。
function resolveRaoshe(seats,results){
 G.raoshe={queue:seats.filter((_,k)=>!results[k].won),gain:!results[0].won};
 nextRaoshe();
}
function nextRaoshe(){
 const r=G.raoshe;
 if(!r.queue.length){
   delete G.raoshe;G.phase='turn';
   if(r.gain)chargeRaoshe();
   return;
 }
 G.phase='raosheChoice';
 const i=r.queue[0];
 // 王朗自己优先摸二选弃，应战者听牌时尽量保住原手。
 if(i)chooseRaoshe(i===G.cur||shanten(G.ps[i])<=0?2:1);
}
function chooseRaoshe(n){
 if(G.phase!=='raosheChoice'||![1,2].includes(n))return;
 const r=G.raoshe,i=r.queue.shift(),p=actor();
 if(n===1){
   const q=G.ps[i],j=randomOf(seq(q.hand.length)),lost=q.hand[j];
   note('饶舌 · '+label(i)+'随机弃置'+(active(11)?'一张手牌':name(lost))+'，补摸一张');
   const got=discardAndDraw(q,[j],'饶舌');
   if(!got){delete G.raoshe;return}
   tableCue?.('skill',{i,title:'饶舌',lost:[lost],indices:[j],got});
   if(i===G.cur)G.drawn=false;
   if(!i){G.received=null;G.changed=got;G.notice={title:'饶舌',description:'弃置'+name(lost)+'，补摸'+faces(got)}}
   return nextRaoshe();
 }
 const description=label(i)+'选择让'+(i===G.cur?'自己':label(G.cur))+'摸二弃二';
 note('饶舌 · '+description);
 if(i!==G.cur&&(!i||!G.cur))G.notice={title:'饶舌',description};
 if(!requireWall(2,'饶舌')){delete G.raoshe;return}
 const start=p.hand.length;
 r.got=G.deck.splice(0,2);p.hand.push(...r.got);
 G.phase='raosheDiscard';G.drawn=false;G.swaps=[];
 tableCue?.('skill',{title:'饶舌',got:r.got,start});
 if(G.cur)finishRaoshe(dujinAdvice(p,2));
 else{G.changed=[];G.received=new Set([start,start+1])}
}
function finishRaoshe(indices){
 if(G.phase!=='raosheDiscard'||!validOffer(actor(),indices,2))return;
 finishSkillDiscard('饶舌',2,indices);
 delete G.raoshe.got;
 nextRaoshe();
}
function chargeRaoshe(){
 const p=actor(),i=G.cur,limit=charges[30].limit;
 gainCharge(p,30);
 note(label(i)+'「饶舌」蓄力 +1（'+p.raoshe+'/'+limit+'）');
 if(p.raoshe<limit)return;
 const title='饶舌 · 蓄力已满';
 if(blood()){
   p.hp=Math.max(0,p.hp-1);
   p.raoshe=0;
   const description=label(i)+'扣 1 血，'+(p.hp?'剩 '+p.hp+' 血':'已淘汰')+'，蓄力清零';
   note(title+' · '+description);G.notice={title,description};
   if(p.hp)return;
   if(living().length===1){
     finish([],title+'，'+label(i)+'被淘汰');
     G.battle.hurt=[i];G.battle.out=[i];
     return;
   }
   // 中途淘汰，从每轮移除该席位，不让事件轮次跳过或倒退。
   G.turnNo-=G.world;
   return begin(nextSeat(i));
 }
 // 先把实牌送入弃牌区，杠也按每组 3 张重摸，保留本回合的正常摸牌。
 const n=p.hand.length+3*p.melds.length;
 G.pile.push(...p.hand,...p.melds.flatMap(m=>m.tiles));
 p.hand=[];p.melds=[];p.shown=[];p.raoshe=0;
 if(G.recent===i)G.recent=-1;
 G.drawn=false;G.received=null;
 if(!requireWall(n,'饶舌'))return;
 p.hand=sorted(p,G.deck.splice(0,n));
 const description=label(i)+'弃置全部手牌和副露，重摸 '+n+' 张，蓄力清零';
 note(title+' · '+description);G.notice={title,description};
 if(!i)G.changed=p.hand.slice();
}

function startDebate(){
 const seats=[G.dealer,...rivals(G.dealer)].filter(i=>alive(i)&&G.ps[i].hand.length>=3);
 if(seats.length<2){
   note('舌战群儒 · 可拼点者不足两人，本轮跳过');
   return false;
 }
 G.pindian={group:true,seats,picks:seats.map(i=>i?pindianAdvice(G.ps[i],true):{indices:[],boost:[]})};
 G.phase='pindian';G.selected=-1;G.changed=[];G.notice=null;
 if(!seats.includes(0))revealPindian();
 return true;
}
function openDebatePool(){
 const d=G.pindian;
 d.pool=copySort(d.results.flatMap(r=>r.tiles));
 for(const [k,i] of d.seats.entries()){
   const p=G.ps[i];
   for(const j of d.results[k].indices.slice().sort((a,b)=>b-a)){
     forget(p,p.hand[j],j);p.hand.splice(j,1);
   }
 }
 G.phase='debatePick';d.sel=[];d.cursor=0;
 advanceDebate();
}
function debateAdvice(p,pool){
 let best=-Infinity,pick;
 for(let a=0;a<pool.length;a++)for(let b=0;b<a;b++)for(let c=0;c<b;c++){
   const hand=p.hand.concat(pool[a],pool[b],pool[c]);
   const score=-200*shanten(p,hand)+hand.reduce((s,t,j)=>s+affinity(p,without(hand,j),t),0);
   if(score>best){best=score;pick=[c,b,a]}
 }
 return pick;
}
function takeDebateTiles(indices){
 const d=G.pindian,i=d.seats[d.order[d.cursor++]],p=G.ps[i];
 const got=indices.map(j=>d.pool[j]);
 for(const j of indices.slice().sort((a,b)=>b-a))d.pool.splice(j,1);
 p.hand=sorted(p,p.hand.concat(got));
 note('舌战群儒 · '+label(i)+'收回'+faces(got));
 if(!i)G.changed=got;
}
function advanceDebate(){
 const d=G.pindian;
 while(d.cursor<d.order.length){
   const i=d.seats[d.order[d.cursor]];
   if(!i){
     if(d.pool.length===3)d.sel=[0,1,2];
     return;
   }
   takeDebateTiles(d.pool.length===3?[0,1,2]:debateAdvice(G.ps[i],d.pool));
 }
 delete G.pindian;
 resumeTurn();
}
function selectDebateTile(j){
 if(G.phase!=='debatePick'||!validIndices([j],G.pindian.pool.length))return;
 const {sel}=G.pindian;
 if(sel.includes(j))remove(sel,j);else if(sel.length<3)sel.push(j);
}
function confirmDebate(){
 if(G.phase!=='debatePick')return;
 const {sel,pool}=G.pindian;
 if(sel.length!==3||!validIndices(sel,pool.length))return;
 takeDebateTiles(sel);advanceDebate();
}
