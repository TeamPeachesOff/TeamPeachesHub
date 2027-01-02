/* Escenario compartido de la revelación. Lo mantiene el INTEGRADOR: si necesitas cambiarlo, anótalo en NOTAS.md. */
window.TPFinal=window.TPFinal||{};
(()=>{
const yo=document.currentScript&&document.currentScript.src;
TPFinal.base=yo?yo.replace(/[^/]*(\?.*)?$/,""):"final/";
const el=(c,p,html)=>{const d=document.createElement("div");d.className=c;if(html)d.innerHTML=html;p&&p.appendChild(d);return d};
const img=(c,n,p)=>{const i=document.createElement("img");i.className=c;i.src=TPFinal.base+n+".webp";i.alt="";i.draggable=false;p.appendChild(i);return i};
TPFinal.escena={
  /* cont: elemento con tamaño propio (el overlay). Devuelve la escena con el sobre cerrado y SIN sello puesto. */
  crear(cont){
    const raiz=el("tpf-escena",cont),sobre=el("tpf-sobre",raiz);
    const capas={
      cerrado:img("tpf-cerrado","sobre-cerrado",sobre),
      fondo:img("tpf-fondo","sobre-fondo",sobre),
      tarjeta:el("tpf-tarjeta",sobre),
      frente:img("tpf-frente","sobre-frente",sobre),
      tapa:el("tpf-tapa",sobre),
      sello:el("tpf-sello",sobre)
    };
    capas.tapaFuera=img("tpf-tapa-fuera","tapa-fuera",capas.tapa);
    capas.tapaDentro=img("tpf-tapa-dentro","tapa-dentro",capas.tapa);
    const pie=el("tpf-pie",raiz);           /* aquí va el nombre del ganador (tarea E) */
    const ctrl=new AbortController();
    return{raiz,sobre,pie,capas,signal:ctrl.signal,
      /* 0..1, respeta el volumen del módulo Competencia */
      volumen(){try{return typeof SFX!=="undefined"?Math.max(0,Math.min(1,SFX.vol)):1}catch(e){return 1}},
      destruir(){ctrl.abort();raiz.remove()}};
  }
};
})();
