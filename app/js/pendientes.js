// Mis pendientes: tareas propias + actividades del team sin entregar. Lista, cronograma y calendario.
(function(){
  const DIA=864e5, $=id=>document.getElementById(id), h=s=>escHtml(String(s==null?"":s));
  let propias=[], vista="lista", mes=new Date(), diaSel="", reloj=null;
  const fecha=(s,fin)=>{ const m=/^(\d{4})-(\d\d)-(\d\d)/.exec(String(s||"")); return m?new Date(+m[1],m[2]-1,+m[3],fin?23:0,fin?59:0,fin?59:0):null; };
  const iso=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
  const corta=d=>d?d.toLocaleDateString("es",{day:"numeric",month:"short"}):"sin fecha";
  const yo=()=>sessionToken?leerPerfil_().id:"";

  function delTeam(){
    const id=String(yo()), m=miembroPorId_(id)||{}, hoy=new Date();
    return (DB.actividades||[]).filter(a=>{
      const fin=fecha(a.fechaFin,true); if(!fin||fin<hoy) return false;
      const c=String(a.categoria||"").toLowerCase();
      if(c.includes("canto")&&!esTrue(m.canto)&&esTrue(m.doblaje)) return false;
      if(c.includes("doblaje")&&!esTrue(m.doblaje)&&esTrue(m.canto)) return false;
      return !(DB.entregas||[]).some(e=>String(e.idActividad)===String(a.id)&&idsDeEntrega_(e).includes(id));
    }).map(a=>({team:true,titulo:a.titulo,proyecto:"Actividad del team",inicio:a.fechaInicio,limite:a.fechaFin,refs:[a.linkScript,a.linkUnirse,a.linkForms],etiquetas:["Script","Unirse","Entregar"]}));
  }
  const todas=()=>propias.concat(delTeam()).sort((a,b)=>(!!a.hecho-!!b.hecho)||((fecha(a.limite,1)||9e15)-(fecha(b.limite,1)||9e15)));
  function cuenta(t){
    if(t.hecho) return "¡Hecho! ✅";
    const f=fecha(t.limite,true); if(!f) return "Sin fecha límite";
    let s=Math.floor((f-Date.now())/1000); if(s<0) return "Venció hace "+Math.ceil(-s/86400)+" d";
    const d=Math.floor(s/86400), p=n=>String(n).padStart(2,"0");
    return d+"d "+p(Math.floor(s/3600)%24)+":"+p(Math.floor(s/60)%60)+":"+p(s%60);
  }
  const tono=t=>{ if(t.hecho) return "ok"; const f=fecha(t.limite,true); if(!f) return ""; const d=(f-Date.now())/DIA; return d<3?"urge":d<7?"pronto":""; };
  const enlace=(u,t)=>/^https?:\/\//i.test(u||"")?`<a href="${escUrl(u)}" target="_blank" rel="noopener">${h(t)}</a>`:"";

  function tarjeta(t){
    const links=(t.refs||[]).map((u,i)=>enlace(u,t.etiquetas?t.etiquetas[i]:"Referencia "+(i+1))).join("")
      +(t.scripts||[]).map((u,i)=>enlace(u,"Script "+(i+1))).join("");
    const imgs=(t.imagenes||[]).map(u=>/^https?:\/\//i.test(u)?`<a href="${escUrl(u)}" target="_blank" rel="noopener"><img src="${escAttr(u)}" alt="Imagen de la tarea" loading="lazy"></a>`:"").join("");
    return `<article class="pd-card ${tono(t)}${t.team?" team":""}">
      <div class="pd-top"><div><h3>${h(t.titulo)}</h3><p>${h([t.proyecto,t.con&&"con "+t.con].filter(Boolean).join(", "))}</p></div><b class="pd-t" data-fin="${h(t.limite)}" data-hecho="${t.hecho?1:""}">${cuenta(t)}</b></div>
      <p>${corta(fecha(t.inicio))} → ${corta(fecha(t.limite))}</p>${t.nota?`<p class="pd-nota">${h(t.nota)}</p>`:""}
      <div class="pd-links">${links}</div><div class="pd-imgs">${imgs}</div>
      ${t.team?"":`<div class="pd-acc"><button data-hacer="${h(t.id)}">${t.hecho?"Reabrir":"Marcar hecho"}</button><button data-editar="${h(t.id)}">Editar</button><button data-borrar="${h(t.id)}">Borrar</button></div>`}</article>`;
  }
  function cronograma(l){
    const v=l.filter(t=>!t.hecho&&fecha(t.limite)); if(!v.length) return `<p class="pd-vacio">Pon una fecha límite a una tarea para verla aquí.</p>`;
    const hoy=fecha(iso(new Date())), ini=t=>fecha(t.inicio)||hoy;
    const min=new Date(Math.min(hoy,...v.map(ini))), max=new Date(Math.max(hoy,...v.map(t=>fecha(t.limite))));
    const total=Math.round((max-min)/DIA)+1, x=d=>(d-min)/DIA/total*100;
    return `<div class="pd-gantt"><div style="min-width:${Math.max(100,total*3)}%">${v.map(t=>{ const a=Math.min(ini(t),fecha(t.limite)); return `<div class="pd-fila"><span style="margin-left:${x(a)}%">${h(t.titulo)}</span><div class="pd-pista"><i class="pd-hoy" style="left:${x(hoy)}%"></i><i class="pd-barra ${tono(t)}${t.team?" team":""}" style="left:${x(a)}%;width:${Math.max(1.5,x(fecha(t.limite))-x(a)+100/total)}%"></i></div><small>${corta(new Date(a))} → ${corta(fecha(t.limite))}</small></div>`; }).join("")}</div></div><p class="pd-leyenda">La línea blanca es hoy.</p>`;
  }
  function calendario(l){
    const y=mes.getFullYear(), m=mes.getMonth(), vacios=(new Date(y,m,1).getDay()+6)%7, n=new Date(y,m+1,0).getDate(), hoy=iso(new Date());
    const del=k=>l.filter(t=>String(t.limite||"").slice(0,10)===k||String(t.inicio||"").slice(0,10)===k);
    let celdas="<i></i>".repeat(vacios);
    for(let d=1;d<=n;d++){ const k=iso(new Date(y,m,d)); celdas+=`<button data-dia="${k}" class="${k===hoy?"hoy ":""}${k===diaSel?"sel":""}">${d}<span>${del(k).slice(0,4).map(t=>`<em class="${String(t.limite||"").slice(0,10)===k?"fin":""}"></em>`).join("")}</span></button>`; }
    return `<div class="pd-mes"><button data-mes="-1" aria-label="Mes anterior">‹</button><h3>${mes.toLocaleDateString("es",{month:"long",year:"numeric"})}</h3><button data-mes="1" aria-label="Mes siguiente">›</button></div>
      <div class="pd-cal">${["L","M","M","J","V","S","D"].map(d=>`<small>${d}</small>`).join("")}${celdas}</div>
      <p class="pd-leyenda">Punto rosa: fecha límite. Punto morado: inicio.</p>${diaSel?del(diaSel).map(tarjeta).join("")||`<p class="pd-vacio">Nada ese día.</p>`:""}`;
  }
  function pintar(){
    const c=$("pdCuerpo"); if(!c) return;
    const l=todas(), sig=l.find(t=>!t.hecho&&fecha(t.limite,1)>Date.now()), pend=l.filter(t=>!t.hecho).length;
    c.innerHTML=`<div class="pd-hero">${sig?`<p>Lo próximo que vence</p><h2>${h(sig.titulo)}</h2><b class="pd-t" data-fin="${h(sig.limite)}">${cuenta(sig)}</b>`:`<h2>Vas al día 🍑</h2>`}<p>${pend} pendiente${pend===1?"":"s"}</p></div>
      <div class="pd-tabs">${[["lista","Lista"],["cron","Cronograma"],["cal","Calendario"]].map(([k,t])=>`<button data-vista="${k}" class="${vista===k?"on":""}">${t}</button>`).join("")}</div>
      <button class="pd-nuevo" data-nuevo>+ Nueva tarea</button>
      ${vista==="lista"?l.map(tarjeta).join("")||`<p class="pd-vacio">Crea tu primera tarea: qué grabar, con quién y para cuándo.</p>`:vista==="cron"?cronograma(l):calendario(l)}`;
  }
  const lineas=v=>String(v||"").split(/\s+/).filter(Boolean);
  function formulario(t){
    t=t||{inicio:iso(new Date()),refs:[],scripts:[],imagenes:[]};
    const campo=(k,etq,val,tipo,extra)=>`<label>${etq}<input name="${k}" type="${tipo||"text"}" value="${escAttr(val||"")}" ${extra||""}></label>`;
    const area=(k,etq,val)=>`<label>${etq}<textarea name="${k}" rows="2">${h(val)}</textarea></label>`;
    $("pdCuerpo").innerHTML=`<form class="pd-form"><h2>${t.id?"Editar tarea":"Nueva tarea"}</h2>
      ${campo("titulo","¿Qué tienes que grabar o hacer?",t.titulo,"text","required maxlength=120")}
      ${campo("proyecto","Proyecto",t.proyecto)}${campo("con","¿Con quién?",t.con,"text",'list="pdGente"')}
      <datalist id="pdGente">${(DB.miembros||[]).map(m=>`<option value="${escAttr(m.nombre||"")}">`).join("")}</datalist>
      <div class="pd-dos">${campo("inicio","Inicio",String(t.inicio||"").slice(0,10),"date")}${campo("limite","Fecha máxima",String(t.limite||"").slice(0,10),"date")}</div>
      ${[0,1,2].map(i=>campo("ref"+i,"Enlace de referencia "+(i+1),t.refs[i],"url")).join("")}
      ${area("scripts","Scripts (enlaces o archivos)",(t.scripts||[]).join("\n"))}<label class="pd-sube">Subir script<input type="file" data-a="scripts" accept=".pdf,.txt,.md,.doc,.docx"></label>
      ${area("imagenes","Imágenes",(t.imagenes||[]).join("\n"))}<label class="pd-sube">Subir imagen<input type="file" data-a="imagenes" accept="image/*"></label>
      ${area("nota","Notas",t.nota)}
      <div class="pd-acc"><button type="submit" class="pd-nuevo">Guardar tarea</button><button type="button" data-volver>Cancelar</button></div></form>`;
    const f=$("pdCuerpo").querySelector("form"); $("pdOverlay").scrollTop=0;
    f.querySelectorAll("[type=file]").forEach(i=>i.onchange=async()=>{
      const a=i.files[0]; if(!a) return;
      const r=await apiPost({action:"uploadAdjunto",filename:a.name,base64Data:await fileToBase64(a)},"Subiendo archivo...");
      if(r.ok){ const c=f.elements[i.dataset.a]; c.value=(c.value+"\n"+encodeURI(decodeURI(r.url))).trim(); } else toast(r.error||"No se pudo subir");
    });
    f.onsubmit=async e=>{ e.preventDefault(); const v=k=>f.elements[k].value.trim();
      if(v("limite")&&v("inicio")>v("limite")){ toast("La fecha máxima es antes del inicio"); return; }
      await guardar({id:t.id||Date.now().toString(36),titulo:v("titulo"),proyecto:v("proyecto"),con:v("con"),inicio:v("inicio"),limite:v("limite"),refs:[0,1,2].map(i=>v("ref"+i)),scripts:lineas(v("scripts")),imagenes:lineas(v("imagenes")),nota:v("nota"),hecho:!!t.hecho});
    };
  }
  async function guardar(t,borrar){
    const r=await apiPost({action:"pendientes",op:borrar?"borrar":"guardar",data:t},"Guardando...");
    if(!r.ok){ toast(r.error||"No se pudo guardar"); return; }
    propias=r.lista; pintar();
  }
  function cerrar(){ clearInterval(reloj); const o=$("pdOverlay"); if(o) o.remove(); document.body.style.overflow=""; }
  window.abrirPendientes_=async function(){
    closeDrawer(); closeModal("memberModal"); cerrar();
    const o=document.createElement("div"); o.id="pdOverlay";
    o.innerHTML=`<header><h1>Mis pendientes</h1><button aria-label="Cerrar" data-cerrar>✕</button></header><div id="pdCuerpo"></div>`;
    document.body.appendChild(o); document.body.style.overflow="hidden";
    o.onclick=async e=>{
      const b=e.target.closest("button"); if(!b) return; const d=b.dataset, t=id=>propias.find(x=>x.id===id);
      if("cerrar" in d) cerrar();
      else if("nuevo" in d) formulario();
      else if("volver" in d) pintar();
      else if(d.vista){ vista=d.vista; pintar(); }
      else if(d.mes){ mes=new Date(mes.getFullYear(),mes.getMonth()+Number(d.mes),1); diaSel=""; pintar(); }
      else if(d.dia){ diaSel=d.dia; pintar(); }
      else if(d.editar) formulario(t(d.editar));
      else if(d.hacer) guardar(Object.assign({},t(d.hacer),{hecho:!t(d.hacer).hecho}));
      else if(d.borrar&&await confirmarAccion("¿Borrar esta tarea?")) guardar({id:d.borrar},true);
    };
    const r=await apiPost({action:"pendientes",op:"listar"},"Cargando pendientes...");
    if(!r.ok){ toast(r.error||"No se pudo cargar"); cerrar(); return; }
    propias=r.lista; pintar();
    reloj=setInterval(()=>o.querySelectorAll(".pd-t").forEach(e=>e.textContent=cuenta({limite:e.dataset.fin,hecho:!!e.dataset.hecho})),1000);
  };
  window.pintarPendientesBtn_=function(){
    let b=$("pendientesDrawerBtn"); const g=document.querySelector("#buzonDrawerBtn");
    if(!b&&g){ b=document.createElement("button"); b.id="pendientesDrawerBtn"; b.className="drawer-nav-btn"; b.innerHTML='<span class="dn-tile">📅</span>Mis pendientes'; b.onclick=window.abrirPendientes_; g.before(b); }
    if(b) b.classList.toggle("hidden",yo()===""||yo()===undefined);
    if(yo()===""||yo()===undefined) cerrar();
  };
})();
