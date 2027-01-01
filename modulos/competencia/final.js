/* Gran final (primera actividad): marco, fondo, avatar, VS, placas, línea de progreso, trofeo y cartas.
   La otra actividad de la final conserva su diseño. */
(()=>{
const u=n=>`url(cartas/gf-${n}.webp?v=2)`;
const H="html[data-gf] body[data-t][data-t]",R=H+" #fases#fases",ids="#bPart,#ejCro,#ejPr,#bNext,#vsSig,#bStand";
const B=`${H} :is(${ids})`,F="'Cinzel',Georgia,serif",crema="#ffdfa6",coral="#ff9d86",M=`${H} #matches#matches#matches#matches#matches`;
const c=document.createElement("style");c.textContent=`
${H}{background:radial-gradient(ellipse 75% 80% at 50% 50%,#1c2154,#151a3c 48%,#0a0d1f) fixed #0a0d1f!important}
${H} #esc{display:block!important;opacity:1!important}
${H} #esc>*{display:none!important}
/* marco en nueve partes: las esquinas guardan su proporción y solo se estiran los rieles rectos */
${H} #esc::before{content:""!important;position:fixed!important;inset:6px!important;width:auto!important;height:auto!important;aspect-ratio:auto!important;transform:none!important;pointer-events:none;box-sizing:border-box;
 --gk:clamp(.34px,min(.0744vw,.1323vh),1.5px);background:none!important;-webkit-mask:none!important;mask:none!important;opacity:1!important;filter:none!important;box-shadow:none!important;
 border-style:solid!important;border-color:transparent!important;border-width:calc(var(--gk)*245) calc(var(--gk)*250)!important;border-image:${u("marco")} 245 250 stretch!important}
${H} #esc::after{display:none!important}
${H} #ttl span,${H} #ttl span *{font-family:${F}!important;font-weight:700!important;text-transform:uppercase!important;color:${crema}!important;-webkit-text-fill-color:${crema}!important;background:none!important;text-shadow:0 0 14px #ff7a6a66,0 2px 4px #000!important}
${H} #ttl span::before,${H} #ttl span::after{display:none!important}
${H} #ttl small{font-family:${F}!important;color:${coral}!important;-webkit-text-fill-color:${coral}!important}
/* placas sin icono, texto centrado */
${B}{border-style:solid!important;border-color:transparent!important;border-width:0 46px!important;border-image:${u("placa")} 0 61 fill/0 46px stretch!important;background:none!important;box-shadow:none!important;border-radius:0!important;clip-path:none!important;outline-offset:2px;filter:none!important;height:40px!important;min-height:40px;padding:0 4px!important;display:inline-flex!important;align-items:center;justify-content:center;gap:0!important;white-space:nowrap;text-transform:uppercase}
${B},${B} *{font-family:system-ui,sans-serif!important;font-weight:800!important;color:#1b1f48!important;-webkit-text-fill-color:#1b1f48!important;text-shadow:none!important;text-align:center}
${H} :is(${ids})>svg{display:none!important}
${H} #bPart#bPart::before,${H} #ejCro#ejCro::before,${H} #ejPr#ejPr::before,${H} #bNext#bNext::before,${H} #vsSig#vsSig::before,${H} #bStand#bStand::before,${B}::after{content:none!important;display:none!important}
${H} :is(${ids})[hidden]{display:none!important}
/* línea de progreso: nodos unidos por ondas; la final es el trofeo */
${R}{gap:0!important;flex-wrap:nowrap!important;padding:0 max(6px,calc(50% - 360px))!important;align-items:flex-start}
${R}::before,${R}::after{display:none!important}
${R} button{position:relative;isolation:isolate;flex:1 1 0;min-width:0;display:flex!important;flex-direction:column;align-items:center;justify-content:flex-start;gap:0!important;margin:0!important;padding:0!important;border:0!important;background:none!important;box-shadow:none!important;opacity:1!important;font:700 13px ${F}!important;text-transform:uppercase;color:#c9c3e6!important;-webkit-text-fill-color:#c9c3e6!important;text-shadow:0 1px 3px #000!important}
${R} button::before{content:""!important;display:block!important;flex:none;width:24px!important;height:24px!important;margin:14px 0!important;border:0!important;outline:0!important;border-radius:0!important;box-shadow:none!important;transform:none!important;background:${u("n1")} center/contain no-repeat!important}
${R} button:nth-child(even)::before{background-image:${u("n2")}!important}
${R} button:not(:last-child)::after{content:""!important;display:block!important;position:absolute;z-index:-1;left:calc(50% + 11px);right:auto;top:8px;width:calc(100% - 22px);height:36px;border:0;background:${u("s1")} center/100% 100% no-repeat}
${R} button:nth-child(even):not(:last-child)::after{background-image:${u("s2")}}
${R} button:nth-last-child(2)::after{background-image:${u("s3")};width:calc(100% - 38px)}
${R} button:last-child::before{width:50px!important;height:52px!important;margin:0!important;background-image:${u("copa")}!important}
${R} button.on{color:${crema}!important;-webkit-text-fill-color:${crema}!important}
${R} button.on::before{filter:drop-shadow(0 0 8px #ffb45c) drop-shadow(0 0 3px #fff6)}
/* duelo */
${M}{--gc:clamp(58px,min(11vw,22vh - 30px),176px);--gv:calc(var(--gc)*1.05)}
${M} .m .tag{font-family:${F}!important;color:${crema}!important;margin-bottom:calc(var(--gc)*.44)!important}
${M} .m .tag svg{fill:${coral}!important}
${M} .m .duel{gap:calc(var(--gc)*.3)!important;background:none!important;box-shadow:none!important;border:0!important}
${M} .m .duel::before,${M} .m .duel::after,${M} .m .vs::before,${M} .m .vs::after{display:none!important}
${M} .m .s .chip{position:relative;overflow:visible!important;border:0!important;outline:0!important;padding:0!important;box-shadow:none!important;background:#141838!important;border-radius:50%!important;width:var(--gc)!important;height:var(--gc)!important}
${M} .m .s .chip img{width:100%!important;height:100%!important;object-fit:cover;border:0!important;border-radius:50%!important}
${M} .m .s .chip::after{content:""!important;display:block!important;position:absolute!important;inset:-45%!important;width:auto!important;height:auto!important;border:0!important;box-shadow:none!important;border-radius:0!important;background:${u("aro")} center/contain no-repeat!important;pointer-events:none}
${M} .m .s.win .chip{filter:drop-shadow(0 0 16px #ffb45c)!important}
${M} .m .s b{position:relative;z-index:1;font-family:${F}!important;color:#fff0d4!important;-webkit-text-fill-color:#fff0d4!important;margin:calc(var(--gc)*.32 + 6px) 0 0!important;text-shadow:0 2px 5px #000!important}
${M} .m .vs{display:block!important;flex:none;width:var(--gv)!important;height:calc(var(--gv)*.775)!important;margin:0!important;background:${u("vs")} center/contain no-repeat!important;border:0!important;border-radius:0!important;box-shadow:none!important;font-size:0!important;color:transparent!important;-webkit-text-fill-color:transparent!important;text-shadow:none!important}
@media (max-width:700px){
${B}{border-width:0 24px!important;border-image-width:0 24px!important;height:32px!important;min-height:32px;font-size:10.5px!important}
${R}{padding:0 4px!important}
${R} button{flex:1 1 0!important;margin:0!important}
${R} button{font-size:8.5px!important;letter-spacing:0!important}
${R} button::before{width:18px!important;height:18px!important;margin:11px 0!important}
${R} button:not(:last-child)::after{left:calc(50% + 8px);width:calc(100% - 16px);top:7px;height:26px}
${R} button:nth-last-child(2)::after{width:calc(100% - 26px)}
${R} button:last-child::before{width:38px!important;height:40px!important;margin:0!important}
${M}{--gc:clamp(54px,min(19.5vw,13vh),96px);--gv:calc(var(--gc)*.9)}
${M} .m .s b{font-size:12px!important;width:auto!important;max-width:calc(var(--gc)*1.25)!important;min-width:0!important;margin-inline:auto!important;align-self:center!important;line-height:1.2!important;white-space:normal!important;overflow-wrap:anywhere}
${H} #bStand{margin:0 auto 20px!important;width:calc(100% - 56px)!important}}
@media (min-width:701px){${H} #bStand{margin-bottom:calc(var(--gk,8px) + 14px)!important}}
/* cartas del reparto y del reproductor */
html[data-gf] body #rp#rp .m{--bg:#141838!important;--c:${coral}!important;--t:${crema}!important}
html body #rep#rep.gf{background:radial-gradient(ellipse at 50% 45%,#232a63,#0a0d1f 75%)!important}
html body #rep#rep.gf::before,html body #rep#rep.gf::after{display:none!important}
html body #rep#rep.gf .mesas{flex-wrap:nowrap;width:100%}
html body #rep#rep.gf h2{color:${crema}}
html body #rep#rep.gf :is(.dorso,.mazo){background:${u("a")} center/100% 100% no-repeat}
html body #rep#rep.gf .c{border-color:transparent;width:clamp(118px,min(30vw,34vh),260px);aspect-ratio:360/490}
html body #rep#rep.gf section>div{display:flex;justify-content:center;gap:clamp(14px,4vw,56px)}
html body #rep#rep.gf h3{color:${coral};font-size:15px}
html body #rep#rep.gf>button{flex:none;border-style:solid!important;border-color:transparent!important;border-width:0 46px!important;border-image:${u("placa")} 0 61 fill/0 46px stretch!important;background:none!important;box-shadow:none!important;border-radius:0!important;height:44px;min-height:44px;padding:0 4px!important;color:#1a1c3f!important;-webkit-text-fill-color:#1a1c3f!important;text-shadow:none!important;font:700 15px ${F}!important}
html body #rep#rep.gf .frente{border:0;background:#141838}
html body #rep#rep.gf .frente::after{content:"";position:absolute;inset:0;pointer-events:none;background:${u("f")} center/100% 100% no-repeat}
html body #rep#rep.gf .frente b{font-size:clamp(10px,2.2vh,17px)}
html body #rep#rep.gf .frente :is(img,.av):not(.marco){position:absolute;left:13%;top:7%;width:74%;height:81%;inset:7% 13% auto;border-radius:4px;object-fit:cover}
html body #rep#rep.gf .frente b{left:15%;right:15%;bottom:17%;z-index:2}`;
document.head.appendChild(c);

const esGF=()=>{try{return !!(S&&!creating&&S.br&&S.phase==="br")&&actFinal()==="g1"}catch(e){return false}};
let antes=false;
const marcar=()=>{let on=false;
  try{on=esGF()&&vsRonda!==null&&vsRonda===S.br.rounds.length-1&&claveVs()==="g1"}catch(e){}
  document.documentElement.toggleAttribute("data-gf",on);
  if(on!==antes){antes=on;requestAnimationFrame(fitAll)}};
const base=render;render=function(){base();marcar()};
const rf=refresh;refresh=function(){rf.apply(this,arguments);marcar()};

/* cartas: se visten al aparecer el reparto de la final o el reproductor de su versus */
const nombres=d=>d.querySelectorAll(".frente b").forEach(b=>{b.style.fontSize=b.style.overflowWrap="";
  let t=parseFloat(getComputedStyle(b).fontSize);const sobra=()=>b.scrollWidth>b.clientWidth||b.scrollHeight>t*2.3+5;
  while(sobra()&&t>6.5)b.style.fontSize=(t-=.5)+"px";if(sobra())b.style.overflowWrap="anywhere"});
new MutationObserver(ms=>ms.forEach(m=>m.addedNodes.forEach(d=>{
  if(d.id==="rep"&&esGF()&&brCerradas()===S.br.rounds.length-1){d.className="gf";nombres(d);document.fonts&&document.fonts.ready.then(()=>nombres(d))}
  if(d.id==="rp"&&document.documentElement.hasAttribute("data-gf"))d.querySelectorAll("img.k").forEach(i=>i.src="cartas/gf-a.webp?v=2");
}))).observe(document.body,{childList:true});
if(S)render();
})();
