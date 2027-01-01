/* ---------- Mundo Peaches (globo 3D, Miembro+Staff) ---------- */
let globoInstancia = null;
let globoLibCargada = false;
let arcoLibTimer = null, cometaLibTimer = null, separacionPinesTimer = null; // timers de fondo, se detienen al cerrar la vista
// Se carga desde CDN solo la primera vez que alguien abre Mundo Peaches, así el resto de la
// app (incluida la vista pública) no paga el peso de una librería 3D que casi nadie va a usar.
function cargarLibreriaGlobo(){
  return new Promise((resolve, reject)=>{
    if(globoLibCargada || window.Globe){ globoLibCargada=true; resolve(); return; }
    const s=document.createElement("script");
    s.src="https://unpkg.com/globe.gl@2.46.2/dist/globe.gl.min.js";
    s.onload=()=>{ globoLibCargada=true; resolve(); };
    s.onerror=()=>reject(new Error("sin conexión con el CDN"));
    document.head.appendChild(s);
  });
}
document.getElementById("mundoPeachesBtn").onclick=()=>{ trackUI("abrirGlobo"); abrirMundoPeaches(); };
document.getElementById("closeMundoBtn").onclick=()=>{
  document.getElementById("viewMundo").classList.add("hidden");
  detenerArcosAleatorios(); detenerCometas(); // no seguir animando/consumiendo batería fuera de la vista
  if(separacionPinesTimer){ clearInterval(separacionPinesTimer); separacionPinesTimer=null; }
  mostrarViewMiembros();
};
// Zoom manual (botones +/-): multiplica/divide la altitud actual de la cámara en vez de resetear
// la vista, así el zoom manual respeta hacia dónde estás mirando. 0.3/4 de altitud son los mismos
// límites razonables usados en otras partes (ver ALTITUD_REF/ESCALA_MIN/ESCALA_MAX en initGlobo).
function zoomManual(factor){
  if(!globoInstancia) return;
  const pov=globoInstancia.pointOfView();
  const nuevaAltitud=Math.min(4, Math.max(0.3, pov.altitude*factor));
  globoInstancia.pointOfView({lat:pov.lat, lng:pov.lng, altitude:nuevaAltitud}, 400);
}
document.getElementById("mundoZoomInBtn").onclick=()=>{ trackUI("interaccionMapa"); zoomManual(0.75); };
document.getElementById("mundoZoomOutBtn").onclick=()=>{ trackUI("interaccionMapa"); zoomManual(1/0.75); };
async function abrirMundoPeaches(){
  if(nivel==="publico"){ toast("Necesitas modo Miembro o Staff"); return; }
  document.getElementById("viewMiembros").classList.add("hidden");
  document.getElementById("viewMundo").classList.remove("hidden");
  document.getElementById("mundoResultados").classList.add("hidden");
  document.getElementById("searchMundo").value="";
  document.getElementById("mundoLoading").classList.remove("hidden");
  try{ await cargarLibreriaGlobo(); await initGlobo(); }
  catch(err){ toast("No se pudo cargar el globo: "+err.message); }
  document.getElementById("mundoLoading").classList.add("hidden");
}
function miembrosConUbicacion(){
  return (DB.miembros||[]).filter(m=>m.lat!==undefined && m.lat!=="" && m.lat!==null && m.lng!==undefined && m.lng!=="" && m.lng!==null && !isNaN(Number(m.lat)) && !isNaN(Number(m.lng)));
}
// Reparte N miembros que cayeron en el mismo punto en una pequeña grilla ordenada (en vez de un
// círculo), siguiendo el patrón pedido: 2 -> fila única de 2 | 3 -> 2 arriba/1 abajo centrado |
// 4 -> 2+2 | 5 -> 3 arriba/2 abajo | 7 -> 2 arriba/3 en medio/2 abajo, y así en general.
// Regla: filas = round(sqrt(n)); el resto de personas que no cae parejo en cada fila se reparte
// priorizando la(s) fila(s) más cercanas al CENTRO vertical de la grilla (y entre empatadas, la de
// más arriba), así el bloque siempre queda visualmente centrado y ordenado.
function distribuirEnFilas(n){
  if(n<=1) return [n];
  const filas=Math.max(1, Math.round(Math.sqrt(n)));
  const base=Math.floor(n/filas);
  let resto=n-base*filas;
  const conteos=new Array(filas).fill(base);
  const centro=(filas-1)/2;
  const orden=[...Array(filas).keys()].sort((a,b)=>{
    const da=Math.abs(a-centro), db=Math.abs(b-centro);
    return da!==db ? da-db : a-b;
  });
  for(let i=0;i<resto;i++) conteos[orden[i]]++;
  return conteos;
}
// Agrupa a los miembros que caen en el mismo punto (redondeado) — SOLO agrupa coordenadas
// EXACTAMENTE iguales (mismo hub real, ej. el mismo código de país genérico repetido). No alcanza
// para el problema completo — ver agruparPorProximidad más abajo.
function agruparPorHub(lista){
  const grupos={};
  lista.forEach(m=>{ const clave=Number(m.lat).toFixed(2)+","+Number(m.lng).toFixed(2); (grupos[clave]=grupos[clave]||[]).push(m); });
  return Object.values(grupos);
}
// Distancia geográfica (en grados de lat/lng, simple — sin corrección de proyección, alcanza de
// sobra para decidir "esto es básicamente la misma zona") a partir de la cual dos hubs DISTINTOS
// se consideran vecinos y se fusionan en un solo cluster visual.
//
// BUG REAL de la versión anterior (por qué tardaba muchísimo Y ENCIMA mostraba solo un puñado de
// pines): la fusión se hacía midiendo con getScreenCoords() del globo, en un loop TODOS-CONTRA-
// TODOS los hubs. Dos problemas a la vez: 1) getScreenCoords() recalcula matrices de cámara en
// cada llamada — con decenas de hubs comparándose entre sí (O(n²) llamadas), eso se vuelve carísimo
// y explica la carga eterna. 2) Esa medición se hacía apenas 60ms después de mover la cámara, con
// el damping de los controles todavía animando internamente — las coordenadas de pantalla leídas
// en ese instante podían no ser confiables, y si varios hubs devolvían distancias falsamente
// chiquitas entre sí (todos cerca de 0), terminaban fusionándose TODOS en unos pocos clusters
// gigantes — de ahí que solo se vieran ~5: el resto de la gente quedaba amontonada muy lejos del
// centro de esos clusters gigantes, fuera del área visible en pantalla.
//
// Fix: dejar de usar el globo/cámara por completo para esto. La cercanía se decide con la
// distancia geográfica REAL (lat/lng) — cero llamadas a la cámara, cero espera de frames, 100%
// determinístico e instantáneo, sin importar cuántos miembros haya.
//
// OJO con este número: como la fusión usa union-find, es TRANSITIVA — si A cae cerca de B, y B
// cerca de C, quedan los tres juntos aunque A y C estén lejos entre sí. Con un umbral grande
// (1.5, ~166km) eso arma "súper-clusters" de decenas de personas de ciudades bien distintas
// encadenadas sin querer, y esos grupos gigantes son justo los que no entraban en pantalla (ver
// MAX_FOOTPRINT_PX más abajo). Con un umbral chico (~33km) solo se fusionan ciudades realmente
// vecinas — sigue agarrando el caso original (SF/Oakland, códigos de área contiguos) sin arrastrar
// medio país en cadena.
const UMBRAL_CLUSTER_GRADOS = 0.3;

function agruparPorProximidad(lista){
  const hubsPorCoordenada = agruparPorHub(lista).map(miembros=>({
    lat:Number(miembros[0].lat), lng:Number(miembros[0].lng), miembros
  }));
  if(hubsPorCoordenada.length<=1) return hubsPorCoordenada.map(h=>h.miembros);
  const padre = hubsPorCoordenada.map((_,i)=>i);
  const encontrar=(i)=>{ while(padre[i]!==i){ padre[i]=padre[padre[i]]; i=padre[i]; } return i; };
  const unir=(i,j)=>{ const ri=encontrar(i), rj=encontrar(j); if(ri!==rj) padre[ri]=rj; };
  for(let i=0;i<hubsPorCoordenada.length;i++){
    for(let j=i+1;j<hubsPorCoordenada.length;j++){
      const d=Math.hypot(hubsPorCoordenada[i].lat-hubsPorCoordenada[j].lat, hubsPorCoordenada[i].lng-hubsPorCoordenada[j].lng);
      if(d<UMBRAL_CLUSTER_GRADOS) unir(i,j);
    }
  }
  const clusters={};
  hubsPorCoordenada.forEach((h,i)=>{ const r=encontrar(i); (clusters[r]=clusters[r]||[]).push(h); });
  return Object.values(clusters).map(hubsDelCluster=>[].concat(...hubsDelCluster.map(h=>h.miembros)));
}
// Reparto anti-solape EN PIXELES DE PANTALLA — 3ra versión, cambio de enfoque completo.
//
// Las dos versiones anteriores intentaban separar a la gente moviéndolos en GRADOS de lat/lng
// (primero con toGlobeCoords, después calibrando con getScreenCoords). Ambas fallaban por la
// misma razón de fondo: en una esfera con proyección en perspectiva, cuántos píxeles ocupa 1° de
// lat/lng cambia según el zoom Y según qué tan cerca del borde visible del globo caiga el punto.
// La calibración se medía con una muestra chiquita (0.5°) pero después se extrapolaba a offsets
// grandes (a veces decenas de grados, en el zoom por defecto donde se ve el globo entero) — esa
// extrapolación lineal se rompe en una esfera, y el resultado real en pantalla terminaba siendo
// mucho menor a los píxeles buscados. Por eso hacía falta un zoom descomunal para recién empezar
// a notar separación: los grados quedaban fijos desde el arranque y sólo por casualidad, al
// acercar la cámara, esos mismos grados iban ocupando más píxeles.
//
// Fix real: dejar de mover a la gente en el mapa. TODOS los miembros de un mismo grupo comparten
// exactamente las mismas coordenadas geográficas del hub (su ubicación real no cambia). La
// separación visual se hace 100% en CSS, como un offset en píxeles de pantalla sobre el pin mismo
// (ver --off-x/--off-y en crearPinMiembro y el transform de .mundo-avatar-pin). Un offset en
// píxeles de pantalla es SIEMPRE la misma cantidad de píxeles en pantalla, sin importar el zoom,
// la altitud de cámara, ni dónde caiga el hub en el globo — cero cálculo de proyección, cero
// extrapolación, cero forma de que falle.
//
// AVATAR_DIAM_PX tiene que ser el mismo valor que width/height de .mundo-avatar-pin en el CSS —
// si se cambia el tamaño de la foto ahí, hay que actualizarlo acá también.
const AVATAR_DIAM_PX=28;
// Pedido: la distancia MÍNIMA entre el centro de 2 fotos de un mismo grupo = radio/2 + radio =
// 1.5×radio = 0.75×diámetro (3/4 del diámetro).
const PASO_MIN=AVATAR_DIAM_PX*0.75;
// Pedido: la distancia MÁXIMA entre 2 personas de una misma zona = 1 diámetro + 10% del diámetro.
const PASO_MAX=AVATAR_DIAM_PX*1.1;
function repartirEnPantalla(grupos){
  // MAX_FOOTPRINT_PX: ancho/alto MÁXIMO que puede ocupar la cuadrícula de un solo grupo, en
  // pixeles. Sin este tope, un grupo de 50+ personas (ej. un fallback genérico de país que
  // comparte cientos de miembros, o varios hubs fusionados) arma una cuadrícula cada vez más
  // grande sin límite, y esas fotos de los bordes podrían terminar fuera del área visible. Con
  // este tope, la separación de grupos gigantescos se achica por debajo de PASO_MAX (nunca por
  // debajo de PASO_MIN) para que el grupo entero SIEMPRE quepa en un área acotada.
  const MAX_FOOTPRINT_PX=240;
  const out=[];
  grupos.forEach(grupo=>{
    const hubLat=Number(grupo[0].lat), hubLng=Number(grupo[0].lng);
    if(grupo.length===1){
      const m=grupo[0];
      out.push(Object.assign({}, m, {_lat:hubLat, _lng:hubLng, _offUnitX:0, _offUnitY:0, _pasoTarget:PASO_MAX}));
      return;
    }
    const filas=distribuirEnFilas(grupo.length);
    const totalFilas=filas.length, offsetFilaInicial=-(totalFilas-1)/2;
    const maxCols=Math.max(...filas);
    const dimMax=Math.max(totalFilas, maxCols);
    const pasoTarget=Math.max(PASO_MIN, Math.min(PASO_MAX, MAX_FOOTPRINT_PX/dimMax));
    let idx=0;
    filas.forEach((cantidad,fi)=>{
      const unitY=offsetFilaInicial+fi;
      const offColInicial=-(cantidad-1)/2;
      for(let c=0;c<cantidad;c++){
        const m=grupo[idx++];
        const unitX=offColInicial+c;
        // OJO: _lat/_lng son SIEMPRE el hub real (misma ubicación geográfica para todo el grupo).
        // _offUnitX/_offUnitY son coordenadas de grilla SIN unidad (-1, 0, 1, ...) — el paso en
        // píxeles real que las convierte a --off-x/--off-y no se fija acá, se anima en vivo (ver
        // iniciarSeparacionPines), arrancando en PASO_MIN y abriéndose lento hasta _pasoTarget.
        out.push(Object.assign({}, m, {_lat:hubLat, _lng:hubLng, _offUnitX:unitX, _offUnitY:unitY, _pasoTarget:pasoTarget}));
      }
    });
  });
  return out;
}
// Anima la apertura de cada grupo: arranca en PASO_MIN (3/4 del diámetro) y se va alejando lento
// hasta el _pasoTarget de cada grupo (hasta diámetro+10%, ver repartirEnPantalla). Pedido: la
// velocidad debe ser MUY lenta — por eso el intervalo corre a 20 pasos/seg (no 60fps como el resto
// de las animaciones de la página) y cada paso solo avanza un 10% de lo que falta (igual que el
// dampingFactor de la cámara, mismo patrón que ya se usa en todo el código para movimientos suaves).
// Con eso, abrir un grupo del todo tarda unos 2-3 segundos, bien perceptible, no instantáneo.
function iniciarSeparacionPines(datos){
  if(separacionPinesTimer){ clearInterval(separacionPinesTimer); separacionPinesTimer=null; }
  const activos=datos.filter(m=>m._pinEl && (m._offUnitX||m._offUnitY)).map(m=>({m, actual:PASO_MIN}));
  if(!activos.length) return;
  separacionPinesTimer=setInterval(()=>{
    let sigue=false;
    activos.forEach(a=>{
      const diff=a.m._pasoTarget-a.actual;
      if(Math.abs(diff)>0.05){ a.actual+=diff*0.1; sigue=true; } else { a.actual=a.m._pasoTarget; }
      a.m._pinEl.style.setProperty("--off-x", (a.m._offUnitX*a.actual)+"px");
      a.m._pinEl.style.setProperty("--off-y", (a.m._offUnitY*a.actual)+"px");
    });
    if(!sigue){ clearInterval(separacionPinesTimer); separacionPinesTimer=null; }
  }, 50);
}
let _arcoAleatorioActual=[];
function actualizarCapaArcos(globo){
  // Solo queda el arco aleatorio decorativo — se quitó por completo el punto dorado que marcaba
  // el centro de cada zona y las líneas que conectaban a la gente con él (a pedido).
  globo.arcsData(_arcoAleatorioActual)
    .arcColor(d=>d.color)
    .arcStroke(0.45)
    .arcDashLength(0.4)
    .arcDashGap(2.2)
    // OJO — este era el bug real de "sale y se corta a poco del camino": sin arcDashInitialGap,
    // el segmento animado arranca YA VISIBLE desde el origen (en vez de arrancar oculto antes del
    // origen) y se retrae/desaparece cerca del punto de partida bastante antes de llegar al
    // destino, en vez de recorrer todo el trayecto. Con initialGap=1 el segmento arranca oculto
    // y recién entra en escena por el origen, viaja el camino COMPLETO y llega al destino
    // justo cuando termina arcDashAnimateTime — es la config oficial de globe.gl para "vuelos".
    .arcDashInitialGap(1)
    .arcDashAnimateTime(d=>d.duracion)
    .arcAltitudeAutoScale(0.35);
}
// Antes cada 30-60s aparecía UN arco; ahora el intervalo se acorta ~30% (21-42s) para que se vean
// con más frecuencia sin llegar a sentirse saturado (sigue siendo solo un arco a la vez).
function iniciarArcosAleatorios(globo, datos){
  detenerArcosAleatorios();
  if(datos.length<2) return;
  const paleta=["#ff8fb1","#EF0870","#ffd700","#c084fc","#8fd3ff"];
  const disparar=()=>{
    const a=datos[Math.floor(Math.random()*datos.length)];
    let b=datos[Math.floor(Math.random()*datos.length)], intentos=0;
    while(b===a && intentos<8 && datos.length>1){ b=datos[Math.floor(Math.random()*datos.length)]; intentos++; }
    if(b!==a){
      const duracion=1400+Math.random()*2200; // velocidad aleatoria
      _arcoAleatorioActual=[{startLat:a._lat,startLng:a._lng,endLat:b._lat,endLng:b._lng,color:paleta[Math.floor(Math.random()*paleta.length)],duracion}];
      actualizarCapaArcos(globo);
      // +500 (antes +300): un pelín más de aire para que se alcance a ver el arco YA completo,
      // llegado a destino, antes de que se borre.
      setTimeout(()=>{ _arcoAleatorioActual=[]; actualizarCapaArcos(globo); }, duracion+500);
    }
    arcoLibTimer=setTimeout(disparar, 21000+Math.random()*21000); // cada 21-42s (antes 30-60s), solo 1 a la vez
  };
  arcoLibTimer=setTimeout(disparar, 2100+Math.random()*2100);
}
function detenerArcosAleatorios(){ if(arcoLibTimer){ clearTimeout(arcoLibTimer); arcoLibTimer=null; } _arcoAleatorioActual=[]; }
// Cometas: puro adorno CSS por encima del globo (no toca WebGL), aparecen de vez en cuando cruzando
// la pantalla en diagonal con una estela rosa/blanca.
function lanzarCometa(overlay){
  if(!overlay || document.getElementById("viewMundo").classList.contains("hidden")) return;
  const cometa=document.createElement("div");
  cometa.className="mundo-cometa";
  const w=overlay.clientWidth||360, h=overlay.clientHeight||500;
  const y1=Math.random()*h*0.45, x1=-40;
  const angulo=(12+Math.random()*18)*(Math.PI/180);
  const dist=w+120;
  const x2=x1+Math.cos(angulo)*dist, y2=y1+Math.sin(angulo)*dist;
  cometa.style.setProperty("--x1", x1+"px"); cometa.style.setProperty("--y1", y1+"px");
  cometa.style.setProperty("--x2", x2+"px"); cometa.style.setProperty("--y2", y2+"px");
  cometa.style.transform=`rotate(${angulo}rad)`;
  const duracion=1600+Math.random()*900;
  cometa.style.animation=`mundoCometaVuelo ${duracion}ms linear forwards`;
  overlay.appendChild(cometa);
  setTimeout(()=>cometa.remove(), duracion+150);
}
function iniciarCometas(overlay){
  detenerCometas();
  const disparar=()=>{
    if(!document.getElementById("viewMundo").classList.contains("hidden")) lanzarCometa(overlay);
    cometaLibTimer=setTimeout(disparar, 7000+Math.random()*9000);
  };
  cometaLibTimer=setTimeout(disparar, 2500+Math.random()*3000);
}
function detenerCometas(){ if(cometaLibTimer){ clearTimeout(cometaLibTimer); cometaLibTimer=null; } }
// Textura de estrellas para el fondo (liviana, dibujada una sola vez y cacheada en base64 — nada
// de descargar imágenes pesadas de internet).
let _texturaEstrellasCache=null;
// Antes esta textura era de 800x400: al envolverla como fondo esférico detrás de un globo que
// ocupa toda la pantalla, esa resolución queda MUY por debajo del tamaño real en pixeles de
// cualquier celular moderno, así que el navegador la estira y cada estrella se ve como una mancha
// borrosa grande ("un cuadrado todo desenfocado"). Subir la resolución y poner muchas más
// estrellas (más chicas en promedio) es lo que arregla el efecto borroso.
function texturaEstrellas(){
  if(_texturaEstrellasCache) return _texturaEstrellasCache;
  const W=2048, H=1024;
  const cv=document.createElement("canvas");
  cv.width=W; cv.height=H;
  const ctx=cv.getContext("2d");
  const fondo=ctx.createLinearGradient(0,0,0,H);
  fondo.addColorStop(0,"#0c0416"); fondo.addColorStop(1,"#180a24");
  ctx.fillStyle=fondo; ctx.fillRect(0,0,W,H);
  for(let i=0;i<30000;i++){ // estrellas chicas blancas, la mayoría (x4 en cantidad y más chicas — se ven más lejos)
    const x=Math.random()*W, y=Math.random()*H, r=Math.random()*0.38+0.06;
    ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2);
    ctx.fillStyle=`rgba(255,255,255,${(Math.random()*0.7+0.25).toFixed(2)})`;
    ctx.fill();
  }
  for(let i=0;i<4800;i++){ // estrellitas rosa para que combine con la paleta (x4 y más chicas)
    const x=Math.random()*W, y=Math.random()*H, r=Math.random()*0.5+0.1;
    ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2);
    ctx.fillStyle=`rgba(255,143,177,${(Math.random()*0.55+0.3).toFixed(2)})`;
    ctx.fill();
  }
  for(let i=0;i<640;i++){ // puñado de estrellas más grandes/brillantes para dar profundidad (x4 y algo más chicas)
    const x=Math.random()*W, y=Math.random()*H, r=Math.random()*0.55+0.55;
    ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2);
    ctx.fillStyle=`rgba(255,255,255,${(Math.random()*0.3+0.65).toFixed(2)})`;
    ctx.fill();
  }
  _texturaEstrellasCache=cv.toDataURL("image/png");
  return _texturaEstrellasCache;
}
// Continentes simplificados en baja resolución (GeoJSON liviano vía CDN, cacheado tras la primera
// carga). Nada de mapas de calles/satelitales: solo el contorno de los continentes, para que se
// note que es un globo sin exponer info de más ni "doxxear" ubicaciones exactas.
let _continentesCache=null;
async function obtenerContinentes(){
  if(_continentesCache) return _continentesCache;
  const res=await fetch("https://cdn.jsdelivr.net/gh/johan/world.geo.json/countries.geo.json");
  const geo=await res.json();
  _continentesCache=(geo.features||[]).filter(f=>f.id!=="ATA"); // fuera la Antártida, no aporta
  return _continentesCache;
}
// El mapa de países ahora se "hornea" directo en la textura de la esfera (globeImageUrl) en vez de
// dibujarse como polígonos 3D flotando por encima (polygonsData). Esto elimina de raíz el "choque
// entre la tierra y el mar": antes cada país era un parche plano a una altitud fija sobre la
// esfera, y por más que se bajara esa altitud, mientras más grande el país más se notaba el
// borde/escalón entre el parche recto y la curvatura real de abajo. Pintando los países
// directamente SOBRE la esfera (como una calcomanía, sin ninguna elevación) ese salto deja de
// existir por completo, sin importar el tamaño del país.
let _texturaMundoCache=null;
async function texturaMundo(){
  if(_texturaMundoCache) return _texturaMundoCache;
  // Antes 4096x2048: se notaba "pixeleado" al acercarse a un país. Subida a 6144x3072 — bastante
  // más nítido de cerca, sin pasarse de memoria/tiempo de generación en un celular.
  const W=6144, H=3072;
  const cv=document.createElement("canvas");
  cv.width=W; cv.height=H;
  const ctx=cv.getContext("2d");
  const oceano=ctx.createLinearGradient(0,0,0,H);
  oceano.addColorStop(0,"#3d2050"); oceano.addColorStop(1,"#2a1638");
  ctx.fillStyle=oceano; ctx.fillRect(0,0,W,H);
  let continentes=[];
  try{ continentes=await obtenerContinentes(); }catch(e){ /* si falla, el globo queda liso (solo océano), no rompe nada */ }
  const proyectar=(lng,lat)=>[(lng+180)/360*W, (90-lat)/180*H];
  ctx.fillStyle="rgba(255,164,199,0.95)";
  ctx.strokeStyle="rgba(255,220,235,0.6)";
  ctx.lineWidth=2;
  const dibujarAnillo=(anillo)=>{
    if(!anillo || anillo.length<3) return;
    // Países que cruzan el antimeridiano (Rusia, Fiji, Alaska/Aleutianas) generan una franja
    // horizontal fea si se proyectan tal cual — se descartan (no afecta a Latam/EE.UU./España).
    let lngMin=180, lngMax=-180;
    anillo.forEach(([lng])=>{ if(lng<lngMin)lngMin=lng; if(lng>lngMax)lngMax=lng; });
    if(lngMax-lngMin>180) return;
    ctx.beginPath();
    anillo.forEach(([lng,lat],i)=>{
      const [x,y]=proyectar(lng,lat);
      if(i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
    });
    ctx.closePath(); ctx.fill(); ctx.stroke();
  };
  continentes.forEach(f=>{
    const geom=f.geometry; if(!geom) return;
    if(geom.type==="Polygon") geom.coordinates.forEach(dibujarAnillo);
    else if(geom.type==="MultiPolygon") geom.coordinates.forEach(poly=>poly.forEach(dibujarAnillo));
  });
  _texturaMundoCache=cv.toDataURL("image/png");
  return _texturaMundoCache;
}
async function initGlobo(){
  const contenedor=document.getElementById("globeContainer");
  contenedor.innerHTML="";
  contenedor.style.setProperty("--zoom-scale","1");
  // Fondo real, 100% fiel al PNG (ver nota junto a .backgroundColor más abajo: se pinta por CSS,
  // no por WebGL, para que no le pase ningún procesamiento de color de por medio).
  contenedor.style.backgroundImage="url('https://raw.githubusercontent.com/TeamPeachesOff/TeamPeachesHub/main/media/marca/Logos/EspacioPeachy.png')";
  contenedor.style.backgroundSize="cover";
  contenedor.style.backgroundPosition="center";
  contenedor.style.backgroundRepeat="no-repeat";
  let overlayCometas=document.getElementById("cometasOverlay");
  if(!overlayCometas){ overlayCometas=document.createElement("div"); overlayCometas.id="cometasOverlay"; }
  contenedor.appendChild(overlayCometas);
  const fondoMundo=await texturaMundo();
  const globo=Globe()(contenedor)
    .backgroundColor("rgba(0,0,0,0)")
    // OJO: antes usábamos .backgroundImageUrl() de globe.gl para esto, pero esa función mete la
    // imagen como textura de la escena WebGL (scene.background de three.js), y ahí el pipeline de
    // color del renderer (gestión de espacio de color / tone mapping) puede desaturar o aclarar
    // los colores respecto al PNG original — eso era el "se ve lavado". Acá la ponemos directo
    // como CSS background del contenedor, detrás del canvas (que queda transparente por el
    // backgroundColor de arriba): así el navegador la pinta tal cual, sin pasar por WebGL, 100%
    // fiel al archivo original.
    .globeImageUrl(fondoMundo)   // el mapa YA viene pintado en la textura de la esfera (ver texturaMundo) — nada de polígonos 3D flotando encima
    .showGlobe(true)
    .showAtmosphere(true)
    .atmosphereColor("#ff8fb1")
    .atmosphereAltitude(0.22)
    .arcsTransitionDuration(0)  // apaga el fundido in/out por defecto (1000ms) de globe.gl al agregar/quitar
                                // datos de arcos: sin esto competía con la animación del dash de abajo y
                                // el arco se veía "aparecer/cortarse" antes de completar su recorrido.
    .htmlElementsData([])       // se llena más abajo, después de calcular el reparto en pantalla
    .htmlLat(d=>d._lat)
    .htmlLng(d=>d._lng)
    .htmlAltitude(0.02)
    .htmlElement(d=>crearPinMiembro(d));
  globo.globeMaterial().color.set("#ffffff"); // blanco para no destiñir los colores ya horneados en la textura
  globo.globeMaterial().emissive.set("#1a0e22");
  globo.globeMaterial().shininess=4;
  globo.controls().autoRotate=false;
  globo.controls().enableZoom=true; // habilita pinch-to-zoom (touch) y scroll (mouse) de fábrica
  // Sin esto, cada rueda del mouse / gesto de pinch mueve la cámara en saltos discretos (se siente
  // "a trompicones"). Con damping, three.js suaviza cada movimiento con inercia y easing en vez de
  // aplicarlo de golpe — el globo internamente ya llama a controls.update() en cada frame de su
  // loop de render, así que basta con activarlo acá para que el rotar/zoom se sienta fluido.
  globo.controls().enableDamping=true;
  // dampingFactor sube de 0.12 a 0.22: esto es lo que controla qué tan rápido la cámara "alcanza"
  // el objetivo después de cada scroll/pellizco (no cuánto se mueve — eso es zoomSpeed, abajo). Con
  // 0.12 tardaba varios frames en reaccionar y se sentía pegado/lento, sobre todo con zoomSpeed ya
  // bajo. Con 0.22 reacciona bastante más al toque, sin perder el suavizado (0=sin inercia en
  // absoluto y se siente "a trompicones", 1=instantáneo sin transición).
  globo.controls().dampingFactor=0.22;
  // zoomSpeed es lineal: 0.20 (antes 0.35) significa que hacen falta bastantes más scrolls/pellizcos
  // para llegar al mismo nivel de zoom, sin tocar el tamaño máximo/mínimo al que se puede llegar.
  globo.controls().zoomSpeed=0.20;
  globo.controls().rotateSpeed=0.6;
  // Cap del pixel ratio: en celulares de gama alta (DPR 3-4) forzar a WebGL a renderizar a esa
  // densidad completa en cada frame de arrastre/zoom es lo que más pesa y se siente "trabado" — se
  // limita a 2, que ya se ve nítido, y baja bastante la carga en cada interacción.
  try{ globo.renderer().setPixelRatio(Math.min(window.devicePixelRatio||1, 3)); }catch(e){}
  // Filtro anisotrópico: sin esto, la textura del mapa se ve borrosa/pixelada cuando se la mira en
  // ángulo (que es la mayor parte de la esfera, salvo el centro exacto de la vista) — es la causa
  // más común de que un globo texturizado se vea "de menor calidad" de lo que realmente es.
  try{
    const maxAniso=globo.renderer().capabilities.getMaxAnisotropy();
    if(globo.globeMaterial().map) globo.globeMaterial().map.anisotropy=maxAniso;
  }catch(e){}
  globo.pointOfView({lat:15,lng:-80,altitude:2.4},0); // esta es la vista "100%" de referencia
  globoInstancia=globo;
  const ajustarTamano=()=>{ globo.width(contenedor.clientWidth); globo.height(contenedor.clientHeight); };
  ajustarTamano();
  // Ya no hace falta esperar a que la cámara/controles terminen su primer frame: la agrupación
  // ahora es 100% distancia geográfica (lat/lng), sin ninguna llamada a getScreenCoords() ni
  // dependencia del estado del render — es instantánea y no cambia según cuándo se la llame.
  const grupos=agruparPorProximidad(miembrosConUbicacion());
  const datos=repartirEnPantalla(grupos);
  globo.htmlElementsData(datos);
  // Para acá, htmlElementsData ya corrió crearPinMiembro para cada entrada de "datos" (el digest
  // de globe.gl crea los objetos en la misma llamada), así que todas tienen ._pinEl seteado.
  iniciarSeparacionPines(datos);
  const ALTITUD_REF=2.4, ESCALA_MIN=0.6, ESCALA_MAX=2.8;
  let rafPendiente=false;
  // Antes: factor = altitud/ALTITUD_REF — eso significa que al hacer zoom IN (menor altitud) el
  // factor bajaba y las fotos se hacían CHIQUITAS justo cuando el usuario se acerca para ver mejor
  // (al revés de lo que se necesita). Se invierte: mientras más cerca la cámara, MÁS grande la
  // foto (hasta el tope ESCALA_MAX), y mientras más lejos, más chica (hasta el piso ESCALA_MIN)
  // para no saturar la pantalla cuando se ve todo el globo de lejos.
  const compensarEscala=()=>{
    rafPendiente=false;
    const alt=Math.max(globo.pointOfView().altitude, 0.05);
    let factor=ALTITUD_REF/alt;
    factor=Math.min(Math.max(factor, ESCALA_MIN), ESCALA_MAX);
    contenedor.style.setProperty("--zoom-scale", factor.toFixed(3));
  };
  globo.controls().addEventListener("change", ()=>{ if(!rafPendiente){ rafPendiente=true; requestAnimationFrame(compensarEscala); } });
  compensarEscala();
  window.addEventListener("resize", ()=>{ if(!document.getElementById("viewMundo").classList.contains("hidden")) ajustarTamano(); });
  iniciarArcosAleatorios(globo, datos);
  iniciarCometas(overlayCometas);
}
// Tap corto = la cámara enfoca y se acerca un poco a ese miembro. Mantener presionado (≈480ms) =
// abre su tarjeta completa (el mismo modal de perfil que ya existe en Miembros).
function crearPinMiembro(m){
  // OJO — este wrapper es el que le entregamos a globe.gl, y ES EL QUE globe.gl (vía el
  // CSS2DRenderer de three.js, por debajo) reposiciona en cada frame pisando directamente su
  // style.transform inline (para centrarlo en el pixel de pantalla que le toca según _lat/_lng).
  // Un estilo inline siempre gana por encima de cualquier regla CSS de clase — así que CUALQUIER
  // transform que pongamos accá (incluido nuestro offset de desagrupamiento) se pierde en el
  // siguiente frame. Por eso este wrapper se queda sin transform propio, vacío, invisible
  // (sin tamaño ni estilo), y el offset real vive en un HIJO adentro, que three.js jamás toca.
  // Esto es lo que causaba "solo se ve uno" en grupos de 2+ personas: todos compartían el mismo
  // _lat/_lng, entonces todos terminaban con el offset pisado y apilados en el mismo pixel exacto.
  const wrap=document.createElement("div");
  wrap.className="mundo-pin-wrap";
  const el=document.createElement("div");
  el.className="mundo-avatar-pin";
  // Arranca en PASO_MIN (separación mínima pedida) — iniciarSeparacionPines la va abriendo lento
  // hasta _pasoTarget después de esto, actualizando estas mismas variables en vivo.
  el.style.setProperty("--off-x", ((m._offUnitX||0)*PASO_MIN)+"px");
  el.style.setProperty("--off-y", ((m._offUnitY||0)*PASO_MIN)+"px");
  el.innerHTML=`<img src="${escAttr(m.avatarUrl||LOGO_DEFAULT)}" alt="" draggable="false"><div class="mundo-avatar-tip">${escHtml(m.nombre||"")}${m.ciudadResuelta?(" · "+escHtml(m.ciudadResuelta)):""}</div>`;
  wrap.appendChild(el);
  m._pinEl=el; // referencia para poder animar --off-x/--off-y después (ver iniciarSeparacionPines)
  let holdTimer=null, mantuvo=false;
  // Dos fixes clave para que el tap funcione siempre:
  // 1) pointer-events:auto explícito en el CSS del pin — Globe.gl envuelve los htmlElement en un
  //    wrapper con pointer-events:none (para dejar pasar el drag del globo por las zonas vacías);
  //    como pointer-events se hereda, sin declararlo explícito el pin heredaba "none" y quedaba
  //    invisible al tacto/click aunque se viera perfecto.
  // 2) stopPropagation en el pointerdown/up — evita que el toque le llegue también a los controles
  //    de cámara (OrbitControls) del globo, que si lo capturan, el pointerup ya no llega al pin.
  el.addEventListener("pointerdown", (e)=>{
    e.stopPropagation();
    mantuvo=false; el.classList.add("pressing");
    holdTimer=setTimeout(()=>{ mantuvo=true; el.classList.remove("pressing"); openMemberModal(m.id); },480);
  });
  el.addEventListener("pointerup", (e)=>{
    e.stopPropagation();
    clearTimeout(holdTimer); el.classList.remove("pressing");
    if(!mantuvo && globoInstancia){ trackUI("interaccionMapa"); globoInstancia.pointOfView({lat:m._lat, lng:m._lng, altitude:0.55}, 1200); }
  });
  el.addEventListener("pointercancel", (e)=>{ e.stopPropagation(); clearTimeout(holdTimer); el.classList.remove("pressing"); });
  el.addEventListener("pointerleave", (e)=>{ e.stopPropagation(); clearTimeout(holdTimer); el.classList.remove("pressing"); });
  el.addEventListener("click", (e)=>{ e.stopPropagation(); }); // por si el navegador dispara click fantasma tras el pointerup
  return wrap;
}
// Analítica de búsqueda (v16): cuenta USOS de la herramienta de búsqueda, no cada tecla — solo
// dispara trackUI() en la transición de "vacío" a "algo escrito" (y se resetea al volver a vaciar
// el campo), así una sola búsqueda de varias letras cuenta como 1 uso, no como N usos.
const _searchTrackState = {};
function trackSearchUso(clave, valor){
  const vacio = !String(valor||"").trim();
  if(vacio){ _searchTrackState[clave]=false; return; }
  if(!_searchTrackState[clave]){ _searchTrackState[clave]=true; trackUI(clave); }
}
document.getElementById("searchMundo").addEventListener("input", debounce(e=>{
  trackSearchUso("buscarMundo", e.target.value);
  const f=normalizar(e.target.value.trim());
  const cont=document.getElementById("mundoResultados");
  if(!f){ cont.classList.add("hidden"); cont.innerHTML=""; return; }
  const resultados=miembrosConUbicacion().filter(m=>normalizar((m.nombre||"")+" "+apodosDe_(m)+" "+(m.ciudadResuelta||"")).includes(f)).slice(0,8);
  cont.classList.remove("hidden");
  cont.innerHTML=resultados.length?resultados.map(m=>`<div class="mundo-resultado-item" data-id="${escAttr(m.id)}">${avatarImgTag(m)}<div><div class="mr-name">${escHtml(m.nombre||"")}</div><div class="mr-city">${escHtml(m.ciudadResuelta||"")}</div></div></div>`).join(""):`<div class="mundo-resultado-item"><div class="mr-name">Sin resultados</div></div>`;
  bindAvatarFallbacks();
  cont.querySelectorAll("[data-id]").forEach(item=>item.onclick=()=>{
    const m=DB.miembros.find(x=>String(x.id)===String(item.dataset.id));
    if(m && globoInstancia) globoInstancia.pointOfView({lat:Number(m.lat), lng:Number(m.lng), altitude:0.55}, 1600);
    cont.classList.add("hidden");
    document.getElementById("searchMundo").value=m?m.nombre:"";
  });
}, 120));
