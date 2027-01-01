/* ---------- carga ---------- */
// ============ CACHE LOCAL DE DATOS (carga instantánea) ============
// Grupo chico (~30 personas) que casi no cambia de un día a otro: no tiene sentido que CADA
// carga de la página espere a Sheets/Apps Script desde cero. Guardamos la última respuesta buena
// en localStorage y la mostramos de inmediato al abrir la página, mientras se pide la versión
// fresca por detrás — si hay algo nuevo, la pantalla se actualiza sola en cuanto llega.
// Si la carga fresca falla (Apps Script dormido, hipo momentáneo, etc.), la persona se queda
// viendo la última versión guardada en vez de una pantalla de error, con solo un aviso discreto.
const CACHE_DATOS_KEY = "tph_data_cache";
function leerCacheDatos(){
  try{
    const raw = localStorage.getItem(CACHE_DATOS_KEY);
    if(!raw) return null;
    const parsed = JSON.parse(raw);
    if(!parsed || typeof parsed!=="object" || !Array.isArray(parsed.actividades) || !Array.isArray(parsed.anuario)) return null;
    return parsed;
  }catch(e){ return null; }
}
function guardarCacheDatos(datos, rawYa){
  try{ localStorage.setItem(CACHE_DATOS_KEY, rawYa || JSON.stringify(datos)); }
  catch(e){ /* localStorage lleno/deshabilitado: no rompe nada, solo no queda cache para la próxima */ }
  idbGuardarDatos_(datos); // copia de respaldo en IndexedDB (app instalada: más duradera que localStorage)
}
function borrarCacheDatos(){
  try{ localStorage.removeItem(CACHE_DATOS_KEY); }catch(e){}
  idbBorrarDatos_();
}

// ============ RESPALDO EN INDEXEDDB (app instalable) ============
// Segunda copia de los datos. Si el navegador vacía localStorage entre visitas, al abrir la app se
// restaura desde acá y nunca se arranca "en blanco". Todo es silencioso: si IndexedDB falla, la app
// sigue funcionando solo con localStorage como antes.
function idbAbrir_(){
  return new Promise((resolve, reject)=>{
    try{
      const rq = indexedDB.open("tph_db", 1);
      rq.onupgradeneeded = ()=>{ rq.result.createObjectStore("kv"); };
      rq.onsuccess = ()=>resolve(rq.result);
      rq.onerror = ()=>reject(rq.error);
    }catch(e){ reject(e); }
  });
}
async function idbGuardarDatos_(datos){
  try{
    const db = await idbAbrir_();
    db.transaction("kv","readwrite").objectStore("kv").put(JSON.stringify(datos), CACHE_DATOS_KEY);
  }catch(e){ /* sin IndexedDB: se ignora */ }
}
async function idbBorrarDatos_(){
  try{
    const db = await idbAbrir_();
    db.transaction("kv","readwrite").objectStore("kv").delete(CACHE_DATOS_KEY);
  }catch(e){}
}
// Si localStorage no tiene datos pero IndexedDB sí, los vuelve a poner en localStorage.
async function restaurarCacheDesdeIDB_(){
  try{
    if(localStorage.getItem(CACHE_DATOS_KEY)) return;
    const db = await idbAbrir_();
    const raw = await new Promise((resolve, reject)=>{
      const rq = db.transaction("kv","readonly").objectStore("kv").get(CACHE_DATOS_KEY);
      rq.onsuccess = ()=>resolve(rq.result); rq.onerror = ()=>reject(rq.error);
    });
    if(raw){ try{ localStorage.setItem(CACHE_DATOS_KEY, raw); }catch(e){} }
  }catch(e){}
}

// FIX (condición de carrera): si dos cargarDatos() quedan "en vuelo" al mismo tiempo (ej: acabás
// de validar la clave de Miembro / loguearte con Google, y una llamada más VIEJA -- disparada
// ANTES de eso, sin sesión todavía -- tarda más en responder), esa respuesta vieja podía llegar
// DESPUÉS y pisar el estado recién logueado, disparando "clave inválida" y BORRANDO la clave que
// se acababa de guardar bien (visto en consola: "guardada" seguido casi al instante de
// "BORRADA... clave cambiada o inválida", sin que la clave realmente estuviera mal).
// cargaDatosSeq_ es un contador que sube en cada llamada nueva; cada llamada recuerda SU número
// al arrancar y, si para cuando su respuesta llega ya hay una llamada más nueva en curso, se
// descarta por completo (nunca pinta nada ni toca sessionToken/memberPin) -- así SIEMPRE gana la
// petición más reciente, nunca la que simplemente tardó más en volver.
let cargaDatosSeq_ = 0;

// DAT-002/005: al cerrar sesión o perder permisos no debe quedar nada privado en memoria ni en pantalla,
// aunque no haya conexión para pedir la versión pública. credDB_ = con qué credenciales se cargó lo que hay en DB.
let credDB_ = {token:null, pin:null};
function perdioAcceso_(){ return !!((credDB_.token && !sessionToken) || (credDB_.pin && !memberPin)); }
// Cierra las ventanas abiertas y vacía lo que se dibuja con datos de miembros.
function cerrarVistasPrivadas_(){
  if(!sessionToken) enlacesStaff = null;
  document.querySelectorAll(".modal-overlay.open").forEach(m=>{ if(m.id && m.id!=="confirmDialog") closeModal(m.id); });
  document.querySelectorAll(".modal-overlay form").forEach(f=>f.reset());
  document.querySelectorAll("#memberEditModal input:not([type=checkbox]):not([type=radio]):not([type=file]), #memberEditModal textarea").forEach(i=>{ i.value=""; });
  ["memberModalContent","medallasContent","miembrosConteoContenido","vipResumen","vipImportLog","boteInfo","boteLista","en_chipGrid","ee_info","ee_chipGrid",
   "asignarEntregaInfo","asignarChipGrid","aa_body","importRevisionResumen","importRevisionLista","pasarListaMultiLista","pasarListaBody","faltantesInfo",
   "faltantesLista","mundoResultados"].forEach(id=>{ const el=document.getElementById(id); if(el) el.innerHTML=""; });
  try{ if(globoInstancia) globoInstancia.htmlElementsData([]); }catch(e){}
  try{ localStorage.removeItem("tph_torneo_card"); }catch(e){}
}
// Suelta los datos cargados con un acceso que ya no se tiene (lo público vuelve con la carga siguiente).
function olvidarDatosPrivados_(){
  DB = { actividades: [], entregas: [], miembros: [], bote: [], anuario: [], periodos: [], historialCastigos: [],
    enlacesPublicos: DB.enlacesPublicos, googleClientId: DB.googleClientId };
  nivel = memberPin ? "miembro" : "publico";
  credDB_ = {token:sessionToken, pin:memberPin};
  cerrarVistasPrivadas_();
  aplicarUIRol_(nivel);
  aplicarModulos(); aplicarVisibilidadBuzon(); aplicarVisibilidadMundo();
  renderTodoPreservandoScroll_();
}
// Si en OTRA pestaña se cierra la sesión o se sale del modo miembro, esta también lo suelta.
window.addEventListener("storage", e=>{
  if(e.newValue!==null) return;
  const sinSesion = e.key==="tph_session_token" && !!sessionToken;
  const sinClave = e.key==="tph_member_clave" && !!memberPin;
  if(!sinSesion && !sinClave) return;
  if(sinSesion){
    sessionToken = null; staffPin = null;
    ["memberToolsRow1","memberToolsRow2","memberToolsRow3","memberToolsRow4","memberToolsToggle"].forEach(id=>document.getElementById(id).classList.add("hidden"));
    setMemberTools(false);
    guardarPerfil_(null);
  }
  if(sinClave) memberPin = null;
  cargarDatos();
});

async function cargarDatos(){
  const miSeq_ = ++cargaDatosSeq_;
  if(perdioAcceso_()) olvidarDatosPrivados_();
  const cachePrevio = leerCacheDatos();
  let rawCachePrevio = null; try{ rawCachePrevio = localStorage.getItem(CACHE_DATOS_KEY); }catch(e){}
  const yaHabiaAlgoEnPantalla = !!cachePrevio || (DB && Array.isArray(DB.actividades) && (DB.actividades.length > 0 || DB.anuario.length > 0));
  // PERF: la petición de red sale PRIMERO y el caché se pinta mientras viaja (antes se pintaba todo el caché y
  // recién después salía la petición, así que el tiempo de pintado se sumaba a la espera). Mismo resultado, más rápido.
  // silencioso=true en cuanto ya había algo pintado en pantalla (de cache, o porque esta
  // llamada viene de después de guardar/borrar algo con la app ya cargada antes): la barrita
  // del header se anima, pero la persona sigue viendo e interactuando con todo — nunca vuelve
  // a aparecer la pantalla de carga completa en ese caso.
  const pedidoRed_ = apiGet(yaHabiaAlgoEnPantalla);
  pedidoRed_.catch(()=>{}); // evita aviso de "promesa sin capturar" si el pintado del caché lanzara antes de llegar al await
  if(cachePrevio){
    // Paso 1 (instantáneo, sin esperar red): pinta lo último guardado ya mismo.
    // esCache=true: esto es solo una vista previa con datos posiblemente viejos, nunca debe
    // decidir por sí sola borrar sessionToken/memberPin (ver aplicarDatosCargados_ para el porqué).
    aplicarDatosCargados_(cachePrevio, true);
  }
  try{
    const nuevo = await pedidoRed_;
    if(miSeq_ !== cargaDatosSeq_) return; // ya hay una llamada más nueva en curso: esta respuesta quedó vieja, se ignora entera
    if(!nuevo || typeof nuevo!=="object" || nuevo.ok===false || !Array.isArray(nuevo.actividades) || !Array.isArray(nuevo.anuario)){
      throw new Error((nuevo && nuevo.error) ? nuevo.error : "Respuesta inesperada del servidor: "+JSON.stringify(nuevo).slice(0,200));
    }
    // PERF: si lo que llegó es idéntico a lo que ya se pintó desde el caché, no hay nada nuevo que dibujar:
    // se evita reescribir el caché (localStorage + IndexedDB) y repintar todo el feed/anuario/miembros.
    let rawNuevo = null; try{ rawNuevo = JSON.stringify(nuevo); }catch(e){}
    const identico = !!(cachePrevio && rawNuevo && rawCachePrevio === rawNuevo);
    if(!identico) guardarCacheDatos(nuevo, rawNuevo);
    aplicarDatosCargados_(nuevo, false, identico);
  }
  catch(err){
    if(miSeq_ !== cargaDatosSeq_) return; // idem: un error de una llamada vieja tampoco debe pisar nada
    console.error("Error cargando datos:", err);
    if(yaHabiaAlgoEnPantalla){
      // Ya se está viendo algo (cache o lo que ya estaba pintado) — solo se avisa, sin tapar
      // la pantalla ni interrumpir a la persona.
      toast("No se pudo actualizar ahora, viendo la última versión guardada ⚠️");
    }else{
      document.getElementById("actividadesFeed").innerHTML=`<iframe class="sin-juego" src="404.html?sin=1" title="Sin conexión: juego del durazno"></iframe><div class="empty-state">No se pudo conectar con la base de datos.<br><span style="font-size:11px;opacity:0.6;">${escHtml(err.message||String(err))}</span></div>`;
    }
  }
}

/* GRUPALES sin tocar el backend: el Code.gs viejo no conoce la columna «grupales», así que las líneas grupales se guardan dentro de
   «mencionesHonorificas» con la marca «[G] ». Al leer se separan (y así NO cuentan como mención ni como medalla); al escribir se vuelven a marcar. */
const GRU_MARCA_="[G] ";
function anuSepararGrupales_(datos){
  try{ (datos&&datos.anuario||[]).forEach(r=>{
    const men=[], gru=[], visto=new Set();
    const add=l=>{ const k=l.trim().toLowerCase(); if(k&&!visto.has(k)){ visto.add(k); gru.push(l.trim()); } };
    String(r.grupales||"").split("\n").filter(l=>l.trim()).forEach(add);
    String(r.mencionesHonorificas||"").split("\n").filter(l=>l.trim()).forEach(l=>{ if(l.trim().startsWith(GRU_MARCA_.trim())) add(l.trim().slice(GRU_MARCA_.trim().length).trim()); else men.push(l); });
    r.mencionesHonorificas=men.join("\n"); r.grupales=gru.join("\n");
  }); }catch(_){}
  return datos;
}
function anuCodificarGrupales_(data){
  if(!data||typeof data!=="object") return data;
  const g=String(data.grupales||"").split("\n").map(l=>l.trim()).filter(Boolean);
  const m=String(data.mencionesHonorificas||"").split("\n").filter(l=>l.trim()&&!l.trim().startsWith(GRU_MARCA_.trim()));
  return Object.assign({},data,{mencionesHonorificas:[...m,...g.map(l=>GRU_MARCA_+l)].join("\n")});
}
function aplicarDatosCargados_(datos, esCache, sinRepintar){
  const estadoAntes_ = [sessionToken, memberPin, staffPin];
  DB = asegurarIds_(anuSepararGrupales_(datos));
  // "nivel" sale SIEMPRE de lo que el servidor resolvió — nunca de lo que el cliente cree
  // tener. Staff: a partir del token de sesión (ver validarSesion_ en Code.gs). Miembro: a
  // partir de la clave que se mandó en la misma request (ver doGet, v21). Si ninguno de los dos
  // resultó válido, el servidor ya contestó nivel:"publico" y acá se limpia el estado local que
  // haya quedado guardado.
  //
  // FIX (bug de Miembros): esta función se llama dos veces por cada cargarDatos() — primero con
  // los datos VIEJOS de localStorage (esCache=true, solo para pintar algo instantáneo en pantalla)
  // y después con la respuesta FRESCA del servidor (esCache=false/undefined, la única que de
  // verdad vale como autoridad). Antes, la pasada con datos viejos también podía borrar
  // sessionToken/memberPin si esa caché vieja tenía nivel "publico" (ej: se guardó ANTES de
  // activar el modo Miembro) — y como esto pasa ANTES de armar la petición fresca (ver
  // cargarDatos/apiGet, que arman ?clave= leyendo la variable memberPin en ese momento), la
  // clave recién borrada nunca llegaba a mandarse, el servidor confirmaba "publico", y la app
  // quedaba trabada ahí para siempre (y el PIN guardado se perdía). Por eso: mientras esCache
  // sea true, "nivel" y las variables se usan solo para PINTAR, nunca para borrar credenciales
  // guardadas — esa decisión se deja exclusivamente para cuando llega la respuesta real.
  nivel = DB.nivel || "publico";
  staffPin = (nivel==="staff") ? sessionToken : null;
  if (!esCache) {
    if (sessionToken && DB.sesion) guardarPerfil_(DB.sesion);
    if (sessionToken && (nivel==="publico" || DB.sesion===null)) {
      // La sesión guardada ya no sirve (venció o fue revocada desde "AccesoAutorizado"): se limpia
      // para no seguir mandando un token muerto en cada request. También se borra el cache local:
      // no tiene sentido dejar datos de staff/miembro (teléfonos, links privados) guardados en el
      // navegador de alguien cuya sesión ya no es válida.
      sessionToken = null;
      staffPin = null;
      enlacesStaff = null;
      localStorage.removeItem("tph_session_token");
      localStorage.removeItem("tph_session_rol");
      borrarCookie_("tph_sesion_bak"); // si no, restaurarSesion la revive en la próxima visita
      guardarPerfil_(null);
      borrarCacheDatos();
    }
    if (memberPin && nivel!=="miembro") {
      if (DB.claveMiembroProblema === "bloqueado") {
        // Bloqueo temporal por fuerza bruta (8 intentos fallidos de CUALQUIERA en el equipo, no
        // necesariamente vos) — la clave guardada sigue siendo válida, así que NO se borra. Se
        // avisa para que no cunda el pánico, y apenas pase el bloqueo (máx. 15 min) vuelve a
        // funcionar solo, sin tener que volver a escribir el PIN.
        toast("⏳ PIN de Miembro bloqueado temporalmente (demasiados intentos). Tu clave guardada sigue siendo válida, se reactiva sola en unos minutos.");
      } else if (DB.claveMiembroProblema === "incorrecta") {
        // La clave guardada ya no sirve de verdad (por ejemplo, un admin la cambió): acá sí se borra.
        limpiarMemberClave_("el servidor confirmó claveMiembroProblema='incorrecta' (clave cambiada o inválida)");
      }
      // FIX ("casi siempre me pide la clave"): ANTES se borraba en CUALQUIER otro caso donde nivel no
      // fuera "miembro". Pero doGet (Code.gs) manda nivel "staff" apenas hay una sesión de Google
      // válida, y en ese caso ni siquiera mira la clave de Miembro -- así que cada Staff que alguna
      // vez tuvo guardada la clave perdía la clave en su primera carga como Staff. Y como la sesión de
      // Staff dura máximo 6 horas (DURACION_SESION_SEGUNDOS), al vencer volvía a quedar como público,
      // sin clave guardada, y la app la pedía de nuevo. Ahora solo se borra cuando el servidor dice
      // explícitamente que la clave es incorrecta (Code.gs manda eso SOLO cuando la clave enviada no
      // coincide con PIN_MIEMBROS); en cualquier otro caso (Staff con sesión activa, respuesta rara) se
      // conserva.
    }
  }
  // La respuesta del servidor acaba de quitar un acceso (sesión vencida o clave cambiada): se cierra lo que estaba abierto.
  if(!esCache && perdioAcceso_()) cerrarVistasPrivadas_();
  credDB_ = {token:sessionToken, pin:memberPin};
  // Rol en pantalla YA: con caché vieja que dice "publico" pero con credenciales guardadas, se mantiene el rol optimista
  // (no se apaga ni parpadea); con la respuesta real del servidor se aplica el rol verdadero.
  aplicarUIRol_((esCache && nivel==="publico") ? rolGuardadoOptimista_() : nivel);
  if (DB.googleClientId && !googleSignInInicializado) inicializarGoogleSignIn(DB.googleClientId);
  aplicarEnlacesPublicos();
  aplicarModulos();
  aplicarVisibilidadBuzon();
  aplicarVisibilidadMundo();
  renderDiasSin();
  renderProximoStream();
  // Mismos datos que ya están pintados y mismas credenciales: no hace falta repintar (se ve idéntico).
  if(sinRepintar && estadoAntes_[0]===sessionToken && estadoAntes_[1]===memberPin && estadoAntes_[2]===staffPin) return;
  renderTodoPreservandoScroll_();
}

// Muestra/oculta lo que depende del rol: insignia 👑/🍑 y botones de Staff. Antes solo se mostraban DESPUÉS de que
// terminaba la petición de red; ahora se aplican apenas se sabe el rol (credenciales guardadas → caché → respuesta real).
function aplicarUIRol_(nivelUI){
  const esStaff = nivelUI==="staff", esMiembro = nivelUI==="miembro";
  const bS = document.getElementById("staffStatusBadge"), bM = document.getElementById("memberStatusBadge");
  const dS = esStaff ? "flex" : "none", dM = (esMiembro || esStaff) ? "flex" : "none"; // Staff incluye Miembro
  if(bS.style.display !== dS) bS.style.display = dS;
  if(bM.style.display !== dM) bM.style.display = dM;
  ["addActBtn","agendarStreamBtn","assignImagesBtn","importEntregasBtn"].forEach(id=>document.getElementById(id).classList.toggle("hidden", !esStaff));
  document.getElementById("miembrosBoteBtn").classList.toggle("hidden", !esStaff); // El Bote: solo modo Staff
  actualizarVisibilidadBackToTop();
  pintarBotonSesion_();
}
function leerPerfil_(){ try{ return JSON.parse(localStorage.getItem("tph_perfil"))||{}; }catch(e){ return {}; } }
function guardarPerfil_(p){
  try{ if(p) localStorage.setItem("tph_perfil", JSON.stringify(p)); else localStorage.removeItem("tph_perfil"); }catch(e){}
  pintarBotonSesion_();
}
// Botón de la barra lateral: "Iniciar sesión", o la foto y el nombre de quien ya entró.
function pintarBotonSesion_(){
  const b=document.getElementById("staffDrawerBtn"); if(!b) return;
  if(!b.dataset.icono) b.dataset.icono=(b.querySelector("svg")||{}).outerHTML||"";
  const p=sessionToken?leerPerfil_():{};
  const foto=/^https:/i.test(p.avatarUrl||"") ? `<img src="${escAttr(p.avatarUrl)}" alt="" referrerpolicy="no-referrer" class="perfil-foto">` : b.dataset.icono;
  const texto=sessionToken ? (p.nombre || (staffPin?"Staff":"Mi perfil")) : "Iniciar sesión";
  if(window.pintarPendientesBtn_) window.pintarPendientesBtn_();
  b.classList.toggle("con-sesion", !!sessionToken);
  b.innerHTML=foto+`<span${sessionToken?' class="perfil-nombre"':""}>${escHtml(texto)}</span>`;
}
// Rol "optimista" a partir de lo guardado en este dispositivo (solo para mostrar la UI al instante; el servidor confirma después).
function rolGuardadoOptimista_(){
  if(sessionToken) return localStorage.getItem("tph_session_rol")==="miembro" ? "miembro" : "staff";
  if(memberPin) return "miembro";
  return "publico";
}

// Los enlaces públicos (Regalito, Anuario público) llegan en CADA carga de datos (enlacesPublicos,
// visible sin sesión a propósito) y se aplican acá, así el panel "Actualizar Enlaces" realmente
// cambia el comportamiento de la página sin tener que editar el HTML.
function aplicarEnlacesPublicos(){
  const ep = DB.enlacesPublicos || {};
  const regalito = ep.CFG_REGALITO_LINK;
  const btnRegalito = document.getElementById("regaloTop");
  if(regalito) btnRegalito.href = regalito;
  // Oculto para visitantes sin clave; visible para Miembro y Staff.
  btnRegalito.classList.toggle("hidden", nivel==="publico");
}

// ============ MÓDULOS (carpeta modulos/) ============
// Cada módulo es una carpeta del repo: modulos/<id>/index.html + modulo.json ({nombre, icono, descripcion, niveles, orden}).
// Para agregar uno basta con subir su carpeta: NO hace falta tocar este index. El staff lo prende/apaga desde
// 🛠️ Staff > 🧩 Módulos (el estado vive en el servidor: por defecto TODOS están desactivados).
// El módulo se abre en una ventana a pantalla completa (iframe del MISMO sitio) y lee de acá nivel/sesión.
const MODULOS_DIR = "modulos/";
const MODULO_ID_RE = /^[a-z0-9_-]{1,40}$/;
const _modInfoCache = {};
async function infoModulo_(id){
  if(id in _modInfoCache) return _modInfoCache[id];
  let info = null;
  try{
    const r = await fetch(MODULOS_DIR+id+"/modulo.json",{cache:"no-cache"});
    if(r.ok){ const j = await r.json(); if(j && typeof j==="object") info = j; }
  }catch(e){}
  _modInfoCache[id] = info;
  return info;
}
// Precarga: apenas se sabe que Competencia está activa, se pide el torneo en segundo plano. Cuando alguien
// abre el módulo la respuesta ya está lista (el módulo la consume desde window.TPH_PRE) y entra casi al instante.
function precargarCompetencia_(){
  try{
    if(nivel!=="staff" && nivel!=="miembro") return;
    if(window.TPH_PRE && Date.now()-window.TPH_PRE.t < 20000) return;
    const q = new URLSearchParams({accion:"obtenerTorneo", token:sessionToken||"", clave:memberPin||"", desdeRev:0});
    if(noTrack) q.set("notrack","1");
    window.TPH_PRE = {t:Date.now(), p:fetch(APPS_SCRIPT_URL+"?"+q.toString()).then(r=>r.json()).catch(()=>null)};
  }catch(e){}
}
let _ultimaClaveMod_ = "";
async function aplicarModulos(){
  if(window.renderTorneoCard) window.renderTorneoCard(); // tarjeta del torneo, arriba de Actividades
  const cont = document.getElementById("modulosBar");
  if(!cont) return;
  const activos = Object.keys(DB.modulos||{}).filter(k=>DB.modulos[k]===true && MODULO_ID_RE.test(k));
  if(nivel==="staff" && !activos.includes("competencia")) activos.push("competencia"); // Staff la usa aunque no esté publicada
  // PERF: aplicarModulos corre tras CADA recarga de datos (cada guardado). Si nada cambió, no se vuelve a pedir ni a dibujar nada.
  const claveMod_ = nivel+"|"+activos.sort().join(",");
  if(claveMod_===_ultimaClaveMod_ && (cont.children.length>0 || nivel==="publico" || !activos.length || activos.join()==="competencia")) return; // si el menú se vació por fuera, se vuelve a dibujar
  _ultimaClaveMod_ = claveMod_;
  if(nivel==="publico" || !activos.length){ cont.innerHTML=""; return; }
  // PERF: ya NO se precarga el torneo en cada carga de la app (era un pedido extra a Apps Script que casi nunca se usaba).
  // Se precarga solo cuando la persona se acerca/toca el botón del módulo (ver abajo) o lo abre.
  const infos = await Promise.all(activos.map(async id=>Object.assign({id,nombre:id,icono:"🧩",niveles:["staff","miembro"],orden:99}, await infoModulo_(id)||{})));
  const visibles = infos.filter(m=>m.id!=="competencia" && (m.niveles||["staff","miembro"]).includes(nivel)).sort((a,b)=>(a.orden||99)-(b.orden||99));
  cont.innerHTML = visibles.map(m=>`<button type="button" class="pill-toggle modulo-btn" data-mod="${escAttr(m.id)}"><span>${escAttr(m.nombre||m.id)}</span></button>`).join("");
  cont.querySelectorAll(".modulo-btn").forEach(b=>{
    b.onclick=()=>abrirModulo(b.dataset.mod);
    const pre=()=>{ if(b.dataset.mod==="competencia") precargarCompetencia_(); };
    b.addEventListener("pointerenter",pre,{passive:true}); b.addEventListener("touchstart",pre,{passive:true});
  });
}
let _moduloBodyOverflow = "";
let _moduloScrollY = 0;
async function abrirModulo(id){
  if(!MODULO_ID_RE.test(id)) return;
  if(id==="competencia") precargarCompetencia_();
  // "herramientas" no es un módulo activable: es una página fija (carpeta herramientas/) que se abre igual, en esta misma ventana.
  const esHerr = id==="herramientas";
  if(!esHerr) trackUI("modulo_"+id);
  const info = esHerr ? null : await infoModulo_(id);
  const base = esHerr ? "herramientas/" : MODULOS_DIR+id+"/";
  const archivo = (info && typeof info.archivo==="string" && /^[A-Za-z0-9_.-]{1,60}\.html$/.test(info.archivo)) ? info.archivo : "index.html";
  let ov = document.getElementById("moduloOverlay");
  if(!ov){ ov = document.createElement("div"); ov.id="moduloOverlay"; document.body.appendChild(ov); }
  ov.innerHTML = `<iframe src="${base}${archivo}" title="${escAttr(id)}" allow="clipboard-write"></iframe>`;
  ov.classList.add("open");
  _moduloScrollY = window.scrollY || document.body.scrollTop || 0;
  document.body.classList.add("modulo-abierto");
  try{ if(globoInstancia && globoInstancia.pauseAnimation) globoInstancia.pauseAnimation(); }catch(e){}
  _moduloBodyOverflow = document.body.style.overflow; document.body.style.overflow = "hidden";
  try{ history.pushState({modulo:id},""); }catch(e){}
}
function cerrarModulo(desdePopstate){
  const ov = document.getElementById("moduloOverlay");
  if(!ov || !ov.classList.contains("open")) return;
  // Antes de destruir el iframe, el módulo sube lo que tenga pendiente (si no, el último cambio podía perderse).
  try{ const f = ov.querySelector("iframe"); if(f && f.contentWindow && f.contentWindow.TPH_flushNow) f.contentWindow.TPH_flushNow(); }catch(e){}
  ov.classList.remove("open"); ov.innerHTML = "";
  window.dispatchEvent(new Event("tph:modulo-cerrado"));
  document.body.classList.remove("modulo-abierto");
  try{ if(globoInstancia && globoInstancia.resumeAnimation) globoInstancia.resumeAnimation(); }catch(e){}
  document.body.style.overflow = _moduloBodyOverflow;
  if(desdePopstate!==true){ try{ if(history.state && history.state.modulo) history.back(); }catch(e){} }
}
window.addEventListener("popstate",()=>cerrarModulo(true));

// Sección "🧩 Módulos" del Panel de Staff: descubre las carpetas de modulos/ en GitHub y muestra un interruptor por módulo.
async function listarModulosRepo_(){
  try{
    const r = await fetch("https://api.github.com/repos/TeamPeachesOff/TeamPeachesHub/contents/modulos?ref=main",{headers:{Accept:"application/vnd.github+json"}});
    if(r.ok){ const j = await r.json(); const ids = (Array.isArray(j)?j:[]).filter(x=>x.type==="dir" && MODULO_ID_RE.test(x.name)).map(x=>x.name); if(ids.length) return ids; }
  }catch(e){}
  return ["competencia"]; // respaldo si GitHub no responde
}
async function cargarHubModulos(){
  const box = document.getElementById("hubModulos");
  if(!box) return;
  const ids = await listarModulosRepo_();
  const infos = (await Promise.all(ids.map(async id=>{ const i = await infoModulo_(id); return i ? Object.assign({id},i) : null; }))).filter(Boolean);
  const r = await apiPost({action:"obtenerModulos"}, null, true);
  if(!document.getElementById("hubModulos")) return; // el panel se cerró mientras cargaba
  if(!(r && r.ok)){ box.innerHTML = `<div class="hub-mod-vacio">⚠️ No se pudo leer el estado de los módulos (¿ya publicaste la versión nueva de Code.gs?).</div>`; return; }
  const estado = r.modulos || {};
  if(!infos.length){ box.innerHTML = `<div class="hub-mod-vacio">No hay módulos en la carpeta <b>modulos/</b> del repositorio.</div>`; return; }
  box.innerHTML = infos.sort((a,b)=>(a.orden||99)-(b.orden||99)).map(m=>`<div class="hub-mod"><span class="hm-ic">${escAttr(m.icono||"🧩")}</span><div class="hm-tx"><b>${escAttr(m.nombre||m.id)}</b><small data-est="${escAttr(m.id)}">${estado[m.id]===true?"Activado · lo ven staff y miembros":"Desactivado · nadie lo ve"}${m.descripcion?" — "+escAttr(m.descripcion):""}</small></div><button type="button" class="hm-open" data-id="${escAttr(m.id)}" title="Abrir sin activarlo para el público (solo lo ves tú)" aria-label="Abrir ${escAttr(m.nombre||m.id)} sin activarlo para el público">Abrir</button><button type="button" class="hm-sw ${estado[m.id]===true?"on":""}" data-id="${escAttr(m.id)}" role="switch" aria-checked="${estado[m.id]===true}" aria-label="Activar ${escAttr(m.nombre||m.id)}"></button></div>`).join("");
  box.querySelectorAll(".hm-open").forEach(bt=>{ bt.onclick=()=>abrirModulo(bt.dataset.id); });   // staff: entrar sin activarlo para el público
  box.querySelectorAll(".hm-sw").forEach(sw=>{
    sw.onclick = async ()=>{
      const id = sw.dataset.id, nuevo = !sw.classList.contains("on");
      sw.disabled = true;
      const res = await apiPost({action:"guardarModulos", modulos:{[id]:nuevo}}, null, true);
      sw.disabled = false;
      if(res && res.ok){
        sw.classList.toggle("on", nuevo); sw.setAttribute("aria-checked", String(nuevo));
        const sm = box.querySelector('small[data-est="'+id+'"]'); if(sm) sm.textContent = nuevo ? "Activado · lo ven staff y miembros" : "Desactivado · nadie lo ve";
        DB.modulos = Object.assign({}, DB.modulos, {[id]:nuevo});
        aplicarModulos();
        toast(nuevo ? "Módulo activado ✅" : "Módulo desactivado");
      } else toast("Error: "+((res&&res.error)||"no se pudo guardar"));
    };
  });
}

// Buzón Anónimo y Reportar Error: ocultos solo para el público sin clave. Visibles para
// Miembro y Staff (misma regla que el botón de Regalito, arriba).
function aplicarVisibilidadBuzon(){
  const esPublico = nivel==="publico";
  document.getElementById("buzonDrawerBtn").classList.toggle("hidden", esPublico);
  document.getElementById("reporteDrawerBtn").classList.toggle("hidden", esPublico);
}

// Mundo Peaches (globo 3D) y el botón de Chambeadores 🏆 junto a la barra de búsqueda: ambos
// solo para Miembro + Staff (mismos datos completos que ya viajan con nivel completo). Para
// nivel "publico" DB.miembros llega vacío desde el backend, así que el top de Chambeadores no
// tendría a quién mostrar -- por eso se oculta igual que el globo.
function aplicarVisibilidadMundo(){
  const esPublico = nivel==="publico";
  document.getElementById("mundoPeachesBtn").classList.toggle("hidden", esPublico);
  document.getElementById("chambeadoresTrofeoBtn").classList.toggle("hidden", esPublico);
}
