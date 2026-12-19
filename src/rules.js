'use strict';
const HERO=[
 ["孙权","吴","制衡","主动","每回合","摸牌后，弃置 1 至 4 张暗手牌，再补摸等量的牌。",1],
 ["赵云","蜀","龙胆","开局","整局生效","发牌后指定一种花色视为另一种花色，点数不变。吃、碰、亮牌和胡牌时均可转化，杠按原牌面。",0],
 ["关羽","蜀","武圣","被动","常驻","红中是赖子，胡牌时可当任意牌。吃、碰、杠和亮牌时只能当红中。",0],
 ["周瑜","吴","反间","主动","每回合","摸牌后扣一张牌，让指定对手猜万、筒、条或字。猜错后，对手自选四张手牌亮给你，每有一组副露少亮一张。手牌不足则全亮，你选一张交换。",1],
 ["曹操","魏","奸雄","主动","每回合","摸牌前可从任意一家的牌河或弃牌区取一张明牌，替代这次摸牌。",1],
 ["诸葛亮","蜀","观星","主动","每回合","摸牌前可重排牌顶「存活人数＋1」张牌。与原序相比，每有一处牌面不同，下回合少看 1 张。减至 0 张时跳过观星。",1],
 ["马超","蜀","铁骑","被动","常驻","同花色的八九一、九一二也算顺子，可以吃或亮牌。",0],
 ["吕布","群","无双","被动","常驻","同点数的万、筒、条各一张可组成刻子，可以碰或亮牌。",0],
 ["张飞","蜀","咆哮","被动","吃、碰、亮牌","亮牌不限次数。每次吃、碰或亮牌后额外摸一张，再额外打出一张。额外弃牌只能被胡，整理后可以自摸或继续亮牌。",0],
 ["司马懿","魏","鬼才","被动","每次打牌","你打出的牌，其他人不能吃、碰、杠或胡。弃牌留在牌河，轮到下家正常摸牌。",0],
 ["张辽","魏","突袭","主动","每回合","摸牌前，指定一名对手，随机抽取其一张手牌。抽后可胡牌，由对方点炮并补摸一张。若不胡，从手中选一张还给对方，然后正常摸牌。",1],
 ["陆逊","吴","连营","主动","同轮不限次","正常摸牌后，双击字牌或用「连营」打出。无人响应就再摸一张，同轮可连续发动。点「仅出牌」可停止。",0],
 ["吕蒙","吴","克己","蓄力","上限 5 点","未吃碰杠的回合结束时蓄力 1 点。每回合摸牌后可发动一次，消耗 X 点蓄力（至少 1 点），查看牌堆顶 X＋1 张牌。可自由排序，也可与手牌反复交换。",1],
 ["貂蝉","群","闭月","主动","每回合","正常出牌无人响应后查看牌顶。可让一名对手随机弃置一张手牌并摸走牌顶，也可保留或弃置牌顶。",1],
 ["左慈","群","化身","开局","摸牌前改选","开局从三名未登场武将中选一项技能。从自己的第二次正常摸牌起，若上回合未主动使用借来的技能，摸牌前可改选。自动触发和蓄力不计。改选清空原技能及其蓄力。血战每小局结束获得一次重铸，可累积。改选时可随机替换一项未选技能。",0],
 ["黄月英","蜀","集智","主动","每回合","摸牌前指定一个点数、风牌或三元牌，从牌堆取出第一张符合条件的牌。若没有，正常摸牌。",1],
 ["刘备","蜀","仁德","蓄力","上限 10 点","每回合摸牌后可赠一张手牌，蓄力 1 点。对方可胡，算你点炮。未胡则对方弃置一张手牌，你补一张。出牌或赠牌点炮时，可消耗 10 点蓄力转给一名未胡对手。",1],
 ["大乔","吴","国色","被动","风牌成组","三种不同风牌可组成顺子，可以吃或亮牌。正常打出风牌且无人响应时，可指定一名对手随机弃置最多两张手牌，再补摸等量的牌。",0],
 ["小乔","吴","天香","被动","切换冷却 5 回合","开局选一种花色，仅该花色的一三五、二四六等可作特殊顺子，用于吃、亮牌和胡牌。每次选定后冷却 5 个个人回合，冷却结束后可在正常摸牌后切换。",0],
 ["华佗","群","青囊","被动","常驻","中、发、白可相互配对或成刻，可以混合碰或亮牌。杠仍需四张相同牌。",0],
 ["李儒","群","焚城","蓄力","上限 6 点","开局蓄力 4 点。自己每次吃、碰或杠蓄力 1 点，其他角色合计每吃、碰或杠 3 次，你蓄力 1 点。主动亮牌不计。出牌前可消耗 4 点，令其他角色依次弃置全部副露，每组补摸 3 张。",0],
 ["糜竺","蜀","巨贾","开局","换牌不限次","开局另摸三张存入「巨贾」。随时可点开查看，轮到你出牌时可与手牌任意交换。存牌不参与组牌或胡牌。",0],
 ["于吉","群","蛊惑","主动","每回合两次","选三张手牌声明顺子或刻子，可用一张冒充。其余各家选择是否质疑，再亮出实牌。无人质疑，按声明成组。若冒充被识破，本回合不能再蛊惑。你弃置这三张牌并补摸三张，质疑者各摸一张再弃置一张。若为真，牌组成立，质疑者各随机向你展示两张手牌，你弃中一张，其再补摸一张。",0],
 ["钟会","魏","权计","蓄力","上限 5 点","开局蓄力 2 点。自己的第 3、6、9……回合开始时蓄力 1 点。打出的牌被吃、碰或杠时蓄力 1 点。点炮时，每有一人胡牌蓄力 3 点。每回合可消耗 1 点，随机查看一名对手的两张手牌，与自己的手牌任意交换。",1],
 ["夏侯惇","魏","刚烈","被动","每次被吃碰杠","你打出的牌被吃、碰或杠时，从对方剩余手牌中盲选两张弃置，不足两张则全弃。对方立即补摸等量的牌。",0],
 ["典韦","魏","强袭","主动","每回合一次","出牌前，弃置自己的一组副露，再任选其他角色，各弃置其一组副露。每弃一组，该角色补摸三张。杠也只补三张。",1],
 ["凌操","吴","独进","被动","正常摸牌时","每有一组副露就多摸一张，再从手牌中弃置同样多的牌。弃完后可胡牌或照常出牌。",0],
 ["甄姬","魏","洛神","主动","每回合一轮","摸牌后亮出牌堆顶一张牌，首张必得。每获得一张，可结束或继续判定。与上一张同类（万、筒、条、字）或点数大一（九可接一）则获得，否则弃置该牌并中断。结束后从手牌中弃置等同于获得数量的牌。",1],
 ["周处","吴","除害","主动","每回合一次","拼点时，你可为自己的三张牌分别加 0.5 点。正常摸牌后，可与一名对手拼点。若你赢，查看其全部手牌，选其中一类（万、筒、条、风牌、三元牌），从牌顶起依次取出至多两张该类牌，再弃置等量手牌。若你没赢，对方从你的拼点牌中选一类，你随机弃置一张该类手牌（含拼点牌），再补摸一张。",1],
 ["简雍","蜀","巧说","主动","每回合一次","拼点时，你的三张牌可分别减 1 点，最低为 0。正常摸牌后，可与一名对手拼点。若对手没赢，你可从双方的拼点牌中各选等量的牌交换。",1],
 ["王朗","魏","饶舌","蓄力","上限 7 点","拼点可加整数点，不超过当前蓄力且不消耗。正常摸牌后每回合可拼点一次，没赢者依次选自己随机弃一摸一或让你摸二弃二。主动拼点没赢则蓄力 1 点。满 7 点时血战扣 1 血，其他模式弃尽手牌和副露重摸，随后清零。",1]
];
const seq=n=>Array.from({length:n},(_,i)=>i), types=seq(34), suits='万筒条', honors=['东风','南风','西风','北风','红中','发财','白板'];
const name=t=>t<27?'一二三四五六七八九'[t%9]+suits[t/9|0]:honors[t-27], faces=a=>a.map(name).join('、');
const copySort=a=>a.slice().sort((a,b)=>a-b);
function shuffle(a){for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function without(a,i){return a.filter((v,k)=>k!==i)}
function remove(a,t){let i=a.indexOf(t);if(i<0)throw Error('牌不存在 '+t);a.splice(i,1)}
function count(a){let c=Array(34).fill(0);for(const x of a)c[x]++;return c}
const maps=[[0,1],[0,2],[1,0],[1,2],[2,0],[2,1]];
function heroTile(p,t){
 return skilled(p,19)&&t>=31?31:p.map&&(t/9|0)===p.map[0]?p.map[1]*9+t%9:t;
}
function mapped(p,t){return heroTile(p,G?.alias&&t===G.alias[0]?G.alias[1]:t)}
const mapping=m=>suits[m[0]]+' → '+suits[m[1]];
const honorTiles=[27,28,29,30,31,32,33];
const orphans=[0,8,9,17,18,26,...honorTiles];
// 对每一种首牌，预先列出可凑成面子的另两张牌，以及所有搭子。
// 天香按花色分别建表，向听缓存和双技能组合也以不同的表编号区分。
const tianBase=HERO.length;
const tables=seq(tianBase+3).map(id=>{
 let g=types.map(t=>[[t,t]]),d=types.map(t=>[t]);
 // 公开牌型只在普通表保存一次通用面子，各武将表仅追加独有牌型。
 const sets=id===0?types.map(t=>[t,t,t]):[];
 function add(a,special=true){
   if(!id||special)sets.push(a);
   a.forEach((t,i)=>{const rest=without(a,i);g[t].push(rest);for(let r of rest)if(!d[t].includes(r))d[t].push(r)});
 }
 for(let s of [0,9,18])for(let i=0;i<(id===6?9:7);i++)add([s+i,s+(i+1)%9,s+(i+2)%9],i>=7);
 if(id===7)for(let i=0;i<9;i++)add([i,i+9,i+18]);
 if(id===17)for(let i=0;i<4;i++)add(without([27,28,29,30],i));
 if(id>=tianBase){
   const s=(id-tianBase)*9;
   for(let n=0;n<5;n++)add([s+n,s+n+2,s+n+4]);
 }
 return {g,d,sets};
});
HERO[-1]=['','群','封印','被动','整局','太平盛世期间武将技能全部失效。',0];
tables[-1]=tables[0];
const memo=new Map(),combos=new Map();
function patterns(id,other,cross){
 const key=(id+1)*64+(other+1)*2+Number(cross);
 if(combos.has(key))return combos.get(key);
 const g=[],d=[];
 for(const t of types){
   const groups=tables[id].g[t].slice(),mates=new Set(tables[id].d[t]);
   if(other)groups.push(...tables[other].g[t]);
   if(cross&&t<27)for(const a of peachMates(t))for(const b of peachMates(t))if(b>=a)groups.push([a,b]);
   const seen=new Set();
   g.push(groups.filter(([x,y])=>{
     const n=Math.min(x,y)*34+Math.max(x,y);
     if(seen.has(n))return false;
     seen.add(n);mates.add(x);mates.add(y);return true;
   }));
   d.push([...mates]);
 }
 const out={g,d};combos.set(key,out);return out;
}
const ruleID=(p,id)=>id===18&&p.tian!=null?tianBase+p.tian.suit:[2,6,7,17].includes(id)?id:0;
function effective(p,hand,claim=false){
 const a=[];
 for(let i=0;i<hand.length;i++){
   const t=hand[i],x=mapped(p,t);
   if(lucky(t)&&!(claim&&i===hand.length-1))a.push(34);
   else if(!banned(x))a.push(x);
 }
 return copySort(a);
}
function shanten(p,hand=p.hand,open=p.melds.length){
 let a=effective(p,hand);
 let id=ruleID(p,p.id),other=ruleID(p,p.extra),cross=active(18);
 let k=String.fromCharCode(id,other,Number(cross)+2*active(29),open,...a),v=memo.get(k);
 if(v!==undefined)return v;
 v=solve(id,a,open,false,other,cross);
 if(memo.size>70000)memo.clear();
 memo.set(k,v);return v;
}
function winning(p,hand=p.hand,claim=false){
 let a=effective(p,hand,claim);
 if(a.length!==hand.length||p.melds.some(blockedGroup))return null;
 return solve(ruleID(p,p.id),a,p.melds.length,true,ruleID(p,p.extra),active(18))
}
// 深度优先拆分暗手。向听数为 0 时听牌，-1 为已胡；结算时同时记录有效分组。
function solve(id,a,open,trace,other=0,cross=false){
 const flexible=active(29);
 // 武圣的红中与祥瑞赖子共用同一套拆牌规则。
 const c=Array(34).fill(0),wusheng=id===2||other===2;
 let wild=0,goal=4-open,best=goal*2,answer=null,path=[];
 for(const t of a){
   if(t===34||wusheng&&t===31)wild++;
   else c[t]++;
 }
 if(!open){
   let unique=0,dup=0;
   for(let t of orphans){if(c[t])unique++;if(c[t]>1)dup=1}
   best=Math.min(best,Math.max(-1,13-unique-dup-wild));
   if(best<0)return trace?{kind:'十三幺',groups:[orphans.concat(orphans.find(t=>c[t]>1)??0)]}:-1;
   let n=0,odds=0,ps=[],left=wild;
   for(let t of types){
     if(cross&&t<27){
       if(t>=9)continue;
       const mixed=peachMates(t).flatMap(x=>Array(c[x]).fill(x));
       n+=mixed.length>>1;
       if(mixed.length%2)odds++;
       if(trace){
         for(let j=1;j<mixed.length;j+=2)ps.push([mixed[j-1],mixed[j]]);
         if(left&&mixed.length%2){ps.push([mixed.at(-1),mixed.at(-1)]);left--}
       }
       continue;
     }
     n+=c[t]>>1;
     if(c[t]%2)odds++;
     if(trace){
       for(let j=1;j<c[t];j+=2)ps.push([t,t]);
       if(left&&c[t]%2){ps.push([t,t]);left--}
     }
   }
   let used=Math.min(odds,wild);
   best=Math.min(best,6-n-used-((wild-used)>>1));
   if(best<0){
     if(trace)while(left>=2){ps.push([0,0]);left-=2}
     return trace?{kind:'七对',groups:ps}:-1;
   }
 }
 const {g,d}=other||cross?patterns(id,other,cross):tables[id];
 const floor=Math.max(-1,3*goal+1-a.length);
 // m 为还需要的面子，b 为已保留的搭子，h 为已选雀头。
 function visit(t,m,b,h,w,len){
   if(best<=floor&&!trace||answer)return;
   if(trace&&len!==3*m+2*(1-h))return;
   if(!trace&&2*m-b-h-Math.min(len,(len*2+1)/3|0)>=best)return;
   while(t<34&&!c[t])t++;
   if(t===34){
     if(w>=3&&m>b){if(trace)path.push([31,31,31]);visit(t,m-1,b,h,w-3,len-3);if(trace)path.pop()}
     if(w>=2&&!h){if(trace)path.push([31,31]);visit(t,m,b,1,w-2,len-2);if(trace)path.pop()}
     if(w>=2&&m>b&&!trace)b++;
     let value=2*m-b-h;
     if(value<best)best=value;
     if(trace&&value===-1&&!answer)answer={kind:'四面子一雀头',groups:path.slice().sort((a,b)=>b.length-a.length)};
     return;
   }
   c[t]--;
   if(m>b)for(let pair of g[t]){
     let x=pair[0],y=pair[1];
     let realX=c[x]>0;
     if(realX)c[x]--;else if(!w)continue;
     let v=c[y]>0,need=2-realX-v;
     if(need<=w){
       if(v)c[y]--;
       if(trace)path.push([t,x,y]);
       visit(t,m-1,b,h,w-need,len-3);
       if(trace)path.pop();
       if(v)c[y]++;
     }
     if(realX)c[x]++;
   }
   // 成双成对只放宽普通雀头，不扩展七对、十三幺或面子。
   if(!h&&(flexible||cross&&t<27))for(let x of t<27?peachMates(t):honorTiles){
     if(x===t||!c[x])continue;
     c[x]--;if(trace)path.push([t,x]);
     visit(t,m,b,1,w,len-2);
     if(trace)path.pop();c[x]++;
   }
   if(!h&&(c[t]||w)){
     let real=c[t]>0;if(real)c[t]--;
     if(trace)path.push([t,t]);
     visit(t,m,b,1,w-(!real),len-2);
     if(trace)path.pop();
     if(real)c[t]++;
   }
   if(!trace&&m>b){
     for(let x of d[t])if(c[x]){
       c[x]--;visit(t,m,b+1,h,w,len-2);c[x]++;
     }
     if(w)visit(t,m,b+1,h,w-1,len-2);
   }
   if(!trace)visit(t+1,m,b,h,w,len-1-c[t]);
   c[t]++;
 }
 visit(0,goal,0,0,wild,a.length);
 return trace?answer:best;
}
