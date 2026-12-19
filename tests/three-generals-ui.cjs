const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const html=fs.readFileSync(path.join(__dirname,'../三国雀弈.html'),'utf8');
const src=html.replace(/\}\)\(\);\s*<\/script>/,()=>{
 return `
 window.scene=(id,op=0,left)=>{
   clearTimeout(timer);hideDialog();clearAction();stopVoice();groupTipSeen=pileTipSeen=true;
   init(id,op&&id===22?[3,id,7,2]:[id,3,7,2]);begin(op?1:0);fromWall();
   mine().hand=[0,0,4,6,8,10,12,14,16,18,20,22,24];
   if(id===21)mine().jujia=[28,29,30];
   if(op&&id===22){
     actor().hand.splice(0,3,4,5,op===1?6:31);
     botDoubts=()=>false;
     openGroup(openChoices(actor()).findIndex(m=>m.tiles.join()===(op===1?'4,5,6':'4,5,31')&&m.declared.join()==='4,5,6'));
   }else if(op){
     G.phase='turn';
   }else{
     mine().hand.push(33);botDoubts=()=>true;
     if(id===23)mine().quanji=3;
     if(id===22)mine().hand=[4,5,31,9,10,11,18,19,20,24,25,26,28,28];
   }
   if(left!=null)G.deck.length=left;
   pump();
 };
 window.snapshot=()=>({phase:G.phase,hand:mine().hand,charges:mine().quanji,stored:mine().jujia,
   uses:mine().opened,melds:mine().melds,river:mine().river,pile:G.pile,votes:G.gu?.votes,shown:G.gu?.shown,deck:G.deck});
 window.decodeNew=async()=>{
   const ac=new OfflineAudioContext(1,16000,16000);
   return Promise.all(voiceClips.slice(21).flat().map(async ([line,mp3])=>{
     const buf=await ac.decodeAudioData(Uint8Array.from(atob(mp3),c=>c.charCodeAt(0)).buffer);
     return [line,buf.duration];
   }));
 };
 })();</script>`;
});
(async()=>{
 const browser=await require('../scripts/browser.cjs')();
 try{
   const page=await browser.newPage({offline:true,hasTouch:true,reducedMotion:'reduce'});
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   page.on('request',r=>{if(!/^(data|blob):/.test(r.url()))errors.push(r.url())});
   page.setDefaultTimeout(3000);
   const el=k=>page.locator('[data-do="'+k+'"]').first();
   const tap=k=>el(k).tap();
   const snap=()=>page.evaluate(()=>snapshot());
   const start=(id,op,left)=>page.evaluate(args=>scene(...args),[id,op,left]);
   const screenshot=async name=>{if(process.env.CAPTURE)await page.screenshot({path:'test-results/'+name+page.viewportSize().width+'.jpg',quality:90})};
   const onScreen=async k=>{
     const b=await el(k).boundingBox(),v=page.viewportSize();
     assert(b&&b.x>=-1&&b.y>=-1&&b.x+b.width<=v.width+1&&b.y+b.height<=v.height+2,JSON.stringify([k,b,v]));
   };
   for(const [width,height] of [[1366,768],[320,568],[360,740],[844,390]]){
     await page.setViewportSize({width,height});await page.setContent(src);
     assert.equal(await page.locator('.gallery .card').count(),31);
     for(const [id,key] of [[21,'mizhu'],[22,'yuji'],[23,'zhonghui'],[24,'xiahoudun'],[25,'dianwei'],[26,'lingcao'],[27,'zhenji'],[28,'zhouchu'],[29,'jianyong'],[30,'wanglang']]){
       await tap('hero '+id);
       assert(await page.locator('.card.selected .'+key).evaluate(e=>getComputedStyle(e,'::before').backgroundImage.startsWith('url("data:image/webp')));
       if(id===22)await screenshot('gu-lobby');
       await onScreen('start');
     }
     if(width===1366){
       const audio=await page.evaluate(()=>decodeNew());assert.equal(audio.length,30);
       assert(audio.every(([s,d])=>s&&d>1&&d<5));assert.equal(new Set(audio.map(x=>x[0])).size,30);
     }
     await start(21,1);await onScreen('jujia');assert.equal(await page.locator('.extras .tile').count(),0);
     await tap('jujia');assert.equal(await page.locator('.vaultFace .tile').count(),3);
     assert.equal(await el('finishKeji').count(),0);assert.equal((await snap()).phase,'turn');
     await screenshot('ju-view');await page.locator('#overlay footer button').tap();
     await start(21);assert.equal(await el('jujia').count(),1);await screenshot('ju-board');await onScreen('play');await tap('jujia');
     await screenshot('ju-trade');await onScreen('finishKeji');
     await page.locator('.starTile').first().tap();await tap('tile 0');await tap('finishKeji');
     assert.deepEqual((await snap()).stored,[0,29,30]);await tap('jujia');
     await tap('tile 0');await page.locator('.starTile').last().tap();await tap('finishKeji');
     assert.deepEqual((await snap()).stored,[0,29,0]);
     await start(23);await tap('quanji');await tap('cancelGift');assert.equal((await snap()).charges,3);
     await tap('quanji');await tap('target 1');assert.equal((await snap()).charges,2);
     assert(await page.locator('.starSlot small').evaluateAll(els=>{
       const [a,b]=els.map(el=>el.getBoundingClientRect());return a.right<b.left;
     }));
     await screenshot('quan-trade');
     await page.locator('.starTile').first().tap();await tap('tile 0');
     await page.locator('.starTile').last().tap();await tap('tile 1');await tap('finishKeji');
     assert.equal(await el('quanji').count(),0);assert.equal((await snap()).hand.length,14);
     await start(22);await tap('groups');await tap('guTile 0');await tap('guTile 1');await tap('guTile 2');
     assert.equal(await page.locator('.showOption').count(),2);
     await screenshot('gu-declare');await page.locator('.showOption').last().tap();
     const ok=page.locator('[data-do^="confirmGroup"]');
     await ok.tap();
     assert.equal((await snap()).phase,'guReveal');assert.deepEqual((await snap()).river,[]);
     await onScreen('guResolve');await tap('guResolve');
     let g=await snap();assert.equal(g.phase,'guResult');assert.equal(g.uses,1);
     assert.deepEqual(g.river,[]);assert.deepEqual(g.pile.slice(0,3),[4,5,31]);assert.equal(g.pile.length,6);assert.equal(g.hand.length,14);
     await onScreen('guContinue');await tap('guContinue');
     assert.equal(await el('groups').count(),0);
     await start(22);g=await snap();await tap('groups');
     for(const t of [9,10,11]){
       const index=g.hand.indexOf(t);await tap('guTile '+index);
     }
     await page.locator('.showOption').filter({hasText:'真牌'}).tap();await ok.tap();await tap('guResolve');
     for(let i=0;i<3;i++){
       assert.equal((await snap()).phase,'guPick');
       await onScreen('guDiscard 1');if(!i)await screenshot('gu-pick');
       await tap('guDiscard 1');
     }
     g=await snap();assert.equal(g.shown.length,3);assert.equal(g.melds.length,1);assert.equal(g.uses,1);
     await tap('guContinue');assert.equal(await el('groups').count(),1);
     await start(22,1);
     assert.equal(await page.locator('.skillbox .tile').count(),3);await screenshot('gu-vote');
     await tap('doubt 1');assert.equal((await snap()).phase,'guReveal');
     await tap('guResolve');g=await snap();
     assert.equal(g.shown[0].tiles.length,2);assert.equal(g.phase,'guResult');
     assert.equal(g.hand.length,13);assert(g.shown[0].tiles.includes(g.pile[0]));
     await start(22,2);const before=await snap();
     assert.equal(await page.locator('.skillbox [data-t="31"]').count(),0);
     await tap('doubt 1');await tap('guResolve');assert.equal((await snap()).phase,'guBottom');assert.equal((await snap()).hand.at(-1),before.deck[3]);
     await screenshot('gu-bottom');await tap('tile 13');await tap('guReply');
     assert.equal((await snap()).pile.at(-1),before.deck[3]);
     await start(22,2);await tap('doubt 0');await tap('guResolve');assert.equal((await snap()).phase,'guResult');
     assert.equal(await page.locator('.skillbox [data-t="31"]').count(),1);assert.deepEqual(errors,[]);
     assert.deepEqual(await page.locator('.melds .declared .tile').evaluateAll(tiles=>tiles.map(t=>Number(t.dataset.t))),[4,5,31]);
     await start(22,2,3);await tap('doubt 1');await tap('guResolve');
     assert.equal((await snap()).phase,'guBottom');assert.equal((await snap()).deck.length,2);
     await start(22,2,0);await tap('doubt 1');await tap('guResolve');
     assert.equal((await snap()).phase,'end');assert.equal(await page.locator('.skillbox').count(),0);
     assert.match(await page.locator('.result .flank').innerText(),/蛊惑质疑.*流局/);
     await start(22,1,0);await tap('doubt 1');await tap('guResolve');
     assert.equal((await snap()).phase,'guResult');assert.deepEqual(errors,[]);
     console.log(width,height,'巨贾常驻与换牌、权计、两次蛊惑、质疑与随机展示通过');
   }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
