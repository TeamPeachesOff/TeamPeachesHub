/* v6.85: botones de arriba por fondo, ganadores, texto del reparto, abrazo y final con el UI kit */
(()=>{
const U=x=>`url("data:image/svg+xml,${encodeURIComponent(x)}")`;
const sv=(w,h,c,e="")=>U(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}' ${e}>${c}</svg>`);
const css=t=>{const s=document.createElement("style");s.textContent=t;document.head.appendChild(s)};

/* ---- ⋮ ? ‹ × : medallón con los colores de cada fondo ---- */
const TEMA={casino:["#241022","#e6c17a","#f6dfae"],t1:["#3a0d17","#d9a45c","#ffe3b0"],t2:["#f7fbf5","#2f6b45","#1f5135"],t3:["#fff8ee","#c99a5b","#7a4a24"],
  t4:["#3b0a15","#b88a55","#f3d9c4"],tr:["#fff5f6","#d98a9c","#8a2a44"],t5:["#3b0a15","#b88a55","#f3d9c4"],llave:["#2a0a17","#bd9f72","#ead9ba"],final:["#2a1224","#d6ae7b","#f0d3a8"]};
const M=":is(#bAdmin,#bHelp,#bClose,.wn-x,.rv-x,#rvBack,#pzBack)";
css(Object.entries(TEMA).map(([k,[f,b,c]])=>`body[data-t=${k}]{--med-f:${f};--med-b:${b};--med-c:${c}}
#wn[data-t=${k}],#pz[data-t=${k}],#rv[data-t=${k}]{--med-f:${f};--med-b:${b};--med-c:${c}}`).join("\n")+`
html body header ${M},html body #wn .wn-x,html body button.atras.atras{width:40px!important;height:40px!important;border-radius:50%!important;border:1.5px solid var(--med-b,#bd9f72)!important;background:var(--med-f,#241022)!important;color:var(--med-c,#ead9ba)!important;-webkit-text-fill-color:var(--med-c,#ead9ba);box-shadow:inset 0 0 0 3px var(--med-f,#241022),inset 0 0 0 4px var(--med-b,#bd9f72),0 2px 8px #0004!important;font:700 18px 'Cinzel',Georgia,serif!important;display:grid;place-items:center;padding:0!important;text-shadow:none!important}
html body header ${M}[style*="display: none"]{display:none!important}
html body header ${M} svg{width:18px;height:18px;fill:var(--med-c,#ead9ba)}
html body header ${M}.mx::before,html body #wn .wn-x::before{width:16px;height:16px}
header ${M}{margin-top:14px;margin-left:6px}
header ${M}:last-of-type{margin-right:22px}
html body button.atras.atras svg{width:20px;height:20px;fill:none;stroke:var(--med-c,#ead9ba);stroke-width:3}
#wn .wn-x{top:calc(env(safe-area-inset-top,0px) + 20px)!important;right:26px!important}
@media (max-width:700px){header ${M}{margin-top:4px;margin-left:3px;width:34px!important;height:34px!important}header ${M}:last-of-type{margin-right:6px}#wn .wn-x{top:8px!important;right:8px!important}}`);

/* ---- ganadores: título, palos y puntos del color de cada fase ---- */
const WN={t1:["#f6dca8","#e4486a","#f3e3d2"],t2:["#1f5135","#c2527a","#2f6b45"],t3:["#7a4a24","#b4713f","#6d4526"],t4:["#f4dcc8","#e0556f","#eed5c4"],tr:["#8a2342","#cf5c7c","#7a2f40"],llave:["#ead2a6","#e0466e","#ead9ba"],final:["#f0d3a8","#e64f8c","#ead9ba"]};
css(Object.entries(WN).map(([k,[t,p,s]])=>{const W=`html body #wn#wn[data-t=${k}]`;return `${W} .rv-head h2,${W} .rv-head h2 span{color:${t}!important;-webkit-text-fill-color:${t}!important;background:none!important;text-shadow:none!important;filter:none!important}
${W} .rv-head h2 svg{fill:${p}!important;color:${p}!important;filter:none!important}
${W} .rv-head p{color:${s}!important;-webkit-text-fill-color:${s}!important;text-shadow:none!important}
${W} .rv-head p::before,${W} .rv-head p::after{background-image:radial-gradient(circle,${p} 1.5px,#0000 2px)!important}`}).join("\n"));

/* ---- reparto: la leyenda ya no se encima con «Ronda N» ---- */
css(`html body #rv#rv .rv-cap{bottom:calc(env(safe-area-inset-bottom,0px) + 150px)!important}`);

/* ---- en los versus no flota «Ver versus» (tapaba «Ver llave final») ---- */
css(`html body.en-vs #llvGo{display:none!important}`);

/* ---- abrazo: la baraja de la ronda 3 se abre y se cierra en un abrazo ---- */
css(`.abz.a3 .b{position:absolute;left:50%;top:50%;height:min(48%,400px);translate:-50% -50%;transform-origin:50% 125%;border-radius:14px;box-shadow:0 6px 14px #8a4a3a33;animation:a3f 2.3s .1s cubic-bezier(.45,0,.25,1) both}
.abz.a3 .b:last-of-type{animation-name:a3f,a3h;animation-duration:2.3s,.7s;animation-delay:.1s,2.1s}
.abz.a3 i{position:absolute;width:16px;height:16px;background:#d9a35f;clip-path:polygon(50% 0,62% 38%,100% 50%,62% 62%,50% 100%,38% 62%,0 50%,38% 38%);animation:a3s .9s ease-out both}
@keyframes a3f{0%{opacity:0;transform:rotate(0) scale(.9)}12%{opacity:1}45%,55%{transform:rotate(var(--ang)) scale(1)}100%{opacity:1;transform:rotate(0) scale(1)}}
@keyframes a3h{40%{scale:1.09}70%{scale:.98}}
@keyframes a3s{from{opacity:0;transform:scale(0)}45%{opacity:1}to{opacity:0;transform:scale(1.4) rotate(90deg)}}`);
const m=mostrar;mostrar=function(k){const p=m(k),v=document.querySelector("#pz .abz");
  if(v){const d=document.createElement("div");d.className="abz a3";d.innerHTML=[-54,54,-36,36,-18,18,0].map(r=>`<img class="b" style="--ang:${r}deg" src="cartas/r3a.webp?v=690" alt="">`).join("")+
    [[31,28],[68,25],[27,62],[72,66],[50,16],[60,80]].map(([x,y],i)=>`<i style="left:${x}%;top:${y}%;animation-delay:${2.1+i*.09}s"></i>`).join("");v.replaceWith(d)}
  return p};

/* ---- teléfono: versus de la llave más grandes y reparto que cabe en pantalla ---- */
{const P="html:not([data-fin]) body.en-vs #matches#matches:not(:has(>.m:nth-child(5)))";
css(`@media (max-width:600px){
${P}>.m{width:100%!important;max-width:100%!important;flex:0 0 100%!important}
${P} .duel{gap:14px;justify-content:center}
${P} .s b{font-size:13px!important;line-height:1.3!important}
${P} .vs{width:48px!important;height:48px!important}
${P}{gap:4px 0!important;row-gap:4px!important;align-content:flex-start!important}
${P}>.m{margin:0!important;padding:0!important;min-height:0!important;height:auto!important;gap:2px!important}
${P} .tag{margin:0!important;font-size:11px!important}
${P} .duel{margin:0!important;padding:0!important}
${P} .s{gap:2px!important;margin:0!important;padding:0!important}
${P} .s .chip{width:52px!important;height:52px!important;margin:3px 0!important}
#rep.desp::before{--c:58px}
#rep.desp h2{font-size:21px;padding:4px 54px 0}
#rep .mesas{display:grid;grid-template-columns:repeat(2,auto);gap:14px 14px}
#rep.desp section>div{gap:20px}
#rep .c{width:58px}
#rep .mazo{width:56px;height:78px}
#rep>button{position:sticky;bottom:0;z-index:6}
}
@media (max-width:360px){html body[data-t] header #ttl span{font-size:17px!important;letter-spacing:0!important}header :is(#bAdmin,#bHelp,#bClose).mx,html body header :is(#bAdmin,#bHelp,#bClose){width:30px!important;height:30px!important;margin-left:2px!important}`)}

/* presentación sin imagen: la carta va completa, sin recuadro detrás */
css(`html body #pz .art:has(>svg>image[href^="cartas/"]){background:none!important;border:0!important;box-shadow:none!important;overflow:visible!important}
html body #pz .art>svg:has(>image[href^="cartas/"]){background:none!important;overflow:visible;filter:drop-shadow(0 14px 22px #0007)}`);

/* ---- X de posiciones, ganadores en teléfono y cabecera del cronograma ---- */
css(`html body #standing#standing .top .mx{width:40px!important;height:40px!important;border-radius:50%!important;border:1.5px solid var(--med-b,#bd9f72)!important;background:var(--med-f,#241022)!important;color:var(--med-c,#ead9ba)!important;box-shadow:inset 0 0 0 3px var(--med-f,#241022),inset 0 0 0 4px var(--med-b,#bd9f72),0 2px 8px #0004!important}
html body #standing#standing .top .mx::before{width:16px;height:16px}
#cro>.barra{position:fixed;left:0;right:0;top:0;height:64px;z-index:4;pointer-events:none;background:inherit;background-attachment:fixed}
html body #cro .x{z-index:5}
@media (max-width:500px){html body #wn#wn .rv-head{padding-left:52px!important;padding-right:52px!important}
html body #wn#wn .rv-head h2{font-size:23px!important;letter-spacing:.04em!important;white-space:nowrap}
html body #wn#wn .rv-head h2 svg{display:none}
html body #wn#wn .rv-head p{font-size:10.5px!important;letter-spacing:.06em!important}
html body #wn#wn .rv-head p::before,html body #wn#wn .rv-head p::after{display:none!important}}`);
{const c=document.getElementById("cro");if(c){const b=()=>{if(!c.querySelector(":scope>.barra")){const d=document.createElement("div");d.className="barra";c.appendChild(d)}};b();new MutationObserver(b).observe(c,{childList:true})}}

/* ---- presentación: título contenido y letra 20% menor (solo aquí) ---- */
css(`html body #pz#pz .inf h1{font-size:clamp(26px,3.2vw,44px)!important;line-height:1.15!important;overflow-wrap:break-word;word-break:normal;hyphens:manual;text-wrap:balance}
html body #pz#pz .inf p{font-size:clamp(12px,1.45vw,14px)!important}`);

/* ---- arriba: ?  ⋮  × juntos y a la misma altura ---- */
css(`html body header{justify-content:flex-end!important}
html body header :is(#bAdmin#bAdmin,#bHelp#bHelp,#bClose#bClose){position:static!important;margin:18px 0 0 8px!important;align-self:flex-start!important;transform:none!important;translate:none!important}
html body header #bHelp#bHelp{order:1;margin-left:auto!important}html body header #bAdmin#bAdmin{order:2}html body header #bClose#bClose{order:3;margin-right:24px!important}
@media (max-width:700px){html body header :is(#bAdmin#bAdmin,#bClose#bClose){margin:4px 0 0 3px!important}html body header #bHelp#bHelp{margin:4px 0 0 auto!important}html body header #bClose#bClose{margin-right:6px!important}}`);

/* ================= final: UI kit ================= */
const O="fill='none' stroke='#d3a978' stroke-linecap='round' stroke-linejoin='round'";
const G="<defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop stop-color='#f0d3a8'/><stop offset='.5' stop-color='#b98a58'/><stop offset='1' stop-color='#e6c498'/></linearGradient></defs>";
const est=(x,y,r)=>`<path fill='#eccb9c' d='M${x} ${y-r}Q${x+r*.18} ${y-r*.18} ${x+r} ${y}Q${x+r*.18} ${y+r*.18} ${x} ${y+r}Q${x-r*.18} ${y+r*.18} ${x-r} ${y}Q${x-r*.18} ${y-r*.18} ${x} ${y-r}Z'/>`;
const barras=x=>[[0,6],[5,14],[10,24],[15,14],[20,6]].map(([d,h])=>`<path d='M${x+d} ${100-h/2}v${h}' ${O} stroke-width='1.8'/>`).join("");
const aro=sv(200,200,`${G}<circle cx='100' cy='100' r='62' fill='none' stroke='url(#g)' stroke-width='3.5'/>
<path d='M88 27A74 74 0 0 0 57 160M112 27A74 74 0 0 1 143 160' ${O} stroke-width='1.3'/><path d='M82 21A81 81 0 0 0 68 176M118 21A81 81 0 0 1 132 176' ${O} stroke-width='.8'/>
<path d='M52 55A67 67 0 0 0 52 145M148 55A67 67 0 0 1 148 145' ${O} stroke-width='2' stroke-dasharray='0 6'/>${est(100,27,14)}
<path d='M100 168l8 8-8 8-8-8z' fill='#e42a7d' stroke='#f0d3a8'/>${barras(3)}${barras(177)}`);
const vs=sv(120,120,`${G}<path d='M84 27A40 40 0 0 0 24 72M36 93A40 40 0 0 0 96 48' ${O} stroke-width='2'/><path d='M22 98L99 21' stroke='url(#g)' stroke-width='3.5' stroke-linecap='round'/><path d='M90 30l9-9' stroke='#fff0d8' stroke-width='3.5' stroke-linecap='round'/>
<text x='58' y='77' text-anchor='middle' font-family='Georgia,serif' font-weight='700' font-size='50' fill='url(#g)' stroke='#1b0a17' stroke-width='5' paint-order='stroke'>VS</text>${est(106,44,7)}${est(14,64,6)}${est(96,96,8)}`);
const placa=b=>sv(200,48,`${G}<path d='M16 3H184L198 24L184 45H16L2 24Z' fill='#361328' stroke='${b}' stroke-width='1.8'/><path d='M19 8H181L192 24L181 40H19L8 24Z' fill='none' stroke='${b}' stroke-width='.9'/>`);
const cortina=sv(260,768,`<path d='M0 0H250C200 30 150 90 96 150C70 180 52 215 52 250C62 330 74 520 40 768H0Z' fill='#4a1630'/>
<path d='M0 0H190C150 50 100 120 56 196C40 224 40 250 44 262C30 420 36 600 14 768H0Z' fill='#35102a'/>
<path d='M225 8C150 60 90 150 52 236M170 6C120 55 70 130 34 232M115 4C80 45 45 100 12 190M46 270C58 400 52 580 34 760M24 270C30 440 24 600 8 740' fill='none' stroke='#6d2546' stroke-width='5' opacity='.55'/>
<path d='M4 232Q34 258 58 240L60 262Q32 280 2 258Z' fill='#5e1d3c' stroke='#8a3357'/>`,"preserveAspectRatio='none'");
const cortD=sv(260,768,`<g transform='matrix(-1 0 0 1 260 0)'><path d='M0 0H250C200 30 150 90 96 150C70 180 52 215 52 250C62 330 74 520 40 768H0Z' fill='#4a1630'/><path d='M0 0H190C150 50 100 120 56 196C40 224 40 250 44 262C30 420 36 600 14 768H0Z' fill='#35102a'/><path d='M225 8C150 60 90 150 52 236M170 6C120 55 70 130 34 232M115 4C80 45 45 100 12 190M46 270C58 400 52 580 34 760M24 270C30 440 24 600 8 740' fill='none' stroke='#6d2546' stroke-width='5' opacity='.55'/><path d='M4 232Q34 258 58 240L60 262Q32 280 2 258Z' fill='#5e1d3c' stroke='#8a3357'/></g>`,"preserveAspectRatio='none'");
const esq=t=>sv(200,140,`<g transform='${t}' ${O}><path stroke-width='1.6' d='M10 130V10H190'/><path stroke-width='.8' d='M18 104V18H150M4 108V28Q28 28 28 4H120'/><path stroke-width='1' d='M10 40Q40 40 40 10'/></g>`);
const ico=d=>sv(24,24,`<g fill='none' stroke='#e6c498' stroke-width='1.7' stroke-linecap='round' stroke-linejoin='round'>${d}</g>`);
const I={bPart:ico("<path d='M4 3h11v8M4 3v18h9M7 8h6M7 12h4'/><path d='M19 11a2.500 2.500 0 1 1-3 3l-3 6 1.500 1 5-4.500'/>"),
  ejCro:ico("<rect x='3' y='5' width='18' height='16' rx='2'/><path d='M3 10h18M8 3v4M16 3v4M8 14h.1M12 14h.1M16 14h.1M8 17h.1M12 17h.1'/>"),
  ejPr:ico("<path d='M3 4h18M5 4v11h14V4M12 15v3M8 21l4-3 4 3M10 7l5 2.500-5 2.500z'/>"),
  bStand:ico("<path d='M7 3h10v6a5 5 0 0 1-10 0zM7 5H4q0 5 4 5M17 5h3q0 5-4 5M12 14v4M8 21h8M10 18h4'/>")};
const H="html[data-fin] body[data-t]",R=H+" #fases",B=`${H} :is(#bPart,#ejCro,#ejPr,#bNext,#vsSig,#bStand)`,F="'Cinzel',Georgia,serif",oro="#e6c498";
css(`
${H}{background:${cortina} left top/min(19vw,300px) 100% no-repeat,${cortD} right top/min(19vw,300px) 100% no-repeat,radial-gradient(ellipse at 50% 45%,#3c1730,#240d1f 55%,#170813)!important}
${H} #esc>*{display:none!important}
${H} #esc::before{content:""!important;position:fixed!important;inset:10px!important;pointer-events:none;background:${esq("")} left top,${esq("matrix(-1 0 0 1 200 0)")} right top,${esq("matrix(1 0 0 -1 0 140)")} left bottom,${esq("matrix(-1 0 0 -1 200 140)")} right bottom!important;background-size:min(200px,28vw)!important;background-repeat:no-repeat!important;opacity:1!important}
${H} #ttl span,${H} #ttl span *{font-family:${F}!important;font-weight:700!important;text-transform:uppercase!important;color:${oro}!important;-webkit-text-fill-color:${oro}!important;background:none!important;text-shadow:none!important}
${H} #ttl span::before,${H} #ttl span::after{display:none!important}
${H} #ttl small{color:#e0689c!important;-webkit-text-fill-color:#e0689c!important;font-family:${F}!important}
${B}{border-style:solid!important;border-color:transparent!important;border-width:0 24px!important;border-image:${placa("#c99d6c")} 0 32 fill/0 24px stretch!important;background:none!important;box-shadow:none!important;border-radius:0!important;clip-path:none!important;outline:0!important;filter:none!important;height:44px!important;min-height:44px;display:inline-flex!important;align-items:center;justify-content:center;gap:9px;padding:0!important}
${B},${B} *{color:${oro}!important;-webkit-text-fill-color:${oro}!important;font-family:system-ui,sans-serif!important;font-weight:600!important;text-shadow:none!important}
${B}::before,${B}::after{display:none!important}
${H} :is(#bNext,#vsSig,#bStand){border-image-source:${placa("#e42a7d")}!important;text-transform:uppercase;filter:drop-shadow(0 0 7px #e42a7d88)!important}
${H} :is(#bPart,#ejCro,#ejPr,#bNext,#vsSig,#bStand)[hidden]{display:none!important}
${Object.keys(I).map(k=>`${H} #${k}>svg{display:none!important}${H} #${k}#${k}::before{content:""!important;display:block!important;flex:none;width:20px;height:20px;background:${I[k]} center/contain no-repeat}`).join("")}
${R}::before{background:#c99d6c!important;height:2px!important}
html body ${R} button{color:${oro}!important;font-family:system-ui,sans-serif!important;text-transform:none;opacity:1!important}
html body ${R} button:not(.fin)::before{width:22px!important;height:22px!important;margin:0 0 4px!important;box-sizing:border-box;border:2.5px solid #d3a978!important;outline:0!important;background:#240d1f!important;box-shadow:none!important;border-radius:50%!important}
${R} .fin svg{width:46px!important;height:46px!important;padding:10px!important;margin-top:-9px;fill:${oro}!important;background:#361328!important;border:2px solid #e42a7d!important;box-shadow:0 0 0 3px #240d1f,0 0 0 4px #d3a978,0 0 16px 3px #e42a7daa!important}
html body ${R} button.on:not(.fin)::before{border-color:#e42a7d!important;box-shadow:0 0 12px #e42a7d!important}
${H} #matches .tag{font-family:${F}!important;color:${oro}!important;margin-bottom:56px}
${H} #matches .tag svg{fill:#e42a7d!important}
${H} #matches .duel{gap:clamp(12px,5vw,80px)}
${H} #matches .duel::before,${H} #matches .duel::after,${H} #matches .vs::before,${H} #matches .vs::after{display:none!important}
${H} #matches .s .chip{position:relative;overflow:visible!important;border:0!important;outline:0!important;box-shadow:none!important;background:#240d1f!important;width:clamp(84px,14vw,200px)!important;height:clamp(84px,14vw,200px)!important}
${H} #matches .s .chip img{width:100%;height:100%;object-fit:cover;border-radius:50%}
${H} #matches .s .chip::after{content:""!important;display:block!important;position:absolute!important;inset:-30%!important;width:auto!important;height:auto!important;border:0!important;box-shadow:none!important;border-radius:0!important;background:${aro} center/contain no-repeat!important;pointer-events:none}
${H} #matches .s.win .chip{filter:drop-shadow(0 0 16px #e42a7d)}
${H} #matches .s b{font-family:${F}!important;color:#f3dfc2!important;-webkit-text-fill-color:#f3dfc2!important;margin-top:clamp(28px,4.5vw,62px);text-shadow:none!important}
${H} #matches .vs{display:block!important;flex:none;width:clamp(70px,12vw,170px)!important;height:clamp(70px,12vw,170px)!important;background:${vs} center/contain no-repeat!important;border:0!important;box-shadow:none!important;font-size:0!important;text-shadow:none!important}
@media (max-width:700px){${B}{border-width:0 15px!important;font-size:11px!important}html[data-fin] body[data-t] #fases button:not(.fin)::before{width:18px!important;height:18px!important}${H} #matches .s .chip{width:74px!important;height:74px!important}${H} #matches .vs{width:62px!important;height:62px!important}${H} #bStand{margin-bottom:18px!important}${H}{background-size:14vw 100%,14vw 100%,auto!important}}`);
const base=render;render=function(){base();
  document.documentElement.toggleAttribute("data-fin",!!(S&&!creating&&S.br&&S.phase==="br"&&vsRonda!==null&&vsRonda===S.br.rounds.length-1))};
if(S)render();
})();

/* v6.91: «Ver presentación» y «Cronograma» siempre en una sola línea, en todos los temas */
(()=>{const s=document.createElement("style");s.textContent=`
html body :is(#ejCro#ejCro,#ejPr#ejPr,#cro#cro .go){white-space:nowrap!important;word-break:keep-all!important;overflow-wrap:normal!important;flex:0 0 auto!important;min-width:max-content!important;max-width:none!important}
html body #ejBar#ejBar{flex-wrap:wrap!important}`;
document.head.appendChild(s)})();

/* v6.91: el confeti se detiene y desaparece al salir de la pantalla o cambiar de vista */
(()=>{
const SEL=".fall,.cae,.rv-cf";
const quita=()=>document.querySelectorAll(SEL).forEach(e=>e.remove());
const vista=()=>[S&&S.id,S&&S.phase,S&&S.view,creating,$("modal").style.display,
  ...["wn","rv","pz","cro"].map(id=>!!$(id)?.classList.contains("on")),
  !!$("gana")].join("|");   // los telones de paso (#telon, #tf…) no cuentan como cambio de vista
let reloj=0,cierre=0;
const vigila=()=>{clearInterval(reloj);let antes=null;   // la vista se anota cuando termina de armarse
  setTimeout(()=>{antes=vista();reloj=setInterval(()=>{
    const hay=document.querySelector(SEL);if(hay&&vista()===antes)return;
    quita();clearInterval(reloj)},150)},0)};
/* si cierran al ganador antes de que arranque su lluvia (2,6 s), ya no sale */
new MutationObserver(ms=>{if(ms.some(m=>[...m.removedNodes].some(e=>e.id==="gana"))&&!$("gana"))cierre=Date.now()}).observe(document.body,{childList:true});
const base=window.confetti;
window.confetti=window.rvConfetti=function(...a){
  if(document.hidden||(!$("gana")&&Date.now()-cierre<3000&&a[0]))return;
  base.apply(this,a);vigila()};
document.addEventListener("visibilitychange",()=>{if(document.hidden)quita()});
addEventListener("pagehide",quita);
})();

/* v6.92: fase final — «Torneo final» > Continuar > llave; la actividad se presenta cada vez que se toca «Ver versus», y nunca sola */
(()=>{
const lee=K=>{try{return JSON.parse(localStorage.getItem(K))||[]}catch(e){return[]}};
const pon=(K,id,n)=>{const v=lee(K);if(!v.includes(id))try{localStorage.setItem(K,JSON.stringify(v.concat(id).slice(-n)))}catch(e){}};
const LL="tph_comp_llave_vista",PO="tph_comp_portadas";   // claves de actividad-fases.js y competencia.html
const esFinal=r=>r===S.br.rounds.length-1;
const actividadesDe=r=>(esFinal(r)?["g1","g2"]:[claveCruce(r)]).map(k=>[k,temaDe(k)]).filter(x=>x[1]);
/* se marcan como vistas antes de que la portada automática las muestre */
function preparar(){
  if(!S||creating||!S.br)return;
  const i=cruceActual(),a=i>=0&&temaDe(claveCruce(i));
  if(a)pon(LL,[S.id,i,a.id].join("|"),40);
  if(faseActual()==="g1")for(const [k,x] of actividadesDe(S.br.rounds.length-1))pon(PO,[S.id,k,x.id,x.titulo].join("|"),60);
  /* quien no cerró la ronda: la portada sale en el mismo instante que la llave, no después */
  if(S.phase==="br"&&i===0&&isClosed(S.rounds.length-1)&&!lee(LL).includes(S.id+"|sorteo")&&!document.querySelector("#wn.on,#rv.on,#pz.on,#cro.on,#gana,#llave,#pf,#tf,#telon,.fs")){
    pon(LL,S.id+"|sorteo",40);presentar("llave")}
}
const r0=render;render=function(){const x=r0.apply(this,arguments);preparar();return x};
const f0=refresh;refresh=function(){preparar();const x=f0.apply(this,arguments);preparar();return x};
setInterval(preparar,200);preparar();

const m=mostrar;mostrar=function(k){const p=m(k);if(k==="llave"){const b=document.querySelector("#llave button:not(.atras)");if(b)b.textContent="Continuar"}return p};
const s=document.createElement("style");   // fondo opaco mientras la portada aparece: la llave no se asoma antes
s.textContent="html:has(#llave)::before{content:'';position:fixed;inset:0;z-index:1000;background:#10040b}";
document.head.appendChild(s);

/* disenos.js presentaba la gran final sola al marcar un ganador */
visto.final=1;

const ir=document.getElementById("llvGo");if(!ir)return;
const seguir=ir.onclick;let anunciando=false,volvio=false;
ir.onclick=async function(){
  if(anunciando||!S||!S.br)return;
  const r=brCerradas();anunciando=true;volvio=false;finalElegida=null;
  try{
    for(const [k] of actividadesDe(r)){
      await(esFinal(r)?portadaActividad(k):presentar("t5"));
      if(volvio)return;
    }
  }finally{anunciando=false}
  return seguir.call(this);
};
addEventListener("click",e=>{
  if(!anunciando)return;
  if(e.target.closest("#pz>.atras"))volvio=true;
  /* «Versus» aquí repetiría el reparto que ya viene al continuar */
  else if(e.target.closest("#pz .vsb")){e.stopPropagation();document.querySelector("#pz .go:not(.vsb)").click()}
},true);
})();

/* v6.92: tarjeta de la actividad — fotos y nombres a la misma altura aunque un nombre ocupe dos líneas */
{const s=document.createElement("style");s.textContent=`
html body #rp .d{grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:start;column-gap:6px}
html body #rp .d>.p{align-self:start;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;min-width:0;padding:0}
html body #rp .d>.p b{max-width:100%;overflow-wrap:anywhere;line-height:1.15}
html body #rp .d>span{display:flex;align-items:center;height:calc(min(122px,25vw) + 12px)}
@media (max-width:600px){html body #rp .d>.p b{font-size:clamp(12px,4.6vw,26px)}html body #rp .d>span{font-size:32px}}`;document.head.appendChild(s)}

/* v6.92: el título de la actividad nunca queda bajo los botones de arriba */
{const s=document.createElement("style");s.textContent=`
html body header #ttl#ttl{position:static!important;flex:1 1 0;min-width:0;margin:0!important;padding:8px 0 0 96px;text-align:center;white-space:normal!important;overflow:visible!important;text-overflow:clip!important;line-height:1.1!important;font-size:clamp(20px,3.2vw,40px)}
html body header #ttl#ttl small{margin-top:3px!important}
html body header #ttl#ttl span{white-space:normal!important;overflow:visible!important;overflow-wrap:break-word;text-wrap:balance}
@media (max-width:700px){
html body header{flex-wrap:wrap;row-gap:0}
html body header #ttl#ttl{order:9;flex:0 0 100%;padding:4px 0 0;font-size:clamp(17px,6vw,26px)}
html body header #ttl#ttl span{font-size:inherit!important}}`;document.head.appendChild(s)}

/* sesión D: cartas nuevas en cuartos y semifinal también cuando son la primera fase de la llave (salían las de la ronda anterior) */
new MutationObserver(ms=>{for(const x of ms)for(const d of x.addedNodes){
  if(d.id!=="rep"||!S||!S.br)continue;
  const t=d.querySelector("h2").textContent,k=t===rname(4)?"c4":t===rname(2)?"sf":"";
  if(!k||d.classList.contains(k))continue;
  d.className="mrc "+k;
  d.querySelectorAll(".marco").forEach(i=>i.src="cartas/"+k+"f.webp?v=701");
  d.querySelectorAll(".frente b").forEach(b=>{b.style.fontSize=b.style.overflowWrap="";
    let f=parseFloat(getComputedStyle(b).fontSize);const sobra=()=>b.scrollWidth>b.clientWidth||b.scrollHeight>f*2.3+5;
    while(sobra()&&f>6.5)b.style.fontSize=(f-=.5)+"px";if(sobra())b.style.overflowWrap="anywhere"});
}}).observe(document.body,{childList:true});

/* sesión D: teléfono, fase suiza R1 y R3 — cada mesa mide lo que ocupan sus nombres (no se enciman) y la lista se desliza */
{const s=document.createElement("style"),P="html body:is([data-t=t1],[data-t=t3]):not(.en-vs):not(.en-llave) #matches#matches";
s.textContent=`@media (max-width:700px){
${P}{align-content:flex-start;row-gap:6px}
${P}>.m{height:auto!important;max-height:none!important;min-height:0;margin-block:0!important;padding-inline:3px;box-sizing:border-box}
${P}>.m .duel{justify-content:center;column-gap:4px!important}
${P}>.m .s{flex:1 1 0;width:auto!important;min-width:0}
${P}>.m .s b{width:auto!important;min-width:0!important;max-width:100%!important;margin-inline:0!important;align-self:stretch;overflow:visible;text-wrap:balance}
${P}>.m .vs{flex:none}}`;
document.head.appendChild(s)}
/* …y antes de partir una palabra, la letra del nombre baja hasta que quepa */
{let t=0;const caber=()=>{t=0;const tel=matchMedia("(max-width:700px)").matches,on=tel&&/^t[13]$/.test(document.body.dataset.t)&&!document.body.matches(".en-vs,.en-llave");
  document.querySelectorAll("#matches .m .s b").forEach(b=>{b.style.removeProperty("font-size");b.style.removeProperty("overflow-wrap");b.style.removeProperty("word-break");
    if(!on||!b.clientWidth)return;
    b.style.setProperty("overflow-wrap","normal","important");b.style.setProperty("word-break","normal","important");
    let f=parseFloat(getComputedStyle(b).fontSize);while(b.scrollWidth>b.clientWidth&&f>7.5)b.style.setProperty("font-size",(f-=.5)+"px","important");
    if(b.scrollWidth>b.clientWidth)b.style.setProperty("overflow-wrap","anywhere","important")})};
const pedir=()=>{if(!t)t=setTimeout(caber,150)};
new MutationObserver(pedir).observe(document.getElementById("matches"),{childList:true,subtree:true});
new MutationObserver(pedir).observe(document.body,{attributes:true,attributeFilter:["data-t","class"]});
addEventListener("resize",pedir);document.fonts&&document.fonts.addEventListener("loadingdone",pedir);pedir()}

/* v7.06: el título queda centrado en la pantalla aunque haya distinto número de botones a cada lado */
;{const c=()=>{const t=document.getElementById("ttl");if(!t)return;
  if(innerWidth<=700){t.style.removeProperty("padding-left");t.style.removeProperty("padding-right");return}
  const r=t.getBoundingClientRect(),d=(document.documentElement.clientWidth-r.right)-r.left;
  t.style.setProperty("padding-left",Math.max(0,d)+"px","important");t.style.setProperty("padding-right",Math.max(0,-d)+"px","important")};
const t=document.getElementById("ttl");if(t){new ResizeObserver(c).observe(t,{box:"border-box"});addEventListener("resize",c);c()}}
