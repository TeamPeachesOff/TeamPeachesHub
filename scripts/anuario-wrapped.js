/* Presentación «Wrapped» al abrir una actividad del Anuario. Módulo aparte: si se quita su <script>, el Anuario sigue igual.
   Escenas: preparando → cada mejor (10 s, con fragmento) → menciones (10 s) → queda la página de la actividad. «Saltar» la muestra ya. */
(function(){
  "use strict";
  const DUR=10000, CARGA=2200;
  const ICO_SKIP='<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M2 6v12l6.5-6zm7 0v12l6.5-6zm7 0v12l6.5-6z"/></svg>';
  const ICO_PLAY='<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M7 5.5v13a1 1 0 0 0 1.5.85l10.4-6.5a1 1 0 0 0 0-1.7L8.5 4.65A1 1 0 0 0 7 5.5z"/></svg>';
  const EQ='<span class="wr-eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span>';
  let ov=null, timer=0, paso=0, escenas=[], media=null, antesFoco=null;

  const limpio=v=>String(v||"").replace(/@/g,"").trim();
  function linkDe(w){
    if(w.link) return w.link;
    const k=anuLinea_(w.nombre,w.detalle), x=(DB.entregas||[]).find(r=>anuLinea_(r.nombreUsuario,r.detalleEntrega)===k);
    return (x&&x.linkGrabacion)||"";
  }
  function armar(e){
    const L=[["grupales","Grupal","canto"],["ganadorCanto","Mejor canción","canto"],["ganadorDoblaje","Mejor doblaje","doblaje"]]
      .flatMap(([k,l,c])=>parseWinnerLines(e[k]).map(w=>({t:"best",l,c,w,m:anuMem_(w.nombre),link:linkDe(w),titulo:e.titulo||"Actividad"})));
    const men=parseWinnerLines(e.mencionesHonorificas);
    if(men.length) L.push({t:"menciones",men});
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
  const desdeMedio=d=>isFinite(d)&&d>DUR/1000?Math.max(0,d/2-DUR/2000):0;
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
    return `<div class="wr-disco"><img class="anu-fb" src="${escAttr(anuAv_(s.m))}" alt=""></div>${EQ}`;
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
  const porServidor=u=>/smule\.com|bandlab\.com/i.test(u)||!!driveId(u);

  /* Reproductor propio: arranca a la mitad, con sonido */
  function nativo(box,url,video,alFallar){
    const el=document.createElement(video?"video":"audio");
    el.playsInline=true; el.preload="auto";
    el.addEventListener("loadedmetadata",()=>{ el.currentTime=desdeMedio(el.duration); tocar(el,box); },{once:true});
    el.addEventListener("error",()=>{ if(!el.isConnected) return; el.remove(); box.querySelector(".wr-son")?.remove(); alFallar&&alFallar(); });
    el.src=url; box.appendChild(el);
    media=()=>{ el.pause(); el.removeAttribute("src"); el.load(); };
  }
  /* Reproductor de la plataforma: se toca play dentro. La escena no avanza sola para que se pueda escuchar entero. */
  function incrustar(box,tipo,src,miniatura){
    clearTimeout(timer);
    ov.classList.add("wr-manual");
    const f=document.createElement("iframe");
    f.allow="autoplay; encrypted-media; clipboard-write"; f.title="Reproductor"; f.setAttribute("scrolling","no");
    if(tipo==="smule"){
      /* el recuadro de Smule se recorta a sus controles y se tiñe con el color de la escena; arriba queda la foto */
      const bar=document.createElement("div"); bar.className="wr-smule";
      f.src=src; bar.appendChild(f); box.appendChild(bar);
      media=()=>bar.remove();
      const n=document.createElement("p"); n.className="wr-nota"; n.textContent="Dale play abajo de la foto";
      box.after(n);
      return;
    }
    box.querySelector(".wr-eq")?.remove();
    f.className="wr-emb"; f.src=src; box.appendChild(f);
    /* portada propia encima: deja pasar el toque al play del reproductor (en el centro) y se quita al tocarlo */
    const tapa=document.createElement("div"); tapa.className="wr-tapa";
    tapa.innerHTML=(miniatura?`<img src="${escAttr(miniatura)}" alt="" referrerpolicy="no-referrer">`:box.querySelector(".wr-disco")?.outerHTML||"")+`<span class="wr-ini">${ICO_PLAY}</span><small>Toca para iniciar</small>`;
    const im=tapa.querySelector(":scope>img"); if(im) im.onerror=()=>im.remove();
    box.appendChild(tapa);
    const mirar=setInterval(()=>{ if(document.activeElement===f){ clearInterval(mirar); tapa.classList.add("fuera"); } },200);
    media=()=>{ clearInterval(mirar); tapa.remove(); f.remove(); };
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
      f.allow="autoplay; encrypted-media"; f.title="Fragmento";
      /* sin conocer la duración, el fragmento de YouTube arranca al minuto 1; con la API se corrige al punto medio */
      f.src=`https://www.youtube.com/embed/${yt}?enablejsapi=1&autoplay=1&controls=0&playsinline=1&rel=0&start=60&origin=${encodeURIComponent(location.origin)}`;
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
      media=()=>{ clearTimeout(espera); removeEventListener("message",oir); f.remove(); };
    }else if(porServidor(u)){
      const yo=paso, capa=ov;
      const vigente=()=>ov===capa&&paso===yo&&box.isConnected;
      const plataforma=r=>{
        if(!vigente()) return;
        const id=r.embedId||bl;
        if(dr) incrustar(box,"drive",`https://drive.google.com/file/d/${dr}/preview`,`https://drive.google.com/thumbnail?id=${dr}&sz=w800`);
        else if(sm) incrustar(box,"smule",`https://www.smule.com/sing-recording/${sm}/frame/box`);
        else if(id&&!/[?&]sharedKey=/i.test(u)) incrustar(box,"bandlab",`https://www.bandlab.com/embed/?id=${encodeURIComponent(id)}&blur=false`);
      };
      resolver(u).then(r=>{
        if(!vigente()) return;
        if(r.url) nativo(box,r.url,r.video,()=>plataforma({}));
        else plataforma(r);
      });
    }
  }

  /* ---------- escenas ---------- */
  function escena(s){
    if(s.t==="carga") return `<div class="wr-carga">
      <div class="wr-pulso">${EQ}</div>
      <p class="wr-sobre">${escHtml(s.titulo)}</p>
      <h2>Preparando la presentación...</h2></div>`;
    if(s.t==="menciones") return `<div class="wr-menciones">
      <h2>Menciones honoríficas</h2>
      <ul>${s.men.map((w,i)=>`<li style="--i:${Math.min(i,8)}"><img class="anu-fb" src="${escAttr(anuAv_(anuMem_(w.nombre)))}" alt=""><b>${escHtml(limpio(w.nombre)||"Miembro")}</b><span>${escHtml(w.detalle||"")}</span></li>`).join("")}</ul></div>`;
    const nombre=limpio(s.w.nombre)||"Miembro", varios=nombre.split(/[,،]/).filter(n=>n.trim()).length;
    return `<div class="wr-duo">
      <div class="wr-quien">
        <span class="wr-sobre">${s.l}</span>
        <span class="wr-av">${ANU_CROWN}<span class="wr-aro"></span><img class="anu-fb" src="${escAttr(anuAv_(s.m))}" alt=""></span>
        <h2>${varios>3?`${varios} Peachys`:escHtml(nombre)}</h2>
        ${varios>3?`<p class="wr-nombres">${escHtml(nombre)}</p>`:""}
      </div>
      <div class="wr-obra">
        <div class="wr-frag"></div>
        <h3>${escHtml(s.w.detalle||s.titulo)}</h3>
        ${s.link?`<button type="button" class="wr-ver" data-ver>${ICO_PLAY}<span>Ver presentación</span></button>`:""}
      </div></div>`;
  }
  function pintar(){
    clearTimeout(timer); soltarMedia(); ov.classList.remove("wr-manual");
    const s=escenas[paso], total=escenas.length-1;
    ov.dataset.tono=s.t==="best"?s.c:s.t;
    ov.querySelector(".wr-barras").innerHTML=escenas.slice(1).map((_,i)=>`<i class="${i+1<paso?"ya":i+1===paso?"va":""}"></i>`).join("");
    ov.querySelector(".wr-barras").style.visibility=paso&&total>0?"visible":"hidden";
    ov.querySelector(".wr-pista").style.visibility=paso?"visible":"hidden";
    const st=ov.querySelector(".wr-escena");
    st.innerHTML=escena(s);
    if(s.t==="best"){
      ponerFragmento(st.querySelector(".wr-frag"),s);
      const b=st.querySelector("[data-ver]");
      if(b) b.onclick=ev=>{ ev.stopPropagation(); const url=s.link, n=limpio(s.w.nombre)+(s.w.detalle?" - "+s.w.detalle:""), t=s.titulo; cerrar(); window.TPHVisor?window.TPHVisor.abrir(url,n,t):window.open(url,"_blank","noopener"); };
    }
    timer=setTimeout(avanzar,paso?DUR:CARGA);
  }
  function avanzar(){ if(!ov) return; if(++paso>=escenas.length) return cerrar(); pintar(); }
  function teclas(ev){
    if(ev.key==="Escape"){ ev.preventDefault(); cerrar(); }
    else if(ev.key==="ArrowRight"){ ev.preventDefault(); avanzar(); }
  }
  function cerrar(){
    if(!ov) return;
    clearTimeout(timer); soltarMedia();
    removeEventListener("keydown",teclas,true);
    ov.remove(); ov=null;
    document.documentElement.classList.remove("wr-abierto");
    try{ antesFoco?.focus({preventScroll:true}); }catch(_){}
  }
  function abrir(id){
    const e=(DB.anuario||[]).find(x=>String(x.id)===String(id)); if(!e) return;
    cerrar();
    escenas=armar(e); if(!escenas.length) return;
    paso=0; antesFoco=document.activeElement;
    escenas.forEach(x=>{ if(x.link&&porServidor(x.link)) resolver(x.link); });
    ov=document.createElement("div");
    ov.className="wr t-"+((anuP_()||{}).tema||"o");
    ov.setAttribute("role","dialog"); ov.setAttribute("aria-modal","true"); ov.setAttribute("aria-label","Presentación de "+(e.titulo||"la actividad"));
    ov.innerHTML=`<i class="wr-luz a"></i><i class="wr-luz b"></i><div class="wr-barras"></div><div class="wr-escena" aria-live="polite"></div>
      <div class="wr-pie"><span class="wr-pista">Toca para avanzar</span><button type="button" class="wr-sig">Siguiente</button><button type="button" class="wr-saltar"><span>Saltar</span>${ICO_SKIP}</button></div>`;
    ov.onclick=ev=>{ if(!ev.target.closest("button")&&paso) avanzar(); };
    ov.querySelector(".wr-saltar").onclick=cerrar;
    ov.querySelector(".wr-sig").onclick=avanzar;
    document.body.appendChild(ov);
    document.documentElement.classList.add("wr-abierto");
    addEventListener("keydown",teclas,true);
    ov.querySelector(".wr-saltar").focus({preventScroll:true});
    pintar();
  }
  window.TPHWrapped={abrir,cerrar};
})();
