/* v6.38: reproductor por fase (VS) y frente Naturaleza B con flor por persona */
(()=>{
const T={t1:["#1c0608","#ff7a1a","#ffc14d","Cinzel Decorative","Fénix"],t2:["#eef4e6","#e0558f","#b0245f","Great Vibes","Naturaleza"],
t3:["#fdf0dc","#c9973f","#a86f1f","Great Vibes","Unión"],t4:["#1f0306","#d8a95a","#e8c477","Cinzel Decorative","Espejos"],
tr:["#3b0b14","#ff6a5a","#ffa96b","Berkshire Swash","Cupido"],t5:["#2a0a16","#c9bfc4","#f6e9ea","Cinzel Decorative","Despecho"],
llave:["#0b0a10","#ff2a85","#e8e4ee","Marcellus SC","Duelo"],final:["#2d0618","#ffcf5c","#ffd76e","Italiana","Corona"]};
const l=document.createElement("link");l.rel="stylesheet";l.href="https://fonts.googleapis.com/css2?family=Berkshire+Swash&family=Cinzel+Decorative:wght@700&family=Great+Vibes&family=IM+Fell+English+SC&family=Italiana&family=Marcellus+SC&family=Rock+Salt&display=swap";document.head.appendChild(l);
const st=document.createElement("style");st.textContent=`
#rp{position:fixed;inset:0;z-index:100004;display:grid;place-items:center;background:#000b;padding:12px}
#rp .m{position:relative;overflow:hidden;width:min(560px,100%);max-height:100%;border:2px solid var(--c);border-radius:18px;background:var(--bg);color:var(--c);text-align:center;padding:22px 16px 48px;font-family:var(--f),serif}
#rp .k{position:absolute;bottom:-60px;width:130px;opacity:.28;left:-34px;rotate:14deg;pointer-events:none}#rp .k+.k{left:auto;right:-34px;rotate:-14deg}
#rp h2{margin:0;color:var(--t);font-size:36px;font-weight:700}
#rp h2.act{padding:0 26px;font-size:clamp(22px,6.5vw,36px);line-height:1.15;overflow-wrap:anywhere;text-wrap:balance}
#rp .x{position:absolute;left:10px;top:4px;font-size:34px}#rp button,#rp label{background:none;border:0;color:var(--c);cursor:pointer;font-family:inherit;position:relative}
#rp .d{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;margin:26px 0 0;color:var(--t);font-size:28px}
#rp .p img{width:min(122px,26vw);aspect-ratio:1;border-radius:50%;object-fit:cover;border:3px solid var(--c);padding:4px;box-shadow:0 0 22px var(--c)}
#rp .p b{display:block;font-size:26px}
#rp .bar{display:flex;align-items:center;gap:12px;border:1px solid var(--c);border-radius:40px;padding:9px 14px;margin:0 20px;position:relative}
#rp .pl{width:40px;height:40px;border-radius:50%;background:var(--c);color:var(--bg);flex:none}
#rp .w{flex:1;display:flex;align-items:center;gap:2px;height:30px;cursor:pointer}#rp .w i{flex:1;background:#8886;border-radius:3px}#rp .w i.v{background:var(--c)}
#rp .em{position:relative;overflow:hidden;margin:0 20px;border:1px solid var(--c);border-radius:24px;isolation:isolate}
#rp .em iframe{position:absolute;left:0;width:100%;height:360px;border:0}
#rp .em.sm{height:46px}#rp .em.sm iframe{bottom:0;filter:hue-rotate(180deg)}
#rp .em.bl{height:96px}#rp .em.bl iframe{top:-132px}
#rp .em::after{content:"";position:absolute;inset:0;background:var(--c);mix-blend-mode:color;pointer-events:none}
 #rp .p img{width:min(122px,25vw);border:3px solid var(--c);padding:3px;outline:2px solid var(--c);outline-offset:4px;margin:6px;box-shadow:0 0 22px var(--c)}
#rp .d .p b{color:var(--t);font-size:30px;margin-top:8px}#rp .d>span{font-size:44px}
#rp .m>small{display:block;margin-top:4px;font:700 11px sans-serif;letter-spacing:2px;text-transform:uppercase;color:var(--t);opacity:.7}
#rp .bar small{color:var(--t);filter:saturate(.3)}#rp .w{gap:3px}#rp button.o,#rp label.o{font-family:"Marcellus SC",serif;font-weight:400}
#rp small{font:12px sans-serif}#rp .o{display:inline-block;border:1px solid var(--c);border-radius:20px;padding:6px 18px;margin:12px 4px 0;font-size:14px}
html #rv[data-t=t2] .ct>svg:not(.fl),html #rv[data-t=t2] .ct-marco{display:none!important}html #rv[data-t=t2] .ct-n{font-family:"Great Vibes",cursive!important;color:#2f5d36!important;text-shadow:0 0 8px #fff,0 0 12px #fff!important}
.fl{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:5}`;document.head.appendChild(st);

const ig=t=>String(t||"").trim().toLowerCase();
const link=(p,id)=>{let a=[];try{a=window.parent.eval("(DB&&DB.entregas)||[]")}catch(e){}
  const u=a.filter(e=>String(e.idActividad)===String(id)&&(String(e.idMiembro||"").split(",").map(x=>x.trim()).includes(String(p.id))||ig(e.nombreUsuario)===ig(p.n))).map(e=>String(e.linkGrabacion||"").trim()).pop()||"";
  return /^https?:\/\//i.test(u)?u:""};
function abrir(m,a){
  const t=["t1","t2","t3","t4","tr","t5","llave","llave","final","final"][["r1","r2","r3","r4","r5","ll1","ll2","ll3","g1","g2"].indexOf(claveVs())]||"t1",c=T[t],ps=[m.a,m.b],d=document.createElement("div");
  const antes=rvMode.n;rvMode.n=Math.min(9,1+["r1","r2","r3","r4","r5","ll1","ll2","ll3","g1","g2"].indexOf(claveVs()));let ka=BJ_IMG.a,kb=BJ_IMG.b;rvMode.n=antes;
  /* cartas propias de cuartos y semifinal */
  const n=S.phase==="br"&&vsRonda!==null&&S.br.rounds[vsRonda].length,nueva={4:"c4a",2:"sfa"}[n];if(nueva)ka=kb="cartas/"+nueva+".webp?v=701";
  d.id="rp";d.dataset.t=t;d.innerHTML=`<div class="m" style="--bg:${c[0]};--c:${c[1]};--t:${c[2]};--f:'${c[3]}'"><img class="k" src="${ka}" alt=""><img class="k" src="${kb}" alt=""><button class="x" aria-label="Cerrar"><svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5L8 12l7 7"/></svg></button>${nueva?`<h2 class="act">${esc(a.titulo||"Actividad")}</h2>`:`<h2>${c[4]}</h2><small>${esc(a.titulo||"Actividad")}</small>`}
  <div class="d">${ps.map((p,i)=>`<button class="p" data-i="${i}">${avatar(p)}<b>${esc(p.n)}</b></button>`).join("<span>VS</span>")}</div></div>`;
  document.body.appendChild(d);
  d.onclick=e=>{const b=e.target.closest(".p");
    if(b){const p=ps[+b.dataset.i],u=link(p,a.id);u?window.open(u,"_blank","noopener"):toast("Sin entrega de "+p.n)}
    else if(e.target.closest(".x"))d.remove()};
}
document.addEventListener("click",e=>{const v=e.target.closest("#matches .m .vs");if(!v||!S)return;
  const m=(S.phase==="br"?vsPares:S.rounds[S.view]?.matches)?.[[...document.querySelectorAll("#matches .m")].indexOf(v.closest(".m"))],a=temaDe(claveVs());
  if(!m||!a)return;e.stopImmediatePropagation();abrir(m,a)},true);

/* Naturaleza B: color = tono dominante de la foto; la forma de la flor sale de ese tono */
function flor(img){let h=45,s=25,L=88;try{const c=document.createElement("canvas");c.width=c.height=24;const x=c.getContext("2d");x.drawImage(img,0,0,24,24);
  const d=x.getImageData(0,0,24,24).data,bin=Array(12).fill(0);
  for(let i=0;i<d.length;i+=4){const [r,g,b]=[d[i],d[i+1],d[i+2]],M=Math.max(r,g,b),n=M-Math.min(r,g,b);if(n<40)continue;
    const H=(M===r?(g-b)/n+6:M===g?(b-r)/n+2:(r-g)/n+4)%6*60;bin[H/30|0]+=n}
  const top=Math.max(...bin);if(top>900){h=bin.indexOf(top)*30+15;s=80;L=68}}catch(e){}
  const n=s<50?3:h<20||h>=300?8:h<75?12:5,rx=n===3?9:n===8?7:n===12?3:8;
  const f=(x,y,k)=>`<g transform="translate(${x} ${y}) scale(${k})">${Array.from({length:n},(_,i)=>`<ellipse cy="-12" rx="${rx}" ry="13" fill="hsl(${h} ${s}% ${L}%)" stroke="hsl(${h} ${s}% 35%)" transform="rotate(${i*360/n})"/>`).join("")}<circle r="6" fill="#e9b949"/></g>`;
  return `<svg class="fl" viewBox="0 0 400 570"><rect x="9" y="9" width="382" height="552" rx="22" fill="none" stroke="#e7ecd8" stroke-width="18"/><rect x="21" y="21" width="358" height="528" rx="14" fill="none" stroke="#b9995a" stroke-width="4"/>${f(36,36,1.5)}${f(200,546,1.7)}${f(362,522,1.2)}</svg>`}
new MutationObserver(()=>document.querySelectorAll("#rv[data-t=t2] .ct:not(.nb)").forEach(el=>{el.classList.add("nb");
  const i=el.querySelector(".ct-foto img"),go=()=>{el.querySelector(".fl")?.remove();el.insertAdjacentHTML("beforeend",flor(i))};
  if(i){i.complete?go():i.addEventListener("load",go,{once:true})}})).observe(document.body,{childList:true,subtree:true});
})();
/* v6.39: frente de la actividad 8 (bufón), con el marco de su dorso */
(()=>{
const s=document.createElement("style");s.textContent=`
.j8-on .bj-ft>:not(.j8),.j8-on .bj-sh{display:none!important}
.j8,.j8 img.m{position:absolute;inset:0;width:100%;height:100%}.j8 img.m{object-fit:fill}
.j8 .f{position:absolute;inset:0;background:#170d14;overflow:hidden;border-radius:5%/3.5%}
.j8 .f img{width:100%;height:100%;object-fit:cover;border-radius:0!important}
.j8-pie{position:absolute;top:calc(100% + 6px);left:-20%;right:-20%;text-align:center;opacity:0;transition:opacity .4s .5s}
.bj-slot:has(.flip) .j8-pie{opacity:1}.bj-slot:has(>.j8-pie):has(.flip){animation:ctFlota 4.5s ease-in-out infinite}
.j8-pie b{display:block;white-space:nowrap;font:700 calc(var(--bjw)*.11) "Cinzel Decorative",serif;color:#ecd9ad;text-shadow:0 2px 8px #000,0 0 14px #8a2a3c}
.j8-pie.n1 b{font-family:"Cinzel Decorative",serif;color:#ffb347}.j8-pie.n2 b{font:400 calc(var(--bjw)*.16) "Great Vibes",cursive;color:#cfe3b0}
.j8-pie.n3 b{font:400 calc(var(--bjw)*.16) "Great Vibes",cursive;color:#a8688c;text-shadow:0 0 8px #fff,0 0 12px #fff}.j8-pie.n4 b{color:#f2606c}
.j8-pie.n5 b{font:400 calc(var(--bjw)*.16) "Great Vibes",cursive;color:#d9567f;text-shadow:0 0 8px #fff,0 0 12px #fff}.j8-pie.n6 b{color:#e8d3d8}
.j8-pie i{display:inline-block;width:9px;height:9px;margin:4px 3px;border-radius:50%;background:#fff3}.j8-pie i.g{background:#0fdc84}.j8-pie i.r{background:#f0456a}.j8-pie i:nth-of-type(4){margin-left:14px}.j8-pie:is(.n2,.n3,.n5) i:not(.g,.r){background:#0000002e}`;
document.head.appendChild(s);
const vestir=()=>{const rv=document.getElementById("rv");if(!rv)return;const n8=rvMode&&rvMode.n,on=n8>=1&&n8<=6;
  rv.querySelectorAll(".bj-pos").forEach(p=>{const f=p.querySelector(".bj-ft"),slot=p.querySelector(".bj-slot");if(!f||!slot)return;
    if(!on){if(p.classList.contains("j8-on")){p.classList.remove("j8-on");p.querySelectorAll(".j8,.j8-pie").forEach(e=>e.remove())}return}
    if(f.querySelector(".j8")&&+p.dataset.jn!==n8){p.querySelectorAll(".j8,.j8-pie").forEach(e=>e.remove());delete p.dataset.j8}
    if(!f.querySelector(".j8")){p.dataset.jn=n8;p.classList.add("j8-on");p.querySelector(".j8-pie")?.remove();
      const foto=f.querySelector(".bj-pic img,.bj-ph img"),nom=f.querySelector(".bj-nm2 b,.bj-nm b")?.textContent||"",n=c=>f.querySelectorAll(`.${c} i.on`).length,w=n("gw"),l=n("gl");
      f.insertAdjacentHTML("beforeend",`<div class="j8"><div class="f">${foto?foto.outerHTML:""}</div><img class="m" src="cartas/r${n8}f.webp?v=701" alt=""></div>`);
      slot.insertAdjacentHTML("beforeend",`<div class="j8-pie n${n8}"><b>${esc(nom)}</b>${[0,1,2].map(i=>`<i class="${i<w?"g":""}"></i>`).join("")}${[0,1,2].map(i=>`<i class="${i<l?"r":""}"></i>`).join("")}</div>`)}
    if(!p.dataset.j8&&p.querySelector(".bj-fi.flip")){p.dataset.j8=1;
      p.querySelector(".j8-pie b").animate([{opacity:0,transform:"translateY(-40px) scale(.4)"},{opacity:1,transform:"none"}],{duration:900,delay:500,easing:"cubic-bezier(.2,.9,.3,1.15)",fill:"backwards"});
      const pie=p.querySelector(".j8-pie");pie.querySelectorAll("i").forEach((e,i)=>{const dx=pie.offsetWidth/2-e.offsetLeft-e.offsetWidth/2;
        e.animate([{opacity:0,transform:`translateX(${dx}px) scale(.3)`},{opacity:1,offset:.3},{opacity:1,transform:"none"}],{duration:650,delay:1400+(i<3?2-i:i-3)*160,easing:"cubic-bezier(.2,.9,.3,1.1)",fill:"backwards"})})}
  })};
new MutationObserver(vestir).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:["class"]});
})();
/* v6.47: VS ilustrados por ronda, sin fondo */
(()=>{
const s=document.createElement("style");let c="";
for(const t of ["t1","t2","t3","t4","tr"]){const u=t==="t3"?`url("cartas/vs-t3.svg?v=653")`:t==="tr"?`url("cartas/vs-tr5.webp?v=655")`:t==="t2"?`url("cartas/a2-vs.webp")`:`url("cartas/vs-${t}.webp?v=660")`,sh=t==="t2"||t==="t3"?"#3a2a1066":"#000a";
c+=`html body[data-t=${t}],html #rv[data-t=${t}]{--vs:${u}!important}
html body[data-t=${t}] #matches .m .vs{font-size:0!important;color:transparent!important;width:calc(var(--u)*40)!important;min-height:calc(var(--u)*40);background:${u} center/contain no-repeat!important;scale:1.25;filter:drop-shadow(0 2px 3px ${sh})}
html #rv[data-t=${t}] .rv-vs::after,html #rv[data-t=${t}] .rv-pair em::after{display:block!important;content:""!important;display:block;aspect-ratio:1;background:${u} center/contain no-repeat!important;filter:drop-shadow(0 4px 8px ${sh})}
html #rv[data-t=${t}] .rv-vs::after{width:clamp(80px,20vmin,190px)}html #rv[data-t=${t}] .rv-pair em::after{width:calc(var(--u)*46)}
html #rp[data-t=${t}] .d>span{width:clamp(56px,17vw,96px);aspect-ratio:1;font-size:0!important;background:${u} center/contain no-repeat;filter:drop-shadow(0 3px 6px ${sh})}\n`}
s.textContent=c;document.head.appendChild(s);
})();
/* v6.53: ronda 3 — botones, línea de rondas y VS en crema y dorado */
(()=>{
const g=c=>`url("data:image/svg+xml,${encodeURIComponent(c)}")`;
const flor=g('<svg xmlns="http://www.w3.org/2000/svg" viewBox="-12 -12 24 24">'+[0,72,144,216,288].map(a=>`<ellipse cy="-6" rx="4.5" ry="6" fill="#f8cfc8" stroke="#c8934a" transform="rotate(${a})"/>`).join("")+'<circle r="3" fill="#dca650"/></svg>');
const ala=g('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 34"><path d="M29 30C12 28 2 16 2 2c4 5 8 6 12 7-3-2-4-4-4-7 6 8 15 11 19 20Z" fill="#fbe8c4" stroke="#c8934a" stroke-width="1.6"/></svg>');
const B="html body[data-t=t3] :is(#ejCro,#ejPr,#bPart,#bStand)",D="html body[data-t=t3] #dots";
const s=document.createElement("style");s.textContent=`
${B}{background:linear-gradient(#fff8e8,#f8e2b4 55%,#efd094)!important;color:#8a5422!important;border:2px solid #c8934a!important;border-radius:12px!important;box-shadow:inset 0 0 0 3px #fff7,inset 0 0 0 4px #d9ab62,0 4px 12px #b8804033!important;clip-path:none!important;transform:none;text-shadow:0 1px 0 #fff;overflow:visible!important}
${B}::before,${B}::after{display:block!important;content:""!important;position:absolute!important;top:50%!important;bottom:auto!important;width:24px!important;height:24px!important;margin:-12px 0 0!important;background:${flor} center/contain no-repeat!important;border:0!important;opacity:1!important;transform:none!important;animation:none!important;pointer-events:none}
${B}::before{left:-12px!important;right:auto!important}${B}::after{right:-12px!important;left:auto!important}
${D} .dt i{background:#fbefdc!important;color:#8a5422!important;border:2px solid #ddb87c!important;border-radius:50%!important;box-shadow:none!important;transform:none!important;clip-path:none!important;position:relative;overflow:visible!important}
${D} .dt:is(.done,.cur) i{background:linear-gradient(#f3d596,#c8934a)!important;color:#fff!important;border-color:#b57f38!important}
${D} .dt.cur i{background:#fff6e4!important;color:#a8502c!important;box-shadow:0 0 0 4px #f3d59688!important}
${D} .dt.cur i::before,${D} .dt.cur i::after{display:block!important;content:""!important;position:absolute;top:-6px;width:22px;height:26px;background:${ala} center/contain no-repeat}
${D} .dt.cur i::before{right:calc(100% - 4px);left:auto}${D} .dt.cur i::after{left:calc(100% - 4px);transform:scaleX(-1)}
${D} .dt span{color:#8a5422!important}
html body[data-t=t3] :is(#ejCro,#ejPr,#bStand,#bPart){position:relative!important}
html body[data-t=t3] #ejBar{gap:22px!important}
html body[data-t=t3] #cnts{width:max-content!important;flex:0 0 auto!important;justify-self:start;margin-right:auto;background:#fffaf2ee;border:1px solid #ddb87c;border-radius:12px;padding:6px 10px}
html body[data-t=t3] #matches .m .duel .vs{scale:1.5;border:0!important;box-shadow:none!important;border-radius:0!important;background-color:transparent!important}`;
document.head.appendChild(s);
})();
/* v6.54: ronda 4 — marco gótico y botones a juego con su carta */
(()=>{
const c=[["a","left top",30],["b","right top",30],["c","left bottom",25],["d","right bottom",25]].map(([n,p,w])=>`url(cartas/e4${n}.webp?v=654) ${p}/clamp(${w*4.4}px,${w}vw,${w*18}px) auto no-repeat`).join(",");
const rubi=`url("data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 24"><path d="M10 1 19 12 10 23 1 12Z" fill="#c4173c" stroke="#e2b866" stroke-width="2"/><path d="M10 5 14 12H6Z" fill="#ff8095"/></svg>')}")`;
const B="html body[data-t=t4] :is(#ejCro,#ejPr,#bPart,#bStand)",D="html body[data-t=t4] #dots",R="html body[data-t=t4]";
const s=document.createElement("style");s.textContent=`
${R},html #rv[data-t=t4]{background:radial-gradient(ellipse at 50% 45%,#4a0d22,#270712 55%,#130308)!important}
${R} #esc{display:block!important}${R} #esc>*,${R} #esc::after{display:none!important}
${R} #esc::before{content:""!important;position:fixed!important;inset:0!important;width:auto!important;height:auto!important;opacity:.7!important;pointer-events:none;background:${c}!important}
${B}{position:relative!important;overflow:visible!important;clip-path:none!important;transform:none;background:linear-gradient(#4d0d20,#22050e)!important;color:#f3d9a4!important;border:1.5px solid #c59a52!important;border-radius:4px!important;box-shadow:inset 0 0 0 3px #22050e,inset 0 0 0 4px #c59a5270,0 4px 14px #0009!important;text-shadow:0 2px 6px #000}
${B}::before,${B}::after{display:block!important;content:""!important;position:absolute!important;top:50%!important;bottom:auto!important;width:14px!important;height:18px!important;margin:-9px 0 0!important;background:${rubi} center/contain no-repeat!important;border:0!important;opacity:1!important;transform:none!important;animation:none!important;pointer-events:none}
${B}::before{left:-7px!important;right:auto!important}${B}::after{right:-7px!important;left:auto!important}
${R} #ejBar{gap:20px!important}
${D} .dt i{background:#2a0711!important;color:#e8cf9c!important;border:1.5px solid #8d6c38!important;border-radius:50%!important;box-shadow:none!important;transform:none!important;clip-path:none!important}
${D} .dt:is(.done,.cur) i{background:linear-gradient(#a3163a,#5c0a1f)!important;border-color:#e2b866!important;color:#fff!important}
${D} .dt.cur i{box-shadow:0 0 0 3px #22050e,0 0 0 4.5px #e2b866,0 0 18px #e0345a!important}
${D} .dt span{color:#e8cf9c!important}`;
document.head.appendChild(s);
})();
/* v6.55: ronda 5 — «amor»: esquinas, marco, botones y línea de progreso del diseño */
(()=>{
const u=n=>`url(cartas/${n}.webp?v=718)`;
const esq=[["e5a","left top"],["e5b","right top"],["e5c","left bottom"],["e5d","right bottom"]].map(([n,p])=>`${u(n)} ${p}/clamp(120px,24vw,390px) auto no-repeat`).join(",");
const R="html body[data-t=tr]",V="html #rv[data-t=tr]",D=R+" #dots",fondo="radial-gradient(ellipse at 50% 40%,#fffaf8,#fdeceb 65%,#fadcdf)";
const chip=(sel)=>`${sel}{position:relative!important;overflow:visible!important;background:#fff4f1!important;padding:0!important;border:0!important;outline:0!important;box-shadow:none!important;clip-path:none!important;border-radius:50%!important;aspect-ratio:1;filter:none!important}
${sel}::before{display:none!important}
${sel} img{width:100%!important;height:100%!important;object-fit:cover;border-radius:50%!important;clip-path:none!important;border:0!important;padding:0!important}
${sel}::after{display:block!important;content:""!important;position:absolute!important;left:-28.7%!important;top:-22.2%!important;right:auto!important;bottom:auto!important;width:145.4%!important;height:139.8%!important;background:${u("ring")} center/100% 100% no-repeat!important;border:0!important;border-radius:0!important;box-shadow:none!important;opacity:1!important;pointer-events:none;z-index:2}`;
const btn=(sel,img,l,r,color)=>`${R} ${sel}{position:relative!important;background:none!important;border-style:solid!important;border-color:transparent!important;border-width:0 ${r}px 0 ${l}px!important;border-image:${u(img)} 0 ${r*2} 0 ${l*2} fill / 0 ${r}px 0 ${l}px stretch!important;box-shadow:none!important;clip-path:none!important;border-radius:0!important;transform:none;color:${color}!important;height:42px!important;min-height:42px;padding:0 4px!important;text-shadow:none!important;animation:none!important;letter-spacing:.02em!important}
${R} ${sel}::before,${R} ${sel}::after{display:none!important}`;
const s=document.createElement("style");s.textContent=`
${R},${V}{background:${fondo}!important}
${V}{color:#6b2f3b}
${R} #esc{display:block!important}${R} #esc>*,${R} #esc::after{display:none!important}
${R} #esc::before{content:""!important;position:fixed!important;inset:0!important;width:auto!important;height:auto!important;aspect-ratio:auto;opacity:1!important;pointer-events:none;background:${esq}!important}
${R} :is(#ttl span,#ttl small,.m .tag,.m b,header button,header .mx,#standing .mx){color:#7a2f40!important;background:none!important;-webkit-text-fill-color:#7a2f40!important;text-shadow:none!important;filter:none!important}
${R} .m .tag svg{fill:#d9708a!important}
${R} #matches .m .duel::before,${R} #matches .m .duel::after{opacity:.35}
${R} .rec i{background:#7a2f4026}${R} .rec .gw i.on{background:#10b870}${R} .rec .gl i.on{background:#e8456a}
${chip(R+" #matches .chip")}
${chip(R+" #standing .pr .chip").replace(/;width:145.4%/,";width:145.4%")}
${chip(V+" .rv-grid .hxo")}
html body #rv[data-t=tr] .rv-pair .hx{display:block!important;background:none!important;padding:0!important;clip-path:none!important;border-radius:50%!important;width:100%!important;height:100%!important;box-shadow:none!important}
${btn("#bPart","bp",52,22,"#7a2f40")}
${btn("#ejCro","bc",44,18,"#7a2f40")}
${btn("#ejPr","bv",44,18,"#7a2f40")}
${R} #bStand{background:${u("bs")} center/100% 100% no-repeat!important;border:0!important;box-shadow:none!important;border-radius:0!important;clip-path:none!important;color:#7a2f40!important;width:min(350px,100%);height:84px;padding:8px 40px 0!important;animation:none!important}
${R} #bStand::before,${R} #bStand::after{display:none!important}
${D} .dt i{width:30px!important;height:30px!important;background:#fdf1ec!important;border:2px solid #d9a47c!important;border-radius:50%!important;color:#a8705a!important;box-shadow:none!important;transform:none!important;clip-path:none!important;animation:none!important}
${D} .dt i::before,${D} .dt i::after{display:none!important}
${D} .dt.done i{background:${u("dok")} center/100% 100% no-repeat!important;border:0!important;color:transparent!important}${D} .dt.done i svg{opacity:0}
${D} .dt.cur i{background:${u("dcur")} center/100% 100% no-repeat!important;border:0!important;width:44px!important;height:42px!important;margin:-6px 0!important;font-size:0!important}
${R} #bFinal{background:${u("dfin")} center/contain no-repeat!important;border:0!important;box-shadow:none!important;clip-path:none!important;color:#7a2f40!important}${R} #bFinal svg{opacity:0}
${D} .dt span,${D} .dt::before,${D} .dt::after{color:#7a2f40!important}${D} .dt::before,${D} .dt::after{background:#d9a47c!important}
${R} #standing{--p-bg:${esq},${fondo};--p-card:linear-gradient(#fff9f4,#fde4e4);--p-line:#d9a47c;--p-tx:#6b2f3b;--p-ac:#a8405a;--p-f:"Playfair Display",serif;--p-r:14px}
${R} #standing .lgd,${R} #standing #stList{position:relative;z-index:1}
${R} #standing .pr{padding-left:14px}
${V} :is(.rv-hud b,.rv-hud small,.rv-title,.rv-head h2 span,.rv-head p,.rv-grid b,.rv-grid em){color:#7a2f40!important;background:none!important;-webkit-text-fill-color:#7a2f40!important;text-shadow:none!important;filter:none!important}
${V} .rv-ctl button:not(.rv-go){color:#a8405a!important}${V}.sum .rv-ctl{background:none!important}
html body #rv[data-t=tr] .rv-pair .hxo{display:block!important;width:calc(var(--u)*50)!important;margin:calc(var(--u)*9) auto calc(var(--u)*7)!important}
${R} header button svg{fill:#7a2f40!important}
${R} #standing{background:${esq},${fondo}!important}
${R} header button{background:#fff6f2e6!important;border-radius:50%!important}
${R} :is(#bPart,#ejCro,#ejPr,#bStand){outline:0!important}
${V} .rv-go{background:linear-gradient(#f9ccd0,#f0a9b4)!important;color:#6b2f3b!important;border:2px solid #d9a47c!important;box-shadow:0 4px 12px #a8405a33!important;text-shadow:none!important}
${V}::before{content:"";position:absolute;inset:0;pointer-events:none;background:${esq};opacity:.9}`;
document.head.appendChild(s);
})();
/* v6.57: marcos de miembro de las rondas 2, 3 y 4 */
(()=>{
let c="";
for(const [t,m,l,u,w,h] of [["t2","a2-marco",-22.5,-18.5,145,140.6],["t3","m3",-8.4,-10,116.7,118.6],["t4","m4",-13.2,-14.2,126.8,129.1]]){
const B=`html body[data-t=${t}]`,V=`html #rv[data-t=${t}]`;
for(const s of [`${B} #matches .m .chip`,`${B} #standing .pr .chip`,`${V} .rv-pair .hxo`])c+=`${s}{position:relative!important;overflow:visible!important;background:none!important;padding:0!important;border:0!important;outline:0!important;box-shadow:none!important;clip-path:none!important;border-radius:50%!important;aspect-ratio:1;filter:none!important}
${s}::before{display:none!important}
${s} img{width:100%!important;height:100%!important;object-fit:cover;border-radius:50%!important;clip-path:none!important;border:0!important;padding:0!important;outline:0!important;box-shadow:none!important}
${s}::after{display:block!important;content:""!important;position:absolute!important;left:${l}%!important;top:${u}%!important;right:auto!important;bottom:auto!important;width:${w}%!important;height:${h}%!important;background:url(cartas/${m}.webp?v=657) center/100% 100% no-repeat!important;border:0!important;border-radius:0!important;box-shadow:none!important;opacity:1!important;filter:none!important;transform:none!important;animation:none!important;mask:none!important;-webkit-mask:none!important;pointer-events:none;z-index:2}\n`;
c+=`${V} .rv-pair .hxo{display:block!important;width:calc(var(--u)*54)!important;margin:calc(var(--u)*7) auto!important}
${V} .rv-pair .hx{display:block!important;width:100%!important;height:100%!important;background:none!important;padding:0!important;clip-path:none!important;border:0!important;box-shadow:none!important;border-radius:50%!important}\n`}
const s=document.createElement("style");s.textContent=c;document.head.appendChild(s);
})();

/* v6.58: botones legibles, perdedor más tenue y posiciones sin tarjetas, a pantalla completa */
(()=>{
const s=document.createElement("style");s.textContent=`
html body[data-t] :is(#bPart,#ejCro,#ejPr,#bStand){font-family:system-ui,"Segoe UI",sans-serif!important;font-style:normal!important;font-weight:800!important;font-size:13.5px!important;letter-spacing:.02em!important;text-transform:none!important}
html body[data-t=tr] :is(#bPart,#ejCro,#ejPr,#bStand){color:#561222!important;-webkit-text-fill-color:#561222}
html body #matches .m .s.lose{opacity:.26!important}html body #matches .m .s.lose .chip{filter:grayscale(1)!important}
html body #standing #stList{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;grid-template-rows:repeat(var(--n,6),minmax(62px,132px))!important;grid-auto-rows:minmax(62px,132px)!important;grid-auto-flow:column;gap:0 clamp(24px,5vw,90px)!important;align-content:center;width:min(1180px,82vw)!important;max-width:none;counter-reset:lugar;padding:0 8px}
html body #standing .pr{counter-increment:lugar;container-type:size;height:auto!important;min-height:0;display:flex;align-items:center;gap:clamp(12px,2vw,30px);padding:0 6px!important;background:none!important;border:0!important;border-bottom:1px solid var(--p-line)!important;border-radius:0!important;box-shadow:none!important;clip-path:none!important}
html body #standing .pr::before{content:counter(lugar)!important;display:block!important;position:static!important;flex:none;width:1.6em;background:none!important;border:0!important;font:700 clamp(18px,36cqh,40px) var(--p-f);color:var(--p-ac);text-align:center}
html body #standing .pr::after{display:none!important}
html body #standing .pr .chip{width:min(66cqh,92px)!important;height:min(66cqh,92px)!important;margin:0 8px!important}
html body #standing .pr span.n{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:clamp(17px,30cqh,32px);font-weight:700;text-align:left}
html body #standing .pr .rec i{width:clamp(8px,11cqh,14px);height:clamp(8px,11cqh,14px)}
html body #standing .pr.q{border-bottom:2px solid #10b870!important}
@media (max-width:700px){html body #standing #stList{width:100%!important;display:flex!important;flex-direction:column;flex-wrap:nowrap!important;align-items:stretch;justify-content:flex-start}html body #standing .pr{flex:none;height:68px!important}}`;
document.head.appendChild(s);
const abre=window.openStanding;
window.openStanding=()=>{const l=$("stList");l.style.setProperty("--n",Math.ceil(l.children.length/2)||1);abre()};
const bt=$("bStand");if(bt&&bt.onclick===abre)bt.onclick=window.openStanding;
})();

/* v6.59: ronda 1 — marco, botones y línea de progreso de la referencia */
(()=>{const s=document.createElement("style");s.textContent=`
html body[data-t=t1] #matches .m .chip{position:relative!important;overflow:visible!important;background:none!important;padding:0!important;border:0!important;box-shadow:none!important;clip-path:none!important;border-radius:0!important;aspect-ratio:1;filter:none!important}
html body[data-t=t1] #matches .m .chip::before{display:none!important}
html body[data-t=t1] #matches .m .chip img{width:100%!important;height:100%!important;object-fit:cover;border:0!important;padding:0!important;box-shadow:none!important;border-radius:0!important;clip-path:polygon(50% 0,100% 22%,100% 73%,50% 100%,0 73%,0 22%)!important}
html body[data-t=t1] #matches .m .chip::after{display:block!important;content:""!important;position:absolute!important;left:-20.6%!important;top:-23%!important;width:141.2%!important;height:152.9%!important;background:url(cartas/r1-marco.webp?v=660) center/100% 100% no-repeat!important;border:0!important;border-radius:0!important;box-shadow:none!important;pointer-events:none;z-index:2}
html body[data-t=t1] :is(#bPart,#ejCro,#ejPr,#bStand){background:none!important;border-style:solid!important;border-color:transparent!important;border-width:0 30px!important;border-image:url(cartas/r1-btn.svg) 0 30 fill/0 30px stretch!important;border-radius:0!important;clip-path:none!important;box-shadow:none!important;outline:0!important;height:46px!important;min-height:46px;padding:0!important;color:#ff9d92!important;-webkit-text-fill-color:#ff9d92;display:flex;align-items:center;justify-content:center;gap:8px;animation:none!important}
html body[data-t=t1] #bStand{border-image-source:url(cartas/r1-btnp.svg)!important;height:54px!important;min-width:min(330px,100%);color:#ffe7bd!important;-webkit-text-fill-color:#ffe7bd;text-transform:uppercase!important;font-size:16px!important}
html body[data-t=t1] #bStand::before,html body[data-t=t1] #bStand::after,html body[data-t=t1] :is(#bPart,#ejCro,#ejPr)::after{display:none!important}
html body[data-t=t1] #bStand svg{fill:none;stroke:#ffd48a}
html body[data-t=t1] #bPart::before{content:""!important;display:block!important;position:static!important;flex:none;width:18px!important;height:18px!important;background:#ff8a7a!important;border:0!important;-webkit-mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M12 6l2 4 8-6-2 9-5 2 3 3-4 0-2 4-2-4-4 0 3-3-5-2-2-9 8 6z'/%3E%3C/svg%3E") center/contain no-repeat;mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M12 6l2 4 8-6-2 9-5 2 3 3-4 0-2 4-2-4-4 0 3-3-5-2-2-9 8 6z'/%3E%3C/svg%3E") center/contain no-repeat;opacity:1!important;transform:none!important;animation:none!important}
html body[data-t=t1] #ejCro::before{content:""!important;display:block!important;position:static!important;flex:none;width:18px!important;height:18px!important;background:#ff8a7a!important;border:0!important;-webkit-mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M6 2h2v2h8V2h2v2h3v18H3V4h3zM5 9v11h14V9zm2 2h3v3H7zm7 0h3v3h-3z'/%3E%3C/svg%3E") center/contain no-repeat;mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M6 2h2v2h8V2h2v2h3v18H3V4h3zM5 9v11h14V9zm2 2h3v3H7zm7 0h3v3h-3z'/%3E%3C/svg%3E") center/contain no-repeat;opacity:1!important;transform:none!important;animation:none!important}
html body[data-t=t1] #ejPr::before{content:""!important;display:block!important;position:static!important;flex:none;width:18px!important;height:18px!important;background:#ff8a7a!important;border:0!important;-webkit-mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M12 22c-5 0-8-4-7-9 1 2 2 3 3 3-1-5 1-10 6-14-1 5 5 7 5 13 0 4-3 7-7 7z'/%3E%3C/svg%3E") center/contain no-repeat;mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M12 22c-5 0-8-4-7-9 1 2 2 3 3 3-1-5 1-10 6-14-1 5 5 7 5 13 0 4-3 7-7 7z'/%3E%3C/svg%3E") center/contain no-repeat;opacity:1!important;transform:none!important;animation:none!important}
html body[data-t=t1] #ejCro svg,html body[data-t=t1] #ejPr svg,html body[data-t=t1] #bPart svg,html body[data-t=t1] #ejCro img,html body[data-t=t1] #ejPr img{display:none!important}
html body[data-t=t1] #dots .dt i{width:18px!important;height:18px!important;background:#c8955f!important;border:3px solid #4a1422!important;outline:1.5px solid #e0b07a;border-radius:50%!important;clip-path:none!important;box-shadow:none!important;transform:none!important;font-size:0!important;animation:none!important}
html body[data-t=t1] #dots .dt i::before,html body[data-t=t1] #dots .dt i::after,html body[data-t=t1] #dots .dt i svg{display:none!important}
html body[data-t=t1] #dots .dt.cur i{width:42px!important;height:42px!important;margin:-12px 0!important;background:url(cartas/r1-fuego.svg) center/contain no-repeat!important;border:0!important;outline:0;filter:drop-shadow(0 0 8px #ff4d6d)!important;animation:r1f 1.6s ease-in-out infinite!important}
@keyframes r1f{50%{transform:scale(1.1)}}
html body[data-t=t1] #dots .dt::before,html body[data-t=t1] #dots .dt::after{background:#a8705a!important}html body[data-t=t1] #dots .dt span{color:#e8b98a!important}html body[data-t=t1] #dots .dt.cur span{color:#ffe7bd!important}
html body[data-t=t1] #bFinal{background:none!important;border:0!important;box-shadow:none!important;clip-path:none!important;color:#f0c27a!important}`;
document.head.appendChild(s)})();
(()=>{const s=document.createElement("style"),D="html body[data-t=t1] #dots .dt";s.textContent=`
html body[data-t=t1] #matches .m .chip{scale:.78;margin-bottom:9%!important}
${D} i{-webkit-mask:none!important;mask:none!important}
${D}:not(.cur) i{background:#c8955f!important}
${D}.cur i{margin:-18px 0 -6px!important}
${D}:last-child:not(.cur) i{width:28px!important;height:28px!important;margin:-5px 0!important;border:0!important;outline:0;border-radius:0!important;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%23f0b45a'%3E%3Cpath d='M6 2h12v2h4v3c0 3-2 5-5 5-1 2-2 3-4 3v3h4v4H7v-4h4v-3c-2 0-3-1-4-3-3 0-5-2-5-5V4h4zM4 6v1c0 1 1 3 2 3V6zm14 0v4c1 0 2-2 2-3V6z'/%3E%3C/svg%3E") center/contain no-repeat!important}`;
document.head.appendChild(s)})();

/* v6.60: marco de la ronda 1 (archivo del team) */
(()=>{const s=document.createElement("style");s.textContent=`
html body[data-t=t1] #matches .m .chip{scale:.95;margin-bottom:8%!important}
html body[data-t=t1] #matches .m .chip img{clip-path:polygon(50% 0,96.3% 21.4%,90.7% 76.7%,50% 100%,9.5% 76.7%,3.2% 21.4%)!important}
html body[data-t=t1] #matches .m .chip::after{left:-14.4%!important;top:-18.9%!important;width:128.8%!important;height:128.8%!important;background:url(cartas/r1-marco.webp?v=660) center/100% 100% no-repeat!important}`;
document.head.appendChild(s)})();
/* v6.60: ronda 2 — botón de posiciones y línea de progreso */
(()=>{const s=document.createElement("style");s.textContent=`
html body[data-t=t2] #bStand{background:none!important;border-style:solid!important;border-color:transparent!important;border-width:0 50px!important;border-image:url(cartas/r2-btnp.svg) 0 50 fill/0 50px stretch!important;height:60px!important;min-height:60px;min-width:min(290px,100%);padding:0!important;border-radius:0!important;clip-path:none!important;box-shadow:none!important;outline:0!important;color:#fff6e2!important;-webkit-text-fill-color:#fff6e2;text-transform:uppercase!important;font-size:15px!important;animation:none!important}
html body[data-t=t2] #bStand::before,html body[data-t=t2] #bStand::after{display:none!important}html body[data-t=t2] #bStand svg{fill:none;stroke:#e8c25a}
html body[data-t=t2] #dots .dt i{width:22px!important;height:22px!important;background:#fbfdf8!important;border:2.5px solid #4f8a5b!important;border-radius:50%!important;outline:0!important;clip-path:none!important;mask:none!important;-webkit-mask:none!important;box-shadow:none!important;transform:none!important;filter:none!important;animation:none!important;font-size:0!important}
html body[data-t=t2] #dots .dt i::before,html body[data-t=t2] #dots .dt i::after,html body[data-t=t2] #dots .dt i svg{display:none!important}
html body[data-t=t2] #dots .dt.cur i{width:40px!important;height:40px!important;margin:-9px 0!important;border:0!important;background:url(cartas/r2-actual.svg) center/contain no-repeat!important;animation:r2p 1.8s ease-in-out infinite!important}
@keyframes r2p{50%{scale:1.1}}
html body[data-t=t2] #dots .dt:last-child:not(.cur) i{width:30px!important;height:30px!important;margin:-4px 0!important;border:0!important;border-radius:0!important;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%23d4a63c'%3E%3Cpath d='M6 2h12v2h4v3c0 3-2 5-5 5-1 2-2 3-4 3v3h4v4H7v-4h4v-3c-2 0-3-1-4-3-3 0-5-2-5-5V4h4zM4 6v1c0 1 1 3 2 3V6zm14 0v4c1 0 2-2 2-3V6z'/%3E%3Cpath fill='%23fff' d='m12 4 1 2.500 2.500.200-2 1.700.600 2.600L12 9.600 9.900 11l.600-2.600-2-1.700L11 6.500z'/%3E%3C/svg%3E") center/contain no-repeat!important}
html body[data-t=t2] #dots .dt::before,html body[data-t=t2] #dots .dt::after{background:#6d9c72!important;height:2px!important}html body[data-t=t2] #dots .dt:last-child::before{background:#c4d3bf!important}
html body[data-t=t2] #dots .dt span{color:#2f4d33!important}`;
document.head.appendChild(s)})();

/* v6.61: una fuente por ronda (incluida en el repo) */
(()=>{let c="";
["t1","t2","t3","t4","tr"].forEach((t,i)=>{const n=i+1,f=n===3?"TCinzel,Georgia,serif":`"TPR${n}",serif`,A=`html :is(body,#rv,#wn)[data-t=${t}]`;
c+=`@font-face{font-family:TPR${n};src:url(cartas/f-r${n}.woff2) format("woff2");font-display:swap}
${A} :is(#ttl span,#ttl small,.m .tag,.m b,#standing h2,#standing .pr .n,.rv-grid b,.rv-title,.rv-head h2,.rv-head h2 span,.wn-w b,#bPart,#ejCro,#ejPr,#bStand,#dots .dt span){font-family:${f}!important;${n===2?"font-style:italic!important;":""}}\n`});
/* ronda 3: contraste, nodo activo, botones, VS y descanso */
const T="html body[data-t=t3]";
c+=`${T} #matches .m .s b{color:#5a3418!important;-webkit-text-fill-color:#5a3418}
${T} #matches .m .tag{color:#7a4a22!important;-webkit-text-fill-color:#7a4a22}
${T} #matches .m .rec i{background:#8a675040}${T} #matches .m .rec .gw i.on{background:#0a9a63}${T} #matches .m .rec .gl i.on{background:#d92c5c}
${T} #matches .m .s.lose{opacity:1!important}${T} #matches .m .s.lose .chip{opacity:.34}${T} #matches .m .s.lose .rec{opacity:.6}
${T} #matches .m .s.lose b{color:#75594c!important;-webkit-text-fill-color:#75594c}
${T} #matches .m .vs{opacity:.62}
${T} #matches .m .s.ro{gap:calc(var(--u)*7)}${T} #matches .m .s.ro .tag{margin-top:calc(var(--u)*3)}
${T} :is(#ejCro,#ejPr){border:2px solid #c8934a!important;border-image:none!important;border-radius:40px!important;background:#fff6df!important;clip-path:none!important;box-shadow:0 3px 8px #a86f1f30!important;height:40px!important;min-height:40px;padding:0 20px!important;margin:0 9px!important;color:#5a3418!important;-webkit-text-fill-color:#5a3418}
${T} :is(#ejCro,#ejPr)::before,${T} :is(#ejCro,#ejPr)::after{display:none!important}
${T} #dots .dt:is(.cur,.view,.on,.sel) i{background:#d6336c!important;border-color:#fff!important;color:#fff!important;box-shadow:0 0 0 3px #d6336c66,0 0 12px #d6336c99!important;scale:1.2}
${T} #dots .dt:is(.cur,.view,.on,.sel) span{color:#b3184f!important}`;
/* posiciones: todos a la vista, sin scroll */
c+=`html body #standing div#stList{display:grid!important;overflow:hidden!important;grid-template-columns:repeat(var(--c,3),minmax(0,1fr))!important;grid-template-rows:repeat(var(--r,11),minmax(0,1fr))!important;grid-auto-rows:0!important;grid-auto-flow:column;gap:0 var(--g,12px)!important;width:min(1400px,94%)!important;align-content:stretch;padding:0;margin:0 auto}
html body #standing div#stList .pr{display:grid!important;grid-template-columns:1.7em var(--chip) minmax(0,1fr);grid-template-rows:1fr auto auto 1fr;column-gap:var(--sp,8px);height:auto!important;min-height:0;padding:0!important;container-type:normal;font-size:var(--fs);overflow:visible}
html body #standing div#stList .pr::before{grid-area:1/1/5/2;align-self:center;font-size:var(--fs);width:auto}
html body #standing div#stList .pr .chip{grid-area:1/2/5/3;align-self:center;width:calc(var(--chip)*.82)!important;height:calc(var(--chip)*.82)!important;margin:auto!important}
html body #standing div#stList .pr span.n{grid-area:2/3;font-size:var(--fs);line-height:1.15}
html body #standing div#stList .pr .rec{grid-area:3/3;justify-self:start}
html body #standing div#stList .pr .rec i{width:var(--pt);height:var(--pt)}
html body #standing div#stList .pr.e{opacity:.62}`;
const s=document.createElement("style");s.textContent=c;document.head.appendChild(s);
const lista=$("stList");
/* v6.70: con clasificados o eliminados, cada grupo va aparte (en teléfono, los dos lado a lado abajo) */
const ajustar=()=>{const it=[...lista.children],n=it.length,W=lista.clientWidth,H=lista.clientHeight;if(!n||!H)return;
  const G=[["q","Clasificados"],["a","En juego"],["e","Eliminados"]].map(([k,t])=>({k,t,l:it.filter(x=>(x.classList.contains("q")?"q":x.classList.contains("e")?"e":"a")===k)})).filter(g=>g.l.length);
  it.forEach(x=>x.removeAttribute("data-g"));
  const cel=W<700,titulos=G.length>1||G[0].k!=="a",HH=titulos?30:0,g=cel?6:22,pos=[];let cols=[],R=0,filas=[],C=1;
  const mete=(gr,c0,nc,r0)=>{const r=Math.ceil(gr.l.length/nc);gr.l.forEach((x,i)=>pos.push([x,c0+Math.floor(i/r),r0+i%r]));if(titulos){gr.l[0].dataset.g=`${gr.t} ${gr.l.length}`;gr.l[0].style.setProperty("--gw",nc)}return r};
  if(cel){C=2;let row=1;const arriba=G.filter(x=>x.k==="a"),abajo=G.filter(x=>x.k!=="a");
    const bloque=(lst,anchos)=>{if(titulos)filas[row++-1]=HH;let max=0,c=1;lst.forEach((gr,i)=>{max=Math.max(max,mete(gr,c,anchos[i],row));c+=anchos[i]});for(let i=0;i<max;i++)filas[row++-1]=0};
    if(arriba.length)bloque(arriba,[2]);if(abajo.length)bloque(abajo,abajo.length>1?[1,1]:[2]);
    cols=["minmax(0,1fr)","minmax(0,1fr)"];R=filas.filter(x=>!x).length}
  else{let mejor=0;for(let r=1;r<=n;r++){const k=G.reduce((t,x)=>t+Math.ceil(x.l.length/r),0),v=Math.min(W/k/4.3,(H-HH)/r);if(v>mejor){mejor=v;R=r;C=k}}
    let c=1;if(titulos)filas.push(HH);for(let i=0;i<R;i++)filas.push(0);
    G.forEach((gr,j)=>{const nc=Math.ceil(gr.l.length/R);if(j){cols.push(g+"px");c++}mete(gr,c,nc,titulos?2:1);for(let i=0;i<nc;i++)cols.push("minmax(0,1fr)");c+=nc})}
  const w=(W-g*(C+G.length))/C,h=Math.min(104,(H-filas.reduce((t,x)=>t+x,0))/R),p=v=>v+"px",chip=Math.min(h*.92,w*.24,92);
  pos.forEach(([x,c,r])=>{x.style.gridColumn=c;x.style.gridRow=r});
  for(const [k,v] of [["--g",p(g)],["--chip",p(chip)],["--fs",p(Math.max(10,Math.min(h*.36,w*.085,26)))],["--pt",p(Math.max(4,Math.min(h*.11,w*.03,11)))],["--sp",p(Math.min(14,w*.03))]])lista.style.setProperty(k,v);
  for(const [k,v] of [["grid-template-columns",cols.join(" ")],["grid-template-rows",filas.map(x=>p(x||Math.floor(h))).join(" ")],["grid-auto-rows","auto"],["grid-auto-flow","row"],["align-content","center"]])lista.style.setProperty(k,v,"important")};
/* fondo de la ronda: el mismo de la pantalla de Ganadores */
const fondo=()=>{const d=$("standing"),w=$("wn"),t=document.body.dataset.t;if(!w||!t)return;const antes=w.dataset.t;w.dataset.t=t;const c=getComputedStyle(w);
  for(const k of ["background-image","background-size","background-position","background-repeat","background-color"])d.style.setProperty(k,c.getPropertyValue(k),"important");
  if(antes)w.dataset.t=antes};
{const x=document.createElement("style"),L="html body #standing div#stList",M="html body[data-t=t1] #standing div#stList .pr .chip";x.textContent=`
${L} .pr{position:relative;border:0!important}
${L} .pr[data-g]::after{content:attr(data-g)!important;display:block!important;position:absolute!important;left:0;top:-28px;right:auto;bottom:auto;width:auto;height:auto;background:none!important;border:0!important;font:700 17px/26px var(--p-f,serif);color:var(--p-ac,var(--text));white-space:nowrap}
@media (min-width:700px){${L}{width:min(1300px,86vw)!important;margin:0 auto 10px!important}}
${M}{position:relative;overflow:visible!important;background:none!important;padding:0!important;border:0!important;box-shadow:none!important;clip-path:none!important;border-radius:0!important;scale:.95}
${M}::before{display:none!important}
${M} img{width:100%;height:100%;object-fit:cover;border:0!important;border-radius:0!important;clip-path:polygon(50% 0,96.3% 21.4%,90.7% 76.7%,50% 100%,9.5% 76.7%,3.2% 21.4%)}
${M}::after{content:""!important;display:block!important;position:absolute!important;left:-14.4%!important;top:-18.9%!important;width:128.8%!important;height:128.8%!important;background:url(cartas/r1-marco.webp?v=660) center/100% 100% no-repeat!important}`;document.head.appendChild(x)}
const abre=window.openStanding;
window.openStanding=()=>{abre();fondo();ajustar()};
const bt=$("bStand");if(bt)bt.onclick=window.openStanding;
new MutationObserver(ajustar).observe(lista,{childList:true});
addEventListener("resize",()=>requestAnimationFrame(ajustar));
document.fonts&&document.fonts.ready.then(ajustar);
})();
(()=>{const s=document.createElement("style"),T="html body[data-t=t3] #matches .m";s.textContent=`${T} .s b{font-style:normal!important;font-size:calc(var(--u)*14.5)!important}${T} .s.ro .chip{margin-top:calc(var(--u)*9)!important}`;document.head.appendChild(s)})();
/* v6.62: cada ronda usa el mismo diseño en sus seis pantallas, con partículas y la barra de la app a juego */
(()=>{
const img=n=>`url(cartas/${n}.webp?v=662)`;
const esq=(p,w)=>["a","b","c","d"].map((l,i)=>`${img(p+l)} ${["left top","right top","left bottom","right bottom"][i]}/clamp(110px,${w}vw,${w*16}px) auto no-repeat`).join(",");
const R={
 t1:{bar:"#1e0d18",bg:`linear-gradient(#1e0d18bd,#1e0d18bd),url(cartas/fondo-r1.webp) center/cover no-repeat #1e0d18`,tx:"#fff0e4",card:"#4a0d22",
     btn:`background:none!important;border-style:solid!important;border-color:transparent!important;border-width:0 30px!important;border-image:url(cartas/r1-btnp.svg) 0 30 fill/0 30px stretch!important;border-radius:0!important;color:#ffe7bd!important`,
     p:["#ff8a3c","#ffc14d","#ff4d6d"],f:"brasa"},
 t2:{bar:"#f4f8ef",bg:`url(cartas/e2a.webp) left top/clamp(150px,25vw,460px) auto no-repeat,url(cartas/e2b.webp) right bottom/clamp(150px,25vw,460px) auto no-repeat,radial-gradient(circle at 100% 0,#ffd9e6,#ffd9e600 50%),linear-gradient(#f7faf2,#e3eeda)`,tx:"#24452c",card:"#ffffff",
     btn:`background:#1f5236!important;border:2.5px solid #d9b56a!important;border-image:none!important;border-radius:10px!important;color:#fff6e2!important`,
     p:["#f6a9bd","#ec7f9c","#8fbf7a"],f:"petalo"},
 t3:{bar:"#fbe7dc",bg:`${esq("e3",22)},radial-gradient(ellipse at 50% 35%,#fffef6,#fffaf000 55%),#fbe7dc`,tx:"#5a3418",card:"#fff6df",
     btn:`background:linear-gradient(#fdebc0,#f2d28e)!important;border:2px solid #c8934a!important;border-image:none!important;border-radius:40px!important;color:#5a3418!important`,
     p:["#e8b84e","#f4a8b8","#fff0c0"],f:"destello"},
 t4:{bar:"#21060f",bg:`${esq("e4",22)},radial-gradient(ellipse at 50% 45%,#4a0d22,#270712 55%,#130308)`,tx:"#f9e7ea",card:"#3a0a1a",
     btn:`background:linear-gradient(#6d1230,#3d0818)!important;border:2px solid #c59a52!important;border-image:none!important;border-radius:6px!important;color:#f6dfae!important`,
     p:["#c4183c","#8e1030","#e8cf9c"],f:"petalo"},
 tr:{bar:"#fdeceb",bg:`${esq("e5",24)},radial-gradient(ellipse at 50% 40%,#fffaf8,#fdeceb 65%,#fadcdf)`,tx:"#6b2f3b",card:"#fff4f1",
     btn:`background:url(cartas/bs.webp?v=655) center/100% 100% no-repeat!important;border:0!important;border-image:none!important;border-radius:0!important;color:#561222!important`,
     p:["#f28ba6","#e8617f","#f7b7c6"],f:"corazon"}};
const MARCO={t1:[`${img("r1-marco")}`,-14.4,-18.9,128.8,128.8],t2:[img("a2-marco"),-22.5,-18.5,145,140.6],t3:[img("m3"),-8.4,-10,116.7,118.6],t4:[img("m4"),-13.2,-14.2,126.8,129.1],tr:[img("ring"),-28.7,-22.2,145.4,139.8]};
let c="";
for(const [t,d] of Object.entries(R)){
 const B=`html body[data-t=${t}]`,RV=`html body #rv[data-t=${t}]`,PZ=`html body #pz[data-t=${t}]`,WN=`${B} #wn`,PA=`${B} .fs.part`;
 c+=`${PZ},${RV},${WN},${PA}{background:${d.bg}!important;color:${d.tx}!important}
 ${PZ}::before,${PZ}::after,${RV}::before,${WN}::before,${PA}::before,${PA}::after,${WN} .rv-bg,${RV} .rv-bg{display:none!important}
 ${PZ} :is(h1,h2,h3,p,small,b,.vsb),${RV} :is(.rv-title,.rv-head h2,.rv-head h2 span,.rv-head p,.rv-hud b,.rv-hud small,.rv-grid b,.rv-grid em,.bj-name,.rv-stage b),${WN} :is(.rv-head h2,.rv-head h2 span,.rv-head p,b),${PA} :is(h2,small,b){color:${d.tx}!important;-webkit-text-fill-color:${d.tx}!important;background:none!important;text-shadow:none!important;font-family:"TPR${t==="tr"?5:t[1]}",serif!important}
 ${RV} .rv-ctl{background:none!important}${RV} .rv-ctl button:not(.rv-go),${PZ} .atras,${WN} .mx,${PA} .atras{color:${d.tx}!important}${RV} .rv-ctl svg{stroke:${d.tx}}
 ${PZ} :is(.go,.vsb),${RV} .rv-go,${WN} #wnGo,${PA}>button:not(.atras){${d.btn};-webkit-text-fill-color:currentColor!important;font-family:"TPR${t==="tr"?5:t[1]}",serif!important;box-shadow:none!important;clip-path:none!important;outline:0!important;min-height:46px;min-width:170px}
 ${PZ} .vsb{background-color:transparent}`;
 const [m,l,u,w,h]=MARCO[t];
 for(const s of [`${WN} .wn-w .chip`,`${PA} .pc .ficha`,`${RV} .rv-pair .hxo`]){
  c+=`${s}{position:relative!important;overflow:visible!important;background:none!important;border:0!important;padding:0!important;box-shadow:none!important;clip-path:none!important;border-radius:0!important;aspect-ratio:1;filter:none!important;scale:.86}
  ${s}::before{display:none!important}
  ${s} :is(img,.av){width:100%!important;height:100%!important;object-fit:cover;border:0!important;padding:0!important;box-shadow:none!important;border-radius:50%!important;${t==="t1"?"border-radius:0!important;clip-path:polygon(50% 0,96.3% 21.4%,90.7% 76.7%,50% 100%,9.5% 76.7%,3.2% 21.4%)!important":""}}
  ${s}::after{display:block!important;content:""!important;position:absolute!important;left:${l}%!important;top:${u}%!important;right:auto!important;bottom:auto!important;width:${w}%!important;height:${h}%!important;background:${m} center/100% 100% no-repeat!important;border:0!important;border-radius:0!important;box-shadow:none!important;opacity:1!important;pointer-events:none;z-index:2}`}
 c+=`${RV} .rv-pair .hx{background:none!important;clip-path:none!important;width:100%!important;height:100%!important;padding:0!important;box-shadow:none!important}`;
}
const st=document.createElement("style");st.textContent=c;document.head.appendChild(st);

const cv=document.createElement("canvas");cv.id="pts";cv.style.cssText="position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:100001";document.body.appendChild(cv);
const x=cv.getContext("2d"),ps=Array.from({length:34},()=>({x:Math.random(),y:Math.random(),s:4+Math.random()*7,v:.02+Math.random()*.04,a:Math.random()*6.3,c:Math.random()*3|0}));
const tema=()=>{const r=document.querySelector("#rv.on");const z=document.querySelector("#pz.on");const t=r&&R[r.dataset.t]?r.dataset.t:z&&R[z.dataset.t]?z.dataset.t:document.body.dataset.t;return R[t]?t:null};
function forma(f,s){x.beginPath();
 if(f==="brasa")x.arc(0,0,s*.35,0,7);
 else if(f==="petalo")x.ellipse(0,0,s*.8,s*.42,0,0,7);
 else if(f==="corazon"){x.moveTo(0,s*.7);x.bezierCurveTo(-s*1.2,-s*.1,-s*.5,-s*.9,0,-s*.25);x.bezierCurveTo(s*.5,-s*.9,s*1.2,-s*.1,0,s*.7)}
 else{for(let i=0;i<8;i++){const r=i%2?s*.22:s*.8,a=i*Math.PI/4;x.lineTo(Math.cos(a)*r,Math.sin(a)*r)}}
 x.fill()}
let antes=0;
function cuadro(ms){
 requestAnimationFrame(cuadro);const dt=Math.min(.05,(ms-antes)/1000);antes=ms;
 const W=innerWidth,H=innerHeight;if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H}
 x.clearRect(0,0,W,H);const t=tema();if(!t||matchMedia("(prefers-reduced-motion:reduce)").matches)return;
 const d=R[t],sube=d.f==="brasa";
 for(const p of ps){p.y+=(sube?-1:1)*p.v*dt*1.6;p.a+=dt*(.6+p.v*8);if(p.y>1.05)p.y=-.05;if(p.y<-.05)p.y=1.05;
  x.save();x.translate(p.x*W+Math.sin(p.a)*22,p.y*H);x.rotate(p.a*.6);x.globalAlpha=sube?.45+.35*Math.sin(p.a*2):.65;x.fillStyle=d.p[p.c];forma(d.f,p.s);x.restore()}
}
requestAnimationFrame(cuadro);

/* v6.75: sin cortinas entre rondas; el cambio es el fundido suave del diseño */
const quieto=()=>matchMedia("(prefers-reduced-motion:reduce)").matches;
const mesas=()=>{if(quieto())return;document.querySelectorAll("#matches .m").forEach((m,i)=>m.animate([{opacity:0,transform:"translateY(26px) scale(.94)"},{opacity:1,transform:"none"}],{duration:520,delay:150+i*90,easing:"cubic-bezier(.2,.8,.3,1)",fill:"backwards"}))};
const cn=commitNext;commitNext=function(m){cn(m);mesas()};
const nt=newT;newT=function(...a){nt(...a);mesas()};
/* barra superior de la app */
let color="#180E1D",meta=null;
try{meta=top.document.querySelector('meta[name="theme-color"]')}catch(e){meta=document.querySelector('meta[name="theme-color"]')}
const pintar=()=>{if(!meta)return;const visible=!window.frameElement||frameElement.getClientRects().length;if(visible&&meta.content!==color)meta.content=color};
setInterval(()=>{const t=tema();color=t?R[t].bar:"#180E1D";pintar()},350);
if(meta)new MutationObserver(pintar).observe(meta,{attributes:true});
addEventListener("pagehide",()=>{if(meta)meta.content="#180E1D"});
})();
(()=>{const s=document.createElement("style");s.textContent=["t1","t2","t3","t4","tr"].map(t=>`html body #pz[data-t=${t}]>.bg{display:none!important}`).join("")+`
html body #rv[data-t] .rv-pair .hxo{scale:.74}`;document.head.appendChild(s)})();
(()=>{const s=document.createElement("style");s.textContent=`html body #pz[data-t=tr] .cov,html body #pz[data-t=tr] .cov .art{background:#fff4f1!important;box-shadow:0 10px 30px #a8405a33!important}`;document.head.appendChild(s)})();
(()=>{const s=document.createElement("style");s.textContent=`
html body #pz[data-t=tr] .cov::before,html body #pz[data-t=tr] .cov::after,html body #pz[data-t=tr] .cov .art::before,html body #pz[data-t=tr] .cov .art::after{display:none!important}
html body #pz .cov.in .art{background-image:none}
html body #pz[data-t=tr].on .cov.in .art{background:#fff4f1!important}
html body #rv[data-t=tr] #rvGo#rvGo{background:url(cartas/bs.webp?v=655) center/100% 100% no-repeat!important;border:0!important;border-radius:0!important;color:#561222!important;box-shadow:none!important;min-height:52px}`;document.head.appendChild(s)})();

/* v6.77: ronda 3 sin la línea que cruzaba el VS y sin la cursiva anterior */
{const e=document.createElement("style");e.textContent=`html body[data-t=t3] #matches .m .duel::before{display:none!important}
html body[data-t=t3] #ttl,html body[data-t=t3] #ttl *,html body[data-t=t3] :is(#ejCro,#ejPr,#bPart,#bStand,#bNext),html #rv[data-t=t3],html #rv[data-t=t3] :is(h1,h2,h3,b,span,p,div,button){font-family:TCinzel,Georgia,serif!important;font-style:normal!important}`;document.head.appendChild(e)}

/* v6.91: ronda 2 — marco, VS y línea de progreso de la lámina assets-act2 */
(()=>{
const u=n=>`url(cartas/a2-${n}.webp?v=718)`,B="html body[data-t=t2]",M=B+" #matches .m",D=B+" #rail#rail #dots";
const s=document.createElement("style");s.textContent=`
${M} .s .chip{background:none!important;box-shadow:none!important;padding:0!important;margin:calc(var(--u)*5) 0 calc(var(--u)*9)!important}
${M} .s.win .chip{filter:drop-shadow(0 0 calc(var(--u)*7) #ff2a85) drop-shadow(0 0 calc(var(--u)*3) #ff2a85)!important}
${M} .duel{column-gap:calc(var(--u)*20)!important}
${M} .vs{scale:1.5!important;z-index:3!important}
${M} .duel::before{display:none!important}
html #rv#rv[data-t=t2] .rv-pair .d::before{display:none!important}
html #rv#rv[data-t=t2] .rv-pair em{z-index:3;opacity:1!important;color:transparent!important;text-shadow:none!important}
html #rv#rv[data-t=t2] .rv-pair em::after{width:calc(var(--u)*56)!important;flex:none;opacity:1!important;filter:none!important}
${D} .dt:not(.dt-copa) i{position:relative;width:26px!important;height:26px!important;margin:0!important;padding:0!important;background:none!important;border:0!important;border-radius:0!important;clip-path:none!important;box-shadow:none!important;transform:none!important;color:transparent!important;overflow:visible!important}
${D} .dt:not(.dt-copa) i>*{display:none!important}
${D} .dt:not(.dt-copa) i::before{display:none!important}
${D} .dt:not(.dt-copa) i::after{content:""!important;display:block!important;position:absolute!important;inset:auto!important;left:50%!important;top:50%!important;width:27px!important;height:27px!important;translate:-50% -50%;transform:none!important;border:0!important;border-radius:0!important;box-shadow:none!important;opacity:1!important;animation:none!important;background:${u("vacia")} center/100% 100% no-repeat!important}
${D} .dt.reached:not(.dt-copa) i::after{background-image:${u("hecha")}!important}
${D} .dt.sel:not(.dt-copa) i::after{width:60px!important;height:60px!important;background-image:${u("actual")}!important}
${D} .dt:not(.dt-copa)::after{display:none!important}
${D} .dt+.dt::before{content:""!important;top:14px!important;height:7px!important;left:calc(-50% + 13px)!important;right:calc(50% + 13px)!important;border-radius:0!important;opacity:1!important;background:${u("via-pend")} center/100% 100% no-repeat!important}
${D} .dt+.dt.reached::before{top:9.5px!important;height:16px!important;background-image:${u("via")}!important}
${D} .dt+.dt.sel::before{background-image:${u("via-fin")}!important}`;
document.head.appendChild(s);
})();

/* v6.92: ronda 3 — fondo, marco de pantalla, marco de miembro, VS y línea de progreso (láminas act3) */
(()=>{
const u=n=>`url(cartas/a3-${n}.webp?v=718)`,B="html body[data-t=t3]",V="html body #rv#rv[data-t=t3]",D=B+" #rail#rail #dots";
const fondo=`${u("fondo")} right bottom/cover no-repeat #fbe6ee`;
/* en vertical van las 4 esquinas recortadas (el marco 16:9 estirado se deformaría); apaisado, el marco entero */
const esq=["left top","right top","left bottom","right bottom"].map((p,i)=>`${u("e"+(i+1))} ${p}/clamp(92px,27vw,230px) auto no-repeat`).join(",");
const todo=`${u("pantalla")} center/100% 100% no-repeat`;
const pant=`${B},${V},html body #pz#pz[data-t=t3],html body[data-t=t3] #wn#wn,html body[data-t=t3] .fs.part.part`;
let c=`${B} #esc#esc{display:block!important}
${B} #esc#esc>*,${B} #esc#esc::after{display:none!important}
${B} #esc#esc::before{content:""!important;position:fixed!important;inset:0!important;width:auto!important;height:auto!important;aspect-ratio:auto!important;opacity:1!important;pointer-events:none;background:${esq}!important}
${pant}{background:${esq},${fondo}!important}
@media (min-aspect-ratio:4/3){${B} #esc#esc::before{background:${todo}!important}${pant}{background:${todo},${fondo}!important}}
${B}{background:${fondo}!important;background-attachment:fixed!important}
@media (min-aspect-ratio:4/3){${B}{background:${fondo}!important}}\n`;
/* marco de miembro: el hueco queda sobre la foto */
for(const s of [`${B} #matches#matches .m .chip`,`${B} #standing#standing .pr .chip`,`${V} .rv-pair .hxo`,`${B} #wn#wn .wn-w .chip`,`${B} .fs.part.part .pc .ficha`])
  c+=`${s}::after{left:-15.7%!important;top:-16.4%!important;width:131%!important;height:129.5%!important;background:${u("marco")} center/100% 100% no-repeat!important}\n`;
/* VS */
c+=`${B} #matches#matches .m .duel .vs{background:${u("vs")} center/contain no-repeat!important;opacity:1!important;scale:1.65!important;filter:none!important;z-index:3}
${B} #matches#matches .m .duel{column-gap:calc(var(--u)*14)!important}
${V} .rv-vs::after,${V} .rv-pair em::after,html body #rp[data-t=t3] .d>span{background:${u("vs")} center/contain no-repeat!important;opacity:1!important}
${V} .rv-pair em::after{width:calc(var(--u)*62)!important}
${D} .dt i{position:relative;width:26px!important;height:26px!important;margin:0!important;padding:0!important;background:none!important;border:0!important;border-radius:0!important;box-shadow:none!important;scale:1!important;color:transparent!important;overflow:visible!important}
${D} .dt i>*,${D} .dt i::before{display:none!important}
${D} .dt i::after{content:""!important;display:block!important;position:absolute!important;left:50%!important;right:auto!important;top:50%!important;width:25px!important;height:23px!important;translate:-50% -50%;transform:none!important;background:${u("vacia")} center/contain no-repeat!important}
${D} .dt.reached i::after{background-image:${u("hecha")}!important}
${D} .dt.sel:not(.dt-copa) i::after{width:58px!important;height:32px!important;background-image:${u("actual")}!important;animation:a3p 1.8s ease-in-out infinite}
@keyframes a3p{50%{scale:1.1}}
${D} .dt.dt-copa i::after{width:32px!important;height:31px!important;background-image:${u("copa")}!important}
${D} .dt::after{display:none!important}
${D} .dt+.dt::before{content:""!important;top:15px!important;height:2px!important;left:calc(-50% + 13px)!important;right:calc(50% + 13px)!important;opacity:1!important;border-radius:0!important;background:${u("via-pend")} center/100% 100% no-repeat!important}
${D} .dt+.dt.reached:not(.dt-copa)::before{top:12px!important;height:8px!important;background-image:${u("via")}!important}
@media (prefers-reduced-motion:reduce){${D} .dt i::after{animation:none!important}}
/* v6.92: ronda 2 — casi sin glow y marcos más chicos, para que se lean el verde y el rosa y no choquen */
html body[data-t=t2] #matches#matches .m .s .chip{scale:.8}
html body[data-t=t2] #matches#matches .m .s b{white-space:normal!important;line-height:1.05;display:block;width:calc(var(--u)*46);min-width:0;font-size:calc(var(--u)*11.5)!important;overflow-wrap:normal!important;word-break:normal!important;margin-left:auto!important;margin-right:auto!important;text-align:center;overflow:visible!important}
html body[data-t=t2] #matches#matches .m .s.win .chip{filter:drop-shadow(0 0 2px #e0558f99)!important}
html body[data-t=t2] #matches#matches .m .s b{text-shadow:none!important}
html body[data-t=t2] #matches#matches .m .s .chip::before{display:none!important}
/* v6.92: ronda 1 — la ronda que se ve queda decorada; la actual, resaltada */
html body[data-t=t1] #rail#rail #dots .dt.sel:not(.dt-copa) i{width:42px!important;height:42px!important;margin:-18px 0 -6px!important;background:url(cartas/r1-fuego.svg) center/contain no-repeat!important;border:0!important;outline:0!important;font-size:0!important;filter:drop-shadow(0 0 8px #ff4d6d)!important}
html body[data-t=t1] #rail#rail #dots .dt.cur:not(.sel) i{width:30px!important;height:30px!important;margin:-9px 0 -3px!important}
html body[data-t=t1] #rail#rail #dots .dt.sel span{color:#ffe7bd!important}`;
const s=document.createElement("style");s.textContent=c;document.head.appendChild(s);
})();

/* VS centrado en «Parejas listas» (el arte era más ancho que su caja y se corría a la derecha) y título de la ronda 3 centrado con el adorno */
(()=>{
const V="html body #rv#rv#rv:is([data-t=t1],[data-t=t2],[data-t=t3],[data-t=t4],[data-t=tr]) .rv-pair em";
const s=document.createElement("style");s.textContent=`
${V}{position:relative;font-size:0!important}
${V}::after{position:absolute!important;left:50%!important;top:50%!important;translate:-50% -50%}
html body #rv#rv#rv[data-t=t1] .rv-pair em::after{top:calc(var(--u)*56)!important}
@media (min-width:700px){html body[data-t=t3] #ttl{padding-left:96px!important}}`;
document.head.appendChild(s);
})();

/* Mesas R2/R3: el hueco extra del duelo no cabía en su columna (con 15 mesas se montaban y la 5.ª columna se salía) */
(()=>{const s=document.createElement("style");s.textContent=`
html body:is([data-t=t2],[data-t=t3]) #matches#matches#matches .m .duel{column-gap:calc(var(--u)*6)!important}
html body[data-t=t2] #matches#matches#matches .m .s b{width:calc(var(--u)*70)!important}`;document.head.appendChild(s)})();
