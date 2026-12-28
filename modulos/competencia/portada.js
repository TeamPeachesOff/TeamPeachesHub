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
    if(art&&!art.querySelector("img"))art.innerHTML=`<img src="cartas/r${i+1}a.webp" alt="">`});
  const cro=$("cro"),w=$("wn"),actual=document.body.dataset.t;
  if(w&&actual){const antes=w.dataset.t;w.dataset.t=actual;const c=getComputedStyle(w);
    for(const k of ["background-image","background-size","background-position","background-repeat","background-color"])cro.style.setProperty(k,c.getPropertyValue(k),"important");
    if(antes)w.dataset.t=antes;else delete w.dataset.t}
  const volver=[...cro.querySelectorAll("button")].find(b=>/Volver/.test(b.textContent));
  if(volver){const c=getComputedStyle($("ejCro"));
    for(const k of ["background-image","background-color","border-image-source","border-image-slice","border-image-width","border-image-repeat","border-style","border-width","border-color","border-radius","color","-webkit-text-fill-color","font-family","font-style","box-shadow"])volver.style.setProperty(k,c.getPropertyValue(k),"important")}
};
})();

/* v6.77: el abrazo usa las piezas de la ronda 3: su carta y sus plumas la rodean */
(()=>{
const s=document.createElement("style");s.textContent=`
.abz.a3{overflow:hidden;background:radial-gradient(ellipse at 50% 40%,#fffef6,#fbe7dc 60%,#e8dceb)}
.a3 img{position:absolute;left:50%;top:50%;translate:-50% -50%}
.a3 .ca{height:min(52%,430px);filter:drop-shadow(0 12px 26px #b0605055);animation:a3c .9s .1s cubic-bezier(.2,.9,.3,1.2) both}
.a3 .al{width:min(64vmin,520px);animation:a3i 1.4s .35s cubic-bezier(.3,.8,.25,1) both}
.a3 .al.d{animation-name:a3d}
@keyframes a3c{from{opacity:0;scale:.6}}
@keyframes a3i{0%{opacity:0;transform:translateX(-80vw) rotate(-75deg)}70%{opacity:1;transform:translateX(-13vmin) rotate(-45deg) scale(1)}100%{transform:translateX(-10vmin) rotate(-40deg) scale(.96)}}
@keyframes a3d{0%{opacity:0;transform:translateX(80vw) rotate(75deg)}70%{opacity:1;transform:translateX(13vmin) rotate(45deg) scale(1)}100%{transform:translateX(10vmin) rotate(40deg) scale(.96)}}`;
document.head.appendChild(s);
const m=mostrar;mostrar=function(k){const p=m(k),v=document.querySelector("#pz svg.abz");
  if(v){const d=document.createElement("div");d.className="abz a3";d.innerHTML='<img class="ca" src="cartas/r3a.webp" alt=""><img class="al" src="cartas/e3a.webp" alt=""><img class="al d" src="cartas/e3b.webp" alt="">';v.replaceWith(d)}
  return p};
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
  if(art&&!art.querySelector("img"))art.innerHTML=`<img src="cartas/r${n}a.webp" alt="" style="width:100%;height:100%;object-fit:contain">`;return p};
})();

/* v6.79: VS sin línea y a la altura de las fotos; nombres y «Descansa» legibles */
(()=>{
const s=document.createElement("style");s.textContent=`
html body:is([data-t=t2],[data-t=t3],[data-t=t4],[data-t=tr]) #matches .m .duel::before,html body:is([data-t=t2],[data-t=t3],[data-t=t4],[data-t=tr]) #matches .m .duel::after{display:none!important}
html body #matches .m .s b{padding:0 3px;margin-top:3px;white-space:nowrap;text-shadow:none;letter-spacing:.01em}
html body #matches .m .s .tag{white-space:nowrap;justify-content:center}
@media (max-width:700px){
html body #matches{overflow-y:auto!important;padding-bottom:8px}
html body #matches .m .s b{font-size:10px!important;padding:0 1px;letter-spacing:0;max-width:none!important;width:max-content;min-width:100%;margin-inline:-8px;align-self:center;position:relative}}`;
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
