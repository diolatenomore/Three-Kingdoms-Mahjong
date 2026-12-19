const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const html=fs.readFileSync(path.join(__dirname,'../三国雀弈.html'),'utf8');
const rules=html.slice(html.indexOf('const HERO='),html.indexOf('const ink='));
new Function('assert',rules+'\n('+verify.toString()+')()')(assert);
function verify(){
 const hand=[4,5,31,9,10,11,12,13,14,18,19,20,28,29];
 function turn(id,left,mode=3,seat=0){
   const ids=[2,3,6,7];ids[seat]=id;
   init(ids[0],ids,mode,{id:-1});
   begin(seat);fromWall();actor().hand=hand.slice();G.deck=seq(left);
   return actor();
 }
 function drawn(skill){
   assert.equal(G.phase,'end');assert.deepEqual(G.results,[]);
   assert(G.reason.includes(skill)&&G.reason.includes('流局'),G.reason);
   assert(!G.gu&&!G.fury&&!G.keji);
   for(const q of G.ps)assert(q.hand.concat(q.river).every(t=>types.includes(t)));
   if(blood()){
     assert.deepEqual(G.battle.hurt,[]);assert.deepEqual(G.battle.pool,[]);
     assert(G.ps.every(q=>q.hp===4));assert(!G.battle.trim);
   }
 }
 function declare(fake){
   const p=actor();assert(canGuhuo(p));
   const key=fake?'4,5,31':'9,10,11';
   assert(openGroup(openChoices(p).findIndex(m=>m.tiles.join()===key&&m.declared.join()===(fake?'3,4,5':key))));
   assert.equal(p.opened,1);
   if(!G.cur){assert.equal(G.phase,'guReveal');resolveGuhuo()}
 }
 nextOpening=()=>({id:2});
 for(const mode of [0,1,2,3]){
   botDoubts=()=>false;
   let p=turn(22,0,mode);declare(true);endGuhuo();
   assert.equal(G.phase,'turn');assert.equal(p.melds.length,1);
   botDoubts=()=>true;
   for(const n of [0,1,2,3,4]){
     p=turn(22,n,mode);declare(true);
     assert.deepEqual(p.river,[]);assert(!p.melds.length);
     assert.equal(availableWall(),n);assert.equal(p.hand.length,14);
     if(n){
       assert.equal(G.phase,'guResult');assert.equal(G.deck.length,[0,0,1,0,2][n]);
       continue;
     }
     drawn('蛊惑质疑');
     if(blood()){
       const left=G.deck.length,starter=nextSeat(G.dealer);
       redeal();assert.deepEqual(G.pile,[]);assert.equal(G.stage,2);assert.equal(G.dealer,starter);
       assert.equal(G.deck.length,left+136-52);
       assert(G.ps.every(q=>q.hand.length===13&&!q.melds.length&&!q.river.length));
       startEvent();assert.equal(G.phase,'draw');
     }
   }
   for(const n of [0,1,2,3]){
     p=turn(22,n,mode);declare(false);
     for(let j=0;j<3;j++){
       assert.equal(G.phase,'guPick');discardGuhuo(0);
     }
     assert.equal(G.phase,'guResult');assert.equal(G.deck.length,n===2?2:0);
     assert.equal(availableWall(),n);
   }
   turn(22,0,mode,1);declare(false);voteGuhuo(false);resolveGuhuo();assert.equal(G.phase,'guResult');
   p=turn(0,1,mode);assert.equal(swapLimit(p),4);swap([0,1]);assert.equal(G.deck.length,1);assert.deepEqual(G.pile,[]);
   p=turn(0,0,mode);assert(canSwap(p));swap([0]);assert.equal(G.phase,'turn');assert.deepEqual(p.hand,copySort(hand));
   p=turn(0,2,mode);swap([0,1]);assert.equal(G.phase,'turn');assert.equal(p.hand.length,14);assert.deepEqual(G.pile,[4,5]);
   p=turn(11,0,mode);assert(canChain(p,31));play(2,true);G.ai=[];resolveClaim();drawn('连营');
   p=turn(8,0,mode);assert(openGroup(0));drawn('咆哮');
   p=turn(8,1,mode);assert(openGroup(0));assert(openGroup(0));
   assert.equal(G.phase,'fury');play(0);G.ai=[];resolveClaim();drawn('咆哮');
   p=turn(17,1,mode);play(12);G.ai=[];resolveClaim();assert.equal(G.phase,'wind');
   scatter(1);assert.equal(G.phase,'draw');assert.equal(G.deck.length,1);assert.deepEqual(G.pile,[]);
   p=turn(13,1,mode);
   p.hand.pop();G.last={normal:true};afterPass();assert.equal(G.phase,'moon');
   moon(3,2);
   assert.equal(p.hand.length,13);assert(p.hand.includes(0)&&!p.hand.includes(31));
   assert(!G.pile.includes(31)&&G.deck.includes(31)); // 下家从刚形成的弃牌区回洗
   p=turn(13,2,mode,1);
   p.hand=[0,1,2,3,4,5,9,10,11,18,19,27,28];G.deck=[20,30];
   G.last={normal:true};afterPass();
   assert.equal(shanten(p),0);assert(p.hand.includes(20));assert.deepEqual(G.deck,[30]);
   assert(G.movements.filter(m=>m.skill==='闭月').every(m=>m.t===null));
   p=turn(13,0,mode);play(0);G.ai=[];resolveClaim();drawn('闭月');
   p=turn(16,0,mode);assert(canGift(p));G.ps[1].hand=hand.slice(0,13);gift(1,13);assert.equal(G.phase,'turn');assert.equal(G.source,'仁德');assert.equal(p.hand.length,14);
   p=turn(16,0,mode);G.ps[1].hand=[0,1,2,3,4,5,9,10,11,18,19,20,29];gift(1,13);
   assert.equal(G.results[0].i,1);
   p=turn(12,1,mode,1);p.charge=4;botTurn(p);drawn('克己');assert.equal(p.charge,0);
   p=turn(5,0,mode);p.hand.pop();G.phase='draw';G.market=[30];assert.equal(drawOptions(p),'zhu');
   startStars();drawn('观星');assert.deepEqual(G.market,[30]);
   p=turn(2,0,mode);fromWall('杠后补牌');drawn('杠后补牌');
   p=turn(2,1,mode);p.hand=[0,1,2,3,4,5,9,10,11,18,19,20,29];G.deck=[29];fromWall();
   assert(winning(p));selfWin();assert.equal(G.results.length,1);
 }
 for(const id of [26,27]){
   turn(2,0);G.rule=id;G.rewards=1;assert(canRefresh(mine()));refreshHand(0);assert.equal(G.phase,'turn');assert.equal(availableWall(),0);
 }
 for(const id of [0,1,2]){
   const p=turn(2,1);p.trick=id;
   spendTrick(p,id===0?[0]:[0,1],id===1?1:0);
   if(id===0)drawn(tactics[id][0]);else{assert.equal(G.phase,'turn');assert.equal(availableWall(),1)}
 }
 for(const m of [0,1,2,3]){
   const heroes=[12,16,20,23];
   init(12,heroes,m,{id:m?26:-1},0);
   const keys=['charge','rende','fencheng','quanji'],points=[3,9,1,4];
   G.ps.forEach((p,i)=>{p[keys[i]]=points[i]});
   if(blood()){mine().hp=1.5;G.ps[1].hp=0;G.ps[2].hp=3}
   const hp=G.ps.map(p=>p.hp);
   G.deck=[33];G.market=[3,4,5,6];G.pending=2;
   if(m===2){G.effects[10]=12;skillSwap()}
   requireWall(2,'测试');
   assert.equal(G.phase,'end');assert.equal(G.pending,0);
   assert.deepEqual(G.ps.map(p=>p.hp),hp);
   redeal();
   assert.equal(G.stage,2);assert.equal(G.mode,m===3?1:m);assert.equal(blood(),m===3);
   assert.equal(G.phase,m?'announce':'draw');
   assert.equal(G.dealer,m===3?2:1);
   assert.deepEqual(G.ps.map(p=>p.hero),heroes);
   assert.deepEqual(G.ps.map((p,i)=>p[keys[i]]),points);
   assert.deepEqual(G.ps.map(p=>p.hp),hp);
   assert.equal(G.deck.length,(m===3?141:136)-13*living().length);
   assert(!G.market&&!G.shortage&&!G.pending&&!G.last);
   G.ps.forEach((p,i)=>assert.equal(p.hand.length,alive(i)?13:0));
   redeal();assert.equal(G.stage,2);
 }
 for(const [id,n] of [[9,4],[14,10],[15,2],[16,6],[30,2],[31,4]]){
   for(const left of [n-1,n]){
     init(0,[0,3,null,null],2,{id:26},0);
     for(const p of G.ps.slice(0,2))p.hand=[0,1,27,28,29];
     G.deck=seq(left);
     assert(eventPool().includes(id));
     G.pending=left<n?2:1;announce(id);startEvent();
     if(G.phase==='eventGive'){seq(5).forEach(eventSelect);eventSubmit()}
     if(G.phase==='eventExchange'){eventSelect(0);G.event.pick=0;eventSubmit()}
     if(left<n){
       drawn(catalog[id][0]);assert.equal(G.pending,0);assert(!G.event);
       assert.equal(G.deck.length,left);
     }else if(id===31){
       assert.equal(G.market.length,4);drawn('正常摸牌');
     }else assert.equal(G.phase,id===15?'bonus':'draw');
   }
 }
 console.log('四模式余牌不足、事件和技能、最后一张胡牌、换庄重发、蓄力及血量继承通过');
}
