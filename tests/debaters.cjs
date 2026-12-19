const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const html=fs.readFileSync(path.join(__dirname,'../三国雀弈.html'),'utf8');
const rules=html.slice(html.indexOf('const HERO='),html.indexOf('const ink='));
new Function('assert',rules+'\n('+check.toString()+')()')(assert);
function check(){
 const low=[0,9,18],high=[8,6,27],tie=[17,15,28],over=[8,8,8];
 function scene(id,hand,target,mode=0,more=false){
   init(id,[id,6,more?7:null,null],mode,{id:-1},0);
   assert(!canDuel(mine(),id));fromWall();
   mine().hand=hand.slice();G.ps[1].hand=target.slice();
   G.deck=seq(40).map(i=>i%34);
   assert(canDuel(mine(),id));
   G.normalDraw=false;assert(!canDuel(mine(),id));G.normalDraw=true;
   G.source='副露';assert(!canDuel(mine(),id));G.source='摸牌';
   startDuel(id,0);assert.equal(G.phase,'turn');
 }
 const all=()=>copySort([...G.deck,...G.pile,...G.ps.flatMap(p=>[...p.hand,...p.melds.flatMap(m=>m.tiles)])]);
 function lock(){
   Object.assign(myPindian(),{indices:[0,1,2]});
   revealPindian();assert.equal(G.phase,'pindianReveal');finishPindian();
 }
 assert.deepEqual(HERO[29].slice(0,3),['简雍','蜀','巧说']);
 assert.deepEqual(HERO[30].slice(0,3),['王朗','魏','饶舌']);
 assert(extraPool.includes(29)&&extraPool.includes(30));
 scene(29,[8,7,27],low);startDuel(29,1);
 for(const i of seq(3)){selectPindian(i);selectPindian(i,false,true)}
 assert.deepEqual(pindianScore(mine(),myPindian()).values,[8,7,0]);
 selectPindian(0);assert(!myPindian().reduce.includes(0));
 Object.assign(myPindian(),pindianAdvice(mine()));assert.equal(pindianScore(mine(),myPindian()).total,16.5);
 myPindian().reduce=[0,0];revealPindian();assert.equal(G.phase,'pindian');
 for(let n=0;n<=3;n++){
   scene(29,high,tie);const pool=all();startDuel(29,1);lock();
   assert.equal(G.phase,'qiaoshuiSwap');
   for(const bad of [[[0],[]],[[3],[0]],[[0,0],[0,1]]])finishQiaoshui(bad);
   assert.equal(G.phase,'qiaoshuiSwap');
   for(const j of seq(n)){pickQiaoshui(0,j);pickQiaoshui(1,j)}
   finishQiaoshui();assert.deepEqual(copySort(mine().hand),copySort(high.slice(n).concat(tie.slice(0,n))));
   assert.deepEqual(all(),pool);assert(!canDuel(mine(),29));assert.equal(G.phase,'turn');
 }
 scene(29,[8,8,8,8],over);mine().shown=[8];startDuel(29,1);lock();
 assert.equal(G.phase,'qiaoshuiSwap');finishQiaoshui([[1],[2]]);assert.deepEqual(mine().shown,[8]);
 scene(29,low,high);startDuel(29,1);lock();assert.equal(G.phase,'turn');
 scene(30,[2,6,27],low);assert.equal(mine().raoshe,0);
 mine().raoshe=6;startDuel(30,1);
 Object.assign(myPindian(),pindianAdvice(mine()));assert.equal(myPindian().bonus,6);
 for(const bad of [-1,1.5,7]){myPindian().bonus=bad;revealPindian();assert.equal(G.phase,'pindian')}
 setPindianBonus(6);setPindianBonus(3.5);assert.equal(myPindian().bonus,6);
 revealPindian();assert.equal(G.pindian.results[0].total,16.5);finishPindian();
 assert.equal(mine().raoshe,6);assert.equal(G.pile.length,1);assert(!canDuel(mine(),30));
 for(const h of [tie,over]){
   scene(30,h===tie?high:over,h);const pool=all();startDuel(30,1);lock();
   assert.deepEqual(G.raoshe.queue,[0,1]);chooseRaoshe(2);assert.equal(G.phase,'raosheDiscard');
   assert.equal(mine().raoshe,0);assert.equal(G.pile.length,0);
   finishRaoshe([0,0]);assert.equal(G.phase,'raosheDiscard');finishRaoshe([3,4]);
   assert.equal(G.pile.length,3);assert.equal(mine().raoshe,1);assert.deepEqual(all(),pool);
 }
 // 应战者听牌，选择第二次让发起者摸二弃二。
 scene(30,[4,4,4],[0,1,2,3,4,5,9,10,11,18,19,20,27]);
 startDuel(30,1);G.pindian.picks[1]={indices:[3,4,5],boost:[]};
 lock();chooseRaoshe(2);finishRaoshe([3,4]);
 assert.equal(G.phase,'raosheDiscard');assert.equal(mine().raoshe,0);finishRaoshe([0,1]);
 assert.equal(mine().raoshe,1);assert.equal(G.pile.length,4);
 for(const mode of [0,1,2]){
   scene(30,[...low,...seq(8)],high,mode);mine().melds=[{type:'杠',tiles:[30,30,30,30]}];
   mine().shown=[0];mine().raoshe=6;const pool=all();
   startDuel(30,1);lock();chooseRaoshe(1);
   assert.equal(mine().raoshe,0);assert.equal(mine().melds.length,0);assert.equal(mine().hand.length,14);
   assert.equal(G.pile.length,16);assert.deepEqual(mine().shown,[]);assert.deepEqual(all(),pool);
 }
 for(const hp of [4,1,.5])for(const more of [false,true]){
   scene(30,low,high,3,more);mine().raoshe=6;mine().hp=hp;startDuel(30,1);lock();chooseRaoshe(1);
   assert.equal(mine().raoshe,0);assert.equal(mine().hp,Math.max(0,hp-1));
   if(hp>1)assert.equal(G.phase,'turn');
   else if(more){assert.equal(G.cur,1);assert.equal(G.phase,'draw')}
   else{assert.equal(G.phase,'end');assert(G.battle.final);assert.equal(G.ps[1].victories,0)}
 }
 scene(30,low,high);G.deck=[1];startDuel(30,1);lock();chooseRaoshe(2);
 assert.equal(G.phase,'end');assert(!G.raoshe);assert.equal(G.deck.length,1);
 // 每种组合分别让玩家和电脑应战，三种增益都应把应战方调到 16.5。
 for(const id of [28,29,30])for(const attacker of [28,29,30])for(const defender of [0,1]){
   if(id===attacker)continue;
   const ids=defender?[attacker,id]:[id,attacker];
   init(ids[0],[...ids,null,null],0,{id:-1},1-defender);fromWall();
   actor().hand=[7,4,0];actor().raoshe=0;
   const p=G.ps[defender];
   p.hand=({28:[8,5,0],29:[8,7,27],30:[8,5,27]})[id];p.raoshe=1;
   const cues=[];
   skillCue=(player,skill)=>cues.push([G.ps.indexOf(player),skill,G.phase]);
   startDuel(attacker,defender);
   for(const j of seq(3))selectPindian(j);
   if(!defender){
     if(id===28)selectPindian(0,true);
     if(id===29)selectPindian(0,false,true);
     if(id===30)setPindianBonus(1);
   }
   assert.deepEqual(cues,[[1-defender,attacker,'turn']]);
   revealPindian();revealPindian();
   assert.deepEqual(cues,[[1-defender,attacker,'turn'],[defender,id,'pindianReveal']]);
   skillCue=undefined;
   const result=G.pindian.results[1];
   assert.equal(result.total,16.5,JSON.stringify({id,attacker,defender,result,pick:G.pindian.picks[1]}));assert(result.won);assert.equal(p.raoshe,1);
 }
 for(const id of [29,30]){
   init(id,[id,28,null,null],0,{id:-1},1);fromWall();actor().hand=high.slice();
   mine().hand=low.slice();mine().raoshe=2;startChuhai(0);
   selectPindian(0);selectPindian(0,false,true);setPindianBonus(2);
   assert.equal(pindianScore(mine(),myPindian()).total,id===29?0:3);
   lock();assert.equal(mine().raoshe,2);assert(!G.qiaoshui);assert.equal(G.phase,'turn');
   init(6,[6,7,3,null],0,{id:-1},1);fromWall();equipExtra(actor(),id);
   const pool=all();startDuel(id,2);finishPindian();assert.equal(G.phase,'turn');
   assert(!canDuel(actor(),id));assert.deepEqual(all(),pool);
 }
 console.log('巧说、饶舌计分与主动/应战、同点双爆、连续弃补、满蓄力及淘汰、电脑副技能通过');
}
