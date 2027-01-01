/* Pill de navegación, menú «+», accesos de la barra lateral y caja de regalo. */
(function(){
  const $=id=>document.getElementById(id), dock=$("dock"), mas=$("dockMas"), menu=$("dockMenu"), regalo=$("regaloTop");
  const oculto=id=>$(id).classList.contains("hidden");
  // cada destino reutiliza el botón que ya existe, así se respetan sus permisos
  const ir={
    actividades:()=>switchTab("actividades"),
    anuario:()=>document.querySelector('.tab-btn[data-tab="anuario"]').click(),
    miembros:()=>$("miembrosDrawerBtn").click(),
    herramientas:()=>$("herramientasDrawerBtn").click(),
    staff:()=>abrirStaffHub(),
    cuenta:()=>$("staffDrawerBtn").click()
  };
  $("casaBtn").onclick=()=>document.querySelector('.tab-btn[data-tab="actividades"]').click();
  $("actividadesDrawerBtn").onclick=()=>{ closeDrawer(); ir.actividades(); };
  $("anuarioDrawerBtn").onclick=()=>{ closeDrawer(); ir.anuario(); };

  const abrirMenu=(si,devolver)=>{
    menu.hidden=!si; mas.setAttribute("aria-expanded",String(si));
    if(si) menu.querySelector("button").focus(); else if(devolver) mas.focus();
  };
  dock.addEventListener("click",e=>{
    const b=e.target.closest("button"); if(!b) return;
    if(b===mas) return abrirMenu(menu.hidden);
    abrirMenu(false);
    if(b!==mas&&$("memberModal").classList.contains("como-seccion")) closeModal("memberModal");
    if(document.body.classList.contains("modulo-herr")){ if(b.dataset.ir==="herramientas") return; cerrarModulo(); }
    if(b.dataset.crear==="act") openActivityForm(null,false);
    else if(b.dataset.crear) abrirStreamAgendaModal();
    else ir[b.dataset.ir]();
  });
  document.addEventListener("pointerdown",e=>{ if(!menu.hidden&&!menu.contains(e.target)&&!mas.contains(e.target)) abrirMenu(false); });
  dock.addEventListener("keydown",e=>{
    if(menu.hidden) return;
    const l=[...menu.querySelectorAll("button")], i=l.indexOf(document.activeElement);
    if(e.key==="Escape"){ e.preventDefault(); abrirMenu(false,true); }
    else if(e.key==="ArrowDown"||e.key==="ArrowUp"){ e.preventDefault(); l[(i+(e.key==="ArrowDown"?1:l.length-1))%l.length].focus(); }
    else if(e.key==="Tab") abrirMenu(false);
  });

  // foto de la sesión en «Cuenta», la misma del botón de la barra lateral
  const cuenta=dock.querySelector('[data-ir="cuenta"]'), svgCuenta=cuenta.querySelector("svg").outerHTML;
  // solo escribe si cambia: reescribir una clase dispara otra vez el observador
  const clase=(el,c,si)=>{ if(el.classList.contains(c)!==si) el.classList.toggle(c,si); };
  let foto="", teclado=false, pendiente=false;
  // reescribir el mismo valor también dispara el observador (bucle en algunos Chromium): solo si cambió
  function ponerAlto(){ const v=document.querySelector("header").offsetHeight+"px"; if(document.body.style.getPropertyValue("--alto-header")!==v) document.body.style.setProperty("--alto-header",v); }
  function pintar(){
    pendiente=false;
    const staff=!oculto("addActBtn");   // mismo indicador que usan los botones de Staff
    clase(dock,"es-staff",staff);
    const herr=document.body.classList.contains("modulo-herr");
    const tel=matchMedia("(max-width:600px)").matches, panel=$("memberModal");
    const seccion=tel&&panel.classList.contains("open")&&panel.classList.contains("como-seccion");
    ponerAlto();
    const actual=seccion?(panel.querySelector(".mi-tarjeta")?"cuenta":"staff"):herr?"herramientas":!oculto("viewMiembros")||!oculto("viewMemberPin")?"miembros":!oculto("viewGoogleLogin")?"cuenta":!oculto("viewActividades")?"actividades":"";
    dock.querySelectorAll("[data-ir]").forEach(b=>b.dataset.ir===actual?b.setAttribute("aria-current","page"):b.removeAttribute("aria-current"));
    const img=$("staffDrawerBtn").querySelector("img"), src=img?img.src:"";
    if(src!==foto){ foto=src; cuenta.querySelector("svg,img").outerHTML=src?`<img src="${escAttr(src)}" alt="" referrerpolicy="no-referrer">`:svgCuenta; }
    const fuera=teclado||document.body.classList.contains("anuario-mode")||$("drawer").classList.contains("open")
      ||[...document.querySelectorAll(".modal-overlay.open")].some(m=>!(seccion&&m===panel))||(!herr&&!!document.querySelector("#moduloOverlay.open"))||$("anuModal").style.display==="flex";
    clase(dock,"fuera",fuera); dock.inert=fuera;
    clase(document.body,"con-dock",!fuera);
    if((fuera||!staff)&&!menu.hidden) abrirMenu(false);
    if(nivel==="publico") clase(regalo,"hidden",true);
  }
  const pronto=()=>{ if(!pendiente){ pendiente=true; queueMicrotask(pintar); } };
  new MutationObserver(pronto).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:["class","style"]});
  const escribe=e=>e&&e.matches&&e.matches('textarea,[contenteditable="true"],input:not([type=checkbox],[type=radio],[type=button],[type=submit],[type=file],[type=range])');
  if(matchMedia("(pointer:coarse)").matches){
    addEventListener("focusin",e=>{ teclado=escribe(e.target); pronto(); });
    addEventListener("focusout",()=>{ teclado=false; pronto(); });
  }
  // en táctil se ve abrir la tapa antes de ir al enlace
  regalo.addEventListener("click",e=>{
    if(!matchMedia("(hover:none)").matches||matchMedia("(prefers-reduced-motion:reduce)").matches) return;
    e.preventDefault(); if(regalo.classList.contains("abierto")) return;
    regalo.classList.add("abierto");
    setTimeout(()=>{
      const w=window.open(regalo.href,"_blank");
      if(w) w.opener=null; else location.href=regalo.href;   // si el navegador bloquea la pestaña, abre aquí
      setTimeout(()=>regalo.classList.remove("abierto"),600);
    },420);
  });
  // la barra sigue en la portada de Herramientas (dentro de sus herramientas no, para no taparlas)
  document.addEventListener("load",e=>{
    if(e.target.tagName!=="IFRAME"||!e.target.closest("#moduloOverlay")) return;
    let p=""; try{ p=e.target.contentWindow.location.pathname; }catch(_){}
    ponerAlto();
    document.body.classList.toggle("modulo-herr",/\/herramientas\/(index\.html)?$/.test(p));
  },true);
  // ☰ o el logo desde Herramientas: primero se cierra su ventana (el regalo abre aparte)
  document.querySelector("header").addEventListener("click",e=>{ if(document.body.classList.contains("modulo-herr")&&!e.target.closest("#regaloTop")) cerrarModulo(); },true);
  document.querySelector("header").addEventListener("click",e=>{ const p=$("memberModal"); if(p.classList.contains("open")&&p.classList.contains("como-seccion")&&!e.target.closest("#regaloTop")) closeModal("memberModal"); },true);
  addEventListener("tph:modulo-cerrado",()=>document.body.classList.remove("modulo-herr"));
  pintar();
})();
