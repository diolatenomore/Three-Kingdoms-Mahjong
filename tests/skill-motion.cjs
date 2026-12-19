const fs=require('node:fs'),assert=require('node:assert/strict');
const html=fs.readFileSync(__dirname+'/../三国雀弈.html','utf8');
const src=html.replace(/\}\)\(\);\s*<\/script>/,()=>`
window.runSkills=async(rate,stop)=>{
 speed=rate;groupTipSeen=pileTipSeen=true;sound=false;
 const base=[0,0,1,2,4,5,6,7,8,9,10,11,12];
 const setup=(id,cur=0)=>{
   clearTimeout(timer);clearAction();stopVoice();
   init(id,[id,6,7,3],0,{id:-1},cur);
   actor().hand=base.slice();G.deck=seq(34).concat(seq(34));render();
   return actor();
 };
 function check(key,expected,hidden=[]){
   const cards=Array.from(document.querySelectorAll('[data-motion]'));
   const types=cards.map(n=>n.dataset.motion);
   if(types.join()!==(reducedMotion()?'':expected))throw Error(key+' '+types);
   for(const n of cards)if(hidden.includes(n.dataset.motion)&&n.querySelector('[data-t]'))throw Error(key+' revealed hand');
   if(!moving&&main.inert)throw Error('input blocked');
   if(stop===key){
     for(const a of document.getAnimations()){a.pause();a.currentTime=220}
     return true;
   }
 }
 let p=setup(0);fromWall();render();swap([0,1,2,3]);render();
 if(check('swap','pile,pile,pile,pile,gain,gain,gain,gain'))return;
 if(!reducedMotion()&&new Set([...document.querySelectorAll('.hand .tile')].filter(x=>x.getAnimations().some(a=>Number(a.effect.getKeyframes()[0].opacity)<1))).size!==4)throw Error('duplicate landings');
 setup(0,1);actor().id=0;fromWall();render();swap([0,1]);render();check('private','pile,pile,gain,gain',['gain']);
 p=setup(26);p.melds=[{type:'碰',tiles:[1,1,1]}];p.hand.splice(0,3);render();fromWall();render();
 check('dujin','draw,gain');finishDujin([1]);render();check('drop','pile');
 setup(27);fromWall();render();G.deck=[3,20,1];startLuoshen();render();check('luo','gain');
 judgeLuoshen();render();check('break','pile');finishLuoshen([0]);render();check('end','pile');
 setup(15);ingenuity(2);render();check('invent','gain');
 setup(11);G.deck.unshift(27);fromWall();render();play(13,true);render();afterPass();render();check('chain','gain');
 setup(8);fromWall();render();openGroup(0);render();check('roar','meld,meld,meld,gain');
 p=setup(2,1);G.ps[1].id=24;mine().hand=base.slice();p.hand.push(0);play(13);render();G.ai=[];resolveClaim({type:'碰',need:[0,0]});render();
 if(check('gang','claim,meld,meld,pile,pile,gain,gain'))return;
 setup(24);actor().hand.push(2);play(13);G.ps[1].hand=[2,2,...base.slice(2)];render();
 G.ai=[{i:1,type:'碰',need:[2,2]}];resolveClaim();render();G.effects[11]=true;finishGanglie([0,1]);render();
 check('covered','pile,pile,gain,gain',['pile','gain']);
 for(const id of [12,21]){
   p=setup(id);fromWall();p.charge=1;if(id===12)startKeji(1);else startExchange(21,p.jujia);
   swapKeji(0,3);render();finishKeji();render();check('exchange',id===12?'top,gain':'store,gain');
 }
 setup(22);fromWall();declareGuhuo({tiles:[0,0,1],declared:[0,0,0],type:'明刻'});G.phase='guVote';G.gu.votes=[1,2];voteGuhuo(false);render();resolveGuhuo();render();
 check('caught','pile,pile,pile,gain,gain,gain,gain,pile,gain,pile');
 setup(22);fromWall();declareGuhuo({tiles:[0,1,2],declared:[0,1,2],type:'明顺'});G.phase='guVote';G.gu.votes=[1];voteGuhuo(false);render();resolveGuhuo();render();
 check('true','meld,meld,meld');discardGuhuo(0);render();check('challenge','pile,gain',['gain']);
 setup(9);fromWall();render();play(0);render();resolveClaim();render();
 if(!reducedMotion()&&!document.querySelector('.motionNote')?.textContent.includes('鬼才'))throw Error('seal');
 setup(14);transform(mine(),20);render();
 if(!!document.querySelector('.motionForm')===reducedMotion())throw Error('form');
 setup(16);mine().rende=10;G.ps[1].hand=[0,1,2,3,4,5,9,10,11,18,19,20,27];
 mine().hand.push(27);play(13);render();settleDiscard([1]);redirect(2);render();
 if(!reducedMotion()&&!document.querySelector('.motionNote')?.textContent.includes('转移点炮'))throw Error('redirect');
 if(reducedMotion())return;
 for(const id of [25,20,10,16]){
   p=setup(id);
   if(id===10){raid(1);await playMoves(G.movements.splice(0));returnCard(1)}
   else{
     fromWall();render();
     if(id===16){G.ps[1].hand=base.slice();gift(1,2)}
     else{
       const kong={type:'暗杠',tiles:[6,6,6,6]};
       const meld={type:'碰',tiles:[4,4,4]};
       p.melds=[kong];G.ps[1].melds=[kong,meld];render();
       if(id===25)qiangxi(new Map([[0,0]]));else fencheng();
     }
   }
   const done=playMoves(G.movements.splice(0));
   if(check('move'+id,({25:'pile,pile,pile,pile',20:'pile,pile,pile,pile,pile',10:'draw',16:'gain'})[id]))return;
   await done;
 }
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
   await page.evaluate(s=>runSkills(s),speed);
   await page.waitForFunction(()=>!document.querySelector('.basicFlights,.inTransit'),null,{timeout:2200});
   console.log(width,'OK');
 }
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.evaluate(()=>runSkills(1));
 assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
