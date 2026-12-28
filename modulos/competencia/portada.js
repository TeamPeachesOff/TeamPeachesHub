/* v6.69: al terminar la ronda 5 se pasa directo a la portada del torneo final */
(()=>{
const go=$("wnGo"),antes=go.onclick;
go.onclick=function(e){
  const directo=!!(S&&S.br&&S.phase==="swiss"&&isClosed(S.rounds.length-1));
  if(directo)try{const K="tph_comp_portadas",v=JSON.parse(localStorage.getItem(K))||[];localStorage.setItem(K,JSON.stringify(v.concat(S.id+"|sorteo").slice(-60)))}catch(x){}
  antes.call(this,e);
  if(directo)presentar("llave");
};
const m=mostrar;mostrar=function(k){const p=m(k);if(k==="llave"){const h=document.querySelector("#llave h1");if(h)h.textContent="Torneo final"}return p};
})();
