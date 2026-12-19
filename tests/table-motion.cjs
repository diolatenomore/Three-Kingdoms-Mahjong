const fs=require('node:fs'),assert=require('node:assert/strict');
const html=fs.readFileSync(__dirname+'/../三国雀弈.html','utf8');
const src=html.replace(/\}\)\(\);\s*<\/script>/,()=>`
window.runMotion=(rate)=>{
 speed=rate;groupTipSeen=pileTipSeen=true;sound=false;
 const observed={};
 function record(key){
   render();
   if(moving||main.inert)throw Error('blocked input');
   const nodes=[...document.querySelectorAll('[data-motion]')];
   observed[key]=nodes.map(n=>n.dataset.motion);
   if(nodes.some(n=>getComputedStyle(n).pointerEvents!=='none'))throw Error('pointer interception');
   if(['hidden','bot'].includes(key)&&nodes.some(n=>n.querySelector('[data-t]')))throw Error('concealed face');
   if(nodes.length&&nodes[0].getAnimations()[0].effect.getTiming().duration>600/Math.sqrt(rate))throw Error('speed');
 }
 init(2,[2,6,7,3],0,{id:-1},0);render();
 const p=mine();p.hand=[0,0,0,0,1,2,3,4,5,6,7,8,9];G.deck.unshift(10);
 fromWall();record('draw');
 kong({type:'暗杠',t:0});record('kong');
 play(1);record('out');
 G.ps[1].hand=[2,2,3,4,5,6,7,8,9,10,11,12,13];
 G.ai=[{i:1,type:'碰',need:[2,2]}];resolveClaim();record('pong');
 G.ps[1].hand.push(2);G.source='摸牌';render();
 kong({type:'加杠',t:2,j:0});record('offer');G.ai=[];resolveClaim();record('add');
 begin(2);fromWall();record('bot');
 G.ps[2].cover=0;play(0);record('hidden');
 init(2,[2,6,7,3],0,{id:-1},0);
 mine().hand=[0,1,2,3,4,5,9,10,11,18,19,20,27];G.deck.unshift(27);fromWall();render();
 selfWin();record('win');
 for(const rob of [true,false]){
   init(2,[2,6,7,3],0,{id:-1},3);
   for(const q of G.ps.slice(0,2))q.hand=[0,1,2,3,4,5,9,10,11,18,19,20,27];
   actor().hand.push(27);
   if(rob){
     actor().melds.push({type:'碰',tiles:[27,27,27]});
     render();kong({type:'加杠',j:0,t:27});
   }else play(13);
   render();G.ai=[{i:1,type:'胡'}];resolveClaim({type:'胡'});record(rob?'rob':'multi');
 }
 for(const type of ['吃','杠']){
   init(2,[2,6,7,3],0,{id:-1},3);
   mine().hand=[0,1,2,2,2,3,4,5,9,10,11,18,19];
   actor().hand.push(2);play(13);render();G.ai=[];
   resolveClaim({type,need:type==='吃'?[0,1]:[2,2,2]});record(type);
 }
 init(2,[2,6,7,3],0,{id:-1},0);
 mine().hand=[0,1,2,3,4,5,9,10,11,18,19,20,27];fromWall();render();
 openGroup(0);record('open');
 return observed;
};
})();</script>`);
(async()=>{
 const browser=await require('../scripts/browser.cjs')();
 try{
 const page=await browser.newPage({offline:true});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.setContent(src);
 for(const [width,height,speed] of [[1366,768,1],[390,844,2],[844,390,4]]){
   await page.setViewportSize({width,height});
   const result=await page.evaluate(s=>runMotion(s),speed);
   console.log(width,result);
   assert.deepEqual(result,{draw:['draw'],kong:['meld','meld','meld','meld','draw'],out:['discard'],pong:['claim','meld','meld'],offer:['offer'],add:['add','draw'],bot:['draw'],hidden:['discard'],win:['win'],rob:['win','win'],multi:['win','win'],吃:['meld','meld','claim'],杠:['claim','meld','meld','meld','draw'],open:['meld','meld','meld']});
   await page.waitForFunction(()=>!document.querySelector('.basicFlights'),null,{timeout:2000});
 }
 await page.emulateMedia({reducedMotion:'reduce'});
 assert(Object.values(await page.evaluate(()=>runMotion(1))).every(a=>!a.length));
 assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
