/* v7.21: fotos de los miembros flotando en el inicio de sesión */
(()=>{
  const v=document.getElementById("viewGoogleLogin"), n=document.getElementById("loginNube");
  if(!v||!n) return;
  /* [x %, y %, tamaño px]: el centro queda libre para el logo y el botón */
  const PC=[[7,15,76],[17,8,50],[27,19,62],[12,36,46],[22,47,80],[6,55,60],[31,37,44],[14,71,66],[29,66,56],[23,85,48],[35,82,64],[35,8,46],[93,15,72],[83,8,48],[73,19,64],[88,37,48],[78,47,82],[94,56,58],[69,38,44],[86,71,68],[71,66,54],[77,85,50],[65,82,62],[65,8,46],[6,86,44],[94,85,46]];
  const TEL=[[9,6,62],[28,3,40],[50,6,46],[72,3,38],[90,8,66],[15,18,44],[85,19,42],[6,31,54],[94,33,52],[7,47,46],[94,49,56],[7,62,56],[92,64,48],[16,75,54],[84,77,60],[36,78,42],[62,80,46],[9,87,58],[34,88,40],[55,86,50],[75,88,38],[92,89,50]];
  let hecho="", reintento=0;
  function armar(){
    clearTimeout(reintento);
    if(v.classList.contains("hidden")){ if(v.classList.contains("listo")) v.classList.remove("listo"); return; }
    const fotos=(DB.miembros||[]).map(m=>m.avatarUrl).filter(Boolean);
    if(!fotos.length){ reintento=setTimeout(armar,900); return; }
    const pc=innerWidth>=900, firma=pc+"|"+fotos.length;
    if(firma===hecho) return;
    hecho=firma; n.textContent="";
    (pc?PC:TEL).slice(0,fotos.length).forEach(([x,y,t],i)=>{
      const e=document.createElement("img");
      e.alt=""; e.decoding="async"; e.referrerPolicy="no-referrer"; e.src=fotos[i];
      e.onerror=()=>e.remove();
      e.style.cssText=`left:${x}%;top:${y}%;width:${t}px;height:${t}px;filter:blur(${t>58?.4:1.6}px);opacity:${t>58?.92:.62};animation-delay:${-i*.7}s,${(.35+i*.045).toFixed(2)}s`;
      n.appendChild(e);
    });
  }
  new MutationObserver(armar).observe(v,{attributes:true,attributeFilter:["class"]});
  const msg=document.getElementById("googleLoginMsg");
  /* al verificar la cuenta, el team «despierta»; si falla, vuelve a la calma */
  new MutationObserver(()=>v.classList.toggle("listo",/Verificando/.test(msg.textContent))).observe(msg,{childList:true});
  addEventListener("resize",armar);
  armar();
})();
