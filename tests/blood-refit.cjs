const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const html=fs.readFileSync(path.join(__dirname,'../三国雀弈.html'),'utf8');
const rules=html.slice(html.indexOf('const HERO='),html.indexOf('const ink='));
new Function('assert',rules+'\n('+verify.toString()+')()')(assert);
function verify(){
 init(0,[0,3,4,6],2,{id:26});
 G.world=4;mine().hand[0]=0;
 const pool=eventPool(),rand=Math.random;
 assert.equal(pool.length,22);
 try{
   for(let j=0;j<pool.length;j++){
     let draws=0;
     Math.random=()=>draws++===0?(j+.5)/pool.length:0;
     assert.equal(rollEvent(),pool[j]===18?pool[0]:pool[j]);
     assert.equal(draws,pool[j]===18?2:1);
   }
 }finally{Math.random=rand}
 G.previousEvents=[7,5];G.currentEvents=[9];
 assert.deepEqual(eventPool(),pool.filter(i=>![7,5,9].includes(i)));
 assert(eventPool().includes(14));
 for(const kind of ['rob','fury','draw','winner','out']){
   init(0,[0,3,4,6],3,{id:26});
   const p=mine();p.hand=seq(13);
   if(kind==='out')p.hp=1;
   if(kind==='rob'||kind==='fury'){
     p.hand.unshift(33);G.last={from:0,t:33,[kind]:true};
   }
   finish(kind==='draw'?[]:[kind==='winner'?0:1],kind);
   if(kind==='fury')G.battle.keep=[0];
   if(kind==='winner')G.battle.keep=[0,1,2];
   assert.equal(!!canRefit(0),['rob','fury'].includes(kind));
   if(canRefit(0)){
     assert.deepEqual(carryHand(0),seq(13));
     G.battle.recast=seq(13);
   }
   redeal();
   assert.equal(p.hand.length,kind==='out'?0:13);
   if(kind==='winner')assert([0,1,2].every(t=>p.hand.includes(t)));
 }
 init(0,[0,3,null,null],3,{id:26});
 const p=mine();
 p.hand=[7];
 p.melds=[{type:'吃',tiles:[5,6,7]},{type:'暗杠',tiles:[8,8,8,8]},
   {type:'加杠',tiles:[9,9,9,9]},{type:'杠',tiles:[10,10,10,10]}];
 finish([1],'自摸');
 const b=G.battle,wall=G.deck.slice(),hp=p.hp;
 b.groups=[3,1,2,0];
 for(const invalid of [[1],[0,0],[-1]]){
   b.recast=invalid;redeal();
   assert.equal(G.stage,1);assert.deepEqual(G.deck,wall);
 }
 b.recast=[0];G.deck=[33];refit(0);
 assert.deepEqual(copySort(p.hand),[5,6,7,8,8,8,9,9,9,10,10,10,33]);
 assert.deepEqual(copySort(G.pile),[8,9,10]);
 assert.equal(p.melds.length,0);assert.equal(p.hp,hp);
 p.hand=[0,3,6,9,12,15,18,21,24,27,28,29,30];
 assert(botRefit(p,p.hand).recast.length>3);
 // 旧牌墙完全用尽时，先加入完整一套，再给多名赢家补牌和未胡者重铸。
 init(0,[0,3,6,null],3,{id:26});
 finish([1,2],'一炮多响');G.deck=[];G.battle.recast=seq(13);
 const originalShuffle=shuffle;
 let sizes=[];
 shuffle=a=>{sizes.push(a.length);return a};
 redeal();shuffle=originalShuffle;
 assert.equal(sizes[0],136);
 assert.equal(G.deck.length,136-20-13);
 assert.deepEqual(mine().hand,seq(13).map(i=>(20+i)>>2));
 for(const i of living())assert.equal(G.ps[i].hand.length,13);
}
const src=html.replace(/\}\)\(\);\s*<\/script>/,`
window.setup=()=>{
 clearTimeout(timer);hideDialog();clearAction();stopVoice();groupTipSeen=pileTipSeen=true;mode=3;
 init(0,[0,3,null,null],3,{id:26});
 mine().hand=seq(7);mine().melds=[{type:'碰',tiles:[12,12,12]},{type:'暗杠',tiles:[20,20,20,20]}];
 G.ps[1].hand=[0,1,2,3,4,5,6,7,8,9,9,9,10,10];
 finish([1],'自摸');G.deck=Array(20).fill(33);shuffle=a=>a;pump();
};
window.state=()=>({hand:copySort(mine().hand),melds:mine().melds.length,stage:G.stage});
window.shortage=m=>{
 clearTimeout(timer);hideDialog();clearAction();stopVoice();groupTipSeen=pileTipSeen=true;mode=m;
 init(12,[12,16,null,null],m,{id:m?26:-1},0);
 mine().charge=4;G.ps[1].rende=7;if(blood())mine().hp=1.5;
 G.deck=[0];nextOpening=()=>({id:26});
 if(m){G.pending=m===2?2:1;announce(16)}
 else{fromWall();startKeji(1)}
 pump();
};
window.snapshot=()=>[G.mode,G.stage,mine().charge,G.ps[1].rende,mine().hp??null,G.dealer];
})();</script>`);
(async()=>{
 const browser=await require('../scripts/browser.cjs')();
 try{
   const page=await browser.newPage({offline:true,hasTouch:true,reducedMotion:'reduce'});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));page.setDefaultTimeout(3500);
   await page.setContent(src);
   const tap=k=>page.locator('[data-do="'+k+'"]').tap();
   for(const [width,height] of [[1366,768],[320,568],[844,390]]){
     await page.setViewportSize({width,height});
     for(const m of [0,1,2,3]){
       await page.evaluate(m=>shortage(m),m);
       if(m)await tap('omen');
       const box=page.locator('.drawResult');
       assert.match(await box.innerText(),m?/逐鹿中原.*流局/:/克己.*流局/);
       assert(await box.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
       await tap('redeal');
       assert.deepEqual(await page.evaluate(()=>snapshot()),[m===3?1:m,2,m?4:3,7,m===3?1.5:null,1]);
       assert.equal(await box.count(),0);
     }
     for(const [actions,hand,melds] of [
       [[],[0,1,2,3,4,5,6],2],
       [['refitCard 0','refitCard 2','refitCard 4','refitCard 6'],[1,3,5,33,33,33,33],2],
       [['refitCard 2','refitGroup 0'],[0,1,3,4,5,6,12,12,12,33],1],
       [['refitGroup 1','refitCard 0'],[1,2,3,4,5,6,20,20,20,33],1],
       [['refitGroup 1','recastAll','refitGroup 0'],[12,12,12,20,20,20,33,33,33,33,33,33,33],0],
       [['refitGroup 0','refitGroup 1','refitGroup 0'],[0,1,2,3,4,5,6,20,20,20],1],
       [['recastAll','refitGroup 0','resetRefit'],[0,1,2,3,4,5,6],2]
     ]){
       await page.evaluate(()=>setup());
       for(const k of actions)await tap(k);
       assert.equal(await page.locator('.refit .recast button').count(),7);
       await tap('redeal');
       assert.deepEqual(errors,[]);
       assert.deepEqual(await page.evaluate(()=>state()),{hand,melds,stage:2});
     }
     console.log(width,height,'保留、任意重铸、多组收回、杠取三弃一、取消选择通过');
   }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
