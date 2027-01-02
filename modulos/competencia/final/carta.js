/* Tarea E — sale la carta del sobre y se revela el ganador.
   TPFinal.carta.revelar(esc, finalista) -> Promise<void> (se resuelve con el nombre ya visible).
   Si esc.signal se aborta, limpia todo y la promesa se resuelve sin terminar: revisar esc.signal.aborted. */
window.TPFinal=window.TPFinal||{};
(()=>{
const yo=document.currentScript&&document.currentScript.src;
const base=()=>TPFinal.base||(yo?yo.replace(/[^/]*(\?.*)?$/,""):"final/");

/* Proporción única de la carta: media entre el dorso (640×976) y el marco (640×921).
   Cada cara se ajusta menos de un 3 % y no hay salto de tamaño al voltear. */
const RATIO=640/948;
/* En el sobre (unidades = ancho del sobre): acostada mide .62 × .419 y queda toda bajo la «V» del frente (y = .357). */
const DENTRO={ancho:.62*RATIO,centroY:.73,subida:.81};
const limita=(v,a,b)=>Math.max(a,Math.min(b,v));

/* Reparto de la pantalla final: carta y, debajo, la zona del nombre. Nunca se solapan. */
function distribuir(W,H){
  const margen=limita(H*.025,8,28),hueco=limita(H*.015,6,18),nombreAlto=limita(H*.18,72,220);
  const alto=Math.max(60,Math.min(H-nombreAlto-hueco-margen*2,W*.84/RATIO));
  const ancho=alto*RATIO,arriba=Math.max(margen,(H-alto-hueco-nombreAlto)/2);
  return{ancho,alto,izq:(W-ancho)/2,arriba,nombreArriba:arriba+alto+hueco,nombreAlto};
}

/* Palabras y, dentro de cada una, grafemas (tildes, emojis y banderas quedan enteros). */
function partirNombre(nombre){
  const seg=typeof Intl!=="undefined"&&Intl.Segmenter?new Intl.Segmenter("es",{granularity:"grapheme"}):null;
  return String(nombre==null?"":nombre).normalize("NFC").trim().split(/\s+/).filter(Boolean)
    .map(p=>seg?Array.from(seg.segment(p),s=>s.segment):Array.from(p));
}

const nodo=(cls,padre,tag)=>{const n=document.createElement(tag||"div");n.className=cls;padre&&padre.appendChild(n);return n};

/* Carga una imagen sin bloquear: devuelve el <img> listo o null si falla o tarda demasiado. */
function cargar(url,plazo){
  return new Promise(ok=>{
    if(!url)return ok(null);
    const i=new Image();let t=setTimeout(()=>fin(null),plazo);
    const fin=v=>{if(!t)return;clearTimeout(t);t=0;i.onload=i.onerror=null;ok(v)};
    i.onload=()=>{const listo=()=>fin(i.naturalWidth?i:null);i.decode?i.decode().then(listo,listo):listo()};
    i.onerror=()=>fin(null);
    i.alt="";i.draggable=false;i.src=url;
  });
}

/* ---------- audio (Web Audio, sin archivos) ---------- */
let ctx=null;
function sonido(volumen){
  let salida=null;const vivos=[];
  try{
    const A=window.AudioContext||window.webkitAudioContext;
    if(A&&volumen>0){
      ctx=ctx||new A();if(ctx.state==="suspended")ctx.resume().catch(()=>{});
      salida=ctx.createGain();salida.gain.value=.5*volumen;salida.connect(ctx.destination);
    }
  }catch(e){salida=null}
  const nota=(tipo,f0,f1,cuando,dur,vol,ataque)=>{
    if(!salida)return;
    try{
      const t=ctx.currentTime+cuando,o=ctx.createOscillator(),g=ctx.createGain();
      o.type=tipo;o.frequency.setValueAtTime(f0,t);if(f1)o.frequency.exponentialRampToValueAtTime(f1,t+dur);
      g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+(ataque||.012));g.gain.exponentialRampToValueAtTime(.0001,t+dur);
      o.connect(g);g.connect(salida);o.start(t);o.stop(t+dur+.05);vivos.push(o);
    }catch(e){}
  };
  return{
    subir(){nota("sine",220,660,0,.8,.16,.25)},
    girar(){nota("triangle",330,990,0,.55,.14,.2)},
    celebrar(){
      [523.25,659.25,783.99,1046.5].forEach((f,i)=>nota("triangle",f,0,i*.09,1.1,.22));
      [261.63,523.25,659.25,783.99,1046.5].forEach(f=>nota("sine",f,0,.4,2.2,.14,.04));
      [1567.98,2093,2637].forEach((f,i)=>nota("sine",f,0,.55+i*.12,.6,.07));
    },
    cortar(){vivos.forEach(o=>{try{o.stop()}catch(e){}});try{salida&&salida.disconnect()}catch(e){}salida=null}
  };
}

/* ---------- confeti ---------- */
function confeti(padre,antesDe){
  const c=nodo("tpfc-confeti",null,"canvas");padre.insertBefore(c,antesDe||null);
  const g=c.getContext("2d"),dpr=Math.min(2,window.devicePixelRatio||1);
  const W=c.clientWidth||padre.clientWidth,H=c.clientHeight||padre.clientHeight;
  c.width=W*dpr;c.height=H*dpr;g&&g.scale(dpr,dpr);
  const colores=["#ff5fa2","#ff9cc7","#ffffff","#ffd700","#f7e3a1"],n=Math.round(limita(W*H/6000,70,170));
  const u=limita(Math.min(W,H)/90,4,11);
  const trozos=Array.from({length:n},(_,i)=>({
    x:Math.random()*W,y:-Math.random()*H*.6-10,vx:(Math.random()-.5)*50,vy:H*(.22+Math.random()*.2),
    w:u*(.6+Math.random()*.7),a:Math.random()*6.28,va:(Math.random()-.5)*7,f:Math.random()*6.28,color:colores[i%colores.length]
  }));
  let raf=0,antes=0,total=0;const DUR=4.5;
  const parar=()=>{cancelAnimationFrame(raf);c.remove()};
  const paso=t=>{
    const dt=antes?Math.min(.05,(t-antes)/1000):0;antes=t;total+=dt;
    if(total>=DUR||!g)return parar();
    g.clearRect(0,0,W,H);g.globalAlpha=.88*Math.min(1,(DUR-total)/1.2);
    for(const p of trozos){
      p.x+=(p.vx+Math.sin(total*2+p.f)*22)*dt;p.y+=p.vy*dt;p.a+=p.va*dt;
      g.save();g.translate(p.x,p.y);g.rotate(p.a);g.scale(1,.35+.65*Math.abs(Math.cos(total*3+p.f)));
      g.fillStyle=p.color;g.fillRect(-p.w/2,-p.w*.8,p.w,p.w*1.6);g.restore();
    }
    raf=requestAnimationFrame(paso);
  };
  raf=requestAnimationFrame(paso);
  return parar;
}

/* ---------- nombre ---------- */
function montarNombre(pie,nombre){
  const caja=nodo("tpfc-nombre",pie),letras=[];
  caja.setAttribute("role","status");caja.setAttribute("aria-label",String(nombre==null?"":nombre));
  partirNombre(nombre).forEach((palabra,i)=>{
    if(i)caja.appendChild(document.createTextNode(" "));
    const p=nodo("tpfc-palabra",caja,"span");p.setAttribute("aria-hidden","true");
    palabra.forEach(ch=>{const l=nodo("tpfc-letra",p,"span");l.textContent=ch;letras.push(l)});
  });
  return{caja,letras};
}
/* Reduce la letra hasta que ninguna palabra se salga de ancho ni el bloque de alto. */
function ajustarNombre(caja,W,alto){
  let px=Math.floor(limita(Math.min(alto*.48,W*.12),14,104));
  const cabe=()=>caja.offsetHeight<=alto&&Array.from(caja.querySelectorAll(".tpfc-palabra")).every(p=>p.offsetWidth<=caja.clientWidth-16);
  caja.style.fontSize=px+"px";
  while(px>10&&!cabe())caja.style.fontSize=(--px)+"px";
}

/* ---------- secuencia ---------- */
const hechas=new WeakMap();
function revelar(esc,finalista){
  if(hechas.has(esc))return hechas.get(esc);
  const p=secuencia(esc,finalista||{});hechas.set(esc,p);return p;
}

async function secuencia(esc,finalista){
  const signal=esc.signal;
  if(signal.aborted)return;
  const raiz=esc.raiz,sobre=esc.sobre,pie=esc.pie,limpiezas=[],anims=[];
  const pieAntes=pie.getAttribute("style");
  const ABORTO={};
  let cortar;const abortado=new Promise((_,no)=>{cortar=()=>no(ABORTO)});
  abortado.catch(()=>{});
  const limpiar=()=>{
    cortar();
    anims.splice(0).forEach(a=>a.cancel());
    limpiezas.splice(0).forEach(f=>f());
    pieAntes==null?pie.removeAttribute("style"):pie.setAttribute("style",pieAntes);
  };
  signal.addEventListener("abort",limpiar,{once:true});
  /* toda espera pasa por aquí: si se aborta, la secuencia se corta en ese punto */
  const si=pr=>Promise.race([pr,abortado]).then(v=>{if(signal.aborted)throw ABORTO;return v});
  const anim=(n,cuadros,op)=>{const a=n.animate(cuadros,Object.assign({fill:"both"},op));anims.push(a);return a.finished.catch(()=>{})};
  const espera=ms=>{let t;const pr=new Promise(ok=>{t=setTimeout(ok,ms)});limpiezas.push(()=>clearTimeout(t));return si(pr)};

  try{
    const son=sonido(esc.volumen());limpiezas.push(son.cortar);

    /* 0. precarga de todo lo que se va a ver */
    const [dorso,marco,foto]=await si(Promise.all([
      cargar(base()+"carta-dorso.webp",6000),cargar(base()+"carta-marco.webp",6000),cargar(finalista.img,6000)]));
    const respaldo=foto?null:await si(cargar(base()+"sello-0.webp",4000));

    const carta=nodo("tpfc-carta"),giro=nodo("tpfc-giro",carta);
    const atras=nodo("tpfc-cara tpfc-dorso",giro),cara=nodo("tpfc-cara tpfc-frente",giro),hueco=nodo("tpfc-hueco",cara);
    if(dorso){dorso.className="tpfc-llena";atras.appendChild(dorso)}
    if(foto){foto.className="tpfc-foto";hueco.appendChild(foto)}
    else{hueco.classList.add("tpfc-sin-foto");if(respaldo){respaldo.className="tpfc-emblema";hueco.appendChild(respaldo)}}
    if(marco){marco.className="tpfc-llena";cara.appendChild(marco)}
    limpiezas.push(()=>carta.remove());

    /* 1. el dorso sale acostado desde dentro del sobre, detrás del frente */
    carta.classList.add("tpfc-dentro");
    carta.style.width=DENTRO.ancho*100+"%";carta.style.top=DENTRO.centroY*100+"%";
    esc.capas.tarjeta.appendChild(carta);
    const quieta="translate(-50%,-50%) rotate(-90deg)";
    carta.style.transform=quieta;
    await espera(250);
    son.subir();
    const dy=DENTRO.subida*sobre.offsetWidth;
    await si(anim(carta,[{transform:quieta},{transform:`translate(-50%,calc(-50% - ${dy}px)) rotate(-90deg)`}],
      {duration:1400,easing:"cubic-bezier(.45,.05,.25,1)"}));

    /* 2. ya fuera: pasa a la escena, gira a vertical y se agranda al centro */
    const capa=nodo("tpfc-capa",raiz),destello=nodo("tpfc-destello",capa);
    limpiezas.push(()=>capa.remove());
    const r=carta.getBoundingClientRect();
    anims.splice(0).forEach(a=>a.cancel());
    carta.classList.remove("tpfc-dentro");
    carta.removeAttribute("style");
    capa.appendChild(carta);
    let nombre=null,g=null,alFondo=false;
    const sobreAntes=sobre.getAttribute("style");
    limpiezas.push(()=>sobreAntes==null?sobre.removeAttribute("style"):sobre.setAttribute("style",sobreAntes));
    /* el sobre baja hasta asomar por debajo de la carta; si no, quedaría tapado entero */
    const fondoSobre=()=>({scale:".9",filter:"blur(6px) brightness(.5)",
      translate:`0px ${Math.max(0,g.arriba+g.alto*.9-(sobre.offsetTop+sobre.offsetHeight/2))}px`});
    const colocar=()=>{
      g=distribuir(raiz.clientWidth,raiz.clientHeight);
      Object.assign(carta.style,{left:g.izq+"px",top:g.arriba+"px",width:g.ancho+"px",height:g.alto+"px"});
      Object.assign(destello.style,{left:g.izq+g.ancho/2+"px",top:g.arriba+g.alto/2+"px",width:g.alto*1.9+"px",height:g.alto*1.9+"px"});
      Object.assign(pie.style,{top:g.nombreArriba+"px",bottom:"auto",height:g.nombreAlto+"px"});
      if(alFondo)Object.assign(sobre.style,fondoSobre());
      if(nombre)ajustarNombre(nombre.caja,raiz.clientWidth,g.nombreAlto);
    };
    colocar();
    window.addEventListener("resize",colocar);
    limpiezas.push(()=>window.removeEventListener("resize",colocar));

    const R=raiz.getBoundingClientRect(),esc0=R.width/(raiz.clientWidth||R.width)||1; /* por si el iframe está escalado */
    const dx=(r.left+r.width/2-R.left)/esc0-(g.izq+g.ancho/2),dyy=(r.top+r.height/2-R.top)/esc0-(g.arriba+g.alto/2);
    const s=r.height/esc0/g.ancho; /* acostada, su alto visible es el ancho de la carta */
    await si(anim(carta,[{transform:`translate(${dx}px,${dyy}px) rotate(-90deg) scale(${s})`},{transform:"translate(0,0) rotate(0deg) scale(1)"}],
      {duration:1100,easing:"cubic-bezier(.4,0,.2,1)"}));

    /* 3. el sobre se queda atrás */
    const lejos=fondoSobre();
    await si(anim(sobre,[{scale:"1",translate:"0px 0px",filter:"blur(0px) brightness(1)"},lejos],{duration:900,easing:"ease-in-out"}));
    alFondo=true;Object.assign(sobre.style,fondoSobre());
    anims[anims.length-1].cancel();
    await espera(450);

    /* 4. volteo */
    son.girar();
    anim(carta,[{transform:"scale(1)"},{transform:"scale(1.04)",offset:.5},{transform:"scale(1)"}],{duration:1100,easing:"ease-in-out"});
    await si(anim(giro,[{transform:"rotateY(0deg)"},{transform:"rotateY(180deg)"}],{duration:1100,easing:"cubic-bezier(.6,0,.3,1)"}));

    /* 5. destello, acorde y confeti (el confeti cae por detrás del nombre) */
    son.celebrar();
    anim(destello,[{opacity:0,scale:".3"},{opacity:1,scale:"1",offset:.25},{opacity:.35,scale:"1.1"}],{duration:1600,easing:"ease-out"});
    limpiezas.push(confeti(raiz,pie));

    /* 6. nombre letra por letra */
    await espera(300);
    nombre=montarNombre(pie,finalista.nombre);
    limpiezas.push(()=>nombre.caja.remove());
    ajustarNombre(nombre.caja,raiz.clientWidth,g.nombreAlto);
    const paso=Math.min(90,1100/Math.max(1,nombre.letras.length));
    await si(Promise.all(nombre.letras.map((l,i)=>anim(l,
      [{opacity:0,transform:"translateY(.6em) scale(.4)"},{opacity:1,transform:"translateY(-.12em) scale(1.15)",offset:.65},{opacity:1,transform:"none"}],
      {duration:520,delay:i*paso,easing:"ease-out"}))));
  }catch(e){
    if(e!==ABORTO&&!signal.aborted){limpiar();signal.removeEventListener("abort",limpiar);hechas.delete(esc);throw e}
  }
}

TPFinal.carta={revelar,_:{distribuir,partirNombre,RATIO,DENTRO}};
})();
