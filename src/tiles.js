const ink='#182c38',red='#bb2921',jade='#08705c',navy='#193e71';
function tileFace(t){
 const glyph=(text,y,n,color,x=40)=>`<text x="${x}" y="${y}" text-anchor="middle" font-family="STKaiti,KaiTi,Kaiti SC,serif" font-weight="bold" font-size="${n}" stroke="${color}" stroke-width="1.3" fill="${color}">${text}</text>`;
 if(t<9)return glyph('一二三四五六七八九'[t],47,53,ink)+glyph('萬',97,51,red);
 if(t===33)return '<rect x="15" y="18" width="50" height="72" rx="4" fill="none" stroke="#173d6d" stroke-width="6"/><rect x="21" y="24" width="38" height="60" fill="none" stroke="#173d6d" stroke-width="2"/>';
 if(t>=27)return glyph('東南西北中發'[t-27],76,t==31?76:65,t===31?red:t===32?jade:ink);
 let n=t%9+1,a='';
 if(t===18){
   a='<g stroke-linejoin="round"><path fill="#08705c" d="M16 96Q22 73 17 50Q12 24 37 26L59 33Q46 33 44 40Q40 49 55 56L70 88L51 78L56 98L34 77Z"/><path d="M12 22L26 31L42 26L35 18L30 24L23 15L23 24Z" fill="#bd2b25"/><path fill="#193e71" d="M42 52Q15 48 28 69L51 83L39 65L61 75Z" stroke="#fdf4dd" stroke-width="2"/><path fill="#bd2b25" d="M44 34L70 39L44 41L23 50Z"/><circle cx="33" cy="33" r="3.5" fill="white"/></g>';
 }else{
   let pts=[null,[[40,57]],[[40,34],[40,80]],[[26,29],[40,56],[54,83]],[[24,33],[56,33],[24,79],[56,79]],[[23,28],[57,28],[40,56],[23,84],[57,84]],[[24,28],[56,28],[24,57],[56,57],[24,86],[56,86]],[[22,23],[40,35],[58,47],[24,64],[56,64],[24,89],[56,89]],[[24,21],[56,21],[24,44],[56,44],[24,67],[56,67],[24,90],[56,90]],[[18,29],[40,29],[62,29],[18,56],[40,56],[62,56],[18,83],[40,83],[62,83]]][n];
   pts.forEach(([x,y],i)=>{
     let color=[[jade],[jade,navy],[navy,red,jade],[navy,jade,jade,navy],[jade,navy,red,navy,jade],[jade,jade,red,red,red,red],[jade,jade,jade,red,red,red,red],[navy,navy,navy,navy,navy,navy,navy,navy],[jade,jade,jade,red,red,red,navy,navy,navy]][n-1][i];
     if(t<18){
       let r=[0,31,19,14,14,13,13,10,10,10][n];
       a+=`<g transform="translate(${x} ${y}) scale(${r/10})" fill="${color}"><circle r="8.3" fill="none" stroke="${color}" stroke-width="3"/><circle r="5.2" fill="${n===1?red:color}"/><circle r="1.9" fill="ivory"/>${n===1?seq(8).map(j=>'<circle transform="rotate('+45*j+')" cy="8.3" r="0.65" fill="ivory"/>').join(''):''}</g>`;
     }else{
       if(n===8||n===4||n===6)color=jade;
       if(n===3)color=i===0?red:jade;
       a+=`<g transform="translate(${x} ${y}) scale(${n<5?1.2:n===8?.79:.92})" fill="${color}"><rect x="-5" y="-11" width="10" height="22" rx="3"/><rect x="-7" y="-12" width="14" height="5" rx="2"/><rect x="-7" y="-2" width="14" height="4" rx="2"/><rect x="-7" y="7" width="14" height="5" rx="2"/><path stroke="#fff9" stroke-width="1.7" d="M-2 -9v18"/></g>`;
     }
   });
 }
 return a+`<text x="4" y="17" font-family="Georgia" font-size="18" font-weight="bold" fill="${t<18?navy:jade}">${n}</text>`;
}
document.querySelector('#library').innerHTML=types.map(t=>`<symbol id="face${t}" viewBox="0 0 80 108">${tileFace(t)}</symbol>`).join('');
function tile(t,extra='',tag=''){
 return `<span class="tile ${extra}" data-t="${t}" title="${name(t)}${tag?' · '+tag:''}"><svg viewBox="0 0 80 108" aria-label="${name(t)}"><use href="#face${t}"/></svg>${tag?'<em>'+tag+'</em>':''}</span>`;
}
const row=a=>a.map(t=>tile(t)).join('');
const iconpaths={
 music:'<path d="M9 18V5l12-2v13M9 9l12-2"/><ellipse cx="6" cy="18" rx="3" ry="2.6"/><ellipse cx="18" cy="16" rx="3" ry="2.6"/>',
 silent:'<path d="M9 18v-6m0-6V5l12-2v11m-19-12 20 20"/><ellipse cx="6" cy="18" rx="3" ry="2.6"/>',
 sound:'<path d="M3 9h4l5-5v16l-5-5H3z M16 8q4 4 0 8 M19 5q7 7 0 14"/>',
 mute:'<path d="M3 9h4l5-5v16l-5-5H3z M16 9l6 6m0-6l-6 6"/>',
 book:'<path d="M12 6Q6 3 2 5v14q5-2 10 1 5-3 10-1V5q-4-2-10 1v14M5 9l4 1m-4 3 4 1m6-4 4-1m-4 5 4-1"/>',
 leave:'<path d="M10 4H4v16h6M8 12h13m-6-6 6 6-6 6"/>',
 close:'<path d="M5 5l14 14M5 19 19 5"/>',
 log:'<path d="M6 4h14v15q0 3-4 2H6q-2 0-2-2v-2h12v2q0 2 2 2M6 17V4m4 5h6m-6 4h6"/>',
 dice:'<g transform="rotate(-15 12 12)"><rect x="3" y="3" width="18" height="18" rx="3"/><path stroke-width="3.4" d="M8 8h.01M16 8h.01M12 12h.01M8 16h.01M16 16h.01"/></g>',
 tip:'<path d="M9 17h6a8 8 0 0 1 2-4 7 7 0 1 0-10 0 8 8 0 0 1 2 4M10 21h4"/>',
 back:'<path d="M20 12H4m7-7-7 7 7 7"/>',
 check:'<path d="M4 12l5 5L20 6" stroke-width="3"/>'
};
const icon=id=>`<svg aria-hidden="true" class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${iconpaths[id]}</svg>`;
