const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const html=fs.readFileSync(path.join(__dirname,'../三国雀弈.html'),'utf8');
const src=html.replace(/\}\)\(\);\s*<\/script>/,`
window.scenario=({id,effects=[]})=>{
 clearTimeout(timer);hideDialog();clearAction();stopVoice();groupTipSeen=pileTipSeen=true;mode=1;
 init(0,[0,3,4,6],mode,{id,v:0});G.dealer=G.cur=0;mine().round=1;
 mine().hand=[0,1,2,5,7,9,12,14,16,18,20,25,30];
 for(const k of effects){G.effects[k]=Infinity;if(k===31)G.market=G.deck.splice(0,4)}
 showOpening();pump();
};
window.readState=()=>({phase:G.phase,hand:mine().hand,bag:mine().bag,vault:mine().vault,
 extra:mine().extra,deck:G.deck,market:G.market,canUse:canTrick(mine())});
})();</script>`);
(async()=>{
 const browser=await require('../scripts/browser.cjs')();
 try{
   const page=await browser.newPage({offline:true,hasTouch:true,reducedMotion:'reduce'});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(4000);
   await page.setContent(src);
   const state=()=>page.evaluate(()=>readState());
   const button=key=>page.locator('[data-do="'+key+'"]');
   const tap=key=>button(key).tap();
   const start=async(id,effects=[])=>{await page.evaluate(x=>scenario(x),{id,effects});await tap('omen')};
   for(const [width,height] of [[1366,768],[360,740],[844,390]]){
     await page.setViewportSize({width,height});
     await start(0);await tap('tile 0');await tap('tile 10');await tap('eventSubmit');
     assert.equal((await state()).hand.length,14);
     await start(21);
     const choices=page.locator('[data-do^="extra "]');assert.equal(await choices.count(),3);
     assert.equal(await page.locator('.forms .groupLink').count(),0);
     assert(await page.locator('.forms').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
     await choices.last().tap();assert(Number.isInteger((await state()).extra));
     await tap('info 0');assert.match(await page.locator('#overlay').innerText(),/本局持续/);await tap('close');
     await start(24);await tap('tile 0');await tap('eventSubmit');
     assert.equal((await state()).vault,0);await tap('vault');await tap('bagTile 0');await tap('commitBag');
     assert.equal((await state()).hand.length,14);
     await start(26);await tap('tile 0');await tap('refresh');
     assert.equal(await button('refresh').count(),0);assert(await button('swap').isEnabled());
     await start(27);await tap('groups');await tap('pickGroup 0');await tap('confirmGroup 0');
     await tap('tile 0');await tap('refresh');assert.equal((await state()).hand.length,11);
     await start(28,[30,31,17]);let s=await state();
     await tap('pickPublic 1');let after=await state();
     assert.equal(after.hand.at(-1),s.market[1]);assert.equal(after.market[1],s.deck[0]);
     assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&document.querySelector('.extras').scrollWidth<=innerWidth));
     await tap('trick');await tap('chooseTrick 2');await tap('bagTile 0');await tap('bagTile 1');await tap('commitBag');
     after=await state();assert.deepEqual(after.bag,[0,1]);assert(!after.canUse);
     await start(28);await tap('rules');
     const rules=await page.locator('.rules').innerText();
     for(const name of ['调兵','离间','整军'])assert(rules.includes(name));
     await tap('close');await tap('trick');
     assert.equal(await page.locator('[data-do^="tacticTop "]').count(),0);
     await tap('beginDeploy');
     assert.deepEqual((await state()).bag,[1,2]);
     assert.equal(await page.locator('[data-do^="chooseTrick "]').count(),0);
     await tap('bagTile 1');await tap('tacticTop 0');await tap('commitBag');
     assert(!(await state()).canUse);
     await start(28);s=await state();
     await tap('trick');await tap('beginDeploy');
     await tap('bagTile 1');await tap('tacticTop 2');await tap('skipDeploy');
     assert.deepEqual(await state(),{...s,bag:[1,2],canUse:false});
     await start(29,[30]);s=await state();await tap('pickTop 1');assert.equal((await state()).hand.at(-1),s.deck[1]);
     await start(29,[31]);s=await state();await tap('pickTop 0');assert.equal((await state()).hand.at(-1),s.deck[0]);
     await tap('events');assert.equal(await page.locator('.guide article').count(),34);await tap('close');
     console.log(width,height,'开局、双技能、藏牌、换牌、锦囊和摸牌交互通过');
   }
   assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
