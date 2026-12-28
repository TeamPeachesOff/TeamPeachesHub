/* La actividad de cada fase: nombre, portada, texto y fechas salen de la actividad asignada.
   Una sola caja de texto (la descripción). Nada de una secreta llega a los miembros salvo sus fechas. */
const ICO_SX=(()=>{const s=d=>`<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  return{lapiz:s('<path d="M4 20l1-5L16 4l4 4L9 19z M14 6l4 4"/>'),basura:s('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>'),
    enviar:s('<path d="M21 3L10 14M21 3l-7 18-4-7-7-4z"/>'),foto:s('<path d="M4 5h16v14H4z M4 16l5-5 4 4 3-3 4 4"/><circle cx="15.5" cy="9" r="1"/>')}})();
/* las imágenes del repo vienen con ruta relativa a la app, no a esta carpeta */
function urlImg(u){u=String(u||"").trim();return !u?"":/^(https?:|data:|blob:)/i.test(u)?u:"../../"+u.replace(/^\.?\//,"")}
/* cruce de la llave que toca jugar (0 = el primero); -1 si no hay llave o ya se llegó a la final */
function cruceActual(){const R=S&&S.br&&S.br.rounds;if(!R)return -1;let i=0;while(i<R.length-1&&R[i].every(Boolean))i++;return i>=R.length-1?-1:i}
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

/* Presentación: portada elegida (1:1) y un solo texto, sin rótulos */
(()=>{
  const fase=k=>({t1:"r1",t2:"r2",t3:"r3",t4:"r4",tr:"r5",acapella:"g1",doblaje:"g2",final:"g1"}[k]||(k==="t5"?claveCruce(cruceVisto??Math.max(0,cruceActual())):""));
  const m=mostrar;
  mostrar=function(k){
    const f=fase(k),a=f&&temaDe(f),R=S&&S.br&&S.br.rounds,i=k==="t5"?cruceVisto??cruceActual():-1;
    const semis=!!(R&&R[i]&&R[i].length===2);
    if(TEMAS[k]&&f){const e=R&&R[i]?rname(R[i].length):nombreFase(f),n=a?a.titulo:semis?"Tragedia épica":e;Object.assign(TEMAS[k],{title:n,corto:n,badge:a||semis?e:""})}
    if(a&&(k==="acapella"||k==="doblaje"))try{   // ya presentada: que la portada automática no la repita
      const P="tph_comp_portadas",v=JSON.parse(localStorage.getItem(P))||[];localStorage.setItem(P,JSON.stringify(v.concat([S.id,f,a.id,a.titulo].join("|")).slice(-60)))}catch(e){}
    const p=m(k),el=document.getElementById("pz"),inf=el&&el.querySelector(".inf");
    if(inf){
      inf.querySelectorAll(":scope>div").forEach(d=>d.remove());
      if(a&&a.descripcion)inf.querySelector(".go").insertAdjacentHTML("beforebegin",`<p class="unico">${textoAct(a)}</p>`);
      const art=el.querySelector(".cov .art"),u=a&&urlImg(a.imagenUrl);
      if(semis){
        if(art)art.innerHTML=ARTE_TRAGEDIA;
        if(!(a&&a.descripcion))inf.querySelector(".go").insertAdjacentHTML("beforebegin",'<p class="unico">Semifinales: solo dos saldrán con vida de esta historia.</p>');
      }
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
      if(!a){   // la ronda ya empezó pero su actividad no está publicada: no se enseña nada más que la fecha
        const cuando=f&&f[2]?"Se revela el "+fechaLarga(f[2]):"Se revela pronto";
        li.className="no";li.removeAttribute("data-t");li.onclick=li.onkeydown=null;li.tabIndex=-1;
        li.innerHTML=`<div class="art"><span class="pista q q-t${i<4?i+1:4}" aria-hidden="true">?</span></div><div><h3>Por revelar</h3><p>${cuando}</p></div>`;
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

/* Llave final: el primer cruce se presenta como actividad y reparte las parejas; los siguientes presentan su actividad.
   Sale una vez por dispositivo, al entrar a la llave. */
(()=>{
  const K="tph_comp_llave_vista";
  const vistas=()=>{try{return JSON.parse(localStorage.getItem(K))||[]}catch(e){return[]}};
  const marcar=id=>{try{localStorage.setItem(K,JSON.stringify(vistas().concat(id).slice(-40)))}catch(e){}};
  let ocupado=false;
  const libre=()=>!document.querySelector("#wn.on,#rv.on,#pz.on,#cro.on,#gana,#llave,#pf,#tf,#telon,.fs")&&$("modal").style.display!=="flex";

  /* la misma animación de las rondas, con las parejas que ya marca la llave (no cambia nada) */
  /* v6.51: la llave se juega como la fase suiza: cartas, duelos de la fase y avance */
  const turno=()=>S&&S.br?S.br.rounds.findIndex(x=>!x.every(Boolean)):-1;
  const parejas=r=>S.br.rounds[r].map((w,i)=>({i,a:brP(r,i,0),b:brP(r,i,1),w}));
  /* v6.58: las cartas se reparten como en una mesa: mesa 1 carta, carta; mesa 2 carta, carta… */
  function repartir(r=turno()){
    const pares=parejas(r).filter(m=>m.a&&m.b);if(!pares.length)return Promise.resolve();
    return new Promise(ok=>{
      const d=document.createElement("div");d.id="rep";
      const carta=p=>`<div class="c"><div class="g"><span class="dorso"></span><span class="frente">${avatar(p)}<b>${esc(p.n)}</b></span></div></div>`;
      d.innerHTML=`<h2>${rname(S.br.rounds[r].length)}</h2><div class="mazo"></div><div class="mesas">${pares.map((m,i)=>`<section><h3>Mesa ${i+1}</h3><div>${carta(m.a)}${carta(m.b)}</div></section>`).join("")}</div><button type="button">Saltar</button>`;
      document.body.appendChild(d);
      const cs=[...d.querySelectorAll(".c")],mazo=d.querySelector(".mazo"),bt=d.querySelector("button");
      const quieto=matchMedia("(prefers-reduced-motion:reduce)").matches;
      let fin=false;
      const acabar=()=>{fin=true;cs.forEach(c=>c.classList.add("ya","ver"));mazo.style.visibility="hidden";bt.textContent="Ver los duelos"};
      bt.onclick=()=>{if(!fin)return acabar();d.remove();ok()};
      const espera=t=>new Promise(f=>setTimeout(f,t));
      (async()=>{
        if(quieto)return acabar();
        await espera(500);
        for(const c of cs){
          if(fin)return;
          c.scrollIntoView({block:"nearest"});
          const o=mazo.getBoundingClientRect(),t=c.getBoundingClientRect();
          c.classList.add("ya");
          c.animate([{transform:`translate(${o.left-t.left}px,${o.top-t.top}px) rotate(-25deg)`},{transform:"none"}],{duration:380,easing:"cubic-bezier(.2,.8,.3,1)"});
          try{SFX.unlock()}catch(e){}
          await espera(360);c.classList.add("ver");await espera(200);
        }
        if(!fin)acabar();
      })();
    });
  }
  const capa=document.createElement("div");capa.id="llv";document.body.appendChild(capa);
  const cara=(p,m,s)=>`<button class="p ${m.w?(m.w===p?"g":"x"):""}" data-i="${m.i}" data-s="${s}">${avatar(p)}<b>${esc(p.n)}</b></button>`;
  let ronda=0;
  function duelos(){
    const ms=parejas(ronda),listo=ms.every(m=>m.w),fin=ronda===S.br.rounds.length-1;
    capa.innerHTML=`<button class="v">‹ Llave</button><h2>${rname(S.br.rounds[ronda].length)}</h2><div class="l">${ms.filter(m=>m.a&&m.b).map(m=>`<div class="d">${cara(m.a,m,0)}<i>VS</i>${cara(m.b,m,1)}</div>`).join("")}</div>${listo?`<button class="s">${fin?"Ver campeón":"Avanzar de fase"}</button>`:""}`;
    capa.className="on";
  }
  function avance(){
    const gan=S.br.rounds[ronda],n=S.br.rounds[ronda+1].length;
    capa.innerHTML=`<h2>Avanzan a ${rname(n)}</h2><div class="l">${Array.from({length:n},(_,i)=>`<div class="d">${[0,1].map(s=>{const p=gan[2*i+s];return `<span class="p sube" style="--x:${s?60:-60}px;animation-delay:${(i*2+s)*.18}s">${avatar(p)}<b>${esc(p.n)}</b></span>`}).join("<i>VS</i>")}</div>`).join("")}</div><button class="v s">Ver la llave</button>`;
  }
  capa.onclick=e=>{const p=e.target.closest("button.p");
    if(p){brPick(ronda,+p.dataset.i,+p.dataset.s);duelos()}
    else if(e.target.closest(".v"))capa.className="";
    else if(e.target.closest(".s")){ronda===S.br.rounds.length-1?capa.className="":avance()}};
  async function comenzar(){
    ronda=turno();if(ronda<0)return;
    const k=[S.id,"cartas",ronda].join("|");
    if(!vistas().includes(k)){marcar(k);await repartir(ronda)}
    duelos();
  }
  const ir=document.createElement("button");ir.id="llvGo";ir.textContent="Comenzar versus";ir.onclick=comenzar;document.body.appendChild(ir);
  setInterval(()=>{const el=$("bracket");ir.hidden=!(S&&S.br&&S.phase==="br"&&turno()>=0&&el&&el.offsetParent)||!!document.querySelector("#rv.on,#wn.on,#pz.on,#cro.on,#llave,#llv.on")},500);
  const css=document.createElement("style");css.textContent=`
#llvGo{position:fixed;left:50%;bottom:74px;transform:translateX(-50%);z-index:40;padding:13px 28px;border:2px solid #fff6;border-radius:40px;background:linear-gradient(135deg,#ff5f8f,#b3164b);color:#fff;font:800 16px inherit;letter-spacing:.06em;box-shadow:0 8px 24px #0008;cursor:pointer}
#llvGo[hidden]{display:none}
#llv{display:none;position:fixed;inset:0;z-index:300;overflow:auto;padding:20px 12px 40px;background:radial-gradient(circle at 50% 0,#4a1030,#12060e 75%);color:#fff;text-align:center}
#llv.on{display:block}#llv h2{margin:6px 0 20px;font-size:28px}
#llv .l{display:flex;flex-wrap:wrap;justify-content:center;gap:16px;max-width:1100px;margin:auto}
#llv .d{display:flex;align-items:center;gap:10px;padding:14px;border-radius:18px;background:#ffffff12;border:1px solid #ffffff24}
#llv .p{display:flex;flex-direction:column;align-items:center;gap:6px;width:104px;background:none;border:0;color:inherit;font:inherit;cursor:pointer;transition:.3s}
#llv .p img{width:76px;height:76px;border-radius:50%;object-fit:cover;border:3px solid #fff5}
#llv .p b{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#llv .p.g img{border-color:#19d68a;box-shadow:0 0 18px #19d68a}#llv .p.x{opacity:.4;filter:grayscale(1)}
#llv i{font-weight:900;font-style:normal;color:#ffb3c9}
#llv>.v:first-child{position:absolute;left:12px;top:16px;background:none;border:0;color:#fff;font-size:16px;cursor:pointer}
#llv .s{display:block;margin:26px auto 0;padding:12px 30px;border:0;border-radius:40px;background:#ff4d7a;color:#fff;font-weight:800;font-size:16px;cursor:pointer}
#llv .sube{animation:llvSube .7s cubic-bezier(.2,.9,.3,1.2) both}
@keyframes llvSube{from{opacity:0;transform:translate(var(--x),120px) scale(.5)}}
body[data-t=t1] #esc>*{display:none!important}
body[data-t=t1] #esc::before{content:"";position:fixed;inset:0;pointer-events:none;background:linear-gradient(#1e0d18bd,#1e0d18bd),url(cartas/fondo-r1.webp) center/cover no-repeat #1e0d18}
@media (max-aspect-ratio:1/1){body[data-t=t1] #esc::before{background-position:center,bottom center;background-size:auto,100% auto}}`;
  /* v6.52: esquinas nuevas de las rondas 2 y 3 (las partículas siguen siendo las animadas) */
  css.textContent+=`
#rep{position:fixed;inset:0;z-index:320;overflow:auto;display:flex;flex-direction:column;align-items:center;gap:14px;padding:16px 10px 30px;background:radial-gradient(ellipse at 50% 40%,#7a1f45,#1a0711 75%);color:#ffe9d6;text-align:center}
#rep h2{margin:0;font:700 28px "Playfair Display",serif}
#rep .dorso,#rep .mazo{background:url(cartas/dorso-rosa.png) center/cover;border-radius:10px;box-shadow:0 4px 10px #0007}
#rep .mazo{flex:none;width:62px;height:88px;box-shadow:3px 3px 0 #d9a47c,6px 6px 0 #8e2a50,0 8px 16px #0008}
#rep .mesas{display:flex;flex-wrap:wrap;justify-content:center;gap:18px 40px;max-width:1200px}
#rep h3{margin:0 0 8px;font-size:15px}#rep section>div{display:flex;gap:10px}
#rep .c{width:clamp(96px,11vw,128px);aspect-ratio:5/7;border:1px dashed #ffe9d640;border-radius:10px;perspective:700px}
#rep .g{position:relative;width:100%;height:100%;visibility:hidden;transform-style:preserve-3d;transition:transform .35s}
#rep .c.ya .g{visibility:visible}#rep .c.ver .g{transform:rotateY(180deg)}
#rep .g>span{position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden}
#rep .frente{transform:rotateY(180deg);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;background:linear-gradient(#fff9f4,#fde0e0);border:3px double #c59a52;border-radius:10px;color:#561222;box-sizing:border-box;padding:6px}
#rep .frente :is(img,.av){width:70%;aspect-ratio:1;height:auto;border-radius:50%;object-fit:cover}
#rep .frente b{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:14px}
#rep>button{flex:none;padding:11px 30px;border:2px solid #d9a47c;border-radius:40px;background:#fff4f1;color:#561222;font:800 15px system-ui,sans-serif;cursor:pointer}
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
    if(ocupado||!S||creating||!S.br||S.phase!=="br"||!isClosed(S.rounds.length-1)||!libre())return;
    const i=cruceActual();if(i<0)return;
    const k=claveCruce(i),a=temaDe(k),semis=S.br.rounds[i].length===2;
    if(!a&&S.temas&&S.temas[k]&&isStaff()&&!secretasListas)return;   // aún cargando las secretas
    const kS=S.id+"|sorteo",kA=[S.id,i,a?a.id:""].join("|"),v=vistas();
    const sortear=i===0&&!v.includes(kS),presenta=(a||semis)&&!v.includes(kA);
    if(!sortear&&!presenta)return;
    ocupado=true;
    try{
      if(sortear)await presentar("llave");
      if(presenta){marcar(kA);await presentar("t5")}
      if(sortear)marcar(kS);
    }finally{ocupado=false}
  }
  setInterval(revisar,900);
  /* «<» en la portada de «Llave final» sigue a lo siguiente; si solo se quitaba la pantalla, la fila quedaba trabada */
  addEventListener("click",e=>{const x=e.target.closest("#llave>.atras");if(x){e.stopPropagation();x.parentNode.querySelector("button:not(.atras)").click()}},true);

  /* «Versus» en la presentación del primer cruce: repite el reparto de parejas */
  const pz=$("pz");
  if(pz)new MutationObserver(()=>{
    if(ocupado||pz.dataset.t!=="t5"||!S||!S.br||(cruceVisto??cruceActual())!==0||!pz.querySelector(".go")||pz.querySelector(".vsb"))return;
    const b=document.createElement("button");b.type="button";b.className="vsb";b.textContent="Versus";
    b.onclick=()=>{pz.querySelector(".go").click();setTimeout(()=>{$("cro").classList.remove("on");comenzar()},0)};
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
    ol.insertBefore(li0("sep","Fase suiza"),ol.firstChild);
    ol.insertBefore(li0("sep","Llave final"),ultimo);
    const fila=(k,i,a)=>{
      const semis=i>=0&&R[i].length===2,ver=i<0?(k==="g1"?"acapella":"doblaje"):"t5";
      const u=urlImg(a.imagenUrl),f=[fecha(a.fechaInicio),fecha(a.fechaFin)];
      const li=li0(i>=0&&i===c?"now":"",`<div class="art">${u?`<img src="${esc(u)}" alt="">`:semis?ARTE_TRAGEDIA:COVERS[ver]||""}</div><div class="info"><p class="fch">${f[0]?"Inicio "+f[0]+"<br>":""}${f[1]?"Final "+f[1]:""}</p><h3>${esc(a.titulo||"Actividad")}</h3><p>${i<0?"Gran final":rname(R[i].length)}</p><p class="ins">${textoAct(a)}</p></div><div class="mas"><button type="button" class="go">Ver presentación</button></div>`);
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
  st.textContent='html body #cro ol>li.sep{all:unset;display:block;grid-column:1/-1;flex:0 0 100%;width:100%;text-align:center;font-weight:800;font-size:15px;letter-spacing:.22em;text-transform:uppercase;padding:14px 0 4px}html body #cro ol>li.sep::before,html body #cro ol>li.sep::after{content:"";display:inline-block;width:44px;height:2px;margin:0 12px;vertical-align:middle;background:currentColor;opacity:.5}#cro .art img[src="corona.png"]{object-fit:contain}html body #gana .corona{width:clamp(96px,17vh,210px)}';
  document.head.appendChild(st);
})();

;{const s=document.createElement("script");s.src="barajas.js?v=661";document.body.appendChild(s)}
