/* v6.66: barra de fases de la llave, versus con el diseño de la fase suiza y placas de cada columna */
(()=>{
window.vsRonda=null;window.vsPares=[];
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
function cerrar(){if(!puede())return;const r=brCerradas();S.br.closed=r+1;vsRonda=null;$("bracket")._br=null;markDirty();render();if(r<S.br.rounds.length-1)window.avanzar(r)}
function reabrir(){const b=S.br;b.closed=brCerradas()-1;$("bracket")._br=null;markDirty();render()}
const suizaNext=window.onNext;window.onNext=()=>S&&S.br&&S.phase==="br"?cerrar():suizaNext();
function pintar(){
  const en=!!(S&&!creating&&S.br&&S.phase==="br");
  if(!en){vsRonda=null;suiza=false}
  document.body.classList.toggle("en-llave",en&&vsRonda===null);
  document.body.classList.toggle("en-vs",en&&vsRonda!==null);
  barra.hidden=!en||suiza;dots.style.display=barra.hidden?"":"none";
  sig.hidden=true;
  if(!en){vsPares=[];return}
  const R=S.br.rounds,t=turno();
  setHTML(barra,`<button type="button" data-a="suiza">Fase Suiza</button>`+
    R.map((x,i)=>i===R.length-1?`<button type="button" data-a="llave" class="fin ${vsRonda===null?"on":""}">${COPA}Final</button>`:`<button type="button" data-a="${i}" class="${vsRonda===i?"on":""}" ${t>=0&&i>t?"disabled":""}>${corto(x.length)}</button>`).join(""));
  const cur=brCerradas();
  if(puede()&&(vsRonda===null||vsRonda===cur)){$("bNext").className="";setHTML($("bNext"),`${ico("check")}<span>Cerrar ronda</span>`)}
  const cs=$("bracket").children;[...cs].forEach((c,k)=>c.querySelector("h3")?.classList.toggle("act",Math.min(k,cs.length-1-k)===cur));
  if(vsRonda===null){vsPares=[];return}
  const r=vsRonda,staff=isStaff()&&r===brCerradas();
  vsPares=R[r].map((w,i)=>({i,a:brP(r,i,0),b:brP(r,i,1),w})).filter(m=>m.a&&m.b);
  $("vBr").style.display="none";$("vSwiss").style.display="";
  const lado=(m,p,s)=>`<button type="button" class="s ${s?"b":"a"} ${m.w?(m.w===p?"win":"lose"):(staff?"can":"ro")}${staff?" can":""}" ${staff?`onclick="brPick(${r},${m.i},${s})"`:""} title="${esc(p.n)}"><span class="chip">${avatar(p)}</span><b>${esc(p.n)}</b></button>`;
  const k=[S.id,"vs",r,staff].join("|"),el=$("matches");
  if(clave!==k){clave=k;el._key=null}else el._key=k;
  setList(el,k,vsPares.map((m,n)=>`<div class="m" style="--i:${n}"><span class="tag">${suit(n)}Mesa ${n+1}</span><div class="duel">${lado(m,m.a,0)}<em class="vs">VS</em>${lado(m,m.b,1)}</div></div>`));
  const re=isStaff()&&r===cur-1&&!(R[r+1]||[]).some(Boolean);
  if((staff&&puede())||re){sig.hidden=false;sig.textContent=re?"Reabrir ronda":"Cerrar ronda";sig.onclick=re?reabrir:cerrar}
  requestAnimationFrame(fitAll);
}
const base=render;render=function(){base();pintar()};
const vest=vestir;vestir=function(){
  vest();
  if(!S||creating||!S.br||S.phase!=="br")return;
  const R=S.br.rounds,a=vsRonda===null?null:temaDe(vsRonda===R.length-1?"g1":claveCruce(vsRonda));
  setHTML($("ttl"),`<span>${esc(vsRonda===null?"Llave final":a&&a.titulo||rname(R[vsRonda].length))}</span><small>${esc(S.name)}</small>`);
};
window.verVs=r=>{vsRonda=r;suiza=false;clave="";render()};
barra.onclick=e=>{const b=e.target.closest("button");if(!b||b.disabled)return;
  const a=b.dataset.a;
  if(a==="suiza"){suiza=true;vsRonda=null;clave="";$("bracket")._br=null;render();return}
  vsRonda=a==="llave"?null:+a;clave="";$("bracket")._br=null;render()};
/* el trofeo de la línea de rondas vuelve a la llave general */
$("bFinal").addEventListener("click",()=>{vsRonda=null;suiza=false;$("bracket")._br=null},true);
const st=document.createElement("style");st.textContent=`
#fases{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;flex:1 1 100%;order:-1}
#fases[hidden],#vsSig[hidden]{display:none}
#fases button{padding:9px 18px;border:1.5px solid #d9b26a88;border-radius:30px;background:#2a0a1ccc;color:#ffe9b8;font:700 14px "Cinzel Decorative",serif;cursor:pointer}
#fases button.on{background:linear-gradient(180deg,#ffe6a3,#d39a3a);color:#3a1204;border-color:#fff1c9;box-shadow:0 0 14px #ffd16688}
#fases button:disabled{opacity:.35;cursor:default}
#fases button[data-a=suiza]{border-style:dashed}
#vsSig{align-self:center;margin:6px auto;padding:12px 30px;border:2px solid #ffe6a3;border-radius:40px;background:linear-gradient(#a8143f,#5c0822);color:#fff3d0;font:700 17px "Cinzel Decorative",serif;cursor:pointer}
body.en-llave #foot{visibility:hidden;min-height:118px}
body.en-vs #bStand{display:none}
html body[data-t] #bracket .col h3{padding:7px 4px;border:1.5px solid #e2b563;border-radius:30px;background:linear-gradient(#6a1238,#300719);color:#ffe9ae;font-family:"Cinzel Decorative",serif;font-size:clamp(8px,.85vw,14px);text-transform:uppercase;box-shadow:0 0 0 3px #0005,0 0 0 4px #e2b56377,0 4px 12px #0008}
html body[data-t] #bracket .col h3.fin{font-size:clamp(12px,1.4vw,21px);box-shadow:0 0 0 3px #0005,0 0 0 4px #e2b563,0 0 20px #ffd16688}
#llvGo{position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:40;width:min(400px,88vw);padding:10px 16px 14px;border:3px solid #ffe6a3;border-radius:18px;background:linear-gradient(#b0174a,#560720);color:#fff3d0;box-shadow:0 0 0 4px #3a0717,0 0 0 6px #d9a94f,0 0 30px #ff4d8a99;cursor:pointer;font-family:"Cinzel Decorative",serif;animation:llvLate 1.6s ease-in-out infinite alternate}
#llvGo[hidden]{display:none}
#llvGo small{display:block;font-size:15px;letter-spacing:.3em;text-transform:uppercase}
#llvGo b{display:block;font-size:clamp(30px,4vw,46px);line-height:1.15;text-shadow:0 3px 0 #3a0717,0 0 18px #ffd166}
#llvGo b::before,#llvGo b::after{content:"✦";font-size:.45em;vertical-align:middle;margin:0 12px}
@keyframes llvLate{to{box-shadow:0 0 0 4px #3a0717,0 0 0 6px #ffe6a3,0 0 48px #ff4d8acc}}
@media (prefers-reduced-motion:reduce){#llvGo{animation:none}}`;
document.head.appendChild(st);
/* v6.71: diseño de la llave (fondo de palos, placas doradas y línea de fases) */
{const U=x=>`url("data:image/svg+xml,${encodeURIComponent(x)}")`,sv=(w,h,c)=>`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'>${c}</svg>`;
const placa=f=>U(sv(200,44,`<path d='M16 4H184L190 15L198 22L190 29L184 40H16L10 29L2 22L10 15Z' fill='${f}' stroke='#d9a94f' stroke-width='2'/><path d='M20 8H180L187 22L180 36H20L13 22Z' fill='none' stroke='#d9a94f88'/>`));
const palos=U(sv(96,96,"<g fill='#ff5c8a' opacity='.09' font-size='24' font-family='serif'><text x='10' y='30'>♠</text><text x='58' y='30'>♥</text><text x='10' y='78'>♦</text><text x='58' y='78'>♣</text></g>"));
const esq=t=>U(sv(150,150,`<g transform='${t}' fill='none' stroke='#d9a94f' stroke-width='2'><path d='M6 146V6H146M14 110V14H110'/><path d='M14 44c30 6 36-30 12-28s-6 26 14 14M44 14c6 30-30 36-28 12s26-6 14 14'/></g>`));
const corona=U(sv(32,20,"<path d='M3 18 1 4l8 6 7-9 7 9 8-6-2 14Z' fill='#e8bd62'/>"));
const L="html body[data-t=llave]",F="#fases",c=document.createElement("style");c.textContent=`
${L}{background:${palos},radial-gradient(ellipse at 50% 45%,#5a1030,#2c0717 55%,#14030a)!important}
${L} #esc>*{display:none!important}
${L} #esc::before{content:""!important;position:fixed!important;inset:8px!important;pointer-events:none;opacity:1!important;background:${esq("")} left top,${esq("matrix(-1 0 0 1 150 0)")} right top,${esq("matrix(1 0 0 -1 0 150)")} left bottom,${esq("rotate(180 75 75)")} right bottom!important;background-repeat:no-repeat!important;background-size:clamp(46px,11vw,150px)!important}
${L} #esc::after{display:none!important}
${L} #ttl span{font-family:"Cinzel Decorative",serif!important;color:#f0c875!important;-webkit-text-fill-color:#f0c875;background:none!important;font-size:clamp(22px,4.4vw,48px)!important;white-space:nowrap}
${L} #ttl small{color:#ff4d8a!important;-webkit-text-fill-color:#ff4d8a}
${L} :is(#ejCro,#ejPr,#bPart,#bNext,#vsSig){background:none!important;border-style:solid!important;border-color:transparent!important;border-width:0 18px!important;border-image:${placa("#4a0c22")} 0 32 fill/0 18px stretch!important;border-radius:0!important;box-shadow:none!important;clip-path:none!important;height:40px!important;min-height:40px;padding:0 6px!important;color:#ffe9c0!important;-webkit-text-fill-color:#ffe9c0}
${L} :is(#ejCro,#ejPr,#bPart)::before,${L} :is(#ejCro,#ejPr,#bPart)::after{display:none!important}
${L} :is(#bNext,#vsSig){border-image-source:${placa("#a3153f")}!important}
body:is(.en-llave,.en-vs) #rail{flex-wrap:wrap!important}
body:is(.en-llave,.en-vs) #rail #bPart{order:0;flex:none!important;margin:0 auto 0 0!important}
body:is(.en-llave,.en-vs) #rail #bNext{order:2;flex:none;margin-left:auto}
#vsSig{flex:none}
${F}{position:relative;box-sizing:border-box;gap:0!important;flex:0 0 100%!important;width:100%;max-width:none!important;padding:0 max(0px,calc(50% - 280px))}
${F}::before{content:"";position:absolute;left:calc(max(0px,50% - 280px) + 7%)!important;right:calc(max(0px,50% - 280px) + 7%)!important;top:13px;height:2px;background:#c8964a}
html body[data-t=t5] ${F} button::before{width:100%}
html body[data-t=t5] ${F}::before{top:19px}
html body ${F} button{position:relative;flex:1;min-width:0;padding:0!important;border:0!important;background:none!important;box-shadow:none!important;color:#f0c875!important;font:700 clamp(10px,2.8vw,13px) "Cinzel Decorative",serif!important;display:flex;flex-direction:column;align-items:center;gap:5px;white-space:nowrap}
html body:not([data-t=t5]) ${F} button:not(.fin)::before{content:"";width:12px;height:12px;margin:5px 0;border:3px solid #2c0717;outline:2px solid #e8bd62;border-radius:50%;background:#e8bd62}
html body:not([data-t=t5]) ${F} button.on:not(.fin)::before{background:#ff3d6e;box-shadow:0 0 12px 4px #ff3d6e99}
html body ${F} button:disabled{opacity:.5}
${F} .fin svg{box-sizing:border-box;width:28px;height:28px;padding:4px;border-radius:50%;border:2px solid #e8bd62;background:#4a0c22;fill:#ffd66b}
${F} .fin.on svg{background:#c01d4c;box-shadow:0 0 14px 4px #ff3d6e99}
html body[data-t=t5] ${F} .fin svg{display:none}
${L} #bracket .col h3{position:relative;overflow:visible;border-style:solid!important;border-color:transparent!important;border-width:0 14px!important;border-image:${placa("#3d0a1d")} 0 32 fill/0 14px stretch!important;background:none!important;box-shadow:none!important;border-radius:0!important;min-height:30px;display:flex;align-items:center;justify-content:center;padding:0!important;color:#f0c875!important}
${L} #bracket .col h3.act{border-image-source:${placa("#a3153f")}!important;color:#fff0cc!important}
${L} #bracket .col h3.fin{border-image-source:${placa("#5c0d28")}!important;min-height:42px;filter:drop-shadow(0 0 10px #ffd16699)}
${L} #bracket .col h3.fin::before{content:"";position:absolute;left:50%;top:-17px;width:32px;height:20px;transform:translateX(-50%);background:${corona} center/contain no-repeat}
#llvGo{display:flex;align-items:center;justify-content:center;gap:.45em;width:max-content;max-width:94vw;padding:0 8px;height:52px;background:none;border-style:solid;border-color:transparent;border-width:0 34px;border-image:${placa("#a3153f")} 0 32 fill/0 34px stretch;border-radius:0;box-shadow:none;animation:none;filter:drop-shadow(0 0 12px #ff4d8a88)}
#llvGo::before{content:"";position:absolute;left:50%;top:-15px;width:36px;height:22px;transform:translateX(-50%);background:${corona} center/contain no-repeat}
#llvGo small,#llvGo b{display:inline;font-size:clamp(13px,3.6vw,19px);letter-spacing:.04em;text-transform:uppercase;text-shadow:none}
#llvGo small::after{content:" ·"}
#llvGo b::before,#llvGo b::after{content:none}
@media (max-width:700px){${L} #bracket .bm .s em{display:none}${L} #bracket .col h3{font-size:6.5px!important;border-width:0 4px!important;white-space:normal!important;line-height:1.15;text-align:center;letter-spacing:0!important}${L} #ttl span{font-size:22px!important}}`;document.head.appendChild(c)}
if(S)render();
})();
