// Si el navegador restaura esta página desde su caché de "atrás/adelante" (bfcache), el DOM puede
// quedar congelado a mitad de una actualización (ej. justo cuando un innerHTML se estaba
// reescribiendo) y se ve "crudo"/sin estilo.
// FIX: esto pasa MUY seguido en celular (alcanza con cambiar de app un momento y volver), y antes
// se "arreglaba" con un location.reload() completo — eso disparaba la pantalla de carga de peaches
// tapando todo cada vez, justo lo que la caché de datos (ver CACHE_DATOS_KEY) se agregó para evitar.
// En vez de una recarga completa, simplemente volvemos a pintar todo desde los datos que ya
// tenemos en memoria (arregla cualquier DOM a medio pintar) y de paso refrescamos en segundo plano
// con cargarDatos() — silencioso porque ya hay algo en pantalla, así nunca tapa la vista.
window.addEventListener("pageshow", function(e){
  if (e.persisted) {
    if (DB && Array.isArray(DB.actividades) && DB.actividades.length > 0) {
      renderTodoPreservandoScroll_();
    }
    cargarDatos();
  }
});
// FIX (la app "te movía" de donde estabas al volver de otra app en el celular, o al terminar
// una carga de datos en segundo plano): renderActividades/renderAnuario/renderMiembros
// reconstruyen su sección entera con innerHTML, y aunque el contenido termine siendo prácticamente
// el mismo, ese reemplazo puede correr el scroll (sobre todo si algo cambió de alto arriba de
// donde estabas viendo). Acá se guarda la posición exacta ANTES de reconstruir y se restaura
// JUSTO después, en el mismo tick — así, salvo que de verdad haya contenido nuevo que cambie el
// alto de la página, la persona se queda mirando lo mismo que estaba viendo.
// NOTA: quien scrollea de verdad es <body>, no window (ver comentario en el CSS de body / en
// actualizarVisibilidadBackToTop más abajo), por eso se lee/restaura body.scrollTop.
function renderTodoPreservandoScroll_(){
  const scrollPrevio = document.body.scrollTop;
  renderActividades(); renderAnuario(); renderMiembros();
  document.body.scrollTop = scrollPrevio;
}
const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbwcnPM10DeRLE6ReNX_AqeViRfKkHjpflT-QCw05oW_L8n5ohrDhfR_iPuzTqYNrG8H4A/exec";
const LOGO_DEFAULT = "https://raw.githubusercontent.com/TeamPeachesOff/TeamPeachesHub/main/media/marca/Logos/PeachesLogo.jpeg";
const LOGO_FALLBACK = "https://i.imgur.com/wusLyff.jpeg";
const MESES = ["ene","feb","mar","abr","may","jun","jul","ago","sep","oct","nov","dic"];
// Nombres completos, solo para que el buscador (más abajo) pueda matchear "septiembre" además
// de "sep". La UI de fechas sigue usando el arreglo abreviado de arriba, no se toca nada de eso.
const MESES_LARGOS = ["enero","febrero","marzo","abril","mayo","junio","julio","agosto","septiembre","octubre","noviembre","diciembre"];
const MESES_LARGO = ["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"];

let DB = { actividades: [], entregas: [], miembros: [], bote: [], anuario: [], periodos: [], historialCastigos: [] };

// ---------- Ocultar de verdad para lectores accesibles (Ticket: fuga en Modo Lectura de Edge) ----------
// El "Modo Lectura" de Edge (y lectores de pantalla similares) extraen el texto de TODO el DOM sin
// respetar el CSS (display:none via la clase .hidden), así que mostraban el contenido de las
// pantallas ocultas (login de Google, formulario de Miembro, etc.) aunque nunca se vieran en pantalla.
// El atributo NATIVO `hidden` de HTML sí es respetado por esas herramientas, así que lo mantenemos
// sincronizado automáticamente con la clase .hidden en cualquier elemento del sitio, sin tener que
// tocar cada uno de los toggles de "hidden" que ya existen en el código.
function syncNativeHidden(el){ if(el && el.classList){ const h = el.classList.contains("hidden"); if(el.hidden !== h) el.hidden = h; } }
document.querySelectorAll(".hidden").forEach(syncNativeHidden);
new MutationObserver(muts=>{
  const vistos = new Set(); // varios cambios al mismo elemento en un lote = una sola revisión
  for(let i=0;i<muts.length;i++){ const t=muts[i].target; if(!vistos.has(t)){ vistos.add(t); syncNativeHidden(t); } }
}).observe(document.body, {attributes:true, attributeFilter:["class"], subtree:true});
// v20/v21: dos mecanismos de acceso distintos, cada uno con su propia variable.
// sessionToken (Staff): token de SESIÓN emitido por el servidor tras un login de Google válido
// (ver loginGoogle en Code.gs) — nunca un secreto que el cliente haya inventado. Se guarda en
// localStorage para no tener que iniciar sesión de nuevo en cada visita.
// memberPin (Miembro, revertido en v21): vuelve a ser la CLAVE real compartida (no un booleano
// derivado de una sesión), porque ese nivel no entrega datos sensibles y no justifica el costo de
// exigir cuenta de Google. Se manda en cada apiGet() como ?clave=, igual que el sistema pre-v20.
// staffPin se conserva como bandera booleana derivada de sessionToken/rol (el resto del código ya
// la usa por todos lados para decidir qué botones mostrar).
let sessionToken = null;
let staffPin = null;   // truthy si la sesión activa (Google) es rol "staff"
let memberPin = null;  // la clave de Miembro real si ya se validó, si no null
let googleClientIdFront = null; // lo manda el backend en cada doGet, para no hardcodearlo acá también
let googleSignInInicializado = false;
// Enlaces privados (Sheets, GitHub, Cronograma, Editar Anuario, Editar Info): SOLO viven en esta
// variable en memoria, y SOLO se rellenan después de validar la sesión de Staff contra el servidor
// (ver obtenerEnlacesStaff en Code.gs). Nunca se escriben en el HTML ni en localStorage, así que
// aunque alguien abra F12 sin sesión, no hay ningún href ni string con esas URLs para encontrar.
let enlacesStaff = null;
let nivel = "publico"; // "staff" | "miembro" | "publico" -- lo manda el backend en cada carga
let filtroCanto = true, filtroDoblaje = true;

// ============ RESPALDO EN COOKIE PARA LA CLAVE DE MIEMBRO (fix persistencia) ============
// Reporte: a algunas personas se les borraba la clave de Miembro del navegador sola entre sesiones aunque
// nunca la borraron a mano, pese a que toda la lógica de guardado/borrado en localStorage ya es
// correcta (ver setMemberClave_/limpiarMemberClave_ y restaurarSesion). La sospecha es que algo
// AJENO a esta app (config de "borrar datos al cerrar el navegador", un limpiador tipo CCleaner,
// un antivirus agresivo) está vaciando el localStorage del sitio entre visitas. Como defensa
// adicional -- nunca como reemplazo de localStorage, que sigue siendo la fuente principal -- se
// guarda la misma clave también en una cookie propia de larga duración (2 años). Si algo borra
// SOLO el localStorage (p.ej. un botón "clear site data" que no toca cookies, o una extensión que
// llama localStorage.clear() específicamente), la cookie permite recuperarla sin pedirla de nuevo.
// Nunca se manda al servidor sola: el flujo de autenticación real sigue siendo 100% el de siempre
// (memberPin viaja como ?clave= en cada apiGet, tal como ya hacía).
function setCookieLarga_(nombre, valor, dias){
  try{
    const fecha = new Date();
    fecha.setTime(fecha.getTime() + dias*24*60*60*1000);
    document.cookie = nombre+"="+encodeURIComponent(valor)+"; expires="+fecha.toUTCString()+"; path=/; SameSite=Lax";
  }catch(e){ console.warn("[TPH][clave] no se pudo escribir la cookie de respaldo:", e); }
}
function leerCookie_(nombre){
  try{
    const partes = document.cookie.split("; ");
    for(const parte of partes){
      const idx = parte.indexOf("=");
      if(idx===-1) continue;
      if(decodeURIComponent(parte.slice(0,idx))===nombre) return decodeURIComponent(parte.slice(idx+1));
    }
  }catch(e){ /* cookies deshabilitadas: seguimos solo con localStorage */ }
  return null;
}
function borrarCookie_(nombre){
  try{ document.cookie = nombre+"=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; SameSite=Lax"; }catch(e){}
}
// Guarda la clave en AMBOS lugares (localStorage + cookie) y deja rastro en consola de que se
// guardó, para poder confirmar en F12 → Consola que sí quedó grabada tras validarla.
function setMemberClave_(clave){
  memberPin = clave;
  let localOk = true;
  try{ localStorage.setItem("tph_member_clave", clave); }
  catch(e){ localOk = false; console.error("[TPH][clave] localStorage.setItem FALLÓ al guardar la clave de Miembro:", e); }
  setCookieLarga_("tph_member_clave_bak", clave, 730);
  console.info("[TPH][clave] Clave de Miembro guardada. localStorage:", localOk?"OK":"FALLÓ", "| cookie: OK");
  if(!localOk) toast("⚠️ Este navegador no permite guardar la clave (localStorage bloqueado). Puede que tengas que volver a escribirla la próxima vez.");
}
// Borra la clave de AMBOS lugares. "motivo" queda en consola para poder diagnosticar exactamente
// por qué se borró la próxima vez que pase (logout manual vs. el servidor confirmando que ya no sirve).
function limpiarMemberClave_(motivo){
  memberPin = null;
  try{ localStorage.removeItem("tph_member_clave"); }catch(e){}
  borrarCookie_("tph_member_clave_bak");
  console.warn("[TPH][clave] Clave de Miembro BORRADA. Motivo:", motivo);
}
// Se llama una sola vez al cargar la página. Prioriza localStorage (fuente principal); si está
// vacío pero la cookie de respaldo tiene algo, la usa y de paso re-escribe localStorage con ese
// valor -- así un localStorage recién vaciado por algo externo se "autorepara" solo, sin que la
// persona tenga que volver a escribir la clave.
function restaurarMemberClave_(){
  let clave = null;
  try{ clave = localStorage.getItem("tph_member_clave"); }catch(e){}
  if(clave){ memberPin = clave; console.info("[TPH][clave] Restaurada desde localStorage."); return; }
  const claveCookie = leerCookie_("tph_member_clave_bak");
  if(claveCookie){
    console.warn("[TPH][clave] localStorage estaba vacío pero la cookie de respaldo tenía la clave guardada -- restaurando desde ahí y re-sincronizando localStorage.");
    setMemberClave_(claveCookie);
  }
}
// ============ ENLACE DE ACCESO PARA MIEMBROS (https://tu-pagina/#k=LA_CLAVE) ============
// Problema que resuelve: la clave se guarda en el navegador (localStorage + cookie), pero hay
// muchas formas de que ese guardado se pierda sin que la persona haga nada (ver restaurarSesion):
// abrir el enlace desde el navegador interno de Discord/Instagram, modo incógnito, Safari en iPhone
// que borra datos de sitios que no se abren en 7 días, "borrar datos al cerrar", cambiar de
// celular... Y como la gente no se acuerda de la clave, cada vez que se pierde no saben cómo entrar.
// Solución SIN poner la clave en este archivo (eso fue justo el error de seguridad que ya se
// corrigió con PIN_MIEMBROS_AUTO): el enlace que se comparte SOLO en el canal privado de miembros
// lleva la clave al final, después del "#". Al abrirlo, la página la valida contra el servidor
// (activarModoMiembro), la guarda como siempre, y listo: esa persona queda adentro sin escribir
// nada. Quien entre por la URL pública (sin "#k=...") ve la versión pública, igual que antes.
// Se usa el fragmento (#) y no "?k=" a propósito: lo que va después del "#" NUNCA se manda por la
// red (ni al hosting, ni en el Referer al abrir un link externo), y además se borra de la barra
// de direcciones apenas se lee, para que no quede visible ni en el historial ni al compartir
// pantalla. Devuelve la clave, o null si el enlace no traía ninguna.
function tomarClaveDeEnlace_(){
  let cruda = null;
  try{
    const m = String(location.hash || "").match(/[#&]k=([^&]*)/);
    if(!m) return null;
    cruda = m[1];
  }catch(e){ return null; }
  try{ history.replaceState(null, "", location.pathname + location.search); }catch(e){ /* si el navegador no deja limpiar la URL, se sigue igual */ }
  try{ return decodeURIComponent(cruda) || null; }
  catch(e){ return cruda || null; }
}
let modoEliminarEntregas = {};
let anuarioCtx = null;
let loadingCount = 0;

/* ---------- loading overlay ---------- */
function showLoading(msg){
  loadingCount++;
  document.querySelector("#loadingOverlay .loading-text").textContent = msg || "Cargando...";
  document.getElementById("loadingOverlay").classList.add("show");
}
function hideLoading(){
  loadingCount = Math.max(0, loadingCount - 1);
  if(loadingCount === 0) document.getElementById("loadingOverlay").classList.remove("show");
}

/* ---------- barra de progreso del header (actualización en segundo plano, no bloquea nada) ---------- */
let topProgressCount = 0;
function showTopProgress(){
  topProgressCount++;
  document.getElementById("topProgressBar").classList.add("show");
}
function hideTopProgress(){
  topProgressCount = Math.max(0, topProgressCount - 1);
  if(topProgressCount === 0) document.getElementById("topProgressBar").classList.remove("show");
}

/* ---------- utilidades ---------- */
let _toastTimer=null;
function toast(msg, ms){ const t=document.getElementById("toast"); t.textContent=msg; t.classList.add("show"); clearTimeout(_toastTimer); _toastTimer=setTimeout(()=>t.classList.remove("show"), ms||2200); }
// PERF: helper genérico de debounce. Los buscadores (Miembros, Mundo) reconstruyen listas enteras
// con innerHTML por cada letra tipeada — en un celular/tablet de gama baja, tipear rápido antes
// disparaba un re-render completo por cada tecla y la escritura se sentía trabada/con lag. Con
// debounce, solo se re-renderiza cuando la persona hace una pausa breve al escribir (150ms),
// que es imperceptible para quien tipea pero evita todos los re-renders intermedios.
// v23: bug encontrado -- esta función era un arrow function, así que cuando se usaba con
// callbacks tipo function(){...this...} (como el buscador de "Asignar entrega" en Pasar Lista,
// que lee this.value), el "this" que le llegaba a esos callbacks NO era el <input> sobre el que
// se escribió sino undefined/global. El filtro entonces se armaba con un valor vacío y por eso
// "no servía": mostraba siempre la lista completa sin importar lo que se tipeara. Al volverla una
// function normal (no arrow) y reenviar el "this" del evento con .apply(), el buscador ya filtra bien.
function debounce(fn, ms){ let t=null; return function(...args){ clearTimeout(t); const ctx=this; t=setTimeout(()=>fn.apply(ctx,args), ms); }; }
// Streams pendientes por actividad (id -> inicio en ms del más cercano que aún no termina). Se cachea ~1.5 s
// para no recorrer toda la lista por cada tarjeta; renderActividades() lo invalida al empezar.
let _stPendMap=null, _stPendAt=0;
function streamsPendientesMap_(){
  const now=Date.now();
  if(_stPendMap && now-_stPendAt<1500) return _stPendMap;
  const m=new Map();
  try{
    getStreams_().forEach(st=>{
      if(streamTerminado_(st)) return;
      const ms=streamInicioMs_(st.inicio);
      (st.actividades||[]).forEach(id=>{ const k=String(id); if(!m.has(k)||ms<m.get(k)) m.set(k,ms); });
    });
  }catch(e){}
  _stPendMap=m; _stPendAt=now;
  return m;
}
// Inicio (ms) del próximo stream de la actividad, o null si no tiene ninguno pendiente.
function proximoStreamMsDe_(a){
  if(!a) return null;
  const v=streamsPendientesMap_().get(String(a.id));
  return v==null?null:v;
}
// Si la actividad ya finalizó pero tiene un stream por venir, en vez de «Finalizada» dice «Próximo stream» (morado).
function estadoActividad(fechaFinStr, a){
  if(!fechaFinStr) return {clase:"status-green", texto:"🟢 Actividad Activa"};
  const hoy=new Date(); hoy.setHours(0,0,0,0);
  const fin=new Date(fechaFinStr); fin.setHours(0,0,0,0);
  const diffDias=Math.round((fin-hoy)/(1000*60*60*24));
  if(diffDias<0){
    if(a && proximoStreamMsDe_(a)!==null) return {clase:"status-purple", texto:"📺 Próximo stream"};
    return {clase:"status-red", texto:"🔴 Actividad Finalizada"};
  }
  if(diffDias<=2) return {clase:"status-yellow", texto:"🟡 Últimos Días"};
  return {clase:"status-green", texto:"🟢 Actividad Activa"};
}
function participacionTag(p){
  if(p==="obligatoria") return `<span class="part-tag part-obligatoria">⚠️ Oficial</span>`;
  if(p==="purga") return `<span class="part-tag part-purga">☠️ Purga</span>`;
  return `<span class="part-tag part-opcional">✅ Semanal</span>`;
}
function categoriaTag(c){
  if(c==="canto") return `<span class="cat-tag">🎤 Canto</span>`;
  if(c==="doblaje") return `<span class="cat-tag">🎙️ Doblaje</span>`;
  return "";
}
function fmtFecha(f){
  if(!f) return "";
  const s=String(f);
  // BUG DE UN DÍA MENOS: construir un Date() y leer getDate()/getMonth() en el navegador
  // aplica el timezone LOCAL sobre una fecha guardada en UTC, y eso corre el día hacia atrás.
  // Igual que se resolvió antes para streamHora/cumpleaños: se extraen año/mes/día como texto
  // directo del string, sin pasar nunca por un objeto Date.
  const iso=s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if(iso) return parseInt(iso[3],10)+" "+MESES[parseInt(iso[2],10)-1]+" "+iso[1];
  const partes=s.split("/");
  if(partes.length>=2){
    const dd=parseInt(partes[0],10), mm=parseInt(partes[1],10), yyyy=partes[2]?partes[2].slice(0,4):"";
    if(!isNaN(dd)&&!isNaN(mm)&&mm>=1&&mm<=12) return dd+" "+MESES[mm-1]+(yyyy?" "+yyyy:"");
  }
  return s;
}
function fmtCumple(v){
  if(!v) return "";
  const s=String(v);
  const iso=s.match(/^(\d{4})-(\d{2})-(\d{2})T/);
  if(iso) return parseInt(iso[3],10)+" "+MESES[parseInt(iso[2],10)-1];
  const partes=s.split("/");
  if(partes.length>=2){
    const dd=parseInt(partes[0],10), mm=parseInt(partes[1],10);
    if(!isNaN(dd)&&!isNaN(mm)&&mm>=1&&mm<=12) return dd+" "+MESES[mm-1];
  }
  return s;
}
function toDateInputCumple(v){
  if(!v) return "";
  const s=String(v);
  const iso=s.match(/^(\d{4})-(\d{2})-(\d{2})T/);
  if(iso) return iso[1]+"-"+iso[2]+"-"+iso[3];
  const partes=s.split("/");
  if(partes.length>=2){
    const dd=partes[0].padStart(2,"0"), mm=partes[1].padStart(2,"0");
    const yyyy=partes[2]?partes[2].slice(0,4):"2000";
    return yyyy+"-"+mm+"-"+dd;
  }
  return "";
}
function toDateInput(v){
  if(!v) return "";
  const s=String(v);
  const iso=s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if(iso) return iso[1]+"-"+iso[2]+"-"+iso[3];
  const partes=s.split("/");
  if(partes.length>=2){
    const dd=partes[0].padStart(2,"0"), mm=partes[1].padStart(2,"0");
    const yyyy=partes[2]?partes[2].slice(0,4):"2000";
    return yyyy+"-"+mm+"-"+dd;
  }
  return "";
}
function fmtGeneracion(n){
  const num=parseInt(n,10);
  if(isNaN(num)) return "—";
  if(num===0) return "Generación Fundadora";
  return num+"° Generación";
}
const ORDINALES_GENERACION = ["primera","segunda","tercera","cuarta","quinta","sexta","séptima","octava","novena","décima","undécima","duodécima"];
function palabraGeneracion(n){
  const num=parseInt(n,10);
  if(isNaN(num)) return "";
  if(num===0) return "fundadora fundacion fundación creadores creadoras inicio inicial origen";
  if(num<1) return "";
  return ORDINALES_GENERACION[num-1]||"";
}
function mesDeCumple(v){
  if(!v) return "";
  const s=String(v);
  const iso=s.match(/^(\d{4})-(\d{2})-(\d{2})T/);
  if(iso) return MESES_LARGO[parseInt(iso[2],10)-1]||"";
  const partes=s.split("/");
  if(partes.length>=2){
    const mm=parseInt(partes[1],10);
    if(!isNaN(mm)&&mm>=1&&mm<=12) return MESES_LARGO[mm-1];
  }
  return "";
}
function esTrue(v){ return v===true||v==="TRUE"||v==="true"||v===1; }
function normalizar(s){ return String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase(); }
// ===== Usuarios de Smule/BandLab =====
// El staff solo debe escribir el username (sin @, sin link). Estas funciones son robustas:
// si alguien pega el link completo o le pone @ por error, lo limpian solo y devuelven el username puro.
// Eso es lo que se guarda en Sheets. Los links (toSmuleUrl/toBandlabUrl) siempre se arman con formato fijo a partir de ese username.
function limpiarUsuarioSmule(raw){
  if(!raw) return "";
  let v=String(raw).trim();
  v=v.replace(/^https?:\/\/(www\.)?smule\.com\//i,"");
  v=v.replace(/^@/,"");
  v=v.split(/[?#/]/)[0];
  return v.trim();
}
function limpiarUsuarioBandlab(raw){
  if(!raw) return "";
  let v=String(raw).trim();
  v=v.replace(/^https?:\/\/(www\.)?bandlab\.com\//i,"");
  v=v.replace(/^@/,"");
  v=v.split(/[?#/]/)[0];
  return v.trim();
}
function limpiarUsuarioInstagram(raw){
  if(!raw) return "";
  let v=String(raw).trim();
  v=v.replace(/^https?:\/\/(www\.)?instagram\.com\//i,"");
  v=v.replace(/^@/,"");
  v=v.split(/[?#/]/)[0];
  return v.trim();
}
function toInstagramUrl(raw){
  const v=limpiarUsuarioInstagram(raw);
  return v?"https://www.instagram.com/"+v+"/":"";
}
// YouTube: acepta @usuario, usuario, link de canal (/@usuario, /channel/UC…, /c/…, /user/…) o ID de canal (UC + 22 caracteres). Guarda solo el usuario limpio.
function limpiarUsuarioYoutube(raw){
  if(!raw) return "";
  let v=String(raw).trim();
  v=v.replace(/^(https?:\/\/)?((www|m)\.)?youtube\.com\//i,"");
  v=v.replace(/^(channel|c|user)\//i,"");
  v=v.replace(/^@/,"");
  v=v.split(/[?#/]/)[0];
  return v.trim();
}
function toYoutubeUrl(raw){
  const v=limpiarUsuarioYoutube(raw);
  if(!v) return "";
  return /^UC[\w-]{22}$/.test(v) ? "https://www.youtube.com/channel/"+v : "https://www.youtube.com/@"+encodeURIComponent(v);
}
function toSmuleUrl(raw){
  const v=limpiarUsuarioSmule(raw);
  return v?"https://www.smule.com/"+v:"";
}
function toBandlabUrl(raw){
  const v=limpiarUsuarioBandlab(raw);
  return v?"https://www.bandlab.com/"+v:"";
}
function limpiarTelefono(raw){ return String(raw||"").replace(/\D/g,""); }
function rankCategoria(c){ return c==="canto"?0:c==="doblaje"?1:2; }
// Con la misma fecha: primero las Oficiales y luego las Semanales (las Purga al final); dentro de cada grupo,
// primero Canto y luego Doblaje. Así, en 2 columnas queda Oficial|Oficial arriba y Semanal|Semanal abajo.
function rankParticipacion(p){ return p==="obligatoria"?0:p==="purga"?2:1; }
function compararFechaCantoFirst(a,b,campo){
  const da=new Date(a[campo]||0).getTime(), db=new Date(b[campo]||0).getTime();
  if(db!==da) return db-da;
  const dp=rankParticipacion(a.participacion)-rankParticipacion(b.participacion);
  if(dp!==0) return dp;
  return rankCategoria(a.categoria)-rankCategoria(b.categoria);
}
// Actividad vigente = aún no finalizó (incluye «Últimos Días»); mismo criterio que la etiqueta de la tarjeta.
function actividadVigente_(a){ return estadoActividad(a.fechaFin, a).clase!=="status-red"; }
// Orden del feed principal: primero las vigentes y luego las finalizadas; dentro de cada grupo, de la más
// reciente a la más vieja según la FECHA DE ENVÍO (fechaInicio), no la de entrega (fechaFin).
function ordenarFeedActividades_(lista){
  // Las que tienen «Próximo stream» (ya finalizadas pero con stream por venir) van hasta arriba de todo,
  // la del stream más cercano primero.
  return lista.slice().sort((a,b)=>{
    const sa=estadoActividad(a.fechaFin, a).clase==="status-purple", sb=estadoActividad(b.fechaFin, b).clase==="status-purple";
    if(sa!==sb) return sa?-1:1;
    if(sa && sb){ const d=proximoStreamMsDe_(a)-proximoStreamMsDe_(b); if(d!==0) return d; }
    const va=actividadVigente_(a), vb=actividadVigente_(b);
    if(va!==vb) return va?-1:1;
    return compararFechaCantoFirst(a,b,"fechaInicio");
  });
}
function parseWinnerLines(text){
  if(!text) return [];
  return String(text).split("\n").filter(l=>l.trim()!=="").map(line=>{
    const idx=line.indexOf("::");
    const main=idx>=0?line.slice(0,idx):line;
    const link=idx>=0?line.slice(idx+2):"";
    // formato guardado: "nombreUsuario - detalle" -> separamos por el primer " - "
    const sepIdx=main.indexOf(" - ");
    const nombre=sepIdx>=0?main.slice(0,sepIdx):main;
    const detalle=sepIdx>=0?main.slice(sepIdx+3):"";
    return {nombre, detalle, link};
  });
}
function botonesPersonalizadosDe(a){
  try { const botones=JSON.parse(a.botonesPersonalizados||"[]"); return Array.isArray(botones)?botones.filter(b=>b&&b.texto&&b.url).slice(0,3):[]; }
  catch(e) { return []; }
}
// Todas las líneas dentro de una misma celda (ganadorCanto/ganadorDoblaje/mencionesHonorificas)
// pertenecen SIEMPRE a la misma actividad (así las junta el backend al guardarlas), así que ya
// no tiene sentido agruparlas por el "detalle" que cada quien escribió a mano — eso es justo lo
// que se rompía cuando alguien lo dejaba vacío o lo tipeaba distinto. Ahora es un solo bloque
// siempre, usando el título real de la actividad como encabezado.
function winnersGroupHTML(emoji,label,text,tipo,tituloActividad){
  const entries=parseWinnerLines(text);
  if(!entries.length) return "";
  const link=entries.find(e=>e.link)?.link||"";
  const titulo=tituloActividad||entries.find(e=>e.detalle)?.detalle||"(sin título)";
  const rowClass = tipo==="cancion" ? "win-cancion" : tipo==="doblaje" ? "win-doblaje" : tipo==="mencion" ? "win-mencion" : "";
  return `<div class="win-group">
    <div class="win-group-title">${emoji} ${label}</div>
    <div class="win-row ${rowClass}">
      <div class="win-row-text"><strong>${escHtml(titulo)}</strong>${entries.map(e=>`<br>${escHtml(String(e.nombre||"").replace(/@/g,""))}`).join("")}</div>
      ${link?`<a class="win-listen" target="_blank" rel="noopener noreferrer" href="${escUrl(link)}" title="Escuchar" aria-label="Escuchar"><svg viewBox="0 0 24 24" width="30" height="14" fill="currentColor" aria-hidden="true" style="vertical-align:middle;"><path d="M7 4l13 8-13 8z"/></svg></a>`:""}
    </div>
  </div>`;
}

// v20: se elimina el módulo de IP/ubicación aproximada que mandaba el propio navegador (ipapi.co
// / ipwho.is / ipify). Era un dato que cualquiera podía falsificar mandando otro valor en el
// payload — nunca fue una verificación real. Ahora, cuando el backend rechaza un login, ya tiene
// algo mejor: el email real de la cuenta de Google, verificado por Google mismo (ver
// verificarTokenGoogle_ en Code.gs), imposible de falsificar sin acceso real a esa cuenta.

// PERF/ESTABILIDAD: fetch con timeout (para que un cold-start lento de Apps Script no se quede
// colgado para siempre) + 2 reintentos automáticos si el primer intento falla o tarda demasiado.
// Con ~30 personas y uso esporádico, la causa más común de una carga lenta/fallida es que Apps
// Script "estaba dormido" y la primera llamada del rato lo despierta.
// FIX: 12s / 2 intentos no alcanzaba para un cold-start real de Apps Script (se vio en consola
// un caso concreto donde el primer fetch se abortó a los 12s con el servidor todavía respondiendo,
// y eso hacía fallar cargarDatos() aunque la clave de Miembro guardada seguía perfecta -- la
// persona interpretaba ese fallo de red como "se borró la contraseña" cuando en realidad nunca se
// tocó). Se sube a 25s por intento y a 3 intentos, para darle margen real a un arranque en frío.
async function fetchConReintento_(url, options, intentos, timeoutMs){
  intentos = intentos || 3;
  timeoutMs = timeoutMs || 25000;
  let ultimoError;
  for(let i=0;i<intentos;i++){
    const controller = new AbortController();
    const timer = setTimeout(()=>controller.abort(), timeoutMs);
    try{
      const res = await fetch(url, Object.assign({}, options, {signal: controller.signal}));
      clearTimeout(timer);
      return res;
    }catch(err){
      clearTimeout(timer);
      ultimoError = err;
      if(i < intentos-1) await new Promise(r=>setTimeout(r, 800)); // pequeña pausa antes de reintentar
    }
  }
  throw ultimoError;
}

async function apiGet(silencioso){
  // silencioso=true: se usa cuando YA hay algo en pantalla (de cache o de una carga anterior) —
  // en ese caso NUNCA se muestra la pantalla de carga completa, solo la barra animada del header,
  // y la persona puede seguir viendo e interactuando con todo mientras se actualiza por detrás.
  // silencioso=false (o sin dato): solo pasa en la primerísima carga de un navegador nuevo, sin
  // nada guardado todavía — ahí sí no hay nada que mostrar, así que se justifica el overlay.
  // TOPE DE 2s en la pantalla completa de duraznos: a nadie le gusta quedar "atrapado" viendo
  // el loader varios segundos (cold-start de Apps Script, conexión lenta, etc.). Si a los 2s
  // todavía no hay respuesta, se esconde el overlay completo y se pasa a la barrita animada del
  // header (no bloquea nada, se puede seguir usando la página mientras los datos terminan de
  // llegar por detrás). Esto es SOLO para la carga inicial (silencioso=false); cuando ya hay algo
  // en pantalla (silencioso=true) nunca hubo overlay completo para empezar.
  let escaladoATop = false;
  let timerEscalada = null;
  if(silencioso){
    showTopProgress();
  } else {
    showLoading("Cargando datos...");
    timerEscalada = setTimeout(()=>{
      escaladoATop = true;
      hideLoading();
      showTopProgress();
    }, 2000);
  }
  // v21: se manda el token de sesión de Staff (si hay) Y la clave de Miembro (si hay) — el
  // servidor decide con cuál de los dos, si alguno, corresponde nivel de acceso (ver doGet en
  // Code.gs). Si no hay ninguno de los dos, el servidor ya filtra solo lo mostrable al público.
  try{
    const params=[];
    if(sessionToken) params.push("token="+encodeURIComponent(sessionToken));
    if(memberPin) params.push("clave="+encodeURIComponent(memberPin));
    if(noTrack) params.push("notrack=1");
    let url=APPS_SCRIPT_URL+(params.length?("?"+params.join("&")):"");
    const res = await fetchConReintento_(url);
    try{
      return await res.json();
    }catch(parseErr){
      // Típicamente pasa cuando Apps Script devolvió su página de error en HTML en vez de JSON
      // (ej. un error interno no capturado). Se distingue de un error de red para que el mensaje
      // tenga sentido.
      return {ok:false, error:"El servidor respondió con algo inesperado (no JSON). Puede ser un hipo momentáneo de Google — vuelve a intentar en unos segundos."};
    }
  }catch(networkErr){
    return {ok:false, error: networkErr && networkErr.name==="AbortError" ? "El servidor tardó demasiado en responder." : "No se pudo conectar con el servidor. Revisa tu conexión e intenta de nuevo."};
  }
  finally{
    if(timerEscalada) clearTimeout(timerEscalada);
    if(silencioso || escaladoATop) hideTopProgress(); else hideLoading();
  }
}
function anuPayloadGrupal_(p){
  if(!p||typeof p!=="object") return p;
  if((p.action==="editAnuario"||p.action==="fusionarAnuario")&&p.data) return Object.assign({},p,{data:anuCodificarGrupales_(p.data)});
  if(p.action==="addToAnuario"&&p.destino==="grupal") return Object.assign({},p,{destino:"mencion",nombreUsuario:GRU_MARCA_+String(p.nombreUsuario||"")});
  if(p.action==="addToAnuarioLote"&&Array.isArray(p.items)) return Object.assign({},p,{items:p.items.map(it=>it&&it.destino==="grupal"?Object.assign({},it,{destino:"mencion",nombreUsuario:GRU_MARCA_+String(it.nombreUsuario||"")}):it)});
  return p;
}
async function apiPost(payload, msg, silencioso){
  payload = anuPayloadGrupal_(payload);
  // silencioso=true: carga de fondo (p. ej. los enlaces de Staff al abrir la app) — no tapa la vista con el overlay.
  if(!silencioso) showLoading(msg||"Guardando...");
  // Si se pasa de 8s sin respuesta, probablemente sea un cold-start de Apps Script (el servidor
  // "dormido" tardando en arrancar) — se avisa para que no parezca que la app se congeló, en vez
  // de dejar "Verificando..."/"Guardando..." fijo sin ninguna pista de qué está pasando.
  const timerMensajeLargo = silencioso ? null : setTimeout(()=>{
    const el = document.querySelector("#loadingOverlay .loading-text");
    if(el) el.textContent = "Tardando más de lo normal — el servidor puede estar \"despertando\". Un momento más...";
  }, 8000);
  try{
    payload.token=(payload.action==="addQueja" && !staffPin) ? "" : (sessionToken||""); // el buzón de un miembro va sin su sesión
    // Antes, si el fetch fallaba (sin internet) o el servidor respondía con algo que no era JSON
    // (por ejemplo una página de error HTML de Apps Script cuando la operación tarda demasiado y
    // se corta a los ~6 minutos), esta función lanzaba una excepción sin capturar. Eso significa
    // que el código que llama a apiPost (ej. el submit de "Guardar actividad" o el botón
    // "Actualizar fotos") nunca llegaba a la línea de después del await — ni el toast de error, NI
    // el "btn.disabled=false" — así que el botón quedaba deshabilitado para siempre y parecía que
    // "no hacía nada" al volver a tocarlo, sin ningún aviso de qué pasó. Ahora SIEMPRE devolvemos
    // un objeto {ok:false, error:...} en vez de lanzar, para que el que llama pueda reaccionar bien.
    // Nota: a diferencia de apiGet, acá NO se reintenta solo — reintentar automáticamente un
    // POST (que guarda/borra algo) podría duplicar la acción si el primer intento en realidad
    // sí llegó a completarse en el servidor y solo se perdió la respuesta. Sí se pone un timeout
    // largo (35s) para no colgarse para siempre si Apps Script está lento despertando.
    // FIX: estaba en 20s, y un cold-start normal de Apps Script (el servidor "dormido" que tarda
    // en arrancar tras un rato sin uso) puede perfectamente pasar de esos 20s incluso para algo
    // tan liviano como validar el PIN de Miembro (solo compara un string) — el servidor terminaba
    // respondiendo bien igual, pero el cliente ya se había rendido y mostraba error, dando la
    // sensación de que "no deja entrar" cuando en realidad solo hacía falta esperar un poco más.
    const controller = new AbortController();
    const timer = setTimeout(()=>controller.abort(), 35000);
    let res;
    try{ res = await fetch(APPS_SCRIPT_URL,{method:"POST",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify(noTrack?Object.assign({},payload,{notrack:true}):payload),signal:controller.signal}); }
    finally{ clearTimeout(timer); }
    try{
      return await res.json();
    }catch(parseErr){
      return {ok:false, error:"El servidor tardó demasiado o devolvió una respuesta inválida. Intenta de nuevo en un momento."};
    }
  }catch(networkErr){
    return {ok:false, error: networkErr && networkErr.name==="AbortError" ? "El servidor tardó demasiado en responder. Revisa si tu cambio se guardó antes de repetirlo." : "No se pudo conectar con el servidor. Revisa tu conexión e intenta de nuevo."};
  } finally{ clearTimeout(timerMensajeLargo); if(!silencioso) hideLoading(); }
}
// Se llama SOLO justo después de que el servidor confirmó una sesión de Staff válida.
// Si esto falla, enlacesStaff queda null y los botones simplemente avisan "no se pudo cargar".
async function cargarEnlacesStaff(silencioso){
  // Con silencioso=true (arranque / login) NO se muestra la pantalla "Guardando...": antes, al abrir la app como Staff,
  // esa pantalla aparecía encima de la vista ya cargada hasta que llegaban los enlaces. Un solo reintento antes de avisar.
  const tokenPedido = sessionToken;
  let r = await apiPost({action:"obtenerEnlacesStaff"}, null, !!silencioso);
  if(silencioso && !(r && r.ok) && sessionToken){
    await new Promise(res=>setTimeout(res,4000));
    r = await apiPost({action:"obtenerEnlacesStaff"}, null, true);
  }
  if(sessionToken !== tokenPedido) return; // se cerró o cambió la sesión mientras viajaba: esos enlaces ya no corresponden
  enlacesStaff = (r && r.ok) ? r.enlaces : null;
  if(!enlacesStaff) toast("No se pudieron cargar los enlaces de Staff");
  else soltarHojasLocales_();
}
// La copia local de las hojas de respuestas solo sirve si el servidor no las tiene. Si ya las tiene todas
// iguales, se borra para que no quede un enlace de Staff guardado en el navegador.
function soltarHojasLocales_(){
  const loc = hojasAncladasLocal_();
  if(Object.keys(loc).every(k=>!loc[k] || (enlacesStaff && enlacesStaff[k]===loc[k]))){ try{ localStorage.removeItem("tph_hojasAncladas"); }catch(e){} }
}
// Pide los enlaces cuando el navegador ya terminó de pintar la vista (van siempre al final).
function programarEnlacesStaff_(){
  const pedir = ()=>{ if(!enlacesStaff && nivel==="staff" && sessionToken) cargarEnlacesStaff(true); };
  if(window.requestIdleCallback) requestIdleCallback(pedir,{timeout:2500}); else setTimeout(pedir,400);
}
// Analítica de interacciones de UI (v16): fire-and-forget a propósito — NO usa apiPost (que muestra
// el overlay de "Guardando..." y espera respuesta) porque esto nunca debe frenar ni demorar la
// acción real de la persona (abrir un link, tocar un botón). Si falla (sin internet, lo que sea),
// se ignora en silencio: es solo un contador anónimo, nunca debe romper nada de la UI real.
// FIX: antes este fetch no mandaba el token de sesión (a diferencia de apiPost, que siempre lo
// manda). Sin el token, el backend no tenía forma de saber si quien clickeó era Staff o no, así
// que TODOS los clics de UI (abrir tarjeta, tocar una red social, etc.) cayeron siempre en la
// analítica anónima general, incluso cuando los hacía Staff administrando la app -- inflando esos
// números y haciendo imposible saber qué usa de verdad el resto del equipo. Ahora se manda el
// token igual que en apiPost, así el backend (ver esStaff en doPost, Code.gs) manda estos clics
// a AnalyticsStaff cuando corresponde y JAMÁS a la analítica anónima si es Staff.
// ---------- Modo "sin registro": este dispositivo deja de contar en las estadísticas ----------
// Se activa/desactiva tocando 5 veces seguidas el logo "🍑 Peaches Hub" (o abriendo la página con
// ?notrack=1 / ?notrack=0). Se guarda en localStorage y en una cookie de respaldo (igual que la
// clave de Miembro), así sobrevive aunque el navegador limpie uno de los dos. Mientras esté activo:
// no se manda trackUI (clics y botones) y las peticiones al servidor llevan notrack=1 para que
// tampoco cuente la visita (ver doGet/doPost en Code.gs).
let noTrack = false;
(function initNoTrack_(){
  try{
    const q = new URLSearchParams(location.search).get("notrack");
    if(q==="1"||q==="0"){
      noTrack = q==="1";
      try{ localStorage.setItem("tph_notrack", noTrack?"1":"0"); }catch(e){}
      setCookieLarga_("tph_notrack", noTrack?"1":"0", 730);
      setTimeout(()=>{ try{ toast(noTrack?"Sin registro activado 👻 (este dispositivo ya no cuenta)":"Estadísticas activadas de nuevo 📊"); }catch(e){} }, 700);
    }else{
      let v=null;
      try{ v=localStorage.getItem("tph_notrack"); }catch(e){}
      if(v===null) v=leerCookie_("tph_notrack");
      noTrack = v==="1";
    }
  }catch(e){ /* nunca debe romper la carga */ }
})();
function actualizarBadgeNoTrack_(){
  const b=document.getElementById("noTrackBadge"); if(!b) return;
  b.style.display = noTrack ? "flex" : "none";
  const m=document.getElementById("memberStatusBadge");
  const miembroVisible = !!m && getComputedStyle(m).display!=="none";
  b.classList.toggle("elevado", miembroVisible);
}
function setNoTrack_(valor, avisar){
  noTrack = !!valor;
  try{ localStorage.setItem("tph_notrack", noTrack?"1":"0"); }catch(e){}
  setCookieLarga_("tph_notrack", noTrack?"1":"0", 730);
  actualizarBadgeNoTrack_();
  if(avisar) toast(noTrack?"Sin registro activado 👻 (este dispositivo ya no cuenta)":"Estadísticas activadas de nuevo 📊");
}
(function engancharNoTrack_(){
  // 5 toques seguidos al logo (cada toque a menos de 700 ms del anterior) para que no se active por accidente.
  const logo=document.querySelector("header .logo"); if(!logo) return;
  let toques=0, ultimo=0;
  logo.addEventListener("click", ()=>{
    const ahora=Date.now();
    toques = (ahora-ultimo<=700) ? toques+1 : 1;
    ultimo=ahora;
    if(toques>=5){ toques=0; setNoTrack_(!noTrack, true); }
  });
  const badge=document.getElementById("noTrackBadge");
  if(badge) badge.onclick=async()=>{
    if(await confirmarAccion("¿Volver a contar tus visitas y clics en las estadísticas?")) setNoTrack_(false, true);
  };
  // Si el badge de Miembro aparece/desaparece (login/logout), el de "sin registro" baja/sube al instante.
  const m=document.getElementById("memberStatusBadge");
  if(m) new MutationObserver(actualizarBadgeNoTrack_).observe(m,{attributes:true,attributeFilter:["style","class"]});
  actualizarBadgeNoTrack_();
})();
function trackUI(clave){
  if(noTrack) return; // modo "sin registro": no se manda nada
  try{
    fetch(APPS_SCRIPT_URL,{method:"POST",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify({action:"trackUI", clave, token:sessionToken||""}), keepalive:true}).catch(()=>{});
  }catch(e){ /* nunca debe romper el click que la disparó */ }
}
function abrirEnlacePrivado(clave){
  if(!enlacesStaff || !enlacesStaff[clave]){ toast("Enlace no disponible todavía, intenta de nuevo"); return; }
  window.open(enlacesStaff[clave], "_blank", "noopener");
}
function abrirModalEnlaces(){
  if(!enlacesStaff){ toast("Enlaces no disponibles, reintentando..."); cargarEnlacesStaff(); return; }
  const campos = [
    {clave:"CFG_REGALITO_LINK", label:"🎁 Regalito (público)"},
    {clave:"CFG_ANUARIO_PUBLICO_LINK", label:"📺 Anuario público (público)"},
    {clave:"CFG_CRONOGRAMA_LINK", label:"🗓️ Cronograma (staff)"},
    {clave:"CFG_EDITAR_ANUARIO_LINK", label:"✏️ Editar Anuario (staff)"},
    {clave:"CFG_EDITAR_INFO_LINK", label:"🖋️ Editar página de Info (staff)"},
    {clave:"CFG_SHEETS_LINK", label:"🗂️ Base de Datos (staff)"},
    {clave:"CFG_GITHUB_LINK", label:"💻 GitHub (staff)"}
  ];
  // Cada tipo de entrega tiene 2 enlaces emparejados: el de Staff (edición/respuestas, solo lo ve Staff)
  // y el de Entrega (el formulario que se les da a los miembros; es el que ofrece el selector al crear una actividad).
  const pares = [
    {titulo:"🎤 Canto · Oficial",   staff:"CFG_ENTREGA_OFICIAL_CANTO_LINK",   entrega:"CFG_FORM_ENTREGA_OFICIAL_CANTO_LINK", hoja:"CFG_HOJA_ENTREGA_OFICIAL_CANTO_LINK"},
    {titulo:"🎤 Canto · Semanal",   staff:"CFG_ENTREGA_SEMANAL_CANTO_LINK",   entrega:"CFG_FORM_ENTREGA_SEMANAL_CANTO_LINK", hoja:"CFG_HOJA_ENTREGA_SEMANAL_CANTO_LINK"},
    {titulo:"🎙️ Doblaje · Oficial", staff:"CFG_ENTREGA_OFICIAL_DOBLAJE_LINK", entrega:"CFG_FORM_ENTREGA_OFICIAL_DOBLAJE_LINK", hoja:"CFG_HOJA_ENTREGA_OFICIAL_DOBLAJE_LINK"},
    {titulo:"🎙️ Doblaje · Semanal", staff:"CFG_ENTREGA_SEMANAL_DOBLAJE_LINK", entrega:"CFG_FORM_ENTREGA_SEMANAL_DOBLAJE_LINK", hoja:"CFG_HOJA_ENTREGA_SEMANAL_DOBLAJE_LINK"}
  ];
  const clavesPares = []; pares.forEach(p=>{ clavesPares.push(p.staff, p.entrega); });
  const hojasLocal = hojasAncladasLocal_();
  const valorHoja = k => (enlacesStaff[k]!==undefined && enlacesStaff[k]!=="") ? enlacesStaff[k] : (hojasLocal[k]||"");
  const faltaBackend = pares.some(p=>enlacesStaff[p.entrega]===undefined);
  const campoHTML = (clave,label,ph)=>`<div class="form-group" style="margin-bottom:6px;"><label>${label}</label><input autocomplete="off" type="text" id="enl_${clave}" placeholder="${ph}" value="${escAttr(enlacesStaff[clave]||"")}"></div>`;
  document.getElementById("memberModalContent").innerHTML = `
    <h3>⚙️ Editar Enlaces</h3>
    <div style="display:flex;flex-direction:column;gap:10px;">
      ${campos.map(c=>`<div class="form-group"><label>${c.label}</label><input autocomplete="off" type="text" id="enl_${c.clave}" placeholder="https://..." value="${escAttr(enlacesStaff[c.clave]||"")}"></div>`).join("")}
      ${faltaBackend?`<div style="font-size:12px;color:var(--gold);">⚠️ (Las hojas de respuestas se guardan también en este navegador aunque el backend no las conozca.) El backend aún no conoce los enlaces de Entrega (CFG_FORM_ENTREGA_*): agrégalos en CONFIG_ENLACES de Code.gs y publica una versión nueva, o no se guardarán.</div>`:""}
      ${pares.map(p=>`<div style="background:var(--card-bg-2);padding:10px;border-radius:12px;">
        <div style="font-weight:800;color:var(--peach-2);margin-bottom:8px;">${p.titulo}</div>
        ${campoHTML(p.staff,"🔒 Staff (edición, solo Staff)","https://docs.google.com/forms/.../edit")}
        ${campoHTML(p.entrega,"📤 Entrega (se le da a los miembros)","https://forms.gle/...")}
        <div class="form-group" style="margin-bottom:6px;"><label>📊 Hoja de respuestas (para sincronizar entregas)</label><input autocomplete="off" type="text" id="enl_${p.hoja}" placeholder="https://docs.google.com/spreadsheets/d/.../edit" value="${escAttr(valorHoja(p.hoja))}"></div>
      </div>`).join("")}
    </div>
    <div style="display:flex;gap:10px;margin-top:14px;">
      <button class="btn-small btn-admin" id="enlacesVolverBtn"><svg class="ico-back" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>Volver</button>
      <button class="btn-small btn-primary" id="enlacesGuardarBtn">Guardar</button>
    </div>`;
  document.getElementById("enlacesVolverBtn").onclick = abrirStaffHub;
  document.getElementById("enlacesGuardarBtn").onclick = async ()=>{
    const enlaces = {};
    campos.forEach(c=>{ enlaces[c.clave] = document.getElementById("enl_"+c.clave).value.trim(); });
    clavesPares.forEach(k=>{ enlaces[k] = document.getElementById("enl_"+k).value.trim(); });
    // Las hojas de respuestas también se guardan en este navegador: si el backend aún no conoce esas claves, siguen funcionando aquí.
    const hojasNuevas = {}; pares.forEach(p=>{ hojasNuevas[p.hoja] = document.getElementById("enl_"+p.hoja).value.trim(); });
    try{ localStorage.setItem("tph_hojasAncladas", JSON.stringify(hojasNuevas)); }catch(_){}
    Object.assign(enlaces, hojasNuevas);
    const r = await apiPost({action:"guardarEnlacesStaff", enlaces}, "Guardando enlaces...");
    if(r.ok){
      enlacesStaff = r.enlaces;
      soltarHojasLocales_();
      toast("Enlaces actualizados ✅");
      await cargarDatos(); // refresca DB.enlacesPublicos para que Regalito/Anuario público tomen el cambio
      abrirStaffHub();
    } else toast("Error: "+(r.error||""));
  };
}
// Etiquetas legibles para las acciones técnicas del backend, solo para que la tabla de analítica
// se entienda de un vistazo. Si aparece una acción sin traducir acá, se muestra tal cual (nunca
// rompe nada, solo se ve menos bonita).
const ANALITICA_LABELS = {
  cargarPagina_publico:"🌐 Carga de página (público)", cargarPagina_miembro:"🍑 Carga de página (Miembro)", cargarPagina_staff:"🛠️ Carga de página (Staff)",
  cargarPagina:"🛠️ Carga de página", loginGoogle:"🔓 Login con Google",
  loginGoogle_staff:"🔓 Login con Google (Staff)", loginGoogle_miembro:"🔓 Login con Google (Miembro)",
  addActividad:"➕ Actividad creada", editActividad:"✏️ Actividad editada", deleteActividad:"🗑️ Actividad borrada",
  addEntrega:"📥 Entrega registrada", deleteEntregas:"🗑️ Entregas borradas", importarEntregas:"📋 Entregas importadas",
  irAEntregar:"🎙️ Botón \"Entregar\" usado", irAUnirse:"🤝 Botón \"Unirse\" usado", irAScript:"📄 Botón \"Script\" usado", botonPersonalizado:"🔘 Botón personalizado usado",
  addMiembro:"➕ Miembro agregado", editMiembro:"✏️ Miembro editado", deleteMiembro:"🗑️ Miembro borrado",
  addFalta:"⚠️ Falta registrada", addFaltasMultiples:"⚠️ Faltas registradas (lote, Pasar Lista)", addStrike:"⚡ Strike registrado", addStrikePermanente:"☠️ Strike Permanente registrado", deleteHistorialCastigos:"🗑️ Registros del historial de castigos borrados",
  resetCastigos:"♻️ Castigos reiniciados (individual)", resetStrikesGlobal:"♻️ Strikes reiniciados (global)",
  limpiarNombresBD:"🧹 Limpieza de nombres BD",
  abrirTarjetaMiembro:"🪪 Tarjeta de Miembro abierta", irASmule:"🎤 Botón Smule usado", irAInstagram:"📸 Botón Instagram usado", irAYoutube:"▶️ Botón YouTube usado", irABandlab:"🎧 Botón BandLab usado",
  copiarDiscord:"💬 Discord copiado", irAWhatsapp:"📱 Botón WhatsApp usado", buscarMiembros:"🔎 Búsqueda de Miembros usada",
  addToAnuario:"👑 Agregado al Anuario", editAnuario:"✏️ Anuario editado", deleteAnuario:"🗑️ Anuario borrado", verAnuario:"📖 Anuario abierto",
  abrirGlobo:"🌍 Mundo Peaches abierto", interaccionMapa:"🗺️ Interacción con el mapa", buscarMundo:"🔎 Búsqueda en Mundo Peaches usada", actualizarMapaMundo:"🌍 Mapa de Mundo Peaches actualizado",
  redSocial_web:"🍑 Red social: Peaches (web)", redSocial_youtube:"▶️ Red social: YouTube", redSocial_instagram:"📸 Red social: Instagram",
  redSocial_tiktok:"🎵 Red social: TikTok", redSocial_smuleGrupo:"🎤 Red social: Grupo de Smule",
  redSocial_minecraft:"🎮 Red social: Minecraft (modal abierto)", minecraft_bedrock:"🎮 Minecraft: botón Bedrock usado", minecraft_java:"🎮 Minecraft: botón Java usado",
  uploadImage:"🖼️ Imagen subida", uploadScript:"📄 Script subido", uploadAdjunto:"📎 Adjunto subido",
  fetchSmulePhoto:"📸 Foto de Smule obtenida", actualizarTodasLasFotos:"🔄 Fotos actualizadas (lote)",
  testRecordatorio:"🔔 Prueba de Recordatorio", testCumpleanos:"🎂 Prueba de Cumpleaños", testSeguridad:"🔒 Prueba de Seguridad",
  addQueja:"📮 Buzón: queja/recomendación enviada", addReporte:"🐞 Reporte de error enviado",
  obtenerEnlacesStaff:"🔗 Enlaces de Staff consultados", obtenerClaveMiembro:"🍑 Clave de Miembro entregada a Staff", guardarEnlacesStaff:"⚙️ Enlaces de Staff guardados",
  agregarPeriodo:"🏆 Periodo de Chambeadores agregado", eliminarPeriodo:"🗑️ Periodo de Chambeadores borrado",
  drawer_herramientas:"🧰 Herramientas abierto", modulo_competencia:"🧩 Módulo Competencia abierto",
  comp_nuevo:"🏆 Competencia: torneo nuevo sorteado", comp_sorteo:"🏆 Competencia: nuevo sorteo", comp_actividad:"🏆 Competencia: ver actividad de la fase", comp_temas:"🏆 Competencia: asignar actividad a una fase", comp_siguiente:"🏆 Competencia: siguiente ronda", comp_cerrar:"🏆 Competencia: ronda cerrada (ganadores)", comp_reabrir:"🏆 Competencia: ronda reabierta", comp_llave:"🏆 Competencia: llave final abierta", comp_posiciones:"🏆 Competencia: posiciones", comp_admin:"🏆 Competencia: administrar", comp_ayuda:"🏆 Competencia: ayuda", comp_respaldo:"🏆 Competencia: respaldo descargado", comp_restaurar:"🏆 Competencia: respaldo restaurado",
  herr_rango_vocal:"🎤 Herramienta: Rango vocal", herr_medidor_nota:"🎯 Herramienta: Medidor de nota", herr_piano_vocal:"🎹 Herramienta: Piano vocal", herr_analizar_notas:"🎼 Herramienta: Analizar notas en canción",
  herr_y2mate:"⬇️ Herramienta: Y2mate", herr_smule_downloader:"⬇️ Herramienta: Smule Downloader", herr_sownloader:"⬇️ Herramienta: Sownloader",
  herr_vocal_remover:"✂️ Herramienta: Vocal Remover", herr_x_minus:"✂️ Herramienta: X-Minus", herr_artcraft:"✂️ Herramienta: ArtCraft",
  herr_file_converter:"✂️ Herramienta: File Converter", herr_audio_texto:"✂️ Herramienta: Audio a texto",
  rv_empezar_prueba:"🎤 Rango vocal: Empezar prueba",
  rv_analizar_cancion:"🎤 Rango vocal: Analizar rango en canción",
  rv_cancion_ejemplo:"🎤 Rango vocal: Canción de ejemplo",
  rv_cancion_posicion:"🎤 Rango vocal: Mover posición en la canción",
  rv_cancion_importar:"🎤 Rango vocal: Importar canción",
  rv_genero:"🎤 Rango vocal: Elegir género",
  rv_cambiar_genero:"🎤 Rango vocal: Cambiar género",
  rv_grabar:"🎤 Rango vocal: Grabar nota",
  rv_sirena_grabar:"🎤 Rango vocal: Grabar sirena",
  rv_cancelar_grabacion:"🎤 Rango vocal: Cancelar grabación",
  rv_subir_audio:"🎤 Rango vocal: Subir audio",
  rv_elegir_toma:"🎤 Rango vocal: Elegir otra toma",
  rv_historial:"🎤 Rango vocal: Ver historial de tomas",
  rv_otro_parrafo:"🎤 Rango vocal: Otro párrafo de lectura",
  rv_listo_paso:"🎤 Rango vocal: Marcar paso como listo",
  rv_abrir_paso:"🎤 Rango vocal: Abrir/cerrar un paso",
  rv_continuar:"🎤 Rango vocal: Continuar a resultados",
  rv_borrar:"🎤 Rango vocal: Borrar todo",
  rv_voz_ejemplo:"🎤 Rango vocal: Voz de ejemplo",
  rv_ejemplo_tenor:"🎤 Rango vocal: Ejemplo · Tenor ligero",
  rv_ejemplo_tenor_frio:"🎤 Rango vocal: Ejemplo · Tenor sin calentar",
  rv_ejemplo_baritono:"🎤 Rango vocal: Ejemplo · Barítono",
  rv_ejemplo_bar_m2:"🎤 Rango vocal: Ejemplo · Barítono con falsete alto",
  rv_ejemplo_bajobar:"🎤 Rango vocal: Ejemplo · Bajo-barítono",
  rv_ejemplo_bajo:"🎤 Rango vocal: Ejemplo · Bajo con vocal fry",
  rv_ejemplo_soprano:"🎤 Rango vocal: Ejemplo · Soprano lírica con silbido",
  rv_ejemplo_sop_frio:"🎤 Rango vocal: Ejemplo · Soprano sin calentar",
  rv_ejemplo_mezzo:"🎤 Rango vocal: Ejemplo · Mezzosoprano",
  rv_ejemplo_contralto:"🎤 Rango vocal: Ejemplo · Contralto",
  rv_ver_resultado_ajeno:"🎤 Rango vocal: Ver resultado de otra persona",
  rv_notacion:"🎤 Rango vocal: Cambiar notación Do/C",
  rv_ayuda:"🎤 Rango vocal: Abrir ayuda de calidad",
  rv_mapa_registro:"🎤 Rango vocal: Mapa: elegir registro",
  rv_mapa_todas:"🎤 Rango vocal: Mapa: ver todas las voces",
  rv_compartir:"🎤 Rango vocal: Guardar imagen resumen",
  rv_documento:"🎤 Rango vocal: Guardar documento completo (PDF)",
  rv_ver_tabla_ref:"🎤 Rango vocal: Ver tabla de referencia",
  rv_ver_fach:"🎤 Rango vocal: Ver subtipos (Fach)",
  rv_info_subtipo:"🎤 Rango vocal: Info: Subtipo asignado",
  rv_info_passaggio:"🎤 Rango vocal: Info: Passaggio",
  rv_ver_referencias:"🎤 Rango vocal: Abrir Referencias",
  rv_mic_reintentar:"🎤 Rango vocal: Reintentar micrófono",
  mn_mic_reintentar:"🎯 Medidor de nota: Reintentar micrófono",
  rv_info_pecho:"🎤 Rango vocal: Info: Voz de pecho",
  rv_info_mixta:"🎤 Rango vocal: Info: Voz mixta",
  rv_info_cabeza:"🎤 Rango vocal: Info: Cabeza / falsete",
  rv_info_silbido:"🎤 Rango vocal: Info: Silbido",
  rv_info_fry:"🎤 Rango vocal: Info: Vocal fry",
  rv_info_falsete:"🎤 Rango vocal: Info: Falsete",
  rv_info_cerrar:"🎤 Rango vocal: Cerrar ventanita de info",
  rv_reproducir:"🎤 Rango vocal: Reproducir audio",
  rv_buscar_audio:"🎤 Rango vocal: Mover posición del audio",
  rv_volumen:"🎤 Rango vocal: Volumen del audio",
  rv_descargar_mp3:"🎤 Rango vocal: Descargar MP3",
  rv_velocidad:"🎤 Rango vocal: Velocidad del audio",
  rv_menu_audio:"🎤 Rango vocal: Menú del audio",
  rv_volver:"🎤 Rango vocal: Volver",
  rv_cerrar:"🎤 Rango vocal: Cerrar herramienta",
  rv_exportar_depuracion:"🎤 Rango vocal: Exportar depuración",
  rv_calentamiento_empezar:"🎤 Rango vocal: Calentamiento: empezar",
  rv_calentamiento_completo:"🎤 Rango vocal: Calentamiento: completado",
  rv_calentamiento_saltar:"🎤 Rango vocal: Calentamiento: saltar (ya vengo vocalizado)",
  rv_calentamiento_saltar_resto:"🎤 Rango vocal: Calentamiento: saltar el resto",
  rv_calentamiento_pausar:"🎤 Rango vocal: Calentamiento: pausar/seguir",
  rv_calentamiento_continuar:"🎤 Rango vocal: Calentamiento: empezar la prueba"
};
// Agrupa cada acción bajo una categoría, solo para que la tabla de analítica se lea más rápido.
// Si aparece una acción sin categoría asignada acá, cae sola en "Otros" (nunca se pierde un dato).
const ANALITICA_CATEGORIAS_ORDEN = ["Accesos a la app","Seguridad","Tarjetas de Miembro","Mundo Peaches (globo)","Búsquedas","Actividades y entregas","Anuario","Herramientas y módulos","Redes sociales","Gestión de Miembros (Staff)","Multimedia","Buzón y reportes","Pruebas del sistema","Enlaces de Staff","Otros"];
const ANALITICA_CATEGORIA_DE = {
  cargarPagina_publico:"Accesos a la app", cargarPagina_miembro:"Accesos a la app", cargarPagina_staff:"Accesos a la app",
  loginGoogle_staff:"Accesos a la app", loginGoogle_miembro:"Accesos a la app",
  abrirTarjetaMiembro:"Tarjetas de Miembro", irASmule:"Tarjetas de Miembro", irAInstagram:"Tarjetas de Miembro", irAYoutube:"Tarjetas de Miembro", irABandlab:"Tarjetas de Miembro", copiarDiscord:"Tarjetas de Miembro", irAWhatsapp:"Tarjetas de Miembro",
  abrirGlobo:"Mundo Peaches (globo)", interaccionMapa:"Mundo Peaches (globo)", actualizarMapaMundo:"Mundo Peaches (globo)",
  buscarMiembros:"Búsquedas", buscarMundo:"Búsquedas",
  addActividad:"Actividades y entregas", editActividad:"Actividades y entregas", deleteActividad:"Actividades y entregas",
  addEntrega:"Actividades y entregas", deleteEntregas:"Actividades y entregas", importarEntregas:"Actividades y entregas",
  irAEntregar:"Actividades y entregas", irAUnirse:"Actividades y entregas", irAScript:"Actividades y entregas", botonPersonalizado:"Actividades y entregas",
  addToAnuario:"Anuario", editAnuario:"Anuario", deleteAnuario:"Anuario", verAnuario:"Anuario",
  redSocial_web:"Redes sociales", redSocial_youtube:"Redes sociales", redSocial_instagram:"Redes sociales", redSocial_tiktok:"Redes sociales", redSocial_smuleGrupo:"Redes sociales",
  redSocial_minecraft:"Redes sociales", minecraft_bedrock:"Redes sociales", minecraft_java:"Redes sociales",
  addMiembro:"Gestión de Miembros (Staff)", editMiembro:"Gestión de Miembros (Staff)", deleteMiembro:"Gestión de Miembros (Staff)",
  addFalta:"Gestión de Miembros (Staff)", addFaltasMultiples:"Gestión de Miembros (Staff)", addStrike:"Gestión de Miembros (Staff)", addStrikePermanente:"Gestión de Miembros (Staff)", deleteHistorialCastigos:"Gestión de Miembros (Staff)",
  resetCastigos:"Gestión de Miembros (Staff)", resetStrikesGlobal:"Gestión de Miembros (Staff)", limpiarNombresBD:"Gestión de Miembros (Staff)",
  uploadImage:"Multimedia", uploadScript:"Multimedia", uploadAdjunto:"Multimedia", fetchSmulePhoto:"Multimedia", actualizarTodasLasFotos:"Multimedia",
  addQueja:"Buzón y reportes", addReporte:"Buzón y reportes",
  testRecordatorio:"Pruebas del sistema", testCumpleanos:"Pruebas del sistema", testSeguridad:"Pruebas del sistema",
  obtenerEnlacesStaff:"Enlaces de Staff", obtenerClaveMiembro:"Enlaces de Staff", guardarEnlacesStaff:"Enlaces de Staff",
  agregarPeriodo:"Actividades y entregas", eliminarPeriodo:"Actividades y entregas",
  drawer_herramientas:"Herramientas y módulos", modulo_competencia:"Herramientas y módulos",
  comp_nuevo:"Herramientas y módulos", comp_sorteo:"Herramientas y módulos", comp_actividad:"Herramientas y módulos", comp_temas:"Herramientas y módulos", comp_siguiente:"Herramientas y módulos", comp_cerrar:"Herramientas y módulos", comp_reabrir:"Herramientas y módulos", comp_llave:"Herramientas y módulos", comp_posiciones:"Herramientas y módulos", comp_admin:"Herramientas y módulos", comp_ayuda:"Herramientas y módulos", comp_respaldo:"Herramientas y módulos", comp_restaurar:"Herramientas y módulos",
  herr_rango_vocal:"Herramientas y módulos", herr_medidor_nota:"Herramientas y módulos", herr_piano_vocal:"Herramientas y módulos", herr_analizar_notas:"Herramientas y módulos",
  herr_y2mate:"Herramientas y módulos", herr_smule_downloader:"Herramientas y módulos", herr_sownloader:"Herramientas y módulos",
  herr_vocal_remover:"Herramientas y módulos", herr_x_minus:"Herramientas y módulos", herr_artcraft:"Herramientas y módulos",
  herr_file_converter:"Herramientas y módulos", herr_audio_texto:"Herramientas y módulos",
  rv_empezar_prueba:"Herramientas y módulos",
  rv_analizar_cancion:"Herramientas y módulos",
  rv_cancion_ejemplo:"Herramientas y módulos",
  rv_cancion_posicion:"Herramientas y módulos",
  rv_cancion_importar:"Herramientas y módulos",
  rv_genero:"Herramientas y módulos",
  rv_cambiar_genero:"Herramientas y módulos",
  rv_grabar:"Herramientas y módulos",
  rv_sirena_grabar:"Herramientas y módulos",
  rv_cancelar_grabacion:"Herramientas y módulos",
  rv_subir_audio:"Herramientas y módulos",
  rv_elegir_toma:"Herramientas y módulos",
  rv_historial:"Herramientas y módulos",
  rv_otro_parrafo:"Herramientas y módulos",
  rv_listo_paso:"Herramientas y módulos",
  rv_abrir_paso:"Herramientas y módulos",
  rv_continuar:"Herramientas y módulos",
  rv_borrar:"Herramientas y módulos",
  rv_voz_ejemplo:"Herramientas y módulos",
  rv_ejemplo_tenor:"Herramientas y módulos",
  rv_ejemplo_tenor_frio:"Herramientas y módulos",
  rv_ejemplo_baritono:"Herramientas y módulos",
  rv_ejemplo_bar_m2:"Herramientas y módulos",
  rv_ejemplo_bajobar:"Herramientas y módulos",
  rv_ejemplo_bajo:"Herramientas y módulos",
  rv_ejemplo_soprano:"Herramientas y módulos",
  rv_ejemplo_sop_frio:"Herramientas y módulos",
  rv_ejemplo_mezzo:"Herramientas y módulos",
  rv_ejemplo_contralto:"Herramientas y módulos",
  rv_ver_resultado_ajeno:"Herramientas y módulos",
  rv_notacion:"Herramientas y módulos",
  rv_ayuda:"Herramientas y módulos",
  rv_mapa_registro:"Herramientas y módulos",
  rv_mapa_todas:"Herramientas y módulos",
  rv_compartir:"Herramientas y módulos",
  rv_documento:"Herramientas y módulos",
  rv_ver_tabla_ref:"Herramientas y módulos",
  rv_ver_fach:"Herramientas y módulos",
  rv_info_subtipo:"Herramientas y módulos",
  rv_info_passaggio:"Herramientas y módulos",
  rv_ver_referencias:"Herramientas y módulos",
  rv_mic_reintentar:"Herramientas y módulos",
  mn_mic_reintentar:"Herramientas y módulos",
  rv_info_pecho:"Herramientas y módulos",
  rv_info_mixta:"Herramientas y módulos",
  rv_info_cabeza:"Herramientas y módulos",
  rv_info_silbido:"Herramientas y módulos",
  rv_info_fry:"Herramientas y módulos",
  rv_info_falsete:"Herramientas y módulos",
  rv_info_cerrar:"Herramientas y módulos",
  rv_reproducir:"Herramientas y módulos",
  rv_buscar_audio:"Herramientas y módulos",
  rv_volumen:"Herramientas y módulos",
  rv_descargar_mp3:"Herramientas y módulos",
  rv_velocidad:"Herramientas y módulos",
  rv_menu_audio:"Herramientas y módulos",
  rv_volver:"Herramientas y módulos",
  rv_cerrar:"Herramientas y módulos",
  rv_exportar_depuracion:"Herramientas y módulos",
  rv_calentamiento_empezar:"Herramientas y módulos",
  rv_calentamiento_completo:"Herramientas y módulos",
  rv_calentamiento_saltar:"Herramientas y módulos",
  rv_calentamiento_saltar_resto:"Herramientas y módulos",
  rv_calentamiento_pausar:"Herramientas y módulos",
  rv_calentamiento_continuar:"Herramientas y módulos"
};
// Fechas de la analítica en lenguaje natural: "Hoy, 3:15 p. m.", "Ayer, 9:02 a. m.", "24 de nov, 8:00 p. m.".
// Acepta lo que mande el servidor (ISO, "2026-11-26 15:15", "26/11/2026 15:15" o el texto largo de Date); si no lo entiende, lo deja igual.
function fechaNatural_(v){
  if(v===null||v===undefined||v==="") return "";
  const s=String(v).trim();
  let d=null, conHora=true, m;
  if((m=s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T,]+(\d{1,2}):(\d{2})(?::\d{2}(?:\.\d+)?)?)?$/))){ conHora=m[4]!==undefined; d=new Date(+m[1],m[2]-1,+m[3],+(m[4]||0),+(m[5]||0)); }
  else if((m=s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:[ ,]+(\d{1,2}):(\d{2})(?::\d{2})?\s*([ap])?\.?\s*(?:m\.?)?)?$/i))){
    conHora=m[4]!==undefined; let h=+(m[4]||0); if(m[6]) h=(h%12)+(m[6].toLowerCase()==="p"?12:0);
    d=new Date(+m[3],m[2]-1,+m[1],h,+(m[5]||0));
  }
  else if(/^\d{4}-\d{2}-\d{2}T[\d:.]+(Z|[+-]\d{2}:?\d{2})$/.test(s) || /^[A-Z][a-z]{2} [A-Z][a-z]{2} \d{1,2} \d{4}/.test(s)) d=new Date(s);
  if(!d||isNaN(d.getTime())) return s;
  const dia=x=>Date.UTC(x.getFullYear(),x.getMonth(),x.getDate());
  const ahora=new Date(), dif=Math.round((dia(ahora)-dia(d))/86400000);
  const meses=["ene","feb","mar","abr","may","jun","jul","ago","sep","oct","nov","dic"];
  const cuando = dif===0 ? "Hoy" : dif===1 ? "Ayer" : d.getDate()+" de "+meses[d.getMonth()]+(d.getFullYear()!==ahora.getFullYear()?" "+d.getFullYear():"");
  if(!conHora) return cuando;
  return cuando+", "+(d.getHours()%12||12)+":"+String(d.getMinutes()).padStart(2,"0")+(d.getHours()<12?" a. m.":" p. m.");
}
async function abrirAnalitica(){
  const r = await apiPost({action:"obtenerAnalitica"}, "Cargando analítica...");
  if(!r.ok){ toast("Error: "+(r.error||"")); return; }
  const filas = r.datos||[];
  // Agrupa las filas por categoría (ver ANALITICA_CATEGORIA_DE), respetando el orden fijo de
  // ANALITICA_CATEGORIAS_ORDEN, y dentro de cada categoría las deja ordenadas de más a menos
  // usada (así llegan desde el backend). Cualquier acción sin categoría cae en "Otros".
  const porCategoria = {};
  filas.forEach(f=>{
    const cat = ANALITICA_CATEGORIA_DE[f.accion] || "Otros";
    (porCategoria[cat] = porCategoria[cat] || []).push(f);
  });
  const categoriasConDatos = ANALITICA_CATEGORIAS_ORDEN.filter(c=>porCategoria[c] && porCategoria[c].length);
  document.getElementById("memberModalContent").innerHTML = `
    <h3>📊 Analítica de uso</h3>
    <p style="font-size:12.5px;color:var(--text-dim);margin:-6px 0 14px;">100% anónima: solo cuenta CUÁNTAS veces se usó cada función, nunca quién la usó. No incluye acciones hechas con sesión de Staff (ver "👤 Analítica de Staff" aparte).</p>
    ${filas.length ? `
      <div style="max-height:55vh;overflow-y:auto;border-radius:12px;background:var(--card-bg);">
        ${categoriasConDatos.map(cat=>`
          <div style="position:sticky;top:0;background:var(--card-bg-2);padding:8px 10px;font-weight:700;font-size:12.5px;color:var(--peach-1);">${escHtml(cat)}</div>
          <table style="width:100%;border-collapse:collapse;font-size:13px;margin-bottom:6px;">
            <tbody>
              ${porCategoria[cat].map(f=>`<tr style="border-top:1px solid rgba(255,255,255,0.06);">
                <td style="padding:8px 10px;">${escHtml(ANALITICA_LABELS[f.accion]||f.accion)}</td>
                <td style="padding:8px 10px;text-align:right;font-weight:700;color:var(--peach-1);white-space:nowrap;">${f.total}</td>
                <td style="padding:8px 10px;text-align:right;color:var(--text-dim);white-space:nowrap;">${escHtml(fechaNatural_(f.ultimoUso))}</td>
              </tr>${(f.ultimaIP||f.ultimaUbicacion||f.ultimoValorIntentado)?`<tr style="border-top:none;">
                <td colspan="3" style="padding:0 10px 8px;font-size:11px;color:var(--text-dim);">
                  Último intento — valor: <code>${escHtml(f.ultimoValorIntentado||"—")}</code> · IP: ${escHtml(f.ultimaIP||"desconocida")} · ubicación aprox: ${escHtml(f.ultimaUbicacion||"desconocida")}
                </td>
              </tr>`:""}`).join("")}
            </tbody>
          </table>`).join("")}
      </div>` : `<p style="text-align:center;color:var(--text-dim);">Todavía no hay datos registrados.</p>`}
    <div style="position:sticky;bottom:-20px;margin:14px -20px -20px;padding:10px 20px 20px;background:var(--card-bg);">
      <button class="btn-small btn-admin" id="analiticaVolverBtn" style="width:100%;"><svg class="ico-back" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>Volver</button>
    </div>`;
  openModal("memberModal");
  document.getElementById("analiticaVolverBtn").onclick = abrirStaffHub;
}
// Analítica de Staff (NUEVO): a diferencia de abrirAnalitica() (100% anónima, nunca dice quién),
// esto es justo lo contrario a propósito — un log completo de qué hizo CADA persona de Staff,
// con su email real (verificado por Google) y el momento exacto. Vive separado para que el uso
// diario de Staff administrando la app no se mezcle ni infle las estadísticas anónimas pensadas
// para medir al resto del equipo (miembros/público).
async function abrirAnaliticaStaff(){
  const r = await apiPost({action:"obtenerAnaliticaStaff", limite:300}, "Cargando actividad de Staff...");
  if(!r.ok){ toast("Error: "+(r.error||"")); return; }
  const filas = r.datos||[];
  const renderFilasStaff = (lista)=> lista.length ? `
    <div style="max-height:52vh;overflow-y:auto;border-radius:12px;background:var(--card-bg);">
      <table style="width:100%;border-collapse:collapse;font-size:12.5px;">
        <thead>
          <tr style="position:sticky;top:0;background:var(--card-bg-2);">
            <th style="padding:8px 10px;text-align:left;">Cuándo</th>
            <th style="padding:8px 10px;text-align:left;">Quién</th>
            <th style="padding:8px 10px;text-align:left;">Qué hizo</th>
          </tr>
        </thead>
        <tbody>
          ${lista.map(f=>`<tr style="border-top:1px solid rgba(255,255,255,0.06);">
            <td style="padding:7px 10px;white-space:nowrap;color:var(--text-dim);">${escHtml(fechaNatural_(f.timestamp))}</td>
            <td style="padding:7px 10px;white-space:nowrap;">${escHtml(f.email||"—")}</td>
            <td style="padding:7px 10px;">${escHtml(ANALITICA_LABELS[f.accion]||f.accion)}</td>
          </tr>`).join("")}
        </tbody>
      </table>
    </div>` : `<p style="text-align:center;color:var(--text-dim);">No hay registros para ese filtro.</p>`;
  document.getElementById("memberModalContent").innerHTML = `
    <h3>👤 Analítica de Staff</h3>
    <p style="font-size:12.5px;color:var(--text-dim);margin:-6px 0 10px;">
      NO es anónima: se ve exactamente quién (email real de Google) hizo cada acción de Staff — carga de página, login, y cualquier acción de administración. ${r.total||0} registro(s) en total, mostrando los últimos ${filas.length}.
    </p>
    <input autocomplete="off" type="text" id="analiticaStaffFiltro" placeholder="Filtrar por email..." style="width:100%;margin-bottom:10px;padding:8px 10px;border-radius:8px;">
    <div id="analiticaStaffTabla">${filas.length ? renderFilasStaff(filas) : `<p style="text-align:center;color:var(--text-dim);">Todavía no hay actividad de Staff registrada.</p>`}</div>
    <div style="position:sticky;bottom:-20px;margin:14px -20px -20px;padding:10px 20px 20px;background:var(--card-bg);">
      <button class="btn-small btn-admin" id="analiticaStaffVolverBtn" style="width:100%;"><svg class="ico-back" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>Volver</button>
    </div>`;
  openModal("memberModal");
  document.getElementById("analiticaStaffVolverBtn").onclick = abrirStaffHub;
  const inputFiltro = document.getElementById("analiticaStaffFiltro");
  if(inputFiltro){
    inputFiltro.addEventListener("input", (e)=>{
      const q = e.target.value.trim().toLowerCase();
      const filtradas = q ? filas.filter(f=>String(f.email||"").toLowerCase().includes(q)) : filas;
      document.getElementById("analiticaStaffTabla").innerHTML = filtradas.length ? renderFilasStaff(filtradas) : `<p style="text-align:center;color:var(--text-dim);">No hay registros para ese filtro.</p>`;
    });
  }
}
// Historial COMPLETO de intentos fallidos (v18): a diferencia de abrirAnalitica (que solo muestra
// el último intento por tipo), esto trae una fila por cada intento, más reciente primero, para
// poder ver el patrón real de un ataque: ráfagas, valores repetidos, PINs secuenciales, etc.
async function abrirIntentosFallidos(){
  const r = await apiPost({action:"obtenerIntentosFallidos", limite:200}, "Cargando intentos...");
  if(!r.ok){ toast("Error: "+(r.error||"")); return; }
  const filas = r.datos||[];
  document.getElementById("memberModalContent").innerHTML = `
    <h3>🕵️ Intentos Fallidos</h3>
    <p style="font-size:12.5px;color:var(--text-dim);margin:-6px 0 14px;">
      ${r.total||0} intento(s) registrados en total. Mostrando los últimos ${filas.length}, más reciente primero.
    </p>
    ${filas.length ? `
      <div style="max-height:60vh;overflow-y:auto;border-radius:12px;background:var(--card-bg);">
        <table style="width:100%;border-collapse:collapse;font-size:12.5px;">
          <thead>
            <tr style="position:sticky;top:0;background:var(--card-bg-2);">
              <th style="padding:8px 10px;text-align:left;">Cuándo</th>
              <th style="padding:8px 10px;text-align:left;">Tipo</th>
              <th style="padding:8px 10px;text-align:left;">Detalle (email real verificado por Google, cuando aplica)</th>
            </tr>
          </thead>
          <tbody>
            ${filas.map(f=>`<tr style="border-top:1px solid rgba(255,255,255,0.06);">
              <td style="padding:7px 10px;white-space:nowrap;color:var(--text-dim);">${escHtml(fechaNatural_(f.timestamp))}</td>
              <td style="padding:7px 10px;white-space:nowrap;">🔐 Login Google</td>
              <td style="padding:7px 10px;"><code>${escHtml(f.detalle||"—")}</code></td>
            </tr>`).join("")}
          </tbody>
        </table>
      </div>` : `<p style="text-align:center;color:var(--text-dim);">Todavía no hay intentos fallidos registrados 🎉</p>`}
    <div style="position:sticky;bottom:-20px;margin:14px -20px -20px;padding:10px 20px 20px;background:var(--card-bg);">
      <button class="btn-small btn-admin" id="intentosVolverBtn" style="width:100%;"><svg class="ico-back" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>Volver</button>
    </div>`;
  openModal("memberModal");
  document.getElementById("intentosVolverBtn").onclick = abrirStaffHub;
}
async function downloadImage(url, filename){
  try{
    const res=await fetch(url,{mode:"cors"}); const blob=await res.blob();
    const blobUrl=URL.createObjectURL(blob);
    const a=document.createElement("a"); a.href=blobUrl; a.download=filename||"imagen-peaches.jpg";
    document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(blobUrl);
    toast("Imagen descargada en el dispositivo ✅");
  }catch(err){ toast("No se pudo descargar la imagen ❌"); }
}
const LONGPRESS_DESCARGA_MS = 1000; // mantener presionada la imagen 1 s para descargarla
function enableLongPress(img, filename){
  if(!img||img.dataset.longPressBound) return; img.dataset.longPressBound="1";
  let timer=null, tocando=false;
  const cancel=()=>{ if(timer){clearTimeout(timer);timer=null;} };
  const start=()=>{ cancel(); timer=setTimeout(()=>{ timer=null; downloadImage(img.src,filename); }, LONGPRESS_DESCARGA_MS); };
  const finToque=()=>{ cancel(); setTimeout(()=>{ tocando=false; }, 700); };
  img.addEventListener("touchstart",()=>{ tocando=true; start(); },{passive:true});
  img.addEventListener("touchend",finToque); img.addEventListener("touchcancel",finToque); img.addEventListener("touchmove",cancel);
  img.addEventListener("mousedown",start); img.addEventListener("mouseup",cancel); img.addEventListener("mouseleave",cancel);
  // En el celular, mantener presionado dispara "contextmenu" a los ~0.5 s: solo se bloquea el menú nativo (sin descargar).
  // En PC, el clic derecho sigue descargando de una vez.
  img.addEventListener("contextmenu",(e)=>{ e.preventDefault(); if(!tocando) downloadImage(img.src,filename); });
}
// PERF: loading="lazy" + decoding="async" evita que el navegador decodifique/pinte de entrada
// TODAS las fotos de una lista larga de miembros (bloqueando el hilo principal en un equipo
// flojo) — solo decodifica las que realmente entran en pantalla, y el resto a medida que
// aparecen al hacer scroll. No cambia nada visualmente, solo cuándo se paga ese costo.
let _vipN_=0;
function vipBadgeSvg_(){ const gid="vipG"+(++_vipN_); return `<svg class="vip-badge" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="VIP"><rect x=".751" y=".751" width="22.498" height="22.498" rx="11.249" fill="url(#${gid})"></rect><rect x=".751" y=".751" width="22.498" height="22.498" rx="11.249" stroke="#fff" stroke-width="1.502"></rect><path d="m6.9779 15.9c-0.73222 0-1.1638-0.3298-1.4353-1.0814l-1.736-4.7715c-0.05334-0.15522-0.08244-0.32009-0.08244-0.49951 0-0.50915 0.37823-0.85829 0.94073-0.85829 0.49462 0 0.78072 0.22306 0.92134 0.71282l1.416 4.6503h0.03879l1.4014-4.6745c0.13578-0.47521 0.41218-0.68857 0.88739-0.68857 0.54311 0 0.91645 0.33459 0.91645 0.8292 0 0.16487-0.0291 0.31519-0.0872 0.47037l-1.7506 4.8297c-0.2667 0.7516-0.70798 1.0814-1.4305 1.0814z" fill="#fff"></path><path d="m12.392 15.9c-0.5625 0-0.8922-0.3346-0.8922-0.9262v-5.3583c0-0.59159 0.3297-0.92618 0.8922-0.92618s0.8874 0.33459 0.8874 0.92618v5.3583c0 0.5916-0.3249 0.9262-0.8874 0.9262z" fill="#fff"></path><path d="m15.73 15.9c-0.5625 0-0.8922-0.3346-0.8922-0.9262v-5.2468c0-0.59159 0.3297-0.93103 0.8922-0.93103h2.1385c1.5032 0 2.5216 0.97468 2.5216 2.4779 0 1.4935-1.0717 2.4682-2.6283 2.4682h-1.1444v1.2317c0 0.5916-0.3249 0.9262-0.8874 0.9262zm0.8874-3.4963h0.7711c0.7564 0 1.2025-0.3927 1.2025-1.125 0-0.7273-0.4461-1.1201-1.1929-1.1201h-0.7807v2.2451z" fill="#fff"></path><defs><linearGradient id="${gid}" x1="18.646" x2="5.3538" y1="2.7692" y2="21.6" gradientUnits="userSpaceOnUse"><stop stop-color="#FF015C" offset="0"></stop><stop stop-color="#FD2DB5" offset="1"></stop></linearGradient></defs></svg>`; }
function vipWrap_(m,imgHtml){ return esTrue(m&&m.esVip) ? `<span class="vip-wrap">${imgHtml}${vipBadgeSvg_()}</span>` : imgHtml; }
function avatarImgTag(m){ return vipWrap_(m,`<img class="js-avatar${window.avataresListos_.has(m.avatarUrl||LOGO_DEFAULT)?" ok":""}" src="${escAttr(m.avatarUrl||LOGO_DEFAULT)}" alt="" loading="lazy" decoding="async">`); }
function bindAvatarFallbacks(){
  document.querySelectorAll("img.js-avatar").forEach(img=>{
    if(img.dataset.fbBound) return; img.dataset.fbBound="1";
    img.addEventListener("error", function(){
      if(!img.dataset.fbStage){ img.dataset.fbStage="1"; img.src=LOGO_DEFAULT; }
      else if(img.dataset.fbStage==="1"){ img.dataset.fbStage="2"; img.src=LOGO_FALLBACK; }
    });
  });
}
function fileToBase64(file){
  return new Promise((resolve,reject)=>{
    const reader=new FileReader();
    reader.onload=()=>resolve(reader.result.split(",")[1]);
    reader.onerror=reject; reader.readAsDataURL(file);
  });
}

function toTimeHHMM(v){
  if(!v) return "";
  const s=String(v);
  const directo=s.match(/^(\d{2}):(\d{2})/);
  if(directo) return directo[1]+":"+directo[2];
  // Si Sheets convirtió la hora en una fecha/hora serializada (como pasa con cumpleanos),
  // viene en UTC; la reconvertimos a GMT-6 (hora del Team) para recuperar el valor original.
  const iso=s.match(/T(\d{2}):(\d{2})/);
  if(iso){
    let h=parseInt(iso[1],10)-6;
    if(h<0) h+=24;
    return String(h).padStart(2,"0")+":"+iso[2];
  }
  return "";
}
function fmt12Hora(d){
  let h=d.getHours(); const m=d.getMinutes();
  const ampm=h>=12?"PM":"AM";
  h=h%12; if(h===0) h=12;
  return h+":"+String(m).padStart(2,"0")+" "+ampm;
}
// En la tarjeta se muestran los streams de la lista UNIFICADA (ver "STREAM AGENDADO") que incluyen a esta actividad:
// los propios de cada actividad (nombre/fecha/hora al editarla) y los de "Agendar Stream". Los que tienen la misma
// fecha y hora ya vienen fusionados en uno solo, pero cada tarjeta lo muestra por separado con el diseño de siempre.
function streamBlockHTML(a){
  return streamsDeActividad_(a.id).map(st=>
    streamBloqueHTML_(streamNombreAgenda_(st,a), st.inicio.slice(0,10), st.inicio.slice(11,16), a.descripcion, streamTerminado_(st))
  ).join("");
}
function streamBloqueHTML_(nombre, fecha, hora, descripcion, pasado){
  if(!nombre || !fecha || !hora) return "";
  const fechaStr=toDateInput(fecha);
  if(!fechaStr) return "";
  const horaStr=toTimeHHMM(hora);
  if(!horaStr) return "";
  const d=new Date(fechaStr+"T"+horaStr+":00-06:00");
  if(isNaN(d)) return "";
  const a={streamNombre:nombre, descripcion:descripcion};
  const endD=new Date(d.getTime()+4*60*60*1000); // los streams duran 4h por defecto
  const opcionesFecha={weekday:"long",day:"numeric",month:"long"};
  let fechaLarga; try{ fechaLarga=d.toLocaleDateString("es-ES",opcionesFecha); }catch(e){ fechaLarga=d.toDateString(); }
  const localStr=fechaLarga+", "+fmt12Hora(d);
  const tz=Intl.DateTimeFormat().resolvedOptions().timeZone;
  const isoStart=d.toISOString().replace(/[-:]/g,"").split(".")[0]+"Z";
  const isoEnd=endD.toISOString().replace(/[-:]/g,"").split(".")[0]+"Z";
  // Botón 1: link directo a Google Calendar (funciona igual en PC y celular, no descarga nada, solo abre Google Calendar con el evento precargado)
  const gcalUrl="https://calendar.google.com/calendar/render?action=TEMPLATE"
    +"&text="+encodeURIComponent(a.streamNombre)
    +"&dates="+isoStart+"/"+isoEnd
    +"&details="+encodeURIComponent(quitarNegritasMd_(a.descripcion))
    +"&location="+encodeURIComponent("Server de Peaches");
  // Botón 2: descarga un archivo .ics (sirve para Apple Calendar, Outlook, Samsung, etc. — en celular normalmente se agrega con un tap)
  return `<div class="stream-block"${pasado?' style="opacity:0.65;"':""}><div class="stream-title">📺 ${escHtml(a.streamNombre)}</div><div class="stream-time">🗓️ ${localStr}<br><span style="opacity:0.75;">(convertido a tu zona horaria: ${tz})</span></div><div class="stream-actions"><a class="btn-small btn-primary" target="_blank" rel="noopener noreferrer" href="${escUrl(gcalUrl)}">📅 Google Calendar</a><button class="btn-small btn-family" data-ics data-ics-nombre="${escAttr(a.streamNombre)}" data-ics-start="${isoStart}" data-ics-end="${isoEnd}" data-ics-desc="${escAttr(quitarNegritasMd_(a.descripcion))}">📅 Agregar a Calendario</button></div></div>`;
}
function escIcs(s){ return String(s||"").replace(/\\/g,"\\\\").replace(/;/g,"\\;").replace(/,/g,"\\,").replace(/\n/g,"\\n"); }
function descargarICS(nombre,isoStart,isoEnd,descripcion){
  const ics="BEGIN:VCALENDAR\nVERSION:2.0\nBEGIN:VEVENT\nSUMMARY:"+escIcs(nombre)+"\nDTSTART:"+isoStart+"\nDTEND:"+isoEnd+"\nLOCATION:Server de Peaches\nDESCRIPTION:"+escIcs(descripcion)+"\nBEGIN:VALARM\nACTION:DISPLAY\nDESCRIPTION:Recordatorio\nTRIGGER:-PT30M\nEND:VALARM\nEND:VEVENT\nEND:VCALENDAR";
  const blob=new Blob([ics],{type:"text/calendar"});
  const url=URL.createObjectURL(blob);
  const a=document.createElement("a"); a.href=url; a.download=nombre.replace(/[^a-z0-9]/gi,"_")+".ics";
  document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
  toast("Evento descargado ✅ (ábrelo para agregarlo a tu calendario)");
}

function bindSwitchPill(containerId){
  const box=document.getElementById(containerId);
  box.querySelectorAll("button").forEach(btn=>{ btn.onclick=()=>{ box.querySelectorAll("button").forEach(b=>b.classList.remove("sel")); btn.classList.add("sel"); }; });
}
