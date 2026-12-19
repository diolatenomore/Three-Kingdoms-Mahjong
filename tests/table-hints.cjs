const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const html=fs.readFileSync(path.join(__dirname,'../三国雀弈.html'),'utf8');
assert.doesNotMatch(html,/暗牌/);
const src=html.replace(/\}\)\(\);\s*<\/script>/,`
window.addToPile=()=>{G.ps[1].hand=[0,2,4,6,8,10,12,14,16,18,20,22,24,26];G.source='副露';G.pile.push(31);pump()};
window.setupTable=(kind,m=0)=>{
 clearTimeout(timer);hideDialog();mode=m;
 init(0,[0,3,6,10],m,{id:m?29:-1});
 Object.assign(G,{phase:'turn',cur:0,drawn:true,source:'摸牌'});
 mine().hand=[0,1,2,9,10,11,18,19,20,27,27,4,5,30];
 if(kind==='far')mine().hand=[0,1,2,5,7,9,12,14,16,18,20,25,30,31];
 if(kind==='four')mine().hand=[0,1,2,9,10,11,18,19,20,27,27,27,27,30];
 if(kind==='many')mine().hand=[0,8,9,17,18,26,27,28,29,30,31,32,33,4];
 if(kind==='map'){mine().id=1;mine().hand.pop();G.phase='map'}
 if(kind==='waiting'){mine().hand.pop();G.cur=1}
 render();
};
})();</script>`);
(async()=>{
 const browser=await require('../scripts/browser.cjs')();
 try{
   for(const [width,height] of [[320,640],[360,740],[844,390],[1366,768]]){
     const page=await browser.newPage({viewport:{width,height},hasTouch:true,reducedMotion:'reduce'});
     const errors=[];page.on('pageerror',e=>errors.push(e.message));
     page.setDefaultTimeout(4000);
     await page.route('**/*',route=>route.fulfill({contentType:'text/html; charset=utf-8',body:src}));
     await page.goto('https://table.test/');
     const setup=(kind,m)=>page.evaluate(([k,m])=>setupTable(k,m),[kind,m]);
     const button=key=>page.locator('[data-do="'+key+'"]');
     const fits=async()=>assert(await page.evaluate(()=>['.me','.eventLine','.bar','.hand'].every(s=>{
       const e=document.querySelector(s);if(!e)return true;
       const b=e.getBoundingClientRect();
       return b.left>=-1&&b.right<=innerWidth+1&&b.bottom<=innerHeight+1&&e.scrollWidth<=e.clientWidth+1;
     })),width+'px overflow');
     assert.equal(await page.locator('.modes .on').innerText(),'经典');
     await setup('waiting');
     assert.equal(await page.locator('.pileTip').count(),0);
     await page.evaluate(()=>addToPile());
     assert.equal(await page.locator('#tipTitle').innerText(),'弃牌区');
     await page.keyboard.press('Escape');
     await page.locator('.pileTip .groupLink').tap();
     assert(await page.locator('#pileRules').isVisible());
     await button('close').tap();
     assert.equal(await page.evaluate(()=>localStorage.getItem('sanguoQueYi.pileTipSeen')),null);
     await button('dismissTip').tap();
     assert.equal(await page.locator('#main').evaluate(e=>e.inert),false);
     await page.waitForFunction(()=>document.querySelector('.river.r1 > *'));
     await page.reload();
     await setup('waiting');
     await page.evaluate(()=>addToPile());
     assert.equal(await page.locator('.pileTip').count(),0);
     await setup('far');
     assert.equal(await button('outs').count(),0);
     assert.equal(await button('groups').count(),1);
     assert.equal(await page.locator('.groupTip').count(),1);await fits();
     assert.equal(await page.locator('#main').evaluate(e=>e.inert),true);
     assert.equal(await button('dismissTip').innerText(),'确定');
     await page.keyboard.press('Escape');
     await page.touchscreen.tap(2,2);
     await page.locator('.groupTip .groupLink').tap();
     assert(await page.locator('#groupRules').isVisible());
     await button('close').tap();
     assert.equal(await page.evaluate(()=>localStorage.getItem('sanguoQueYi.groupTipSeen')),null);
     await button('dismissTip').tap();
     assert.equal(await page.locator('#main').evaluate(e=>e.inert),false);
     assert.equal(await page.locator('.groupTip').count(),0);
     await page.reload();await setup('four');
     assert.equal(await button('outs').count(),0);
     assert.equal(await page.locator('.groupTip').count(),0);
     await setup('waiting',1);
     assert.match(await button('outs').innerText(),/可胡 四万、七万/);
     assert.match(await page.locator('.eventLine').innerText(),/下一次切换事件\s*第 3 轮/);
     await fits();await setup('turn',2);
     assert.equal(await page.locator('.groupTip').count(),0);
     assert.match(await page.locator('.eventLine').innerText(),/下一次切换事件\s*第 3 轮/);
     await button('tile 13').tap();
     assert.match(await button('outs').innerText(),/打北风后可胡 四万、七万/);
     await fits();await button('tile 0').tap();assert.equal(await button('outs').count(),0);
     await setup('many',3);await fits();
     await button('outs').tap();assert.equal(await page.locator('.outs>span').count(),13);
     await button('close').tap();await setup('map');
     assert.doesNotMatch(await page.locator('body').innerText(),/向听|进张|再起/);
     assert.deepEqual(errors,[]);await page.close();
     console.log(width,height,'默认经典、亮牌提示记忆、听牌预览、十三幺和事件栏通过');
   }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
