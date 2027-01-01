/* v7.18: línea de rondas. Pasar por ella no lanza presentaciones, y al cambiar entre Suiza y Llave
   las rondas se juntan en «Suiza» y la línea se abre hacia la llave final (y al revés). */
(()=>{
const barra=document.getElementById("fases");if(!barra)return;
const LL="tph_comp_llave_vista",PO="tph_comp_portadas";   // mismas claves de las portadas automáticas
const marcar=(K,ids,n)=>{try{const v=JSON.parse(localStorage.getItem(K))||[],nuevas=ids.filter(i=>!v.includes(i));
  if(nuevas.length)localStorage.setItem(K,JSON.stringify(v.concat(nuevas).slice(-n)))}catch(e){}};
/* lo que ya existe en el torneo cuenta como visto: recorrerlo no es presentarlo */
function vistas(){
  if(!S||creating)return;
  const ks=(S.rounds||[]).map((x,i)=>"r"+(i+1)),ids=["s"+S.id];
  if(S.br){ks.push("g1","g2");marcar(LL,[S.id+"|sorteo"],60)}
  for(const k of ks){const a=temaDe(k);if(a)ids.push([S.id,k,a.id,a.titulo].join("|"))}
  marcar(PO,ids,60);
}
const foto=()=>barra.hidden?[]:[...barra.querySelectorAll("button")].map(b=>({a:b.dataset.a,r:b.getBoundingClientRect(),h:b.outerHTML}));
const tipo=f=>!f.length?"":f.some(b=>b.a==="suiza")?"llave":"suiza";
const ronda=a=>/^r\d+$|^fin$/.test(a);
const centro=r=>[r.left+r.width/2,r.top+r.height/2];

function fantasma(b,destino,i){
  const t=document.createElement("div");t.innerHTML=b.h;const g=t.firstChild;
  g.removeAttribute("data-a");g.removeAttribute("disabled");
  const o=barra.querySelector("button");if(!o)return;
  const cs=getComputedStyle(o);
  g.style.cssText=`position:fixed;left:${b.r.left}px;top:${b.r.top}px;width:${b.r.width}px;height:${b.r.height}px;margin:0;z-index:60;pointer-events:none;box-sizing:border-box;overflow:hidden;white-space:nowrap;display:grid;place-items:center;padding:0;
    border-radius:30px;border:1.5px solid #d5c7b0;background:#2a0a1cee;color:#f0e6d2;font:${cs.font};text-transform:uppercase;box-shadow:0 0 14px #c6ad8699`;
  document.body.appendChild(g);
  const [x0,y0]=centro(b.r),[x1,y1]=centro(destino);
  g.animate([{transform:"none",opacity:1},{transform:`translate(${x1-x0}px,${y1-y0}px) scale(.55)`,opacity:.15}],
    {duration:520,delay:i*45,easing:"cubic-bezier(.55,0,.2,1)",fill:"both"}).onfinish=()=>g.remove();
  setTimeout(()=>g.remove(),1500);
}
const nacer=(el,desde,retraso)=>{const [x0,y0]=centro(desde),[x1,y1]=centro(el.getBoundingClientRect());
  el.animate([{transform:`translate(${x0-x1}px,${y0-y1}px) scale(.4)`,opacity:0},{transform:"none",opacity:1}],
    {duration:520,delay:retraso,easing:"cubic-bezier(.2,.8,.25,1.15)",fill:"backwards"})};
const brillo=(el,d)=>el&&el.animate([{boxShadow:"0 0 0 0 #ffe2a800"},{boxShadow:"0 0 0 7px #ffe2a899,0 0 30px #ffd98a"},{boxShadow:"0 0 0 0 #ffe2a800"}],{duration:620,delay:d});

function animar(antes){
  const ahora=foto(),de=tipo(antes),a=tipo(ahora);
  if(!de||!a||de===a||matchMedia("(prefers-reduced-motion:reduce)").matches)return;
  const el=k=>barra.querySelector(`[data-a="${k}"]`);
  if(a==="llave"){          // las rondas se unifican en «Suiza» y de ahí sale la llave
    const s=el("suiza"),rs=antes.filter(b=>ronda(b.a));if(!s)return;
    const d=s.getBoundingClientRect(),unir=520+rs.length*45;
    rs.forEach((b,i)=>fantasma(b,d,i));
    nacer(s,d,0);brillo(s,unir-200);
    [...barra.querySelectorAll("button")].filter(b=>b!==s).forEach((b,i)=>nacer(b,d,unir-180+i*60));
  }else{                    // la llave se recoge en «Suiza» y se abren las rondas
    const s=antes.find(b=>b.a==="suiza");if(!s)return;
    const resto=antes.filter(b=>b!==s),junta=520+resto.length*45;
    resto.forEach((b,i)=>fantasma(b,s.r,i));fantasma(s,s.r,resto.length);
    barra.querySelectorAll("button").forEach((b,i)=>nacer(b,s.r,junta-180+i*60));
  }
}
addEventListener("click",e=>{
  if(!e.target.closest("#fases button,#bStand,#bFinal"))return;
  const antes=foto();
  vistas();
  requestAnimationFrame(()=>requestAnimationFrame(()=>animar(antes)));
},true);
})();
