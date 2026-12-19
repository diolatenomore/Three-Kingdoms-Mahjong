const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const html=fs.readFileSync(path.join(__dirname,'../三国雀弈.html'),'utf8');
const rules=html.slice(html.indexOf('const HERO='),html.indexOf('const ink='));
new Function('assert',rules+'\n('+check.toString()+')()')(assert);

function check(){
 const rest=[27,27,27,28,28,28,29,29,29,30,30];
 for(const extra of [false,true])for(const suit of [0,1,2]){
   init(18,[extra?6:18,3,4,10]);
   const p=mine();
   if(extra)equipExtra(p,18);
   assert(!setTian(p,3));assert(setTian(p,suit));
   for(const s of [0,1,2])for(const n of seq(5)){
     const a=[0,2,4].map(t=>t+9*s+n);
     p.hand=a;
     assert.equal(publicGroups(p).length,s===suit?1:0);
     assert.equal(!!winning(p,a.concat(rest)),s===suit);
     assert.equal(shanten(p,a.concat(rest))===-1,s===suit);
     p.hand=a.slice(0,2);
     G.last={from:3,t:a[2]};
     assert.equal(options(0).some(o=>o.type==='吃'),s===suit);
   }
   p.hand=[0,1,2];assert.equal(publicGroups(p).length,1);
 }
 // 庄家在 begin 后选，非庄家在 begin 前选。切换不撤销已亮出的牌组。
 for(const dealer of [false,true]){
   init(18,[18,3,4,10]);
   const p=mine();p.round=0;
   if(dealer)begin(0);
   assert(setTian(p,0));
   for(let turn=1;turn<=11;turn++){
     if(!dealer||turn>1)begin(0);
     assert(!canSwitchTian(p));fromWall();
     const ready=turn===6||turn===11;
     assert.equal(canSwitchTian(p),ready);
     assert(!setTian(p,p.tian.suit));
     if(turn===6){
       p.hand=[0,2,4,...rest];assert(openGroup(0));
     }
     assert.equal(setTian(p,(p.tian.suit+1)%3),ready);
     if(ready){assert.equal(p.tian.wait,5);assert(winning(p,rest))}
     const wait=p.tian.wait;
     fromWall('杠后补牌');begin(1);assert.equal(p.tian.wait,wait);
   }
 }
 init(0,[0,18,3,10],3);
 const bot=G.ps[1];
 assert(bot.tian);bot.tian={suit:0,wait:1};begin(1);fromWall();
 bot.hand=[9,11,13,...rest];botTurn(bot);
 assert.equal(bot.tian.suit,1);assert.equal(bot.tian.wait,5);
 assert.equal(G.results[0].i,1);
 nextOpening=()=>({id:2});redeal();
 assert.equal(bot.tian.wait,4);assert.equal(bot.tian.suit,1);
 skillSwap();assert.equal(G.ps[3].tian.wait,4);skillSwap();
 assert.equal(bot.tian.wait,4);

 // 按区间中点枚举，验证实际抽签权重，不依赖随机试验误差。
 const random=Math.random;
 function weights(list){
   const hits=[0,0,0,0];
   for(let i=0;i<60;i++){
     Math.random=()=>(i+.5)/60;
     hits[chooseTarget(list)]++;
   }
   Math.random=random;return hits;
 }
 init(0,[0,10,3,13],3);G.cur=1;
 mine().melds=Array(4).fill({tiles:[1,1,1]});
 assert.deepEqual(weights(),[12,0,24,24]);
 G.effects[23]=1;assert.deepEqual(weights(),[12,0,24,24]);
 G.ps[2].hand=[];assert.deepEqual(weights(raidTargets()),[20,0,0,40]);
 G.ps[3].hp=0;assert.deepEqual(weights(),[20,0,40,0]);
 assert.deepEqual(weights(raidTargets()),[60,0,0,0]);
 mine().hp=0;G.ps[3].hp=1;assert.deepEqual(weights(),[0,0,30,30]);

 for(const n of [4,3,2])for(const len of [1,2,n+1,6]){
   init(0,[0,5,3,10],3);
   for(let i=n;i<4;i++)G.ps[i].hp=0;
   G.deck=seq(len);begin(1);
   const k=n+1,seen=[];
   valueDraw=(_,t)=>{seen.push(t);return t};
   stars(seq(k+1));assert.deepEqual(G.deck,seq(len));
   botDraw(actor());
   if(len<k){
     assert.equal(G.phase,'end');assert.match(G.reason,/观星.*流局/);
     assert.deepEqual(seen,[]);assert.deepEqual(G.battle.hurt,[]);continue;
   }
   assert.deepEqual(seen,seq(k));assert.equal(actor().hand.at(-1),k-1);
   assert.deepEqual(G.deck.slice(k-1),seq(len).slice(k));
 }
 init(5,[5,3,4,10],3);
 G.deck=[0,0,1,2,3,...seq(20)];begin(0);
 startStars();stars([1,0,2,3,4]);begin(0);assert.equal(starCount(),5);
 startStars();stars([1,2,0,3,4]);G.ps[3].hp=0;begin(0);
 assert.equal(starCount(),1);fromWall();begin(0);
 assert.equal(starCount(),4);
 startStars();stars([1,2,3,0]);begin(0);
 assert.equal(starCount(),0);assert(!drawOptions(actor()));assert(!startStars());
 fromWall();begin(0);assert.equal(starCount(),4);
 G.deck=seq(8);startStars();stars([1,0,2,3]);begin(0);
 G.deck=seq(2);assert(startStars());stars([0,1]);assert.equal(G.deck.length,1);
 begin(0);assert.equal(starCount(),4);
 console.log('天香单色判型、首次与后续冷却、AI 切换、血战续局、目标权重及观星范围通过');
}

async function ui(){
 const browser=await require('../scripts/browser.cjs')();
 try{
   const page=await browser.newPage({offline:true,hasTouch:true,reducedMotion:'reduce'});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(4000);
   await page.setContent(html.replace(/\}\)\(\);\s*<\/script>/,`
     window.startTest=n=>{
       clearTimeout(timer);hideDialog();groupTipSeen=pileTipSeen=true;mode=3;
       const id=n?5:18;init(id,[id,3,4,10],3);
       if(n)for(let i=n;i<4;i++)G.ps[i].hp=0;
       G.dealer=0;mine().round=0;G.deck=seq(20);begin(0);pump();
     };
     window.nextTurn=()=>{mine().hand.pop();begin(0);pump()};
     window.snap=()=>({tian:mine().tian,order:G.order,last:mine().hand.at(-1)});
   })();</script>`));
   const btn=k=>page.locator('[data-do="'+k+'"]');
   const state=()=>page.evaluate(()=>snap());
   for(const [width,height] of [[1366,768],[320,568],[844,390]]){
     await page.setViewportSize({width,height});
     await page.evaluate(()=>startTest(0));
     assert.equal(await page.locator('.maps button').count(),3);
     await btn('tian 0').tap();
     for(let i=5;i>0;i--){
       assert.equal((await state()).tian.wait,i);
       assert(await btn('switchTian').isDisabled());
       await page.evaluate(()=>nextTurn());
     }
     await btn('switchTian').tap();assert(await btn('tian 0').isDisabled());
     await btn('cancelTian').tap();assert.equal((await state()).tian.wait,0);
     await btn('switchTian').tap();await btn('tian 2').tap();
     assert.equal((await state()).tian.suit,2);assert(await btn('switchTian').isDisabled());
     for(const n of [3,2]){
       await page.evaluate(n=>startTest(n),n);await btn('before').tap();
       const tiles=page.locator('.starTile');
       assert.equal(await tiles.count(),n+1);
       await tiles.first().press('ArrowRight');
       assert.equal(await page.locator('#starHint').innerText(),'下回合少看 2 张');
       await btn('resetOrder').tap();
       assert.equal(await page.locator('#starHint').innerText(),'下回合不减张');
       assert.deepEqual((await state()).order,Array.from({length:n+1},(_,i)=>i));
       await tiles.first().press('ArrowRight');await btn('confirmStars').tap();
       assert.equal((await state()).last,1);
       await page.evaluate(()=>nextTurn());await btn('before').tap();
       assert.equal(await tiles.count(),n-1);
     }
     console.log(width,height,'天香选色、冷却、取消、切换与血战观星通过');
   }
   assert.deepEqual(errors,[]);
 }finally{await browser.close()}
}
ui().catch(e=>{console.error(e);process.exitCode=1});
