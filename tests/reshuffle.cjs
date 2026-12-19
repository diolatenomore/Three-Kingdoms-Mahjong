const fs=require('node:fs'),assert=require('node:assert/strict');
const html=fs.readFileSync(__dirname+'/../三国雀弈.html','utf8');
const rules=html.slice(html.indexOf('const HERO='),html.indexOf('const ink='));
new Function('assert',rules+'\n('+verify.toString()+')()')(assert);

function verify(){
 const setup=(id=2,mode=0)=>{
   init(id,[id,3,6,7],mode,{id:-1},0);
   G.deck=[0];G.pile=[1,2,3];return mine();
 };
 const cards=()=>copySort(G.deck.concat(G.pile,G.market||[],G.ps.flatMap(q=>q.hand.concat(q.river))));
 for(const mode of [0,1,2,3]){
   const p=setup(4,mode);
   G.market=[29];p.river=[30];G.effects[11]=Infinity;G.pileCover=1;
   const all=cards(),random=Math.random;
   assert(requireWall(1,'测试'));assert.deepEqual(G.deck,[0]);assert.equal(G.pileCover,1);
   try{
     Math.random=()=>0;
     assert(requireWall(4,'测试'));
     assert.deepEqual(G.deck,[1,2,3,0]);
   }finally{Math.random=random}
   assert.deepEqual(G.pile,[]);assert.equal(G.pileCover,0);
   assert.deepEqual(G.market,[29]);assert.deepEqual(p.river,[30]);
   assert.equal(G.log.filter(s=>s.includes('洗入牌堆')).length,1);
   G.pile.push(G.deck.pop());assert.equal(recoverySources()[4].visible,0);
   assert(!requireWall(5,'测试'));assert.equal(G.phase,'end');
   assert.equal(G.deck.length,4);assert.equal(G.pile.length,0);
   assert.match(G.shortage,/需要 5 张.*仅余 4 张/);assert.deepEqual(cards(),all);
   if(mode===3)assert.deepEqual(G.battle.hurt,[]);

   setup(2,mode);G.deck=[];G.pile=[29];
   mine().hand=[0,1,2,3,4,5,9,10,11,18,19,20,29];
   begin(0);fromWall();selfWin();assert.equal(G.results[0].i,0);
 }
 let p=setup(5);G.pile.push(4);assert(startStars());assert.equal(G.deck.length,5);
 stars(seq(5));assert.equal(p.hand.length,14);assert.equal(G.deck.length,4);
 p=setup(27);G.pile=[8];fromWall();assert(canLuoshen(p));startLuoshen();
 assert.deepEqual(G.luoshen.got,[8]);assert.equal(G.phase,'luoshen');
 p=setup();G.deck=[];G.last={from:3,t:1};p.hand=[1,1,1,9,10,11,20];
 assert(options(0).some(o=>o.type==='杠'));assert.equal(G.pile.length,3);
 G.pile=[];assert(!options(0).some(o=>o.type==='杠'));
 for(const mode of [1,2]){
   setup(13);G.deck=[9,10,11];G.pile=[];G.ps[1].hand=[17];
   moon(mode,1);assert.deepEqual(G.pile,[mode===1?9:17]);
   assert.deepEqual(G.deck,[10,11]);assert.equal(G.movements[0].to,9);
 }
 for(const id of [0,1,2]){
   p=setup();G.deck=seq(8);G.pile=[];fromWall();p.trick=id;
   const before=cards(),old=p.hand.slice();
   spendTrick(p,id===0?[0]:[0,1],id===1?1:4);
   assert.equal(G.pile.length,id===0?1:2);
   if(id!==1)assert.deepEqual(G.pile,old.slice(0,id===0?1:2));
   assert.deepEqual(cards(),before);assert.equal(G.deck.length,id===0?6:5);
 }
 setup();G.deck=[0,1];G.pile=[2,3,4,5,6];G.pending=1;
 const before=cards();announce(16);startEvent();eventSelect(0);G.event.pick=0;eventSubmit();
 assert.equal(G.phase,'draw');assert.equal(G.pile.length,6);assert.equal(G.deck.length,1);
 assert.deepEqual(cards(),before);
 console.log('四模式回洗、扣牌、最后一张胡牌、技能、锦囊及公共牌通过');
}
