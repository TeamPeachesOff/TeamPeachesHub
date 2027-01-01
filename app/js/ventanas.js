/* ---------- toggles multi-select (roles / reina) ---------- */
function bindToggleGroup(containerId){
  document.getElementById(containerId).querySelectorAll("button").forEach(btn=>{ btn.onclick=()=>btn.classList.toggle("sel"); });
}
function setToggleGroup(containerId, activos){ document.getElementById(containerId).querySelectorAll("button").forEach(b=>b.classList.toggle("sel", activos.includes(b.dataset.val))); }
function getToggleGroupValues(containerId){ return [...document.getElementById(containerId).querySelectorAll("button.sel")].map(b=>b.dataset.val); }
bindToggleGroup("me_rolesToggle");
bindToggleGroup("me_rangoToggle");
bindToggleGroup("me_especialToggle");

/* ---------- editar / añadir miembro ---------- */
document.getElementById("addMemberBtn").onclick=()=>openMemberEditForm(null);
function openMemberEditForm(id){
  const m=id?DB.miembros.find(x=>String(x.id)===String(id)):null;
  document.getElementById("memberEditTitle").textContent=m?"Editar miembro":"Añadir miembro";
  document.getElementById("me_id").value=m?m.id:"";
  document.getElementById("me_nombre").value=m?m.nombre||"":"";
  document.getElementById("me_avatarUrl").value=m?m.avatarUrl||"":"";
  document.getElementById("me_avatarFile").value=""; document.getElementById("me_uploadStatus").textContent="";
  document.getElementById("me_smule").value=m?m.usuarioSmule||"":"";
  document.getElementById("me_discord").value=m?m.usuarioDiscord||"":"";
  document.getElementById("me_bandlab").value=m?m.usuarioBandlab||"":"";
  document.getElementById("me_instagram").value=m?m.usuarioInstagram||"":"";
  document.getElementById("me_youtube").value=m?m.usuarioYoutube||"":"";
  document.getElementById("me_telefono").value=m?m.telefono||"":"";
  document.getElementById("me_rango").value=m?m.rangoVocal||"":"";
  document.getElementById("me_subtipo").value=m?m.subtipoVocal||"":"";
  document.getElementById("me_notaBaja").value=m?m.notaBaja||"":"";
  document.getElementById("me_notaAlta").value=m?m.notaAlta||"":"";
  document.getElementById("me_cumple").value=m?toDateInputCumple(m.cumpleanos):"";
  document.getElementById("me_ingreso").value=m?toDateInput(m.fechaIngreso):"";
  document.getElementById("me_generacion").value=m?(m.generacionNum!==undefined&&m.generacionNum!==null?m.generacionNum:""):"";
  const roles=[]; if(m&&esTrue(m.canto)) roles.push("canto"); if(m&&esTrue(m.doblaje)) roles.push("doblaje");
  setToggleGroup("me_rolesToggle", roles);
  const rango=[]; if(m&&esTrue(m.fundadora)) rango.push("fundadora"); if(m&&esTrue(m.lider)) rango.push("lider"); if(m&&esTrue(m.staff)) rango.push("staff");
  setToggleGroup("me_rangoToggle", rango);
  const especial=[]; if(m&&esTrue(m.conserje)) especial.push("conserje"); if(m&&esTrue(m.inactivo)) especial.push("inactivo");
  setToggleGroup("me_especialToggle", especial);
  // en teléfono solo se abre Perfil; en pantalla ancha, todas las secciones
  const angosta=matchMedia("(max-width:600px)").matches;
  document.querySelectorAll("#memberEditForm .me-sec").forEach(d=>{ d.open=!angosta||d.id==="me_secPerfil"; });
  document.getElementById("me_deleteBtn").classList.toggle("hidden", !m);
  openModal("memberEditModal");
}
// un campo obligatorio dentro de una sección plegada se abre para que el aviso del navegador se vea
document.getElementById("memberEditForm").addEventListener("invalid",e=>{ const d=e.target.closest(".me-sec"); if(d) d.open=true; },true);
document.getElementById("me_avatarFile").addEventListener("change", async(e)=>{
  const file=e.target.files[0]; if(!file) return;
  const st=document.getElementById("me_uploadStatus"); st.textContent="Subiendo imagen...";
  try{ const base64Data=await fileToBase64(file); const r=await apiPost({action:"uploadImage", filename:file.name, base64Data},"Subiendo imagen...");
    if(r.ok){ document.getElementById("me_avatarUrl").value=r.url; st.textContent="Imagen subida ✅"; } else st.textContent="Error: "+(r.error||"");
  }catch(err){ st.textContent="Error al leer la imagen"; }
});
document.getElementById("me_fetchSmuleBtn").onclick=async()=>{
  const smuleVal=document.getElementById("me_smule").value;
  if(!smuleVal){ toast("Primero poné el usuario de Smule"); return; }
  const st=document.getElementById("me_uploadStatus"); st.textContent="Buscando foto en Smule...";
  const r=await apiPost({action:"fetchSmulePhoto", smuleUrl:toSmuleUrl(smuleVal)},"Buscando foto en Smule...");
  if(r.ok){ document.getElementById("me_avatarUrl").value=r.url; st.textContent="Foto encontrada ✅"; }
  else st.textContent="Error: "+(r.error||"no se encontró foto");
};
document.getElementById("memberEditForm").addEventListener("submit", async(e)=>{
  e.preventDefault();
  const btn=e.target.querySelector('button[type="submit"]'); btn.disabled=true;
  const roles=getToggleGroupValues("me_rolesToggle");
  const rango=getToggleGroupValues("me_rangoToggle");
  const especial=getToggleGroupValues("me_especialToggle");
  // Notas exactas (opcionales): se aceptan C/Do, # y b; se guardan en formato inglés ("C#4"). Vacías = no aparece en el piano.
  let notaBaja="", notaAlta="";
  {
    const rb=document.getElementById("me_notaBaja").value.trim(), ra=document.getElementById("me_notaAlta").value.trim();
    if(rb||ra){
      const P=window.tphParseNota, C=window.tphNotaCanon;
      if(typeof P==="function"){
        const nb=rb?P(rb):null, na=ra?P(ra):null;
        if((rb&&nb===null)||(ra&&na===null)||(nb!==null&&na!==null&&nb>na)) document.getElementById("me_secVoz").open=true;
        if((rb&&nb===null)||(ra&&na===null)){ btn.disabled=false; toast("Nota no válida. Usa por ejemplo C3, Do3, F#3 o Sib2 (entre A0 y C8)",4500); return; }
        if(nb!==null&&na!==null&&nb>na){ btn.disabled=false; toast("La nota más baja no puede ser más alta que la otra",4500); return; }
        notaBaja=nb!==null?C(nb):""; notaAlta=na!==null?C(na):"";
      } else { notaBaja=rb; notaAlta=ra; }
    }
  }
  const id=document.getElementById("me_id").value;
  const data={
    nombre: document.getElementById("me_nombre").value,
    avatarUrl: document.getElementById("me_avatarUrl").value,
    usuarioSmule: limpiarUsuarioSmule(document.getElementById("me_smule").value),
    usuarioDiscord: document.getElementById("me_discord").value,
    usuarioBandlab: limpiarUsuarioBandlab(document.getElementById("me_bandlab").value),
    usuarioInstagram: limpiarUsuarioInstagram(document.getElementById("me_instagram").value),
    usuarioYoutube: limpiarUsuarioYoutube(document.getElementById("me_youtube").value),
    telefono: document.getElementById("me_telefono").value,
    rangoVocal: document.getElementById("me_rango").value,
    subtipoVocal: document.getElementById("me_subtipo").value.trim(),
    notaBaja: notaBaja,
    notaAlta: notaAlta,
    cumpleanos: document.getElementById("me_cumple").value,
    fechaIngreso: document.getElementById("me_ingreso").value,
    generacionNum: document.getElementById("me_generacion").value,
    staff: rango.includes("staff")?"TRUE":"FALSE",
    canto: roles.includes("canto")?"TRUE":"FALSE",
    doblaje: roles.includes("doblaje")?"TRUE":"FALSE",
    fundadora: rango.includes("fundadora")?"TRUE":"FALSE",
    lider: rango.includes("lider")?"TRUE":"FALSE",
    conserje: especial.includes("conserje")?"TRUE":"FALSE",
    inactivo: especial.includes("inactivo")?"TRUE":"FALSE"
  };
  if(!id){ data.faltas=0; data.strikes=0; data.strikesPermanentes=0; } // solo al crear; al editar NO se tocan (bug corregido)
  // try/finally: si apiPost lanza (red caída, timeout), el botón igual se reactiva y se avisa con
  // un toast, en vez de quedar bloqueado para siempre sin ningún feedback (bug reportado).
  try{
    let r;
    if(id){ data.id=id; r=await apiPost({action:"editMiembro", data},"Guardando miembro..."); }
    else{ data.id="MIEM-"+Date.now(); r=await apiPost({action:"addMiembro", data},"Añadiendo miembro..."); }
    if(r.ok){ toast("Miembro guardado ✅"); closeModal("memberEditModal"); await cargarDatos(); } else toast("Error: "+(r.error||""));
  }catch(err){
    toast("Error inesperado al guardar: "+(err.message||err));
  }finally{
    btn.disabled=false;
  }
});
document.getElementById("me_deleteBtn").onclick=async()=>{
  const id=document.getElementById("me_id").value;
  if(!id) return;
  const nm=(document.getElementById("me_nombre").value||"").trim();
  const motivo=await pedirJustificacion_(`Mandar a ${nm||"este miembro"} a El Bote`,
    "Dejará de aparecer en Miembros, pero sus datos y entregas se conservan y lo podrás restaurar. El motivo solo lo ve Staff.",
    "Motivo del ban", "Mandar a El Bote");
  if(motivo===null) return;
  await enviarAlBote_(id,motivo);
};

/* ---------- confirmación personalizada (reemplaza confirm() nativo) ---------- */
function confirmarAccion(mensaje){
  return new Promise(resolve=>{
    document.getElementById("confirmDialogMsg").textContent=mensaje;
    const _va=document.getElementById("viewAnuario");
    document.getElementById("confirmDialog").classList.toggle("anu-light",!!_va&&!_va.classList.contains("hidden"));
    document.getElementById("confirmDialog").classList.add("open");
    const yes=document.getElementById("confirmDialogYes");
    const no=document.getElementById("confirmDialogNo");
    function limpiar(v){
      document.getElementById("confirmDialog").classList.remove("open");
      yes.onclick=null; no.onclick=null;
      resolve(v);
    }
    yes.onclick=()=>limpiar(true);
    no.onclick=()=>limpiar(false);
  });
}
document.getElementById("confirmDialog").addEventListener("click", e=>{
  if(e.target.id==="confirmDialog") document.getElementById("confirmDialogNo").click();
});

/* ---------- modales genéricos ---------- */
// Estos modales tienen formulario real (se puede perder info si se cierran sin querer):
// no se cierran tocando afuera, y avisan si hay cambios sin guardar al presionar la X.
const FORM_MODALS=["diasSinModal","streamAgendaModal","memberEditModal","activityFormModal","entregaFormModal","anuarioModal"];
let modalSnapshots={};
function serializeForm(form){
  const parts=[];
  form.querySelectorAll("input,textarea,select").forEach(el=>{
    if(el.type==="file") return; // los archivos no se comparan
    if(el.type==="checkbox"||el.type==="radio") parts.push(el.id+":"+el.checked);
    else parts.push(el.id+":"+el.value);
  });
  form.querySelectorAll(".switch-pill").forEach(sp=>{
    const sel=sp.querySelector("button.sel");
    parts.push(sp.id+":"+(sel?sel.dataset.val:""));
  });
  return parts.join("|");
}
function snapshotModalForm(id){
  const form=document.querySelector("#"+id+" form");
  modalSnapshots[id]=form?serializeForm(form):null;
}
function formTieneCambios(id){
  const form=document.querySelector("#"+id+" form");
  if(!form) return false;
  return serializeForm(form)!==modalSnapshots[id];
}
function openModal(id){
  const _m=document.getElementById(id); _m.classList.add("open");
  // siempre se abre desde ARRIBA (antes podía quedar a la mitad por el scroll de la vez anterior)
  const _b=_m.querySelector(".modal-box"); _m.scrollTop=0; if(_b) _b.scrollTop=0;
  requestAnimationFrame(()=>{ _m.scrollTop=0; if(_b) _b.scrollTop=0; });
  if(FORM_MODALS.includes(id)) snapshotModalForm(id); // snapshot al abrir, ya con los datos cargados
}
function closeModal(id){
  document.getElementById(id).classList.remove("open");
  if(id==="memberModal"){ document.getElementById(id).classList.remove("sobre-chambeadores","como-seccion"); setTimeout(()=>{ if(!document.getElementById(id).classList.contains("open")) document.getElementById(id).classList.remove("anu-light"); },300); }
  if(id==="medallasModal"){ setTimeout(()=>{ const el=document.getElementById(id); if(!el.classList.contains("open")) el.classList.remove("anu-light"); },300); }
  // El carrusel de Minecraft corre timers propios (y puede haber un <video> reproduciéndose con
  // su audio); si no se frena acá, seguiría corriendo en segundo plano con el modal ya cerrado.
  if(id==="minecraftModal"){ mcStopCarousel(); mcMusicDetener(); }
  // Las imágenes asignadas ya se guardaron una por una (mutando el mismo objeto de DB.actividades),
  // así que al cerrar solo hace falta volver a pintar el feed para que se vean — sin esperar un
  // roundtrip nuevo al servidor.
  if(id==="asignarImgModal") renderActividades();
}

/* ---------- teclado y foco en las ventanas (.modal-overlay) ---------- */
(function(){
  const abiertas=new Map(); // ventana -> elemento que tenía el foco al abrirla
  const enfocables=c=>[...c.querySelectorAll('a[href],button,input,select,textarea,summary,[tabindex]:not([tabindex="-1"])')]
    .filter(e=>!e.disabled&&e.type!=="hidden"&&e.getClientRects().length&&getComputedStyle(e).visibility!=="hidden");
  const arriba=()=>[...abiertas.keys()].sort((a,b)=>((+getComputedStyle(a).zIndex||0)-(+getComputedStyle(b).zIndex||0))||(a.compareDocumentPosition(b)&4?-1:1)).pop();
  // se espera a que exista todo el HTML: hay ventanas escritas después de este script
  const preparar=()=>{
  // #anuModal es la ventana propia del anuario: se abre con style.display, no con la clase .open
  document.querySelectorAll(".modal-overlay, #anuModal").forEach(ov=>{
    const caja=ov.querySelector(".modal-box, #anuModalBox")||ov;
    caja.setAttribute("role","dialog"); caja.setAttribute("aria-modal","true"); caja.tabIndex=-1; caja.style.outline="none";
    const revisar=()=>{
      const abierta=ov.id==="anuModal" ? ov.style.display==="flex" : ov.classList.contains("open");
      if(abierta===abiertas.has(ov)) return;
      if(abierta){
        abiertas.set(ov,document.activeElement);
        const h=caja.querySelector("h1,h2,h3,h4"), msg=caja.querySelector("#confirmDialogMsg");
        const t=h||msg; if(t){ if(!t.id) t.id=ov.id+"_titulo"; caja.setAttribute("aria-labelledby",t.id); }
        // se enfoca la ventana y no un campo: así en el teléfono no salta el teclado ni se activa nada con Enter
        setTimeout(()=>{ if(abiertas.has(ov)&&!ov.contains(document.activeElement)) caja.focus({preventScroll:true}); },60);
      }else{
        const antes=abiertas.get(ov); abiertas.delete(ov);
        const a=document.activeElement;
        if(a===document.body||ov.contains(a)){
          if(antes&&antes!==document.body&&antes.isConnected&&!antes.closest("[inert]")) antes.focus({preventScroll:true});
          else if(a&&a!==document.body) a.blur();
        }
      }
    };
    new MutationObserver(revisar).observe(ov,{attributes:true,attributeFilter:["class","style"]});
    revisar();
  });
  };
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",preparar); else preparar();
  document.addEventListener("keydown",e=>{
    if(e.defaultPrevented||(e.key!=="Escape"&&e.key!=="Tab")) return;
    const ov=arriba(); if(!ov) return;
    // si hay otra capa encima (visor, piano, aviso de actualización…), la tecla es de esa capa
    const centro=document.elementFromPoint(innerWidth/2,innerHeight/2);
    if(centro&&!ov.contains(centro)) return;
    if(e.key==="Escape"){
      if(ov.id==="anuModal"){ e.preventDefault(); mdCerrar_(); return; }
      // se usa el mismo botón que la persona: respeta el aviso de «cambios sin guardar» y las promesas de cancelar
      const b=ov.querySelector("#confirmDialogNo, .modal-close, #avisoMiembroNoBtn, #trofeoNavBtn, #iaAhora");
      if(b){ e.preventDefault(); b.click(); }
      return;
    }
    const l=enfocables(ov), a=document.activeElement, i=l.indexOf(a);
    if(!l.length){ e.preventDefault(); return; }
    if(!ov.contains(a)||(e.shiftKey&&i<=0)||(!e.shiftKey&&i===l.length-1)){ e.preventDefault(); l[e.shiftKey?l.length-1:0].focus(); }
  });
})();
