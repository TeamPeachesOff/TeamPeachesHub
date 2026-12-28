/* v6.83: semifinales con el UI kit «Tragedia épica» (dibujado en código, sin imágenes nuevas) */
(()=>{
const U=x=>`url("data:image/svg+xml,${encodeURIComponent(x)}")`;
const G="<defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop stop-color='#e6c892'/><stop offset='.5' stop-color='#a87f48'/><stop offset='1' stop-color='#d5b176'/></linearGradient></defs>";
const sv=(w,h,c,e="")=>U(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}' ${e}>${G}${c}</svg>`);
const O="fill='none' stroke='#c29a62' stroke-linecap='round' stroke-linejoin='round'";
const n=v=>v.toFixed(1);
/* corona de espinas: dos ramas trenzadas con púas */
const espinas=(c,r,a,k)=>{let p="",q="",s="";
  for(let i=0;i<=180;i++){const t=i/180*Math.PI*2,w=Math.sin(t*k)*a;
    p+=(i?"L":"M")+n(c+(r+w)*Math.cos(t))+" "+n(c+(r+w)*Math.sin(t));
    q+=(i?"L":"M")+n(c+(r-w)*Math.cos(t))+" "+n(c+(r-w)*Math.sin(t))}
  for(let i=0;i<k*2;i++){const t=(i+.5)/(k*2)*Math.PI*2,d=i%2?1:-1,x=c+(r+d*a*.5)*Math.cos(t),y=c+(r+d*a*.5)*Math.sin(t),u=t+(d>0?.5:2.64);
    s+=`M${n(x)} ${n(y)}L${n(x+a*2.4*Math.cos(u))} ${n(y+a*2.4*Math.sin(u))}`}
  return `<path d='${p}Z${q}Z' ${O} stroke-width='1.3'/><path d='${s}' ${O} stroke-width='1.1'/>`};
const gema=(x,y,r)=>`<path d='M${x} ${y-r}L${x+r*.7} ${y}L${x} ${y+r}L${x-r*.7} ${y}Z' fill='#8e1f2c' stroke='url(#g)' stroke-width='1.4'/>`;
const durazno=(x,y,s)=>`<g transform='translate(${x} ${y}) scale(${s})'><path d='M0 9C-7 6-11 1-10-4-9-9-3-9 0-6 3-9 9-9 10-4 11 1 7 6 0 9Z' fill='url(#g)' stroke='#6d4a22'/><path d='M0-6Q-2 1 0 8' fill='none' stroke='#6d4a22'/><path d='M0-7Q2-13 8-12 6-7 0-7Z' fill='url(#g)'/></g>`;
const rosa=(x,y)=>`<g transform='translate(${x} ${y})'><circle r='8' fill='#8e1f2c' stroke='#c29a62'/><path d='M-4 0a4 4 0 0 1 8 0 3 3 0 0 1-6 1 2 2 0 0 1 4-1' fill='none' stroke='#e08a86'/></g>`;
const careta=(x,y)=>`<g transform='translate(${x} ${y}) rotate(14)'><path d='M-10-10Q0-14 10-10Q11 6 0 12Q-11 6-10-10Z' fill='url(#g)' stroke='#4a2f14'/><path d='M-6-3q2.500-3 5 0M1-3q2.500-3 5 0M-4 6q4-4 8 0' fill='none' stroke='#2a1206' stroke-width='1.6'/></g>`;
const aro=sv(140,140,espinas(70,56,3.5,11)+`<circle cx='70' cy='70' r='49' fill='none' stroke='url(#g)' stroke-width='2.5'/><circle cx='70' cy='70' r='62' fill='none' stroke='#8a6434' stroke-width='.6'/>${gema(10,70,8)}${gema(130,70,8)}${rosa(70,11)}${durazno(70,127,1.1)}`);
const vs=sv(120,120,espinas(60,44,5,8)+careta(96,30)+durazno(60,106,.9));
const nodo=on=>sv(40,40,espinas(20,13,1.6,6)+`<circle cx='20' cy='20' r='9.500' fill='${on?"#8e1f2c":"#2a0a10"}' stroke='url(#g)' stroke-width='1.6'/>`);
const zarza=sv(48,12,`<path d='M0 6Q12 0 24 6T48 6M0 6Q12 12 24 6T48 6' ${O} stroke-width='1'/><path d='M12 3l3-3M36 9l-3 3M24 6l3 4' ${O}/>`);
/* botón: doble filete con puntas recortadas y gemas laterales */
const placa=f=>sv(200,48,`<path d='M14 3H186Q186 12 196 14V21L199 24L196 27V34Q186 36 186 45H14Q14 36 4 34V27L1 24L4 21V14Q14 12 14 3Z' fill='${f}' stroke='url(#g)' stroke-width='1.6'/><path d='M18 7H182Q183 15 192 17V31Q183 33 182 41H18Q17 33 8 31V17Q17 15 18 7Z' fill='none' stroke='#b38a52' stroke-width='.8'/>${gema(5,24,4.5)}${gema(195,24,4.5)}`);
/* esquina: filetes, volutas, hojas y espinas */
const esqC=`<g ${O}><path stroke-width='2' d='M3 180V3H180'/><path stroke-width='.8' d='M10 180V10H180M16 130V16H130'/><path stroke-width='2' d='M16 78C16 56 30 46 44 50C58 55 54 74 42 70C33 67 37 57 45 61M78 16C56 16 46 30 50 44C55 58 74 54 70 42C67 33 57 37 61 45M16 16C30 22 40 32 46 46'/><path stroke-width='1.2' d='M22 96l8-6M16 112l9 5M96 22l-6 8M112 16l5 9'/></g><g fill='url(#g)'><path d='M19 92q14-4 18 8-13 3-18-8zM92 19q-4 14 8 18 3-13-8-18zM48 48q16 0 20 16-16-2-20-16z'/></g>${gema(9,9,7)}`;
const esq=t=>sv(180,180,`<g transform='${t}'>${esqC}</g>`);
/* arcos góticos con rosetón, muy tenues */
const lobulos=(x,y,r)=>[[0,-1],[1,0],[0,1],[-1,0]].map(([a,b])=>`<circle cx='${x+a*r}' cy='${y+b*r}' r='${r}'/>`).join("")+`<circle cx='${x}' cy='${y}' r='${r*2.3}'/><circle cx='${x}' cy='${y}' r='${r*2.6}'/>`;
const arco=(x,w,y)=>`M${x} 768V${y}Q${x} ${y-w*.75} ${x+w/2} ${y-w}Q${x+w} ${y-w*.75} ${x+w} ${y}V768`;
const arcos=sv(360,768,`<g fill='none' stroke='#8d3a3c' stroke-width='3' opacity='.34'><path d='${arco(14,332,390)}${arco(34,292,390)}${arco(52,122,470)}${arco(186,122,470)}${arco(68,90,480)}${arco(202,90,480)}'/>${lobulos(180,230,26)}</g>`);
const ico=d=>sv(24,24,`<g fill='none' stroke='#d3b27a' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'>${d}</g>`);
const I={bPart:ico("<circle cx='13' cy='8' r='6'/><path d='M10 8a3 3 0 0 1 6 0 2 2 0 0 1-4 0M12 14Q11 19 6 22M11 18q-5 0-7-4 5-1 7 4'/>"),
  ejCro:ico("<path d='M5 3h12M5 21h12M7 3c0 5 4 6 4 9s-4 4-4 9M15 3c0 5-4 6-4 9s4 4 4 9'/>"),
  ejPr:ico("<path d='M2 5q6-3 11 0 0 10-5.500 12Q2 15 2 5zM13 9q5-2 9 0 0 9-5 11-4-1-5-4M5 8h1M9 8h1M5 12q2.500 2 5 0'/>"),
  bStand:ico("<path d='M7 3h10v7a5 5 0 0 1-10 0zM7 5H3q0 6 5 7M17 5h4q0 6-5 7M12 15v4M8 21h8'/>")};
const H="html[data-semi] body[data-t]",R=H+" #fases",B=`${H} :is(#bPart,#ejCro,#ejPr,#bNext,#vsSig,#bStand)`,serif="'Cinzel',Georgia,serif";
const c=document.createElement("style");c.textContent=`
${H} :is(#bPart,#ejCro,#ejPr,#bNext,#vsSig,#bStand)[hidden]{display:none!important}
${H}{background:${arcos} left center/auto 100% no-repeat,${arcos} right center/auto 100% no-repeat,radial-gradient(ellipse at 50% 45%,#3a0f16,#25080f 55%,#150408)!important}
${H} #esc::before{content:""!important;position:fixed!important;inset:10px!important;background:${esq("")} left top,${esq("matrix(-1 0 0 1 180 0)")} right top,${esq("matrix(1 0 0 -1 0 180)")} left bottom,${esq("matrix(-1 0 0 -1 180 180)")} right bottom,linear-gradient(#a87f48,#a87f48) 50% 0/calc(100% - 2*min(178px,22vw)) 1px,linear-gradient(#a87f48,#a87f48) 50% 100%/calc(100% - 2*min(178px,22vw)) 1px,linear-gradient(#a87f48,#a87f48) 0 50%/1px calc(100% - 2*min(178px,22vw)),linear-gradient(#a87f48,#a87f48) 100% 50%/1px calc(100% - 2*min(178px,22vw))!important;background-repeat:no-repeat!important;background-size:min(180px,22vw),min(180px,22vw),min(180px,22vw),min(180px,22vw),calc(100% - 2*min(178px,22vw)) 1px,calc(100% - 2*min(178px,22vw)) 1px,1px calc(100% - 2*min(178px,22vw)),1px calc(100% - 2*min(178px,22vw))!important;border:0!important;opacity:1!important}
${H} #ttl span,${H} #ttl span *{font-family:${serif}!important;font-weight:700!important;text-transform:uppercase!important;color:#d3ac71!important;-webkit-text-fill-color:#d3ac71!important}
${H} #ttl span::before,${H} #ttl span::after{display:none!important}
${H} #ttl small{display:flex;justify-content:center;align-items:center;gap:10px;color:#c29a62!important;-webkit-text-fill-color:#c29a62!important;font-family:${serif}!important}
${H} #ttl small::before,${H} #ttl small::after{content:"";width:90px;height:8px;background:linear-gradient(90deg,#0000,#c29a62)}
${H} #ttl small::after{transform:scaleX(-1)}
${B}{border-image:${placa("#4a0d17")} 0 36 fill/0 30px stretch!important;border-width:0 30px!important;border-style:solid!important;border-color:transparent!important;min-height:46px;height:46px;background:none!important;display:inline-flex!important;align-items:center;justify-content:center;gap:9px;filter:none!important;box-shadow:none!important}
${B},${B} *{font-family:${serif}!important;font-weight:700!important;color:#dcc08c!important;-webkit-text-fill-color:#dcc08c!important}
${H} :is(#vsSig,#bStand,#bNext){border-image-source:${placa("#7d1622")}!important;text-transform:uppercase}
${Object.keys(I).map(k=>`${H} #${k}>svg{display:none!important}${H} #${k}#${k}::before{content:""!important;display:block!important;flex:none;width:22px;height:22px;background:${I[k]} center/contain no-repeat}`).join("")}
${R}::before{top:14px!important;height:12px!important;background:${zarza} repeat-x left center/48px 12px!important}
${R} button{color:#d3ac71!important;font-family:${serif}!important}
${R} button:not(.fin)::before{width:40px!important;height:40px!important;margin:0!important;border:0!important;outline:0!important;border-radius:0!important;box-shadow:none!important;background:${nodo(false)} center/contain no-repeat!important}
${R} button.on:not(.fin)::before{background-image:${nodo(true)}!important;filter:drop-shadow(0 0 7px #c9283c)}
${R} .fin svg{width:40px;height:40px;padding:9px;fill:#d3ac71;border-color:#c29a62;background:#2a0a10}
${H} #matches .tag{color:#d3ac71!important;font-family:${serif}!important;margin-bottom:22px}
${H} #matches .tag svg{fill:#a9293a!important}
${H} #matches .duel::before,${H} #matches .duel::after,${H} #matches .vs::before,${H} #matches .vs::after{display:none!important}
${H} #matches .s .chip{position:relative;overflow:visible!important;border:0!important;outline:0!important;box-shadow:none!important;background:#2a0a10!important}
${H} #matches .s .chip img{border-radius:50%;width:100%;height:100%;object-fit:cover}
${H} #matches .s .chip::after{content:""!important;display:block!important;position:absolute!important;inset:-20%!important;width:auto!important;height:auto!important;border:0!important;box-shadow:none!important;border-radius:0!important;background:${aro} center/contain no-repeat!important;pointer-events:none}
${H} #matches .s b{font-family:${serif}!important;color:#e6d3ae!important;-webkit-text-fill-color:#e6d3ae;margin-top:16px}
${H} #matches .vs{display:grid!important;place-items:center;flex:none;width:clamp(58px,9vw,124px)!important;height:clamp(58px,9vw,124px)!important;background:${vs} center/contain no-repeat!important;border:0!important;box-shadow:none!important;font:700 clamp(19px,2.8vw,40px) ${serif}!important;font-style:normal!important;color:#dcc08c!important;-webkit-text-fill-color:#dcc08c;text-shadow:0 2px 0 #2a0a10!important}
@media (min-width:900px){html[data-semi] body.en-vs .hb{translate:-176px 8px}}
@media (max-width:700px){${B}{border-width:0 16px!important;font-size:11px!important}${R} button:not(.fin)::before,${R} .fin svg{width:30px!important;height:30px!important}${R}::before{top:9px!important}${H} #ttl small::before,${H} #ttl small::after{width:30px}}`;
document.head.appendChild(c);
const base=render;render=function(){base();
  document.documentElement.toggleAttribute("data-semi",!!(S&&!creating&&S.br&&S.phase==="br"&&vsRonda!==null&&vsRonda===S.br.rounds.length-2))};
if(S)render();
})();
/* v6.84: en teléfono, VS más grande y botón separado de los bordes */
{const c=document.createElement("style");c.textContent=`@media (max-width:700px){html[data-semi] body[data-t] #matches .vs{width:84px!important;height:84px!important}
html[data-semi] body[data-t] #bStand{margin-bottom:18px!important;max-width:calc(100vw - 56px)}}`;document.head.appendChild(c)}
