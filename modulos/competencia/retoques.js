/* v7.26: retoques de la fase suiza. Va al final para mandar sobre los estilos anteriores. */
(()=>{
const MOSTRAR_PARTICIPANTES=false;   // cambia a true para volver a ver el botón «Participantes»
const T1="html body[data-t=t1][data-t]";
const fila="html body[data-t] #ejBar#ejBar",btn=`${fila} :is(#ejCro#ejCro,#ejPr#ejPr)`;
const s=document.createElement("style");
s.textContent=`
${MOSTRAR_PARTICIPANTES?"":"html body #bPart#bPart#bPart{display:none!important}"}
/* Cronograma y Ver presentación: siempre juntos en una sola fila */
${fila}{display:flex!important;flex-direction:row!important;flex-wrap:nowrap!important;justify-content:center!important;align-items:center!important;gap:6px!important;width:100%!important;box-sizing:border-box!important}
${btn}{flex:0 1 auto!important;min-width:0!important;width:auto!important;white-space:nowrap!important;margin:0!important}
@media (max-width:520px){${btn}{font-size:clamp(10px,3.3vw,13.5px)!important;letter-spacing:0!important;padding-left:6px!important;padding-right:6px!important;gap:5px!important}
  ${T1} #ejBar#ejBar :is(#ejCro#ejCro,#ejPr#ejPr){border-width:0 20px!important;border-image-width:0 20px!important;padding-left:0!important;padding-right:0!important}}
/* Ronda 1: botones sin iconos */
${T1} #ejBar#ejBar :is(#ejCro#ejCro,#ejPr#ejPr)::before,${T1} :is(#ejCro#ejCro,#ejPr#ejPr) :is(svg,img){display:none!important}
/* Ronda 1, posiciones: la foto se recorta con la forma del marco */
${T1} #standing div#stList .pr .chip img{clip-path:polygon(50% 0,96.3% 21.4%,90.7% 76.7%,50% 100%,9.5% 76.7%,3.2% 21.4%)!important;border-radius:0!important;object-fit:cover!important}
`;
document.head.appendChild(s);
})();
