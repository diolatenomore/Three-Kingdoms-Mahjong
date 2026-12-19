const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const html=fs.readFileSync(path.join(__dirname,'../三国雀弈.html'),'utf8');
const rules=html.slice(html.indexOf('const HERO='),html.indexOf('const ink='));
new Function('assert',rules+'\n('+check.toString()+')()')(assert);

function check(){
 assert.throws(()=>init(6,[6,null,null,null]),/对手/);
 for(let mask=1;mask<8;mask++){
   const ids=[6,7,19,2].map((id,i)=>!i||mask&(1<<(i-1))?id:null);
   const seats=seq(4).filter(i=>ids[i]!=null),n=seats.length;
   const empty=seq(4).filter(i=>ids[i]==null);
   function checkSeats(){
     assert.deepEqual(living(),seats);
     for(const i of empty){
       const p=G.ps[i];
       assert.deepEqual([p.hand,p.melds,p.river,p.round],[[],[],[],0]);
     }
   }
   for(const m of seq(4)){
     const dealer=seats.at(-1);
     init(6,ids,m,{id:m?29:-1},dealer);
     checkSeats();
     assert.equal(G.cur,dealer);
     assert.equal(G.deck.length,136-n*13);
     assert.equal(starCount(),n+1);
     for(const [j,i] of seats.entries()){
       assert.equal(G.ps[i].hand.length,13);
       assert.equal(nextSeat(i),seats[(j+1)%n]);
       if(n===2)assert.equal(opposite(i),nextSeat(i));
       G.last={from:i,t:1};
       assert.deepEqual(redirectTargets([]),rivals(i));
       for(const k of empty)assert.deepEqual(options(k),[]);
       G.last=null;
     }
     for(let i=1;i<=n;i++)begin(nextSeat(G.cur));
     assert.equal(G.world,m?2:1);
     G.world=10;
     for(const id of [6,10])assert.equal(eventPool().includes(id),n!==3);
     if(n>2){
       G.effects[23]=Infinity;
       assert.equal(nextSeat(0),dealer);
       delete G.effects[23];
     }
     if(m===3){
       finish([],'流局');
       nextOpening=()=>({id:29});redeal();
       checkSeats();
       assert.equal(G.dealer,0);
       assert.equal(G.deck.length,272-n*26);
       G.last=null;
       for(const i of rivals(0))G.ps[i].hp=1;
       finish([0],'自摸');
       assert(G.battle.final);
       assert.deepEqual(G.battle.hurt,seats.slice(1));
       assert.deepEqual(living(),[0]);
     }
   }
   // 不固定庄家，实际摸打、争牌并结算。空位始终不能获得手牌或行动。
   init(6,ids);
   for(let step=0;G.phase!=='end';step++){
     assert(step<600);
     checkSeats();assert(alive(G.cur));
     switch(G.phase){
       case 'draw':botDraw(actor());break;
       case 'turn':botTurn(actor());break;
       case 'discard':prepare();break;
       case 'react':resolveClaim(botResponse(mine(),G.choices));break;
       default:assert.fail(G.phase);
     }
   }
   checkSeats();
   assert(G.results.every(r=>alive(r.i)&&r.win));
 }
 console.log('七种座位组合的发牌、轮转、事件、血战续局和经典对局通过');
}
