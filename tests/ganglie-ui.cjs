const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const html=fs.readFileSync(path.join(__dirname,'../三国雀弈.html'),'utf8');
const src=html.replace(/\}\)\(\);\s*<\/script>/,()=>`
 window.scene=(id)=>{
   clearTimeout(timer);hideDialog();stopVoice();clearAction();groupTipSeen=pileTipSeen=true;
   init(id,[id,3,6,7],0,{id:-1},0);
   const p=mine();
   if(id===24){
     p.hand.push(5);play(13);
     G.ps[1].hand=[5,5,9,10,11,12,13,14,15,16,17,18,19];
     G.ai=[{i:1,type:'碰',need:[5,5]}];resolveClaim();
   }else if(id===25){
     for(const q of G.ps){
       q.hand.splice(0,6);
       q.melds=[{type:'明顺',tiles:[0,1,2]},{type:'暗杠',tiles:[7,7,7,7]}];
     }
     fromWall();
   }else{
     p.melds=[{type:'吃',tiles:[0,1,2]},{type:'碰',tiles:[6,6,6]}];
     p.hand=[9,10,11,18,19,20,31];G.deck.unshift(31,32,33);fromWall();
   }
   pump();
 };
 window.inspectGame=()=>({phase:G.phase,pile:G.pile,hand:mine().hand,melds:G.ps.map(q=>q.melds.length)});
 })();</script>`);
(async()=>{
 const browser=await require('../scripts/browser.cjs')();
 try{
   const page=await browser.newPage({offline:true,hasTouch:true,reducedMotion:'reduce'});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   page.setDefaultTimeout(3500);
   const el=k=>page.locator('[data-do="'+k+'"]').first(),tap=k=>el(k).tap();
   const state=()=>page.evaluate(()=>inspectGame()),start=id=>page.evaluate(id=>scene(id),id);
   for(const [width,height] of [[1366,768],[320,568],[390,844],[844,390],[568,320]]){
     const snap=async name=>{if(process.env.CAPTURE)await page.screenshot({path:'test-results/'+name+width+'.jpg',quality:90})};
     await page.setViewportSize({width,height});await page.setContent(src);
     await tap('hero 26');await snap('gallery27-');
     await start(24);
     assert.equal(await page.locator('.blindTiles .facedown').count(),11);
     assert.equal(await page.locator('.blindTiles [data-t]').count(),0);
     await tap('blind 0');await tap('blind 0');await tap('blind 3');
     assert(await el('ganglieConfirm').isDisabled());
     await tap('blind 10');await snap('ganglie-');await tap('ganglieConfirm');
     assert.equal((await state()).pile.length,2);
     await start(25);await tap('qiangxi');assert(await el('assaultPick 1 0').isDisabled());
     await tap('assaultPick 0 1');await tap('assaultPick 1 0');await tap('close');
     assert.deepEqual((await state()).pile,[]);
     await tap('qiangxi');await tap('assaultPick 0 1');await tap('assaultPick 1 1');await tap('assaultPick 1 0');
     await tap('assaultPick 3 0');await snap('qiangxi-');await tap('assaultConfirm');
     assert.deepEqual((await state()).melds,[1,1,2,1]);
     assert.deepEqual((await state()).pile,[7,7,7,7,0,1,2,0,1,2]);
     assert.equal(await el('qiangxi').count(),0);
     await start(26);assert(await el('dujinConfirm').isDisabled());
     await tap('tile 9');await tap('tile 8');await snap('dujin-');
     await tap('tile 8');assert(await el('dujinConfirm').isDisabled());
     await tap('dujinHint');await tap('dujinConfirm');
     assert.deepEqual((await state()).pile,[32,33]);await tap('hu');
     assert.equal((await state()).phase,'end');assert.deepEqual(errors,[]);
     console.log(width,height,'刚烈盲选、强袭跨座位改选、独进弃牌后自摸通过');
   }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
