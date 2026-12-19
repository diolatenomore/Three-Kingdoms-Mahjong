const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const html=fs.readFileSync(path.join(__dirname,'../三国雀弈.html'),'utf8');
const rules=html.slice(html.indexOf('const HERO='),html.indexOf('const ink='));
new Function('assert',rules+'\n('+check.toString()+')()')(assert);
function check(){
 const cards=()=>copySort(G.deck.concat(G.pile,G.ps.flatMap(q=>q.hand.concat(q.jujia||[],q.river,q.melds.flatMap(m=>m.tiles),q.vault??[]))));
 const full=seq(136).map(i=>i>>2);
 const turn=(id,i=0,rule=-1)=>{
   const ids=[0,3,6,7];ids[i]=id;
   init(ids[0],ids,3,{id:rule},i);
   fromWall();return actor();
 };
 assert.deepEqual(HERO.slice(21,24).map(h=>[h[0],h[2]]),[['糜竺','巨贾'],['于吉','蛊惑'],['钟会','权计']]);
 let p=turn(21);
 assert.equal(p.hand.length,14);assert.equal(p.jujia.length,3);assert.deepEqual(cards(),full);
 for(let i=0;i<5;i++){
   assert(canJujia(p));const old=p.hand.slice(),reserve=p.jujia.slice();
   startExchange(21,p.jujia);
   swapKeji(0,1);swapKeji(1,0);finishKeji();
   assert.deepEqual(p.jujia,[old[1],old[0],reserve[2]]);assert.deepEqual(cards(),full);
 }
 play(1);assert(!canJujia(p));begin(1);assert(!canJujia(p));startExchange(21,p.jujia);assert(!G.keji);
 skillSwap();assert.equal(G.ps[2].jujia.length,3);skillSwap();assert.deepEqual(cards(),full);
 nextOpening=()=>({id:2});finish([],'流局');redeal();assert.equal(p.jujia.length,3);
 assert.deepEqual(count(cards()),G.supply);
 init(21,[21,0,1,3],1,{id:4});assert(!mine().jujia);assert.deepEqual(cards(),full);
 // 仅主动发动化身所得技能才暂停下一回合的改选。
 const savedOpening=nextOpening;
 function form(id){
   init(14,[14,3,6,7],3,{id:26},0);
   mine().forms=[id,1,22];pickForm(id);fromWall();
   assert(!canMorph(mine()));return mine();
 }
 p=form(9);play(0);resolveClaim();begin(0);assert(canMorph(p)); // 鬼才自动触发
 p=form(12);play(0);assert.equal(p.charge,1);begin(0);assert(canMorph(p));
 fromWall();startKeji(1);finishKeji();play(0);begin(0);assert(!canMorph(p));
 fromWall();play(0);begin(0);assert(canMorph(p));
 p=form(2);equipExtra(p,0);swap([0]);assert(p.extraNext>p.round);play(0);begin(0);assert(canMorph(p));
 G.effects[10]=Infinity;skillSwap();assert(!canMorph(p));useSkill(p);
 skillSwap();delete G.effects[10];begin(0);assert(canMorph(p));
 p=form(18);setTian(p,0);play(0);begin(0);assert(canMorph(p));
 fromWall();p.tian.wait=0;assert(setTian(p,1));play(0);begin(0);assert(!canMorph(p));
 p=form(0);swap([0]);play(0);begin(0);assert(!canMorph(p));
 fromWall();swap([0]);play(0);begin(0);assert(!canMorph(p));
 nextOpening=()=>({id:4});finish([],'流局');redeal();assert(!canMorph(p));
 nextOpening=()=>({id:26});finish([],'流局');redeal();assert.equal(p.id,0);
 begin(0);assert(!canMorph(p));begin(0);assert(canMorph(p));
 nextOpening=savedOpening;
 // 电脑和玩家使用同一改选条件。摸牌前主动观星也会限制下一回合。
 init(0,[0,14,6,7],0,{id:-1},1);p=actor();p.forms=[5,22,2];
 transform(p,5);assert(!canMorph(p));assert(startStars());stars(seq(starCount(p)));
 play(0);begin(1);assert(!canMorph(p));
 fromWall();play(0);begin(1);assert(canMorph(p));
 init(14,[14,3,6,7]);p=mine();pickForm(21);assert.equal(p.jujia.length,3);
 const stored=p.jujia.slice();transform(p,23);assert.deepEqual(G.pile,stored);assert(!p.jujia);assert.deepEqual(cards(),full);
 for(const id of [12,16,20,23]){
   init(14,[14,3,6,7]);p=mine();pickForm(id);gainCharge(p,id);
   const n=G.deck.length;transform(p,21);assert.equal(G.deck.length,n);
   assert(!p.jujia);assert.equal(p[charges[id].key],0);
 }
 init(14,[14,3,6,7]);p=mine();pickForm(23);equipExtra(p,12);
 gainCharge(p,12);gainCharge(p,23,3);transform(p,20);
 assert.equal(p.charge,1);assert.equal(p.quanji,0);assert.equal(p.fencheng,0);
 p=turn(0);equipExtra(p,21);assert(canJujia(p));assert.deepEqual(cards(),full);
 // 置换牌面时同步改牌墙或其他手牌，确保以下各步骤都能核对 136 张牌。
 function deal(seat,tiles){
   const q=turn(22,seat),pool=seq(136).map(i=>i>>2);
   for(const t of tiles)remove(pool,t);
   q.hand=tiles.concat(pool.splice(0,14-tiles.length));
   for(const other of G.ps)if(other!==q)other.hand=pool.splice(0,13);
   G.deck=pool;
   return q;
 }
 const declare=(tiles,declared)=>{
   const k=openChoices(actor()).findIndex(m=>m.tiles.join()===tiles.join()&&m.declared?.join()===declared.join());
   assert(k>=0,tiles+' -> '+declared);const before=JSON.stringify([G.ps.map(q=>[q.hand,q.river,q.melds]),G.deck]);
   assert(openGroup(k));assert.deepEqual(cards(),full);
   if(!G.cur){
     assert.equal(G.phase,'guReveal');
     assert.equal(JSON.stringify([G.ps.map(q=>[q.hand,q.river,q.melds]),G.deck]),before);
     resolveGuhuo();
   }
 };
 const fake=[4,5,31],low=[3,4,5],high=[4,5,6],triplet=[29,29,29];
 botDoubts=()=>false;
 p=deal(0,[...fake,...triplet,29,8]);
 const choices=openChoices(p).filter(m=>m.tiles.join()===fake.join());
 assert.deepEqual(choices.map(m=>m.declared),[low,high]);
 assert(!openChoices(p).some(m=>m.tiles.join()==='4,8,31'));
 const n=G.deck.length;
 declare(fake,high);
 assert.equal(G.phase,'guResult');assert(!G.gu.caught);
 assert.deepEqual(p.melds[0].tiles,fake);assert.deepEqual(p.melds[0].declared,high);
 assert.equal(p.hand.length,11);assert.equal(G.deck.length,n);assert.equal(G.last,null);
 endGuhuo();
 botDoubts=()=>true;declare(triplet,triplet);
 for(let j=0;j<3;j++){
   assert.equal(G.phase,'guPick');
   const {i,indices,tiles}=G.gu.offer,q=G.ps[i],old=q.hand.slice(),draw=G.deck[0];
   assert.equal(i,j+1);assert.equal(indices.length,2);assert.notEqual(indices[0],indices[1]);
   discardGuhuo(2);assert.deepEqual(q.hand,old);
   discardGuhuo(1);
   assert.deepEqual(q.river,[]);assert.equal(G.pile[j],tiles[1]);
   assert.deepEqual(q.hand,copySort(without(old,indices[1]).concat(draw)));
   assert.deepEqual(cards(),full);
 }
 assert.equal(G.phase,'guResult');assert.equal(G.gu.shown.length,3);assert.equal(G.deck.length,n-3);
 endGuhuo();assert.equal(p.opened,2);assert(!canGuhuo(p));assert(!openGroup(0));
 assert(kongs(p).some(m=>m.type==='加杠'));
 play(0);begin(0);fromWall();assert(canGuhuo(p));
 p=deal(0,[...fake,29,29,33]);
 const initial=p.hand.slice(),wall=G.deck.slice();
 declare(fake,low);assert(G.gu.caught);assert.equal(G.gu.votes.length,3);
 assert.deepEqual(p.river,[]);assert.deepEqual(G.pile.slice(0,3),fake);assert.equal(G.pile.length,6);assert.equal(p.melds.length,0);
 assert.deepEqual(p.hand,copySort(initial.slice(3).concat(wall.slice(0,3))));
 assert.equal(G.deck.length,wall.length-6);assert.deepEqual(cards(),full);assert.equal(G.last,null);
 endGuhuo();assert.equal(p.opened,1);
 assert(!canGuhuo(p));assert.deepEqual(openChoices(p),[]);
 play(p.hand.findIndex(t=>t!==29&&t!==33));begin(0);fromWall();assert(canGuhuo(p));
 botDoubts=()=>false;declare([29,29,33],triplet);endGuhuo();
 assert(!kongs(p).some(m=>m.type==='加杠'));
 // 玩家质疑真牌后自动随机展示，电脑只能弃展示的牌。
 p=deal(1,low);G.ps[2].hp=0;declare(low,low);
 assert.equal(G.phase,'guVote');assert(!G.gu.seats.includes(2));assert(!p.melds.length);
 const top=G.deck[0],hand=mine().hand.slice();
 voteGuhuo(true);assert.equal(G.phase,'guReveal');assert.deepEqual(mine().hand,hand);
 const random=Math.random;Math.random=()=>0;
 try{resolveGuhuo()}finally{Math.random=random}
 assert.equal(G.phase,'guResult');
 const shown=G.gu.shown[0].tiles;
 assert.deepEqual(shown,hand.slice(1,3));
 assert(shown.includes(G.pile[0]));assert(mine().hand.includes(top));
 assert.equal(mine().hand.length,13);assert.deepEqual(cards(),full);endGuhuo();
 p=deal(3,fake);const original=mine().hand.slice(),drawn=G.deck[3];
 declare(fake,low);voteGuhuo(true);resolveGuhuo();
 assert.equal(G.phase,'guBottom');assert.equal(mine().hand.at(-1),drawn);
 replyGuhuo(13);assert.equal(G.pile.at(-1),drawn);assert.deepEqual(mine().hand,original);
 assert.deepEqual(cards(),full);
 p=deal(1,low);G.deck.push(...mine().hand.splice(1));
 declare(low,low);voteGuhuo(true);resolveGuhuo();assert.equal(G.gu.shown[0].tiles.length,1);
 assert.equal(mine().hand.length,1);assert.equal(G.pile.length,1);assert.deepEqual(cards(),full);
 p=deal(0,[...fake,...low]);G.rule=0;G.value=0;
 assert(!openChoices(p).some(m=>m.tiles.concat(m.declared).some(banned)));
 G.rule=-1;G.deck.length=0;assert(canGuhuo(p));assert(openChoices(p).every(m=>m.declared));
 assert(openGroup(0));resolveGuhuo();assert.equal(p.opened,1);assert.equal(G.phase,'guResult');
 endGuhuo();assert.equal(G.phase,'turn');
 p=deal(0,[...fake,9,10,11,12,13,14,18,19,20,28,28]);declare(fake,low);endGuhuo();
 assert(winning(p));assert.equal(p.hand.length,11);
 p=deal(1,[...fake,9,10,11,12,13,14,18,19,20,28,28]);assert(botGuhuo(p));assert.equal(G.phase,'guVote');
 // 蛊惑只用于主动亮牌，不能用来吃碰。成功后焚城弃实体牌。
 p=deal(1,fake);assert(!publicGroups(p,8).some(m=>m.tiles.join()==='4,5,8'));
 declare(fake,high);voteGuhuo(false);resolveGuhuo();endGuhuo();
 G.ps[0].id=20;mine().fencheng=5;play(0);begin(0);fromWall();fencheng();
 assert.deepEqual(G.pile.slice(-3),fake);assert.equal(p.melds.length,0);assert.deepEqual(cards(),full);
 // 只有成功亮牌才触发额外收益，失败仍消耗次数。
 p=deal(0,[...fake,...low]);G.rule=27;botDoubts=()=>true;
 declare(fake,high);endGuhuo();assert.equal(G.rewards,0);
 assert(!canGuhuo(p));assert(!openGroup(0));
 p=deal(0,low);G.rule=27;botDoubts=()=>false;declare(low,low);endGuhuo();assert.equal(G.rewards,1);
 p=deal(0,[...fake,...low]);equipExtra(p,8);
 declare(fake,high);endGuhuo();assert.equal(G.phase,'fury');
 declare(low,low);endGuhuo();assert.equal(G.fury.pending,1);assert(!openGroup(0));
 assert.deepEqual(cards(),full);
 // 对手合计三次，自己的吃碰杠单独结算，两个计数都随血战续局。
 init(23,[23,20,6,7],3,{id:-1},0);
 p=mine();const li=G.ps[1];
 assert.equal(p.quanji,2);
 for(const i of [2,1,3]){
   G.cur=i;chargeOnMeld(actor());
 }
 assert.equal(li.fencheng,5);
 begin(0);assert.equal(p.quanji,2);
 finish([],'流局');redeal();
 assert.equal(p.quanji,2);
 begin(0);assert.equal(p.quanji,3);
 chargeOnMeld(p);assert.equal(li.fencheng,6);
 for(let i=0;i<3;i++)begin(0);
 assert.equal(p.quanji,4);
 p=form(23);assert.equal(p.quanji,2);
 for(const type of ['吃','碰','杠']){
   p=turn(23);Object.assign(G.ps[2],{id:20,rivalMelds:2,fencheng:4});
   p.hand=[2];G.ps[1].hand=type==='吃'?[0,1]:[2,2,2];
   play(0);G.ai=[{...options(1).find(o=>o.type===type),i:1}];resolveClaim();
   assert.equal(G.ps[2].fencheng,5);assert.equal(G.ps[2].rivalMelds,0);
   assert.equal(p.quanji,3);assert.equal(G.ps[1].melds[0].type,type);
 }
 for(const n of [1,2,3]){
   p=turn(23);p.quanji=0;p.hand=[29];play(0);G.ai=[];
   for(const i of seq(n).map(j=>j+1)){
     G.ps[i].hand=[0,1,2,3,4,5,9,10,11,18,19,20,29];
     G.ai.push({i,type:'胡'});
   }
   resolveClaim();assert.equal(G.results.length,n);assert.equal(p.quanji,Math.min(5,3*n));
   assert.equal(p.hp,3);redeal();assert.equal(p.quanji,Math.min(5,3*n));
 }
 p=turn(23);p.quanji=4;gainCharge(p,23,3);assert.equal(p.quanji,5);
 startQuanji(0);assert.equal(p.quanji,5);
 const q=G.ps[1],old=q.hand.slice(),give=p.hand.slice(0,2);
 startQuanji(1);assert.equal(p.quanji,4);assert.equal(new Set(G.keji.slots).size,2);
 const slots=G.keji.slots.slice();swapKeji(0,0);swapKeji(1,1);finishKeji();
 assert.deepEqual(q.hand,copySort(old.filter((_,i)=>!slots.includes(i)).concat(give)));
 assert.deepEqual(cards(),full);assert(!canQuanji(p));
 play(0);begin(0);fromWall();assert(canQuanji(p));q.hand=[12];startQuanji(1);
 assert.equal(G.keji.n,1);finishKeji();assert.equal(p.quanji,3);assert(!canQuanji(p));
 p=turn(23);G.last={from:0,t:1,rob:true};finish([1],'抢杠胡');assert.equal(p.quanji,2);
 p=turn(16);p.rende=10;G.ps[2].id=23;
 G.last={from:0,t:1};settleDiscard([1,3]);redirect(2);
 assert.equal(G.ps[2].quanji,5);assert.equal(G.ps[2].hp,3);
 assert.equal(p.hp,4);
 p=turn(23,1);p.quanji=1;botExchange(p);assert.equal(p.quanji,0);assert.deepEqual(cards(),full);
 console.log('巨贾开局与化身、蛊惑投票和展示、权计交换及多人接炮、血战与牌量检查通过');
}
