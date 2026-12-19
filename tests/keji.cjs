const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const html=fs.readFileSync(path.join(__dirname,'../三国雀弈.html'),'utf8');
const rules=html.slice(html.indexOf('const HERO='),html.indexOf('const ink='));
function setup(points=5,seat=0){
 const ids=[12,16,3,5];
 if(seat)[ids[0],ids[seat]]=[ids[seat],ids[0]];
 init(ids[0],ids,3,{id:-1});
 Object.assign(G,{cur:seat,phase:'turn',source:'摸牌',drawn:true,deck:[22,22,23,24,25,26,27,28,29,30]});
 Object.assign(actor(),{round:1,charge:points,hand:[0,1,2,3,4,5,6,7,8,9,10,11,12,13]});
 return actor();
}
function verify(){
 nextOpening=()=>({id:2});
 let p=setup(0);
 assert(!canSwap(p));startKeji(0);startKeji(1);assert.equal(G.phase,'turn');
 play(0);assert.equal(p.charge,1);
 p=setup(2);startKeji(3);assert.equal(G.phase,'turn');assert.equal(p.charge,2);
 p=setup(5);play(0);assert.equal(p.charge,5);
 p=setup(4);p.broke=true;play(0);assert.equal(p.charge,4);
 for(let cost=1;cost<=5;cost++){
   p=setup();
   for(const x of [-1,0,0.5,NaN,6])startKeji(x);
   assert.equal(G.phase,'turn');assert.equal(p.charge,5);
   const original=G.deck.slice(),full=copySort(p.hand.concat(G.deck));
   p.extra=16;p.rende=7;
   startKeji(cost);startKeji(1);
   assert.equal(p.charge,5-cost);assert.equal(G.order.length,1+cost);
   swapKeji(0,1);resetKeji();assert.equal(p.charge,5-cost);
   G.order.reverse();finishKeji();
   assert.deepEqual(G.deck,original.slice(0,1+cost).reverse().concat(original.slice(1+cost)));
   assert(!canSwap(p));assert(canGift(p));assert.equal(p.rende,7);
   assert.deepEqual(copySort(p.hand.concat(G.deck)),full);
 }
 p=setup(3);equipExtra(p,16);p.rende=9;
 G.ps[1].hand=[0,2,4,6,8,10,12,14,16,18,20,22,24];
 gift(1,13);assert.equal(p.rende,10);assert(canSwap(p));
 startKeji(1);finishKeji();assert.equal(p.charge,2);assert.equal(p.rende,10);
 assert(!canGift(p));assert(!canSwap(p));
 p=setup();p.shown=[6,11];const full=copySort(G.deck.concat(p.hand));
 startKeji(2);swapKeji(0,6);swapKeji(0,11);swapKeji(2,11);finishKeji();
 assert.deepEqual(G.deck,[11,22,6,24,25,26,27,28,29,30]);assert.deepEqual(p.shown,[]);
 assert.deepEqual(copySort(G.deck.concat(p.hand)),full);
 assert.equal(p.charge,3);assert.equal(G.received.size,2);
 for(let n=0;n<=8;n++){
   p=setup();G.deck.length=n;
   assert(canSwap(p));assert.equal(kejiLimit(p),5);
   startKeji(5);assert.equal(p.charge,0);
   if(n<6){assert.equal(G.phase,'end');assert.equal(G.battle.winners.length,0);assert(!G.keji)}
   else{assert.equal(G.order.length,6);finishKeji();assert.equal(G.phase,'turn')}
 }
 // 血战流局、临时封印和技能互换均应保留原武将的点数。
 p=setup(3);G.ps[1].rende=8;
 nextOpening=()=>({id:4});finish([],'流局');redeal();assert.equal(p.id,-1);
 nextOpening=()=>({id:2});finish([],'流局');redeal();
 assert.equal(p.id,12);assert.equal(p.charge,3);assert.equal(G.ps[1].rende,8);
 G.effects[10]=Infinity;skillSwap();G.ps[2].charge--;G.ps[3].rende++;
 finish([],'流局');redeal();assert.equal(p.charge,2);assert.equal(G.ps[1].rende,9);
 p=setup(3);G.ps[1].rende=7;play(0);finish([1],'点炮');redeal();
 assert.equal(p.charge,4);assert.equal(G.ps[1].rende,7);
 init(12,[12,16,3,5],3);assert.equal(mine().charge,0);assert.equal(G.ps[1].rende,0);
 for(let points=0;points<=5;points++){
   p=setup(points,1);p.hand=[0,2,4,6,8,10,12,14,16,18,20,22,24,30];
   const cards=copySort(p.hand.concat(G.deck));
   botTurn(p);assert(!G.keji);assert.equal(G.log.some(s=>s.includes('发动「克己」')),points>0);
   assert.deepEqual(copySort(p.hand.concat(G.deck,p.river,p.melds.flatMap(m=>m.tiles))),cards);
 }
 console.log('克己消耗、重排、交换、牌量、双技能、血战续局和电脑行动通过');
}
new Function('assert',rules+'\n'+setup.toString()+'\n('+verify.toString()+')()')(assert);

async function ui(){
 const browser=await require('../scripts/browser.cjs')();
 try{
   const page=await browser.newPage({offline:true,hasTouch:true,reducedMotion:'reduce'});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(4000);
   await page.setContent(html.replace(/\}\)\(\);\s*<\/script>/,`
     ${setup}
     window.startScene=n=>{
       clearTimeout(timer);hideDialog();groupTipSeen=true;mode=3;setup(n);
       if(n===-1){mine().id=5;mine().hand.pop();G.phase='stars'}
       if(n===-2){mine().charge=4;G.deck.length=2}
       render();
     };
     window.state=()=>({order:G.order,charge:mine().charge,deck:G.deck,hand:mine().hand,phase:G.phase});
   })();</script>`));
   const session=await page.context().newCDPSession(page);
   const button=key=>page.locator('[data-do="'+key+'"]');
   const tap=key=>button(key).tap();
   const top=i=>page.locator('.starTile').nth(i),hand=i=>page.locator('.handtile').nth(i);
   const state=()=>page.evaluate(()=>window.state());
   const start=n=>page.evaluate(n=>startScene(n),n);
   const center=async el=>{const b=await el.boundingBox();return {x:b.x+b.width/2,y:b.y+b.height/2}};
   async function drag(a,b,touch){
     const from=await center(a),to=await center(b);
     if(touch){
       const send=(type,...touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints});
       await send('touchStart',from);await send('touchMove',to);await send('touchEnd');
     }else{
       await page.mouse.move(from.x,from.y);await page.mouse.down();
       await page.mouse.move(to.x,to.y,{steps:6});await page.mouse.up();
     }
   }
   for(const [width,height] of [[1366,768],[320,568],[360,740],[844,390]]){
     await page.setViewportSize({width,height});
     await start(0);assert.equal(await button('swap').count(),0);
     await start(5);await tap('swap');await tap('cancelSwap');assert.equal((await state()).charge,5);
     await tap('swap');assert.equal(await page.locator('.starTile').count(),0);
     await tap('startKeji 5');assert.equal((await state()).charge,0);
     assert.equal(await page.locator('.starTile').count(),6);
     assert(await page.locator('.skillbox .scroll').evaluate(el=>el.scrollWidth<=el.clientWidth+1&&el.scrollHeight<=el.clientHeight+1));
     await drag(top(5),top(0),width<1000);
     assert.deepEqual((await state()).order,[5,0,1,2,3,4]);
     await drag(top(0),hand(13),width<1000);
     assert.equal((await state()).order[0],19);
     assert.equal(await hand(13).locator('.tile').getAttribute('data-t'),'26');
     await drag(hand(0),top(2),width<1000);assert.equal((await state()).order[2],6);
     await tap('resetKeji');assert.equal((await state()).charge,0);
     assert.deepEqual((await state()).order,[0,1,2,3,4,5]);
     await top(2).tap();await hand(3).tap();assert.equal((await state()).order[2],9);
     await top(2).press('ArrowLeft');await tap('finishKeji');
     const result=await state();
     assert.deepEqual(result.deck,[22,3,22,24,25,26,27,28,29,30]);
     assert.equal(result.hand.at(-1),23);assert.equal(result.phase,'turn');
     await start(3);await tap('swap');assert.equal(await button('startKeji 4').count(),0);
     await tap('startKeji 1');assert.equal((await state()).charge,2);
     assert.equal(await page.locator('.starTile').count(),2);
     await drag(top(1),top(0),width<1000);assert.deepEqual((await state()).order,[1,0]);await tap('finishKeji');
     assert.deepEqual((await state()).deck.slice(0,5),[22,22,23,24,25]);
     assert.equal(await button('swap').count(),0);
     await start(-1);await drag(top(4),top(0),width<1000);await tap('confirmStars');
     assert.equal((await state()).hand.at(-1),25);
     await start(-2);await tap('swap');await tap('startKeji 3');
     assert.equal((await state()).phase,'end');assert.equal((await state()).charge,1);
     assert.match(await page.locator('.warResult .settled').innerText(),/克己.*流局/);
     await tap('redeal');assert.equal((await state()).phase,'announce');
     console.log(width,height,'克己拖动、点选、键盘、重置及观星通过');
   }
   assert.deepEqual(errors,[]);
 }finally{await browser.close()}
}
ui().catch(e=>{console.error(e);process.exitCode=1});
