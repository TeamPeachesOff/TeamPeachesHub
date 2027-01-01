// Mis pendientes: streams, actividades del team sin entregar y tareas propias. Lista, cronograma y calendario.
(function(){
  const DIA=864e5, $=id=>document.getElementById(id), h=s=>escHtml(String(s==null?"":s));
  const COLOR={canto:"#B200FE",doblaje:"#FF006A",team:"#ff8fb1",mia:"#00B8FF",stream:"#b66cff",hecho:"#35E0A1"};
  const ico=d=>`<svg class="pd-ico" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const I={
    clip:'<path d="M21 11.5l-8.6 8.6a5.5 5.5 0 0 1-7.8-7.8l9-9a3.7 3.7 0 0 1 5.2 5.2l-9 9a1.8 1.8 0 0 1-2.6-2.6l8.3-8.3"/>',
    foto:'<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="1.6"/><path d="M21 16l-5-5-9 9"/>',
    audio:'<path d="M9 17V5l11-2v12"/><circle cx="6" cy="17" r="3"/><circle cx="17" cy="15" r="3"/>',
    doc:'<path d="M6 3h8l5 5v13H6z"/><path d="M14 3v5h5M9 13h7M9 17h7"/>',
    link:'<path d="M10 14a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.7-5.7l-1.5 1.5"/><path d="M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.7 5.7l1.5-1.5"/>',
    mas:'<path d="M12 5v14M5 12h14"/>', check:'<path d="M5 12.5l5 5L19 7"/>', volver:'<path d="M9 7L4 12l5 5M4 12h11a5 5 0 0 1 0 10"/>'
  };
  let propias=[], vista="lista", mes=new Date(), diaSel="", sucio=false, subiendo=0;
  const fecha=(s,fin)=>{ const m=/^(\d{4})-(\d\d)-(\d\d)/.exec(String(s||"")); return m?new Date(+m[1],m[2]-1,+m[3],fin?23:0,fin?59:0,fin?59:0):null; };
  const iso=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
  const corta=d=>d?d.toLocaleDateString("es",{day:"numeric",month:"short"}):"";
  const yo=()=>sessionToken?leerPerfil_().id:"";
  const esUrl=u=>/^https?:\/\//i.test(u||"");
  const nombreUrl=u=>{ try{ return decodeURIComponent(u.split(/[?#]/)[0].split("/").pop()).replace(/^\d{13}-/,"")||u; }catch(e){ return u; } };
  const dominio=u=>{ try{ return new URL(u).hostname.replace(/^www\./,""); }catch(e){ return u; } };
  const tipoDe=(u,mime)=>{ const s=String(mime||"")+" "+String(u||"").split(/[?#]/)[0].toLowerCase();
    if(/image\/|\.(png|jpe?g|gif|webp|heic)$/.test(s)) return "img";
    if(/audio\/|\.(mp3|m4a|wav|ogg|opus|aac|flac)$/.test(s)) return "audio";
    if(/video\/|\.(mp4|mov|webm)$/.test(s)) return "video";
    return "file"; };

  // ---- Drive opcional: todo vive en la carpeta «PeachesHub» del Drive de cada quien ----
  const API="https://www.googleapis.com/drive/v3/files", SUBIR="https://www.googleapis.com/upload/drive/v3/files";
  let tk=null, conectado=false, carpetaP=null, cola=Promise.resolve(); const blobs={};
  const PERMISO="https://www.googleapis.com/auth/drive.file";
  const leerTk=()=>{ try{ const x=JSON.parse(sessionStorage.getItem("tph_drive")); return x&&x.yo===String(yo())&&x.hasta>Date.now()?x:null; }catch(e){ return null; } };
  function pedirToken(){
    return new Promise((ok,mal)=>{
      const id=googleClientIdFront||DB.googleClientId;
      if(!id||!window.google||!google.accounts||!google.accounts.oauth2) return mal(new Error("Google todavía no carga, intenta de nuevo"));
      const pedidor=google.accounts.oauth2.initTokenClient({client_id:id,scope:PERMISO,
        callback:r=>{ if(!r.access_token||!google.accounts.oauth2.hasGrantedAllScopes(r,PERMISO)) return mal(new Error("Falta dar el permiso de Drive")); tk={t:r.access_token,yo:String(yo()),hasta:Date.now()+(r.expires_in-60)*1000}; try{ sessionStorage.setItem("tph_drive",JSON.stringify(tk)); }catch(e){} ok(); },
        error_callback:()=>mal(new Error("No se completó la conexión con Google"))});
      pedidor.requestAccessToken({prompt:""});
    });
  }
  async function drive(url,op){
    if(!leerTk()) await pedirToken(); // venció (dura 1 hora): se renueva sin perder lo escrito
    tk=leerTk();
    const r=await fetch(url,Object.assign({},op,{headers:Object.assign({Authorization:"Bearer "+tk.t},(op||{}).headers)}));
    if(r.status===401){ sessionStorage.removeItem("tph_drive"); conectado=false; throw new Error("Vuelve a conectar tu Drive"); }
    if(!r.ok) throw new Error(r.status===403?"Drive no dio acceso (revisa que la API esté activada)":"Drive respondió "+r.status);
    return r;
  }
  const buscar=async q=>(await (await drive(API+"?fields=files(id)&orderBy=createdTime&q="+encodeURIComponent(q+" and trashed=false"))).json()).files;
  const JSON_H={"Content-Type":"application/json"};
  function carpeta(){
    if(!carpetaP) carpetaP=(async()=>{
      const tipo="application/vnd.google-apps.folder", f=await buscar("name='PeachesHub' and mimeType='"+tipo+"'");
      if(f[0]) return f[0].id;
      return (await (await drive(API,{method:"POST",headers:JSON_H,body:JSON.stringify({name:"PeachesHub",mimeType:tipo})})).json()).id;
    })().catch(e=>{ carpetaP=null; throw e; });
    return carpetaP;
  }
  async function subirDrive(nombre,blob){
    const r=await drive(SUBIR+"?uploadType=resumable",{method:"POST",headers:JSON_H,body:JSON.stringify({name:nombre,parents:[await carpeta()]})});
    return (await (await drive(r.headers.get("Location"),{method:"PUT",body:blob})).json()).id;
  }
  async function leerDatos(){
    const f=await buscar("name='pendientes.json' and '"+(await carpeta())+"' in parents");
    const id=f[0]&&f[0].id;
    return {id:id,lista:id?(await (await drive(API+"/"+id+"?alt=media")).json()).tareas||[]:[]};
  }
  async function escribirDatos(id,lista){
    const cuerpo=new Blob([JSON.stringify({v:1,tareas:lista})],{type:"application/json"});
    if(id) await drive(SUBIR+"/"+id+"?uploadType=media",{method:"PATCH",body:cuerpo}); else await subirDrive("pendientes.json",cuerpo);
  }
  const borrarDrive=u=>/^drive:/.test(u)?drive(API+"/"+u.slice(6),{method:"PATCH",headers:JSON_H,body:JSON.stringify({trashed:true})}).catch(()=>{}):null;
  function hidratar(raiz){
    raiz.querySelectorAll("[data-drive]").forEach(async el=>{
      const id=el.dataset.drive;
      try{
        if(!blobs[id]) blobs[id]=drive(API+"/"+id+"?alt=media").then(r=>r.blob()).then(b=>URL.createObjectURL(b.type==="application/octet-stream"&&el.dataset.mime?new Blob([b],{type:el.dataset.mime}):b));
        const url=await blobs[id];
        if(el.tagName==="A"){ el.href=url; el.download=el.dataset.nombre||"archivo"; } else el.src=url;
      }catch(e){ delete blobs[id]; }
    });
  }
  // Los adjuntos viejos viven en el repo: se copian al Drive, porque al salir de la hoja quedan "huérfanos".
  const DEL_REPO=/^https:\/\/raw\.githubusercontent\.com\/teampeachesoff\/.+\/imagenes\/Archivos(%20| )Adjuntos\//i;
  async function copiarAdjuntos(t){
    let cambio=false;
    for(const a of t.adj){
      if(!DEL_REPO.test(a.u)) continue;
      const r=await fetch(a.u); if(!r.ok) continue; // ya no existe: se deja el enlace
      const b=await r.blob(), n=a.n||nombreUrl(a.u);
      a.u="drive:"+await subirDrive(n,b); a.n=n; a.k=a.k==="link"?tipoDe(n):a.k;
      a.m={img:"image/jpeg",audio:"audio/mpeg",video:"video/mp4"}[a.k]||b.type; cambio=true;
    }
    return cambio;
  }
  async function cargarMias(){
    const d=await leerDatos(); let lista=d.lista.map(normalizar), cambio=false;
    // Lo que estaba en la hoja del team se pasa al Drive y se borra de la hoja (solo si ya quedó guardado).
    const r=await apiPost({action:"pendientes",op:"listar"},"Cargando pendientes...");
    const hoja=r.ok?r.lista:[];
    hoja.forEach(t=>{ if(!lista.some(x=>x.id===t.id)){ lista.push(normalizar(t)); cambio=true; } });
    for(const t of lista) if(await copiarAdjuntos(t)) cambio=true;
    if(cambio) await escribirDatos(d.id,lista);
    for(const t of hoja) await apiPost({action:"pendientes",op:"borrar",data:{id:t.id}},"Pasando a tu Drive...");
    propias=lista; conectado=true;
  }
  function soltar(){ conectado=false; carpetaP=null; propias=[]; try{ sessionStorage.removeItem("tph_drive"); }catch(e){} }
  async function conectar(){
    try{ if(!leerTk()) await pedirToken(); await cargarMias(); pintar(); }catch(e){ toast(e.message); }
  }

  // Las tareas guardadas con el formato anterior (refs, scripts, imagenes, "con") se pasan al nuevo al leerlas.
  function normalizar(t){
    const adj=(t.adj||[]).slice();
    const suma=(u,k,n)=>{ if(esUrl(u)&&!adj.some(a=>a.u===u)) adj.push({k:k,u:u,n:n}); };
    (t.refs||[]).forEach(u=>suma(u,"link",dominio(u||"")));
    (t.scripts||[]).forEach(u=>suma(u,/githubusercontent/.test(u)?tipoDe(u):"link",nombreUrl(u||"")));
    (t.imagenes||[]).forEach(u=>suma(u,"img",nombreUrl(u||"")));
    const gente=t.gente||(t.con?[{n:t.con,id:(buscarMiembro(t.con)||{}).id||""}]:[]);
    return Object.assign({},t,{adj:adj,gente:gente,refs:[],scripts:[],imagenes:[]});
  }
  const miembros=()=>(DB.miembros||[]).filter(m=>String(m.id)!==String(yo()));
  const llano=s=>String(s||"").normalize("NFKD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]/g,"");
  function buscarMiembro(txt){ const k=llano(txt); return k?miembros().find(m=>llano(m.nombre)===k||llano(m.usuarioSmule)===k):null; }

  function delTeam(){
    const id=String(yo()), m=miembroPorId_(id)||{}, ahora=new Date();
    return (DB.actividades||[]).filter(a=>{
      const fin=fecha(a.fechaFin,true); if(!fin||fin<ahora) return false;
      const c=String(a.categoria||"").toLowerCase();
      if(c.includes("canto")&&!esTrue(m.canto)&&esTrue(m.doblaje)) return false;
      if(c.includes("doblaje")&&!esTrue(m.doblaje)&&esTrue(m.canto)) return false;
      return !(DB.entregas||[]).some(e=>String(e.idActividad)===String(a.id)&&idsDeEntrega_(e).includes(id));
    }).map(a=>({team:true,a:a,id:"act"+a.id,titulo:a.titulo||"Actividad",inicio:a.fechaInicio,limite:a.fechaFin,color:COLOR[String(a.categoria||"").toLowerCase()]||COLOR.team}))
      .sort((x,y)=>(y.a.participacion==="obligatoria")-(x.a.participacion==="obligatoria")||fecha(x.limite,1)-fecha(y.limite,1));
  }
  const mias=()=>propias.map(t=>Object.assign({},t,{color:t.hecho?COLOR.hecho:COLOR.mia}))
    .sort((a,b)=>(!!a.hecho-!!b.hecho)||((fecha(a.limite,1)||9e15)-(fecha(b.limite,1)||9e15)));
  function streams(pasados){
    return getStreams_().filter(s=>pasados||!streamTerminado_(s)).map(s=>{
      const acts=streamActividadesDe_(s), ini=new Date(streamInicioMs_(s.inicio));
      return {stream:true,s:s,ini:ini,titulo:s.nombre||acts.map(a=>a.titulo).join(" + ")||"Stream Team Peaches",sub:acts.map(a=>a.titulo).join(" · "),limite:iso(ini),color:COLOR.stream,img:(acts.find(a=>a.imagenUrl)||{}).imagenUrl||""};
    });
  }
  const todo=()=>streams(true).concat(delTeam(),mias());

  // Tiempo restante en días y horas, sin reloj corriendo.
  function falta(f){
    const dif=f-Date.now(), hs=Math.floor(Math.abs(dif)/36e5), d=Math.floor(hs/24), r=hs%24;
    const txt=[d?d+(d===1?" día":" días"):"", r||!d?r+(r===1?" hora":" horas"):""].filter(Boolean).join(" y ");
    return `<div class="pd-falta${dif<0?" vencido":dif<3*DIA?" urge":""}">${dif<0?"Venció hace ":(d===1||(!d&&r===1))?"Falta ":"Faltan "}${txt}</div>`;
  }
  // La actividad completa, suelta (sin tarjeta) y con todo a la vista.
  function actividadTeam(t){
    const a=t.a, tmp=document.createElement("div"); tmp.innerHTML=cardHTML(a,[]);
    const botones=[...tmp.querySelectorAll(".card-actions")].find(x=>!x.querySelector("[data-bell]"));
    const oficial=a.participacion==="obligatoria", entregas=DB.entregas.filter(e=>String(e.idActividad)===String(a.id));
    return `<article class="pd-act" id="pd-${escAttr(t.id)}" style="--pc:${t.color}">
      ${a.imagenUrl?`<img class="pd-act-img" src="${escAttr(a.imagenUrl)}" alt="" loading="lazy">`:""}
      <div class="pd-main">${oficial?'<span class="pd-tag">Oficial</span>':""}<h3>${h(a.titulo)}</h3>
        <p>${h([a.categoria,corta(fecha(a.fechaInicio))+" → "+corta(fecha(a.fechaFin))].filter(Boolean).join(" · "))}</p>
        ${falta(fecha(t.limite,true).getTime())}${botones?botones.outerHTML:""}${streamBlockHTML(a)}
        <div class="desc-text">${negritasMd_(resaltarIndicacion(escHtml(a.descripcion||"Sin descripción.")))}</div>
        ${a.wishlist?`<div class="wishlist-block"><strong>Wishlist:</strong><br>${h(a.wishlist)}</div>`:""}
        ${extraerHashtags(a.descripcion).length?`<button type="button" class="btn-small btn-family" data-hashtags="${escAttr(a.id)}">Copiar hashtags</button>`:""}
        ${entregas.length?`<details><summary>Entregadas (${entregas.length})</summary>${entregas.map(e=>`<p>${h(e.nombreUsuario)} · ${h(e.detalleEntrega)} ${esUrl(e.linkGrabacion)?`<a href="${escUrl(e.linkGrabacion)}" target="_blank" rel="noopener noreferrer">Escuchar</a>`:""}</p>`).join("")}</details>`:""}
      </div></article>`;
  }
  function filaStream(x){
    const d=x.ini, z=f=>f.toISOString().replace(/[-:]/g,"").split(".")[0]+"Z";
    const gcal="https://calendar.google.com/calendar/render?action=TEMPLATE&text="+encodeURIComponent(x.titulo)+"&dates="+z(d)+"/"+z(new Date(d.getTime()+STREAM_DURACION_MS))+"&location="+encodeURIComponent("Server de Peaches");
    const vivo=d<=new Date();
    return `<div class="pd-item pd-stream" style="--pc:${x.color}">
      <div class="pd-fecha"><b>${d.getDate()}</b><span>${d.toLocaleDateString("es",{month:"short"}).replace(".","")}</span></div>
      <div class="pd-main"><h3>${h(x.titulo)}</h3><p>${h(streamEtiquetaFecha_(d))}${x.sub&&x.sub!==x.titulo?" · "+h(x.sub):""}</p>
        <div class="card-actions"><a class="btn-small btn-family" target="_blank" rel="noopener noreferrer" href="${escUrl(gcal)}">Agregar a Calendar</a></div></div>
      ${vivo?'<div class="pd-vivo">En vivo</div>':falta(d.getTime())}</div>`;
  }
  const avatar=m=>`<img class="js-avatar" src="${escAttr((m&&m.avatarUrl)||LOGO_DEFAULT)}" alt="" loading="lazy">`;
  function chip(g,quitar){
    const m=g.id?miembroPorId_(g.id):null;
    const dentro=(m?avatar(m):"")+`<span>${h(m?m.nombre:g.n)}</span>`;
    if(quitar!==undefined) return `<span class="pd-chip">${dentro}<button type="button" class="pd-x" data-quitag="${quitar}" aria-label="Quitar"></button></span>`;
    return m?`<button type="button" class="pd-chip" data-perfil="${escAttr(m.id)}">${dentro}</button>`:`<span class="pd-chip">${dentro}</span>`;
  }
  const fuente=(a,attr)=>/^drive:/.test(a.u)?`data-drive="${escAttr(a.u.slice(6))}" data-mime="${escAttr(a.m||"")}" data-nombre="${escAttr(a.n||"")}"`:`${attr}="${attr==="href"?escUrl(a.u):escAttr(a.u)}"`;
  function adjuntoHTML(a,i){
    const enlace=`${fuente(a,"href")} target="_blank" rel="noopener noreferrer"`, q=i===undefined?"":`<button type="button" class="pd-x" data-quitaa="${i}" aria-label="Quitar"></button>`;
    if(a.k==="img") return `<div class="pd-adj img"><a ${enlace}><img ${fuente(a,"src")} alt="${escAttr(a.n||"Imagen")}" loading="lazy"></a>${q}</div>`;
    if(a.k==="video") return `<div class="pd-adj img"><video ${fuente(a,"src")} controls preload="metadata"></video>${q}</div>`;
    if(a.k==="audio") return `<div class="pd-adj audio"><div><a ${enlace}>${h(a.n)}</a><audio ${fuente(a,"src")} controls preload="none"></audio></div>${q}</div>`;
    return `<div class="pd-adj">${ico(a.k==="link"?I.link:I.doc)}<a ${enlace}><b>${h(a.n||nombreUrl(a.u))}</b><small>${h(a.k==="link"?dominio(a.u):"Archivo")}</small></a>${q}</div>`;
  }
  function portadaDe(t){
    if(t.portada==="no") return null;
    const adj=t.adj||[], elegida=t.portada&&{u:t.portada,m:"image/jpeg"};
    if(elegida) return elegida;
    const img=adj.find(a=>a.k==="img"); if(img) return img;
    for(const a of adj){ const m=/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|shorts\/|live\/))([\w-]{11})/.exec(a.u); if(m) return {u:"https://img.youtube.com/vi/"+m[1]+"/hqdefault.jpg"}; }
    return null;
  }
  function filaMia(t){
    const c=portadaDe(t), f=fecha(t.limite,true), rango=[corta(fecha(t.inicio)),corta(f)].filter(Boolean).join(" → ");
    const cobro=t.comision?["Comisión",t.cobrar?"Cobro"+(t.monto?": "+t.monto:"")+(t.pagado?" (pagado)":" (por cobrar)"):"Sin cobro"].join(" · "):"";
    return `<div class="pd-item pd-mia${c?"":" sin"}${t.hecho?" hecho":""}" id="pd-${escAttr(t.id)}" style="--pc:${t.color}">
      ${c?`<img class="pd-portada" ${fuente(c,"src")} alt="">`:""}
      <div class="pd-main"><h3>${h(t.titulo)}</h3>
        <p>${h([t.proyecto,rango||"Sin fecha límite"].filter(Boolean).join(" · "))}</p>
        ${f&&!t.hecho?falta(f.getTime()):""}
        ${cobro?`<span class="pd-tag">${h(cobro)}</span>`:""}
        ${(t.gente||[]).length?`<div class="pd-gente"><small>Con</small>${t.gente.map(g=>chip(g)).join("")}</div>`:""}
        ${t.nota?`<p class="pd-nota">${h(t.nota)}</p>`:""}
        ${(t.adj||[]).length?`<div class="pd-adjs">${t.adj.map(a=>adjuntoHTML(a)).join("")}</div>`:""}
        <div class="card-actions">
          <button type="button" class="btn-small btn-family" data-hacer="${escAttr(t.id)}">${t.hecho?"Reabrir":"Marcar como hecha"}</button>
          <button type="button" class="btn-small act-ico btn-admin" data-editar="${escAttr(t.id)}" title="Editar" aria-label="Editar">${ACT_ICO_.pencil}</button>
          <button type="button" class="btn-small act-ico btn-danger" data-borrar="${escAttr(t.id)}" title="Borrar" aria-label="Borrar">${ACT_ICO_.trash}</button>
        </div>
      </div></div>`;
  }

  const seccion=(titulo,color,n,html)=>`<section style="--pc:${color}"><h2 class="pd-sec">${titulo}<span>${n}</span></h2>${html}</section>`;
  function lista(){
    const s=streams(), a=delTeam(), m=mias();
    const tareas=conectado?seccion("Mis tareas",COLOR.mia,m.filter(t=>!t.hecho).length,m.map(filaMia).join("")||`<p class="pd-vacio">Crea tu primera tarea: qué grabar, con quién y para cuándo.</p>`)
        +'<button type="button" class="btn-small" data-soltar>Desconectar Drive</button>'
      :seccion("Mis tareas",COLOR.mia,"",`<p class="pd-vacio">Opcional. Si quieres anotar tus tareas, se guardan en la carpeta PeachesHub de tu Google Drive. Las actividades y los streams se ven sin conectar nada.</p><button type="button" class="btn-primary" data-conectar>Usar mis tareas con Drive</button>`);
    return (a.length?seccion("Actividades del team",COLOR.team,a.length,a.map(actividadTeam).join("")):"")
      +(s.length?seccion("Streams",COLOR.stream,s.length,s.map(filaStream).join("")):"")+tareas;
  }
  function cronograma(){
    const v=todo().filter(t=>!t.hecho&&fecha(t.limite)); if(!v.length) return `<p class="pd-vacio">No hay nada con fecha todavía.</p>`;
    const hoy=fecha(iso(new Date())), fin=t=>fecha(t.limite), ini=t=>{ const i=fecha(t.inicio)||(t.stream?fin(t):hoy); return i>fin(t)?fin(t):i; };
    const min=Math.min(hoy,...v.map(ini)), max=Math.max(hoy,...v.map(fin)), total=Math.round((max-min)/DIA)+1, x=d=>(d-min)/DIA/total*100;
    return `<div class="pd-gantt"><div style="min-width:${Math.max(100,total*1.6)}%">${v.sort((a,b)=>fin(a)-fin(b)).map(t=>`<div class="pd-fila" style="--pc:${t.color}"><b>${h(t.titulo)}</b><small>${t.stream?"Stream · "+corta(fin(t)):corta(ini(t))+" → "+corta(fin(t))}</small>
      <div class="pd-pista"><i class="pd-hoy" style="left:${x(hoy)}%"></i><i class="pd-barra" style="left:${x(ini(t))}%;width:${Math.max(1.2,x(fin(t))-x(ini(t))+100/total)}%"></i></div></div>`).join("")}</div></div><p class="pd-leyenda">La línea blanca es hoy.</p>`;
  }
  function calendario(){
    const y=mes.getFullYear(), m=mes.getMonth(), vacios=(new Date(y,m,1).getDay()+6)%7, n=new Date(y,m+1,0).getDate(), hoy=iso(new Date()), l=todo();
    const dia=(s)=>String(s||"").slice(0,10);
    const del=k=>l.filter(t=>dia(t.limite)===k||dia(t.inicio)===k);
    let celdas="<i></i>".repeat(vacios);
    for(let d=1;d<=n;d++){ const k=iso(new Date(y,m,d)), hay=del(k);
      celdas+=`<button type="button" data-dia="${k}" class="${k===hoy?"hoy ":""}${k===diaSel?"sel":""}"><b>${d}</b><span>${hay.slice(0,3).map(t=>`<em style="--pc:${t.color}" class="${dia(t.limite)===k?"":"ini"}">${h(t.titulo)}</em>`).join("")}${hay.length>3?`<small>+${hay.length-3}</small>`:""}</span></button>`; }
    const sel=diaSel?del(diaSel).map(t=>`<button type="button" class="pd-ev" data-ir="${escAttr(t.stream?"":t.id)}" style="--pc:${t.color}"><b>${h(t.titulo)}</b><small>${t.stream?"Stream, "+fmt12Hora(t.ini):dia(t.limite)===diaSel?"Fecha límite":"Inicio"}</small></button>`).join("")||`<p class="pd-vacio">Nada ese día.</p>`:"";
    return `<div class="pd-mes"><button type="button" data-mes="-1" aria-label="Mes anterior"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><h3>${mes.toLocaleDateString("es",{month:"long",year:"numeric"})}</h3><button type="button" data-mes="1" aria-label="Mes siguiente"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button></div>
      <div class="pd-cal">${["L","M","M","J","V","S","D"].map(d=>`<small>${d}</small>`).join("")}${celdas}</div>
      <div class="pd-leyenda">${[["Canto",COLOR.canto],["Doblaje",COLOR.doblaje],["Stream",COLOR.stream],["Mis tareas",COLOR.mia]].map(([t,c])=>`<span style="--pc:${c}">${t}</span>`).join("")}</div>${sel}`;
  }
  function pintar(){
    const c=$("pdCuerpo"); if(!c) return;
    sucio=false;
    const prox=delTeam().concat(mias()).filter(t=>!t.hecho&&fecha(t.limite,1)>Date.now()).sort((a,b)=>fecha(a.limite,1)-fecha(b.limite,1))[0];
    const dias=prox?Math.floor((fecha(prox.limite,1)-Date.now())/DIA):0;
    $("pdSub").textContent=prox?"Lo próximo: "+prox.titulo+(dias===0?", vence hoy":dias===1?", queda 1 día":", quedan "+dias+" días"):"Vas al día";
    c.innerHTML=`<div class="pd-grid v-${vista}">
      <div class="pd-izq">
        <div class="pd-barra-top"><div class="pd-tabs">${[["lista","Lista"],["cron","Cronograma"],["cal","Calendario"]].map(([k,t])=>`<button type="button" data-vista="${k}" class="t-${k}${vista===k?" on":""}">${t}</button>`).join("")}</div>
          ${conectado?`<button type="button" class="btn-primary pd-nuevo" data-nuevo>${ico(I.mas)}Nueva tarea</button>`:""}</div>
        <div class="pd-vista">${vista==="cron"?cronograma():lista()}</div>
      </div>
      <aside class="pd-der">${calendario()}</aside></div>`;
    bindAvatarFallbacks(); hidratar(c);
    c.querySelectorAll("[data-ics]").forEach(b=>b.onclick=()=>descargarICS(b.dataset.icsNombre,b.dataset.icsStart,b.dataset.icsEnd,b.dataset.icsDesc));
    c.querySelectorAll("[data-hashtags]").forEach(b=>b.onclick=()=>copiarHashtagsDeActividad(b.dataset.hashtags));
  }

  function formulario(t){
    const d=t?JSON.parse(JSON.stringify(t)):{inicio:iso(new Date()),gente:[],adj:[]};
    const campo=(k,etq,val,tipo,extra)=>`<label>${etq}<input name="${k}" type="${tipo||"text"}" value="${escAttr(val||"")}" autocomplete="off" ${extra||""}></label>`;
    $("pdSub").textContent=t?"Editar tarea":"Nueva tarea";
    $("pdCuerpo").innerHTML=`<form class="pd-form">
      <div>
        ${campo("titulo","¿Qué tienes que grabar o hacer?",d.titulo,"text","required maxlength=120")}
        ${campo("proyecto","Proyecto",d.proyecto,"text","maxlength=120")}
        <div class="pd-campo"><span>¿Con quién? <small>opcional</small></span>
          <div class="pd-quien"><div id="pdChips"></div><input id="pdQuien" type="text" autocomplete="off" placeholder="Escribe un nombre" aria-label="Con quién"><div id="pdSug" class="hidden"></div></div></div>
        <div class="pd-dos">${campo("inicio","Inicio",String(d.inicio||"").slice(0,10),"date")}${campo("limite","Fecha máxima",String(d.limite||"").slice(0,10),"date")}</div>
        <label class="pd-check"><input type="checkbox" name="comision"${d.comision?" checked":""}>Es una comisión</label>
        <div class="pd-si-com"><label class="pd-check"><input type="checkbox" name="cobrar"${d.cobrar?" checked":""}>Voy a cobrar</label>
          <div class="pd-si-cobro">${campo("monto","¿Cuánto?",d.monto,"text","maxlength=40")}<label class="pd-check"><input type="checkbox" name="pagado"${d.pagado?" checked":""}>Ya me pagaron</label></div></div>
        <div class="pd-campo"><span>Carátula</span><div class="pd-caratula"><img id="pdCar" alt="">
          <button type="button" class="btn-small btn-family" data-car="foto">Subir foto</button><button type="button" class="btn-small" data-car="">Automática</button><button type="button" class="btn-small" data-car="no">Sin carátula</button></div>
          <input id="pdFoto" type="file" accept="image/*" hidden></div>
      </div>
      <div>
        <label>Notas<textarea name="nota" rows="3" maxlength="3000">${h(d.nota)}</textarea></label>
        <div class="pd-campo"><span>Adjuntos <small>privados, en tu Drive</small></span>
          <div id="pdAdjs" class="pd-adjs"></div>
          <div class="pd-comp">
            <div id="pdMenu" class="hidden">${[["image/*,video/*",I.foto,"Foto o video"],["audio/*",I.audio,"Audio"],[".pdf,.txt,.md,.doc,.docx",I.doc,"Documento"]].map(([ac,i,t])=>`<button type="button" data-acepta="${ac}">${ico(i)}${t}</button>`).join("")}</div>
            <button type="button" id="pdClip" aria-label="Adjuntar archivo">${ico(I.clip)}</button>
            <input id="pdLink" type="text" inputmode="url" autocomplete="off" placeholder="Pega un enlace o adjunta algo" aria-label="Enlace">
            <button type="button" id="pdAdd" aria-label="Agregar enlace">${ico(I.mas)}</button>
            <input id="pdFile" type="file" multiple hidden>
          </div></div>
      </div>
      <div class="pd-pie"><button type="button" class="btn-small pd-cancel" data-volver>Cancelar</button><button type="submit" class="btn-primary">Guardar tarea</button></div></form>`;
    const f=$("pdCuerpo").querySelector("form"), quien=$("pdQuien"), sug=$("pdSug"), link=$("pdLink"), file=$("pdFile");
    $("pdOverlay").scrollTop=0; sucio=false;
    f.addEventListener("input",()=>sucio=true);

    // ---- ¿Con quién? (como el campo "Para" de un correo) ----
    let opciones=[], marcada=0;
    const chips=()=>{ $("pdChips").innerHTML=d.gente.map((g,i)=>chip(g,i)).join(""); bindAvatarFallbacks(); };
    const cerrarSug=()=>{ opciones=[]; sug.classList.add("hidden"); };
    function agregar(g){
      if(!d.gente.some(x=>g.id?String(x.id)===String(g.id):llano(x.n)===llano(g.n))&&d.gente.length<20){ d.gente.push(g); sucio=true; }
      quien.value=""; cerrarSug(); chips();
    }
    const agregarEscrito=()=>{ const v=quien.value.replace(/,/g,"").trim(); if(!v) return; const m=buscarMiembro(v); agregar(m?{id:m.id,n:m.nombre}:{id:"",n:v.slice(0,40)}); };
    function sugerir(){
      const k=llano(quien.value); if(!k){ cerrarSug(); return; }
      opciones=miembros().filter(m=>!d.gente.some(g=>String(g.id)===String(m.id))&&[m.nombre,m.usuarioSmule,m.apodos].some(v=>llano(v).includes(k)))
        .sort((a,b)=>(llano(b.nombre).startsWith(k)?1:0)-(llano(a.nombre).startsWith(k)?1:0)).slice(0,6);
      marcada=0; pintarSug();
    }
    function pintarSug(){
      sug.innerHTML=opciones.map((m,i)=>`<button type="button" data-sug="${i}" class="${i===marcada?"on":""}">${avatar(m)}<span><b>${h(m.nombre)}</b>${m.usuarioSmule?`<small>@${h(m.usuarioSmule)}</small>`:""}</span></button>`).join("");
      sug.classList.toggle("hidden",!opciones.length); bindAvatarFallbacks();
    }
    const elegir=i=>{ const m=opciones[i]; if(m) agregar({id:m.id,n:m.nombre}); };
    quien.oninput=()=>{ if(quien.value.includes(",")) agregarEscrito(); else sugerir(); };
    quien.onkeydown=e=>{
      if(e.key==="Enter"){ e.preventDefault(); if(opciones.length) elegir(marcada); else agregarEscrito(); }
      else if((e.key==="ArrowDown"||e.key==="ArrowUp")&&opciones.length){ e.preventDefault(); marcada=(marcada+(e.key==="ArrowDown"?1:opciones.length-1))%opciones.length; pintarSug(); }
      else if(e.key==="Backspace"&&!quien.value&&d.gente.length){ d.gente.pop(); sucio=true; chips(); }
    };
    sug.onpointerdown=e=>e.preventDefault(); // que no se pierda el foco antes del clic
    sug.onclick=e=>{ const b=e.target.closest("[data-sug]"); if(b) elegir(+b.dataset.sug); };
    quien.onblur=cerrarSug;

    // ---- Adjuntos ----
    const nuevos=[]; d.portada=d.portada||"";
    const caratula=()=>{ const c=portadaDe(d), img=$("pdCar"); img.hidden=!c; img.removeAttribute("src"); delete img.dataset.drive;
      if(c){ if(/^drive:/.test(c.u)){ img.dataset.drive=c.u.slice(6); img.dataset.mime=c.m||""; } else img.src=c.u; } hidratar(f); };
    const adjs=()=>{ $("pdAdjs").innerHTML=d.adj.map((a,i)=>adjuntoHTML(a,i)).join(""); caratula(); };
    $("pdFoto").onchange=async()=>{ const a=$("pdFoto").files[0]; if(!a) return; subiendo++;
      try{ d.portada="drive:"+await subirDrive(a.name,a); nuevos.push(d.portada); sucio=true; caratula(); }catch(e){ toast(e.message); }
      finally{ subiendo--; } };
    const meter=a=>{ if(!d.adj.some(x=>x.u===a.u)){ d.adj.push(a); sucio=true; adjs(); } };
    function agregarLink(){
      const partes=link.value.split(/\s+/).filter(Boolean); if(!partes.length) return true;
      const urls=partes.map(u=>/^https?:\/\//i.test(u)?u:/^[\w-]+(\.[\w-]+)+(\/|$)/.test(u)?"https://"+u:"");
      if(urls.some(u=>!u)){ toast("Eso no parece un enlace"); return false; }
      urls.forEach(u=>meter({k:"link",u:u,n:dominio(u)})); link.value=""; return true;
    }
    async function subir(lista){
      for(const a of Array.from(lista)){
        if(a.size>25*1024*1024){ toast(a.name+" pesa más de 25 MB"); continue; }
        subiendo++;
        try{
          toast("Subiendo "+a.name+"...");
          const u="drive:"+await subirDrive(a.name,a); nuevos.push(u);
          meter({k:tipoDe(a.name,a.type),u:u,m:a.type,n:a.name.slice(0,80)});
        }catch(e){ toast(e.message); }
        finally{ subiendo--; }
      }
    }
    $("pdClip").onclick=()=>$("pdMenu").classList.toggle("hidden");
    $("pdMenu").onclick=e=>{ const b=e.target.closest("[data-acepta]"); if(!b) return; $("pdMenu").classList.add("hidden"); file.accept=b.dataset.acepta; file.click(); };
    file.onchange=async()=>{ await subir(file.files); file.value=""; };
    $("pdAdd").onclick=()=>{ if(!link.value.trim()) toast("Pega un enlace primero"); else agregarLink(); };
    link.onkeydown=e=>{ if(e.key==="Enter"){ e.preventDefault(); agregarLink(); } };
    link.onpaste=e=>{ const fs=e.clipboardData&&e.clipboardData.files; if(fs&&fs.length){ e.preventDefault(); subir(fs); } };
    f.ondragover=e=>e.preventDefault();
    f.ondrop=e=>{ e.preventDefault(); if(e.dataTransfer.files.length) subir(e.dataTransfer.files); };
    f.onclick=e=>{
      const b=e.target.closest("button"); if(!b) return;
      if(b.dataset.car!==undefined){ if(b.dataset.car==="foto") $("pdFoto").click(); else { d.portada=b.dataset.car; sucio=true; caratula(); } }
      if(b.dataset.quitag!==undefined){ d.gente.splice(+b.dataset.quitag,1); sucio=true; chips(); }
      if(b.dataset.quitaa!==undefined){ d.adj.splice(+b.dataset.quitaa,1); sucio=true; adjs(); }
    };
    f.onsubmit=async e=>{
      e.preventDefault(); if(subiendo){ toast("Espera a que termine de subir"); return; }
      agregarEscrito(); if(!agregarLink()) return;
      const v=k=>f.elements[k].value.trim();
      if(v("limite")&&v("inicio")>v("limite")){ toast("La fecha máxima es antes del inicio"); return; }
      await guardar({id:d.id||Date.now().toString(36),titulo:v("titulo"),proyecto:v("proyecto"),gente:d.gente,con:d.gente.map(g=>g.n).join(", "),inicio:v("inicio"),limite:v("limite"),adj:d.adj,nota:v("nota"),hecho:!!d.hecho,portada:d.portada,comision:f.elements.comision.checked,cobrar:f.elements.comision.checked&&f.elements.cobrar.checked,monto:v("monto"),pagado:f.elements.pagado.checked},false,nuevos);
    };
    chips(); adjs();
  }
  const archivos=t=>t?(t.adj||[]).map(a=>a.u).concat(t.portada||[]):[];
  const guardar=(t,borrar,nuevos)=>cola=cola.then(()=>guardarYa(t,borrar,nuevos));
  async function guardarYa(t,borrar,nuevos){
    try{
      toast("Guardando...");
      const d=await leerDatos(), antes=d.lista.find(x=>x.id===t.id);
      const lista=d.lista.filter(x=>x.id!==t.id).concat(borrar?[]:[t]);
      await escribirDatos(d.id,lista);
      const quedan=lista.flatMap(archivos);
      archivos(antes).concat(nuevos||[]).filter(u=>!quedan.includes(u)).forEach(borrarDrive);
      propias=lista.map(normalizar); pintar(); toast("Guardado en tu Drive");
    }catch(e){ toast(e.message); }
  }
  async function salirForm(){ if(!sucio||await confirmarAccion("¿Salir sin guardar los cambios?")) pintar(); }
  function cerrar(){ const o=$("pdOverlay"); if(o) o.remove(); document.body.style.overflow=""; sucio=false; }
  window.abrirPendientes_=async function(){
    closeDrawer(); closeModal("memberModal"); cerrar();
    const o=document.createElement("div"); o.id="pdOverlay";
    o.innerHTML=`<header><h1>Mis pendientes</h1><p id="pdSub"></p><button type="button" class="modal-close" aria-label="Cerrar" data-cerrar></button></header><div id="pdCuerpo"></div>`;
    document.body.appendChild(o); document.body.style.overflow="hidden";
    o.onclick=async e=>{
      const b=e.target.closest("button"); if(!b) return; const d=b.dataset, t=id=>propias.find(x=>x.id===id);
      if("cerrar" in d){ if(o.querySelector(".pd-form")) salirForm(); else cerrar(); }
      else if("conectar" in d) conectar();
      else if("soltar" in d){ soltar(); pintar(); }
      else if("nuevo" in d) formulario();
      else if("volver" in d) salirForm();
      else if(d.perfil) openMemberModal(d.perfil);
      else if(d.vista){ vista=d.vista; pintar(); }
      else if(d.mes){ mes=new Date(mes.getFullYear(),mes.getMonth()+Number(d.mes),1); diaSel=""; pintar(); }
      else if(d.dia){ diaSel=d.dia; pintar(); }
      else if(d.ir!==undefined){ vista="lista"; pintar(); const el=$("pd-"+d.ir)||o.querySelector(".pd-stream"); if(el) el.scrollIntoView({behavior:(matchMedia("(prefers-reduced-motion:reduce)").matches?"auto":"smooth"),block:"center"}); }
      else if(d.editar) formulario(t(d.editar));
      else if(d.hacer) guardar(Object.assign({},t(d.hacer),{hecho:!t(d.hacer).hecho}));
      else if(d.borrar&&await confirmarAccion("¿Borrar esta tarea?")) guardar({id:d.borrar},true);
    };
    propias=[]; conectado=false; pintar();
    if(leerTk()) conectar();
  };
  window.pintarPendientesBtn_=function(){
    if(yo()===""||yo()===undefined){ cerrar(); soltar(); }
  };
})();
