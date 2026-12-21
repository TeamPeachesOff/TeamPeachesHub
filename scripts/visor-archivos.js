/* Visor de archivos de Peaches Hub — módulo AUTÓNOMO y reversible.
 * Qué hace: los botones «Script» y los botones personalizados de las tarjetas de actividad (los <a data-visor>)
 * abren el archivo DENTRO de la página en vez de mandarte a otra pestaña:
 *   · PDF  → lector integrado (PDF.js) con zoom y contador de páginas.
 *   · Audio / video → reproductor del navegador (controles nativos, sirve para demos).
 *   · Imagen → visor simple.
 *   · Link de Google Drive → vista previa de Drive dentro de la ventana.
 *   · zip, docx, xlsx… → se descargan directo, ya con el nombre limpio.
 *   · Cualquier otro enlace (páginas web) → se abre como siempre, en otra pestaña.
 * Siempre hay un botón «Descargar». El archivo se guarda como «[Botón] - [Actividad].ext»
 * (el Script se llama «Script - [Actividad].pdf»), sin el código numérico con el que se sube.
 * Si el servidor del archivo no permite descargarlo desde la página (CORS), se abre el enlace en otra pestaña.
 * Para quitarlo: borra la línea <script src="scripts/visor-archivos.js..."> de index.html (los botones vuelven a ser enlaces normales). */
(function(){
  "use strict";
  if(window.__visorArchivos) return; window.__visorArchivos=true;

  const PDFJS_VER="3.11.174";
  const PDFJS_JS="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/"+PDFJS_VER+"/pdf.min.js";
  const PDFJS_WORKER="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/"+PDFJS_VER+"/pdf.worker.min.js";

  /* ---------- estilos (se inyectan aquí para que quitar el módulo no deje restos) ---------- */
  const st=document.createElement("style"); st.id="va-style";
  st.textContent=`
  #vaOverlay{position:fixed;inset:0;z-index:99990;display:flex;flex-direction:column;background:#150b1b;color:#fff;opacity:0;transition:opacity .18s ease;}
  #vaOverlay.in{opacity:1;}
  #vaOverlay .va-bar{flex:none;display:flex;align-items:center;gap:10px;padding:calc(env(safe-area-inset-top,0px) + 10px) 12px 10px;background:#241431;box-shadow:0 2px 12px rgba(0,0,0,.45);}
  #vaOverlay .va-title{flex:1;min-width:0;font-weight:800;font-size:14.5px;line-height:1.25;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
  #vaOverlay .va-title small{display:block;font-weight:600;font-size:12px;color:#d9b9ca;overflow:hidden;text-overflow:ellipsis;}
  #vaOverlay .va-btn{flex:none;display:inline-flex;align-items:center;justify-content:center;gap:7px;height:38px;min-width:38px;padding:0 15px;border:none;border-radius:999px;background:linear-gradient(135deg,#EF0870,#ff4f98);color:#fff;font:inherit;font-weight:800;font-size:13.5px;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.4);}
  #vaOverlay .va-btn.va-sec{background:rgba(255,255,255,.12);padding:0;width:38px;box-shadow:none;}
  #vaOverlay .va-btn:active{transform:scale(.96);}
  #vaOverlay .va-btn svg{width:18px;height:18px;fill:none;stroke:#fff;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round;}
  #vaOverlay .va-body{position:relative;flex:1;min-height:0;display:flex;flex-direction:column;}
  #vaOverlay .va-scroll{flex:1;min-height:0;overflow:auto;-webkit-overflow-scrolling:touch;background:#000;}
  #vaOverlay .va-pages{width:max-content;min-width:100%;display:flex;flex-direction:column;align-items:center;gap:10px;padding:10px 0 24px;}
  #vaOverlay .va-pg{display:flex;align-items:center;justify-content:center;position:relative;flex:none;background:#000;}
  #vaOverlay .va-pg canvas{display:block;flex:none;}
  #vaOverlay .va-foot{flex-wrap:wrap;flex:none;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:6px 12px calc(env(safe-area-inset-bottom,0px) + 6px);background:#241431;font-weight:700;font-size:13px;}
  #vaOverlay .va-zoom{display:flex;align-items:center;gap:2px;}
  #vaOverlay .va-zoom span{min-width:46px;text-align:center;}
  #vaOverlay .va-btn.va-ico{background:none;box-shadow:none;padding:0;width:38px;filter:drop-shadow(0 0 6px rgba(239,8,112,.8));}
  #vaOverlay .va-ico svg{width:22px;height:22px;stroke-width:3;}
  #vaOverlay .va-ico:disabled{opacity:.3;cursor:default;filter:none;}
  #vaOverlay .va-x::before{content:"";width:26px;height:26px;background:#fff;-webkit-mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M5 5L19 19M19 5L5 19' fill='none' stroke='%23000' stroke-width='3' stroke-linecap='round'/%3E%3C/svg%3E") center/contain no-repeat;mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M5 5L19 19M19 5L5 19' fill='none' stroke='%23000' stroke-width='3' stroke-linecap='round'/%3E%3C/svg%3E") center/contain no-repeat;transition:transform .2s,background .2s;}
  #vaOverlay .va-x:hover::before,#vaOverlay .va-x:focus-visible::before{transform:rotate(90deg) scale(1.15);background:#ff8fb1;}
  #vaOverlay .va-center{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:20px;text-align:center;}
  #vaOverlay .va-center audio{width:min(520px,92vw);}
  #vaOverlay .va-center video{max-width:100%;max-height:100%;background:#000;border-radius:10px;}
  #vaOverlay .va-center img{max-width:100%;max-height:100%;object-fit:contain;border-radius:10px;}
  #vaOverlay .va-disc{width:92px;height:92px;border-radius:50%;display:grid;place-items:center;background:linear-gradient(135deg,#EF0870,#ff8fb1);box-shadow:0 8px 26px rgba(239,8,112,.45);}
  #vaOverlay .va-disc svg{width:42px;height:42px;fill:none;stroke:#fff;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;}
  #vaOverlay iframe.va-frame{flex:1;width:100%;border:0;background:#fff;}
  #vaOverlay .va-msg{color:#e7cfdb;font-size:14px;line-height:1.5;max-width:420px;}
  #vaOverlay .va-spin{width:34px;height:34px;border-radius:50%;border:3px solid rgba(255,255,255,.18);border-top-color:#ff8fb1;animation:vaGira .8s linear infinite;}
  @keyframes vaGira{to{transform:rotate(360deg)}}
  #vaToast{position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 74px);transform:translateX(-50%);z-index:99995;max-width:90vw;padding:10px 16px;border-radius:999px;background:rgba(36,20,49,.96);border:1px solid rgba(255,143,177,.4);color:#fff;font-weight:700;font-size:13px;box-shadow:0 6px 20px rgba(0,0,0,.5);}
  @media (prefers-reduced-motion:reduce){#vaOverlay{transition:none;}#vaOverlay .va-spin{animation:none;}}
  `;
  document.head.appendChild(st);

  /* ---------- utilidades ---------- */
  const SVG={
    dl:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7.5 10.8 12 15.3l4.5-4.5M5 19.5h14"/></svg>',
    x:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    plus:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    minus:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/></svg>',
    note:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/></svg>'
  };
  const EXT_AUDIO=["mp3","m4a","wav","ogg","oga","aac","flac","opus","weba"];
  const EXT_VIDEO=["mp4","mov","webm","m4v","ogv"];
  const EXT_IMG=["jpg","jpeg","png","webp","gif","avif","bmp","svg"];
  const EXT_DESCARGA=["zip","rar","7z","doc","docx","xls","xlsx","ppt","pptx","txt","csv","json","odt","ods","odp","mid","midi","mkv","avi","wma"];
  const MIME_EXT={"application/pdf":"pdf","audio/mpeg":"mp3","audio/mp4":"m4a","audio/x-m4a":"m4a","audio/wav":"wav","audio/x-wav":"wav","audio/ogg":"ogg","audio/aac":"aac","audio/flac":"flac","audio/webm":"weba","video/mp4":"mp4","video/webm":"webm","video/quicktime":"mov","image/jpeg":"jpg","image/png":"png","image/webp":"webp","image/gif":"gif","application/zip":"zip","text/plain":"txt","application/vnd.openxmlformats-officedocument.wordprocessingml.document":"docx","application/vnd.openxmlformats-officedocument.spreadsheetml.sheet":"xlsx","application/vnd.openxmlformats-officedocument.presentationml.presentation":"pptx"};

  function limpiarNombre(t){   // quita emojis y caracteres que no valen en nombres de archivo
    return String(t||"").replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu,"").replace(/[\\/:*?"<>|\u0000-\u001f]/g," ").replace(/\s+/g," ").trim().replace(/^[.\s]+|[.\s]+$/g,"");
  }
  function nombreArchivo(info,ext){
    const base=[limpiarNombre(info.nombre)||"Archivo", limpiarNombre(info.actividad)].filter(Boolean).join(" - ");
    return base+(ext?"."+ext:"");
  }
  function clasificar(url){
    let u; try{ u=new URL(url, location.href); }catch(e){ return {tipo:"enlace"}; }
    if(!/^https?:$/.test(u.protocol)) return {tipo:"enlace"};
    if(/(^|\.)drive\.google\.com$/.test(u.hostname)){
      const m=u.pathname.match(/\/file\/d\/([\w-]+)/); const id=m?m[1]:(u.pathname==="/open"||u.pathname==="/uc"?u.searchParams.get("id"):null);
      if(id) return {tipo:"drive",id};
      return {tipo:"enlace"};
    }
    let path=u.pathname; try{ path=decodeURIComponent(path); }catch(e){}
    const m=path.match(/\.([a-z0-9]{2,5})$/i); const ext=m?m[1].toLowerCase():"";
    if(ext==="pdf") return {tipo:"pdf",ext};
    if(EXT_AUDIO.includes(ext)) return {tipo:"audio",ext};
    if(EXT_VIDEO.includes(ext)) return {tipo:"video",ext};
    if(EXT_IMG.includes(ext)) return {tipo:"imagen",ext};
    if(EXT_DESCARGA.includes(ext)) return {tipo:"archivo",ext};
    return {tipo:"enlace"};
  }
  let toastT=null;
  function aviso(t){
    let d=document.getElementById("vaToast"); if(!d){ d=document.createElement("div"); d.id="vaToast"; d.setAttribute("role","status"); document.body.appendChild(d); }
    d.textContent=t; d.style.display="block"; clearTimeout(toastT); toastT=setTimeout(()=>{ d.style.display="none"; },3200);
  }
  function guardarBlob(blob,nombre){
    const url=URL.createObjectURL(blob), a=document.createElement("a");
    a.href=url; a.download=nombre; a.rel="noopener"; a.style.display="none";
    document.body.appendChild(a); a.click();
    setTimeout(()=>{ a.remove(); URL.revokeObjectURL(url); },4000);
  }

  /* ---------- descarga ---------- */
  async function descargar(info,cl,blobListo){
    const base=cl.ext||"";
    try{
      let blob=blobListo, autor="";
      if(!blob){
        aviso("Descargando…");
        const r=await fetch(info.url,{mode:"cors",credentials:"omit"});
        if(!r.ok) throw new Error("http "+r.status);
        blob=await r.blob();
      }
      if(cl.tipo==="pdf"&&window.TPHLineas&&window.TPHLineas.exportar){
        aviso("Preparando tu PDF…");
        try{ const nuevo=await window.TPHLineas.exportar(blob); if(nuevo!==blob){ blob=nuevo; autor=window.TPHLineas.quien(); } }catch(e){ console.warn(e); window.alert("No se pudieron agregar tus marcas; se descargará el PDF original."); }
      }
      const ext=base||MIME_EXT[(blob.type||"").split(";")[0]]||"";
      guardarBlob(blob,nombreArchivo(autor?{nombre:info.nombre,actividad:[info.actividad,autor].filter(Boolean).join(" - ")}:info,ext));
      aviso("Descarga lista");
    }catch(e){
      // El servidor no deja descargarlo desde la página: se abre el enlace y el navegador decide (descargar o mostrar)
      const dest=cl.tipo==="drive"?("https://drive.google.com/uc?export=download&id="+cl.id):info.url;
      window.open(dest,"_blank","noopener");
      aviso("Se abrió el enlace; guárdalo desde ahí");
    }
  }

  /* ---------- PDF.js ---------- */
  let pdfProm=null;
  function cargarPdfJs(){
    if(window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    if(pdfProm) return pdfProm;
    pdfProm=new Promise((ok,fail)=>{
      const s=document.createElement("script"); s.src=PDFJS_JS;
      s.onload=()=>{ if(window.pdfjsLib){ window.pdfjsLib.GlobalWorkerOptions.workerSrc=PDFJS_WORKER; ok(window.pdfjsLib); } else { pdfProm=null; fail(new Error("pdfjs")); } };
      s.onerror=()=>{ pdfProm=null; fail(new Error("pdfjs")); };
      document.head.appendChild(s);
    });
    return pdfProm;
  }

  /* ---------- ventana ---------- */
  let abierta=null;   // {limpiar:fn}
  function cerrar(){
    const o=document.getElementById("vaOverlay"); if(!o) return;
    document.removeEventListener("keydown",onKey,true);
    if(abierta&&abierta.limpiar){ try{ abierta.limpiar(); }catch(e){} }
    abierta=null;
    o.classList.remove("in"); setTimeout(()=>o.remove(),180);
  }
  function onKey(e){ if(e.key==="Escape"){ e.stopPropagation(); cerrar(); } }

  function crearVentana(info,cl){
    cerrar(); const viejo=document.getElementById("vaOverlay"); if(viejo) viejo.remove();
    const o=document.createElement("div"); o.id="vaOverlay"; o.setAttribute("role","dialog"); o.setAttribute("aria-modal","true");
    const nom=limpiarNombre(info.nombre)||"Archivo", act=limpiarNombre(info.actividad);
    o.setAttribute("aria-label",nom+(act?" - "+act:""));
    o.innerHTML='<div class="va-bar"><div class="va-title"></div>'
      +'<button type="button" class="va-btn" data-va="dl" aria-label="Descargar">'+SVG.dl+'Descargar</button>'
      +'<button type="button" class="va-btn va-ico va-x" data-va="x" aria-label="Cerrar"></button></div>'
      +'<div class="va-body"></div>';
    const t=o.querySelector(".va-title"); t.textContent=nom; if(act){ const s=document.createElement("small"); s.textContent=act; t.appendChild(s); }
    document.body.appendChild(o);
    requestAnimationFrame(()=>requestAnimationFrame(()=>o.classList.add("in")));
    document.addEventListener("keydown",onKey,true);
    o.querySelector('[data-va="x"]').onclick=cerrar;
    const ctx={info,cl,blob:null,body:o.querySelector(".va-body")};
    o.querySelector('[data-va="dl"]').onclick=()=>descargar(info,cl,ctx.blob);
    abierta={limpiar:null};
    return ctx;
  }
  function mensaje(ctx,texto,conAbrir){
    ctx.body.innerHTML='<div class="va-center"><div class="va-msg"></div></div>';
    ctx.body.querySelector(".va-msg").textContent=texto;
    if(conAbrir){
      const b=document.createElement("button"); b.type="button"; b.className="va-btn"; b.textContent="Abrir en otra pestaña";
      b.onclick=()=>window.open(ctx.info.url,"_blank","noopener");
      ctx.body.querySelector(".va-center").appendChild(b);
    }
  }
  function cargando(ctx){ ctx.body.innerHTML='<div class="va-center"><div class="va-spin" role="progressbar" aria-label="Cargando"></div></div>'; }

  /* ---------- visor PDF ---------- */
  async function verPdf(ctx){
    cargando(ctx);
    let doc;
    try{
      const [lib,r]=await Promise.all([cargarPdfJs(), fetch(ctx.info.url,{mode:"cors",credentials:"omit"}).then(x=>{ if(!x.ok) throw new Error("http"); return x.arrayBuffer(); })]);
      ctx.blob=new Blob([r],{type:"application/pdf"});
      doc=await lib.getDocument({data:new Uint8Array(r.slice(0))}).promise;
    }catch(e){
      mensaje(ctx,"No se pudo mostrar el PDF dentro de la página. Puedes descargarlo con el botón de arriba o abrirlo en otra pestaña.",true); return;
    }
    if(!document.getElementById("vaOverlay")) return;   // la cerraron mientras cargaba
    ctx.body.innerHTML='<div class="va-scroll"><div class="va-pages"></div></div>'
      +'<div class="va-foot"><span data-pg></span><div class="va-zoom"><button type="button" class="va-btn va-ico" data-z="-" aria-label="Alejar">'+SVG.minus+'</button><span data-zl></span>'
      +'<button type="button" class="va-btn va-ico" data-z="+" aria-label="Acercar">'+SVG.plus+'</button></div></div>';
    const scroll=ctx.body.querySelector(".va-scroll"), cont=ctx.body.querySelector(".va-pages"), lbl=ctx.body.querySelector("[data-pg]");
    const n=doc.numPages, ZOOMS=[0.6,0.8,1,1.25,1.5,2,3];
    let zi=2, gen=0, obs=null, ratio1=1.4142;
    const hechas=new Map();   // n° de página -> generación con la que se pintó
    function ancho(){ return Math.max(180,(scroll.clientWidth||360)-16)*ZOOMS[zi]; }
    async function pintar(i,g){
      if(hechas.get(i)===g) return;
      const pg=await doc.getPage(i); if(g!==gen||!cont.isConnected) return;
      const w=ancho(), h=w*ratio1, vp0=pg.getViewport({scale:1}), vp=pg.getViewport({scale:Math.min(w/vp0.width,h/vp0.height)});
      let dpr=Math.min(window.devicePixelRatio||1,2); while(vp.width*vp.height*dpr*dpr>16e6 && dpr>1) dpr-=.25;
      const cv=document.createElement("canvas"); cv.width=Math.floor(vp.width*dpr); cv.height=Math.floor(vp.height*dpr);
      const caja=cont.children[i-1]; cv.style.width=vp.width+"px"; cv.style.height=vp.height+"px"; caja.style.width=vp.width+"px"; caja.style.height=vp.height+"px";
      try{ await pg.render({canvasContext:cv.getContext("2d"),viewport:vp,transform:dpr!==1?[dpr,0,0,dpr,0,0]:null}).promise; }catch(e){ return; }
      if(g!==gen||!cont.isConnected) return;
      caja.replaceChildren(cv); hechas.set(i,g);
      if(window.TPHLineas) window.TPHLineas.pagina(pg,vp,caja).catch(e=>console.warn(e));
    }
    function armar(){
      gen++; hechas.clear(); if(obs) obs.disconnect();
      cont.replaceChildren();
      const w=ancho();
      for(let i=1;i<=n;i++){ const d=document.createElement("div"); d.className="va-pg"; d.dataset.n=i; d.style.width=w+"px"; d.style.height=(w*ratio1)+"px"; cont.appendChild(d); }
      obs=new IntersectionObserver(es=>{ es.forEach(e=>{ if(e.isIntersecting) pintar(+e.target.dataset.n,gen); }); },{root:scroll,rootMargin:"700px 0px"});
      Array.from(cont.children).forEach(c=>obs.observe(c));
      actualizarEtiqueta();
      ctx.body.querySelector("[data-zl]").textContent=Math.round(ZOOMS[zi]*100)+"%";
      ctx.body.querySelector('[data-z="-"]').disabled=zi===0;
      ctx.body.querySelector('[data-z="+"]').disabled=zi===ZOOMS.length-1;
    }
    function actualizarEtiqueta(){
      const mitad=scroll.getBoundingClientRect().top+scroll.clientHeight/3; let act=1;
      for(const c of cont.children){ if(c.getBoundingClientRect().top<=mitad) act=+c.dataset.n; else break; }
      lbl.textContent="Página "+act+" de "+n;
    }
    try{ const p1=await doc.getPage(1), v=p1.getViewport({scale:1}); ratio1=v.height/v.width; }catch(e){}
    armar();
    if(window.TPHLineas) window.TPHLineas.iniciar(doc,cont,ctx.body.querySelector(".va-foot"),ctx.info.actividad);
    scroll.addEventListener("scroll",actualizarEtiqueta,{passive:true});
    ctx.body.querySelectorAll("[data-z]").forEach(b=>b.onclick=()=>{
      const nz=Math.max(0,Math.min(ZOOMS.length-1,zi+(b.dataset.z==="+"?1:-1))); if(nz===zi) return;
      const f=scroll.scrollHeight?scroll.scrollTop/scroll.scrollHeight:0; zi=nz; armar(); scroll.scrollTop=f*scroll.scrollHeight;
    });
    // Ctrl + rueda (o pellizco en el panel táctil): zoom solo del documento, no de toda la página
    let giro=0;
    ctx.body.closest("#vaOverlay").addEventListener("wheel",e=>{
      if(!e.ctrlKey&&!e.metaKey) return;
      e.preventDefault(); giro+=e.deltaMode?e.deltaY*40:e.deltaY;
      if(Math.abs(giro)<50) return;
      const b=ctx.body.querySelector('[data-z="'+(giro<0?"+":"-")+'"]'); giro=0; if(b) b.click();
    },{passive:false});
    abierta.limpiar=()=>{ gen++; if(obs) obs.disconnect(); try{ doc.destroy(); }catch(e){} };
  }

  /* ---------- audio / video / imagen / Drive ---------- */
  function verAudio(ctx){
    ctx.body.innerHTML='<div class="va-center"><div class="va-disc">'+SVG.note+'</div><audio controls preload="auto" playsinline></audio></div>';
    const a=ctx.body.querySelector("audio"); a.src=ctx.info.url;
    a.addEventListener("error",()=>mensaje(ctx,"No se pudo reproducir este audio aquí. Puedes descargarlo o abrirlo en otra pestaña.",true));
    a.play().catch(()=>{});
    abierta.limpiar=()=>{ try{ a.pause(); a.removeAttribute("src"); a.load(); }catch(e){} };
  }
  function verVideo(ctx){
    ctx.body.innerHTML='<div class="va-center"><video controls playsinline preload="auto"></video></div>';
    const v=ctx.body.querySelector("video"); v.src=ctx.info.url;
    v.addEventListener("error",()=>mensaje(ctx,"No se pudo reproducir este video aquí. Puedes descargarlo o abrirlo en otra pestaña.",true));
    v.play().catch(()=>{});
    abierta.limpiar=()=>{ try{ v.pause(); v.removeAttribute("src"); v.load(); }catch(e){} };
  }
  function verImagen(ctx){
    ctx.body.innerHTML='<div class="va-center"><img alt=""></div>';
    const im=ctx.body.querySelector("img"); im.alt=ctx.info.nombre||"";
    im.addEventListener("error",()=>mensaje(ctx,"No se pudo cargar la imagen.",true));
    im.src=ctx.info.url;
  }
  function verDrive(ctx){
    ctx.body.innerHTML='<iframe class="va-frame" allow="autoplay; fullscreen" title="Vista previa"></iframe>';
    ctx.body.querySelector("iframe").src="https://drive.google.com/file/d/"+encodeURIComponent(ctx.cl.id)+"/preview";
  }

  /* ---------- punto de entrada ---------- */
  function abrir(info,cl){
    if(cl.tipo==="archivo"){ descargar(info,cl,null); return; }   // sin vista previa posible: se descarga ya con su nombre
    const ctx=crearVentana(info,cl);
    if(cl.tipo==="pdf") verPdf(ctx);
    else if(cl.tipo==="audio") verAudio(ctx);
    else if(cl.tipo==="video") verVideo(ctx);
    else if(cl.tipo==="imagen") verImagen(ctx);
    else if(cl.tipo==="drive") verDrive(ctx);
  }
  window.TPHVisor={abrir:(url,nombre,actividad)=>{ const cl=clasificar(url); if(cl.tipo==="enlace"){ window.open(url,"_blank","noopener"); return; } abrir({url,nombre,actividad},cl); }};

  document.addEventListener("click",e=>{
    const a=e.target&&e.target.closest?e.target.closest("a[data-visor]"):null; if(!a) return;
    if(e.defaultPrevented||e.button>0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey) return;
    const url=a.getAttribute("href")||""; const cl=clasificar(url);
    if(cl.tipo==="enlace") return;   // páginas web y demás: comportamiento normal del enlace
    e.preventDefault();
    abrir({url:a.href,nombre:a.dataset.nombre||a.textContent,actividad:a.dataset.act||""},cl);
  },true);
})();
