/* ---------- actividades ---------- */
// Guardados por renderActividades() para poder armar (o volver a armar) el HTML de un año recién
// cuando el usuario lo toca — ver attachYearToggleEvents(). Solo referencias livianas, nunca HTML.
let actividadesPorAnioCache = new Map();
let actividadesEntregasCache = new Map();
// FIX (te "saca" de donde estabas al terminar de cargar datos en segundo plano): renderActividades()
// reconstruye el feed entero desde cero en CADA carga de datos (silenciosa o no), incluyendo años
// viejos que estaban abiertos — antes ese HTML simplemente no se volvía a generar, así que un año
// abierto se veía "cerrarse solo" apenas terminaba una carga de fondo, aunque la persona ni tocó
// nada. Este set recuerda qué años quedaron abiertos entre una carga y la siguiente, para
// reabrirlos automáticamente después de reconstruir el feed (ver el final de renderActividades()).
let actividadesAniosAbiertos_ = new Set();
document.getElementById("filterCanto").onclick=()=>{ filtroCanto=!filtroCanto; syncFilterPills(); renderActividades(); };
document.getElementById("filterDoblaje").onclick=()=>{ filtroDoblaje=!filtroDoblaje; syncFilterPills(); renderActividades(); };
// ---------- Wiring del buscador de actividades (ver evaluarActividadBusqueda_ y cía. más abajo) ----------
// La barra queda siempre visible debajo de los filtros Canto/Doblaje, no hace falta abrirla/cerrarla.
let searchDebounceTimer_=null;
document.getElementById("searchInput").addEventListener("input", (e)=>{
  const hayTexto = !!e.target.value;
  document.getElementById("searchClearBtn").classList.toggle("hidden", !hayTexto);
  document.getElementById("searchFieldFilters").classList.toggle("hidden", !hayTexto);
  clearTimeout(searchDebounceTimer_);
  searchDebounceTimer_=setTimeout(()=>{ searchQuery=e.target.value; renderActividades(); }, 200);
});
document.getElementById("searchClearBtn").onclick=()=>{
  const input=document.getElementById("searchInput");
  input.value=""; searchQuery=""; document.getElementById("searchClearBtn").classList.add("hidden");
  document.getElementById("searchFieldFilters").classList.add("hidden");
  renderActividades(); input.focus();
};
// Cada botón (Actividad/Descripción/Entrega/Fecha) prende/apaga SU categoría sola en searchFields,
// sin afectar a las demás -- ver evaluarActividadBusqueda_ más abajo, que solo junta el
// vocabulario de las categorías que sigan prendidas.
document.querySelectorAll(".search-field-btn").forEach(btn=>{
  btn.onclick=()=>{
    const campo=btn.dataset.field;
    searchFields[campo]=!searchFields[campo];
    btn.classList.toggle("on", searchFields[campo]);
    renderActividades();
  };
});
function syncFilterPills(){
  document.getElementById("filterCanto").classList.toggle("on",filtroCanto);
  document.getElementById("filterDoblaje").classList.toggle("on",filtroDoblaje);
}

// ============ BUSCADOR DE ACTIVIDADES (título, descripción y fecha, con tolerancia a errores) ============
// Se busca sobre DB.actividades directo (ya está todo en memoria, ver comentario de arriba sobre
// actividadesPorAnioCache), así encuentra resultados de CUALQUIER año, no solo el que está
// desplegado en pantalla en ese momento.
let searchQuery = "";

// ---- Precisión del buscador: dos niveles ----
// PRINCIPALES (arriba): la palabra es igual, o contiene lo que escribiste (mínimo 3 letras, así
// "sept" encuentra "septiembre"), o se parece un 90% o más. Ignora tildes y mayúsculas.
// PARECIDAS ("O tal vez buscabas:", abajo): parecido entre 75% y 90%. Es la misma tolerancia a errores
// de tipeo que tenía el buscador antes de separarlo en dos niveles.
// Si en algún momento sale muy estricto/muy laxo, se ajusta SOLO acá.
const UMBRAL_BUSQUEDA_PRINCIPAL = 0.90;
const UMBRAL_BUSQUEDA_PARECIDA = 0.75;
// true = al buscar, se abren solos los acordeones (Más Info / Entregas) donde está la coincidencia
// para que se vea resaltada. false = quedan cerrados y solo se marca el botón con un 🔍.
const BUSQUEDA_ABRIR_ACORDEONES = true;

// Arma la fecha extraída (año/mes/día) igual que fmtFecha/anioDeFecha de arriba, sin pasar por
// new Date(), para no arrastrar el mismo bug de corrimiento de día que ya se resolvió ahí.
function extraerYMDFront_(valor) {
  if (!valor) return null;
  const s = String(valor);
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return { anio: +m[1], mes: +m[2], dia: +m[3] };
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (m) return { anio: +m[3], mes: +m[2], dia: +m[1] };
  return null;
}
// Categorías de campos que se pueden prender/apagar individualmente con los botones de filtro
// (ver #searchFieldFilters en el HTML). Todos arrancan activos: por defecto se busca en todo.
let searchFields = { titulo: true, descripcion: true, entrega: true, fecha: true };
// Palabras "buscables" de una actividad, YA separadas por categoría, para poder prender/apagar
// cada una con los botones Actividad/Descripción/Entrega/Fecha. "entregasDeActividad" es la
// lista de filas de la hoja Entregas ligadas a esta actividad (nombreUsuario/detalleEntrega).
function palabrasPorCategoria_(a, entregasDeActividad) {
  const partirEnPalabras = txt => String(txt || "").toLowerCase().split(/[^a-záéíóúñü0-9]+/i).filter(Boolean);
  const categorias = {
    titulo: partirEnPalabras(a.titulo),
    descripcion: partirEnPalabras(a.descripcion),
    entrega: [],
    fecha: []
  };
  (entregasDeActividad || []).forEach(e => {
    categorias.entrega.push(...partirEnPalabras(e.nombreUsuario));
    miembrosDeEntrega_(e).forEach(m=>categorias.entrega.push(...partirEnPalabras(m.nombre)));
    categorias.entrega.push(...partirEnPalabras(e.detalleEntrega));
  });
  [a.fechaInicio, a.fechaFin].forEach(valor => {
    const ymd = extraerYMDFront_(valor);
    if (!ymd) return;
    categorias.fecha.push(String(ymd.dia), String(ymd.anio), String(ymd.mes), String(ymd.mes).padStart(2, "0"));
    if (ymd.mes >= 1 && ymd.mes <= 12) categorias.fecha.push(MESES[ymd.mes - 1], MESES_LARGOS[ymd.mes - 1]);
  });
  return categorias;
}
// Texto sin tildes, mayúsculas ni símbolos, para poder comparar ("Canción!" == "cancion").
function normalizarBusqueda_(s) {
  return String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
}
function bigramasBusqueda_(s) {
  if (s.length < 2) return [s];
  const out = [];
  for (let i = 0; i < s.length - 1; i++) out.push(s.slice(i, i + 2));
  return out;
}
// Parecido 0..1 entre dos textos YA normalizados (coeficiente de Dice sobre pares de letras). Es
// exactamente la misma cuenta que hacía el buscador hasta ahora (la de "Parecido de texto" más
// abajo, que por llamarse igual que la de Levenshtein de arriba es la que en realidad se usaba).
// Se copia acá con nombre propio para que el buscador no dependa de esa coincidencia de nombres.
// Devuelve 0 cuando ya se sabe que ni por asomo llega al mínimo (evita armar los pares de letras).
function similitudBusqueda_(a, b) {
  if (!a || !b) return 0;
  if (a === b) return 1;
  const na = a.length < 2 ? 1 : a.length - 1, nb = b.length < 2 ? 1 : b.length - 1;
  if ((2 * Math.min(na, nb)) / (na + nb) < UMBRAL_BUSQUEDA_PARECIDA) return 0;
  const bgA = bigramasBusqueda_(a), bgB = bigramasBusqueda_(b);
  let comunes = 0;
  bgA.forEach(bg => { const i = bgB.indexOf(bg); if (i !== -1) { comunes++; bgB.splice(i, 1); } });
  return (2 * comunes) / (na + nb); // na/nb = cantidad original de pares (bgB se fue vaciando arriba)
}
// Qué tan bien coincide UN token de la búsqueda con UNA palabra (ambos ya normalizados):
//   2 = coincidencia directa (igual, contenida, o parecido >= 90%)
//   1 = coincidencia aproximada (parecido entre 75% y 90%) -> va en "O tal vez buscabas:"
//   0 = no coincide
function nivelTokenVsPalabra_(token, palabra) {
  if (!token || !palabra) return 0;
  if (palabra === token) return 2;
  if (token.length >= 3 && palabra.includes(token)) return 2;
  const s = similitudBusqueda_(token, palabra);
  if (s >= UMBRAL_BUSQUEDA_PRINCIPAL) return 2;
  if (s >= UMBRAL_BUSQUEDA_PARECIDA) return 1;
  return 0;
}
// Evalúa una actividad contra la búsqueda. Devuelve null si no coincide, o
// { nivel, categorias }: nivel 2 = resultado principal, nivel 1 = "tal vez buscabas"; y en
// "categorias" en cuáles de titulo/descripcion/entrega/fecha cayó la coincidencia (sirve para
// saber qué resaltar). Todos los tokens tienen que encontrar algo (así "mayo 2026" no trae
// cualquier cosa de mayo de cualquier año, ni cualquier actividad de 2026 sin importar el mes);
// el nivel de la actividad es el del token que peor coincidió. Solo cuentan las categorías
// PRENDIDAS en searchFields -- si apagás "Descripción", un token que solo aparece ahí no cuenta.
function evaluarActividadBusqueda_(actividad, entregasDeActividad, tokensN) {
  if (tokensN.length === 0) return null;
  const porCategoria = palabrasPorCategoria_(actividad, entregasDeActividad);
  const categoriasActivas = Object.keys(searchFields).filter(cat => searchFields[cat]);
  const mejorPorToken = tokensN.map(() => 0);
  const nivelPorCategoria = {};
  categoriasActivas.forEach(cat => {
    const palabrasN = porCategoria[cat].map(normalizarBusqueda_);
    nivelPorCategoria[cat] = tokensN.map((token, i) => {
      let mejor = 0;
      for (const p of palabrasN) {
        const n = nivelTokenVsPalabra_(token, p);
        if (n > mejor) { mejor = n; if (mejor === 2) break; }
      }
      if (mejor > mejorPorToken[i]) mejorPorToken[i] = mejor;
      return mejor;
    });
  });
  const nivel = Math.min(...mejorPorToken);
  if (nivel === 0) return null;
  const categorias = {};
  categoriasActivas.forEach(cat => { categorias[cat] = nivelPorCategoria[cat].some(n => n >= nivel); });
  return { nivel, categorias };
}
// Envuelve en <mark class="search-hit"> las palabras de "elemento" que coinciden con la búsqueda
// (con nivel >= nivelMin). Recorre solo nodos de texto, así no rompe el HTML que ya tenía adentro
// (ej. el cuadrito de "Indicación:"). Devuelve cuántas palabras marcó.
function resaltarPalabrasEn_(elemento, tokensN, nivelMin) {
  if (!elemento) return 0;
  const walker = document.createTreeWalker(elemento, NodeFilter.SHOW_TEXT);
  const nodos = [];
  while (walker.nextNode()) nodos.push(walker.currentNode);
  let total = 0;
  nodos.forEach(nodo => {
    if (nodo.parentElement && nodo.parentElement.closest("mark.search-hit")) return;
    // Con un grupo de captura, split deja las palabras en las posiciones impares.
    const partes = nodo.nodeValue.split(/([a-záéíóúñü0-9]+)/i);
    const frag = document.createDocumentFragment();
    let hubo = false;
    partes.forEach((txt, i) => {
      if (i % 2 === 1) {
        const pn = normalizarBusqueda_(txt);
        if (tokensN.some(t => nivelTokenVsPalabra_(t, pn) >= nivelMin)) {
          const m = document.createElement("mark");
          m.className = "search-hit";
          m.textContent = txt;
          frag.appendChild(m);
          hubo = true; total++;
          return;
        }
      }
      if (txt) frag.appendChild(document.createTextNode(txt));
    });
    if (hubo) nodo.parentNode.replaceChild(frag, nodo);
  });
  return total;
}
// Resalta, en cada tarjeta de resultado, el lugar exacto donde apareció lo buscado:
//  - Título: las palabras marcadas.
//  - Fecha: se resalta el bloque completo (en pantalla se ve "5 may 2026", y puedes haber buscado "mayo").
//  - Descripción / Entregas: palabras marcadas + el bloque (texto de la descripción / fila de la
//    entrega) resaltado, y el acordeón se abre solo (ver BUSQUEDA_ABRIR_ACORDEONES).
// En los resultados principales solo se marca lo directo; en los "parecidos" también lo aproximado.
function aplicarResaltadoBusqueda_(feed, resultados, tokensN) {
  const tarjetas = new Map([...feed.querySelectorAll(".card[data-id]")].map(c => [c.dataset.id, c]));
  resultados.forEach(({ actividad, info }) => {
    const card = tarjetas.get(String(actividad.id));
    if (!card || !info) return;
    const id = String(actividad.id);
    const nivelMin = info.nivel === 2 ? 2 : 1;
    const botones = [...card.querySelectorAll("[data-toggle]")];
    const botonDe = clave => botones.find(b => b.dataset.toggle === clave + "-" + id);
    const abrir = (btn, cuerpo) => {
      if (BUSQUEDA_ABRIR_ACORDEONES && btn && cuerpo && !cuerpo.classList.contains("open")) btn.click();
    };

    if (info.categorias.titulo) resaltarPalabrasEn_(card.querySelector(".card-title"), tokensN, nivelMin);

    if (info.categorias.fecha) {
      const fechas = card.querySelector(".card-dates");
      if (fechas) fechas.classList.add("search-hit-block");
    }

    if (info.categorias.descripcion) {
      const btn = botonDe("info"), cuerpo = document.getElementById("info-" + id);
      if (btn) btn.classList.add("search-hit-toggle");
      abrir(btn, cuerpo); // al abrir se rellena la descripción (ver attachCardEvents), recién ahí hay texto que marcar
      const desc = cuerpo && cuerpo.querySelector(".desc-text");
      if (desc && resaltarPalabrasEn_(desc, tokensN, nivelMin)) desc.classList.add("search-hit-block");
    }

    if (info.categorias.entrega) {
      const btn = botonDe("entregas"), cuerpo = document.getElementById("entregas-" + id);
      if (btn) btn.classList.add("search-hit-toggle");
      abrir(btn, cuerpo);
      // Las filas ya existen en el DOM aunque el acordeón esté cerrado, así que se marcan siempre.
      if (cuerpo) cuerpo.querySelectorAll("tr[data-entrega-row]").forEach(fila => {
        const celdas = fila.querySelectorAll("td"); // [check, Persona, Canción/Escena, Enlace, ...]
        const marcadas = resaltarPalabrasEn_(celdas[1], tokensN, nivelMin) + resaltarPalabrasEn_(celdas[2], tokensN, nivelMin);
        if (marcadas) fila.classList.add("search-hit-row");
      });
    }
  });
}
// Texto de "N actividades encontradas" (+ cuántas parecidas hay debajo, si hay).
function textoResumenBusqueda_(principales, parecidas) {
  const txtPrincipales = principales === 1 ? "1 actividad encontrada" : `${principales} actividades encontradas`;
  if (!parecidas) return txtPrincipales;
  const txtParecidas = parecidas === 1 ? "1 parecida" : `${parecidas} parecidas`;
  return principales ? `${txtPrincipales} · ${txtParecidas}` : `Sin coincidencias exactas · ${txtParecidas}`;
}

function renderActividades(){
  _stPendMap=null; // recalcula los streams pendientes con los datos actuales
  renderProximoStream(); // los streams propios de las actividades también cuentan para "Próximo stream"
  const feed=document.getElementById("actividadesFeed");
  let activas=DB.actividades;
  activas=activas.filter(a=>{
    if(a.categoria==="canto") return filtroCanto;
    if(a.categoria==="doblaje") return filtroDoblaje;
    return true;
  });
  // Se arma antes del filtro de búsqueda porque la categoría "Entrega" necesita, por actividad,
  // sus propias filas de Entregas (nombreUsuario/detalleEntrega) para poder buscar ahí también.
  const entregasPorActividad=new Map();
  DB.entregas.forEach(e=>{
    const k=String(e.idActividad);
    if(!entregasPorActividad.has(k)) entregasPorActividad.set(k,[]);
    entregasPorActividad.get(k).push(e);
  });
  const buscando = searchQuery.trim().length > 0;
  // Buscando, las actividades se reparten en dos grupos (ver UMBRAL_BUSQUEDA_PRINCIPAL/PARECIDA):
  // "activas" pasa a ser solo los resultados principales, y "parecidas" son los del "O tal vez buscabas:".
  let parecidas = [];
  let tokensBusqueda = [];
  const evaluacionesBusqueda = new Map();
  if(buscando){
    tokensBusqueda = searchQuery.toLowerCase().trim().split(/\s+/).filter(Boolean).map(normalizarBusqueda_);
    const principales = [];
    activas.forEach(a=>{
      const info = evaluarActividadBusqueda_(a, entregasPorActividad.get(String(a.id)), tokensBusqueda);
      if(!info) return;
      evaluacionesBusqueda.set(String(a.id), info);
      (info.nivel===2 ? principales : parecidas).push(a);
    });
    activas = principales;
  }
  activas=ordenarFeedActividades_(activas);
  parecidas=ordenarFeedActividades_(parecidas);
  const infoBusqueda = document.getElementById("searchResultsInfo");
  if(infoBusqueda){
    infoBusqueda.classList.toggle("hidden", !buscando);
    if(buscando) infoBusqueda.textContent = textoResumenBusqueda_(activas.length, parecidas.length);
  }
  if(activas.length===0 && parecidas.length===0){
    feed.innerHTML=`<div class="empty-state">${buscando ? "No se encontró ninguna actividad con esa búsqueda." : `No hay actividades con este filtro. ${staffPin?'¡Agrega una!':''}`}</div>`;
    return;
  }
  // Buscando: se muestran TODOS los resultados en una sola lista plana, de cualquier año (para
  // eso es el buscador, para no tener que ir abriendo año por año). Sin búsqueda activa, se
  // mantiene el comportamiento de siempre (año actual de una, años viejos como separador tocable).
  if(buscando){
    const cardDe = a=>cardHTML(a, entregasPorActividad.get(String(a.id))||[]);
    let html = activas.map(cardDe).join("");
    if(parecidas.length){
      html += `<div class="search-maybe-divider">${activas.length ? "O tal vez buscabas:" : "No hay coincidencias exactas. Tal vez buscabas:"}</div>`;
      html += parecidas.map(cardDe).join("");
    }
    feed.innerHTML = html;
    actividadesPorAnioCache = new Map();
    actividadesEntregasCache = entregasPorActividad;
    attachCardEvents(); bindAvatarFallbacks();
    // Después de attachCardEvents: el resaltado abre acordeones con click() y necesita sus handlers.
    aplicarResaltadoBusqueda_(feed, [...activas, ...parecidas].map(a=>({actividad:a, info:evaluacionesBusqueda.get(String(a.id))})), tokensBusqueda);
    return;
  }
  // El feed pone primero las vigentes y luego va del más reciente al más viejo por fecha de envío (ordenarFeedActividades_). El año en curso se
  // renderiza siempre de una; las actividades de años anteriores NO se meten al DOM todavía —
  // solo se agrupan en memoria (actividadesPorAnioCache, son solo referencias a lo que ya estaba
  // en DB.actividades, prácticamente gratis) y se muestra un separador tocable por año. El HTML
  // pesado (cards con imágenes, acordeones, tablas de entregas) recién se genera cuando tocás ese
  // separador — y si lo volvés a cerrar, ese HTML se destruye (mcYearToggle lo saca del DOM), no
  // queda "cacheado" ahí ocupando memoria/DOM. Si lo reabrís, se vuelve a generar al toque.
  const anioActual = new Date().getFullYear();
  const actuales = [];
  const porAnio = new Map();
  activas.forEach(a=>{
    const anio = anioDeFecha(a.fechaInicio) || anioDeFecha(a.fechaFin); // el año sigue a la fecha de envío, igual que el orden
    if(actividadVigente_(a) || !anio || anio===anioActual){ actuales.push(a); return; }
    if(!porAnio.has(anio)) porAnio.set(anio, []);
    porAnio.get(anio).push(a);
  });
  let html = actuales.map(a=>cardHTML(a, entregasPorActividad.get(String(a.id))||[])).join("");
  porAnio.forEach((lista, anio)=>{
    html += `<button type="button" class="year-divider" data-year-toggle="${anio}">
      <span class="year-divider-pill"><span class="year-divider-arrow"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></span><span>${anio}</span><span class="year-divider-count">${lista.length}</span></span>
    </button>
    <div class="year-group hidden" id="year-group-${anio}"></div>`;
  });
  feed.innerHTML = html;
  actividadesPorAnioCache = porAnio;
  actividadesEntregasCache = entregasPorActividad;
  attachCardEvents(); bindAvatarFallbacks(); attachYearToggleEvents();
}
// Extrae el año de una fecha "YYYY-MM-DD..." leyendo el string directo (mismo criterio que
// fmtFecha) para no toparse con el corrimiento de día/año que da new Date() con timezone local.
function attachYearToggleEvents(){
  document.querySelectorAll("[data-year-toggle]").forEach(btn=>{
    btn.onclick=()=>{
      const anio = parseInt(btn.dataset.yearToggle, 10);
      const yaAbierto = btn.classList.contains("open");
      if(yaAbierto){
        cerrarAnioActividades_(anio, btn);
        actividadesAniosAbiertos_.delete(anio); // la persona lo cerró a propósito: dejar de recordarlo
      } else {
        abrirAnioActividades_(anio, btn);
        actividadesAniosAbiertos_.add(anio); // recordar para reabrirlo solo tras la próxima carga de datos
      }
    };
  });
  // Reabre automáticamente los años que ya estaban abiertos antes de este render (ver
  // actividadesAniosAbiertos_ arriba) — así una carga de datos en segundo plano nunca "cierra"
  // por su cuenta un año que la persona tenía abierto.
  actividadesAniosAbiertos_.forEach(anio=>{
    const btn = document.querySelector(`[data-year-toggle="${anio}"]`);
    if(btn && !btn.classList.contains("open")) abrirAnioActividades_(anio, btn);
  });
}
function abrirAnioActividades_(anio, btn){
  const grupo = document.getElementById("year-group-"+anio);
  if(!grupo) return; // ese año ya no tiene actividades en la carga nueva (se borraron, etc.)
  const lista = actividadesPorAnioCache.get(anio) || [];
  grupo.innerHTML = lista.map(a=>cardHTML(a, actividadesEntregasCache.get(String(a.id))||[])).join("");
  grupo.classList.remove("hidden");
  btn.classList.add("open");
  attachCardEvents(); bindAvatarFallbacks(); // recién ahora hay cards nuevas que necesitan sus handlers
}
function cerrarAnioActividades_(anio, btn){
  // Se cierra: se tira el HTML ya generado (no se queda cacheado en el DOM).
  const grupo = document.getElementById("year-group-"+anio);
  if(grupo){ grupo.innerHTML = ""; grupo.classList.add("hidden"); }
  btn.classList.remove("open");
}
// Extrae el año de una fecha "YYYY-MM-DD..." leyendo el string directo (mismo criterio que
// fmtFecha) para no toparse con el corrimiento de día/año que da new Date() con timezone local.
function anioDeFecha(f){
  if(!f) return null;
  const m=String(f).match(/^(\d{4})-\d{2}-\d{2}/);
  if(m) return parseInt(m[1],10);
  const d=new Date(f);
  return isNaN(d.getTime()) ? null : d.getFullYear();
}

/* ---------- botón flotante "subir" ----------
   Aparece al bajar unos scrolls en Actividades. En vez de ir directo a la punta, sube de a un
   tramo por toque: primero al separador de año (▼ 2024, ▼ 2025...) más cercano arriba de donde
   estás, y si volvés a tocarlo desde ahí, al separador de ANTES (año más reciente), hasta llegar
   arriba del todo (año actual). Así en un feed largo no perdés de referencia en qué año estabas.
   NOTA: el que scrollea de verdad es <body> (no window/html — ver comentario en el CSS de body),
   así que acá se lee/mueve body.scrollTop en vez de window.scrollY/scrollTo. */
const BACK_TO_TOP_SCROLL_THRESHOLD = 600; // px bajados desde arriba para que el botón aparezca
let backToTopScrollTicking = false;
function actualizarVisibilidadBackToTop(){
  const btn=document.getElementById("backToTopBtn");
  const enActividades=!document.getElementById("viewActividades").classList.contains("hidden");
  btn.classList.toggle("hidden", !enActividades || document.body.scrollTop < BACK_TO_TOP_SCROLL_THRESHOLD);
  // Si el badge de "Modo Staff activo" está visible (misma esquina inferior derecha), el botón
  // sube para no encimarse con él; si no, se queda centrado abajo en su esquina de siempre.
  const badgeStaff=document.getElementById("staffStatusBadge");
  const staffVisible=!!badgeStaff && getComputedStyle(badgeStaff).display !== "none";
  btn.classList.toggle("elevado", staffVisible);
}
// Si el badge de Staff aparece o desaparece (login/logout) con el botón ya visible, que suba/baje al instante, sin esperar a un scroll.
(function(){
  const badge=document.getElementById("staffStatusBadge");
  if(badge && window.MutationObserver) new MutationObserver(actualizarVisibilidadBackToTop).observe(badge,{attributes:true,attributeFilter:["style"]});
})();
document.body.addEventListener("scroll", ()=>{
  if(backToTopScrollTicking) return;
  backToTopScrollTicking=true;
  requestAnimationFrame(()=>{ actualizarVisibilidadBackToTop(); backToTopScrollTicking=false; });
}, {passive:true});
document.getElementById("backToTopBtn").onclick=()=>{
  // El header es sticky y tapa lo que queda debajo, así que a cada parada se le resta su alto
  // (+ un respiro) para que el separador de año quede visible justo debajo del header.
  const headerH=(document.querySelector("header")||{offsetHeight:0}).offsetHeight;
  const OFFSET_ANIO=headerH+28;
  const paradas=[0, ...[...document.querySelectorAll(".year-divider")].map(el=>Math.max(0, el.getBoundingClientRect().top+document.body.scrollTop-OFFSET_ANIO))];
  const actual=document.body.scrollTop;
  // La parada de destino es la más cercana que quede ARRIBA de donde estás ahora (con un margen
  // de 16px para que, si ya estás parado justo en un separador, el toque te mande a la parada de
  // antes en vez de no moverse).
  const candidatas=paradas.filter(y=>y < actual-16);
  const destino=candidatas.length ? Math.max(...candidatas) : 0;
  document.body.scrollTo({top:destino, behavior:(matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth")});
};


const ACT_ICO_={
  bell:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10.3 20a1.9 1.9 0 0 0 3.4 0"/></svg>`,
  pencil:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/></svg>`,
  trash:`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/></svg>`
};
// Íconos de tipo y prioridad (SVG de trazo; heredan el color de .ti-*).
const TI_ICO_={
  canto:`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 17.5V5.5l11-2.2v12"/><circle class="f" cx="6.4" cy="17.6" r="3"/><circle class="f" cx="17.4" cy="15.4" r="3"/></svg>`,
  doblaje:`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-7l-5 4v-4H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"/><path d="M8.5 10v2M12 8v6M15.5 10v2"/></svg>`,
  semanal:`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.5 19 2c1 2 2 4.2 2 8 0 5.5-4.8 10-10 10z"/><path d="M2 21c0-3 1.9-5.4 5.1-6C9.5 14.5 12 13 13 12"/></svg>`,
  oficial:`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M12 7.5v5"/><circle class="f" cx="12" cy="16.2" r="1.3"/></svg>`,
  purga:`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3C7.6 3 4.5 6 4.5 10c0 2.4 1.1 4 2.5 5v3.5h10V15c1.4-1 2.5-2.6 2.5-5 0-4-3.1-7-7.5-7z"/><circle class="f" cx="9" cy="10.5" r="1.6"/><circle class="f" cx="15" cy="10.5" r="1.6"/><path d="M10.5 18.5v2.5M13.5 18.5v2.5"/></svg>`
};
const TI_GRUPOS_={
  tipo:{titulo:"Tipo de actividad",items:{canto:["Canto","Cantar una canción"],doblaje:["Doblaje","Doblar una escena"]}},
  pri:{titulo:"Prioridad",items:{semanal:["Semanal","Opcional · actividad de la semana"],oficial:["Oficial","Obligatoria · actividad oficial del equipo"],purga:["Purga","Actividad de purga"]}}
};
const LUZ_FILAS_=[["activa","Rosa brillante","Actividad activa"],["ultimos","Ámbar","Últimos días (quedan 2 o menos)"],["stream","Morado brillante","Próximo stream"],["finalizada","Apagada","Actividad finalizada"]];
// Ventanita con la simbología (se abre al tocar la luz, el icono de tipo o el de prioridad de cualquier tarjeta).
(function(){
  let pop=null;
  function cerrar(){ if(pop){ pop.remove(); pop=null; } }
  document.addEventListener("click",ev=>{
    const b=ev.target.closest&&ev.target.closest(".luz-estado[data-g],.ti-btn[data-g]");
    if(!b){ if(pop && !ev.target.closest(".luz-pop")) cerrar(); return; }
    ev.stopPropagation();
    const g=b.dataset.g, v=b.dataset.v;
    const abierta=pop&&pop.dataset.g===g&&pop._b===b; cerrar(); if(abierta) return;
    let titulo, filas;
    if(g==="luz"){
      titulo="Estado de la actividad";
      filas=LUZ_FILAS_.map(f=>`<div class="lp-row${f[0]===v?" now":""}"><span class="luz-estado luz-${f[0]}"><span class="luz"></span></span><span><b>${f[1]}</b><small>${f[2]}</small></span></div>`).join("");
    }else{
      const G=TI_GRUPOS_[g]; titulo=G.titulo;
      filas=Object.entries(G.items).map(([k,t])=>`<div class="lp-row${k===v?" now":""}"><span class="ti-btn ti-${k}">${TI_ICO_[k]}</span><span><b>${t[0]}</b><small>${t[1]}</small></span></div>`).join("");
    }
    pop=document.createElement("div"); pop.className="luz-pop"; pop.dataset.g=g; pop._b=b; pop.setAttribute("role","dialog"); pop.setAttribute("aria-label",titulo);
    pop.innerHTML=`<h4>${titulo}</h4>`+filas;
    document.body.appendChild(pop);
    const r=b.getBoundingClientRect(), w=pop.offsetWidth, h=pop.offsetHeight;
    let x=Math.min(Math.max(10,r.right-w), window.innerWidth-w-10), y=r.bottom+8;
    if(y+h>window.innerHeight-10) y=Math.max(10,r.top-h-8);
    pop.style.left=x+"px"; pop.style.top=y+"px";
  });
  document.addEventListener("keydown",ev=>{ if(ev.key==="Escape") cerrar(); });
  document.body.addEventListener("scroll",cerrar,{passive:true}); window.addEventListener("scroll",cerrar,{passive:true});
})();
function cardHTML(a, entregasDeEsta){
  const estado=estadoActividad(a.fechaFin, a);
  entregasDeEsta = entregasDeEsta || DB.entregas.filter(e=>String(e.idActividad)===String(a.id));
  const fechasTxt=`${fmtFecha(a.fechaInicio)}<svg class="fl" viewBox="0 0 24 24" aria-label="a" role="img"><path d="M4 12h16M14 6l6 6-6 6"/></svg>${fmtFecha(a.fechaFin)}`;
  const luzK=estado.clase==="status-green"?"activa":estado.clase==="status-yellow"?"ultimos":estado.clase==="status-purple"?"stream":"finalizada";
  const luzTxt={activa:"Actividad activa",ultimos:"Últimos días",stream:"Próximo stream",finalizada:"Actividad finalizada"}[luzK];
  const tipoK=a.categoria==="canto"?"canto":a.categoria==="doblaje"?"doblaje":"";
  const priK=a.participacion==="obligatoria"?"oficial":a.participacion==="purga"?"purga":"semanal";
  const priTxt=TI_GRUPOS_.pri.items[priK][0], tipoTxt=tipoK?TI_GRUPOS_.tipo.items[tipoK][0]:"";
  return `
  <div class="card${esTrue(a.dobleEspacio)?" doble":""}" data-id="${escAttr(a.id)}">
    <div class="card-top">
      <div class="card-img-wrap">${a.imagenUrl?`<img class="js-longpress" data-filename="${escAttr((a.titulo||'actividad')+'.jpg')}" src="${escAttr(a.imagenUrl)}" alt="" loading="lazy" decoding="async">`:""}</div>
      <div class="card-info has-col">
        <div class="card-ind-col">
          <button type="button" class="luz-estado luz-${luzK}" data-g="luz" data-v="${luzK}" aria-label="Estado: ${luzTxt}. Toca para ver la simbología" title="${luzTxt}"><span class="luz"></span></button>
          ${tipoK?`<button type="button" class="ti-btn ti-${tipoK}" data-g="tipo" data-v="${tipoK}" aria-label="Tipo: ${tipoTxt}. Toca para ver la simbología" title="${tipoTxt}">${TI_ICO_[tipoK]}</button>`:""}
          <button type="button" class="ti-btn ti-${priK}" data-g="pri" data-v="${priK}" aria-label="Prioridad: ${priTxt}. Toca para ver la simbología" title="${priTxt}">${TI_ICO_[priK]}</button>
        </div>
        <div class="card-title">${escHtml(a.titulo||"")}</div>
        <div class="card-dates">${fechasTxt}</div>
        ${(a.linkForms||a.linkUnirse||a.linkScript||botonesPersonalizadosDe(a).length)?`<div class="card-actions">
          ${a.linkForms?`<a class="btn-small btn-primary" target="_blank" rel="noopener noreferrer" onclick="trackUI('irAEntregar')" href="${escUrl(a.linkForms)}">Entregar</a>`:""}
          ${a.linkUnirse?`<a class="btn-small btn-family" target="_blank" rel="noopener noreferrer" onclick="trackUI('irAUnirse')" href="${escUrl(a.linkUnirse)}">Unirse</a>`:""}
          ${a.linkScript?`<a class="btn-small btn-family" target="_blank" rel="noopener noreferrer" onclick="trackUI('irAScript')" data-visor="1" data-nombre="Script" data-act="${escAttr(a.titulo||"")}" href="${escUrl(a.linkScript)}">Script</a>`:""}
          ${botonesPersonalizadosDe(a).map(b=>`<a class="btn-small btn-family" target="_blank" rel="noopener noreferrer" onclick="trackUI('botonPersonalizado')" data-visor="1" data-nombre="${escAttr(b.texto)}" data-act="${escAttr(a.titulo||"")}" href="${escUrl(b.url)}">${escHtml(b.texto.replace(/^(?:[\p{Extended_Pictographic}\uFE0F\u200D]+\s*)+(?=.)/u,""))}</a>`).join("")}
        </div>`:""}
        ${staffPin?`<div class="card-actions">
          <button type="button" class="btn-small act-ico btn-bell" data-bell="${escAttr(a.id)}" title="Aviso de prueba" aria-label="Aviso de prueba">${ACT_ICO_.bell}</button>
          <button type="button" class="btn-small act-ico btn-admin" data-edit="${escAttr(a.id)}" title="Editar" aria-label="Editar">${ACT_ICO_.pencil}</button>
          <button type="button" class="btn-small act-ico btn-danger" data-delete="${escAttr(a.id)}" title="Borrar" aria-label="Borrar">${ACT_ICO_.trash}</button>
          ${(()=>{ const sy=syncFormDe_(a); return sy&&sy.texto?`<button type="button" class="act-sw${sy.activo?" on":""}" role="switch" aria-checked="${sy.activo?"true":"false"}" data-sync-toggle="${escAttr(a.id)}" aria-label="Formulario" title="Conexión de entregas con el formulario: ${sy.activo?"encendida":"apagada"}. Toca para ${sy.activo?"apagarla":"encenderla"}"><span class="act-sw-knob"></span></button>`:""; })()}
        </div>`:""}
      </div>
    </div>
    ${(a.descripcion||a.wishlist||a.streamNombre||streamsDeActividad_(a.id).length)?`
    <div class="accordion">
      <button class="accordion-toggle" data-toggle="info-${a.id}">Más Info & Wishlist</button>
      ${extraerHashtags(a.descripcion).length?`<button type="button" class="btn-small btn-family card-copy-hashtags" data-copy-hashtags="${escAttr(a.id)}" title="Copiar hashtags" aria-label="Copiar hashtags"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2.5"/><path d="M5 15H4.5A2.5 2.5 0 0 1 2 12.5v-8A2.5 2.5 0 0 1 4.5 2h8A2.5 2.5 0 0 1 15 4.5V5"/></svg></button>`:""}
      <div class="accordion-body" id="info-${a.id}"></div>
    </div>`:""}
    <div class="accordion">
      <button class="accordion-toggle" data-toggle="entregas-${a.id}">Ver Actividades Entregadas (${entregasDeEsta.length})</button>
      <div class="accordion-body" id="entregas-${a.id}">
        ${entregasDeEsta.length?`
        <table class="entregas-table" id="tabla-${a.id}">
          <tr><th></th><th>Persona</th><th>Canción/Escena</th><th class="col-enlace">Enlace</th>${staffPin?"<th></th>":""}</tr>
          ${entregasDeEsta.map(e=>`<tr data-entrega-row="${escAttr(e.id)}">
            <td><input autocomplete="off" type="checkbox" class="js-check-entrega hidden" data-id="${escAttr(e.id)}" data-act="${escAttr(a.id)}"></td>
            <td class="td-persona">${avatarEntrega_(e)}<span class="ent-name">${personaEntregaHTML_(e)}</span></td>
            <td class="ent-song">${escHtml(e.detalleEntrega||"")}</td>
            <td class="col-enlace">${playBtnHTML_(e.linkGrabacion)}</td>
            ${staffPin?`<td class="ent-adm"><div class="ent-adm-in"><button class="anuario-mini-btn" aria-label="Añadir al Anuario" data-anuario-entrega="${escAttr(a.id)}" data-titulo="${escAttr(a.titulo||"")}" data-nombre="${escAttr(e.nombreUsuario||"")}" data-detalle="${escAttr(e.detalleEntrega||"")}" data-link="${escAttr(e.linkGrabacion||"")}"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 18h16M4 18L3 7l5 4 4-6 4 6 5-4-1 11"/></svg></button><button class="anuario-mini-btn" data-edit-entrega="${escAttr(e.id)}" title="Editar entrega" aria-label="Editar entrega"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l4-1L19 8a2.1 2.1 0 0 0-3-3L5 16zM14 7l3 3"/></svg></button></div></td>`:""}
          </tr>`).join("")}
        </table>`:`<div style="color:var(--text-dim);">Todavía no hay entregas registradas.</div>`}
        ${staffPin?`
        <div class="entregas-toolbar">
          <button class="btn-small btn-admin" data-add-entrega="${escAttr(a.id)}">Registrar Entrega</button>
          <button class="btn-small btn-family" data-import-entregas="${escAttr(a.id)}">Importar Entregas</button>
          ${entregasDeEsta.length?`<button class="btn-small btn-admin" data-asignar-entregas="${escAttr(a.id)}">Asignar Entregas</button>`:""}
          ${entregasDeEsta.length?`<button class="btn-small btn-danger" data-toggle-borrar="${escAttr(a.id)}">Eliminar</button>`:""}
        </div>
        <div class="entregas-toolbar hidden" id="borrar-toolbar-${a.id}">
          <button class="btn-small btn-danger" data-confirm-borrar="${escAttr(a.id)}">Borrar seleccionadas (0)</button>
          <button class="btn-small" data-cancel-borrar="${escAttr(a.id)}" style="background:var(--card-bg-2);color:var(--text);">Cancelar</button>
        </div>`:""}
      </div>
    </div>
  </div>`;
}

function attachCardEvents(){
  document.querySelectorAll("[data-toggle]").forEach(btn=>{
    btn.onclick=()=>{
      const body=document.getElementById(btn.dataset.toggle);
      const opening=!body.classList.contains("open");
      body.classList.toggle("open");
      btn.setAttribute("aria-expanded",body.classList.contains("open"));
      if(opening && body.id.startsWith("info-") && !body.dataset.filled){
        const id=body.id.replace("info-","");
        const a=DB.actividades.find(x=>String(x.id)===String(id));
        let html=streamBlockHTML(a);
        html+=`<div class="desc-text">${negritasMd_(resaltarIndicacion(escHtml(a.descripcion||"Sin descripción.")))}</div>`;
        // El botón de copiar (a nivel de tarjeta) sigue usando extraerHashtags() igual que antes —
        // lo que se quitó de acá es solo el listado repetido debajo de la descripción, porque
        // muchas descripciones ya incluyen sus propios hashtags escritos a mano y se veían dos veces.
        if(a.wishlist) html+=`<div class="wishlist-block"><strong>🎵 Wishlist:</strong><br>${escHtml(a.wishlist)}</div>`;
        body.innerHTML=html; body.dataset.filled="1";
        body.querySelectorAll("[data-ics]").forEach(icsBtn=>{ icsBtn.onclick=()=>descargarICS(icsBtn.dataset.icsNombre, icsBtn.dataset.icsStart, icsBtn.dataset.icsEnd, icsBtn.dataset.icsDesc); });
      }
    };
  });
  document.querySelectorAll("[data-edit]").forEach(btn=>btn.onclick=()=>openActivityForm(btn.dataset.edit, false));
  document.querySelectorAll("[data-delete]").forEach(btn=>btn.onclick=()=>borrarActividad(btn.dataset.delete));
  document.querySelectorAll("[data-sync-toggle]").forEach(btn=>btn.onclick=()=>alternarSyncForm_(btn.dataset.syncToggle));
  document.querySelectorAll("[data-bell]").forEach(btn=>btn.onclick=()=>probarRecordatorio(btn.dataset.bell));
  document.querySelectorAll("[data-copy-hashtags]").forEach(btn=>btn.onclick=()=>copiarHashtagsDeActividad(btn.dataset.copyHashtags));
  document.querySelectorAll("[data-add-entrega]").forEach(btn=>btn.onclick=()=>openEntregaForm(btn.dataset.addEntrega));
  document.querySelectorAll("[data-import-entregas]").forEach(btn=>btn.onclick=()=>importarEntregas(btn.dataset.importEntregas));
  document.querySelectorAll("[data-anuario-entrega]").forEach(btn=>btn.onclick=()=>abrirModalAnuario(btn.dataset.anuarioEntrega,btn.dataset.titulo,btn.dataset.nombre,btn.dataset.detalle,btn.dataset.link));
  document.querySelectorAll("[data-asignar-entregas]").forEach(btn=>btn.onclick=()=>abrirAsignarActividad_(btn.dataset.asignarEntregas));
  document.querySelectorAll("[data-open-member]").forEach(el=>{
    el.onclick=()=>openMemberModal(el.dataset.openMember);
    el.onkeydown=ev=>{ if(ev.key==="Enter"||ev.key===" "){ ev.preventDefault(); openMemberModal(el.dataset.openMember); } };
  });
  document.querySelectorAll("[data-edit-entrega]").forEach(btn=>btn.onclick=()=>abrirEditarEntrega(btn.dataset.editEntrega));
  document.querySelectorAll("[data-toggle-borrar]").forEach(btn=>btn.onclick=()=>toggleModoBorrarEntregas(btn.dataset.toggleBorrar,true));
  document.querySelectorAll("[data-cancel-borrar]").forEach(btn=>btn.onclick=()=>toggleModoBorrarEntregas(btn.dataset.cancelBorrar,false));
  document.querySelectorAll("[data-confirm-borrar]").forEach(btn=>btn.onclick=()=>confirmarBorrarEntregas(btn.dataset.confirmBorrar));
  document.querySelectorAll(".js-check-entrega").forEach(chk=>{
    chk.onchange=()=>{
      const actId=chk.dataset.act;
      if(!modoEliminarEntregas[actId]) modoEliminarEntregas[actId]=new Set();
      if(chk.checked) modoEliminarEntregas[actId].add(chk.dataset.id); else modoEliminarEntregas[actId].delete(chk.dataset.id);
      const btn=document.querySelector(`[data-confirm-borrar="${actId}"]`);
      if(btn) btn.textContent=`Borrar seleccionadas (${modoEliminarEntregas[actId].size})`;
    };
  });
  document.querySelectorAll(".card-img-wrap img.js-longpress").forEach(img=>enableLongPress(img,img.dataset.filename));
}

async function probarRecordatorio(idActividad){
  const r=await apiPost({action:"testRecordatorio", idActividad},"Enviando aviso de prueba...");
  if(r.ok) toast("Mensaje de prueba enviado a Discord 🔔"); else toast("Error: "+(r.error||""));
}
function importarEntregas(idActividad){ abrirPegarEntregas(idActividad); }
function toggleModoBorrarEntregas(actId,on){
  const tabla=document.getElementById("tabla-"+actId), toolbar=document.getElementById("borrar-toolbar-"+actId);
  if(tabla) tabla.querySelectorAll(".js-check-entrega").forEach(c=>{ c.classList.toggle("hidden",!on); if(!on) c.checked=false; });
  if(toolbar) toolbar.classList.toggle("hidden",!on);
  if(!on) modoEliminarEntregas[actId]=new Set();
}
async function confirmarBorrarEntregas(actId){
  const set=modoEliminarEntregas[actId];
  if(!set||set.size===0){ toast("No seleccionaste ninguna"); return; }
  if(!await confirmarAccion(`¿Borrar ${set.size} entrega(s) seleccionada(s)?`)) return;
  const r=await apiPost({action:"deleteEntregas", ids:[...set]});
  if(r.ok){ toast("Entregas borradas 🗑️"); await cargarDatos(); } else toast("Error: "+(r.error||""));
}
async function borrarActividad(id){
  if(!await confirmarAccion("¿Seguro que quieres borrar esta actividad? Esto también borra sus entregas.")) return;
  const r=await apiPost({action:"deleteActividad", id});
  if(r.ok){ toast("Actividad borrada 🗑️"); await cargarDatos(); } else toast("Error: "+(r.error||""));
}
