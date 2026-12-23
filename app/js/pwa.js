(function(){
  // 1) Service worker (solo con https o localhost; en file:// no existe)
  if ("serviceWorker" in navigator && (location.protocol==="https:" || location.hostname==="localhost")) {
    // ACTUALIZACIÓN DE LA APP. Cada vez que subas cambios: sube VERSION en sw.js.
    //  · Cuando HAY una versión nueva esperando y la persona NO está en medio de algo (sin ventanas abiertas, sin escribir,
    //    sin guardar, sin audio/video sonando) → se actualiza SOLA (con un avisito animado si la app está a la vista,
    //    en silencio si está en segundo plano).
    //  · Si SÍ está ocupada → ventana grande y animada (una vez por versión): «Actualizar ahora» o «Más tarde».
    //    Con «Más tarde» no se vuelve a molestar, pero la versión nueva se aplica sola en cuanto la app pasa a segundo plano.
    //  · Solo actúa si la versión en espera es MÁS NUEVA que la que corre (se comparan los números de sw.js); si no se
    //    puede saber, no hace nada. Candado anti-bucle: no se reinicia solo dos veces en menos de 90 s.
    const AVISADA_KEY = "tph_sw_avisada", AUTO_KEY = "tph_sw_auto";
    const partesVer_ = v=>(String(v==null?"":v).match(/\d+/g)||[]).map(Number);
    function cmpVer_(a,b){ const x=partesVer_(a), y=partesVer_(b); for(let i=0;i<Math.max(x.length,y.length);i++){ const d=(x[i]||0)-(y[i]||0); if(d) return d>0?1:-1; } return 0; }
    function versionDe_(sw){   // le pregunta su versión a un service worker (null si no responde)
      return new Promise(res=>{
        if(!sw) return res(null);
        let fin=false; const listo=v=>{ if(!fin){ fin=true; res(v); } };
        try{ const ch=new MessageChannel(); ch.port1.onmessage=e=>listo(e.data ? (e.data.label || e.data.version || null) : null); sw.postMessage({type:"VERSION"},[ch.port2]); }catch(e){ return listo(null); }
        setTimeout(()=>listo(null), 2000);
      });
    }
    function quitarAvisos_(){ ["tuOverlay","tuAviso"].forEach(id=>{ const d=document.getElementById(id); if(d) d.remove(); }); }
    // ¿La persona está en medio de algo? (si sí, NO se reinicia sola la app)
    function ocupada_(){
      try{
        if(document.querySelector(".modal-overlay.open:not(#avisoMiembroModal):not(#instalarModal)")) return true;   // (esas dos son solo avisos de bienvenida/instalar, no una tarea en curso)
        if(document.getElementById("vaOverlay")) return true;   // visor de archivos abierto
        const lo=document.getElementById("loadingOverlay"); if(lo && lo.classList.contains("show")) return true;
        const a=document.activeElement; if(a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable)) return true;
        if(Array.from(document.querySelectorAll("audio,video")).some(v=>!v.paused && !v.ended)) return true;
      }catch(e){}
      return false;
    }
    function reinicioReciente_(){ try{ const t=Number(localStorage.getItem(AUTO_KEY)||0); return t && (Date.now()-t)<90*1000; }catch(e){ return false; } }
    // Activa la versión en espera y recarga cuando el service worker nuevo toma el control.
    function aplicarActualizacion_(reg){
      const w = reg && reg.waiting; if(!w) return false;
      try{ localStorage.setItem(AUTO_KEY, String(Date.now())); }catch(e){}
      let hecho = false;
      navigator.serviceWorker.addEventListener("controllerchange", ()=>{ if(hecho) return; hecho = true; location.reload(); }, {once:true});
      w.postMessage({type:"SKIP_WAITING"});
      setTimeout(()=>{ if(!hecho){ hecho = true; quitarAvisos_(); } }, 6000);   // no se activó: solo se esconden los avisos
      return true;
    }
    function avisoAuto_(reg){   // pastilla animada de ~1.7 s y luego se actualiza
      if (document.getElementById("tuAviso")) return;
      const d = document.createElement("div");
      d.id = "tuAviso"; d.setAttribute("role","status"); d.setAttribute("aria-live","polite");
      d.innerHTML = '<div class="tu-av-icon"><span><svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12a8 8 0 0 1-13.7 5.6"/><path d="M4 12a8 8 0 0 1 13.7-5.6"/><path d="M18 3v4h-4"/><path d="M6 21v-4h4"/></svg></span></div><div class="tu-av-txt"><b>Actualizando Peaches Hub 🍑</b><small>Un segundito, ya casi…</small></div><i class="tu-av-barra"></i>';
      document.body.appendChild(d);
      setTimeout(()=>{ if(!aplicarActualizacion_(reg)) quitarAvisos_(); }, 1700);
    }
    let snoozeHasta_ = 0;   // la persona tocó «Más tarde»: no se insiste durante 10 min
    const enSnooze_ = ()=>Date.now() < snoozeHasta_;
    function ventanaGrande_(reg, actual, nueva){
      if (document.getElementById("tuOverlay")) return;
      try{ localStorage.setItem(AVISADA_KEY, String(nueva)); }catch(e){}   // ya se avisó de esta versión
      const o = document.createElement("div");
      o.id = "tuOverlay"; o.setAttribute("role","dialog"); o.setAttribute("aria-modal","true"); o.setAttribute("aria-labelledby","tuTitulo");
      o.innerHTML = '<div class="tu-box">'
        + '<div class="tu-glow"></div><i class="tu-chispa c1">✨</i><i class="tu-chispa c2">🍑</i><i class="tu-chispa c3">✨</i><i class="tu-chispa c4">💖</i>'
        + '<div class="tu-iconwrap"><img class="tu-icon" src="icons/icon-192.png" alt=""><span class="tu-badge"><span><svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 12a8 8 0 0 1-13.7 5.6"/><path d="M4 12a8 8 0 0 1 13.7-5.6"/><path d="M18 3v4h-4"/><path d="M6 21v-4h4"/></svg></span></span></div>'
        + '<h3 id="tuTitulo">¡Hay una versión nueva! 🍑</h3>'
        + '<div class="tu-sub">Actualiza para tener lo último de Peaches Hub.</div>'
        + '<div class="tu-ver"><span>' + String(actual||"") + '</span><span>→</span><span class="nueva">' + String(nueva||"") + '</span></div>'
        + '<ul class="tu-lista"><li style="--i:0"><span>✨</span><span>Novedades y mejoras</span></li><li style="--i:1"><span>⚡</span><span>Se aplica en un segundo</span></li><li style="--i:2"><span>💾</span><span>Tus datos están a salvo</span></li></ul>'
        + '<div class="tu-barra"><i></i></div>'
        + '<div class="tu-botones"><button type="button" class="tu-despues" id="tuDespues">Más tarde</button><button type="button" class="tu-ahora" id="tuAhora">Actualizar ahora</button></div>'
        + '</div>';
      document.body.appendChild(o);
      o.classList.add("show"); requestAnimationFrame(()=>requestAnimationFrame(()=>o.classList.add("in")));
      const cerrar = ()=>{ snoozeHasta_ = Date.now() + 10*60*1000; document.removeEventListener("keydown", onKey); o.classList.remove("in"); setTimeout(()=>o.remove(), 300); };
      const onKey = e=>{ if(e.key==="Escape") cerrar(); };
      document.addEventListener("keydown", onKey);
      document.getElementById("tuDespues").onclick = cerrar;
      document.getElementById("tuAhora").onclick = ()=>{
        document.removeEventListener("keydown", onKey);
        o.classList.add("actualizando"); document.getElementById("tuAhora").textContent = "Actualizando…";
        if(!aplicarActualizacion_(reg)) quitarAvisos_();
      };
    }
    let evaluando_ = false;
    async function evaluarEspera_(reg){   // decide si hay que actualizar y de qué manera
      if (evaluando_ || document.getElementById("tuOverlay") || document.getElementById("tuAviso")) return;
      const w = reg.waiting, c = navigator.serviceWorker.controller;
      if (!w || !c) return;   // sin control = primera instalación: no se avisa
      // Recién abierta la app, el «Cargando…» inicial cuenta como «ocupada»: se espera a que termine y entonces se decide
      // (si queda libre, se actualiza sola en vez de mostrar la ventana grande).
      const lo = document.getElementById("loadingOverlay");
      if (lo && lo.classList.contains("show") && performance.now() < 25000) { setTimeout(()=>evaluarEspera_(reg), 1500); return; }
      evaluando_ = true;
      try {
        const [nueva, actual] = await Promise.all([versionDe_(w), versionDe_(c)]);
        if (!nueva || !actual) return;                       // no se pudo saber: no molestar
        if (cmpVer_(nueva, actual) <= 0) return;             // no es más nueva: no molestar
        if (!reg.waiting) return;
        if (reinicioReciente_()) return;                    // candado anti-bucle
        const oculta = document.visibilityState !== "visible";
        if (!ocupada_()) {
          if (oculta) { aplicarActualizacion_(reg); return; }      // en segundo plano: en silencio
          if (!enSnooze_()) { avisoAuto_(reg); return; }              // a la vista y libre: sola, con avisito
          return;
        }
        if (oculta || enSnooze_()) return;                      // ocupada y en segundo plano, o dijo «Más tarde»: no molestar
        let vista = null; try{ vista = localStorage.getItem(AVISADA_KEY); }catch(e){}
        if (vista && cmpVer_(nueva, vista) <= 0) return;     // ya se mostró la ventana de esta versión
        ventanaGrande_(reg, actual, nueva);                   // ocupada: ventana grande
      } finally { evaluando_ = false; }
    }
    // Red de seguridad: si la página que se cargó es MÁS VIEJA que el service worker que la controla (pasaba tras subir cambios:
    // se veía la versión anterior hasta hacer «hard refresh»), se recarga una sola vez saltándose todo caché.
    // IMPORTANTE: BUILD debe ser igual a VERSION de sw.js (se suben juntos en cada despliegue).
    const BUILD = "v5.71";
    // El service worker se registra con la versión en la URL (sw.js?b=v5.27). Así, cuando sube BUILD, el navegador ve una URL NUEVA
    // y descarga el sw.js nuevo sí o sí; antes dependía de que el CDN de GitHub Pages no devolviera una copia vieja de sw.js (hasta ~10 min).
    const SW_URL = "sw.js?b=" + encodeURIComponent(BUILD);
    const RETRY_KEY = "tph_stale_retry";
    function revisarPaginaVieja_(){
      const c = navigator.serviceWorker.controller; if(!c) return;
      versionDe_(c).then(v=>{
        if(!v || cmpVer_(v, BUILD) <= 0) return;
        try{ if(localStorage.getItem(RETRY_KEY) === String(v)) return; localStorage.setItem(RETRY_KEY, String(v)); }catch(e){ return; }   // una vez por versión: sin bucles
        fetch(location.href, {cache:"reload"}).catch(()=>{}).then(()=>location.reload());
      });
    }
    // ¿Qué versión está publicada AHORA? Se pide sw.js con una URL única y sin caché: ni el navegador ni el CDN pueden devolver una copia vieja.
    async function versionPublicada_(){
      try{
        const r = await fetch("sw.js?_=" + Date.now(), {cache:"no-store", credentials:"omit"});
        if(!r.ok) return null;
        const m = (await r.text()).match(/const\s+VERSION\s*=\s*"([^"]+)"/);
        return m ? m[1] : null;
      }catch(e){ return null; }
    }
    const vigiladas_ = new WeakSet();
    function vigilar_(reg){   // cuando llega un service worker nuevo, se evalúa si hay que avisar o actualizar
      if(!reg || vigiladas_.has(reg)) return; vigiladas_.add(reg);
      reg.addEventListener("updatefound", ()=>{
        const nuevo = reg.installing; if (!nuevo) return;
        nuevo.addEventListener("statechange", ()=>{ if (nuevo.state==="installed") evaluarEspera_(reg); });
      });
    }
    let buscandoNueva_ = false, ultimaPub_ = 0;
    async function buscarNueva_(reg, forzar){
      if (buscandoNueva_ || !navigator.onLine) return;
      if (!forzar && Date.now() - ultimaPub_ < 30*1000) return;
      buscandoNueva_ = true; ultimaPub_ = Date.now();
      try{
        const pub = await versionPublicada_(); if(!pub) return;
        const c = navigator.serviceWorker.controller;
        const corre = (c && await versionDe_(c)) || BUILD;
        if (cmpVer_(pub, corre) <= 0) return;                                        // ya está al día
        if (reg.waiting) {                                                            // ya hay una versión esperando: ¿es la publicada?
          const w = await versionDe_(reg.waiting);
          if (w && cmpVer_(w, pub) >= 0) { evaluarEspera_(reg); return; }
        }
        if (reg.installing) return;                                                   // ya se está descargando
        const r2 = await navigator.serviceWorker.register("sw.js?b=" + encodeURIComponent(pub), {updateViaCache:"none"});   // URL única de esa versión
        vigilar_(r2);
        if (r2.waiting) evaluarEspera_(r2);
      }catch(e){ console.warn("[TPH] buscar actualización:", e); }
      finally{ buscandoNueva_ = false; }
    }
    window.addEventListener("load", ()=>{
      revisarPaginaVieja_();
      navigator.serviceWorker.register(SW_URL, {updateViaCache:"none"}).then(reg=>{
        vigilar_(reg);
        evaluarEspera_(reg);
        buscarNueva_(reg, true);
        window.tphBuscarActualizacion = ()=>buscarNueva_(reg, true);   // búsqueda manual (consola / pruebas)
        navigator.serviceWorker.addEventListener("controllerchange", quitarAvisos_);   // otra pestaña ya actualizó
        let ultimaBusqueda = 0;
        const buscar = ()=>{
          if (!navigator.onLine) return;
          if (Date.now()-ultimaBusqueda > 60*1000) { ultimaBusqueda = Date.now(); reg.update().catch(()=>{}); }
          buscarNueva_(reg);
        };
        document.addEventListener("visibilitychange", ()=>{ if (document.visibilityState==="visible") buscar(); evaluarEspera_(reg); });
        window.addEventListener("online", buscar);
        window.addEventListener("focus", buscar);
        window.addEventListener("pageshow", buscar);
        setInterval(()=>{ if (document.visibilityState==="visible") buscar(); }, 2*60*1000);
        setInterval(()=>{ if (reg.waiting) evaluarEspera_(reg); }, 20*1000);   // por si la persona se desocupa después
      }).catch(e=>console.warn("[TPH] SW no registrado:", e));
    });
  }
  // 2) Pedir al navegador que NO borre los datos guardados de la app
  if (navigator.storage && navigator.storage.persist) {
    navigator.storage.persist().then(ok=>console.info("[TPH] Almacenamiento persistente:", ok?"concedido":"no concedido (el navegador decide)")).catch(()=>{});
  }

  // 3) Botón + ventanita de instalación
  const OCULTO_KEY = "tph_instalar_oculto";
  const btn = document.getElementById("btnInstalarApp");
  const modal = document.getElementById("instalarModal");
  const chk = document.getElementById("iaNoMostrar");
  const bInstalar = document.getElementById("iaInstalar");
  const bAhora = document.getElementById("iaAhora");
  const leer = ()=>{ try{ return localStorage.getItem(OCULTO_KEY)==="1"; }catch(e){ return false; } };
  const guardar = v=>{ try{ v ? localStorage.setItem(OCULTO_KEY,"1") : localStorage.removeItem(OCULTO_KEY); }catch(e){} };

  // ¿Ya está instalada y la estás usando como app? (ventana independiente)
  const yaInstalada = window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
  const esIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) && !window.MSStream;
  let promptDiferido = null, timers = [], mostrado = false;

  // Secuencia: aparece solo el emoji -> se despliega el texto (10 s) -> se encoge -> 5 s después se va.
  function mostrarBoton(){
    if (mostrado || yaInstalada || leer()) return;
    mostrado = true;
    btn.classList.add("entrando");
    timers.push(setTimeout(()=>btn.classList.add("con-texto"), 1200));
    timers.push(setTimeout(()=>btn.classList.remove("con-texto"), 1200 + 10000));
    timers.push(setTimeout(()=>{
      btn.classList.remove("entrando"); btn.classList.add("saliendo");
      setTimeout(()=>{ btn.style.display="none"; btn.classList.remove("saliendo"); }, 460);
    }, 1200 + 10000 + 5000));
  }
  function quitarBotonYa(){
    timers.forEach(clearTimeout); timers = [];
    btn.classList.remove("entrando","con-texto","saliendo"); btn.style.display = "none";
  }
  function abrirModal(){ chk.checked = false; modal.classList.add("open"); }
  function cerrarModal(){
    modal.classList.remove("open");
    if (chk.checked) { guardar(true); quitarBotonYa(); }
  }

  // Mientras el badge de miembro no exista (tarda en cargar), el botón va pegado abajo; cuando aparece, sube.
  const badgeMiembro = document.getElementById("memberStatusBadge");
  const badgeNoTrack = document.getElementById("noTrackBadge");
  function acomodarBoton(){
    const visible = !!badgeMiembro && getComputedStyle(badgeMiembro).display !== "none";
    const visibleNT = !!badgeNoTrack && getComputedStyle(badgeNoTrack).display !== "none";
    btn.classList.toggle("sobre-badge", visible);
    btn.classList.toggle("sobre-notrack", visibleNT);
  }
  if (badgeMiembro) new MutationObserver(acomodarBoton).observe(badgeMiembro, {attributes:true, attributeFilter:["style","class"]});
  if (badgeNoTrack) new MutationObserver(acomodarBoton).observe(badgeNoTrack, {attributes:true, attributeFilter:["style","class"]});
  acomodarBoton();

  window.addEventListener("beforeinstallprompt", e=>{
    // Chrome/Edge/Android solo disparan esto cuando la app NO está instalada.
    e.preventDefault(); promptDiferido = e; mostrarBoton();
  });
  btn.addEventListener("click", abrirModal);
  bAhora.addEventListener("click", cerrarModal);
  modal.addEventListener("click", e=>{ if (e.target===modal) cerrarModal(); });

  // Android + Samsung Internet: la instalación se hace obligatoriamente desde Chrome (no afecta a PC ni a otros navegadores).
  // Si Chrome no está instalado, el intent vuelve a esta misma página y todo sigue como antes.
  const usarChrome = /Android/i.test(navigator.userAgent) && /SamsungBrowser/i.test(navigator.userAgent) && !yaInstalada;
  // Al redirigir se agrega ?instalar=1: en Chrome eso abre la ventana de instalar ya desplegada.
  // Si Chrome no está, el fallback vuelve a la URL normal (sin ese parámetro) y la página abre como siempre.
  function abrirEnChrome(){
    const q = location.search ? location.search + "&instalar=1" : "?instalar=1";
    location.href = "intent://" + location.host + location.pathname + q +
      "#Intent;scheme=" + location.protocol.replace(":","") + ";package=com.android.chrome;S.browser_fallback_url=" + encodeURIComponent(location.href) + ";end";
  }
  // Llegaste redirigido desde otro navegador: abre la ventana de instalar de una vez (si no, la página abre normal).
  (function(){
    let params; try { params = new URLSearchParams(location.search); } catch(e){ return; }
    if (params.get("instalar") !== "1") return;
    params.delete("instalar");
    const limpio = location.pathname + (params.toString() ? "?" + params.toString() : "") + location.hash;
    try { history.replaceState(null, "", limpio); } catch(e){}
    if (!yaInstalada) setTimeout(abrirModal, 900);
  })();

  bInstalar.addEventListener("click", async ()=>{
    if (usarChrome) { abrirEnChrome(); return; }
    if (promptDiferido) {
      const dp = promptDiferido; promptDiferido = null;
      if (chk.checked) { guardar(true); }
      modal.classList.remove("open");
      try {
        dp.prompt();
        const eleccion = await dp.userChoice;
        if (eleccion && eleccion.outcome === "accepted" && typeof toast === "function") {
          const av = document.getElementById("iaAviso");
          if (av) { av.classList.remove("show"); void av.offsetWidth; av.classList.add("show"); setTimeout(()=>av.classList.remove("show"), 3100); }
        }
      } catch(e){}
      quitarBotonYa();
    } else {
      cerrarModal(); // iPhone/iPad: las instrucciones ya estaban en la ventana
    }
  });

  window.addEventListener("appinstalled", ()=>{
    // Al instalarla se borra la marca "no mostrar": si algún día la desinstalas, el botón vuelve.
    guardar(false); quitarBotonYa(); modal.classList.remove("open");
    if (typeof toast==="function") toast("App instalada ✅");
  });

  // Samsung Internet (Android): muestra el aviso corto y el botón pasa a "Instalar en Chrome".
  if (usarChrome) {
    document.getElementById("iaSamsung").style.display = "block";
    mostrarBoton();
  }

  // iPhone/iPad: Safari no tiene instalación automática, así que la ventana explica los pasos.
  if (esIOS && !yaInstalada && !leer()) {
    document.getElementById("iaSub").textContent = "En iPhone/iPad se instala desde Safari en 2 pasos:";
    document.getElementById("iaLista").innerHTML =
      '<li><span>1️⃣</span><span>Toca el botón <b>Compartir</b> (el cuadrito con la flecha ⬆️)</span></li>' +
      '<li><span>2️⃣</span><span>Elige <b>«Agregar a pantalla de inicio»</b></span></li>';
    bInstalar.textContent = "Entendido";
    mostrarBoton();
  }
})();
