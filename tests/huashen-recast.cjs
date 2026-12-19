const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const html=fs.readFileSync(path.join(__dirname,'../三国雀弈.html'),'utf8');
const rules=html.slice(html.indexOf('const HERO='),html.indexOf('const ink='));
new Function('assert',rules+'\n('+verify.toString()+')()')(assert);
function verify(){
 init(14,[14,3,6,7],3,{id:26},0);
 const p=mine();
 p.forms=[20,1,22];pickForm(20);
 finish([],'流局');
 assert.equal(p.formRecasts,1);
 nextOpening=()=>({id:27});redeal();
 finish([1],'自摸');
 assert.equal(p.formRecasts,2);
 redeal();
 Object.assign(p,{round:2,extra:0,fencheng:7,formLocked:true});
 recastForm(p,1);
 p.formLocked=false;
 recastForm(p,20);recastForm(p,99);
 assert.equal(p.formRecasts,2);
 for(let n=0;n<100;n++){
   const old=p.forms[1];
   p.formRecasts=1;
   recastForm(p,old);
   assert(![old,20,22,14,3,6,7,0,12].includes(p.forms[1]));
   assert.equal(p.formRecasts,0);
   assert.equal(p.id,20);assert.equal(p.fencheng,7);
   const forms=p.forms.slice();
   recastForm(p,22);assert.deepEqual(p.forms,forms);
 }
 init(14,[14,3,6,7],0,{id:-1},0);
 assert(!mine().formRecasts);
 finish([],'流局');assert(!mine().formRecasts);
 console.log('化身重铸：流局、未胡、累积、锁定、候选排重、蓄力保留与模式隔离通过');
}
