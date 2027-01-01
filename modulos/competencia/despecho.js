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
/* v6.89: octavos — fotos redondas sin deformar, esquinas en presentación y ganadores, carta sin recuadro, sin 💔 */
const F=`${B} #matches .m .chip,html #wn${T} .wn-grid .wn-w .chip`,P=`html body #pz${T}`,pos=["left top","right top","left bottom","right bottom"],
  mk=pos.map(p=>`radial-gradient(farthest-side at ${p},#000 70%,#0000 99%) ${p}/var(--c) var(--c) no-repeat`);
css+=`
${F}{aspect-ratio:1!important;height:auto!important;box-sizing:border-box}
${B} #matches .m .chip img,html #wn${T} .wn-grid .wn-w .chip :is(img,.av){display:block;width:100%!important;height:100%!important;aspect-ratio:1;object-fit:cover}
${P}::after,html #wn${T}::after{content:""!important;display:block!important;position:fixed!important;inset:6px!important;z-index:3;width:auto!important;height:auto!important;--c:clamp(80px,13vw,190px);pointer-events:none;background:${pos.map((p,i)=>`${u("esq"+(i+1))} ${p}/var(--c) var(--c) no-repeat`)}!important;-webkit-mask:${mk};mask:${mk}}
${P} :is(.go,.vsb)::before{content:none!important}
${P} .cov,${P} .cov .art,${P}.on .cov.in .art{background:none!important;border:0!important;box-shadow:none!important}
${P} .cov .art svg{background:none!important;filter:drop-shadow(0 12px 18px #000a)}
html #wn${T} .wn-grid .wn-w b{white-space:normal!important;overflow:visible!important;text-overflow:clip!important;overflow-wrap:anywhere;line-height:1.15;max-width:100%;text-align:center}
@media (max-width:700px){${P}::after,html #wn${T}::after{--c:22vw}}`;
/* Octavos: marco completo (9 cortes, esquinas sin deformar) sobre degradado; en vertical solo las esquinas */
const fondo="radial-gradient(70% 62% at 50% 0%,#52112a 0%,#3d0b1e 35%,#24081200 100%),radial-gradient(140% 120% at 50% 40%,#2b0a14 0%,#1e060f 55%,#0e0408 100%)",
  capas=[`html body[data-t=t5] #esc::before`,`html body #pz${T}::after`,`html body #wn${T}::after`,`html body #rv${T}::after`,`html body #rep.desp::before`,`html body #cro${T}::before`].join(),
  k="min(100vw / 2688,100vh / 1512)";
css+=`
html body[data-t=t5],html body #pz${T},html body #wn${T},html body #rv${T},html body #rep.desp,html body #cro${T}{background:${fondo},#0e0408!important;background-attachment:fixed!important}
${capas}{content:""!important;display:block!important;position:fixed!important;inset:0!important;width:auto!important;height:auto!important;box-sizing:border-box!important;pointer-events:none!important;-webkit-mask:none!important;mask:none!important;background:none!important;
border-style:solid!important;border-color:transparent!important;border-width:calc(${k} * 500) calc(${k} * 960)!important;border-image:url(cartas/dp-marco2.webp) 500 960 stretch!important}
html body #pz${T}::after,html body #wn${T}::after,html body #rv${T}::after{z-index:3}
html body #rep.desp,html body #wn${T}{padding-top:calc(env(safe-area-inset-top,0px) + 52px)!important}
@media (max-aspect-ratio:1/1){
${capas}{border-width:calc(100vw * 425 / 1080) calc(100vw * 180 / 1080)!important;border-image:url(cartas/dp-marco-v.webp) 425 180 / 1 / 0 stretch round!important}
}`;
/* PC: el título baja para quedar por dentro de las líneas del marco */
css+=`
@media (min-width:701px) and (min-aspect-ratio:1/1){html body[data-t=t5] :has(>#ttl){margin-top:calc(${k} * 80)!important}}`;
const s=document.createElement("style");s.textContent=css;document.head.appendChild(s);
/* v6.89: en Octavos caen las rosas aprobadas en vez de 💔💧🥀 (o del confeti de la llave); la animación es la misma */
const llover=window.confetti;
window.confetti=window.rvConfetti=function(...a){
  const antes=new Set(document.body.children);llover.apply(this,a);
  if(!(document.body.dataset.t==="t5"||document.querySelector("#wn.on[data-t=t5],#rv.on[data-t=t5]")))return;
  [...document.body.children].filter(e=>!antes.has(e)).forEach((e,n)=>{e.innerHTML=`<img src="cartas/dp-r${n%4+1}.webp" alt="" style="display:block;width:1.3em;height:auto">`});
};
/* v7.18: motas y pétalos suaves del fondo, dibujados con código (solo mientras se ve Despecho) */
(()=>{
  if(matchMedia("(prefers-reduced-motion:reduce)").matches)return;
  const c=document.createElement("canvas");c.id="dpPol";c.setAttribute("aria-hidden","true");
  c.style.cssText="position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:2147483000;display:none";
  document.body.appendChild(c);
  const g=c.getContext("2d"),az=(a,b)=>a+Math.random()*(b-a);
  let w=0,h=0,id=0,antes=0;
  const motas=Array.from({length:46},()=>({x:Math.random(),y:Math.random(),r:az(.8,2.2),v:az(6,16),f:az(0,6.3),o:az(.25,.6)}));
  const petalos=Array.from({length:9},(_,i)=>({x:i%2?az(.02,.2):az(.8,.98),y:Math.random(),r:az(5,9),v:az(12,24),f:az(0,6.3),o:az(.3,.55),g:az(0,6.3)}));
  const medir=()=>{const d=Math.min(devicePixelRatio||1,2);w=innerWidth;h=innerHeight;c.width=w*d;c.height=h*d;g.setTransform(d,0,0,d,0,0)};
  function pintar(t){
    id=requestAnimationFrame(pintar);
    const dt=Math.min(.05,(t-antes)/1000||0);antes=t;g.clearRect(0,0,w,h);
    const s=t/1000;
    for(const p of motas){p.y+=p.v*dt/h;if(p.y>1.02){p.y=-.02;p.x=Math.random()}
      const x=p.x*w+Math.sin(s*.5+p.f)*10,y=p.y*h,o=p.o*(.65+.35*Math.sin(s*1.3+p.f));
      const gr=g.createRadialGradient(x,y,0,x,y,p.r*2.4);gr.addColorStop(0,`rgba(232,112,136,${o})`);gr.addColorStop(1,"rgba(232,112,136,0)");
      g.fillStyle=gr;g.beginPath();g.arc(x,y,p.r*2.4,0,6.3);g.fill()}
    for(const p of petalos){p.y+=p.v*dt/h;if(p.y>1.04){p.y=-.04}
      g.save();g.translate(p.x*w+Math.sin(s*.6+p.f)*18,p.y*h);g.rotate(p.g+s*.4+Math.sin(s+p.f)*.5);g.scale(1,.45+.35*Math.abs(Math.sin(s*.9+p.f)));
      g.fillStyle=`rgba(163,44,68,${p.o})`;g.beginPath();g.moveTo(0,-p.r);g.bezierCurveTo(p.r,-p.r,p.r*.9,p.r*.6,0,p.r);g.bezierCurveTo(-p.r*.9,p.r*.6,-p.r,-p.r,0,-p.r);g.fill();g.restore()}
  }
  const visible=()=>document.body.dataset.t==="t5"||!!document.querySelector("#pz.on[data-t=t5],#wn.on[data-t=t5],#rv.on[data-t=t5],#cro.on[data-t=t5],#rep.desp");
  const revisar=()=>{const v=visible()&&!document.hidden;
    if(v&&!id){c.style.display="";medir();antes=0;id=requestAnimationFrame(pintar)}
    else if(!v&&id){cancelAnimationFrame(id);id=0;c.style.display="none"}};
  addEventListener("resize",()=>{if(id)medir()});
  setInterval(revisar,300);revisar();
})();
})();
/* v7.19: en Octavos las fases bloqueadas se atenúan sin transparencia, para que la línea no atraviese los nodos */
(()=>{const s=document.createElement("style"),B="html body[data-t=t5] #fases#fases button:disabled";
s.textContent=`${B}{opacity:1!important;color:#8c6a70!important;-webkit-text-fill-color:#8c6a70!important}${B}::before{filter:brightness(.6) saturate(.6)}`;
document.head.appendChild(s)})();
