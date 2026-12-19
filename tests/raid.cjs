const fs=require('node:fs'),assert=require('node:assert/strict');
const html=fs.readFileSync(require('node:path').join(__dirname,'../三国雀弈.html'),'utf8');
const src=html.replace(/\}\)\(\);\s*<\/script>/,`
window.setupRaid=(bot=false)=>{
 clearTimeout(timer);hideDialog();clearAction();stopVoice();mode=0;
 init(10,bot?[0,10,4,6]:[10,0,4,6]);begin(bot?1:0);
 if(bot){G.ps[2].hp=G.ps[3].hp=0;botDraw(actor())}
 else pump();
};
window.ready=()=>!moving;
window.raidReadyHand=(bot=false)=>{
 clearTimeout(timer);hideDialog();clearAction();stopVoice();mode=3;
 init(10,bot?[0,10,4,6]:[10,0,4,6],3,{id:2});
 begin(bot?1:0);
 actor().hand=[0,1,2,3,4,5,9,10,11,18,19,20,30];
 const target=bot?0:2;
 G.ps[target].hand=[30,1,2,3,4,5,6,7,8,9,10,11,12];
 const deck=G.deck.slice();
 const random=Math.random;
 try{Math.random=()=>0;raid(target)}finally{Math.random=random}
 pump();
 return deck;
};
window.raidResult=()=>({phase:G.phase,reason:G.reason,from:G.last?.from,deck:G.deck,
 hands:G.ps.map(p=>p.hand),hp:G.ps.map(p=>p.hp),result:G.results?.[0]});
window.snapshot=()=>({hands:G.ps.map(p=>p.hand),deck:G.deck,phase:G.phase,used:cooldown(actor()),normal:G.normalDraw,target:G.target});
})();</script>`);
(async()=>{
 const browser=await require('../scripts/browser.cjs')();
 try{
   const page=await browser.newPage({offline:true,hasTouch:true});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(4500);
   await page.setContent(src);
   const state=()=>page.evaluate(()=>snapshot());
   const button=key=>page.locator('[data-do="'+key+'"]');
   const tap=async key=>{await page.waitForFunction(()=>ready());await button(key).tap()};
   const sorted=a=>a.slice().sort((a,b)=>a-b);
   for(const [width,height,j] of [[1366,768,13],[360,740,0]]){
     await page.setViewportSize({width,height});await page.evaluate(()=>setupRaid());
     const start=await state();
     await tap('before');await tap('raidCancel');assert.deepEqual(await state(),start);
     await tap('before');await tap('target 2');
     await page.locator('.handtile.taken').waitFor();
     const mid=await state();
     assert.equal(mid.phase,'return');assert.equal(mid.target,2);
     assert.deepEqual(mid.hands.map(a=>a.length),[14,13,12,13]);
     assert.deepEqual(mid.deck,start.deck);
     assert.deepEqual(sorted(mid.hands[2].concat(mid.hands[0][13])),start.hands[2]);
     assert(await button('returnConfirm').isDisabled());
     await tap('tile '+j);await tap('returnConfirm');
     await button('play').waitFor();
     const end=await state();
     assert.equal(end.phase,'turn');assert.equal(end.used,1);assert(end.normal);
     assert.deepEqual(end.deck,start.deck.slice(1));
     const [returned]=mid.hands[0].splice(j,1);
     mid.hands[2]=sorted(mid.hands[2].concat(returned));
     mid.hands[0]=sorted(mid.hands[0]).concat(start.deck[0]);
     assert.deepEqual(end.hands,mid.hands);
   }
   await page.evaluate(()=>setupRaid(true));
   const bot=await state();
   assert.equal(bot.phase,'turn');assert.equal(bot.used,1);assert(bot.normal);
   assert.deepEqual(bot.hands.map(a=>a.length),[13,14,13,13]);
   for(const ai of [false,true]){
     const deck=await page.evaluate(ai=>raidReadyHand(ai),ai);
     if(!ai){await button('returnConfirm').waitFor();await tap('raidWin')}
     const r=await page.evaluate(()=>raidResult()),target=ai?0:2;
     assert.equal(r.phase,'end');assert.match(r.reason,/点炮/);
     assert.equal(r.from,target);assert.equal(r.hp[target],3);
     assert.equal(r.result.i,ai?1:0);assert(r.result.win);
     assert.equal(r.result.hand.length,14);assert.equal(r.result.tile,30);
     assert.deepEqual(r.hands[target],sorted([1,2,3,4,5,6,7,8,9,10,11,12,deck[0]]));
     assert.deepEqual(r.deck,deck.slice(1));
   }
   assert.deepEqual(errors,[]);
   console.log('突袭取消、单目标抽还、归还原牌、正常摸牌和电脑发动通过');
 }finally{await browser.close()}
})();
