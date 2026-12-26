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
const suiza=()=>new Promise(ok=>{
  if(document.querySelector(".fsz"))return;
  const d=document.createElement("div");d.className="fs fsz";d.setAttribute("role","dialog");
  d.innerHTML="<small>Team Peaches</small><h1>Fase suiza</h1><p>Cinco rondas contra rivales con tu mismo récord. Con 3 victorias clasificas; con 3 derrotas quedas fuera.</p><button type=\"button\">Repartan las cartas</button>";
  for(let i=0;i<10;i++){const c=document.createElement("i");c.style.cssText=`--x:${(i-4.5)*10}vw;--g:${(i-4.5)*9}deg;--d:${.5+i*.08}s;background-image:url(cartas/dorso-${i%2?"azul":"rosa"}.png)`;d.appendChild(c)}
  d.querySelector("button").onclick=()=>{SFX.unlock();AU.play("portada-fase-suiza");d.remove();ok()};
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
#antes h2{margin:0;font:700 clamp(28px,6vw,52px) TCinzel,serif}#antes button{min-width:220px;padding:13px 30px;border-radius:99px;border:2px solid #ff2a85;background:transparent;color:#fff;font:700 17px TCinzel,serif;cursor:pointer}#antes .si{background:#ff2a85}#antes .no{position:absolute;left:12px;top:12px;min-width:0;width:40px;height:40px;padding:0;border:0;font:400 24px system-ui,sans-serif;opacity:.5}#antes .no:hover,#antes .no:focus-visible{opacity:1}#antes .no{position:absolute;left:12px;top:12px;min-width:0;width:40px;height:40px;padding:0;border:0;font:400 24px system-ui,sans-serif;opacity:.5}#antes .no:hover,#antes .no:focus-visible{opacity:1}
#gana::before{background:repeating-conic-gradient(#ff2a8555 0 7deg,transparent 7deg 18deg)!important}
#gana .foto{border-color:hsl(from var(--acc) h 100% 62%)!important;box-shadow:0 0 30px hsl(from var(--acc) h 100% 65%),0 0 100px hsl(from var(--acc) h 100% 55%)!important}
#gana h1{color:#fff4fa!important;text-shadow:0 0 8px #fff,0 0 22px #ff5fa8,0 0 55px #ff2a85!important}
#gana .corona{animation:gCae .8s 3.4s cubic-bezier(.3,1.6,.5,1) both,flota 1.8s 4.2s ease-in-out infinite alternate}
#gana u{position:fixed;width:8px;height:8px;border-radius:50%;background:#fff;box-shadow:0 0 12px 4px #ff5fa8;pointer-events:none;animation:brilla 1.6s ease-in-out infinite both;z-index:3}
@keyframes flota{to{translate:0 -14px}}@keyframes brilla{0%,100%{opacity:0;scale:.3}50%{opacity:1;scale:1}}`;
document.head.appendChild(s);

const igualar=()=>{const a=document.getElementById("ejCro"),b=document.getElementById("bPart");if(!a||!b)return;
  const c=getComputedStyle(a);["background","border","border-radius","color","font","letter-spacing","text-transform","box-shadow","outline"].forEach(k=>b.style.setProperty(k,c.getPropertyValue(k),"important"))};
setInterval(igualar,700);

new MutationObserver(()=>{const g=document.getElementById("gana");if(!g||g.querySelector("u"))return;
  for(let i=0;i<14;i++){const u=document.createElement("u"),a=i/14*6.283;
    u.style.cssText=`left:calc(50% + ${Math.cos(a)*(24+i%3*5)}vmin);top:calc(48% + ${Math.sin(a)*(24+i%3*5)}vmin);animation-delay:${2.8+i%5*.3}s`;g.appendChild(u)}
}).observe(document.body,{childList:true});
})();

/* Semifinales: «Tragedia épica» */
function tragedia(){
  document.getElementById("trag")?.remove();
  const gotas=(n,f)=>[...Array(n)].map((_,i)=>f(i)).join("");
  const d=document.createElement("div");d.id="trag";d.setAttribute("role","dialog");d.setAttribute("aria-label","Tragedia épica");
  d.innerHTML=`<style>
#trag{position:fixed;inset:0;z-index:99990;background:#0b0705;color:#e4d1aa;font-family:TCinzel,Georgia,serif;text-align:center;animation:tEntra 1.4s both}
#trag svg{position:absolute;inset:0;width:100%;height:100%}
#trag h2{position:absolute;left:0;right:0;top:3vh;margin:0;font-size:clamp(34px,8vmin,86px);text-shadow:0 4px 24px #000,0 0 40px #8e1f1f;animation:tSube 2s 1.6s both}
#trag p{position:absolute;left:0;right:0;bottom:11vh;margin:0;font-style:italic;color:#e0867c;font-size:clamp(17px,3vmin,30px);text-shadow:0 2px 10px #000;animation:tSube 1.6s 3s both}
#trag button{position:absolute;bottom:3vh;left:50%;translate:-50% 0;padding:11px 32px;border:1.5px solid #c99a58;border-radius:4px;background:#2a0d0ccc;color:#e4d1aa;font:700 16px TCinzel,Georgia,serif;cursor:pointer}
.cuervo{animation:tVuela 7s ease-in-out infinite alternate}.ala{transform-origin:600px 215px;animation:tAla .7s ease-in-out infinite alternate}
.hilo{stroke-dasharray:900;animation:tHilo 4s .8s both}.humo{animation:tHumo 3.5s ease-out infinite;stroke-dasharray:40 20}
.arena{stroke-dasharray:4 6;animation:tArena .6s linear infinite}.llama{animation:tApaga 4s 1s both}
.petalo{animation:tCae 9s linear infinite}
@keyframes tEntra{from{opacity:0}}@keyframes tSube{from{opacity:0;translate:0 24px}}@keyframes tVuela{from{translate:-70px 30px}to{translate:80px -25px}}
@keyframes tAla{to{transform:scaleY(-.35)}}@keyframes tHilo{from{stroke-dashoffset:900}}@keyframes tHumo{from{opacity:.7;translate:0 0}to{opacity:0;translate:12px -55px}}
@keyframes tArena{to{stroke-dashoffset:-20}}@keyframes tApaga{0%,60%{opacity:1}70%{opacity:.3}75%{opacity:.9}100%{opacity:0}}
@keyframes tCae{from{translate:0 -60px;rotate:0deg}to{translate:60px 760px;rotate:300deg}}
@media(prefers-reduced-motion:reduce){#trag *{animation:none!important}}</style>
<svg viewBox="0 0 1000 640" preserveAspectRatio="xMidYMid slice">
<defs><radialGradient id="tf" cx=".55" cy=".4" r=".75"><stop stop-color="#4d3723"/><stop offset="1" stop-color="#0b0705"/></radialGradient>
<linearGradient id="tc" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#4f4a44"/><stop offset=".55" stop-color="#8d7a5e"/><stop offset="1" stop-color="#d39a55"/></linearGradient>
<filter id="tg"><feTurbulence baseFrequency=".75" numOctaves="3"/><feColorMatrix values="0 0 0 0 .55 0 0 0 0 .4 0 0 0 0 .25 0 0 0 .55 0"/></filter></defs>
<rect width="1000" height="640" fill="url(#tf)"/>
<path d="M360 450V270a170 170 0 0 1 340 0v180Z" fill="url(#tc)" stroke="#3b2a1a" stroke-width="18"/>
<g fill="#b7a88c" opacity=".25"><ellipse cx="460" cy="190" rx="80" ry="22"/><ellipse cx="610" cy="265" rx="90" ry="18"/></g>
<circle cx="575" cy="380" r="30" fill="#ffd486"/><path d="M369 380H691V441H369Z" fill="#231f1d"/>
<path d="M535 392h80M548 406h55M562 420h28M390 400h40M640 425h35" stroke="#c99a58" stroke-width="3" opacity=".7"/>
<g class="cuervo" fill="#0a0606"><path d="M545 235l40-18q25-22 48-8l22 9-24 5q-12 26-50 20l-32 12 10-20Z"/><path class="ala" d="M580 218q-8-48-55-70q68 0 95 60Z"/></g>
<path d="M360 112q28 90-6 190t4 150h-34V110Z" fill="#5e1214"/><g fill="#9c2320"><circle cx="250" cy="432" r="17"/><path d="M236 446l-30 6 32 6M300 372h10v26q-5 8-10 0Z"/></g>
<g stroke="#8d6f43" stroke-width="4" fill="none"><path d="M90 230v-90q65-90 130 0v90ZM90 170h130M112 130v100M134 105v125M155 96v134M176 105v125M198 130v100M155 96V60"/><path d="M220 150l42 14v70l-42-8" stroke="#c99a58"/></g>
<path d="M0 450H360l-12 26H0Z" fill="#3a2414"/><path d="M700 470h300v24H710Z" fill="#3a2414"/>
<g stroke="#b08a55" stroke-width="7" fill="none"><path d="M120 300h120M120 450h120M135 300c0 48 37 55 37 75s-37 27-37 75M225 300c0 48-37 55-37 75s37 27 37 75"/></g>
<path d="M148 335h64q-10 24-32 38q-22-14-32-38ZM138 447q42-55 84 0Z" fill="#c99a58"/><path class="arena" d="M180 372v60" stroke="#e8c07a" stroke-width="3"/>
<path d="M285 450v-80q8-12 20-4t20 0v84Z" fill="#d8cbb0"/><path class="llama" d="M305 362q-18-18 0-42q16 24 0 42" fill="#ffb347"/><path class="humo" d="M305 325q-18-25 2-45t0-50" fill="none" stroke="#cfc6b8" stroke-width="3"/>
<g transform="translate(775 370) rotate(14)"><path d="M0 0q60-30 120 0q5 90-60 130Q-5 90 0 0Z" fill="#e6dcc6"/><path d="M18 42q17-15 34 0q-17 12-34 0M70 42q17-15 34 0q-17 12-34 0M38 96q22-20 44 0" fill="#1a100c"/><path d="M75-12L62 30l16 18-20 36" fill="none" stroke="#1a100c" stroke-width="4"/></g>
<g transform="translate(850 560) rotate(-62)" fill="#6a3b1c" stroke="#24140a" stroke-width="4"><path d="M0-70c40 0 45 40 24 60c30 15 45 85-24 85s-54-70-24-85c-21-20-16-60 24-60Z"/><path d="M-6-160h12v190h-12Z" fill="#1c0f08"/><path d="M-22 5q10 15 0 30M22 5q-10 15 0 30" fill="none"/></g>
${gotas(9,i=>`<path class="petalo" style="animation-delay:-${i*1.3}s;animation-duration:${8+i%3*2}s" d="M${60+i*105} 0q14 4 9 18q-14-2-9-18Z" fill="#8e1f1f"/>`)}
<rect width="1000" height="640" filter="url(#tg)" opacity=".35"/>
</svg><h2>Tragedia épica</h2><p>Semifinales: solo dos saldrán con vida de esta historia.</p><button type="button">Continuar</button>`;
  d.querySelector("button").onclick=()=>d.remove();
  document.body.appendChild(d);
}

/* sale una vez, cuando quedan definidos los cuatro semifinalistas */
;(()=>{const bp=brPick;brPick=function(r,i,s){const semi=()=>{const R=S&&S.br&&S.br.rounds;return R&&R.length>2&&R[R.length-3].every(x=>x.w)};
const antesEstaba=semi();bp(r,i,s);if(!antesEstaba&&semi()){SFX.chord();tragedia()}}})();

/* Cartas del sorteo: Fénix en la actividad 1, Naturaleza en la 2 (tomadas de cartas-para-staff) */
;(()=>{
const rep=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join("");
const flor=(x,y,r,c)=>`<g transform="translate(${x} ${y})">${rep(5,i=>`<ellipse cy="${-r}" rx="${r*.62}" ry="${r}" fill="${c}" transform="rotate(${i*72})"/>`)}<circle r="${r*.5}" fill="#ffd166"/></g>`;
function tema(t,c1,c2,lado){
 let d="";
 const id=t+lado+c2.slice(1),oro=`<linearGradient id="o${id}" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#8a5a22"/><stop offset=".3" stop-color="#fbe6b0"/><stop offset=".55" stop-color="#b8863b"/><stop offset=".8" stop-color="#fff1c9"/><stop offset="1" stop-color="#8a5a22"/></linearGradient>`,G=`url(#o${id})`;
 const marco=(f,h)=>`<path fill-rule="evenodd" fill="${f}" d="M0 0H400V570H0Z${h}"/>`;
 if(t=="fuego"){const h="M20 20V550H380V20Z";
  d=`<defs>${oro}</defs>`+marco("#1c0509",h)+`<path d="${h}" fill="none" stroke="${G}" stroke-width="3"/><rect x="9" y="9" width="382" height="552" rx="10" fill="none" stroke="${G}" stroke-width="1.2"/>`+rep(16,i=>`<circle class="late" style="animation-delay:-${(i*.37)%2}s;animation-duration:${1+i%3*.5}s" cx="${40+(i*97)%320}" cy="${540-(i*61)%230}" r="${1.5+i%3}" fill="#ffd9a0"/>`);}
 if(t=="flores") d=`<path d="M22 20C70 130 -12 250 30 360S10 500 40 555M378 20C330 130 412 250 370 360S390 500 360 555" fill="none" stroke="#3f8f52" stroke-width="7"/>`+rep(8,i=>`<ellipse cx="${i%2?372:28}" cy="${90+i*55}" rx="17" ry="7" fill="#6cc070" transform="rotate(${i%2?35:-35} ${i%2?372:28} ${90+i*55})"/>`)+[[34,34,24],[82,20,13],[20,88,14],[366,536,24],[318,550,13],[380,482,14],[368,34,16],[32,536,16]].map(([x,y,r],i)=>flor(x,y,r,i%2?"#ffa6c9":"#ff6fa8")).join("");
 if(t=="arco"){const h="M30 540V200C30 100 105 34 200 34S370 100 370 200V540Z";
  d=`<defs>${oro}</defs>`+marco(c2,h)+`<g fill="none" stroke="${G}"><path d="${h}" stroke-width="4"/><path d="M18 552V200C18 92 99 20 200 20S382 92 382 200V552Z" stroke-width="1.2"/></g><path fill="${G}" d="M200 4L207 27L230 34L207 41L200 64L193 41L170 34L193 27Z"/><path fill="${G}" d="M200 528l12 12-12 12-12-12z"/>`;}
 if(t=="espejos"){const h="M200 30C300 30 372 130 372 285S300 540 200 540S28 440 28 285S100 30 200 30Z",rizo="M14 100C14 44 44 14 100 14C62 24 52 40 54 58C62 46 78 48 76 60C72 76 40 70 40 50C26 62 20 78 14 100Z";
  d=`<defs>${oro}<radialGradient id="v${id}" cx=".5" cy=".5" r=".62"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#12000a" stop-opacity=".85"/></radialGradient></defs><rect width="400" height="570" fill="url(#v${id})"/>`+marco(c2,h)+`<g fill="none" stroke="${G}"><path d="${h}" stroke-width="5"/><ellipse cx="200" cy="285" rx="181" ry="264" stroke-width="1"/><ellipse cx="200" cy="285" rx="164" ry="247" stroke-width="1" opacity=".7"/><rect x="7" y="7" width="386" height="556" rx="12" stroke-width="1.5"/></g>`+["","translate(400 0) scale(-1 1)","translate(0 570) scale(1 -1)","translate(400 570) scale(-1 -1)"].map(x=>`<path transform="${x}" fill="${G}" d="${rizo}"/>`).join("")+`<path fill="${G}" d="M200 6C206 24 220 27 244 30C220 36 208 40 200 58C192 40 180 36 156 30C180 27 194 24 200 6ZM200 516L212 540L200 564L188 540Z"/><circle cx="200" cy="31" r="7" fill="#d8174f"/><path class="late" d="M62 215Q84 112 160 62" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none"/>`;}
 if(t=="lluvia") d=`<path fill-rule="evenodd" fill="#f4f0ea" d="M0 0H400V570H0ZM22 22V492H378V22Z"/><g transform="rotate(-6 70 14)"><rect x="135" y="-4" width="120" height="34" fill="#f3d9a4" opacity=".85"/></g><svg x="22" y="22" width="356" height="470" viewBox="0 0 356 470" overflow="hidden">`+rep(34,i=>`<line class="gota" style="animation-delay:-${(i*.37)%.9}s;animation-duration:${.7+i%4*.12}s" x1="${(i*53)%420}" y1="${(i*97)%420}" x2="${(i*53)%420-5}" y2="${(i*97)%420+34}" stroke="#cfe2ff" stroke-width="2" opacity=".75"/>`)+`</svg><path d="M200 548C170 530 176 506 200 520C224 506 230 530 200 548Z" fill="#ff4e9b"/><path d="M203 515L194 527L205 533L197 546" fill="none" stroke="#f4f0ea" stroke-width="3"/>`;
 if(t=="final") d=`<rect x="12" y="12" width="376" height="546" rx="16" fill="none" stroke="#d99a1e" stroke-width="12"/><rect x="24" y="24" width="352" height="522" rx="9" fill="none" stroke="#fff3b8" stroke-width="3"/><path class="corona" d="M132 68L122 12L167 38L200 0L233 38L278 12L268 68Z" fill="#ffcf4a" stroke="#8a5a12" stroke-width="4"/><circle class="corona" cx="200" cy="44" r="8" fill="#e0206a"/>`+rep(14,i=>{const s=i%2,k=i>>1,x=s?368-k*17:32+k*17,y=420+k*20;return `<ellipse cx="${x}" cy="${y}" rx="22" ry="9" fill="#ffcf4a" stroke="#8a5a12" stroke-width="2" transform="rotate(${s?-50:50} ${x} ${y})"/>`})+[[60,110],[345,170],[55,300],[340,360]].map(([x,y],i)=>`<path class="late" style="animation-delay:-${i*.6}s" d="M${x} ${y-18}L${x+4} ${y-4}L${x+18} ${y}L${x+4} ${y+4}L${x} ${y+18}L${x-4} ${y+4}L${x-18} ${y}L${x-4} ${y-4}Z" fill="#fff"/>`).join("");
 return d&&`<svg class="tema" data-t="${t}" viewBox="0 0 400 570" preserveAspectRatio="none" aria-hidden="true">${d}</svg>`;
}
/* mismo extractor de color del test vocal (rango-piano.js) */
const s=document.createElement("style");
s.textContent=`.ct{position:absolute;inset:0;pointer-events:none;z-index:2}.ct>svg{position:absolute;inset:0;width:100%;height:100%}.bj-ft .bj-nm{z-index:3}
.ct i{position:absolute;bottom:4%;width:6px;height:6px;border-radius:50%;background:#ffe2a8;box-shadow:0 0 8px 2px #ff7a2a;opacity:0;animation:brasa 3s ease-out infinite}
@keyframes brasa{15%{opacity:1}to{opacity:0;translate:var(--x) -200px;scale:.3}}`;
document.head.appendChild(s);
const vestirCartas=()=>{const rv=document.getElementById("rv");if(!rv)return;
  const t={t1:"fuego",t2:"flores"}[rv.dataset.t]||"";
  rv.querySelectorAll(".bj-ft").forEach((f,k)=>{if((f.dataset.ct||"")===t)return;f.querySelector(".ct")?.remove();f.dataset.ct=t;if(!t)return;
    const l=k%2,col=t==="fuego"?[["#f3c98b","#4a0b14"],["#e9b3a0","#2c0a33"]][l]:[["#ffe0ee","#e0558f"],["#e6f7d4","#4d9a5a"]][l];
    const d=document.createElement("div");d.className="ct";
    d.innerHTML=tema(t,col[0],col[1],l)+(t==="fuego"?rep(12,i=>`<i style="left:${8+i*7.3}%;--x:${(i%5-2)*12}px;animation-delay:-${i*.37}s"></i>`):"");
    f.appendChild(d)})};
new MutationObserver(vestirCartas).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:["data-t"]});
})();

/* «<» en todas las pantallas, para poder salir sin quedarse bloqueado */
;(()=>{
let salir=false;
const s=document.createElement("style");
s.textContent=`.atras{position:fixed!important;left:12px!important;top:12px!important;right:auto!important;bottom:auto!important;translate:none!important;z-index:100001!important;width:40px!important;min-width:0!important;height:40px!important;margin:0!important;padding:0!important;border:0!important;border-radius:50%!important;background:#0006!important;box-shadow:none!important;clip-path:none!important;color:#fff!important;font:400 24px/40px system-ui,sans-serif!important;cursor:pointer;opacity:.6;animation:none!important}.atras:hover,.atras:focus-visible{opacity:1}`;
document.head.appendChild(s);
const rs=rvShow;rvShow=function(){if(!salir)rs()};
const o1=openReveal;openReveal=function(...a){salir=false;o1.apply(this,a)};
const o2=openRevealNext;openRevealNext=function(...a){salir=false;o2.apply(this,a)};
const poner=()=>document.querySelectorAll(".fs,#pz.on,#gana,#llave,#trag,#wn.on").forEach(el=>{
  if(el.querySelector(":scope>.atras"))return;
  const b=document.createElement("button");b.type="button";b.className="atras";b.textContent="<";b.setAttribute("aria-label","Atrás");
  b.onclick=e=>{e.stopPropagation();
    if(el.id==="pz"){salir=true;el.querySelector(".go")?.click()}
    else if(el.id==="wn")closeWinners();
    else el.remove()};
  el.appendChild(b)});
new MutationObserver(poner).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:["class"]});
})();
