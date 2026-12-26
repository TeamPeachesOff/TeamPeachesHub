/* La actividad de cada fase: nombre, portada, texto y fechas salen de la actividad asignada.
   Una sola caja de texto (la descripción). Nada de una secreta llega a los miembros salvo sus fechas. */
const ICO_SX=(()=>{const s=d=>`<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  return{lapiz:s('<path d="M4 20l1-5L16 4l4 4L9 19z M14 6l4 4"/>'),basura:s('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>'),
    enviar:s('<path d="M21 3L10 14M21 3l-7 18-4-7-7-4z"/>'),foto:s('<path d="M4 5h16v14H4z M4 16l5-5 4 4 3-3 4 4"/><circle cx="15.5" cy="9" r="1"/>')}})();
/* las imágenes del repo vienen con ruta relativa a la app, no a esta carpeta */
function urlImg(u){u=String(u||"").trim();return !u?"":/^(https?:|data:|blob:)/i.test(u)?u:"../../"+u.replace(/^\.?\//,"")}
function nombreFase(k){return k[0]==="r"?"Ronda "+k.slice(1):k[0]==="l"?"Llave final":"Gran final"}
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
  const fase=k=>({t1:"r1",t2:"r2",t3:"r3",t4:"r4",tr:"r5",acapella:"g1",doblaje:"g2",t5:"ll1",final:"g1"}[k]||(k==="llave"&&S&&/^ll/.test(faseActual())?faseActual():""));
  const m=mostrar;
  mostrar=function(k){
    const f=fase(k),a=f&&temaDe(f);
    if(TEMAS[k]&&f){const n=a?a.titulo:nombreFase(f);Object.assign(TEMAS[k],{title:n,corto:n,badge:a?nombreFase(f):""})}
    const p=m(k),el=document.getElementById("pz"),inf=el&&el.querySelector(".inf");
    if(inf){
      inf.querySelectorAll(":scope>div").forEach(d=>d.remove());
      if(a&&a.descripcion)inf.querySelector(".go").insertAdjacentHTML("beforebegin",`<p class="unico">${textoAct(a)}</p>`);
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
