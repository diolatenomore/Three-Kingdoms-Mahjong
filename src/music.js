// 原创器乐曲《江上弈》：四段，共 32 小节。离线合成立体声后整段无缝循环。
function riverMusic(){
 const sr=24000, beat=.75, size=32*4*beat*sr, L=new Float32Array(size),R=new Float32Array(size);
 let seed=12777;
 const noise=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/2147483648-1);
 const {sin,exp,PI,min,max,pow}=Math,bank=new Map();
 function voice(inst,midi,dur){
   let k=inst+' '+midi+' '+dur;
   if(bank.has(k))return bank.get(k);
   let f=440*pow(2,(midi-69)/12),w=2*PI*f,phase=0,breath=0;
   let len=inst==='wind'?dur+.18:inst==='bow'?dur+.85:inst==='drum'?1:inst==='tick'?.15:inst==='qin'?3.5:2.35;
   let wave=new Float32Array(Math.floor(len*sr));
   for(let i=0;i<wave.length;i++){
     let t=i/sr,v=0,n=noise(),a=w*t;
     if(inst==='wind'){
       let vibr=min(1,t*3),trill=sin(t*31.8+sin(6*t));
       phase+=w*(1-.037*exp(-31*t)+vibr*.0037*trill+.00075*sin(12*t))/sr;
       breath=.69*breath+.31*n;
       v=(sin(phase)+.19*sin(2*phase+.2)+.105*sin(3*phase)+.031*sin(5*phase)+breath*(.047+.19*exp(-25*t)))*(1-exp(-30*t))*(.96+.04*trill)*exp(-.22*t-19*max(0,t-dur));
     }else if(inst==='bow'){
       v=(sin(a)+.55*sin(a*1.003+.45)+.31*sin(2*a)+.16*sin(a*2.995))*(1-exp(-3*t))*exp(-.13*t-4*max(0,t-dur));
     }else if(inst==='drum'){
       v=(sin(2*PI*(66*t+2.6*(1-exp(-29*t))))+.32*sin(t*680)+n*.35*exp(-32*t))*exp(-8*t);
     }else if(inst==='tick'){
       v=(sin(a)+.4*sin(a*1.67)+n*.36)*exp(-49*t);
     }else{
       let b=inst==='qin',d=b?1.42:2.45,bright=exp(-d*t),a1=a+.24*(1-exp(-37*t));
       v=(sin(a1)+.33*sin(1.0019*a1)+.49*sin(2.0007*a1)*exp(-1.25*t)
         +.33*sin(3.002*a1)*bright+.15*sin(4.011*a1)*bright+.12*sin(5.016*a1)*bright*bright+.08*sin(6.021*a1)*bright*bright
         +n*.22*exp(-120*t))*bright*(1-exp(-450*t))*(1+.08*sin(23*t)*exp(-3*t));
     }
     wave[i]=v*min(1,(len-t)*50,t*900);
   }
   bank.set(k,wave);return wave;
 }
 function note(inst,midi,pos,amp,pan=0,dur=1){
   let s=voice(inst,midi,dur),ix=Math.round((pos*beat+.008*noise())*sr)+size;
   const l=amp*(1-pan)*.71,r=amp*(1+pan)*.71;
   for(let i=0;i<s.length;i++){let j=(ix+i)%size;L[j]+=l*s[i];R[j]+=r*s[i]}
 }
 // 每个字符占半拍，数字为五声音阶音级，横线延音，句号休止。
 const melody=[
 '5--3-21-','2-3-5---','6--5653-','2---.1-2','3-56-5-3','2-1--.23','5---32-1','1----...',
 '.3-5-653','2--1-2..','3-5-6-8-','9--865--','6-5-32-3','2---.12-','3--2-1.6','5----...',
 '8--9896-','5-6-8---','9--8653-','5--3.23-','6-8-9-86','5--3-2..','3-21-2-3','2----...',
 '5---3-21','2-3-5---','6--58-65','3---.2-1','2--3532-','1--.23-5','3--2-1..','1----...'
 ];
 const pitch={'1':62,'2':65,'3':67,'5':69,'6':72,'8':74,'9':77};
 const harmony=[
 [38,45,50,53,57],[36,43,48,52,55],[33,40,45,48,52],[34,41,46,50,53],
 [31,38,43,46,50],[38,45,50,53,57],[36,43,48,52,55],[38,45,50,53,57]
 ];
 const progression=[0,1,2,3,4,5,1,7, 3,1,4,5,3,4,1,2, 3,1,5,2,3,1,4,2, 5,1,2,3,4,5,1,7];
 melody.forEach((bar,j)=>{
   let t=j*4,c=harmony[progression[j]],sec=j>>3;
   note('qin',c[0],t,.38,-.08);
   if(j>2&&j<30){note('bow',c[2],t,.09,.2,2.5);note('bow',c[1],t+.04,.103,-.2,2.5)}
   const arp=[[1,2,4,3,2,4],[1,3,2,4,3,1],[1,2,3,4,2,3],[1,2,4,3,1,2]][j%4];
   [0.5,1,1.5,2,2.75,3.5].forEach((z,k)=>{
     if((j===31&&k>=2)||(sec===0&&k===4)||(sec===3&&k===2))return;
     note('pluck',c[arp[k]]+(k===4?12:0),t+z,(k===3?.185:.115)+.014*noise(),k%2?.36:-.43);
   });
   for(let i=0;i<8;i++){
     let m=pitch[bar[i]];if(!m)continue;
     let len=1;while(bar[i+len]==='-')len++;
     const flute=(j>=8&&j<=22)||(j>=26&&j<=29);
     if(flute){
       note('wind',m,t+i*.5,.235+.018*noise(),.13,len*.375-.08);
       if(i===0)note('qin',m-12,t,.145,-.25);
     }else{
       if(len>=3&&j%3===0)note('pluck',m-2,t+i*.5-.12,.087,-.19);
       note('qin',m,t+i*.5,.29+.023*noise(),-.11);
     }
   }
   if(j>=8&&j<28){
     note('drum',0,t,.195);note('tick',79,t+1.5,.049,.36);
     if(sec===2){note('drum',0,t+2.5,.13);note('tick',74,t+3.5,.037,-.4)}
   }
 });
 // 早期反射和短混响跨过循环边界。
 for(let [ms,amp] of [[59,.125],[97,.107],[153,.089],[221,.076],[337,.059],[453,.046],[611,.035],[763,.029],[1054,.02]]){
   let a=ms*24,b=a+240;
   for(let i=0;i<size;i++){L[i]+=amp*R[(i+size-a)%size];R[i]+=amp*L[(i+size-b)%size]}
 }
 let peak=0;
 for(let i=0;i<size;i++)peak=max(peak,Math.abs(L[i]),Math.abs(R[i]));
 for(let i=0;i<size;i++){L[i]*=.91/peak;R[i]*=.91/peak}
 return {L,R,sr};
}
let musicLevel=42,rememberLevel=42,musicBus,track,worker,ducking=false;
function mixMusic(quiet=ducking){
 ducking=quiet;
 if(musicBus)musicBus.gain.setTargetAtTime(document.hidden?0:musicLevel/100*(quiet?.24:1),context.currentTime,quiet?.035:.11);
}
try{
 let v=localStorage.getItem('qiyi-volume');
 if(v!==null&&Number(v)>=0&&Number(v)<=100)musicLevel=Number(v);
 if(musicLevel)rememberLevel=musicLevel;
}catch{}
function musicStart(){
 if(!musicLevel||document.hidden)return;
 try{
   context??=new (window.AudioContext||window.webkitAudioContext)();
   if(context.state==='suspended')context.resume();
   if(musicBus)return;
   musicBus=context.createGain();musicBus.connect(context.destination);
   musicBus.gain.value=musicLevel/100*(ducking?.24:1);
   const play=({L,R,sr})=>{
     const clip=context.createBuffer(2,L.length,sr);
     clip.copyToChannel(L,0);clip.copyToChannel(R,1);
     track=context.createBufferSource();track.buffer=clip;track.loop=true;track.connect(musicBus);track.start();
   };
   try{
     let url=URL.createObjectURL(new Blob(['const song=('+riverMusic.toString()+')(); postMessage(song,[song.L.buffer,song.R.buffer]);'],{type:'text/javascript'}));
     worker=new Worker(url);URL.revokeObjectURL(url);
     worker.onmessage=e=>{worker.terminate();worker=null;play(e.data)};
     worker.onerror=()=>{worker.terminate();worker=null;play(riverMusic())};
   }catch{play(riverMusic())}
 }catch{musicBus=null}
}
function setVolume(n){
 musicLevel=n;if(n)rememberLevel=n;
 try{localStorage.setItem('qiyi-volume',String(n))}catch{}
 musicStart();
 mixMusic();
 $('.tools').outerHTML=tools(!!G);
 if($('#volume')){$('#volume').value=n;$('#percent').textContent=n+'%';$('#muteSong').textContent=n?'关闭音乐':'开启音乐'}
}
document.addEventListener('input',e=>{if(e.target.id==='volume')setVolume(+e.target.value)});
document.addEventListener('visibilitychange',()=>{
 mixMusic();
});
