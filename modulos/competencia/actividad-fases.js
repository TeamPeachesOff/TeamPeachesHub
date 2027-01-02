/* La actividad de cada fase: nombre, portada, texto y fechas salen de la actividad asignada.
   Una sola caja de texto (la descripción). Nada de una secreta llega a los miembros salvo sus fechas. */
const ICO_SX=(()=>{const s=d=>`<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  return{lapiz:s('<path d="M4 20l1-5L16 4l4 4L9 19z M14 6l4 4"/>'),basura:s('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>'),
    enviar:s('<path d="M21 3L10 14M21 3l-7 18-4-7-7-4z"/>'),foto:s('<path d="M4 5h16v14H4z M4 16l5-5 4 4 3-3 4 4"/><circle cx="15.5" cy="9" r="1"/>')}})();
/* las imágenes del repo vienen con ruta relativa a la app, no a esta carpeta */
function urlImg(u){u=String(u||"").trim();return !u?"":/^(https?:|data:|blob:)/i.test(u)?u:"../../"+u.replace(/^\.?\//,"")}
/* cruce de la llave que toca jugar (0 = el primero); -1 si no hay llave o ya se llegó a la final */
function cruceActual(){const R=S&&S.br&&S.br.rounds;if(!R)return -1;let i=window.brCerradas?brCerradas():0;return i>=R.length-1?-1:i}
const claveCruce=i=>"ll"+Math.min(i+1,3);
let cruceVisto=null;   // «Ver presentación» de un cruce ya jugado
function nombreFase(k){
  if(k[0]==="r")return "Ronda "+k.slice(1);
  if(k[0]!=="l")return "Gran final";
  const c=cruceActual(),i=c>=0&&claveCruce(c)===k?c:+k.slice(2)-1,R=S&&S.br&&S.br.rounds;
  return R&&R[i]?rname(R[i].length):"Llave final";
}
const textoAct=a=>esc(a&&a.descripcion||"").replace(/\*\*([^*\n]+?)\*\*/g,"<b>$1</b>");
function cuandoSale(v){
  const t=v?Date.parse(String(v).replace(" ","T").slice(0,16)+":00-06:00"):NaN;
  return isNaN(t)?"Se publica cuando tú decidas":"Se publica el "+new Date(t).toLocaleString("es",{day:"numeric",month:"long",hour:"numeric",minute:"2-digit",hour12:true,timeZone:"America/Costa_Rica"});
}

/* Fechas: S.fa[ronda] = [inicio, fin, revelación]. Es lo único de una secreta que viaja a los miembros. */
let secretasListas=false;
const dia=v=>/^\d{4}-\d\d-\d\d/.test(String(v||""))?String(v).slice(0,10):"";
function sincronizarFechas(cambiada){
  if(!isStaff()||!S)return false;
  const fa={...(S.fa||{})},todas=actividades().concat(secretas);
  for(let i=0;i<5;i++){
    const id=S.temas&&S.temas["r"+(i+1)],a=id&&todas.find(x=>String(x.id)===String(id));
    if(a){
      const ini=dia(a.fechaInicio),fin=dia(a.fechaFin),rev=dia(a.publicarEn)||ini;
      if(ini||fin||rev)fa[i]=[ini,fin,rev];else delete fa[i];
    }else if(!id||cambiada==="r"+(i+1))delete fa[i];
  }
  if(JSON.stringify(fa)===JSON.stringify(S.fa||{}))return false;
  S.fa=fa;return true;
}
(()=>{
  let pidiendo=false;
  const listar=async()=>{
    if(pidiendo||secretasListas||!isStaff())return;pidiendo=true;
    const r=await call({action:"proximas",op:"listar"});
    pidiendo=false;
    if(r.ok){secretas=r.items||[];secretasListas=true;refresh()}
  };
  const cargar=cargarSecretas;
  cargarSecretas=async()=>{const ok=await cargar();if(ok){secretasListas=true;if(sincronizarFechas())markDirty()}return ok};
  const r0=refresh;
  refresh=function(){
    if(secretasListas&&S&&!creating&&sincronizarFechas())markDirty();
    r0.apply(this,arguments);
    if(S)listar();
  };
})();

/* Solo la «Indicación:» (la misma marca que resalta la app): el resto de esa línea o, si va sola, el párrafo que sigue */
const indicacion=a=>{const m=String(a&&a.descripcion||"").match(/Indicaci[oó]n(?:es)?[ \t*]*:([^\n]*)((?:\s*\n(?:[^\n]*\S[^\n]*(?:\n|$))+)?)/i);if(!m)return "";
  let t=m[1].replace(/^[\s*]+$/,"").trim()||m[2].trim();if((t.match(/\*\*/g)||[]).length%2)t=t.replace(/^\*\*|\*\*$/,"");return t};
/* Presentación: portada elegida (1:1) y un solo texto, sin rótulos */
(()=>{
  const fase=k=>({t1:"r1",t2:"r2",t3:"r3",t4:"r4",tr:"r5",acapella:"g1",doblaje:"g2",final:"g1"}[k]||(k==="t5"?claveCruce(cruceVisto??Math.max(0,cruceActual())):""));
  const m=mostrar;
  mostrar=function(k){
    const f=fase(k),a=f&&temaDe(f),R=S&&S.br&&S.br.rounds,i=k==="t5"?cruceVisto??cruceActual():-1;
        if(TEMAS[k]&&f){const e=R&&R[i]?rname(R[i].length):nombreFase(f),n=a?a.titulo:e;Object.assign(TEMAS[k],{title:n,corto:n,badge:a?e:""})}
    if(a&&(k==="acapella"||k==="doblaje"))try{   // ya presentada: que la portada automática no la repita
      const P="tph_comp_portadas",v=JSON.parse(localStorage.getItem(P))||[];localStorage.setItem(P,JSON.stringify(v.concat([S.id,f,a.id,a.titulo].join("|")).slice(-60)))}catch(e){}
    const p=m(k),el=document.getElementById("pz"),inf=el&&el.querySelector(".inf");
    if(inf){
      inf.querySelectorAll(":scope>div").forEach(d=>d.remove());
      const ind=indicacion(a);if(ind)inf.querySelector(".go").insertAdjacentHTML("beforebegin",`<p class="unico">${textoAct({descripcion:ind})}</p>`);
      const art=el.querySelector(".cov .art"),u=a&&urlImg(a.imagenUrl);
      if(u&&art){const dibujo=art.innerHTML;art.innerHTML=`<img src="${esc(u)}" alt="">`;art.firstChild.onerror=()=>{art.innerHTML=dibujo}}
    }
    return p;
  };
  for(const [k,t] of Object.entries(TEMAS))t.corto=t.title={t1:"Ronda 1",t2:"Ronda 2",t3:"Ronda 3",t4:"Ronda 4",tr:"Ronda 5",t5:"Llave final",llave:"Llave final",final:"Gran final",acapella:"Gran final 1",doblaje:"Gran final 2"}[k]||"Torneo Peaches";
  for(const t of Object.values(TEMAS))t.badge="";
})();

/* Cronograma: aquí vive todo lo de la actividad */
(()=>{
  const fechaLarga=s=>new Date(s+"T12:00").toLocaleDateString("es",{weekday:"long",day:"numeric",month:"long"});
  const fechaCorta=s=>s?new Date(s+"T12:00").toLocaleDateString("es",{day:"numeric",month:"short"}):"por confirmar";
  const abre=$("ejCro").onclick;
  $("ejCro").onclick=function(){
    abre.apply(this,arguments);
    const lis=[...document.querySelectorAll("#cro ol>li")].slice(0,5);
    lis.forEach((li,i)=>{
      const f=S&&S.fa&&S.fa[i],abierta=li.hasAttribute("data-t"),a=abierta&&temaDe("r"+(i+1));
      if(!abierta){if(f&&f[2])li.querySelector("p").textContent="Se revela el "+fechaLarga(f[2]);return}
      if(!a){   // ronda jugada sin actividad publicada: se ve abierta, sin adelantar nada de la actividad
        li.querySelector("h3").textContent="Ronda "+(i+1);
        li.querySelector(".fch").innerHTML=f&&(f[0]||f[1])?`Inicio ${fechaCorta(f[0])}<br>Final ${fechaCorta(f[1])}`:"";
        li.querySelector(".ins").textContent="Actividad sin publicar";
        li.querySelector(".art").innerHTML='<img src="cartas/default-dorso.webp" alt="">';
        li.querySelectorAll(".mas").forEach(e=>e.remove());
        return;
      }
      li.querySelector("h3").textContent=a.titulo||"Actividad";
      const ini=f?f[0]:dia(a.fechaInicio),fin=f?f[1]:dia(a.fechaFin),fch=li.querySelector(".fch");
      if(ini||fin)fch.innerHTML=`Inicio ${fechaCorta(ini)}<br>Final ${fechaCorta(fin)}`;
      li.querySelector(".ins").innerHTML=textoAct(a);
      li.querySelectorAll(".mas h4,.mas p").forEach(e=>e.remove());
      const art=li.querySelector(".art"),u=urlImg(a.imagenUrl);
      if(u){const dibujo=art.innerHTML;art.innerHTML=`<img src="${esc(u)}" alt="">`;art.firstChild.onerror=()=>{art.innerHTML=dibujo}}
    });
  };
})();

/* La lista de secretas y los textos */
(()=>{
  const s=document.createElement("style");
  s.textContent=`#bTema{display:none!important}
.sx{list-style:none;margin:0 0 14px;padding:0;display:grid;gap:10px}
.sx li{display:flex;flex-wrap:wrap;align-items:center;gap:10px}
.sx-img{flex:none;width:58px;aspect-ratio:1;border-radius:10px;overflow:hidden;display:grid;place-items:center;background:#ffffff14}
.sx-img img{width:100%;height:100%;object-fit:cover}
.sx-tx{flex:1 1 130px;min-width:0;display:flex;flex-direction:column;gap:2px;overflow-wrap:anywhere}.sx-tx small{opacity:.75}
.sx-bt{display:flex;gap:6px;margin-left:auto}
.sx-bt button{width:44px;height:44px;display:grid;place-items:center;border:0;border-radius:10px;background:#ffffff1f;color:#fff;cursor:pointer}
.sx-bt .sx-pub{background:#ff2a85}
#cro .art img{width:100%;height:100%;object-fit:cover;display:block}
#cro .ins,#pz .unico{white-space:pre-line;overflow-wrap:anywhere}
#cro li:not(.open) .ins{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
#cro li.open{height:auto!important;max-height:none!important;overflow:visible!important}
#cro li.open .mas{padding:6px 0 12px;max-height:none!important}
#cro .mas .go{display:inline-block;min-height:44px;margin:6px 0;line-height:1.2}`;
  document.head.appendChild(s);
})();

/* Llave final: al entrar sale su portada, una vez por dispositivo.
   La actividad de cada cruce se anuncia solo al tocar «Ver versus» (ajustes.js). */
(()=>{
  const K="tph_comp_llave_vista";
  const vistas=()=>{try{return JSON.parse(localStorage.getItem(K))||[]}catch(e){return[]}};
  const marcar=id=>{try{localStorage.setItem(K,JSON.stringify(vistas().concat(id).slice(-40)))}catch(e){}};
  let ocupado=false;
  const libre=()=>!document.querySelector("#wn.on,#rv.on,#pz.on,#cro.on,#gana,#llave,#pf,#tf,#telon,.fs")&&$("modal").style.display!=="flex";

  /* la misma animación de las rondas, con las parejas que ya marca la llave (no cambia nada) */
  /* v6.51: la llave se juega como la fase suiza: cartas, duelos de la fase y avance */
  const turno=()=>S&&S.br&&window.brCerradas&&brCerradas()<S.br.rounds.length?brCerradas():-1;
  const parejas=r=>S.br.rounds[r].map((w,i)=>({i,a:brP(r,i,0),b:brP(r,i,1),w}));
  /* v6.58: las cartas se reparten como en una mesa: mesa 1 carta, carta; mesa 2 carta, carta… */
  function repartir(r=turno()){
    const pares=parejas(r).filter(m=>m.a&&m.b);if(!pares.length)return Promise.resolve();
    return new Promise(ok=>{
      const d=document.createElement("div");d.id="rep";
      /* v7.01: cartas propias en cuartos y semifinal */
      const nx=r>0&&{4:"c4",2:"sf"}[S.br.rounds[r].length]||"",mk=r===0?"r6":nx;
      d.className=r===0?"desp":nx?"mrc "+nx:"";
      const carta=p=>`<div class="c"><div class="g"><span class="dorso"></span><span class="frente">${avatar(p)}${mk?`<img class="marco" src="cartas/${mk}f.webp?v=701" alt="">`:""}<b>${esc(p.n)}</b></span></div></div>`;
      d.innerHTML=`<h2>${rname(S.br.rounds[r].length)}</h2><div class="mesas">${pares.map((m,i)=>`<section><h3>Mesa ${i+1}</h3><div>${carta(m.a)}${carta(m.b)}</div></section>`).join("")}</div><div class="mazo"></div><button type="button">Saltar</button>`;
      document.body.appendChild(d);
      /* v6.90: nombre completo — hasta dos líneas y la letra baja hasta que quepa sin partir palabras */
      const ajustar=()=>d.querySelectorAll(".frente b").forEach(b=>{b.style.fontSize=b.style.overflowWrap="";
        let t=parseFloat(getComputedStyle(b).fontSize);const sobra=()=>b.scrollWidth>b.clientWidth||b.scrollHeight>t*2.3+5;
        while(sobra()&&t>6.5)b.style.fontSize=(t-=.5)+"px";if(sobra())b.style.overflowWrap="anywhere"});
      ajustar();document.fonts&&document.fonts.ready.then(ajustar);
      /* las letras pueden llegar después de medir: se vuelve a ajustar */
      document.fonts&&document.fonts.addEventListener("loadingdone",ajustar);
      const cs=[...d.querySelectorAll(".c")],mazo=d.querySelector(".mazo"),bt=d.querySelector("button");
      const quieto=matchMedia("(prefers-reduced-motion:reduce)").matches;
      let fin=false;
      /* v6.89: cartas contadas — el mazo enseña solo las que quedan; con una no hay canto debajo y con cero desaparece */
      const contar=n=>{mazo.dataset.quedan=n;mazo.style.visibility=n>0?"":"hidden";
        mazo.style.boxShadow=Array.from({length:Math.max(0,n-1)},(_,k)=>`${(k+1)*1.5}px ${(k+1)*1.5}px 0 ${k%2?"#4a1226":"#c9bfc4"}`).join(",")||"none"};
      contar(cs.length);
      const acabar=()=>{fin=true;cs.forEach(c=>{c.querySelector(".g").getAnimations().forEach(a=>a.cancel());c.classList.remove("vuela");c.classList.add("ya","ver")});contar(0);bt.textContent="Comenzar competencia"};
      bt.onclick=()=>{if(!fin)return acabar();d.remove();ok()};
      const espera=t=>new Promise(f=>setTimeout(f,t));
      (async()=>{
        if(quieto)return acabar();
        await espera(500);
        /* v6.92: una carta a la vez (saca, gira y coloca) con repartir.mp3; cada mesa nueva espera un toque */
        const sonar=()=>{try{SFX.unlock();if(!AU.play("repartir"))SFX.deal()}catch(e){}},pasoBt=bt.textContent;
        const toque=()=>new Promise(seguir=>{
          const listo=e=>{if(e.target.closest("button")&&e.target!==bt&&!bt.contains(e.target))return;e.stopPropagation();d.removeEventListener("click",listo,true);bt.textContent=pasoBt;seguir()};
          bt.textContent="Siguiente mesa";d.addEventListener("click",listo,true)});
        for(let i=0;i<cs.length;i++){
          if(i&&i%2===0){await toque();if(fin)return}
          const c=cs[i],g=c.querySelector(".g");c.scrollIntoView({block:"nearest"});
          const o=mazo.getBoundingClientRect(),q=c.getBoundingClientRect(),w=c.offsetWidth,W=Math.min(230,innerWidth*.5),k=W/w,
            desde=`${o.left+o.width/2-q.left-q.width/2}px ${o.top+o.height/2-q.top-q.height/2}px`,
            centro=`${innerWidth/2-q.left-q.width/2}px ${innerHeight/2-q.top-q.height/2}px`,
            paso=(t,sc,r)=>({translate:t,scale:sc,rotate:r+"deg"});
          sonar();c.classList.add("ya","vuela");contar(cs.length-i-1);
          g.animate([paso(desde,o.width/w,-20),paso(centro,k,0)],{duration:380,easing:"cubic-bezier(.22,.8,.24,1)",fill:"forwards"});
          await espera(400);if(fin)return;
          c.classList.add("ver");await espera(900);if(fin)return;
          g.animate([paso(centro,k,0),paso("0px 0px",1,0)],{duration:380,easing:"cubic-bezier(.55,0,.2,1)",fill:"forwards"});
          await espera(420);if(fin)return;
          g.getAnimations().forEach(x=>x.cancel());c.classList.remove("vuela");
        }
        if(!fin)acabar();
      })();
    });
  }
  /* v6.77: el reparto de la primera fase lleva el diseño de su actividad (rosas y corazón VS) */
  {const e=document.createElement("style"),c="var(--c)",m=["left top","right top","left bottom","right bottom"],
    mk=m.map(p=>`radial-gradient(farthest-side at ${p},#000 70%,#0000 99%) ${p}/${c} ${c} no-repeat`);
  e.textContent=`#rep.desp::before{content:"";position:fixed;inset:6px;--c:clamp(90px,16vw,220px);pointer-events:none;background:${m.map((p,i)=>`url(cartas/dp-esq${i+1}.webp) ${p}/${c} ${c} no-repeat`)};-webkit-mask:${mk};mask:${mk}}
#rep.desp h2{color:#ffd9cf;text-shadow:0 0 14px #ff5a6e99}
#rep.desp section>div{position:relative;gap:26px}
#rep.desp section>div::after{content:"";position:absolute;left:50%;top:50%;width:52px;height:46px;translate:-50% -50%;z-index:2;pointer-events:none;background:url(cartas/dp-vs.webp) center/contain no-repeat}`;
  document.head.appendChild(e)}
  /* v6.92: «Ver versus» entra con animación (translate/scale: el transform ya centra el botón) */
  {const e=document.createElement("style");e.textContent=`html body #llvGo#llvGo:not([hidden]){animation:llvEntra .8s cubic-bezier(.2,.9,.3,1.3) both,llvLate 1.6s ease-in-out .8s infinite alternate!important}
@keyframes llvEntra{from{opacity:0;translate:0 46px;scale:.6}}
@media (prefers-reduced-motion:reduce){html body #llvGo#llvGo:not([hidden]){animation:none!important}}`;document.head.appendChild(e)}
  /* v6.67: «Avanzan a…» usa la misma pantalla de ganadores de la fase suiza */
  window.avanzar=r=>{
    const gan=S.br.rounds[r],fase=rname(S.br.rounds[r+1].length);
    vestirPantallas(r===0?"t5":"llave");
    $("wnHead").innerHTML=`<h2>${suit(0)}${suit(1)}<span>Ganadores</span>${suit(3)}${suit(2)}</h2><p>Avanzan a ${fase} · ¡Felicidades!</p>`;
    $("wnGrid").innerHTML=gan.map((p,i)=>`<div class="wn-w" style="--i:${i}"><span class="chip">${avatar(p)}</span><b>${esc(p.n)}</b></div>`).join("");
    $("wnBye").innerHTML="";
    setHTML($("wnGo"),`<span>Ver la llave</span>${ico("next")}`);
    $("wn").classList.add("on");document.documentElement.style.overflow="hidden";fitAll();confetti();
  };
  /* «Ver versus» es un interruptor: llave -> versus de la fase elegida -> llave */
  async function alternar(){
    if(!S||!S.br||S.phase!=="br")return;
    if(window.vsRonda!=null){irFase(vsRonda);return}
    const r=faseElegida();
    if(!parejas(r).some(m=>m.a&&m.b)){toast("Todavía no hay versus en esta fase");return}
    window.finalElegida=null;
    const k=[S.id,"cartas",r].join("|");
    if(r===turno()&&!vistas().includes(k)){marcar(k);await repartir(r)}
    verVs(r);
  }
  const ir=document.createElement("button");ir.type="button";ir.id="llvGo";ir.hidden=true;ir.onclick=alternar;document.body.appendChild(ir);
  window.pintarVersus=()=>{
    const en=!!(S&&!creating&&S.br&&S.phase==="br"&&window.faseElegida),vs=en&&window.vsRonda!=null,el=$("bracket");
    ir.hidden=!(en&&(vs||el&&el.offsetParent))||!!document.querySelector("#rv.on,#wn.on,#pz.on,#cro.on,#llave,#llv.on,#rep");
    const sitio=vs?$("mains"):document.body;if(ir.parentNode!==sitio)sitio.appendChild(ir);
    if(!ir.hidden){const n=S.br.rounds[faseElegida()].length;setHTML(ir,`<small>${vs?"Ver llave":"Ver versus"}</small><b>${n===4?"Cuartos":n===8?"Octavos":rname(n)}</b>`)}
  };
  setInterval(pintarVersus,500);
  const css=document.createElement("style");css.textContent=`
body[data-t=t1] #esc>*{display:none!important}
body[data-t=t1] #esc::before{content:"";position:fixed;inset:0;pointer-events:none;background:linear-gradient(#1e0d18bd,#1e0d18bd),url(cartas/fondo-r1.webp) center/cover no-repeat #1e0d18}
@media (max-aspect-ratio:1/1){body[data-t=t1] #esc::before{background-position:center,bottom center;background-size:auto,100% auto}}`;
  /* v6.52: esquinas nuevas de las rondas 2 y 3 (las partículas siguen siendo las animadas) */
  css.textContent+=`
#rep{position:fixed;inset:0;z-index:320;overflow:auto;display:flex;flex-direction:column;align-items:center;gap:14px;padding:16px 10px 24px;background:radial-gradient(ellipse at 50% 40%,#2a2233,#08060c 75%);color:#ffe9d6;text-align:center}
#rep.desp{background:radial-gradient(ellipse at 50% 40%,#5a1730,#12040a 75%)}
#rep h2{margin:0;font:700 30px "Cinzel Decorative",serif}
#rep .dorso,#rep .mazo{background:url(cartas/dorso-rosa.png?v=3) center/cover;border-radius:10px;box-shadow:0 4px 10px #0007}
#rep.desp .dorso,#rep.desp .mazo{background-image:url(cartas/r6a.webp?v=701)}
#rep.c4 .dorso,#rep.c4 .mazo{background-image:url(cartas/c4a.webp?v=701)}
#rep.sf .dorso,#rep.sf .mazo{background-image:url(cartas/sfa.webp?v=701)}
#rep .mazo{flex:none;width:78px;height:108px}
#rep .mesas{flex:1;display:flex;flex-wrap:wrap;align-content:center;justify-content:center;gap:18px 34px;max-width:1300px}
#rep h3{margin:0 0 8px;font:700 13px "Cinzel Decorative",serif}#rep section>div{display:flex;gap:8px}
#rep .c{width:clamp(70px,8vw,128px);aspect-ratio:5/7;border:1px dashed #ffe9d640;border-radius:10px}
#rep .c.vuela{position:relative;z-index:5}
#rep .g{position:relative;width:100%;height:100%;visibility:hidden;transform-style:preserve-3d;transition:transform .55s cubic-bezier(.3,.7,.25,1)}
#rep .c.ya .g{visibility:visible}#rep .c.ver .g{transform:rotateY(180deg)}
#rep .g>span{position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden}
#rep .frente{transform:rotateY(180deg);overflow:hidden;border:3px solid #e9e2e6;border-radius:10px;background:#1a0a12;box-sizing:border-box}
#rep.desp .frente{border:0}
#rep.desp .c{border-color:transparent}
#rep.desp .frente :is(img,.av):not(.marco){left:5%;top:4%;width:90%;height:92%;border-radius:8px}
#rep.desp .frente b{left:11%;right:11%;bottom:17%}
#rep .frente :is(img,.av):not(.marco){position:absolute;inset:4%;width:92%;height:92%;border-radius:6px;object-fit:cover}
#rep .frente .marco{position:absolute;inset:0;width:100%;height:100%}
#rep .frente b{position:absolute;left:8%;right:8%;bottom:8%;padding:2px 4px;border-radius:20px;background:#000a;color:#fff;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:700 clamp(10px,1vw,15px) "Cinzel Decorative",serif}
#rep .frente b,#rep.desp .frente b{left:6%;right:6%;padding:2px 3px;border-radius:8px;white-space:normal;line-height:1.1;text-overflow:clip}
#rep.mrc .frente{border:0}#rep.mrc .c{border-color:transparent}
#rep.mrc .frente b{left:14%;right:14%;bottom:17%}
@media (max-width:359px){#rep .frente b,#rep.desp .frente b{left:2%;right:2%;padding:2px 1px}}
#rep>button{flex:none;padding:12px 34px;border:2px solid #ffe6a3;border-radius:40px;background:linear-gradient(#a8143f,#5c0822);color:#fff3d0;font:700 17px "Cinzel Decorative",serif;cursor:pointer}
@media (max-height:450px){#rep{gap:6px;padding:8px 10px}#rep h2{font-size:22px}#rep .mazo{width:40px;height:56px}
html body #rep#rep>button{padding-top:4px;padding-bottom:4px;border-top-width:8px!important;border-bottom-width:8px!important;min-height:40px}}
html body[data-t=t2] #esc>*{display:none!important}
html body[data-t=t2] #esc::before,html body[data-t=t2] #esc::after,html body[data-t=t3] #esc::before,html body[data-t=t3] #esc::after{content:""!important;position:fixed!important;width:clamp(150px,25vw,460px)!important;aspect-ratio:340/296;inset:auto!important;opacity:1!important;pointer-events:none;background-repeat:no-repeat!important;background-size:contain!important}
html body[data-t=t2] #esc::before{left:0!important;top:0!important;background-image:url(cartas/e2a.webp)!important}
html body[data-t=t2] #esc::after{right:0!important;bottom:0!important;background-image:url(cartas/e2b.webp)!important}
html body[data-t=t3],html #rv[data-t=t3]{background:radial-gradient(ellipse at 50% 35%,#fffef6,#fffaf000 55%),radial-gradient(circle at 100% 0,#e8dceb,#e8dceb00 45%),radial-gradient(circle at 0 100%,#e8dceb,#e8dceb00 45%),#fbe7dc!important}
html body[data-t=t3] #esc{display:block!important}
html body[data-t=t3] #esc::before{inset:0!important;width:auto!important;height:auto!important;aspect-ratio:auto;background:url(cartas/e3a.webp) left top/clamp(110px,22vw,420px) auto no-repeat,url(cartas/e3b.webp) right top/clamp(110px,22vw,420px) auto no-repeat,url(cartas/e3c.webp) left bottom/clamp(110px,22vw,420px) auto no-repeat,url(cartas/e3d.webp) right bottom/clamp(110px,22vw,420px) auto no-repeat!important}
html body[data-t=t3] #esc::after{display:none!important}`;
  document.head.appendChild(css);
  async function revisar(){
    if(ocupado||!window.entradaHecha||!S||creating||!S.br||S.phase!=="br"||!isClosed(S.rounds.length-1)||!libre())return;
    const kS=S.id+"|sorteo";
    if(cruceActual()!==0||vistas().includes(kS))return;
    ocupado=true;
    try{await presentar("llave");marcar(kS)}finally{ocupado=false}
  }
  setInterval(revisar,900);
  /* «<» en la portada de «Llave final» sigue a lo siguiente; si solo se quitaba la pantalla, la fila quedaba trabada */
  addEventListener("click",e=>{const x=e.target.closest("#llave>.atras");if(x){e.stopPropagation();x.parentNode.querySelector("button:not(.atras)").click()}},true);

  /* «Versus» en las presentaciones de la llave: repite el reparto para revisarlo */
  const pz=$("pz");
  if(pz)new MutationObserver(()=>{
    if(!["t5","llave","final"].includes(pz.dataset.t)||!S||!S.br||S.phase!=="br"||!pz.querySelector(".go")||pz.querySelector(".vsb"))return;
    const b=document.createElement("button");b.type="button";b.className="go vsb";b.textContent="Versus";
    const i=Math.max(0,cruceVisto??cruceActual());
    b.onclick=()=>{pz.querySelector(".go").click();setTimeout(async()=>{$("cro").classList.remove("on");await repartir(i);irFase(i)},0)};
    pz.appendChild(b);
  }).observe(pz,{childList:true});

  /* Cronograma: los cruces de la llave con su portada, nombre y texto */
  const abre=$("ejCro").onclick;
  $("ejCro").onclick=function(){
    abre.apply(this,arguments);
    const ol=document.querySelector("#cro ol"),ultimo=ol&&ol.lastElementChild;
    if(!ultimo||!S||!S.br||!isClosed(S.rounds.length-1))return;
    const R=S.br.rounds,c=cruceActual(),hasta=c<0?R.length-2:c,usadas=new Set();
    const li0=(cls,html)=>{const li=document.createElement("li");li.className=cls;li.innerHTML=html;return li};
    const oculta=fase=>li0("no",`<div class="art"><span class="pista q" aria-hidden="true">?</span></div><div class="info"><h3>Por revelar</h3><p>${fase}</p></div>`);
    /* fase suiza: solo las rondas que se jugaron */
    [...ol.children].filter(x=>x!==ultimo).slice(S.rounds.length).forEach(x=>x.remove());
    ol.insertBefore(li0("sep suiza","Fase suiza"),ol.firstChild);
    ol.insertBefore(li0("sep llavef","Llave final"),ultimo);
    const fila=(k,i,a)=>{
      const ver=i<0?(k==="g1"?"acapella":"doblaje"):"t5";
      const u=urlImg(a.imagenUrl),f=[fecha(a.fechaInicio),fecha(a.fechaFin)];
      const li=li0(i>=0&&i===c?"now":"",`<div class="art">${u?`<img src="${esc(u)}" alt="">`:COVERS[ver]||""}</div><div class="info"><p class="fch">${f[0]?"Inicio "+f[0]+"<br>":""}${f[1]?"Final "+f[1]:""}</p><h3>${esc(a.titulo||"Actividad")}</h3><p>${i<0?"Gran final":rname(R[i].length)}</p><p class="ins">${textoAct(a)}</p></div><div class="mas"><button type="button" class="go">Ver presentación</button></div>`);
      li.dataset.t=i<0?"final":"t5";li.tabIndex=0;
      li.onclick=()=>li.classList.toggle("open");
      li.onkeydown=e=>{if(e.key==="Enter"&&e.target===li)li.click()};
      li.querySelector(".go").onclick=e=>{e.stopPropagation();$("cro").classList.remove("on");cruceVisto=i<0?null:i;presentar(ver).then(()=>{cruceVisto=null;$("cro").classList.add("on")})};
      return li;
    };
    /* todos los cruces; los que aún no tocan salen ocultos (no se pide su actividad) */
    for(let i=0;i<R.length-1;i++){
      const k=claveCruce(i);if(usadas.has(k))continue;usadas.add(k);
      const a=i<=hasta?temaDe(k):null;
      ol.insertBefore(a?fila(k,i,a):oculta(rname(R[i].length)),ultimo);
    }
    let finales=0;
    if(c<0)for(const k of ["g1","g2"]){const a=temaDe(k);if(a){finales++;ol.insertBefore(fila(k,-1,a),ultimo)}}
    if(finales)ultimo.remove();
    else{const h=ultimo.querySelector("h3");if(h)h.textContent="Gran final"}
  };
  const st=document.createElement("style");
  /* v6.91: separadores sin recuadros. Fase suiza = palos de la baraja; Llave final = ramas de llave que llegan al título */
  const rama="url(\'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 60 40%22 fill=%22none%22 stroke=%22black%22 stroke-width=%222.5%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22M2 5H22V35H2M22 20H50%22/%3E%3Ccircle cx=%2254%22 cy=%2220%22 r=%223%22 fill=%22black%22/%3E%3C/svg%3E\') center/contain no-repeat";
  const S0="html body #cro#cro ol>li.sep";
  st.textContent=S0+'{all:unset;display:flex;align-items:center;justify-content:center;gap:12px;grid-column:1/-1;flex:0 0 100%;width:100%;white-space:nowrap;line-height:1.2;--a:#ff8fb1;--o:#f3cf8a}'
  +'html body #cro#cro:is([data-t=t2],[data-t=t3]) ol>li.sep{--a:#b81862;--o:#8a5a10}'
  +S0+'.suiza{padding:18px 0 8px;font:italic 700 23px TFraunces,Georgia,serif;color:var(--a);-webkit-text-fill-color:var(--a)}'
  +S0+'.suiza::before,'+S0+'.suiza::after{content:"\\2660\\FE0E  \\2665\\FE0E";white-space:pre;font:400 13px serif;color:var(--o);-webkit-text-fill-color:var(--o);padding-bottom:2px;border-bottom:1px solid var(--o)}'
  +S0+'.suiza::after{content:"\\2663\\FE0E  \\2666\\FE0E"}'
  +S0+'.llavef{gap:8px;padding:30px 0 10px;font:700 clamp(20px,6.4vw,28px) "Cinzel Decorative",Cinzel,Georgia,serif;color:var(--o);-webkit-text-fill-color:var(--o);text-shadow:0 0 14px color-mix(in srgb,var(--o) 55%,transparent)}'
  +S0+'.llavef::before,'+S0+'.llavef::after{content:"";flex:0 1 74px;min-width:30px;height:40px;background:var(--o);-webkit-mask:'+rama+';mask:'+rama+'}'
  +S0+'.llavef::after{transform:scaleX(-1)}'
  +'#cro .art img[src="corona.png"]{object-fit:contain}html body #gana .corona{width:clamp(96px,17vh,210px)}';
  document.head.appendChild(st);
})();

;{const s=document.createElement("script");s.src="barajas.js?v=719";document.body.appendChild(s)}
