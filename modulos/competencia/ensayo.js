/* v7.18: Modo ensayo (solo staff). Abre una COPIA del torneo para recorrerlo y probarlo.
   Nada se guarda: el almacenamiento vive en memoria y no se envía ningún cambio al servidor.
   Debe cargarse antes que todo lo demás. */
window.ENSAYO=new URLSearchParams(location.search).has("ensayo");
window.irEnsayo=(entrar,estado)=>{
  try{entrar?sessionStorage.setItem("tph_ensayo",JSON.stringify({estado:estado||null})):sessionStorage.removeItem("tph_ensayo")}catch(e){}
  const u=new URL(location.href);entrar?u.searchParams.set("ensayo","1"):u.searchParams.delete("ensayo");location.replace(u);
};
if(window.ENSAYO)(()=>{
  const real=window.localStorage,mem=new Map();
  const leer=k=>{try{return real.getItem(k)}catch(e){return null}};
  for(const k of ["rvVol","rvSnd","tph_data_cache"]){const v=leer(k);if(v!==null)mem.set(k,v)}
  let estado=null;
  try{estado=JSON.parse(sessionStorage.getItem("tph_ensayo")).estado}catch(e){}
  if(!estado)try{estado=JSON.parse(leer("tph_comp_cache_v1")).estado}catch(e){}
  mem.set("tph_comp_local_v1",JSON.stringify({rev:1,estado:estado||null}));
  const falso={getItem:k=>mem.has(k)?mem.get(k):null,setItem:(k,v)=>{mem.set(k,String(v))},removeItem:k=>{mem.delete(k)},
    clear:()=>mem.clear(),key:i=>[...mem.keys()][i]??null,get length(){return mem.size}};
  /* si el navegador no deja sustituirlo, no se abre el ensayo: nunca tocar los datos reales */
  try{Object.defineProperty(window,"localStorage",{configurable:true,get:()=>falso})}catch(e){}
  if(window.localStorage!==falso){window.stop();location.replace(location.pathname);throw new Error("Ensayo no disponible")}
  /* cortafuegos: solo lecturas (y la lista de actividades secretas) */
  const pedir=window.fetch.bind(window);
  window.fetch=(u,o)=>{
    const met=String(o&&o.method||u&&u.method||"GET").toUpperCase();
    if(met==="GET"||met==="HEAD"||/"action":"proximas"/.test(o&&o.body)&&/"op":"listar"/.test(o.body))return pedir(u,o);
    return Promise.reject(new Error("Modo ensayo: no se envían cambios"));
  };
  navigator.sendBeacon=()=>false;
  addEventListener("DOMContentLoaded",()=>{
    const d=document.createElement("div");d.id="ensayoBar";
    d.innerHTML=`<b title="Nada se guarda">Ensayo</b><button type="button" data-r>Reiniciar</button><button type="button" data-s>Salir</button>`;
    d.style.cssText="position:fixed;left:8px;top:calc(env(safe-area-inset-top,0px) + 8px);z-index:2147483001;display:flex;gap:8px;align-items:center;padding:5px 6px 5px 12px;border-radius:30px;background:#ffd166;color:#2a0a14;font:600 12px system-ui,sans-serif;box-shadow:0 4px 14px #0008";
    d.querySelectorAll("button").forEach(b=>b.style.cssText="border:0;border-radius:20px;padding:6px 10px;background:#2a0a14;color:#fff;font:600 12px system-ui,sans-serif;cursor:pointer");
    d.querySelector("[data-r]").onclick=()=>location.reload();
    d.querySelector("[data-s]").onclick=()=>irEnsayo(false);
    document.body.appendChild(d);
  });
})();
