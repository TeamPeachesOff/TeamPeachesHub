/* Mejoras del torneo. Para volver a la barra de antes: BARRA_NUEVA=false */
const BARRA_NUEVA=true;
(()=>{
const css=document.createElement("style");css.textContent=`
#esc,#fx{transition:opacity .6s}
/* por revelar: un ? de cada color, difuminado */
.pista.q{font:900 56px/1 TCinzel,Georgia,serif;color:var(--q);filter:blur(2.5px);opacity:.9;text-shadow:0 0 14px var(--q),0 0 34px var(--q)}
.q-t1{--q:#ff6a1f}.q-t2{--q:#ff8fc0}.q-t3{--q:#ffc48a}.q-t4{--q:#e8154f}.q-t5{--q:#6fa0ff}
/* campeón sin tarjeta, debajo de la final sin taparla */
html body #bracket .champ-b{position:absolute!important;inset:auto 0 calc(50% + var(--u)*40) 0!important;margin:0 auto!important;width:auto!important;height:auto!important;max-width:100%!important;padding:0!important;gap:4px!important;background:none!important;border:0!important;box-shadow:none!important}
html body #bracket .champ-b img{width:max(44px,calc(var(--u)*56))!important;height:auto!important;aspect-ratio:1}
html body #bracket .col:has(.champ-b) .mt{visibility:visible!important;transform:none!important}
#bracket .col:has(.champ-b) h3{visibility:hidden}
#rail #dots{flex:0 1 620px;margin:0 auto}
/* color tomado de la foto del campeón */
#gana{--acc:#ffd166}
#gana::before{background:repeating-conic-gradient(color-mix(in srgb,var(--acc) 22%,transparent) 0 7deg,transparent 7deg 18deg)!important}
#gana .foto{border-color:var(--acc)!important;box-shadow:0 0 80px var(--acc)!important}
#gana h1{color:color-mix(in srgb,var(--acc) 70%,#fff)!important}
#gana button{border-color:var(--acc)!important}
.fs{position:fixed;inset:0;z-index:99998;display:flex;flex-direction:column;align-items:center;justify-content:safe center;gap:14px;padding:24px;text-align:center;color:#fff;overflow:auto;background:radial-gradient(circle,#6d1140,#14030b 75%);font-family:TCinzel,Georgia,serif}
.fs small{color:#ff5fa2;letter-spacing:.3em;text-transform:uppercase}.fs h1{font-size:clamp(40px,9vw,96px);margin:0;color:#ffd98a}
.fs p{max-width:34ch;font-size:18px;margin:0}
.fs button{flex-shrink:0;font:700 17px TCinzel,Georgia,serif;padding:13px 34px;border-radius:99px;border:2px dashed #fff;background:#c8104f;color:#fff;box-shadow:0 0 0 5px #c8104f;cursor:pointer}
.mesa{display:flex;flex-wrap:wrap;justify-content:center;gap:12px;max-width:1100px}
.mesa div{width:96px;padding:10px 6px;border-radius:10px;background:#fff7ee;color:#3a0a20;border:2px solid #e6b75c;font-size:13px;overflow:hidden}
.mesa .av,.mesa img{display:block;margin:0 auto 6px;width:60px;height:60px;border-radius:50%;object-fit:cover}
#bPart{white-space:nowrap}
/* Volver siempre a la vista en la lista de participantes */
.fs.part{justify-content:flex-start;padding-bottom:0}.part h2{margin:0}
.part>button{position:sticky;bottom:calc(16px + env(safe-area-inset-bottom,0px));margin:auto 0 calc(16px + env(safe-area-inset-bottom,0px))}
@media (max-width:700px){
  #rail #dots{order:-1;flex:1 0 100%}
  #rail #bPart,#rail #bFinal{flex:1 1 0;min-width:0;min-height:44px}
  .part .mesa{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;width:100%}
  .part .mesa div{width:auto;overflow-wrap:anywhere}.part .mesa br{display:none}
}`;
document.head.appendChild(css);
css.textContent+=`
/* entradas suaves */
@keyframes entra{from{opacity:0}to{opacity:1}}
.fs,#tf,#cro.on{animation:entra .5s ease both}
/* gran final: aviso pequeño */
#tf small{font:600 15px/1.4 sans-serif!important;letter-spacing:.1em;color:#fff!important;opacity:.8;text-shadow:none!important;animation:entra .8s 2s both!important;transform:none!important;top:auto!important;left:0!important;right:0!important;text-align:center;margin:0!important}
/* campeón completo también en pantallas bajas */
#gana .foto{width:min(56vw,36vh)!important}
html body #cro .pista.q{opacity:.95!important;filter:blur(1.8px)!important;font-size:64px!important}`;
/* salidas suaves: al quitarse una pantalla queda un velo que se desvanece */
new MutationObserver(ms=>{if(ms.some(m=>[...m.removedNodes].some(e=>e.matches?.(".fs,#gana,#llave,#tf,#pf")))){
  const v=document.createElement("div");v.style.cssText="position:fixed;inset:0;z-index:99997;background:#12040a;pointer-events:none";document.body.appendChild(v);
  v.animate([{opacity:.85},{opacity:0}],{duration:450,easing:"ease-out"}).onfinish=()=>v.remove()}}).observe(document.body,{childList:true});


/* telón: abre cuando ya está todo dibujado */
const abrir=()=>{const t=document.getElementById("telon");if(!t)return;t.classList.add("abre");setTimeout(()=>t.remove(),1300)};
let n=0;const espera=setInterval(()=>{if(S&&!creating)vestir();   // el diseño se pone antes de abrir, sin esperar al servidor
  if((S&&++n>3)||++n>30){clearInterval(espera);abrir()}},150);

/* cambio de diseño con fundido */
new MutationObserver(()=>["esc","fx"].forEach(id=>document.getElementById(id)?.animate([{opacity:0},{opacity:1}],700))).observe(document.body,{attributes:true,attributeFilter:["data-t"]});

/* sin archivo de portada: suena el acorde de antes */
const play=AU.play.bind(AU);
AU.play=k=>{const ok=play(k);if(!ok&&/^(portada|actividad)-/.test(k)&&SFX.on){SFX.chime();SFX.chord()}return ok};

/* fase suiza: portada propia, antes de la primera actividad */
let ultima=0;
const suiza=()=>new Promise(ok=>{
  if(Date.now()-ultima<600000)return ok();
  const d=document.createElement("div");d.className="fs";d.setAttribute("role","dialog");
  d.innerHTML="<small>Team Peaches</small><h1>Fase suiza</h1><p>Cinco rondas contra rivales con tu mismo récord. Con 3 victorias clasificas; con 3 derrotas quedas fuera.</p><button type=\"button\">Repartan las cartas</button>";
  d.querySelector("button").onclick=()=>{ultima=Date.now();SFX.unlock();AU.play("portada-fase-suiza");d.remove();ok()};
  document.body.appendChild(d);
});
const port=portada;portada=(t,i,s)=>s==="portada-fase-suiza"?suiza():port(t,i,s);
const rev=openReveal;openReveal=function(...a){suiza().then(()=>rev.apply(this,a))};

/* color más vivo de la foto del campeón */
const vivo=src=>{const im=new Image();im.crossOrigin="anonymous";im.onload=()=>{try{
  const c=document.createElement("canvas");c.width=c.height=32;const g=c.getContext("2d");g.drawImage(im,0,0,32,32);
  const D=g.getImageData(0,0,32,32).data,T={};
  for(let i=0;i<D.length;i+=4){const r=D[i],v=D[i+1],b=D[i+2],max=Math.max(r,v,b),dif=max-Math.min(r,v,b);if(max<80||dif<60)continue;
    const k=[r>>5,v>>5,b>>5].join(),x=T[k]||(T[k]={p:0,c:`rgb(${r},${v},${b})`});x.p+=dif/max*dif}
  const m=Object.values(T).sort((a,b)=>b.p-a.p)[0];if(m)document.getElementById("gana")?.style.setProperty("--acc",m.c);
}catch(e){}};im.src=src};
new MutationObserver(()=>{const f=document.querySelector("#gana .foto:not([data-c])");if(f){f.dataset.c=1;vivo(f.src)}}).observe(document.body,{childList:true});

/* barra: Participantes | fases | Llave final */
const rail=document.getElementById("rail");
if(BARRA_NUEVA&&rail){
  const poner=()=>{if(rail.querySelector("#bPart"))return;const ll=[...rail.querySelectorAll("button")].find(b=>/llave/i.test(b.textContent));if(!ll)return;
    const b=document.createElement("button");b.type="button";b.id="bPart";b.className=ll.className.replace(/\b(on|lock|locked|active|act|sel)\b/g,"");b.textContent="Participantes";
    b.onclick=()=>{if(!S)return;const d=document.createElement("div");d.className="fs part";d.innerHTML=`<small>Team Peaches</small><h2>Participantes</h2><div class="mesa">${S.pl.map(x=>`<div>${avatar(x)}<br>${esc(x.n)}</div>`).join("")}</div><button type="button">Volver</button>`;d.querySelector("button").onclick=()=>d.remove();document.body.appendChild(d)};
    const e=getComputedStyle(ll);["backgroundColor","backgroundImage","color","border","borderRadius","padding","font","letterSpacing","textTransform","clipPath"].forEach(k=>b.style[k]=e[k]);b.style.alignSelf="center";b.style.opacity="1";
    rail.prepend(b);
    rail.style.justifyContent="space-between"};
  new MutationObserver(poner).observe(rail,{childList:true,subtree:true});poner();
}
})();

/* Los tres puntitos nunca quedan bloqueados al terminar: si algo los tapa, sale una copia encima que cierra todo y abre el menú */
(()=>{
const s=document.createElement("style");
s.textContent="#modal{z-index:100002!important}.toast{z-index:100003!important}#bAdmin2{position:fixed;z-index:100001;display:none;cursor:pointer}#bAdmin2 svg{width:26px;height:26px;fill:#fff;filter:drop-shadow(0 1px 4px #000)}";
document.head.appendChild(s);
const a=document.getElementById("bAdmin"),b=document.createElement("button");
b.type="button";b.id="bAdmin2";b.className="hb";b.setAttribute("aria-label","Administrar");b.innerHTML=a.innerHTML;document.body.appendChild(b);
const fin=()=>!!(S&&!creating&&S.br&&S.br.rounds[S.br.rounds.length-1][0]);
setInterval(()=>{
  b.style.display="none";   // se mide sin la copia puesta
  const r=a.getBoundingClientRect();
  if(!document.getElementById("telon")&&fin()&&isStaff()&&r.width>0&&document.getElementById("modal").style.display!=="flex"&&!a.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))){b.style.left=r.x+"px";b.style.top=r.y+"px";b.style.display="grid"}
},400);
b.onclick=()=>{
  const on=SFX.on;SFX.on=false;
  const pf=document.querySelector("#pf button");if(pf){pf.click();pf.click()}
  document.querySelector("#pz.on .go")?.click();
  SFX.on=on;
  document.getElementById("pz")?.classList.remove("on");
  ["gana","llave","tf"].forEach(id=>document.getElementById(id)?.remove());
  document.querySelectorAll(".fs").forEach(e=>e.remove());
  if(document.querySelector("#wn.on"))closeWinners();
  if(document.querySelector("#rv.on"))rvClose();
  closeStanding();document.getElementById("cro")?.classList.remove("on");
  b.style.display="none";openAdmin();
};
})();
