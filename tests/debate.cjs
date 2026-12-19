const fs=require('node:fs'),assert=require('node:assert/strict');
const html=fs.readFileSync(__dirname+'/../三国雀弈.html','utf8');
const rules=html.slice(html.indexOf('const HERO='),html.indexOf('const ink='));
new Function('assert',rules+'\n('+verify.toString()+')()')(assert);
function verify(){
 const ids=[0,3,6,7],original=rollEvent;
 for(const m of [0,1,2])for(const war of [false,true]){
   init(0,ids,m,{id:m?26:-1},2,war);
   assert.equal(blood(),war);
   assert.equal(mine().hp,war?4:undefined);
   rollEvent=()=>32;
   for(let turn=2;turn<=9;turn++)worldTurn();
   if(!m)assert(!G.event);
   else{
     assert.equal(G.event.id,32);startEvent();
     const until=m===2?6:8;
     for(let round=3;round<until;round++){
       assert.equal(G.world,round);assert.equal(G.phase,'pindian');
       const before=count(G.ps.flatMap(p=>p.hand));
       for(const j of [0,1,2])selectPindian(j);
       revealPindian();finishPindian();
       assert.equal(G.phase,'debatePick');
       G.pindian.sel=[0,0,1];confirmDebate();assert.equal(G.phase,'debatePick');
       G.pindian.sel=[0,1,2];confirmDebate();
       assert.deepEqual(count(G.ps.flatMap(p=>p.hand)),before);
       assert(G.ps.every(p=>p.hand.length===13));
       for(let j=0;j<3;j++){worldTurn();assert.equal(G.phase,'draw')}
       rollEvent=()=>17;worldTurn();
     }
     assert(!active(32));assert.equal(G.event.id,17);
   }
   if(war){
     finish([],'流局');redeal();
     assert.equal(G.mode,m);assert(blood());assert.equal(G.stage,2);
     assert.equal(G.nextEvent,3);assert.equal(G.rule>=0,!!m);
     assert.equal(G.phase==='announce',!!m);
   }
 }
 rollEvent=original;
 for(const reverse of [false,true]){
   init(0,ids,2,{id:26},2,true);
   G.ps.forEach((p,i)=>p.hand=[8,17,26,0]);
   if(reverse)G.effects[23]=Infinity;
   G.effects[32]=6;resumeTurn();
   for(const j of [0,1,2])selectPindian(j);
   revealPindian();
   const d=G.pindian;
   assert(d.results.every(r=>r.total===27&&!r.bust));
   assert.deepEqual(d.order.map(k=>d.seats[k]),reverse?[2,1,0,3]:[2,3,0,1]);
   finishPindian();assert.equal(d.pool.length,6);
   d.sel=[0,1,2];confirmDebate();assert.equal(G.phase,'draw');
 }
 init(0,ids,2,{id:26},2,true);
 mine().hp=0;G.ps[1].hand=[0];G.ps[2].hand=[0,1];
 G.effects[32]=6;resumeTurn();assert(!G.pindian);
 G.ps[2].hand.push(2);G.world++;resumeTurn();
 assert.equal(G.phase,'pindianReveal');assert.deepEqual(G.pindian.seats,[2,3]);
 finishPindian();assert.equal(G.phase,'draw');assert.deepEqual(G.ps[1].hand,[0]);
 console.log('六种组合、续局、每轮拼点、同点顺序、观战及牌数守恒通过');
}
