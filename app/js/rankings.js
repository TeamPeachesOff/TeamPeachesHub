/* ---------- v3.60: menú del 🏆 + Ranking de anuario ---------- */
document.getElementById("tmEntregasBtn").onclick = mostrarListaPeriodos_;
document.getElementById("tmAnuarioBtn").onclick = mostrarAniosRanking_;

/* Interruptores de años del AnuarioHub (Staff) */
function pintarAniosHub_(c){
  const todos=anuAniosTodos_();
  c.innerHTML='<div style="font-size:12px;color:var(--text-dim);margin-bottom:4px;">Años que se muestran</div>'+todos.map(y=>`<label style="display:flex;justify-content:space-between;align-items:center;padding:8px 4px;font-weight:800;cursor:pointer;">${y}<input type="checkbox" role="switch" data-anio="${y}" ${anuAnioVisible_(y)?"checked":""} style="width:20px;height:20px;accent-color:#ef0870;"></label>`).join("");
  c.querySelectorAll("[data-anio]").forEach(x=>x.onchange=async()=>{
    const anios=[...c.querySelectorAll("[data-anio]:checked")].map(i=>Number(i.dataset.anio));
    if(!anios.length){ x.checked=true; toast("Deja al menos un año visible"); return; }
    const r=await apiPost({action:"guardarAnuarioAnios",anios},"Guardando...");
    if(r.ok){ DB.anuarioAnios=r.anuarioAnios||anios; toast("Años del AnuarioHub guardados"); }
    else{ x.checked=!x.checked; toast("No se guardó: falta actualizar Code.gs ("+(r.error||"")+")"); }
  });
}
function anuRankAnios_(){
  const ys=new Set([2025,2026]);
  (DB.anuario||[]).forEach(e=>{ try{ const d=anuFechaTarjeta_(e); if(d&&!isNaN(d)) ys.add(d.getFullYear()); }catch(_){} });
  return [...ys].filter(y=>anuAnioVisible_(y)).sort((a,b)=>a-b);
}
/* Botón cuadrado de un año: piezas de la portada de ese año (sin título ni durazno) + SOLO el año */
function anuYearBtnHTML_(anio,t){
  const B=t&&t._b, c=t&&t.capas, e=t&&t.escena;
  let art="", paper=(typeof anuColor_==="function")?anuColor_(t):"#fcf5ef", artStyle="";
  if(c){
    const cb=B+(c.carpeta||"capas/"), E=c.esquinas||{};
    art=["it","ib","dt","db"].filter(k=>E[k]).map(k=>`<img class="ayb-p ayb-${k}" src="${cb}${k}.webp" alt="" draggable="false" style="--pw:${E[k].w}">`).join("");
  } else if(e){
    const eb=B+(e.carpeta||"escena/"), g=e.v||e.h;
    if(g&&g.piezas){
      const k=v=>`calc(var(--u)*${v})`;
      artStyle=`--u:calc(100cqw / ${g.ancho||100});`;
      art=(e.orden||[]).filter(n=>g.piezas[n]).map(n=>{ const p=g.piezas[n]; let r=`width:${k(p.w)};`;
        if(p.l!=null) r+=`left:${k(p.l)};`; if(p.r!=null) r+=`right:${k(p.r)};`;
        if(p.t!=null) r+=`top:${k(p.t)};`; if(p.b!=null) r+=`bottom:${k(p.b)};`;
        if(p.m!=null) r+=`top:calc(50% + ${k(p.m)});`;
        return `<img src="${eb}${n}.webp" alt="" draggable="false" style="${r}">`; }).join("");
    }
  }
  const yr = (t&&t.anioImg) ? `<img class="ayb-yimg" src="${B+t.anioImg}" alt="${anio}" draggable="false">` : `<span class="ayb-ytxt">${anio}</span>`;
  return {paper, html:`<span class="ayb-art" style="${artStyle}">${art}</span><span class="ayb-year">${yr}</span>`};
}
/* v3.64: las tarjetas de año se guardan ya armadas (localStorage) la primera vez que se crean. Al abrir el ranking se pintan al instante
   desde esa copia; el tema.json solo se vuelve a pedir por detrás y la tarjeta se repinta únicamente si algo cambió. Además se
   «calientan» unos segundos después de abrir la app, y sus imágenes quedan en el caché del service worker. */
const ANU_YR_CK_="tph_anuyr_v1_";
function anuYrCacheGet_(y){ try{ const o=JSON.parse(localStorage.getItem(ANU_YR_CK_+y)); return o&&o.html?o:null; }catch(_){ return null; } }
function anuYrCacheSet_(y,r){ try{ localStorage.setItem(ANU_YR_CK_+y,JSON.stringify({paper:r.paper,html:r.html})); }catch(_){} }
function anuYrPintar_(b,r){ b.style.setProperty("--paper",r.paper); b.innerHTML=r.html; }
function anuYrPrecarga_(r){ try{ (String(r.html).match(/src="([^"]+)"/g)||[]).forEach(s=>{ const im=new Image(); im.decoding="async"; im.src=s.slice(5,-1); }); }catch(_){} }
function anuRankWarm_(){
  try{ anuRankAnios_().forEach(y=>{
    let p; try{ p=anuTema_(y); }catch(_){ return; }
    Promise.resolve(p).then(t=>{ if(!t) return; const r=anuYearBtnHTML_(y,t); anuYrCacheSet_(y,r); anuYrPrecarga_(r); }).catch(()=>{});
  }); }catch(_){}
}
setTimeout(anuRankWarm_,4000);
function mostrarAniosRanking_(){
  trofeoVista_("chambeadoresAnuarioListaView");
  const el=document.getElementById("chambeadoresAnuarioAnios");
  const anios=anuRankAnios_();
  el.innerHTML=anios.map(y=>`<button type="button" class="anu-yr-btn" data-anio="${y}" aria-label="Anuario ${y}"><span class="ayb-year"><span class="ayb-ytxt">${y}</span></span></button>`).join("");
  el.querySelectorAll("[data-anio]").forEach(b=>b.onclick=()=>abrirRankingAnuario_(Number(b.dataset.anio)));
  anios.forEach(y=>{
    const b0=el.querySelector(`[data-anio="${y}"]`), c=anuYrCacheGet_(y);
    if(b0&&c) anuYrPintar_(b0,c);                       // al instante, sin esperar red
    let p; try{ p=anuTema_(y); }catch(_){ p=Promise.resolve(null); }
    Promise.resolve(p).catch(()=>null).then(t=>{
      if(!t) return;                                    // sin tema (sin conexión): se queda la copia guardada
      const b=el.querySelector(`[data-anio="${y}"]`); if(!b) return;
      const r=anuYearBtnHTML_(y,t);
      if(!c||c.html!==r.html||c.paper!==r.paper){ anuYrPintar_(b,r); anuYrCacheSet_(y,r); }
      anuYrPrecarga_(r);
    });
  });
}
const RK_CORONA_='<img class="rk-corona" src="app/img/corona.webp" alt="">';
/* v7.28: color del podio = el que predomina en la foto (mismo método que el Piano vocal), llevado a un tono vivo.
   Si la foto es gris o no se puede leer, devuelve null y queda el color del puesto. */
function rkColores_(url){
  return anuColorCara_(url).then(c=>{
    const h=c&&(/hsl\((\d+)/.exec(c)||[])[1]; if(h==null) return null;
    const tono=l=>`hsl(${h}, 92%, ${l}%)`;
    const claro=h>40&&h<200; /* amarillos, verdes y celestes se ven más claros: se bajan un poco para que se lea el blanco */
    return {ring:tono(claro?45:52),c1:tono(claro?52:63),c2:tono(claro?38:48)};
  });
}
function rkPintarPodio_(el){
  el.querySelectorAll(".podio-col").forEach(col=>{
    const img=col.querySelector(".pd-av"); if(!img) return;
    rkColores_(img.getAttribute("src")).then(k=>{ if(!k) return; col.style.setProperty("--mc",k.ring); col.style.setProperty("--mc1",k.c1); col.style.setProperty("--mc2",k.c2); });
  });
}
function abrirRankingAnuario_(anio){
  trofeoVista_("chambeadoresAnuarioRankingView");
  document.getElementById("chambeadoresAnuarioTitulo").textContent=`Anuario ${anio}`;
  const cuenta={};
  const {porLinea,porActividad}=medIndicesEnt_();
  /* Cada persona de una línea cuenta por separado («a, b», «a y b», «a & b» o entrega vinculada a varios): misma regla que las medallas. */
  const sumar=(e,texto,tipo)=>{
    parseWinnerLines(texto).forEach(w=>{
      const miembros=medMiembrosLinea_(e,w,porLinea,porActividad);
      const quienes=miembros.length?miembros.map(m=>({m,nm:m.nombre})):String(w.nombre||"").split(/[,،]/).map(x=>x.trim()).filter(Boolean).map(nm=>({m:null,nm}));
      quienes.forEach(({m,nm})=>{
        const id=m?"m"+m.id:"n"+anuKey_(nm); if(id==="n") return;
        const o=cuenta[id]||(cuenta[id]={m,nombre:String(nm||"").replace(/@/g,""),mejorCancion:0,mejorDoblaje:0,menciones:0,grupales:0}); o[tipo]++;
      });
    });
  };
  (DB.anuario||[]).forEach(e=>{
    let d=null; try{ d=anuFechaTarjeta_(e); }catch(_){}
    if(!d||isNaN(d)||d.getFullYear()!==anio) return;
    sumar(e,e.ganadorCanto,"mejorCancion"); sumar(e,e.ganadorDoblaje,"mejorDoblaje");
    sumar(e,e.mencionesHonorificas,"menciones"); sumar(e,e.grupales,"grupales");
  });
  /* «grupales» se cuenta por dentro (o.grupales) pero NO suma al total ni se muestra */
  const filas=Object.values(cuenta).map(o=>({...o,total:o.mejorCancion+o.mejorDoblaje+o.menciones})).filter(o=>o.total>0)
    .sort((a,b)=>b.total-a.total||(b.mejorCancion+b.mejorDoblaje)-(a.mejorCancion+a.mejorDoblaje)||String(a.nombre).localeCompare(String(b.nombre))).slice(0,10);
  const el=document.getElementById("chambeadoresAnuarioTop"), shBtn=document.getElementById("chambeadoresAnuarioShareBtn");
  _rankShare_=null; shBtn.classList.add("hidden");
  if(!filas.length){ el.innerHTML=`<div style="color:var(--text-dim);font-size:13px;">Todavía no hay reconocimientos en el anuario de ${anio}.</div>`; return; }
  /* v3.64: datos para la imagen de «Compartir» */
  const _pl=(n,s,p)=>n+" "+(n===1?s:p);
  _rankShare_={titulo:`Anuario ${anio}`,sub:"Ranking de reconocimientos",archivo:`ranking-anuario-${anio}`,
    items:filas.map(f=>({nombre:f.m?f.m.nombre:f.nombre,avatar:f.m?(f.m.avatarUrl||""):"",total:f.total,
      detalle:[f.mejorCancion?_pl(f.mejorCancion,"canción","canciones"):"",f.mejorDoblaje?_pl(f.mejorDoblaje,"doblaje","doblajes"):"",f.menciones?_pl(f.menciones,"mención","menciones"):""].filter(Boolean).join(" · ")}))};
  shBtn.classList.remove("hidden");
  const dg=(ic,n,t)=>n?`<span class="dg" title="${t}">${TI[ic]}${n}</span>`:"";
  const desg=f=>`<div class="chambeador-desglose">${dg("crown",f.mejorCancion,"Mejor canción")+dg("studio",f.mejorDoblaje,"Mejor doblaje")+dg("ribbon",f.menciones,"Mención honorífica")}</div>`;
  const podioItems=filas.slice(0,3).map(f=>({mid:f.m?f.m.id:"",nombre:f.m?f.m.nombre:f.nombre,avatar:f.m?(f.m.avatarUrl||LOGO_DEFAULT):LOGO_DEFAULT,total:f.total,extra:desg(f)}));
  el.innerHTML=podioHTML_(podioItems)+filas.slice(3).map((f,k)=>{
    const i=k+3;
    return `<div class="chambeador-row"${f.m?` data-chambeador-id="${escAttr(String(f.m.id))}" role="button" tabindex="0"`:""}>
      <div class="chambeador-puesto">${i+1}</div>
      <img src="${escAttr(f.m?(f.m.avatarUrl||LOGO_DEFAULT):LOGO_DEFAULT)}" onerror="this.onerror=null;this.src='${LOGO_DEFAULT}';">
      <div class="chambeador-nombre">${escHtml(f.m?f.m.nombre:f.nombre)}${desg(f)}</div>
      <div class="chambeador-total">${f.total}</div>
    </div>`;
  }).join("");
  rkPintarPodio_(el);
  el.querySelectorAll("[data-chambeador-id]").forEach(fila=>{
    const abrir=()=>{
      openMemberModal(fila.dataset.chambeadorId);
      if(document.getElementById("memberModal").classList.contains("open")) document.getElementById("memberModal").classList.add("sobre-chambeadores");
    };
    fila.onclick=abrir;
    fila.onkeydown=e=>{ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); abrir(); } };
  });
  peachConfetti_(850);
}

/* ---------- v3.64: «Compartir» al final de cada ranking (imagen PNG, igual que en el Anuario) ---------- */
let _rankShare_=null;
document.getElementById("chambeadoresShareBtn").onclick=()=>{ if(_rankShare_) rankCompartir_(_rankShare_); else toast("Todavía no hay nada que compartir 🍑"); };
document.getElementById("chambeadoresAnuarioShareBtn").onclick=()=>{ if(_rankShare_) rankCompartir_(_rankShare_); else toast("Todavía no hay nada que compartir 🍑"); };

/* ---------- v3.65: confeti de papel en canvas dentro del podio (~5 s) ----------
   Antes eran ~46 emojis animados con CSS: se veían chiquitos y amontonados como un bloque cayendo, y el celular se trababa
   repintándolos. Ahora es un solo <canvas>: dos cañones de confeti salen de las esquinas, luego cae una llovizna suave.
   Cada pieza tiene gravedad, resistencia del aire, vaivén y giro 3D (se "voltea" como papel de verdad); el tiempo va por
   delta (si un frame se retrasa, la animación no da saltos) y se detiene sola cuando ya no queda nada. */
let _pcfSt_=null, _pcfRaf_=null, _pcfCv_=null, _pcfPeach_=null;
function _pcfSprite_(){                                   // 🍑 se dibuja UNA vez y se reutiliza (no se pinta texto en cada frame)
  if(_pcfPeach_) return _pcfPeach_;
  const c=document.createElement("canvas"), n=64; c.width=c.height=n;
  const x=c.getContext("2d"); x.font=(n*.78)+"px 'Apple Color Emoji','Segoe UI Emoji','Noto Color Emoji',sans-serif"; x.textAlign="center"; x.textBaseline="middle"; x.fillText("🍑",n/2,n/2+2);
  return (_pcfPeach_=c);
}
function peachConfettiStop_(){
  clearTimeout(_pcfSt_); if(_pcfRaf_){ cancelAnimationFrame(_pcfRaf_); _pcfRaf_=null; }
  if(_pcfCv_){ _pcfCv_.remove(); _pcfCv_=null; }
}
function peachConfetti_(retraso){
  peachConfettiStop_();
  _pcfSt_=setTimeout(()=>{
    try{ if(window.matchMedia&&matchMedia("(prefers-reduced-motion:reduce)").matches) return; }catch(_){}
    const modal=document.getElementById("chambeadoresModal");
    if(!modal||!modal.classList.contains("open")) return;
    const podio=[...modal.querySelectorAll(".podio")].find(p=>p.offsetParent!==null); if(!podio) return;   // el podio que se está viendo
    const W=podio.clientWidth, H=podio.clientHeight; if(!W||!H) return;
    const dpr=Math.min(window.devicePixelRatio||1,2);
    const cv=document.createElement("canvas"); cv.className="pcf"; cv.setAttribute("aria-hidden","true");
    cv.width=Math.round(W*dpr); cv.height=Math.round(H*dpr);
    podio.appendChild(cv); _pcfCv_=cv;
    const ctx=cv.getContext("2d"); ctx.scale(dpr,dpr);
    const R=(a,b)=>a+Math.random()*(b-a), TAU=Math.PI*2;
    const COL=["#FF006A","#FF5C9D","#FF8FBF","#B200FE","#CF5CFF","#00B8FF","#6ED8FF","#FFD23F","#FFF1B8","#FFFFFF"];
    const P=[];
    const nueva=(x,y,vx,vy,espera,vida)=>{
      const k=Math.random(), forma=k<.07?"peach":k<.20?"cinta":k<.42?"punto":"papel";
      const w=forma==="cinta"?R(2.5,3.5):forma==="punto"?R(3.5,5.5):R(5,8.5);
      P.push({x,y,vx,vy,t:-espera,vida,forma,w,
        h:forma==="cinta"?R(13,20):forma==="punto"?w:R(8,13),
        c:COL[(Math.random()*COL.length)|0],
        rot:R(0,TAU), vr:R(-5,5),                     // giro plano
        fl:R(0,TAU), vf:R(5,11),                      // volteo 3D (cos → aplasta la pieza como papel que gira)
        sw:R(0,TAU), vs:R(2,4.2), as:R(14,34),        // vaivén lateral al caer
        pr:R(.55,1)});                                // “peso” (las ligeras flotan más)
    };
    // cañones en las dos esquinas de arriba (salen hacia adentro y arriba) + llovizna fina que cae desde arriba
    for(let i=0;i<26;i++){
      const a1=R(-1.12,-.62), v1=R(380,640);                     // izquierda → derecha/arriba
      nueva(W*.04,H*.42,Math.cos(a1)*v1,Math.sin(a1)*v1,R(0,.16),R(3.4,4.4));
      const a2=R(-2.52,-2.02), v2=R(380,640);                    // derecha → izquierda/arriba
      nueva(W*.96,H*.42,Math.cos(a2)*v2,Math.sin(a2)*v2,R(0,.16),R(3.4,4.4));
    }
    for(let i=0;i<34;i++) nueva(R(.04,.96)*W,R(-30,-6),R(-18,18),R(30,90),R(.25,2.1),R(3.0,3.9));

    let ult=performance.now(), tot=0;
    const paso=ahora=>{
      let dt=(ahora-ult)/1000; ult=ahora; if(dt>.05) dt=.05;     // un frame lento no hace “saltar” las piezas
      tot+=dt; ctx.clearRect(0,0,W,H);
      let vivas=0;
      for(const q of P){
        q.t+=dt; if(q.t<0){ vivas++; continue; }
        if(q.t>q.vida||q.y>H+24) continue;
        vivas++;
        // aire: frena rápido lo disparado y limita la caída (velocidad terminal suave según el peso)
        const arr=Math.pow(.045,dt*q.pr*.9);
        q.vx*=arr; q.vy*=arr;                                     // arrastre
        q.vy+=620*q.pr*dt;                                        // gravedad
        const term=105+q.pr*85; if(q.vy>term) q.vy+=(term-q.vy)*Math.min(1,dt*7);
        q.sw+=q.vs*dt; q.fl+=q.vf*dt; q.rot+=q.vr*dt;
        q.x+=(q.vx+Math.cos(q.sw)*q.as)*dt; q.y+=q.vy*dt;
        // rebote suave en las paredes para que nada se quede cortado en el borde
        if(q.x<-12) q.x=W+10; else if(q.x>W+12) q.x=-10;
        const nacer=Math.min(1,q.t/.12), morir=Math.min(1,Math.max(0,(q.vida-q.t)/.7));
        const alfa=nacer*morir; if(alfa<=0) continue;
        ctx.globalAlpha=alfa;
        ctx.save(); ctx.translate(q.x,q.y); ctx.rotate(q.rot);
        const vol=Math.cos(q.fl);                                  // -1..1
        if(q.forma==="peach"){
          const s=15*(.55+.45*Math.abs(vol)); ctx.rotate(Math.sin(q.sw)*.5-q.rot);
          ctx.drawImage(_pcfSprite_(),-s/2,-s/2,s,s);
        } else if(q.forma==="punto"){
          ctx.scale(1,Math.max(.25,Math.abs(vol))); ctx.fillStyle=q.c; ctx.beginPath(); ctx.arc(0,0,q.w/2,0,TAU); ctx.fill();
        } else {
          ctx.scale(1,vol);                                        // el volteo 3D
          ctx.fillStyle=q.c; ctx.fillRect(-q.w/2,-q.h/2,q.w,q.h);
          if(vol<0){ ctx.fillStyle="rgba(0,0,0,.16)"; ctx.fillRect(-q.w/2,-q.h/2,q.w,q.h); }   // el “reverso” se ve un poco más oscuro
        }
        ctx.restore();
      }
      ctx.globalAlpha=1;
      if(vivas>0&&tot<7&&cv.isConnected&&modal.classList.contains("open")) _pcfRaf_=requestAnimationFrame(paso);
      else { _pcfRaf_=null; cv.remove(); if(_pcfCv_===cv) _pcfCv_=null; }
    };
    _pcfRaf_=requestAnimationFrame(paso);
  },retraso||0);
}

// ---------- Vista 3 (Staff): agregar periodo ----------
document.getElementById("agregarPeriodoBtn").onclick=()=>{
  document.getElementById("per_nombre").value="";
  document.getElementById("per_inicio").value="";
  document.getElementById("per_fin").value="";
  trofeoVista_("chambeadoresFormView");
};
document.getElementById("guardarPeriodoBtn").onclick=async()=>{
  const nombre = document.getElementById("per_nombre").value.trim();
  const fechaInicio = document.getElementById("per_inicio").value;
  const fechaFin = document.getElementById("per_fin").value;
  if(!nombre){ toast("Ponele un nombre al periodo (ej: 2026)"); return; }
  if(!fechaInicio || !fechaFin){ toast("Faltan la fecha de inicio o de fin"); return; }
  if(new Date(fechaInicio) > new Date(fechaFin)){ toast("La fecha de inicio no puede ser después de la fecha de fin"); return; }
  const data = {id:"PERIODO-"+Date.now(), nombre, fechaInicio, fechaFin};
  const r = await apiPost({action:"agregarPeriodo", data}, "Guardando periodo...");
  if(r.ok){ toast("Periodo agregado 🏆"); await cargarDatos(); mostrarListaPeriodos_(); } else toast("Error: "+(r.error||""));
};

// ---------- Vista 2: top del periodo elegido (o "General") ----------
function abrirRankingPeriodo_(periodoId){
  chambeadoresPeriodoSel_ = periodoId==="general" ? null : (DB.periodos||[]).find(p=>String(p.id)===String(periodoId)) || null;
  trofeoVista_("chambeadoresRankingView");
  if(!getSwitchPillValue("chambeadoresCategoriaSwitch")) setSwitchPill("chambeadoresCategoriaSwitch","canto");
  renderChambeadores();
}
// FIX (el filtro por periodo no filtraba nada, contaba TODO el historial siempre):
// p.fechaInicio/p.fechaFin llegan del backend como Date de la hoja "Periodos", que al pasar por
// JSON.stringify se convierten a texto ISO completo con hora ("2026-01-01T06:00:00.000Z"), no al
// "2026-01-01" plano que se guardó desde el <input type="date">. El código anterior le pegaba
// "T00:00:00" a ese texto tal cual, y el resultado ("...000ZT00:00:00") es una fecha inválida
// (Invalid Date). Con inicio/fin inválidos, CUALQUIER comparación (f<inicio, f>fin) da false, así
// que la entrega nunca se descartaba y terminaba contando todo, sin importar el periodo elegido.
// La solución: quedarse solo con el año-mes-día (los primeros 10 caracteres del ISO sirven igual
// si viene con hora que si no) y comparar como texto "yyyy-MM-dd", que ordena igual que una fecha
// real sin tener que pasar por new Date() ni pelear con husos horarios (mismo truco que fmtFecha).
function soloYMD_(v){
  if(!v) return null;
  const m = String(v).match(/^(\d{4}-\d{2}-\d{2})/);
  return m ? m[1] : null;
}
// De qué fecha se agarra cada entrega para decidir en qué periodo cae: la fecha de ENTREGA de la
// actividad a la que pertenece (act.fechaFin, el corte que Staff le puso a esa actividad), no la
// fecha en que se registró/asignó la entrega en el sistema (e.fecha) -- así una entrega cargada
// tarde (ej. con "Pasar Lista" varias semanas después) sigue contando para el periodo al que
// realmente perteneció la actividad, y no para el periodo en el que Staff hizo la carga. Si la
// actividad ya no existe o no tiene fechaFin, se usa e.fecha como respaldo.
function fechaParaPeriodo_(e){
  const act = DB.actividades && DB.actividades.find(a=>String(a.id)===String(e.idActividad));
  return (act && act.fechaFin) ? act.fechaFin : e.fecha;
}
/* v3.62: podio animado (top 3). items: [{mid,nombre,avatar,total,extra}] en orden de puesto */
function podioHTML_(items){
  const orden=[2,1,3]; /* v3.64: el confeti de rectángulos se reemplazó por la lluvia de duraznos (peachConfetti_) */
  const cols=orden.map(p=>{ const it=items[p-1];
    if(!it) return `<div class="podio-col p${p} vacio"><div class="pd-bloque"><span>${p}</span></div></div>`;
    return `<div class="podio-col p${p}"${it.mid?` data-chambeador-id="${escAttr(String(it.mid))}" role="button" tabindex="0"`:""}>
      <div class="pd-who">${p===1?`<span class="pd-crown">${RK_CORONA_}</span>`:""}<img class="pd-av" src="${escAttr(it.avatar)}" alt="" onerror="this.onerror=null;this.src='${LOGO_DEFAULT}';">
        <div class="pd-name">${escHtml(it.nombre)}</div><div class="pd-total">${it.total}</div>${it.extra||""}</div>
      <div class="pd-bloque"><span>${p}</span></div></div>`; }).join("");
  return `<div class="podio">${cols}</div>`;
}
function renderChambeadores(){
  const p = chambeadoresPeriodoSel_;
  document.getElementById("chambeadoresPeriodoTitulo").textContent = p ? p.nombre : "General";
  const catSel = getSwitchPillValue("chambeadoresCategoriaSwitch") || "canto";
  const inicioYMD = p ? soloYMD_(p.fechaInicio) : null;
  const finYMD = p ? soloYMD_(p.fechaFin) : null;
  const conteo = {};
  DB.entregas.forEach(e=>{
    if(p){
      const ymd = soloYMD_(fechaParaPeriodo_(e));
      if(!ymd || !inicioYMD || !finYMD || ymd<inicioYMD || ymd>finYMD) return;
    }
    if(categoriaDeEntrega_(e)!==catSel) return;
    idsDeEntrega_(e).forEach(id=>{ conteo[id]=(conteo[id]||0)+1; });
  });
  const filas = Object.keys(conteo).map(id=>({id,total:conteo[id]})).sort((a,b)=>b.total-a.total).slice(0,10);
  const el=document.getElementById("chambeadoresTop"), shBtn=document.getElementById("chambeadoresShareBtn");
  _rankShare_=null; shBtn.classList.add("hidden");
  if(!filas.length){ el.innerHTML=`<div style="color:var(--text-dim);font-size:13px;">Todavía no hay entregas asignadas en esta categoría${p?" para este periodo":""}.</div>`; return; }
  /* v3.64: datos para la imagen de «Compartir» */
  const _catTxt=catSel==="doblaje"?"Doblaje":"Canto", _perTxt=p?p.nombre:"General";
  _rankShare_={titulo:"Chambeadores",sub:`${_perTxt} · ${_catTxt}`,archivo:`ranking-entregas-${_perTxt}-${_catTxt}`,
    items:filas.map(f=>{ const m=miembroPorId_(f.id);
      return {nombre:m?m.nombre:"(miembro ya no existe)",avatar:m?(m.avatarUrl||""):"",total:f.total,detalle:f.total===1?"1 entrega":f.total+" entregas"}; })};
  shBtn.classList.remove("hidden");
  const podioItems=filas.slice(0,3).map(f=>{ const m=miembroPorId_(f.id);
    return {mid:m?m.id:"",nombre:m?m.nombre:"(miembro ya no existe)",avatar:m?(m.avatarUrl||LOGO_DEFAULT):LOGO_DEFAULT,total:f.total}; });
  el.innerHTML = podioHTML_(podioItems) + filas.slice(3).map((f,k)=>{
    const i=k+3, m=miembroPorId_(f.id);
    return `<div class="chambeador-row"${m?` data-chambeador-id="${escAttr(String(m.id))}" role="button" tabindex="0"`:""}>
      <div class="chambeador-puesto">${i+1}</div>
      <img src="${escAttr(m?(m.avatarUrl||LOGO_DEFAULT):LOGO_DEFAULT)}" onerror="this.onerror=null;this.src='${LOGO_DEFAULT}';">
      <div class="chambeador-nombre">${escHtml(m?m.nombre:"(miembro ya no existe)")}</div>
      <div class="chambeador-total">${f.total}</div>
    </div>`;
  }).join("");
  // Tocar a alguien del top abre su perfil ENCIMA de esta ventana (Chambeadores no se cierra).
  rkPintarPodio_(el);
  el.querySelectorAll("[data-chambeador-id]").forEach(fila=>{
    const abrir=()=>{
      openMemberModal(fila.dataset.chambeadorId);
      if(document.getElementById("memberModal").classList.contains("open")) document.getElementById("memberModal").classList.add("sobre-chambeadores");
    };
    fila.onclick=abrir;
    fila.onkeydown=e=>{ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); abrir(); } };
  });
  peachConfetti_(850);
}

// Switch de categoría de Chambeadores
bindSwitchPill("chambeadoresCategoriaSwitch");
document.querySelectorAll("#chambeadoresCategoriaSwitch button").forEach(btn=>btn.addEventListener("click", renderChambeadores));
