const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const html=fs.readFileSync(path.join(__dirname,'../三国雀弈.html'),'utf8');
const rules=html.slice(html.indexOf('const HERO='),html.indexOf('const ink='));
new Function('assert',rules+'\n('+check.toString()+')()')(assert);

function check(){
 for(const target of [0,1])for(let groups=0;groups<=4;groups++){
   init(3,[3,4,6,10]);
   G.cur=1-target;
   const q=G.ps[target],p=actor();
   q.melds=seq(groups).map(i=>({type:'碰',tiles:[i,i,i]}));
   q.hand=q.hand.slice(0,13-3*groups);
   assert.equal(offerCount(q),4-groups);
   assert.equal(bluffTargets().includes(target),groups<4);
   if(groups===4){
     bluff(target,0);
     assert(!G.bluff);
     continue;
   }
   G.bluff={target,j:0,t:p.hand[0]};
   guess((suitIndex(p.hand[0])+1)%4);
   if(target){
     assert.equal(G.phase,'steal');
     assert.equal(G.bluff.sample.length,4-groups);
     exchangeBluff(0);
     assert.equal(G.phase,'turn');
   }else{
     assert.equal(G.phase,'bluffOffer');
     seq(5).forEach(selectOffer);
     assert.equal(G.offers.length,4-groups);
     confirmOffer();
     assert.equal(G.phase,'answer');
   }
   assert.equal(q.hand.length,13-3*groups);
 }
 assert.equal(offerCount({hand:[1,2],melds:[]}),2);
}
