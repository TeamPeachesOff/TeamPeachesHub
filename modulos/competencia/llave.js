/* v6.66: barra de fases de la llave, versus con el diseño de la fase suiza y placas de cada columna */
(()=>{
window.vsRonda=null;window.vsPares=[];
/* la gran final tiene dos actividades: la elegida desde su portada o, si no, la segunda desde su fecha de inicio */
window.finalElegida=null;
window.actFinal=()=>{const a=temaDe("g1"),b=temaDe("g2");if(finalElegida&&temaDe(finalElegida))return finalElegida;
  const hoy=new Date().toLocaleDateString("en-CA",{timeZone:"America/Costa_Rica"}),ini=b&&String(b.fechaInicio||"").slice(0,10);
  return b&&(!a||ini&&ini<=hoy)?"g2":"g1"};
/* actividad del versus que se está viendo (no la de la fase en juego) */
window.claveVs=()=>S.phase==="br"&&vsRonda!==null?(vsRonda===S.br.rounds.length-1?actFinal():claveCruce(vsRonda)):faseActual();
let faseSel=null;   // fase elegida en la línea; null = la que se está jugando
let sonada=null;
let suiza=false,clave="";
const dots=$("dots"),rail=$("rail"),barra=document.createElement("div"),sig=document.createElement("button");
barra.id="fases";rail.insertBefore(barra,dots);
sig.id="vsSig";sig.type="button";sig.hidden=true;$("vSwiss").after(sig);
const corto=n=>n==1?"Final":n==2?"Semis":n==4?"Cuartos":n==8?"Octavos":"Ronda de "+n*2;
/* v6.71: cada fase de la llave se cierra, como en la fase suiza */
window.brCerradas=()=>{const b=S.br;if(b.closed==null){let i=0;while(i<b.rounds.length&&b.rounds[i].every(Boolean))i++;b.closed=i}return b.closed};
const turno=()=>brCerradas()<S.br.rounds.length?brCerradas():-1;
const COPA='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h10v2h4v2a4 4 0 0 1-4.3 4A5 5 0 0 1 13 14.900V18h3v3H8v-3h3v-3.100A5 5 0 0 1 7.300 11 4 4 0 0 1 3 7V5h4zM5 7a2 2 0 0 0 2 2V7zm12 0v2a2 2 0 0 0 2-2z"/></svg>';
const puede=()=>{const c=brCerradas();return isStaff()&&c<S.br.rounds.length&&S.br.rounds[c].every(Boolean)};
function cerrar(){if(!puede())return;const r=brCerradas();S.br.closed=r+1;vsRonda=null;faseSel=null;$("bracket")._br=null;markDirty();render();if(r<S.br.rounds.length-1)window.avanzar(r)}
function reabrir(){faseSel=null;const b=S.br;b.closed=brCerradas()-1;$("bracket")._br=null;markDirty();render()}
const suizaNext=window.onNext;window.onNext=()=>S&&S.br&&S.phase==="br"?cerrar():suizaNext();
function pintar(){
  const en=!!(S&&!creating&&S.br&&S.phase==="br");
  if(!en){vsRonda=null;suiza=false;faseSel=null}
  if(vsRonda!==null&&vsRonda!==sonada&&!AU.play("versus"))SFX.impact();
  sonada=vsRonda;
  document.body.classList.toggle("en-llave",en&&vsRonda===null);
  document.body.classList.toggle("en-vs",en&&vsRonda!==null);
  /* v6.95: la fase suiza, con la llave ya abierta, usa la misma línea dorada (cambian textos y orden) */
  const ls=!!(S&&!creating&&S.br&&isClosed(S.rounds.length-1)&&(S.phase==="swiss"||en&&suiza));
  document.body.classList.toggle("ln-suiza",ls&&!en);
  barra.hidden=!en&&!ls;dots.style.display=barra.hidden?"":"none";
  sig.hidden=true;
  const lineaSuiza=()=>setHTML(barra,S.rounds.map((x,i)=>`<button type="button" data-a="r${i}" class="${!en&&S.view===i?"on":""}">R${i+1}</button>`).join("")+`<button type="button" data-a="fin" class="${en?"on":""}">Final</button>`);
  if(!en){vsPares=[];if(ls)lineaSuiza();return}
  const R=S.br.rounds,sel=faseElegida();
  setHTML(barra,`<button type="button" data-a="suiza">Suiza</button><button type="button" data-a="llave">Llave</button>`+
    R.map((x,i)=>`<button type="button" data-a="${i}" class="${sel===i?"on":""}">${corto(x.length)}</button>`).join(""));
  if(ls)lineaSuiza();
  const cur=brCerradas();
  if(puede()&&(vsRonda===null||vsRonda===cur)){$("bNext").className="";setHTML($("bNext"),`${ico("check")}<span>Cerrar ronda</span>`)}
  const cs=$("bracket").children;[...cs].forEach((c,k)=>c.querySelector("h3")?.classList.toggle("act",Math.min(k,cs.length-1-k)===sel));
  window.pintarVersus?.();
  if(vsRonda===null){vsPares=[];return}
  const r=vsRonda,staff=isStaff()&&r===brCerradas();
  vsPares=R[r].map((w,i)=>({i,a:brP(r,i,0),b:brP(r,i,1),w})).filter(m=>m.a&&m.b);
  $("vBr").style.display="none";$("vSwiss").style.display="";
  const lado=(m,p,s)=>`<button type="button" class="s ${s?"b":"a"} ${m.w?(m.w===p?"win":"lose"):(staff?"can":"ro")}${staff?" can":""}" ${staff?`onclick="brPick(${r},${m.i},${s})"`:""} title="${esc(p.n)}"><span class="chip">${avatar(p)}</span><b>${esc(p.n)}</b></button>`;
  const k=[S.id,"vs",r,staff].join("|"),el=$("matches");
  if(clave!==k){clave=k;el._key=null}else el._key=k;
  setList(el,k,vsPares.map((m,n)=>`<div class="m" style="--i:${n}"><span class="tag">${suit(n)}Mesa ${n+1}</span><div class="duel">${lado(m,m.a,0)}<em class="vs">VS</em>${lado(m,m.b,1)}</div></div>`));
  const re=isStaff()&&r===cur-1&&!(R[r+1]||[]).some(Boolean);
  if(re){sig.hidden=false;sig.textContent="Reabrir ronda";sig.onclick=reabrir}
  setHTML($("bStand"),`${ico("cup")}<span>Ver llave final</span>`);
  requestAnimationFrame(fitAll);
}
const base=render;render=function(){base();pintar()};
/* v6.90: «Nuevo torneo» solo refresca, así que aquí se quitan las marcas de la llave anterior */
const rf=refresh;refresh=function(){rf.apply(this,arguments);if(creating){pintar();document.documentElement.removeAttribute("data-semi")}};
/* v6.90: en teléfono la llave se desliza; al haber campeón se centra su columna para que no quede cortado */
new MutationObserver(()=>requestAnimationFrame(()=>{const el=$("bracket"),c=el.querySelector(".champ-b");if(!c||innerWidth>700)return;
  const col=c.closest(".col").getBoundingClientRect(),v=el.getBoundingClientRect();
  el.style.setProperty("scroll-snap-type","none","important");
  if(v.width)el.scrollLeft+=col.left+col.width/2-v.left-v.width/2})).observe($("bracket"),{childList:true});
const vest=vestir;vestir=function(){
  vest();
  if(!S||creating||!S.br||S.phase!=="br")return;
  const R=S.br.rounds,a=vsRonda===null?null:temaDe(claveVs());
  setHTML($("ttl"),`<span>${esc(vsRonda===null?"Llave final":a&&a.titulo||rname(R[vsRonda].length))}</span><small>${esc(S.name)}</small>`);
};
window.verVs=r=>{vsRonda=r;faseSel=r;suiza=false;clave="";render()};
window.faseElegida=()=>vsRonda??faseSel??Math.min(brCerradas(),S.br.rounds.length-1);
/* entrar a una fase siempre empieza en la llave, con su título resaltado */
window.irFase=r=>{vsRonda=null;faseSel=r;suiza=false;clave="";$("bracket")._br=null;render();
  requestAnimationFrame(()=>{const el=$("bracket"),h=el.querySelector("h3.act");if(!h||el.scrollWidth<=el.clientWidth)return;
    const a=h.getBoundingClientRect(),b=el.getBoundingClientRect();el.scrollLeft+=a.left+a.width/2-b.left-b.width/2})};
barra.onclick=e=>{const b=e.target.closest("button");if(!b||b.disabled)return;
  const a=b.dataset.a;finalElegida=null;
  if(a[0]==="r"){goRound(+a.slice(1));return}
  if(a==="fin"){suiza=false;faseSel=null;$("bFinal").click();if(S.br&&S.phase==="br")render();return}
  if(a==="suiza"){faseSel=null;goRound(S.rounds.length-1);return}   /* llega aquí tras la portada (portada.js) */
  if(a==="llave"){irFase(Math.min(brCerradas(),S.br.rounds.length-1));return}
  irFase(+a)};
/* el trofeo de la línea de rondas vuelve a la llave general */
addEventListener("click",e=>{if(vsRonda===null||!e.target.closest("#bStand")||!document.body.classList.contains("en-vs"))return;
  e.stopPropagation();e.preventDefault();vsRonda=null;suiza=false;clave="";$("bracket")._br=null;render()},true);
$("bFinal").addEventListener("click",()=>{vsRonda=null;faseSel=null;suiza=false;$("bracket")._br=null},true);
const st=document.createElement("style");st.textContent=`
#fases{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;flex:1 1 100%;order:-1}
#fases[hidden],#vsSig[hidden]{display:none}
#fases button{padding:9px 18px;border:1.5px solid #bc9e7088;border-radius:30px;background:#2a0a1ccc;color:#dbd0bd;font:700 14px "Cinzel Decorative",serif;cursor:pointer}
#fases button.on{background:linear-gradient(180deg,#d5c7b0,#af8b56);color:#3a1204;border-color:#e1d7c7;box-shadow:0 0 14px #c6ad8688}
#fases button:disabled{opacity:.35;cursor:default}
#fases button[data-a=suiza]{border-style:dashed}
#vsSig{align-self:center;margin:6px auto;padding:12px 30px;border:2px solid #d5c7b0;border-radius:40px;background:linear-gradient(#a8143f,#5c0822);color:#e3dacb;font:700 17px "Cinzel Decorative",serif;cursor:pointer}
body.en-llave #foot{visibility:hidden;min-height:118px}
html body[data-t] #bracket .col h3{padding:7px 4px;border:1.5px solid #bd9f72;border-radius:30px;background:linear-gradient(#6a1238,#300719);color:#d8cbb7;font-family:"Cinzel Decorative",serif;font-size:clamp(8px,.85vw,14px);text-transform:uppercase;box-shadow:0 0 0 3px #0005,0 0 0 4px #bd9f7277,0 4px 12px #0008}
html body[data-t] #bracket .col h3.fin{font-size:clamp(12px,1.4vw,21px);box-shadow:0 0 0 3px #0005,0 0 0 4px #bd9f72,0 0 20px #c6ad8688}
#llvGo{position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:40;width:min(400px,88vw);padding:10px 16px 14px;border:3px solid #d5c7b0;border-radius:18px;background:linear-gradient(#b0174a,#560720);color:#e3dacb;box-shadow:0 0 0 4px #3a0717,0 0 0 6px #b89867,0 0 30px #ff4d8a99;cursor:pointer;font-family:"Cinzel Decorative",serif;animation:llvLate 1.6s ease-in-out infinite alternate}
#llvGo[hidden]{display:none}
#llvGo small{display:block;font-size:15px;letter-spacing:.3em;text-transform:uppercase}
#llvGo b{display:block;font-size:clamp(30px,4vw,46px);line-height:1.15;text-shadow:0 3px 0 #3a0717,0 0 18px #c6ad86}
@keyframes llvLate{to{box-shadow:0 0 0 4px #3a0717,0 0 0 6px #d5c7b0,0 0 48px #ff4d8acc}}
@media (prefers-reduced-motion:reduce){#llvGo{animation:none}}`;
document.head.appendChild(st);
/* v6.71: diseño de la llave (fondo de palos, placas doradas y línea de fases) */
{const U=x=>`url("data:image/svg+xml,${encodeURIComponent(x)}")`,sv=(w,h,c)=>`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'>${c}</svg>`;
const oro=(w,h)=>`<defs><linearGradient id='g' gradientUnits='userSpaceOnUse' x1='0' y1='0' x2='${w}' y2='${h}'><stop stop-color='#d3c5ae'/><stop offset='.5' stop-color='#b08d58'/><stop offset='1' stop-color='#ccb592'/></linearGradient></defs>`;
const placa=f=>U(sv(200,44,`${oro(200,44)}<path d='M20 6H180C181 12 185 15 191 16L198 22L191 28C185 29 181 32 180 38H20C19 32 15 29 9 28L2 22L9 16C15 15 19 12 20 6Z' fill='${f}' stroke='url(#g)' stroke-width='1.3'/><path d='M23 9.500H177C179 15 183 18 188 19L191 22L188 25C183 26 179 29 177 34.500H23C21 29 17 26 12 25L9 22L12 19C17 18 21 15 23 9.500Z' fill='none' stroke='url(#g)' stroke-width='.6' opacity='.75'/><path d='M9 19.500 11.500 22 9 24.500 6.500 22ZM191 19.500 193.500 22 191 24.500 188.500 22Z' fill='#ceb896'/>`));
const palos=U(sv(60,60,"<g fill='#c4607e' opacity='.11'><path transform='translate(9 9)' d='M6 0C8 3 12 5 12 7.500c0 3-4 3.300-5.300 1.300L8 12H4l1.300-3.200C4 10.800 0 10.500 0 7.500 0 5 4 3 6 0Z'/><path transform='translate(39 9)' d='M6 11C2 8 0 6 0 3.500 0 0 5-1 6 2.500 7-1 12 0 12 3.500 12 6 10 8 6 11Z'/><path transform='translate(9 39)' d='M6 0 11 6 6 12 1 6Z'/><g transform='translate(39 39)'><circle cx='6' cy='3' r='2.800'/><circle cx='2.800' cy='7.500' r='2.800'/><circle cx='9.200' cy='7.500' r='2.800'/><path d='M6 6 8 12H4Z'/></g></g>"));
const esq=t=>U(sv(150,150,`${oro(150,150)}<g transform='${t}' fill='none' stroke='url(#g)' stroke-linecap='round'><path stroke-width='1.2' d='M4 148V4H148'/><path stroke-width='.6' d='M9 122V9H122'/><path stroke-width='1' d='M9 58C32 58 52 44 50 26C48 13 31 13 31 24C31 32 42 33 43 26M58 9C58 32 44 52 26 50C13 48 13 31 24 31C32 31 33 42 26 43M50 26C58 13 76 11 98 17C86 17 80 25 70 22M26 50C13 58 11 76 17 98C17 86 25 80 22 70M14 14 34 34'/><path stroke='none' fill='#ceb896' d='M14 9 19 14 14 19 9 14ZM36 32 39 36 36 40 32 36ZM132 4 137 9 132 14 127 9ZM4 127 9 132 14 127 9 137Z'/></g>`));
const corona=U(sv(40,24,`${oro(40,24)}<g fill='none' stroke='url(#g)' stroke-width='1.2' stroke-linejoin='round'><path d='M9 19 6 8l8 5 6-9 6 9 8-5-3 11Z' fill='#5c0d28'/><path d='M9 22H31'/></g><g fill='#ceb896'><circle cx='6' cy='7' r='1.700'/><circle cx='20' cy='3' r='1.900'/><circle cx='34' cy='7' r='1.700'/><path d='M20 12 22 15 20 18 18 15Z'/></g>`));
const L="html body[data-t=llave]",F="#fases",c=document.createElement("style");c.textContent=`
${L}{background:${palos},radial-gradient(ellipse at 50% 45%,#35101f,#1f0a14 55%,#10050a)!important}
${L} #esc>*{display:none!important}
${L} #esc::before{content:""!important;position:fixed!important;inset:8px!important;pointer-events:none;opacity:1!important;background:${esq("")} left top,${esq("matrix(-1 0 0 1 150 0)")} right top,${esq("matrix(1 0 0 -1 0 150)")} left bottom,${esq("rotate(180 75 75)")} right bottom!important;background-repeat:no-repeat!important;background-size:clamp(46px,11vw,150px)!important}
${L} #esc::after{display:none!important}
${L} #ttl span{font-family:"Cinzel Decorative",serif!important;color:#c6ad86!important;-webkit-text-fill-color:#c6ad86;background:none!important;font-size:clamp(22px,4.4vw,48px)!important;white-space:nowrap}
${L} #ttl small{color:#ff4d8a!important;-webkit-text-fill-color:#ff4d8a}
${L} :is(#ejCro,#ejPr,#bPart,#bNext,#vsSig){background:none!important;border-style:solid!important;border-color:transparent!important;border-width:0 18px!important;border-image:${placa("#4a0c22")} 0 32 fill/0 18px stretch!important;border-radius:0!important;box-shadow:none!important;clip-path:none!important;height:40px!important;min-height:40px;padding:0 6px!important;color:#ded3c2!important;-webkit-text-fill-color:#ded3c2}
${L} :is(#ejCro,#ejPr,#bPart)::before,${L} :is(#ejCro,#ejPr,#bPart)::after{display:none!important}
${L} :is(#bNext,#vsSig){border-image-source:${placa("#a3153f")}!important}
body:is(.en-llave,.en-vs,.ln-suiza) #rail{flex-wrap:wrap!important}
body:is(.en-llave,.en-vs) #rail #bPart{order:0;flex:none!important;margin:0 auto 0 0!important}
body:is(.en-llave,.en-vs) #rail #bNext{order:2;flex:none;margin-left:auto}
#vsSig{flex:none}
${F}{position:relative;box-sizing:border-box;gap:0!important;flex:0 0 100%!important;width:100%;max-width:none!important;padding:0 max(0px,calc(50% - 280px))}
${F}::before{content:"";position:absolute;left:calc(max(0px,50% - 280px) + 7%)!important;right:calc(max(0px,50% - 280px) + 7%)!important;top:13px;height:2px;background:#b18d59}
html body ${F} button{position:relative;flex:1;min-width:0;padding:0!important;border:0!important;background:none!important;box-shadow:none!important;color:#c6ad86!important;font:700 clamp(10px,2.8vw,13px) "Cinzel Decorative",serif!important;display:flex;flex-direction:column;align-items:center;gap:5px;white-space:nowrap}
html body ${F} button:not(.fin)::before{content:"";width:12px;height:12px;margin:5px 0;border:3px solid #2c0717;outline:2px solid #bea175;border-radius:50%;background:#bea175}
html body ${F} button.on:not(.fin)::before{background:#ff3d6e;box-shadow:0 0 12px 4px #ff3d6e99}
html body ${F} button:disabled{opacity:.5}
${F} .fin svg{box-sizing:border-box;width:28px;height:28px;padding:4px;border-radius:50%;border:2px solid #bea175;background:#4a0c22;fill:#c8b089}
${F} .fin.on svg{background:#c01d4c;box-shadow:0 0 14px 4px #ff3d6e99}
${L} #bracket .col h3{position:relative;overflow:visible;border-style:solid!important;border-color:transparent!important;border-width:0 14px!important;border-image:${placa("#3d0a1d")} 0 32 fill/0 14px stretch!important;background:none!important;box-shadow:none!important;border-radius:0!important;min-height:30px;display:flex;align-items:center;justify-content:center;padding:0!important;color:#c6ad86!important}
${L} #bracket .col h3.act{border-image-source:${placa("#a3153f")}!important;color:#e2d8c9!important}
${L} #bracket .col h3.fin{border-image-source:${placa("#5c0d28")}!important;min-height:42px;filter:drop-shadow(0 0 10px #c6ad8699)}
${L} #bracket .col h3.fin::before{content:"";position:absolute;left:50%;top:-17px;width:32px;height:20px;transform:translateX(-50%);background:${corona} center/contain no-repeat}
#llvGo{display:flex;align-items:center;justify-content:center;gap:.45em;width:max-content;max-width:94vw;padding:0 8px;height:52px;background:none;border-style:solid;border-color:transparent;border-width:0 34px;border-image:${placa("#a3153f")} 0 32 fill/0 34px stretch;border-radius:0;box-shadow:none;animation:none;filter:drop-shadow(0 0 12px #ff4d8a88)}
#llvGo::before{content:"";position:absolute;left:50%;top:-15px;width:36px;height:22px;transform:translateX(-50%);background:${corona} center/contain no-repeat}
#llvGo small,#llvGo b{display:inline;font-size:clamp(13px,3.6vw,19px);letter-spacing:.04em;text-transform:uppercase;text-shadow:none}
@media (max-width:700px){${L} #bracket .bm .s em{display:none}${L} #bracket .col h3{font-size:6.5px!important;border-width:0 4px!important;white-space:normal!important;line-height:1.15;text-align:center;letter-spacing:0!important}${L} #ttl span{font-size:22px!important}}`;document.head.appendChild(c)}
/* sesión D: PC — con el aviso de arriba (sin conexión) la fila de Cronograma no baja sobre él */
{const c=document.createElement("style");c.textContent=`@media (min-width:900px){html body.en-llave:has(#banner:not([style*="none"])) #ejBar#ejBar{top:0!important}}`;document.head.appendChild(c)}
/* Cronograma y Ver presentación nunca quedan debajo de otra capa (la llave en PC los tapaba).
   La franja no recibe toques: solo sus botones, así no tapa a «Participantes» ni «Cerrar ronda». */
{const c=document.createElement("style");c.textContent=`html body #ejBar#ejBar{position:relative;z-index:3;pointer-events:none}
html body #ejBar#ejBar>*{pointer-events:auto}
html body:is(.en-llave,.en-vs) #rail #bPart{position:relative;z-index:2}
/* «Ver versus» dentro del versus: va en la fila de abajo, sin flotar sobre otros botones */
html body #mains #llvGo#llvGo{position:relative!important;left:auto!important;bottom:auto!important;transform:none!important;translate:none!important;flex:none;margin:22px 8px 18px!important}
html body.en-vs #mains{flex-wrap:wrap;justify-content:center;align-items:center}
html body #mains #llvGo#llvGo::before,html body #mains #llvGo#llvGo::after{pointer-events:none}
/* teléfono: los dos en la misma fila y compactos, sin quitarle alto a las mesas */
@media (max-width:700px){html body.en-vs #mains#mains{flex-wrap:nowrap;gap:6px}
html body.en-vs #mains #bStand#bStand{flex:0 1 auto!important;width:auto!important;min-width:0;margin:0!important}
html body #mains #llvGo#llvGo{height:44px!important;border-width:0 20px!important;margin:0 0 18px!important;padding:0 8px!important}
html body.en-vs #mains #bStand#bStand{margin-bottom:18px!important}
html body #mains #llvGo#llvGo::before,html body #mains #llvGo#llvGo::after{display:none!important}
html body #mains #llvGo#llvGo :is(small,b){font-size:12px!important;letter-spacing:0!important}}`;document.head.appendChild(c)}
if(S)render();
})();

/* v6.76: llave general como el diseño de referencia (sin recuadros) */
{const U=x=>`url("data:image/svg+xml,${encodeURIComponent(x)}")`,sv=(w,h,c)=>`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'>${c}</svg>`;
const flor=U(sv(100,24,"<g fill='none' stroke='#bd9f72' stroke-linecap='round'><path stroke-width='.9' d='M2 12H60C72 12 76 3 85 4C93 5 93 15 86 15C81 15 81 9 85 9M60 12C72 12 76 21 85 20'/><path stroke-width='.6' d='M20 15.500H58C66 16 70 20 76 19M20 8.500H58C66 8 70 4 76 5'/></g><path fill='#ceb896' d='M96 9 99 12 96 15 93 12ZM10 10 12 12 10 14 8 12Z'/>"));
const copa="url(trofeo.webp)";
const rombo=U(sv(20,20,"<path d='M10 1 19 10 10 19 1 10Z' fill='#3d0a1d' stroke='#b89867' stroke-width='1.6'/><path d='M10 6 14 10 10 14 6 10Z' fill='#bea175'/>"));
const L="html body[data-t=llave]",B=L+" #bracket",c=document.createElement("style");c.textContent=`
#fases{padding:0 max(0px,calc(50% - 250px))!important}
#fases::before{left:calc(max(0px,50% - 250px) + min(42px,8.33%))!important;right:calc(max(0px,50% - 250px) + min(42px,8.33%))!important}
#fases button{text-transform:uppercase}
${L} #ttl span{display:inline-flex;align-items:center;gap:14px}
${L} #ttl span::before,${L} #ttl span::after{content:"";width:clamp(0px,8vw,100px);height:24px;background:${flor} center/contain no-repeat}
${L} #ttl span::after{transform:scaleX(-1)}
@media (min-width:900px){
html body.en-llave #rail #bPart{order:0!important;margin:-52px auto 0 0!important;position:relative;z-index:2}
html body.en-llave #rail #bNext{order:1!important;margin:-52px 0 0 auto!important;position:relative;z-index:2}}
${B}{position:relative;--line:#b0405c}
${B}::before,${B}::after{content:"";position:absolute;top:0;bottom:0;width:16px;pointer-events:none;background:${rombo} center/16px no-repeat,linear-gradient(#0000,#b89867 12%,#b89867 88%,#0000) center/1.5px 100% no-repeat}
${B}::before{left:-17px}${B}::after{right:-17px}
${B} .col .bm{background:none!important;border:0!important;box-shadow:none!important;border-radius:0!important;outline:0!important;filter:none!important}
${B} .col .bm .s{background:none!important;border:0!important;box-shadow:none!important;border-radius:0!important;outline:0!important;border-bottom:1px solid #ff6f8f2e!important}
${B} .col .bm .s::before,${B} .col .bm .s::after{display:none!important}
${B} .col .bm .s.win{background:linear-gradient(90deg,#bea17540,#0000)!important}
${B} .col .bm .s.lose{opacity:.5}
${B} .col .bm .s .chip{border-radius:50%!important;box-shadow:0 0 0 1.5px #e0466e!important}
${B} .col .bm .s.empty{color:#f6e3e6!important;opacity:1}
${B} .col .bm .s.empty .chip{box-shadow:0 0 0 1.5px #b89867!important;background:none!important}
${B} .col .bm .s.empty .chip::after{display:none!important}
${B} .col.fc .bm{position:relative;gap:calc(var(--u)*30)}
${B} .col.fc .bm::after{content:"";position:absolute;left:6%;right:6%;top:50%;height:26px;translate:0 -50%;pointer-events:none;background:${copa} center/auto 20px no-repeat,linear-gradient(90deg,#0000,#d8486c 25% 36%,#0000 37% 63%,#d8486c 64% 75%,#0000) center/100% 1.5px no-repeat}
${B} .col.fc .mt{position:relative}
${B} .col.fc .mt::before,${B} .col.fc .mt::after{content:""!important;position:absolute;top:calc(50% - var(--u)*48);bottom:calc(50% - var(--u)*48);width:9px;height:auto;background:none;border:1.5px solid #b0405c}
${B} .col.fc .mt::before{left:-11px;right:auto;border-right:0}
${B} .col.fc .mt::after{right:-11px;left:auto;border-left:0}
${B} .col.fc .bm .s .chip{zoom:.72}`;document.head.appendChild(c)}

/* v6.81: llave general calcada del diseño de referencia */
{const U=x=>`url("data:image/svg+xml,${encodeURIComponent(x)}")`,sv=(w,h,c)=>`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'>${c}</svg>`;
const G=(w,h)=>`<defs><linearGradient id='g' gradientUnits='userSpaceOnUse' x1='0' y1='0' x2='${w}' y2='${h}'><stop stop-color='#d3bfa1'/><stop offset='.5' stop-color='#b18e5a'/><stop offset='1' stop-color='#ccb693'/></linearGradient></defs>`;
const gema=(x,y,r)=>`<path d='M${x} ${y-r}L${x+r*.75} ${y}L${x} ${y+r}L${x-r*.75} ${y}Z' fill='#d8486c' stroke='url(#g)' stroke-width='1'/>`;
const esp=c=>`<g>${c}</g><g transform='matrix(-1 0 0 1 200 0)'>${c}</g>`;
/* marco: doble filete, rizos en las esquinas y gema en cada punta */
const marco=(a,b)=>U(sv(200,44,`${G(200,44)}<defs><linearGradient id='f' x1='0' y1='0' x2='0' y2='1'><stop stop-color='${a}'/><stop offset='1' stop-color='${b}'/></linearGradient></defs><path d='M20 4H180Q181 13 192 17L198 22L192 27Q181 31 180 40H20Q19 31 8 27L2 22L8 17Q19 13 20 4Z' fill='url(#f)' stroke='url(#g)' stroke-width='1.4'/>`+
 esp(`<g fill='none' stroke='url(#g)' stroke-width='.9' stroke-linecap='round'><path d='M32 7.500H23Q22 16 11 19.500L7 22L11 24.500Q22 28 23 36.500H32'/><path d='M20 4C12 1 9 9 15 10C18 10 18 7 16 7M20 40C12 43 9 35 15 34C18 34 18 37 16 37'/></g>${gema(6,22,5)}`)+
 `<path d='M31 7.500H169M31 36.500H169' stroke='url(#g)' stroke-width='.9'/>`));
/* remates: rizos arriba y abajo de las placas */
const rizos="<path d='M50 13C40 13 34 4 25 6C19 8 21 14 26 12M50 13C45 9 45 4 50 4M25 6C18 6 14 13 2 13'/>";
const remate=(gemaY,flip)=>U(sv(120,18,`${G(120,18)}<g ${flip?"transform='matrix(1 0 0 -1 0 18)'":""}><g fill='none' stroke='url(#g)' stroke-width='1.1' stroke-linecap='round'>${rizos}<g transform='matrix(-1 0 0 1 120 0)'>${rizos}</g></g>${gemaY?gema(60,gemaY,6):""}</g>`));
const palo={s:"M6 0C8 3 12 5 12 7.500c0 3-4 3.300-5.300 1.300L8 12H4l1.300-3.200C4 10.800 0 10.500 0 7.500 0 5 4 3 6 0Z",h:"M6 11C2 8 0 6 0 3.500 0 0 5 0 6 3 7 0 12 0 12 3.500 12 6 10 8 6 11Z",d:"M6 0 11 6 6 12 1 6Z",c:"M6 0a2.800 2.800 0 0 1 2 4.800 2.800 2.800 0 1 1-1.3 4.200L8 12H4l1.300-3A2.800 2.800 0 1 1 4 4.800 2.800 2.800 0 0 1 6 0Z"};
const fondo=U(sv(81,168,"<g fill='#c4395f' opacity='.17'>"+[["s",19,44],["h",59,86],["d",19,126],["c",59,168],["c",59,0]].map(([k,x,y])=>`<path transform='translate(${x-9} ${y-9}) scale(1.5)' d='${palo[k]}'/>`).join("")+"</g>"));
const esq=t=>U(sv(170,170,`${G(170,170)}<g transform='${t}'><g fill='none' stroke='url(#g)' stroke-linecap='round'><path stroke-width='2' d='M2 155V2H163'/><path stroke-width='1.4' d='M10 112V10H136M41 17H114M17 41V114'/><path stroke-width='2' d='M10 66C10 52 20 44 30 46C40 49 39 63 30 62C24 61 24 53 30 54M66 10C52 10 44 20 46 30C49 40 63 39 62 30C61 24 53 24 54 30M17 52C17 31 31 17 52 17M17 78a5 5 0 1 0 .1 0M78 17a5 5 0 1 0 .1 0'/></g><g fill='#b89869'><path d='M17 17 30 21 34 34 21 30ZM37 40l7 3 3 8-7-3ZM137 5l5 5-5 5-5-5ZM10 111l5 5-5 5-5-5Z'/></g></g>`));
const L="html body[data-t=llave]",B=L+" #bracket",V="'Cinzel Decorative',serif",c=document.createElement("style");c.textContent=`
${L}{background:${fondo} 0 0/81px 168px,radial-gradient(ellipse at 50% 45%,#2e0b18,#1f060f 55%,#170409)!important}
${L} #esc::before{inset:22px!important;background:${esq("")} left top,${esq("matrix(-1 0 0 1 170 0)")} right top,${esq("matrix(1 0 0 -1 0 170)")} left bottom,${esq("matrix(-1 0 0 -1 170 170)")} right bottom!important;background-size:min(170px,22vw)!important;background-repeat:no-repeat!important}
${L} #ttl span,${L} #ttl span *{font-family:${V}!important;font-weight:400!important}
${L} :is(#ejCro,#ejPr,#bPart){border-width:0 24px!important;border-image:${marco("#5a0f2a","#3c0819")} 0 32 fill/0 24px stretch!important;height:38px;min-height:0;padding-top:0!important;padding-bottom:0!important;box-shadow:none!important;filter:none}
${B} .col h3{border-width:0 20px!important;border-image:${marco("#4d0c24","#320716")} 0 32 fill/0 20px stretch!important;height:32px;padding:0!important;display:flex;align-items:center;justify-content:center;font-weight:400!important;white-space:nowrap;filter:none!important}
${B} .col h3.act{border-image-source:${marco("#b81a4a","#7c0d30")}!important}
${B} .col h3::before{content:""!important;position:absolute;left:50%;top:-12px;width:80px;height:13px;transform:translateX(-50%);background:${remate(10)} center/contain no-repeat!important}
${B} .col h3.fin{height:44px;min-height:44px;border-width:0 26px!important;border-image:${marco("#5c0f2c","#390818")} 0 32 fill/0 26px stretch!important}
${B} .col h3.fin::before{top:-17px;width:130px;height:19px;background:url(corona.png) center top/auto 18px no-repeat,${remate(0)} center bottom/contain no-repeat!important}
${B} .col h3.fin::after{content:"";position:absolute;left:50%;bottom:-13px;width:110px;height:15px;transform:translateX(-50%);background:${remate(10,1)} center/contain no-repeat}
#llvGo{height:54px!important;bottom:36px!important;border-width:0 44px!important;border-image:${marco("#c21d50","#8c0e35")} 0 32 fill/0 44px stretch!important;font-family:${V};filter:drop-shadow(0 0 10px #ff3d6e55)!important;box-shadow:none!important;animation:none!important}
#llvGo::before{width:200px!important;height:30px!important;top:-24px!important;background:url(corona.png) center top/auto 27px no-repeat,${remate(0)} center bottom/contain no-repeat!important}
#llvGo::after{content:"";position:absolute;left:50%;bottom:-17px;width:200px;height:20px;transform:translateX(-50%);background:${remate(10,1)} center/contain no-repeat}
#llvGo small,#llvGo b{font-family:${V}!important;font-weight:400!important}
@media (min-width:900px) and (min-height:650px){
body.en-llave #ttl{margin-top:3.1vh!important}
body.en-llave #ejBar{margin-top:1vh!important;position:relative;top:.3vh}
body.en-llave #rail{margin-top:1.6vh!important}
body.en-llave .hb{translate:-176px 8px}
${B}{margin-top:1.6vh!important;width:calc(100% - 116px)!important;margin-left:auto!important;margin-right:auto!important}
${B}::before{left:-42px}${B}::after{right:-42px}
${B} .col .bm .s .chip{width:min(31px,4.1vh)!important;height:min(31px,4.1vh)!important;min-width:0;zoom:1!important}
${B} .col .bm .s :is(b){font-size:15px!important;font-weight:600!important}}`;
document.head.appendChild(c)}
{const L="html body[data-t=llave]",B=L+" #bracket",c=document.createElement("style");c.textContent=`
${L} #ttl span,${L} #ttl span *{text-transform:capitalize!important}
${B} .col h3{font-weight:700!important;color:#d3c5ae!important}
html body ${"#fases button"}{font:700 12px system-ui,sans-serif!important}
${B} .col.fc .bm .s .chip{width:min(31px,4.1vh)!important;height:min(31px,4.1vh)!important;min-width:0;zoom:1!important}
@media (min-width:900px) and (min-height:650px){
body.en-llave #ejBar{top:2.9vh}
body.en-llave #fases{position:relative;top:2vh}
html body.en-llave #rail #bPart,html body.en-llave #rail #bNext{top:-1.9vh}
${B}{position:relative;top:1.5vh}
${B} .col:not(.fc) h3{position:relative}
${B} .col .bm{position:relative;top:.6vh}}`;document.head.appendChild(c)}
{const c=document.createElement("style");c.textContent=`@media (min-width:900px) and (min-height:650px){html body[data-t=llave] #ttl{translate:0 1.7vh}}`;document.head.appendChild(c)}
{const L="html body[data-t=llave]",B=L+" #bracket",c=document.createElement("style");c.textContent=`@media (max-width:700px){
${L} #esc::before{inset:6px!important;background-size:13vw!important}
${B} .col h3::before,${B} .col h3::after{display:none!important}
${B} .col h3{border-width:0 4px!important;height:28px;min-height:28px;line-height:1.1;white-space:normal;text-align:center}
${B} .col .bm .s .chip,${B} .col.fc .bm .s .chip{width:13px!important;height:13px!important}}`;document.head.appendChild(c)}
/* v6.90: teléfono — nombres de fase con aire entre ellos */
{const c=document.createElement("style");c.textContent=`@media (max-width:700px){html body #fases{padding:0!important}
html body #fases#fases button{flex:1 1 auto!important;font-size:10.5px!important;letter-spacing:0!important}
html body #fases#fases button+button{margin-left:4px!important}}
@media (max-width:700px){html body #bracket#bracket .champ-b{bottom:calc(50% + 40px)!important}
html body #bracket#bracket .champ-b h2{font-size:20px!important}}
@media (max-width:700px) and (max-height:650px){html body #bracket#bracket .champ-b{bottom:calc(50% + 30px)!important;gap:0!important}
html body #bracket#bracket .champ-b img:not(.corona){width:30px!important;min-width:0}
html body #bracket#bracket .champ-b img.corona{width:22px!important;margin-bottom:-6px!important;height:auto!important}
html body #bracket#bracket .champ-b h2{font-size:14px!important}}
@media (max-width:359px){html body #fases#fases button{font-size:9px!important}}`;document.head.appendChild(c)}
/* v6.82: letra marfil en los botones de la llave (sin amarillo) */
{const c=document.createElement("style");c.textContent=`html body[data-t=llave] :is(#ejCro,#ejPr,#bPart,#bNext,#vsSig),html body[data-t=llave] :is(#ejCro,#ejPr,#bPart,#bNext,#vsSig) *{color:#e6dccb!important;-webkit-text-fill-color:#e6dccb}`;document.head.appendChild(c)}

/* v6.84: adornos calcados de la imagen de referencia (esquinas, placas, botones y título) */
{const U=x=>`url("data:image/svg+xml,${encodeURIComponent(x)}")`,sv=(w,h,c)=>`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'>${c}</svg>`;
const G=(w,h)=>`<defs><linearGradient id='g' gradientUnits='userSpaceOnUse' x1='0' y1='0' x2='${w}' y2='${h}'><stop stop-color='#e8c88e'/><stop offset='.5' stop-color='#b4844a'/><stop offset='1' stop-color='#e2bd80'/></linearGradient></defs>`;
const T=(d,w)=>`<path d='${d}' fill='none' stroke='url(#g)' stroke-width='${w}' stroke-linecap='round'/>`,O=d=>`<path d='${d}' fill='url(#g)'/>`;
const rombo=(x,y,r,f='url(#g)')=>`<path d='M${x} ${y-r}L${x+r*.8} ${y}L${x} ${y+r}L${x-r*.8} ${y}Z' fill='${f}' stroke='url(#g)' stroke-width='1'/>`;
/* esquina: coordenadas tomadas de la referencia ampliada 4x */
const E=T("M96 705V95H738",7)+T("M128 590V128H622",6)+T("M96 285C105 245 140 224 180 224H226C214 170 245 100 305 95",6)
+T("M128 320C118 272 140 248 172 247C205 247 224 270 220 298C216 325 180 335 165 318C152 302 162 282 180 283C190 284 193 293 187 299",6)
+T("M247 224C244 180 262 138 298 130C328 128 346 150 362 165C378 184 405 178 403 157C401 137 375 132 370 147C368 158 380 162 385 155",6)
+T("M250 180C250 150 275 136 297 140C325 148 335 180 320 202C305 224 272 222 263 203C255 184 268 168 285 170C297 172 299 186 290 191",6)
+T("M128 318C135 345 178 352 178 380C178 406 140 410 138 386C137 370 157 365 162 377M405 157H545M157 405V540",6)
+O("M150 152 192 165 196 196 160 188ZM243 241 283 252 295 294 258 280Z")+rombo(637,128,18)+rombo(129,614,18);
const esq=t=>U(sv(800,800,`${G(800,800)}<g transform='${t}'>${E}</g>`));
/* placa: doble filete, rizos en las 4 puntas y gema a los lados */
const lado=T("M24 6C24 14 18 17 9 20L4 22L9 24C18 27 24 30 24 38",1.4)+T("M24 6C24 1 15 1 15 7C15 11 21 11 20 7M24 38C24 43 15 43 15 37C15 33 21 33 20 37M9 20C4 14 12 11 13 16M9 24C4 30 12 33 13 28",1)+T("M32 10C30 16 24 20 15 22C24 24 30 28 32 34",.7)+rombo(8,22,5.5,'#c9345c');
const placa=(a,b)=>U(sv(200,44,`${G(200,44)}<defs><linearGradient id='f' x1='0' y1='0' x2='0' y2='1'><stop stop-color='${a}'/><stop offset='1' stop-color='${b}'/></linearGradient></defs><path d='M24 6H176C176 14 182 17 191 20L196 22L191 24C182 27 176 30 176 38H24C24 30 18 27 9 24L4 22L9 20C18 17 24 14 24 6Z' fill='url(#f)'/>${T("M24 6H176M24 38H176",1.4)}${T("M32 10H168M32 34H168",.7)}<g>${lado}</g><g transform='matrix(-1 0 0 1 200 0)'>${lado}</g>`));
/* remate de rizos: mitad izquierda y su espejo */
const M=T("M67 17C62 8 50 8 48 15C47 21 56 22 57 17C57 14 54 13 53 15M50 10C42 5 33 8 34 14C35 19 42 18 41 15M36 17C26 17 20 15 6 18M6 19H62",1.2);
const rem=(extra,flip)=>U(sv(160,28,`${G(160,28)}<g ${flip?"transform='matrix(1 0 0 -1 0 28)'":""}><g transform='translate(12 6)'>${M}</g><g transform='matrix(-1 0 0 1 148 6)'>${M}</g>${extra}</g>`));
const corona=rem(O("M68 20 65 8 73 13 80 2 87 13 95 8 92 20Z")+rombo(80,15,4,'#c9345c'));
const joya=rem(rombo(80,19,8,'#c9345c'));
const flor=U(sv(110,32,`${G(110,32)}${T("M2 17H62C76 17 84 6 96 7C108 9 108 28 96 28C86 28 85 16 94 15C100 15 101 22 96 22M30 17C45 27 66 28 90 14M42 17C52 9 66 9 76 14",1.2)}<circle cx='28' cy='17' r='2.5' fill='none' stroke='url(#g)'/>`+O("M88 1 90 5 95 4 92 8 95 11 90 10 89 14 87 9 82 9 87 6Z")));
const L="html body[data-t=llave]",B=L+" #bracket",c=document.createElement("style");c.textContent=`
${L} #esc::before{inset:0!important;background:${esq("")} left top,${esq("matrix(-1 0 0 1 800 0)")} right top,${esq("matrix(1 0 0 -1 0 800)")} left bottom,${esq("matrix(-1 0 0 -1 800 800)")} right bottom!important;background-repeat:no-repeat!important;background-size:min(200px,24vw)!important}
${L} #ttl span{color:#dfb978!important;-webkit-text-fill-color:#dfb978}
${L} #ttl span::before,${L} #ttl span::after{background-image:${flor}!important;width:clamp(0px,8vw,110px);height:32px}
${L} :is(#ejCro,#ejPr,#bPart){border-image-source:${placa("#5c0f2b","#3a0718")}!important;height:40px}
${B} .col h3{border-image-source:${placa("#4d0c24","#320716")}!important;color:#f0dbb4!important}
${B} .col h3.act{border-image-source:${placa("#b81a4a","#800d31")}!important}
${B} .col h3.fin{border-image-source:${placa("#5c0f2c","#390818")}!important}
${B} .col h3::before{top:-15px!important;width:96px!important;height:17px!important;background:${rem(rombo(80,19,6,'#c9345c'))} center/contain no-repeat!important}
${B} .col h3.fin::before{top:-27px!important;width:160px!important;height:28px!important;background:${corona} center/contain no-repeat!important}
${B} .col h3.fin::after{width:160px!important;height:28px!important;bottom:-25px!important;background:${joya} center/contain no-repeat!important;transform:translateX(-50%) scaleY(1)}
#llvGo{border-image-source:${placa("#c92055","#930f39")}!important}
#llvGo::before{width:240px!important;height:42px!important;top:-36px!important;background:${corona} center/contain no-repeat!important}
#llvGo::after{width:240px!important;height:42px!important;bottom:-34px!important;background:${rem(rombo(80,18,9,'#c9345c'),false)} center/contain no-repeat!important}
@media (max-width:700px){${L} #esc::before{background-size:22vw!important}}`;document.head.appendChild(c)}
{const c=document.createElement("style");c.textContent=`@media (min-width:701px){html body[data-t=llave] #bracket .col h3{font-size:10px!important;letter-spacing:0!important}html body[data-t=llave] #bracket .col h3.fin{font-size:18px!important}}
html body[data-t=llave] #llvGo{bottom:48px!important}`;document.head.appendChild(c)}
/* v6.84: en teléfono la llave se desliza de lado, con nombres completos */
{const B="html body[data-t=llave] #bracket",c=document.createElement("style");c.textContent=`@media (max-width:700px){
${B}{display:flex!important;justify-content:flex-start!important;overflow-x:auto!important;overflow-y:hidden;width:100%!important;gap:14px!important;padding:0 8px!important;scroll-snap-type:x proximity}
${B}::before,${B}::after{display:none!important}
${B} .col{flex:0 0 138px!important;width:138px!important;min-width:138px!important;scroll-snap-align:start}
${B} .col h3{font-size:10px!important;border-width:0 14px!important;white-space:nowrap!important;margin-top:16px!important}
${B} .col h3.fin{font-size:14px!important}
${B} .col .bm .s .chip,${B} .col.fc .bm .s .chip{width:22px!important;height:22px!important}
${B} .col .bm .s b{font-size:12px!important}
html body[data-t=llave] #llvGo{bottom:30px!important}
html body[data-t=llave] #llvGo::before,html body[data-t=llave] #llvGo::after{scale:.7}}`;document.head.appendChild(c)}
{const c=document.createElement("style");c.textContent=`@media (max-width:700px){html body[data-t=llave] #bracket .col .bm .s{min-height:27px!important}}`;document.head.appendChild(c)}
/* v6.95: teléfono — cada cruce conserva su alto; si no caben (Octavos en pantallas bajas), la llave se desliza hacia abajo */
{const B="html body[data-t=llave] #bracket#bracket",c=document.createElement("style");c.textContent=`@media (max-width:700px){
${B}{display:grid!important;grid-auto-flow:column;grid-auto-columns:138px;grid-template-rows:minmax(100%,max-content);overflow-y:auto!important}
${B} .col .mt{flex:1 0 auto;min-height:64px}}`;document.head.appendChild(c)}
/* v6.97: temas claros (rondas 2, 3 y 5) — letras de la línea de rondas en oro oscuro para que se lean */
{const c=document.createElement("style");c.textContent=`html body:is([data-t=t2],[data-t=t3],[data-t=tr]) #fases button{color:#6b4308!important}`;document.head.appendChild(c)}

/* Adornos laterales fuera de la llave (fijos a la pantalla), nombres completos y «Campeón» sin cortes */
(()=>{
const br=$("bracket"),ad=document.createElement("div");ad.id="llvAdornos";ad.setAttribute("aria-hidden","true");ad.innerHTML="<i></i><i></i>";document.body.appendChild(ad);
/* mismo dibujo de antes (rombo y línea) */
const rombo=`url("data:image/svg+xml,${encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' width='20' height='20' viewBox='0 0 20 20'><path d='M10 1 19 10 10 19 1 10Z' fill='#3d0a1d' stroke='#b89867' stroke-width='1.6'/><path d='M10 6 14 10 10 14 6 10Z' fill='#bea175'/></svg>")}")`;
const B="html body[data-t=llave] #bracket#bracket",s=document.createElement("style");s.textContent=`
#llvAdornos{display:none}
html body.en-llave[data-t=llave] #llvAdornos{display:block}
#llvAdornos i{position:fixed;z-index:1;top:max(210px,30vh);bottom:max(170px,21vh);width:16px;pointer-events:none;background:${rombo} center/16px no-repeat,linear-gradient(#0000,#b89867 12%,#b89867 88%,#0000) center/1.5px 100% no-repeat}
#llvAdornos i:first-child{left:max(1px,env(safe-area-inset-left))}
#llvAdornos i:last-child{right:max(1px,env(safe-area-inset-right))}
html body[data-t=llave] #bracket::before,html body[data-t=llave] #bracket::after{display:none!important}
@media (max-width:899px),(max-height:649px){${B}{width:calc(100% - 40px)!important;margin-left:auto!important;margin-right:auto!important}}
@media (min-width:701px){${B} .col .bm .s b{white-space:normal!important;overflow:visible!important;line-height:1.05;overflow-wrap:anywhere;font-size:13px!important}}
html body.en-vs #matches#matches#matches .m .s b{white-space:normal!important;overflow:visible!important;text-overflow:clip!important;overflow-wrap:anywhere;line-height:1.1;width:calc(var(--u)*100)!important;max-width:none!important;font-size:calc(var(--u)*11)!important}
@media (max-width:700px){html body.en-vs #matches#matches#matches#matches .m .s b{width:calc(var(--u)*90)!important;font-size:calc(var(--u)*10)!important}}
@media (max-width:700px){${B} .champ-b h2{white-space:normal!important;overflow:visible!important;width:max-content;max-width:min(260px,80vw);text-align:center;line-height:1.1}}`;
document.head.appendChild(s);
/* el centrado del campeón se repite si la llave estaba oculta, cambió de tamaño o llegaron las letras */
const centra=()=>{const c=br.querySelector(".champ-b"),v=br.getBoundingClientRect();if(!c||innerWidth>700||!v.width)return;
  const col=c.closest(".col").getBoundingClientRect();br.style.setProperty("scroll-snap-type","none","important");br.scrollLeft+=col.left+col.width/2-v.left-v.width/2};
new ResizeObserver(()=>requestAnimationFrame(centra)).observe(br);
document.fonts&&document.fonts.ready.then(centra);
})();
