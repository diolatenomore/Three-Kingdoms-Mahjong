// 男女两套离线短句。牌桌上的武将身份决定声线，不随借来的技能变化。
const actionClips=/*actionClips*/{};
const femaleHeroes=new Set([13,15,17,18,27]);
const actionLayer=document.createElement('div');
actionLayer.id='actionFX';
actionLayer.setAttribute('aria-hidden','true');
document.body.append(actionLayer);
let actionTimer;
function clearAction(){
 clearTimeout(actionTimer);
 actionLayer.replaceChildren();
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)clearAction()});

// 手绘字形统一在 100 × 100 的坐标内，离线手机也能显示相同的笔锋。
const actionGlyphs={
 杠:`M19 5Q30 3 32 12L30 32L42 28Q53 28 51 35L30 41L29 45Q47 47 46 61Q43 65 38 60L29 51L29 90Q24 102 19 90L21 56Q10 76 1 75Q16 54 19 43L7 46L2 38L21 34Z M50 25L85 18Q96 19 94 25L74 30L75 76L92 74Q102 78 98 84Q71 81 43 89L36 81L65 77L64 32L56 34Z`,
 吃:`M5 31Q12 30 18 36L21 64Q19 73 14 67Q10 62 10 54L8 38Z
 M12 35Q21 33 29 27Q32 24 41 31L44 35Q40 38 36 53Q42 58 36 59L17 65L17 58L27 54L29 37Q20 42 14 41Z
 M52 3Q61 3 67 12L63 17Q52 37 36 44Q50 24 53 10Z
 M52 25Q67 23 79 15Q87 13 93 21Q93 25 85 25L61 32Q53 33 50 29Z
 M45 45Q56 45 70 36Q77 32 85 43L80 47Q58 64 54 76Q51 84 70 82L84 79Q90 76 91 61L95 76L99 83Q97 91 78 94Q47 98 43 86Q39 76 62 49Q47 58 45 45Z`,
 碰:`M2 25Q16 23 27 17Q34 13 40 21Q41 24 34 25L9 32Z
 M18 26L28 28Q25 43 1 62Q15 39 18 26Z
 M10 49L16 51L20 73Q18 84 13 77Z
 M14 49L28 42Q32 39 40 47L35 64Q39 68 30 69L16 74L15 67L26 63L27 52L17 55Z
 M40 9Q57 12 57 21Q54 30 49 24Z
 M76 2Q88 4 89 12L64 30Q76 11 76 2Z
 M35 33Q57 32 82 24Q90 22 95 30Q94 33 83 33L46 41Q39 41 35 33Z
 M49 36L59 38L58 82L49 83Z M69 31L79 34L75 81L65 81Z
 M38 47Q51 57 46 66Q41 72 38 47Z M87 38Q98 43 95 49L78 65Q86 47 87 38Z
 M26 84Q64 78 86 75Q95 74 99 84Q99 87 89 86Q63 84 38 92Q31 94 26 84Z`,
 亮:`M35 2Q54 0 58 9Q59 16 48 13Z
 M12 20Q43 16 74 9Q85 8 90 16Q90 18 80 18Q49 20 24 27Q17 28 12 20Z
 M26 29L35 30L39 46L34 49L29 44Z M31 31L59 22Q67 20 74 28L66 37Q72 42 60 42L36 47L35 41L56 36L60 30L36 36Z
 M16 45Q21 55 13 66Q6 72 5 63Q6 59 16 45Z
 M16 52Q49 48 80 40Q89 39 97 51L75 62L80 49L23 59Z
 M26 62Q38 61 54 55Q61 53 69 61Q59 70 59 78Q57 85 80 81Q86 80 88 64L92 77Q101 86 93 89Q84 95 61 93Q40 92 53 64L41 68Q38 91 6 97Q29 84 30 68Z`,
 牌:`M10 15Q23 18 20 26L17 53Q15 81 1 92Q10 63 10 15Z
 M28 5Q39 7 38 15L33 34L37 33L38 39L15 46L14 39L25 36Z
 M14 54L29 49L36 54L32 89L28 96Q23 95 23 84L25 59L16 62Z
 M58 2Q70 2 71 9L52 24Z
 M40 21L49 24L52 53L47 58L43 53Z
 M45 23L78 14Q84 12 92 20L87 44Q82 58 77 51L50 56L48 49L77 43L80 22L48 30Z
 M47 36L78 28L79 35L49 42Z
 M60 24L69 24Q69 53 35 70Q58 49 60 24Z
 M34 70Q52 66 87 57Q95 56 99 64L94 66Q68 67 44 77Q38 78 34 70Z
 M62 54Q70 51 75 57L72 91L68 99Q62 97 62 87Z`,
 胡:`M2 34Q21 31 38 22Q43 21 47 29Q46 31 41 32L11 43Q6 44 2 34Z
 M22 6Q31 4 38 12L35 16L29 55L19 58Q25 18 22 6Z
 M7 51L17 55L21 79Q19 88 13 82Z
 M12 55L33 45Q38 43 44 51L37 68Q42 73 35 74L18 81L16 73L28 68L31 55L15 62Z
 M53 16Q62 17 65 25Q62 81 28 96Q56 65 53 16Z
 M54 19Q68 16 79 8Q86 5 96 16L93 22L92 78Q92 91 82 97Q77 98 64 78L78 82Q83 80 81 20L60 28Z
 M55 39Q70 31 75 34L79 39L56 47Z M52 59Q71 49 76 54L79 59L53 66Z`
};
// 固定笔触纹理，避免占用洗牌或电脑决策的随机数。
function actionArt(word){
 const win=word==='胡',pair=word==='亮牌';
 let seed=136;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)>>>16)/65536;
 const ink=[...word].map((c,i)=>`<path transform="translate(${pair?i*105-102:-50} -50)" d="${actionGlyphs[c]}"/>`).join('');
 // 同一笔中间按实、两端提起，边缘用不同长度的枯笔收锋。
 function sweep(width,height){
   let d='';
   for(let i=-54;i<=54;i++){
     const t=i/54,y=Math.round(t*height);
     const l=Math.round(width*(1-.48*t*t-.28*rand())),r=Math.round(width*(1-.52*t*t-.3*rand()));
     const a=Math.round(y*.61+8*rand()),b=Math.round(y*.58-9*rand());
     d+=`M-${l} ${a}Q0 ${2*y-a-4} ${r} ${b}Q0 ${2*y-a+5+Math.round(6*rand())} -${l} ${a}Z`;
   }
   return d;
 }
 const dots=seq(91).map(i=>{
   const x=(i%2?-1:1)*Math.round(117+rand()*164),y=Math.round((rand()-.5)*175-x*.18);
   const r=i%14===0?6:i%4===0?3:1.4;
   return `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r*(.5+rand()*.64)}"/>`;
 }).join('');
 const sealX=pair?164:win?112:105;
 return `<div class="burst" data-action="${word}">
 <svg viewBox="-300 -155 600 310" xmlns="http://www.w3.org/2000/svg">
 <title>${word}</title>
 <defs>
  <filter id="fxFibre" x="-10%" y="-15%" width="120%" height="130%" color-interpolation-filters="sRGB">
   <feTurbulence type="fractalNoise" baseFrequency=".38 .26" numOctaves="2" seed="26" result="pulp"/>
   <feDisplacementMap in="SourceGraphic" in2="pulp" scale="4" xChannelSelector="R" yChannelSelector="G"/>
  </filter>
  <filter id="fxDry" color-interpolation-filters="sRGB">
   <feTurbulence type="fractalNoise" baseFrequency=".38 .09" numOctaves="2" seed="15" result="grain"/>
   <feDisplacementMap in="SourceGraphic" in2="grain" scale="2" xChannelSelector="R" yChannelSelector="G" result="edge"/>
   <feColorMatrix in="grain" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  8 0 0 0 -1.4"/>
   <feComposite in="edge" operator="in"/>
  </filter>
  <radialGradient id="fxPaper"><stop stop-color="#fff4d9"/><stop offset=".63" stop-color="#f7e5c3"/><stop offset=".85" stop-color="#e4cda8"/><stop offset="1" stop-color="#d5b789" stop-opacity=".4"/></radialGradient>
  <linearGradient id="fxSoot" x2=".3" y2="1"><stop stop-color="#302922"/><stop offset=".55" stop-color="#0f0e0c"/><stop offset="1" stop-color="#322e27"/></linearGradient>
 </defs>
 <g class="fxScatter" fill="#100e0b">${dots}</g>
 <g class="fxCircle">
  <g filter="url(#fxFibre)" fill="${win?'#ab2619':'#151513'}" transform="rotate(-25) scale(1.13)">
   <path d="M108 42C51 202 -163 112 -118 -36C-91 -133 34 -150 106 -54C28 -122 -76 -100 -92 -19C-114 93 49 140 108 42Z"/>
   <path d="M81 91C-83 213 -224 -55 -49 -120C-215 -45 -74 194 81 91M-87 -89C-20 -151 98 -127 121 -19C85 -128 -16 -136 -87 -89M-95 12C-82 104 27 128 88 63C37 132 -90 109 -95 12Z"/>
   <path opacity=".64" d="M-71 -98C25 -151 136 -69 107 44C111 -44 46 -126 -71 -98M-121 -32C-149 119 24 168 93 80C-10 175 -159 74 -121 -32"/>
  </g>
 </g>
 <g class="fxWash">
  <g filter="url(#fxFibre)">
   <path transform="rotate(-18)" fill="#11110f" opacity=".98" d="${sweep(314,101)}"/>
   <path transform="rotate(-6)" fill="#15130f" opacity=".68" d="${sweep(276,90)}"/>
   <path transform="rotate(-7)" fill="url(#fxPaper)" d="${sweep(284,99)}"/>
   <path d="M-172 47Q-108 107 73 75L-4 90L69 87Q-66 119 -172 47M-135 84Q-99 108 -16 101Q-69 114 -135 84M117 -61Q170 -72 234 -71L170 -73Z" fill="#181611"/>
   <path transform="rotate(-8)" fill="#ffebc1" opacity=".75" d="M-296 12Q-212 -3 -124 -7L-169 1ZM115 -25Q191 -28 287 -43L180 -31ZM-211 49L-127 30L-99 31Z"/>
  </g>
 </g>
 <g class="fxType">
  <g transform="rotate(-6) skewX(-9) scale(${win?1.96:pair?1.38:1.72})" fill="${win?'#991e10':'url(#fxSoot)'}" filter="url(#fxDry)">${ink}</g>
 </g>
 <g class="fxSeal" style="transform-origin:${sealX}px 5px">
  <g transform="translate(${sealX} 5) rotate(7)">
   <rect x="-13" y="-24" width="26" height="48" rx="4" fill="#ad2718"/>
   <rect x="-11" y="-22" width="22" height="44" rx="2" fill="none" stroke="#ffdeb2"/>
   <text text-anchor="middle" fill="#ffedce" font-size="19" font-weight="bold" style="font-family:var(--kai)"><tspan x="0" y="-3">雀</tspan><tspan x="0" y="17">弈</tspan></text>
  </g>
 </g>
 </svg></div>`;
}
function showInk(word){
 if(document.hidden)return;
 clearAction();
 actionLayer.innerHTML=actionArt(word);
 actionTimer=setTimeout(clearAction,word==='胡'?1320:Math.ceil(940/Math.sqrt(speed)));
 if(word!=='胡'&&speed>1)for(const a of actionLayer.getAnimations?.({subtree:true})||[])a.playbackRate=Math.sqrt(speed);
}
actionCue=(word,players)=>{
 if(document.hidden)return;
 showInk(word);
 // 一炮多响共用一幅大字。同一声线只播一次，避免完全相同的波形叠加。
 const voices=new Set(players.map(p=>Number(femaleHeroes.has(identity(p)))));
 let offset=0;
 for(const sex of voices){
   playClip(actionClips[word][sex],{action:word},offset);
   offset+=.15;
 }
};
