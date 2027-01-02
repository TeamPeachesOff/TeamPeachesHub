/* ---------- navegación ---------- */
const URL_ANUARIO_PUBLICO_DEFAULT="https://youtu.be/dQw4w9WgXcQ"; // solo se usa si el backend todavía no mandó el valor configurado
document.querySelectorAll(".tab-btn").forEach(btn=>btn.onclick=()=>{
  if(btn.dataset.tab==="anuario"&&DB.anuarioModo==="hub"){ trackUI("verAnuario"); switchTab("anuario"); return; }
  if(btn.dataset.tab==="anuario"){ trackUI("verAnuario"); window.open((DB.enlacesPublicos&&DB.enlacesPublicos.CFG_ANUARIO_PUBLICO_LINK)||URL_ANUARIO_PUBLICO_DEFAULT,"_blank","noopener"); return; }
  switchTab(btn.dataset.tab);
});
// Animación de entrada de una pestaña (Miembros / Actividades): pone la clase .vw-anim ~1 s. Se omite con «reducir movimiento».
function animarVista_(id){
  const el=document.getElementById(id); if(!el) return;
  if(window.matchMedia && window.matchMedia("(prefers-reduced-motion:reduce)").matches) return;
  el.classList.remove("vw-anim"); void el.offsetWidth; el.classList.add("vw-anim");
  clearTimeout(el._vwT); el._vwT=setTimeout(()=>el.classList.remove("vw-anim"),1100);
}
function switchTab(tab){
  const actEstabaOculta=document.getElementById("viewActividades").classList.contains("hidden");
  document.querySelectorAll(".tab-btn").forEach(b=>b.classList.toggle("active",b.dataset.tab===tab));
  document.getElementById("viewActividades").classList.toggle("hidden",tab!=="actividades");
  document.getElementById("viewAnuario").classList.toggle("hidden",tab!=="anuario");
  document.getElementById("viewMiembros").classList.add("hidden");
  document.getElementById("viewMundo").classList.add("hidden");
  document.getElementById("viewGoogleLogin").classList.add("hidden");
  document.getElementById("viewMemberPin").classList.add("hidden");
  actualizarVisibilidadBackToTop();
  if(tab==="actividades" && actEstabaOculta) animarVista_("viewActividades");
}
/* Mantén la marca en una línea; solo compacta cuando el ancho real no alcanza. */
(function(){
  const brand=document.getElementById("brandLogo"), header=document.querySelector(".header-inner"), tabs=header&&header.querySelector(".tabs");
  if(!brand||!header) return;
  let queued=false;
  const fit=()=>{
    queued=false; brand.classList.remove("brand-icon-only","brand-no-hub");
    if(brand.scrollWidth<=brand.clientWidth) return;
    brand.classList.add("brand-no-hub");
    if(brand.scrollWidth>brand.clientWidth) brand.classList.add("brand-icon-only");
  };
  const schedule=()=>{ if(queued) return; queued=true; requestAnimationFrame(fit); };
  if("ResizeObserver" in window){ const ro=new ResizeObserver(schedule); ro.observe(header); if(tabs) ro.observe(tabs); ro.observe(brand); }
  addEventListener("resize",schedule,{passive:true}); schedule();
  if(document.fonts&&document.fonts.ready) document.fonts.ready.then(schedule).catch(()=>{});
})();
(function(){ const v=document.getElementById("viewAnuario"); const sync=()=>{ document.body.classList.toggle("anuario-mode",!v.classList.contains("hidden")); if(typeof anuLock_==="function") anuLock_(); }; new MutationObserver(sync).observe(v,{attributes:true,attributeFilter:["class"]}); sync(); })();
document.getElementById("hamburgerBtn").onclick=()=>{ document.getElementById("drawer").classList.add("open"); document.getElementById("drawerOverlay").style.display="block"; };
document.getElementById("drawerOverlay").onclick=closeDrawer;
function closeDrawer(){ document.getElementById("drawer").classList.remove("open"); document.getElementById("drawerOverlay").style.display="none"; }

/* Menú lateral: cerrado no recibe foco; abierto se puede cerrar con Escape y el foco vuelve a su botón. */
(function(){
  const d=document.getElementById("drawer"), h=document.getElementById("hamburgerBtn");
  d.tabIndex=-1; d.style.outline="none";
  let estaba=null;
  const sync=()=>{
    const abierto=d.classList.contains("open"); if(abierto===estaba) return;
    const habiaFoco=d.contains(document.activeElement);
    d.inert=!abierto; h.setAttribute("aria-expanded",String(abierto));
    if(abierto) setTimeout(()=>{ if(d.classList.contains("open")) d.focus({preventScroll:true}); },60);
    else if(estaba&&(habiaFoco||document.activeElement===document.body)&&!document.querySelector(".modal-overlay.open")) h.focus({preventScroll:true});
    estaba=abierto;
  };
  new MutationObserver(sync).observe(d,{attributes:true,attributeFilter:["class"]}); sync();
  document.addEventListener("keydown",e=>{
    if(e.key==="Escape"&&!e.defaultPrevented&&d.classList.contains("open")&&!document.querySelector(".modal-overlay.open")){ e.preventDefault(); closeDrawer(); }
  });
})();

/* ---------- Gesto: deslizar hacia la derecha abre el sidebar; hacia la izquierda lo cierra (sigue al dedo) ---------- */
(function(){
  const drawer = document.getElementById("drawer"), overlay = document.getElementById("drawerOverlay");
  const ZONA_INICIO = 0.45;   // el gesto de abrir debe empezar en el 45% izquierdo de la pantalla (no solo en el borde: ahí Android usa su gesto de "atrás")
  const UMBRAL = 10;          // px de movimiento para decidir si es horizontal o vertical
  let modo = null, x0 = 0, y0 = 0, t0 = 0, dx = 0, ancho = 280, decidido = false, arrastrando = false;

  // ¿El toque empezó sobre algo que ya usa el gesto horizontal? (tablas con scroll lateral, globo 3D, inputs, ventanas abiertas…)
  function bloqueado(el){
    if(!el || !el.closest) return false;
    if(el.closest("canvas,input,textarea,select,[contenteditable='true'],.no-swipe")) return true;
    for(let n = el; n && n !== document.body; n = n.parentElement){
      if(n.scrollWidth > n.clientWidth + 1){
        const ox = getComputedStyle(n).overflowX;
        if(ox === "auto" || ox === "scroll") return true;
      }
    }
    return false;
  }
  function reiniciar(){
    modo = null; decidido = false; arrastrando = false;
    drawer.style.transition = ""; drawer.style.transform = ""; overlay.style.opacity = "";
  }
  document.addEventListener("touchstart", e=>{
    if(e.touches.length !== 1){ reiniciar(); return; }
    const t = e.touches[0];
    x0 = t.clientX; y0 = t.clientY; t0 = e.timeStamp; dx = 0; decidido = false; arrastrando = false;
    if(drawer.classList.contains("open")){ modo = "cerrar"; return; }
    if(x0 > window.innerWidth * ZONA_INICIO || document.querySelector(".modal-overlay.open, #loadingOverlay.show") || bloqueado(e.target)){ modo = null; return; }
    modo = "abrir";
  }, {passive:true});

  document.addEventListener("touchmove", e=>{
    if(!modo) return;
    const t = e.touches[0];
    dx = t.clientX - x0;
    const dy = t.clientY - y0;
    if(!decidido){
      if(Math.abs(dx) < UMBRAL && Math.abs(dy) < UMBRAL) return;
      decidido = true;
      const buenaDireccion = Math.abs(dx) > Math.abs(dy) * 1.4 && ((modo === "abrir" && dx > 0) || (modo === "cerrar" && dx < 0));
      if(!buenaDireccion){ modo = null; return; } // era scroll vertical u otro gesto: no se toca nada
      arrastrando = true;
      ancho = drawer.offsetWidth || 280;
      drawer.style.transition = "none";
      if(modo === "abrir"){ overlay.style.display = "block"; overlay.style.opacity = "0"; }
    }
    if(!arrastrando) return;
    const avance = modo === "abrir" ? Math.min(Math.max(dx, 0), ancho) : ancho + Math.min(Math.max(dx, -ancho), 0);
    drawer.style.transform = "translateX(" + (avance - ancho) + "px)";
    overlay.style.opacity = String(avance / ancho);
  }, {passive:true});

  function terminar(e, cancelado){
    if(!modo || !arrastrando){ reiniciar(); return; }
    const rapido = Math.abs(dx) / Math.max(1, e.timeStamp - t0) > 0.5;   // deslizó rápido (px/ms) aunque sea corto
    const pasoMitad = Math.abs(dx) > ancho * 0.35;
    const confirmar = !cancelado && (pasoMitad || rapido);
    const abrir = modo === "abrir" ? confirmar : !confirmar;
    reiniciar(); // quita los estilos en línea: la clase decide el estado final y la transición CSS anima desde donde quedó el dedo
    if(abrir){ drawer.classList.add("open"); overlay.style.display = "block"; }
    else closeDrawer();
  }
  document.addEventListener("touchend", e=>terminar(e, false), {passive:true});
  document.addEventListener("touchcancel", e=>terminar(e, true), {passive:true});
})();
// Número de versión del Panel de Staff: sale del service worker (VERSION en sw.js), así que se actualiza solo en cada despliegue.
function mostrarVersionHub_(){
  const el=document.getElementById("hubVersion"); if(!el) return;
  const poner=v=>{ if(v) el.textContent="Versión "+String(v).replace(/^v/i,""); else if(el.textContent==="Versión …") el.textContent=""; };
  try{
    const c=navigator.serviceWorker && navigator.serviceWorker.controller;
    if(c){ const ch=new MessageChannel(); ch.port1.onmessage=e=>{ if(e.data && e.data.label) poner(e.data.label); else desdeArchivo(); }; c.postMessage({type:"VERSION"},[ch.port2]); setTimeout(()=>{ if(el.textContent==="Versión …") desdeArchivo(); },1500); return; }
  }catch(e){}
  desdeArchivo();
  function desdeArchivo(){
    fetch("sw.js",{cache:"no-store"}).then(r=>r.text()).then(t=>{ const m=/VERSION\s*=\s*"([^"]+)"/.exec(t); poner(m&&m[1]); }).catch(()=>poner(null));
  }
}
// Staff: asignar a cada persona una prueba de voz ya hecha.
async function abrirAsignarTests_(){
  const r=await apiPost({action:"listarRangosVocales"},"Cargando pruebas...");
  if(!r.ok){ toast(r.error||"No se pudo cargar"); return; }
  const miembros=DB.miembros.slice().sort((a,b)=>String(a.nombre||"").localeCompare(String(b.nombre||"")));
  // Misma detección que las entregas (usuario de Smule, apodos, redes y nombre). Una persona puede tener varias pruebas.
  indiceNombres_=null;
  const nuevas=[], listas=[];
  r.filas.forEach(f=>{
    const actual=String(f.idMiembro||""); let sug=actual;
    if(!actual){ const ids=analizarNombres_(f.Nombre).ids; if(ids.length===1) sug=ids[0]; }
    const html=`<div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px;align-items:center;padding:9px 0;border-bottom:1px solid rgba(255,255,255,.1);text-align:left;">
      <div style="overflow-wrap:anywhere;"><strong>${escHtml(f.Nombre||"Sin nombre")}</strong><br><small>${escHtml([f.Tesitura||"?",f.Fecha,!actual&&sug?"✨ detectado":""].filter(Boolean).join(" · "))}</small></div>
      <select data-fila="${f._fila}" data-nombre="${escAttr(f.Nombre||"")}" data-antes="${escAttr(actual)}" style="width:100%;min-width:0;margin:0;"><option value="">Sin asignar</option>${miembros.map(m=>`<option value="${escAttr(m.id)}"${String(m.id)===sug?" selected":""}>${escHtml(m.nombre||"")}</option>`).join("")}</select></div>`;
    if(actual) listas.push({quien:(miembros.find(m=>String(m.id)===actual)||{}).nombre||"", html}); else nuevas.push(html);
  });
  indiceNombres_=null;
  listas.sort((a,b)=>String(a.quien).localeCompare(String(b.quien)));   // las pruebas de cada persona quedan juntas, la más nueva primero
  const caja=document.getElementById("memberModalContent");
  caja.innerHTML=`<h3>Tests de voz</h3>${nuevas.join("")||"<p>No hay pruebas pendientes.</p>"}
    ${listas.length?`<details style="margin-top:12px;"><summary style="cursor:pointer;font-weight:800;">Ya asignadas (${listas.length})</summary>${listas.map(x=>x.html).join("")}</details>`:""}
    <button type="button" class="btn-primary" id="testsGuardar" style="position:sticky;bottom:0;width:100%;margin-top:12px;"></button>`;
  openModal("memberModal");
  const boton=document.getElementById("testsGuardar");
  const cambios=()=>[...caja.querySelectorAll("select[data-fila]")].filter(s=>s.value!==s.dataset.antes);
  const pintar=()=>{ const n=cambios().length; boton.textContent=n?`Guardar todo (${n})`:"Sin cambios"; boton.disabled=!n; };
  caja.querySelectorAll("select[data-fila]").forEach(s=>s.onchange=pintar); pintar();
  boton.onclick=async()=>{
    const lista=cambios();
    boton.disabled=true; let bien=0, error="";
    for(const s of lista){
      const x=await apiPost({action:"asignarRangoVocal",data:{fila:Number(s.dataset.fila),nombre:s.dataset.nombre,idMiembro:s.value}},`Guardando ${bien+1} de ${lista.length}...`);
      if(!x.ok){ error=x.error||"No se pudo guardar"; break; }
      bien++;
    }
    await cargarDatos(); toast(error?`Se guardaron ${bien} de ${lista.length}: ${error}`:`✅ ${bien} guardada(s)`); abrirAsignarTests_();
  };
}
function abrirStaffHub(){
  if(!staffPin){ toast("Activa el modo Staff primero"); return; }
  closeDrawer();
  document.getElementById("memberModal").classList.add("como-seccion");
  document.getElementById("memberModalContent").innerHTML=`<div class="hub-staff">
    <h3>🔗 Panel de Staff</h3>
    <div class="section-label" style="text-align:left;">📣 Pruebas de Discord</div>
    <div class="hub-discord" style="display:flex;gap:4px;justify-content:center;flex-wrap:nowrap;margin-bottom:16px;">
      <button class="btn-small btn-cumple" id="hubCumple">Cumpleaños</button>
      <button class="btn-small btn-seguridad" id="hubSeguridad">Seguridad</button>
      <button class="btn-small btn-bell" id="hubRecordatorio">Recordatorios</button>
    </div>
    <div class="section-label" style="text-align:left;">🗂️ Página Web</div>
    <div style="display:flex;gap:10px;margin-bottom:8px;">
      <button class="drawer-nav-btn" id="hubSheets" style="justify-content:center;flex:1;padding:10px;">
        <img src="https://raw.githubusercontent.com/TeamPeachesOff/TeamPeachesHub/main/media/marca/Logos/SheetsLogo.png" style="width:24px;height:24px;border-radius:0;" alt="Sheets"><span>Datos</span>
      </button>
      <button class="drawer-nav-btn" id="hubGithub" style="justify-content:center;flex:1;padding:10px;">
        <img src="https://raw.githubusercontent.com/TeamPeachesOff/TeamPeachesHub/main/media/marca/Logos/GithubLogo.png" style="width:24px;height:24px;border-radius:0;" alt="GitHub"><span>GitHub</span>
      </button>
    </div>
    <div class="section-label" style="text-align:left;">📖 Botón principal de Anuario</div>
    <div class="switch-pill" id="hubAnuModo" style="margin-bottom:8px;"><button type="button" data-val="enlace">Enlace</button><button type="button" data-val="hub">AnuarioHub</button></div>
    <div style="display:flex;gap:8px;margin-bottom:8px;"><button class="drawer-nav-btn" id="hubAnuario" style="justify-content:center;flex:1;">Abrir AnuarioHub</button><button class="drawer-nav-btn" id="hubAnuarioCfg" type="button" title="Configurar AnuarioHub" aria-label="Configurar AnuarioHub" style="flex:0 0 auto;width:46px;justify-content:center;"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-2.8 2.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21h-4v-.1a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1L4.200 17l.1-.1a1.700 1.700 0 0 0 .3-1.9 1.700 1.700 0 0 0-1.500-1H3v-4h.1a1.700 1.700 0 0 0 1.500-1 1.700 1.700 0 0 0-.3-1.900L4.200 7 7 4.200l.1.1a1.700 1.700 0 0 0 1.900.3 1.700 1.700 0 0 0 1-1.500V3h4v.1a1.700 1.700 0 0 0 1 1.500 1.700 1.700 0 0 0 1.900-.3l.1-.1L19.800 7l-.1.1a1.700 1.700 0 0 0-.3 1.900 1.700 1.700 0 0 0 1.500 1h.1v4h-.1a1.700 1.700 0 0 0-1.500 1z"/></svg></button></div><div id="hubAnuarioAnios" class="hidden" style="margin-bottom:10px;"></div>
    <button class="drawer-nav-btn" id="hubTestsVoz" style="justify-content:center;width:100%;margin-bottom:8px;">${icono_(ICO_VOZ)}Asignar tests de voz</button>
    <button class="drawer-nav-btn" id="hubDiasSin" style="justify-content:center;width:100%;margin-bottom:16px;">Contador "Días sin…"</button>
    <div class="section-label" style="text-align:left;">🍑 Entregas</div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:16px;">
      <div>
        <div class="section-label" style="margin:0 0 8px;">Semanal</div>
        <div style="display:flex;flex-direction:column;gap:8px;">
          <button class="drawer-nav-btn" id="hubEntregaSemanalCanto" style="justify-content:center;">Canto</button>
          <button class="drawer-nav-btn" id="hubEntregaSemanalDoblaje" style="justify-content:center;">Doblaje</button>
        </div>
      </div>
      <div>
        <div class="section-label" style="margin:0 0 8px;">Oficial</div>
        <div style="display:flex;flex-direction:column;gap:8px;">
          <button class="drawer-nav-btn" id="hubEntregaOficialCanto" style="justify-content:center;">Canto</button>
          <button class="drawer-nav-btn" id="hubEntregaOficialDoblaje" style="justify-content:center;">Doblaje</button>
        </div>
      </div>
    </div>
    <div class="section-label" style="text-align:left;">🔗 Accesos</div>
    <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:14px;">
      <button class="drawer-nav-btn" id="hubCronograma" style="justify-content:center;text-align:center;">Cronograma de actividades</button>
      <button class="drawer-nav-btn" id="hubEditarInfo" style="justify-content:center;text-align:center;">Editar página de info</button>
      <button class="drawer-nav-btn" id="hubEditarAnuario" style="justify-content:center;text-align:center;">Editar anuario</button>
      <button class="drawer-nav-btn" id="hubAnalitica" style="justify-content:center;text-align:center;">Ver Analítica de uso</button>
      <button class="drawer-nav-btn" id="hubAnaliticaStaff" style="justify-content:center;text-align:center;">Analítica de Staff</button>
      <button class="drawer-nav-btn" id="hubIntentosFallidos" style="justify-content:center;text-align:center;">Ver Intentos Fallidos</button>
      <button class="btn-small btn-family" id="hubLimpiar">Limpiar nombres BD (quitar @)</button>
    </div>
    <div class="section-label" style="text-align:left;">🧩 Módulos</div>
    <div id="hubModulos" style="margin-bottom:12px;"><div class="hub-mod-vacio">Buscando módulos…</div></div>
    <button class="btn-small btn-admin" id="hubEnlaces" style="width:100%;">Editar Enlaces</button>
    <div id="hubVersion" style="text-align:center;margin:16px 0 4px;font-size:12px;font-weight:700;opacity:.6;">Versión …</div></div>`;
  openModal("memberModal");
  document.getElementById("hubTestsVoz").onclick=abrirAsignarTests_;
  mostrarVersionHub_();
  cargarHubModulos();
  document.getElementById("hubCumple").onclick=()=>probarHub("testCumpleanos","Cumpleaños");
  document.getElementById("hubSeguridad").onclick=()=>probarHub("testSeguridad","Seguridad");
  document.getElementById("hubRecordatorio").onclick=()=>{ const a=DB.actividades[0]; if(!a){toast("No hay actividad para probar");return;} probarHub("testRecordatorio","Recordatorio",a.id); };
  setSwitchPill("hubAnuModo",DB.anuarioModo==="hub"?"hub":"enlace");
  document.querySelectorAll("#hubAnuModo button").forEach(bt=>bt.onclick=async()=>{
    const antes=DB.anuarioModo==="hub"?"hub":"enlace", v=bt.dataset.val; if(v===antes) return;
    setSwitchPill("hubAnuModo",v);
    const r=await apiPost({action:"guardarAnuarioModo",modo:v},"Guardando...");
    if(r.ok){ DB.anuarioModo=r.anuarioModo; toast(v==="hub"?"El botón de Anuario abre el AnuarioHub 📖":"El botón de Anuario abre el enlace 🔗"); }
    else{ setSwitchPill("hubAnuModo",antes); toast("Error: "+(r.error||"")); } });
  document.getElementById("hubAnuarioCfg").onclick=()=>{ const c=document.getElementById("hubAnuarioAnios"); c.classList.toggle("hidden"); pintarAniosHub_(c); };
  document.getElementById("hubAnuario").onclick=()=>{ closeModal("memberModal"); switchTab("anuario"); document.body.scrollTo({top:0}); };
  document.getElementById("hubDiasSin").onclick=()=>{ closeModal("memberModal"); abrirDiasSinModal(); };
  document.getElementById("hubEntregaSemanalCanto").onclick=()=>abrirEnlacePrivado("CFG_ENTREGA_SEMANAL_CANTO_LINK");
  document.getElementById("hubEntregaSemanalDoblaje").onclick=()=>abrirEnlacePrivado("CFG_ENTREGA_SEMANAL_DOBLAJE_LINK");
  document.getElementById("hubEntregaOficialCanto").onclick=()=>abrirEnlacePrivado("CFG_ENTREGA_OFICIAL_CANTO_LINK");
  document.getElementById("hubEntregaOficialDoblaje").onclick=()=>abrirEnlacePrivado("CFG_ENTREGA_OFICIAL_DOBLAJE_LINK");
  document.getElementById("hubLimpiar").onclick=async()=>{ if(!await confirmarAccion("¿Quitar @ de los nombres históricos?")) return; const r=await apiPost({action:"limpiarNombresBD"},"Limpiando..."); if(r.ok){toast((r.actualizados||0)+" registro(s) limpiados ✅"); await cargarDatos();} else toast("Error: "+(r.error||"")); };
  document.getElementById("hubSheets").onclick=()=>abrirEnlacePrivado("CFG_SHEETS_LINK");
  document.getElementById("hubGithub").onclick=()=>abrirEnlacePrivado("CFG_GITHUB_LINK");
  document.getElementById("hubCronograma").onclick=()=>abrirEnlacePrivado("CFG_CRONOGRAMA_LINK");
  document.getElementById("hubEditarAnuario").onclick=()=>abrirEnlacePrivado("CFG_EDITAR_ANUARIO_LINK");
  document.getElementById("hubEditarInfo").onclick=()=>abrirEnlacePrivado("CFG_EDITAR_INFO_LINK");
  document.getElementById("hubEnlaces").onclick=abrirModalEnlaces;
  document.getElementById("hubAnalitica").onclick=abrirAnalitica;
  document.getElementById("hubAnaliticaStaff").onclick=abrirAnaliticaStaff;
  document.getElementById("hubIntentosFallidos").onclick=abrirIntentosFallidos;
}
async function probarHub(action,nombre,idActividad){ const r=await apiPost({action:action,idActividad:idActividad},"Enviando prueba..."); toast(r.ok?nombre+" enviado ✅":"Error: "+(r.error||"")); }
// Herramientas > Piano vocal: cierra la ventana de Herramientas y abre el piano (el mismo de "Ordenar miembros"). Solo miembros/staff, igual que allá.
window.abrirPianoVocalDesdeHerramientas=function(){
  cerrarModulo();
  if(nivel!=="staff" && nivel!=="miembro"){ toast("El piano vocal es solo para miembros 🍑"); return; }
  setTimeout(()=>{ if(window.tphAbrirPianoVocal) window.tphAbrirPianoVocal(); },80);
};
document.getElementById("herramientasDrawerBtn").onclick=()=>{ closeDrawer(); try{ trackUI("drawer_herramientas"); }catch(e){} abrirModulo("herramientas"); };
document.getElementById("miembrosDrawerBtn").onclick=()=>{
  closeDrawer();
  if(staffPin||memberPin){ mostrarViewMiembros(); return; }
  // v21: Miembro pide su propia clave compartida, ya NO Google (eso quedó exclusivo de Staff,
  // ver staffDrawerBtn más abajo).
  mostrarViewMemberPin();
};
function mostrarViewMemberPin(){
  document.querySelectorAll(".tab-btn").forEach(b=>b.classList.remove("active"));
  document.getElementById("viewActividades").classList.add("hidden"); document.getElementById("viewAnuario").classList.add("hidden"); document.getElementById("viewMiembros").classList.add("hidden"); document.getElementById("viewMundo").classList.add("hidden"); document.getElementById("viewGoogleLogin").classList.add("hidden"); actualizarVisibilidadBackToTop();
  document.getElementById("viewMemberPin").classList.remove("hidden");
  document.getElementById("memberPinMsg").textContent="";
  document.getElementById("memberPinInput").value="";
  setTimeout(()=>document.getElementById("memberPinInput").focus(),50);
}
// Valida la clave de Miembro contra el servidor y, si es correcta, hace TODO lo que hace falta
// para dejar a la persona ya adentro (guardar la clave para la próxima visita, avisar, mostrar
// el gorro de Miembro, volver a la pestaña de actividades y refrescar los datos completos).
// Factorizado para reusarse tanto desde el formulario manual (memberPinForm) como desde el botón
// "Sí" del aviso automático (ver avisoMiembroSiBtn más abajo) -- misma lógica, dos entradas.
async function activarModoMiembro(clave, msgCarga){
  const r = await apiPost({action:"validarClaveMiembro", clave:clave}, msgCarga||"Verificando...");
  if(r.ok){
    setMemberClave_(clave);
    toast("Modo Miembro activado 🍑");
    document.getElementById("memberStatusBadge").style.display="flex";
    switchTab("actividades");
    await cargarDatos(); // vuelve a pedir los datos, ahora con la clave, para traer todo completo
  }
  return r;
}
document.getElementById("memberPinForm").addEventListener("submit", async (ev)=>{
  ev.preventDefault();
  const clave=document.getElementById("memberPinInput").value;
  if(!clave){ return; }
  document.getElementById("memberPinMsg").textContent="Verificando...";
  const r = await activarModoMiembro(clave, "Verificando...");
  document.getElementById("memberPinMsg").textContent = r.ok ? "" : (r.error||"Clave incorrecta.");
});
// ============ AVISO AUTOMÁTICO DE MODO MIEMBRO (corregido — FIX DE SEGURIDAD) ============
// Se dispara SOLO cuando la carga inicial confirma nivel==="publico" (ver restaurarSesion, al
// final del archivo) -- nadie con sesión de Staff ni clave de Miembro activa (guardada y válida)
// en este navegador. Está pensado para toda la gente que nunca leyó el anuncio y ni se entera de
// que existe el Modo Miembro.
//
// ANTES: tocar "Sí" activaba el rol de Miembro solo, sin pedir la clave, porque el valor real de
// PIN_MIEMBROS vivía hardcodeado en una constante de este mismo archivo (PIN_MIEMBROS_AUTO). Eso
// era un error de seguridad grave: cualquiera con "Ver código fuente" (o las devtools) tenía la
// clave real en texto plano, sin necesidad de que nadie se la compartiera ni de adivinarla --
// convertía el PIN en decorativo. AHORA: "Sí" NUNCA activa ningún rol por sí solo. Solo lleva a
// la persona a la pantalla donde debe escribir la clave a mano (mostrarViewMemberPin), igual que
// si hubiera entrado por el botón de Miembros del drawer. El único camino para entrar SIN
// escribir la clave sigue siendo el ya existente y legítimo: tener una clave YA GUARDADA y
// VALIDADA de una sesión anterior (localStorage/cookie, ver restaurarClaveMiembro_/
// restaurarSesion) -- y en ese caso nivel ya sería "miembro" desde la carga inicial, por lo que
// este aviso ni siquiera llegaría a mostrarse (ver el guard en restaurarSesion, al final del
// archivo). Ningún camino de este aviso otorga rol sin que la clave correcta haya sido escrita
// por la persona (ahora o en una sesión anterior) y validada por el servidor.
document.getElementById("avisoMiembroNoBtn").onclick = ()=> closeModal("avisoMiembroModal");
document.getElementById("avisoMiembroSiBtn").onclick = ()=>{
  closeModal("avisoMiembroModal");
  mostrarViewMemberPin();
};
// Flecha de herramientas de staff (Miembros): abre/cierra el panel con animación.
function setMemberTools(open){
  const b=document.getElementById("memberToolsToggle"), body=document.getElementById("memberToolsBody"); if(!b||!body) return;
  body.classList.toggle("open",open); b.setAttribute("aria-expanded",open?"true":"false");
  b.setAttribute("aria-label",open?"Ocultar herramientas de staff":"Mostrar herramientas de staff");
}
document.getElementById("memberToolsToggle").onclick=()=>setMemberTools(!document.getElementById("memberToolsBody").classList.contains("open"));
function mostrarViewMiembros(){
  document.querySelectorAll(".tab-btn").forEach(b=>b.classList.remove("active"));
  document.getElementById("viewActividades").classList.add("hidden"); document.getElementById("viewAnuario").classList.add("hidden"); document.getElementById("viewGoogleLogin").classList.add("hidden"); document.getElementById("viewMundo").classList.add("hidden"); document.getElementById("viewMemberPin").classList.add("hidden"); actualizarVisibilidadBackToTop();
  const miemEstabaOculta=document.getElementById("viewMiembros").classList.contains("hidden");
  document.getElementById("viewMiembros").classList.remove("hidden");
  document.getElementById("memberToolsRow1").classList.toggle("hidden", !staffPin);
  document.getElementById("memberToolsRow2").classList.toggle("hidden", !staffPin);
  document.getElementById("memberToolsRow3").classList.toggle("hidden", !staffPin);
  document.getElementById("memberToolsRow4").classList.toggle("hidden", !staffPin);
  document.getElementById("memberToolsToggle").classList.toggle("hidden", !staffPin);
  if(!staffPin) setMemberTools(false);
  aplicarVisibilidadMundo();
  renderMiembros();
  if(miemEstabaOculta) animarVista_("viewMiembros");
}
document.getElementById("staffDrawerBtn").onclick=()=>{
  closeDrawer();
  if(sessionToken){ abrirMenuSesion_(); return; }
  mostrarViewGoogleLogin();
};
// Mi tarjeta: la ficha de miembro de siempre, más editar mis redes, Panel de Staff y cerrar sesión.
const icono_=d=>`<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const ICO_PEND='<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M8 3v4M16 3v4M3 10h18M8.5 15l2.5 2.5 4.5-4.5"/>';
const ICO_VOZ='<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3M8 21h8"/>';
const ICO_EDITAR='<path d="M4 20l4-1L19 8a2.1 2.1 0 0 0-3-3L5 16zM14 7l3 3"/>';
const ICO_STAFF='<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>';
const MIS_REDES=[["usuarioDiscord","Discord"],["usuarioBandlab","BandLab"],["usuarioInstagram","Instagram"],["usuarioYoutube","YouTube"],["telefono","WhatsApp (con código de país)"]];
function abrirMiTarjeta_(yo){
  openMemberModal(yo.id);
  document.getElementById("memberModal").classList.add("como-seccion");
  const caja=document.getElementById("memberModalContent");
  const cabeza=caja.querySelector(".member-modal-header");
  cabeza.classList.add("mi-tarjeta");
  // Accesos propios juntos, justo debajo del nombre; "Cerrar sesión" queda aparte, al final.
  const tile=(tag,attrs,ico,txt)=>`<${tag} class="mi-tile" ${attrs}>${icono_(ico)}<span>${txt}</span></${tag}>`;
  cabeza.insertAdjacentHTML("afterend",`<div class="mi-tiles">
    ${tile("button",'type="button" id="miPend"',ICO_PEND,"Mis pendientes")}
    ${tile("button",'type="button" id="miVoz"',ICO_VOZ,"Mi test de voz")}
    ${tile("button",'type="button" id="miEditar" aria-expanded="false"',ICO_EDITAR,"Editar redes")}
    ${staffPin?tile("button",'type="button" id="menuPanelStaff"',ICO_STAFF,"Panel de Staff"):""}
  </div>
  <div id="miForm" class="hidden">${MIS_REDES.map(([k,t])=>`<div class="form-group"><label>${t}</label><input type="text" autocomplete="off" data-red="${k}" value="${escAttr(yo[k]||"")}"></div>`).join("")}
    <button type="button" class="btn-primary mi-boton" id="miGuardar">Guardar mis redes</button>
    <div class="form-group" style="margin-top:18px;"><label>Tus correos</label><div id="miCorreos" style="overflow-wrap:anywhere;"></div></div>
    <button type="button" class="btn-primary mi-boton" id="miCambiarCorreo">Cambiar correo</button></div>`);
  caja.insertAdjacentHTML("beforeend",misJustificacionesHTML_(yo));
  caja.insertAdjacentHTML("beforeend",'<button type="button" class="mi-salir" id="menuCerrarSesion">Cerrar sesión</button>');
  document.getElementById("miEditar").onclick=e=>{ const oculto=document.getElementById("miForm").classList.toggle("hidden"); e.currentTarget.setAttribute("aria-expanded",String(!oculto)); if(!oculto) pintarMisCorreos_(); };
  document.getElementById("miCambiarCorreo").onclick=()=>abrirCambioCorreo_(yo);
  document.getElementById("miGuardar").onclick=async()=>{
    const data={}; caja.querySelectorAll("[data-red]").forEach(i=>data[i.dataset.red]=i.value.trim());
    const r=await apiPost({action:"editarMisRedes",data},"Guardando...");
    if(!r.ok){ toast(r.error||"No se pudo guardar"); return; }
    toast("Redes guardadas"); await cargarDatos();
    const nuevo=miembroPorId_(yo.id); if(nuevo) abrirMiTarjeta_(nuevo);
  };
  document.getElementById("miPend").onclick=window.abrirPendientes_;
  document.getElementById("miVoz").onclick=()=>abrirMisTests_(yo);
  enlazarMenuSesion_();
}
// Los correos se piden al servidor cada vez y solo viven en pantalla: nunca van a DB, caché ni localStorage.
async function pintarMisCorreos_(){
  const el=document.getElementById("miCorreos"); if(!el) return;
  el.textContent="Cargando...";
  const r=await apiPost({action:"misCorreos"},"",true);
  if(!el.isConnected) return;
  el.innerHTML=r.ok ? ((r.correos||[]).map(c=>`<div>${escHtml(c)}</div>`).join("")||"No tienes correos asociados.") : escHtml(r.error||"No se pudieron cargar");
}
// Pedido de cambio: solo texto. Quién lo manda lo decide el servidor por la sesión.
function abrirCambioCorreo_(yo){
  const caja=document.getElementById("memberModalContent");
  caja.innerHTML=`<h3>Cambiar correo</h3>
    <div class="form-group"><label for="cc_texto">Tu solicitud</label><textarea autocomplete="off" id="cc_texto" rows="4" maxlength="500" placeholder="Hola, quiero reemplazar el correo tal por tal. / Quiero eliminar el correo tal."></textarea></div>
    <p style="font-size:12.5px;color:var(--text-dim);">Si el correo no es tuyo o no tienes acceso, no podrás iniciar sesión.</p>
    <button type="button" class="btn-primary mi-boton" id="cc_enviar">Enviar</button>
    <button type="button" class="mi-salir" id="cc_cancelar">Cancelar</button>`;
  const volver=()=>abrirMiTarjeta_(yo), enviar=document.getElementById("cc_enviar");
  document.getElementById("cc_cancelar").onclick=volver;
  enviar.onclick=async()=>{
    const campo=document.getElementById("cc_texto"), texto=campo.value.trim();
    if(!texto){ toast("Escribe tu solicitud"); return; }
    enviar.disabled=true;
    const r=await apiPost({action:"solicitudCorreo",data:{texto}},"Enviando...");
    enviar.disabled=false;
    if(!r.ok){ toast(r.error||"No se pudo enviar"); return; }
    if(!campo.isConnected) return;
    caja.innerHTML=`<h3>Solicitud enviada</h3><p>El staff la revisará.</p><button type="button" class="btn-primary mi-boton" id="cc_listo">Listo</button>`;
    document.getElementById("cc_listo").onclick=volver;
  };
}
// Ventana con los tests ya hechos; al tocar uno se abre ese resultado en Rango vocal.
async function abrirMisTests_(yo){
  const r=await apiPost({action:"miRangoVocal",token:sessionToken},"Cargando tus tests...");
  if(!r.ok){ toast(r.error||"No se pudo cargar"); return; }
  const dato=(f,re)=>{ const k=Object.keys(f).find(k=>re.test(k.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim())); return k?String(f[k]||""):""; };
  const fecha=t=>{ const d=new Date(/^\d{4}-\d\d-\d\d$/.test(t)?t+"T12:00":t); return isNaN(d)?t:d.toLocaleDateString("es",{day:"numeric",month:"short",year:"numeric"}); };
  const caja=document.getElementById("memberModalContent");
  caja.innerHTML=`<h3 style="text-align:center;">Mis tests de voz</h3>${(r.filas||[]).map((f,i)=>`<button type="button" class="mi-test" data-i="${i}"><b>${escHtml(dato(f,/^tesitura/)||dato(f,/resultado/)||"Sin resultado")}</b><span>${escHtml(dato(f,/^subtipo/).replace(/\s*\(.*$/,""))}</span><small>${escHtml(fecha(dato(f,/^fecha/)))}</small></button>`).join("")||'<div class="empty-state">Todavía no tienes un test guardado.</div>'}<button type="button" class="mi-salir" data-volver>Volver</button>`;
  caja.querySelector("[data-volver]").onclick=()=>abrirMiTarjeta_(yo);
  caja.querySelectorAll("[data-i]").forEach(b=>b.onclick=()=>{ location.href="herramientas/rango-vocal/?mio=1&i="+b.dataset.i; });
}
function enlazarMenuSesion_(){
  const panel=document.getElementById("menuPanelStaff"); if(panel) panel.onclick=abrirStaffHub;
  document.getElementById("menuCerrarSesion").onclick=()=>{ closeModal("memberModal"); cerrarSesionActual("Sesión cerrada","staff"); };
}
function abrirMenuSesion_(){
  const p=leerPerfil_();
  const yo=p.id!==undefined&&p.id!=="" ? miembroPorId_(p.id) : null;
  if(yo){ abrirMiTarjeta_(yo); return; }
  document.getElementById("memberModal").classList.add("como-seccion");
  document.getElementById("memberModalContent").innerHTML=`<div style="text-align:center;">
    ${/^https:/i.test(p.avatarUrl||"")?`<img src="${escAttr(p.avatarUrl)}" alt="" referrerpolicy="no-referrer" style="display:block;margin:0 auto;width:96px;height:96px;border-radius:50%;object-fit:cover;">`:""}
    <h3>${escHtml(p.nombre||(staffPin?"Staff":"Mi perfil"))}</h3>
    <div style="display:flex;flex-direction:column;gap:10px;">
      ${staffPin?'<button class="drawer-nav-btn" id="menuPanelStaff" style="justify-content:center;">Panel de Staff</button>':""}
      <button class="drawer-nav-btn" id="menuCerrarSesion" style="justify-content:center;">Cerrar sesión</button>
    </div></div>`;
  openModal("memberModal");
  enlazarMenuSesion_();
}
function mostrarViewGoogleLogin(){
  document.querySelectorAll(".tab-btn").forEach(b=>b.classList.remove("active"));
  document.getElementById("viewActividades").classList.add("hidden"); document.getElementById("viewAnuario").classList.add("hidden"); document.getElementById("viewMiembros").classList.add("hidden"); document.getElementById("viewMundo").classList.add("hidden"); document.getElementById("viewMemberPin").classList.add("hidden"); actualizarVisibilidadBackToTop();
  document.getElementById("viewGoogleLogin").classList.remove("hidden");
  document.getElementById("googleLoginMsg").textContent="";
  renderizarBotonGoogle();
}
document.getElementById("searchMiembros").addEventListener("input", debounce(e=>{ trackSearchUso("buscarMiembros", e.target.value); renderMiembros(e.target.value); }, 150));

/* ---------- login con Google (v20, reemplaza el sistema de PIN) ---------- */
// Se inicializa apenas el primer doGet trae el Client ID (ver cargarDatos), así nunca hace falta
// hardcodearlo acá — vive en un solo lugar (Code.gs) y viaja desde ahí.
function inicializarGoogleSignIn(clientId){
  if (!window.google || !google.accounts || !google.accounts.id) {
    // El script de Google todavía no cargó (red lenta, bloqueador, etc.): reintentamos en breve
    // en vez de romper el resto de la app, que no depende de esto para funcionar como pública.
    setTimeout(()=>inicializarGoogleSignIn(clientId), 800);
    return;
  }
  googleClientIdFront = clientId;
  google.accounts.id.initialize({ client_id: clientId, callback: manejarRespuestaGoogle, auto_select: false });
  googleSignInInicializado = true;
  renderizarBotonGoogle();
}
function renderizarBotonGoogle(){
  const cont = document.getElementById("googleSignInBtn");
  if (!cont || !googleSignInInicializado || cont.childElementCount) return;
  google.accounts.id.renderButton(cont, { theme:"outline", size:"large", shape:"pill", text:"continue_with", width:300, locale:"es" });
}
async function manejarRespuestaGoogle(response){
  // v21: el login de Google ya SOLO puede devolver rol "staff" (ver obtenerRolPorEmail_ en
  // Code.gs) — el acceso de Miembro pasa por la clave compartida (mostrarViewMemberPin), no por acá.
  document.getElementById("googleLoginMsg").textContent = "Verificando...";
  const r = await apiPost({action:"loginGoogle", credential: response.credential}, "Iniciando sesión...");
  if (r.ok) {
    const rol = r.rol==="miembro" ? "miembro" : "staff";
    sessionToken = r.token;
    localStorage.setItem("tph_session_token", r.token);
    localStorage.setItem("tph_session_rol", rol);
    guardarPerfil_(r.perfil||null);
    if(rol==="miembro") setCookieLarga_("tph_sesion_bak", r.token, 730);
    else borrarCookie_("tph_sesion_bak"); // que no quede la de un inicio anterior
    if (rol==="miembro") {
      document.getElementById("googleLoginMsg").textContent = "";
      toast("Sesión iniciada 🍑");
      borrarCacheDatos();
      switchTab("actividades");
      await cargarDatos();
      aplicarUIRol_(nivel);
      return;
    }
    document.getElementById("googleLoginMsg").textContent = "";
    toast("Modo Staff activado 🛠️");
    document.getElementById("staffStatusBadge").style.display="flex";
    document.getElementById("memberStatusBadge").style.display="flex"; // Staff incluye Miembro
    actualizarVisibilidadBackToTop();
    document.getElementById("addActBtn").classList.remove("hidden");
    document.getElementById("agendarStreamBtn").classList.remove("hidden");
    document.getElementById("assignImagesBtn").classList.remove("hidden");
    document.getElementById("importEntregasBtn").classList.remove("hidden");
    switchTab("actividades");
    await cargarDatos(); // vuelve a pedir los datos, ahora con el token, para traer todo completo
    await cargarEnlacesStaff(true); // recién ahora, con la sesión ya validada, se piden los enlaces privados (en silencio, sin tapar la vista)
    asegurarClaveMiembroDeStaff_();
  } else {
    document.getElementById("googleLoginMsg").textContent = r.error || "No se pudo iniciar sesión.";
  }
}
// Staff y Miembro conviven: salir de uno NO cierra el otro.
//  - "staff": cierra solo la sesión de Staff; la clave de Miembro (si hay) se conserva y se sigue como Miembro.
//  - "miembro": quita solo la clave de Miembro (solo se llega acá si no hay Staff activo).
// Pedir la clave de Miembro a Staff requiere la acción "obtenerClaveMiembro" en el backend (ver asegurarClaveMiembroDeStaff_).
async function asegurarClaveMiembroDeStaff_(){
  if(memberPin || !sessionToken) return;
  const tokenPedido = sessionToken;
  try{
    const r = await apiPost({action:"obtenerClaveMiembro"}, null, true);
    if(sessionToken !== tokenPedido) return; // cerró sesión mientras viajaba: no se guarda la clave
    if(r && r.ok && r.clave) setMemberClave_(r.clave);
    else console.info("[TPH][clave] El servidor no entregó la clave de Miembro a Staff (¿falta la acción obtenerClaveMiembro en Code.gs?).");
  }catch(e){ console.info("[TPH][clave] No se pudo pedir la clave de Miembro:", e); }
}
// Borra la copia y el borrador del torneo, salvo que la copia tenga cambios sin subir (no toca tph_comp_local_v1).
function borrarCopiaTorneo_(){
  try{
    if((JSON.parse(localStorage.getItem("tph_comp_cache_v1"))||{}).dirty) return;
    localStorage.removeItem("tph_comp_cache_v1"); localStorage.removeItem("tph_comp_draft_v1");
  }catch(e){}
}
async function cerrarSesionActual(mensaje, cual){
  cual = cual || "staff";
  const tokenViejo = cual==="staff" ? sessionToken : null;
  // Invalida la sesión en el servidor ANTES de soltar el token: apiPost lo toma de sessionToken al momento de llamar.
  if (tokenViejo) apiPost({action:"logout"}, null, true); // sin esperar respuesta (apiPost nunca lanza)
  window.TPH_PRE = null; // torneo precargado con el acceso anterior
  borrarCopiaTorneo_();
  if(cual==="staff"){
    sessionToken = null; staffPin = null;
    localStorage.removeItem("tph_session_token"); localStorage.removeItem("tph_session_rol");
    guardarPerfil_(null);
    borrarCookie_("tph_sesion_bak");
    enlacesStaff = null; // se borran de memoria: sin sesión activa, no deben quedar accesibles ni un momento más
    document.getElementById("staffStatusBadge").style.display="none";
    ["addActBtn","agendarStreamBtn","assignImagesBtn","importEntregasBtn","memberToolsRow1","memberToolsRow2","memberToolsRow3","memberToolsRow4","memberToolsToggle"].forEach(id=>document.getElementById(id).classList.add("hidden"));
    setMemberTools(false);
    // Sin clave de Miembro guardada no queda ningún rol: se oculta también esa insignia.
    if(!memberPin) document.getElementById("memberStatusBadge").style.display="none";
    if (window.google && google.accounts && google.accounts.id) google.accounts.id.disableAutoSelect();
  }else{
    limpiarMemberClave_("logout manual (modo miembro)");
    document.getElementById("memberStatusBadge").style.display="none";
  }
  borrarCacheDatos(); // logout explícito: no dejar teléfonos/links privados cacheados en el navegador
  actualizarVisibilidadBackToTop();
  toast(mensaje);
  cargarDatos(); // vuelve a pedir los datos con lo que quede (Miembro o público)
}
document.getElementById("staffStatusBadge").onclick=async()=>{
  if(await confirmarAccion("¿Deseas salir del modo staff?")) cerrarSesionActual(memberPin?"Saliste del modo staff (sigues como miembro)":"Saliste del modo staff","staff");
};
document.getElementById("memberStatusBadge").onclick=async()=>{
  if(staffPin){ toast("El modo miembro viene incluido con Staff. Sal de Staff primero 🍑"); return; }
  if(!await confirmarAccion("¿Deseas salir del modo miembro?")) return;
  if(sessionToken){ limpiarMemberClave_("logout de sesión de Google"); cerrarSesionActual("Saliste del modo miembro","staff"); }
  else cerrarSesionActual("Saliste del modo miembro","miembro");
};

// Saca los hashtags (#loQueSea) que ya estén escritos dentro de la Descripción. No hay columna
// nueva en la hoja: se leen directo del texto con una expresión regular, tanto para mostrarlos
// en el detalle de la actividad como para el botón "Copiar hashtags" del formulario. \p{L}
// (con la bandera "u") permite tildes/ñ dentro del hashtag, no solo a-z. Se deduplican
// preservando el orden y sin importar mayúsculas/minúsculas (#Reto y #reto cuentan como el mismo).
function extraerHashtags(texto){
  if(!texto) return [];
  const encontrados=String(texto).match(/#[\p{L}0-9_]+/gu)||[];
  const vistos=new Set(); const resultado=[];
  encontrados.forEach(tag=>{ const clave=tag.toLowerCase(); if(!vistos.has(clave)){ vistos.add(clave); resultado.push(tag); } });
  return resultado;
}
function escHtml(str){ return String(str).replace(/[&<>"']/g, s=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[s])); }
function escAttr(str){ return escHtml(str); }
// Para href: igual que escAttr, pero bloquea esquemas peligrosos (javascript:, data:, vbscript:) que escribiera alguien en un link.
function escUrl(u){ const s=String(u==null?"":u).trim(); return /^(javascript|data|vbscript):/i.test(s.replace(/[\u0000-\u0020]+/g,"")) ? "#" : escAttr(s); }

// Busca "Indicacion:" / "Indicación:" (con o sin tilde, cualquier mayuscula/minuscula) dentro de
// la descripcion YA escapada (post escHtml, por eso no hace falta volver a escapar aca) y envuelve
// SOLO esa porcion (la palabra + los dos puntos + el resto de esa misma linea) en un cuadrito para
// resaltarla. No mueve el texto de donde esta ni lo duplica -- solo lo envuelve in-place. La
// palabra "Indicacion" va en negrita, tal como se pidio.
function negritasMd_(html){ return String(html).replace(/\*\*([^*\n]+?)\*\*/g,"<strong>$1</strong>"); }
function quitarNegritasMd_(t){ return String(t||"").replace(/\*\*/g,""); }
function resaltarIndicacion(descripcionEscapada){
  const regex=/(Indicaci[oó]n)(\s*:)([^\n]*)/i;
  const m=descripcionEscapada.match(regex);
  if(!m) return descripcionEscapada;
  const cuadro=`<span class="indicacion-block"><strong>${m[1]}</strong>${m[2]}${m[3]}</span>`;
  return descripcionEscapada.slice(0,m.index)+cuadro+descripcionEscapada.slice(m.index+m[0].length);
}

// A diferencia del viejo modo Staff (que a propósito nunca se auto-activaba), restaurar una
// sesión de Google ya validada es de bajo riesgo: si el token guardado venció o fue revocado
// desde "AccesoAutorizado", el propio doGet ya contesta nivel:"publico" y cargarDatos() limpia
// el estado local sola (ver ahí). No hace falta un segundo viaje de red para confirmar nada.
