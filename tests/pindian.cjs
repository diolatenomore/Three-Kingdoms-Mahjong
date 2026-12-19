const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const html=fs.readFileSync(path.join(__dirname,'../三国雀弈.html'),'utf8');
const rules=html.slice(html.indexOf('const HERO='),html.indexOf('const ink='));
new Function('assert',rules+'\n('+check.toString()+')()')(assert);
function check(){
 assert.deepEqual(HERO[28].slice(0,3),['周处','吴','除害']);
 assert(extraPool.includes(28));
 for(let t=0;t<34;t++){
   assert.equal(pindianValue(t),t<27?t%9+1:.5);
   assert.equal(chuhaiType(t),t<9?0:t<18?1:t<27?2:t<31?3:4);
 }
 const score=total=>({total,bust:total>16.5});
 for(let i=3;i<=57;i++)for(let j=3;j<=57;j++)
   assert.deepEqual(comparePindian(score(i/2),score(j/2)).map(x=>x.won),
     [i<=33&&(j>33||i>j),j<=33&&(i>33||j>i)]);
 function setup(id=28,target=3){
   init(id,[id,target,null,null],0,{id:-1},0);
   assert(!canChuhai(actor()));
   fromWall();
   mine().hand=[4,13,22,8,8,8,2,2,1,10,21,30,31,33];
   G.ps[1].hand=[0,9,18,27,31,33];G.deck=[18,27,32,28,31,30,33,0];
 }
 const all=()=>copySort([...G.ps.flatMap(p=>p.hand),...G.deck,...G.pile]);
 function lock(){
   for(let i=0;i<3;i++){selectPindian(i);selectPindian(i,true)}
   revealPindian();
 }
 setup();const before=all(),original=mine().hand.slice(),target=G.ps[1];
 assert.deepEqual(pindianTargets(),[1]);assert(canChuhai(mine()));
 for(const k of [0,2,3,-1])startChuhai(k);
 assert.equal(G.phase,'turn');assert(canChuhai(mine()));
 target.hp=0;assert(!canChuhai(mine()));delete target.hp;
 target.hand=[4,4];assert(!canChuhai(mine()));
 target.hand=[0,9,18,27,31,33];
 mine().hand=[31,31];assert(!canChuhai(mine()));mine().hand=original.slice();
 G.normalDraw=false;G.source='副露';assert(!canChuhai(mine()));G.normalDraw=true;G.source='摸牌';
 G.source='杠后补牌';G.kongOrigin='摸牌';assert(canChuhai(mine()));
 G.kongOrigin='';assert(!canChuhai(mine()));G.source='摸牌';
 G.alias=[4,31];mine().shown=[4];target.shown=[31];
 startChuhai(1);
 assert.equal(G.phase,'pindian');assert.equal(G.log.length,2);
 const locked=JSON.stringify(G.pindian.picks[1]);
 selectPindian(0);selectPindian(0,true);selectPindian(0);
 assert.deepEqual(myPindian(),{indices:[],boost:[]});
 selectPindian(4,true);selectPindian(-1);revealPindian();assert.equal(G.phase,'pindian');
 Object.assign(myPindian(),{indices:[0,0,1]});revealPindian();assert.equal(G.phase,'pindian');
 Object.assign(myPindian(),{indices:[0,1,2],boost:[1,1]});revealPindian();assert.equal(G.phase,'pindian');
 Object.assign(myPindian(),{indices:[],boost:[]});lock();
 assert.equal(JSON.stringify(G.pindian.picks[1]),locked);
 assert.equal(G.phase,'pindianReveal');
 assert.equal(G.pindian.results[0].total,16.5);
 assert.deepEqual(G.pindian.results.map(x=>x.won),[true,false]);
 assert.deepEqual(mine().hand,original);assert.deepEqual(mine().shown,[4]);assert.deepEqual(target.shown,[31]);
 assert(G.log[0].includes('五万＋0.5')&&G.log[0].includes('一条')&&!G.log[0].includes('白板'));
 finishPindian();assert.equal(G.phase,'chuhaiType');assert.deepEqual(G.chuhai.types,[0,1,2,3,4]);
 searchChuhai(3);assert.deepEqual(G.chuhai.got,[27,28]);assert.deepEqual(G.deck,[18,32,31,30,33,0]);
 for(const bad of [[0],[1,1],[-1,0],[1,16],[0,1,2]])finishChuhai(bad);
 assert.equal(G.phase,'chuhaiDiscard');assert.deepEqual(G.pile,[]);
 finishChuhai([0,15]);finishChuhai([0,1]);
 assert.deepEqual(G.pile,[4,28]);assert.deepEqual(mine().shown,[]);assert.deepEqual(all(),before);
 assert.equal(G.phase,'turn');assert(!canChuhai(mine()));assert.equal(mine().hand.length,14);
 begin(0);fromWall();assert(canChuhai(mine()));
 for(const n of [0,1,2]){
   setup();G.ps[1].hand=[31,32,33];G.pile=[31,33];G.deck=[32,31].slice(0,n);
   startChuhai(1);lock();finishPindian();
   assert.deepEqual(G.chuhai.types,[4]);searchChuhai(3);assert.equal(G.phase,'chuhaiType');
   searchChuhai(4);assert.deepEqual(G.pile,[31,33]);assert.deepEqual(G.deck,[]);
   if(n)finishChuhai(seq(n));
   assert.equal(G.pile.length,2+n);assert.equal(G.phase,'turn');assert.equal(mine().hand.length,14);
 }
 for(const hand of [[8,6,27],[8,8,8],[8,8,27]]){
   setup();G.ps[1].hand=hand;
   startChuhai(1);
   if(hand[1]===6)lock();
   else{for(const i of [3,4,5])selectPindian(i);revealPindian()}
   assert.deepEqual(G.pindian.results.map(s=>s.won),[false,false]);
   const pool=all();
   finishPindian();assert.equal(G.pile.length,1);assert.deepEqual(all(),pool);
   assert.equal(mine().hand.length,14);assert(mine().hand.includes(18));
   assert(!G.chuhai&&!canChuhai(mine()));assert.equal(G.phase,'turn');
 }
 for(const roll of [0,.999]){
   setup(6,28);begin(1);fromWall();
   actor().hand=[0,9,27,1];mine().hand=[4,13,22];G.deck=[33];
   const pool=all();
   startChuhai(0);G.pindian.picks[0]={indices:[0,1,2],boost:[]};lock();finishPindian();
   assert.equal(G.phase,'chuhaiPenalty');assert.deepEqual(G.chuhai.types,[0,1,3]);
   resolveChuhaiPenalty(4);assert.equal(G.phase,'chuhaiPenalty');
   const rand=Math.random;
   try{Math.random=()=>roll;resolveChuhaiPenalty(0)}finally{Math.random=rand}
   assert.deepEqual(G.pile,[roll?1:0]);assert(actor().hand.includes(33));
   assert.deepEqual(all(),pool);assert.equal(G.phase,'turn');assert(!G.chuhai);
 }
 setup();mine().hand=[8,8,8,31];G.ps[1].hand=[0,1,2];G.deck=[];
 const emptyWall=all();startChuhai(1);lock();finishPindian();
 assert.equal(G.phase,'turn');assert.deepEqual(all(),emptyWall);
 assert.equal(G.pile.length,0);assert.equal(mine().hand.length,4);
 setup(0);equipExtra(mine(),28);assert(canChuhai(mine()));startChuhai(1);lock();finishPindian();
 searchChuhai(0);finishChuhai([14]);assert(!canChuhai(mine())&&canSwap(mine()));
 setup(6,28);begin(1);fromWall();G.ps[1].hand=[4,13,22,0,1,8,10,17,18,20,26,30,31,33];
 mine().hand=[31,32,33];G.deck=[31,31,32];botTurn(actor());
 assert.equal(G.phase,'pindian');selectPindian(0);selectPindian(0,true);
 assert.deepEqual(myPindian().boost,[]);selectPindian(1);selectPindian(2);revealPindian();
 assert.equal(G.pindian.results[0].total,16.5);finishPindian();
 assert.equal(G.phase,'turn');assert(!G.chuhai);assert.equal(G.pile.length,2);assert.equal(actor().hand.length,14);
 init(3,[3,28,7,null],0,{id:-1},1);fromWall();G.ps[2].hand=[31,32,33];
 const cards=all();startChuhai(2);assert.equal(G.phase,'pindianReveal');
 finishPindian();assert.equal(G.phase,'turn');assert.deepEqual(all(),cards);assert(!G.chuhai);
 console.log('拼点逐牌加点、双方胜负、公开与回手、检索顺序与缺牌、弃置、副技能、电脑结算通过');
}
