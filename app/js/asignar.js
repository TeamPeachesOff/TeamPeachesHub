/* ---------- Parecido de texto (para detectar automáticamente quién entregó) ----------
   Coeficiente de Dice sobre bigramas: tolera errores de tipeo, mayúsculas/acentos, y nombres
   escritos distinto a como aparecen en el perfil (ej. "cami uwu 888" vs "CamiUwU888"). Se compara
   contra usuarioSmule (lo más común en las entregas) y contra nombre. Umbral por defecto: 75% (bajado de 80% -- el 80% era muy estricto para gamertags
   cortos con algún tipito de tipeo). */
function normalizarTexto_(s){ return String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]/g,"").trim(); }
function bigramas_(s){ if(s.length<2) return [s]; const out=[]; for(let i=0;i<s.length-1;i++) out.push(s.substring(i,i+2)); return out; }
function similitud_(a,b){
  const ta=normalizarTexto_(a), tb=normalizarTexto_(b);
  if(!ta||!tb) return 0;
  if(ta===tb) return 1;
  const ba=bigramas_(ta), bb=bigramas_(tb).slice();
  const total=ba.length+bb.length;   // FIX: se calcula ANTES de gastar bb con splice; antes el divisor se encogía y el puntaje se inflaba (incluso >100%)
  let interseccion=0;
  ba.forEach(bg=>{ const idx=bb.indexOf(bg); if(idx!==-1){ interseccion++; bb.splice(idx,1); } });
  return (2*interseccion)/total;
}
// Separa "Cami, Cazador y Wagner" / "Cami-Wagner-Fell" / '"Wagner FellFaby"' en tokens candidatos.
function separarNombresTexto_(texto){
  return String(texto||"").replace(/["""]/g,"")
    .split(/\s*(?:,|\/|;|\n|\s+y\s+|\s+e\s+|&|\s+-\s+|-)\s*/i)
    .map(s=>s.trim()).filter(Boolean);
}
/* ---------- Detección de personas en el texto de una entrega ----------
   Busca, en este orden de confianza: user de Smule, apodos y asignaciones anteriores, otras redes y nombre.
   Si dos personas empatan, no asigna (mejor a mano que mal). */
function claveNombre_(s){ return String(s||"").normalize("NFKD").replace(/\p{M}/gu,"").toLowerCase().replace(/[^\p{L}\p{N}]/gu,""); }
function userDeRed_(v){
  let s=String(v||"").trim();
  if(/\.(com|me|gg|be)\/|^https?:/i.test(s)) s=s.split(/[?#]/)[0].replace(/\/+$/,"").split("/").pop();
  return s.replace(/^@/,"");
}
let indiceNombres_=null;
function crearIndiceNombres_(){
  const idx=new Map();   // clave -> {p: prioridad, ids}
  const meter=(texto,id,p)=>{
    const k=claveNombre_(texto); if(k.length<2) return;
    const sinNum=k.replace(/\d+$/,"");
    [[k,p],[sinNum.length>=5&&sinNum!==k?sinNum:"",p-0.5]].forEach(([c,pr])=>{
      if(!c) return; const a=idx.get(c);
      if(!a||pr>a.p) idx.set(c,{p:pr,ids:new Set([id])}); else if(pr===a.p) a.ids.add(id);
    });
  };
  const todos=[...(DB.miembros||[]),...(DB.bote||[])];
  todos.forEach(m=>{
    const id=String(m.id); if(/^SIN-ID/.test(id)) return;
    meter(userDeRed_(m.usuarioSmule),id,5);
    apodosDe_(m).split(/[,;\/|\n]+/).forEach(a=>meter(a,id,4));
    [m.usuarioInstagram,m.usuarioBandlab,m.usuarioYoutube,m.usuarioDiscord].forEach(u=>meter(userDeRed_(u).replace(/#\d+$/,""),id,3));
    meter(m.nombre,id,3);
  });
  // aprende de lo ya asignado: un solo nombre escrito y una sola persona
  const validos=new Set(todos.map(m=>String(m.id)));
  (DB.entregas||[]).forEach(e=>{
    const ids=idsDeEntrega_(e), t=String(e.nombreUsuario||"").trim();
    if(ids.length===1&&validos.has(ids[0])&&!/[\s,;\/&+|]/.test(t)) meter(t,ids[0],2);
  });
  return idx;
}
function idExacto_(clave){ const a=indiceNombres_.get(clave); return a&&a.ids.size===1?[...a.ids][0]:null; }
function idParecido_(clave){
  if(clave.length<6) return null;   // nombres cortos: solo exactos
  const mejor=new Map();
  indiceNombres_.forEach((a,k)=>{
    if(a.ids.size!==1||k.length<5) return;
    let sc=similitud_(clave,k);
    // el nombre completo va dentro de lo escrito, ej. "soyfulanito"
    if(clave.includes(k)&&k.length/clave.length>=0.6) sc=Math.max(sc,0.85);
    const id=[...a.ids][0]; if(sc>(mejor.get(id)||0)) mejor.set(id,sc);
  });
  const [x,y]=[...mejor].sort((m,n)=>n[1]-m[1]);
  return x&&x[1]>=0.8&&(!y||x[1]-y[1]>=0.1)?x[0]:null;
}
// Devuelve {ids, sobran}: personas detectadas y pedazos del texto que no se reconocieron.
function analizarNombres_(texto){
  indiceNombres_=indiceNombres_||crearIndiceNombres_();
  const ids=new Set(), sobran=[], seguros=new Set(), parecidos=new Set();
  String(texto||"").normalize("NFKC").split(/\s*(?:[,;\/|&+•·\n]|\s-\s|\s(?:y|e|and|con|ft\.?|feat\.?|x|vs)\s)\s*/i).forEach(trozo=>{
    const pal=trozo.split(/\s+/).flatMap(p=>{
      const partes=p.split("-").filter(Boolean);   // "Cami-Wagner": se separa solo si cada parte es alguien
      return partes.length>1&&!idExacto_(claveNombre_(p))&&partes.every(q=>idExacto_(claveNombre_(q)))?partes:[p];
    }).map(p=>p.replace(/^@/,"")).filter(p=>claveNombre_(p));
    let i=0, resto=[];
    const soltar=()=>{
      if(!resto.length) return;
      const junto=idParecido_(claveNombre_(resto.join("")));
      if(junto){ ids.add(junto); parecidos.add(junto); }
      else resto.forEach(p=>{
        const id=idParecido_(claveNombre_(p)); if(id){ ids.add(id); parecidos.add(id); } else sobran.push(p);
      });
      resto=[];
    };
    while(i<pal.length){
      let n=Math.min(4,pal.length-i), id=null;
      for(;n>0;n--){ id=idExacto_(claveNombre_(pal.slice(i,i+n).join(""))); if(id) break; }
      if(id){ soltar(); ids.add(id); seguros.add(id); i+=n; } else resto.push(pal[i++]);
    }
    soltar();
  });
  return {ids:[...ids], sobran, dudosos:[...parecidos].filter(id=>!seguros.has(id))};
}
function detectarMiembrosEnTexto_(texto){ return analizarNombres_(texto).ids; }
// Sin dueño = no apunta a ninguna persona que exista (aunque guarde un id viejo).
function sinDueno_(e){ return !miembrosDeEntrega_(e).length; }
function idRoto_(id){ return /^SIN-ID/.test(id)||!miembroPorId_(id); }
function porReparar_(e){ return sinDueno_(e)||idsDeEntrega_(e).some(idRoto_); }
// ", " con espacio: así Sheets no convierte «13,8» en el número 13.8
function unirIds_(ids){
  if(ids.some(id=>/^SIN-ID/.test(id))){ toast("Hay un miembro sin id en la hoja Miembros: ponle uno antes de asignarlo"); throw new Error("miembro sin id"); }
  return ids.join(", ");
}
// Compartido por los dos botones: muestra qué va a asignar antes de guardar. Nunca borra ids guardados.
async function autoAsignar_(entregas){
  if(!(DB.miembros||[]).length){ toast("Todavía no cargan los miembros"); return null; }
  indiceNombres_=null;
  const asignaciones=[], vista=[], dudosas=[]; let sinDetectar=0, parciales=0;
  entregas.filter(porReparar_).forEach(e=>{
    const r=analizarNombres_(e.nombreUsuario);
    if(!r.ids.length){ sinDetectar++; return; }
    // DAT-004: un nombre solo «parecido» no se asigna; la entrega queda sin dueño para elegir a mano
    if(r.dudosos.length){ dudosas.push(`${e.nombreUsuario} → ¿${r.dudosos.map(id=>miembroPorId_(id).nombre).join(" + ")}?`); return; }
    if(r.sobran.length) parciales++;
    // los ids rotos solo se quitan si se reconocieron todos los nombres
    const viejos=idsDeEntrega_(e).filter(id=>!r.sobran.length?!idRoto_(id):true);
    const nuevos=[...new Set([...viejos,...r.ids])];
    if(nuevos.join()===idsDeEntrega_(e).join()){ sinDetectar++; return; }
    asignaciones.push({id:e.id, idMiembro:nuevos.join(", ")});
    vista.push(`${e.nombreUsuario} → ${r.ids.map(id=>miembroPorId_(id).nombre).join(" + ")}`);
  });
  indiceNombres_=null;
  const porElegir=dudosas.length?`${dudosas.length} dudosa(s), elígelas a mano con 👤 Asignar: ${dudosas.slice(0,10).join("  |  ")}${dudosas.length>10?`  |  …y ${dudosas.length-10} más`:""}.`:"";
  if(!asignaciones.length){ toast(porElegir||(sinDetectar?"No reconocí a nadie, asígnalas a mano":"No hay entregas sin asignar 🎉")); return porElegir||null; }
  const muestra=vista.slice(0,25).join("  |  ")+(vista.length>25?`  |  …y ${vista.length-25} más`:"");
  if(!await confirmarAccion(`Voy a asignar ${asignaciones.length} (${parciales} con algún nombre sin reconocer, ${sinDetectar} sin detectar): ${muestra}. ${porElegir} ¿Guardar?`)) return null;
  const r=await apiPost({action:"asignarEntregas", asignaciones}, "Asignando automáticamente...");
  if(!r.ok){ toast("Error: "+(r.error||"")); return null; }
  const msg=`✅ ${asignaciones.length} asignada(s), ${parciales} incompletas, ${sinDetectar} sin detectar${dudosas.length?`, ${dudosas.length} dudosa(s) por elegir a mano`:""}.`;
  toast(msg); await cargarDatos(); return msg;
}

/* ---------- 🗒️ Pasar Lista ---------- */
let pasarListaAbiertas_ = new Set(); // ids de actividad expandidas, para no perder el estado al re-renderizar
function abrirPasarLista(){ renderPasarLista(); document.getElementById("pasarListaMsg").textContent=""; openModal("pasarListaModal"); }
document.getElementById("pasarListaBtn").onclick=abrirPasarLista;

function renderPasarLista(){
  const vacias=DB.entregas.filter(e=>!idsDeEntrega_(e).length).length;
  const sinId=(DB.miembros||[]).filter(m=>/^SIN-ID/.test(m.id)).map(m=>m.nombre);
  const rotas=DB.entregas.filter(e=>idsDeEntrega_(e).some(idRoto_)).length;
  document.getElementById("pasarListaMsg").textContent=(sinId.length?`⚠️ ${sinId.length} miembro(s) sin id propio en la hoja Miembros (ponles uno primero): ${sinId.join(", ")}. `:"")+`Revisión de ${DB.entregas.length} entregas: ${vacias} sin asignación, ${rotas} con algún id roto.`;
  const entregasPorActividad=new Map();
  DB.entregas.forEach(e=>{ const k=String(e.idActividad); if(!entregasPorActividad.has(k)) entregasPorActividad.set(k,[]); entregasPorActividad.get(k).push(e); });
  const actividadesConEntregas = DB.actividades.filter(a=>(entregasPorActividad.get(String(a.id))||[]).length)
    .slice().sort((a,b)=>compararFechaCantoFirst(a,b,"fechaFin"));
  const cont=document.getElementById("pasarListaBody");
  if(!actividadesConEntregas.length){ cont.innerHTML=`<div class="empty-state">Todavía no hay entregas registradas.</div>`; return; }
  cont.innerHTML = actividadesConEntregas.map(a=>{
    const entregas = entregasPorActividad.get(String(a.id))||[];
    const sinAsignar = entregas.filter(sinDueno_).length;
    const abierta = pasarListaAbiertas_.has(String(a.id));
    return `<div class="pl-act-card">
      <div class="pl-act-head" data-pl-toggle="${escAttr(a.id)}">
        <div>
          <div class="pl-act-titulo">${escHtml(a.titulo||"")}</div>
          <div class="pl-act-sub">${entregas.length} entrega(s) · ${sinAsignar} sin asignar</div>
        </div>
        <div class="pl-chevron ${abierta?"on":""}">▾</div>
      </div>
      <div class="pl-act-body ${abierta?"open":""}">
        ${entregas.map(e=>{
          const ids=idsDeEntrega_(e);
          const nombresAsignados = ids.map(id=>{ const m=miembroPorId_(id); return m?(m.nombre+(esDelBote_(id)?" (El Bote)":"")):null; }).filter(Boolean);
          return `<div class="pl-entrega-row">
            <div class="pl-entrega-info">
              <div class="pl-entrega-nombre">${escHtml(e.nombreUsuario||"")}</div>
              <div class="pl-entrega-detalle">${escHtml(e.detalleEntrega||"")}</div>
              <div class="pl-entrega-asignados">${nombresAsignados.length?("✅ "+nombresAsignados.map(escHtml).join(", ")):"⚠️ Sin asignar"}</div>
            </div>
            <div class="pl-entrega-btns">
              ${e.linkGrabacion?`<button type="button" class="btn-small btn-family" data-pl-abrir="${escAttr(e.linkGrabacion)}">🔗 Abrir</button>`:""}
              <button type="button" class="btn-small btn-admin" data-pl-asignar="${escAttr(e.id)}">👤 Asignar</button>
            </div>
          </div>`;
        }).join("")}
      </div>
    </div>`;
  }).join("");
  cont.querySelectorAll("[data-pl-toggle]").forEach(head=>{
    head.onclick=()=>{ const id=head.dataset.plToggle; if(pasarListaAbiertas_.has(id)) pasarListaAbiertas_.delete(id); else pasarListaAbiertas_.add(id); renderPasarLista(); };
  });
  cont.querySelectorAll("[data-pl-abrir]").forEach(btn=>btn.onclick=e=>{ e.stopPropagation(); window.open(btn.dataset.plAbrir,"_blank","noopener"); });
  cont.querySelectorAll("[data-pl-asignar]").forEach(btn=>btn.onclick=e=>{ e.stopPropagation(); abrirAsignarMiembros(btn.dataset.plAsignar); });
}

// v24: antes esto le sumaba una falta a TODOS los que no aparecían asignados de una sola pasada,
// con solo un confirm() genérico -- si alguien había justificado la falta (permiso, enfermedad,
// etc.) no había forma de sacarlo de la lista antes de aplicar, y quedaba con una falta injusta
// hasta que alguien se acordara de resetearla a mano. Ahora se abre un checklist con TODOS los
// que faltan, todos premarcados (para no cambiar el flujo rápido de siempre: revisar y confirmar),
// pero cada uno se puede desmarcar antes de aplicar. Solo se les pone falta a los que queden
// marcados al momento de tocar "Confirmar faltas".
let faltantesActividadActual_ = null;
let faltantesSeleccionados_ = new Set();
let faltantesForzados_ = new Set(), faltantesExentosAbierto_ = false;   // exentos marcados a mano (sí reciben falta)
function ponerFaltaALosQueFaltan_(idActividad){
  return ponerFaltaMulti_([idActividad]);
}
// Generaliza el flujo a 1..N actividades: presente = tiene entrega en CUALQUIERA de las elegidas.
// Entra a la lista de faltantes quien tenga el rol (canto/doblaje) de al menos una actividad elegida
// y no esté en ninguna; actividades sin categoría incluyen a todo el team.
function ponerFaltaMulti_(idsActividades){
  const acts = idsActividades.map(id=>DB.actividades.find(x=>String(x.id)===String(id))).filter(Boolean);
  if(!acts.length) return;
  faltantesActividadActual_ = { idActividad: acts.map(a=>a.id).join(","), ids: acts.map(a=>String(a.id)), titulo: acts.map(a=>a.titulo||"").join(" + ") };
  const r=calcFaltantes_();
  faltantesForzados_=new Set(); faltantesExentosAbierto_=false;
  if(!r.pendientes.length && !r.conPrevia.length && !r.exentos.length){ toast(r.justificados.length ? `Nadie falta 🎉 (${r.justificados.length} justificado(s) quedaron exentos 🛡️)` : "Nadie falta: todos tienen una entrega asignada 🎉"); return; }
  pintarFaltantes_(true);
  openModal("faltantesModal");
}
/* ----- Una sola falta por actividad, y reversible -----
   Cada falta del lote queda en el historial con el motivo «Sin entrega en: <actividad(es)>». Con eso, si se vuelve a pasar lista de
   una (o varias) de esas actividades, quien ya tiene una falta registrada de ellas NO vuelve a sumar: sale como «ya tiene falta»
   y en vez del check aparece «Quitar falta», que borra ese registro del historial (el backend revierte el conteo). */
const FALTA_MOTIVO_RE_ = /^\s*Sin entrega en:\s*/i;
function faltaTitulosDeMotivo_(motivo){
  const t=String(motivo||""); if(!FALTA_MOTIVO_RE_.test(t)) return [];
  const resto=t.replace(FALTA_MOTIVO_RE_,"").trim();
  return [resto,...resto.split(/\s+\+\s+/)].map(normalizarTexto_).filter(Boolean);
}
function faltasPreviasDe_(titulos){            // Map idMiembro -> registros de falta que tocan alguna de esas actividades
  const sel=new Set(titulos.map(normalizarTexto_).filter(Boolean)), map=new Map();
  (DB.historialCastigos||[]).forEach(x=>{
    if(String(x.tipo)!=="falta") return;
    if(!faltaTitulosDeMotivo_(x.motivo).some(t=>sel.has(t))) return;
    const k=String(x.idMiembro); if(!map.has(k)) map.set(k,[]); map.get(k).push(x);
  });
  return map;
}
function calcFaltantes_(){
  const f=faltantesActividadActual_;
  const acts=f.ids.map(id=>DB.actividades.find(x=>String(x.id)===String(id))).filter(Boolean);
  const idSet=new Set(acts.map(a=>String(a.id)));
  const asignados=new Set();
  DB.entregas.filter(e=>idSet.has(String(e.idActividad))).forEach(e=>idsDeEntrega_(e).forEach(id=>asignados.add(String(id))));
  const cats=acts.map(a=>a.categoria==="canto"||a.categoria==="doblaje"?a.categoria:null);
  const previas=faltasPreviasDe_(acts.map(a=>a.titulo||""));
  const orden=(a,b)=>(a.nombre||"").localeCompare(b.nombre||"");
  const justificados=[];   // con justificación vigente: exentos de la falta de Pasar Lista
  const exentos=[];        // staff y justificados sin entrega: no llevan falta salvo que se marquen a mano
  const pendientes=(DB.miembros||[]).filter(m=>{
    if(!m.nombre || asignados.has(String(m.id)) || previas.has(String(m.id))) return false;
    if(!cats.some(c=> c===null || (c==="canto"?esTrue(m.canto):esTrue(m.doblaje)))) return false;
    if(esTrue(m.staff)){ exentos.push({m,motivo:"Staff"}); return false; }
    if(estaJustificado_(m)){ justificados.push(m); exentos.push({m,motivo:"Justificado"}); return false; }
    return true;
  }).sort(orden);
  justificados.sort(orden);
  const conPrevia=(DB.miembros||[]).filter(m=>m.nombre && previas.has(String(m.id))).sort(orden);
  exentos.sort((a,b)=>orden(a.m,b.m));
  return { pendientes, conPrevia, previas, justificados, exentos };
}
function pintarFaltantes_(reset){
  const r=calcFaltantes_(), f=faltantesActividadActual_;
  const ids=new Set(r.pendientes.map(m=>String(m.id)));
  const idsEx=new Set(r.exentos.map(x=>String(x.m.id)));
  faltantesForzados_=new Set([...faltantesForzados_].filter(id=>idsEx.has(id)));
  faltantesSeleccionados_ = reset ? ids : new Set([...faltantesSeleccionados_].filter(id=>ids.has(id)||faltantesForzados_.has(id)));
  const titulos=f.ids.map(id=>DB.actividades.find(x=>String(x.id)===String(id))).filter(Boolean).map(a=>a.titulo||"");
  document.getElementById("faltantesInfo").innerHTML=`<div style="text-align:center;line-height:1.5;">
    ${titulos.map(t=>`<div style="font-weight:800;color:var(--text);">${escHtml(t)}</div>`).join("")}
    <div style="margin-top:12px;font-weight:900;font-size:15px;color:var(--peach-1);">Registro de faltas</div>
    <div>No entregaron: <b>${r.pendientes.length}</b></div>
    <div>Justificados: <b>${r.justificados.length}</b></div>
    ${r.conPrevia.length?`<div>Ya tenían falta: <b>${r.conPrevia.length}</b></div>`:""}</div>`;
  renderFaltantesLista_(r.pendientes, r.conPrevia.map(m=>({m, regs:r.previas.get(String(m.id))})), r.exentos);
  const hay=r.pendientes.length>0||r.exentos.length>0;
  const tb=document.getElementById("faltantesTodosBtn"); tb.textContent="Desmarcar todos"; tb.disabled=!hay; tb.style.opacity=hay?"":".45";
  const cb=document.getElementById("faltantesConfirmarBtn"); cb.disabled=!hay; cb.style.opacity=hay?"":".45";
}
function _ponerFaltaLegacy_(idActividad){
  const a = DB.actividades.find(x=>String(x.id)===String(idActividad));
  if(!a) return;
  const entregas = DB.entregas.filter(e=>String(e.idActividad)===String(idActividad));
  const asignadosIds = new Set();
  entregas.forEach(e=>idsDeEntrega_(e).forEach(id=>asignadosIds.add(String(id))));
  // FIX: antes se comparaba contra TODOS los miembros del team, sin importar la categoría de la
  // actividad -- una actividad de "canto" terminaba poniéndole falta también a quienes solo hacen
  // doblaje (y nunca iban a entregar eso), y viceversa. Ahora, si la actividad tiene categoría
  // "canto" o "doblaje", solo entran a la lista los miembros marcados con esa categoría en true;
  // si la actividad no tiene categoría definida, se mantiene el comportamiento anterior (todo el
  // team) para no romper actividades viejas sin ese dato.
  const categoriaActividad = a.categoria === "canto" || a.categoria === "doblaje" ? a.categoria : null;
  const faltantes = (DB.miembros||[]).filter(m=>{
    if(!m.nombre || asignadosIds.has(String(m.id))) return false;
    if(categoriaActividad==="canto") return esTrue(m.canto);
    if(categoriaActividad==="doblaje") return esTrue(m.doblaje);
    return true;
  }).slice().sort((a,b)=>(a.nombre||"").localeCompare(b.nombre||""));
  if(!faltantes.length){ toast("Nadie falta: todos los miembros ya tienen una entrega asignada 🎉"); return; }
  faltantesActividadActual_ = { idActividad, titulo: a.titulo||"" };
  faltantesSeleccionados_ = new Set(faltantes.map(m=>String(m.id))); // premarcados por defecto
  document.getElementById("faltantesInfo").textContent = `${faltantes.length} miembro(s) sin entrega en "${a.titulo||""}". Desmarcá a quien ya justificó antes de confirmar.`;
  renderFaltantesLista_(faltantes);
  document.getElementById("faltantesTodosBtn").textContent = "Desmarcar todos";
  openModal("faltantesModal");
}
function renderFaltantesLista_(faltantes, conPrevia, exentos){
  conPrevia = conPrevia||[]; exentos = exentos||[];
  const cont=document.getElementById("faltantesLista");
  const badges=m=>`<div class="badges-row">
        ${esTrue(m.canto)?`<span class="badge badge-canto">${rolIco_("canto")} Canto</span>`:""}
        ${esTrue(m.doblaje)?`<span class="badge badge-doblaje">${rolIco_("doblaje")} Doblaje</span>`:""}
      </div>`;
  let h = faltantes.map(m=>`<label class="member-row" style="cursor:pointer;">
    ${avatarImgTag(m)}
    <div class="m-info" style="flex:1;">
      <div class="m-name">${escHtml(m.nombre||"")}</div>
      ${badges(m)}
    </div>
    <input type="checkbox" data-faltante="${escAttr(m.id)}" ${faltantesSeleccionados_.has(String(m.id))?"checked":""} style="width:20px;height:20px;flex-shrink:0;accent-color:var(--peach-2);">
  </label>`).join("");
  if(conPrevia.length){
    h += `<div style="font-size:12px;font-weight:800;color:var(--text-dim);margin:10px 2px 2px;">📉 Ya tienen falta de esta actividad (${conPrevia.length})</div>`;
    h += conPrevia.map(({m,regs})=>`<div class="member-row" style="opacity:.95;">
      ${avatarImgTag(m)}
      <div class="m-info" style="flex:1;">
        <div class="m-name">${escHtml(m.nombre||"")}</div>
        <div style="font-size:11.5px;color:var(--text-dim);">Falta ya registrada${regs&&regs[0]&&regs[0].fecha?` · ${escHtml(fmtFechaHC_(regs[0].fecha))}`:""}</div>
      </div>
      <button type="button" class="btn-small btn-danger" data-quitar-falta="${escAttr(m.id)}" style="flex-shrink:0;padding:7px 12px;">Quitar falta</button>
    </div>`).join("");
  }
  if(exentos.length){
    h += `<button type="button" data-exentos-ver aria-expanded="${faltantesExentosAbierto_}" style="display:block;width:100%;text-align:center;background:none;border:0;padding:12px 0;font-weight:800;color:var(--text-dim);cursor:pointer;">--- Exentos (${exentos.length}) ---</button>
    <div data-exentos style="display:${faltantesExentosAbierto_?"flex":"none"};flex-direction:column;gap:6px;">${exentos.map(({m,motivo})=>`<label class="member-row" style="cursor:pointer;">
      ${avatarImgTag(m)}
      <div class="m-info" style="flex:1;"><div class="m-name">${escHtml(m.nombre||"")}</div>
        <div style="font-size:11.5px;color:var(--text-dim);">${motivo}</div></div>
      <input type="checkbox" data-exento="${escAttr(m.id)}" ${faltantesForzados_.has(String(m.id))?"checked":""} style="width:20px;height:20px;flex-shrink:0;accent-color:var(--peach-2);">
    </label>`).join("")}</div>`;
  }
  cont.innerHTML = h;
  const ver=cont.querySelector("[data-exentos-ver]");
  if(ver) ver.onclick=()=>{ faltantesExentosAbierto_=!faltantesExentosAbierto_; ver.setAttribute("aria-expanded",String(faltantesExentosAbierto_)); cont.querySelector("[data-exentos]").style.display=faltantesExentosAbierto_?"flex":"none"; };
  cont.querySelectorAll("[data-exento]").forEach(chk=>chk.onchange=()=>{
    const id=String(chk.dataset.exento);
    if(chk.checked){ faltantesForzados_.add(id); faltantesSeleccionados_.add(id); } else { faltantesForzados_.delete(id); faltantesSeleccionados_.delete(id); }
  });
  cont.querySelectorAll("[data-faltante]").forEach(chk=>chk.onchange=()=>{
    const id=String(chk.dataset.faltante);
    if(chk.checked) faltantesSeleccionados_.add(id); else faltantesSeleccionados_.delete(id);
  });
  cont.querySelectorAll("[data-quitar-falta]").forEach(b=>b.onclick=async()=>{
    const id=String(b.dataset.quitarFalta), item=conPrevia.find(x=>String(x.m.id)===id); if(!item) return;
    if(!await confirmarAccion(`¿Quitarle a ${item.m.nombre||"este miembro"} la falta de "${faltantesActividadActual_.titulo}"? Se borra del historial y se le resta.`)) return;
    const r=await apiPost({action:"deleteHistorialCastigos", idMiembro:id, ids:item.regs.map(x=>String(x.id))}, "Quitando falta...");
    if(!r.ok){ toast("Error: "+(r.error||"")); return; }
    toast("Falta quitada ✅");
    await cargarDatos(); pintarFaltantes_(false); renderPasarLista();
  });
  bindAvatarFallbacks();
}
let pasarListaMultiSel_ = new Set();
document.getElementById("pasarListaMultiBtn").onclick=()=>{
  pasarListaMultiSel_ = new Set();
  const acts=(DB.actividades||[]).slice().sort((a,b)=>(new Date(b.fechaInicio)||0)-(new Date(a.fechaInicio)||0));
  const cont=document.getElementById("pasarListaMultiLista");
  if(!acts.length){ cont.innerHTML=`<div style="color:var(--text-dim);">No hay actividades.</div>`; }
  else cont.innerHTML=acts.map(a=>{
    const n=DB.entregas.filter(e=>String(e.idActividad)===String(a.id)).length;
    const ic=a.categoria==="canto"?"🎤":a.categoria==="doblaje"?"🎙️":"📌";
    return `<label class="member-row" style="cursor:pointer;">
      <div class="m-info" style="flex:1;"><div class="m-name">${ic} ${escHtml(a.titulo||"")}</div>
      <div style="font-size:12px;color:var(--text-dim);">${escHtml(a.categoria||"sin categoría")} · ${n} entrega(s)</div></div>
      <input type="checkbox" data-pl-act="${escHtml(String(a.id))}" style="width:20px;height:20px;flex-shrink:0;accent-color:var(--peach-2);">
    </label>`;
  }).join("");
  cont.querySelectorAll("[data-pl-act]").forEach(chk=>chk.onchange=()=>{
    const id=String(chk.dataset.plAct);
    if(chk.checked) pasarListaMultiSel_.add(id); else pasarListaMultiSel_.delete(id);
  });
  openModal("pasarListaMultiModal");
};
document.getElementById("pasarListaMultiContinuarBtn").onclick=()=>{
  if(!pasarListaMultiSel_.size){ toast("Elegí al menos una actividad."); return; }
  const ids=[...pasarListaMultiSel_];
  closeModal("pasarListaMultiModal");
  ponerFaltaMulti_(ids);
};
document.getElementById("faltantesTodosBtn").onclick=()=>{
  const checks=[...document.querySelectorAll("#faltantesLista [data-faltante]")];
  const marcarTodos = checks.some(chk=>!chk.checked); // si alguno está sin marcar, la próxima pasada marca todos; si ya estaban todos marcados, desmarca todos
  checks.forEach(chk=>{
    chk.checked = marcarTodos;
    const id=String(chk.dataset.faltante);
    if(marcarTodos) faltantesSeleccionados_.add(id); else faltantesSeleccionados_.delete(id);
  });
  document.getElementById("faltantesTodosBtn").textContent = marcarTodos ? "Desmarcar todos" : "Marcar todos";
};
document.getElementById("faltantesCopiarBtn").onclick=()=>{
  const ms=(DB.miembros||[]).filter(m=>faltantesSeleccionados_.has(String(m.id)));
  if(!ms.length){ toast("No hay nadie marcado."); return; }
  const lineas=ms.map(m=>String(m.usuarioSmule||"").trim()||String(m.nombre||"").trim()).filter(Boolean);
  vipCopiar_(lineas.join("\n"), `Copiados ${lineas.length} user(s) ✅`);
};
document.getElementById("faltantesConfirmarBtn").onclick=async()=>{
  if(!faltantesActividadActual_) return;
  let ids=[...faltantesSeleccionados_];
  if(faltantesActividadActual_.ids){                                   // jamás sumar una segunda falta de la misma actividad
    const ya=faltasPreviasDe_(faltantesActividadActual_.ids.map(id=>{ const a=DB.actividades.find(x=>String(x.id)===id); return a?a.titulo||"":""; }));
    const antes=ids.length; ids=ids.filter(id=>!ya.has(String(id)));
    if(ids.length<antes) toast(`${antes-ids.length} ya tenía(n) falta de esta actividad: se omitieron`);
  }
  { const antesJ=ids.length; ids=ids.filter(id=>{ const mm=miembroPorId_(id); return faltantesForzados_.has(String(id)) || !(mm && estaJustificado_(mm)); });   // red de seguridad: jamás faltas a justificados vigentes
    if(ids.length<antesJ) toast(`${antesJ-ids.length} justificado(s) vigente(s): se omitieron 🛡️`); }
  if(!ids.length){ toast("No dejaste a nadie marcado."); return; }
  if(!await confirmarAccion(`Se le va a sumar UNA falta a ${ids.length} miembro(s) en "${faltantesActividadActual_.titulo}". ¿Continuar?`)) return;
  const r = await apiPost({action:"addFaltasMultiples", ids, motivo:`Sin entrega en: ${faltantesActividadActual_.titulo}`}, "Registrando faltas...");
  if(r.ok){ toast(`⚠️ Falta registrada a ${r.afectados!==undefined?r.afectados:ids.length} miembro(s)`); closeModal("faltantesModal"); await cargarDatos(); renderPasarLista(); }
  else toast("Error: "+(r.error||""));
};

/* ---------- Selector de miembros "tipo luz" (multi, sin límite) para asignar una entrega ---------- */
// FIX: antes, la selección solo vivía en el DOM (clase "sel" en cada chip). Como renderChipGrid_
// reconstruye el grid ENTERO cada vez que cambia el texto de búsqueda (mostrando solo los que
// matchean el filtro), un miembro ya seleccionado que quedaba fuera del nuevo filtro se borraba
// del DOM junto con su estado "sel" -- y esa selección se perdía para siempre, aunque después se
// volviera a borrar la búsqueda. Eso era justo el patrón de "a veces sí se guarda, a veces no":
// pasaba al asignar VARIOS miembros a la vez, buscando a cada uno por su nombre entre selección y
// selección. Ahora asignarSeleccionados_ es un Set aparte que sobrevive a cualquier cambio de
// filtro; el buscador solo decide qué chips se PINTAN, nunca qué está seleccionado de verdad.
let asignarEntregaActual_ = null;
let asignarSeleccionados_ = new Set();
function abrirAsignarMiembros(idEntrega){
  const entrega = DB.entregas.find(x=>String(x.id)===String(idEntrega));
  if(!entrega) return;
  asignarEntregaActual_ = idEntrega;
  asignarSeleccionados_ = new Set(idsDeEntrega_(entrega));
  document.getElementById("asignarEntregaInfo").innerHTML = `<strong>${escHtml(entrega.tituloActividad||"")}</strong><br>"${escHtml(entrega.nombreUsuario||"")}" — ${escHtml(entrega.detalleEntrega||"")}`;
  document.getElementById("asignarBuscar").value="";
  renderChipGrid_("");
  openModal("asignarMiembrosModal");
}
function renderChipGrid_(filtro){
  const f = normalizarTexto_(filtro||"");
  const grid=document.getElementById("asignarChipGrid");
  const lista = (DB.miembros||[]).filter(m=>m.nombre)
    .filter(m=> !f || normalizarTexto_(m.nombre).includes(f) || normalizarTexto_(m.usuarioSmule).includes(f) || normalizarTexto_(apodosDe_(m)).includes(f))
    .slice().sort((a,b)=>(a.nombre||"").localeCompare(b.nombre||""));
  grid.innerHTML = lista.length ? lista.map(m=>`<button type="button" class="member-chip ${asignarSeleccionados_.has(String(m.id))?"sel":""}" data-chip="${escAttr(m.id)}">
    <img src="${escAttr(m.avatarUrl||LOGO_DEFAULT)}" onerror="this.onerror=null;this.src='${LOGO_DEFAULT}';">${escHtml(m.nombre||"")}
  </button>`).join("") : `<div style="color:var(--text-dim);font-size:13px;">Sin resultados.</div>`;
  grid.querySelectorAll("[data-chip]").forEach(chip=>chip.onclick=()=>{
    const id=String(chip.dataset.chip);
    if(asignarSeleccionados_.has(id)){ asignarSeleccionados_.delete(id); } else { asignarSeleccionados_.add(id); }
    chip.classList.toggle("sel");
  });
}
document.getElementById("asignarBuscar").addEventListener("input", debounce(function(){
  renderChipGrid_(this.value);
}, 150));
document.getElementById("asignarLimpiarBtn").onclick=async()=>{ if(asignarEntregaActual_){ asignarSeleccionados_=new Set(); await guardarAsignacionEntrega_(asignarEntregaActual_, []); } };
document.getElementById("asignarGuardarBtn").onclick=async()=>{
  if(!asignarEntregaActual_) return;
  await guardarAsignacionEntrega_(asignarEntregaActual_, [...asignarSeleccionados_]);
};
async function guardarAsignacionEntrega_(idEntrega, ids){
  const r=await apiPost({action:"asignarEntregas", asignaciones:[{id:idEntrega, idMiembro: unirIds_(ids)}]}, "Guardando asignación...");
  if(r.ok){ toast(ids.length?"Asignado ✅":"Marcada como sin asignar"); closeModal("asignarMiembrosModal"); await cargarDatos(); renderPasarLista();
    if(document.getElementById("asignarActividadModal").classList.contains("open")) renderAsignarActividad_(); }
  else toast("Error: "+(r.error||""));
}

/* ---------- 👤 Asignar entregas desde la tarjeta de la actividad (Staff) ---------- */
let asignarActividadActual_ = null;
function abrirAsignarActividad_(idActividad){
  asignarActividadActual_ = String(idActividad);
  document.getElementById("aa_msg").textContent = "";
  renderAsignarActividad_();
  openModal("asignarActividadModal");
}
function renderAsignarActividad_(){
  if(!asignarActividadActual_) return;
  const a = DB.actividades.find(x=>String(x.id)===asignarActividadActual_);
  const entregas = DB.entregas.filter(e=>String(e.idActividad)===asignarActividadActual_);
  const sinAsignar = entregas.filter(sinDueno_).length;
  document.getElementById("aa_titulo").innerHTML = `<strong>${escHtml(a?(a.titulo||""):"")}</strong> · ${entregas.length} entrega(s) · ${sinAsignar} sin asignar`;
  const cont = document.getElementById("aa_body");
  if(!entregas.length){ cont.innerHTML = `<div class="empty-state">Esta actividad no tiene entregas.</div>`; return; }
  cont.innerHTML = entregas.map(e=>{
    const nombres = miembrosDeEntrega_(e).map(m=>m.nombre);
    return `<div class="pl-entrega-row">
      <div class="pl-entrega-info">
        <div class="pl-entrega-nombre">${escHtml(e.nombreUsuario||"")}</div>
        <div class="pl-entrega-detalle">${escHtml(e.detalleEntrega||"")}</div>
        <div class="pl-entrega-asignados">${nombres.length?("✅ "+nombres.map(escHtml).join(", ")):"⚠️ Sin asignar"}</div>
      </div>
      <div class="pl-entrega-btns">
        ${e.linkGrabacion?`<button type="button" class="btn-small btn-family" data-aa-abrir="${escAttr(e.linkGrabacion)}">🔗 Abrir</button>`:""}
        <button type="button" class="btn-small btn-admin" data-aa-asignar="${escAttr(e.id)}">👤 Asignar</button>
      </div>
    </div>`;
  }).join("");
  cont.querySelectorAll("[data-aa-abrir]").forEach(btn=>btn.onclick=()=>window.open(btn.dataset.aaAbrir,"_blank","noopener"));
  cont.querySelectorAll("[data-aa-asignar]").forEach(btn=>btn.onclick=()=>abrirAsignarMiembros(btn.dataset.aaAsignar));
}
document.getElementById("aa_autoBtn").onclick = async ()=>{
  const msg=await autoAsignar_(DB.entregas.filter(e=>String(e.idActividad)===asignarActividadActual_));
  if(msg){ document.getElementById("aa_msg").textContent=msg; renderAsignarActividad_(); renderPasarLista(); }
};

/* ---------- ✏️ Editar entrega individual (Staff) ---------- */
let editEntregaSel_ = new Set();
function abrirEditarEntrega(idEntrega){
  const e = DB.entregas.find(x=>String(x.id)===String(idEntrega));
  if(!e) return;
  editEntregaSel_ = new Set(idsDeEntrega_(e));
  document.getElementById("ee_id").value = e.id;
  document.getElementById("ee_info").textContent = "Actividad: " + (e.tituloActividad||"");
  document.getElementById("ee_nombre").value = e.nombreUsuario||"";
  document.getElementById("ee_detalle").value = e.detalleEntrega||"";
  document.getElementById("ee_link").value = e.linkGrabacion||"";
  document.getElementById("ee_buscar").value = "";
  renderEditChipGrid_("");
  openModal("entregaEditModal");
}
function renderEditChipGrid_(filtro){
  const f = normalizarTexto_(filtro||"");
  const grid = document.getElementById("ee_chipGrid");
  const lista = (DB.miembros||[]).filter(m=>m.nombre)
    .filter(m=>!f || normalizarTexto_(m.nombre).includes(f) || normalizarTexto_(m.usuarioSmule).includes(f) || normalizarTexto_(apodosDe_(m)).includes(f))
    .slice().sort((a,b)=>(a.nombre||"").localeCompare(b.nombre||""));
  grid.innerHTML = lista.length ? lista.map(m=>`<button type="button" class="member-chip ${editEntregaSel_.has(String(m.id))?"sel":""}" data-ee-chip="${escAttr(m.id)}">
    <img src="${escAttr(m.avatarUrl||LOGO_DEFAULT)}" onerror="this.onerror=null;this.src='${LOGO_DEFAULT}';">${escHtml(m.nombre||"")}
  </button>`).join("") : `<div style="color:var(--text-dim);font-size:13px;">Sin resultados.</div>`;
  grid.querySelectorAll("[data-ee-chip]").forEach(chip=>chip.onclick=()=>{
    const id = String(chip.dataset.eeChip);
    if(editEntregaSel_.has(id)) editEntregaSel_.delete(id); else editEntregaSel_.add(id);
    chip.classList.toggle("sel");
  });
}
document.getElementById("ee_buscar").addEventListener("input", debounce(function(){ renderEditChipGrid_(this.value); }, 150));
document.getElementById("ee_guardarBtn").onclick = async ()=>{
  const btn = document.getElementById("ee_guardarBtn");
  const id = document.getElementById("ee_id").value;
  const orig = DB.entregas.find(x=>String(x.id)===String(id));
  const nombre = document.getElementById("ee_nombre").value.replace(/@/g,"").trim();
  if(!nombre){ toast("El nombre no puede quedar vacío"); return; }
  const ids = [...editEntregaSel_];
  const data = {
    id, nombreUsuario:nombre,
    detalleEntrega: document.getElementById("ee_detalle").value.trim(),
    linkGrabacion: document.getElementById("ee_link").value.trim(),
    idMiembro: unirIds_(ids)
  };
  btn.disabled = true;
  try{
    let r = await apiPost({action:"editEntrega", data}, "Guardando entrega...");
    // Respaldo: si Code.gs aún no conoce "editEntrega", se recrea con addEntrega +
    // asignarEntregas y solo después se borra la vieja (nunca se pierde nada).
    if(!r.ok && /acci[oó]n|action|desconoc|unknown|inv[aá]lid|no (existe|soportada)/i.test(r.error||"") && orig){
      const nuevoId = "ENT-"+Date.now();
      const add = await apiPost({action:"addEntrega", data:{
        id:nuevoId, idActividad:orig.idActividad, tituloActividad:orig.tituloActividad||"", categoria:orig.categoria||"",
        nombreUsuario:data.nombreUsuario, detalleEntrega:data.detalleEntrega, linkGrabacion:data.linkGrabacion
      }}, "Guardando entrega...");
      if(add.ok){
        if(ids.length) await apiPost({action:"asignarEntregas", asignaciones:[{id:nuevoId, idMiembro:data.idMiembro}]}, "Asignando...");
        await apiPost({action:"deleteEntregas", ids:[id]}, "Reemplazando entrega...");
        r = {ok:true};
      } else r = add;
    }
    if(r.ok){ toast("Entrega actualizada ✅"); closeModal("entregaEditModal"); await cargarDatos(); }
    else toast("Error: "+(r.error||""));
  }catch(err){
    toast("Error inesperado al guardar: "+(err.message||err));
  }finally{
    btn.disabled = false;
  }
};

/* ---------- ⚡ Asignar automáticamente (todas las entregas sin dueño de una sola vez) ---------- */
document.getElementById("autoAsignarBtn").onclick = async ()=>{
  const msg=await autoAsignar_(DB.entregas);
  if(msg){ renderPasarLista(); document.getElementById("pasarListaMsg").textContent=msg; }
};

/* ---------- 🏆 Chambeadores por periodos (v24) ---------- */
// v23: idsDeEntrega_ ya existe más abajo (mismo archivo) -- categoriaDeEntrega_ es su hermana
// para la categoría: las entregas viejas (de antes de que existiera la columna "categoria" en la
// hoja Entregas) llegan sin ese dato, así que además de leerlo directo del registro, se cae de
// vuelta a la categoría de la Actividad a la que pertenece esa entrega (idActividad) como
// respaldo. Esto es lo que hacía que casi todo terminara en "Otras" -- ver entregasDelMiembroHTML_.
function categoriaDeEntrega_(e){
  if(e.categoria==="canto"||e.categoria==="doblaje") return e.categoria;
  const act = DB.actividades && DB.actividades.find(a=>String(a.id)===String(e.idActividad));
  return (act && (act.categoria==="canto"||act.categoria==="doblaje")) ? act.categoria : null;
}

let chambeadoresPeriodoSel_ = null; // null = "General" (todo el historial), o {id,nombre,fechaInicio,fechaFin}
/* v3.61: íconos propios (SVG) del modal de Chambeadores */
const TI={"studio": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.1\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" class=\"ti\"><rect x=\"8\" y=\"2.5\" width=\"8\" height=\"12\" rx=\"4\"/><path d=\"M8 7h8M8 10h8\"/><path d=\"M5 12a7 7 0 0 0 14 0M12 19v3M8.5 22h7\"/></svg>", "trophy": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.1\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" class=\"ti\"><path d=\"M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4z\"/><path d=\"M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3\"/></svg>", "mic": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.1\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" class=\"ti\"><rect x=\"9\" y=\"3\" width=\"6\" height=\"11\" rx=\"3\"/><path d=\"M5 11a7 7 0 0 0 14 0M12 18v3M9 21h6\"/></svg>", "crown": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.1\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" class=\"ti\"><path d=\"M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5L3 8z\"/></svg>", "note": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.1\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" class=\"ti\"><path d=\"M9 18V5l11-2v13\"/><circle cx=\"6\" cy=\"18\" r=\"3\"/><circle cx=\"17\" cy=\"16\" r=\"3\"/></svg>", "phones": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.1\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" class=\"ti\"><path d=\"M4 14v-2a8 8 0 0 1 16 0v2\"/><rect x=\"3\" y=\"14\" width=\"4\" height=\"7\" rx=\"2\"/><rect x=\"17\" y=\"14\" width=\"4\" height=\"7\" rx=\"2\"/></svg>", "cal": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.1\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" class=\"ti\"><rect x=\"3\" y=\"5\" width=\"18\" height=\"16\" rx=\"3\"/><path d=\"M3 10h18M8 3v4M16 3v4\"/></svg>", "clock": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.1\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" class=\"ti\"><circle cx=\"12\" cy=\"12\" r=\"9\"/><path d=\"M12 7v5l3 2\"/></svg>", "users": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.1\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" class=\"ti\"><circle cx=\"9\" cy=\"8\" r=\"3.5\"/><path d=\"M2.5 20a6.5 6.5 0 0 1 13 0\"/><circle cx=\"17\" cy=\"9\" r=\"2.5\"/><path d=\"M17 14.5a5.5 5.5 0 0 1 4.5 5.5\"/></svg>", "ribbon": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.1\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" class=\"ti\"><circle cx=\"12\" cy=\"9\" r=\"6\"/><path d=\"M8.5 14L7 22l5-3 5 3-1.5-8\"/></svg>", "plus": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.1\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" class=\"ti\"><path d=\"M12 5v14M5 12h14\"/></svg>", "check": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.1\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" class=\"ti\"><path d=\"M5 12.5l4.5 4.5L19 7.5\"/></svg>", "trash": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.1\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" class=\"ti\"><path d=\"M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6\"/></svg>", "back": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.1\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" class=\"ti\"><path d=\"M15 5l-7 7 7 7\"/></svg>", "close": "<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.1\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\" class=\"ti\"><path d=\"M6 6l12 12M18 6L6 18\"/></svg>"};
/* v3.60: al tocar el 🏆 se abre primero el menú (Ranking de entregas / Ranking de anuario).
   v3.61: un solo botón de navegación abajo: «Cerrar» en el menú, «Atrás» (un nivel) en las demás vistas. */
const TROFEO_VISTAS_=["chambeadoresMenuView","chambeadoresListaView","chambeadoresRankingView","chambeadoresFormView","chambeadoresAnuarioListaView","chambeadoresAnuarioRankingView"];
const TROFEO_PADRE_={chambeadoresListaView:"chambeadoresMenuView",chambeadoresRankingView:"chambeadoresListaView",chambeadoresFormView:"chambeadoresListaView",chambeadoresAnuarioListaView:"chambeadoresMenuView",chambeadoresAnuarioRankingView:"chambeadoresAnuarioListaView"};
let trofeoVistaActual_="chambeadoresMenuView";
function trofeoVista_(id){
  trofeoVistaActual_=id;
  TROFEO_VISTAS_.forEach(v=>document.getElementById(v).classList.toggle("hidden", v!==id));
  const menu=id==="chambeadoresMenuView", nav=document.getElementById("trofeoNavBtn");
  nav.querySelector(".tn-ic").innerHTML=menu?TI.close:TI.back;
  nav.querySelector(".tn-tx").textContent=menu?"Cerrar":"Atrás";
  const bx=document.querySelector("#chambeadoresModal .modal-box"); if(bx) bx.scrollTop=0;
}
document.getElementById("trofeoNavBtn").onclick=()=>{
  const padre=TROFEO_PADRE_[trofeoVistaActual_];
  if(padre) trofeoVista_(padre); else closeModal("chambeadoresModal");
};
function abrirChambeadores(){
  trofeoVista_("chambeadoresMenuView");
  openModal("chambeadoresModal");
}
document.getElementById("chambeadoresTrofeoBtn").onclick=abrirChambeadores;

// ---------- Vista 1: lista de periodos ----------
function periodosOrdenados_(){
  // Del más nuevo al más viejo, por fecha de inicio (así "2026" queda arriba de "2025", etc.)
  return (DB.periodos||[]).slice().sort((a,b)=> new Date(b.fechaInicio||0) - new Date(a.fechaInicio||0));
}
function mostrarListaPeriodos_(){
  trofeoVista_("chambeadoresListaView");
  document.getElementById("agregarPeriodoBtn").classList.toggle("hidden", nivel!=="staff");
  renderListaPeriodos_();
}
function renderListaPeriodos_(){
  const el = document.getElementById("chambeadoresPeriodosList");
  const periodos = periodosOrdenados_();
  let html = `<button type="button" class="chambeadores-periodo-btn" data-periodo="general">
      <span class="cp-ic">${TI.clock}</span>
      <span class="cp-tx"><span class="chambeadores-periodo-nombre">General</span>
      <div class="chambeadores-periodo-sub">Todo el historial</div></span><i class="cp-arrow" aria-hidden="true"></i>
    </button>`;
  html += periodos.map(p=>`<button type="button" class="chambeadores-periodo-btn" data-periodo="${escAttr(p.id)}">
      <span class="cp-ic">${TI.cal}</span>
      <span class="cp-tx"><span class="chambeadores-periodo-nombre">${escHtml(p.nombre)}</span>
      <div class="chambeadores-periodo-sub">${fmtFecha(p.fechaInicio)} – ${fmtFecha(p.fechaFin)}</div></span>
      ${nivel==="staff" ? `<span class="chambeadores-periodo-del" data-del-periodo="${escAttr(p.id)}" title="Eliminar periodo">${TI.trash}</span>` : ``}
      <i class="cp-arrow" aria-hidden="true"></i>
    </button>`).join("");
  el.innerHTML = html;
  if(!periodos.length && nivel!=="staff"){
    el.insertAdjacentHTML("beforeend", `<div style="color:var(--text-dim);font-size:12.5px;padding:6px 2px;">Todavía no hay periodos definidos, solo "General".</div>`);
  }
  el.querySelectorAll("[data-periodo]").forEach(btn=>btn.addEventListener("click",(ev)=>{
    if(ev.target.closest("[data-del-periodo]")) return;
    abrirRankingPeriodo_(btn.dataset.periodo);
  }));
  el.querySelectorAll("[data-del-periodo]").forEach(btn=>btn.addEventListener("click",async(ev)=>{
    ev.stopPropagation();
    if(!await confirmarAccion("¿Eliminar este periodo? Esto NO borra ninguna entrega, solo el periodo (podés volver a crearlo si hace falta).")) return;
    const r = await apiPost({action:"eliminarPeriodo", id:btn.dataset.delPeriodo}, "Eliminando periodo...");
    if(r.ok){ toast("Periodo eliminado"); await cargarDatos(); renderListaPeriodos_(); } else toast("Error: "+(r.error||""));
  }));
}
