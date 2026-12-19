const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const html=fs.readFileSync(path.join(__dirname,'../三国雀弈.html'),'utf8');
const rules=html.slice(html.indexOf('const HERO='),html.indexOf('const ink='));
function verify(){
 init(0,[0,4,6,7]);begin(1);
 const p=actor();p.hand=[0,1,2,9,10,11,18,19,20,27,27,27,31];
 assert.equal(drawOptions(p),'');
 G.pile=[31,31,33];G.pileCover=0;
 assert.equal(drawOptions(p),'');recover(4,0);
 assert.equal(p.hand.length,13);
 G.pileCover=2;
 assert.equal(drawOptions(p),'cao');
 recover(4,2);assert.deepEqual(G.pile,[31,31,33]);
 const n=G.deck.length,remaining=stock(p);
 botDraw(p);
 assert.equal(G.source,'奸雄');assert(winning(p));
 assert.deepEqual(G.pile,[31,33]);assert.equal(G.pileCover,1);
 assert.equal(G.deck.length,n);assert.deepEqual(stock(p),remaining);
 assert.equal(G.movements.at(-1).from,9);
 assert(G.log.some(line=>line.includes('弃牌区')));
 init(4,[4,0,6,7]);begin(0);
 G.ps[2].river=[8,7];G.ps[2].cover=1;G.pile=[8];
 recover(2,0);assert.deepEqual(G.ps[2].river,[7]);assert.equal(G.ps[2].cover,0);
 assert.deepEqual(G.pile,[8]);assert.equal(mine().hand.at(-1),8);
}
new Function('assert',rules+'\n('+verify+')()')(assert);
const src=html.replace(/\}\)\(\);\s*<\/script>/,`
window.scene=()=>{
 clearTimeout(timer);hideDialog();groupTipSeen=pileTipSeen=true;
 init(4,[4,0,6,7]);begin(0);G.pile=[4,4,33];G.pileCover=2;pump();
};
window.state=()=>[G.pile,G.pileCover,mine().hand.at(-1),G.source,moving];
})();</script>`);
(async()=>{
 const browser=await require('../scripts/browser.cjs')();
 try{
  const page=await browser.newPage({offline:true,hasTouch:true});
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(5000);
  await page.setContent(src);
  const tap=k=>page.locator('[data-do="'+k+'"]').tap();
  for(const [width,height] of [[1366,768],[320,568],[844,390]]){
   await page.setViewportSize({width,height});await page.evaluate(()=>scene());
   await tap('before');
   assert.equal(await page.locator('.recover button').count(),2);
   assert.equal(await page.locator('.recover .facedown').count(),1);
   await tap('take 4 1');await page.waitForFunction(()=>!state()[4]);
   assert.deepEqual(await page.evaluate(()=>state()),[[4,33],1,4,'奸雄',false]);
   await tap('pile');
   assert.match(await page.locator('#overlay').innerText(),/非打出的牌/);
   assert.equal(await page.locator('.pileTiles [data-t="4"]').count(),1);
   assert.equal(await page.locator('.pileTiles [data-t="33"]').count(),0);
   console.log(width,height,'奸雄回收、扣牌保护与张数更新通过');
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
