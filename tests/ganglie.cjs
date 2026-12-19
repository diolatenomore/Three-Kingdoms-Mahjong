const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const html=fs.readFileSync(path.join(__dirname,'../三国雀弈.html'),'utf8');
new Function('assert',html.slice(html.indexOf('const HERO='),html.indexOf('const ink='))+'\n('+check.toString()+')()')(assert);
function check(){
 const cards=()=>copySort(G.deck.concat(G.market||[],G.pile,G.ps.flatMap(p=>p.hand.concat(p.river,p.melds.flatMap(m=>m.tiles)))));
 const melds=(n,t=0)=>seq(n).map(i=>({type:'明刻',tiles:Array(3).fill(i+t)}));
 function setup(ids){
   init(ids[0],ids,0,{id:-1},0);
   G.deck=seq(34);G.movements=[];
   return mine();
 }
 assert.deepEqual(HERO.slice(24,27).map(h=>h.slice(0,3)),[['夏侯惇','魏','刚烈'],['典韦','魏','强袭'],['凌操','吴','独进']]);
 for(const id of [24,25,26])assert(extraPool.includes(id));
 for(const type of ['吃','碰','杠']){
   const p=setup([24,26,6,7]),q=G.ps[1],need=type==='吃'?[0,1]:type==='碰'?[2,2]:[2,2,2];
   p.hand.push(2);q.hand=need.concat(seq(13-need.length).map(i=>i+10));
   const before=cards();
   play(13);G.ai=[{i:1,need,type}];resolveClaim();
   assert.equal(G.phase,'ganglie');assert.equal(G.ganglie.slots.length,13-need.length);
   assert.deepEqual(copySort(G.ganglie.slots),seq(q.hand.length));
   assert.deepEqual(p.river,[]);assert.deepEqual(G.pile,[]);assert.deepEqual(cards(),before);
   const expected=[0,2].map(i=>q.hand[G.ganglie.slots[i]]);
   for(const bad of [[0],[0,0],[0,100]])finishGanglie(bad);
   assert.equal(G.phase,'ganglie');finishGanglie([0,2]);finishGanglie([0,2]);
   assert.deepEqual(G.pile,expected);assert.deepEqual(cards(),before);
   assert.equal(G.cur,1);assert.equal(G.phase,'turn');assert.equal(q.hand.length,11);
   assert.equal(G.deck[0],type==='杠'?3:2);
   assert.equal(G.source,type==='杠'?'杠后补牌':'副露');
 }
 // 电脑刚烈、四组副露后仅余一张手牌、杠后补牌及牌堆不足。
 for(const left of [0,1,2]){
   const p=setup([26,24,null,null]);
   p.melds=melds(3);p.hand=[9,9,9,33];p.shown=[33];
   G.cur=1;G.ps[1].hand.push(9);play(13);G.ai=[];G.deck.length=left;
   const before=cards();resolveClaim({type:'杠',need:[9,9,9]});
   assert.deepEqual(cards(),before);assert.deepEqual(G.pile,left===2?[33]:[]);assert.deepEqual(p.shown,[]);
   assert.equal(G.phase,left?'turn':'end');
   if(left===1)assert.deepEqual(p.hand,[0,33]);
   if(left===2)assert.deepEqual(p.hand,[0,1]);
 }
 let p=setup([24,8,null,null]);p.hand.push(5);play(13);
 G.ps[1].hand=[5,5,8,12,15];G.ai=[{type:'碰',need:[5,5],i:1}];resolveClaim();
 finishGanglie([0,1]);assert.equal(G.phase,'fury');assert.equal(G.deck[0],3);
 p=setup([24,6,null,null]);p.hand.push(5);play(13);G.ai=[];resolveClaim();
 assert.equal(G.phase,'draw');assert.deepEqual(G.pile,[]);
 p=setup([25,26,7,6]);fromWall();G.effects[23]=Infinity;
 p.melds=melds(2);p.hand.length=8;
 G.ps[1].melds=[{type:'暗杠',tiles:[7,7,7,7]}];G.ps[2].melds=melds(1,8);
 G.ps[3].melds=[{type:'明顺',tiles:[9,10,33],declared:[9,10,11]}];
 const all=cards();
 for(const bad of [[[1,0]],[[0,0],[2,3]],[[0,2]]])qiangxi(new Map(bad));
 assert.deepEqual(G.pile,[]);assert(canQiangxi(p));
 const picks=new Map([[0,1],[1,0],[3,0]]);
 qiangxi(picks);qiangxi(picks);
 assert.deepEqual(G.pile,[1,1,1,9,10,33,7,7,7,7]);assert.deepEqual(cards(),all);
 assert.equal(G.deck[0],10);assert.equal(p.hand.length,11);assert.equal(G.ps[2].melds.length,1);
 assert(!canQiangxi(p));assert.equal(G.phase,'turn');assert(!G.last);
 assert.deepEqual(G.movements.map(m=>m.to),[0,0,0,3,3,3,1,1,1]);
 begin(0);fromWall();assert(canQiangxi(p));G.deck.length=2;
 const prior=cards();qiangxi(new Map([[0,0]]));assert.equal(G.phase,'turn');
 assert.deepEqual(G.pile,[]);assert.equal(G.deck.length,12);assert.deepEqual(cards(),prior);
 p=setup([3,25,7,null]);begin(1);fromWall();
 for(const q of G.ps.slice(0,3))q.melds=melds(1);
 assert(botQiangxi(actor()));assert.equal(G.pile.length,9);assert(!canQiangxi(actor()));
 for(const n of seq(5)){
   p=setup([26,6,null,null]);p.melds=melds(n);p.hand.length=13-n*3;
   const before=cards();fromWall();assert.equal(G.deck[0],1+n);
   assert.equal(G.phase,n?'dujin':'turn');
   if(n){
     finishDujin([]);assert.equal(G.phase,'dujin');
     finishDujin(dujinAdvice(p));assert.equal(G.phase,'turn');
   }
   assert.equal(p.hand.length+3*n,14);assert.deepEqual(cards(),before);
   assert.equal(G.pile.length,n);assert.deepEqual(p.river,[]);assert(G.normalDraw);
 }
 p=setup([0,6,null,null]);equipExtra(p,26);p.melds=melds(2);p.hand.length=7;
 G.market=[28];fromWall();chooseDraw(0,true);assert.equal(G.phase,'dujin');
 finishDujin([1,2]);assert(canSwap(p));assert.equal(G.deck[0],3);
 fromWall('杠后补牌');assert.equal(G.phase,'turn');assert.equal(G.deck[0],4);
 p=setup([26,3,null,null]);p.melds=melds(2);G.deck.length=2;
 fromWall();assert.equal(G.phase,'end');assert.match(G.reason,/独进/);
 setup([6,26,null,null]);begin(1);p=actor();p.melds=melds(4);p.hand=[30];
 G.deck=[30,31,32,33,27];fromWall();assert.equal(G.phase,'turn');assert(winning(p));
 assert.deepEqual(G.pile,[31,32,33,27]);botTurn(p);assert.equal(G.phase,'end');
 console.log('刚烈、强袭、独进的响应、补摸、牌量、重复操作、双技能和电脑行动通过');
}
