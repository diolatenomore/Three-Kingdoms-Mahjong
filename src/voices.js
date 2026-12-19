// Kokoro v1.1-zh · 每组对应 HERO 的同一编号，内嵌台词和单声道 MP3。
const voiceClips=/*voiceClips*/[];
let voiceLevel=80,rememberVoice=80,voiceBus,quoteBus,shownVoice=null;
const liveVoices=new Set(),voiceBuffers=new Map();
try{
 const v=localStorage.getItem('qiyi-voice');
 if(v!==null&&+v>=0&&+v<=100)voiceLevel=+v;
 if(voiceLevel)rememberVoice=voiceLevel;
}catch{}
const caption=document.createElement('aside');
caption.id='caption';caption.hidden=true;caption.setAttribute('role','status');
document.body.append(caption);
function unlockVoice(){
 if(!voiceLevel)return;
 try{
   context??=new (window.AudioContext||window.webkitAudioContext)();
   if(context.state==='suspended')context.resume().catch(()=>{});
   if(!voiceBus){
     voiceBus=context.createGain();voiceBus.gain.value=voiceLevel/100;
     quoteBus=context.createGain();quoteBus.connect(voiceBus);
     // 只压低叠加后的峰值，不打断任何一句。
     const limiter=context.createDynamicsCompressor();
     limiter.threshold.value=-5;limiter.knee.value=4;limiter.ratio.value=10;
     limiter.attack.value=.002;limiter.release.value=.12;
     voiceBus.connect(limiter).connect(context.destination);
   }
 }catch{}
}
function setVoiceLevel(n){
 voiceLevel=n;if(n)rememberVoice=n;
 try{localStorage.setItem('qiyi-voice',String(n))}catch{}
 if(!n)stopVoice();else unlockVoice();
 if(voiceBus)voiceBus.gain.setTargetAtTime(n/100,context.currentTime,.02);
 $('#voiceVolume').value=n;$('#voicePercent').textContent=n+'%';
 $('#muteVoice').textContent=n?'关闭语音':'开启语音';
}
document.addEventListener('input',e=>{if(e.target.id==='voiceVolume')setVoiceLevel(+e.target.value)});
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopVoice()});
function hideQuote(){
 shownVoice=null;
 caption.hidden=true;caption.textContent='';
 const title=$('.mast .flank');
 if(title)delete title.dataset.quote;
}
function stopVoice(){
 for(const cue of liveVoices){
   if(cue.source){cue.source.onended=null;cue.source.stop();cue.source.disconnect()}
   clearTimeout(cue.timeout);
 }
 liveVoices.clear();
 if(quoteBus){
   quoteBus.gain.cancelScheduledValues(context.currentTime);
   quoteBus.gain.setValueAtTime(1,context.currentTime);
 }
 hideQuote();mixMusic(false);
}
function showQuote(cue){
 shownVoice=cue;
 const line='「'+cue.text+'」';
 if(cue.preview){
   $('.mast .flank').dataset.quote=line;
 }else{
   caption.innerHTML=portrait(cue.hero)+'<div><b>'+HERO[cue.hero][0]+' · '+HERO[cue.id][2]+(cue.charge?' +'+Number(cue.charge):'')+'</b><span>'+line+'</span></div>';
   caption.hidden=false;
 }
}
// 选将和对局共用。只复用解码结果，每次触发都立刻创建独立声源。
function playVoice(hero,id,preview=false,charge=false){
 if(!voiceLevel||document.hidden||!voiceClips[id])return;
 // 选将、蓄力和发动共用技能台词，蓄力在字幕中标注实际增量。
 const lines=voiceClips[id];
 const line=lines[crypto.getRandomValues(new Uint32Array(1))[0]%lines.length];
 return playClip(line[1],{hero,id,preview,charge,text:line[0]});
}
async function playClip(mp3,cue,delay=0){
 if(!voiceLevel||document.hidden)return;
 liveVoices.add(cue);
 const finish=()=>{
   if(!liveVoices.delete(cue))return;
   cue.source?.disconnect();
   if(shownVoice===cue)hideQuote();
   if(!liveVoices.size)mixMusic(false);
 };
 if(!cue.action)showQuote(cue);
 try{
   unlockVoice();
   if(!voiceBus)throw Error('No audio');
   if(!voiceBuffers.has(mp3)){
     const bytes=Uint8Array.from(atob(mp3),c=>c.charCodeAt(0));
     voiceBuffers.set(mp3,context.decodeAudioData(bytes.buffer));
   }
   const clip=await voiceBuffers.get(mp3);
   if(!liveVoices.has(cue))return;
   const src=cue.source=context.createBufferSource();
   src.buffer=clip;src.connect(cue.action?voiceBus:quoteBus);src.onended=finish;
   const now=context.currentTime;
   if(cue.action){
     // 特殊牌组、咆哮仍即时播放技能台词，短暂降低其音量突出喊声。
     const gain=quoteBus.gain;
     gain.cancelScheduledValues(now);
     gain.setTargetAtTime(.48,now,.012);
     gain.setTargetAtTime(1,now+delay+clip.duration-.32,.065);
   }
   mixMusic(true);src.start(now+delay);
 }catch{
   voiceBuffers.delete(mp3);
   if(cue.action)return finish();
   if(liveVoices.has(cue))cue.timeout=setTimeout(finish,2400);
 }
}
skillCue=(p,id,charge=false)=>playVoice(identity(p),id,false,charge);
