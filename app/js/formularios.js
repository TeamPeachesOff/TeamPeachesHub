/* ---------- pill switches (categoría / participación) ---------- */
function setSwitchPill(containerId, val){ document.getElementById(containerId).querySelectorAll("button").forEach(b=>b.classList.toggle("sel", b.dataset.val===val)); }
function getSwitchPillValue(containerId){ const sel=document.querySelector(`#${containerId} button.sel`); return sel?sel.dataset.val:""; }
bindSwitchPill("af_categoriaSwitch");
bindSwitchPill("af_participacionSwitch");
bindSwitchPill("af_dobleSwitch");

// El switch de Discord no usa bindSwitchPill genérico: a diferencia de categoría/participación,
// acá SÍ hace falta interceptar el click cuando se prende "Enviar anuncio" y la actividad ya se
// había anunciado antes (dataset.yaAnunciado, seteado en openActivityForm) — se pide confirmación
// extra para evitar reanuncios por accidente, pero sin bloquearlo: si la persona confirma, se deja
// prender igual.
(function bindDiscordSwitch(){
  const box=document.getElementById("af_discordSwitch");
  box.querySelectorAll("button").forEach(btn=>{
    btn.onclick=async()=>{
      if(btn.dataset.val==="1" && document.getElementById("activityForm").dataset.yaAnunciado==="1"){
        const ok=await confirmarAccion("⚠️ ¿SEGURO QUE LO QUIERES ANUNCIAR EN DISCORD? ESTO YA SE ANUNCIÓ ANTES. SOLO CONTINÚA SI SABES LO QUE HACES, RANA 🐸");
        if(!ok) return;
      }
      box.querySelectorAll("button").forEach(b=>b.classList.remove("sel"));
      btn.classList.add("sel");
    };
  });
})();

// El botón de copiar hashtags ahora vive anclado a la tarjeta (visible para cualquiera, no solo
// admins) — se bindea dinámicamente en attachCardEvents() porque hay uno por tarjeta, no uno solo
// fijo como cuando vivía dentro del form.
async function copiarHashtagsDeActividad(idActividad){
  const a=DB.actividades.find(x=>String(x.id)===String(idActividad));
  const tags=extraerHashtags(a?a.descripcion:"");
  if(!tags.length){ toast("No hay hashtags en la descripción ❌"); return; }
  try{
    await navigator.clipboard.writeText(tags.join(" "));
    toast("Hashtags copiados ✅ ("+tags.length+")");
  }catch(err){
    toast("No se pudo copiar (permiso del navegador) ❌");
  }
}

/* ---------- textarea auto-ajustable (Ticket 1) ---------- */
// Crece con el contenido en vez de mostrar scrollbar interna. Se aplica a TODOS los
// textareas del sitio (no solo los de Actividades), y se re-dispara cada vez que se
// asigna .value por JS (abrir para editar), no solo cuando el usuario escribe/pega.
function autoExpandTextarea(el){
  if(!el) return;
  el.style.height="auto";
  el.style.height=Math.max(el.scrollHeight, 120)+"px";
}
document.querySelectorAll("textarea").forEach(t=>{
  t.addEventListener("input", ()=>autoExpandTextarea(t));
  t.addEventListener("paste", ()=>setTimeout(()=>autoExpandTextarea(t), 0));
});

/* ---------- form actividad ---------- */
document.getElementById("addActBtn").onclick=()=>openActivityForm(null, false);

function openActivityForm(id, esAnuarioItem, secreta, alGuardar){
  const a=secreta&&secreta.id?secreta:id?(esAnuarioItem?DB.anuario:DB.actividades).find(x=>String(x.id)===String(id)):null;
  document.getElementById("activityFormTitle").textContent=a?(esAnuarioItem?"Editar tarjeta del Anuario":"Editar actividad"):"Nueva actividad";
  document.getElementById("af_id").value=a?a.id:"";
  document.getElementById("af_titulo").value=a?a.titulo||"":"";
  document.getElementById("af_imagenUrl").value=a?a.imagenUrl||"":"";
  document.getElementById("af_imagenFile").value=""; document.getElementById("af_uploadStatus").textContent=(a&&a.imagenUrl)?"Imagen actual guardada ✅ (sube otra para reemplazarla)":"";
  document.getElementById("af_waBox").classList.add("hidden"); document.getElementById("af_waText").value=""; document.getElementById("af_waStatus").textContent="";
  document.getElementById("af_descripcion").value=a?a.descripcion||"":"";
  document.getElementById("af_streamNombre").value=a?a.streamNombre||"":"";
  document.getElementById("af_streamFecha").value=a?toDateInput(a.streamFecha):"";
  document.getElementById("af_streamHora").value=a?toTimeHHMM(a.streamHora):"";
  document.getElementById("af_wishlist").value=a?a.wishlist||"":"";
  document.getElementById("af_fechaInicio").value=a?toDateInput(a.fechaInicio):"";
  document.getElementById("af_fechaFin").value=a?toDateInput(a.fechaFin):"";
  document.getElementById("af_linkForms").value=a?a.linkForms||"":"";
  sincronizarSelectorLinkForms_(true);
  if(!enlacesStaff) cargarEnlacesStaff().then(()=>sincronizarSelectorLinkForms_(true));
  document.getElementById("af_linkUnirse").value=a?a.linkUnirse||"":"";
  document.getElementById("af_linkScript").value=a?a.linkScript||"":"";
  document.getElementById("af_scriptFile").value=""; document.getElementById("af_scriptStatus").textContent="";
  document.getElementById("af_customButtons").innerHTML="";
  botonesPersonalizadosDe(a||{}).forEach(agregarFilaBotonPersonalizado);
  cargarSyncEnForm_(a||{});
  setSwitchPill("af_categoriaSwitch", a?(a.categoria||""):"");
  setSwitchPill("af_participacionSwitch", a?(a.participacion||"opcional"):"opcional");
  setSwitchPill("af_dobleSwitch", (a && esTrue(a.dobleEspacio)) ? "1" : "0");
  const esAnuarioActual=!!esAnuarioItem;
  document.getElementById("activityForm").dataset.modoAnuario=esAnuarioActual?"1":"0";
  document.getElementById("af_anuarioFields").classList.toggle("hidden", !esAnuarioActual);
  document.getElementById("af_dobleGroup").classList.toggle("hidden", esAnuarioActual);
  document.getElementById("af_waGroup").classList.toggle("hidden", esAnuarioActual);
  document.getElementById("af_ganadorCanto").value=a?a.ganadorCanto||"":"";
  document.getElementById("af_ganadorDoblaje").value=a?a.ganadorDoblaje||"":"";
  document.getElementById("af_menciones").value=a?a.mencionesHonorificas||"":"";
  document.getElementById("af_grupales").value=a?a.grupales||"":"";
  // Anuncio a Discord: el switch SIEMPRE arranca apagado (nueva actividad o edición), para
  // evitar reenvíos accidentales. Si esta actividad ya se anunció antes, se guarda ese dato en
  // el dataset del form (lo usa bindDiscordSwitch para decidir si hace falta advertir) y se
  // muestra un aviso informativo debajo del switch.
  const yaAnunciado=!!(a && a.anuncioDiscordEnviado);
  document.getElementById("activityForm").dataset.yaAnunciado=yaAnunciado?"1":"0";
  setSwitchPill("af_discordSwitch","0");
  document.getElementById("af_discordStatus").textContent=yaAnunciado?"ℹ️ Esta actividad ya se anunció antes en Discord.":"";
  document.getElementById("af_discordGroup").classList.toggle("hidden", esAnuarioActual);
  prepararSecreta_(secreta, !!a, esAnuarioActual, alGuardar);
  openModal("activityFormModal");
  // Los valores se asignaron por JS, no por tipeo, así que el 'input' event no se dispara solo:
  // hay que forzar el ajuste de altura acá para que abra ya con el tamaño correcto.
  document.querySelectorAll("#activityFormModal textarea").forEach(autoExpandTextarea);
}
/* ---------- Selector de enlace de entrega (4 enlaces de ENTREGA definidos en Enlaces de Staff + Nuevo) ---------- */
// OJO: son claves distintas a las de edición de Staff (CFG_ENTREGA_*): estas son las que se les da a los miembros.
const NOMBRES_ENLACE_ENTREGA_={CFG_FORM_ENTREGA_OFICIAL_CANTO_LINK:"Canto Oficial",CFG_FORM_ENTREGA_SEMANAL_CANTO_LINK:"Canto Semanal",CFG_FORM_ENTREGA_OFICIAL_DOBLAJE_LINK:"Doblaje Oficial",CFG_FORM_ENTREGA_SEMANAL_DOBLAJE_LINK:"Doblaje Semanal"};
function normalizarUrlLink_(u){ return String(u||"").trim().toLowerCase().replace(/^https?:\/\//,"").replace(/^www\./,"").replace(/[?#].*$/,"").replace(/\/+$/,""); }
// desdeValor=true: deduce la opción comparando el link que ya hay en el campo con los 4 definidos
// (si coincide con uno se marca ese; si no coincide con ninguno queda como "Nuevo Enlace" / personalizado).
function sincronizarSelectorLinkForms_(desdeValor){
  const sel=document.getElementById("af_linkFormsSel"), inp=document.getElementById("af_linkForms"), st=document.getElementById("af_linkFormsStatus");
  const enl=enlacesStaff||{};
  Array.from(sel.options).forEach(o=>{
    if(o.value==="nuevo") return;
    o.textContent=NOMBRES_ENLACE_ENTREGA_[o.value]+(enl[o.value]?"":" (sin configurar)");
  });
  if(desdeValor){
    const actual=normalizarUrlLink_(inp.value);
    const clave=actual?Object.keys(NOMBRES_ENLACE_ENTREGA_).find(k=>enl[k]&&normalizarUrlLink_(enl[k])===actual):null;
    sel.value=clave||"nuevo";
    if(clave) inp.value=enl[clave];   // deja el valor exacto que está definido
  }
  const esNuevo=sel.value==="nuevo";
  if(!esNuevo && !desdeValor) inp.value=enl[sel.value]||"";
  inp.readOnly=!esNuevo; inp.style.opacity=esNuevo?"1":"0.7";
  if(!esNuevo) st.textContent=enl[sel.value]?"":(enl[sel.value]===undefined?"⚠️ Falta registrar este enlace en el backend (Code.gs, CONFIG_ENLACES).":"⚠️ Este enlace aún no está configurado: ponlo en Enlaces de Staff.");
  else st.textContent=inp.value.trim()?"ℹ️ Enlace personalizado (no coincide con ninguno de los 4 definidos).":"";
}
document.getElementById("af_linkFormsSel").addEventListener("change",()=>{
  const sel=document.getElementById("af_linkFormsSel");
  if(sel.value==="nuevo") document.getElementById("af_linkForms").value=""; // al pasar a "Nuevo", se limpia el enlace fijo anterior
  sincronizarSelectorLinkForms_(false);
  if(sel.value==="nuevo") document.getElementById("af_linkForms").focus();
});
document.getElementById("af_linkForms").addEventListener("input",()=>{ if(document.getElementById("af_linkFormsSel").value==="nuevo") sincronizarSelectorLinkForms_(true); });

/* ---------- Pegar mensaje de WhatsApp: detecta el formato y autollena el formulario ---------- */
const MESES_WA_={enero:1,febrero:2,marzo:3,abril:4,mayo:5,junio:6,julio:7,agosto:8,septiembre:9,setiembre:9,octubre:10,noviembre:11,diciembre:12};
function parsearMensajeWhatsapp_(raw){
  const out={};
  let texto=String(raw||"")
    .replace(/[\u2066-\u2069\u200e\u200f\u202a-\u202e\u200b]/g,"")   // marcas invisibles que mete WhatsApp (@⁨Chat general⁩)
    .replace(/\u00a0/g," ").replace(/\r/g,"");
  // Menciones sueltas (@Chat general): la línea desaparece
  texto=texto.split("\n").filter(l=>!/^\s*@\S/.test(l)).join("\n");
  const lineas=texto.split("\n");
  const iTitulo=lineas.findIndex(l=>l.trim());
  if(iTitulo===-1) return out;
  // Título: primera línea, sin asteriscos, espacios dobles colapsados (los emojis se quedan)
  out.titulo=lineas[iTitulo].replace(/\*/g,"").replace(/\s{2,}/g," ").trim();
  // Fin de la descripción: primera línea que EMPIEZA con "Fecha de entrega/envío" o "Entrega de la actividad"
  const reCorte=/^[^\p{L}\d]*(?:fecha\s+de\s+(?:entrega|env[ií]o)|entrega\s+de\s+la\s+actividad)/iu;
  let iCorte=lineas.findIndex((l,i)=>i>iTitulo&&reCorte.test(l.trim()));
  if(iCorte===-1) iCorte=lineas.length;
  let desc=lineas.slice(iTitulo+1,iCorte).join("\n");
  desc=desc.replace(/^[ \t]*>[ \t]?/gm,"");                                    // el > se borra
  desc=desc.replace(/\*+\s*(Indicaci[oó]n)\s*:\s*\*+/gi,"$1:").replace(/\*+\s*(Indicaci[oó]n)\s*\*+\s*:/gi,"$1:"); // la tarjeta ya resalta "Indicación"
  desc=desc.replace(/\*{1,3}([^*\n]+?)\*{1,3}/g,"**$1**");                     // *x* de WhatsApp -> **x** (negrita)
  desc=desc.replace(/[ \t]+$/gm,"").replace(/\n{3,}/g,"\n\n").trim();
  out.descripcion=desc;
  // Fechas
  const plano=texto.replace(/\*/g,"");
  const nom="([a-záéíóúñ]+)", dia="(?:d[ií]a\\s+)?(\\d{1,2})", anio="(?:\\s+(?:de|del)\\s+(\\d{4}))?";
  const reRango=new RegExp("del?\\s+"+dia+"\\s+de\\s+"+nom+anio+"\\s+(?:hasta|al)\\s+(?:el\\s+)?"+dia+"\\s+de\\s+"+nom+anio,"i");
  const hoyAnio=new Date().getFullYear();
  const pad=n=>String(n).padStart(2,"0");
  let m=plano.match(reRango);
  if(m && MESES_WA_[m[2].toLowerCase()] && MESES_WA_[m[5].toLowerCase()]){
    const mi=MESES_WA_[m[2].toLowerCase()], mf=MESES_WA_[m[5].toLowerCase()];
    const yi=m[3]?+m[3]:hoyAnio;
    let yf=m[6]?+m[6]:yi;
    if(!m[6] && (mf<mi || (mf===mi && +m[4]<+m[1]))) yf=yi+1;
    out.fechaInicio=yi+"-"+pad(mi)+"-"+pad(+m[1]);
    out.fechaFin=yf+"-"+pad(mf)+"-"+pad(+m[4]);
  }else{
    const m2=plano.match(new RegExp("hasta\\s+(?:el\\s+)?"+dia+"\\s+de\\s+"+nom+anio,"i"));
    if(m2 && MESES_WA_[m2[2].toLowerCase()]) out.fechaFin=(m2[3]?+m2[3]:hoyAnio)+"-"+pad(MESES_WA_[m2[2].toLowerCase()])+"-"+pad(+m2[1]);
  }
  // Enlace de entrega: solo el del formulario (se ignora el de la página oficial)
  const urls=(texto.match(/https?:\/\/[^\s]+/g)||[]).map(u=>u.replace(/[)\].,;:!?]+$/,""));
  out.linkForms=urls.find(u=>/forms\.gle|docs\.google\.com\/forms|forms\.office|typeform/i.test(u)) || urls.find(u=>!/teampeachesoff\.github\.io/i.test(u)) || "";
  // Categoría por el título
  const t=out.titulo.toLowerCase(), iD=t.indexOf("doblaje"), iC=t.indexOf("canto");
  if(iD>-1 && (iC===-1||iD<iC)) out.categoria="doblaje"; else if(iC>-1) out.categoria="canto";
  return out;
}
function aplicarMensajeWhatsapp_(){
  const st=document.getElementById("af_waStatus");
  const d=parsearMensajeWhatsapp_(document.getElementById("af_waText").value);
  if(!d.titulo){ st.textContent="⚠️ No reconocí el mensaje, revisa que esté completo."; return; }
  const llenados=["título"];
  document.getElementById("af_titulo").value=d.titulo;
  if(d.descripcion){ document.getElementById("af_descripcion").value=d.descripcion; llenados.push("descripción"); }
  if(d.fechaInicio){ document.getElementById("af_fechaInicio").value=d.fechaInicio; llenados.push("fecha de envío"); }
  if(d.fechaFin){ document.getElementById("af_fechaFin").value=d.fechaFin; llenados.push("fecha de entrega"); }
  if(d.linkForms){ document.getElementById("af_linkForms").value=d.linkForms; sincronizarSelectorLinkForms_(true); llenados.push("enlace del formulario"); }
  if(d.categoria){ setSwitchPill("af_categoriaSwitch", d.categoria); llenados.push("categoría"); }
  document.querySelectorAll("#activityFormModal textarea").forEach(autoExpandTextarea);
  document.getElementById("af_waBox").classList.add("hidden");
  document.getElementById("af_waText").value="";
  st.textContent="✅ Autollenado: "+llenados.join(", ")+(d.fechaInicio||d.fechaFin?"":" · ⚠️ no encontré las fechas, ponlas a mano")+". Revisa antes de guardar.";
}
document.getElementById("af_waBtn").onclick=()=>{
  const box=document.getElementById("af_waBox");
  box.classList.toggle("hidden");
  if(!box.classList.contains("hidden")) document.getElementById("af_waText").focus();
};
document.getElementById("af_waApply").onclick=aplicarMensajeWhatsapp_;
document.getElementById("af_waText").addEventListener("paste",()=>setTimeout(aplicarMensajeWhatsapp_,60));

document.getElementById("af_imagenFile").addEventListener("change", async(e)=>{
  const file=e.target.files[0]; if(!file) return;
  const st=document.getElementById("af_uploadStatus"); st.textContent="Subiendo imagen...";
  try{ const base64Data=await fileToBase64(file); const r=await apiPost({action:"uploadImage", filename:file.name, base64Data},"Subiendo imagen...");
    if(r.ok){ document.getElementById("af_imagenUrl").value=r.url; st.textContent="Imagen subida ✅"; } else st.textContent="Error: "+(r.error||"");
  }catch(err){ st.textContent="Error al leer la imagen"; }
});
document.getElementById("af_scriptFile").addEventListener("change", async(e)=>{
  const file=e.target.files[0]; if(!file) return;
  const st=document.getElementById("af_scriptStatus"); st.textContent="Subiendo PDF...";
  try{ const base64Data=await fileToBase64(file); const r=await apiPost({action:"uploadScript", filename:file.name, base64Data},"Subiendo PDF...");
    if(r.ok){ document.getElementById("af_linkScript").value=r.url; st.textContent="PDF subido ✅"; } else st.textContent="Error: "+(r.error||"");
  }catch(err){ st.textContent="Error al leer el archivo"; }
});
function agregarFilaBotonPersonalizado(datos){
  const contenedor=document.getElementById("af_customButtons");
  if(contenedor.children.length>=3) return;
  const fila=document.createElement("div"); fila.className="custom-btn-row";
  const texto=document.createElement("input"); texto.className="cb-texto"; texto.placeholder="Texto del botón"; texto.value=(datos&&datos.texto)||"";
  const url=document.createElement("input"); url.className="cb-url"; url.placeholder="https://..."; url.value=(datos&&datos.url)||"";
  const quitar=document.createElement("button"); quitar.type="button"; quitar.className="btn-small btn-danger"; quitar.style.width="100%"; quitar.textContent="Quitar"; quitar.onclick=()=>fila.remove();
  /* Subida de archivo propia del botón: acepta CUALQUIER tipo (audio/demos, video, imagen, PDF, zip, etc.).
     Reutiliza la acción «uploadAdjunto» del backend y deja el enlace resultante en el campo URL. */
  const archivo=document.createElement("input"); archivo.type="file"; archivo.className="cb-file"; archivo.setAttribute("autocomplete","off"); archivo.setAttribute("accept","*/*"); archivo.style.marginBottom="4px";
  const estado=document.createElement("div"); estado.className="upload-status"; estado.style.marginBottom="6px"; estado.textContent="O sube un archivo (audio, video, imagen, PDF, zip…)";
  archivo.addEventListener("change", async()=>{
    const f=archivo.files&&archivo.files[0]; if(!f) return;
    if(f.size>CB_MAX_BYTES_){ estado.textContent="El archivo pesa más de "+Math.round(CB_MAX_BYTES_/1048576)+" MB. Súbelo a Drive y pega el enlace."; archivo.value=""; return; }
    estado.textContent="Subiendo "+f.name+"...";
    try{
      const base64Data=await fileToBase64(f);
      const r=await apiPost({action:"uploadAdjunto", filename:f.name, base64Data},"Subiendo archivo...");
      if(r.ok){
        url.value=r.url; estado.textContent="Archivo subido ✅ ("+f.name+")";
        if(!texto.value.trim()) texto.value=cbEmojiArchivo_(f)+" "+f.name.replace(/\.[^.]+$/,"");
      } else estado.textContent="Error: "+(r.error||"no se pudo subir");
    }catch(err){ estado.textContent="Error al leer el archivo"; }
  });
  fila.append(texto,url,archivo,estado,quitar); contenedor.appendChild(fila);
}
const CB_MAX_BYTES_=25*1024*1024; // tope del lado del cliente (el payload viaja en base64 por Apps Script)
function cbEmojiArchivo_(f){
  const t=(f.type||"").toLowerCase(), n=(f.name||"").toLowerCase();
  if(t.startsWith("audio/")||/\.(mp3|wav|m4a|ogg|aac|flac|opus|wma)$/.test(n)) return "🎧";
  if(t.startsWith("video/")||/\.(mp4|mov|webm|mkv|avi)$/.test(n)) return "🎬";
  if(t.startsWith("image/")) return "🖼️";
  if(/\.(zip|rar|7z)$/.test(n)) return "🗜️";
  if(t==="application/pdf"||/\.pdf$/.test(n)) return "📄";
  return "📎";
}
document.getElementById("af_addCustomBtn").onclick=()=>agregarFilaBotonPersonalizado();
function leerBotonesPersonalizados(){
  return Array.from(document.querySelectorAll("#af_customButtons .custom-btn-row")).map(fila=>({texto:fila.querySelector(".cb-texto").value.trim(),url:fila.querySelector(".cb-url").value.trim()})).filter(b=>b.texto&&b.url).slice(0,3);
}
/* ---------- Sincronizar entregas desde un formulario (Google Forms → hoja de respuestas) ----------
   La configuración (hoja + texto de la columna B) viaja dentro de «botonesPersonalizados» como una entrada {sync:true,...} sin texto/url:
   botonesPersonalizadosDe() la ignora, así que no aparece como botón y no hace falta tocar el backend.
   SOLO AGREGA: nunca borra ni modifica entregas. Si algo se quita del formulario, en el Hub se queda. */
const HOJA_DE_FORM_={CFG_FORM_ENTREGA_OFICIAL_CANTO_LINK:"CFG_HOJA_ENTREGA_OFICIAL_CANTO_LINK",CFG_FORM_ENTREGA_SEMANAL_CANTO_LINK:"CFG_HOJA_ENTREGA_SEMANAL_CANTO_LINK",CFG_FORM_ENTREGA_OFICIAL_DOBLAJE_LINK:"CFG_HOJA_ENTREGA_OFICIAL_DOBLAJE_LINK",CFG_FORM_ENTREGA_SEMANAL_DOBLAJE_LINK:"CFG_HOJA_ENTREGA_SEMANAL_DOBLAJE_LINK"};
function hojasAncladasLocal_(){ try{ return JSON.parse(localStorage.getItem("tph_hojasAncladas")||"{}")||{}; }catch(_){ return {}; } }
// hoja de respuestas ligada al formulario ancla que usa la actividad (por el link de Forms, o por la clave elegida en el selector)
function hojaAncladaDe_(linkForms, claveForm){
  const enl=enlacesStaff||{}, loc=hojasAncladasLocal_();
  const ks=claveForm&&HOJA_DE_FORM_[claveForm]?[claveForm]:Object.keys(HOJA_DE_FORM_).filter(k=>enl[k]&&linkForms&&normalizarUrlLink_(enl[k])===normalizarUrlLink_(linkForms));
  for(const k of ks){ const h=(enl[HOJA_DE_FORM_[k]]||"")||loc[HOJA_DE_FORM_[k]]||""; if(h) return h; }
  return "";
}
const NOMBRES_HOJA_FORM_={CFG_HOJA_ENTREGA_OFICIAL_CANTO_LINK:"Canto Oficial",CFG_HOJA_ENTREGA_SEMANAL_CANTO_LINK:"Canto Semanal",CFG_HOJA_ENTREGA_OFICIAL_DOBLAJE_LINK:"Doblaje Oficial",CFG_HOJA_ENTREGA_SEMANAL_DOBLAJE_LINK:"Doblaje Semanal"};
// URL de la hoja ligada a una clave (Editar Enlaces → «Hoja de respuestas»); si el backend aún no la guarda, la de este navegador
function hojaUrlDeClave_(k){ const enl=enlacesStaff||{}; return (k&&((enl[k]||"")||hojasAncladasLocal_()[k]))||""; }
function syncFormDe_(a){
  try{ const b=JSON.parse(a&&a.botonesPersonalizados||"[]"); const x=Array.isArray(b)&&b.find(v=>v&&v.sync); return x?{hoja:String(x.hoja||""),hojaClave:String(x.hojaClave||""),texto:String(x.texto||""),activo:x.activo!==false}:null; }catch(_){ return null; }
}
// Selector de hoja (igual que el de enlace de entrega: 4 definidos + Nuevo Enlace)
function sincronizarSelectorHoja_(){
  const sel=document.getElementById("af_syncHojaSel"), inp=document.getElementById("af_syncHoja"), esNuevo=sel.value==="nuevo";
  Array.from(sel.options).forEach(o=>{ if(o.value!=="nuevo") o.textContent=NOMBRES_HOJA_FORM_[o.value]+(hojaUrlDeClave_(o.value)?"":" (sin configurar)"); });
  if(!esNuevo) inp.value=hojaUrlDeClave_(sel.value);
  inp.readOnly=!esNuevo; inp.style.opacity=esNuevo?"1":"0.7";
}
function cargarSyncEnForm_(a){
  const sy=syncFormDe_(a), sel=document.getElementById("af_syncHojaSel"), inp=document.getElementById("af_syncHoja");
  document.getElementById("af_syncTexto").value=sy?sy.texto:"";
  document.getElementById("af_syncActivo").value=(!sy||sy.activo)?"1":"0";
  document.getElementById("af_syncStatus").textContent="";
  if(sy&&sy.hojaClave&&NOMBRES_HOJA_FORM_[sy.hojaClave]) sel.value=sy.hojaClave;
  else if(sy&&sy.hoja){ sel.value="nuevo"; inp.value=sy.hoja; }
  else{ const f=document.getElementById("af_linkFormsSel").value; sel.value=HOJA_DE_FORM_[f]||"CFG_HOJA_ENTREGA_OFICIAL_CANTO_LINK"; }
  sincronizarSelectorHoja_();
}
document.getElementById("af_syncHojaSel").addEventListener("change",()=>{
  const sel=document.getElementById("af_syncHojaSel"); if(sel.value==="nuevo"){ document.getElementById("af_syncHoja").value=""; }
  sincronizarSelectorHoja_(); if(sel.value==="nuevo") document.getElementById("af_syncHoja").focus();
});
// si aún no hay texto de conexión, al cambiar el formulario de entrega se sugiere su hoja
document.getElementById("af_linkFormsSel").addEventListener("change",()=>{
  const f=document.getElementById("af_linkFormsSel").value;
  if(!document.getElementById("af_syncTexto").value.trim()&&HOJA_DE_FORM_[f]){ document.getElementById("af_syncHojaSel").value=HOJA_DE_FORM_[f]; sincronizarSelectorHoja_(); }
});
function leerSyncForm_(){
  const sel=document.getElementById("af_syncHojaSel").value, texto=document.getElementById("af_syncTexto").value.trim(), activo=document.getElementById("af_syncActivo").value!=="0";
  if(!texto) return [];
  if(sel==="nuevo"){ const hoja=document.getElementById("af_syncHoja").value.trim(); return hoja?[{sync:true,activo,hoja,hojaClave:"",texto}]:[]; }
  return [{sync:true,activo,hoja:"",hojaClave:sel,texto}];
}
// «Texto parecido al del formulario»: se compara sin tildes/mayúsculas/signos y se acepta desde 90 % de parecido (distancia de Levenshtein)
function normSync_(s){ return String(s==null?"":s).normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase().replace(/[^a-z0-9]/g,""); }
function similitudTxt_(x,y){
  x=normSync_(x); y=normSync_(y); if(!x||!y) return 0; if(x===y) return 1;
  const m=x.length, n=y.length; if(Math.abs(m-n)/Math.max(m,n)>0.1) return 0;
  let prev=Array.from({length:n+1},(_,j)=>j);
  for(let i=1;i<=m;i++){ const cur=[i]; for(let j=1;j<=n;j++) cur[j]=Math.min(prev[j]+1,cur[j-1]+1,prev[j-1]+(x[i-1]===y[j-1]?0:1)); prev=cur; }
  return 1-prev[n]/Math.max(m,n);
}
async function alternarSyncForm_(id){
  const a=(DB.actividades||[]).find(x=>String(x.id)===String(id)); if(!a) return;
  let arr; try{ arr=JSON.parse(a.botonesPersonalizados||"[]"); if(!Array.isArray(arr)) arr=[]; }catch(_){ arr=[]; }
  const x=arr.find(v=>v&&v.sync); if(!x){ toast("Esta actividad no tiene conexión a formulario"); return; }
  x.activo=(x.activo===false);   // alterna: encendido ↔ apagado
  const r=await apiPost({action:"editActividad",data:{id:a.id,botonesPersonalizados:JSON.stringify(arr)}},"Guardando…");
  if(r&&r.ok){ toast(x.activo?"🔗 Conexión al formulario activada":"⏸️ Conexión al formulario apagada"); await cargarDatos(); if(x.activo){ syncFormUlt_[a.id]=0; autoSyncForms_(); } }
  else toast("Error: "+((r&&r.error)||""));
}
function csvParse_(t){
  const filas=[]; let f=[], c="", q=false;
  for(let i=0;i<t.length;i++){
    const ch=t[i];
    if(q){ if(ch==='"'){ if(t[i+1]==='"'){ c+='"'; i++; } else q=false; } else c+=ch; }
    else if(ch==='"') q=true;
    else if(ch===","){ f.push(c); c=""; }
    else if(ch==="\n"||ch==="\r"){ if(ch==="\r"&&t[i+1]==="\n") i++; f.push(c); c=""; filas.push(f); f=[]; }
    else c+=ch;
  }
  if(c!==""||f.length){ f.push(c); filas.push(f); }
  return filas;
}
async function leerHojaForm_(hoja){
  const id=(String(hoja).match(/\/d\/([\w-]+)/)||[])[1]; if(!id) throw new Error("El link de la hoja no es válido");
  const gid=(String(hoja).match(/[#&?]gid=(\d+)/)||[])[1];
  const r=await fetch("https://docs.google.com/spreadsheets/d/"+id+"/gviz/tq?tqx=out:csv"+(gid?"&gid="+gid:""),{cache:"no-store"});
  if(!r.ok) throw new Error("No pude leer la hoja (compártela como «Cualquier persona con el enlace: lector»)");
  const tx=await r.text();
  if(/^\s*<(!doctype|html)/i.test(tx)) throw new Error("La hoja no es pública: compártela como «Cualquier persona con el enlace: lector»");
  return csvParse_(tx);
}
let syncFormEnCurso_=false;
async function sincronizarEntregasForm_(act, silencioso){
  const sy=syncFormDe_(act); if(!sy||!sy.texto) return {ok:false,error:"Falta el texto de la columna B"};
  if(!enlacesStaff&&nivel==="staff"){ try{ await cargarEnlacesStaff(true); }catch(_){} }
  sy.hoja=sy.hoja||hojaUrlDeClave_(sy.hojaClave)||hojaAncladaDe_(act.linkForms); if(!sy.hoja) return {ok:false,error:"Falta la hoja de respuestas (defínela en Editar Enlaces o elige «Nuevo Enlace»)"};
  if(syncFormEnCurso_) return {ok:false,error:"Ya hay una sincronización en curso"};
  syncFormEnCurso_=true;
  try{
    // 1) El servidor (Code.gs v17) lee la hoja con la cuenta del script, serializa con un candado y no necesita que la hoja sea pública.
    try{
      const rs=await apiPost({action:"sincronizarEntregasForm",idActividad:String(act.id),hoja:sy.hoja,hojaClave:sy.hojaClave,texto:sy.texto,forzar:!silencioso},"",true);
      if(rs&&rs.ok){ if(rs.nuevas) await cargarDatos(); return {ok:true,nuevas:rs.nuevas||0,errores:0,total:rs.total||0}; }
      if(rs&&/en curso/i.test(rs.error||"")) return {ok:false,error:rs.error};
    }catch(_){}
    // 2) Respaldo (backend viejo o sin acceso a la hoja): se lee desde el navegador (la hoja debe ser pública).
    const filas=await leerHojaForm_(sy.hoja);
    if(filas.length<2) return {ok:true,nuevas:0,total:0};
    const enc=filas[0].map(h=>normalizarTexto_(h));
    const col=(excl,...pat)=>enc.findIndex((h,i)=>i>1&&!excl.includes(i)&&pat.some(p=>h.includes(p)));
    let cEnl=col([],"enlace","link","grabaci","url");
    let cUsu=col([cEnl],"usuario","nombre","user","smule");
    let cDet=col([cEnl,cUsu],"escena","cancion","detalle","titulo","tema");
    // cada fila solo cuenta para la actividad cuyo texto se parece MÁS (evita mezclar «Junio» con «Julio»)
    const otros=(DB.actividades||[]).filter(x=>String(x.id)!==String(act.id)).map(syncFormDe_).filter(z=>z&&z.texto).map(z=>z.texto);
    const coinciden=filas.slice(1).filter(f=>{ const sm=similitudTxt_(f[1],sy.texto); return sm>=0.9&&otros.every(o=>similitudTxt_(f[1],o)<=sm); });
    const ya=new Set((DB.entregas||[]).filter(e=>String(e.idActividad)===String(act.id)).map(e=>normalizarTexto_(e.nombreUsuario)+"|"+normalizarTexto_(e.linkGrabacion||e.detalleEntrega)));
    let nuevas=0, errores=0, n=0;
    for(const f of coinciden){
      let enlace=cEnl>=0?String(f[cEnl]||"").trim():"";
      if(!enlace){ const u=f.slice(2).find(x=>/^https?:\/\//i.test(String(x||"").trim())); enlace=u?String(u).trim():""; }
      const usuario=cUsu>=0?String(f[cUsu]||"").trim():String(f.slice(2).find(x=>x&&!/^https?:\/\//i.test(String(x).trim()))||"").trim();
      const detalle=cDet>=0?String(f[cDet]||"").trim():"";
      if(!usuario&&!enlace) continue;
      const k=normalizarTexto_(usuario)+"|"+normalizarTexto_(enlace||detalle);
      if(ya.has(k)) continue;
      ya.add(k); n++;
      const data={ id:"ENT-"+Date.now()+"-"+n, idActividad:String(act.id), tituloActividad:act.titulo||"", categoria:act.categoria||"", nombreUsuario:usuario, detalleEntrega:detalle, linkGrabacion:enlace };
      try{ const r=await apiPost({action:"addEntrega",data, sinDuplicar:true},"",true); if(r&&r.ok) nuevas++; else errores++; }catch(_){ errores++; }
    }
    if(nuevas) await cargarDatos();
    return {ok:true,nuevas,errores,total:coinciden.length};
  }catch(err){ return {ok:false,error:err.message||String(err)}; }
  finally{ syncFormEnCurso_=false; }
}
document.getElementById("af_syncAhora").onclick=async()=>{
  const st=document.getElementById("af_syncStatus"), id=document.getElementById("af_id").value;
  const cfg=leerSyncForm_()[0];
  if(!id){ st.textContent="Guarda primero la actividad y luego sincroniza."; return; }
  if(!cfg){ st.textContent="Pon el texto de la columna B (y el link si elegiste «Nuevo Enlace»)."; return; }
  if(!cfg.hoja&&!hojaUrlDeClave_(cfg.hojaClave)){ st.textContent="Esa hoja aún no está configurada: ponla en Editar Enlaces → «Hoja de respuestas»."; return; }
  const act=(DB.actividades||[]).find(a=>String(a.id)===String(id)); if(!act){ st.textContent="No encontré la actividad."; return; }
  st.textContent="Sincronizando…";
  const r=await sincronizarEntregasForm_(Object.assign({},act,{linkForms:document.getElementById("af_linkForms").value,botonesPersonalizados:JSON.stringify([Object.assign({},cfg,{activo:true})])}));
  st.textContent=r.ok?(`Listo ✅ ${r.nuevas} entrega(s) nueva(s) de ${r.total} fila(s) con ese texto.`+(r.errores?` ${r.errores} con error.`:"")+" Recuerda Guardar para conservar la configuración."):("⚠️ "+r.error);
};
/* Automático: cuando alguien de Staff tiene la página abierta, cada ~5 min revisa las actividades con sincronización y agrega lo nuevo. */
const syncFormUlt_={};
async function autoSyncForms_(){
  if(nivel!=="staff"||document.visibilityState!=="visible"||syncFormEnCurso_||!DB||!Array.isArray(DB.actividades)) return;
  for(const a of DB.actividades){
    const sy=syncFormDe_(a); if(!sy||!sy.texto||!sy.activo) continue;   // apagada desde la tarjeta: no se sincroniza
    if(Date.now()-(syncFormUlt_[a.id]||0)<300000) continue;
    syncFormUlt_[a.id]=Date.now();
    const r=await sincronizarEntregasForm_(a,true);
    if(r.ok&&r.nuevas) toast(`🔄 ${r.nuevas} entrega(s) nueva(s) en «${a.titulo||"actividad"}»`);
  }
}
setTimeout(autoSyncForms_,8000); setInterval(autoSyncForms_,60000);

document.getElementById("activityForm").addEventListener("submit", async(e)=>{
  e.preventDefault();
  const categoria=getSwitchPillValue("af_categoriaSwitch");
  if(!categoria){ toast("Elegí una categoría: Canto o Doblaje ❌"); return; }
  const btn=e.target.querySelector('button[type="submit"]'); btn.disabled=true;
  // try/finally: pase lo que pase adentro (incluso un error inesperado que no venga de apiPost),
  // el botón SIEMPRE se vuelve a habilitar. Antes, si algo lanzaba una excepción entre el
  // "disabled=true" y el "disabled=false", el botón quedaba trabado para siempre y tocarlo de
  // nuevo no hacía nada — eso es lo que se sentía como "el botón falla".
  try{
    const id=document.getElementById("af_id").value;
    const data={
      titulo: document.getElementById("af_titulo").value,
      imagenUrl: document.getElementById("af_imagenUrl").value,
      descripcion: document.getElementById("af_descripcion").value,
      streamNombre: document.getElementById("af_streamNombre").value,
      streamFecha: document.getElementById("af_streamFecha").value,
      streamHora: document.getElementById("af_streamHora").value,
      wishlist: document.getElementById("af_wishlist").value,
      fechaInicio: document.getElementById("af_fechaInicio").value,
      fechaFin: document.getElementById("af_fechaFin").value,
      linkForms: document.getElementById("af_linkForms").value,
      linkUnirse: document.getElementById("af_linkUnirse").value,
      linkScript: document.getElementById("af_linkScript").value,
      categoria: categoria,
      participacion: getSwitchPillValue("af_participacionSwitch")||"opcional",
      ganadorCanto: document.getElementById("af_ganadorCanto").value,
      ganadorDoblaje: document.getElementById("af_ganadorDoblaje").value,
      mencionesHonorificas: document.getElementById("af_menciones").value,
      grupales: document.getElementById("af_grupales").value,
      botonesPersonalizados: JSON.stringify(leerBotonesPersonalizados().concat(leerSyncForm_())),
    };
    const esModoAnuario=document.getElementById("activityForm").dataset.modoAnuario==="1";
    if(!esModoAnuario){
      data.enviarDiscordAnuncio=getSwitchPillValue("af_discordSwitch")==="1";
      data.dobleEspacio=getSwitchPillValue("af_dobleSwitch")==="1" ? "TRUE" : "FALSE";
    }
    let r;
    const caja=document.getElementById("af_secretaBox"), eraSecreta=e.target._secretaId;
    const enSecreto=getSwitchPillValue("af_secretaSwitch")==="1";
    if(!esModoAnuario && caja && !caja.classList.contains("hidden") && (enSecreto||eraSecreta)){
      if(enSecreto && getSwitchPillValue("af_cuandoSwitch")==="fecha"){ pintarCuando_(); if(document.getElementById("af_pubResumen").classList.contains("mal")){ toast(document.getElementById("af_pubResumen").textContent); return; } }
      if(!enSecreto && !confirm("¿Publicar esta actividad para todos ahora?")) return;
      r=await apiPost({action:"proximas",op:"guardar",id:eraSecreta||"",data,publicarEn:enSecreto?document.getElementById("af_publicarEn").value:""},"Guardando...");
      if(r.ok && !enSecreto) r=await apiPost({action:"proximas",op:"publicar",id:eraSecreta},"Publicando...");
      if(r.ok){ toast(enSecreto?"Guardada para staff 🔒":"Publicada ✅"); closeModal("activityFormModal"); const f=e.target._alGuardar; if(f) f(); if(!enSecreto) await cargarDatos(); }
      else toast("Error: "+(r.error||""));
      return;
    }
    if(esModoAnuario){ data.id=id; r=await apiPost({action:"editAnuario", data},"Guardando tarjeta del Anuario..."); }
    else if(id){ data.id=id; r=await apiPost({action:"editActividad", data},"Guardando actividad..."); }
    else{ data.id="ACT-"+Date.now(); r=await apiPost({action:"addActividad", data},"Guardando actividad..."); }
    if(r.ok){
      // discordEnviado solo viene en la respuesta cuando de verdad se pidió el anuncio (switch
      // encendido); si no se pidió, este campo no existe y el toast se queda solo en "Guardado ✅".
      let msg="Guardado ✅";
      if(typeof r.discordEnviado!=="undefined") msg+= r.discordEnviado ? " · Anunciado en Discord 📣" : (" · Discord: "+(r.discordError||"no se pudo enviar"));
      toast(msg); closeModal("activityFormModal"); await cargarDatos();
      // Aviso de diagnóstico: si el servidor no devuelve el campo, la hoja/Code.gs aún no lo conocen
      if(!esModoAnuario && data.dobleEspacio==="TRUE"){
        const guardada=(DB&&DB.actividades||[]).find(x=>String(x.id)===String(data.id));
        if(guardada && !("dobleEspacio" in guardada)) setTimeout(()=>toast("⚠️ El servidor no guardó «Doble espacio»: falta la columna dobleEspacio en la hoja / Code.gs"),1800);
      }
    } else toast("Error: "+(r.error||""));
  }catch(err){
    toast("Error inesperado al guardar: "+(err.message||err));
  }finally{
    btn.disabled=false;
  }
});

/* ---------- Asignar Imágenes (modo staff) ----------
   Flujo tarjeta por tarjeta: elegís Canto o Doblaje, y vas pasando cada actividad de esa
   categoría. Cada imagen que soltás/elegís se sube a GitHub (uploadImage, la misma acción que
   ya usa el form normal) y se guarda al toque contra editActividad — así "guardar a medias" es
   simplemente cerrar el modal cuando quieras: lo ya subido queda guardado, el resto sigue
   pendiente para la próxima vez. No hace falta ningún cambio en el .gs. */
let asignarImgLista=[];
let asignarImgIndex=0;
let asignarImgCategoria=null;
let asignarImgSubiendo=false;

document.getElementById("assignImagesBtn").onclick=()=>openModal("asignarImgCategoriaModal");
document.querySelectorAll("[data-assign-cat]").forEach(btn=>{
  btn.onclick=()=>{
    closeModal("asignarImgCategoriaModal");
    iniciarAsignarImagenes(btn.dataset.assignCat);
  };
});

function iniciarAsignarImagenes(categoria){
  asignarImgCategoria=categoria;
  // Las que no tienen imagen todavía van primero (es el trabajo pendiente real); el resto queda
  // después por si querés repasar/corregir alguna ya puesta. Dentro de cada grupo, más reciente primero.
  const todas=DB.actividades.filter(a=>a.categoria===categoria);
  const sinImagen=todas.filter(a=>!a.imagenUrl).sort((a,b)=>compararFechaCantoFirst(a,b,"fechaFin"));
  const conImagen=todas.filter(a=>a.imagenUrl).sort((a,b)=>compararFechaCantoFirst(a,b,"fechaFin"));
  asignarImgLista=[...sinImagen,...conImagen];
  if(!asignarImgLista.length){ toast("No hay actividades de "+(categoria==="canto"?"Canto":"Doblaje")+" todavía"); return; }
  asignarImgIndex=0;
  document.getElementById("asignarImgTitle").textContent=categoria==="canto"?"🎤 Asignar Imágenes — Canto":"🎙️ Asignar Imágenes — Doblaje";
  openModal("asignarImgModal");
  renderAsignarImgCard();
}

function renderAsignarImgCard(){
  const a=asignarImgLista[asignarImgIndex];
  const total=asignarImgLista.length;
  const pendientes=asignarImgLista.filter(x=>!x.imagenUrl).length;
  document.getElementById("asignarImgCounter").textContent=`${asignarImgIndex+1} de ${total}`;
  document.getElementById("asignarImgProgress").textContent=`${pendientes} sin imagen todavía`;
  document.getElementById("asignarImgPrevBtn").disabled=asignarImgIndex<=0;
  document.getElementById("asignarImgNextBtn").disabled=asignarImgIndex>=total-1;
  document.getElementById("asignarImgCardTitle").textContent=a.titulo||"(sin título)";
  document.getElementById("asignarImgCardDates").textContent=`${fmtFecha(a.fechaInicio)} → ${fmtFecha(a.fechaFin)}`;
  document.getElementById("asignarImgCardBadges").innerHTML=`<span class="status-tag ${estadoActividad(a.fechaFin, a).clase}">${estadoActividad(a.fechaFin, a).texto}</span> ${participacionTag(a.participacion)}`;
  document.getElementById("asignarImgPreviewWrap").innerHTML=a.imagenUrl
    ? `<img src="${escAttr(a.imagenUrl)}" alt="">`
    : `<div class="assign-noimg">Sin imagen todavía</div>`;
  document.getElementById("asignarImgStatus").textContent="";
  document.getElementById("asignarImgFile").value="";
}

// Payload igual al que arma el form normal de editar actividad (mismos campos, mismas
// conversiones de fecha), pero leído directo del objeto de la actividad en vez del DOM —
// así no hace falta abrir el form real para reusar exactamente la misma lógica de guardado.
function datosActividadParaGuardar(a, nuevaImagenUrl){
  return {
    id: a.id,
    titulo: a.titulo||"",
    imagenUrl: nuevaImagenUrl,
    descripcion: a.descripcion||"",
    streamNombre: a.streamNombre||"",
    streamFecha: toDateInput(a.streamFecha),
    streamHora: toTimeHHMM(a.streamHora),
    wishlist: a.wishlist||"",
    fechaInicio: toDateInput(a.fechaInicio),
    fechaFin: toDateInput(a.fechaFin),
    linkForms: a.linkForms||"",
    linkUnirse: a.linkUnirse||"",
    linkScript: a.linkScript||"",
    categoria: a.categoria||"",
    participacion: a.participacion||"opcional",
    ganadorCanto: a.ganadorCanto||"",
    ganadorDoblaje: a.ganadorDoblaje||"",
    mencionesHonorificas: a.mencionesHonorificas||"",
    grupales: a.grupales||"",
    botonesPersonalizados: a.botonesPersonalizados||"[]",
    enviarDiscordAnuncio: false,
    dobleEspacio: esTrue(a.dobleEspacio) ? "TRUE" : "FALSE",
  };
}

async function asignarImgSubirArchivo(file){
  if(asignarImgSubiendo) return;
  if(!file || !file.type || !file.type.startsWith("image/")){ toast("Eso no es una imagen ❌"); return; }
  asignarImgSubiendo=true;
  const a=asignarImgLista[asignarImgIndex];
  const st=document.getElementById("asignarImgStatus");
  st.textContent="Subiendo imagen...";
  try{
    const base64Data=await fileToBase64(file);
    const up=await apiPost({action:"uploadImage", filename:file.name, base64Data},"Subiendo imagen...");
    if(!up.ok){ st.textContent="Error al subir: "+(up.error||""); asignarImgSubiendo=false; return; }
    st.textContent="Guardando...";
    const data=datosActividadParaGuardar(a, up.url);
    const r=await apiPost({action:"editActividad", data},"Guardando actividad...");
    if(!r.ok){ st.textContent="Error al guardar: "+(r.error||""); asignarImgSubiendo=false; return; }
    // Reflejamos el cambio en memoria (DB.actividades y la lista de este recorrido) para no
    // tener que recargar todo del servidor entre tarjeta y tarjeta.
    a.imagenUrl=up.url;
    st.textContent="Guardada ✅";
    asignarImgSubiendo=false;
    setTimeout(()=>{
      if(asignarImgIndex<asignarImgLista.length-1){ asignarImgIndex++; renderAsignarImgCard(); }
      else{ st.textContent="¡Listo! Repasaste todas 🎉"; document.getElementById("asignarImgProgress").textContent=`${asignarImgLista.filter(x=>!x.imagenUrl).length} sin imagen todavía`; }
    }, 500);
  }catch(err){
    st.textContent="Error inesperado: "+(err.message||err);
    asignarImgSubiendo=false;
  }
}

document.getElementById("asignarImgDropzone").onclick=()=>document.getElementById("asignarImgFile").click();
document.getElementById("asignarImgFile").addEventListener("change", e=>{
  const file=e.target.files[0]; if(file) asignarImgSubirArchivo(file);
});
const asignarImgDropzoneEl=document.getElementById("asignarImgDropzone");
["dragenter","dragover"].forEach(evt=>asignarImgDropzoneEl.addEventListener(evt, e=>{ e.preventDefault(); e.stopPropagation(); asignarImgDropzoneEl.classList.add("dragover"); }));
["dragleave","drop"].forEach(evt=>asignarImgDropzoneEl.addEventListener(evt, e=>{ e.preventDefault(); e.stopPropagation(); asignarImgDropzoneEl.classList.remove("dragover"); }));
asignarImgDropzoneEl.addEventListener("drop", e=>{
  const file=e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
  if(file) asignarImgSubirArchivo(file);
});
document.getElementById("asignarImgPrevBtn").onclick=()=>{ if(asignarImgIndex>0){ asignarImgIndex--; renderAsignarImgCard(); } };
document.getElementById("asignarImgNextBtn").onclick=()=>{ if(asignarImgIndex<asignarImgLista.length-1){ asignarImgIndex++; renderAsignarImgCard(); } };
document.getElementById("asignarImgSkipBtn").onclick=()=>{ if(asignarImgIndex<asignarImgLista.length-1){ asignarImgIndex++; renderAsignarImgCard(); } else toast("Ya es la última"); };
document.getElementById("asignarImgDoneBtn").onclick=async()=>{ closeModal("asignarImgModal"); await cargarDatos(); };

/* ---------- Importar Entregas desde Excel (modo staff) ----------
   Flujo: 1) elegís el año (para no comparar contra actividades de años distintos con nombre
   parecido) 2) subís el Excel (Actividad / Usuario / Escena o Canción / Enlace; el archivo se
   lee en el navegador y no se guarda en ningún lado) 3) se agrupan las filas por el texto
   exacto de "Actividad" y cada grupo se compara (mismo coeficiente de Dice que ya usa "Asignar
   automáticamente" en Pasar Lista) contra las actividades del año elegido, preseleccionando la
   de mayor parecido cuando supera el umbral 4) pantalla de revisión editable, y recién al
   confirmar se crea una entrega (addEntrega, la misma acción que usa el form normal "en_...")
   por cada fila, TODAS las de un mismo grupo van a la actividad elegida para ese grupo. No hace
   falta ningún cambio en el .gs. */
let importAnio_=null;
let importFilasCrudas_=[];
let importGrupos_=[];
let importEnCurso_=false;
const IMPORT_UMBRAL_=0.85; // parecido mínimo para preseleccionar; además debe ganar claro y coincidir en los números

function candidatasDelAnioImport_(anio){
  return (DB.actividades||[]).filter(a=>{
    const d=new Date(a.fechaInicio);
    return !isNaN(d) && d.getFullYear()===anio;
  });
}

document.getElementById("importEntregasBtn").onclick=()=>{
  const anios=[...new Set((DB.actividades||[]).map(a=>{ const d=new Date(a.fechaInicio); return isNaN(d)?null:d.getFullYear(); }).filter(Boolean))].sort((a,b)=>b-a);
  if(!anios.length){ toast("No hay actividades registradas todavía"); return; }
  document.getElementById("importAnioLista").innerHTML=anios.map(y=>`<button type="button" data-import-anio="${y}">${y}</button>`).join("");
  document.querySelectorAll("[data-import-anio]").forEach(btn=>{
    btn.onclick=()=>{
      importAnio_=Number(btn.dataset.importAnio);
      closeModal("importAnioModal");
      document.getElementById("importArchivoFile").value="";
      document.getElementById("importArchivoStatus").textContent="";
      document.getElementById("importArchivoTitle").textContent=`📥 Importar Entregas — ${importAnio_}`;
      openModal("importArchivoModal");
    };
  });
  openModal("importAnioModal");
};

// Agrupa las filas por el texto de "Actividad" tal como vino en el Excel (normalizado para
// agrupar, pero se muestra el texto original de la primera fila del grupo).
function agruparFilasImport_(filas){
  const grupos=[]; const indice=new Map();
  filas.forEach(f=>{
    const clave=normalizarTexto_(f.actividad);
    if(!indice.has(clave)){ const g={texto:f.actividad, filas:[], candidatoId:null, score:0}; indice.set(clave,g); grupos.push(g); }
    indice.get(clave).filas.push(f);
  });
  return grupos;
}
function matchearGruposImport_(grupos, candidatas, umbral){
  grupos.forEach(g=>{
    // DAT-004: solo se preselecciona una coincidencia clara; las dudosas se eligen a mano
    const orden=candidatas.map(a=>({a, score:similitud_(g.texto, a.titulo||"")})).sort((x,y)=>y.score-x.score);
    const [x,y]=orden, numeros=s=>(String(s||"").match(/\d+/g)||[]).join(",");
    const exactas=orden.filter(o=>normalizarTexto_(o.a.titulo)===normalizarTexto_(g.texto));
    const clara=exactas.length===1 ? exactas[0]
      : !exactas.length && x && x.score>=umbral && (!y||x.score-y.score>=0.1) && numeros(x.a.titulo)===numeros(g.texto) ? x : null;
    g.score=clara?clara.score:(x?x.score:0);
    g.candidatoId=clara?String(clara.a.id):null;
    g.sugerencia=!clara && x && x.score>=0.6 ? (x.a.titulo||"") : "";
  });
}

async function importArchivoLeer_(file){
  const nombre=(file.name||"").toLowerCase();
  if(!nombre.endsWith(".xlsx") && !nombre.endsWith(".xls")){ toast("Subí un archivo .xlsx o .xls ❌"); return; }
  const st=document.getElementById("importArchivoStatus");
  st.textContent="Leyendo archivo...";
  try{
    const buf=await file.arrayBuffer();
    const wb=XLSX.read(buf,{type:"array"});
    const hoja=wb.Sheets[wb.SheetNames[0]];
    const filas=XLSX.utils.sheet_to_json(hoja,{defval:""});
    if(!filas.length){ st.textContent="El Excel está vacío."; return; }
    const encabezados=Object.keys(filas[0]);
    const buscarCol=(...patrones)=>encabezados.find(h=>{ const n=normalizarTexto_(h); return patrones.some(p=>n.includes(p)); });
    const colActividad=buscarCol("activ");
    const colUsuario=buscarCol("usuario");
    const colDetalle=buscarCol("escena","cancion");
    const colEnlace=buscarCol("enlace","link");
    if(!colActividad||!colUsuario||!colDetalle||!colEnlace){
      st.textContent="No reconozco las columnas. Se esperan: Actividad, Usuario, Escena o Canción, Enlace.";
      return;
    }
    importFilasCrudas_=filas.map(r=>({
      actividad:String(r[colActividad]||"").trim(),
      usuario:String(r[colUsuario]||"").trim(),
      detalle:String(r[colDetalle]||"").trim(),
      enlace:String(r[colEnlace]||"").trim(),
    })).filter(r=>r.actividad && r.usuario);
    if(!importFilasCrudas_.length){ st.textContent="No se encontraron filas válidas (con Actividad y Usuario)."; return; }
    importGrupos_=agruparFilasImport_(importFilasCrudas_);
    matchearGruposImport_(importGrupos_, candidatasDelAnioImport_(importAnio_), IMPORT_UMBRAL_);
    closeModal("importArchivoModal");
    renderImportRevision_();
    openModal("importRevisionModal");
  }catch(err){
    st.textContent="Error leyendo el archivo: "+(err.message||err);
  }
}
document.getElementById("importArchivoDropzone").onclick=()=>document.getElementById("importArchivoFile").click();
document.getElementById("importArchivoFile").addEventListener("change", e=>{ const f=e.target.files[0]; if(f) importArchivoLeer_(f); });
const importArchivoDropzoneEl_=document.getElementById("importArchivoDropzone");
["dragenter","dragover"].forEach(evt=>importArchivoDropzoneEl_.addEventListener(evt, e=>{ e.preventDefault(); e.stopPropagation(); importArchivoDropzoneEl_.classList.add("dragover"); }));
["dragleave","drop"].forEach(evt=>importArchivoDropzoneEl_.addEventListener(evt, e=>{ e.preventDefault(); e.stopPropagation(); importArchivoDropzoneEl_.classList.remove("dragover"); }));
importArchivoDropzoneEl_.addEventListener("drop", e=>{
  const f=e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
  if(f) importArchivoLeer_(f);
});

function renderImportRevision_(){
  const candidatas=candidatasDelAnioImport_(importAnio_).sort((a,b)=>compararFechaCantoFirst(a,b,"fechaInicio"));
  const totalFilas=importFilasCrudas_.length;
  const confiados=importGrupos_.filter(g=>g.candidatoId).length;
  document.getElementById("importRevisionResumen").textContent=
    `Año ${importAnio_} · ${totalFilas} fila(s) en ${importGrupos_.length} actividad(es) del Excel · ${confiados}/${importGrupos_.length} detectadas automáticamente (${Math.round(IMPORT_UMBRAL_*100)}% de parecido o más, sin empates)`;
  document.getElementById("importRevisionLista").innerHTML=importGrupos_.map((g,i)=>{
    const opciones=candidatas.map(a=>`<option value="${escAttr(a.id)}" ${String(a.id)===g.candidatoId?"selected":""}>${escAttr(a.titulo||"(sin título)")} ${a.categoria==="canto"?"🎤":a.categoria==="doblaje"?"🎙️":""}</option>`).join("");
    const badge=g.candidatoId?`<span class="import-match-ok">✅ ${Math.round(g.score*100)}% coincidencia</span>`:`<span class="import-match-no">⚠️ ${g.sugerencia?`Dudosa (¿${escHtml(g.sugerencia)}?)`:"Sin coincidencia"} — elegí manualmente</span>`;
    return `<div class="import-grupo-card">
      <div class="import-grupo-titulo">${escHtml(g.texto)}</div>
      <div class="import-grupo-meta"><span>${g.filas.length} fila(s)</span>${badge}</div>
      <select data-import-grupo="${i}" class="import-grupo-select">
        <option value="">— Sin asignar (se omite) —</option>
        ${opciones}
      </select>
    </div>`;
  }).join("");
  document.querySelectorAll("[data-import-grupo]").forEach(sel=>{
    sel.onchange=()=>{ importGrupos_[Number(sel.dataset.importGrupo)].candidatoId=sel.value||null; };
  });
}

document.getElementById("importCancelarBtn").onclick=()=>closeModal("importRevisionModal");
document.getElementById("importConfirmarBtn").onclick=async()=>{
  if(importEnCurso_) return;
  const asignables=importGrupos_.filter(g=>g.candidatoId);
  if(!asignables.length){ toast("No hay ninguna actividad asignada todavía"); return; }
  const totalFilas=asignables.reduce((s,g)=>s+g.filas.length,0);
  if(!await confirmarAccion(`Se van a crear ${totalFilas} entrega(s) en ${asignables.length} actividad(es).${importGrupos_.length>asignables.length?` Quedan fuera ${importGrupos_.filter(g=>!g.candidatoId).reduce((s,g)=>s+g.filas.length,0)} fila(s) sin actividad elegida.`:""} ¿Continuar?`)) return;
  importEnCurso_=true;
  const btn=document.getElementById("importConfirmarBtn"); btn.disabled=true;
  let hechos=0, errores=0, repetidas=0, idx=0;
  const fallidas=[];
  const vistas=await entregasRegistradas_();
  if(!vistas){ importEnCurso_=false; btn.disabled=false; toast(SIN_COMPROBAR_); return; }
  for(const g of asignables){
    const actividad=DB.actividades.find(a=>String(a.id)===String(g.candidatoId));
    for(const f of g.filas){
      idx++;
      const k=claveEntrega_(g.candidatoId,f.usuario,f.detalle,f.enlace);
      if(vistas.has(k)){ repetidas++; continue; }
      vistas.add(k);
      const data={
        id:"ENT-"+Date.now()+"-"+idx,
        idActividad:g.candidatoId,
        tituloActividad:actividad?(actividad.titulo||""):"",
        categoria:actividad?(actividad.categoria||""):"",
        nombreUsuario:f.usuario,
        detalleEntrega:f.detalle,
        linkGrabacion:f.enlace,
      };
      try{
        const r=await apiPost({action:"addEntrega", data, sinDuplicar:true}, `Importando ${idx} de ${totalFilas}...`);
        if(r && r.ok) hechos++; else fallidas.push(k);
      }catch(err){ fallidas.push(k); }
    }
  }
  const despues=fallidas.length ? await entregasRegistradas_() : null;
  fallidas.forEach(k=>{ if(despues&&despues.has(k)) hechos++; else errores++; });
  importEnCurso_=false; btn.disabled=false;
  toast(`Importación lista: ${hechos} entrega(s) creada(s)${repetidas?`, ${repetidas} omitida(s) por repetidas`:""}${errores?`, ${errores} con error ⚠️ (vuelve a importar el archivo: lo ya guardado se omite)`:" ✅"}`);
  closeModal("importRevisionModal");
  await cargarDatos();
};

/* ---------- Importar entregas pegando una tabla tipo Excel (modo staff) ----------
   Tabla de 3 columnas (usuario / detalle / link). Siempre queda una fila vacía al final: cuando
   se escribe en ella se agrega otra. Al pegar un bloque copiado de Excel (texto con tabuladores y
   saltos de línea, con comillas cuando una celda tiene varias líneas) se reparte celda por celda
   desde la celda donde se pegó, creando las filas que hagan falta. Cada fila con datos crea una
   entrega con la misma acción addEntrega del form normal. No requiere cambios en el .gs. */
function pegarParsearTSV_(texto){
  const filas=[]; let fila=[], cel="", enComillas=false, i=0;
  texto=texto.replace(/\r\n?/g,"\n");
  while(i<texto.length){
    const ch=texto[i];
    if(enComillas){
      if(ch==='"'){ if(texto[i+1]==='"'){ cel+='"'; i+=2; continue; } enComillas=false; i++; continue; }
      cel+=ch; i++; continue;
    }
    if(ch==='"' && cel===""){ enComillas=true; i++; continue; }
    if(ch==="\t"){ fila.push(cel); cel=""; i++; continue; }
    if(ch==="\n"){ fila.push(cel); filas.push(fila); fila=[]; cel=""; i++; continue; }
    cel+=ch; i++;
  }
  if(cel!=="" || fila.length){ fila.push(cel); filas.push(fila); }
  return filas;
}
function pegarAutoAjustar_(el){
  if(el.tagName!=="TEXTAREA") return;
  el.style.height="auto"; el.style.height=Math.max(38,el.scrollHeight+2)+"px";
}
function pegarFilaVacia_(tr){ return [...tr.querySelectorAll(".paste-cell")].every(c=>!c.value.trim()); }
function pegarAgregarFila_(vals){
  const tr=document.createElement("tr");
  tr.innerHTML=`<td><textarea class="paste-cell" rows="1" data-col="0" autocomplete="off"></textarea></td>
    <td><textarea class="paste-cell" rows="1" data-col="1" autocomplete="off"></textarea></td>
    <td><input class="paste-cell" type="text" data-col="2" autocomplete="off"></td>`;
  const cells=tr.querySelectorAll(".paste-cell");
  if(vals) vals.forEach((v,i)=>{ if(cells[i]) cells[i].value=v||""; });
  cells.forEach(c=>{
    c.addEventListener("input",()=>{ pegarAutoAjustar_(c); pegarMantenerFilaVacia_(); });
    c.addEventListener("paste",pegarManejarPaste_);
    c.addEventListener("blur",()=>setTimeout(pegarMantenerFilaVacia_,0));
  });
  document.getElementById("importPegarBody").appendChild(tr);
  return tr;
}
function pegarTitulo_(c){ if(c.tagName==="INPUT") c.title=c.value; }
function pegarMantenerFilaVacia_(){
  const body=document.getElementById("importPegarBody");
  let filas=[...body.querySelectorAll("tr")];
  if(!filas.length || !pegarFilaVacia_(filas[filas.length-1])) pegarAgregarFila_();
  // si sobran filas vacías al final (y no tienen el foco) se quitan, dejando una sola
  filas=[...body.querySelectorAll("tr")];
  while(filas.length>1 && pegarFilaVacia_(filas[filas.length-1]) && pegarFilaVacia_(filas[filas.length-2]) && !filas[filas.length-1].contains(document.activeElement)){
    filas.pop().remove();
  }
  body.querySelectorAll("input.paste-cell").forEach(pegarTitulo_);
  const n=[...body.querySelectorAll("tr")].filter(tr=>!pegarFilaVacia_(tr)).length;
  document.getElementById("importPegarContador").textContent=n?`${n} fila(s) con datos listas para importar`:"Todavía no hay datos.";
}
function pegarManejarPaste_(e){
  const texto=(e.clipboardData||window.clipboardData).getData("text");
  if(!texto || !/[\t\n\r]/.test(texto)) return; // texto simple de una sola celda: pegado normal
  e.preventDefault();
  const body=document.getElementById("importPegarBody");
  const tr0=e.target.closest("tr");
  let filaIdx=[...body.querySelectorAll("tr")].indexOf(tr0);
  const colIni=Number(e.target.dataset.col);
  let grid=pegarParsearTSV_(texto);
  // Excel termina el bloque con un salto de línea: no debe crear una fila vacía extra
  while(grid.length && grid[grid.length-1].every(c=>c==="")) grid.pop();
  grid.forEach((cols,r)=>{
    let filas=[...body.querySelectorAll("tr")];
    while(filas.length<=filaIdx+r){ pegarAgregarFila_(); filas=[...body.querySelectorAll("tr")]; }
    const cells=filas[filaIdx+r].querySelectorAll(".paste-cell");
    cols.forEach((v,c)=>{ const dest=cells[colIni+c]; if(dest) dest.value=v.replace(/^\s+|\s+$/g,""); });
  });
  body.querySelectorAll(".paste-cell").forEach(pegarAutoAjustar_);
  pegarMantenerFilaVacia_();
}
function pegarReiniciar_(){
  document.getElementById("importPegarBody").innerHTML="";
  pegarAgregarFila_(); pegarMantenerFilaVacia_();
}
/* DAT-003: clave de una entrega y lectura fresca del servidor, para que reintentar una importación no duplique */
function claveEntrega_(act,usuario,detalle,enlace){
  return [act,String(usuario??"").replace(/@/g,"").trim().toLowerCase(),String(detalle??"").trim(),String(enlace??"").trim()].map(v=>String(v??"")).join("\u0001");
}
async function entregasRegistradas_(){
  try{
    const d=await apiGet(true);
    return d&&Array.isArray(d.entregas) ? new Set(d.entregas.map(e=>claveEntrega_(e.idActividad,e.nombreUsuario,e.detalleEntrega,e.linkGrabacion))) : null;
  }catch(err){ return null; }
}
const SIN_COMPROBAR_="No pude comprobar lo ya registrado, así que no importé nada. Intenta de nuevo ⚠️";

function abrirPegarEntregas(idActividad){
  document.getElementById("importPegarAct").value=idActividad;
  pegarReiniciar_();
  openModal("importPegarModal");
  const first=document.querySelector("#importPegarBody .paste-cell"); if(first) first.focus();
}
window.addEventListener("resize",()=>document.querySelectorAll("#importPegarBody textarea.paste-cell").forEach(pegarAutoAjustar_));
document.getElementById("importPegarLimpiar").onclick=async()=>{
  if([...document.querySelectorAll("#importPegarBody tr")].every(pegarFilaVacia_)) return;
  if(await confirmarAccion("¿Vaciar toda la tabla?")) pegarReiniciar_();
};
document.getElementById("importPegarConfirmar").onclick=async()=>{
  const idActividad=document.getElementById("importPegarAct").value;
  const actividad=DB.actividades.find(a=>String(a.id)===String(idActividad));
  const filas=[...document.querySelectorAll("#importPegarBody tr")].filter(tr=>!pegarFilaVacia_(tr)).map(tr=>{
    const c=tr.querySelectorAll(".paste-cell");
    // se quitan todos los "@" del nombre de usuario, sin tocar nada más
    return {tr, usuario:c[0].value.replace(/@/g,"").trim(), detalle:c[1].value.trim(), enlace:c[2].value.trim()};
  });
  if(!filas.length){ toast("No hay datos para importar"); return; }
  const sinNombre=filas.find(f=>!f.usuario);
  if(sinNombre){ toast("Hay filas sin nombre de usuario ⚠️"); sinNombre.tr.querySelector(".paste-cell").focus(); return; }
  if(!await confirmarAccion(`Se van a crear ${filas.length} entrega(s) en esta actividad. ¿Continuar?`)) return;
  const btn=document.getElementById("importPegarConfirmar"); btn.disabled=true;
  let hechos=0, errores=0, repetidas=0;
  const fallidas=[];
  try{
    const vistas=await entregasRegistradas_();
    if(!vistas){ toast(SIN_COMPROBAR_); return; }
    for(let idx=0; idx<filas.length; idx++){
      const f=filas[idx];
      const k=claveEntrega_(idActividad,f.usuario,f.detalle,f.enlace);
      if(vistas.has(k)){ repetidas++; f.tr.remove(); continue; }
      vistas.add(k);
      const data={
        id:"ENT-"+Date.now()+"-"+(idx+1),
        idActividad:idActividad,
        tituloActividad:actividad?(actividad.titulo||""):"",
        categoria:actividad?(actividad.categoria||""):"",
        nombreUsuario:f.usuario, detalleEntrega:f.detalle, linkGrabacion:f.enlace,
      };
      try{
        const r=await apiPost({action:"addEntrega", data, sinDuplicar:true}, `Importando ${idx+1} de ${filas.length}...`);
        if(r && r.ok){ hechos++; f.tr.remove(); } else fallidas.push({f,k});
      }catch(err){ fallidas.push({f,k}); }
    }
    // una respuesta perdida no significa que no se guardó: se confirma contra el servidor
    const despues=fallidas.length ? await entregasRegistradas_() : null;
    fallidas.forEach(({f,k})=>{ if(despues&&despues.has(k)){ hechos++; f.tr.remove(); } else errores++; });
  } finally { btn.disabled=false; }
  toast(`Importación lista: ${hechos} entrega(s) creada(s)${repetidas?`, ${repetidas} omitida(s) por repetidas`:""}${errores?`, ${errores} con error ⚠️ (quedaron en la tabla)`:" ✅"}`);
  pegarMantenerFilaVacia_();
  if(!errores) closeModal("importPegarModal");
  await cargarDatos();
};

/* ---------- form entrega ---------- */
function openEntregaForm(idActividad){
  document.getElementById("en_idActividad").value=idActividad;
  document.getElementById("en_nombre").value=""; document.getElementById("en_detalle").value=""; document.getElementById("en_link").value="";
  document.getElementById("en_buscar").value="";
  entregaFormSel_ = new Set();
  renderEntregaFormChips_("");
  openModal("entregaFormModal");
}
let entregaFormSel_ = new Set();
function renderEntregaFormChips_(filtro){
  const f = normalizarTexto_(filtro||"");
  const grid = document.getElementById("en_chipGrid");
  const lista = (DB.miembros||[]).filter(m=>m.nombre)
    .filter(m=>!f || normalizarTexto_(m.nombre).includes(f) || normalizarTexto_(m.usuarioSmule).includes(f) || normalizarTexto_(apodosDe_(m)).includes(f))
    .slice().sort((a,b)=>(a.nombre||"").localeCompare(b.nombre||""));
  grid.innerHTML = lista.length ? lista.map(m=>`<button type="button" class="member-chip ${entregaFormSel_.has(String(m.id))?"sel":""}" data-en-chip="${escAttr(m.id)}">
    <img src="${escAttr(m.avatarUrl||LOGO_DEFAULT)}" onerror="this.onerror=null;this.src='${LOGO_DEFAULT}';">${escHtml(m.nombre||"")}
  </button>`).join("") : `<div style="color:var(--text-dim);font-size:13px;">Sin resultados.</div>`;
  grid.querySelectorAll("[data-en-chip]").forEach(chip=>chip.onclick=()=>{
    const id = String(chip.dataset.enChip);
    if(entregaFormSel_.has(id)) entregaFormSel_.delete(id); else entregaFormSel_.add(id);
    chip.classList.toggle("sel");
  });
}
document.getElementById("en_buscar").addEventListener("input", debounce(function(){ renderEntregaFormChips_(this.value); }, 150));
document.getElementById("entregaForm").addEventListener("submit", async(e)=>{
  e.preventDefault();
  const btn=e.target.querySelector('button[type="submit"]');
  const idsSel=[...entregaFormSel_];
  let nombreTxt=document.getElementById("en_nombre").value.trim();
  if(!nombreTxt && idsSel.length){
    nombreTxt = idsSel.map(id=>{ const m=(DB.miembros||[]).find(x=>String(x.id)===id); return m?m.nombre:""; }).filter(Boolean).join(", ");
  }
  if(!nombreTxt){ toast("Escribe un nombre o elige al menos un miembro"); return; }
  btn.disabled=true;
  const idActividad=document.getElementById("en_idActividad").value;
  const actividad=DB.actividades.find(a=>String(a.id)===String(idActividad));
  const data={ id:"ENT-"+Date.now(), idActividad:idActividad, tituloActividad:actividad?(actividad.titulo||""):"",
    categoria:actividad?(actividad.categoria||""):"",
    nombreUsuario:nombreTxt, detalleEntrega:document.getElementById("en_detalle").value,
    linkGrabacion:document.getElementById("en_link").value };
  // try/finally: si apiPost lanza (red caída, timeout), el botón igual se reactiva y se avisa con
  // un toast, en vez de quedar bloqueado para siempre sin ningún feedback (bug reportado).
  try{
    const r=await apiPost({action:"addEntrega", data},"Registrando entrega...");
    if(r.ok){
      let msg="Entrega registrada ✅";
      if(idsSel.length){
        const ra=await apiPost({action:"asignarEntregas", asignaciones:[{id:data.id, idMiembro:unirIds_(idsSel)}]}, "Asignando...");
        msg = ra.ok ? "Entrega registrada y asignada ✅" : "Entrega registrada, pero no se pudo asignar: "+(ra.error||"");
      }
      toast(msg); closeModal("entregaFormModal"); await cargarDatos();
    } else toast("Error: "+(r.error||""));
  }catch(err){
    toast("Error inesperado al guardar: "+(err.message||err));
  }finally{
    btn.disabled=false;
  }
});

/* ---------- Fase 4: Buzón de Quejas / Recomendaciones (público, sin sesión) ---------- */
async function subirAdjuntos(inputEl, statusEl){
  const files=Array.from(inputEl.files||[]);
  if(!files.length) return "";
  const urls=[];
  for(const file of files){
    statusEl.textContent=`Subiendo ${file.name}...`;
    try{
      const base64Data=await fileToBase64(file);
      const r=await apiPost({action:"uploadAdjunto", filename:file.name, base64Data},"Subiendo adjunto...");
      if(r.ok) urls.push(r.url); else { statusEl.textContent="Error subiendo "+file.name+": "+(r.error||""); }
    }catch(err){ statusEl.textContent="Error al leer "+file.name; }
  }
  statusEl.textContent=urls.length?`${urls.length} archivo(s) subido(s) ✅`:"";
  return urls.join(", ");
}
/* ---------- Fase 4: Reportar Error (público, sin sesión) ---------- */
function openReporteForm(){
  document.getElementById("memberModalContent").innerHTML=`
    <h3>🐞 Reportar un Error</h3>
    <div class="form-group"><label>Título breve</label><input autocomplete="off" type="text" id="rp_titulo" placeholder="Ej: El botón de Escuchar no abre el link"></div>
    <div class="form-group"><label>¿En qué sección pasó?</label>
      <select id="rp_seccion">
        <option value="Actividades">Actividades</option>
        <option value="Anuario">Anuario</option>
        <option value="Miembros">Miembros</option>
        <option value="Otro">Otro</option>
      </select>
    </div>
    <div class="form-group"><label>Descripción del error</label><textarea autocomplete="off" id="rp_descripcion" rows="4" placeholder="Contanos qué pasó y en qué momento"></textarea></div>
    <div class="form-group"><label>Captura o archivo (opcional)</label>
      <input autocomplete="off" type="file" id="rp_adjuntoInput" accept="image/*,.pdf" multiple>
      <div id="rp_adjuntoStatus" style="font-size:12px;color:var(--text-dim);margin-top:4px;"></div>
    </div>
    <button class="btn-primary" style="width:100%;padding:12px;border-radius:12px;font-weight:800;margin-top:8px;" id="rp_submitBtn">Enviar reporte</button>`;
  openModal("memberModal");
  document.getElementById("rp_submitBtn").onclick=enviarReporte;
}
async function enviarReporte(){
  const titulo=document.getElementById("rp_titulo").value.trim();
  const seccion=document.getElementById("rp_seccion").value;
  const descripcion=document.getElementById("rp_descripcion").value.trim();
  if(!descripcion){ toast("Describe el error antes de enviar"); return; }
  const statusEl=document.getElementById("rp_adjuntoStatus");
  const adjuntoUrl=await subirAdjuntos(document.getElementById("rp_adjuntoInput"), statusEl);
  const r=await apiPost({action:"addReporte", data:{titulo, seccion, descripcion, adjuntoUrl}},"Enviando...");
  if(r.ok){ toast("¡Reporte enviado, gracias! 🐞"); closeModal("memberModal"); } else toast("Error: "+(r.error||""));
}
document.getElementById("buzonDrawerBtn").onclick=()=>{ closeDrawer(); location.href="buzon/"; };
document.getElementById("reporteDrawerBtn").onclick=()=>{ closeDrawer(); openReporteForm(); };

/* Actividades secretas: mismo formulario, con un interruptor debajo del anuncio de Discord */
function prepararSecreta_(secreta, existe, esAnuario, alGuardar){
  const form=document.getElementById("activityForm");
  let box=document.getElementById("af_secretaBox");
  if(!box){
    box=document.createElement("div"); box.id="af_secretaBox"; box.className="form-group";
    box.innerHTML='<label>🔒 Guardar en secreto</label><div class="switch-pill" id="af_secretaSwitch"><button type="button" data-val="0">🌎 Pública</button><button type="button" data-val="1">🔒 Secreta</button></div><div id="af_fechaBox"><label>¿Cuándo la van a ver todos?</label><div class="switch-pill" id="af_cuandoSwitch"><button type="button" data-val="yo">Cuando yo decida</button><button type="button" data-val="fecha">Un día y hora</button></div><div id="af_programar"><div class="af-fila"><label>Día<input type="date" id="af_pubDia"></label><label>Hora<input type="time" id="af_pubHora"></label></div></div><p id="af_pubResumen" aria-live="polite"></p><input type="hidden" id="af_publicarEn"></div>';
    document.getElementById("af_discordGroup").after(box);
    box.querySelectorAll("#af_secretaSwitch button").forEach(b=>b.onclick=()=>{ setSwitchPill("af_secretaSwitch",b.dataset.val); pintarSecreta_(); });
    box.querySelectorAll("#af_cuandoSwitch button").forEach(b=>b.onclick=()=>{ setSwitchPill("af_cuandoSwitch",b.dataset.val); pintarCuando_(); });
    box.querySelectorAll("#af_pubDia,#af_pubHora").forEach(i=>i.oninput=pintarCuando_);
  }
  setSwitchPill("af_secretaSwitch", secreta?"1":"0");
  const prog=String((secreta&&secreta.publicarEn)||"").replace(" ","T");
  document.getElementById("af_pubDia").value=prog.slice(0,10);
  document.getElementById("af_pubHora").value=prog.slice(11,16)||"18:00";
  setSwitchPill("af_cuandoSwitch", prog?"fecha":"yo"); pintarCuando_();
  // Al editar una secreta se respeta lo que se eligió para Discord al guardarla
  const dis=secreta&&secreta.enviarDiscordAnuncio;
  if(dis===true||String(dis).toUpperCase()==="TRUE") setSwitchPill("af_discordSwitch","1");
  box.classList.toggle("hidden", esAnuario || (existe&&!secreta));
  form._secretaId=(secreta&&secreta.id)||""; form._alGuardar=alGuardar||null;
  pintarSecreta_();
  // Modo secreto (se abre desde Competencia): se ve distinto y NO ofrece «Pública», para no revelarla por error
  const modo=!!secreta && !esAnuario, modal=document.getElementById("activityFormModal");
  modal.classList.toggle("secreta",modo); document.body.classList.toggle("con-secreta",modo);
  if(modo){
    document.getElementById("activityFormTitle").textContent="🔒 "+(secreta.id?"Editar":"Nueva")+" actividad secreta";
    if(!document.getElementById("af_avisoSecreta")) document.getElementById("activityFormTitle").insertAdjacentHTML("afterend",'<p id="af_avisoSecreta">Solo el staff la ve. Se revela cuando la publiques o el día que elijas abajo. El anuncio de Discord, si lo activas, sale recién al publicarse.<br><b>Ojo:</b> las imágenes y PDF que subas quedan en el repositorio público de GitHub.</p>');
  }
}
// Fecha de publicación en palabras; deja el valor listo en #af_publicarEn (AAAA-MM-DDTHH:mm, hora de Costa Rica)
function pintarCuando_(){
  const conFecha=getSwitchPillValue("af_cuandoSwitch")==="fecha";
  const dia=document.getElementById("af_pubDia"), hora=document.getElementById("af_pubHora"), res=document.getElementById("af_pubResumen");
  document.getElementById("af_programar").classList.toggle("hidden", !conFecha);
  const valor=conFecha&&dia.value&&hora.value ? dia.value+"T"+hora.value : "";
  document.getElementById("af_publicarEn").value=valor;
  const t=valor?Date.parse(valor+":00-06:00"):NaN;
  res.classList.toggle("mal", conFecha&&(!valor||t<=Date.now()));
  if(!conFecha) res.textContent="Queda escondida hasta que toques el botón de publicar.";
  else if(!valor) res.textContent="Elige el día y la hora.";
  else if(t<=Date.now()) res.textContent="Esa hora ya pasó. Elige una más adelante.";
  else res.textContent="Se publicará sola el "+new Date(t).toLocaleString("es",{weekday:"long",day:"numeric",month:"long",hour:"numeric",minute:"2-digit",hour12:true,timeZone:"America/Costa_Rica"})+" (hora de Costa Rica).";
}
function pintarSecreta_(){
  const visible=!document.getElementById("af_secretaBox").classList.contains("hidden");
  const secreta=getSwitchPillValue("af_secretaSwitch")==="1";
  document.getElementById("af_fechaBox").classList.toggle("hidden", !secreta);
  document.querySelector('#activityForm button[type="submit"]').textContent=!visible?"Guardar":secreta?"Guardar para staff":"Guardar público";
}
