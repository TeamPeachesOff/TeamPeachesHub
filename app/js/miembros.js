/* ---------- miembros ---------- */
document.getElementById("refreshPhotosBtn").onclick=async()=>{
  if(!await confirmarAccion("¿Actualizar automáticamente las fotos de todos los miembros con Smule? Puede tardar un momento.")) return;
  try{
    const r=await apiPost({action:"actualizarTodasLasFotos"},"Actualizando fotos desde Smule...");
    // Si el backend se quedó sin tiempo a mitad de camino (ver nota "parcial" en Code.gs), r.ok
    // sigue siendo true pero r.parcial avisa que no llegó a revisar a todo el mundo, para que no
    // parezca que "terminó bien" cuando en realidad se cortó.
    if(r.ok){ toast(`Fotos actualizadas: ${r.actualizados}/${r.revisados}${r.parcial?" (se cortó por tiempo, volvé a tocar el botón para seguir)":""}`); await cargarDatos(); }
    else toast("Error: "+(r.error||""));
  }catch(err){
    toast("Error inesperado actualizando fotos: "+(err.message||err));
  }
};
document.getElementById("resetStrikesGlobalBtn").onclick=async()=>{
  if(!await confirmarAccion("¿Poner Faltas y Strikes en 0 de TODO el equipo? (Los Strikes Permanentes de cada quien NO se tocan). Esta acción no se puede deshacer.")) return;
  const r=await apiPost({action:"resetStrikesGlobal"},"Reiniciando faltas y strikes de todo el equipo...");
  if(r.ok){ toast(`Reiniciado: ${r.afectados} miembro(s) ✅`); await cargarDatos(); }
  else toast("Error: "+(r.error||""));
};
/* ---------- Actualizar VIP (Smule) ---------- */
const VIP_PROFILE_API="https://www.smule.com/api/profile/?handle={handle}";
const VIP_PAUSA_MS=1500;
function vipHandles_(){
  const seen={}, out=[];
  (DB.miembros||[]).forEach(m=>{
    let h=String(m.usuarioSmule||"").trim();
    if(!h) return;
    if(h.indexOf("/")!==-1){ const p=h.split("/").filter(Boolean); h=p[p.length-1]||""; }
    h=h.replace(/^@+/,"").split("?")[0].split("#")[0];
    if(!h||/\s/.test(h)) return;
    const k=h.toLowerCase(); if(!seen[k]){ seen[k]=1; out.push(h); }
  });
  return out;
}
function vipConsoleScript_(handles){
  return `(async () => {
  const base = ${JSON.stringify(VIP_PROFILE_API)};
  const handles = ${JSON.stringify(handles)};
  const pausa = ${VIP_PAUSA_MS};
  const out = [];
  for (const h of handles) {
    try {
      const r = await fetch(base.replace('{handle}', encodeURIComponent(h)));
      if (!r.ok) {
        console.warn(h, 'HTTP', r.status);
        if ([401, 403, 429].includes(r.status)) { console.warn('Me detengo para no insistir.'); break; }
      } else { out.push(await r.json()); console.log('OK', h); }
    } catch (e) { console.warn(h, 'error', e); }
    await new Promise(res => setTimeout(res, pausa));
  }
  const texto = JSON.stringify(out);
  console.log(out.length + ' de ' + handles.length + ' perfiles obtenidos');
  if (!out.length) return;
  if (typeof copy === 'function') { copy(texto); console.log('Copiado. Ya puedes pegarlo en la página.'); return; }
  console.log('Haz clic en cualquier parte de la página de Smule para terminar de copiar…');
  const t0 = Date.now();
  const intentar = async () => {
    try { await navigator.clipboard.writeText(texto); console.log('Copiado. Ya puedes pegarlo en la página.'); }
    catch (e) {
      if (Date.now() - t0 < 20000) setTimeout(intentar, 500);
      else { console.log('No se pudo copiar solo. Copia este texto a mano:'); console.log(texto); }
    }
  };
  intentar();
})();`;
}
// Autocontenida: se serializa con toString() y corre dentro de smule.com.
async function vipBookmarkletMain_(base,handles,pausa){
  if(!/(^|\.)smule\.com$/.test(location.hostname)){ alert('Abre este marcador estando en smule.com'); return; }
  var box=document.createElement('div');
  box.style.cssText='position:fixed;z-index:2147483647;right:16px;bottom:16px;max-width:360px;background:#1c2230;color:#fff;padding:12px 14px;border-radius:10px;font:14px/1.4 system-ui,sans-serif;box-shadow:0 6px 24px rgba(0,0,0,.35)';
  document.body.appendChild(box);
  var say=function(t){box.textContent=t;};
  var out=[],note='';
  for(var i=0;i<handles.length;i++){
    say('Consultando '+(i+1)+' de '+handles.length+': '+handles[i]+'…');
    try{
      var r=await fetch(base.replace('{handle}',encodeURIComponent(handles[i])));
      if(r.ok) out.push(await r.json());
      else if(r.status===401||r.status===403||r.status===429){ note=' Smule respondió '+r.status+' y me detuve.'; break; }
    }catch(e){}
    await new Promise(function(res){setTimeout(res,pausa);});
  }
  if(!out.length){ say('No se obtuvo ningún perfil.'+note); setTimeout(function(){box.remove();},8000); return; }
  var texto=JSON.stringify(out);
  try{
    await navigator.clipboard.writeText(texto);
    say(out.length+' de '+handles.length+' perfiles copiados. Pégalos en la página.'+note);
    setTimeout(function(){box.remove();},10000);
  }catch(e){
    box.textContent='';
    var t=document.createElement('div'); t.textContent=out.length+' perfiles obtenidos.'+note+' Pulsa Copiar.';
    var ta=document.createElement('textarea'); ta.value=texto; ta.style.cssText='width:100%;height:80px;margin-top:8px;box-sizing:border-box';
    var b=document.createElement('button'); b.textContent='Copiar'; b.style.cssText='margin:8px 8px 0 0;padding:6px 12px';
    b.onclick=function(){ta.select();document.execCommand('copy');b.textContent='Copiado';};
    var x=document.createElement('button'); x.textContent='Cerrar'; x.style.cssText='margin-top:8px;padding:6px 12px'; x.onclick=function(){box.remove();};
    box.appendChild(t);box.appendChild(ta);box.appendChild(b);box.appendChild(x);
  }
}
function vipBookmarkletHref_(handles){
  const code="("+vipBookmarkletMain_.toString()+")("+JSON.stringify(VIP_PROFILE_API)+","+JSON.stringify(handles)+","+VIP_PAUSA_MS+");";
  return "javascript:"+encodeURIComponent(code);
}
function vipCopiar_(texto,okMsg){
  const fallback=()=>{ try{ const ta=document.createElement("textarea"); ta.value=texto; ta.style.cssText="position:fixed;opacity:0"; document.body.appendChild(ta); ta.select(); const ok=document.execCommand("copy"); document.body.removeChild(ta); toast(ok?okMsg:"No pude copiar solo, copia a mano"); }catch(e){ toast("No pude copiar solo, copia a mano"); } };
  if(navigator.clipboard&&window.isSecureContext) navigator.clipboard.writeText(texto).then(()=>toast(okMsg),fallback); else fallback();
}
// --- lectura tolerante del resultado pegado (un perfil, varios seguidos o arreglo JSON) ---
function vipPickProfile_(o,d){
  d=d||0; if(!o||typeof o!=="object"||d>4) return null;
  if(!Array.isArray(o)&&("is_vip" in o||("handle" in o&&"account_id" in o))) return o;
  const ks=Object.keys(o);
  for(let i=0;i<ks.length;i++){ const r=vipPickProfile_(o[ks[i]],d+1); if(r) return r; }
  return null;
}
function vipSplitObjects_(t){
  const out=[]; let depth=0,start=-1,inStr=false,esc=false;
  for(let i=0;i<t.length;i++){
    const c=t[i];
    if(inStr){ if(esc) esc=false; else if(c==="\\") esc=true; else if(c==='"') inStr=false; continue; }
    if(c==='"'){ inStr=true; continue; }
    if(c==="{"){ if(depth===0) start=i; depth++; }
    else if(c==="}"){ depth--; if(depth===0&&start>=0){ out.push(t.slice(start,i+1)); start=-1; } if(depth<0) depth=0; }
  }
  return out;
}
function vipParse_(text){
  text=String(text||"").trim(); if(!text) return [];
  let items=[];
  try{ const v=JSON.parse(text); items=Array.isArray(v)?v:[v]; }
  catch(e){ vipSplitObjects_(text).forEach(c=>{ try{ items.push(JSON.parse(c)); }catch(_){} }); }
  return items.map(x=>vipPickProfile_(x)).filter(Boolean);
}
function vipPanel_(nombre){
  document.querySelectorAll("#vipModal [data-vip-tab]").forEach(b=>b.classList.toggle("vip-on",b.dataset.vipTab===nombre));
  ["script","marcador","importar"].forEach(n=>document.getElementById("vipPanel_"+n).classList.toggle("hidden",n!==nombre));
}
function abrirVipModal_(){
  const hs=vipHandles_();
  const nVip=(DB.miembros||[]).filter(m=>esTrue(m.esVip)).length;
  document.getElementById("vipResumen").textContent=hs.length?`${hs.length} usuario(s) de Smule de la página · ${nVip} VIP actualmente.`:"Ningún miembro tiene usuario de Smule registrado.";
  document.getElementById("vipScriptOut").value=hs.length?vipConsoleScript_(hs):"// Ningún miembro tiene usuarioSmule.";
  document.getElementById("vipBmLink").setAttribute("href",hs.length?vipBookmarkletHref_(hs):"#");
  document.getElementById("vipImportLog").textContent="";
  vipPanel_("script");
  openModal("vipModal");
}
document.getElementById("refreshVipBtn").onclick=abrirVipModal_;
document.querySelectorAll("#vipModal [data-vip-tab]").forEach(b=>b.onclick=()=>vipPanel_(b.dataset.vipTab));
document.getElementById("vipCopyScript").onclick=()=>{ const hs=vipHandles_(); if(!hs.length){ toast("No hay usuarios de Smule"); return; } vipCopiar_(vipConsoleScript_(hs),"Script copiado 📋"); };
document.getElementById("vipCopyBm").onclick=()=>{ const hs=vipHandles_(); if(!hs.length){ toast("No hay usuarios de Smule"); return; } vipCopiar_(vipBookmarkletHref_(hs),"Código del marcador copiado 📋"); };
document.getElementById("vipBmLink").onclick=e=>{ e.preventDefault(); toast("Arrástralo a la barra de marcadores, no lo pulses"); };
document.getElementById("vipImportBtn").onclick=async()=>{
  const log=document.getElementById("vipImportLog");
  const perfiles=vipParse_(document.getElementById("vipPaste").value).map(p=>({
    handle:typeof p.handle==="string"?p.handle:"",
    account_id:(typeof p.account_id==="string"||typeof p.account_id==="number")?String(p.account_id):"",
    is_vip:typeof p.is_vip==="boolean"?p.is_vip:null,
    pic_url:typeof p.pic_url==="string"?p.pic_url:""
  })).filter(p=>p.handle);
  if(!perfiles.length){ log.textContent="No encontré perfiles válidos en lo pegado."; return; }
  try{
    const r=await apiPost({action:"importarVip",perfiles,actualizarFoto:document.getElementById("vipConFoto").checked},"Guardando VIP...");
    if(r.ok){
      let msg=`VIP actualizado: ${r.coincidencias} miembro(s), ${r.vip} VIP`;
      if(r.sinDato) msg+=`, ${r.sinDato} sin dato VIP`;
      if(r.fotos) msg+=`, ${r.fotos} foto(s)`;
      if(r.sinCoincidencia&&r.sinCoincidencia.length) msg+=` · sin coincidir en la página: ${r.sinCoincidencia.join(", ")}`;
      log.textContent=msg; toast("VIP actualizado 💎");
      document.getElementById("vipPaste").value="";
      await cargarDatos();
    } else { log.textContent="Error: "+(r.error||""); toast("Error: "+(r.error||"")); }
  }catch(err){ log.textContent="Error inesperado: "+(err.message||err); }
};

document.getElementById("refreshMapBtn").onclick=async()=>{
  if(!await confirmarAccion("¿Recalcular la ubicación de todos los miembros con teléfono para Mundo Peaches?")) return;
  const r=await apiPost({action:"actualizarMapaMundo"},"Ubicando al equipo en el mapa...");
  if(r.ok){
    let msg=`Mapa actualizado: ${r.actualizados}/${r.revisados}`;
    if(r.sinCiudadConocida) msg+=` (${r.sinCiudadConocida} con "ciudadManual" escrita pero no reconocida — revisa el nombre)`;
    toast(msg);
    await cargarDatos();
  }
  else toast("Error: "+(r.error||""));
};

// NUEVO: si el texto de búsqueda es del tipo "1 strike", "2 strikes", "3 strike" (con o sin
// tilde/plural, no distingue mayúsculas), se deja de buscar por texto libre y se filtra por
// CANTIDAD EXACTA de strikes (columna "strikes" -- NO cuenta faltas ni strikesPermanentes, tal
// como se pidió: "solo strike no faltas"). Cualquier otra cosa escrita sigue funcionando como
// buscador de texto normal (nombre, rol, rango vocal, generación, mes de cumpleaños).
let miembrosOrden="normal"; // normal | rango | mes | categoria | generacion
// Palabras que vienen del contador (Staff, Miembros, Canto, Doblaje, Inactivo y cada rango vocal):
// al escribirlas en el buscador se filtra EXACTO por esa categoría (así "Soprano" no trae a las
// Mezzosoprano). Devuelve true/false si la palabra es una categoría, o null si es texto libre.
// Iconos de los roles (los mismos de las actividades: nota para Canto, burbuja para Doblaje) + «zzz» para Inactivo.
const ROL_ICO_={
  canto:()=>TI_ICO_.canto, doblaje:()=>TI_ICO_.doblaje,
  zzz:()=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h6.5L4 15.5h6.5"/><path d="M12.5 12.5h4.8l-4.8 5.6h4.8"/><path d="M16.5 3.5h3.8l-3.8 4.6h3.8"/></svg>`,
  just:()=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l7 3v5.2c0 4.4-2.9 7.8-7 9.8-4.1-2-7-5.4-7-9.8V6z"/><path d="M8.8 12.2l2.2 2.2 4.2-4.4"/></svg>`
};
function rolIco_(k){ return `<span class="rol-ico rol-${k}">${ROL_ICO_[k]()}</span>`; }
// Roles que se muestran bajo el nombre de reinas y staff al pasar el mouse.
function rolesStaffHtml_(m){
  const r=[]; if(esTrue(m.canto)) r.push(`<span class="badge badge-canto">${rolIco_("canto")} Canto</span>`);
  if(esTrue(m.doblaje)) r.push(`<span class="badge badge-doblaje">${rolIco_("doblaje")} Doblaje</span>`);
  if(esTrue(m.inactivo)) r.push(`<span class="badge badge-inactivo">${rolIco_("zzz")} Inactivo</span>`);
  { const j=badgeJustificado_(m); if(j) r.push(j); }
  return r.length?`<div class="m-roles">${r.join("")}</div>`:"";
}
function filtroExactoMiembro_(m,f){
  if(f==="staff") return esTrue(m.staff);
  if(f==="miembros") return !esTrue(m.staff);
  if(f==="canto") return esTrue(m.canto);
  if(f==="doblaje") return esTrue(m.doblaje);
  if(f==="inactivo") return esTrue(m.inactivo);
  if(rangosConocidos_().has(f)) return rangosDe_(m).some(r=>normalizar(r)===f);
  return null;
}
let _rangosCache_=null, _rangosCacheN_=-1;
function rangosConocidos_(){
  if(_rangosCache_ && _rangosCacheN_===DB.miembros.length) return _rangosCache_;
  _rangosCache_=new Set(); _rangosCacheN_=DB.miembros.length;
  DB.miembros.forEach(m=>rangosDe_(m).forEach(r=>_rangosCache_.add(normalizar(r))));
  return _rangosCache_;
}
// Apodos del miembro (columna «apodos» de la base de datos), para los buscadores de miembros.
function apodosDe_(m){ return String(m.apodos||m.Apodos||m.apodo||""); }
function renderMiembros(filtro=""){
  const textoFiltro = filtro.trim();
  const matchStrikes = staffPin && textoFiltro.match(/^(\d+)\s*strikes?$/i);
  const f=normalizar(textoFiltro).replace(/^@+/,"");   // se puede escribir con o sin @
  const conNombre=m=>m.nombre && String(m.nombre).trim()!=="";
  const filtrar = matchStrikes
    ? (m=>conNombre(m) && (Number(m.strikes)||0)===Number(matchStrikes[1]))
    : (m=>conNombre(m) && (!f || (()=>{ const x=filtroExactoMiembro_(m,f); return x!==null ? x : normalizar([
        m.nombre, apodosDe_(m), m.rangoVocal, m.subtipoVocal,
        m.usuarioDiscord, m.usuarioBandlab, limpiarUsuarioBandlab(m.usuarioBandlab), limpiarUsuarioInstagram(m.usuarioInstagram), limpiarUsuarioYoutube(m.usuarioYoutube), m.usuarioSmule,   // cualquiera de sus usuarios
        esTrue(m.staff)?"staff":"", esTrue(m.canto)?"canto":"", esTrue(m.doblaje)?"doblaje":"", esTrue(m.inactivo)?"inactivo":"",
        m.generacionNum||"", palabraGeneracion(m.generacionNum),
        mesDeCumple(m.cumpleanos)
      ].join(" ")).includes(f); })()));

  if(miembrosOrden!=="normal"){ renderMiembrosOrdenado_(filtrar); return; }
  document.getElementById("miembrosFijas").classList.remove("hidden");
  const reinas=DB.miembros.filter(m=>(esTrue(m.fundadora)||esTrue(m.lider)) && filtrar(m));
  document.getElementById("reinasCarousel").innerHTML=reinas.length?reinas.map(m=>`<div class="member-avatar-item reina" data-member="${escAttr(m.id)}">${avatarImgTag(m)}<div class="m-name">${escHtml(m.nombre||"")}</div>${rolesStaffHtml_(m)}</div>`).join(""):`<div style="color:var(--text-dim);font-size:13px;">Sin resultados.</div>`;

  const staffList=DB.miembros.filter(m=>esTrue(m.staff) && !esTrue(m.fundadora) && !esTrue(m.lider) && filtrar(m));
  document.getElementById("staffCarousel").innerHTML=staffList.length?staffList.map(m=>`<div class="member-avatar-item" data-member="${escAttr(m.id)}">${avatarImgTag(m)}<div class="m-name">${escHtml(m.nombre||"")}</div>${rolesStaffHtml_(m)}</div>`).join(""):`<div style="color:var(--text-dim);font-size:13px;">Sin resultados.</div>`;

  const resto=DB.miembros.filter(m=>!esTrue(m.staff) && !esTrue(m.fundadora) && !esTrue(m.lider) && filtrar(m)).slice().sort((a,b)=>(a.nombre||"").localeCompare(b.nombre||""));
  document.getElementById("miembrosList").innerHTML=resto.length?resto.map(m=>`
    <div class="member-row" data-member="${escAttr(m.id)}">
      ${avatarImgTag(m)}
      <div class="m-info">
        <div class="m-name">${escHtml(m.nombre||"")}</div>
        <div class="badges-row">
          ${esTrue(m.canto)?`<span class="badge badge-canto">${rolIco_("canto")} Canto</span>`:""}
          ${esTrue(m.doblaje)?`<span class="badge badge-doblaje">${rolIco_("doblaje")} Doblaje</span>`:""}
          ${esTrue(m.conserje)?`<span class="badge badge-conserje">🧹 Conserje</span>`:""}
          ${esTrue(m.inactivo)?`<span class="badge badge-inactivo">${rolIco_("zzz")} Inactivo</span>`:""}${badgeJustificado_(m)}
        </div>
      </div>
    </div>`).join(""):`<div class="empty-state">Sin resultados.</div>`;

  document.querySelectorAll("[data-member]").forEach(el=>el.onclick=()=>openMemberModal(el.dataset.member));
  bindAvatarFallbacks();
}

let memSinEntrada_=false;   // true cuando se vuelve de una sección (la ficha NO repite la animación de entrada)
// Entrada animada de la ficha: caja con rebote, brillo y chispas desde el avatar, y luego va apareciendo cada bloque.
function entradaTarjeta_(){
  const mod=document.getElementById("memberModal"); if(!mod) return;
  if(window.matchMedia && window.matchMedia("(prefers-reduced-motion:reduce)").matches) return;
  mod.classList.remove("mm-entra"); void mod.offsetWidth; mod.classList.add("mm-entra");
  const head=mod.querySelector(".member-modal-header");
  if(head){
    // El brillo y las chispas salen del centro REAL del avatar (se mide con offsetTop/offsetLeft, que no cambian con las animaciones).
    const av=head.firstElementChild;
    if(av){ head.style.setProperty("--mm-cx",Math.round(av.offsetLeft+av.offsetWidth/2)+"px"); head.style.setProperty("--mm-cy",Math.round(av.offsetTop+av.offsetHeight/2)+"px"); }
    const cols=["#ff8fb1","#EF0870","#ffd1a1","#ffffff","#ff6b9a"], c=document.createElement("span"); c.className="mm-chispas"; c.setAttribute("aria-hidden","true");
    for(let i=0;i<14;i++){
      const ang=(i/14)*Math.PI*2+Math.random()*.35, dist=62+Math.random()*34, el=document.createElement("i");
      el.style.cssText="--dx:"+Math.round(Math.cos(ang)*dist)+"px;--dy:"+Math.round(Math.sin(ang)*dist)+"px;--c:"+cols[i%cols.length]+";--d:"+(0.26+Math.random()*.14).toFixed(2)+"s";
      c.appendChild(el);
    }
    head.appendChild(c);
    setTimeout(()=>{ if(c.parentNode) c.remove(); },1500);
  }
  clearTimeout(entradaTarjeta_.t); entradaTarjeta_.t=setTimeout(()=>mod.classList.remove("mm-entra"),1800);
}
// Castigos privados: los ve el staff (todos) o quien entró con Google en SU propia ficha. Con clave de miembro, nadie.
function veCastigos_(idMiembro){
  if(staffPin) return true;
  const yo=sessionToken?String(leerPerfil_().id||""):"";
  return !!yo && yo===String(idMiembro);
}
function openMemberModal(id,desdeAnuario){
  const m=miembroPorId_(id);
  if(!m) return;
  const yaAbierta=document.getElementById("memberModal").classList.contains("open");
  const enBote=esDelBote_(m.id); // ficha de alguien que ya no está en el team: solo lectura
  document.getElementById("memberModal").classList.toggle("anu-light",!!desdeAnuario); // modo claro SOLO si se abre desde el Anuario
  const rolMk=desdeAnuario?anuRolDe_(m):null;
  document.getElementById("memberModal").classList.remove("sobre-chambeadores"); // (se vuelve a poner solo si se abrió desde Chambeadores)
  trackUI("abrirTarjetaMiembro");
  const strikes=Number(m.strikes)||0, faltas=Number(m.faltas)||0, strikesPermanentes=Number(m.strikesPermanentes)||0;
  document.getElementById("memberModalContent").innerHTML=`
    <div class="member-modal-header">
      ${rolMk?`<div class="mm-frame${rolMk==="f"?" f":""}" style="--pc:${anuFrame_(m,rolMk,anuStaffIdx_(m)).c}">${anuFrame_(m,rolMk,anuStaffIdx_(m)).html}</div>`:vipWrap_(m,`<img id="memberDetailAvatar" class="js-avatar" data-filename="${escAttr((m.nombre||'miembro')+'.jpg')}" src="${escAttr(m.avatarUrl||LOGO_DEFAULT)}">`)}
      <div class="mm-name-row">
        <div style="font-weight:800;font-size:17px;">${escHtml(m.nombre||"")}</div>
        ${(staffPin&&!enBote)?`<button class="edit-pencil" data-edit-member="${escAttr(m.id)}" aria-label="Editar miembro"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l4-1L19 8a2.1 2.1 0 0 0-3-3L5 16zM14 7l3 3"/></svg></button>`:""}
      </div>
      <div class="badges-row" style="justify-content:center;">
        ${(esTrue(m.fundadora)||esTrue(m.fundador))?`<span class="badge badge-reina">👑 ${anuFundEt_(m)}</span>`:""}
        ${esTrue(m.lider)?`<span class="badge badge-reina">👑 Líder</span>`:""}
        ${esTrue(m.staff)?`<span class="badge badge-staff">💎 Staff</span>`:""}
        ${esTrue(m.canto)?`<span class="badge badge-canto">${rolIco_("canto")} Canto</span>`:""}
        ${esTrue(m.doblaje)?`<span class="badge badge-doblaje">${rolIco_("doblaje")} Doblaje</span>`:""}
        ${esTrue(m.conserje)?`<span class="badge badge-conserje">🧹 Conserje</span>`:""}
        ${esTrue(m.inactivo)?`<span class="badge badge-inactivo">${rolIco_("zzz")} Inactivo</span>`:""}${badgeJustificado_(m)}
      </div>
    </div>
    ${enBote?`<div class="bote-banner-fila"><div class="bote-banner">Está en El Bote${m.fechaBote?`<small>Salió el ${escHtml(fmtFecha(m.fechaBote)||"")}</small>`:""}${m.motivoBote?`<small>Motivo: ${escHtml(m.motivoBote)}</small>`:""}</div>${staffPin?botesAccionesHTML_(m.id,"-ficha"):""}</div>`:""}
    ${(veCastigos_(m.id)&&!enBote&&(strikes+strikesPermanentes)>=3)?`<div class="expelled-banner">🛑 EXPULSADO / FUERA DEL TEAM</div>`:""}
    <table class="info-table">
      <tr><td>🎵 Rango Vocal</td><td>${escHtml(rangoVocalCompleto_(m)||"—")}</td></tr>
      <tr><td>🎂 Cumpleaños</td><td>${fmtCumple(m.cumpleanos)||"—"}</td></tr>
      <tr><td>📅 Miembro desde</td><td>${fmtFecha(m.fechaIngreso)||"—"}</td></tr>
      ${(m.generacionNum!==undefined && m.generacionNum!==null && m.generacionNum!=="")?`<tr><td>🌱 Generación</td><td>${fmtGeneracion(m.generacionNum)}</td></tr>`:""}
    </table>
    ${medallasHTML_(m)}
    <div class="platform-row">
      ${m.usuarioSmule?`<a class="platform-btn" target="_blank" rel="noopener noreferrer" data-track="irASmule" data-dbl-copy="${escAttr(m.usuarioSmule)}" data-dbl-msg="Usuario de Smule copiado" title="Clic: abrir Smule · Mantener presionado o doble clic: copiar usuario" href="${escUrl(toSmuleUrl(m.usuarioSmule))}">
        <img src="https://raw.githubusercontent.com/TeamPeachesOff/TeamPeachesHub/main/media/marca/Logos/SmuleLogo.png" onerror="this.onerror=null;this.src='https://blog.smule.com/wp-content/uploads/smule-icon.png';"><span>Smule</span></a>`:""}
      ${m.usuarioBandlab?`<a class="platform-btn" target="_blank" rel="noopener noreferrer" data-track="irABandlab" data-dbl-copy="${escAttr(m.usuarioBandlab)}" data-dbl-msg="Usuario de BandLab copiado" title="Clic: abrir BandLab · Mantener presionado: copiar usuario" href="${escUrl(toBandlabUrl(m.usuarioBandlab))}">
        <img src="https://raw.githubusercontent.com/TeamPeachesOff/TeamPeachesHub/main/media/marca/Logos/BandLabLogo.png" onerror="this.onerror=null;this.src='https://onbukei.com/wp-content/uploads/2021/10/bandlab-music-making-studio.png';"><span>BandLab</span></a>`:""}
      ${m.usuarioDiscord?`<button class="platform-btn" title="Copiar usuario de Discord" aria-label="Copiar usuario de Discord" data-copy-discord="${escAttr(m.usuarioDiscord)}">
        <img src="https://raw.githubusercontent.com/TeamPeachesOff/TeamPeachesHub/main/media/marca/Logos/DiscordLogo.webp" onerror="this.onerror=null;this.src='https://freelogopng.com/images/all_img/1691730767discord-logo-transparent.png';"><span>Copiar Discord</span></button>`:""}
      ${m.telefono?`<a class="platform-btn" target="_blank" rel="noopener noreferrer" data-track="irAWhatsapp" data-dbl-copy="${escAttr(String(m.telefono).trim())}" data-dbl-msg="Número de WhatsApp copiado" title="Clic: abrir WhatsApp · Mantener presionado o doble clic: copiar número" href="https://wa.me/${escAttr(limpiarTelefono(m.telefono))}">
        <img src="https://raw.githubusercontent.com/TeamPeachesOff/TeamPeachesHub/main/media/marca/Logos/WhatsAppLogo.png" onerror="this.onerror=null;this.src='https://upload.wikimedia.org/wikipedia/commons/5/5e/WhatsApp_icon.png';"><span>WhatsApp</span></a>`:""}
      ${m.usuarioInstagram?`<a class="platform-btn" target="_blank" rel="noopener" data-track="irAInstagram" data-dbl-copy="${escAttr(limpiarUsuarioInstagram(m.usuarioInstagram))}" data-dbl-msg="Usuario de Instagram copiado" title="Clic: abrir Instagram · Mantener presionado: copiar usuario" href="${escUrl(toInstagramUrl(m.usuarioInstagram))}">
        <img src="https://raw.githubusercontent.com/TeamPeachesOff/TeamPeachesHub/main/media/marca/Logos/InstagramLogo.png" onerror="this.onerror=null;this.src='https://pngimg.com/uploads/instagram/instagram_PNG10.png';"><span>Instagram</span></a>`:""}
      ${m.usuarioYoutube?`<a class="platform-btn" target="_blank" rel="noopener" data-track="irAYoutube" data-dbl-copy="${escAttr(limpiarUsuarioYoutube(m.usuarioYoutube))}" data-dbl-msg="Usuario de YouTube copiado" title="Clic: abrir YouTube · Mantener presionado: copiar usuario" href="${escUrl(toYoutubeUrl(m.usuarioYoutube))}">
        <img src="https://raw.githubusercontent.com/TeamPeachesOff/TeamPeachesHub/main/media/marca/Logos/YoutubeLogo.png" onerror="this.onerror=null;this.src='https://pngimg.com/uploads/youtube/youtube_PNG102352.png';"><span>YouTube</span></a>`:""}
    </div>
    ${veCastigos_(m.id)?`<div class="castigos-box">
      <div class="ct-title">Castigos</div>
      <div class="ct-row"><span>☠️ Strike permanente</span><strong>${strikesPermanentes}</strong></div>
      <div class="ct-row"><span>⚠️ Strikes</span><strong>${strikes}</strong></div>
      <div class="ct-row"><span>📉 Faltas</span><strong>${faltas}</strong></div>
      ${(staffPin&&!enBote)?`<div class="admin-strike-btns"><button class="btn-falta" data-falta="${escAttr(m.id)}">+ Falta</button><button class="btn-strike" data-strike="${escAttr(m.id)}">+ Strike</button><button class="btn-strike-permanente" data-strike-permanente="${escAttr(m.id)}">+ Permanente</button></div>
      <div class="castigos-botones"><button class="btn-reset-castigos" data-historial="${escAttr(m.id)}">Historial</button><button class="btn-reset-castigos" data-justificaciones="${escAttr(m.id)}">Justificaciones</button></div>`:""}
      ${!staffPin?`<div class="castigos-botones"><button class="btn-reset-castigos" data-historial="${escAttr(m.id)}">Historial</button></div>`:""}
    </div>`:""}
    ${entregasDelMiembroHTML_(m.id)}`;
  openModal("memberModal"); bindAvatarFallbacks();
  if(!yaAbierta && !memSinEntrada_) entradaTarjeta_();
  // Smule / WhatsApp: un clic abre el enlace (con una pausita para distinguirlo del doble clic);
  // doble clic NO abre nada, solo copia el usuario / número.
  document.querySelectorAll("#memberModalContent [data-dbl-copy]").forEach(a=>{
    let t=null, lp=null, largo=false;
    // Mantener presionado (~0.5 s): copia en lugar de abrir el enlace.
    const copiar=()=>{ const msg=a.dataset.dblMsg||"Copiado"; navigator.clipboard.writeText(a.dataset.dblCopy).then(()=>toast(msg+" ✅")).catch(()=>toast("No se pudo copiar, hazlo manualmente")); };
    const cancelarLp=()=>{ clearTimeout(lp); lp=null; };
    a.addEventListener("pointerdown",()=>{ largo=false; cancelarLp(); lp=setTimeout(()=>{ lp=null; largo=true; copiar(); if(navigator.vibrate) try{navigator.vibrate(30);}catch(_){} },500); });
    ["pointerup","pointerleave","pointercancel"].forEach(ev=>a.addEventListener(ev,cancelarLp));
    a.addEventListener("contextmenu",ev=>ev.preventDefault());
    a.onclick=ev=>{
      ev.preventDefault();
      if(largo){ largo=false; return; }
      if(t) return; // segundo clic de un doble clic: lo resuelve ondblclick
      t=setTimeout(()=>{
        t=null;
        if(a.dataset.track) trackUI(a.dataset.track);
        if(!window.open(a.href,"_blank","noopener")) location.href=a.href;
      }, 280);
    };
    a.ondblclick=ev=>{
      ev.preventDefault();
      clearTimeout(t); t=null;
      const msg=a.dataset.dblMsg||"Copiado";
      navigator.clipboard.writeText(a.dataset.dblCopy).then(()=>toast(msg+" ✅")).catch(()=>toast("No se pudo copiar, hazlo manualmente"));
    };
  });
  const copyBtn=document.querySelector("[data-copy-discord]"); if(copyBtn){
    // Discord no tiene enlace directo: tanto el clic como mantener presionado copian el usuario.
    let lp=null, largo=false;
    const copiarDc=()=>{ navigator.clipboard.writeText(copyBtn.dataset.copyDiscord); toast("Discord copiado ✅"); trackUI("copiarDiscord"); };
    copyBtn.addEventListener("pointerdown",()=>{ largo=false; clearTimeout(lp); lp=setTimeout(()=>{ lp=null; largo=true; copiarDc(); },500); });
    ["pointerup","pointerleave","pointercancel"].forEach(ev=>copyBtn.addEventListener(ev,()=>{ clearTimeout(lp); lp=null; }));
    copyBtn.addEventListener("contextmenu",ev=>ev.preventDefault());
    copyBtn.onclick=()=>{ if(largo){ largo=false; return; } copiarDc(); };
  }
  const faltaBtn=document.querySelector("[data-falta]"); if(faltaBtn) faltaBtn.onclick=()=>registrarFalta(m.id);
  const strikeBtn=document.querySelector("[data-strike]"); if(strikeBtn) strikeBtn.onclick=()=>registrarStrike(m.id);
  const strikePermBtn=document.querySelector("[data-strike-permanente]"); if(strikePermBtn) strikePermBtn.onclick=()=>registrarStrikePermanente(m.id);
  const histBtn=document.querySelector("[data-historial]"); if(histBtn) histBtn.onclick=()=>abrirHistorialCastigos_(m.id);
  const justBtn=document.querySelector("[data-justificaciones]"); if(justBtn) justBtn.onclick=()=>abrirJustificaciones_(m.id);
  const editBtn=document.querySelector("[data-edit-member]"); if(editBtn) editBtn.onclick=()=>{ closeModal("memberModal"); openMemberEditForm(m.id); };
  const boteRest=document.querySelector("[data-bote-restaurar-ficha]"); if(boteRest) boteRest.onclick=()=>restaurarDelBote_(m.id);
  const boteDel=document.querySelector("[data-bote-borrar-ficha]"); if(boteDel) boteDel.onclick=()=>eliminarDelBote_(m.id);
  // v23: filtro Canto/Doblaje de la sección de Entregas de esta tarjeta -- cada pill es
  // independiente (no exclusivo), así que pueden quedar ambas prendidas, solo una, o ninguna.
  // Filtro Canto/Doblaje: apagados al abrir = no se ve ninguna. Al prender uno se ve solo esa categoría.
  const aplicarFiltroEntregas_=()=>{
    const on=[...document.querySelectorAll("#meEntregasFiltro [data-me-filtro].on")].map(x=>x.dataset.meFiltro);
    document.querySelectorAll("[data-entregas-bloque]").forEach(bl=>bl.classList.toggle("hidden", !on.includes(bl.dataset.entregasBloque)));
  };
  document.querySelectorAll("#meEntregasFiltro [data-me-filtro]").forEach(btn=>{
    btn.onclick=()=>{ btn.classList.toggle("on"); btn.setAttribute("aria-pressed",String(btn.classList.contains("on"))); aplicarFiltroEntregas_(); };
  });
  aplicarFiltroEntregas_();
}
/* ---------- Historial de castigos (conectado a Code.gs: hoja "HistorialCastigos") ----------
   Los registros vienen del backend dentro de cargarDatos() como DB.historialCastigos (solo nivel staff).
   Cada fila: {id, idMiembro, tipo (falta|strike|permanente), motivo, fecha (ISO o "Sepa la bola"), auto, registradoPor}.
   Los castigos anteriores a este cambio los crea el backend con migrarCastigosExistentes() (motivo "Antes del cambio"). */
const HC_TIPOS_ = {falta:"Falta", strike:"Strike", permanente:"Strike permanente"};
let hcMiembro_ = null, hcBorrando_ = false, hcSel_ = new Set();
function fmtFechaHC_(iso){
  const d=new Date(iso); if(isNaN(d)) return String(iso||"");
  return `${d.getDate()} ${["ene","feb","mar","abr","may","jun","jul","ago","sep","oct","nov","dic"][d.getMonth()]} ${d.getFullYear()}`;
}
function hcLista_(idMiembro){
  const k=String(idMiembro);
  return (DB.historialCastigos||[])
    .filter(x=>String(x.idMiembro)===k)
    .map(x=>({id:String(x.id), tipo:String(x.tipo||""), motivo:x.motivo, fecha:x.fecha, auto:(x.auto===true||String(x.auto).toUpperCase()==="TRUE"), registradoPor:x.registradoPor}));
}
function pedirJustificacion_(titulo,ayuda,placeholder,okTxt){
  return new Promise(resolve=>{
    const txt=document.getElementById("justTexto");
    document.getElementById("justTitulo").textContent=titulo;
    document.getElementById("justAyuda").textContent=ayuda||"Queda en el historial de castigos (lo ven los admins y la persona).";
    txt.placeholder=placeholder||"¿Por qué se le pone?";
    document.getElementById("justOkBtn").textContent=okTxt||"Guardar";
    txt.value="";
    let hecho=false;
    const fin=v=>{ if(hecho) return; hecho=true; closeModal("justificacionModal"); resolve(v); };
    document.getElementById("justOkBtn").onclick=()=>{
      const v=txt.value.trim();
      if(!v){ toast("Escribí la justificación."); return; }
      fin(v);
    };
    document.getElementById("justCancelarBtn").onclick=()=>fin(null);
    document.querySelector('[data-close="justificacionModal"]').addEventListener("click",()=>fin(null),{once:true});
    openModal("justificacionModal");
    setTimeout(()=>txt.focus(),50);
  });
}
/* ---------- Secciones dentro de la MISMA tarjeta del miembro (Historial / Justificaciones) ----------
   No se abre otra ventana encima: se reemplaza el contenido de #memberModalContent y aparece «‹» (igual al de Rango vocal)
   para volver a la ficha. memSec_.vista dice en qué sección estamos (null = ficha normal). */
let memSec_ = { id:null, vista:null, borrando:false, sel:new Set() };
const ICO_VOLVER_ = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5L8 12l7 7"/></svg>';
function memSecPintar_(titulo, sub, cuerpo, alVolver, retroceso, sinAnim){
  const c=document.getElementById("memberModalContent");
  c.innerHTML=`<button type="button" class="sec-back" data-sec-back aria-label="Volver">${ICO_VOLVER_}</button>
    <div class="sec-wrap${sinAnim?"":(retroceso?" sec-anim-back":" sec-anim-fwd")}">
      <div class="sec-head"><h3>${titulo}</h3></div><div class="sec-sub">${escHtml(sub||"")}</div>${cuerpo}</div>`;
  c.querySelector("[data-sec-back]").onclick=alVolver;
  const box=c.closest(".modal-box"); if(box && !sinAnim) box.scrollTop=0;
  return c;
}
function volverAFichaMiembro_(id){
  const mod=document.getElementById("memberModal");
  const luz=mod.classList.contains("anu-light"), sobre=mod.classList.contains("sobre-chambeadores");
  memSec_.vista=null; memSec_.borrando=false; memSec_.sel=new Set();
  memSinEntrada_=true; try{ openMemberModal(id, luz); } finally { memSinEntrada_=false; }   // vuelve a pintar la ficha con los conteos al día (sin repetir la entrada)
  if(sobre) mod.classList.add("sobre-chambeadores");
  const c=document.getElementById("memberModalContent");
  c.classList.remove("sec-anim-fwd"); c.classList.add("sec-anim-back");
  c.addEventListener("animationend",()=>c.classList.remove("sec-anim-back"),{once:true});
}
function seccionActiva_(vista,id){ return memSec_.vista===vista && memSec_.id===String(id) && document.getElementById("memberModal").classList.contains("open"); }

/* ----- Historial de castigos ----- */
function abrirHistorialCastigos_(idMiembro){
  const m=miembroPorId_(idMiembro); if(!m||!veCastigos_(m.id)) return;
  memSec_={ id:String(idMiembro), vista:"hist", borrando:false, sel:new Set() };
  pintarHistorialSec_(false);
  // Refresca desde el backend al abrir (silencioso) y vuelve a pintar si sigue en esta sección.
  const k=memSec_.id;
  cargarDatos().then(()=>{ if(seccionActiva_("hist",k)) pintarHistorialSec_(false,true); }).catch(()=>{});
}
function pintarHistorialSec_(retroceso,sinAnim){
  const m=miembroPorId_(memSec_.id); if(!m) return;
  if(!veCastigos_(m.id)){ volverAFichaMiembro_(memSec_.id); return; }   // p. ej. la sesión venció con el historial abierto
  memSec_.vista="hist";
  const lista=hcLista_(memSec_.id);
  const num={}, numeros={};
  lista.slice().sort((a,b)=>(new Date(a.fecha).getTime()||0)-(new Date(b.fecha).getTime()||0)).forEach(x=>{ num[x.tipo]=(num[x.tipo]||0)+1; numeros[x.id]=num[x.tipo]; });
  const orden=lista.slice().sort((a,b)=>(new Date(b.fecha).getTime()||0)-(new Date(a.fecha).getTime()||0));
  const borrando=!!staffPin&&memSec_.borrando;
  const items=orden.length ? orden.map(x=>`<div class="hc-item ${x.auto?"auto":""}">
    ${borrando?`<input type="checkbox" data-hc-sel="${escAttr(x.id)}" ${memSec_.sel.has(x.id)?"checked":""}>`:""}
    <div class="hc-main">
      <div class="hc-head"><span>${x.tipo==="falta"?"📉":x.tipo==="strike"?"⚠️":"☠️"} ${HC_TIPOS_[x.tipo]||x.tipo} ${numeros[x.id]}${x.auto?` <span style="font-weight:600;font-size:11.5px;color:var(--text-dim);">· automático</span>`:""}</span><span class="hc-fecha">${fmtFechaHC_(x.fecha)}</span></div>
      <div class="hc-motivo">${escHtml(x.motivo||"Sin justificación")}</div>
    </div></div>`).join("") : `<div style="color:var(--text-dim);font-size:13px;text-align:center;padding:8px 0;">Sin castigos registrados.</div>`;
  const acciones=(staffPin&&orden.length) ? `<div class="modal-actions" style="display:flex;gap:8px;margin-top:14px;">
      ${borrando?`<button type="button" class="btn-small" data-hc-cancel style="background:var(--card-bg-2);color:var(--text);flex:1;">Cancelar</button>`:""}
      <button type="button" class="btn-small btn-danger" data-hc-borrar style="flex:1;">${borrando?`Eliminar seleccionados (${memSec_.sel.size})`:"Borrar castigos"}</button>
    </div>` : "";
  const c=memSecPintar_("📜 Historial", m.nombre||"", `<div class="hc-list">${items}</div>${acciones}`, ()=>volverAFichaMiembro_(memSec_.id), retroceso, sinAnim);
  c.querySelectorAll("[data-hc-sel]").forEach(chk=>chk.onchange=()=>{
    const id=chk.dataset.hcSel; if(chk.checked) memSec_.sel.add(id); else memSec_.sel.delete(id);
    const b=c.querySelector("[data-hc-borrar]"); if(b) b.textContent=`Eliminar seleccionados (${memSec_.sel.size})`;
  });
  const cancelar=c.querySelector("[data-hc-cancel]"); if(cancelar) cancelar.onclick=()=>{ memSec_.borrando=false; memSec_.sel=new Set(); pintarHistorialSec_(false,true); };
  const borrar=c.querySelector("[data-hc-borrar]"); if(borrar) borrar.onclick=async()=>{
    if(!memSec_.borrando){ memSec_.borrando=true; memSec_.sel=new Set(); pintarHistorialSec_(false,true); return; }
    if(!memSec_.sel.size){ toast("Marcá al menos un registro."); return; }
    if(!await confirmarAccion(`¿Eliminar ${memSec_.sel.size} registro(s) del historial?`)) return;
    const ids=[...memSec_.sel], idM=memSec_.id;
    const r=await apiPost({action:"deleteHistorialCastigos", idMiembro:idM, ids}, "Eliminando registros...");
    if(!r.ok){ toast("Error: "+(r.error||"")); return; }
    memSec_.borrando=false; memSec_.sel=new Set();
    await cargarDatos();
    if(seccionActiva_("hist",idM)) pintarHistorialSec_(false,true);
    toast(r.strikesRevertidos ? `Eliminado ✅ (también se revirtió ${r.strikesRevertidos} strike automático: faltas en 3)` : `Eliminado (${r.eliminados!==undefined?r.eliminados:ids.length}) ✅`);
  };
}

/* ----- Justificaciones -----
   Se guardan como JSON en el campo «justificaciones» del miembro (hoja Miembros, columna «justificaciones»):
   [{id, desde:"YYYY-MM-DD", hasta:"YYYY-MM-DD"|"", indefinida:bool, creada}]. Mientras haya una VIGENTE (fechas en hora GMT-6):
     · el miembro muestra el badge «Justificado»
     · queda exento de las faltas de Pasar Lista (no sale en la lista de faltantes)
   Al vencer, el badge y la exención se quitan solos (se calcula por fecha; no hay que borrar nada). */
function hoyGMT6_(){ return new Date(Date.now()-6*3600*1000).toISOString().slice(0,10); }
function justificacionesDe_(m){
  let v=m&&m.justificaciones; if(typeof v==="string"){ try{ v=JSON.parse(v||"[]"); }catch(_){ v=[]; } }
  if(!Array.isArray(v)) return [];
  return v.filter(j=>j&&j.desde).map(j=>{
    const ind=(j.indefinida===true||String(j.indefinida).toUpperCase()==="TRUE"||!j.hasta);
    return { id:String(j.id||""), desde:String(j.desde).slice(0,10), hasta:ind?"":String(j.hasta).slice(0,10), indefinida:ind, creada:j.creada||"", nota:String(j.nota||"") };
  });
}
function justEstado_(j,hoy){ hoy=hoy||hoyGMT6_(); if(j.desde>hoy) return "prog"; if(!j.indefinida && j.hasta<hoy) return "venc"; return "vig"; }
function estaJustificado_(m){ const hoy=hoyGMT6_(); return justificacionesDe_(m).some(j=>justEstado_(j,hoy)==="vig"); }
function badgeJustificado_(m){ return estaJustificado_(m) ? `<span class="badge badge-justificado">${rolIco_("just")} Justificado</span>` : ""; }
function rangoJust_(j){ return j.indefinida ? `Desde el ${fmtDiaJust_(j.desde)} · Indefinida` : (j.desde===j.hasta ? `El ${fmtDiaJust_(j.desde)}` : `Del ${fmtDiaJust_(j.desde)} al ${fmtDiaJust_(j.hasta)}`); }
function notaJust_(j){ return j.nota ? `<div class="ji-nota">${escHtml(j.nota)}</div>` : ""; }
// Solo lectura, para la cuenta propia.
function misJustificacionesHTML_(m){
  const l=justificacionesDe_(m).sort((a,b)=>b.desde.localeCompare(a.desde)); if(!l.length) return "";
  return `<div class="mis-just"><div class="ct-title">🛡️ Mis justificaciones</div>${l.map(j=>{ const e=justEstado_(j); return `<div class="just-item ${e}"><div class="ji-main"><span class="just-estado ${e}">${e==="vig"?"Vigente":e==="prog"?"Programada":"Vencida"}</span><div class="ji-rango">${escHtml(rangoJust_(j))}</div>${notaJust_(j)}</div></div>`; }).join("")}</div>`;
}
function fmtDiaJust_(ymd){
  const p=String(ymd||"").split("-"); if(p.length<3) return String(ymd||"");
  return `${Number(p[2])} ${["ene","feb","mar","abr","may","jun","jul","ago","sep","oct","nov","dic"][Number(p[1])-1]||""} ${p[0]}`;
}
async function guardarJustificaciones_(idMiembro, arr){
  const m=miembroPorId_(idMiembro); if(!m) return false;
  const r=await apiPost({action:"editMiembro", data:{id:String(idMiembro), nombre:m.nombre||"", justificaciones:JSON.stringify(arr)}},"Guardando justificaciones...");
  if(!r.ok){ toast("Error: "+(r.error||"")); return false; }
  await cargarDatos();
  // Verifica que el servidor de verdad guardó el campo (si falta la columna en la hoja, no lo conserva).
  const guardadas=justificacionesDe_(miembroPorId_(idMiembro)).map(j=>j.id).sort().join("|");
  if(guardadas!==arr.map(j=>String(j.id)).sort().join("|")){
    toast("⚠️ El servidor no guardó las justificaciones. Falta la columna «justificaciones» en la hoja Miembros.",7000);
    return false;
  }
  return true;
}
function abrirJustificaciones_(idMiembro,retroceso,sinAnim){
  const m=miembroPorId_(idMiembro); if(!m) return;
  memSec_.id=String(idMiembro); memSec_.vista="just";
  const hoy=hoyGMT6_(), peso={vig:0,prog:1,venc:2};
  const lista=justificacionesDe_(m).map(j=>({j,e:justEstado_(j,hoy)})).sort((a,b)=>(peso[a.e]-peso[b.e])||b.j.desde.localeCompare(a.j.desde));
  const items=lista.length ? lista.map(({j,e})=>`<div class="just-item ${e}">
      <div class="ji-main"><span class="just-estado ${e}">${e==="vig"?"Vigente":e==="prog"?"Programada":"Vencida"}</span><div class="ji-rango">${escHtml(rangoJust_(j))}</div>${notaJust_(j)}</div>
      <button type="button" class="just-del" data-just-del="${escAttr(j.id)}" aria-label="Eliminar justificación"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/></svg></button><button type="button" class="just-edit" data-just-edit="${escAttr(j.id)}" aria-label="Editar justificación"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4"/></svg></button></div>`).join("")
    : `<div style="color:var(--text-dim);font-size:13px;text-align:center;padding:8px 0;">Sin justificaciones registradas.</div>`;
  const c=memSecPintar_("🛡️ Justificaciones", m.nombre||"",
    `<div class="just-nota">Mientras una justificación esté vigente, el miembro queda exento de las faltas al pasar lista.</div>
     <button type="button" class="just-nueva" data-just-nueva>+ Nueva</button>${items}`,
    ()=>volverAFichaMiembro_(memSec_.id), retroceso, sinAnim);
  c.querySelector("[data-just-nueva]").onclick=()=>abrirJustificacionNueva_(idMiembro);
  c.querySelectorAll("[data-just-edit]").forEach(b=>b.onclick=()=>abrirJustificacionNueva_(idMiembro,b.dataset.justEdit));
  c.querySelectorAll("[data-just-del]").forEach(b=>b.onclick=async()=>{
    if(!await confirmarAccion("¿Eliminar esta justificación?")) return;
    const arr=justificacionesDe_(miembroPorId_(idMiembro)).filter(j=>j.id!==b.dataset.justDel);
    if(await guardarJustificaciones_(idMiembro,arr)){ toast("Justificación eliminada"); if(seccionActiva_("just",idMiembro)) abrirJustificaciones_(idMiembro,false,true); }
  });
}
function abrirJustificacionNueva_(idMiembro,idJust){   // con idJust, edita esa justificación
  const m=miembroPorId_(idMiembro); if(!m) return;
  const previa=idJust?justificacionesDe_(m).find(j=>j.id===idJust):null;
  memSec_.id=String(idMiembro); memSec_.vista="justNueva";
  const c=memSecPintar_(previa?"🛡️ Editar justificación":"🛡️ Nueva justificación", m.nombre||"",
    `<div class="form-group"><label>Desde</label><input autocomplete="off" type="date" id="jn_desde" value="${hoyGMT6_()}"></div>
     <div class="form-group"><label>Hasta</label>
       <div class="jn-hasta-row"><input autocomplete="off" type="date" id="jn_hasta"><button type="button" class="just-indef" id="jn_indef" aria-pressed="false">Indefinido</button></div></div>
     <div class="form-group"><label for="jn_nota">Nota (por qué se justifica)</label><textarea id="jn_nota" rows="3" maxlength="300" placeholder="Ej.: viaje, exámenes, salud…" style="width:100%;resize:vertical;"></textarea></div>
     <button type="button" class="just-nueva" id="jn_guardar" style="margin-top:6px;margin-bottom:0;">Guardar</button>`,
    ()=>abrirJustificaciones_(idMiembro,true), false, false);
  const desde=c.querySelector("#jn_desde"), hasta=c.querySelector("#jn_hasta"), indef=c.querySelector("#jn_indef");
  const nota=c.querySelector("#jn_nota");
  if(previa){ desde.value=previa.desde||""; hasta.value=previa.hasta||""; nota.value=previa.nota||"";
    if(previa.indefinida){ indef.classList.add("on"); indef.setAttribute("aria-pressed","true"); hasta.disabled=true; } }
  indef.onclick=()=>{ const on=!indef.classList.contains("on"); indef.classList.toggle("on",on); indef.setAttribute("aria-pressed",String(on)); hasta.disabled=on; if(on) hasta.value=""; };
  c.querySelector("#jn_guardar").onclick=async()=>{
    const d=desde.value, h=hasta.value, esIndef=indef.classList.contains("on");
    if(!d){ toast("Elegí desde cuándo aplica."); return; }
    if(!esIndef && !h){ toast("Elegí hasta cuándo aplica o marcá «Indefinido»."); return; }
    if(!esIndef && h<d){ toast("La fecha final no puede ser antes de la inicial."); return; }
    const arr=justificacionesDe_(miembroPorId_(idMiembro));
    const datos={ desde:d, hasta:esIndef?"":h, indefinida:esIndef, nota:nota.value.trim() };
    const i=previa?arr.findIndex(j=>j.id===previa.id):-1;
    if(previa && i<0){ toast("Esa justificación ya no existe."); abrirJustificaciones_(idMiembro,true); return; }
    if(i>=0) arr[i]={ ...arr[i], ...datos };
    else arr.push({ id:"J"+Date.now().toString(36), creada:new Date().toISOString(), ...datos });
    const btn=c.querySelector("#jn_guardar"); btn.disabled=true;
    const ok=await guardarJustificaciones_(idMiembro,arr);
    btn.disabled=false;
    if(ok){ toast(previa?"Justificación actualizada 🛡️":"Justificación guardada 🛡️"); if(memSec_.vista==="justNueva" && memSec_.id===String(idMiembro)) abrirJustificaciones_(idMiembro,true); }
  };
}
async function registrarFalta(idMiembro){
  const motivo=await pedirJustificacion_("Justificación de la falta"); if(motivo===null) return;
  const r=await apiPost({action:"addFalta", idMiembro, motivo});
  if(r.ok){ toast("Falta registrada"); await cargarDatos(); openMemberModal(idMiembro);} else toast("Error: "+(r.error||""));
}
async function registrarStrike(idMiembro){
  const motivo=await pedirJustificacion_("Justificación del strike"); if(motivo===null) return;
  const r=await apiPost({action:"addStrike", idMiembro, motivo});
  if(r.ok){ toast("Strike registrado"); await cargarDatos(); openMemberModal(idMiembro);} else toast("Error: "+(r.error||""));
}
async function registrarStrikePermanente(idMiembro){
  if(!await confirmarAccion("¿Registrar un Strike Permanente? El reinicio anual global NO lo toca.")) return;
  const motivo=await pedirJustificacion_("Justificación del strike permanente"); if(motivo===null) return;
  const r=await apiPost({action:"addStrikePermanente", idMiembro, motivo});
  if(r.ok){ toast("Strike Permanente registrado ☠️"); await cargarDatos(); openMemberModal(idMiembro);} else toast("Error: "+(r.error||""));
}
async function borrarCastigos(idMiembro){ if(!await confirmarAccion("¿Poner faltas y strikes en 0? (Esto también borra los Strikes Permanentes de este miembro)")) return; const r=await apiPost({action:"resetCastigos", idMiembro}); if(r.ok){toast("Reiniciado ✅"); await cargarDatos(); openMemberModal(idMiembro);} else toast("Error: "+(r.error||"")); }

/* ==================== v22: Entregas ligadas a un miembro real ====================
   Entregas.idMiembro es un texto con 0, 1 o varios ids de Miembros separados por coma (soporta
   solo/dúo/trío/grupal sin límite). Requiere que la hoja "Entregas" tenga las columnas nuevas
   idMiembro, categoria y fecha (ver aviso en Code.gs) — si no existen, esto simplemente no
   encuentra nada que mostrar/asignar, sin romper el resto de la app. */
function idsDeEntrega_(e){ return String((e&&e.idMiembro)||"").split(",").map(s=>s.trim()).filter(Boolean); }
// Miembros asignados a una entrega (solo los que existen y tienen nombre).
function miembrosDeEntrega_(e){
  // También resuelve a quienes están en El Bote: la entrega sigue ligada a su persona aunque ya no esté en el team.
  return idsDeEntrega_(e).map(id=>miembroPorId_(id)).filter(m=>m&&m.nombre);
}
/* ==================== El Bote (papelera de miembros) ====================
   Al «eliminar» un miembro, el backend NO lo borra: lo mueve a la hoja «Bote» conservando su id original
   (así ese id nunca se reutiliza y las entregas, medallas y rankings siguen apuntando a la misma persona).
   DB.bote llega en cada carga: completo para Staff y solo {id, nombre, avatarUrl} para Miembro (lo justo para
   mostrar el nombre en entregas). El público no recibe nada. Ver «EL BOTE» en Code.gs. */
// Cada miembro necesita un id propio: si la hoja lo manda vacío, repetido o con otro encabezado («ID», «id »),
// todas las tarjetas abrían al primero de la lista. Se recupera el real y, si no hay, se usa uno temporal.
function asegurarIds_(d){
  const vistos=new Set((d&&d.bote||[]).map(m=>String(m.id)));
  (d&&d.miembros||[]).forEach((m,n)=>{
    const col=Object.keys(m).find(k=>k.trim().toLowerCase()==="id" && String(m[k]==null?"":m[k]).trim()!=="");
    let id=col?String(m[col]).trim():"";
    if(!id||vistos.has(id)){ console.warn("[TPH] id vacío o repetido en la hoja:", m.nombre, id); id="SIN-ID-"+(n+1); }
    m.id=id; vistos.add(id);
  });
  return d;
}
function miembroPorId_(id){
  const k=String(id);
  return (DB.miembros||[]).find(m=>String(m.id)===k) || (DB.bote||[]).find(m=>String(m.id)===k) || null;
}
function esDelBote_(id){
  const k=String(id);
  return !(DB.miembros||[]).some(m=>String(m.id)===k) && (DB.bote||[]).some(m=>String(m.id)===k);
}
function entregasCountDeBote_(id){
  const k=String(id);
  return (DB.entregas||[]).filter(e=>idsDeEntrega_(e).includes(k)).length;
}
const BOTE_ICO_REST_=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/></svg>`, BOTE_ICO_DEL_=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/></svg>`;
function botesAccionesHTML_(id,sufijo){
  const k=escAttr(id);
  return `<div class="bote-acciones">
    <button type="button" class="bote-icono rest" title="Restaurar" aria-label="Restaurar" data-bote-restaurar${sufijo||""}="${k}">${BOTE_ICO_REST_}</button>
    <button type="button" class="bote-icono borrar" title="Eliminar para siempre" aria-label="Eliminar para siempre" data-bote-borrar${sufijo||""}="${k}">${BOTE_ICO_DEL_}</button>
  </div>`;
}
function renderBote_(){
  const L=(DB.bote||[]).filter(m=>m&&m.id).slice().sort((a,b)=>String(b.fechaBote||"").localeCompare(String(a.fechaBote||"")) || (a.nombre||"").localeCompare(b.nombre||""));
  document.getElementById("boteInfo").textContent = L.length
    ? "Quienes salieron del team. Sus datos y entregas se conservan. Toca a alguien para ver su ficha."
    : "";
  document.getElementById("boteLista").innerHTML = L.length ? L.map(m=>{
    const nEnt=entregasCountDeBote_(m.id);
    const cuando=m.fechaBote?fmtFecha(m.fechaBote):"";
    const meta=[cuando?("Salió: "+cuando):"", nEnt?(nEnt+" entrega"+(nEnt===1?"":"s")):""].filter(Boolean).join(" · ");
    return `<div class="bote-fila">
      <div class="member-row" data-bote-ver="${escAttr(m.id)}">
        ${avatarImgTag(m)}
        <div class="m-info"><div class="m-name">${escHtml(m.nombre||"(sin nombre)")}</div>${meta?`<div class="bote-meta">${escHtml(meta)}</div>`:""}${m.motivoBote?`<div class="bote-motivo">Motivo: ${escHtml(m.motivoBote)}</div>`:""}</div>
      </div>
      ${botesAccionesHTML_(m.id)}
    </div>`;
  }).join("") : `<div class="empty-state">El Bote está vacío</div>`;
  const cont=document.getElementById("boteLista");
  cont.querySelectorAll("[data-bote-ver]").forEach(el=>el.onclick=()=>openMemberModal(el.dataset.boteVer));
  cont.querySelectorAll("[data-bote-restaurar]").forEach(b=>b.onclick=()=>restaurarDelBote_(b.dataset.boteRestaurar));
  cont.querySelectorAll("[data-bote-borrar]").forEach(b=>b.onclick=()=>eliminarDelBote_(b.dataset.boteBorrar));
  bindAvatarFallbacks();
}
function abrirBote_(){
  if(nivel!=="staff"){ toast("El Bote es solo para Staff"); return; }
  renderBote_(); openModal("boteModal");
}
// Aviso claro si el backend todavía no tiene las acciones del Bote (nunca se cae a borrar de verdad).
function errorBote_(r){
  const t=String((r&&r.error)||"");
  return /desconoc|unknown|no existe|not found|undefined/i.test(t) ? "Falta publicar el Code.gs nuevo con El Bote" : (t||"Error");
}
async function enviarAlBote_(id,motivo){
  const r=await apiPost({action:"moverMiembroAlBote", id, motivo}, "Enviando al Bote...");
  if(r&&r.ok){ toast("Enviado a El Bote"); closeModal("memberEditModal"); closeModal("memberModal"); await cargarDatos(); }
  else toast("Error: "+errorBote_(r));
}
async function restaurarDelBote_(id){
  const m=miembroPorId_(id); if(!m) return;
  if(!await confirmarAccion(`¿Restaurar a ${m.nombre||"este miembro"}? Volverá a la lista de Miembros con sus datos.`)) return;
  const r=await apiPost({action:"restaurarDelBote", id}, "Restaurando...");
  if(r&&r.ok){ toast("Restaurado"); closeModal("memberModal"); await cargarDatos(); if(document.getElementById("boteModal").classList.contains("open")) renderBote_(); }
  else toast("Error: "+errorBote_(r));
}
async function eliminarDelBote_(id){
  const m=miembroPorId_(id); if(!m) return;
  if(!await confirmarAccion(`¿Eliminar a ${m.nombre||"este miembro"} para siempre? Se borra su registro y esto NO se puede deshacer. Sus entregas quedarán sin persona vinculada.`)) return;
  const r=await apiPost({action:"eliminarDelBote", id}, "Eliminando definitivamente...");
  if(r&&r.ok){ toast("Eliminado para siempre"); closeModal("memberModal"); await cargarDatos(); if(document.getElementById("boteModal").classList.contains("open")) renderBote_(); }
  else toast("Error: "+errorBote_(r));
}
// Celda "Persona": si la entrega ya tiene miembros asignados, se muestra su nombre (en vez del
// texto crudo que se escribió al registrar) y cada nombre abre su perfil. Se ve igual que texto
// normal (sin subrayado ni cambio de color), solo el cursor indica que se puede tocar.
// El texto original NO se borra de la hoja: lo sigue usando "Asignar automáticamente" y se puede
// ver/editar con ✏️; solo cambia lo que se muestra. Sin asignación, se muestra el texto tal cual.
function playBtnHTML_(url){
  return url?`<a class="ent-play" href="${escUrl(url)}" target="_blank" rel="noopener noreferrer" title="Escuchar" aria-label="Escuchar"><svg viewBox="0 0 24 24" width="17" height="17" fill="#fff" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg></a>`:"";
}
const ENT_SHOW_IMG="https://raw.githubusercontent.com/TeamPeachesOff/TeamPeachesHub/main/media/anuario/ShowPeaches.png";
// Cantidad de personas de la entrega si son MÁS de 3 (si no, 0). Asignadas → miembros; sin asignar → partes separadas por coma.
function entregaGrupoN_(e){
  const ms=miembrosDeEntrega_(e);
  if(ms.length) return ms.length>3?ms.length:0;
  const partes=String(e.nombreUsuario||"").split(",").map(x=>x.trim()).filter(Boolean);
  return partes.length>3?partes.length:0;
}
/* ---------- Medallas: conectadas al Anuario real (DB.anuario) ----------
   Cada tarjeta del Anuario guarda sus líneas en ganadorCanto / ganadorDoblaje / mencionesHonorificas.
   La categoría «grupales» NO es medalla: a propósito no está en esta lista, así que nunca suma ni se muestra aquí.
   Una "aparición" = una línea que nombra al miembro (si la línea es de varias personas separadas por coma, cuenta para cada una). */
const MEDALLAS_DEF=[
  {id:"mejorCancion",nombre:"Mejor canción",color:"#B200FE",campo:"ganadorCanto"},
  {id:"mejorDoblaje",nombre:"Mejor doblaje",color:"#FF006A",campo:"ganadorDoblaje"},
  {id:"mencion",nombre:"Mención Honorífica",color:"#FFB300",campo:"mencionesHonorificas"}
];
// {idMiembro: {mejorCancion:[{e,w}], mejorDoblaje:[...], mencion:[...]}}; se recalcula solo cuando cambian DB.anuario / DB.miembros.
let _medIdx=null, _medIdxRef=null;
/* Miembros de una línea del Anuario: (1) los nombres escritos en la línea (separados por coma, «&», «+», «/», « y », « x »)
   y (2) los miembros VINCULADOS a la entrega que coincide con esa línea (persona + canción), o en su defecto una entrega de la misma
   actividad con el mismo nombre. Así cuenta aunque el nombre esté escrito distinto o sea un dueto vinculado a varios miembros. */
function medMiembrosLinea_(e,w,porLinea,porActividad){
  const ids=new Map(), add=m=>{ if(m&&m.id!=null) ids.set(String(m.id),m); };
  String(w.nombre||"").replace(/@/g,"").split(/\s*(?:[,،&+\/]|\sy\s|\sx\s)\s*/i).map(x=>x.trim()).filter(Boolean).forEach(nom=>add(anuMem_(nom)));
  let ent=porLinea.get(anuLinea_(w.nombre,w.detalle));
  if(!ent){ const k=anuKey_(w.nombre); if(k){ const acts=anuActsDe_(e,[w]).map(a=>String(a.id)); for(const id of acts){ ent=(porActividad.get(id)||[]).find(r=>anuKey_(r.nombreUsuario)===k); if(ent) break; } } }
  if(ent) miembrosDeEntrega_(ent).forEach(add);
  return [...ids.values()];
}
/* Entregas por línea y por actividad: las usan las medallas y el Ranking de anuario, para que cuenten igual. */
function medIndicesEnt_(){
  const porLinea=new Map(), porActividad=new Map();
  (DB.entregas||[]).forEach(r=>{ const k=anuLinea_(r.nombreUsuario,r.detalleEntrega); if(!porLinea.has(k)) porLinea.set(k,r); const ia=String(r.idActividad); if(!porActividad.has(ia)) porActividad.set(ia,[]); porActividad.get(ia).push(r); });
  return {porLinea,porActividad};
}
function medallasIndice_(){
  const A=DB.anuario||[], M=DB.miembros||[], E=DB.entregas||[];
  if(_medIdx && _medIdxRef && _medIdxRef.a===A && _medIdxRef.m===M && _medIdxRef.en===E && _medIdxRef.n===A.length) return _medIdx;
  const idx=new Map(), {porLinea,porActividad}=medIndicesEnt_();
  A.forEach(e=>{
    MEDALLAS_DEF.forEach(d=>{
      parseWinnerLines(e[d.campo]).forEach(w=>{
        medMiembrosLinea_(e,w,porLinea,porActividad).forEach(m=>{
          const id=String(m.id);
          if(!idx.has(id)) idx.set(id,{mejorCancion:[],mejorDoblaje:[],mencion:[]});
          idx.get(id)[d.id].push({e,w});
        });
      });
    });
  });
  _medIdx=idx; _medIdxRef={a:A,m:M,en:E,n:A.length};
  return idx;
}
function medallasListaDe_(m){ return medallasIndice_().get(String(m&&m.id))||{mejorCancion:[],mejorDoblaje:[],mencion:[]}; }
// {idMedalla: cantidad}
function medallasDe_(m){
  const l=medallasListaDe_(m), o={};
  MEDALLAS_DEF.forEach(d=>o[d.id]=l[d.id].length);
  return o;
}
const medallasTotal_=m=>{ const c=medallasDe_(m); return MEDALLAS_DEF.reduce((n,d)=>n+(c[d.id]||0),0); };
function medallaSvg_(c,t){ return `<svg viewBox="0 0 24 24" width="${t||26}" height="${t||26}" aria-hidden="true"><path d="M7.5 2l3.4 6.4M16.5 2l-3.4 6.4" stroke="${c}" stroke-width="2" stroke-linecap="round" fill="none"/><circle cx="12" cy="15" r="6.6" fill="${c}"/><circle cx="12" cy="15" r="4.7" fill="none" stroke="rgba(0,0,0,0.25)" stroke-width="1"/><path d="M12 11.6l1.1 2.3 2.5.3-1.8 1.8.5 2.5-2.3-1.2-2.3 1.2.5-2.5-1.8-1.8 2.5-.3z" fill="rgba(255,255,255,0.9)"/></svg>`; }
// En el perfil: las 3 medallas (tocar una abre SOLO esas menciones) + el total de apariciones en el Anuario con botón "Ver".
function medallasHTML_(m){
  const c=medallasDe_(m), total=medallasTotal_(m), id=escAttr(m.id);
  return `<div class="mm-medallas-wrap">
    <div class="mm-medallas">${MEDALLAS_DEF.map(d=>{ const n=Number(c[d.id])||0; return `<button type="button" class="mm-med${n?"":" vacia"}" data-medallas="${id}" data-medalla-cat="${escAttr(d.id)}" title="Ver: ${escAttr(d.nombre)}"><span class="mm-med-top">${medallaSvg_(d.color)}<b>${n}</b></span><small>${escHtml(d.nombre)}</small></button>`; }).join("")}</div>
  </div>`;
}
// Ventana de medallas: "cat" = una medalla (SOLO esas menciones) o null = todas.
function medallaItemHTML_(it,def,mostrarEtiqueta){
  const {e,w}=it, n=anuNorm_(e), d=anuFechaTarjeta_(e);
  const mes=d?MESES_LARGO[d.getMonth()]:"", anio=d?d.getFullYear():"";
  // Actividad real de esa línea (por la entrega que coincide en persona y canción); si no, la propia tarjeta.
  const linea=anuLinea_(w.nombre,w.detalle);
  const ent=(DB.entregas||[]).find(r=>anuLinea_(r.nombreUsuario,r.detalleEntrega)===linea);
  const acts=anuActsDe_(e,[w]);
  const act=(ent&&acts.find(a=>String(a.id)===String(ent.idActividad)))||acts[0]||null;
  const link=w.link||(ent&&ent.linkGrabacion)||"";
  const puedeIr=DB.anuarioModo==="hub"||!!staffPin;
  const foto=(act&&act.imagenUrl)||n.imgs[0]||"";
  const thumb=foto?`<span class="med-thumb"><img src="${escAttr(foto)}" alt="" loading="lazy" decoding="async" onerror="this.onerror=null;this.src=LOGO_DEFAULT"></span>`:"";
  return `<div class="med-item">
    ${mostrarEtiqueta?`<div class="med-chip" style="--mc:${def.color}">${medallaSvg_(def.color,16)}<span>${escHtml(def.nombre)}</span></div>`:""}
    <div class="med-actrow">${thumb}<span class="med-who"><b>${escHtml((act&&act.titulo)||n.titulo)}</b><small>${escHtml(w.detalle||def.nombre)}</small></span>${link?`<a class="med-play" href="${escUrl(link)}" target="_blank" rel="noopener" aria-label="Reproducir actividad" title="Reproducir actividad"><svg class="ic ic-f" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg></a>`:""}</div>
  </div>`;
}
// Agrupa por mes y año: el encabezado del mes sale UNA vez y debajo van todas las menciones de ese mes.
function medMesesHTML_(items,cat){
  const grupos=[];
  items.forEach(x=>{ const d=anuFechaTarjeta_(x.it.e), k=d?d.getFullYear()+"-"+d.getMonth():"?";
    let g=grupos[grupos.length-1]; if(!g||g.k!==k){ g={k,d,L:[]}; grupos.push(g); } g.L.push(x); });
  return grupos.map(g=>`<section class="med-mgrp"><div class="med-mes"><b>${g.d?escHtml(MESES_LARGO[g.d.getMonth()]):""}</b><small>${g.d?g.d.getFullYear():""}</small></div>${g.L.map(x=>medallaItemHTML_(x.it,x.d,!cat)).join("")}</section>`).join("");
}
function pintarMedallas_(id,cat){
  const m=miembroPorId_(id); if(!m) return;
  const lista=medallasListaDe_(m), c=medallasDe_(m), total=medallasTotal_(m);
  const defs=cat?MEDALLAS_DEF.filter(d=>d.id===cat):MEDALLAS_DEF;
  const items=defs.flatMap(d=>lista[d.id].map(it=>({it,d}))).sort((a,b)=>{
    const fa=anuFechaTarjeta_(a.it.e), fb=anuFechaTarjeta_(b.it.e);
    return ((fb?fb.getTime():0)-(fa?fa.getTime():0))||(MEDALLAS_DEF.indexOf(a.d)-MEDALLAS_DEF.indexOf(b.d));
  });
  const d0=cat?defs[0]:null, nom=m.nombre||"";
  const TIT={mejorCancion:"Mejor Canción",mejorDoblaje:"Mejor Doblaje",mencion:"Menciones Honoríficas"};
  document.getElementById("medallasContent").innerHTML=`
    <div class="med-head">${d0?`<span class="med-head-ic">${medallaSvg_(d0.color,38)}</span><h3 class="med-head-t" style="--mc:${d0.color}">${TIT[d0.id]||escHtml(d0.nombre)}</h3><button type="button" class="med-head-sub" data-med-cat="">Ver todas las medallas</button>`:`<span class="med-head-ic">${medallaSvg_("#FFB300",38)}</span><h3 class="med-head-t" style="--mc:#FFB300">Todas las medallas</h3><span class="med-head-sub plano">${escHtml(nom)} · ${total} ${total===1?"mención":"menciones"} en el Anuario</span>`}</div>
    <div class="med-lista">${items.length?medMesesHTML_(items,cat):`<div class="med-vacio">Todavía sin menciones${cat?" de este tipo":""} en el Anuario.</div>`}</div>`;
  document.getElementById("medallasContent").dataset.id=String(id);
}
function abrirMedallas_(id,cat){
  const mm=document.getElementById("memberModal"), md=document.getElementById("medallasModal");
  md.classList.toggle("anu-light",mm.classList.contains("anu-light")); // respeta el modo de color de la pantalla desde donde se abrió
  pintarMedallas_(id,cat||null);
  const box=md.querySelector(".modal-box"); if(box) box.scrollTop=0;
  openModal("medallasModal");
}
document.addEventListener("click",ev=>{
  const t=ev.target.closest&&ev.target.closest("[data-medallas],[data-med-cat],[data-med-ir]"); if(!t) return;
  if(t.dataset.medCat!==undefined){ const id=document.getElementById("medallasContent").dataset.id; pintarMedallas_(id,t.dataset.medCat&&!t.classList.contains("on")?t.dataset.medCat:null); return; }
  if(t.dataset.medIr){ // ir a esa tarjeta en el Anuario real
    closeModal("medallasModal"); closeModal("memberModal");
    switchTab("anuario");
    if(typeof anuIrA_==="function") anuIrA_(t.dataset.medIr);
    document.body.scrollTo({top:0});
    return;
  }
  abrirMedallas_(t.dataset.medallas,t.dataset.medallaCat||null);
});

function avatarEntrega_(e){
  if(entregaGrupoN_(e)) return `<span class="vip-wrap ent-av"><img src="${ENT_SHOW_IMG}" alt="" loading="lazy" decoding="async" onerror="this.onerror=null;this.src=LOGO_DEFAULT"></span>`;
  const ms=miembrosDeEntrega_(e);
  const imgDe=m=>`<img src="${escAttr((m&&m.avatarUrl)||LOGO_DEFAULT)}" alt="" loading="lazy" decoding="async" onerror="this.onerror=null;this.src=LOGO_DEFAULT">`;
  if(ms.length>1) return `<span class="vip-wrap ent-av rot">${ms.map((m,i)=>`<span class="ent-slide${i?"":" on"}">${imgDe(m)}${esTrue(m.esVip)?vipBadgeSvg_():""}</span>`).join("")}</span>`;
  const m=ms[0];
  const img=`<img src="${escAttr((m&&m.avatarUrl)||LOGO_DEFAULT)}" alt="" loading="lazy" decoding="async" onerror="this.onerror=null;this.src=LOGO_DEFAULT">`;
  return `<span class="vip-wrap ent-av">${img}${m&&esTrue(m.esVip)?vipBadgeSvg_():""}</span>`;
}
// Entregas de 2-3 personas: la foto va rotando entre ellas con un fundido suave (ver .ent-slide.prev/.on en el CSS).
setInterval(()=>{
  document.querySelectorAll(".ent-av.rot").forEach(w=>{
    const sl=w.querySelectorAll(".ent-slide"); if(sl.length<2) return;
    const antes=+w.dataset.i||0, i=(antes+1)%sl.length; w.dataset.i=i;
    sl.forEach((x,k)=>{
      x.classList.toggle("on",k===i);
      x.classList.toggle("prev",k===antes);
    });
  });
},2200);
// "N Peachys": al tocar el texto se muestran los nombres (mismo texto que el resto); tocar fuera de un nombre vuelve a contraer.
document.addEventListener("click",ev=>{
  const g=ev.target.closest&&ev.target.closest("[data-grupo]"); if(!g) return;
  const lab=g.querySelector("[data-grupo-toggle]"), lis=g.querySelector(".pg-lista");
  if(ev.target.closest("[data-grupo-toggle]")){ lab.hidden=true; lis.hidden=false; }
  else if(!ev.target.closest("[data-open-member]")){ lis.hidden=true; lab.hidden=false; }
});
document.addEventListener("keydown",ev=>{
  if((ev.key==="Enter"||ev.key===" ")&&ev.target.matches&&ev.target.matches("[data-grupo-toggle]")){ ev.preventDefault(); ev.target.click(); }
});
function personaEntregaHTML_(e){
  const ms=miembrosDeEntrega_(e);
  const nG=entregaGrupoN_(e);
  const envolver=lista=>`<span data-grupo><span class="persona-link" role="button" tabindex="0" data-grupo-toggle>${nG} Peachys</span><span class="pg-lista" hidden>${lista}</span></span>`;
  if(ms.length){
    const h=ms.map((m,i)=>`<span class="persona-nw"><span class="persona-link" role="link" tabindex="0" data-open-member="${escAttr(m.id)}">${escHtml(m.nombre)}</span>${i<ms.length-1?",":""}</span>`).join(" ");
    return nG?envolver(h):h;
  }
  // Sin asignar: se parte el texto por comas; cada pedazo (con su coma pegada) no se corta por dentro.
  // Si no hay comas, o algún pedazo es larguísimo, se deja el texto normal para que nunca desborde.
  const txt=String(e.nombreUsuario||"");
  const partes=txt.split(",").map(x=>x.trim()).filter(Boolean);
  if(partes.length<2 || partes.some(x=>x.length>40)) return escHtml(txt);
  const h2=partes.map((x,i)=>`<span class="persona-nw">${escHtml(x)}${i<partes.length-1?",":""}</span>`).join(" ");
  return nG?envolver(h2):h2;
}

// Sección "🎶 Entregas" del perfil de un miembro: separadas por categoría, más reciente primero,
// con link para escuchar sin tener que ir a buscarlas entre todas las entregas de todas las
// actividades. Trae un filtro Canto/Doblaje (pills independientes, ver binding en openMemberModal)
// para no tener que scrollear entre categorías si solo interesa una.
function entregasDelMiembroHTML_(idMiembro){
  if(!Array.isArray(DB.entregas) || !DB.entregas.length) return "";
  const mias = DB.entregas.filter(e=>idsDeEntrega_(e).includes(String(idMiembro)));
  if(!mias.length) return "";
  const porCategoria = {canto:[], doblaje:[], otras:[]};
  mias.forEach(e=>{ const cat=categoriaDeEntrega_(e)||"otras"; porCategoria[cat].push(e); });
  // Orden cronológico real, más nuevo arriba. ANTES se ordenaba por "e.fecha" (el momento en que
  // la entrega se cargó al sistema), pero eso NO es lo mismo que la fecha real de la actividad:
  // cuando se importan varias entregas juntas desde el Excel de "Importar", todas quedan con
  // prácticamente el mismo "e.fecha" (el instante del import), así que dentro de ese lote el
  // orden que sobrevivía era el orden de las filas en el Excel, no el cronológico real -- y si un
  // lote viejo se importaba tarde, tampoco se acomodaba bien contra lotes más nuevos. Ahora se usa
  // la fecha de entrega real de la Actividad (fechaFin) buscándola por idActividad, igual que ya
  // se hace para el ranking de Periodos de Chambeadores; "e.fecha" queda solo de respaldo para
  // entregas huérfanas (la actividad ya no existe o no tiene fechaFin).
  const actividadPorId_ = new Map((DB.actividades||[]).map(a=>[String(a.id), a]));
  const fechaOrdenDe_ = (e)=>{
    const act = actividadPorId_.get(String(e.idActividad));
    return (act && act.fechaFin) ? act.fechaFin : e.fecha;
  };
  const porFechaDesc=(a,b)=>{
    const fa=new Date(fechaOrdenDe_(a)), fb=new Date(fechaOrdenDe_(b));
    const ta=isNaN(fa)?-Infinity:fa.getTime(), tb=isNaN(fb)?-Infinity:fb.getTime();
    return tb-ta;
  };
  Object.keys(porCategoria).forEach(k=>porCategoria[k].sort(porFechaDesc));
  const bloque=(titulo,emoji,lista)=> !lista.length ? "" : `
    <div class="me-sub me-sub-row"><span>${emoji} ${titulo}</span><b class="me-n">${lista.length}</b></div>
    <div class="me-lista">
      ${lista.map(e=>`<div class="me-ent">
        <div class="me-ent-info">
          <div class="pl-entrega-nombre">${escHtml(e.tituloActividad||"")}</div>
          <div class="pl-entrega-detalle">${escHtml(e.detalleEntrega||"")}</div>
        </div>
        ${playBtnHTML_(e.linkGrabacion)}
      </div>`).join("")}
    </div>`;
  const CATS=[["canto","\u{1F3A4}","Canto"],["doblaje","\u{1F399}\uFE0F","Doblaje"],["otras","\u2728","Otras"]].filter(c=>porCategoria[c[0]].length);
  return `<div class="me-entregas">
    <div class="filter-pills me-filtro" id="meEntregasFiltro">
      ${CATS.map(c=>`<button type="button" class="pill-toggle" data-me-filtro="${c[0]}" aria-pressed="false"><span>${c[1]} ${c[2]}</span><b class="me-n">${porCategoria[c[0]].length}</b></button>`).join("")}
    </div>
    ${CATS.map(c=>`<div data-entregas-bloque="${c[0]}">${bloque(c[2],c[1],porCategoria[c[0]])}</div>`).join("")}
  </div>`;
}
