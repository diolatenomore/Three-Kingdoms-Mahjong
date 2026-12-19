const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const html=fs.readFileSync(path.join(__dirname,'../三国雀弈.html'),'utf8');
const rules=html.slice(html.indexOf('const HERO='),html.indexOf('const ink='));
new Function('assert',rules+'\n('+verify.toString()+')()')(assert);

function verify(){
 function boot(id,hero=0,mode=1){
   init(hero,[hero,3,6,10],mode,{id,v:0});
   G.dealer=G.cur=0;mine().round=1;
   if(hero===1)mine().round=0;
   showOpening();startEvent();return mine();
 }
 function cards(){
   return count(G.deck.concat(G.pile,G.market||[],G.ps.flatMap(p=>p.hand.concat(p.vault??[],p.river,p.melds.flatMap(m=>m.tiles)))));
 }
 const full=Array(34).fill(4);
 assert.equal(catalog.length,33);
 assert.deepEqual(openingIds,[0,1,2,3,4,21,24,26,27,28,29]);
 for(const id of openingIds){
   boot(id);G.world=9;
   assert(eventPool().every(k=>!openingIds.includes(k)));
   assert(eventPool().includes(30)&&eventPool().includes(31));
 }
 for(const n of [0,1,2]){
   const p=boot(0,1),before=p.hand.slice(),top=G.deck.slice(0,n);
   assert.equal(G.phase,'eventGive');
   for(let i=0;i<n;i++)eventSelect(i);
   if(n)eventSubmit();else openingSwap(true);
   assert.deepEqual(p.hand,copySort(before.slice(n).concat(top)));
   assert.equal(G.phase,'map');assert.deepEqual(cards(),full);
   setMap(p,maps[0]);finishForm();assert.equal(G.phase,'draw');
 }
 let p=boot(21,14);
 assert.equal(G.phase,'extraChoice');
 assert.equal(new Set(G.event.choices).size,3);
 assert(G.event.choices.every(id=>!p.forms.includes(id)));
 const selected=G.event.choices[1];pickExtra(selected);
 assert.equal(G.phase,'form');pickForm(p.forms[0]);
 if(G.phase==='map'){setMap(p,maps[0]);finishForm()}
 G.world=14;expire();assert.equal(p.extra,selected);
 assert(!eventPool().some(id=>[10,20,21,24].includes(id)));
 p=boot(24);const saved=p.hand[0];eventSelect(0);eventSubmit();
 assert.equal(saved,p.vault);assert(canVault());switchVault(p,2);assert.deepEqual(cards(),full);
 p=boot(24);saveVault(true);assert.equal(p.vault,undefined);assert.deepEqual(cards(),full);
 p=boot(26);fromWall();assert(canRefresh(p));refreshHand(0);assert(!canRefresh(p));assert(canSwap(p));
 swap([0]);assert(!canRefresh(p));assert.deepEqual(cards(),full);
 play(0);begin(0);fromWall();assert(canRefresh(p));assert.deepEqual(cards(),full);
 for(const type of ['吃','碰','杠']){
   p=boot(27);G.cur=3;G.ai=[];G.last={from:3,t:0};actor().river=[0];
   p.hand=[0,0,0,1,2,4,6,8,10,12,14,16,18];
   resolveClaim(options(0).find(o=>o.type===type));
   assert(canRefresh(p));assert.equal(G.rewards,1);
   refreshHand(0);assert(!canRefresh(p));assert.equal(p.hand.length,11)
 }
 p=boot(27,8);fromWall();p.hand=[0,0,0,0,1,1,1,1,3,6,9,12,15,18];
 for(const n of [1,2]){
   const left=G.deck.length;
   kong(kongs(p)[0]);assert.equal(G.phase,'turn');assert.equal(G.deck.length,left-1);
   assert.equal(G.source,'杠后补牌');assert.equal(G.rewards,n);
 }
 refreshHand(0);refreshHand(0);assert(!canRefresh(p));
 for(const rob of [false,true]){
   p=boot(27);fromWall();p.melds=[{type:'碰',tiles:[12,12,12]}];
   p.hand=[1,3,5,7,9,12,15,17,21,23,27];
   kong(kongs(p)[0]);assert.equal(G.rewards,0);
   G.ai=rob?[{type:'胡',i:1}]:[];resolveClaim();
   assert.equal(G.rewards,rob?0:1);assert.equal(canRefresh(p),!rob);
 }
 p=boot(27,8);fromWall();p.hand=[0,1,2,3,4,5,6,7,8,9,10,11,12,13];
 openGroup(0);openGroup(0);assert.equal(G.phase,'fury');assert.equal(G.rewards,2);
 refreshHand(0);refreshHand(0);assert(!canRefresh(p));assert.equal(G.fury.pending,1);
 p=boot(28);G.world=6;assert(!eventPool().includes(22));
 for(const id of [2,1,0]){
   begin(0);fromWall();assert(canTrick(p));
   spendTrick(p,id===2?[0,1]:[0],id===1?1:0,id);
   assert(!canTrick(p));assert(!p.bag.includes(id));play(0);assert.deepEqual(cards(),full);
 }
 assert.equal(p.bag.length,0);
 p=boot(29);const sets=[0,1,2,3,4,5,9,10,11,18,19,20];
 for(const pair of [[7,16],[27,33],[30,31]]){
   p.hand=sets.concat(pair);
   G.rule=1;assert(!winning(p));assert(shanten(p)>=0);
   G.rule=29;assert.equal(shanten(p),-1);assert(winning(p));
   p.hand.pop();assert.equal(shanten(p),0);assert(quality(p,p.hand).good.includes(pair[1]));
   G.last={from:1,t:pair[1]};assert.equal(options(0)[0].type,'胡');
 }
 assert(!winning(p,sets.concat(7,15)));
 assert(!winning(p,[0,0,3,3,8,8,11,11,16,16,22,22,27,33]));
 p=boot(29,2);assert(winning(p,sets.concat(27,31)));
 p=boot(26);G.pending=1;announce(31);startEvent();
 assert.equal(G.market.length,4);assert.deepEqual(cards(),full);
 G.pending=1;announce(30);startEvent();
 let top=G.deck.slice(0,2),pub=G.market.slice();fromWall();chooseDraw(1);
 assert.equal(p.hand.at(-1),top[1]);assert.deepEqual(G.pile,[top[0]]);assert.deepEqual(G.market,pub);
 play(0);begin(0);top=G.deck[0];fromWall();chooseDraw(2,true);
 assert.equal(p.hand.at(-1),pub[2]);assert.equal(G.market[2],top);assert.deepEqual(cards(),full);
 play(0);G.deck=[];G.market=[3,4];
 begin(0);assert.equal(G.phase,'end');assert.deepEqual(G.market,[3,4]);
 p=boot(28,0,3);G.pending=1;announce(31);startEvent();
 const left=remainingTiles();finish([],'荒牌流局');redeal();
 assert.equal(G.deck.length,left+136-52);assert.equal(G.market,undefined);assert.equal(p.bag,undefined);
 assert.deepEqual(cards(),G.supply);assert.notEqual(G.rule,28);
 assert.equal(G.nextEvent,3);assert.deepEqual(G.previousEvents,[]);assert.deepEqual(G.currentEvents,[]);
 console.log('开局选择、换牌、锦囊、成双成对、摸牌叠加和血战续局通过');

 // 指定抽取结果，仍由正常回合推进、过滤候选、公告并结算。
 assert.equal(mode,0);
 init(0,[0,3,6,10]);
 for(let i=0;i<100;i++){worldTurn();assert(!G.event)}
 for(const [m,seats,step] of [[1,4,5],[2,4,3],[3,4,5],[3,3,5],[3,2,5]]){
   init(0,[0,3,6,10],m,{id:29});
   for(const q of G.ps.slice(seats))q.hp=0;
   const batches=m===2?[[17],[12,19],[17],[19,10],[12]]:[[17],[12],[17],[19],[seats===3?25:10]];
   const schedule=batches.flat();
   const randomRoll=rollEvent;
   rollEvent=()=>{
     const pool=eventPool(),id=schedule.shift();
     for(const prior of [...G.previousEvents,...G.currentEvents])assert(!pool.includes(prior));
     assert(pool.includes(id));return id;
   };
   const original=G.ps.map(q=>q.id);
   for(let round=1;round<=step*batches.length;round++){
     if(round>1)worldTurn();
     assert.equal(G.world,round);
     if((round-3)%step===0){
       assert.deepEqual(G.effects,{});
       assert.equal(G.alias,undefined);
       assert.deepEqual(G.ps.map(q=>q.id),original);
       const batch=batches[(round-3)/step];
       assert.equal(G.pending,batch.length);
       assert.equal(G.nextEvent,round+step);
       for(const id of batch){
         assert.equal(G.event.id,id);startEvent();
         assert.equal(G.effects[id],round+step);
       }
       assert.deepEqual(G.currentEvents,batch);
     }
     assert(!G.event);
     for(let i=1;i<seats;i++){worldTurn();assert(!G.event)}
     for(const id of G.currentEvents)assert(active(id));
   }
   rollEvent=randomRoll;
 }
 console.log('经典无事件、第三轮起风云五轮、乱世三轮单双交替、整组去重、隔次重复与到期恢复通过');
}
