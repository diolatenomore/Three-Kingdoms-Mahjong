// 从离线成品的真实出牌入口检查首帧按钮、等待和技能结算。
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const html=fs.readFileSync(path.join(__dirname,'../三国雀弈.html'),'utf8');
const src=html.replace(/\}\)\(\);\s*<\/script>/,`
window.discardCase=({id,t,need,from=1,rule=-1,rate=4})=>{
 clearTimeout(timer);hideDialog();clearAction();stopVoice();speed=rate;
 const seats=[0,3,4,6];seats[from]=id;
 mode=from===2?3:rule<0?0:1;init(0,seats,mode,{id:rule});
 if(from===2)G.ps[3].hp=0;
 const filler=[6,8,10,12,14,16,18,20,22,24,26,30,31];
 for(const p of G.ps)p.hand=filler.slice();
 mine().hand=copySort(need.concat(filler.slice(0,11)));
 G.cur=from;G.phase='turn';G.source='摸牌';actor().hand.push(t);
 chooseTarget=()=>0;
 play(13);pump();
 return Array.from(document.querySelectorAll('.acts button'),b=>b.textContent);
};
window.moonCase=()=>{
 clearTimeout(timer);hideDialog();clearAction();stopVoice();
 init(13,[13,3,4,6],0,{id:-1},0);
 G.cur=0;G.phase='turn';G.source='摸牌';
 mine().hand=[0,1,2,3,4,5,9,10,11,18,19,20,27,33];
 for(const q of G.ps.slice(1))q.hand=mine().hand.slice(0,13);
 G.deck=[28,29,30,31];play(13);pump();
};
window.readCase=()=>({pile:G.pile,phase:G.phase,hand:mine().hand,melds:mine().melds,log:G.log,moving});
})();</script>`);

(async()=>{
 const browser=await require('../scripts/browser.cjs')();
 try{
   const page=await browser.newPage({offline:true,hasTouch:true});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   page.setDefaultTimeout(4000);await page.setContent(src);
   const start=data=>page.evaluate(x=>discardCase(x),data);
   const state=()=>page.evaluate(()=>readCase());
   const tap=key=>page.locator('[data-do="'+key+'"]').tap();
   const white={id:13,t:33,need:[33,33]},wind={id:17,t:27,need:[27,27]};
   for(const [width,height,rate] of [[1366,768,1],[360,740,4]]){
     await page.setViewportSize({width,height});
     for(const data of [white,wind,{id:13,t:0,need:[1,2],from:3},{id:4,t:0,need:[1,2],from:2}]){
       const type=data.from?'吃':'碰';
       const buttons=await start({...data,rate});
       assert(buttons[0]?.startsWith(type)&&buttons.includes('过'),buttons.join());
       const before=await state();assert.equal(before.phase,'react');
       await page.waitForTimeout(1000/rate);
       assert.deepEqual(await state(),before);
       await tap('claim 0');
       const after=await state();assert.equal(after.phase,'turn');
       assert.deepEqual(after.melds[0].tiles,[data.t,...data.need]);
       assert(!after.log.some(s=>/发动「(闭月|国色)」/.test(s)));
     }
   }
   for(const data of [white,wind]){
     await start(data);await tap('pass');
     const {log}=await state();
     const pass=log.findIndex(s=>s.includes('你选择过'));
     const skill=log.findIndex(s=>s.includes(data.id===13?'发动「闭月」':'发动「国色」'));
     assert(skill>=0&&pass>skill,log.join('\n')); // 牌谱按时间倒序。
     await page.waitForFunction(()=>!readCase().moving);
   }
   assert.deepEqual(await start({...white,rule:2}),[]);
   assert((await state()).log[0].includes('闭关锁国'));
   await page.waitForFunction(()=>readCase().log.some(s=>s.includes('发动「闭月」')));
   await page.waitForFunction(()=>!readCase().moving);
   await page.evaluate(()=>moonCase());
   await tap('moon 3 12');
   const own=await state();
   assert(own.pile.includes(27));
   assert.equal(own.hand.length,13);
   assert(own.hand.includes(28)&&!own.hand.includes(27));
   assert.deepEqual(errors,[]);
   console.log('白板碰、风牌碰、上家吃牌、主动过牌和闭关锁国检查通过');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
