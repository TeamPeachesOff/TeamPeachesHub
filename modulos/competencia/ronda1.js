/* Ronda 1: el marco de la fila de abajo no debe tapar los nombres (resumen de duelos y rejilla de la ronda).
   El marco sobresale 16 % por arriba de su hueco: a .75 queda dentro, sin mover la rejilla. */
(()=>{const s=document.createElement("style");s.textContent=`
html body #rv[data-t=t1] .rv-pair .hxo,html body[data-t=t1] #wn .wn-w .chip{scale:.75!important}
html body #rv[data-t=t1] .rv-pair b,html body[data-t=t1] #wn .wn-w b{position:relative;z-index:3}`;
document.head.appendChild(s)})();
