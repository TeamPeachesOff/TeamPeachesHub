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
  function tocar(el){ el.play().catch(()=>{ el.muted=true; el.play().catch(()=>{}); }); }
  function portada(s){
    return `<div class="wr-disco"><img class="anu-fb" src="${escAttr(anuAv_(s.m))}" alt=""></div>${EQ}`;
  }
  function ponerFragmento(box,s){
    const u=s.link, x=ext(u), yt=youtubeId(u), dr=driveId(u);
    const esVideo=["mp4","webm","mov","m4v","ogv"].includes(x), esAudio=["mp3","wav","ogg","m4a","aac","flac","opus"].includes(x);
    const ancho=s.c==="doblaje"||esVideo||!!yt;
    box.className="wr-frag "+(ancho?"wr-169":"wr-rola");
    box.innerHTML=portada(s);
    if(esVideo||esAudio){
      const el=document.createElement(esVideo?"video":"audio");
      el.playsInline=true; el.preload="auto";
      el.addEventListener("loadedmetadata",()=>{ el.currentTime=desdeMedio(el.duration); tocar(el); },{once:true});
      el.addEventListener("error",()=>{ if(esVideo) el.remove(); });
      el.src=u; box.appendChild(el);
      media=()=>{ el.pause(); el.removeAttribute("src"); el.load(); };
    }else if(yt){
      const f=document.createElement("iframe");
      f.allow="autoplay; encrypted-media"; f.title="Fragmento";
      /* sin conocer la duración, el fragmento de YouTube arranca al minuto 1; con la API se corrige al punto medio */
      f.src=`https://www.youtube.com/embed/${yt}?enablejsapi=1&autoplay=1&controls=0&playsinline=1&rel=0&start=60&origin=${encodeURIComponent(location.origin)}`;
      box.appendChild(f);
      let centrado=false;
      const enviar=(func,args=[])=>f.contentWindow?.postMessage(JSON.stringify({event:"command",func,args}),"https://www.youtube.com");
      const oir=ev=>{
        if(ev.source!==f.contentWindow) return;
        let d; try{ d=JSON.parse(ev.data); }catch(_){ return; }
        const dur=d?.info?.duration;
        if(!centrado&&dur>0){ centrado=true; enviar("seekTo",[desdeMedio(dur),true]); enviar("playVideo"); }
      };
      addEventListener("message",oir);
      f.addEventListener("load",()=>f.contentWindow?.postMessage(JSON.stringify({event:"listening"}),"https://www.youtube.com"));
      media=()=>{ removeEventListener("message",oir); f.remove(); };
    }else if(dr){
      /* Drive no deja arrancar desde el medio: se muestra su miniatura */
      const im=new Image();
      im.className="wr-mini"; im.alt=""; im.referrerPolicy="no-referrer";
      im.onerror=()=>im.remove();
      im.src=`https://drive.google.com/thumbnail?id=${dr}&sz=w800`;
      box.appendChild(im);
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
    clearTimeout(timer); soltarMedia();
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
    ov=document.createElement("div");
    ov.className="wr t-"+((anuP_()||{}).tema||"o");
    ov.setAttribute("role","dialog"); ov.setAttribute("aria-modal","true"); ov.setAttribute("aria-label","Presentación de "+(e.titulo||"la actividad"));
    ov.innerHTML=`<i class="wr-luz a"></i><i class="wr-luz b"></i><div class="wr-barras"></div><div class="wr-escena" aria-live="polite"></div>
      <div class="wr-pie"><span class="wr-pista">Toca para avanzar</span><button type="button" class="wr-saltar"><span>Saltar</span>${ICO_SKIP}</button></div>`;
    ov.onclick=ev=>{ if(!ev.target.closest("button")&&paso) avanzar(); };
    ov.querySelector(".wr-saltar").onclick=cerrar;
    document.body.appendChild(ov);
    document.documentElement.classList.add("wr-abierto");
    addEventListener("keydown",teclas,true);
    ov.querySelector(".wr-saltar").focus({preventScroll:true});
    pintar();
  }
  window.TPHWrapped={abrir,cerrar};
})();
