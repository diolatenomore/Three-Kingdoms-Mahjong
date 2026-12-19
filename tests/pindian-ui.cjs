const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const html=fs.readFileSync(path.join(__dirname,'../三国雀弈.html'),'utf8');
const src=html.replace(/\}\)\(\);\s*<\/script>/,()=>`
 window.scene=(seat=0)=>{
   clearTimeout(timer);hideDialog();stopVoice();clearAction();groupTipSeen=pileTipSeen=true;
   init(seat?6:28,seat?[6,28,3,7]:[28,6,3,7],0,{id:-1},seat);
   fromWall();actor().hand=[4,13,22,8,8,8,2,2,1,10,21,30,31,33];
   G.ps[seat===1?0:1].hand=[0,1,2,9,10,11,18,19,20,27,30,31,33];
   G.deck=[2,27,31,28,32,30];
   if(seat)startChuhai(0);
   pump();
 };
 window.counter=()=>{
   scene(1);
   mine().hand=[8,6,27];
   pump();
 };
 window.spectate=()=>{
   pindianTipSeen=false;
   clearTimeout(timer);speed=2;
   init(6,[6,28,3,null],0,{id:-1},1);fromWall();
   actor().hand=[4,13,22,8,8,8,2,2,1,10,21,30,31,33];
   G.ps[2].hand=[27,27,27,29,30];G.deck=[29,30,27,32];
   startChuhai(2);pump();
 };
 window.state=()=>({phase:G.phase,hand:mine().hand.length,pile:G.pile,deck:G.deck,voices:voiceClips[28].length});
 })();</script>`);
(async()=>{
 const browser=await require('../scripts/browser.cjs')();
 try{
   const page=await browser.newPage({offline:true,hasTouch:true,reducedMotion:'reduce'});
   const errors=[];page.on('pageerror',e=>errors.push(e.stack));
   page.setDefaultTimeout(4000);
   const el=k=>page.locator('[data-do="'+k+'"]').first(),tap=k=>el(k).tap();
   const state=()=>page.evaluate(()=>state());
   await page.route('**/*',route=>route.fulfill({contentType:'text/html; charset=utf-8',body:src}));
   const seen=()=>page.evaluate(()=>localStorage.getItem('sanguoQueYi.pindianTipSeen'));
   const panel=page.locator('.pdPanel');
   for(const [width,height] of [[320,568],[568,320],[390,844],[844,390],[1366,768]]){
     const snap=async name=>{if(process.env.CAPTURE)await page.screenshot({path:'test-results/pd-'+name+width+'.jpg',quality:90})};
     await page.goto('about:blank');await page.setViewportSize({width,height});await page.goto('https://pd'+width+'.test/');
     await page.locator('[data-faction="吴"]').tap();await tap('hero 28');await snap('lobby');
     assert((await page.locator('.detail').textContent()).includes('除害'));
     await page.evaluate(()=>scene());assert.equal((await state()).voices,3);
     await tap('chuhai');await tap('cancelGift');await tap('chuhai');await snap('targets');await tap('target 1');
     await page.locator('.pindianTip .groupLink').tap();
     assert(await page.locator('#pindianRules').isVisible());
     await tap('close');assert.equal(await seen(),null);
     await tap('dismissTip');assert.equal(await seen(),'1');
     assert(await el('pindianLock').isDisabled());assert.equal(await panel.locator('.tile').count(),0);
     for(let j=0;j<3;j++){
       await page.locator('.hand [data-do="tile '+j+'"]').tap();await tap('pindianBoost '+j);
     }
     await snap('pick');assert.match(await panel.textContent(),/16\.5.*16\.5/);
     await tap('pindianBoost 1');assert.equal(await panel.locator('[aria-pressed=true]').count(),2);
     await tap('pindianBoost 1');await tap('pindianLock');await snap('reveal');
     assert.equal(await panel.locator('.tile').count(),6);assert.equal(await panel.locator('.pdWon').count(),1);
     await tap('pindianDone');await snap('look');
     assert.equal(await panel.locator('.tile').count(),13);assert.equal(await panel.locator('.pdType').count(),5);
     await tap('chuhaiType 3');await snap('discard');
     assert.equal((await state()).hand,16);assert.deepEqual((await state()).deck,[2,31,32,30]);
     await tap('tile 14');assert(await el('chuhaiDiscardConfirm').isDisabled());await tap('tile 15');
     await tap('chuhaiDiscardConfirm');assert.deepEqual((await state()).pile,[27,28]);assert.equal(await el('chuhai').count(),0);
     await page.evaluate(()=>scene(1));await tap('pindianHint');assert.equal(await panel.locator('.pdBoost').count(),0);
     await tap('pindianLock');assert.equal(await panel.locator('.tile').count(),6);await tap('pindianDone');
     assert.equal((await state()).phase,'turn');assert.equal(await panel.count(),0);
     await page.reload();
     await page.evaluate(()=>counter());
     assert.equal(await page.locator('.pindianTip').count(),0);
     await tap('pindianHint');await tap('pindianLock');await tap('pindianDone');
     assert.equal((await state()).phase,'chuhaiPenalty');
     assert.equal(await panel.locator('.tile').count(),3);
     assert.equal(await panel.locator('.pdType').count(),3);
     await tap('chuhaiPenalty 1');
     assert.equal((await state()).phase,'turn');
     assert([13,10].includes((await state()).pile[0]));
     console.log(width,height,'OK');
   }
   await page.emulateMedia({reducedMotion:'no-preference'});
   await page.evaluate(()=>spectate());
   await panel.waitFor();
   assert.equal(await panel.locator('.tile').count(),6);
   assert.equal(await page.locator('.pdHand').count(),0);
   await page.locator('.pindianTip').waitFor();
   await tap('dismissTip');
   await page.waitForTimeout(2900);
   assert.equal((await state()).phase,'pindianReveal');
   await tap('pindianDone');
   await page.waitForFunction(()=>state().phase==='turn');
   assert.equal(await panel.count(),0);
   assert.equal((await state()).pile.length,2);
   assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
