/* v6.66: barra de fases de la llave, versus con el diseño de la fase suiza y placas de cada columna */
(()=>{
window.vsRonda=null;window.vsPares=[];
let suiza=false,clave="";
const dots=$("dots"),rail=$("rail"),barra=document.createElement("div"),sig=document.createElement("button");
barra.id="fases";rail.insertBefore(barra,dots);
sig.id="vsSig";sig.type="button";sig.hidden=true;$("vSwiss").after(sig);
const corto=n=>n==1?"Final":n==2?"Semis":n==4?"Cuartos":n==8?"Octavos":"Ronda de "+n*2;
const turno=()=>S.br.rounds.findIndex(x=>!x.every(Boolean));
function pintar(){
  const en=!!(S&&!creating&&S.br&&S.phase==="br");
  if(!en){vsRonda=null;suiza=false}
  document.body.classList.toggle("en-llave",en&&vsRonda===null);
  document.body.classList.toggle("en-vs",en&&vsRonda!==null);
  barra.hidden=!en||suiza;dots.style.display=barra.hidden?"":"none";
  sig.hidden=true;
  if(!en){vsPares=[];return}
  const R=S.br.rounds,t=turno();
  setHTML(barra,`<button type="button" data-a="suiza">◆ Suiza</button><button type="button" data-a="llave" class="${vsRonda===null?"on":""}">Llave</button>`+
    R.map((x,i)=>`<button type="button" data-a="${i}" class="${vsRonda===i?"on":""}" ${t>=0&&i>t?"disabled":""}>${corto(x.length)}</button>`).join(""));
  if(vsRonda===null){vsPares=[];return}
  const r=vsRonda,staff=isStaff();
  vsPares=R[r].map((w,i)=>({i,a:brP(r,i,0),b:brP(r,i,1),w})).filter(m=>m.a&&m.b);
  $("vBr").style.display="none";$("vSwiss").style.display="";
  const lado=(m,p,s)=>`<button type="button" class="s ${s?"b":"a"} ${m.w?(m.w===p?"win":"lose"):(staff?"can":"ro")}${staff?" can":""}" ${staff?`onclick="brPick(${r},${m.i},${s})"`:""} title="${esc(p.n)}"><span class="chip">${avatar(p)}</span><b>${esc(p.n)}</b></button>`;
  const k=[S.id,"vs",r,staff].join("|"),el=$("matches");
  if(clave!==k){clave=k;el._key=null}else el._key=k;
  setList(el,k,vsPares.map((m,n)=>`<div class="m" style="--i:${n}"><span class="tag">${suit(n)}Mesa ${n+1}</span><div class="duel">${lado(m,m.a,0)}<em class="vs">VS</em>${lado(m,m.b,1)}</div></div>`));
  if(R[r].every(Boolean)&&r<R.length-1&&r===(t<0?R.length-1:t)-1){sig.hidden=false;sig.textContent="Avanzar de fase"}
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
sig.onclick=()=>{const r=vsRonda;vsRonda=null;$("bracket")._br=null;render();window.avanzar(r)};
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
if(S)render();
})();
