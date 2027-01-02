/* Tarea C: registro de calificaciones. Las notas viven SOLO en localStorage de este aparato. */
window.TPFinal=window.TPFinal||{};
(()=>{
const ACT=[{k:"canto",t:"Actividad 9 · Canto (70 %)",peso:.7},{k:"doblaje",t:"Actividad 10 · Doblaje (30 %)",peso:.3}];

function leerNota(s){
  s=String(s==null?"":s).trim();
  if(!/^\d{1,2}([.,]\d)?$/.test(s))return null;
  const n=Number(s.replace(",","."));
  return n>=1&&n<=10?n:null;
}
function calcular(estado,ids){
  const prom={};
  for(const a of ACT){
    const j=estado[a.k].jueces;
    prom[a.k]=j.length&&j.every(f=>ids.every(id=>leerNota(f.notas[id])!==null))
      ?ids.map(id=>j.reduce((s,f)=>s+leerNota(f.notas[id]),0)/j.length):null;
  }
  const completo=!!(prom.canto&&prom.doblaje);
  const total=completo?ids.map((_,i)=>prom.canto[i]*.7+prom.doblaje[i]*.3):null;
  const ref=total||prom.canto||prom.doblaje;
  const empate=!!ref&&Math.abs(ref[0]-ref[1])<.005;
  const lider=ref&&!empate?ids[ref[0]>ref[1]?0:1]:null;
  const listo=completo&&ACT.every(a=>estado[a.k].registrada);
  const ganador=!listo?null:empate?(ids.includes(estado.desempate)?estado.desempate:null):lider;
  return{prom,total,completo,empate,lider,listo,ganador};
}
const nuevo=()=>({paso:0,desempate:null,canto:{registrada:false,jueces:[{n:1,notas:{}}]},doblaje:{registrada:false,jueces:[{n:1,notas:{}}]}});

let actual=null;
function abrir({finalistas,torneo}){
  if(actual)actual.cerrar();
  const dos=finalistas.slice(0,2),ids=dos.map(f=>f.id),clave="tph_final_notas_"+torneo.id;
  let estado=nuevo(),aviso="",ocupado=false;
  try{
    const g=JSON.parse(localStorage.getItem(clave));
    if(g&&ACT.every(a=>g[a.k]&&Array.isArray(g[a.k].jueces)))estado=g;
  }catch(e){aviso="No se pudieron leer las notas guardadas en este aparato."}

  const el=(tag,cls,padre,texto)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(texto!=null)e.textContent=texto;if(padre)padre.appendChild(e);return e};
  const boton=(cls,padre,texto,fn)=>{const b=el("button",cls,padre,texto);b.type="button";b.onclick=fn;return b};
  const raiz=el("div","tpfn",document.body);
  raiz.setAttribute("role","dialog");raiz.setAttribute("aria-modal","true");raiz.setAttribute("aria-label","Calificaciones de la final");
  const caja=el("div","tpfn-caja",raiz),cab=el("header","tpfn-cab",caja);
  el("h2","",cab,"Calificaciones");
  boton("tpfn-sec",cab,"Cerrar",cerrar);
  const tabs=el("nav","tpfn-tabs",caja),cuerpo=el("div","tpfn-cuerpo",caja);
  const bTabs=ACT.map((a,i)=>boton("",tabs,a.t,()=>{estado.paso=i;guardar();pintar()}));
  let msg,resumen,acciones;

  function guardar(){
    try{localStorage.setItem(clave,JSON.stringify(estado))}
    catch(e){aviso="No se pudo guardar. No cierres esta pantalla: las notas se perderían."}
  }
  function editado(a){estado[a.k].registrada=false;estado.desempate=null;aviso="";guardar()}
  function confirmar(texto,si,fn){
    const previo=document.activeElement,velo=el("div","tpfn-velo",raiz),c=el("div","tpfn-conf",velo);
    c.setAttribute("role","alertdialog");
    el("p","",c,texto);
    const quitar=()=>{velo.remove();caja.inert=false;previo&&previo.focus&&previo.focus()};
    caja.inert=true;
    boton("tpfn-sec",c,"Cancelar",quitar).focus();
    boton("tpfn-pri",c,si,()=>{quitar();fn()});
    velo.quitar=quitar;
  }

  function pintar(){
    const a=ACT[estado.paso],act=estado[a.k];
    bTabs.forEach((b,i)=>{b.setAttribute("aria-pressed",i===estado.paso);b.classList.toggle("tpfn-ok",estado[ACT[i].k].registrada)});
    cuerpo.textContent="";
    const enc=el("div","tpfn-fila tpfn-enc",cuerpo);
    el("span","",enc,"");dos.forEach(f=>el("strong","",enc,f.nombre));el("span","",enc,"");
    for(const juez of act.jueces){
      const fila=el("div","tpfn-fila",cuerpo);
      el("span","",fila,"Juez "+juez.n);
      for(const f of dos){
        const i=el("input","",fila);
        i.type="text";i.inputMode="decimal";i.autocomplete="off";i.maxLength=4;i.placeholder="1–10";
        i.value=juez.notas[f.id]||"";
        i.setAttribute("aria-label","Juez "+juez.n+", "+f.nombre);
        const marcar=()=>i.setAttribute("aria-invalid",i.value!==""&&leerNota(i.value)===null);
        marcar();
        i.oninput=()=>{juez.notas[f.id]=i.value;marcar();editado(a);actualizar()};
        i.onblur=()=>{if(i.value==="")i.setAttribute("aria-invalid",true)};
      }
      const quitar=()=>{act.jueces=act.jueces.filter(j=>j!==juez);editado(a);pintar()};
      const x=boton("tpfn-x",fila,"×",()=>Object.values(juez.notas).some(v=>v)?confirmar("¿Quitar al Juez "+juez.n+" y sus notas de esta actividad?","Quitar",quitar):quitar());
      x.setAttribute("aria-label","Quitar Juez "+juez.n);
    }
    boton("tpfn-sec tpfn-mas",cuerpo,"+ Agregar juez",()=>{
      let n=1;while(act.jueces.some(j=>j.n===n))n++;
      act.jueces.push({n,notas:{}});act.jueces.sort((x,y)=>x.n-y.n);editado(a);pintar();
    });
    msg=el("p","tpfn-msg",cuerpo);msg.setAttribute("role","status");
    acciones=el("div","tpfn-acciones",cuerpo);
    resumen=el("section","tpfn-resumen",cuerpo);
    boton("tpfn-borrar",cuerpo,"Borrar notas",()=>confirmar("¿Borrar todas las notas de las dos actividades? No se puede deshacer.","Borrar",()=>{
      estado=nuevo();aviso="";
      try{localStorage.removeItem(clave)}catch(e){aviso="No se pudieron borrar las notas guardadas."}
      pintar();
    }));
    actualizar();
  }

  function actualizar(){
    const a=ACT[estado.paso],r=calcular(estado,ids),nombre=id=>dos[ids.indexOf(id)].nombre;
    bTabs.forEach((b,i)=>b.classList.toggle("tpfn-ok",estado[ACT[i].k].registrada));
    msg.textContent=aviso;
    acciones.textContent="";
    const reg=boton("tpfn-pri",acciones,estado[a.k].registrada?"Calificación registrada ✓":"Registrar calificación",()=>{
      estado[a.k].registrada=true;aviso="";guardar();actualizar();
    });
    reg.disabled=!r.prom[a.k]||estado[a.k].registrada;
    if(!r.prom[a.k])el("small","",acciones,"Completa todas las notas con valores de 1 a 10.");

    resumen.textContent="";
    const dec=r.total&&!r.empate&&r.total[0].toFixed(2)===r.total[1].toFixed(2)?3:2;
    const fmt=v=>v?v.toFixed(dec).replace(".",","):"—";
    const tabla=el("table","",resumen),h=el("tr","",tabla);
    ["","Canto","Doblaje","Total"].forEach(t=>el("th","",h,t));
    dos.forEach((f,i)=>{
      const tr=el("tr","",tabla);el("th","",tr,f.nombre);
      [r.prom.canto,r.prom.doblaje,r.total].forEach(p=>el("td","",tr,fmt(p&&p[i])));
    });
    const parcial=r.completo?"":r.prom.canto?" en canto":" en doblaje";
    el("p","tpfn-lider",resumen,r.lider?"Va ganando"+parcial+": "+nombre(r.lider):r.empate?"Empate"+parcial+".":"Aún no hay una actividad completa.");

    if(estado.paso!==1)return;
    if(!r.listo){el("small","",acciones,"Para generar el sobre, registra las dos actividades.");return}
    if(r.empate){
      el("p","tpfn-empate",acciones,r.ganador?"Desempate elegido: "+nombre(r.ganador):"Hay empate. Elige a mano quién gana:");
      dos.forEach(f=>boton("tpfn-sec",acciones,f.nombre,()=>confirmar("¿Dar el desempate a "+f.nombre+"?","Confirmar",()=>{estado.desempate=f.id;guardar();actualizar()})));
    }
    if(!r.ganador)return;
    boton("tpfn-pri",acciones,"Generar sobre",()=>generar(false)).disabled=ocupado;
    boton("tpfn-sec",acciones,"Plan B (.json)",()=>generar(true)).disabled=ocupado;
  }

  async function generar(planB){
    const r=calcular(estado,ids),g=dos[ids.indexOf(r.ganador)];
    if(!g||ocupado)return;
    ocupado=true;aviso="";actualizar();
    try{
      const s=TPFinal.sobre;
      const blob=planB?s.planB(g,torneo):await s.generarPNG(g,torneo);
      /* el nombre del archivo no delata al ganador */
      s.descargar(blob);   /* nombres fijos de sobre.js: no delatan al ganador */
      aviso="Archivo descargado. Envíalo sin abrirlo ni renombrarlo.";
    }catch(e){aviso="No se pudo generar el archivo. Inténtalo de nuevo."}
    ocupado=false;
    if(raiz.isConnected)actualizar();
  }

  const tecla=e=>{if(e.key!=="Escape")return;const v=raiz.querySelector(".tpfn-velo");v?v.quitar():cerrar()};
  function cerrar(){raiz.remove();document.removeEventListener("keydown",tecla);if(actual===api)actual=null}
  document.addEventListener("keydown",tecla);
  const api=actual={cerrar};
  pintar();
  return api;
}
TPFinal.notas={abrir,leerNota,calcular};
})();
