const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const html=fs.readFileSync(path.join(__dirname,'../三国雀弈.html'),'utf8');
const src=html.replace(/\}\)\(\);\s*<\/script>/,()=>`
 window.scene=(id,mode=0,defend=false)=>{
   clearTimeout(timer);hideDialog();stopVoice();clearAction();groupTipSeen=pileTipSeen=pindianTipSeen=true;
   init(id,[id,defend?30:6,null,null],mode,{id:-1},defend?1:0);fromWall();
   actor().hand=[8,7,27,1,2,3,5,7,10,20,11,23,27,31];
   if(id===30||defend){actor().hand[0]=1;actor().raoshe=6}
   G.ps[defend?0:1].hand=[8,6,28,0,1,3,5,7,10,11,20,23,31];
   if(mode)actor().hp=1;
   if(defend)startDuel(30,0);
   pump();
 };
 window.watchDuel=()=>{
   clearTimeout(timer);hideDialog();stopVoice();clearAction();speed=4;
   init(6,[6,29,28,null],0,{id:-1},1);fromWall();
   actor().hand=[0,1,2];G.ps[2].hand=[8,5,0];
   startDuel(29,2);pump();
   return shownVoice?.id;
 };
 window.state=()=>({phase:G.phase,n:mine().hand.length,pile:G.pile.length,skill:mine().raoshe,lines:voiceClips[30].map(x=>x[0])});
 })();</script>`);
(async()=>{
 const browser=await require('../scripts/browser.cjs')();
 try{
   const page=await browser.newPage({offline:true,hasTouch:true,reducedMotion:'reduce'});
   const errors=[];page.on('pageerror',e=>errors.push(e.stack));
   page.setDefaultTimeout(4000);
   const el=k=>page.locator('[data-do="'+k+'"]').first(),tap=k=>el(k).tap();
   const state=()=>page.evaluate(()=>state());
   const pick=async key=>{
     await tap(key);await tap('target 1');
     for(let i=0;i<3;i++)await tap('tile '+i);
   };
   for(const [width,height] of [[320,568],[568,320],[390,844],[844,390],[1366,768]]){
     const snap=async key=>{if(process.env.CAPTURE)await page.screenshot({path:'test-results/debate-'+key+width+'.jpg',quality:90})};
     await page.goto('about:blank');await page.setViewportSize({width,height});await page.setContent(src);
     await tap('hero 30');await snap('wang');
     const fits=await page.evaluate(()=>{
       const rect=s=>document.querySelector(s).getBoundingClientRect();
       return rect('.scroller').bottom<=rect('.detail b').top+1&&rect('.detail p').bottom<=rect('.campaign').top+1;
     });
     assert(fits,'王朗说明不应覆盖相邻操作 '+width);
     await tap('hero 29');await snap('jian');
     await page.evaluate(()=>scene(29));
     assert.deepEqual((await state()).lines,['药，药，切克闹','一年级的小偷二年级的贼','诸葛村夫，哇啊啊啊~']);
     await tap('qiaoshui');await tap('cancelGift');await pick('qiaoshui');
     await tap('pindianReduce 0');await snap('reduce');await tap('pindianLock');await tap('pindianDone');
     const left=el('qiaoshuiTile 0 0'),right=el('qiaoshuiTile 1 1');
     const faces=()=>page.locator('.pdSwap button').evaluateAll(nodes=>nodes.map(b=>b.ariaLabel.split('获得').pop()));
     const before=await faces(),after=before.slice();
     [after[0],after[4]]=[after[4],after[0]];
     await left.dragTo(right);
     assert.deepEqual(await faces(),after);assert(await el('qiaoshuiDone').isEnabled());
     const client=await page.context().newCDPSession(page);
     for(const [type,node] of [['touchStart',right],['touchMove',left],['touchEnd',null]]){
       const box=await node?.boundingBox();
       await client.send('Input.dispatchTouchEvent',{type,touchPoints:box?[{x:box.x+box.width/2,y:box.y+box.height/2}]:[]});
     }
     await client.detach();
     assert.equal(await page.evaluate(()=>window.getSelection().toString()),'');
     assert.equal(await right.evaluate(node=>getComputedStyle(node.lastElementChild||node).userSelect),'none');
     assert.deepEqual(await faces(),before);assert(await el('qiaoshuiDone').isDisabled());
     await tap('qiaoshuiTile 0 0');assert.equal(await left.getAttribute('aria-pressed'),'true');assert(await el('qiaoshuiDone').isDisabled());
     await tap('qiaoshuiTile 1 1');await snap('swap');await tap('qiaoshuiDone');
     assert.equal((await state()).phase,'turn');assert.equal(await el('qiaoshui').count(),0);
     await page.evaluate(()=>scene(30));await pick('raoshe');
     await tap('pindianBonus 6');await snap('bonus');await tap('pindianBonus 0');await tap('pindianLock');
     await tap('pindianDone');await snap('choice');await tap('raosheChoice 2');
     assert.equal((await state()).n,16);await tap('tile 14');assert(await el('raosheDiscardConfirm').isDisabled());
     await tap('tile 15');await snap('discard');await tap('raosheDiscardConfirm');
     assert.equal((await state()).skill,0);assert.equal((await state()).n,14);
     await page.evaluate(()=>scene(30,3));await pick('raoshe');await tap('pindianLock');await tap('pindianDone');await tap('raosheChoice 1');
     assert.equal((await state()).phase,'end');assert(await page.locator('[aria-label="血战结算"]').isVisible());
     assert.equal(await el('redeal').count(),0);
     await page.evaluate(()=>scene(29,0,true));await tap('pindianHint');await tap('pindianLock');await tap('pindianDone');
     await tap('raosheChoice 1');assert.equal((await state()).phase,'turn');
     console.log(width,height,'通过');
   }
   assert.equal(await page.evaluate(()=>watchDuel()),28);
   await page.waitForTimeout(1100);
   assert.equal((await state()).phase,'pindianReveal');
   await tap('pindianDone');
   assert.notEqual((await state()).phase,'pindianReveal');
   assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
