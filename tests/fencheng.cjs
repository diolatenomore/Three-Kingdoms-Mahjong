const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const html=fs.readFileSync(path.join(__dirname,'../三国雀弈.html'),'utf8');
const rules=html.slice(html.indexOf('const HERO='),html.indexOf('const ink='));
function setup(seat=0){
 const ids=[20,12,16,3];
 [ids[0],ids[seat]]=[ids[seat],ids[0]];
 init(ids[0],ids,3,{id:-1});
 Object.assign(G,{cur:seat,phase:'turn',source:'摸牌',drawn:true,deck:seq(34)});
 for(const p of G.ps)p.hand=[1,3,5,7,9,11,13,15,17,21,23,27,30];
 actor().hand.push(33);
 return actor();
}
function groups(i,...types){
 const p=G.ps[i];
 p.melds=types.map((type,k)=>({type,tiles:type.includes('杠')?Array(4).fill(29+k):
   ['吃','明顺'].includes(type)?[9,10,11]:[12,12,12]}));
 p.hand.splice(0,3*types.length);
}
function verify(){
 const calls=[];
 skillCue=(p,id,charging=false)=>calls.push([id,charging]);
 const cards=()=>copySort(G.deck.concat(G.pile,G.ps.flatMap(q=>q.hand.concat(q.river,q.melds.flatMap(m=>m.tiles)))));
 const checked=()=>assert.deepEqual(calls.splice(0),[[20,true]]);
 assert.equal(HERO[20][0],'李儒');assert(!HERO[20][5].includes('流局'));
 for(const type of ['吃','碰','杠']){
   const p=setup();p.fencheng=5;p.hand=type==='吃'?[0,1]:[2,2,2];
   G.cur=3;G.last={t:2,from:3};G.ps[3].river=[2];G.ai=[];
   const o=options(0).find(o=>o.type===type);assert(o);assert(!calls.length);
   resolveClaim(o);assert.equal(p.fencheng,6);checked();
   assert(!gainCharge(p,20));assert(!calls.length);
 }
 let p=setup();p.hand=[5,5,5,5];p.fencheng=0;
 openGroup(0);assert.equal(p.fencheng,0);assert(!calls.length);
 kong(kongs(p)[0]);assert(!calls.length);G.ai=[];resolveClaim();
 checked();assert.equal(p.fencheng,1);
 p=setup();p.fencheng=0;p.hand=[4,4,4,4];kong(kongs(p)[0]);checked();
 p=setup();p.fencheng=3;groups(0,'碰');p.hand.push(12);
 kong(kongs(p).find(k=>k.type==='加杠'));
 G.ps[1].hand=[0,1,2,3,4,5,18,19,20,27,27,27,12];
 G.ai=[{type:'胡',i:1}];resolveClaim();assert.equal(p.fencheng,3);assert(!calls.length);
 nextOpening=()=>({id:2});redeal();assert.equal(p.fencheng,3);
 p=setup();groups(0,'明顺');fencheng();assert.equal(p.fencheng,4);
 groups(1,'吃','碰','明刻','明顺');groups(2,'暗杠','杠','加杠');
 groups(3,'明顺');G.ps[3].shown=[30];G.ps[3].vault=33;
 p.fencheng=3;fencheng();assert.equal(G.deck.length,34);p.fencheng++;
 const before=cards(),self=JSON.stringify(p.melds);
 fencheng();fencheng();assert.equal(p.fencheng,0);assert.equal(G.phase,'turn');
 assert.deepEqual(calls.splice(0),[[20,false]]);assert.deepEqual(before,cards());
 assert.equal(JSON.stringify(p.melds),self);
 assert.deepEqual(G.ps[1].hand,seq(12).concat(30));
 assert.deepEqual(G.pile.slice(0,12),[9,10,11,12,12,12,12,12,12,9,10,11]);
 assert.equal(G.pile.length,27);assert(G.ps.every(q=>!q.river.length));assert.equal(G.ps[3].vault,33);
 assert.deepEqual(G.ps[3].shown,[30]);assert.equal(G.deck[0],24);
 for(const q of G.ps.slice(1)){assert.equal(q.melds.length,0);assert.equal(q.hand.length,13)}
 p=setup();G.effects[23]=Infinity;G.ps[2].hp=0;
 for(const i of [1,2,3])groups(i,'吃');
 G.deck=seq(6);fencheng();assert.equal(G.phase,'turn');assert.equal(G.deck.length,0);
 assert.deepEqual(G.ps[3].hand.slice(0,3),[0,1,2]);assert.equal(G.ps[2].melds.length,1);
 p=setup();groups(1,'碰');groups(2,'杠');groups(3,'吃');
 G.deck=seq(5);const all=cards();fencheng();
 assert.equal(G.phase,'turn');assert(!G.shortage);assert.deepEqual(all,cards());
 assert.equal(G.ps[3].melds.length,0);assert.equal(G.deck.length,3);assert.equal(p.fencheng,0);
 assert.deepEqual(G.pile,[9,10,11]);finish([],'流局');redeal();assert.deepEqual(G.pile,[]);assert.equal(p.fencheng,0);assert(G.ps.every(q=>q.hand.length===13));
 p=setup(3);groups(0,'加杠','暗杠');groups(1,'吃');
 G.deck=seq(9);botTurn(p);assert.deepEqual(G.changed,seq(6));
 assert.equal(G.phase,'turn');assert.equal(G.cur,3);assert.equal(mine().hand.length,13);
 assert.equal(G.pile.length,11);assert.equal(mine().river.length,0);assert.equal(G.deck.length,0);
 p=setup();p.fencheng=2;G.ps[1].charge=3;G.ps[2].rende=8;
 G.effects[10]=Infinity;skillSwap();gainCharge(G.ps[2],20);
 nextOpening=()=>({id:4});finish([],'流局');redeal();
 assert.equal(p.id,-1);assert(!gainCharge(p,20));assert.equal(p.fencheng,3);
 nextOpening=()=>({id:2});finish([],'流局');redeal();
 assert.equal(p.id,20);assert.equal(p.fencheng,3);
 assert.equal(G.ps[1].charge,3);assert.equal(G.ps[2].rende,8);
 G.effects[20]=Infinity;G.event={id:20};G.pending=1;assignWine();
 assert.equal(p.fencheng,0);finish([],'流局');assert.equal(p.fencheng,3);
 for(const mode of [0,1,2,3]){
   const initial=4;
   init(20,[20,12,16,3],mode);
   assert.deepEqual(G.ps.map(q=>q.fencheng),[initial,0,0,0]);
   init(12,[12,20,16,3],mode);
   assert.equal(G.ps[1].fencheng,initial);
   init(14,[14,12,16,3],mode);pickForm(20);
   assert.equal(mine().fencheng,initial);
 }
 init(20,[20,12,16,3],3,{id:4});
 assert.equal(mine().id,-1);assert.equal(mine().fencheng,4);
 calls.length=0;
 p=setup();G.cur=1;equipExtra(actor(),20);gainCharge(actor(),20);checked();
 play(0);assert.deepEqual(calls.splice(0),[[12,true]]);
 assert.equal(G.ps[1].charge,1);assert.equal(G.ps[1].fencheng,1);
 setup();G.cur=1;actor().charge=5;play(0);assert(!calls.length);
 setup();G.cur=2;gift(0,0);assert.deepEqual(calls.splice(0),[[16,false]]);
 assert.equal(actor().rende,1);
 console.log('焚城、三种杠、被动蓄力语音、逆序、流局、双技能与血战续局通过');
}
new Function('assert',rules+'\n'+setup+'\n'+groups+'\n('+verify+')()')(assert);

async function ui(){
 const browser=await require('../scripts/browser.cjs')();
 try{
   const page=await browser.newPage({offline:true,hasTouch:true});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(5000);
   await page.setContent(html.replace(/\}\)\(\);\s*<\/script>/,`
     ${setup}
     ${groups}
     window.scene=seat=>{
       stopVoice();clearTimeout(timer);hideDialog();groupTipSeen=pileTipSeen=true;mode=3;speed=4;
       setup(seat);groups((seat+1)%4,'吃');groups((seat+2)%4,'碰');groups((seat+3)%4,'暗杠');
       actor().fencheng=4;gainCharge(actor(),20);render();
       if(seat){botTurn(actor());pump()}
     };
     window.state=()=>[actor().fencheng,G.deck.length,mine().hand.length,moving];
     window.voiceTest=id=>{
       stopVoice();setup();G.cur=id===12?1:2;
       if(id===12)play(0);else gift(0,0);
       return [...liveVoices].map(c=>[c.id,c.charge]);
     };
     window.voiced=(kind,id=20)=>[...liveVoices].some(c=>c.source&&c.id===id&&
       (kind==='preview'?c.preview:!c.preview&&c.charge===(kind==='charge'))&&
       voiceClips[id].some(([text])=>text===c.text));
     window.skillLines=id=>voiceClips[id].map(([text])=>text);
     window.checkCalls=async()=>{
       stopVoice();
       const li=setup();
       for(const word of ['吃','碰','亮牌','胡']){
         actionCue(word,[li]);
         const male=await voiceBuffers.get(actionClips[word][0]);
         if(!male||![...liveVoices].some(c=>c.action===word&&c.source?.buffer===male))return false;
         stopVoice();
       }
       clearAction();
       return true;
     };
     window.home=lobby;
     })();<\/script>`));
   const button=k=>page.locator('[data-do="'+k+'"]').first();
   assert.deepEqual(await page.evaluate(()=>skillLines(12)),['忍到今日，正是时候！','静观多时，该出手了。','藏锋不露，只等这一刻。']);
   assert.equal(await page.evaluate(()=>skillLines(20).length),3);
   for(const [width,height] of [[1366,768],[320,568],[844,390]]){
     await page.setViewportSize({width,height});
     await page.emulateMedia({reducedMotion:width===1366?'no-preference':'reduce'});
     await button('hero 20').tap();
     await page.waitForFunction(()=>voiced('preview'));
     assert(await page.locator('.card.selected .liru').evaluate(el=>getComputedStyle(el,'::before').backgroundImage.includes('data:image/webp')));
     assert(await page.locator('.start').evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight));
     if(process.env.SHOTS)await page.screenshot({path:'test-results/liru'+width+'.png'});
     await page.evaluate(()=>scene(0));await page.waitForFunction(()=>voiced('charge'));
     assert.match(await page.locator('#caption b').innerText(),/焚城 \+1/);
     assert.match(await page.locator('.mine .bio').innerText(),/焚城 · 5\/6/);
     if(process.env.SHOTS)await page.screenshot({path:'test-results/charge'+width+'.png'});
     await button('fencheng').tap();await page.waitForFunction(()=>voiced('cast'));
     await page.waitForFunction(()=>!state()[3]);
     assert.deepEqual(await page.evaluate(()=>state()),[1,25,14,false]);
     assert.equal(await button('fencheng').count(),0);
     assert.equal(await page.locator('.river .tile').count(),0);
     await page.evaluate(()=>scene(1));
     await page.waitForFunction(()=>!state()[3]);
     assert.equal(await page.locator('.handtile').count(),13);
     assert.equal(await page.locator('.r0 .tile').count(),0);
     await page.evaluate(()=>home());
     console.log(width,height,'李儒选将、语音、发动与电脑拆杠通过');
   }
   assert.deepEqual(await page.evaluate(()=>voiceTest(12)),[[12,true]]);
   await page.waitForFunction(()=>voiced('charge',12));
   assert.match(await page.locator('#caption b').innerText(),/克己 \+1/);
   assert.deepEqual(await page.evaluate(()=>voiceTest(16)),[[16,false]]);
   assert(await page.evaluate(()=>checkCalls()));
   assert.deepEqual(errors,[]);
 }finally{await browser.close()}
}
ui().catch(e=>{console.error(e);process.exitCode=1});
