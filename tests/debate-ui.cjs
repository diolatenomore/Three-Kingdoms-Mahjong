const fs=require('node:fs'),assert=require('node:assert/strict');
const html=fs.readFileSync(__dirname+'/../三国雀弈.html','utf8');
const src=html.replace(/\}\)\(\);\s*<\/script>/,()=>`
window.scene=()=>{
 clearTimeout(timer);hideDialog();clearTableFlights();stopVoice();clearAction();
 groupTipSeen=pileTipSeen=true;sound=false;mode=2;warEnabled=true;
 init(28,[28,3,6,7],2,{id:26},0,true);
 for(const p of G.ps)p.hand=seq(13);
 mine().hand=[...seq(10),8,17,26];
 G.turnNo=8;rollEvent=()=>32;worldTurn();pump();
};
window.state=()=>[G.phase,...G.ps.map(p=>p.hand.length)];
})();</script>`);
(async()=>{
 const browser=await require('../scripts/browser.cjs')();
 try{
   const page=await browser.newPage({offline:true,hasTouch:true,reducedMotion:'reduce'});
   const errors=[];page.on('pageerror',e=>errors.push(e.stack));
   page.setDefaultTimeout(3500);await page.setContent(src);
   const el=k=>page.locator('[data-do="'+k+'"]').first(),tap=k=>el(k).tap();
   for(const [width,height] of [[320,568],[568,320],[390,844],[844,390],[1366,768]]){
     await page.setViewportSize({width,height});await page.evaluate(()=>scene());
     await tap('omen');await tap('pindianHint');
     assert.match(await page.locator('.pdSelect').innerText(),/28\.5/);
     await tap('pindianLock');
     assert.equal(await page.locator('.debateRank>div').count(),4);
     assert(!/爆点|没赢/.test(await page.locator('.pdPanel').innerText()));
     await tap('pindianDone');
     assert.equal(await page.locator('.debatePool button').count(),12);
     assert(await el('debateDone').isDisabled());
     for(const j of [0,1,11])await tap('debateTile '+j);
     await tap('debateDone');
     assert.deepEqual(await page.evaluate(()=>state()),['turn',14,13,13,13]);
     console.log(width,height,'群体拼点、亮牌与选牌通过');
   }
   assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
