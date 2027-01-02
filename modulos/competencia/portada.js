/* v6.69: al terminar la ronda 5 se pasa directo a la portada del torneo final */
(()=>{
const go=$("wnGo"),antes=go.onclick;
go.onclick=function(e){
  const directo=!!(S&&S.br&&S.phase==="swiss"&&isClosed(S.rounds.length-1));
  if(directo)try{const K="tph_comp_llave_vista",v=JSON.parse(localStorage.getItem(K))||[];localStorage.setItem(K,JSON.stringify(v.concat(S.id+"|sorteo").slice(-60)))}catch(x){}
  antes.call(this,e);
  if(directo)presentar("llave");
};
const m=mostrar;mostrar=function(k){const p=m(k);if(k==="llave"){const h=document.querySelector("#llave h1");if(h)h.textContent="Torneo final"}return p};
})();

/* v6.75: «Cerrar ronda» usa el mismo diseño que «Cronograma» en cada ronda */
(()=>{
const hechas=new WeakSet,fuera=["order","margin","margin-left","margin-right","margin-top","margin-bottom","grid-area","grid-column","grid-row","flex","width","min-width","max-width","left","right","top","bottom","justify-self","align-self"];
const copiar=g=>{for(let i=g.cssRules.length-1;i>=0;i--){const r=g.cssRules[i];
  if(r.cssRules&&!r.selectorText){copiar(r);continue}
  if(hechas.has(r)||!r.selectorText||!r.selectorText.includes("#ejCro"))continue;hechas.add(r);
  try{const n=g.cssRules[g.insertRule(r.cssText.replace(r.selectorText,r.selectorText.replace(/#ejCro/g,"#bNext")),i+1)];
    if(!/::(before|after)/.test(n.selectorText))fuera.forEach(p=>n.style.removeProperty(p))}catch(e){}}};
const todas=()=>[...document.styleSheets].forEach(h=>{try{copiar(h)}catch(e){}});
todas();addEventListener("load",todas);new MutationObserver(todas).observe(document.head,{childList:true});
const s=document.createElement("style");s.textContent="html body button#bNext#bNext.wait{display:none!important}";document.head.appendChild(s);
})();

/* v6.77: cronograma con el diseño actual de cada ronda (carta, colores y letra) */
(()=>{
const T=[["t1","#3d0a12","#d9a94f","#ffe7bd"],["t2","#1f4330","#d4a63c","#f6efd0"],["t3","#fff6ea","#c9943a","#6b4636"],["t4","#2a0712","#c59a52","#f3d9a4"],["tr","#fdeceb","#d98a96","#7a2f40"]];
const s=document.createElement("style");s.textContent=T.map(([t,bg,bd,c],i)=>{const L=`html body #cro ol>li[data-t=${t}]`,f=i===2?"TCinzel,Georgia,serif":`TPR${i+1},serif`;
  return `${L}{background:${bg}!important;border:2px solid ${bd}!important;border-radius:14px!important;box-shadow:none!important;outline:0!important;color:${c}!important}
${L}::before,${L}::after{display:none!important}
${L} :is(h3,p,.fch,.ins){color:${c}!important;-webkit-text-fill-color:${c}}
${L} h3{font-family:${f}!important}
${L} .art{background:none!important;box-shadow:none!important}
${L} .art img{width:100%;height:100%;object-fit:contain}`}).join("");document.head.appendChild(s);
const abre=$("ejCro").onclick;
$("ejCro").onclick=function(){
  abre.apply(this,arguments);
  T.forEach(([t],i)=>{const li=document.querySelector(`#cro ol>li[data-t=${t}]`),art=li&&li.querySelector(".art");
    if(art&&!art.querySelector("img"))art.innerHTML=`<img src="cartas/r${i+1}a.webp?v=701" alt="">`});
  const cro=$("cro"),w=$("wn");
  /* v6.89: Despecho es el primer cruce de la llave; «Nuevo torneo» conserva su fondo de casino */
  const desp=!creating&&!!(S&&S.br&&S.phase==="br"&&(window.vsRonda===0||(window.vsRonda==null&&window.brCerradas&&brCerradas()===0)));
  if(desp)cro.dataset.t="t5";
  const actual=desp?"t5":cro.dataset.t==="casino"?"casino":document.body.dataset.t;
  for(const k of ["background-image","background-size","background-position","background-repeat","background-color"])cro.style.removeProperty(k);
  if(w&&actual&&actual!=="casino"){const antes=w.dataset.t;w.dataset.t=actual;const c=getComputedStyle(w);
    for(const k of ["background-image","background-size","background-position","background-repeat","background-color"])cro.style.setProperty(k,c.getPropertyValue(k),"important");
    if(antes)w.dataset.t=antes;else delete w.dataset.t}
  const volver=[...cro.querySelectorAll("button")].find(b=>/Volver/.test(b.textContent));
  if(volver)volver.removeAttribute("style");
  if(volver&&actual!=="casino"&&!desp){const c=getComputedStyle($("ejCro"));
    for(const k of ["background-image","background-color","border-image-source","border-image-slice","border-image-width","border-image-repeat","border-style","border-width","border-color","border-radius","color","-webkit-text-fill-color","font-family","font-style","box-shadow"])volver.style.setProperty(k,c.getPropertyValue(k),"important")}
};
})();

/* v6.78: repaso del recorrido */
(()=>{
const U=x=>`url("data:image/svg+xml,${encodeURIComponent(x)}")`,sv=(w,h,c)=>`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'>${c}</svg>`;
const placa=U(sv(200,44,"<path d='M16 4H184L190 15L198 22L190 29L184 40H16L10 29L2 22L10 15Z' fill='#4a0c22' stroke='#b89867' stroke-width='2'/><path d='M20 8H180L187 22L180 36H20L13 22Z' fill='none' stroke='#b8986788'/>"));
const palos=U(sv(96,96,"<g fill='#ff5c8a' opacity='.09' font-size='24' font-family='serif'><text x='10' y='30'>♠</text><text x='58' y='30'>♥</text><text x='10' y='78'>♦</text><text x='58' y='78'>♣</text></g>"));
const esq=t=>U(sv(150,150,`<g transform='${t}' fill='none' stroke='#b89867' stroke-width='2'><path d='M6 146V6H146M14 110V14H110'/><path d='M14 44c30 6 36-30 12-28s-6 26 14 14M44 14c6 30-30 36-28 12s26-6 14 14'/></g>`));
const fondo=`${esq("")} left 8px top 8px/clamp(70px,11vw,150px) no-repeat,${esq("matrix(-1 0 0 1 150 0)")} right 8px top 8px/clamp(70px,11vw,150px) no-repeat,${esq("matrix(1 0 0 -1 0 150)")} left 8px bottom 8px/clamp(70px,11vw,150px) no-repeat,${esq("rotate(180 75 75)")} right 8px bottom 8px/clamp(70px,11vw,150px) no-repeat,${palos},radial-gradient(ellipse at 50% 45%,#5a1030,#2c0717 55%,#14030a)`;
const boton=`background:none!important;border-style:solid!important;border-color:transparent!important;border-width:0 22px!important;border-image:${placa} 0 32 fill/0 22px stretch!important;border-radius:0!important;box-shadow:none!important;clip-path:none!important;outline:0!important;color:#d8cbb7!important;-webkit-text-fill-color:#d8cbb7;min-height:44px`;
const F=":is([data-t=llave],[data-t=final])",s=document.createElement("style");
s.textContent=`
html body${F} :is(#bPart,#ejCro,#ejPr,#bNext,#vsSig,#bStand),html #wn${F} #wnGo,html #rep:not(.desp)>button{${boton}}
html body${F} :is(#bPart,#ejCro,#ejPr,#bNext,#vsSig,#bStand)::before,html body${F} :is(#bPart,#ejCro,#ejPr,#bNext,#vsSig,#bStand)::after{display:none!important}
html #wn${F},html #rep:not(.desp){background:${fondo}!important}
html #rep:not(.desp) h2{color:#c6ad86}
/* sin cortinas: la ronda 4 entra con un fundido suave sobre su carta */
.tel.l{left:0!important;width:100%!important;transform:none!important;background:url(cartas/r4a.webp) center/auto min(56%,430px) no-repeat,radial-gradient(ellipse at 50% 45%,#4a0d22,#270712 55%,#130308)!important;animation:suave 1.9s ease both!important}
.tel.r{display:none!important}
@keyframes suave{0%{opacity:0}25%,70%{opacity:1}100%{opacity:0}}
/* el aviso de «Toca para comenzar» ya no pisa la esquina */
#rv .rv-hud .rv-info{position:fixed!important;left:50%!important;right:auto!important;top:auto!important;bottom:76px!important;translate:-50% 0;text-align:center;width:max-content;max-width:92vw}`;
document.head.appendChild(s);
/* sin imagen de actividad, la presentación usa la carta de la ronda */
const m=mostrar;mostrar=function(k){const p=m(k),n={t1:1,t2:2,t3:3,t4:4,tr:5}[(TEMAS[k]&&TEMAS[k].tema)||k],art=n&&document.querySelector("#pz .cov .art");
  if(art&&!art.querySelector("img"))art.innerHTML=`<img src="cartas/r${n}a.webp?v=701" alt="" style="width:100%;height:100%;object-fit:contain">`;return p};
})();

/* v6.79: VS sin línea y a la altura de las fotos; nombres y «Descansa» legibles */
(()=>{
const s=document.createElement("style");s.textContent=`
html body:is([data-t=t2],[data-t=t3],[data-t=t4],[data-t=tr]) #matches .m .duel::before,html body:is([data-t=t2],[data-t=t3],[data-t=t4],[data-t=tr]) #matches .m .duel::after{display:none!important}
html body #matches .m .s b{padding:0 3px;margin-top:3px;white-space:nowrap;text-shadow:none;letter-spacing:.01em}
html body #matches .m .s .tag{white-space:nowrap;justify-content:center}
@media (max-width:700px){
html body #matches{overflow-y:auto!important;padding-bottom:8px}
html body #matches .m .s b{font-size:10px!important;padding:0 1px;letter-spacing:0;white-space:normal!important;overflow-wrap:anywhere;line-height:1.15;max-width:calc(25vw - 6px)!important;width:max-content;min-width:100%;margin-inline:-8px;align-self:center;position:relative}}`;
document.head.appendChild(s);
let pend=0;
const centrar=()=>{pend=0;document.querySelectorAll("#matches .m .duel").forEach(d=>{const v=d.querySelector(".vs"),c=d.querySelector(".chip");if(!v||!c)return;
  v.style.translate="none";const a=c.getBoundingClientRect(),b=v.getBoundingClientRect();
  if(a.height)v.style.translate=`0 ${Math.round(a.top+a.height/2-b.top-b.height/2)}px`})};
const pedir=()=>{if(!pend)pend=setTimeout(centrar,120)};
new MutationObserver(pedir).observe($("matches"),{childList:true,subtree:true});addEventListener("resize",pedir);
/* las entradas animadas mueven las fotos: se repite al terminar */
$("matches").addEventListener("animationend",pedir);pedir();
})();
{const e=document.createElement("style");e.textContent=`@media (max-width:480px){
html body[data-t=llave] #ttl span::before,html body[data-t=llave] #ttl span::after{display:none!important}
html body[data-t=llave] #ttl,html body[data-t=llave] #ttl *{white-space:nowrap;text-overflow:clip!important;overflow:visible!important}
html body[data-t=llave] #ttl span{font-size:min(22px,6.4vw)!important}}
@media (max-width:360px){html body[data-t=llave] #ttl,html body[data-t=llave] #ttl *{letter-spacing:0!important}
html body[data-t=llave] #ttl~*,html body[data-t=llave] #ttl small{font-size:9px!important;letter-spacing:0!important}}`;document.head.appendChild(e)}

/* v6.89: botón «Cronograma» de «Nuevo torneo» y cronogramas de casino y Despecho, sin recuadros */
(()=>{
const N='html body:has(#vSetup:not([style*="none"]))',C="html body #cro[data-t=casino]",D="html body #cro[data-t=t5]",u=n=>`url(cartas/dp-${n}.webp)`;
const s=document.createElement("style");s.textContent=`
/* en su propia franja: sin los desplazamientos que dejaba la llave */
${N} #ejBar#ejBar{position:relative!important;top:0!important;margin:0!important;padding:8px 12px 12px!important;justify-content:center!important}
${N} #ejCro#ejCro{display:inline-flex;align-items:center;gap:10px;min-height:42px;margin:0!important;padding:0 22px!important;border:1px solid #e6c17a!important;border-radius:99px!important;clip-path:none!important;background:#2a0d16!important;color:#fbeaf2!important;-webkit-text-fill-color:#fbeaf2;box-shadow:0 0 0 3px #160509,0 0 0 4px #e6c17a80!important;font:700 15px PeachesSans,sans-serif!important;letter-spacing:.06em}
:is(${C},${D}) ol>li:not(.sep){background:none!important;border:0!important;border-bottom:1px solid #e6c17a45!important;border-radius:0!important;box-shadow:none!important;outline:0!important}
${C} .x{background:linear-gradient(90deg,#EF0870,#ff8fb1)!important;color:#fff!important;border:0!important;border-radius:99px!important;font-family:PeachesSans,sans-serif!important}
${D} .x{border-style:solid!important;border-width:20px 36px!important;border-image:${u("btn")} 26 44 26 44 stretch!important;border-radius:0!important;background:#2c0b14 padding-box!important;box-shadow:none!important;clip-path:none!important;padding:0 6px!important;min-height:44px;color:#f3c4b8!important}
${D}::before{content:""!important;display:block!important;position:fixed;inset:6px;pointer-events:none;background:${u("esq1")} left top,${u("esq2")} right top,${u("esq3")} left bottom,${u("esq4")} right bottom;background-size:clamp(70px,14vw,200px) auto;background-repeat:no-repeat}
${D} :is(h2,.sub),${D} ol>li[data-t] :is(h3,p,.fch,.ins),${D} ol>li:not([data-t]) :is(h3,p){color:#f3c4b8!important;-webkit-text-fill-color:#f3c4b8}`;
document.head.appendChild(s);
})();

/* v6.89: un nombre de torneo largo termina en «…» en el teléfono, no cortado */
{const e=document.createElement("style");e.textContent="@media (max-width:700px){html body #ttl#ttl small{display:block;box-sizing:border-box;width:100%;max-width:100%;margin-inline:auto;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important}}";document.head.appendChild(e)}

/* v6.90: Gran final */
(()=>{
const ultima=()=>S.br.rounds.length-1;
/* al entrar al versus de la final salen sus portadas (g1 y g2) si aún no se vieron */
const v=window.verVs;window.verVs=r=>{v(r);if(S&&S.br&&r===ultima())refresh()};
/* «Versus» en esas portadas abría los cuartos: ahora lleva a la final */
/* la gran final encadena g1 y g2: «Versus» en g1 va directo al versus, sin pasar por g2 */
let sinG2=false;
const m=mostrar;mostrar=function(k){if(sinG2&&k==="doblaje"){sinG2=false;return Promise.resolve()}return m(k)};
const pz=$("pz");
if(pz)new MutationObserver(()=>{
  const b=pz.querySelector(".vsb");
  if(!b||b.dataset.final||!S||!S.br||cruceVisto!=null||cruceActual()>=0||!["acapella","doblaje","final"].includes(pz.dataset.t))return;
  b.dataset.final=1;
  b.onclick=()=>{sinG2=pz.classList.contains("aca");const k=sinG2?"g1":pz.dataset.t==="final"?null:"g2";pz.querySelector(".go:not(.vsb)").click();setTimeout(()=>{$("cro").classList.remove("on");finalElegida=k;irFase(ultima())},0)};
}).observe(pz,{childList:true,subtree:true});
})();

/* v6.92: telón que se abre, «?» sobre el título, cronograma angosto y fuego de Fénix */
(()=>{
const s=document.createElement("style");s.textContent=`
#telon.abre{opacity:1!important}
#telon.abre i:first-child{transform:translateX(-100%)}
#telon.abre i:last-child{transform:translateX(100%)}
html body header button#bHelp#bHelp,html body header button#bAdmin#bAdmin{position:relative!important;z-index:5}
@media (max-width:360px){html body #cro#cro ol>li.now{grid-template-columns:110px minmax(0,1fr)}}`;
document.head.appendChild(s);
/* el fuego dibujado se cambia por la imagen plana, con el mismo recorrido y duración.
   En vertical se recorta por los lados; en horizontal se estira un poco para no cortar las puntas. */
const src="cartas/fenix-fuego.webp";new Image().src=src;
s.textContent+=`
#pz img.fuego{max-width:none;object-fit:cover;will-change:transform}
@media (orientation:landscape){#pz img.fuego{object-fit:fill}}`;
const fuegoVivo=()=>{const i=new Image();i.className="fuego";i.src=src;i.alt="";return i};
const m=mostrar;mostrar=function(k){const p=m(k),v=document.querySelector("#pz svg.fuego");
  if(v){const c=fuegoVivo();v.replaceWith(c);
    c.animate([{transform:"translateY(100%)"},{transform:"translateY(-22%)",offset:.45},{transform:"translateY(-135%)"}],{duration:2000,easing:"cubic-bezier(.4,.15,.6,.85)",fill:"both"}).onfinish=()=>c.remove()}
  return p};
})();

/* v7.29: portada de la fase. Sale cada vez que se entra al torneo y al tocar «Suiza» o «Llave». Va en silencio. */
(()=>{
const LL="tph_comp_llave_vista";
window.entradaHecha=false;   // hasta entonces no salen las portadas automáticas (actividad-fases, ajustes, competencia.html)
const enLlave=()=>!!(S.br&&isClosed(S.rounds.length-1));
function portadaLlave(){
  try{const v=JSON.parse(localStorage.getItem(LL))||[],k=S.id+"|sorteo";if(!v.includes(k))localStorage.setItem(LL,JSON.stringify(v.concat(k).slice(-60)))}catch(e){}
  return presentar("llave");
}
const seguir=()=>window.autoPortada?.();
/* Las portadas de fase salen en silencio, también la primera vez (ronda1.js mira esta marca) */
const muda=abre=>{window.portadaMuda=true;const p=abre();p.finally(()=>{window.portadaMuda=false});return p};
/* teléfono acostado: la portada suiza se compacta para que «Continuar» no quede cortado */
{const s=document.createElement("style");s.textContent=`@media (max-height:520px){html body .fs.fsz.fsz{gap:4px!important;padding-top:6px!important;padding-bottom:6px!important;justify-content:center!important}
html body .fs.fsz.fsz::before{width:64px!important;height:64px!important;min-height:0!important;margin:0!important;flex:none!important;background-size:contain!important}
html body .fs.fsz.fsz>h1{font-size:34px!important;margin:0!important}
html body .fs.fsz.fsz>small,html body .fs.fsz.fsz>p{margin:0!important}
html body .fs.fsz.fsz>p{font-size:12px!important;line-height:1.3!important;max-width:46ch!important}
html body .fs.fsz.fsz>button{margin:4px 0 0!important;flex:none}}`;document.head.appendChild(s)}
function entrar(){
  if(window.entradaHecha||!loaded)return;
  window.entradaHecha=true;
  if(!S||creating||!S.rounds.length)return;
  muda(enLlave()?portadaLlave:portadaSuiza).then(seguir);
}
const r0=refresh;refresh=function(){r0.apply(this,arguments);if(document.readyState!=="loading")entrar()};
addEventListener("DOMContentLoaded",entrar);

/* «Suiza», «Llave», «Final»: primero la portada; «Continuar» repite el toque y lleva a por donde va el torneo */
let pasa=false,abriendo=false;
addEventListener("click",e=>{
  const b=e.target.closest("#fases button,#bFinal");
  if(!b||pasa||b.disabled||!S||creating)return;
  const a=b.id==="bFinal"?"fin":b.dataset.a;
  const fase=a==="suiza"?"suiza":a==="llave"||a==="fin"&&S.phase!=="br"?"llave":null;
  if(!fase)return;
  e.stopImmediatePropagation();e.preventDefault();
  if(abriendo&&document.querySelector(".fsz,#llave,#pz.on"))return;
  abriendo=true;
  muda(fase==="suiza"?portadaSuiza:portadaLlave).then(()=>{
    abriendo=false;
    const otra=b.id==="bFinal"?$("bFinal"):document.querySelector(`#fases button[data-a="${a}"]`);
    if(otra){pasa=true;otra.click();pasa=false}
    seguir();
  });
},true);
})();
