/* semifinales: marco, VS, avatares, placas y línea de progreso con las imágenes de cartas/semi-*.webp */
(()=>{
const I=n=>`url("cartas/semi-${n}.webp")`;
const H="html[data-semi] body[data-t]",R=H+" #fases",BT=":is(#bPart,#ejCro,#ejPr,#bNext,#vsSig,#bStand)",B=`${H} ${BT}`,serif="'Cinzel',Georgia,serif";
/* marco: las 4 esquinas conservan su proporción (--k = px por píxel del arte); solo se estiran los rieles rectos */
const k=n=>`calc(${n} * var(--k))`;
const marco=[
  `${I("e1")} left top/${k(760)} auto`,`${I("e2")} right top/${k(760)} auto`,
  `${I("e3")} left bottom/${k(420)} auto`,`${I("e4")} right bottom/${k(420)} auto`,
  `${I("r1")} 50% top/calc(100% - ${k(1200)}) ${k(80)}`,`${I("r2")} 50% bottom/calc(100% - ${k(800)}) ${k(80)}`,
  `${I("r3")} left 50%/${k(56)} calc(100% - ${k(780)})`,`${I("r4")} right 50%/${k(56)} calc(100% - ${k(780)})`
].map(x=>x+" no-repeat").join(",");
/* fondo sobre color: tres haces de luz y telón oscuro */
const haz=(a,x,y,ab,o)=>`conic-gradient(from ${a}deg at ${x} ${y},#0000,rgba(196,158,98,${o}) ${ab/2}deg,#0000 ${ab}deg,#0000)`;
const fondo=[
  "linear-gradient(#0000 30%,rgba(38,8,18,.75) 62%,#1d0711 100%)",
  haz(128,"9%","4%",32,.3),haz(200,"91%","4%",32,.3),haz(160,"50%","-12%",40,.2),haz(172,"50%","-12%",16,.12),
  "radial-gradient(ellipse at 50% 68%,#3b0c17,#230810 55%,#12040a)"
].join(",");
const c=document.createElement("style");c.textContent=`
${H} ${BT}[hidden]{display:none!important}
${H}{background:${fondo}!important}
${H} #esc::before{content:""!important;position:fixed!important;inset:0!important;--k:min(.0372vw,.0661vh);background:${marco}!important;border:0!important;box-shadow:none!important;opacity:1!important;pointer-events:none}
${H} #ttl span,${H} #ttl span *{font-family:${serif}!important;font-weight:700!important;text-transform:uppercase!important;color:#e0bc7e!important;-webkit-text-fill-color:#e0bc7e!important}
${H} #ttl span::before,${H} #ttl span::after{display:none!important}
${H} #ttl small{display:flex;justify-content:center;align-items:center;gap:10px;color:#c29a62!important;-webkit-text-fill-color:#c29a62!important;font-family:${serif}!important}
${H} #ttl small::before,${H} #ttl small::after{content:"";width:90px;height:2px;background:linear-gradient(90deg,#0000,#c29a62)}
${H} #ttl small::after{transform:scaleX(-1)}
${B}{border-style:solid!important;border-color:transparent!important;border-width:0 42px!important;border-image:${I("placa")} 0 93 fill/0 42px stretch!important;height:46px;min-height:46px;padding:0 2px!important;background:none!important;display:inline-flex!important;align-items:center;justify-content:center;gap:8px;white-space:nowrap;border-radius:0!important;filter:none!important;box-shadow:none!important;outline-offset:2px}
${B},${B} *{font-family:${serif}!important;font-weight:700!important;color:#efd29a!important;-webkit-text-fill-color:#efd29a!important}
${H} #bPart>svg{display:none!important}
${H} #bPart#bPart::before{content:""!important;display:block!important;flex:none;width:24px;height:18px;background:${I("ico")} center/contain no-repeat}
/* línea de progreso */
${R}::before{top:13px!important;height:14px!important;background:${I("via")} repeat-x left center/auto 100%!important}
${R} button{position:relative;isolation:isolate;color:#e0bc7e!important;font-family:${serif}!important;text-shadow:0 1px 3px #000}
${R} button:not(.fin)::before{content:""!important;display:block!important;position:relative;z-index:1;width:40px!important;height:40px!important;margin:0!important;border:0!important;outline:0!important;border-radius:0!important;box-shadow:none!important;background:${I("nodo")} center/contain no-repeat!important}
${R} button:has(~button.on)::after{content:"";position:absolute;z-index:-1;top:13px;left:50%;width:calc(100% + 8px);height:14px;background:${I("via2")} repeat-x left center/auto 100%}
${R} button.on:not(.fin)::before{background-image:${I("fuego")}!important;transform:scale(1.5) translateY(-4px)}
${R} button:last-child:not(.on)::before{background-image:${I("copa")}!important;transform:scale(1.55) translateY(-5px)}
${R} button:last-child:disabled{opacity:1!important}
${H} #matches .tag{color:#e0bc7e!important;font-family:${serif}!important;margin-bottom:22px}
${H} #matches .tag svg{fill:#a9293a!important}
${H} #matches .duel::before,${H} #matches .duel::after,${H} #matches .vs::before,${H} #matches .vs::after{display:none!important}
${H} #matches .s .chip{position:relative;overflow:visible!important;border:0!important;outline:0!important;box-shadow:none!important;background:#2a0a10!important}
${H} #matches .s .chip img{border-radius:50%;width:100%;height:100%;object-fit:cover}
${H} #matches .s .chip::after{content:""!important;display:block!important;position:absolute!important;inset:-23%!important;width:auto!important;height:auto!important;border:0!important;box-shadow:none!important;border-radius:0!important;background:${I("aro")} center/contain no-repeat!important;pointer-events:none}
${H} #matches .s b{font-family:${serif}!important;color:#f0ddb8!important;-webkit-text-fill-color:#f0ddb8;margin-top:18px}
${H} #matches .vs{display:block!important;flex:none;width:clamp(80px,11vw,176px)!important;height:clamp(68px,9.3vw,149px)!important;background:${I("vs")} center/contain no-repeat!important;border:0!important;box-shadow:none!important;font-size:0!important;color:transparent!important;-webkit-text-fill-color:transparent;text-shadow:none!important}
@media (min-width:900px){html[data-semi] body.en-vs .hb{translate:-176px 8px}}
@media (max-width:700px){
${H} #esc::before{--k:.04vw}
${B}{border-width:0 28px!important;border-image-width:0 28px!important;height:32px;min-height:32px;font-size:11px!important;gap:5px}
${H} #bPart#bPart::before{width:18px;height:14px}
${R} button:not(.fin)::before{width:30px!important;height:30px!important}
${R}::before{top:9px!important;height:12px!important}
${R} button:has(~button.on)::after{top:9px;height:12px}
${H} #ttl small::before,${H} #ttl small::after{width:30px}
html[data-semi] body[data-t].en-vs #matches#matches#matches#matches .m .vs{width:66px!important;height:56px!important}
${H} #bStand{margin-bottom:18px!important;max-width:calc(100vw - 56px)}}`;
document.head.appendChild(c);
const base=render;render=function(){base();
  document.documentElement.toggleAttribute("data-semi",!!(S&&!creating&&S.br&&S.phase==="br"&&vsRonda!==null&&vsRonda===S.br.rounds.length-2))};
if(S)render();
})();
