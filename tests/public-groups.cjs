// 直接测试离线成品内的规则，不依赖本机拆分源码或浏览器。
const fs=require('node:fs'),assert=require('node:assert/strict');
const html=fs.readFileSync(require('node:path').join(__dirname,'../三国雀弈.html'),'utf8');
const rules=html.slice(html.indexOf('const HERO='),html.indexOf('const ink='));
new Function('assert',rules+'\n('+test.toString()+')()')(assert);

function test(){
 const rest=[3,4,5,12,13,14,21,22,23,30,30];
 const cues=[],calls=[];
 actionCue=(word,ps)=>calls.push([word,...ps.map(identity)]);
 function boot(id,hand){
   init(id,[id,3,4,10]);
   G.cur=0;G.phase='turn';G.source='摸牌';G.ai=[];
   const p=mine();p.hand=hand.slice();
   if(id===1)p.map=[0,1];
   if(id===18)setTian(p,suitIndex(hand[0]));
   skillCue=(_,id)=>cues.push(id);cues.length=0;calls.length=0;
   return p;
 }
 function claim(t,from=3){
   G.cur=from;G.last={t,from};G.ps[from].river=[t];G.phase='react';
   return options(0).filter(o=>['吃','碰'].includes(o.type));
 }
 for(const [id,type,tiles] of [
   [6,'吃',[7,8,0]],[6,'吃',[8,0,1]],[18,'吃',[9,11,13]],[17,'吃',[27,29,30]],
   [7,'碰',[4,4,13]],[7,'碰',[13,22,22]],[7,'碰',[4,13,22]],[19,'碰',[31,32,33]],[19,'碰',[32,32,33]],
   [1,'吃',[0,10,11]],[1,'碰',[2,11,11]]
 ]){
   const sorted=copySort(tiles);
   let p=boot(id,tiles.concat(rest));
   const index=openChoices(p).findIndex(m=>m.tiles.join()===sorted.join());
   assert.deepEqual(cues,[]);assert.deepEqual(calls,[]);
   assert(openGroup(index),HERO[id][0]);
   assert.deepEqual(calls,[['亮牌',id]]);
   assert.deepEqual(cues,[id]);assert.deepEqual(p.hand,rest);
   assert.equal(p.melds[0].type,type==='吃'?'明顺':'明刻');
   p.id=0;p.map=null;
   assert(winning(p),'失去技能后保留面子');
   for(let j=0;j<3;j++){
     const need=without(tiles,j);
     p=boot(id,need.concat(26));
     if(type==='吃')assert.equal(claim(tiles[j],2).length,0);
     const choices=claim(tiles[j],type==='吃'?3:2);
     assert.equal(choices.length,1,HERO[id][0]);
     assert.equal(choices[0].type,type);assert.deepEqual(choices[0].need,copySort(need));
     assert.deepEqual(cues,[]);assert.deepEqual(calls,[]);resolveClaim(choices[0]);
     assert.deepEqual(calls,[[type,id]]);
     assert.deepEqual(cues,[id]);assert.deepEqual(p.melds[0].tiles,sorted);
     assert.deepEqual(p.hand,[26]);assert.equal(G.source,'副露');
     G.source='摸牌';p.hand=sorted;assert.equal(kongs(p).length,0);
   }
 }
 // 武圣可以补数牌、字牌刻子和雀头，七对和十三幺也使用同一套赖子规则。
 for(const hand of [
   [...rest,0,1,31], [...rest,27,27,31], [...rest,32,31,31],
   [...rest.slice(0,9),0,1,2,33,31],
   [0,0,4,4,9,9,15,15,20,20,27,27,33,31],
   [0,8,9,17,18,26,27,28,29,30,31,31,32,0]
 ]){
   const guan=boot(2,hand);
   assert.equal(shanten(guan),-1);
   assert.equal(shanten(guan,hand.slice(0,-1)),0);
   assert(winning(guan));
   assert(winning(guan,hand,true));
   guan.id=0;
   assert.equal(winning(guan),null);
   guan.extra=2;
   assert(winning(guan));
 }
 for(const tiles of [[0,1,31],[3,3,31],[31,31,6],[27,27,31]]){
   const p=boot(2,tiles);
   assert.equal(openChoices(p).length,0);
   assert(winning(p,tiles.concat(rest)));
   for(let i=0;i<3;i++){
     p.hand=without(tiles,i);assert.deepEqual(claim(tiles[i]),[]);
   }
 }
 let p=boot(2,[31,31,31]);assert.equal(openChoices(p).length,1);
 p.hand.pop();assert.equal(claim(31)[0].type,'碰');
 p=boot(19,[31,31,32,33]);assert.equal(claim(33).length,4);
 p=boot(6,[7,8,0]);G.rule=0;G.value=0;assert.deepEqual(openChoices(p),[]);
 p.hand.pop();assert.deepEqual(claim(0),[]);
 G.rule=2;assert.deepEqual(claim(0),[]);
 G.rule=1;assert.equal(claim(0,2)[0].type,'吃');
 G.rule=-1;G.effects[23]=2;assert.deepEqual(claim(0),[]);assert.equal(claim(0,1)[0].type,'吃');
 p=boot(0,[7,8,0]);assert.deepEqual(openChoices(p),[]);
 p=boot(7,[0,0,9,...rest]);assert(winning(p));assert.equal(shanten(p),-1);
 assert(!winning(p,[0,9,3,4,5,12,13,14,21,22,23,30,30,30]));
 boot(0,[]);G.cur=1;G.ps[1].id=6;G.ps[1].hand=[7,8,0,16,17,9,25,26,18,3,5,30,30,31];
 protectHand(G.ps[1]);assert.deepEqual(G.ps[1].melds[0].tiles,[0,7,8]);
 assert.deepEqual(calls,[['亮牌',3]]); // 武将为周瑜，借用铁骑。
 p=boot(0,[0,9,18]);p.extra=7;assert(openGroup(0));
 delete p.extra;assert(winning(p,rest));
 p=boot(0,[0,1,20]);G.alias=[20,2];assert.deepEqual(openChoices(p),[]);
 p=boot(1,[7,17,9]);p.extra=6;assert(openGroup(0));assert.deepEqual(cues,[1,6]);
 p=boot(2,[0,1,31]);p.extra=18;assert.deepEqual(openChoices(p),[]);
 assert.equal(openGroup(0),false);finish([],'荒牌流局');assert.deepEqual(calls,[]);
 p=boot(8,[0,1,2,...rest]);assert(openGroup(0));
 assert.equal(G.effect.text,'咆哮');assert.deepEqual(calls,[['亮牌',8]]);
 p=boot(13,[0,1,2,...rest]);assert(winning(p));assert.deepEqual(calls,[]);
 selfWin();assert.deepEqual(calls,[['胡',13]]);
 for(const rob of [false,true]){
   p=boot(17,[0,1,2,...rest.slice(0,-1)]);
   G.ps[1].hand=[6,7,8,9,10,11,18,19,20,27,27,27,30];
   G.cur=3;G.last={from:3,t:30,rob};G.ai=[{type:'胡',i:1}];
   resolveClaim(options(0).find(o=>o.type==='胡'));
   assert.deepEqual(calls,[['胡',17,3]]);assert(G.results.every(r=>r.win));
 }
 p=boot(0,[2,2,2,...rest.slice(0,-1)]);claim(2);
 resolveClaim(options(0).find(o=>o.type==='杠'));assert.deepEqual(calls,[]);
 // 三分天下检查整组实体牌，包括手中用于特殊吃碰的禁色牌。
 for(const mode of [1,2])for(const war of [false,true]){
   p=boot(1,[5,15,16,9,10,11,18,19,20,21,22,23,30,30]);
   G.mode=mode;G.war=war;G.rule=0;G.value=0;
   assert(openGroup(openChoices(p).findIndex(m=>m.tiles.join()==='5,15,16')));
   assert.deepEqual(p.melds[0].converted,[14,15,16]);assert(winning(p));
   assert.deepEqual(p.melds[0].tiles,[5,15,16]);
   for(const [id,tiles] of [[0,[0,1,2]],[0,[2,2,2]],[6,[7,8,0]],[18,[0,2,4]],
                           [7,[0,9,18]],[1,[0,10,11]],[1,[0,9,9]]]){
     for(let i=0;i<3;i++){
       boot(id,without(tiles,i));G.mode=mode;G.war=war;
       assert(claim(tiles[i]).length);
       G.rule=0;G.value=0;
       assert.deepEqual(claim(tiles[i]),[],modes[mode]+who(mine())+faces(tiles));
     }
   }
   p=boot(0,[0,9,18]);G.mode=mode;G.war=war;G.rule=0;G.value=0;p.extra=7;
   assert.deepEqual(claim(9).map(o=>o.need),[[9,18]]);
   delete p.extra;assert.deepEqual(claim(9),[]);
   G.ps[1].id=7;G.ps[1].hand=[0,18];assert.deepEqual(options(1),[]);
   p.hand=[9,10,0];assert.equal(claim(11)[0].type,'吃');
   p.hand=[0,0,0];claim(0);
   assert.deepEqual(options(0).map(o=>o.type),war?['杠']:[]);
   p.melds=[{type:'碰',tiles:[0,0,0]}];
   assert.equal(!!winning(p,[9,10,11,12,13,14,18,19,20,30,30]),war);
 }
 // 暗杠不丢失本回合摸后技能，也不重置已用次数。
 const hand=[0,0,0,0,9,9,9,9,18,19,20,27,27,27];
 for(const [id,can] of [[0,canSwap],[3,canBluff],[12,canSwap],[16,canGift],[11,p=>canChain(p,27)]]){
   p=boot(id,hand);p.charge=2;G.deck=[30,31,32,33];
   assert(can(p));
   for(let j=0;j<2;j++){
     kong(kongs(p)[0]);
     assert.equal(G.source,'杠后补牌');
     assert(can(p),HERO[id][2]);
   }
 }
 p=boot(11,hand);G.source='连营';kong(kongs(p)[0]);assert(canChain(p,27));
 p=boot(0,hand);p.extra=3;swap([13]);kong(kongs(p)[0]);
 assert(!canSwap(p));assert(canBluff(p));
 p=boot(0,hand.slice(1));claim(0);resolveClaim(options(0).find(o=>o.type==='杠'));
 assert(!canSwap(p));kong(kongs(p)[0]);assert(!canSwap(p));
 p=boot(0,[0,0,0,0,...rest.slice(0,-1)]);G.deck=[30,31];
 kong(kongs(p)[0]);assert(winning(p));selfWin();assert.equal(G.reason,'杠上开花');
 console.log('特殊顺刻、响应方向、实体扣牌、语音、武圣限制、双技能、禁色吃碰和暗杠后技能检查通过');
}
