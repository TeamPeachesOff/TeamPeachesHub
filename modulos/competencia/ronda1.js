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

/* v7.30: cada sonido suena en su momento y repetir el recorrido (rondas, fases, volver a entrar) no lo repite.
   Suenan siempre: «Ver presentación» y el sorteo/revelación. El resto, una vez por torneo en cada dispositivo. */
(()=>{const play=AU.play,M=/^(actividad-|portada-|versus$|ganador$)/,K="tph_comp_sonidos",delSorteo=new Set();
const oidos=()=>{try{return JSON.parse(localStorage.getItem(K))||[]}catch(e){return[]}};
const sorteo=()=>!!(window.pzSorteo||document.querySelector("#rv.on"));
const momento=k=>k.startsWith("actividad-")?k+"|"+(document.querySelector("#pz h1")?.textContent||""):
  k==="versus"?k+"|"+window.vsRonda:k;
AU.play=k=>{
  if(!M.test(k))return play(k);
  if(window.portadaMuda&&k.startsWith("portada-"))return true;   // portada de fase: silencio
  const m=momento(k),id=(S&&S.id||"")+"|"+m,show=sorteo();
  if(!show&&!window.pzMusica&&(oidos().includes(id)||delSorteo.has(m)))return true;   // ya sonó: tampoco el reemplazo sintetizado
  const r=play(k);
  /* solo cuenta como oído si de verdad pudo sonar (archivo cargado y la persona ya tocó la pantalla) */
  if(AU.has(k)&&navigator.userActivation?.hasBeenActive!==false){
    if(show)delSorteo.add(m);
    try{localStorage.setItem(K,JSON.stringify(oidos().filter(x=>x!==id).concat(id).slice(-80)))}catch(e){}}
  return r;
};
addEventListener("click",e=>{if(e.target.closest("#ejPr,#cro li .go"))window.pzMusica=true},true);
/* el sorteo empieza antes de que se abra la pantalla de revelación (portada y presentación) */
for(const n of ["openReveal","openRevealNext"]){const f=window[n];window[n]=function(...a){window.pzSorteo=true;return f.apply(this,a)}}
addEventListener("click",e=>{if(e.target.closest("#rvBack,#rvGo"))window.pzSorteo=false},true);
addEventListener("keydown",e=>{if(e.key==="Escape")window.pzSorteo=false},true)})();

/* Salida de seguridad (va al final, por fuera de todos los demás): las presentaciones salen en fila;
   si una fallaba o se quitaba sin «Continuar», la fila quedaba trabada y «Ver presentación» no respondía. */
(()=>{const m=mostrar;let dentro=0;
const abierta=()=>document.querySelector("#pz.on,#llave,#tf");
const quitar=()=>{$("llave")?.remove();$("tf")?.remove();const pz=$("pz");if(pz){pz.className="";pz.dataset.last=""}};
mostrar=function(k){return new Promise(ok=>{
  let listo=false,reloj=0,tope=0;dentro++;
  const fin=v=>{if(listo)return;listo=true;clearInterval(reloj);clearTimeout(tope);
    if(!--dentro){window.pzMusica=false;AU.callar();AU.musica(false)}ok(v)};
  const falla=e=>{console.error(e);quitar();fin()};
  let p;try{p=m.call(this,k)}catch(e){falla(e);return}
  p.then(fin,falla);
  reloj=setInterval(()=>{if(!abierta())fin()},700);   // se cerró por otro lado
  tope=setTimeout(()=>{const pz=$("pz");if(pz&&pz.classList.contains("on")&&!pz.classList.contains("two"))pz.querySelector(".skip")?.click()},9000);   // animación atascada
})}})();
