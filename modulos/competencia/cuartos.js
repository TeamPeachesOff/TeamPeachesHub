/* Cuartos de final: fondo, marco, VS, marco de avatar, línea de progreso y trofeo (solo en su versus) */
(()=>{
const I=n=>`url(cartas/cq-${n}.webp)`,V="?v=1";
const u=n=>I(n).replace(")",V+")");
const H="html[data-cua] body[data-t][data-t]",R=H+" #fases",B=`${H} :is(#bPart,#ejCro,#ejPr,#bNext,#vsSig,#bStand)`;
const F="'Cinzel',Georgia,serif",oro="#e8c88a";
const E="var(--cqe)",T=`calc(${E}*.1458)`;   /* lado de la esquina y grosor de los tramos */
const capas=[
 [u("tl"),"left top",`${E} ${E}`],[u("tr"),"right top",`${E} ${E}`],[u("bl"),"left bottom",`${E} ${E}`],[u("br"),"right bottom",`${E} ${E}`],
 [u("top"),"50% 0",`calc(${E}*1.167) calc(${E}*.292)`],[u("bot"),"50% 100%",`calc(${E}*1.167) calc(${E}*.292)`],
 [u("izq"),"0 50%",`calc(${E}*.271) calc(${E}*.567)`],[u("der"),"100% 50%",`calc(${E}*.271) calc(${E}*.567)`]];
/* tramos rectos: van de la esquina al adorno central sin pasar por debajo de ellos */
const h=(y,n)=>[0,1].map(l=>[u(n),`${l?"right "+`calc(${E} - 2px)`:"left "+`calc(${E} - 2px)`} ${y} 0`,`calc(50% - ${E}*1.575) ${T}`]);
const v=(x,n)=>[0,1].map(l=>[u(n),`${x} 0 ${l?"bottom":"top"} calc(${E} - 2px)`,`${T} calc(50% - ${E}*1.275)`]);
capas.push(...h("top","ht"),...h("bottom","hb"),...v("left","vl"),...v("right","vr"));
const c=document.createElement("style");c.textContent=`
${H}{--cqe:clamp(74px,11vw,178px);background:
 radial-gradient(ellipse 60% 55% at 100% 0,#b9781f8c,#b9781f26 55%,#0000 75%),
 radial-gradient(ellipse 55% 50% at 0 100%,#6e1530b3,#0000 72%),
 radial-gradient(ellipse 55% 50% at 100% 100%,#6e1530b3,#0000 72%),
 radial-gradient(ellipse at 50% 45%,#172f58,#0f1f40 55%,#0a1330) fixed #0a1330!important}
${H} #esc{display:block!important;opacity:1!important}
${H} #esc>*{display:none!important}
${H} #esc::before{content:""!important;position:fixed!important;inset:6px!important;width:auto!important;height:auto!important;aspect-ratio:auto!important;transform:none!important;animation:none;border:0!important;pointer-events:none;opacity:1!important;filter:none!important;-webkit-mask:none!important;mask:none!important;
 background-image:${capas.map(x=>x[0]).join()}!important;background-position:${capas.map(x=>x[1]).join()}!important;background-size:${capas.map(x=>x[2]).join()}!important;background-repeat:no-repeat!important}
${H} #esc::after{content:""!important;position:fixed!important;inset:0!important;width:auto!important;height:auto!important;aspect-ratio:auto!important;transform:none!important;pointer-events:none;opacity:1!important;background:${u("centro")} center 44%/max(100%,760px) auto no-repeat!important}
${H} #ttl span,${H} #ttl span *{font-family:${F}!important;font-weight:700!important;text-transform:uppercase;color:${oro}!important;-webkit-text-fill-color:${oro}!important;background:none!important;text-shadow:0 2px 6px #000a!important}
${H} #ttl span::before,${H} #ttl span::after{display:none!important}
${H} #ttl small{font-family:${F}!important;color:#f3b5a0!important;-webkit-text-fill-color:#f3b5a0!important}
${H} header{padding-top:calc(var(--cqe)*.2)}
/* botones sin caja: solo texto dorado con un filete */
${B}{border:0!important;border-image:none!important;background:linear-gradient(90deg,#0000,${oro},#0000) 50% 100%/100% 1px no-repeat!important;box-shadow:none!important;clip-path:none!important;filter:none!important;border-radius:0!important;padding:0 14px!important;min-height:40px;height:40px}
${B}::before,${B}::after{display:none!important}
${B},${B} *{font-family:${F}!important;font-weight:700!important;color:${oro}!important;-webkit-text-fill-color:${oro}!important;text-shadow:0 2px 4px #000c!important}
${H} :is(#bPart,#ejCro,#ejPr,#bNext,#vsSig,#bStand)[hidden]{display:none!important}
/* línea de progreso y trofeo */
${R}{--cqc:58px;padding:0 max(var(--cqc),calc(50% - 300px))!important}
${R}::before{content:""!important;left:calc(max(var(--cqc),50% - 300px) + (100% - 2 * max(var(--cqc),50% - 300px)) / 12)!important;right:calc(var(--cqc) * 0 + max(var(--cqc),50% - 300px) - 8px)!important;top:23px!important;height:7px!important;background:${u("lin")} repeat-x left center/auto 7px!important}
${R}::after{content:"";position:absolute;top:0;right:max(0px,calc(50% - 300px - var(--cqc)));width:var(--cqc);height:var(--cqc);background:${u("copa")} center/contain no-repeat}
html[data-cua] body[data-t] ${"#fases#fases"} button{font:700 clamp(9px,2.8vw,13px) ${F}!important;color:${oro}!important;-webkit-text-fill-color:${oro}!important;text-transform:uppercase;gap:0!important;justify-content:flex-start}
html[data-cua] body[data-t] #fases#fases button::before{content:""!important;display:block!important;width:24px!important;height:24px!important;margin:14px 0 8px!important;border:0!important;outline:0!important;border-radius:0!important;box-shadow:none!important;background:${u("nodo")} center/contain no-repeat!important;position:relative}
html[data-cua] body[data-t] #fases#fases button.on::before{width:40px!important;height:46px!important;margin:-8px 0 8px!important;background-image:${u("nota")}!important;filter:drop-shadow(0 0 8px #ffab3d)}
${R} button:disabled{opacity:1!important}
html[data-cua] body[data-t] #fases#fases button:disabled::before{filter:brightness(.6) saturate(.6)}
html[data-cua] body[data-t] #fases#fases button:disabled{color:#8f8570!important;-webkit-text-fill-color:#8f8570!important}
/* mesas */
${H} #matches .tag{font-family:${F}!important;color:${oro}!important;margin-bottom:22px}
${H} #matches .tag svg{fill:#f0907c!important}
${H} #matches :is(.duel,.vs)::before,${H} #matches :is(.duel,.vs)::after{display:none!important}
${H} #matches .duel{background:none!important;box-shadow:none!important;border:0!important;gap:clamp(14px,2vw,34px)}
${H} #matches .s .chip{position:relative;overflow:visible!important;border:0!important;outline:0!important;padding:0!important;box-shadow:none!important;clip-path:none!important;background:#111a26!important;border-radius:50%!important;width:clamp(68px,min(7.2vw,11.6vh),116px)!important;height:clamp(68px,min(7.2vw,11.6vh),116px)!important}
${H} #matches .s .chip img{width:100%!important;height:100%!important;object-fit:cover;border:0!important;border-radius:50%!important;clip-path:none!important}
${H} #matches .s .chip::after{content:""!important;display:block!important;position:absolute!important;inset:-27%!important;width:auto!important;height:auto!important;border:0!important;box-shadow:none!important;border-radius:0!important;background:${u("aro")} center/contain no-repeat!important;pointer-events:none}
${H} #matches .s.win .chip{filter:drop-shadow(0 0 14px #ffb03d)!important}
${H} #matches .s b{font-family:${F}!important;color:#f6e7c8!important;-webkit-text-fill-color:#f6e7c8!important;margin-top:clamp(18px,min(1.8vw,2.8vh),28px)!important;text-shadow:0 2px 5px #000!important}
${H} #matches .vs{display:block!important;flex:none;width:clamp(72px,min(8vw,12.8vh),128px)!important;height:clamp(75px,min(8.3vw,13.3vh),133px)!important;margin-top:0!important;background:${u("vs")} center/contain no-repeat!important;border:0!important;border-radius:0!important;box-shadow:none!important;font-size:0!important;text-shadow:none!important}
@media (min-width:701px){${H} #bStand{margin-bottom:calc(var(--cqe)*.22)!important}}
@media (max-width:700px){
${H} :is(#ttl){padding-inline:8px}
${R}{--cqc:40px}
${R}{padding:0 var(--cqc) 0 4px!important}
${R}::before{left:calc(4px + (100% - 4px - var(--cqc)) / 12)!important;right:calc(var(--cqc) - 8px)!important}
${R}::after{right:0;top:6px}
html[data-cua] body[data-t] #fases#fases button{font-size:9px!important;letter-spacing:0!important;margin:0!important}
${B}{font-size:11px!important;padding:0 8px!important}
${H} #matches .s .chip{width:70px!important;height:70px!important}
${H} #matches .vs{width:76px!important;height:79px!important}
${H} #matches .s b{font-size:12px!important;margin-top:11px!important}
${H} #bStand{margin-bottom:22px!important}
${H} #matches .m{margin-bottom:14px}}`;
document.head.appendChild(c);
let antes=false;
const marcar=()=>{let on=false;
  try{on=!!(S&&!creating&&S.br&&S.phase==="br"&&vsRonda!==null&&vsRonda===S.br.rounds.length-3)}catch(e){}
  document.documentElement.toggleAttribute("data-cua",on);
  if(on!==antes){antes=on;requestAnimationFrame(fitAll)}};
const base=render;render=function(){base();marcar()};
const rf=refresh;refresh=function(){rf.apply(this,arguments);marcar()};
if(S)render();
})();
/* v7.02 (E): en PC, cuatro mesas en fila no caben con estos marcos (se montaban y se salían): van 2 + 2 */
{const c=document.createElement("style"),M="html[data-cua] body[data-t] #matches#matches#matches#matches";c.textContent=`@media (min-width:701px){
${M}{display:flex!important;flex-wrap:wrap!important;justify-content:center!important;align-content:safe center!important;row-gap:clamp(4px,1.5vh,30px)!important;overflow-y:auto!important}
${M} .m{flex:0 0 44%!important;width:44%!important;max-width:none!important;margin:0!important;height:auto!important;min-height:0!important;aspect-ratio:auto!important}
${M} .s .chip{width:clamp(48px,min(5.5vw,8.5vh),104px)!important;height:clamp(48px,min(5.5vw,8.5vh),104px)!important}
${M} .vs{width:clamp(52px,min(6vw,9vh),112px)!important;height:clamp(54px,min(6.2vw,9.4vh),117px)!important}
${M} .tag{margin-bottom:clamp(8px,1.8vh,20px)!important}
${M} .s b{margin-top:clamp(12px,1.8vh,24px)!important}}`;document.head.appendChild(c)}
