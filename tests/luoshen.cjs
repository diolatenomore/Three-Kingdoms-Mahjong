const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const html=fs.readFileSync(path.join(__dirname,'../三国雀弈.html'),'utf8');
const rules=html.slice(html.indexOf('const HERO='),html.indexOf('const ink='));
new Function('assert',rules+'\n('+check.toString()+')()')(assert);
function check(){
 assert.deepEqual(HERO[27].slice(0,3),['甄姬','魏','洛神']);
 assert(extraPool.includes(27));
 const setup=(deck,seat=0,id=27)=>{
   const ids=[6,3,7,2];ids[seat]=id;
   init(ids[0],ids,0,{id:-1},seat);
   assert(!canLuoshen(actor()));
   fromWall();G.deck=deck.slice();
   return actor();
 };
 for(const a of types)for(const b of types){
   const same=Math.floor(a/9)===Math.floor(b/9);
   const next=a<27&&b<27&&((b%9-a%9+9)%9===1);
   assert.equal(luoshenMatch(a,b),same||next,faces([a,b]));
 }
 const all=()=>copySort([...actor().hand,...G.deck,...G.pile]);
 const chain=()=>{while(G.phase==='luoshenJudge')judgeLuoshen()};
 let p=setup([2,8,9,19,0,21]),before=all();
 const cues=[];skillCue=(p,id)=>cues.push(id);
 assert(canLuoshen(p));startLuoshen();
 assert.deepEqual(G.luoshen.got,[2]);assert.deepEqual(G.deck,[8,9,19,0,21]);
 finishLuoshen([0]);startLuoshen();
 for(let i=1;i<=4;i++){
   assert.equal(G.phase,'luoshenJudge');assert.equal(G.deck.length,6-i);
   assert.equal(p.hand.length,14+i);assert.equal(cues.length,i);
   judgeLuoshen();
 }
 assert.equal(G.phase,'luoshen');judgeLuoshen();endLuoshen();
 assert.deepEqual(cues,[27,27,27,27,27]);
 assert.deepEqual(G.luoshen.got,[2,8,9,19]);assert.deepEqual(G.deck,[21]);assert.deepEqual(G.pile,[0]);
 assert.deepEqual(all(),before);assert.equal(p.hand.length,18);
 startLuoshen();
 for(const bad of [[0],[0,0,1,2],[1,2,3,18],[1,2,3,4,5]]){
   finishLuoshen(bad);assert.equal(G.phase,'luoshen');assert.deepEqual(all(),before);
 }
 const lost=[p.hand[0],p.hand[5],8,19];
 finishLuoshen([0,5,15,17]);finishLuoshen([0,1,2,3]);
 assert.equal(G.phase,'turn');assert.equal(p.hand.length,14);assert.deepEqual(G.pile,[0,...lost]);
 assert.deepEqual(all(),before);assert(!G.last&&!p.river.length&&!canLuoshen(p));
 G.deck.push(12,31);play(0);begin(0);fromWall();assert(canLuoshen(p));
 p=setup([2,8,9,19]);cues.length=0;startLuoshen();judgeLuoshen();endLuoshen();judgeLuoshen();
 assert.deepEqual(cues,[27,27]);assert.deepEqual(G.deck,[9,19]);assert.deepEqual(G.pile,[]);
 finishLuoshen([14,15]);assert.deepEqual(G.pile,[2,8]);assert(!canLuoshen(p));
 p=setup([27,31,33,9,12],0,0);equipExtra(p,27);startLuoshen();chain();
 assert.deepEqual(G.luoshen.got,[27,31,33]);finishLuoshen([14,15,16]);
 assert(!canLuoshen(p)&&canSwap(p));assert.deepEqual(G.pile,[9,27,31,33]);
 p=setup([8,9]);startLuoshen();chain();assert.deepEqual(G.pile,[]);assert.deepEqual(G.luoshen.got,[8,9]);
 finishLuoshen([15,14]);assert.equal(G.phase,'turn');assert.equal(G.deck.length,0);
 p=setup([]);assert(!canLuoshen(p));startLuoshen();assert.equal(G.phase,'turn');
 p=setup([31,0,12],1);p.hand=[0,1,2,3,4,5,9,10,11,18,19,20,31,29];
 botTurn(p);assert.equal(G.phase,'luoshenJudge');chain();assert.equal(G.phase,'luoshen');assert.deepEqual(luoshenAdvice(p),[13]);
 finishLuoshen(luoshenAdvice(p));assert.deepEqual(G.pile,[0,29]);
 botTurn(p);assert.equal(G.phase,'end');assert.equal(G.results[0].i,1);
 p=setup([...seq(36).map(i=>i%9),33,12]);before=all();startLuoshen();chain();
 finishLuoshen(luoshenAdvice(p));assert.equal(p.hand.length,14);assert.equal(G.pile.length,37);
 assert.deepEqual(all(),before);
 console.log('洛神全牌面顺接、弃置、牌量、冷却、副技能、长连、电脑自摸通过');
}
