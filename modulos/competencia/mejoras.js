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
.part .fichas{--u:1.5px;display:grid;grid-template-columns:repeat(auto-fill,minmax(calc(var(--u)*80),1fr));gap:18px 6px;width:min(1500px,96%);margin:14px auto}
.part .fichas .pc{opacity:1;min-width:0}
.part .ficha{width:calc(var(--u)*56);aspect-ratio:1;border-radius:50%;display:block;box-sizing:border-box;padding:calc(var(--u)*2.5);background:repeating-conic-gradient(var(--c) 0 22deg,var(--k) 22deg 36deg,var(--c) 36deg 45deg);box-shadow:0 0 0 1px rgba(255,255,255,.22),0 calc(var(--u)*2) 0 rgba(0,0,0,.4)}
.part .ficha img{width:100%;height:100%;box-sizing:border-box;border-radius:50%;object-fit:cover;background:#1a1020;border:2px solid #180E1D}
.part>button{position:sticky;bottom:calc(16px + env(safe-area-inset-bottom,0px));margin:auto 0 calc(16px + env(safe-area-inset-bottom,0px))}
@media (max-width:700px){
  #rail #dots{order:-1;flex:1 0 100%}
  #rail #bPart,#rail #bFinal{flex:1 1 0;min-width:0;min-height:44px}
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
  if((S&&++n>1)||++n>16){clearInterval(espera);abrir()}},150);

/* cambio de diseño con fundido */
new MutationObserver(()=>["esc","fx"].forEach(id=>document.getElementById(id)?.animate([{opacity:0},{opacity:1}],700))).observe(document.body,{attributes:true,attributeFilter:["data-t"]});

/* sin archivo de portada: suena el acorde de antes */
const play=AU.play.bind(AU);
AU.play=k=>{const ok=play(k);if(!ok&&/^(portada|actividad)-/.test(k)&&SFX.on){SFX.chime();SFX.chord()}return ok};

/* fase suiza: portada propia, antes de la primera actividad */
let ultima=0;
const suiza=()=>new Promise(ok=>{
  if(Date.now()-ultima<600000)return ok();
  const d=document.createElement("div");d.className="fs fsz";d.setAttribute("role","dialog");
  d.innerHTML="<small>Team Peaches</small><h1>Fase suiza</h1><p>Cinco rondas contra rivales con tu mismo récord. Con 3 victorias clasificas; con 3 derrotas quedas fuera.</p><button type=\"button\">Repartan las cartas</button>";
  for(let i=0;i<10;i++){const c=document.createElement("i");c.style.cssText=`--x:${(i-4.5)*10}vw;--g:${(i-4.5)*9}deg;--d:${.5+i*.08}s;background-image:url(cartas/dorso-${i%2?"azul":"rosa"}.png)`;d.appendChild(c)}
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
    b.onclick=()=>{if(!S)return;const d=document.createElement("div");d.className="fs part";d.innerHTML=`<small>Team Peaches</small><h2>Participantes</h2><div class="fichas">${S.pl.map(x=>`<div class="pc on"><span class="ficha">${avatar(x)}</span><b>${esc(x.n)}</b><span class="bdg">${badges(x)}</span></div>`).join("")}</div><button type="button">Volver</button>`;d.querySelector("button").onclick=()=>d.remove();document.body.appendChild(d)};
    const e=getComputedStyle(ll);["backgroundColor","backgroundImage","color","border","borderRadius","padding","font","letterSpacing","textTransform","clipPath"].forEach(k=>b.style[k]=e[k]);b.style.alignSelf="center";b.style.opacity="1";
    rail.prepend(b);
    rail.style.justifyContent="space-between"};
  new MutationObserver(poner).observe(rail,{childList:true,subtree:true});poner();
}
})();

/* Los tres puntitos abren el menú aunque algo invisible los tape */
(()=>{
const s=document.createElement("style");
s.textContent="#modal{z-index:100002!important}.toast{z-index:100003!important}";
document.head.appendChild(s);
const a=document.getElementById("bAdmin"),modal=document.getElementById("modal");
const abrirMenu=()=>{try{openAdmin()}catch(e){toast("No se pudo abrir el menú: "+e.message,9000)}};
a.onclick=abrirMenu;
addEventListener("click",ev=>{
  const r=a.getBoundingClientRect(),x=ev.clientX,y=ev.clientY;
  if(!r.width||!isStaff()||x<r.left||x>r.right||y<r.top||y>r.bottom)return;
  // si el toque llegó al botón o a otro control visible, no se intercepta
  if(a.contains(ev.target)||ev.target.closest("button,a,input,select,label")||modal.style.display==="flex"||document.getElementById("telon"))return;
  ev.stopPropagation();ev.preventDefault();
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
  abrirMenu();
},true);
})();

/* Fotos mejoradas (temporal): si existe fotosMejoradas/<Nombre>.jpg se muestra en lugar de la de Smule.
   Solo cambia lo que se ve; el torneo guardado conserva sus enlaces. Para quitarlo, borrar este bloque. */
(()=>{
const mapa=new Map(),probados=new Set();
const poner=img=>{const n=mapa.get(img.getAttribute("src"));if(n)img.setAttribute("src",n)};
const barrer=raiz=>{if(raiz.tagName==="IMG")poner(raiz);raiz.querySelectorAll?.("img").forEach(poner)};
new MutationObserver(cambios=>cambios.forEach(c=>c.type==="attributes"?poner(c.target):c.addedNodes.forEach(barrer)))
  .observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:["src"]});
const revisar=()=>{
  const gente=[...(typeof P!=="undefined"&&P||[]),...(S&&S.pl||[])];
  gente.forEach(p=>{
    if(!p.n||!p.img||p.img===LOGO||probados.has(p.n+"|"+p.img))return;
    probados.add(p.n+"|"+p.img);
    const archivo=p.n.trim().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^\w.-]+/g,"_");
    const url="../../fotosMejoradas/"+encodeURIComponent(archivo)+".jpg",prueba=new Image();
    prueba.onload=()=>{mapa.set(p.img,url);barrer(document.body)};
    prueba.src=url;
  });
};
revisar();setInterval(revisar,1000);
})();

/* Cronograma: mientras se arma un torneo nuevo, todas las actividades van ocultas */
if(typeof pzN==="function")pzN=()=>S&&!creating?S.rounds.length:0;

/* Animación de la portada de Fase suiza y enfoque de una pareja al tocar su VS */
(()=>{
const st=document.createElement("style");
st.textContent=`
.fsz{overflow:hidden;isolation:isolate}
.fsz>small{animation:fsSube .6s both}
.fsz>h1{background:linear-gradient(100deg,#ffd98a 40%,#fff 50%,#ffd98a 60%) 0 0/250% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;animation:fsGolpe .8s .25s cubic-bezier(.2,1.6,.4,1) both,fsBrillo 2.8s 1s linear infinite}
.fsz>p{animation:fsSube .6s .9s both}.fsz>button{animation:fsSube .6s 1.4s both}
.fsz>i{position:absolute;z-index:-1;left:calc(50% - 45px);bottom:-20px;width:90px;height:132px;background-size:cover;border-radius:8px;opacity:.55;animation:fsCarta .9s var(--d) cubic-bezier(.2,.9,.3,1.1) both}
@keyframes fsSube{from{opacity:0;transform:translateY(24px)}}
@keyframes fsGolpe{from{opacity:0;transform:scale(2.4)}}
@keyframes fsBrillo{from{background-position:120% 0}to{background-position:-30% 0}}
@keyframes fsCarta{from{opacity:0;transform:translateY(60vh) rotate(0)}to{transform:translateX(var(--x)) rotate(var(--g))}}
#matches .m .vs{cursor:pointer}
#duelo{position:fixed;inset:0;z-index:900;display:flex;align-items:center;justify-content:center;gap:4vw;padding:16px;background:radial-gradient(circle,#5a0f3cee,#08030af5 70%);backdrop-filter:blur(6px);color:#fff;font-family:TCinzel,Georgia,serif;animation:fsAparece .3s both}
#duelo .j{display:flex;flex-direction:column;align-items:center;gap:12px;min-width:0;text-align:center;font-size:clamp(18px,3vw,34px);animation:fsIzq .6s cubic-bezier(.2,1.4,.4,1) both}
#duelo .j.d{animation-name:fsDer}
#duelo img{width:min(30vw,42vh);aspect-ratio:1;border-radius:50%;object-fit:cover;border:5px solid #ffd166;box-shadow:0 0 50px #ff4f9a}
#duelo .c{display:flex;flex-direction:column;align-items:center;gap:18px;font-size:clamp(30px,6vw,70px);font-style:italic;animation:fsGolpe .6s .35s both}
#duelo button{border:2px solid #ffd166;background:#c8104e;color:#fff;border-radius:50%;cursor:pointer}
#duelo .play{width:68px;height:68px;font-size:26px}
#duelo .x{position:absolute;top:calc(14px + env(safe-area-inset-top,0px));right:14px;width:42px;height:42px;font-size:20px}
#duelo .j{cursor:pointer}
#duelo button.act{border-radius:999px;padding:8px 16px;font:700 14px TCinzel,Georgia,serif;font-style:normal}
#duelo .rep{display:none}
#duelo.con{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,2.4fr) minmax(0,1fr);align-content:center;overflow:auto}
#duelo.con .c{display:none}
#duelo.con .j{grid-row:1;grid-column:1;opacity:.45}#duelo.con .j.d{grid-column:3}#duelo.con .j.sel{opacity:1}
#duelo.con img{width:min(18vw,30vh)}
#duelo.con .rep{display:flex;grid-row:1;grid-column:2;flex-direction:column;align-items:center;gap:10px;text-align:center}
#duelo .rep h3{margin:0;font-size:26px}
#duelo .rep iframe{width:100%;height:min(62vh,420px);border:0;border-radius:14px;background:#000}
#duelo .rep audio,#duelo .rep video{width:100%;max-height:60vh}
#duelo .rep a{color:#ffd166;font-size:14px}
@media (max-width:700px){
  #duelo.con{grid-template-columns:1fr 1fr;align-content:start;padding-top:64px}
  #duelo.con .j,#duelo.con .j.d{grid-row:1;font-size:16px}#duelo.con .j.d{grid-column:2}
  #duelo.con .rep{grid-row:2;grid-column:1/-1}
}
@keyframes fsAparece{from{opacity:0}}
@keyframes fsIzq{from{opacity:0;transform:translateX(-40vw)}}
@keyframes fsDer{from{opacity:0;transform:translateX(40vw)}}
@media (prefers-reduced-motion:reduce){.fsz *,#duelo,#duelo *{animation:none!important}}`;
document.head.appendChild(st);
const cerrar=()=>document.getElementById("duelo")?.remove();
/* Entrega de una persona en una actividad (hoja Entregas, que ya tiene cargada el Hub) */
const igual=t=>String(t||"").trim().toLowerCase();
const entregaDe=(p,idAct)=>{
  let lista=[];try{lista=window.parent.eval("(DB&&DB.entregas)||[]")}catch(e){}
  const mias=lista.filter(e=>String(e.idActividad)===String(idAct)&&e.linkGrabacion&&
    (String(e.idMiembro||"").split(",").map(x=>x.trim()).includes(String(p.id))||igual(e.nombreUsuario)===igual(p.n)));
  const u=mias.length?String(mias[mias.length-1].linkGrabacion).trim():"";
  return /^https?:\/\//i.test(u)?u:"";
};
const fuente=u=>{
  let m;
  if(/\.(mp3|m4a|aac|wav|ogg|oga|opus|flac)(\?|#|$)/i.test(u))return["audio",u];
  if(/\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(u))return["video",u];
  if(m=u.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/))([\w-]{11})/))return["yt","https://www.youtube.com/embed/"+m[1]+"?autoplay=1&playsinline=1&rel=0"];
  if(/soundcloud\.com/i.test(u))return["sc","https://w.soundcloud.com/player/?auto_play=true&visual=true&url="+encodeURIComponent(u)];
  if(/drive\.google\.com/i.test(u)&&(m=u.match(/\/file\/d\/([\w-]+)/)||u.match(/[?&]id=([\w-]+)/)))return["drive","https://drive.google.com/file/d/"+m[1]+"/preview"];
  if(m=u.match(/bandlab\.com\/(?:post|track|revisions?)\/([\w-]+)/))return["bandlab","https://www.bandlab.com/embed/?id="+m[1]];
  if(m=u.match(/smule\.com\/(?:c|sing-recording|recording\/[^\/?#]+)\/(\d+_\d+)/i))return["smule","https://www.smule.com/sing-recording/"+m[1]+"/frame/box"];
  return["otro",""];
};
document.getElementById("matches").addEventListener("click",ev=>{
  const vs=ev.target.closest(".vs");if(!vs||!S)return;
  const i=[...document.querySelectorAll("#matches .m")].indexOf(vs.closest(".m")),m=S.rounds[S.view]?.matches[i];if(!m)return;
  cerrar();
  const d=document.createElement("div");d.id="duelo";d.setAttribute("role","dialog");
  const lado=(p,c)=>`<div class="j ${c}">${avatar(p)}<b>${esc(p.n)}</b></div>`;
  d.innerHTML=`${lado(m.a,"")}<div class="c">VS<button type="button" class="play" aria-label="Escuchar entregas" title="Escuchar entregas">▶</button><button type="button" class="act">Ver actividad</button></div>${lado(m.b,"d")}<div class="rep"></div><button type="button" class="x" aria-label="Cerrar">✕</button>`;
  const dos=[m.a,m.b],caja=d.querySelector(".rep");
  const tocar=n=>{
    const a=temaDe(faseActual());
    if(!a)return toast("Esta ronda todavía no tiene actividad asignada");
    d.classList.add("con");
    d.querySelectorAll(".j").forEach((j,k)=>j.classList.toggle("sel",k===n));
    const url=entregaDe(dos[n],a.id);
    caja.innerHTML=`<small>${esc(a.titulo||"")}</small><h3>${esc(dos[n].n)}</h3>`;
    if(!url){caja.insertAdjacentHTML("beforeend","<p>Todavía no hay entrega con enlace.</p>");return}
    const [tipo,src]=fuente(url),e=document.createElement(tipo==="audio"||tipo==="video"?tipo:"iframe");
    e.src=src;
    if(e.tagName==="IFRAME"){e.allow="autoplay; encrypted-media; fullscreen";e.title="Entrega de "+dos[n].n}
    else{e.controls=e.autoplay=true;e.onended=()=>{if(n===0)tocar(1)}}
    if(tipo!=="otro")caja.appendChild(e);
    const l=document.createElement("a");l.href=url;l.target="_blank";l.rel="noopener";l.textContent="Abrir en otra pestaña";caja.appendChild(l);
  };
  d.onclick=e=>{
    if(e.target===d||e.target.closest(".x"))return cerrar();
    if(e.target.closest(".play"))return tocar(0);
    if(e.target.closest(".act")){if(!temaDe(faseActual()))return toast("Esta ronda todavía no tiene actividad asignada");cerrar();return portadaActividad(faseActual())}
    const j=e.target.closest(".j");if(j)tocar(j.classList.contains("d")?1:0);
  };
  document.body.appendChild(d);
});
addEventListener("keydown",e=>{if(e.key==="Escape")cerrar()});
})();

;{const s=document.createElement("style");/* la línea de rondas queda centrada aunque aparezca «Cerrar ronda» */
s.textContent="@media(min-width:1000px){#rail{position:relative}#rail #dots{position:absolute;left:50%;transform:translateX(-50%);width:min(560px,40vw)}#rail #bPart{margin-right:auto}}";document.head.appendChild(s)}
;{const s=document.createElement("style");/* «Nuevo torneo» con el fondo de palos del Cronograma */
const q='body:has(#vSetup:not([style*="none"]))';
s.textContent=`html:has(#vSetup:not([style*="none"])),${q}{background:url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20width%3D%2796%27%20height%3D%27192%27%3E%3Cg%20fill%3D%27%23ff4d7a%27%20fill-opacity%3D%27.09%27%3E%3Cg%20transform%3D%27translate%2822%2022%29%27%3E%3Cpath%20d%3D%27M0-11C3-6%2010-3%2010%203C10%208%204%209%201%205L3%2011H-3L-1%205C-4%209-10%208-10%203C-10-3-3-6%200-11Z%27/%3E%3C/g%3E%3Cg%20transform%3D%27translate%2872%2073%29%27%3E%3Cpath%20d%3D%27M0%2011C-3%207-10%203-10-3C-10-10-2-11%200-5C2-11%2010-10%2010-3C10%203%203%207%200%2011Z%27/%3E%3C/g%3E%3Cg%20transform%3D%27translate%2822%20118%29%27%3E%3Cpath%20d%3D%27M0-11L9%200L0%2011L-9%200Z%27/%3E%3C/g%3E%3Cg%20transform%3D%27translate%2872%20169%29%27%3E%3Cpath%20d%3D%27M0-11a5%205%200%200%201%203.500%208.500a5%205%200%201%201-2.500%206L3%2011H-3L-1%203.500a5%205%200%201%201-2.500-6A5%205%200%200%201%200-11Z%27/%3E%3C/g%3E%3C/g%3E%3C/svg%3E") #160509!important}${q}::before,${q}::after,${q} #esc,${q} #fx{display:none!important}`;document.head.appendChild(s)}

/* v6.11: confirmar antes de animar, participantes, flor de ronda 2 y aura de quien gana */
;(()=>{
const s=document.createElement("style");
s.textContent=`[data-t=t2] .chip::before{display:none!important}
#antes{position:fixed;inset:0;z-index:99998;display:grid;place-content:center;justify-items:center;gap:14px;text-align:center;padding:20px;background:radial-gradient(circle at 50% 40%,#4a0c2b,#14040b 70%);color:#fff}
#antes h2{margin:0;font:700 clamp(28px,6vw,52px) TCinzel,serif}#antes button{min-width:220px;padding:13px 30px;border-radius:99px;border:2px solid #ff2a85;background:transparent;color:#fff;font:700 17px TCinzel,serif;cursor:pointer}#antes .si{background:#ff2a85}
#gana::before{background:repeating-conic-gradient(#ff2a8555 0 7deg,transparent 7deg 18deg)!important}
#gana .foto{border-color:hsl(from var(--acc) h 100% 62%)!important;box-shadow:0 0 30px hsl(from var(--acc) h 100% 65%),0 0 100px hsl(from var(--acc) h 100% 55%)!important}
#gana h1{color:#fff4fa!important;text-shadow:0 0 8px #fff,0 0 22px #ff5fa8,0 0 55px #ff2a85!important}
#gana .corona{animation:gCae .8s 3.4s cubic-bezier(.3,1.6,.5,1) both,flota 1.8s 4.2s ease-in-out infinite alternate}
#gana u{position:fixed;width:8px;height:8px;border-radius:50%;background:#fff;box-shadow:0 0 12px 4px #ff5fa8;pointer-events:none;animation:brilla 1.6s ease-in-out infinite both;z-index:3}
@keyframes flota{to{translate:0 -14px}}@keyframes brilla{0%,100%{opacity:0;scale:.3}50%{opacity:1;scale:1}}`;
document.head.appendChild(s);

const antes=(titulo,ok)=>{if(document.getElementById("antes"))return;
  const d=document.createElement("div");d.id="antes";d.setAttribute("role","dialog");
  d.innerHTML=`<h2>${titulo}</h2><button class="si" type="button">Revelar</button><button type="button">Volver</button>`;
  const [si,no]=d.querySelectorAll("button");si.onclick=()=>{d.remove();ok()};no.onclick=()=>d.remove();
  document.body.appendChild(d);si.focus()};

const o1=openReveal;openReveal=function(pl,name){antes("Sorteo de la primera ronda",()=>o1(pl,name))};
const o2=openRevealNext;openRevealNext=function(rd,n){antes("Sorteo de la ronda "+n,()=>o2(rd,n))};
const c0=closeRound;closeRound=function(){const i=S?S.rounds.length-1:-1;
  if(!isStaff()||!S||!roundDone(S.rounds[i])||isClosed(i))return;antes("Ganadores de la ronda "+(i+1),c0)};
let vista=0;
[["wnGo",()=>S&&S.br],["bFinal",()=>S&&S.br&&isClosed(S.rounds.length-1)]].forEach(([id,toca])=>{
  const b=document.getElementById(id);if(!b)return;const f=b.onclick;
  b.onclick=e=>{if(!vista&&toca())antes("Llave final",()=>{vista=1;f.call(b,e)});else f.call(b,e)}});
const bp=brPick;brPick=function(r,i,p){const R=S&&S.br&&S.br.rounds,m=R&&R[r]&&R[r][i];
  if(isStaff()&&m&&r===R.length-1&&m.w!==(p?m.b:m.a))antes("El gran ganador",()=>bp(r,i,p));else bp(r,i,p)};

const igualar=()=>{const a=document.getElementById("ejCro"),b=document.getElementById("bPart");if(!a||!b)return;
  const c=getComputedStyle(a);["background","border","border-radius","color","font","letter-spacing","text-transform","box-shadow","outline"].forEach(k=>b.style.setProperty(k,c.getPropertyValue(k),"important"))};
setInterval(igualar,700);

new MutationObserver(()=>{const g=document.getElementById("gana");if(!g||g.querySelector("u"))return;
  for(let i=0;i<14;i++){const u=document.createElement("u"),a=i/14*6.283;
    u.style.cssText=`left:calc(50% + ${Math.cos(a)*(24+i%3*5)}vmin);top:calc(48% + ${Math.sin(a)*(24+i%3*5)}vmin);animation-delay:${2.8+i%5*.3}s`;g.appendChild(u)}
}).observe(document.body,{childList:true});
})();
