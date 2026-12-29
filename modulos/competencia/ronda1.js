/* Ronda 1: el marco de la fila de abajo no debe tapar los nombres (resumen de duelos y rejilla de la ronda).
   El marco sobresale 16 % por arriba de su hueco: a .75 queda dentro, sin mover la rejilla. En el resumen, además, baja al espacio libre (con 32 las filas van muy juntas). */
(()=>{const s=document.createElement("style");s.textContent=`
html body #rv[data-t=t1] .rv-pair .hxo,html body[data-t=t1] #wn .wn-w .chip{scale:.75!important}
html body #rv[data-t=t1] #rvSum .rv-pair .hxo{scale:.7!important;translate:0 10%!important}
html body #rv[data-t=t1] .rv-pair b,html body[data-t=t1] #wn .wn-w b{position:relative;z-index:3}`;
document.head.appendChild(s)})();

/* La portada de la llave (#llave) no reproducía sonidos/portada-llave.mp3: suena al salir y se apaga al cerrarla. */
(()=>{const antes=mostrar;mostrar=function(k){const p=antes.apply(this,arguments);if(k!=="llave")return p;
  AU.play("portada-llave");return p.then(v=>{AU.callar();return v})}})();
