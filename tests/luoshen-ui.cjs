const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const html=fs.readFileSync(path.join(__dirname,'../三国雀弈.html'),'utf8');
const src=html.replace(/\}\)\(\);\s*<\/script>/,()=>`
 const originalClip=playClip;
 playClip=(mp3,cue,delay)=>{
   if(cue.id===27&&!cue.preview&&mp3)window.luoVoices++;
   return originalClip(mp3,cue,delay);
 };
 window.scene=(bot=false)=>{
   window.luoVoices=0;
   clearTimeout(timer);hideDialog();stopVoice();clearAction();groupTipSeen=pileTipSeen=true;
   init(bot?3:27,bot?[3,27,6,7]:[27,3,6,7],0,{id:-1},Number(bot));
   fromWall();actor().hand=[0,1,2,3,4,5,9,10,11,18,19,20,31,29];
   G.deck=bot?[31,0,12]:[2,8,9,19,0,21];
   if(bot)botTurn(actor());
   pump();
 };
 window.state=()=>({phase:G.phase,hand:actor().hand.length,pile:G.pile,deck:G.deck});
 })();</script>`);
(async()=>{
 const browser=await require('../scripts/browser.cjs')();
 try{
   const page=await browser.newPage({offline:true,hasTouch:true,reducedMotion:'reduce'});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   page.setDefaultTimeout(4600);
   const el=k=>page.locator('[data-do="'+k+'"]').first(),tap=k=>el(k).tap();
   for(const [width,height] of [[320,568],[568,320],[390,844],[844,390],[1366,768]]){
     const snap=async name=>{if(process.env.CAPTURE)await page.screenshot({path:'test-results/'+name+width+'.jpg',quality:90})};
     await page.setViewportSize({width,height});await page.setContent(src);
     await tap('hero 27');await snap('zhen-');
     await page.evaluate(()=>scene());await tap('luoshen');
     const revealed=()=>page.locator('.luoTiles .tile').evaluateAll(a=>a.map(t=>+t.dataset.t));
     assert.deepEqual(await revealed(),[2]);
     assert.equal(await page.evaluate(()=>luoVoices),1);
     assert.equal(await el('luoshenConfirm').count(),0);
     await tap('luoshenEnd');await tap('tile 14');await tap('luoshenConfirm');
     assert.equal(await page.evaluate(()=>luoVoices),1);
     assert.deepEqual((await page.evaluate(()=>state())).deck,[8,9,19,0,21]);
     await page.evaluate(()=>scene());await tap('luoshen');
     for(let i=2;i<=5;i++){
       await tap('luoshenNext');
       assert.equal(await page.evaluate(()=>luoVoices),i);
       assert.deepEqual(await revealed(),[2,8,9,19,0].slice(0,i));
     }
     assert.equal(await el('luoshenNext').count(),0);
     assert.equal(await page.locator('.luoStop').count(),1);
     assert.equal(await page.locator('.received').count(),4);
     await tap('tile 17');await tap('tile 0');await snap('luo-');
     const box=await page.locator('.luoTiles').boundingBox();
     assert(box.y>=0&&box.y+box.height<=height,JSON.stringify(box));
     assert(await el('luoshenConfirm').isDisabled());
     await tap('tile 17');await tap('luoshenHint');
     assert.equal(await page.locator('.handtile.raised').count(),4);
     await tap('luoshenConfirm');assert.equal(await el('luoshen').count(),0);
     const result=await page.evaluate(()=>state());
     assert.equal(result.phase,'turn');assert.equal(result.hand,14);assert.equal(result.pile.length,5);
     assert.deepEqual(result.deck,[21]);assert.deepEqual(errors,[]);
     console.log(width,height,'洛神亮牌、选牌、建议和等量弃牌通过');
   }
   await page.evaluate(()=>scene(true));assert.equal(await page.locator('.luoTiles .tile').count(),1);
   assert.equal(await el('luoshenNext').count(),0);
   await page.waitForFunction(()=>state().phase==='luoshen');
   assert.equal(await page.evaluate(()=>luoVoices),2);
   await page.waitForFunction(()=>state().phase==='end');
   assert.deepEqual((await page.evaluate(()=>state())).pile,[0,29]);assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
