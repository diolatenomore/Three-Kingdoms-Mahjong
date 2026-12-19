const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const html=fs.readFileSync(path.join(__dirname,'../三国雀弈.html'),'utf8');
const src=html.replace(/\}\)\(\);\s*<\/script>/,`
groupTipSeen=true;window.resetLobby=lobby;
window.modeState=()=>[G.mode,G.phase==='announce',G.ps[0].hp??null];
window.endDraw=()=>{clearTimeout(timer);finish([],'流局');render()};
window.lineup=()=>[G.dealer,...G.ps.map(p=>p.hero)];
const originalInit=init;
init=(...a)=>{originalInit(...a);window.initial=[G.cur,G.dealer,...G.ps.map(p=>p.hero)]};
window.checkSkills=()=>{
 clearTimeout(timer);
 init(20,[20,17,22,4]);G.cur=0;G.phase='turn';
 const [,q,u]=G.ps;
 q.melds=[{type:'明杠',tiles:[4,4,4,4]}];
 fencheng();
 G.cur=1;q.river.push(27);u.hand=[7,7];
 scatter(2);
 const dropped=G.pile.slice(-2);
 G.cur=2;G.phase='guReveal';u.hand=[0,1,3];
 G.gu={caught:true,m:{tiles:[0,1,3]},queue:[]};resolveGuhuo();
 G.phase='guPick';q.hand=[1];G.gu={offer:{i:1,indices:[0],tiles:[1]},shown:[]};discardGuhuo(0);
 q.cover=q.river.length;q.river.push(33);
 showDialog('pile');
 return dropped;
};
})();</script>`);
(async()=>{
 const browser=await require('../scripts/browser.cjs')();
 try{
  const page=await browser.newPage({offline:true,reducedMotion:'reduce'});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(3500);
  await page.setContent(src);
  const click=k=>page.locator('[data-do="'+k+'"]').click();
  for(const [wind,[width,height]] of [[1366,768],[320,568],[844,390],[390,844]].entries()){
   await page.setViewportSize({width,height});
   await page.evaluate(()=>resetLobby());
   await click('hero 20');
   await click('custom');
   assert(await page.locator('#overlay').isHidden());
   const start=page.locator('[data-do="customStart"]');
   assert.equal(await page.locator('.table .vacant').count(),3);
   assert(await start.isDisabled());
   await click('editSeat 1');
   assert.equal(await page.locator('[data-do="seatHero 1 20"]').count(),0);
   await click('seatHero 1 17');
   assert(await start.isEnabled());
   await click('dealer 1');
   await click('removeSeat 1');
   assert(await start.isDisabled());
   assert(await page.locator('[data-do="dealer 0"]').isDisabled());
   await click('editSeat 3');await click('seatHero 3 -1');
   await click('customStart');
   const [cur,dealer,you,right,top,left]=await page.evaluate(()=>initial);
   assert.deepEqual([cur,dealer,you,right,top],[0,0,20,null,null]);
   assert(Number.isInteger(left)&&left>=0&&left!==you);
   assert.equal(await page.locator('.seat').count(),1);
   assert.equal(await page.locator('.s3 .backs i').count(),13);
   assert.equal(await page.locator('.wind').count(),2);
   if(!wind){
     await click('leave');await click('home');await click('custom');
     await click('editSeat 1');await page.keyboard.press('Escape');
     assert(await start.isDisabled());
     await click('editSeat 1');await click('seatHero 1 17');
     await click('editSeat 1');await click('seatHero 1 -1');
     await click('editSeat 3');
     assert.equal(await page.locator('[data-do="seatHero 3 17"]').count(),1);
     await click('seatHero 3 -1');await click('customStart');
     for(const replay of [false,true]){
       if(replay){
         const before=await page.evaluate(()=>lineup());
         await page.evaluate(()=>endDraw());await click('redeal');
         assert.deepEqual(await page.evaluate(()=>lineup()),[1,...before.slice(1)]);
       }
       const [cur,dealer,you,right,top,left]=await page.evaluate(()=>initial);
       assert.deepEqual([cur,dealer,you,top],[0,0,20,null]);
       assert.equal(new Set([you,right,left]).size,3);
       assert.equal(await page.locator('.seat').count(),2);
       assert.equal(await page.locator('.s2').count(),0);
     }
   }
   await click('leave');await click('home');await click('custom');
   assert.equal(await page.locator('.vacant').count(),3);
   await click('editSeat 1');await click('seatHero 1 17');
   await click('editSeat 2');
   assert.equal(await page.locator('[data-do="seatHero 2 17"]').count(),0);
   await click('seatHero 2 22');
   await click('editSeat 3');await click('seatHero 3 4');
   const d=(4-wind)%4;
   if(d)await click('dealer '+d);
   await click('customStart');
   assert.deepEqual(await page.evaluate(()=>initial),[d,d,20,17,22,4]);
   await click('pile');
   assert.match(await page.locator('#overlay').innerText(),/弃牌区暂无牌/);
   await click('close');
   assert.deepEqual(await page.evaluate(()=>checkSkills()),[7,7]);
   assert.deepEqual(await page.locator('.pileTiles>span').evaluateAll(items=>items.map(el=>[el.firstElementChild.dataset.t||'hidden',el.textContent.trim()])),
    [['0','× 1'],['1','× 2'],['3','× 1'],['4','× 4'],['7','× 2']]);
   assert(await page.locator('#overlay .scroll').evaluate(el=>el.scrollWidth<=el.clientWidth));
   await page.evaluate(()=>resetLobby());
   const checkOptions=async()=>{
     assert.equal(await page.locator('.modes button').count(),3);
     assert.equal(await page.locator('.modes .warSwitch').count(),0);
     const toggle=page.getByRole('switch',{name:'血战',exact:true});
     const state=await toggle.getAttribute('aria-checked');
     await page.getByRole('button',{name:'查看血战玩法'}).click();
     assert(await page.locator('#warRules:focus').evaluate(el=>{
       const area=el.closest('.scroll').getBoundingClientRect(),y=el.getBoundingClientRect().top;
       return !el.closest('details')&&y>=area.top&&y<area.top+30;
     }));
     await click('close');
     assert.equal(await toggle.getAttribute('aria-checked'),state);
   };
   await checkOptions();
   const chosen=wind%3,previous=(chosen+1)%3;
   await click('mode '+previous);if(wind)await click('war');await click('custom');
   await checkOptions();
   const current=()=>page.locator('.lineup .modes [aria-pressed="true"]').getAttribute('data-do');
   assert.equal(await current(),'mode '+previous);
   await click('mode '+((chosen+2)%3));
   assert(await start.isDisabled());
   await click('editSeat 2');await click('seatHero 2 17');await click('dealer 2');
   await click('editSeat 1');await click('seatHero 1 -1');
   await click('mode '+chosen);
   assert.equal(await page.locator('.warSwitch').getAttribute('aria-checked'),String(!!wind));
   assert.equal(await current(),'mode '+chosen);
   assert(await page.locator('[data-do="dealer 2"]').isDisabled());
   assert.equal(await page.locator('.vacant').count(),1);
   await click('customStart');
   const [first,banker,me,random,fixed,empty]=await page.evaluate(()=>initial);
   assert.deepEqual([first,banker,me,fixed,empty],[2,2,20,17,null]);
   assert(Number.isInteger(random)&&random>=0&&![me,fixed].includes(random));
   assert.deepEqual(await page.evaluate(()=>modeState()),[chosen,chosen!==0,wind?4:null]);
   await page.evaluate(()=>resetLobby());await click('mode 0');if(wind)await click('war');
   console.log(width,height,'座次、选将、弃牌区和牌桌切换模式通过');
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
