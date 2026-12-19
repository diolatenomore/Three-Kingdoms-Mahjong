const fs=require('node:fs'),assert=require('node:assert/strict');
const html=fs.readFileSync(__dirname+'/../三国雀弈.html','utf8');
const src=html.replace(/\}\)\(\);\s*<\/script>/,()=>`
sound=false;groupTipSeen=pileTipSeen=true;
const complete=[0,1,2,3,4,5,9,10,11,18,19,20,27,27];
const notes=()=>Array.from(document.querySelectorAll('.basicFlights .motionNote'),e=>e.textContent);
window.feedback=rate=>{
 speed=rate;clearTimeout(timer);clearAction();
 init(20,[20,3,6,null],3,{id:26},0);
 const p=mine();p.hp=3.5;p.hand=[0,0,0,0,1,2,3,4,5,6,7,8,9,10];G.deck=seq(10);
 render();kong({type:'暗杠',t:0});render();
 const heal=notes(),low=!!$('.lowWall'),bar=$('.chargeMeter i').getAnimations()[0].effect.getKeyframes();
 if(bar[0].transform===bar[1].transform)throw Error('unchanged charge');
 G.ps[1].melds=[{type:'碰',tiles:[13,13,13]}];G.ps[1].hand.splice(0,3);
 fencheng();render();const cost=notes();
 init(6,[6,1,null,null],0,{id:-1},0);
 mine().hand=[0,7,8];commitGroup(mine(),{tiles:[0,7,8],type:'明顺',skills:[6]});
 tableCue('meld',{j:0});render();const special=notes();
 init(0,[0,3,null,null],0,{id:4},0);render();
 const seals=document.querySelectorAll('.badge.sealed').length;
 init(0,[0,3,null,null],0,{id:-1},0);mine().hand=complete.slice(0,13);render();
 const waits=$('.waits')?.getAnimations().length||0;
 mine().next=mine().round+1;begin(0);render();
 const ready=$('.mine .bio small').getAnimations().length;
 return {heal,low,cost,special,seals,waits,ready};
};
window.settle=(kind,rate)=>{
 clearTimeout(timer);speed=rate;clearAction();stopVoice();hideDialog();
 init(0,[0,3,6,null],3,{id:26},0);
 nextOpening=()=>({id:26});
 const p=mine();
 p.hand=seq(10);p.melds=[{type:'暗杠',tiles:[20,20,20,20]}];
 G.ps[1].hand=complete.slice();G.ps[2].hp=1;render();
 if(kind==='multi'){
   G.last={t:27,from:0};G.ps[1].hand.pop();G.ps[2].hand=complete.slice(0,-1);finish([1,2],'点炮');
 }else if(kind==='keep'){
   p.melds=[];p.hand=complete.slice();finish([0],'自摸');
 }else if(kind==='draw')finish([],'流局');
 else finish([1],'自摸');
 render();return notes();
};
window.resume=kind=>{
 clearAction();
 if(kind==='keep'){markKeep(0);markKeep(12);markKeep(13)}
 if(kind==='refit'){selectRefit('refitCard',1);selectRefit('refitGroup',0)}
 click('redeal');
 const list=Array.from(document.querySelectorAll('.eventFlight [data-motion]'));
 if(list.some(e=>e.dataset.motion.endsWith('Back')&&e.querySelector('[data-t]')))throw Error('hidden tile');
 return list.map(el=>el.dataset.motion);
};
window.roundState=()=>[G.stage,G.deck.length,mine().hand.slice(),moving,main.inert,G.phase];
})();</script>`);
(async()=>{
 const browser=await require('../scripts/browser.cjs')();
 try{
   const page=await browser.newPage({offline:true});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.setContent(src);
   for(const [width,height,rate] of [[1366,768,1],[320,568,2],[844,390,4]]){
     await page.setViewportSize({width,height});
     const fx=await page.evaluate(r=>feedback(r),rate);
     assert(fx.low&&fx.waits&&fx.ready&&fx.seals===2,JSON.stringify(fx));
     assert(fx.heal.includes('+0.5 血')&&fx.heal.includes('焚城 +1'));
     assert(fx.cost.includes('焚城 −4'));
     assert(fx.special.some(s=>s.includes('铁骑')));
     assert.deepEqual(await page.evaluate(r=>settle('multi',r),rate),['−1 血']);
     for(const kind of ['refit','keep','draw']){
       const hit=await page.evaluate(([k,r])=>settle(k,r),[kind,rate]);
       if(kind!=='draw')assert.deepEqual(hit,['−1 血','−1 血 · 败退']);
       const list=await page.evaluate(k=>resume(k),kind);
       const count=k=>list.filter(s=>s===k).length;
       assert.equal(count('replenish'),kind==='keep'?10:kind==='draw'?13:1);
       if(kind==='refit'){assert.equal(count('returnGroup'),3);assert.equal(count('recast'),2)}
       if(kind==='keep')assert.equal(count('keep'),3);
       const state=await page.evaluate(()=>roundState());
       assert.deepEqual(state.slice(3),[true,true,'announce']);
       if(kind==='keep')await page.keyboard.press('Escape');
       if(kind==='draw')await page.locator('.eventFlight button').click();
       await page.waitForFunction(()=>!document.querySelector('.eventFlight'),null,{timeout:3000});
       assert.deepEqual(await page.evaluate(()=>roundState()),[2,state[1],state[2],false,false,'announce']);
     }
     console.log(width,'血战、续局、技能和牌桌提示通过');
   }
   await page.emulateMedia({reducedMotion:'reduce'});
   assert.deepEqual(await page.evaluate(()=>settle('refit',1)),[]);
   assert.deepEqual(await page.evaluate(()=>resume('refit')),[]);
   assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
