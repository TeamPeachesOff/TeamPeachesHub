// ================= Minecraft (Peachesland) - modal social ==================
// Carrusel mixto foto/video: cada foto dura MC_DURACION_FOTO ms; un video corre hasta que
// termina solo (evento "ended"), sin importar cuánto dure.
//
// El contenido NO está hardcodeado por nombre de archivo: se pide vía la API de GitHub el
// listado real de la carpeta ImagenesMinecraft del repo (TeamPeachesOff/TeamPeachesHub), y se
// arma el carrusel con lo que haya ahí en ese momento. Para agregar, sacar o reemplazar fotos/
// videos del carrusel alcanza con subir o borrar archivos en esa carpeta de GitHub — no hay que
// tocar este archivo nunca más. Se aceptan imágenes (jpg/jpeg/png/gif/webp) y videos (mp4/webm/mov).
const MC_REPO_OWNER = "TeamPeachesOff", MC_REPO_NAME = "TeamPeachesHub", MC_REPO_BRANCH = "main";
const MC_RAW_BASE = "https://raw.githubusercontent.com/"+MC_REPO_OWNER+"/"+MC_REPO_NAME+"/"+MC_REPO_BRANCH+"/";
const MC_EXT_IMAGEN = ["jpg","jpeg","png","gif","webp"];
const MC_EXT_VIDEO = ["mp4","webm","mov"];
const MC_EXT_AUDIO = ["mp3","ogg","wav","m4a","aac","flac","opus"];
const MC_DURACION_FOTO = 3000;
// Video de respaldo: se descarga apenas abre la página (y queda guardado en el dispositivo). Si no se
// puede listar/cargar el resto del carrusel, este video se repite en bucle, así nunca queda vacío.
const MC_VIDEO1_URL = MC_RAW_BASE + "media/minecraft/Pagina%20Peaches%201.mp4";
const MC_VIDEO_FALLBACK = {type:"video", src:MC_VIDEO1_URL};
let mcCarouselMedia = [];
let mcMediaListo = false;
let mcIndex = 0;
let mcTimer = null, mcStallTimer = null;
let mcFallos = 0; // fallos seguidos de carga; con 2 seguidos se cae al video de respaldo

// ---- Listado de una carpeta del repo ----
// Problema que había: la API de GitHub sin token solo deja 60 consultas por hora por IP, y al pasarse
// responde error -> el carrusel quedaba vacío (sin fotos ni videos). Ahora: (1) se guarda el último
// listado bueno en el dispositivo (15 min "fresco"), (2) si GitHub falla se usa jsDelivr, y (3) si todo
// falla se usa el último listado guardado, por viejo que sea. Devuelve [{name,url}] o null si no hubo cómo.
const _listadosEnCurso = {};
function listarCarpetaRepo_(carpeta){
  if(_listadosEnCurso[carpeta]) return _listadosEnCurso[carpeta];
  const p = (async()=>{
    const KEY = "tph_list_"+carpeta, FRESCO_MS = 15*60*1000;
    let guardado = null;
    try{ guardado = JSON.parse(localStorage.getItem(KEY)||"null"); }catch(e){}
    if(guardado && Array.isArray(guardado.items) && Date.now()-guardado.t < FRESCO_MS) return guardado.items;
    let items = null;
    try{
      const r = await fetch("https://api.github.com/repos/"+MC_REPO_OWNER+"/"+MC_REPO_NAME+"/contents/"+carpeta.split("/").map(encodeURIComponent).join("/")+"?ref="+MC_REPO_BRANCH);
      if(r.ok){
        const arr = await r.json();
        if(Array.isArray(arr)) items = arr.filter(f=>f.type==="file").map(f=>({name:f.name, url:f.download_url}));
      }
    }catch(e){}
    if(!items){
      try{
        const r = await fetch("https://data.jsdelivr.com/v1/packages/gh/"+MC_REPO_OWNER+"/"+MC_REPO_NAME+"@"+MC_REPO_BRANCH+"?structure=flat");
        if(r.ok){
          const d = await r.json();
          const pref = "/"+carpeta+"/";
          items = (d.files||[]).filter(f=>f.name.indexOf(pref)===0 && f.name.indexOf("/",pref.length)===-1)
            .map(f=>{ const n=f.name.slice(pref.length); return {name:n, url:MC_RAW_BASE+carpeta.split("/").map(encodeURIComponent).join("/")+"/"+encodeURIComponent(n)}; });
        }
      }catch(e){}
    }
    if(items){
      try{ localStorage.setItem(KEY, JSON.stringify({t:Date.now(), items:items})); }catch(e){}
      return items;
    }
    return guardado && Array.isArray(guardado.items) ? guardado.items : null;
  })();
  _listadosEnCurso[carpeta] = p;
  p.then(()=>{ setTimeout(()=>{ delete _listadosEnCurso[carpeta]; }, 60*1000); });
  return p;
}

// ---- Video 1: descarga al abrir la página, guardado en Cache API (la 2ª vez ya es instantáneo) ----
let mcVideo1Promise = null, mcVideo1BlobUrl = null;
function mcPrecargarVideo1(){
  if(mcVideo1Promise) return mcVideo1Promise;
  mcVideo1Promise = (async()=>{
    try{
      let resp = null, cache = null;
      try{ cache = await caches.open("tph-media-v1"); resp = await cache.match(MC_VIDEO1_URL); }catch(e){}
      if(!resp){
        resp = await fetch(MC_VIDEO1_URL, {mode:"cors"});
        if(!resp.ok) throw new Error("video1 "+resp.status);
        if(cache){ try{ await cache.put(MC_VIDEO1_URL, resp.clone()); }catch(e){} }
      }
      const blob = await resp.blob();
      mcVideo1BlobUrl = URL.createObjectURL(blob);
    }catch(e){ mcVideo1Promise = null; } // si falló, el próximo intento vuelve a probar
    return mcVideo1BlobUrl;
  })();
  return mcVideo1Promise;
}

async function mcCargarMedia(){
  if(mcMediaListo) return;
  const lista = await listarCarpetaRepo_("media/minecraft");
  let media = [];
  if(lista){
    media = lista.map(f=>{
      const ext = (f.name.split(".").pop()||"").toLowerCase();
      if(MC_EXT_IMAGEN.includes(ext)) return {type:"image", src:f.url, name:f.name};
      if(MC_EXT_VIDEO.includes(ext)) return {type:"video", src:f.url, name:f.name};
      return null;
    }).filter(Boolean).sort((a,b)=>a.name.localeCompare(b.name, undefined, {numeric:true}));
    // el video 1 siempre va primero (es el que ya se bajó al abrir la página)
    const i1 = media.findIndex(m=>m.src===MC_VIDEO1_URL);
    if(i1 > 0) media.unshift(media.splice(i1,1)[0]);
  }
  // Sin listado (GitHub/jsDelivr caídos y nada guardado) o carpeta vacía: video de respaldo en bucle.
  mcCarouselMedia = media.length ? media : [MC_VIDEO_FALLBACK];
  mcMediaListo = !!(lista && media.length); // si cayó al respaldo, la próxima vez se reintenta el listado
}

async function abrirMinecraftModal(){
  closeDrawer(); // si se abrió desde la barra lateral, se cierra
  openModal("minecraftModal");
  mcMusicIniciar(); // dentro del clic: así el navegador deja sonar el audio
  mcIndex = 0; mcFallos = 0;
  document.getElementById("mcCarouselContainer").innerHTML = '<div class="mc-carousel-placeholder">Cargando vista previa del server...</div>';
  await mcCargarMedia();
  // Si el video 1 aún se está bajando, se le da hasta 3.5 s antes de empezar a verlo en streaming.
  await Promise.race([mcPrecargarVideo1(), new Promise(r=>setTimeout(r,3500))]);
  mcStartCarousel();
}

function mcSrcDe_(media){ return (media.src===MC_VIDEO1_URL && mcVideo1BlobUrl) ? mcVideo1BlobUrl : media.src; }

// Calienta la siguiente foto/video mientras se ve la actual, para que el cambio no espere descarga.
function mcPrecargarSiguiente_(){
  if(mcCarouselMedia.length < 2) return;
  const sig = mcCarouselMedia[(mcIndex+1) % mcCarouselMedia.length];
  try{
    if(sig.type==="image"){ new Image().src = sig.src; }
    else if(sig.src!==MC_VIDEO1_URL){ const v=document.createElement("video"); v.preload="auto"; v.muted=true; v.src=sig.src; }
  }catch(e){}
}

function mcFalloCarga_(){
  mcFallos++;
  if(mcFallos >= 2 && !(mcCarouselMedia.length===1 && mcCarouselMedia[0].src===MC_VIDEO1_URL)){
    mcCarouselMedia = [MC_VIDEO_FALLBACK]; mcIndex = 0; mcMediaListo = false; mcFallos = 0;
    mcStartCarousel();
  } else if(mcCarouselMedia.length > 1){ mcNextMedia(); }
  else { mcStartCarousel(); }
}

function mcStartCarousel(){
  mcStopCarousel();
  const modalAbierto = document.getElementById("minecraftModal").classList.contains("open");
  if(!modalAbierto) return; // el modal se cerró mientras cargaba el listado
  const cont = document.getElementById("mcCarouselContainer");
  if(!mcCarouselMedia.length){
    cont.innerHTML = '<div class="mc-carousel-placeholder">Todavía no hay fotos/video del server 🍑</div>';
    return;
  }
  cont.querySelectorAll(".mc-carousel-placeholder").forEach(p=>p.remove());
  const media = mcCarouselMedia[mcIndex];
  const solo = mcCarouselMedia.length === 1;

  const anterior = cont.querySelector(".mc-slide.mc-pos-current");
  const nuevo = document.createElement("div");
  nuevo.className = "mc-slide mc-pos-enter";
  nuevo.innerHTML = media.type === "video"
    ? '<video class="mc-slide-video" src="'+mcSrcDe_(media)+'" preload="auto" autoplay muted playsinline'+(solo?' loop':'')+'></video>'
    : '<img src="'+media.src+'" alt="Vista del servidor Peachesland">';
  cont.appendChild(nuevo);
  void nuevo.offsetWidth;

  requestAnimationFrame(()=>{
    nuevo.classList.remove("mc-pos-enter");
    nuevo.classList.add("mc-pos-current");
    if(anterior){
      anterior.classList.remove("mc-pos-current");
      anterior.classList.add("mc-pos-exit");
      const viejoVid = anterior.querySelector(".mc-slide-video");
      if(viejoVid) viejoVid.pause();
      setTimeout(()=>anterior.remove(), 480);
    }
  });

  if(media.type === "video"){
    const vid = nuevo.querySelector(".mc-slide-video");
    vid.onended = ()=>{ if(!solo) mcNextMedia(); };
    vid.onerror = ()=>mcFalloCarga_();
    vid.onplaying = ()=>{ mcFallos = 0; clearTimeout(mcStallTimer); mcPrecargarSiguiente_(); };
    // Si en 20 s no arrancó (red lenta/colgada), no nos quedamos trabados mirando negro.
    mcStallTimer = setTimeout(()=>{ if(vid.readyState < 3) mcFalloCarga_(); }, 20000);
  } else {
    const img = nuevo.querySelector("img");
    img.onload = ()=>{ mcFallos = 0; mcPrecargarSiguiente_(); };
    img.onerror = ()=>mcFalloCarga_();
    mcTimer = setTimeout(mcNextMedia, MC_DURACION_FOTO);
  }
}

function mcStopCarousel(){
  clearTimeout(mcTimer); mcTimer = null;
  clearTimeout(mcStallTimer); mcStallTimer = null;
  document.querySelectorAll("#mcCarouselContainer .mc-slide-video").forEach(v=>v.pause());
}

function mcNextMedia(){
  if(!document.getElementById("minecraftModal").classList.contains("open")) return;
  mcIndex = (mcIndex + 1) % mcCarouselMedia.length;
  mcStartCarousel();
}

// ================= Música de fondo (carpeta musicDisc) — SOLO con el modal abierto =================
// Suena al azar cualquier archivo de audio que haya en la carpeta musicDisc del repo (sin importar el
// nombre), al 5% del volumen. Al terminar una pasa a otra al azar. Al cerrar el modal se detiene.
const MC_MUSIC_FOLDER = "media/musica";
const MC_MUSIC_VOL = 0.05;
let mcAudio = null, mcMusicActive = false, mcMusicUltimo = -1, mcMusicErrores = 0, mcNombrePendiente = null, mcMusicLista = [];
function mcSilencioWav_(){
  const n = 800, b = new Uint8Array(44+n), dv = new DataView(b.buffer);
  const w = (o,s)=>{ for(let i=0;i<s.length;i++) b[o+i]=s.charCodeAt(i); };
  w(0,"RIFF"); dv.setUint32(4,36+n,true); w(8,"WAVEfmt "); dv.setUint32(16,16,true); dv.setUint16(20,1,true); dv.setUint16(22,1,true);
  dv.setUint32(24,8000,true); dv.setUint32(28,8000,true); dv.setUint16(32,1,true); dv.setUint16(34,8,true); w(36,"data"); dv.setUint32(40,n,true);
  for(let i=0;i<n;i++) b[44+i]=128;
  let s=""; for(let i=0;i<b.length;i++) s+=String.fromCharCode(b[i]);
  return "data:audio/wav;base64,"+btoa(s);
}
async function mcMusicIniciar(){
  mcMusicActive = true; mcMusicErrores = 0;
  if(!mcAudio){
    mcAudio = new Audio();
    mcAudio.preload = "auto";
    mcAudio.addEventListener("ended", ()=>{ if(mcMusicActive) mcMusicSiguiente(); });
    mcAudio.addEventListener("playing", ()=>{
      if(mcNombrePendiente){ mcMostrarNowPlaying(mcNombrePendiente); mcNombrePendiente = null; mcMusicErrores = 0; }
    });
    mcAudio.addEventListener("error", ()=>{
      if(!mcMusicActive || !mcAudio.getAttribute("src") || mcAudio.src.indexOf("data:")===0) return;
      if(++mcMusicErrores < 5) mcMusicSiguiente(); // archivo roto: se prueba con otro
    });
  }
  mcAudio.volume = MC_MUSIC_VOL;
  // "Desbloqueo" dentro del clic (iPhone/Safari exigen que el audio arranque desde un gesto del usuario)
  try{ mcAudio.src = mcSilencioWav_(); mcAudio.play().catch(()=>{}); }catch(e){}
  const lista = await listarCarpetaRepo_(MC_MUSIC_FOLDER);
  if(!mcMusicActive) return; // ya cerraron el modal
  mcMusicLista = (lista||[]).filter(f=>MC_EXT_AUDIO.includes((f.name.split(".").pop()||"").toLowerCase()));
  if(mcMusicLista.length) mcMusicSiguiente();
}
function mcMusicSiguiente(){
  if(!mcMusicActive || !mcMusicLista.length) return;
  let i = Math.floor(Math.random()*mcMusicLista.length);
  if(mcMusicLista.length > 1 && i === mcMusicUltimo) i = (i + 1 + Math.floor(Math.random()*(mcMusicLista.length-1))) % mcMusicLista.length;
  mcMusicUltimo = i;
  const pista = mcMusicLista[i];
  mcNombrePendiente = pista.name.replace(/\.[^.]+$/, ""); // nombre completo, sin la extensión
  mcAudio.volume = MC_MUSIC_VOL;
  mcAudio.src = pista.url;
  mcAudio.play().catch(()=>{});
}
function mcMusicDetener(){
  mcMusicActive = false; mcNombrePendiente = null;
  if(mcAudio){ try{ mcAudio.pause(); }catch(e){} }
  const el = document.getElementById("mcNowPlaying");
  if(el) el.classList.remove("show");
  clearTimeout(mcNPTimer);
}
// ---- Texto "Now playing: ..." estilo Minecraft: sin fondo, 3 s, colores en transición ----
let mcNPTimer = null;
// Coloca el "Now playing" justo debajo de la nota de la pestaña visible (Bedrock o Java) y lo centra
// en el espacio vacío que queda entre esa nota y el borde de abajo de la ventana. Mide el layout real,
// así que funciona igual con la nota en 2, 3 o 4 líneas (teléfono vs. PC).
function mcCentrarNowPlaying(el){
  try{
    const slot = el.parentElement, box = el.closest(".modal-box");
    const nota = document.querySelector('#minecraftModal [id^="mcContent"]:not(.hidden) .mc-note');
    if(!slot || !box || !nota) return;
    const padB = parseFloat(getComputedStyle(box).paddingBottom) || 20;
    const lh = el.offsetHeight || 18;
    const arriba = nota.getBoundingClientRect().bottom;      // donde termina el texto de arriba
    const sr = slot.getBoundingClientRect(), slotTop = sr.top;
    const abajo = sr.bottom + padB;                           // borde de abajo de la ventana
    const topAbs = arriba + (abajo - arriba - lh) / 2;        // centrado en el hueco
    el.style.top = Math.max(0, topAbs - slotTop) + "px";
  }catch(e){}
}
async function mcMostrarNowPlaying(nombre){
  const el = document.getElementById("mcNowPlaying");
  try{ await document.fonts.load('11.5px "MCFont"'); }catch(e){}
  el.classList.remove("show");
  el.style.fontSize = "11.5px";
  el.textContent = "Now playing: " + nombre;
  // Mismo tamaño que la nota de arriba (11.5px). Si el nombre es tan largo que no cabe en una línea,
  // se achica un poquito para que nunca se corte (mínimo 7px).
  let px = 11.5;
  while(el.scrollWidth > el.clientWidth && px > 7){ px -= 0.5; el.style.fontSize = px+"px"; }
  mcCentrarNowPlaying(el);
  void el.offsetWidth; el.classList.add("show");
  clearTimeout(mcNPTimer);
  mcNPTimer = setTimeout(()=>el.classList.remove("show"), 3000);
}

// Red de seguridad: si el modal se cierra por CUALQUIER camino, la música y el carrusel se detienen.
new MutationObserver(()=>{
  const m = document.getElementById("minecraftModal");
  if(m && !m.classList.contains("open") && mcMusicActive){ mcStopCarousel(); mcMusicDetener(); }
}).observe(document.getElementById("minecraftModal"), {attributes:true, attributeFilter:["class"]});

// Arranque: apenas abre la página se baja el video 1; y poco después se calientan los listados.
// PERF: el video pesa ~14 MB; antes se bajaba (y se cargaba en memoria) apenas abría la página, compitiendo con la
// carga de datos. Ahora espera a que la página termine de cargar + unos segundos de tiempo libre, y se salta en
// conexión lenta o con "ahorro de datos". Si abren Minecraft antes, abrirMinecraftModal() lo pide igual (sin cambios).
(function(){
  const con = navigator.connection || {};
  const conexionLenta = !!con.saveData || /(^|-)(2g|3g)$/.test(con.effectiveType || "");
  const lanzar = ()=>{
    if(!conexionLenta) mcPrecargarVideo1();
    listarCarpetaRepo_("media/minecraft"); listarCarpetaRepo_(MC_MUSIC_FOLDER);
  };
  const enReposo = ()=>{ if(window.requestIdleCallback) requestIdleCallback(lanzar,{timeout:15000}); else setTimeout(lanzar,2000); };
  const arrancar = ()=>setTimeout(enReposo, 6000);
  if(document.readyState==="complete") arrancar(); else window.addEventListener("load", arrancar, {once:true});
})();

function mcSwitchTab(tab){
  const esBedrock = tab === "bedrock";
  document.getElementById("mcSwitchThumb").classList.toggle("mc-java", !esBedrock);
  document.getElementById("mcTabBtnBedrock").classList.toggle("active", esBedrock);
  document.getElementById("mcTabBtnJava").classList.toggle("active", !esBedrock);
  document.getElementById("mcContentBedrock").classList.toggle("hidden", !esBedrock);
  document.getElementById("mcContentJava").classList.toggle("hidden", esBedrock);
}

function mcCopiar(texto, mensaje){
  navigator.clipboard.writeText(texto).then(()=>toast(mensaje+" ✅")).catch(()=>toast("No se pudo copiar, hazlo manualmente"));
}

function mcAbrirJava(){
  mcCopiar("Peachesland.aternos.me", "Servidor copiado");
  trackUI("minecraft_java");
}
// =============== Fin Minecraft (Peachesland) ================================

document.querySelectorAll(".modal-close:not([aria-label])").forEach(b=>b.setAttribute("aria-label","Cerrar"));
document.querySelectorAll("[data-close]").forEach(btn=>btn.onclick=async()=>{
  const id=btn.dataset.close;
  if(FORM_MODALS.includes(id) && formTieneCambios(id)){
    if(!await confirmarAccion("Tenés cambios sin guardar. ¿Deseas cerrar sin guardar?")) return;
  }
  closeModal(id);
});
document.querySelectorAll(".modal-overlay").forEach(ov=>{
  if(ov.id==="confirmDialog") return; // este tiene su propio manejo de click afuera
  ov.addEventListener("click", e=>{
    if(e.target!==ov) return;
    if(FORM_MODALS.includes(ov.id)) return; // formulario real: solo se cierra con la X, a propósito
    closeModal(ov.id); // (antes se quitaba la clase "open" directo y se saltaba la limpieza, ej. la música de Minecraft)
  });
});

// ============ Easter egg: auto-scroll manteniendo presionado el badge 🍑 de Modo Miembro ============
// Mantener presionado 3s el badge flotante "🍑" de Modo Miembro (#memberStatusBadge) abre una
// ventanita ("scrollSpeedModal") con un slider de 0 a 10. Ese valor mueve, a través de requestAnimationFrame, el scroll real de <body>
// (que es donde vive el overflow-y:auto de la página, ver CSS de más arriba) hacia abajo de forma
// constante. No depende de qué pestaña/sección esté visible (Actividades, Anuario, o el drawer de
// Miembros) porque scrollea el documento entero, no un contenedor de una sección en particular.
let peachesScrollSpeed = 0;
let peachesScrollRAF = null;
function peachesAutoScrollTick(){
  if (peachesScrollSpeed > 0) {
    document.body.scrollTop += peachesScrollSpeed * 0.6;
    // Si ya llegamos al fondo, no tiene sentido seguir pidiendo frames.
    const alFondo = document.body.scrollTop + document.body.clientHeight >= document.body.scrollHeight - 1;
    if (alFondo) { peachesScrollRAF = null; return; }
  }
  peachesScrollRAF = requestAnimationFrame(peachesAutoScrollTick);
}
function peachesSetScrollSpeed(v){
  peachesScrollSpeed = Math.max(0, Math.min(10, Number(v) || 0));
  if (peachesScrollSpeed > 0 && !peachesScrollRAF) peachesScrollRAF = requestAnimationFrame(peachesAutoScrollTick);
}
const scrollSpeedSlider = document.getElementById("scrollSpeedSlider");
const scrollSpeedValue = document.getElementById("scrollSpeedValue");
scrollSpeedSlider.addEventListener("input", () => {
  scrollSpeedValue.textContent = scrollSpeedSlider.value;
  peachesSetScrollSpeed(scrollSpeedSlider.value);
});

let peachesLongPressTimer = null;
let peachesLongPressFired = false;
let peachesTouchStartX = 0, peachesTouchStartY = 0;
const PEACHES_LONGPRESS_MS = 3000; // pedido: 3s, y no importa si se sigue presionando después
const PEACHES_MOVE_TOLERANCE = 15; // px: tolerancia para no cancelar por microvibración del dedo
function peachesOpenSpeedPopup(){
  peachesLongPressFired = true;
  peachesLongPressTimer = null;
  scrollSpeedSlider.value = peachesScrollSpeed; // recuerda la última velocidad elegida
  scrollSpeedValue.textContent = peachesScrollSpeed;
  openModal("scrollSpeedModal");
  if (navigator.vibrate) navigator.vibrate(30); // feedback táctil sutil en celular, si está disponible
}
function peachesLongPressStart(e){
  peachesLongPressCancel();
  peachesLongPressFired = false;
  if (e.touches && e.touches[0]) {
    peachesTouchStartX = e.touches[0].clientX;
    peachesTouchStartY = e.touches[0].clientY;
  }
  peachesLongPressTimer = setTimeout(peachesOpenSpeedPopup, PEACHES_LONGPRESS_MS);
}
function peachesLongPressCancel(){
  if (peachesLongPressTimer) { clearTimeout(peachesLongPressTimer); peachesLongPressTimer = null; }
}
// Un touchmove se dispara todo el tiempo aunque el dedo esté quieto (jitter del sensor), así que
// SOLO cancelamos si el dedo realmente se movió más que la tolerancia -- si no, un long-press real
// en celular nunca llegaba a completar los 3s.
function peachesLongPressTouchMove(e){
  if (!peachesLongPressTimer || !e.touches || !e.touches[0]) return;
  const dx = e.touches[0].clientX - peachesTouchStartX;
  const dy = e.touches[0].clientY - peachesTouchStartY;
  if (Math.sqrt(dx * dx + dy * dy) > PEACHES_MOVE_TOLERANCE) peachesLongPressCancel();
}
// El badge correcto es el 🍑 flotante de "Modo Miembro" (#memberStatusBadge, abajo a la
// izquierda) -- NO el logo del header. Ese badge ya tiene un tap normal que pregunta "¿Salir del
// modo miembro?" (asignado más abajo en este mismo script, vía ".onclick=..."); para no romperlo,
// esperamos a que termine de cargar todo el script (setTimeout 0) y ahí "envolvemos" ese handler:
// si el click viene de un long-press ya manejado, lo ignoramos; si no, dejamos pasar el tap normal.
const peachesMemberBadge = document.getElementById("memberStatusBadge");
peachesMemberBadge.addEventListener("mousedown", peachesLongPressStart);
peachesMemberBadge.addEventListener("touchstart", peachesLongPressStart, { passive: true });
peachesMemberBadge.addEventListener("touchmove", peachesLongPressTouchMove, { passive: true });
["mouseup", "mouseleave", "touchend", "touchcancel"].forEach(ev =>
  peachesMemberBadge.addEventListener(ev, peachesLongPressCancel)
);
setTimeout(() => {
  const original = peachesMemberBadge.onclick;
  peachesMemberBadge.onclick = function (e) {
    if (peachesLongPressFired) { peachesLongPressFired = false; return; }
    if (original) return original.call(this, e);
  };
}, 0);
