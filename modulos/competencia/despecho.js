/* v6.68: Despecho con las piezas del diseño aprobado (marco, VS, botones, rosas y esquinas) */
(()=>{
const u=n=>`url(cartas/dp-${n}.webp)`,T="[data-t=t5]",B="html body[data-t=t5]";
const boton=`border-style:solid!important;border-width:20px 36px!important;border-image:${u("btn")} 26 44 26 44 stretch!important;border-radius:0!important;background:#2c0b14 padding-box!important;box-shadow:none!important;padding:0 6px!important;min-height:44px;color:#f3c4b8!important;clip-path:none!important`;
let css=`
${B} #esc>*{display:none!important}
${B} #esc::before{content:"";position:fixed;inset:6px;pointer-events:none;background:${u("esq1")} left top,${u("esq2")} right top,${u("esq3")} left bottom,${u("esq4")} right bottom;background-size:clamp(90px,17vw,240px) auto;background-repeat:no-repeat}
${B} :is(#bPart,#ejCro,#ejPr,#vsSig,#bStand),html #rv${T} #rvGo,html #pz${T} .go,html #wn${T} #wnGo,#rep.desp>button{${boton}}
/* marco de miembro */
${B} #matches .m .chip,html #wn${T} .wn-grid .wn-w .chip{position:relative;overflow:visible!important;background:none!important;border:0!important;box-shadow:none!important;padding:calc(var(--u,1px)*5)!important;border-radius:50%!important;clip-path:none!important}
${B} #matches .m .chip img,html #wn${T} .wn-grid .wn-w .chip img{border:0!important;border-radius:50%!important;clip-path:none!important}
${B} #matches .m .chip::after,html #wn${T} .wn-grid .wn-w .chip::after{content:""!important;display:block!important;position:absolute!important;inset:-13%!important;width:auto!important;height:auto!important;margin:0!important;border:0!important;border-radius:0!important;box-shadow:none!important;transform:none!important;animation:none!important;opacity:1!important;background:${u("aro")} center/contain no-repeat!important;pointer-events:none}
${B} #matches .m .win .chip{filter:drop-shadow(0 0 10px #ffd166)}
/* corazón con espinas como VS */
html body[data-t=t5],html #rv${T},html #pz${T}{--vs:${u("vs")}!important}
${B} #matches .m .vs{width:calc(var(--u)*52)!important;height:calc(var(--u)*52)!important;transform:none!important}
`;
/* v6.76: la línea de fases es la misma de la llave (sin rosas) */
css+=`
${B} #esc::before{--c:clamp(80px,14vw,200px);background-size:var(--c) auto!important;-webkit-mask:${["left top","right top","left bottom","right bottom"].map(p=>`radial-gradient(farthest-side at ${p},#000 70%,#0000 99%) ${p}/var(--c) var(--c) no-repeat`)};mask:${["left top","right top","left bottom","right bottom"].map(p=>`radial-gradient(farthest-side at ${p},#000 70%,#0000 99%) ${p}/var(--c) var(--c) no-repeat`)}}
${B} #matches .m .duel b{translate:0 9px;text-shadow:0 1px 3px #000,0 0 8px #000}`;
const s=document.createElement("style");s.textContent=css;document.head.appendChild(s);
})();
