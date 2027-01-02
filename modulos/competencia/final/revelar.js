/* Pantalla del host: cargar el sobre, validarlo y encadenar escena → sello (D) → carta (E). */
window.TPFinal=window.TPFinal||{};
(()=>{
let actual=null;
const nodo=(tag,cls,padre,texto)=>{const n=document.createElement(tag);n.className=cls;if(texto)n.textContent=texto;padre.appendChild(n);return n};
const norma=s=>String(s).normalize("NFC").trim().replace(/\s+/g," ").toLocaleLowerCase("es");

function buscar(datos,finalistas,torneo){
  if(datos.torneo&&torneo&&torneo.id&&datos.torneo!==String(torneo.id))return null;
  const porId=finalistas.find(f=>datos.id&&String(f.id)===datos.id);
  if(porId)return porId;
  const iguales=finalistas.filter(f=>datos.ganador.trim()&&norma(f.nombre)===norma(datos.ganador));
  return iguales.length===1?iguales[0]:null;
}

function abrir({finalistas,torneo,alRevelar}){
  if(actual)actual.cerrar();
  let turno=0,esc=null,ganador=null,avisado=false,cerrado=false;
  const previo=document.activeElement;
  const raiz=nodo("div","tpfr",document.body);
  raiz.setAttribute("role","dialog");raiz.setAttribute("aria-modal","true");raiz.setAttribute("aria-label","Revelación del ganador");
  const lienzo=nodo("div","tpfr-lienzo",raiz);
  const toque=nodo("button","tpfr-toque",raiz);toque.type="button";toque.setAttribute("aria-label","Elegir el archivo del sobre");
  const pista=nodo("p","tpfr-pista",raiz,"Toca cuando llegue el sobre");
  const viajero=nodo("img","tpfr-viajero",raiz);viajero.src=TPFinal.base+"sobre-cerrado.webp";viajero.alt="";viajero.draggable=false;
  const aviso=nodo("div","tpfr-aviso",raiz);aviso.setAttribute("role","alert");
  const titulo=nodo("strong","",aviso),detalle=nodo("span","",aviso);
  const input=nodo("input","tpfr-input",raiz);input.type="file";input.accept="image/png,.png,.json,application/json";
  const repetir=nodo("button","tpfr-boton tpfr-repetir",raiz,"Repetir");repetir.type="button";repetir.hidden=true;
  const x=nodo("button","tpfr-boton tpfr-cerrar",raiz,"×");x.type="button";x.setAttribute("aria-label","Cerrar");

  const soltarEscena=()=>{if(esc){esc.destruir();esc=null}};
  const quieto=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;
  const esperar=ms=>new Promise(ok=>setTimeout(ok,quieto()?0:ms));
  let ocupado=false;

  const limpiarAviso=()=>{aviso.classList.remove("tpfr-visible");titulo.textContent=detalle.textContent=""};
  function ocultarViajero(){viajero.className="tpfr-viajero";viajero.style.left=viajero.style.top=""}
  function seguir(ev){
    if(!viajero.classList.contains("tpfr-arrastre")){
      viajero.style.left=ev.clientX+"px";viajero.style.top=ev.clientY+"px";
      viajero.offsetWidth;viajero.classList.add("tpfr-arrastre");
    }
    viajero.style.left=ev.clientX+"px";viajero.style.top=ev.clientY+"px";
  }
  function inicio(){
    toque.hidden=false;pista.hidden=false;repetir.hidden=true;ocultarViajero();
  }
  function fallo(t,d){
    soltarEscena();ganador=null;ocupado=false;inicio();pista.hidden=true;
    titulo.textContent=t;detalle.textContent=d;aviso.classList.add("tpfr-visible");
  }
  function explicar(m){
    if(/recomprim/.test(m))return["El sobre llegó vacío","Parece que viajó como foto. Pide que lo envíen como archivo."];
    if(/roto|dañado/.test(m))return["El sobre llegó maltratado","Pide que lo envíen otra vez."];
    if(/PNG ni JSON|ni id|grande/.test(m))return["Eso no es el sobre","Busca el que se llama SobreFinal_TeamPeaches."];
    return["El sobre no quiso abrirse","Inténtalo otra vez."];
  }

  async function cargar(file){
    if(ganador||ocupado||cerrado)return;
    const n=++turno;
    ocupado=true;limpiarAviso();
    try{
      const datos=await TPFinal.sobre.leer(file);
      if(n!==turno)return;
      const g=buscar(datos,finalistas,torneo);
      if(!g)return fallo("Este sobre no es de esta final","Revisa que sea el más reciente.");
      ganador=g;
      toque.hidden=true;pista.hidden=true;
      viajero.offsetWidth;viajero.className="tpfr-viajero tpfr-llega";
      viajero.style.left=viajero.style.top="";
      await esperar(1000);
      if(n===turno&&!cerrado){ocupado=false;revelar()}
    }catch(e){console.error(e);if(n===turno)fallo(...explicar(e.message))}
  }

  /* Chrome/Edge pueden abrir el selector ya en Descargas; el resto usa el selector normal. */
  async function elegir(){
    limpiarAviso();
    if(window.showOpenFilePicker){
      try{
        const[h]=await showOpenFilePicker({startIn:"downloads",types:[{description:"Sobre",accept:{"image/png":[".png"],"application/json":[".json"]}}]});
        return cargar(await h.getFile());
      }catch(e){if(e.name==="AbortError")return}
    }
    input.click();
  }

  async function revelar(){
    const n=++turno,g=ganador,vivo=()=>n===turno&&!cerrado;
    soltarEscena();
    toque.hidden=true;pista.hidden=true;repetir.hidden=false;
    try{
      esc=TPFinal.escena.crear(lienzo);
      const e=esc;
      await e.capas.cerrado.decode().catch(()=>{});
      if(!vivo())return;
      ocultarViajero();
      await TPFinal.sello.abrir(e);
      if(!vivo())return;
      await TPFinal.carta.revelar(e,g);
      if(!vivo())return;
      if(!avisado&&alRevelar){avisado=true;try{alRevelar(g)}catch(err){console.error(err)}}
    }catch(err){
      console.error(err);
      if(vivo())fallo("Algo se trabó","Trae el sobre otra vez.");
    }
  }

  function tecla(ev){if(ev.key==="Escape"){ev.preventDefault();cerrar()}}
  function pegar(ev){
    if(ganador)return;
    const d=ev.clipboardData;if(!d)return;
    let f=d.files&&d.files[0];
    if(!f){const t=d.getData("text").trim();if(t.startsWith("{"))f=new Blob([t],{type:"application/json"})}
    ev.preventDefault();
    if(f)cargar(f);else fallo("Eso no es el sobre","Arrástralo o toca para elegirlo.");
  }
  function cerrar(){
    if(cerrado)return;
    cerrado=true;turno++;
    soltarEscena();raiz.remove();
    removeEventListener("keydown",tecla);removeEventListener("paste",pegar);
    if(actual===control)actual=null;
    if(previo&&previo.focus)previo.focus();
  }

  toque.onclick=elegir;
  input.onchange=()=>{const f=input.files[0];input.value="";if(f)cargar(f)};
  /* Mientras se arrastra, el navegador no deja leer el archivo: se valida al soltarlo.
     Siempre preventDefault: si no, soltarlo navega fuera de la app. */
  const libre=()=>!ganador&&!ocupado;
  raiz.ondragover=ev=>{
    ev.preventDefault();
    if(!libre()||![...ev.dataTransfer.types].includes("Files"))return;
    limpiarAviso();pista.hidden=true;seguir(ev);
  };
  raiz.ondragleave=ev=>{if(libre()&&!raiz.contains(ev.relatedTarget)){ocultarViajero();pista.hidden=false}};
  raiz.ondrop=ev=>{ev.preventDefault();const f=ev.dataTransfer.files[0];if(f)cargar(f)};
  repetir.onclick=()=>{if(ganador)revelar()};
  x.onclick=cerrar;
  addEventListener("keydown",tecla);addEventListener("paste",pegar);
  raiz.tabIndex=-1;raiz.focus({preventScroll:true});

  const control={cerrar};
  actual=control;
  return control;
}
TPFinal.revelar={abrir};
})();
