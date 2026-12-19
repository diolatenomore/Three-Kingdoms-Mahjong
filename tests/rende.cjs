const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const html=fs.readFileSync(path.join(__dirname,'../三国雀弈.html'),'utf8');
const rules=html.slice(html.indexOf('const HERO='),html.indexOf('const ink='));
function setup(from=0,n=9,winners=[1]){
 const ids=[0,3,4,5];ids[from]=16;
 init(ids[0],ids,3,{id:-1});
 Object.assign(G,{cur:from,phase:'turn',source:'摸牌',drawn:true,last:null});
 G.ps.forEach((p,i)=>p.hand=winners.includes(i)?
   [0,1,2,3,4,5,9,10,11,18,19,20,29]:[0,2,4,6,8,10,12,14,16,18,20,22,24]);
 actor().hand.push(29);actor().rende=n;
}
function verify(){
 nextOpening=()=>({id:2});
 assert.equal(HERO[16][3],'蓄力');
 setup(0,8);gift(1,13);assert.deepEqual(G.battle.hurt,[0]);
 redeal();assert.equal(mine().rende,9);
 setup(1,0,[0]);gift(0,13);
 assert(canGiftWin());giftWin();
 assert.deepEqual(G.battle.hurt,[1]);assert.equal(G.results[0].hand.length,14);
 assert.equal(G.results[0].tile,29);assert.equal(actor().hand.length,13);
 setup(1,9,[0]);gift(0,13);acceptGift(13);
 assert.equal(G.phase,'turn');assert.equal(actor().hand.length,14);assert.equal(mine().hand.length,13);
 assert.equal(actor().rende,10);
 setup();gift(1,13);assert.equal(G.phase,'redirect');
 redirect(1);assert.equal(G.phase,'redirect');redirect(2);
 assert.deepEqual(G.battle.hurt,[2]);assert.equal(mine().rende,0);
 assert.equal(G.ps[2].hp,3);assert.equal(mine().hp,4);
 redeal();assert.equal(G.stage,2);assert.equal(mine().hand.length,13);
 setup(0,10,[1,2]);play(13);prepare();
 assert.deepEqual(redirectTargets(G.last.winners),[3]);redirect(3);
 assert.deepEqual(G.battle.hurt,[3]);assert.deepEqual(G.battle.winners,[1,2]);
 assert.equal(mine().river.at(-1),29);
 setup(0,10,[1,2,3]);play(13);prepare();
 assert.deepEqual(G.battle.hurt,[0]);assert.equal(mine().rende,10);
 redeal();assert.equal(mine().rende,10);
 setup(0,10);gift(1,13);redirect(0);assert.equal(mine().rende,10);
 setup(1,9,[0]);gift(0,13);giftWin();
 assert([2,3].includes(G.battle.hurt[0]));assert.equal(actor().rende,0);
 setup(0,10);G.ps[2].hp=G.ps[3].hp=0;gift(1,13);
 assert.deepEqual(G.battle.hurt,[0]);assert.equal(mine().rende,10);
 setup(0,0,[]);
 for(let i=1;i<=11;i++){
   mine().round++;
   G.ps[1].hand=[0,2,4,6,8,10,12,14,16,18,20,22,24];
   gift(1,13);assert.equal(mine().rende,Math.min(i,10));
 }
 // 消耗后用同一名刘备重新积攒，隔离下一小局的随机事件。
 setup();gift(1,13);redirect(2);redeal();
 G.rule=-1;G.event=null;G.cur=0;G.phase='turn';G.source='摸牌';
 G.ps[1].hand=[0,2,4,6,8,10,12,14,16,18,20,22,24];
 mine().hand.push(29);
 for(let i=1;i<=10;i++){
   mine().round++;
   G.ps[1].hand=[0,2,4,6,8,10,12,14,16,18,20,22,24];
   gift(1,13);assert.equal(mine().rende,i);
 }
 console.log('仁德规则通过');
}
new Function('assert',rules+'\n'+setup.toString()+'\n('+verify.toString()+')()')(assert);
async function ui(){
 const browser=await require('../scripts/browser.cjs')();
 try{
   const page=await browser.newPage({offline:true,hasTouch:true});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   page.setDefaultTimeout(4000);
   await page.setContent(html.replace(/\}\)\(\);\s*<\/script>/,`
     ${setup}
     window.startGift=from=>{
       clearTimeout(timer);mode=3;setup(from,from?0:9,[1-from]);render();
       if(from){gift(0,13);pump()}
     };
     window.hurt=()=>G.battle.hurt;
   })();</script>`));
   const tap=key=>page.locator('[data-do="'+key+'"]').tap();
   for(const [width,height] of [[360,740],[1366,768]]){
     await page.setViewportSize({width,height});
     await page.evaluate(()=>startGift(1));await tap('giftWin');
     assert.deepEqual(await page.evaluate(()=>hurt()),[1]);
     await page.evaluate(()=>startGift(0));await tap('tile 13');await tap('gift');await tap('target 1');
     await page.getByRole('heading',{name:'仁德 · 转移点炮'}).waitFor();
     assert.match(await page.locator('.skillbox').innerText(),/消耗 10 点蓄力/);
     await tap('target 2');assert.deepEqual(await page.evaluate(()=>hurt()),[2]);
   }
   assert.deepEqual(errors,[]);console.log('仁德触屏交互通过');
 }finally{await browser.close()}
}
ui().catch(e=>{console.error(e);process.exitCode=1});
