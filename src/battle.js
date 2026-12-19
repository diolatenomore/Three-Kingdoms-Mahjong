// 空位不参与对局。血战中已淘汰的玩家仍显示头像和战绩。
const blood=()=>!!G?.war;
const occupied=i=>G.ps[i].hero!=null;
const alive=i=>occupied(i)&&G.ps[i].hp!==0;
const living=()=>seq(4).filter(alive);
const rivals=i=>[1,2,3].map(d=>(i+(active(23)?4-d:d))%4).filter(alive);
const nextSeat=i=>rivals(i)[0];
const opposite=i=>living().length===2?nextSeat(i):(i+2)%4;
function initialBlood(){
 G.stage=1;
 for(let p of G.ps)if(p.hero!=null){p.hp=4;p.victories=0}
 G.supply=Array(34).fill(4);
}
function nextOpening(){
 return opening(G.rule);
}
function resolveBlood(){
 const winners=G.results.map(r=>r.i);
 const hurt=!winners.length?[]:G.last?[G.last.payer??G.last.from]:living().filter(i=>!winners.includes(i));
 for(let i of hurt)G.ps[i].hp=Math.max(0,G.ps[i].hp-1);
 for(let i of winners)G.ps[i].victories++;
 const out=hurt.filter(i=>!alive(i));
 const final=living().length===1;
 const b=G.battle={winners,hurt,out,final,keep:[],pool:[],recast:[],groups:[]};
 if(winners.length)note('血战 · '+winners.map(label).join('、')+'胡牌，'+hurt.map(i=>label(i)+' −1（剩 '+G.ps[i].hp+' 血）').join('，'));
 if(out.length)note(out.map(label).join('、')+' 已淘汰');
 if(final){note(label(living()[0])+' 赢得血战');return}
 for(const i of living()){
   const p=G.ps[i];
   if(p.hero!==14)continue;
   p.formRecasts=(p.formRecasts||0)+1;
   note('左慈获得一次化身重铸，累计 '+p.formRecasts+' 次');
 }
 // 咆哮被截胡时，张飞尚欠一次正常弃牌。
 if(winners.length&&G.last?.fury&&alive(G.last.from)){
   b.fury=G.last.from;
   if(!b.fury){b.trim=true;b.pool=mine().hand.slice()}
 }
 for(const r of G.results){
   const p=G.ps[r.i];
   // 一炮多响时，各家只留自己的牌，共用的胡牌不复制。
   r.reserve=(winners.length===1?r.hand:p.hand).slice();
   if(r.reserve.length<3){r.fromMelds=true;r.reserve.push(...p.melds.flatMap(m=>m.tiles))}
   if(!r.i)b.pool=r.reserve;
 }
}
function canRefit(i){
 const b=G.battle;
 return b&&!b.final&&b.winners.length&&alive(i)&&!b.winners.includes(i);
}
// 先扣除被抢的加杠牌或咆哮欠弃的牌，选牌编号以剩余手牌为准。
function carryHand(i){
 const b=G.battle,p=G.ps[i],h=p.hand.slice();
 if(G.last?.rob&&G.last.from===i)remove(h,G.last.t);
 if(b.fury===i)h.splice(i?bestDiscard(p).i:b.keep[0],1);
 return h;
}
const returnedTiles=m=>m.tiles.slice(0,3);
function botRefit(p,h){
 let best=shanten(p,h),groups=[],hand=h;
 // 至多四组。一起拆回可能有利，即使单独拆任一组都不能降低向听数。
 for(let mask=1;best>0&&mask<(1<<p.melds.length);mask++){
   const take=seq(p.melds.length).filter(g=>mask&(1<<g));
   const all=h.concat(take.flatMap(g=>returnedTiles(p.melds[g])));
   const s=shanten(p,all,p.melds.length-take.length);
   if(s<best){best=s;groups=take;hand=all}
 }
 const recast=best<=0?[]:seq(h.length).filter(j=>affinity(p,without(hand,j),h[j])<1);
 return {groups,recast};
}
function refit(i){
 const b=G.battle,p=G.ps[i],h=carryHand(i);
 const {groups,recast}=i?botRefit(p,h):b;
 if(b.fury===i)note(label(i)+'的咆哮被截胡，补弃一张牌');
 // 只替换原手牌，之后才并入按实体牌面收回的副露。
 for(const j of recast)h[j]=G.deck.shift();
 if(recast.length)note(label(i)+'重铸了 '+recast.length+' 张手牌');
 p.hand=h;
 for(const g of groups){
   const m=p.melds[g],tiles=returnedTiles(m),kong=m.tiles.length===4;
   p.hand.push(...tiles);
   if(kong)G.pile.push(m.tiles[3]);
   note(label(i)+'收回了'+m.type+(i?'':' · '+faces(tiles))+(kong?'，第四张已弃置':''));
 }
 p.melds=p.melds.filter((_,g)=>!groups.includes(g));
 return {groups:groups.length,recast:recast.length,drawn:i?[]:recast.map(j=>h[j])};
}
function bestKeep(cards){
 let best=-Infinity,choice=[];
 for(let i=0;i<cards.length-2;i++)for(let j=i+1;j<cards.length-1;j++)for(let k=j+1;k<cards.length;k++){
   const [a,b,c]=copySort([cards[i],cards[j],cards[k]]);
   const score=a===c?100:a<27&&suitIndex(a)===suitIndex(c)&&a+1===b&&b+1===c?80:
    [[a,b],[b,c],[a,c]].reduce((v,[x,y])=>v+(x===y?30:y<27&&suitIndex(x)===suitIndex(y)?Math.max(0,12-4*(y-x)):0),0);
   if(score>best){best=score;choice=[i,j,k]}
 }
 return choice;
}
function resetSkills(){
 if(active(10))skillSwap();
 resetNewEvents();
 for(let p of G.ps){
   if(p.sealed){Object.assign(p,p.sealed);delete p.sealed}
   if(p.id===-1)p.id=p.hero;
   Object.assign(p,{shown:[],river:[],opened:0,guFailed:false,round:0,starLoss:0,nextStarLoss:0,next:0,broke:false});
   delete p.cover;delete p.trained;delete p.formUsed;delete p.formLocked;
 }
}
function redeal(replay){
 const b=G.battle;
 if(G.phase!=='end'||b?.final||!blood()&&G.results.length)return;
 if(b?.pool.length&&b.keep.length!==(b.trim?1:3))return;
 if(canRefit(0)&&(!validIndices(b.recast,carryHand(0).length)||!validIndices(b.groups,mine().melds.length)))return;
 const draw=!G.results.length,oldCount=remainingTiles();
 const starter=draw?nextSeat(G.dealer):b.winners[0];
 // 续局先建好牌堆，再给赢家补牌、给未胡者重铸。仅血战继承余牌。
 const carry=blood()?G.deck.concat(G.market||[]):[];
 G.deck=shuffle(carry.concat(seq(136).map(i=>i>>2)));
 for(const [i,p] of G.ps.entries()){
   if(!alive(i)||draw){p.hand=[];p.melds=[]}
   if(!alive(i))continue;
   const r=G.results.find(x=>x.i===i);
   if(r){
     p.melds=[];
     p.hand=(i?bestKeep(r.reserve):b.keep).map(k=>r.reserve[k]);
     if(!i)note('你保留了'+faces(p.hand));
   }
   if(draw||r)p.hand.push(...G.deck.splice(0,13-p.hand.length));
   if(replay&&(draw||r))replay[i]={count:draw?13:10,drawn:i?[]:p.hand.slice(draw?0:3)};
 }
 for(const i of living())if(canRefit(i)){
   const change=refit(i);
   if(replay)replay[i]=change;
 }
 resetSkills();
 const rule=G.mode?nextOpening():{id:-1};
 G={mode:G.mode,war:G.war,ps:G.ps,deck:G.deck,log:G.log,stage:(G.stage??1)+1,rule:rule.id,value:rule.v,...eventState(G.mode),results:[],battle:null,
   phase:'map',cur:starter,dealer:starter,drawn:false,selected:-1,last:null,recent:-1,
   movements:[],effect:null,notice:null,changed:[],received:null,swaps:[],order:[],offers:[],
   bluff:null,fury:null,gu:null,source:'',reason:'',target:null,keepForm:false,streak:0,rewards:0,normalDraw:false};
 G.supply=count(G.deck.concat(G.ps.flatMap(p=>p.hand.concat(p.melds.flatMap(m=>m.tiles)))));
 note('第 '+G.stage+' 局 · '+(blood()?'余牌 '+oldCount+' 张与 136 张新牌一起洗匀':'重新洗牌')+'，发牌后余 '+G.deck.length+' 张');
 note((G.mode?'开局 · '+eventName(G.rule,G.value)+'，':'')+label(starter)+' 先摸');
 for(const i of living()){
   let p=G.ps[i];
   if(active(4)){
     p.sealed={id:p.id,map:p.map};p.id=-1;p.map=null;
   }else{
     if(p.id===21)dealJujia(p);
     if(p.id===14){
       p.forms??=shuffle(seq(HERO.length).filter(id=>!G.ps.some(q=>q.hero===id))).slice(0,3);
       if(i)botMorph(p);
     }
     if(i&&p.id===1&&!p.map)botMap(p);
     if(i&&p.id===18&&p.tian==null)botTian(p);
   }
   p.hand=sorted(p,p.hand);
 }
 if(alive(0)&&mine().id===14)G.phase='form';
 else if(!alive(0)||mine().id!==1||mine().map)begin(starter);
 if(G.mode)showOpening();
}
function showOpening(){
 G.event={id:G.rule,value:G.value,openingPhase:G.phase,sel:[]};
 G.phase='announce';
}
