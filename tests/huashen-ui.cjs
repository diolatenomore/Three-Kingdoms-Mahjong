const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const html=fs.readFileSync(path.join(__dirname,'../三国雀弈.html'),'utf8');
const src=html.replace(/\}\)\(\);\s*<\/script>/,`
window.setupForm=m=>{
 clearTimeout(timer);hideDialog();clearAction();stopVoice();groupTipSeen=pileTipSeen=true;
 mode=m;init(14,[14,3,6,7],m,{id:m?26:-1},0);mine().forms=[0,22,1];pump();
};
window.nextDraw=()=>{
 // 跳过其他座位，恢复正常摸牌前的手牌数。
 play(mine().hand.length-1);begin(0);pump();
};
window.declareGroup=()=>{
 botDoubts=()=>false;
 mine().hand.splice(0,3,0,1,2);
 openGroup(openChoices(mine()).findIndex(trueGroup));
 resolveGuhuo();endGuhuo();pump();
};
window.continueBlood=()=>{
 finish([0],'自摸');G.battle.keep=[0,1,2];nextOpening=()=>({id:27});redeal();pump();
};
window.formState=()=>[mine().id,G.phase,mine().hand.length];
window.recasts=()=>[mine().formRecasts,...mine().forms];
})();</script>`);
(async()=>{
 const browser=await require('../scripts/browser.cjs')();
 try{
   const page=await browser.newPage({offline:true,reducedMotion:'reduce'});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(3000);
   await page.setContent(src);
   const choose=key=>page.locator('[data-do="'+key+'"]').click();
   const check=async(id,phase,n)=>assert.deepEqual(await page.evaluate(()=>formState()),[id,phase,n]);
   const next=()=>page.evaluate(()=>nextDraw());
   for(const [m,width,height] of [[0,1366,768],[1,360,740],[2,844,390],[3,320,568]]){
     await page.setViewportSize({width,height});
     await page.evaluate(m=>setupForm(m),m);
     await choose('form 0');await check(0,'turn',14);
     await choose('swap');await choose('tile 0');await choose('exchange');
     await choose('info 0');assert.match(await page.locator('#overlay').innerText(),/下回合不能改选/);await choose('close');
     await next();await check(0,'turn',14);
     await choose('info 0');assert.match(await page.locator('#overlay').innerText(),/上回合主动使用了「制衡」/);await choose('close');
     await next();await choose('form 22');await check(22,'turn',14);
     await page.evaluate(()=>declareGroup());await check(22,'turn',11);
     await next();await check(22,'turn',11);
     await next();await check(22,'form',10);
     assert(await page.locator('.forms').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
     const keep=await page.locator('[data-do="keep"]').boundingBox();
     assert(keep.y>=0&&keep.y+keep.height<=height);
     await choose('form 0');await check(0,'turn',11);
     await next();await choose('keep');await check(0,'turn',11);
     await next();await choose('form 1');await check(1,'map',10);
     await choose('map 0');await check(1,'turn',11);
   }
   await page.evaluate(()=>continueBlood());await choose('omen');await check(1,'turn',14);
   await next();await check(1,'form',13);
   const buttons=page.locator('.recastForm');
   assert.equal(await buttons.count(),2);
   assert.equal(await page.locator('[data-do="recastForm 1"]').count(),0);
   await choose('keep');
   await page.evaluate(()=>continueBlood());await choose('omen');await next();
   assert.deepEqual(await page.evaluate(()=>recasts()),[2,0,22,1]);
   await choose('recastForm 0');await check(1,'form',13);
   const [count,id,...others]=await page.evaluate(()=>recasts());
   assert.equal(count,1);assert(![0,22,1,14,3,6,7].includes(id));
   assert.deepEqual(others,[22,1]);
   assert(await page.locator('.forms').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
   await choose('recastForm '+id);await check(1,'form',13);
   assert.equal(await buttons.count(),0);
   await choose('form 22');await check(22,'turn',14);
   assert.deepEqual(errors,[]);
   console.log('四模式制衡与蛊惑发动后暂停一回合、反复改选、保留、龙胆和血战续局通过');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
