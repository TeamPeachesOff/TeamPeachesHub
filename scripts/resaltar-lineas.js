/* Visor de PDF: texto seleccionable y "Resaltar mis líneas" por casillas. */
(()=>{
const css=`.va-pg{container-type:normal}.tl{position:absolute;inset:0;overflow:hidden;line-height:1;z-index:2}
.tl span,.tl br{color:transparent;position:absolute;white-space:pre;transform-origin:0 0;cursor:text}.tl ::selection{background:rgba(80,190,255,.45)}
.rl{position:absolute;pointer-events:none;z-index:1}.rl.si{background:rgba(70,200,255,.26)}
.rl.rl-b{background:#5fd0ff}
#vaOverlay .rl-btn{background:#EF0870;color:#fff;border:0;border-radius:999px;padding:8px 14px;font:700 13px inherit;cursor:pointer;display:flex;gap:8px;align-items:center}
#vaOverlay .rl-btn.con{height:44px;padding:0 20px 0 0;gap:10px;font-size:16px;font-weight:800;overflow:hidden}
.rl-btn img{width:44px;height:44px;flex:none;border-radius:50%;object-fit:cover}
.rl{z-index:1}.rl.si,.rl.rl-b{z-index:2}
.rl.rl-nota{z-index:3;transform:translateY(-50%);display:flex;flex-direction:column;align-items:flex-end;white-space:nowrap;color:#e8e0f0;line-height:1.35;font-weight:500}
.rl.rl-nota.seg{align-items:flex-start}
.rl-nota .v{font-size:1.05em}
/* Etiqueta de grupo: trazo de subrayador (irregular, ligeramente torcido), no una píldora. El color llega en --hl */
.rl-nota .t{position:relative;isolation:isolate;font-weight:800;color:#fff;padding:0 .6em;margin-bottom:2px;text-shadow:0 1px 2px rgba(0,0,0,.55)}
.rl-nota .t::before,.rl-nota .t::after{content:"";position:absolute;z-index:-1;pointer-events:none}
.rl-nota .t::before{left:-.4em;right:-.3em;top:.08em;bottom:-.1em;transform:rotate(-1.2deg);
background:linear-gradient(100deg,rgba(var(--hl),.5),rgba(var(--hl),.72) 22%,rgba(var(--hl),.58) 64%,rgba(var(--hl),.74));
clip-path:polygon(3% 24%,7% 12%,24% 15%,46% 9%,70% 14%,95% 7%,100% 18%,97% 42%,100% 64%,95% 91%,72% 95%,48% 89%,25% 96%,5% 93%,0 72%,3% 46%)}
.rl-nota .t::after{left:.4em;right:.9em;top:.62em;bottom:-.04em;transform:rotate(.6deg);background:rgba(var(--hl),.2);
clip-path:polygon(0 30%,24% 12%,58% 26%,92% 10%,100% 46%,90% 94%,56% 100%,26% 86%,4% 98%)}
.rl-nota .t[data-v="1"]::before{transform:rotate(.9deg);clip-path:polygon(0 36%,5% 12%,28% 17%,55% 7%,84% 15%,100% 8%,96% 36%,100% 60%,97% 88%,76% 94%,50% 90%,26% 98%,6% 90%,3% 64%)}
.rl-nota .t[data-v="1"]::after{transform:rotate(-.8deg);clip-path:polygon(3% 22%,30% 8%,62% 24%,94% 12%,100% 52%,88% 96%,52% 90%,22% 100%,0 66%)}
.rl-nota .t[data-v="2"]::before{transform:rotate(-.5deg);clip-path:polygon(4% 14%,28% 8%,54% 17%,82% 6%,98% 16%,100% 44%,96% 68%,100% 92%,78% 96%,50% 90%,24% 98%,3% 92%,0 58%,2% 34%)}
.rl-nota .t[data-v="2"]::after{transform:rotate(1deg);clip-path:polygon(0 26%,30% 14%,66% 30%,96% 10%,100% 60%,84% 100%,48% 88%,16% 98%,4% 70%)}
#vaOverlay .rl-bola{position:absolute;right:22px;bottom:70px;z-index:5;width:52px;height:52px;border-radius:50%;border:2px solid #fff;background:#EF0870;display:grid;place-items:center;cursor:pointer;box-shadow:0 4px 16px rgba(239,8,112,.6)}
.rl-bola svg{width:28px;height:28px;fill:none;stroke:#fff;stroke-width:2.2;stroke-linecap:round}
.rl-guia{position:absolute;right:22px;bottom:132px;z-index:5;background:#241431;color:#fff;border:1px solid #EF0870;border-radius:14px;padding:10px 16px;min-width:170px;max-width:260px;font-size:15px}
.rl-guia h4{margin:4px 0 2px;font-size:11px;color:#ff8fb1;text-transform:uppercase}.rl-guia p{margin:2px 0;font-weight:700}
#rlSel{position:fixed;inset:0;z-index:2000;background:rgba(0,0,0,.7);display:grid;place-items:center;padding:16px}
#rlSel>div{background:#241431;color:#fff;border-radius:18px;width:min(560px,100%);max-height:80vh;display:flex;flex-direction:column;gap:10px;padding:14px}
#rlSel input{background:#33203a;border:0;border-radius:12px;padding:10px;color:#fff;font:inherit}
#rlSel .g{overflow:auto;display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:8px}
#rlSel button{background:none;border:0;border-radius:14px;color:#fff;padding:8px 4px;cursor:pointer;font:600 12px inherit;overflow-wrap:anywhere}
#rlSel button:hover{background:#3d2547}#rlSel .g img{width:60px;height:60px;border-radius:50%;object-fit:cover;display:block;margin:0 auto 6px}`;
document.head.appendChild(Object.assign(document.createElement("style"),{textContent:css}));

const norm=s=>String(s||"").normalize("NFD").replace(/[^a-z0-9]/gi,"").toLowerCase();
function sim(a,b){
  if(!a||!b) return 0; let p=[...Array(b.length+1).keys()];
  for(let i=1;i<=a.length;i++){ const c=[i]; for(let j=1;j<=b.length;j++) c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+(a[i-1]===b[j-1]?0:1)); p=c; }
  return 1-p[b.length]/Math.max(a.length,b.length);
}
const miembros=()=>(typeof DB!=="undefined"&&DB&&DB.miembros)||[];
const nombres=t=>[...t.split(/[,:;\n]/),...t.split(/[\s,:;]+/)].map(norm).filter(x=>x.length>2);
const parecido=(m,tok)=>{ // Smule manda; el nombre es respaldo
  const s=sim(norm(m.usuarioSmule),tok); return s>=.8?s+1:(sim(norm(m.nombre),tok)>=.8?sim(norm(m.nombre),tok):0); };
function buscar(texto){
  let mejor=null,p=0; for(const t of nombres(texto)) for(const m of miembros()){ const s=parecido(m,t); if(s>p){ p=s; mejor=m; } } return mejor;
}
const tiene=(m,texto)=>nombres(texto).some(t=>parecido(m,t)>0);

async function leer(doc,n){
  const pg=await doc.getPage(n), vp=pg.getViewport({scale:1}), U=pdfjsLib.Util, O=pdfjsLib.OPS;
  const [tc,ops]=await Promise.all([pg.getTextContent(),pg.getOperatorList()]);
  const H=[],V=[]; let M=[1,0,0,1,0,0]; const pila=[];
  const seg=(a,b)=>{ const T=U.transform(vp.transform,M), [x1,y1]=U.applyTransform(a,T), [x2,y2]=U.applyTransform(b,T);
    if(Math.abs(y1-y2)<2.5 && Math.abs(x1-x2)>8) H.push({y:y1,a:Math.min(x1,x2),b:Math.max(x1,x2)});
    if(Math.abs(x1-x2)<2.5 && Math.abs(y1-y2)>8) V.push({x:x1,a:Math.min(y1,y2),b:Math.max(y1,y2)}); };
  ops.fnArray.forEach((f,i)=>{ const a=ops.argsArray[i];
    if(f===O.save) pila.push(M); else if(f===O.restore) M=pila.pop()||M; else if(f===O.transform) M=U.transform(M,a);
    else if(f===O.constructPath){ const [cmd,c]=a; let k=0,cur=[0,0];
      for(const o of cmd){
        if(o===O.rectangle){ const [x,y,w,h]=c.slice(k,k+=4);
          if(Math.abs(w)>vp.width*.95&&Math.abs(h)>vp.height*.95) continue;
          if(Math.abs(h)<2.5) seg([x,y],[x+w,y]); else if(Math.abs(w)<2.5) seg([x,y],[x,y+h]);
          else { seg([x,y],[x+w,y]); seg([x,y+h],[x+w,y+h]); seg([x,y],[x,y+h]); seg([x+w,y],[x+w,y+h]); } }
        else if(o===O.moveTo) cur=c.slice(k,k+=2);
        else if(o===O.lineTo){ const d=c.slice(k,k+=2); seg(cur,d); cur=d; }
        else if(o!==O.closePath){ k+=o===O.curveTo?6:4; cur=c.slice(k-2,k); }
      } }
  });
  // tramos de texto con su color de relleno
  const colores=[]; let col=[0,0,0], junto="", porLetra=[]; const pc=[];
  ops.fnArray.forEach((f,i)=>{ const a=ops.argsArray[i];
    if(f===O.save) pc.push(col); else if(f===O.restore) col=pc.pop()||col; else if(f===O.setFillRGBColor) col=[a[0],a[1],a[2]];
    else if(f===O.showText){ const t=a[0].map(g=>typeof g==="object"&&g?g.unicode:"").join(""); if(!t) return;
      const u=colores[colores.length-1]; if(u&&dist(u.c,col)<2) u.t+=t; else colores.push({t,c:col});
      for(const ch of t) if(!/\s/.test(ch)){ junto+=ch; porLetra.push(col); } }
  });
  let pos=0;
  const celdas=new Map(), lineas=[]; let ly=null;
  for(const it of tc.items){
    if(!it.str.trim()) continue;
    const t=U.transform(vp.transform,it.transform), x=t[4], y=t[5], alto=Math.hypot(t[2],t[3]);
    if(ly===null||Math.abs(y-ly)>3) lineas.push(it.str); else lineas[lineas.length-1]+=it.str; ly=y;
    const clave=it.str.replace(/\s/g,""); let en=junto.indexOf(clave,pos); if(en<0) en=junto.indexOf(clave);
    const color=en<0?null:porLetra[en]; if(en>=0) pos=en+clave.length;
    const cx=x+Math.min(it.width/2,5), cy=y-alto/3;
    const hs=H.filter(l=>cx>=l.a-2&&cx<=l.b+2).map(l=>l.y), vs=V.filter(l=>cy>=l.a-2&&cy<=l.b+2).map(l=>l.x);
    const r=[Math.max(...vs.filter(v=>v<cx)),Math.max(...hs.filter(v=>v<cy)),Math.min(...vs.filter(v=>v>cx)),Math.min(...hs.filter(v=>v>cy))];
    if(!r.every(Number.isFinite)) continue;
    const key=r.map(v=>Math.round(v/4)).join(); const c=celdas.get(key)||{r,t:"",y,color:[]}; if(color) c.color.push(color);
    c.t+=(c.t?(Math.abs(y-c.y)>3?" ":""):"")+it.str; c.y=y; celdas.set(key,c);
  }
  return {w:vp.width,h:vp.height,celdas:[...celdas.values()],lineas,colores};
}
// "(S) Sopranos (G1): a, b" -> S:[a,b]
function grupos(pags){
  const g={}, re=/\(([A-Z])\)\s*[A-Za-zÁ-ÿ ]+(?:\(G\d+\))?\s*:([^()\[\]⮚]*)/g;
  for(const p of pags) for(const t of [...p.lineas,...p.celdas.map(c=>c.t)])
    for(const m of t.matchAll(re)) g[m[1]]=(g[m[1]]||"")+","+m[2];
  return g;
}
/* Nombre del FX: primero el texto del PDF; si no está, se lee de las capturas (OCR) */
let tess=null;
function cargarOCR(){
  return tess=tess||new Promise((ok,no)=>{ const e=document.createElement("script"); e.src="https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js"; e.onload=()=>ok(window.Tesseract); e.onerror=()=>{ tess=null; no(); }; document.head.appendChild(e); });
}
const elegirFX=v=>v.find(x=>!x.includes("+"))||v[0]||null;   // el nombre individual antes que el combinado
async function leerFX(doc){
  const res={principal:null,segunda:null};
  const escritos=[];
  for(let n=1;n<=doc.numPages;n++){
    const t=(await (await doc.getPage(n)).getTextContent()).items.map(i=>i.str+(i.hasEOL?"\n":"")).join("");
    for(const m of t.matchAll(/\bFX(?:\s*de\s*audio)?\s*:[ \t]*([A-Za-z][A-Za-z +]{2,30})/gi)) escritos.push(m[1].trim().replace(/SuperStudio/i,"Super Studio"));
  }
  if(escritos.length) return {principal:escritos[0],segunda:escritos[1]||escritos[0]};
  for(let n=1;n<=doc.numPages;n++){
    const pg=await doc.getPage(n), vp=pg.getViewport({scale:2}), items=(await pg.getTextContent()).items;
    const y=re=>{ const it=items.find(i=>re.test(i.str)); return it?pdfjsLib.Util.transform(vp.transform,it.transform)[5]:null; };
    const a=y(/^\s*voz\s*principal\s*$/i), b=y(/^\s*segundas\s*voces\s*$/i); if(a==null||b==null) continue;
    const cv=document.createElement("canvas"); cv.width=vp.width; cv.height=vp.height;
    await pg.render({canvasContext:cv.getContext("2d"),viewport:vp}).promise;
    const T=await cargarOCR(), ocr=await T.createWorker("eng");
    try{
      for(const [k,desde,hasta] of [["principal",a,b],["segunda",b,vp.height]]){
        const c=document.createElement("canvas"); c.width=vp.width*.62; c.height=hasta-desde;
        const x=c.getContext("2d"); x.filter="invert(1) grayscale(1)"; x.drawImage(cv,0,desde,c.width,c.height,0,0,c.width,c.height);
        await ocr.setParameters({tessedit_pageseg_mode:"11"});
        const {data}=await ocr.recognize(c);
        const lineas=data.lines.map(l=>l.words.filter(w=>w.confidence>60).map(w=>w.text).join(" ").trim())
          .filter(t=>/^[A-Za-z]{4,}([ +]+[A-Za-z]{3,})*( \+)?$/.test(t)&&!/audio|elige|mejor|sonido|voz|voces|segundas|principal|reverb|amount|character/i.test(t));
        // "Classic +" y "Super Studio" vienen en dos renglones
        const unidas=[]; for(const t of lineas) unidas.length&&unidas[unidas.length-1].endsWith("+")?unidas[unidas.length-1]+=" "+t:unidas.push(t);
        res[k]=elegirFX(unidas);
      }
    }finally{ await ocr.terminate(); }
    return res;
  }
  return res;
}
const SEP="(?:\\s*[&,\\/+]\\s*|\\s+y\\s+|\\s+)", SERIE="[A-Z](?:"+SEP+"[A-Z])*";
function letras(t){
  const x=t.match(new RegExp("[(\\[]\\s*"+SERIE+"\\s*[)\\]]","g"))||[];
  if(new RegExp("^\\s*"+SERIE+"\\s*$").test(t)) x.push(t);
  return x.flatMap(v=>v.match(/[A-Z]/g));
}
/* Colores: el propio script dice qué volumen va con cada color */
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
const esStaff=c=>c[0]>200&&c[1]>120&&c[1]<200&&c[2]>180, esApoyo=c=>c[1]>150&&c[1]>c[0]*1.5&&c[1]>c[2]*1.5;
function guia(pags){
  const vol=[], texto=pags.map(p=>p.lineas.join(" ")).join(" ");
  for(const p of pags) for(const l of p.colores){
    const m=l.t.match(/Grupo\s*(\d+)\s*\(([^)]*)\)\s*:\s*(-?\d+(?:\s*a\s*-?\d+)?)/i);
    if(m && !vol.some(v=>v.n===m[2])) vol.push({g:m[1],n:m[2],v:m[3],c:l.c});
  }
  const NUM="(\\d+(?:\\s*(?:-|–|a)\\s*\\d+)?\\s*%?)";
  const rv=n=>{ const m=texto.match(new RegExp(n+"\\s*Reverb\\s*Character\\s*:\\s*"+NUM+"\\s*Reverb\\s*Amount\\s*:\\s*"+NUM,"i")); return m?"Character "+m[1].trim()+", Amount "+m[2].trim():null; };
  const enc=pags.flatMap(p=>p.celdas.filter(c=>c.r[0]>p.w*.45)).find(c=>/^\s*segundas/i.test(c.t));
  return {x2:enc?enc.r[0]:null, vol, principal:rv("Voz\\s*Principal"), segunda:rv("Segundas\\s*Voces"), roles:/rosado/i.test(texto)};
}
const volumen=(G,cs)=>{ for(const c of cs||[]){ const v=G.vol.find(x=>dist(x.c,c)<45); if(v) return v; } };
function marcar(p,m,g,x2){
  const mios=Object.keys(g).filter(k=>tiene(m,g[k]));
  const mia=c=>/\b(all|todos)\b/i.test(c.t)||tiene(m,c.t)||letras(c.t).some(l=>mios.includes(l));
  const lista=c=>Object.values(g).some(v=>nombres(v).some(n=>norm(c.t).includes(n)));
  const misma=(a,b)=>Math.min(a.r[3],b.r[3])-Math.max(a.r[1],b.r[1])>.5*Math.min(a.r[3]-a.r[1],b.r[3]-b.r[1]);
  const propias=p.celdas.filter(mia);
  const enc=p.celdas.find(c=>c.r[0]>p.w*.45&&/^\s*segundas/i.test(c.t));
  const corte=enc?enc.r[0]:x2, es2=c=>corte!=null&&c.r[0]>=corte-3;
  return p.celdas.map(c=>{
    const si=propias.includes(c)||(!lista(c)&&propias.some(o=>misma(o,c)));
    // la etiqueta va en la letra si canto la principal, o en mi casilla de segunda voz
    const nota=si&&(es2(c)?(propias.includes(c)?2:0):(!lista(c)&&propias.some(o=>!es2(o)&&misma(o,c))&&letras(c.t).length+/\b(all|todos)\b/i.test(c.t)>0?1:0));
    return {c,si,nota};
  });
}

let st=null;
const el=(tag,cls,txt)=>{ const e=document.createElement(tag); if(cls) e.className=cls; if(txt!=null) e.textContent=txt; return e; };
const ICONO='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="14" width="4.5" height="6" rx="2"/><rect x="16.500" y="14" width="4.500" height="6" rx="2"/></svg>';
function barraGuia(s){
  const o=s.cont.closest("#vaOverlay"); o.querySelectorAll(".rl-bola,.rl-guia").forEach(e=>e.remove()); if(!s.m) return;
  const bola=el("button","rl-bola"), d=el("div","rl-guia"); bola.type="button"; bola.innerHTML=ICONO; bola.setAttribute("aria-label","Ver mi grupo"); d.hidden=true;
  d.append(el("h4",null,"Tu grupo"));
  const mios=Object.keys(s.g).filter(k=>tiene(s.m,s.g[k]));
  for(const k of mios){ const l=s.pags.flatMap(p=>p.lineas).find(x=>new RegExp("^\\W*\\("+k+"\\)[^:]*:").test(x)); d.append(el("p",null,l?l.split(":")[0].trim():k)); }
  if(!mios.length) d.append(el("p",null,"No apareces en la lista"));
  // en pantallas angostas las notas no caben completas: el resto va aquí
  if(innerWidth<700) for(const [t,rv,fx] of [["Voz principal",s.G.principal,s.fx?.principal],["Segundas voces",s.G.segunda,s.fx?.segunda]]){
    if(!rv&&!fx) continue; d.append(el("h4",null,t)); if(fx) d.append(el("p",null,"FX "+fx)); if(rv) d.append(el("p",null,rv));
  }
  bola.onclick=()=>{ d.hidden=!d.hidden; };
  s.cont.closest(".va-body").append(d,bola);
}
/* Resaltado unido: donde dos celdas resaltadas se tocan no se dibuja el borde compartido,
   solo el contorno exterior del conjunto (así la línea no se ve doble de gruesa). */
const TOL=3, GROSOR=2;
const sinCubrir=(a,b,cubren)=>{
  let tramos=[[a,b]];
  for(const [c0,c1] of cubren) tramos=tramos.flatMap(([s,e])=>c1<=s||c0>=e?[[s,e]]:[[s,Math.min(e,c0)],[Math.max(s,c1),e]]);
  return tramos.filter(([s,e])=>e-s>1.5);
};
function contorno(rs){
  const seg=[], ov=(a0,a1,b0,b1)=>Math.min(a1,b1)-Math.max(a0,b0)>1;
  rs.forEach((r,i)=>{
    const [x0,y0,x1,y1]=r, o=rs.filter((_,j)=>j!==i);
    const arriba=o.filter(q=>q[1]<y0-TOL&&q[3]>=y0-TOL&&ov(q[0],q[2],x0,x1)).map(q=>[q[0],q[2]]);
    const abajo=o.filter(q=>q[3]>y1+TOL&&q[1]<=y1+TOL&&ov(q[0],q[2],x0,x1)).map(q=>[q[0],q[2]]);
    const izq=o.filter(q=>q[0]<x0-TOL&&q[2]>=x0-TOL&&ov(q[1],q[3],y0,y1)).map(q=>[q[1],q[3]]);
    const der=o.filter(q=>q[2]>x1+TOL&&q[0]<=x1+TOL&&ov(q[1],q[3],y0,y1)).map(q=>[q[1],q[3]]);
    for(const [a,b] of sinCubrir(x0,x1,arriba)) seg.push({k:"s",a,b,p:y0});
    for(const [a,b] of sinCubrir(x0,x1,abajo)) seg.push({k:"i",a,b,p:y1});
    for(const [a,b] of sinCubrir(y0,y1,izq)) seg.push({k:"l",a,b,p:x0});
    for(const [a,b] of sinCubrir(y0,y1,der)) seg.push({k:"d",a,b,p:x1});
  });
  return seg;
}
function pintarMarcas(caja){
  caja.querySelectorAll(".rl").forEach(e=>e.remove());
  if(!st||!st.m) return; const p=st.pags[caja.dataset.n-1]; if(!p) return;
  const cv=caja.querySelector("canvas"); if(!cv) return;
  const [r,gg,b]=cv.getContext("2d").getImageData(4,4,1,1).data, oscuro=r+gg+b<380;
  const notas=[], mios=[];
  for(const {c,si,nota} of marcar(p,st.m,st.g,st.G.x2)){
    const d=document.createElement("div"); d.className="rl"+(si?" si":""); if(!si) d.style.background=oscuro?"rgba(0,0,0,.62)":"rgba(255,255,255,.7)";
    const [x0,y0,x1,y1]=c.r; d.style.cssText+=`;left:${x0/p.w*100}%;top:${y0/p.h*100}%;width:${(x1-x0)/p.w*100}%;height:${(y1-y0)/p.h*100}%`;
    caja.appendChild(d);
    if(si) mios.push(c.r);
    if(nota) notas.push({c,nota});
  }
  for(const s of contorno(mios)){
    const d=el("div","rl rl-b"), L=(s.k==="l"||s.k==="d")?"v":"h";
    d.style.cssText=L==="h"
      ?`left:${s.a/p.w*100}%;width:${(s.b-s.a)/p.w*100}%;height:${GROSOR}px;top:`+(s.k==="s"?`${s.p/p.h*100}%`:`calc(${s.p/p.h*100}% - ${GROSOR}px)`)
      :`top:${s.a/p.h*100}%;height:${(s.b-s.a)/p.h*100}%;width:${GROSOR}px;left:`+(s.k==="l"?`${s.p/p.w*100}%`:`calc(${s.p/p.w*100}% - ${GROSOR}px)`);
    caja.appendChild(d);
  }
  if(!notas.length) return;
  const W=caja.clientWidth, H=caja.clientHeight, izq=Math.min(...p.celdas.map(c=>c.r[0])), der=Math.max(...p.celdas.map(c=>c.r[2]));
  const fs=Math.max(10,Math.min(15,W*.0145)), bloques=[], vista=caja.closest(".va-scroll"), aire=Math.max(0,((vista?vista.clientWidth:W)-W)/2);
  for(const {c,nota} of notas.sort((x,y)=>x.nota-y.nota||x.c.r[1]-y.c.r[1])){
    const v=volumen(st.G,c.color), seg=nota===2;
    // lo que cabe: el margen de la hoja más el negro del lector
    const libre=(seg?p.w-der:izq)/p.w*W+aire-(W<600?5:12), hueco=W<600?3:10;
    const rv=(seg?st.G.segunda:st.G.principal), fx=seg?st.fx?.segunda:st.fx?.principal;
    const lineas=[[seg?"2ª voz":v?"Grupo "+v.g:"Tu parte","t"]];
    if(v) lineas.push([(libre>70?"Vol ":"")+v.v,"v"]);
    if(libre>90){ if(fx) lineas.push(["FX "+fx,""]); if(rv) rv.split(", ").forEach(t=>lineas.push([t,""])); }
    const color=v?v.c:[95,208,255], clave=JSON.stringify([seg,lineas,color]), u=bloques[bloques.length-1];
    if(u&&u.clave===clave&&c.r[1]-u.y1<4) u.y1=Math.max(u.y1,c.r[3]);
    else bloques.push({clave,seg,color,libre,hueco,lineas,y0:c.r[1],y1:c.r[3]});
  }
  for(const q of bloques){
    const alto=(q.y1-q.y0)/p.h*H, n=el("div","rl rl-nota"+(q.seg?" seg":""));
    let letra=Math.max(8,Math.min(fs,(alto-4)/(q.lineas.length*1.35)));
    q.lineas.forEach(([t,k])=>{ const e=el("div",k,t);
      if(k==="t"){ e.style.setProperty("--hl",q.color.map(Math.round).join(",")); e.dataset.v=String((parseInt(t.replace(/\D/g,""),10)||0)%3); }   // cada grupo con su propio trazo
      n.append(e); });
    n.style.cssText=`top:${(q.y0+q.y1)/2/p.h*100}%;font-size:${letra}px;`+(q.seg?`left:calc(${der/p.w*100}% + ${q.hueco}px)`:`right:calc(${100-izq/p.w*100}% + ${q.hueco}px)`);
    caja.appendChild(n);
    if(n.offsetWidth>q.libre) n.style.fontSize=Math.max(8,letra*q.libre/n.offsetWidth)+"px";
  }
}
async function analizar(){
  const s=st; s.lectura=s.lectura||Promise.all(Array.from({length:s.doc.numPages},(_,i)=>leer(s.doc,i+1)));
  s.pags=await s.lectura; s.g=grupos(s.pags); s.G=guia(s.pags);
  // el OCR tarda: las notas salen ya y el FX se agrega al terminar
  if(!s.lecturaFX) s.lecturaFX=leerFX(s.doc).then(fx=>{ s.fx=fx; if(st===s&&s.m){ barraGuia(s); s.cont.querySelectorAll(".va-pg").forEach(pintarMarcas); } }).catch(e=>console.warn("FX",e));
}
async function elegir(m){
  const s=st; s.m=m;
  const b=s.boton; b.textContent=m?m.nombre:"Resaltar mis líneas"; b.classList.toggle("con",!!m);
  if(m){ const i=new Image(); i.src=m.avatarUrl||LOGO_DEFAULT; i.alt=""; b.prepend(i); await analizar(); }
  if(st===s) barraGuia(s);
  if(st===s) s.cont.querySelectorAll(".va-pg").forEach(pintarMarcas);
}
function lista(){
  const o=document.createElement("div"); o.id="rlSel";
  o.innerHTML='<div role="dialog" aria-label="Elegir miembro"><input placeholder="Buscar tu nombre o usuario de Smule"><button type="button" data-q>Quitar resaltado</button><div class="g"></div></div>';
  const g=o.querySelector(".g"), ver=f=>g.replaceChildren(...miembros().filter(m=>norm(m.nombre+" "+m.usuarioSmule).includes(norm(f))).map(m=>{
    const b=document.createElement("button"), i=new Image(); b.type="button"; i.src=m.avatarUrl||LOGO_DEFAULT; i.alt=""; i.loading="lazy";
    b.append(i,m.nombre); b.onclick=()=>{ o.remove(); elegir(m); }; return b; }));
  o.querySelector("input").oninput=e=>ver(e.target.value);
  o.querySelector("[data-q]").onclick=()=>{ o.remove(); elegir(null); };
  o.onclick=e=>{ if(e.target===o) o.remove(); };
  ver(""); st.cont.closest("#vaOverlay").appendChild(o);
}
window.TPHLineas={
  iniciar(doc,cont,pie){
    const b=document.createElement("button"); b.type="button"; b.className="rl-btn"; b.textContent="Resaltar mis líneas";
    pie.insertBefore(b,pie.querySelector(".va-zoom")); st={doc,cont,boton:b,m:null,pags:[],g:{}}; b.onclick=lista;
    cont.addEventListener("click",e=>{
      if(!e.target.matches(".tl span")) return;
      let t=String(getSelection()).trim();
      if(!t){ const r=document.caretRangeFromPoint?document.caretRangeFromPoint(e.clientX,e.clientY):null; const s=e.target.textContent||"", i=r?r.startOffset:0;
        t=s.slice(0,i).split(/[,:;]/).pop()+s.slice(i).split(/[,:;]/)[0]; }
      const m=t.length<60&&buscar(t); if(m) elegir(m);
    });
  },
  async pagina(pg,vp,caja){
    const d=document.createElement("div"); d.className="tl"; d.style.setProperty("--scale-factor",vp.scale); caja.appendChild(d);
    await pdfjsLib.renderTextLayer({textContentSource:await pg.getTextContent(),container:d,viewport:vp}).promise;
    pintarMarcas(caja);
  },
  _prueba:{leer,grupos,marcar,buscar,guia,letras,leerFX}
};
})();
