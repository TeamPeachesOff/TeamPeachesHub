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
 * Para quitarlo: borra la línea <script src="app/js/visor-archivos.js..."> de index.html (los botones vuelven a ser enlaces normales). */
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
  #vaOverlay .va-btn.va-sec2{background:rgba(255,255,255,.12);box-shadow:none;}
  @media (max-width:560px){#vaOverlay .va-sec2 span{display:none;}#vaOverlay .va-btn.va-sec2{padding:0;width:38px;}}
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

  /* encabezado: reproductor en la esquina, nombre al centro, Guardar y cerrar a la derecha */
  #vaOverlay .va-bar{display:grid;grid-template-columns:minmax(max-content,1fr) minmax(0,auto) minmax(max-content,1fr);}
  #vaOverlay .va-bar .va-mp{grid-area:1/1;justify-self:start;}
  #vaOverlay .va-title{grid-area:1/2;text-align:center;}
  #vaOverlay .va-acc{grid-area:1/3;justify-self:end;display:flex;gap:10px;}
  #vaMenu{position:absolute;right:10px;z-index:6;width:250px;padding:6px;border-radius:16px;background:#2d1a3d;border:1px solid rgba(255,143,177,.25);box-shadow:0 16px 40px rgba(0,0,0,.55);}
  #vaMenu button{display:block;width:100%;min-height:42px;padding:8px 12px;border:0;border-radius:10px;background:none;color:#fff;font-family:inherit;font-size:13.5px;font-weight:700;line-height:1.3;text-align:left;cursor:pointer;}
  #vaMenu button:hover,#vaMenu button:focus-visible{background:rgba(239,8,112,.22);}
  #vaMenu button:disabled{opacity:.4;cursor:default;background:none;}
  #vaMenu small{display:block;font-weight:600;font-size:11.5px;color:#d9b9ca;}
  #vaOverlay .va-body{isolation:isolate;}
  #vaOverlay .va-carg{animation:vaLate .7s ease-in-out infinite alternate;}
  @keyframes vaLate{to{opacity:.35;}}
  /* ---- mini reproductor (solo audio) en el encabezado del script ---- */
  #vaOverlay .va-mp{flex:none;position:relative;display:none;align-items:center;gap:8px;height:42px;padding:2px 10px 2px 2px;border-radius:14px;background:rgba(255,255,255,.08);cursor:pointer;-webkit-tap-highlight-color:transparent;}
  #vaOverlay .va-mp.on{display:flex;}
  #vaOverlay .va-mp:active{transform:scale(.97);}
  #vaOverlay .va-mp-th{position:relative;flex:none;width:38px;height:38px;border-radius:11px;overflow:hidden;background:linear-gradient(135deg,#EF0870,#7b2ff7);display:grid;place-items:center;}
  #vaOverlay .va-mp-th img,#vaOverlay .va-mpc-img img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;}
  #vaOverlay img.yt{transform:scale(1.34);}
  #vaOverlay .va-mp-th svg.n,#vaOverlay .va-mpc-img svg.n{width:46%;height:46%;fill:none;stroke:#fff;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;opacity:.9;}
  #vaOverlay .va-mp-bar{position:absolute;left:0;bottom:0;height:3px;width:0;background:#fff;box-shadow:0 0 6px #EF0870;}
  #vaOverlay .va-mp-play{flex:none;width:30px;height:30px;border:none;border-radius:50%;background:linear-gradient(135deg,#EF0870,#ff4f98);display:grid;place-items:center;padding:0;cursor:pointer;box-shadow:0 3px 10px rgba(239,8,112,.45);}
  #vaOverlay .va-mp-play svg{width:14px;height:14px;fill:#fff;stroke:none;}
  #vaOverlay .va-mp-n{position:absolute;z-index:2;top:-5px;left:-5px;min-width:17px;height:17px;padding:0 4px;border-radius:9px;background:#fff;color:#EF0870;font-size:10px;font-weight:900;display:none;place-items:center;box-shadow:0 1px 4px rgba(0,0,0,.4);}
  #vaOverlay .va-mp.multi .va-mp-n{display:grid;}
  #vaMpCard{position:absolute;left:0;right:0;z-index:5;padding:10px 14px 10px;background:linear-gradient(180deg,#34194a,#241431);border-bottom:1px solid rgba(255,143,177,.25);border-radius:0 0 20px 20px;box-shadow:0 22px 44px rgba(0,0,0,.6);opacity:0;pointer-events:none;transform:scale(.12);transition:transform .34s cubic-bezier(.2,1.25,.35,1),opacity .18s ease;}
  #vaMpCard.open{opacity:1;pointer-events:auto;transform:scale(1);}
  .va-mpc-in{max-width:460px;margin:0 auto;display:flex;flex-direction:column;gap:4px;}
  #vaMpCard .va-mpc-top{display:flex;align-items:center;gap:12px;}
  #vaMpCard .va-mpc-row{position:relative;display:flex;align-items:center;justify-content:center;min-height:50px;}
  #vaMpCard .va-mpc-img{position:relative;flex:none;width:74px;aspect-ratio:1;border-radius:18px;overflow:hidden;background:linear-gradient(135deg,#EF0870,#7b2ff7);display:grid;place-items:center;box-shadow:0 6px 16px rgba(0,0,0,.5);}
  #vaMpCard .va-mpc-tt{flex:1;text-align:left;min-width:0;}
  #vaMpCard .va-mpc-tt b{display:block;font-size:15px;font-weight:800;line-height:1.25;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
  #vaMpCard .va-mpc-tt small{display:block;margin-top:2px;font-size:12px;font-weight:600;color:#d9b9ca;}
  #vaMpCard .va-mpc-seek{width:100%;display:flex;align-items:center;gap:10px;font-size:11.5px;font-weight:700;color:#e7cfdb;font-variant-numeric:tabular-nums;}
  #vaMpCard .va-mpc-seek span{flex:none;min-width:36px;}
  #vaMpCard .va-mpc-seek span:last-child{text-align:right;}
  #vaMpCard input[type=range]{--p:0%;flex:1;min-width:0;height:24px;margin:0;background:none;-webkit-appearance:none;appearance:none;touch-action:none;cursor:pointer;}
  #vaMpCard input[type=range]::-webkit-slider-runnable-track{height:6px;border-radius:3px;background:linear-gradient(90deg,#EF0870 var(--p),rgba(255,255,255,.18) var(--p));}
  #vaMpCard input[type=range]::-moz-range-track{height:6px;border-radius:3px;background:rgba(255,255,255,.18);}
  #vaMpCard input[type=range]::-moz-range-progress{height:6px;border-radius:3px;background:#EF0870;}
  #vaMpCard input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:18px;height:18px;margin-top:-6px;border-radius:50%;background:#fff;border:0;box-shadow:0 0 0 4px rgba(239,8,112,.35),0 2px 6px rgba(0,0,0,.5);}
  #vaMpCard input[type=range]::-moz-range-thumb{width:18px;height:18px;border-radius:50%;background:#fff;border:0;box-shadow:0 0 0 4px rgba(239,8,112,.35);}
  #vaMpCard input[type=range]:focus-visible{outline:2px solid #ff8fb1;outline-offset:2px;border-radius:6px;}
  #vaMpCard .va-mpc-ctl{display:flex;align-items:center;justify-content:center;gap:16px;}
  #vaMpCard .va-mpc-ctl button{border:none;background:none;color:#fff;width:40px;height:40px;border-radius:50%;display:grid;place-items:center;padding:0;cursor:pointer;}
  #vaMpCard .va-mpc-ctl button:active{transform:scale(.92);}
  #vaMpCard .va-mpc-ctl button:disabled{opacity:.3;cursor:default;}
  #vaMpCard .va-mpc-ctl svg{width:22px;height:22px;fill:#fff;}
  #vaMpCard .va-mpc-ctl button.pl{width:48px;height:48px;background:linear-gradient(135deg,#EF0870,#ff4f98);box-shadow:0 8px 22px rgba(239,8,112,.5);}
  #vaMpCard .va-mpc-ctl button.pl svg{width:24px;height:24px;}
  #vaMpCard .va-mpc-q{position:absolute;left:0;top:50%;transform:translateY(-50%);max-width:34%;display:none;gap:5px;overflow-x:auto;scrollbar-width:none;padding:2px;}
  #vaMpCard.multi .va-mpc-q{display:flex;}
  #vaMpCard .va-mpc-q button{flex:none;position:relative;width:26px;height:26px;border-radius:8px;border:2px solid transparent;overflow:hidden;padding:0;background:linear-gradient(135deg,#EF0870,#7b2ff7);cursor:pointer;opacity:.6;}
  #vaMpCard .va-mpc-q button.on{border-color:#fff;opacity:1;}
  #vaMpCard .va-mpc-q img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;}
  @media (max-width:480px){#vaOverlay .va-btn[data-va="dl"] span{display:none;}#vaOverlay .va-btn[data-va="dl"]{padding:0;width:38px;}}
  #vaMpCard .va-vol{position:absolute;right:0;top:50%;transform:translateY(-50%);z-index:2;display:flex;align-items:center;justify-content:flex-end;height:40px;width:40px;border-radius:20px;overflow:hidden;transition:width .28s cubic-bezier(.3,1.3,.5,1),background .2s;}
  #vaMpCard .va-vol.abierto{width:150px;background:#452660;box-shadow:0 6px 18px rgba(0,0,0,.4);}
  #vaMpCard .va-vol input[type=range]{flex:none;width:96px;margin-right:4px;opacity:0;visibility:hidden;transition:opacity .2s,visibility .2s;}
  #vaMpCard .va-vol.abierto input[type=range]{opacity:1;visibility:visible;}
  #vaMpCard .va-vol button{flex:none;width:40px;height:40px;border:0;background:none;padding:0;display:grid;place-items:center;cursor:pointer;}
  #vaMpCard .va-vol svg{width:22px;height:22px;fill:none;stroke:#fff;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;}
  @media (max-width:420px){#vaMpCard .va-vol.abierto{width:122px;}#vaMpCard .va-vol input[type=range]{width:68px;}}
  @media (prefers-reduced-motion:reduce){#vaMpCard .va-vol{transition:none;}}
  @media (min-width:700px){#vaMpCard{right:auto;width:489px;border-right:1px solid rgba(255,143,177,.25);border-radius:0 0 20px 0;}}
  @media (prefers-reduced-motion:reduce){#vaMpCard{transition:opacity .15s ease;transform:none;}}
  @media (prefers-reduced-motion:reduce){#vaOverlay{transition:none;}#vaOverlay .va-spin{animation:none;}}
  `;
  document.head.appendChild(st);

  /* ---------- utilidades ---------- */
  const SVG={
    dl:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7.5 10.8 12 15.3l4.5-4.5M5 19.5h14"/></svg>',
    pr:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 9V4h10v5M7 17H5a1 1 0 0 1-1-1v-5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v5a1 1 0 0 1-1 1h-2"/><path d="M7 14h10v6H7z"/></svg>',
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
  async function descargar(info,cl,blobListo,original){
    const base=cl.ext||"";
    try{
      let blob=blobListo, autor="";
      if(!blob){
        aviso("Descargando…");
        const r=await fetch(info.url,{mode:"cors",credentials:"omit"});
        if(!r.ok) throw new Error("http "+r.status);
        blob=await r.blob();
      }
      if(!original&&cl.tipo==="pdf"&&window.TPHLineas&&window.TPHLineas.exportar){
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

  /* ---------- versión imprimible (fondo blanco, sin marcas) ---------- */
  async function descargarImprimible(info,cl,blobListo,boton,conNotas){
    if(boton.disabled) return; boton.disabled=true;
    try{
      let blob=blobListo;
      if(!blob){
        aviso("Descargando…");
        const r=await fetch(info.url,{mode:"cors",credentials:"omit"});
        if(!r.ok) throw new Error("http "+r.status);
        blob=await r.blob();
      }
      let autor="";
      if(conNotas){ aviso("Agregando tus anotaciones…"); const n=await window.TPHLineas.exportar(blob); if(n!==blob){ blob=n; autor=window.TPHLineas.quien(); } }
      const imp=await window.TPHLineas.imprimible(blob,(n,t)=>aviso("Preparando versión imprimible… "+n+" de "+t));
      guardarBlob(imp,nombreArchivo({nombre:info.nombre,actividad:[info.actividad,autor,"imprimible"].filter(Boolean).join(" - ")},"pdf"));
      aviso("Versión imprimible lista");
    }catch(e){ console.warn(e); window.alert("No se pudo preparar la versión imprimible. Puedes descargar el original desde Guardar."); }
    boton.disabled=false;
  }

  /* ---------- menú Guardar ---------- */
  function cerrarMenu(){ const m=document.getElementById("vaMenu"); if(!m) return false; document.removeEventListener("pointerdown",m.fuera,true); m.remove(); return true; }
  function menuGuardar(ctx,boton){
    if(cerrarMenu()) return;
    const {info,cl}=ctx, o=document.getElementById("vaOverlay"), m=document.createElement("div"); m.id="vaMenu";
    const yo=(window.TPHLineas&&window.TPHLineas.quien())||"", falta="Elige tu nombre en «Resaltar mis líneas»";
    function pinta(items){
      m.innerHTML="";
      items.forEach(([texto,nota,fn,no])=>{ const b=document.createElement("button"); b.type="button"; b.textContent=texto; b.disabled=!!no;
        if(nota){ const s=document.createElement("small"); s.textContent=nota; b.appendChild(s); }
        b.onclick=fn; m.appendChild(b); });
    }
    const imprimir=con=>{ cerrarMenu(); descargarImprimible(info,cl,ctx.blob,boton,con); };
    pinta([
      ["Descargar original","El PDF tal como se subió",()=>{ cerrarMenu(); descargar(info,cl,ctx.blob,true); }],
      ["Descargar mi script",yo?"Con las marcas de "+yo:falta,()=>{ cerrarMenu(); descargar(info,cl,ctx.blob); },!yo],
      ["Descargar para imprimir","Fondo blanco",()=>pinta([
        ["Sin anotaciones","Solo el script",()=>imprimir(false)],
        ["Con anotaciones",yo?"Con las marcas de "+yo:falta,()=>imprimir(true),!yo]])]
    ]);
    m.style.top=(o.querySelector(".va-bar").offsetHeight+4)+"px";
    m.fuera=e=>{ if(!m.contains(e.target)&&!boton.contains(e.target)) cerrarMenu(); };
    document.addEventListener("pointerdown",m.fuera,true);
    o.appendChild(m);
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
  function onKey(e){ if(e.key==="Escape"){ e.stopPropagation(); if(cerrarMenu()) return; if(abierta&&abierta.mini&&abierta.mini.abierto()){ abierta.mini.cerrarTarjeta(); return; } cerrar(); } }

  function crearVentana(info,cl){
    cerrar(); const viejo=document.getElementById("vaOverlay"); if(viejo) viejo.remove();
    const o=document.createElement("div"); o.id="vaOverlay"; o.setAttribute("role","dialog"); o.setAttribute("aria-modal","true");
    const nom=limpiarNombre(info.nombre)||"Archivo", act=limpiarNombre(info.actividad);
    o.setAttribute("aria-label",nom+(act?" - "+act:""));
    o.innerHTML='<div class="va-bar"><div class="va-title"></div>'
      +'<div class="va-acc"><button type="button" class="va-btn" data-va="dl" aria-label="Guardar">'+SVG.dl+'<span>Guardar</span></button>'
      +'<button type="button" class="va-btn va-ico va-x" data-va="x" aria-label="Cerrar"></button></div></div>'
      +'<div class="va-body"></div>';
    const t=o.querySelector(".va-title"); t.textContent=act||nom;
    document.body.appendChild(o);
    requestAnimationFrame(()=>requestAnimationFrame(()=>o.classList.add("in")));
    document.addEventListener("keydown",onKey,true);
    o.querySelector('[data-va="x"]').onclick=cerrar;
    const ctx={info,cl,blob:null,body:o.querySelector(".va-body")};
    const g=o.querySelector('[data-va="dl"]'); g.onclick=()=>cl.tipo==="pdf"?menuGuardar(ctx,g):descargar(info,cl,ctx.blob);
    abierta={limpiar:null,mini:null};
    if(cl.tipo==="pdf"){ try{ abierta.mini=montarMini(ctx,info.actividad); ctx.mini=abierta.mini; }catch(e){ console.warn("mini reproductor",e); } }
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
      doc=await lib.getDocument({data:new Uint8Array(r.slice(0)), isEvalSupported:false}).promise;
    }catch(e){
      mensaje(ctx,"No se pudo mostrar el PDF dentro de la página. Puedes descargarlo con el botón de arriba o abrirlo en otra pestaña.",true); return;
    }
    if(!document.getElementById("vaOverlay")) return;   // la cerraron mientras cargaba
    if(ctx.mini) enlacesDelPdf(doc).then(u=>{ if(document.getElementById("vaOverlay")) ctx.mini.agregar(u); });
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


  /* ---------- mini reproductor del encabezado (solo audio; nunca Smule ni BandLab) ---------- */
  const MP_IC={
    play:'<svg viewBox="0 0 24 24"><path d="M8 5.2v13.6a1 1 0 0 0 1.5.86l11-6.8a1 1 0 0 0 0-1.72l-11-6.8A1 1 0 0 0 8 5.2z"/></svg>',
    pause:'<svg viewBox="0 0 24 24"><rect x="6" y="5" width="4.2" height="14" rx="1.2"/><rect x="13.8" y="5" width="4.2" height="14" rx="1.2"/></svg>',
    prev:'<svg viewBox="0 0 24 24"><path d="M6 5h2.4v14H6zM20 5.6v12.8a.8.8 0 0 1-1.2.7L9.6 12.7a.8.8 0 0 1 0-1.4l9.2-5.4A.8.8 0 0 1 20 5.6z"/></svg>',
    next:'<svg viewBox="0 0 24 24"><path d="M15.6 5H18v14h-2.4zM4 5.6v12.8a.8.8 0 0 0 1.2.7l9.2-5.4a.8.8 0 0 0 0-1.4L5.2 5A.8.8 0 0 0 4 5.6z"/></svg>'
  };
  /* Devuelve {t:"yt"|"audio", ...} o null. Smule, BandLab y cualquier otra cosa que no sea audio/video se descartan. */
  function medioDe(url){
    const u=String(url||"").trim(); if(!/^https?:\/\//i.test(u)) return null;
    if(/smule\.com|bandlab\.com/i.test(u)) return null;
    if(/\.(mp3|m4a|aac|wav|ogg|oga|opus|flac|weba|mp4|webm|mov|m4v)(\?|#|$)/i.test(u)) return {t:"audio",key:u,src:u};
    let p; try{ p=new URL(u); }catch(_){ return null; }
    const h=p.hostname.toLowerCase().replace(/^www\.|^m\./,""); let id=null;
    if(h==="youtu.be") id=p.pathname.split("/").filter(Boolean)[0];
    else if(h==="youtube.com"||h==="youtube-nocookie.com") id=p.searchParams.get("v")||(p.pathname.match(/\/(?:embed|shorts|live)\/([\w-]{11})(?:\/|$)/)||[])[1];
    if(id&&/^[\w-]{11}$/.test(id)) return {t:"yt",key:"yt:"+id,id,src:"https://www.youtube.com/watch?v="+id};
    return null;
  }
  /* Enlaces de la actividad (botones, forms, unirse…) a partir de su título; DB es global de index.html */
  function enlacesActividad(titulo){
    const out=[]; let act=null;
    try{ if(titulo&&typeof DB!=="undefined"&&DB&&Array.isArray(DB.actividades)) act=DB.actividades.find(a=>a&&String(a.titulo||"").trim()===String(titulo).trim()); }catch(_){}
    if(!act) return {urls:out,img:""};
    ["linkScript","linkUnirse","linkForms"].forEach(k=>{ if(act[k]) out.push(String(act[k])); });
    try{ const b=typeof act.botonesPersonalizados==="string"?JSON.parse(act.botonesPersonalizados||"[]"):act.botonesPersonalizados; (Array.isArray(b)?b:[]).forEach(x=>{ if(x&&x.url) out.push(String(x.url)); }); }catch(_){}
    return {urls:out,img:act.imagenUrl?String(act.imagenUrl):""};
  }
  async function enlacesDelPdf(doc){
    const out=[];
    try{ for(let i=1;i<=doc.numPages;i++){ const pg=await doc.getPage(i); (await pg.getAnnotations()).forEach(a=>{ if(a&&a.url) out.push(a.url); }); } }catch(_){}
    return out;
  }
  function fmtT(x){ x=Math.max(0,Math.floor(x||0)); const m=Math.floor(x/60), s=x%60; return m+":"+(s<10?"0":"")+s; }
  let ytApiProm=null;
  function cargarYT(){
    if(window.YT&&window.YT.Player) return Promise.resolve(window.YT);
    if(ytApiProm) return ytApiProm;
    ytApiProm=new Promise((ok,mal)=>{
      const prev=window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady=()=>{ try{ if(prev) prev(); }catch(_){} ok(window.YT); };
      const sc=document.createElement("script"); sc.src="https://www.youtube.com/iframe_api"; sc.async=true; sc.onerror=()=>{ ytApiProm=null; mal(new Error("yt")); };
      document.head.appendChild(sc);
      setTimeout(()=>{ if(!(window.YT&&window.YT.Player)){ ytApiProm=null; mal(new Error("yt-timeout")); } },12000);
    });
    return ytApiProm;
  }

  function montarMini(ctx,actTitulo){
    const o=document.getElementById("vaOverlay"), bar=o.querySelector(".va-bar"), titulo=o.querySelector(".va-title");
    const mini=document.createElement("div"); mini.className="va-mp"; mini.setAttribute("role","button"); mini.tabIndex=0; mini.setAttribute("aria-label","Reproductor de la canción de esta actividad");
    mini.innerHTML='<span class="va-mp-n"></span><div class="va-mp-th"><span class="va-mp-bar"></span></div><button type="button" class="va-mp-play" aria-label="Reproducir"></button>';
    titulo.after(mini);
    const card=document.createElement("div"); card.id="vaMpCard"; card.setAttribute("role","dialog"); card.setAttribute("aria-label","Reproductor");
    card.innerHTML='<div class="va-mpc-in"><div class="va-mpc-top"><div class="va-mpc-img"></div><div class="va-mpc-tt"><b></b><small></small></div></div>'
      +'<div class="va-mpc-seek"><span data-t="c">0:00</span><input type="range" min="0" max="1000" value="0" step="1" aria-label="Progreso del audio"><span data-t="d">0:00</span></div>'
      +'<div class="va-mpc-row"><div class="va-mpc-q"></div><div class="va-mpc-ctl"><button type="button" data-c="prev" aria-label="Anterior">'+MP_IC.prev+'</button><button type="button" class="pl" data-c="play" aria-label="Reproducir">'+MP_IC.play+'</button><button type="button" data-c="next" aria-label="Siguiente">'+MP_IC.next+'</button></div><div class="va-vol"><input type="range" min="0" max="100" value="100" aria-label="Volumen"><button type="button" aria-label="Volumen" aria-expanded="false"></button></div></div></div>';
    o.appendChild(card);
    const yt=document.createElement("div"); yt.style.cssText="position:fixed;left:-9999px;top:0;width:240px;height:135px;pointer-events:none;"; yt.innerHTML='<div></div>'; o.appendChild(yt);

    const $=s=>card.querySelector(s);
    const thMini=mini.querySelector(".va-mp-th"), barMini=mini.querySelector(".va-mp-bar"), btnMini=mini.querySelector(".va-mp-play"), nMini=mini.querySelector(".va-mp-n");
    const imgBig=$(".va-mpc-img"), tt=$(".va-mpc-tt b"), sub=$(".va-mpc-tt small"), rng=$("input[type=range]"), tC=$('[data-t="c"]'), tD=$('[data-t="d"]'), cp=$('[data-c="play"]'), cprev=$('[data-c="prev"]'), cnext=$('[data-c="next"]'), q=$(".va-mpc-q");

    const items=[]; let idx=-1, playing=false, seeking=false, dur=0, cur=0, ytp=null, ytListo=false, ytPend=null, aud=null, timer=null, extraImg="";
    const titulosYT=new Map();
    /* volumen: el botón despliega el slider; se cierra al tocar otra parte o tras 3 s sin usarlo */
    const caja=$(".va-vol"), vb=caja.querySelector("button"), vr=caja.querySelector("input"); let vol=null, vt=0;
    function iconoVol(){ const v=vol===null?100:vol; vr.style.setProperty("--p",v+"%");
      vb.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/>'+(v===0?'<path d="M17 9l5 6M22 9l-5 6"/>':'<path d="M16.5 8.5a5 5 0 0 1 0 7"/>'+(v>50?'<path d="M19.5 5.5a9 9 0 0 1 0 13"/>':''))+'</svg>'; }
    function aplicaVol(){ if(vol===null) return;
      if(aud){ aud.volume=vol/100; aud.muted=vol===0; }
      try{ if(ytp&&ytp.setVolume){ ytp.setVolume(vol); vol===0?ytp.mute():ytp.unMute(); } }catch(_){} }
    function abreVol(si){ clearTimeout(vt); caja.classList.toggle("abierto",si); vb.setAttribute("aria-expanded",String(si)); if(si) vt=setTimeout(()=>abreVol(false),3000); }
    vb.onclick=()=>abreVol(!caja.classList.contains("abierto"));
    vr.oninput=()=>{ vol=+vr.value; iconoVol(); aplicaVol(); abreVol(true); };
    card.addEventListener("pointerdown",e=>{ if(!caja.contains(e.target)) abreVol(false); });
    iconoVol();
    function miniatura(it){ return it.t==="yt"?"https://i.ytimg.com/vi/"+it.id+"/hqdefault.jpg":""; }
    function ponerImg(cont,it,svgNota){
      cont.querySelectorAll("img").forEach(i=>i.remove());
      const url=miniatura(it)||(extraImg||"");
      if(!url) return;
      const im=document.createElement("img"); im.alt=""; im.decoding="async"; im.referrerPolicy="no-referrer"; if(it.t==="yt") im.className="yt";
      im.onerror=()=>im.remove(); im.src=url; cont.appendChild(im);
    }
    const NOTA=SVG.note.replace("<svg",'<svg class="n"');
    function nombreDe(it){ return it.titulo||titulosYT.get(it.key)||(it.t==="yt"?"Video de YouTube":decodeURIComponent((it.src.split("?")[0].split("/").pop())||"Audio")); }
    function pinta(){
      const it=items[idx]; if(!it) return;
      mini.classList.toggle("multi",items.length>1); card.classList.toggle("multi",items.length>1);
      nMini.textContent=items.length>1?String(items.length):"";
      thMini.querySelectorAll("img,svg.n").forEach(e=>e.remove()); thMini.insertAdjacentHTML("afterbegin",NOTA); ponerImg(thMini,it);
      imgBig.querySelectorAll("img,svg.n").forEach(e=>e.remove()); imgBig.insertAdjacentHTML("afterbegin",NOTA); ponerImg(imgBig,it);
      tt.textContent=nombreDe(it); sub.textContent=(it.t==="yt"?"YouTube":"Audio")+(items.length>1?" · "+(idx+1)+" de "+items.length:"");
      cprev.disabled=false; cnext.disabled=idx>=items.length-1;
      q.querySelectorAll("button").forEach((b,i)=>b.classList.toggle("on",i===idx));
      icono();
    }
    function icono(){
      const ic=playing?MP_IC.pause:MP_IC.play, lb=playing?"Pausar":"Reproducir";
      btnMini.innerHTML=ic; btnMini.setAttribute("aria-label",lb); cp.innerHTML=ic; cp.setAttribute("aria-label",lb);
    }
    function tiempo(){
      const f=dur>0?Math.min(1,cur/dur):0;
      barMini.style.width=(f*100)+"%"; tC.textContent=fmtT(cur); tD.textContent=dur>0?fmtT(dur):"0:00";
      if(!seeking){ rng.value=Math.round(f*1000); rng.style.setProperty("--p",(f*100)+"%"); }
    }
    function lee(){
      try{
        const it=items[idx]; if(!it) return;
        if(it.t==="yt"&&ytp&&ytListo&&ytp.getCurrentTime){ cur=ytp.getCurrentTime()||0; dur=ytp.getDuration()||0; }
        else if(it.t==="audio"&&aud){ cur=aud.currentTime||0; dur=isFinite(aud.duration)?aud.duration:0; }
      }catch(_){}
      tiempo();
    }
    function reloj(on){ clearInterval(timer); timer=on?setInterval(lee,250):null; }
    let cargando=false;
    function carga(si){ cargando=si; [btnMini,cp].forEach(b=>b.classList.toggle("va-carg",si)); }
    function enEstado(p){ carga(false); playing=p; aplicaVol(); icono(); reloj(p); if(!p) lee(); }
    function alTerminar(){ enEstado(false); if(idx<items.length-1) ir(idx+1,true); else { cur=0; tiempo(); } }

    function audioEl(){
      if(aud) return aud;
      aud=new Audio(); aud.preload="metadata"; aud.setAttribute("playsinline","");
      aud.addEventListener("play",()=>enEstado(true)); aud.addEventListener("pause",()=>{ if(items[idx]&&items[idx].t==="audio") enEstado(false); });
      aud.addEventListener("ended",alTerminar); aud.addEventListener("loadedmetadata",lee); aud.addEventListener("timeupdate",()=>{ if(!timer) lee(); });
      aud.addEventListener("error",()=>{ if(items[idx]&&items[idx].t==="audio"){ aviso("No se pudo reproducir este audio."); enEstado(false); } });
      return aud;
    }
    let ytProm=null;
    function ytEl(){ if(!ytProm) ytProm=crearYT().catch(e=>{ ytProm=null; ytp=null; throw e; }); return ytProm; }
    async function crearYT(){
      const lib=await cargarYT();
      return await new Promise((ok,mal)=>{
        try{
          ytp=new lib.Player(yt.firstChild,{width:240,height:135,playerVars:{playsinline:1,controls:0,disablekb:1,rel:0,fs:0,origin:location.origin},events:{
            onReady:()=>{ ytListo=true; ok(ytp); if(ytPend){ const f=ytPend; ytPend=null; f(); } },
            onStateChange:e=>{
              const S=lib.PlayerState; if(!items[idx]||items[idx].t!=="yt") return;
              if(e.data===S.PLAYING){ enEstado(true); lee(); try{ const d=ytp.getVideoData&&ytp.getVideoData(); if(d&&d.title&&!titulosYT.has(items[idx].key)){ titulosYT.set(items[idx].key,d.title); pinta(); } }catch(_){} }
              else if(e.data===S.PAUSED) enEstado(false);
              else if(e.data===S.ENDED) alTerminar();
              else if(e.data===S.CUED){ lee(); }
            },
            onError:()=>{ const it=items[idx]; if(it&&it.t==="yt") quitar(it.key); }
          }});
        }catch(e){ mal(e); }
      });
    }
    async function ir(i,auto){
      if(i<0||i>=items.length) return;
      idx=i; cur=0; dur=0; const it=items[i]; pinta(); tiempo(); carga(!!auto);
      try{ if(aud&&it.t!=="audio") aud.pause(); }catch(_){}
      try{ if(ytp&&ytListo&&it.t!=="yt") ytp.pauseVideo(); }catch(_){}
      if(it.t==="audio"){
        const a=audioEl(); a.src=it.src; try{ a.load(); }catch(_){}
        if(auto){ a.play().catch(()=>enEstado(false)); } else enEstado(false);
      }else{
        try{
          const p=await ytEl(); if(items[idx]!==it) return;
          const go=()=>{ try{ if(auto) p.loadVideoById(it.id); else p.cueVideoById(it.id); }catch(_){} };
          if(ytListo) go(); else ytPend=go;
          if(!auto) enEstado(false);
        }catch(_){ aviso("No se pudo cargar YouTube. Revisa tu conexión."); enEstado(false); }
      }
    }
    function alternar(){
      const it=items[idx]; if(!it) return;
      if(it.t==="audio"){ const a=audioEl(); if(!a.src) a.src=it.src; if(a.paused) a.play().catch(()=>aviso("No se pudo reproducir este audio.")); else a.pause(); }
      else if(ytp&&ytListo){ try{ if(playing) ytp.pauseVideo(); else { const es=ytp.getPlayerState?ytp.getPlayerState():-1; if(es===-1||es===5) ytp.loadVideoById(it.id); else ytp.playVideo(); } }catch(_){} }
      else { ir(idx,true); }
    }
    function buscar(frac){
      const it=items[idx]; if(!it||!(dur>0)) return; const t=frac*dur;
      try{ if(it.t==="audio"&&aud) aud.currentTime=t; else if(ytp&&ytListo) ytp.seekTo(t,true); }catch(_){}
      cur=t; tiempo();
    }
    function anterior(){ if(cur>3||idx===0){ buscar(0); } else ir(idx-1,playing); }

    /* tarjeta: abrir / cerrar */
    let abierto=false;
    function posicion(){ card.style.top=bar.offsetHeight+"px"; const r=mini.getBoundingClientRect(), w=o.getBoundingClientRect(); card.style.transformOrigin=Math.round(r.left+r.width/2-w.left)+"px 0"; }
    function fuera(e){ if(!abierto) return; if(card.contains(e.target)||mini.contains(e.target)) return; cerrarTarjeta(); }
    function abrirTarjeta(){ if(abierto) return; posicion(); abierto=true; card.classList.add("open"); mini.setAttribute("aria-expanded","true"); document.addEventListener("pointerdown",fuera,true); lee(); }
    function cerrarTarjeta(){ if(!abierto) return; abreVol(false); abierto=false; card.classList.remove("open"); mini.setAttribute("aria-expanded","false"); document.removeEventListener("pointerdown",fuera,true); }
    mini.onclick=e=>{ if(e.target.closest(".va-mp-play")) return; abierto?cerrarTarjeta():abrirTarjeta(); };
    mini.onkeydown=e=>{ if((e.key==="Enter"||e.key===" ")&&e.target===mini){ e.preventDefault(); abierto?cerrarTarjeta():abrirTarjeta(); } };
    btnMini.onclick=e=>{ e.stopPropagation(); alternar(); };
    cp.onclick=alternar; cprev.onclick=anterior; cnext.onclick=()=>{ if(idx<items.length-1) ir(idx+1,playing||true); };
    rng.addEventListener("input",()=>{ seeking=true; const f=rng.value/1000; rng.style.setProperty("--p",(f*100)+"%"); tC.textContent=fmtT(f*dur); });
    rng.addEventListener("change",()=>{ buscar(rng.value/1000); seeking=false; });
    rng.addEventListener("pointerup",()=>{ setTimeout(()=>{ seeking=false; },0); });
    window.addEventListener("resize",()=>{ if(abierto) posicion(); });

    const malos=new Set();
    function pintaPistas(){
      q.innerHTML=""; items.forEach((it,i)=>{ const b=document.createElement("button"); b.type="button"; b.setAttribute("aria-label","Pista "+(i+1)); ponerImg(b,it); b.onclick=()=>ir(i,true); q.appendChild(b); });
    }
    function quitar(key){
      const i=items.findIndex(x=>x.key===key); if(i<0) return;
      const actual=i===idx, seguia=actual&&cargando;
      malos.add(key); items.splice(i,1); pintaPistas(); aviso("Quité un enlace que no funciona.");
      if(!items.length){ idx=-1; cargando=false; enEstado(false); cerrarTarjeta(); mini.classList.remove("on"); return; }
      if(actual){ enEstado(false); ir(Math.min(i,items.length-1),seguia); } else { if(i<idx) idx--; pinta(); }
    }
    function probar(it){
      if(it.t==="yt"){
        fetch("https://www.youtube.com/oembed?format=json&url="+encodeURIComponent(it.src)).then(r=>{
          if([400,401,403,404].includes(r.status)) return quitar(it.key);
          return r.ok&&r.json().then(j=>{ if(j&&j.title){ titulosYT.set(it.key,j.title); if(items[idx]===it) pinta(); } });
        }).catch(()=>{});
      }else{
        const a=new Audio(); a.preload="metadata"; a.onerror=()=>{ if(navigator.onLine) quitar(it.key); }; a.src=it.src;
      }
    }
    function agregar(urls,img){
      if(img&&!extraImg) extraImg=img;
      let nuevos=0;
      (urls||[]).forEach(u=>{ const m=medioDe(u); if(m&&!malos.has(m.key)&&!items.some(x=>x.key===m.key)){ items.push(m); nuevos++; } });
      if(!nuevos) return;
      mini.classList.add("on");
      pintaPistas();
      if(idx<0){ idx=0; pinta(); ir(0,false); if(items.some(x=>x.t==="yt")) cargarYT().catch(()=>{}); } else { pinta(); q.querySelectorAll("button").forEach((b,i)=>b.classList.toggle("on",i===idx)); }
      items.forEach(it=>{ if(!it.probado){ it.probado=true; probar(it); } });
    }
    const base=enlacesActividad(actTitulo); agregar(base.urls,base.img);

    abierta.limpiar=()=>{
      cerrarTarjeta(); reloj(false);
      try{ if(aud){ aud.pause(); aud.removeAttribute("src"); aud.load(); } }catch(_){}
      try{ if(ytp&&ytp.destroy) ytp.destroy(); }catch(_){}
    };
    return {agregar,cerrarTarjeta,abierto:()=>abierto,estado:()=>({items,idx,playing})};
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
