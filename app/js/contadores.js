// ============ "DÍAS SIN…" ============
// Config: {modo:"actividad"|"libre", prefijo, actividadId, nombre, imagenUrl, inicio:"YYYY-MM-DDTHH:mm" (GMT-6), frase}.
// Fuente compartida: DB.diasSin (si el backend lo manda). Respaldo por dispositivo: localStorage.
// Guardar intenta apiPost({action:"guardarDiasSin",config}); si Code.gs aún no la conoce, queda solo en este dispositivo.
let _diasSinTimer=null;
function getDiasSinCfg_(){
  if(DB && DB.diasSin!==undefined) return DB.diasSin.inicio ? DB.diasSin : null; // el servidor (v. nueva) manda la verdad, incluso {} = sin contador
  try{ const c=JSON.parse(localStorage.getItem("tph_diassin")||"null"); if(c&&c.inicio) return c; }catch(e){}
  return null;
}
function diasSinInicioMs_(c){ const t=Date.parse(String(c.inicio).slice(0,16)+":00-06:00"); return isNaN(t)?null:t; }
function diasSinApagado_(c){ return !!c && (c.apagado===true || String(c.apagado).toUpperCase()==="TRUE"); }
const DS_ICO_POWER_='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v9"/><path d="M6.5 6.8a8 8 0 1 0 11 0"/></svg>';
document.head.insertAdjacentHTML("beforeend",`<style>
.ds-power{display:inline-flex;align-items:center;justify-content:center;gap:6px}
.ds-power svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round}
.ds-apagado{display:flex;align-items:center;justify-content:center;gap:10px;margin:0 0 10px;font-size:12.5px;color:var(--text-dim)}
</style>`);
function diasSinEncender_(encendido){
  const c=getDiasSinCfg_(); if(!c||nivel!=="staff") return;
  guardarDiasSin_({...c,apagado:!encendido});
}
function renderDiasSin(){
  const wrap=document.getElementById("diasSinWrap"); if(!wrap) return;
  clearInterval(_diasSinTimer); _diasSinTimer=null;
  const c=getDiasSinCfg_(), esStaff=nivel==="staff";
  const ini=c?diasSinInicioMs_(c):null;
  if(!c||ini===null){
    wrap.innerHTML="";
    return;
  }
  if(diasSinApagado_(c)){
    wrap.innerHTML=esStaff?`<div class="ds-apagado"><span>Contador apagado</span><button type="button" class="btn-small btn-admin ds-power" id="diasSinOnBtn">${DS_ICO_POWER_} Encender</button></div>`:"";
    const on=document.getElementById("diasSinOnBtn"); if(on) on.onclick=()=>diasSinEncender_(true);
    return;
  }
  let titulo=c.nombre||"", img=c.imagenUrl||"";
  if(c.modo==="actividad"){
    const a=(DB.actividades||[]).find(x=>String(x.id)===String(c.actividadId));
    if(a){ titulo=a.titulo||""; img=a.imagenUrl||""; } else titulo=c.nombre||"";
  }
  wrap.innerHTML=`<div class="card doble diassin" data-diassin>
    <div class="card-top">
      <div class="card-img-wrap"><img src="${escAttr(img||LOGO_DEFAULT)}" alt="" loading="lazy" decoding="async"></div>
      <div class="card-info">
        ${c.prefijo?`<div class="diassin-prefijo">${escHtml(c.prefijo)}</div>`:""}
        <div class="card-title">${escHtml(titulo)}</div>
        ${c.frase?`<div class="diassin-frase">“${escHtml(c.frase)}”</div>`:""}
        <div class="diassin-stats">
          <div class="diassin-stat"><b id="dsD">0</b><span>DÍAS</span></div>
          <div class="diassin-stat"><b id="dsH">0</b><span>HORAS</span></div>
          <div class="diassin-stat"><b id="dsM">0</b><span>MIN</span></div>
          <div class="diassin-stat"><b id="dsS">0</b><span>SEG</span></div>
        </div>
        ${esStaff?'<div class="card-actions"><button class="btn-small btn-admin" id="diasSinEditBtn">Editar</button><button type="button" class="btn-small btn-admin ds-power" id="diasSinOffBtn" title="Apagar contador" aria-label="Apagar contador">'+DS_ICO_POWER_+'</button></div>':""}
      </div>
    </div>
  </div>`;
  const eb=document.getElementById("diasSinEditBtn"); if(eb) eb.onclick=abrirDiasSinModal;
  const off=document.getElementById("diasSinOffBtn"); if(off) off.onclick=()=>diasSinEncender_(false);
  const ids=["dsD","dsH","dsM","dsS"].map(i=>document.getElementById(i));
  const tick=()=>{
    const v=document.getElementById("viewActividades");
    if(document.body.classList.contains("modulo-abierto")||(v&&v.classList.contains("hidden"))||document.hidden) return;
    let t=Math.max(0,Math.floor((Date.now()-ini)/1000));
    const vals=[Math.floor(t/86400),Math.floor(t%86400/3600),Math.floor(t%3600/60),t%60];
    vals.forEach((n,i)=>{ const s=String(n); if(ids[i].textContent!==s) ids[i].textContent=s; });
  };
  tick(); _diasSinTimer=setInterval(tick,1000);
}
function dsActualizarModo_(){
  const m=getSwitchPillValue("ds_modoSwitch");
  document.getElementById("ds_actWrap").classList.toggle("hidden",m!=="actividad");
  document.getElementById("ds_libreWrap").classList.toggle("hidden",m!=="libre");
}
bindSwitchPill("ds_modoSwitch");
document.querySelectorAll("#ds_modoSwitch button").forEach(b=>b.addEventListener("click",dsActualizarModo_));
function abrirDiasSinModal(){
  const c=getDiasSinCfg_()||{modo:"actividad"};
  const sel=document.getElementById("ds_actividad");
  const acts=(DB.actividades||[]).slice().sort((a,b)=>String(b.fechaInicio||"").localeCompare(String(a.fechaInicio||"")));
  sel.innerHTML=acts.map(a=>`<option value="${escAttr(a.id)}">${escHtml(a.titulo||"(sin título)")}</option>`).join("");
  if(c.actividadId) sel.value=String(c.actividadId);
  setSwitchPill("ds_modoSwitch",c.modo||"actividad");
  document.getElementById("ds_prefijo").value=c.prefijo||"";
  document.getElementById("ds_nombre").value=c.nombre||"";
  document.getElementById("ds_imagenUrl").value=c.imagenUrl||"";
  document.getElementById("ds_inicio").value=c.inicio||"";
  document.getElementById("ds_frase").value=c.frase||"";
  document.getElementById("ds_quitarBtn").style.display=getDiasSinCfg_()?"":"none";
  dsActualizarModo_();
  openModal("diasSinModal");
}
async function guardarDiasSin_(cfg){
  try{ if(cfg) localStorage.setItem("tph_diassin",JSON.stringify(cfg)); else localStorage.removeItem("tph_diassin"); }catch(e){}
  DB.diasSin=cfg||null;
  renderDiasSin();
  closeModal("diasSinModal");
  const r=await apiPost({action:"guardarDiasSin",config:cfg||{}},null,true);
  // si el servidor responde sin el campo «apagado», el contador volvería solo: avisar
  if(r&&r.ok&&r.diasSin&&cfg&&diasSinApagado_(cfg)!==diasSinApagado_(r.diasSin)){ toast("⚠️ El servidor no guardó el apagado del contador. Falta actualizar el Code.gs.",6000); return; }
  toast(r&&r.ok?"✅ Contador guardado":"⚠️ Guardado solo en este dispositivo: "+((r&&r.error)||"el servidor no respondió"),3500);
}
document.getElementById("diasSinForm").addEventListener("submit",e=>{
  e.preventDefault();
  const modo=getSwitchPillValue("ds_modoSwitch")||"actividad";
  const cfg={modo,prefijo:document.getElementById("ds_prefijo").value.trim(),
    inicio:document.getElementById("ds_inicio").value,frase:document.getElementById("ds_frase").value.trim(),
    actividadId:"",nombre:"",imagenUrl:"",apagado:diasSinApagado_(getDiasSinCfg_())};   // editar no enciende ni apaga
  if(!cfg.inicio){ toast("Falta la fecha y hora de inicio"); return; }
  if(modo==="actividad"){
    const sel=document.getElementById("ds_actividad");
    if(!sel.value){ toast("Elige una actividad"); return; }
    cfg.actividadId=sel.value; cfg.nombre=sel.options[sel.selectedIndex].text;
  } else {
    cfg.nombre=document.getElementById("ds_nombre").value.trim();
    cfg.imagenUrl=document.getElementById("ds_imagenUrl").value.trim();
    if(!cfg.nombre){ toast("Escribe el nombre del suceso"); return; }
  }
  guardarDiasSin_(cfg);
});
document.getElementById("ds_quitarBtn").onclick=async()=>{
  if(await confirmarAccion("¿Quitar el contador \"Días sin…\"?")) guardarDiasSin_(null);
};
document.addEventListener("visibilitychange",()=>{ if(!document.hidden) renderDiasSin(); });

// ============ STREAM AGENDADO ("Próximo stream") ============
// Lista de streams: [{inicio:"YYYY-MM-DDTHH:mm" (hora GMT-6), actividades:[id, id, ...]}, ...]. Cada stream agrupa varias actividades.
// Los que tienen la MISMA fecha y hora se UNIFICAN (se juntan sus actividades) y los pasados se conservan tal cual: nunca se borran solos.
// No confundir con el stream opcional de cada actividad (streamNombre/Fecha/Hora).
// Misma mecánica que "Días sin…": fuente compartida DB.streamAgenda (si el backend la manda; [] o {} = ninguno) y respaldo por
// dispositivo en localStorage. Guardar intenta apiPost({action:"guardarStreamAgenda",config:lista}); si Code.gs aún no la conoce,
// queda solo en este dispositivo. También se entiende el formato anterior (un solo objeto {inicio,actividades}).
// El aviso "Próximo stream" muestra el más cercano que no haya terminado (4 h desde el inicio, igual que streamBlockHTML).
const STREAM_DURACION_MS = 4*60*60*1000;
function streamInicioMs_(inicio){ const t=Date.parse(String(inicio).slice(0,16)+":00-06:00"); return isNaN(t)?null:t; }
function normalizarStreams_(raw){
  if(typeof raw==="string"){ try{ raw=JSON.parse(raw); }catch(e){ raw=null; } }
  const arr=Array.isArray(raw)?raw:(raw&&typeof raw==="object"?[raw]:[]);
  const mapa=new Map();
  arr.forEach(st=>{
    if(!st || !st.inicio || streamInicioMs_(st.inicio)===null) return;
    const k=String(st.inicio).slice(0,16);
    if(!mapa.has(k)) mapa.set(k,[]);
    const ids=mapa.get(k);
    (Array.isArray(st.actividades)?st.actividades:[]).map(String).forEach(id=>{ if(id && !ids.includes(id)) ids.push(id); });
  });
  return [...mapa.entries()].sort((x,y)=>x[0]<y[0]?-1:x[0]>y[0]?1:0)
    .map(([inicio,actividades])=>({inicio,actividades})).filter(st=>st.actividades.length);
}
// Solo lo agendado con "Agendar Stream" (es lo que se guarda en el servidor).
function getStreamsAgenda_(){
  let raw=null;
  if(DB && DB.streamAgenda!==undefined){ raw=DB.streamAgenda; }
  else { try{ raw=JSON.parse(localStorage.getItem("tph_streamagenda")||"null"); }catch(e){} }
  return normalizarStreams_(raw);
}
// Streams propios de las actividades (streamNombre + streamFecha + streamHora): [{inicio, nombre, id}]
function streamsPropios_(){
  const out=[];
  ((DB&&DB.actividades)||[]).forEach(a=>{
    if(!a || !a.streamNombre || !a.streamFecha || !a.streamHora) return;
    const f=toDateInput(a.streamFecha), h=toTimeHHMM(a.streamHora);
    if(!f || !h) return;
    const inicio=f+"T"+h;
    if(streamInicioMs_(inicio)===null) return;
    out.push({inicio, nombre:String(a.streamNombre).trim(), id:String(a.id)});
  });
  return out;
}
// Lista UNIFICADA para mostrar: agendados + propios de las actividades. Misma fecha y hora = un solo stream
// {inicio, actividades:[ids], nombre (de las actividades, si tienen), enAgenda, propias:[ids]}.
function getStreams_(){
  const mapa=new Map();
  const get=k=>{ if(!mapa.has(k)) mapa.set(k,{inicio:k,actividades:[],nombre:"",enAgenda:false,propias:[]}); return mapa.get(k); };
  getStreamsAgenda_().forEach(st=>{ const m=get(st.inicio); m.enAgenda=true; st.actividades.forEach(id=>{ if(!m.actividades.includes(id)) m.actividades.push(id); }); });
  const nombres=new Map();
  streamsPropios_().forEach(p=>{
    const m=get(p.inicio);
    if(!m.actividades.includes(p.id)) m.actividades.push(p.id);
    if(!m.propias.includes(p.id)) m.propias.push(p.id);
    if(!nombres.has(p.inicio)) nombres.set(p.inicio,[]);
    const n=nombres.get(p.inicio); if(p.nombre && !n.some(x=>x.toLowerCase()===p.nombre.toLowerCase())) n.push(p.nombre);
  });
  return [...mapa.values()].map(m=>{ m.nombre=(nombres.get(m.inicio)||[]).join(" + "); return m; })
    .sort((x,y)=>x.inicio<y.inicio?-1:x.inicio>y.inicio?1:0);
}
function streamTerminado_(st){ return Date.now()>streamInicioMs_(st.inicio)+STREAM_DURACION_MS; }
function getProximoStream_(){ return getStreams_().find(st=>!streamTerminado_(st))||null; }
// "2026-11-19..." -> "Jueves, 19 de noviembre de 2026" (se arma con año/mes/día tal cual, sin corrimientos de zona horaria).
function streamFechaLarga_(ymd){
  const m=String(ymd).match(/^(\d{4})-(\d{2})-(\d{2})/); if(!m) return "";
  const d=new Date(+m[1],+m[2]-1,+m[3]);
  let t; try{ t=d.toLocaleDateString("es-ES",{weekday:"long",day:"numeric",month:"long",year:"numeric"}); }catch(e){ t=d.toDateString(); }
  return t.charAt(0).toUpperCase()+t.slice(1);
}
function streamHoraTexto_(hhmm){ // "20:05" -> "8:05 PM"
  const h=parseInt(String(hhmm).slice(0,2),10), m=String(hhmm).slice(3,5);
  return ((h%12)||12)+":"+m+" "+(h>=12?"PM":"AM");
}
// "hoy, 8:00 PM" / "mañana, 8:00 PM" / "sábado, 22 de noviembre, 8:00 PM" (siempre en la hora de quien mira, como streamBlockHTML).
function streamEtiquetaFecha_(d){
  const hoy=new Date(); hoy.setHours(0,0,0,0);
  const dif=Math.round((new Date(d.getFullYear(),d.getMonth(),d.getDate())-hoy)/86400000);
  let f;
  if(dif===0) f="hoy"; else if(dif===1) f="mañana";
  else { try{ f=d.toLocaleDateString("es-ES",{weekday:"long",day:"numeric",month:"long"}); }catch(e){ f=d.toDateString(); } }
  return f+", "+fmt12Hora(d);
}
let _proximoStreamTxt="";
function renderProximoStream(){
  const el=document.getElementById("proximoStream"); if(!el) return;
  const c=getProximoStream_();
  if(!c){ el.classList.add("hidden"); el.innerHTML=""; _proximoStreamTxt=""; return; }
  const txt=streamEtiquetaFecha_(new Date(streamInicioMs_(c.inicio)));
  if(txt!==_proximoStreamTxt){
    el.innerHTML=`<span class="ps-punto"></span><span>Próximo stream · <b>${escHtml(txt)}</b></span>`;
    _proximoStreamTxt=txt;
  }
  el.classList.remove("hidden");
}
// Streams (unificados) que incluyen a una actividad.
function streamsDeActividad_(id){
  return getStreams_().filter(st=>st.actividades.map(String).includes(String(id)));
}
// Nombre en la tarjeta: el que tenga el stream (el de las actividades); si solo es agendado, "Stream: Título (+ otras)".
function streamNombreAgenda_(st,a){
  if(st.nombre) return st.nombre;
  const otras=streamActividadesDe_(st).filter(x=>String(x.id)!==String(a.id)).map(x=>x.titulo).filter(Boolean);
  return "Stream: "+(a.titulo||"Team Peaches")+(otras.length?" + "+otras.join(" + "):"");
}
// Actividades guardadas en el stream que todavía existen (si Staff borró una después, simplemente se omite).
function streamActividadesDe_(c){
  const por=new Map((DB.actividades||[]).map(a=>[String(a.id),a]));
  return (Array.isArray(c.actividades)?c.actividades:[]).map(id=>por.get(String(id))).filter(Boolean)
    .sort((a,b)=>compararFechaCantoFirst(a,b,"fechaInicio"));
}
function streamItemHTML_(a, modo, marcada, bloqueada){
  const emo=a.categoria==="canto"?"🎤":a.categoria==="doblaje"?"🎙️":"";
  const meta=[emo, fmtFecha(a.fechaInicio), bloqueada?"📺 stream propio (se cambia en la actividad)":""].filter(Boolean).join(" ");
  const cuerpo=`<img src="${escAttr(a.imagenUrl||LOGO_DEFAULT)}" alt="" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='${LOGO_DEFAULT}'"><span class="stream-item-txt"><span class="stream-item-tit">${escHtml(a.titulo||"(sin título)")}</span><span class="stream-item-meta">${escHtml(meta)}</span></span>`;
  if(modo==="leer") return `<div class="stream-item solo-lectura">${cuerpo}</div>`;
  return `<label class="stream-item${marcada?" sel":""}"><input type="checkbox" id="sa_chk_${escAttr(a.id)}" value="${escAttr(a.id)}"${marcada?" checked":""}${bloqueada?" disabled":""}>${cuerpo}</label>`;
}
// Lectura (todos): toque en la línea "Próximo stream".
function abrirStreamInfoModal(){
  const c=getProximoStream_(); if(!c) return;
  const d=new Date(streamInicioMs_(c.inicio));
  let dia,mes,sem;
  try{ dia=d.getDate(); mes=d.toLocaleDateString("es-ES",{month:"long"}); sem=d.toLocaleDateString("es-ES",{weekday:"long"}); }catch(e){ dia=d.getDate(); mes=""; sem=""; }
  const tz=Intl.DateTimeFormat().resolvedOptions().timeZone;
  // Cuenta regresiva simple: en curso / en X min / en X h / hoy / mañana / en X días
  const ms=d.getTime()-Date.now(), ini=new Date(d.getFullYear(),d.getMonth(),d.getDate()), hoy=new Date(); hoy.setHours(0,0,0,0);
  const dias=Math.round((ini-hoy)/86400000);
  let cuenta;
  if(ms<=0) cuenta="🔴 En vivo ahora";
  else if(ms<3600000) cuenta="⏳ Empieza en "+Math.max(1,Math.round(ms/60000))+" min";
  else if(dias===0) cuenta="✨ Es hoy";
  else if(dias===1) cuenta="✨ Es mañana";
  else cuenta="⏳ Faltan "+dias+" días";
  const acts=streamActividadesDe_(c);
  const portadas=acts.map(a=>`<img class="si-portada" src="${escAttr(a.imagenUrl||LOGO_DEFAULT)}" alt="${escAttr(a.titulo||"")}" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='${LOGO_DEFAULT}'">`).join("");
  const n=acts.length;
  document.getElementById("streamInfoBody").innerHTML=
    `<div class="si-hero">
       <div class="si-cuenta">${escHtml(cuenta)}</div>
       ${c.nombre?`<div class="si-nombre">${escHtml(c.nombre)}</div>`:""}
       <div class="si-fecha"><span class="si-sem">${escHtml(sem)}</span><span class="si-dia">${dia}</span><span class="si-mes">${escHtml(mes)}</span></div>
       <div class="si-hora">${escHtml(fmt12Hora(d))}</div>
       <div class="si-tz">Tu zona horaria · ${escHtml(tz)}</div>
     </div>
     ${n?`<div class="si-sep"><span>${n===1?"Se presenta":"Se presentan"}</span></div><div class="si-portadas n${n>6?"6":n}">${portadas}</div>`:""}
     ${nivel==="staff"?`<div class="si-acciones"><button type="button" class="btn-small btn-admin" id="streamInfoEditBtn">Editar</button></div>`:""}`;
  const eb=document.getElementById("streamInfoEditBtn");
  if(eb) eb.onclick=()=>{ closeModal("streamInfoModal"); abrirStreamAgendaModal(c.inicio); };
  openModal("streamInfoModal");
}
// Staff: actividades del AÑO ACTUAL de la más nueva a la más vieja (por fecha de envío). Las ya elegidas se conservan aunque sean de otro año.
function streamListaCandidatas_(seleccion){
  const anio=new Date().getFullYear();
  return (DB.actividades||[]).filter(a=>{
    const y=anioDeFecha(a.fechaInicio)||anioDeFecha(a.fechaFin);
    return y===anio || seleccion.has(String(a.id));
  }).sort((a,b)=>compararFechaCantoFirst(a,b,"fechaInicio"));
}
function saActualizarContador_(){
  const n=document.querySelectorAll("#sa_lista input:checked").length;
  document.getElementById("sa_contador").textContent=n?(n===1?"1 seleccionada":n+" seleccionadas"):"Elige al menos una";
}
// ---- Formulario de Staff: fecha + hora / minutos / AM-PM por separado ----
let _saEditando=null; // inicio del stream que se está editando (null = uno nuevo)
(function(){
  const h=document.getElementById("sa_hora"), m=document.getElementById("sa_min");
  for(let i=1;i<=12;i++) h.insertAdjacentHTML("beforeend",`<option value="${i}">${i}</option>`);
  for(let i=0;i<60;i++){ const v=String(i).padStart(2,"0"); m.insertAdjacentHTML("beforeend",`<option value="${v}">${v}</option>`); }
})();
function saPonerInicio_(inicio){
  const ok=inicio && streamInicioMs_(inicio)!==null;
  const H=ok?parseInt(inicio.slice(11,13),10):20;
  document.getElementById("sa_fecha").value=ok?inicio.slice(0,10):"";
  document.getElementById("sa_hora").value=String((H%12)||12);
  document.getElementById("sa_min").value=ok?inicio.slice(14,16):"00";
  document.getElementById("sa_ampm").value=H>=12?"PM":"AM";
}
function saLeerInicio_(){
  const f=document.getElementById("sa_fecha").value; if(!f) return "";
  const h12=parseInt(document.getElementById("sa_hora").value,10);
  const H=(h12%12)+(document.getElementById("sa_ampm").value==="PM"?12:0);
  return f+"T"+String(H).padStart(2,"0")+":"+document.getElementById("sa_min").value;
}
function saActualizarResumen_(){
  const inicio=saLeerInicio_();
  document.getElementById("sa_fechaLarga").textContent=inicio?streamFechaLarga_(inicio)+" · "+streamHoraTexto_(inicio.slice(11,16)):"";
  const av=document.getElementById("sa_aviso");
  const choca=!!inicio && getStreams_().some(st=>st.inicio===inicio && st.inicio!==_saEditando);
  av.textContent=choca?"Ya hay un stream a esa fecha y hora: al guardar se unificarán sus actividades.":"";
  av.classList.toggle("hidden",!choca);
}
function saRenderAgendados_(){
  const todos=getStreams_();
  const lista=todos.filter(st=>!streamTerminado_(st)).concat(todos.filter(streamTerminado_).reverse());
  document.getElementById("sa_agendadosWrap").classList.toggle("hidden",!lista.length);
  document.getElementById("sa_agCuenta").textContent=lista.length;
  document.getElementById("sa_agendados").innerHTML=lista.map(st=>{
    const pasado=streamTerminado_(st), n=st.actividades.length;
    return `<div class="stream-ag-item${pasado?" pasado":""}"><div class="stream-ag-txt"><b>${escHtml(streamFechaLarga_(st.inicio))}</b><span>${escHtml(streamHoraTexto_(st.inicio.slice(11,16)))} · ${n} ${n===1?"actividad":"actividades"}${pasado?" · pasado":""}${st.propias.length?" · incluye stream de actividad":""}</span>${st.nombre?`<span>📺 ${escHtml(st.nombre)}</span>`:""}</div><button type="button" class="btn-small btn-admin" data-sa-edit="${escAttr(st.inicio)}" title="Editar" aria-label="Editar"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l4-1L19 8a2.1 2.1 0 0 0-3-3L5 16zM14 7l3 3"/></svg></button>${st.enAgenda?`<button type="button" class="btn-small btn-danger" data-sa-del="${escAttr(st.inicio)}" title="Quitar" aria-label="Quitar"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/></svg></button>`:""}</div>`;
  }).join("");
}
// Llena el formulario: vacío (stream nuevo) o con los datos de un stream ya agendado (editar).
function saCargar_(inicio){
  const st=inicio?getStreams_().find(x=>x.inicio===inicio):null;
  _saEditando=st?st.inicio:null;
  const sel=new Set(st?st.actividades.map(String):[]);
  saPonerInicio_(st?st.inicio:"");
  document.getElementById("sa_lista").innerHTML=streamListaCandidatas_(sel).map(a=>streamItemHTML_(a,"elegir",sel.has(String(a.id)),!!st&&st.propias.includes(String(a.id)))).join("")
    || `<div class="empty-state">Todavía no hay actividades de este año.</div>`;
  const ed=document.getElementById("sa_edicion");
  ed.classList.toggle("hidden",!st);
  ed.textContent=st?"✏️ Editando el stream del "+streamFechaLarga_(st.inicio)+", "+streamHoraTexto_(st.inicio.slice(11,16)):"";
  saRenderAgendados_(); saActualizarContador_(); saActualizarResumen_();
  snapshotModalForm("streamAgendaModal");
  const box=document.querySelector("#streamAgendaModal .modal-box"); if(box) box.scrollTop=0;
}
function abrirStreamAgendaModal(inicio){ saCargar_(inicio||null); openModal("streamAgendaModal"); }
async function guardarStreams_(lista, msgOk){
  try{ if(lista.length) localStorage.setItem("tph_streamagenda",JSON.stringify(lista)); else localStorage.removeItem("tph_streamagenda"); }catch(e){}
  DB.streamAgenda=lista;
  renderProximoStream();
  renderTodoPreservandoScroll_(); // las tarjetas de las actividades incluidas muestran el stream igual que el propio
  const r=await apiPost({action:"guardarStreamAgenda",config:lista},null,true);
  toast(r&&r.ok?msgOk:"⚠️ Guardado solo en este dispositivo: "+((r&&r.error)||"el servidor no respondió"),3500);
}
document.getElementById("agendarStreamBtn").onclick=()=>abrirStreamAgendaModal();
document.getElementById("proximoStream").onclick=abrirStreamInfoModal;
document.getElementById("sa_lista").addEventListener("change",e=>{
  const i=e.target;
  if(!i || i.type!=="checkbox") return;
  i.closest(".stream-item").classList.toggle("sel",i.checked);
  saActualizarContador_();
});
["sa_fecha","sa_hora","sa_min","sa_ampm"].forEach(id=>{
  const el=document.getElementById(id);
  el.addEventListener("input",saActualizarResumen_); el.addEventListener("change",saActualizarResumen_);
});
document.getElementById("sa_agendados").addEventListener("click",async e=>{
  const b=e.target.closest("button"); if(!b) return;
  if(b.dataset.saEdit){ saCargar_(b.dataset.saEdit); return; }
  if(b.dataset.saDel){
    const ini=b.dataset.saDel;
    if(!await confirmarAccion("¿Quitar este stream agendado?")) return;
    const lista=getStreamsAgenda_().filter(st=>st.inicio!==ini);
    guardarStreams_(lista,"✅ Stream quitado"); // la parte síncrona ya actualizó DB, se repinta de una
    if(_saEditando===ini) saCargar_(null); else { saRenderAgendados_(); saActualizarResumen_(); }
  }
});
document.getElementById("streamAgendaForm").addEventListener("submit",e=>{
  e.preventDefault();
  const inicio=saLeerInicio_();
  if(!inicio){ toast("Falta la fecha del stream"); return; }
  const ids=[...document.querySelectorAll("#sa_lista input:checked")].map(i=>i.value);
  if(!ids.length){ toast("Elige al menos una actividad"); return; }
  // Los pasados se aceptan y se conservan. Si se edita uno, se reemplaza; si otro tiene la misma fecha y hora, normalizarStreams_ los une.
  // Las actividades con stream propio no se guardan en la agenda (ya viven en su actividad y se fusionan solas).
  const editado=_saEditando?getStreams_().find(st=>st.inicio===_saEditando):null;
  const propias=editado?editado.propias.map(String):[];
  let lista=getStreamsAgenda_();
  const existia=getStreams_().some(st=>st.inicio===inicio && st.inicio!==_saEditando);
  if(_saEditando) lista=lista.filter(st=>st.inicio!==_saEditando);
  const idsAg=ids.filter(id=>!propias.includes(String(id)));
  if(idsAg.length) lista.push({inicio,actividades:idsAg});
  closeModal("streamAgendaModal");
  guardarStreams_(normalizarStreams_(lista), existia?"✅ Stream unificado con el de esa fecha y hora":(_saEditando?"✅ Stream actualizado":"✅ Stream agendado"));
});
// Para que "hoy/mañana" y el fin del stream se actualicen sin recargar la página.
setInterval(renderProximoStream,60000);
document.addEventListener("visibilitychange",()=>{ if(!document.hidden) renderProximoStream(); });

// ============ MIEMBROS: ORDENAR / CONTAR ============
const ORDEN_OPCIONES=[
  ["normal","Orden normal (Reinas, Staff, Miembros)"],
  ["rango","Por rango vocal"],
  ["mes","Por mes de cumpleaños"],
  ["categoria","Por categoría: Canto · Ambos · Doblaje"],
  ["generacion","Por generación"]
];
// Texto del rango tal como se ve en la tarjeta: rango + subtipo (columnas separadas en la BD), ej. "Mezzosoprano" + "lírico" -> "Mezzosoprano lírico".
// Solo se usa para MOSTRAR y buscar; filtros, orden y contadores siguen usando rangoVocal solo.
function rangoVocalCompleto_(m){
  return [String((m&&m.rangoVocal)||"").trim(), String((m&&m.subtipoVocal)||"").trim()].filter(Boolean).join(" ");
}
const RANGOS_ORDEN_=["soprano","mezzosoprano","mezzo","contralto","alto","tenor","baritono","bajo"];
function rangosDe_(m){ // "Soprano, Alto" cuenta como 2 rangos por separado
  return String(m.rangoVocal||"").split(",").map(x=>x.trim()).filter(Boolean);
}
function capitalizar_(t){ return t.charAt(0).toUpperCase()+t.slice(1); }
function filaMiembroOrdenHTML_(m){
  return `<div class="member-row" data-member="${escAttr(m.id)}">
    ${avatarImgTag(m)}
    <div class="m-info">
      <div class="m-name">${escHtml(m.nombre||"")}</div>
      <div class="badges-row">
        ${esTrue(m.fundadora)||esTrue(m.lider)?`<span class="badge badge-reina">👑</span>`:""}
        ${esTrue(m.staff)?`<span class="badge badge-staff">💎 Staff</span>`:""}
        ${esTrue(m.canto)?`<span class="badge badge-canto">${rolIco_("canto")} Canto</span>`:""}
        ${esTrue(m.doblaje)?`<span class="badge badge-doblaje">${rolIco_("doblaje")} Doblaje</span>`:""}
        ${esTrue(m.conserje)?`<span class="badge badge-conserje">🧹 Conserje</span>`:""}
        ${esTrue(m.inactivo)?`<span class="badge badge-inactivo">${rolIco_("zzz")} Inactivo</span>`:""}${badgeJustificado_(m)}
      </div>
    </div>
  </div>`;
}
const porNombre_=(a,b)=>(a.nombre||"").localeCompare(b.nombre||"");
function gruposMiembros_(lista){
  // Devuelve [{titulo, miembros:[{m, dia?}]}] según miembrosOrden
  const grupos=[];
  if(miembrosOrden==="rango"){
    const mapa=new Map();
    lista.forEach(m=>{
      const r=rangosDe_(m);
      (r.length?r:[""]).forEach(x=>{
        const k=normalizar(x);
        if(!mapa.has(k)) mapa.set(k,{titulo:x?capitalizar_(x):"Sin rango vocal",k,miembros:[]});
        mapa.get(k).miembros.push({m});
      });
    });
    const idx=k=>{ const i=RANGOS_ORDEN_.indexOf(k); return i<0?100:i; };
    [...mapa.values()].sort((a,b)=>(a.k===""?1:0)-(b.k===""?1:0)||idx(a.k)-idx(b.k)||a.k.localeCompare(b.k))
      .forEach(g=>{ g.miembros.sort((a,b)=>porNombre_(a.m,b.m)); grupos.push(g); });
  } else if(miembrosOrden==="mes"){
    const meses=Array.from({length:12},(_,i)=>({titulo:MESES_LARGO[i],miembros:[]}));
    const sin={titulo:"Sin fecha de cumpleaños",miembros:[]};
    lista.forEach(m=>{
      const f=toDateInputCumple(m.cumpleanos).match(/^\d{4}-(\d{2})-(\d{2})$/);
      if(f){ meses[parseInt(f[1],10)-1].miembros.push({m,dia:parseInt(f[2],10)}); } else sin.miembros.push({m});
    });
    meses.forEach(g=>g.miembros.sort((a,b)=>a.dia-b.dia||porNombre_(a.m,b.m)));
    sin.miembros.sort((a,b)=>porNombre_(a.m,b.m));
    meses.concat([sin]).forEach(g=>{ if(g.miembros.length) grupos.push(g); });
  } else if(miembrosOrden==="categoria"){
    const g={canto:{titulo:"🎤 Canto",miembros:[]},ambos:{titulo:"🎤🎙️ Ambos",miembros:[]},doblaje:{titulo:"🎙️ Doblaje",miembros:[]},nada:{titulo:"Sin categoría",miembros:[]}};
    lista.forEach(m=>{
      const c=esTrue(m.canto), d=esTrue(m.doblaje);
      g[c&&d?"ambos":c?"canto":d?"doblaje":"nada"].miembros.push({m});
    });
    ["canto","ambos","doblaje","nada"].forEach(k=>{ g[k].miembros.sort((a,b)=>porNombre_(a.m,b.m)); if(g[k].miembros.length) grupos.push(g[k]); });
  } else if(miembrosOrden==="generacion"){
    const mapa=new Map(), sin={titulo:"Sin generación",miembros:[]};
    lista.forEach(m=>{
      const n=parseInt(m.generacionNum,10);
      if(isNaN(n)){ sin.miembros.push({m}); return; }
      if(!mapa.has(n)) mapa.set(n,{titulo:fmtGeneracion(n),miembros:[]});
      mapa.get(n).miembros.push({m});
    });
    const ord=(a,b)=>String(toDateInput(a.m.fechaIngreso)||"9999").localeCompare(String(toDateInput(b.m.fechaIngreso)||"9999"))||((Number(a.m.id)||0)-(Number(b.m.id)||0));
    [...mapa.keys()].sort((a,b)=>a-b).forEach(n=>{ const x=mapa.get(n); x.miembros.sort(ord); grupos.push(x); });
    if(sin.miembros.length){ sin.miembros.sort(ord); grupos.push(sin); }
  }
  return grupos;
}
function renderMiembrosOrdenado_(filtrar){
  document.getElementById("miembrosFijas").classList.add("hidden");
  const lista=DB.miembros.filter(m=>m.nombre && String(m.nombre).trim()!=="" && filtrar(m));
  const grupos=gruposMiembros_(lista);
  document.getElementById("miembrosList").innerHTML=grupos.length?grupos.map(g=>`
    <div class="orden-titulo">${escHtml(g.titulo)}<span>${g.miembros.length}</span></div>
    <div class="orden-grupo">${g.miembros.map(x=>miembrosOrden==="mes"
      ?`<div class="mes-fila"><div class="mes-dia">${x.dia||""}</div>${filaMiembroOrdenHTML_(x.m)}</div>`
      :filaMiembroOrdenHTML_(x.m)).join("")}</div>`).join(""):`<div class="empty-state">Sin resultados.</div>`;
  document.querySelectorAll("[data-member]").forEach(el=>el.onclick=()=>openMemberModal(el.dataset.member));
  bindAvatarFallbacks();
}
function actualizarBotonFiltroMiembros_(){
  document.getElementById("miembrosFiltroBtn").classList.toggle("on",miembrosOrden!=="normal");
}
document.getElementById("miembrosFiltroBtn").onclick=()=>{
  document.getElementById("miembrosOrdenOpciones").innerHTML=ORDEN_OPCIONES.map(([k,t])=>
    `<button type="button" class="orden-opcion${k===miembrosOrden?" sel":""}" data-orden="${k}">${t}</button>`).join("");
  document.querySelectorAll("#miembrosOrdenOpciones [data-orden]").forEach(b=>b.onclick=()=>{
    miembrosOrden=b.dataset.orden; actualizarBotonFiltroMiembros_(); closeModal("miembrosOrdenModal");
    renderMiembros(document.getElementById("searchMiembros").value);
    document.body.scrollTo({top:0});
  });
  openModal("miembrosOrdenModal");
};
document.getElementById("miembrosBoteBtn").onclick=abrirBote_;
document.getElementById("miembrosContarBtn").onclick=()=>{
  const ms=DB.miembros.filter(m=>m.nombre && String(m.nombre).trim()!=="");
  const staff=ms.filter(m=>esTrue(m.staff)).length;
  const rangos=new Map();
  ms.forEach(m=>rangosDe_(m).forEach(r=>{ const k=normalizar(r); if(!rangos.has(k)) rangos.set(k,{t:capitalizar_(r),n:0}); rangos.get(k).n++; }));
  const idx=k=>{ const i=RANGOS_ORDEN_.indexOf(k); return i<0?100:i; };
  const filas=(a)=>a.map(([t,n,buscar])=>buscar
    ?`<div class="conteo-fila conteo-click" role="button" tabindex="0" data-buscar="${escHtml(buscar)}"><span>${escHtml(t)}</span><strong>${n}</strong></div>`
    :`<div class="conteo-fila"><span>${escHtml(t)}</span><strong>${n}</strong></div>`).join("");
  document.getElementById("miembrosConteoContenido").innerHTML=
    filas([["Integrantes totales",ms.length],["Staff",staff,"Staff"],["Miembros",ms.length-staff,"Miembros"],["Canto",ms.filter(m=>esTrue(m.canto)).length,"Canto"],["Doblaje",ms.filter(m=>esTrue(m.doblaje)).length,"Doblaje"],["Inactivo",ms.filter(m=>esTrue(m.inactivo)).length,"Inactivo"]])+
    `<div class="section-label" style="text-align:left;">🎵 Rangos vocales</div>`+
    (rangos.size?filas([...rangos.entries()].sort((a,b)=>idx(a[0])-idx(b[0])||a[0].localeCompare(b[0])).map(([k,v])=>[v.t,v.n,v.t])):`<div class="empty-state">Sin rangos registrados.</div>`);
  document.querySelectorAll("#miembrosConteoContenido [data-buscar]").forEach(el=>{
    const ir=()=>{
      const inp=document.getElementById("searchMiembros");
      inp.value=el.dataset.buscar;
      closeModal("miembrosConteoModal");
      inp.dispatchEvent(new Event("input",{bubbles:true}));
      document.body.scrollTo({top:0});
    };
    el.onclick=ir;
    el.onkeydown=e=>{ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); ir(); } };
  });
  openModal("miembrosConteoModal");
};
