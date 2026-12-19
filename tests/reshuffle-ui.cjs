const fs=require('node:fs'),assert=require('node:assert/strict');
const html=fs.readFileSync(__dirname+'/../三国雀弈.html','utf8');
const src=html.replace(/\}\)\(\);\s*<\/script>/,()=>`
window.scene=(rate,kind)=>{
 clearTimeout(timer);clearTableFlights();hideDialog();stopVoice();clearAction();
 groupTipSeen=pileTipSeen=true;sound=false;speed=rate;
 init(2,[2,3,6,7],0,{id:-1},0);
 G.deck=[];G.pile=seq(12);G.pileCover=0;G.effects[11]=Infinity;
 if(kind==='short'){
   G.deck=[3];G.pile=[5];requireWall(4,'测试');
 }else if(kind==='trick'||kind==='shortTrick'){
   G.deck=[30,31];G.pile=kind==='trick'?[27,28,29,32]:[27];fromWall();mine().trick=0;
 }else fromWall();
 render();
};
window.state=()=>[G.phase,G.deck.length,G.pile.length,mine().hand.length,main.inert];
window.cards=()=>[G.deck,mine().hand,trickIds(mine())];
})();</script>`);
(async()=>{
 const browser=await require('../scripts/browser.cjs')();
 try{
   const page=await browser.newPage({offline:true,hasTouch:true});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   page.setDefaultTimeout(4000);await page.setContent(src);
   const click=key=>page.locator('[data-do="'+key+'"]').tap();
   const state=()=>page.evaluate(()=>window.state());
   for(const [width,height,rate] of [[1366,768,1],[320,568,2],[844,390,4]]){
     await page.setViewportSize({width,height});
     const info=await page.evaluate(rate=>{
       scene(rate);
       const layer=document.querySelector('.shuffleFlight');
       for(const a of layer.getAnimations({subtree:true})){a.pause();a.currentTime=290/Math.sqrt(rate)}
       const tiles=Array.from(layer.querySelectorAll('[data-motion="reshuffle"]'));
       return [layer.textContent,tiles.length,layer.querySelectorAll('[data-t]').length,
         tiles.every(n=>getComputedStyle(n).pointerEvents==='none'&&Number(getComputedStyle(n).opacity)>.5),
         tiles[0].getAnimations()[0].effect.getTiming().duration];
     },rate);
     assert.deepEqual(info,['弃牌洗入牌堆 · 12 张',7,0,true,560/Math.sqrt(rate)]);
     assert.deepEqual(await state(),['turn',11,0,14,false]);
     if(process.env.SHOTS)await page.screenshot({path:'test-results/reshuffle'+width+'.png'});
     await page.evaluate(()=>document.querySelector('.shuffleFlight').getAnimations({subtree:true}).forEach(a=>a.play()));
     await page.waitForFunction(()=>!document.querySelector('.shuffleFlight'));
     await page.evaluate(()=>scene(1,'short'));
     assert.deepEqual(await state(),['end',2,0,13,false]);
     assert.match(await page.locator('.shuffleFlight').innerText(),/1 张/);
     await page.evaluate(()=>scene(1,'trick'));await click('trick');
     assert.deepEqual(await state(),['turn',1,4,14,true]);
     assert.equal(await page.locator('.acts [data-do="trick"]').count(),1);
     assert.equal(await page.locator('[data-do^="tacticTop "]').count(),0);
     await page.keyboard.press('Escape');
     await click('trick');await click('beginDeploy');
     assert.equal(await page.locator('[data-do="trick"]').count(),0);
     await page.keyboard.press('Escape');
     assert.equal(await page.locator('[data-do^="tacticTop "]').count(),5);
     await click('tacticTop 4');await click('bagTile 0');await click('commitBag');
     assert.deepEqual(await state(),['turn',4,1,14,false]);
     await page.evaluate(()=>scene(1,'trick'));await click('trick');await click('beginDeploy');
     const revealed=await page.evaluate(()=>cards());
     await click('skipDeploy');
     assert.deepEqual(await state(),['turn',5,0,14,false]);
     assert.deepEqual(await page.evaluate(()=>cards()),revealed);
     assert.equal(await page.locator('[data-do="trick"]').count(),0);
     await page.evaluate(()=>scene(1,'shortTrick'));await click('trick');await click('beginDeploy');
     assert.deepEqual(await state(),['end',2,0,14,false]);
     console.log(width,height,'回洗牌背、速度、清理、流局及调兵选牌通过');
   }
   await page.emulateMedia({reducedMotion:'reduce'});await page.evaluate(()=>scene(1));
   assert.equal(await page.locator('.shuffleFlight').count(),0);
   assert.deepEqual(await state(),['turn',11,0,14,false]);assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
