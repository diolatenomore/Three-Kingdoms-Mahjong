const fs=require('node:fs'),assert=require('node:assert/strict');
const html=fs.readFileSync(__dirname+'/../三国雀弈.html','utf8');
const src=html.replace(/\}\)\(\);\s*<\/script>/,()=>`
window.scene=(id,rate=1,seats=[0,3,6,7])=>{
 clearTimeout(timer);hideDialog();clearTableFlights();stopVoice();clearAction();
 groupTipSeen=pileTipSeen=true;sound=false;speed=rate;
 const opening=openingIds.includes(id);
 init(0,seats,1,{id:opening?id:26,v:0},0);
 if(opening)showOpening();else {G.pending=1;announce(id)}
 if(id===7)G.ps[1].melds.push({type:'碰',tiles:[2,2,2]});
 render();startEvent();
 if(G.phase==='eventGive'){seq(G.event.n[0]).forEach(eventSelect);eventSubmit()}
 if(G.phase==='extraChoice')pickExtra(G.event.choices[0]);
 pump();
};
window.advance=()=>{
 if(G.phase==='eventTarget'){pickOpponent(nextSeat(0));G.phase='eventExchange'}
 if(G.phase==='eventExchange'){eventSelect(0);G.event.pick=0;eventSubmit();pump()}
};
window.inspect=()=>[moving,main.inert,G.phase,document.querySelectorAll('.eventFlight').length];
window.multi=()=>{
 clearTimeout(timer);init(0,[0,3,6,7],1,{id:26},0);G.pending=1;announce(8);render();
 G.event.order=[1,2,3];
 for(const [i,target] of [[1,0],[2,3],[3,0]]){pickOpponent(target);exchangeOne(i,0,0)}
 nextExchange();pump();
};
})();</script>`);
(async()=>{
 const browser=await require('../scripts/browser.cjs')();
 try{
   const page=await browser.newPage({offline:true,hasTouch:true});
   const errors=[];page.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
   page.setDefaultTimeout(5000);await page.setContent(src);
   const skip=()=>page.evaluate(()=>document.querySelector('.eventFlight button')?.click());
   const state=()=>page.evaluate(()=>inspect());
   for(const [width,height,rate] of [[1366,768,1],[320,568,2],[844,390,4]]){
     await page.setViewportSize({width,height});
     // 让尺寸变化先触发，避免 resize 误跳过下一段动画。
     await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
     for(const id of Array.from({length:33},(_,i)=>i)){
       await page.evaluate(([id,rate])=>scene(id,rate),[id,rate]);
       const [moving,inert,phase,n]=await state();
       if(id!==8)assert(moving&&inert&&n===1,'event '+id+' '+phase);
       if(id===7)assert.equal(await page.locator('[data-motion="rotateGroup"]').count(),3);
       if(id===5)assert.equal(await page.locator('.eventFlight [data-t]').count(),0);
       if(id===24)assert(await page.locator('[data-motion="vault"]').count());
       if(process.env.SHOTS&&[6,7,16,23].includes(id)&&moving){
         await page.evaluate(rate=>document.querySelector('.eventFlight').getAnimations({subtree:true}).forEach(a=>{a.pause();a.currentTime=430/Math.sqrt(rate)}),rate);
         await page.screenshot({path:'test-results/evt'+id+'-'+width+'.png'});
       }
       await skip();
       if(id===8||id===16){
         await page.evaluate(()=>advance());
         assert(await page.locator('[data-motion="receive"]').count());
         if(id===16)assert.equal(await page.locator('[data-motion="clearPool"]').count(),6);
         await skip();
       }
       assert.deepEqual((await state()).slice(0,2),[false,false]);
       if(id===30||id===31){
         await page.locator('[data-do="'+(id===31?'pickPublic':'pickTop')+' 0"]').click();
         assert.equal(await page.locator('[data-motion="'+(id===31?'refill':'unpicked')+'"]').count(),1);
       }
     }
     await page.evaluate(()=>multi());
     assert.equal(await page.locator('.eventFlight .hiddenBack').count(),2);
     assert.equal(await page.locator('.eventFlight [data-t]').count(),4);
     assert.equal(await page.locator('.eventFlight .motionNote').filter({hasText:'你交出'}).count(),2);
     await page.evaluate(()=>window.dispatchEvent(new Event('resize')));
     assert.deepEqual(await state(),[false,false,'turn',0]);
     console.log(width,'全部事件、逐次交换、隐私与中断通过');
   }
   await page.evaluate(()=>scene(7,4,[0,3,null,7]));
   await page.waitForFunction(()=>!inspect()[0]);
   assert.deepEqual(await state(),[false,false,'turn',0]);
   await page.emulateMedia({reducedMotion:'reduce'});await page.evaluate(()=>scene(6));
   assert.deepEqual(await state(),[false,false,'turn',0]);
   assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
