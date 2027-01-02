/* Tarea D: TPFinal.sello.abrir(esc) -> Promise<void> (se resuelve con la tapa abierta).
   Si esc.signal se aborta, limpia todo y la promesa queda sin resolver. */
window.TPFinal=window.TPFinal||{};
(()=>{
const T=720;                              /* lado de las imágenes del sello */
const CX=348,CY=318;                      /* corazón */
/* Zonas del lazo (coordenadas de la imagen). Es tela: no se corta con la cera. */
const LAZO=[[[212,470],[292,522],[240,640],[205,605],[150,610]],
            [[428,522],[508,468],[575,605],[515,600],[480,640]]];
const azar=(a,b)=>a+Math.random()*(b-a);

function trazar(g,p){g.moveTo(p[0][0],p[0][1]);for(let i=1;i<p.length;i++)g.lineTo(p[i][0],p[i][1]);g.closePath()}
function recorte(img,dibujarRuta,regla){
  const c=document.createElement("canvas");c.width=c.height=T;
  const g=c.getContext("2d");g.beginPath();dibujarRuta(g);g.clip(regla||"nonzero");g.drawImage(img,0,0,T,T);
  return c;
}
/* Trozos de cera: sectores irregulares en dos anillos. Vecinos comparten vértices, así no quedan huecos. */
function fragmentos(img){
  const N=9,ang=[],medio=[],fuera=[];
  for(let i=0;i<N;i++){
    const a=(i+azar(-.22,.22))/N*Math.PI*2,r=azar(105,165),b=a+azar(-.16,.16);
    ang.push(a);medio.push([CX+Math.cos(b)*r,CY+Math.sin(b)*r]);fuera.push([CX+Math.cos(a)*520,CY+Math.sin(a)*520]);
  }
  const sinLazo=recorte(img,g=>{g.rect(0,0,T,T);LAZO.forEach(p=>trazar(g,p))},"evenodd");
  const piezas=[];
  for(let i=0;i<N;i++){
    const j=(i+1)%N,am=ang[i]+((ang[j]-ang[i]+Math.PI*2)%(Math.PI*2))/2;
    const arco=[CX+Math.cos(am)*520,CY+Math.sin(am)*520];
    [[[CX,CY],medio[i],medio[j]],[medio[i],fuera[i],arco,fuera[j],medio[j]]].forEach(p=>{
      const x=p.reduce((s,q)=>s+Math.min(T,Math.max(0,q[0])),0)/p.length,
            y=p.reduce((s,q)=>s+Math.min(T,Math.max(0,q[1])),0)/p.length;
      piezas.push({c:recorte(sinLazo,g=>trazar(g,p)),x,y});
    });
  }
  return piezas;
}

TPFinal.sello={
  abrir(esc){return new Promise(resolver=>{
    const{sobre,capas,raiz,signal}=esc;
    if(signal.aborted)return;
    const quieto=matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timers=new Set(),anims=new Set(),parts=[];
    let toques=0,ocupado=true,audio=null,raf=0,previo=0,tapaInicio=0,terminado=false;

    const crear=(etq,clase,padre)=>{const e=document.createElement(etq);e.className=clase;padre.appendChild(e);return e};
    const fotos=[0,1,2,3,4].map(n=>{
      const i=crear("img","tpf-d-capa"+(n?"":" tpf-d-visible"),capas.sello);
      i.alt="";i.draggable=false;i.src=TPFinal.base+"sello-"+n+".webp";return i;
    });
    const brillo=crear("div","tpf-d-brillo",capas.sello);
    const boton=crear("button","tpf-d-boton",capas.sello);
    boton.type="button";
    const etiquetar=()=>boton.setAttribute("aria-label",`Romper el sello: faltan ${5-toques} toques`);etiquetar();
    const lienzo=crear("canvas","tpf-d-lienzo",raiz),g=lienzo.getContext("2d");

    const luego=(f,ms)=>{const t=setTimeout(()=>{timers.delete(t);f()},ms);timers.add(t)};
    const animar=(el,cuadros,op)=>{if(!el.animate)return;const a=el.animate(cuadros,op);anims.add(a);a.onfinish=()=>anims.delete(a)};
    const cerrarAudio=()=>{if(audio){audio.close().catch(()=>{});audio=null}};

    /* ---- sonido ---- */
    function crujido(nivel){
      const vol=esc.volumen(),AC=window.AudioContext||window.webkitAudioContext;
      if(!vol||!AC)return;
      try{
        audio=audio||new AC();
        if(audio.state==="suspended")audio.resume();
        const t=audio.currentTime,fin=nivel===5?.55:.16+nivel*.025;
        const buf=audio.createBuffer(1,Math.ceil(audio.sampleRate*fin),audio.sampleRate),d=buf.getChannelData(0);
        let chasquido=0;
        for(let i=0;i<d.length;i++){
          if(Math.random()<.0015*nivel)chasquido=1;
          chasquido*=.992;
          d[i]=(Math.random()*2-1)*(chasquido+.25*(1-i/d.length))*(1-i/d.length);
        }
        const s=audio.createBufferSource(),f=audio.createBiquadFilter(),v=audio.createGain();
        s.buffer=buf;f.type="bandpass";f.frequency.value=2600-nivel*260;f.Q.value=.8;
        v.gain.value=Math.min(1,(.45+nivel*.11)*vol);
        s.connect(f).connect(v).connect(audio.destination);s.start(t);
        const o=audio.createOscillator(),vo=audio.createGain();
        o.frequency.setValueAtTime(170,t);o.frequency.exponentialRampToValueAtTime(45,t+.18);
        vo.gain.setValueAtTime(Math.max(.001,(.25+nivel*.09)*vol),t);vo.gain.exponentialRampToValueAtTime(.001,t+.22);
        o.connect(vo).connect(audio.destination);o.start(t);o.stop(t+.25);
      }catch(e){/* sin audio: se sigue igual */}
    }

    /* ---- canvas: partículas y trozos ---- */
    function caja(){
      const r=raiz.getBoundingClientRect(),s=capas.sello.getBoundingClientRect(),p=Math.min(2,devicePixelRatio||1);
      if(lienzo.width!==Math.round(r.width*p)||lienzo.height!==Math.round(r.height*p)){lienzo.width=Math.round(r.width*p);lienzo.height=Math.round(r.height*p)}
      g.setTransform(p,0,0,p,0,0);
      return{x:s.left-r.left,y:s.top-r.top,k:s.width/T,alto:r.height};
    }
    function chispas(n){
      const b=caja(),x=b.x+CX*b.k,y=b.y+CY*b.k,u=b.k*T;
      for(let i=0;i<n;i++){
        const a=azar(0,Math.PI*2),v=azar(.4,1.5)*u;
        parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-u*.3,g:u*2.2,vida:azar(.4,.8),t:0,
          radio:azar(.006,.016)*u,color:Math.random()<.3?"#ffffff":Math.random()<.5?"#ff8bc8":"#ff2d8c"});
      }
    }
    function pintar(ahora){
      raf=0;
      const dt=previo?Math.min(.034,(ahora-previo)/1000):.016;previo=ahora;
      const b=caja();g.clearRect(0,0,lienzo.width,lienzo.height);
      for(let i=parts.length-1;i>=0;i--){
        const p=parts[i];p.t+=dt;
        if(p.t>=p.vida||p.y>b.alto+T){parts.splice(i,1);continue}
        p.vy+=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;
        g.save();g.globalAlpha=Math.min(1,(1-p.t/p.vida)*2.5);g.translate(p.x,p.y);
        if(p.c){p.giro+=p.w*dt;g.rotate(p.giro);g.scale(b.k,b.k);g.drawImage(p.c,-p.ox,-p.oy)}
        else{g.fillStyle=p.color;g.beginPath();g.arc(0,0,p.radio,0,Math.PI*2);g.fill()}
        g.restore();
      }
      if(tapaInicio)girar(ahora);
      if(parts.length||tapaInicio)seguir();else previo=0;
    }
    function seguir(){if(!raf)raf=requestAnimationFrame(pintar)}

    /* ---- estallido y tapa ---- */
    function estallar(){
      boton.remove();brillo.style.transition="opacity .6s,scale .6s";brillo.style.scale="1.7";brillo.style.opacity="0";
      fotos.forEach(f=>f.classList.remove("tpf-d-visible"));
      if(quieto){
        animar(fotos[4],[{opacity:1},{opacity:0}],{duration:250});
        luego(abrirTapa,300);return;
      }
      const b=caja(),u=b.k*T;
      fragmentos(fotos[4]).forEach(f=>{
        const dx=f.x-CX,dy=f.y-CY,l=Math.hypot(dx,dy)||1,v=azar(.25,.65)*u;
        parts.push({c:f.c,ox:f.x,oy:f.y,x:b.x+f.x*b.k,y:b.y+f.y*b.k,vx:dx/l*v,vy:dy/l*v-azar(.15,.45)*u,
          g:u*3.4,giro:0,w:azar(-5,5),t:0,vida:azar(1,1.4)});
      });
      /* el lazo cae entero y se desvanece */
      const lazo=recorte(fotos[0],c=>LAZO.forEach(p=>trazar(c,p)));
      parts.push({c:lazo,ox:360,oy:550,x:b.x+360*b.k,y:b.y+550*b.k,vx:0,vy:0,g:u*.7,giro:0,w:.12,t:0,vida:1.1});
      chispas(46);seguir();
      luego(abrirTapa,650);
    }
    function abrirTapa(){
      sobre.classList.add("abierto");
      if(quieto){
        poner(180);animar(capas.tapa,[{opacity:0},{opacity:1}],{duration:300});
        luego(fin,320);return;
      }
      tapaInicio=performance.now();seguir();
    }
    function poner(a){
      capas.tapaFuera.style.filter=a>.5?"none":""; /* filter + 3D deja un recorte sobre la bisagra */
      capas.tapa.style.transform=`rotateX(${a}deg)`;
      capas.tapa.style.zIndex=a>90?"2":"";
    }
    function girar(ahora){
      const p=Math.max(0,Math.min(1,(ahora-tapaInicio)/1100)),s=p<.5?4*p*p*p:1-Math.pow(-2*p+2,3)/2;
      poner(180*s);
      if(p===1){tapaInicio=0;fin()}
    }
    function fin(){
      terminado=true;resolver();
      luego(()=>{cerrarAudio();if(!parts.length){lienzo.remove();brillo.remove();capas.sello.style.pointerEvents="none"}},1200);
    }

    /* ---- toques ---- */
    function tocar(){
      if(ocupado||signal.aborted||toques>=5)return;
      ocupado=true;toques++;etiquetar();crujido(toques);
      if(toques===5){estallar();return}
      fotos[toques-1].classList.remove("tpf-d-visible");fotos[toques].classList.add("tpf-d-visible");
      brillo.style.opacity=String(.2+toques*.18);brillo.style.scale=String(.4+toques*.14);
      if(!quieto){
        const m=2+toques*1.6;
        animar(sobre,[{translate:"0 0",rotate:"0deg"},{translate:`${-m}px 1px`,rotate:`${-m/6}deg`},{translate:`${m}px -1px`,rotate:`${m/6}deg`},
          {translate:`${-m/2}px 0`,rotate:"0deg"},{translate:"0 0",rotate:"0deg"}],{duration:320,easing:"ease-out"});
        chispas(6+toques*5);seguir();
      }
      luego(()=>{ocupado=false},350);
    }
    boton.addEventListener("click",tocar);
    boton.addEventListener("keyup",e=>{if(e.key==="Tab")boton.classList.add("tpf-d-foco")});
    boton.addEventListener("keydown",e=>{if(e.repeat&&(e.key==="Enter"||e.key===" "))e.preventDefault()});

    signal.addEventListener("abort",()=>{
      timers.forEach(clearTimeout);timers.clear();
      anims.forEach(a=>a.cancel());anims.clear();
      cancelAnimationFrame(raf);parts.length=0;tapaInicio=0;cerrarAudio();
      lienzo.remove();if(!terminado)boton.remove();
    },{once:true});

    /* listo cuando todo está decodificado */
    Promise.all([...fotos,capas.tapaFuera,capas.tapaDentro].map(i=>i.decode?i.decode().catch(()=>{}):0)).then(()=>{
      if(signal.aborted)return;
      ocupado=false;boton.focus({preventScroll:true});
    });
  })}
};
})();
