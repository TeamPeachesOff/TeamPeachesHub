/* Conecta la Final con el menú ⋮ del torneo (solo staff). */
(()=>{
/* En modo ensayo, su barra flotante taparía «Repetir» y el título mientras la Final está abierta. */
const css=document.createElement("style");css.textContent="body:has(>.tpfr,>.tpfn) #ensayoBar{display:none!important}";document.head.appendChild(css);
/* Los dos de la final: solo cuando ya se cerraron las fases anteriores de la llave. */
function datos(){
  try{
    if(!isStaff()||!S||creating||!S.br)return null;
    const ultima=S.br.rounds.length-1;
    if(!isClosed(S.rounds.length-1)||brCerradas()<ultima)return null;
    const dos=[brP(ultima,0,0),brP(ultima,0,1)];
    if(!dos[0]||!dos[1])return null;
    return{finalistas:dos.map(p=>({id:String(p.id),nombre:p.n,img:p.img})),torneo:{id:String(S.id),nombre:S.name}};
  }catch(e){return null}
}
function lanzar(cual){
  const d=datos();
  if(!d){toast("La final todavía no está definida");return}
  closeModal();SFX.unlock();
  track(cual==="notas"?"comp_final_notas":"comp_final_revelar");
  TPFinal[cual].abrir(d);
}
const base=openAdmin;
openAdmin=function(){
  base.apply(this,arguments);
  const menu=document.querySelector("#mbox .menu");
  if(!menu||!datos())return;
  const item=(cual,ic,texto)=>{
    const b=document.createElement("button");b.type="button";b.dataset.final=cual;
    b.innerHTML=ico(ic)+"<span></span>";b.lastChild.textContent=texto;b.onclick=()=>lanzar(cual);return b;
  };
  menu.prepend(item("notas","edit","Final: calificaciones (staff auxiliar)"),item("revelar","cup","Final: revelar ganador (host)"));
};
$("bAdmin").onclick=()=>openAdmin();
})();
