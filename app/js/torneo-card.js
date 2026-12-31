// ============ TARJETA «TORNEO PEACHES» (anclada arriba de Actividades) ============
// Lee el torneo (obtenerTorneo) y se va actualizando sola con la fase. Portadas SIEMPRE 1:1.
// La ven: Staff siempre; Miembros solo si Competencia está publicada; público sin clave, nunca.
// Una actividad solo aparece si está en DB.actividades: las secretas sin publicar no se muestran ni a Staff.
(function(){
  const CLAVE = "tph_torneo_card";
  const ART = "app/img/torneo/";
  const FASES = ["r1","r2","r3","r4","r5","ll1","ll2","ll3","g1","g2"];
  const TEMA = { pre:"pre", r1:"fenix", r2:"natura", r3:"lazo", r4:"espejos", r5:"cupido", llave:"llave", final:"final", campeon:"pre" };
  let datos = null;   // {nivel, rev, estado, t}
  let pidiendo = false, firma = "";

  const puedeVer = () => nivel==="staff" || (nivel==="miembro" && !!(DB && DB.modulos && DB.modulos.competencia===true));

  function leerCache(){
    try{ const c = JSON.parse(localStorage.getItem(CLAVE)||"null"); return c && c.nivel===nivel ? c : null; }catch(e){ return null; }
  }
  function guardarCache(){ try{ localStorage.setItem(CLAVE, JSON.stringify(datos)); }catch(e){} }

  async function pedir(){
    if(pidiendo || !puedeVer()) return;
    pidiendo = true;
    const pedidoNivel = nivel;
    try{
      const q = new URLSearchParams({accion:"obtenerTorneo", token:sessionToken||"", clave:memberPin||"", desdeRev:(datos&&datos.nivel===nivel&&datos.rev)||0});
      if(noTrack) q.set("notrack","1");
      const r = await (await fetch(APPS_SCRIPT_URL+"?"+q.toString())).json();
      if(pedidoNivel!==nivel) return;
      if(r && r.ok){
        if(r.sinCambios && datos) datos.t = Date.now();
        else datos = {nivel, rev:r.rev||0, estado:r.estado||null, t:Date.now()};
        guardarCache();
      } else if(nivel!=="staff"){ datos = {nivel, negado:true, t:Date.now()}; guardarCache(); }
      else if(!datos) datos = {nivel, rev:0, estado:null, t:Date.now()};
    }catch(e){
      if(!datos) datos = {nivel, rev:0, estado:null, t:0};   // sin conexión: al menos queda la entrada al torneo
    }finally{ pidiendo = false; }
    pintar();
  }

  // En qué va el torneo. Misma regla que faseActual() del módulo.
  function leerFase(){
    let s = null;
    try{ s = datos.estado && datos.estado!=="null" ? JSON.parse(datos.estado) : null; }catch(e){}
    if(!s || !s.rounds || !s.rounds.length) return {tipo:"pre", s:null, paso:-1};
    const br = s.br, ult = s.rounds[s.rounds.length-1];
    const llaveIniciada = br && br.rounds.reduce((t,x)=>t+x.filter(Boolean).length,0) - (br.auto||0) > 0;
    if(br && (ult.closed || llaveIniciada || s.phase==="br")){
      const R = br.rounds, n = R.length, ref = R[n-1][0];
      if(ref){ const p = (s.pl||[]).find(x=>x.id===ref.$p); return {tipo:"campeon", s, paso:6, gana:p?p.nombre:"", foto:p&&p.foto||""}; }
      let i = 0; while(i<n-1 && (br.closed!=null ? i<br.closed : R[i].every(Boolean))) i++;
      if(i>=n-1) return {tipo:"final", s, paso:5, claves:["g2","g1"]};
      const cruce = Math.min(i+1,3);
      return {tipo:"llave", s, paso:5, cruce, claves:["ll"+cruce]};
    }
    const num = Math.min(s.rounds.length,5);
    return {tipo:"r"+num, s, paso:num-1, num, claves:["r"+num]};
  }
  function actividadDe(f){
    const temas = f.s && f.s.temas || {};
    for(const k of f.claves||[]){
      const a = temas[k] && (DB.actividades||[]).find(x=>String(x.id)===String(temas[k]));
      if(a) return a;
    }
    return null;
  }

  function corta(v){
    const m = /^(\d{4})-(\d\d)-(\d\d)/.exec(String(v||""));
    const d = m ? new Date(+m[1],m[2]-1,+m[3]) : new Date(v||NaN);
    return isNaN(d) ? "" : d.toLocaleDateString("es",{day:"numeric",month:"short"});
  }

  function vista(){
    const f = leerFase(), a = actividadDe(f);
    // En la llave la línea cambia a Octavos, Cuartos, Semis, Final (según cuántos clasificaron)
    const R = (f.tipo==="llave"||f.tipo==="final"||f.tipo==="campeon") && f.s.br.rounds;
    let etapas = null, paso = f.paso;
    if(R){
      etapas = R.map(x=>({1:"Final",2:"Semifinales",4:"Cuartos de final",8:"Octavos de final",16:"Dieciseisavos"})[x.length]||"Ronda de "+x.length*2);
      const c = f.s.br.closed; let i = 0; while(i<R.length-1 && (c!=null ? i<c : R[i].every(Boolean))) i++;
      paso = f.tipo==="campeon" ? R.length : f.tipo==="final" ? R.length-1 : i;
    }
    const v = {etapas, tipo:f.tipo, paso, boton:"Entrar al torneo", arte:f.tipo==="pre"?"":ART+f.tipo+".svg", foto:a&&a.imagenUrl||""};
    const info = a ? [corta(a.fechaInicio),corta(a.fechaFin)].filter(Boolean).join(" al ") : "";   // solo las fechas
    if(f.tipo==="pre"){ v.antes="Muy pronto:"; v.fuerte="prepárense"; v.info="Las parejas se sortean pronto"; v.foto=""; }
    else if(f.tipo==="campeon"){ v.antes="Gana:"; v.fuerte=f.gana||""; v.info=""; v.arte="modulos/competencia/corona.png"; v.foto=""; v.ganador=/^https?:|^data:/.test(f.foto)?f.foto:""; v.boton="Ver la llave"; }
    else {
      v.antes = ""; v.fuerte = a ? a.titulo||"" : "Actividad por revelar"; v.info = info;   // la ronda se lee en la línea de abajo
      if(f.tipo==="llave"||f.tipo==="final") v.boton="Ver la llave";
    }
    v.tema = TEMA[v.tipo];
    if(v.tipo==="llave" && R[paso] && R[paso].length===8){ v.tema="despecho"; if(!v.foto) v.arte="modulos/competencia/cartas/r6a.webp"; }
    v.entera = !v.foto && v.tema==="despecho";
    return v;
  }

  function pintar(){
    const wrap = document.getElementById("torneoWrap"); if(!wrap) return;
    if(!puedeVer() || !datos || datos.negado || datos.nivel!==nivel){ wrap.innerHTML=""; firma=""; return; }
    const v = vista(), nueva = JSON.stringify(v);
    if(nueva===firma && wrap.firstElementChild) return;
    firma = nueva;
    const nombres = v.etapas || ["R1","R2","R3","R4","R5","Final"];
    const pasos = nombres.map((t,i)=>{
      const fin = i===nombres.length-1;
      const c = i<v.paso ? "hecho" : i===v.paso ? "actual" : "";
      const corto = t.replace(" de final","").replace("Semifinales","Semis");
      return `<li class="${c}${fin?" copa":""}"><b><i>${c==="hecho"&&!fin?"✓":""}</i></b><span>${corto}</span></li>`;
    }).join("");
    // Tamaño: se elige en index.html con data-tamano="compacto" o "grande"
    const tamano = wrap.dataset.tamano==="grande" ? "" : " compacta";
    const portada = v.ganador ? `<div class="tc-portada ganador"><img class="tc-cor" src="${v.arte}" alt=""><img class="tc-cara" src="${escAttr(v.ganador)}" alt="" decoding="async"></div>`
      : v.arte||v.foto ? `<div class="tc-portada${v.tipo==="campeon"?" corona":""}${v.entera?" entera":""}"><img src="${escAttr(v.foto||v.arte)}" alt="" decoding="async"></div>` : "";   // «Muy pronto» va sin portada
    wrap.innerHTML = `<article class="torneo-card${v.tipo==="campeon"?" campeon":""}${tamano}${portada?"":" sin-portada"}" data-tema="${v.tema}">
      ${portada}
      <div class="tc-info">
        <h2>Torneo Peaches</h2>
        <p class="tc-fase">${v.antes?escHtml(v.antes)+" ":""}<b>${escHtml(v.fuerte)}</b></p>
        ${v.info?`<p class="tc-dato">${escHtml(v.info)}</p>`:""}
        <ol class="tc-pasos" aria-label="Avance del torneo">${pasos}</ol>
        <button type="button" class="tc-entrar">${v.boton}</button>
      </div>
    </article>`;
    const card = wrap.firstElementChild;
    const img = card.querySelector(".tc-portada img");
    if(v.ganador){ const c=card.querySelector(".tc-cara"); c.onerror=()=>{ c.parentNode.className="tc-portada corona"; c.remove(); }; }
    if(img && v.foto) img.onerror = ()=>{ img.onerror=null; img.src=v.arte; };
    card.onclick = ()=>abrirModulo("competencia");
    const pre = ()=>precargarCompetencia_();
    card.addEventListener("pointerenter",pre,{passive:true}); card.addEventListener("touchstart",pre,{passive:true});
  }

  // Se llama tras cada carga de datos (desde aplicarModulos).
  window.renderTorneoCard = function(){
    if(!datos || datos.nivel!==nivel) datos = leerCache();
    pintar();
    if(puedeVer() && (!datos || Date.now()-datos.t > 60000)) pedir();
  };
  const refrescar = ()=>{
    if(document.hidden || document.body.classList.contains("modulo-abierto")) return;
    if(datos) datos.t = 0;
    pedir();
  };
  window.addEventListener("tph:modulo-cerrado", ()=>setTimeout(refrescar, 2500));   // da tiempo a que suba lo pendiente
  document.addEventListener("visibilitychange", ()=>{ if(datos && Date.now()-datos.t>60000) refrescar(); });
  setInterval(refrescar, 180000);
})();
