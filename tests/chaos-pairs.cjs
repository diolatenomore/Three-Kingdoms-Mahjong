const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const html=fs.readFileSync(path.join(__dirname,'../三国雀弈.html'),'utf8');
const rules=html.slice(html.indexOf('const HERO='),html.indexOf('const ink='));
new Function('assert',rules+'\n('+verify.toString()+')()')(assert);

function verify(){
 const ids=seq(catalog.length).filter(id=>!openingIds.includes(id));
 const full=Array(34).fill(4),roll=rollEvent,rand=Math.random;
 const cards=()=>count(G.deck.concat(G.pile,G.market||[],G.ps.flatMap(p=>
   p.hand.concat(p.river,p.melds.flatMap(m=>m.tiles)))));
 function resolve(){
   startEvent();
   for(let n=0;n<14;n++){
     switch(G.phase){
       case 'pindian': [0,1,2].forEach(j=>selectPindian(j));revealPindian();break;
       case 'pindianReveal':finishPindian();break;
       case 'debatePick':G.pindian.sel=[0,1,2];confirmDebate();break;
       case 'eventGive':seq(G.event.n[0]).forEach(eventSelect);eventSubmit();break;
       case 'eventTarget':pickOpponent(nextSeat(0));G.phase='eventExchange';break;
       case 'eventExchange':eventSelect(0);G.event.pick=0;eventSubmit();break;
       case 'form':pickForm(mine().forms[0]);break;
       case 'map':setMap(mine(),maps[0]);finishForm();break;
       case 'announce':case 'bonus':case 'draw':return;
       default:assert.fail(G.phase);
     }
   }
   assert.fail('事件未完成');
 }
 function check(a,b,seats){
   const pair=[a,b],prev=[5,7,13].find(i=>!pair.includes(i));
   const heroes=[0,3,6,7].map((v,i)=>seats.includes(i)?v:null);
   init(0,heroes,2,{id:26},0,pair.includes(18));
   G.currentEvents=[prev];G.nextEvent=8;G.turnNo=7*seats.length;
   let calls=0;
   rollEvent=()=>{
     const pool=eventPool(),id=pair[calls++];
     assert(!pool.includes(prev)&&!pool.some(i=>G.currentEvents.includes(i)));
     assert(pool.includes(id),'候选遗漏 '+id);
     return id;
   };
   worldTurn();
   assert.equal(G.pending,2);assert.equal(G.event.id,a);
   resolve();
   assert.equal(G.pending,1);assert.equal(G.event.id,b);
   const beforeSwap=b===10?G.ps.map(p=>p.id):heroes;
   assert(G.event.previous.startsWith(catalog[a][0]));
   resolve();
   assert.equal(calls,2);assert.equal(G.pending,0);assert.equal(G.event,null);
   assert.deepEqual(G.currentEvents,pair);
   assert.equal(G.phase,pair.includes(15)?'bonus':'draw');
   assert.deepEqual(cards(),full);
   assert.equal(G.market?.length||0,pair.includes(31)?4:0);
   assert.equal(nextSeat(0),pair.includes(23)?seats.at(-1):seats[1]);
   for(const i of seats){
     const p=G.ps[i];
     assert.equal(p.hand.length,13);
     if(pair.includes(25))assert.equal(exposed(p).length,13);
     if(pair.includes(11))assert.equal(p.cover,0);
     if(pair.includes(22))assert.equal(trickIds(p).length,1);
     if(pair.includes(10))assert.equal(p.id,beforeSwap[opposite(i)]);
   }
   if(pair.includes(12))assert(G.ps.some(p=>exposed(p).length));
   for(const id of pair)if(catalog[id][3])assert.equal(G.effects[id],catalog[id][3]==='interval'?11:Infinity);
   G.world=11;expire();
   for(const id of pair)assert.equal(active(id),catalog[id][3]===Infinity);
   assert(!G.alias&&!G.swapPairs);
   if(pair.includes(10))assert.deepEqual(G.ps.map(p=>p.id),beforeSwap);
   for(const p of G.ps)assert(!p.shown?.length&&p.cover==null);
   finish([],'流局');
   assert.deepEqual(G.ps.map(p=>p.id),heroes);
   assert.deepEqual(cards(),full);
 }
 init(0,[0,3,6,7],2,{id:26},0);
 // 乱世两次都先抽到桃园结义，重抽后仍只记录两个实际生效的事件。
 G.currentEvents=[5];G.turnNo=8;
 const draws=[18,17,18,25];
 try{
   Math.random=()=>{
     const id=draws.shift(),pool=eventPool().filter(i=>id===18||i!==18);
     assert(pool.includes(id));
     return (pool.indexOf(id)+.5)/pool.length;
   };
   worldTurn();startEvent();startEvent();
   assert.deepEqual(draws,[]);
   assert.deepEqual(G.currentEvents,[17,25]);
   assert.equal(G.pending,0);
 }finally{Math.random=rand}
 init(0,[0,3,6,7],2,{id:26},0,true);
 G.ps.forEach((p,i)=>p.hp=[1,3.5,4,0][i]);
 assert(eventPool().includes(18));
 G.pending=1;announce(18);startEvent();
 assert.deepEqual(G.ps.map(p=>p.hp),[2,4,4,0]);
 assert(!active(18));
 let seed=319,ok=0,blocked=0;
 try{
   Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
   for(const seats of [[0,1,2,3],[0,1,3],[0,3]]){
     const available=ids.filter(i=>!(seats.length===3&&[6,10].includes(i)||seats.length===2&&i===23));
     for(const a of available)for(const b of available){
       if(a===b)continue;
       const conflict=[11,12,25].includes(a)&&[11,12,25].includes(b)||a===10&&b===20||a===12&&b===5;
       if(conflict){
         init(0,[0,3,6,7].map((v,i)=>seats.includes(i)?v:null),2,{id:26},0);
         G.pending=1;announce(a);resolve();
         assert(!eventPool().includes(b),catalog[a][0]+'不应接'+catalog[b][0]);
         blocked++;continue;
       }
       try{check(a,b,seats);ok++}
       catch(err){console.error(seats,catalog[a][0],catalog[b][0]);throw err}
     }
     console.log(seats.length+'人乱世有序双事件通过',available.length*(available.length-1));
   }
   for(const id of [15,30]){
     for(const left of [5,6]){
       for(const first of [id,31]){
         init(0,[0,3,6,7],2,{id:26},0);
         G.deck.length=left;G.pending=2;
         const second=first===31?id:31;
         rollEvent=()=>{assert(eventPool().includes(second));return second};
         announce(first);resolve();startEvent();
         if(left===5){
           assert.equal(G.phase,'end');assert.match(G.reason,/流局/);
           assert.equal(G.pending,0);assert(!G.event);
         }else assert.equal(G.phase,id===15?'bonus':'draw');
       }
     }
   }
   console.log('已结算',ok,'互斥',blocked,'牌堆边界通过');
 }finally{rollEvent=roll;Math.random=rand}
}
