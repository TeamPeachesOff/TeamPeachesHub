/* Presentación «Wrapped» al abrir una actividad del Anuario. Módulo aparte: si se quita su <script>, el Anuario sigue igual.
   Escenas: preparando → cada mejor (10 s, con fragmento) → menciones (10 s) → queda la página de la actividad. «Saltar» la muestra ya. */
(function(){
  "use strict";
  const DUR=10000, CARGA=3200;
  const ICO_SKIP='<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M2 6v12l6.5-6zm7 0v12l6.5-6zm7 0v12l6.5-6z"/></svg>';
  const ICO_PLAY='<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M7 5.5v13a1 1 0 0 0 1.5.85l10.4-6.5a1 1 0 0 0 0-1.7L8.5 4.65A1 1 0 0 0 7 5.5z"/></svg>';
  const ICO_PAUSA='<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M6 5h4v14H6zm8 0h4v14h-4z"/></svg>';
  const EQ='<span class="wr-eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span>';
  let ov=null, duelo=false, timer=0, paso=0, escenas=[], vigia=0, media=null, antesFoco=null;

  const limpio=v=>String(v||"").replace(/@/g,"").trim();
  function linkDe(w){
    if(w.link) return w.link;
    const k=anuLinea_(w.nombre,w.detalle), x=(DB.entregas||[]).find(r=>anuLinea_(r.nombreUsuario,r.detalleEntrega)===k);
    return (x&&x.linkGrabacion)||"";
  }
  /* portada de la actividad: la de la tarjeta del anuario; si no tiene, la de la actividad de esa entrega */
  function imagenDe(e,w){
    if(e.imagenUrl) return e.imagenUrl;
    const acts=anuActsDe_(e,[w]);
    return (acts.find(a=>a.imagenUrl)||{}).imagenUrl||"";
  }
  /* Dúos: devuelve los dos miembros solo si son exactamente dos (coma, «y» o «&») y ambos existen; si no, null.
     Un nombre que coincide entero con un miembro no se parte. */
  const exacto=n=>{ const k=anuKey_(n); return !!k&&(DB.miembros||[]).some(m=>["nombre","usuarioSmule","usuarioBandlab","usuarioDiscord"].some(f=>anuKey_(m[f])===k)); };
  function parDe(w){
    const t=limpio(w.nombre);
    if(exacto(t)) return null;
    const p=t.split(/[,،]|&|\s+y\s+/i).map(n=>n.trim()).filter(Boolean);
    if(p.length!==2) return null;
    const a=anuMem_(p[0]), b=anuMem_(p[1]);
    return a&&b&&a!==b?[a,b]:null;
  }
  const genteDe=q=>parDe(q.w)||(q.m?[q.m]:[]);
  const nombreDe=w=>parDe(w)&&!/[,،]/.test(w.nombre)?limpio(w.nombre):limpio(w.nombre).split(/[,،]/).map(n=>n.trim()).filter(Boolean).map(n=>(anuMem_(n)||{}).nombre||n).join(", ")||"Miembro";
  function armar(e){
    const L=[["grupales","Grupal","canto"],["ganadorCanto","Mejor canción","canto"],["ganadorDoblaje","Mejor doblaje","doblaje"]]
      .flatMap(([k,l,c])=>parseWinnerLines(e[k]).map(w=>({t:"best",l,c,w,m:anuMem_(w.nombre),link:linkDe(w),img:imagenDe(e,w),titulo:e.titulo||"Actividad"})));
    const men=parseWinnerLines(e.mencionesHonorificas);
    men.forEach((w,i)=>{
      const a=anuActsDe_(e,[w])[0];
      L.push({t:"mencion",i,men,w,m:anuMem_(w.nombre),c:(a&&a.categoria)==="doblaje"?"doblaje":"canto",link:linkDe(w),img:imagenDe(e,w),titulo:e.titulo||"Actividad"});
    });
    return L.length?[{t:"carga",titulo:e.titulo||"Actividad"},...L]:[];
  }

  /* ---------- fragmento ---------- */
  function soltarMedia(){
    if(!media) return;
    try{ media(); }catch(_){}
    media=null;
  }
  const youtubeId=u=>(String(u).match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|embed\/|live\/))([\w-]{11})/)||[])[1];
  const driveId=u=>(String(u).match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:[^#]*&)?id=)([\w-]+)/)||[])[1];
  const ext=u=>(String(u).split(/[?#]/)[0].match(/\.([a-z0-9]{2,5})$/i)||[])[1]?.toLowerCase()||"";
  const desdeMedio=d=>!duelo&&isFinite(d)&&d>DUR/1000?Math.max(0,d/2-DUR/2000):0;
  /* Si el navegador no deja sonar solo, sigue en silencio y aparece «Activar sonido» */
  function botonSonido(box,activar){
    if(box.querySelector(".wr-son")) return;
    const b=document.createElement("button"); b.type="button"; b.className="wr-son"; b.textContent="Toca para activar el sonido";
    b.onclick=ev=>{ ev.stopPropagation(); activar(); b.remove(); };
    box.appendChild(b);
  }
  function tocar(el,box){
    el.play().catch(()=>{ if(!el.isConnected) return; el.muted=true; el.play().catch(()=>{}); botonSonido(box,()=>{ el.muted=false; el.play().catch(()=>{}); }); });
  }
  function portada(s){
    const av=anuAv_(s.m);
    return `<div class="wr-foto"><img class="anu-fb" src="${escAttr(s.img||av)}" alt="" data-av="${escAttr(av)}" onerror="this.onerror=null;this.src=this.dataset.av"></div>${EQ}`;
  }
  /* Smule, BandLab y Drive: el servidor de la app a veces entrega el archivo directo (se pide una vez, durante «Preparando») */
  const resueltos=new Map();
  function resolver(u){
    if(!resueltos.has(u)){
      const clave=(typeof memberPin!=="undefined"&&memberPin)?memberPin:"";
      resueltos.set(u,Promise.resolve().then(()=>apiPost({action:"resolverMedia",url:u,clave},"",true))
        .then(r=>r&&r.ok&&/^https?:\/\//i.test(r.url||"")?{url:r.url,video:r.tipo==="video"}:{embedId:r&&r.embedId})
        .catch(()=>({})));
    }
    return resueltos.get(u);
  }
  const smuleId=u=>(String(u).match(/smule\.com\/(?:c|sing-recording|recording\/[^\/?#]+)\/(\d+_\d+)/i)||[])[1];
  const bandId=u=>/bandlab\.com/i.test(u)&&!/[?&]sharedKey=/i.test(u)?(String(u).match(/bandlab\.com\/(?:embed\/?\?(?:[^#]*&)?id=|(?:post|track|revisions?)\/)([\w-]+)/i)||[])[1]:"";
  const porServidor=u=>/smule\.com|bandlab\.com/i.test(u);
  let conPlayer=false;

  const aviso=t=>{ ov.querySelector(".wr-nota").textContent=t; };
  function detener(){ clearTimeout(timer); ov?.classList.add("wr-manual"); }
  function controles(box,el){
    const c=document.createElement("div"); c.className="wr-ctl";
    c.innerHTML='<button type="button" aria-label="Pausar o reproducir"></button><input type="range" min="0" max="1000" value="0" aria-label="Progreso">';
    const b=c.firstChild, r=c.lastChild, icono=()=>{ b.innerHTML=el.paused?ICO_PLAY:ICO_PAUSA; };
    const pinta=()=>{ const p=el.duration?el.currentTime/el.duration:0; r.value=p*1000; r.style.setProperty("--p",p*100+"%"); };
    b.onclick=()=>{ detener(); el.paused?el.play().catch(()=>{}):el.pause(); };
    r.oninput=()=>{ detener(); if(el.duration){ el.currentTime=r.value/1000*el.duration; pinta(); } };
    el.addEventListener("play",icono); el.addEventListener("pause",icono); el.addEventListener("timeupdate",pinta);
    icono(); box.after(c);
    return c;
  }
  /* Reproductor propio: arranca a la mitad, con sonido */
  function nativo(box,url,video,alFallar){
    const el=document.createElement(video?"video":"audio");
    el.playsInline=true; el.preload="auto";
    el.addEventListener("loadedmetadata",()=>{ el.currentTime=desdeMedio(el.duration); tocar(el,box); },{once:true});
    el.addEventListener("error",()=>{ if(!el.isConnected) return; el.remove(); box.querySelector(".wr-son")?.remove(); box.parentNode.querySelector(".wr-ctl")?.remove(); alFallar&&alFallar(); });
    el.src=url; box.appendChild(el);
    const c=controles(box,el);
    media=()=>{ c.remove(); el.pause(); el.removeAttribute("src"); el.load(); };
  }
  /* Reproductor de la plataforma: se toca play dentro. La escena no avanza sola para que se pueda escuchar entero. */
  /* Teléfono: el reproductor de Drive es de otro dominio y en un recuadro chico se encima. Aquí solo va la portada con
     dos botones; el reproductor se abre a pantalla completa, donde sus controles sí caben. */
  const esTelefono=()=>matchMedia("(max-width:759px),(max-height:560px) and (pointer:coarse)").matches;
  function driveTelefono(box,src,miniatura){
    box.querySelector(".wr-eq")?.remove();
    box.classList.add("wr-drv");
    if(miniatura){
      const im=new Image(); im.alt=""; im.referrerPolicy="no-referrer"; im.className="wr-mini";
      im.onload=()=>box.querySelector(".wr-foto")?.replaceChildren(im); im.src=miniatura;
    }
    box.insertAdjacentHTML("beforeend",`<div class="wr-drvb"><button type="button" data-m="play">${ICO_PLAY}<span>Reproducir</span></button><button type="button" data-m="full">Pantalla completa</button></div>`);
    let capa=null;
    const salir=()=>{
      if(!capa) return;
      if(document.fullscreenElement===capa) document.exitFullscreen().catch(()=>{});
      try{ screen.orientation?.unlock?.(); }catch(_){}
      capa.remove(); capa=null;
    };
    const entrar=completa=>{
      salir();
      capa=document.createElement("div"); capa.className="wr-cine";
      capa.innerHTML=`<button type="button">Cerrar</button><iframe title="Reproductor" allow="autoplay; encrypted-media; fullscreen" allowfullscreen src="${escAttr(src)}"></iframe>`;
      capa.firstChild.onclick=ev=>{ ev.stopPropagation(); salir(); };
      ov.appendChild(capa);
      /* en iPhone no hay pantalla completa para esto: queda la capa, que ya ocupa toda la página */
      if(completa) capa.requestFullscreen?.().then(()=>screen.orientation?.lock?.("landscape")).catch(()=>{});
    };
    box.querySelectorAll(".wr-drvb button").forEach(b=>b.onclick=ev=>{ ev.stopPropagation(); entrar(b.dataset.m==="full"); });
    media=()=>{ salir(); box.querySelector(".wr-drvb")?.remove(); };
  }
  function incrustar(box,tipo,src,miniatura){
    clearTimeout(timer);
    ov.classList.add("wr-manual");
    if(tipo==="drive"&&esTelefono()) return driveTelefono(box,src,miniatura);
    const f=document.createElement("iframe"), escenaActual=escenas[paso], yo=paso;
    /* si el reproductor ni siquiera carga, se reinicia solo una vez (lo que pasa dentro de él no se puede leer) */
    let cargo=false; f.addEventListener("load",()=>{ cargo=true; });
    setTimeout(()=>{ if(tipo.indexOf("drive")&&!cargo&&f.isConnected&&paso===yo&&!escenaActual.reintento){ escenaActual.reintento=true; pintar(); } },12000);
    ov.querySelector(".wr-reinicia").hidden=false;
    box.ondblclick=()=>pintar();
    f.allow="autoplay; encrypted-media; clipboard-write"; f.title="Reproductor"; f.setAttribute("scrolling","no");
    if(tipo==="smule"){
      /* el recuadro de Smule se recorta a sus controles y se tiñe con el color de la escena; arriba queda la foto */
      const bar=document.createElement("div"); bar.className="wr-smule";
      f.src=src; bar.appendChild(f); box.appendChild(bar);
      media=()=>bar.remove();
      aviso("Dale play abajo de la imagen. ¿No suena? Toca «Abrir en Smule».");
      return;
    }
    if(tipo==="driveaudio"){
      /* archivo de solo audio en Drive: reproductor alargado, imagen arriba y sus controles abajo, teñidos */
      box.className="wr-frag wr-audio";
      const bar=document.createElement("div"); bar.className="wr-dbar";
      f.src=src; bar.appendChild(f); bar.insertAdjacentHTML("beforeend",'<i class="wr-tapon"></i>'); box.appendChild(bar);
      media=()=>bar.remove();
      aviso("Dale play abajo de la imagen");
      return;
    }
    box.querySelector(".wr-eq")?.remove();
    f.className="wr-emb"; f.src=src; box.appendChild(f);
    /* portada propia encima: deja pasar el toque al play del reproductor (en el centro) y se quita al tocarlo */
    const tapa=document.createElement("div"); tapa.className="wr-tapa";
    tapa.innerHTML=(miniatura?`<img src="${escAttr(miniatura)}" alt="" referrerpolicy="no-referrer">`:box.querySelector(".wr-foto")?.outerHTML||"")+`<span class="wr-ini">${ICO_PLAY}</span><small>Toca para iniciar</small>`;
    const im=tapa.querySelector(":scope>img"); if(im) im.onerror=()=>im.remove();
    box.appendChild(tapa);
    const escalar=()=>{ const w=box.clientWidth, h=box.clientHeight; if(!w||!h||tipo!=="drive") return; const v=Math.max(w,640);
      f.style.width=v+"px"; f.style.height=(v*h/w)+"px"; f.style.transform=`scale(${w/v})`; };
    const ro=window.ResizeObserver?new ResizeObserver(escalar):null; ro?.observe(box); escalar();
    const mirar=setInterval(()=>{ if(document.activeElement===f){ clearInterval(mirar); tapa.classList.add("fuera"); } },200);
    media=()=>{ ro?.disconnect(); clearInterval(mirar); tapa.remove(); f.remove(); };
  }

  function ponerFragmento(box,s){
    const u=s.link, x=ext(u), yt=youtubeId(u), dr=driveId(u), sm=smuleId(u), bl=bandId(u);
    const esVideo=["mp4","webm","mov","m4v","ogv"].includes(x), esAudio=["mp3","wav","ogg","m4a","aac","flac","opus"].includes(x);
    const ancho=s.c==="doblaje"||esVideo||!!yt;
    box.className="wr-frag "+(ancho?"wr-169":"wr-rola")+(sm?" wr-consm":"");
    box.innerHTML=portada(s);
    if(esVideo||esAudio) nativo(box,u,esVideo);
    else if(yt){
      const f=document.createElement("iframe");
      f.allow="autoplay; encrypted-media"; f.title="Fragmento"; f.className="wr-yt";
      const toco=setInterval(()=>{ if(document.activeElement===f){ clearInterval(toco); detener(); } },200);
      /* sin conocer la duración, el fragmento de YouTube arranca al minuto 1; con la API se corrige al punto medio */
      f.src=`https://www.youtube.com/embed/${yt}?enablejsapi=1&autoplay=1&controls=1&playsinline=1&rel=0&start=${duelo?0:60}&origin=${encodeURIComponent(location.origin)}`;
      box.appendChild(f);
      let centrado=false, sonando=false;
      const enviar=(func,args=[])=>f.contentWindow?.postMessage(JSON.stringify({event:"command",func,args}),"https://www.youtube.com");
      const oir=ev=>{
        if(ev.source!==f.contentWindow) return;
        let d; try{ d=JSON.parse(ev.data); }catch(_){ return; }
        const dur=d?.info?.duration;
        if(d?.info?.playerState===1) sonando=true;
        if(!centrado&&dur>0){ centrado=true; enviar("seekTo",[desdeMedio(dur),true]); enviar("playVideo"); }
      };
      addEventListener("message",oir);
      f.addEventListener("load",()=>f.contentWindow?.postMessage(JSON.stringify({event:"listening"}),"https://www.youtube.com"));
      const espera=setTimeout(()=>{ if(sonando||!f.isConnected) return; enviar("mute"); enviar("playVideo"); botonSonido(box,()=>{ enviar("unMute"); enviar("playVideo"); }); },2500);
      media=()=>{ clearInterval(toco); clearTimeout(espera); removeEventListener("message",oir); f.remove(); };
    }else if(dr||porServidor(u)){
      const yo=paso, capa=ov;
      const vigente=()=>ov===capa&&paso===yo&&box.isConnected;
      const plataforma=r=>{
        if(!vigente()) return;
        const id=r.embedId||bl;
        if(dr){
          const src=`https://drive.google.com/file/d/${dr}/preview`, mini=`https://drive.google.com/thumbnail?id=${dr}&sz=w800`;
          const video=()=>{ box.className="wr-frag wr-169"; incrustar(box,"drive",src,mini); };
          if(s.c==="doblaje") video();
          else{ /* en canto puede ser video o solo audio: los audios no tienen miniatura */
            const prueba=new Image(); prueba.referrerPolicy="no-referrer";
            prueba.onload=()=>vigente()&&video();
            prueba.onerror=()=>vigente()&&incrustar(box,"driveaudio",src);
            prueba.src=mini;
            setTimeout(()=>{ if(vigente()&&!box.querySelector("iframe")){ prueba.onload=prueba.onerror=null; incrustar(box,"driveaudio",src); } },3000);
          }
        }
        else if(sm) incrustar(box,"smule",`https://www.smule.com/sing-recording/${sm}/frame/box`);
        else if(id&&!/[?&]sharedKey=/i.test(u)) incrustar(box,"bandlab",`https://www.bandlab.com/embed/?id=${encodeURIComponent(id)}&blur=false`);
      };
      (dr?Promise.resolve({}):resolver(u)).then(r=>{
        if(!vigente()) return;
        if(r.url) nativo(box,r.url,r.video,()=>plataforma({}));
        else plataforma(r);
      });
    }
  }

  /* ---------- escenas ---------- */
  const foto=m=>`<img class="anu-fb" src="${escAttr(anuAv_(m))}" alt="">`;
  const avatar=(m,corona)=>`<span class="wr-av">${corona?ANU_CROWN:""}<span class="wr-aro"></span>${foto(m)}</span>`;
  const avatares=(s,corona)=>{ const p=parDe(s.w); return p?`<span class="wr-par">${p.map(m=>avatar(m,corona)).join("")}</span>`:avatar(s.m,corona); };
  /* Smule abre con un enlace de verdad: así en Android entra a la app (ver index.html). Lo demás sigue en el visor. */
  const botonVer=u=>!u?"":/^https?:\/\/([\w-]+\.)*smule\.com\//i.test(u)
    ?`<a class="wr-ver" href="${escAttr(u)}" target="_blank" rel="noopener noreferrer">${ICO_PLAY}<span>Abrir en Smule</span></a>`
    :`<button type="button" class="wr-ver" data-ver>${ICO_PLAY}<span>Ver actividad</span></button>`;
  function escena(s){
    if(s.t==="carga"){
      const gente=[...new Map(escenas.filter(q=>q.w).flatMap(genteDe).map(m=>[m.id,m])).values()].slice(0,8), img=(escenas.find(q=>q.img)||{}).img;
      return `<div class="wr-carga">
      ${img?`<img class="wr-cartel" src="${escAttr(img)}" alt="" onerror="this.remove()">`:""}
      <h2>${escHtml(s.titulo)}</h2>
      <div class="wr-elenco">${gente.map((m,i)=>`<img class="anu-fb" style="--i:${i}" src="${escAttr(anuAv_(m))}" alt="">`).join("")}</div>
      <p>Preparando la presentación</p><span class="wr-llena"></span></div>`;
    }
    if(s.t==="mencion") return `<div class="wr-menciones">
      <h2>Menciones honoríficas</h2>
      ${s.men.length>1?`<div class="wr-fila">${s.men.map((w,i)=>{ const p=parDe(w); return `<button type="button" class="${[p?"wr-dos":"",i===s.i?"on":""].join(" ").trim()}" style="--i:${Math.min(i,8)}" data-ir="${i}" aria-label="${escAttr(nombreDe(w))}">${(p||[anuMem_(w.nombre)]).map(foto).join("")}</button>`; }).join("")}</div>`:""}
      <div class="wr-quien wr-mq">
        ${s.men.length>1?"":avatares(s,false)}
        <b>${escHtml(nombreDe(s.w))}</b>
      </div>
      <div class="wr-obra">
        <div class="wr-frag"></div>
        <h3>${escHtml(s.w.detalle||s.titulo)}</h3>
        ${botonVer(s.link)}
      </div></div>`;
    const nombre=nombreDe(s.w), varios=nombre.split(/[,،]/).filter(n=>n.trim()).length;
    return `<div class="wr-duo">
      <div class="wr-quien">
        <span class="wr-premio">${s.l}</span>
        ${avatares(s,true)}
        <h2>${varios>3?`${varios} Peachys`:escHtml(nombre)}</h2>
        ${varios>3?`<p class="wr-nombres">${escHtml(nombre)}</p>`:""}
      </div>
      <div class="wr-obra">
        <div class="wr-frag"></div>
        <h3>${escHtml(s.w.detalle||s.titulo)}</h3>
        ${botonVer(s.link)}
      </div></div>`;
  }
  /* cada foto lleva el borde de su color principal */
  function colorear(raiz){
    raiz.querySelectorAll("img.anu-fb").forEach(img=>anuColorCara_(img.getAttribute("src")).then(col=>{
      if(!col) return;
      img.style.borderColor=col;
      const aro=img.parentNode.querySelector(".wr-aro"); if(aro) aro.style.background=`conic-gradient(${col},#fff8,${col},${col})`;
    }));
  }
  /* ---------- Versus del torneo: los dos frente a frente; al dar play las fotos suben y abajo suena la entrega ---------- */
  const ICO_ATRAS='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
  function versus(titulo,gente){
    cerrar();
    duelo=true; paso=-1; antesFoco=document.activeElement;
    escenas=gente.map(p=>({t:"vs",completo:true,c:p.categoria==="doblaje"?"doblaje":"canto",nombre:p.nombre,
      m:anuMem_(p.nombre),link:p.link||"",img:p.imagen||"",titulo,w:{nombre:p.nombre,detalle:""}}));
    escenas.forEach(x=>{ if(x.link&&porServidor(x.link)) resolver(x.link); });
    ov=document.createElement("div");
    ov.className="wr wr-vs";
    ov.setAttribute("role","dialog"); ov.setAttribute("aria-modal","true"); ov.setAttribute("aria-label","Versus: "+titulo);
    ov.innerHTML=`<i class="wr-luz a"></i><i class="wr-luz b"></i><button type="button" class="sec-back" aria-label="Volver">${ICO_ATRAS}</button>
      <div class="vs-cuerpo"><p class="vs-tema">${escHtml(titulo)}</p>
      <div class="vs-fila">${escenas.map((s,i)=>`${i?'<em class="vs-x">VS</em>':""}<button type="button" class="vs-lado" data-i="${i}" aria-label="Escuchar a ${escAttr(s.nombre)}">
        <span class="wr-av"><span class="wr-aro"></span><img class="anu-fb" src="${escAttr(anuAv_(s.m))}" alt=""></span><b>${escHtml(s.nombre)}</b><span class="vs-play">${ICO_PLAY}</span></button>`).join("")}</div>
      <div class="vs-obra"></div></div>
      <p class="wr-nota"></p><button type="button" class="wr-reinicia" hidden>¿Se trabó? Reiniciar reproductor</button>`;
    ov.querySelectorAll(".vs-lado").forEach(b=>b.onclick=()=>{ if(paso!==+b.dataset.i) ver(+b.dataset.i); });
    ov.querySelector(".sec-back").onclick=volver;
    ov.querySelector(".wr-reinicia").onclick=pintar;
    document.body.appendChild(ov);
    document.documentElement.classList.add("wr-abierto");
    addEventListener("keydown",teclas,true);
    colorear(ov);
  }
  /* las fotos se deslizan desde donde estaban hasta su sitio nuevo */
  function mover(cambio){
    const F=[...ov.querySelectorAll(".vs-lado .wr-av")], antes=F.map(f=>f.getBoundingClientRect());
    cambio();
    if(matchMedia("(prefers-reduced-motion:reduce)").matches) return;
    F.forEach((f,i)=>{ const a=antes[i], d=f.getBoundingClientRect();
      f.animate([{transformOrigin:"0 0",transform:`translate(${a.left-d.left}px,${a.top-d.top}px) scale(${a.width/d.width})`},{transformOrigin:"0 0",transform:"none"}],{duration:600,easing:"cubic-bezier(.22,1,.36,1)"});
    });
  }
  function limpiar(){
    clearTimeout(timer); clearInterval(vigia); soltarMedia(); ov.classList.remove("wr-manual"); aviso(""); ov.querySelector(".wr-reinicia").hidden=true;
  }
  function ver(i){
    limpiar(); paso=i;
    const s=escenas[i], zona=ov.querySelector(".vs-obra");
    mover(()=>{
      ov.classList.add("abierto");
      ov.querySelectorAll(".vs-lado").forEach((b,n)=>b.classList.toggle("on",n===i));
      zona.innerHTML=`<div class="wr-obra"><div class="wr-frag"></div><h3>${escHtml(s.nombre)}</h3>
        ${botonVer(s.link)||"<p>Todavía no hay entrega.</p>"}</div>`;
    });
    colorear(zona);
    const box=zona.querySelector(".wr-frag");
    if(!s.link){ box.className="wr-frag wr-rola"; box.innerHTML=portada(s); box.querySelector(".wr-eq").remove(); return; }
    ponerFragmento(box,s);
    const ver_=zona.querySelector("[data-ver]");
    if(ver_) ver_.onclick=()=>{
      detener(); soltarMedia(); aviso("");
      window.TPHVisor?window.TPHVisor.abrir(s.link,s.nombre,s.titulo):window.open(s.link,"_blank","noopener");
      vigia=setInterval(()=>{ if(!document.getElementById("vaOverlay")) pintar(); },300);
    };
  }
  /* <: del reproductor vuelve al frente a frente; del frente a frente, al torneo */
  function volver(){
    if(paso<0) return cerrar();
    limpiar(); paso=-1;
    mover(()=>{ ov.classList.remove("abierto"); ov.querySelectorAll(".vs-lado").forEach(b=>b.classList.remove("on")); ov.querySelector(".vs-obra").innerHTML=""; });
  }
  function pintar(){
    if(duelo) return ver(paso);
    clearTimeout(timer); clearInterval(vigia); soltarMedia(); ov.classList.remove("wr-manual"); aviso(""); ov.querySelector(".wr-reinicia").hidden=true;
    ov.querySelector(".wr-lluvia").innerHTML=paso?Array.from({length:paso===1?110:16},(_,i)=>`<i style="--x:${(i*37)%101}%;--d:${paso===1?(i%23)*.13:(i%7)*.13}s;--t:${2.4+(i%5)*.35}s;--s:${9+(i%4)*4}px"></i>`).join(""):"";
    const s=escenas[paso], total=escenas.length-1;
    ov.dataset.tono=s.t==="carga"?s.t:s.c;
    ov.querySelector(".wr-atras").style.visibility=paso>1?"visible":"hidden";
    ov.querySelector(".wr-barras").innerHTML=escenas.slice(1).map((_,i)=>`<i class="${i+1<paso?"ya":i+1===paso?"va":""}"></i>`).join("");
    ov.querySelector(".wr-barras").style.visibility=paso&&total>0?"visible":"hidden";
    ov.querySelector(".wr-pista").style.visibility=paso?"visible":"hidden";
    const st=ov.querySelector(".wr-escena");
    /* entre menciones no se borra todo: la fila se queda y el contenido nuevo sale de la foto elegida */
    if(s.t==="mencion"&&s.men.length>1&&st.querySelector(".wr-menciones .wr-fila")){
      const tmp=document.createElement("div"); tmp.innerHTML=escena(s);
      const fila=st.querySelector(".wr-fila");
      fila.querySelectorAll("button").forEach((b,i)=>b.classList.toggle("on",i===s.i));
      const foto=fila.children[s.i].getBoundingClientRect(), quieto=matchMedia("(prefers-reduced-motion:reduce)").matches;
      [".wr-mq",".wr-obra"].forEach((sel,n)=>{
        const el=tmp.querySelector(sel); st.querySelector(sel).replaceWith(el);
        el.style.animation="none"; el.querySelectorAll(".wr-frag").forEach(f=>f.style.animation="none");
        if(quieto) return;
        const r=el.getBoundingClientRect(), dx=(foto.left+foto.width/2)-(r.left+r.width/2);
        el.animate([{opacity:0,transform:`translate(${dx*.7}px,-36px) scale(.6)`},{opacity:1,transform:"none"}],{duration:550,delay:n*70,easing:"cubic-bezier(.22,1,.36,1)",fill:"backwards"});
      });
    } else st.innerHTML=escena(s);
    colorear(st);
    const ultima=paso===escenas.length-1;
    ov.querySelector(".wr-saltar").style.visibility=ultima?"hidden":"visible";
    ov.querySelector(".wr-sig").textContent=ultima?"Terminar":"Siguiente";
    st.scrollTop=0;
    st.querySelectorAll("[data-ir]").forEach(x=>x.onclick=ev=>{ ev.stopPropagation(); paso=escenas.findIndex(q=>q.t==="mencion"&&q.i===+x.dataset.ir); pintar(); });
    if(s.t!=="carga"){
      ponerFragmento(st.querySelector(".wr-frag"),s);
      const b=st.querySelector("[data-ver]");
      if(b) b.onclick=ev=>{ ev.stopPropagation();
        detener(); soltarMedia(); aviso("");
        const n=nombreDe(s.w)+(s.w.detalle?" - "+s.w.detalle:"");
        window.TPHVisor?window.TPHVisor.abrir(s.link,n,s.titulo):window.open(s.link,"_blank","noopener");
        /* al cerrar el visor se vuelve a la misma escena, sin avance automático */
        vigia=setInterval(()=>{ if(!document.getElementById("vaOverlay")){ pintar(); detener(); } },300);
      };
    }
    conPlayer=!!(s.t!=="carga"&&s.link&&(driveId(s.link)||porServidor(s.link)));
    if(conPlayer) detener(); else timer=setTimeout(avanzar,paso?DUR:CARGA);
  }
  function avanzar(){ if(!ov) return; if(++paso>=escenas.length) return cerrar(); pintar(); }
  function atras(){ if(!ov||paso<=1) return; paso--; pintar(); }
  function teclas(ev){
    if(document.getElementById("vaOverlay")||ev.target.type==="range") return;
    if(ev.key==="Escape"){ ev.preventDefault(); duelo?volver():cerrar(); }
    else if(duelo){ if(ev.key==="ArrowRight") ver(1); else if(ev.key==="ArrowLeft") ver(0); }
    else if(ev.key==="ArrowRight"){ ev.preventDefault(); avanzar(); }
    else if(ev.key==="ArrowLeft"){ ev.preventDefault(); atras(); }
  }
  function cerrar(){
    if(!ov) return;
    clearTimeout(timer); clearInterval(vigia); soltarMedia();
    removeEventListener("keydown",teclas,true);
    ov.remove(); ov=null;
    document.documentElement.classList.remove("wr-abierto");
    try{ antesFoco?.focus({preventScroll:true}); }catch(_){}
  }
  function abrir(id){
    const e=(DB.anuario||[]).find(x=>String(x.id)===String(id)); if(!e) return;
    cerrar();
    duelo=false; escenas=armar(e); if(!escenas.length) return;
    paso=0; antesFoco=document.activeElement;
    escenas.forEach(x=>{ if(x.link&&porServidor(x.link)) resolver(x.link); });
    ov=document.createElement("div");
    ov.className="wr t-"+((anuP_()||{}).tema||"o");
    ov.setAttribute("role","dialog"); ov.setAttribute("aria-modal","true"); ov.setAttribute("aria-label","Presentación de "+(e.titulo||"la actividad"));
    ov.innerHTML=`<i class="wr-luz a"></i><i class="wr-luz b"></i><div class="wr-barras"></div><div class="wr-escena" aria-live="polite"></div>
      <div class="wr-lluvia" aria-hidden="true"></div><p class="wr-nota"></p><button type="button" class="wr-reinicia" hidden>¿Se trabó? Reiniciar reproductor</button><div class="wr-pie"><button type="button" class="wr-atras" aria-label="Anterior"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><span class="wr-pista">Toca para avanzar</span><button type="button" class="wr-sig">Siguiente</button><button type="button" class="wr-saltar"><span>Saltar</span>${ICO_SKIP}</button></div>`;
    ov.onclick=ev=>{ if(!ev.target.closest("a,button,.wr-frag,.wr-ctl")&&paso&&!conPlayer) avanzar(); };
    ov.querySelector(".wr-saltar").onclick=cerrar;
    ov.querySelector(".wr-sig").onclick=avanzar;
    ov.querySelector(".wr-atras").onclick=atras;
    ov.querySelector(".wr-reinicia").onclick=pintar;
    document.body.appendChild(ov);
    document.documentElement.classList.add("wr-abierto");
    addEventListener("keydown",teclas,true);
    ov.querySelector(".wr-saltar").focus({preventScroll:true});
    pintar();
  }
  window.TPHWrapped={abrir,versus,cerrar};
})();
