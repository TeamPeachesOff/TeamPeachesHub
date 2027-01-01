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
  const celdas=new Map(), lineas=[], altos={}; let ly=null;
  for(const it of tc.items){
    if(!it.str.trim()) continue;
    const t=U.transform(vp.transform,it.transform), x=t[4], y=t[5], alto=Math.hypot(t[2],t[3]);
    if(ly===null||Math.abs(y-ly)>3) lineas.push(it.str); else lineas[lineas.length-1]+=it.str; ly=y;
    const clave=it.str.replace(/\s/g,""); let en=junto.indexOf(clave,pos); if(en<0) en=junto.indexOf(clave);
    const k=Math.round(alto*2)/2; altos[k]=(altos[k]||0)+clave.length;
    const color=en<0?null:porLetra[en]; if(en>=0) pos=en+clave.length;
    const cx=x+Math.min(it.width/2,5), cy=y-alto/3;
    const hs=H.filter(l=>cx>=l.a-2&&cx<=l.b+2).map(l=>l.y), vs=V.filter(l=>cy>=l.a-2&&cy<=l.b+2).map(l=>l.x);
    const r=[Math.max(...vs.filter(v=>v<cx)),Math.max(...hs.filter(v=>v<cy)),Math.min(...vs.filter(v=>v>cx)),Math.min(...hs.filter(v=>v>cy))];
    if(!r.every(Number.isFinite)) continue;
    const key=r.map(v=>Math.round(v/4)).join(); const c=celdas.get(key)||{r,t:"",y,color:[]}; if(color) c.color.push(color);
    c.t+=(c.t?(Math.abs(y-c.y)>3?" ":""):"")+it.str; c.y=y; celdas.set(key,c);
  }
  return {w:vp.width,h:vp.height,celdas:[...celdas.values()],lineas,colores,altos};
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
/* El FX que se usa es el efecto completo ("Classic + Super Studio"). El nombre suelto ("Super Studio") que sale en otra captura
   es solo una parte de ese mismo efecto, así que el combinado manda y el suelto solo se usa si no hay combinado. */
const limpiarFX=s=>s.trim().replace(/\s+/g," ").replace(/\bsuper\s*studio\b/i,"Super Studio").replace(/\bclassic\b/i,"Classic");
const elegirFX=v=>v.filter(x=>x.includes("+")).sort((a,b)=>b.length-a.length)[0]||v[0]||null;
const contiene=(todo,parte)=>!!todo&&!!parte&&norm(todo).includes(norm(parte));
async function leerFX(doc){
  const res={principal:null,segunda:null};
  const escritos=[], generales=[];
  for(let n=1;n<=doc.numPages;n++){
    const t=(await (await doc.getPage(n)).getTextContent()).items.map(i=>i.str+(i.hasEOL?"\n":"")).join("");
    for(const m of t.matchAll(/\bFX(?:\s*de\s*audio)?\s*:[ \t]*([A-Za-z][A-Za-z +]{2,30})/gi)) escritos.push(limpiarFX(m[1]));
    // "Efecto general: Classic + super studio o Polish": la primera opción es el efecto completo
    for(const m of t.matchAll(/\bEfecto\s+general\s*:[ \t]*([A-Za-z][A-Za-z +]{2,40}?)(?=\s+o\s|[\n.,;]|$)/gi)) generales.push(limpiarFX(m[1]));
  }
  /* Reglas: 1) el TEXTO escrito en el PDF manda siempre sobre la imagen. 2) Si solo hay imagen: un icono con su nombre debajo
     ("Classic + Super Studio") es el FX; un selector con varias opciones vale por la del centro (su nombre escrito debajo).
     Cada voz (principal / segundas) se lee por separado: no se copia el de una en la otra. */
  const comb=elegirFX(generales);
  if(escritos[0]){ res.principal=escritos[0]; if(comb&&comb.includes("+")&&contiene(comb,res.principal)) res.principal=comb; }
  if(escritos[1]){ res.segunda=escritos[1]; }
  else if(escritos[0]) res.segunda=res.principal;   // un solo FX escrito: aplica a ambas
  if(res.principal&&res.segunda) return res;
  const faltan=["principal","segunda"].filter(k=>!res[k]);
  for(let n=1;n<=doc.numPages;n++){
    const pg=await doc.getPage(n), vp=pg.getViewport({scale:2}), items=(await pg.getTextContent()).items;
    const y=re=>{ const it=items.find(i=>re.test(i.str)); return it?pdfjsLib.Util.transform(vp.transform,it.transform)[5]:null; };
    const a=y(/^\s*voz\s*principal\s*$/i), b=y(/^\s*segundas\s*voces\s*$/i); if(a==null||b==null) continue;
    const cv=document.createElement("canvas"); cv.width=vp.width; cv.height=vp.height;
    await pg.render({canvasContext:cv.getContext("2d"),viewport:vp}).promise;
    const T=await cargarOCR(), ocr=await T.createWorker("eng");
    try{
      for(const [k,desde,hasta] of [["principal",a,b],["segunda",b,vp.height]]){ if(!faltan.includes(k)) continue;
        const c=document.createElement("canvas"); c.width=vp.width*.62; c.height=hasta-desde;
        const x=c.getContext("2d"); x.filter="invert(1) grayscale(1)"; x.drawImage(cv,0,desde,c.width,c.height,0,0,c.width,c.height);
        await ocr.setParameters({tessedit_pageseg_mode:"11"});
        const {data}=await ocr.recognize(c);
        const lineas=data.lines.map(l=>l.words.filter(w=>w.confidence>60||w.text==="+").map(w=>w.text).join(" ").trim())   // el "+" del efecto combinado se conserva aunque el OCR dude de él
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
/* "todos cantan" es solo la etiqueta ([ALL], (Todos), o ALL al inicio); la palabra dentro de la letra no cuenta */
const paraTodos=t=>/[\[(]\s*(all|todos)\s*[\])]|^\s*(all|todos)\s*(:|$)/i.test(t);
function marcar(p,m,g,x2){
  const mios=Object.keys(g).filter(k=>tiene(m,g[k]));
  const mia=c=>paraTodos(c.t)||tiene(m,c.t)||letras(c.t).some(l=>mios.includes(l));
  const lista=c=>Object.values(g).some(v=>nombres(v).some(n=>norm(c.t).includes(n)));
  const misma=(a,b)=>Math.min(a.r[3],b.r[3])-Math.max(a.r[1],b.r[1])>.5*Math.min(a.r[3]-a.r[1],b.r[3]-b.r[1]);
  const propias=p.celdas.filter(mia);
  const enc=p.celdas.find(c=>c.r[0]>p.w*.45&&/^\s*segundas/i.test(c.t));
  const corte=enc?enc.r[0]:x2, es2=c=>corte!=null&&c.r[0]>=corte-3;
  // una segunda voz marcada solo para otras voces no es mía, aunque comparta mi fila
  const tramos=t=>t.split(/(?=\((?:[A-Z]{1,2})(?:\s*[&,\/+]\s*[A-Z])*\)|\[[^\]]*\])/);
  const ajena=c=>{
    const ls=letras(c.t).filter(l=>g[l]); if(!es2(c)||!ls.length||paraTodos(c.t)) return false;
    const enFila=propias.filter(o=>!es2(o)&&misma(o,c)).flatMap(o=>tramos(o.t).filter(t=>tiene(m,t)).flatMap(letras));
    return !ls.some(l=>mios.includes(l)||enFila.includes(l));
  };
  return p.celdas.map(c=>{
    const si=propias.includes(c)||(!lista(c)&&!ajena(c)&&propias.some(o=>misma(o,c)));
    // la etiqueta va en la letra si canto la principal, o en mi casilla de segunda voz
    const nota=si&&(es2(c)?(propias.includes(c)?2:0):(!lista(c)&&propias.some(o=>!es2(o)&&misma(o,c))&&letras(c.t).length+paraTodos(c.t)>0?1:0));
    return {c,si,nota};
  });
}

let st=null;
const el=(tag,cls,txt)=>{ const e=document.createElement(tag); if(cls) e.className=cls; if(txt!=null) e.textContent=txt; return e; };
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
function pintarBase(caja){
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
    else { // en teléfono el margen es angosto: el FX va partido por palabras y el reverb abreviado
      if(fx) ("FX "+fx).replace(/^FX (\S+)/,"FX\u00a0$1").split(" ").forEach(t=>lineas.push([t,""]));
      if(rv) rv.replace("Character","Char").replace("Amount","Amt").split(", ").forEach(t=>lineas.push([t,""])); }
    const color=v?v.c:[95,208,255], clave=JSON.stringify([seg,lineas,color]), u=bloques[bloques.length-1];
    if(u&&u.clave===clave&&c.r[1]-u.y1<4) u.y1=Math.max(u.y1,c.r[3]);
    else bloques.push({clave,seg,color,libre,hueco,lineas,y0:c.r[1],y1:c.r[3]});
  }
  bloques.forEach((q,i)=>{
    const alto=(q.y1-q.y0)/p.h*H, n=el("div","rl rl-nota"+(q.seg?" seg":""));
    /* La letra mantiene su tamaño y puede salirse un poco de su casilla (queda centrada en ella) si arriba y abajo
       no hay otra nota; solo se achica lo necesario cuando la nota vecina de ese lado queda pegada. */
    const ant=bloques[i-1]&&bloques[i-1].seg===q.seg?bloques[i-1]:null, sig=bloques[i+1]&&bloques[i+1].seg===q.seg?bloques[i+1]:null;
    const arriba=ant?q.y0/p.h*H-ant.fin-3:q.y0/p.h*H, abajo=sig?sig.y0/p.h*H-q.y1/p.h*H-3:H-q.y1/p.h*H;
    const sobra=Math.max(0,Math.min(fs*.9,arriba,abajo));
    const min=q.libre<=90?7:8;
    let letra=Math.max(min,Math.min(fs,(alto+2*sobra-4)/(q.lineas.length*1.35)));
    q.lineas.forEach(([t,k])=>{ const e=el("div",k,t);
      if(k==="t"){ e.style.setProperty("--hl",q.color.map(Math.round).join(",")); e.dataset.v=String((parseInt(t.replace(/\D/g,""),10)||0)%3); }   // cada grupo con su propio trazo
      n.append(e); });
    n.style.cssText=`top:${(q.y0+q.y1)/2/p.h*100}%;font-size:${letra}px;`+(q.seg?`left:calc(${der/p.w*100}% + ${q.hueco}px)`:`right:calc(${100-izq/p.w*100}% + ${q.hueco}px)`);
    caja.appendChild(n);
    if(n.offsetWidth>q.libre) n.style.fontSize=Math.max(min,letra*q.libre/n.offsetWidth)+"px";
    const tope=ant?ant.fin+1:0, centro=(q.y0+q.y1)/2/p.h*H;   // si pisaría la nota de arriba, baja
    if(centro-n.offsetHeight/2<tope) n.style.top=tope+n.offsetHeight/2+"px";
    q.fin=Math.max(centro,tope+n.offsetHeight/2)+n.offsetHeight/2;   // hasta dónde llega esta nota, para la siguiente
  });
}
async function analizar(){
  const s=st; s.lectura=s.lectura||Promise.all(Array.from({length:s.doc.numPages},(_,i)=>leer(s.doc,i+1)));
  s.pags=await s.lectura; s.g=grupos(s.pags); s.G=guia(s.pags);
  // el OCR tarda: las notas salen ya y el FX se agrega al terminar
  if(!s.lecturaFX) s.lecturaFX=leerFX(s.doc).then(fx=>{ s.fx=fx; if(st===s&&s.m){ s.cont.querySelectorAll(".va-pg").forEach(pintarMarcas); } }).catch(e=>{ s.lecturaFX=null; console.warn("FX",e); });
}
async function elegir(m){
  const s=st; s.m=m; s.sel=s.adl=s.foco=null;
  const b=s.boton; b.textContent=m?m.nombre:"Resaltar mis líneas"; b.classList.toggle("con",!!m);
  if(m){ const i=new Image(); i.src=m.avatarUrl||LOGO_DEFAULT; i.alt=""; b.prepend(i); await analizar(); }
  if(st===s){ s.sel=s.adl=s.foco=null; barra(); botones(); navegador(); repintar(); sincronizar(); }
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
/* ===== Joins: en cuál join grabaste cada línea. Se guarda en este navegador por 60 días ===== */
document.head.appendChild(Object.assign(document.createElement("style"),{textContent:`
.rl-join{z-index:3;transform:translateY(-50%);display:flex;flex-direction:column;align-items:flex-start;white-space:nowrap;line-height:1.35;font-weight:800;color:#fff}
.rl-join.izq{align-items:flex-end}.rl.rl-join.claro{color:#241431}
.rl-join .j,#rlSel .j{position:relative;isolation:isolate;font-weight:900;color:#170b1f;padding:0 .6em}
.rl-join .j::before,#rlSel .j::before{content:"";position:absolute;z-index:-1;inset:0 -.3em;transform:rotate(-1.2deg);background:rgb(var(--hl));clip-path:polygon(3% 20%,8% 8%,30% 14%,55% 5%,80% 12%,96% 6%,100% 30%,96% 55%,100% 90%,75% 96%,48% 90%,22% 98%,3% 92%,0 60%)}
.rl.rl-sel{pointer-events:auto;position:absolute;z-index:6;border:2px dashed #ff8fb1;background:transparent;border-radius:4px;cursor:pointer;padding:0}
.rl-sel[aria-pressed="true"]{border-style:solid;background:rgba(239,8,112,.25)}
.rl-sel[aria-pressed="true"]::after{content:"\\2713";position:absolute;right:4px;top:4px;width:20px;height:20px;border-radius:50%;background:#EF0870;color:#fff;font:900 13px/20px sans-serif}
#vaOverlay .rl-btn[hidden]{display:none}
#vaOverlay .rl-btn[hidden]{display:none}
#vaOverlay .rl-btn.rl-mas{background:#fff;color:#2a0f33;font-weight:900;font-size:15px;justify-content:center}
.rl-flot,.rl-barra{position:absolute;z-index:20;bottom:calc(env(safe-area-inset-bottom,0px) + 64px)}
.rl-barra{left:8px;right:8px;background:#fff;color:#2a0f33;border-radius:14px;padding:10px 12px;display:flex;flex-wrap:wrap;gap:8px;align-items:center;font-weight:800;font-size:15px;box-shadow:0 6px 18px rgba(0,0,0,.6)}
.rl-barra span{flex:1;min-width:150px}.rl-barra small{display:block;font-size:12px;color:#7a5a80}
#vaOverlay .rl-barra .rl-btn:disabled{opacity:.4}
#vaOverlay #rlSel .rl-btn{font-size:16px;font-weight:900;justify-content:center;padding:12px}
#rlSel strong{font-size:18px;font-weight:900}#rlSel p{margin:0;font-size:14px;font-weight:700}
#rlSel .rl-lista{overflow:auto;display:flex;flex-direction:column;gap:8px}
#rlSel .rl-j{display:flex;gap:6px;background:#3a2248;border-radius:14px}
#rlSel .rl-j button{font-size:14px;font-weight:800;padding:12px}
#rlSel .rl-j button:first-child{flex:1;text-align:left}
#rlSel .rl-j b{font-size:18px;font-weight:900;margin-left:12px}#rlSel .rl-j small{display:block;margin-top:6px;color:#e3cfe8;font-size:13px;font-weight:700}
#rlSel input{font-size:24px;font-weight:900;text-align:center}
#rlSel .rl-vol input{width:100%;margin:0;padding:0;height:36px;background:none;accent-color:#EF0870;cursor:pointer}#rlSel .rl-vol small{display:flex;justify-content:space-between;font-weight:800;color:#e3cfe8}
#rlSel .rl-chips{display:flex;gap:6px;justify-content:center;flex-wrap:wrap}#rlSel .rl-chips button{background:#4a2c59;font-size:15px;font-weight:900;padding:8px 14px}
#vaOverlay .rl-btn.rl-mas,#rlSel .rl-btn.rl-mas{background:#3a2248;color:#fff}
#vaOverlay .rl-btn:disabled{cursor:default}#vaOverlay .rl-btn.con:disabled{opacity:.55}
.rl-barra{background:#241431;color:#fff;border:2px solid #EF0870}.rl-barra small{color:#ffb3d1}
#vaOverlay .rl-barra .rl-btn.ok,#vaOverlay #rlSel .rl-btn.ok{background:#EF0870;color:#fff;font-weight:900}
.rl-flot{right:14px;display:flex;flex-direction:column;align-items:flex-end;gap:8px}.rl-flot[hidden],.rl-nav[hidden]{display:none}
.rl-nav button{border:0;background:none;color:#fff;cursor:pointer;font:700 30px/1 sans-serif;padding:4px 16px 8px}
#vaOverlay .rl-flot{background:#EF0870;color:#fff;font-weight:900;font-size:15px;padding:12px 22px;box-shadow:0 6px 18px rgba(0,0,0,.6)}
#rlSel .rl-dos{display:flex;gap:8px}#rlSel .rl-dos button{flex:1}
#vaOverlay #rlSel .rl-btn.adl{background:#a6e8b8;color:#170b1f}
.rl-sel.otra{border-color:rgba(255,255,255,.35);border-width:1px}
.rl.rl-post{touch-action:none;user-select:none;cursor:grab;pointer-events:auto;z-index:7;transform:translate(-50%,-50%) rotate(-2deg);background:#a6e8b8;color:#170b1f;padding:.4em .7em;font-family:inherit;font-weight:800;line-height:1.3;width:max-content;text-align:left;white-space:nowrap;box-shadow:.15em .25em .5em rgba(0,0,0,.45)}
.rl-post input{display:block;box-sizing:border-box;font-family:inherit;font-weight:800;line-height:1.3;height:1.4em;padding:0;border:0;border-radius:0;border-bottom:1px solid #170b1f;background:transparent;color:#170b1f;transform-origin:0 0}
/* número de join: mismo trazo de subrayador que los grupos de las notas laterales, en menta oscuro */
.rl-post .t{position:relative;isolation:isolate;width:fit-content;margin:0 .1em .15em;padding:0 .5em;color:#fff;text-shadow:0 1px 2px rgba(0,0,0,.55)}
.rl-post .t::before{content:"";position:absolute;z-index:-1;left:-.3em;right:-.2em;top:.05em;bottom:-.05em;transform:rotate(-1.2deg);background:rgb(var(--hl));
clip-path:polygon(3% 24%,7% 12%,24% 15%,46% 9%,70% 14%,95% 7%,100% 18%,97% 42%,100% 64%,95% 91%,72% 95%,48% 89%,25% 96%,5% 93%,0 72%,3% 46%)}
.rl-post button{position:absolute;right:-.7em;top:-.7em;width:1.4em;height:1.4em;font:700 1em/1.4em sans-serif;text-align:center;border-radius:50%;border:0;background:#170b1f;color:#fff;cursor:pointer;padding:0}
.rl-post button::after{content:"";position:absolute;inset:-10px}
.rl-join .toca,.rl-post.toca{pointer-events:auto;cursor:pointer}.rl-join .j+.j{margin-top:4px}
.rl.rl-foco{z-index:5;border:3px solid #EF0870;border-radius:6px;box-shadow:0 0 14px #EF0870}
.rl-nav{position:absolute;z-index:19;transform:translateX(-50%);bottom:calc(env(safe-area-inset-bottom,0px) + 62px);background:#241431;color:#fff;border:2px solid #EF0870;border-radius:22px;padding:4px 6px 2px;text-align:center;font:800 18px/1.25 sans-serif;box-shadow:0 6px 18px rgba(0,0,0,.6);white-space:nowrap}
.rl-nav span{display:inline-block;min-width:92px;vertical-align:3px}.rl-nav small{display:block;font-size:14px;font-weight:700;color:#ffb3d1}
.rl-fin{position:absolute;z-index:30;left:50%;top:42%;transform:translate(-50%,-50%);pointer-events:none;text-align:center;width:90%;color:#fff;font:900 clamp(26px,7vw,46px)/1.15 sans-serif;-webkit-text-stroke:7px #170b1f;paint-order:stroke fill;filter:drop-shadow(0 8px 10px rgba(0,0,0,.6));animation:rlFin 3.4s ease both}
.rl-fin b{display:block;font-size:2em;-webkit-text-stroke:0}
@keyframes rlFin{0%{opacity:0;scale:.3}12%{opacity:1;scale:1.12;rotate:-4deg}20%{scale:1;rotate:3deg}28%{rotate:-2deg}36%,85%{rotate:0deg;opacity:1}100%{opacity:0;translate:0 -30px}}
@media (prefers-reduced-motion:reduce){.rl-fin{animation:none}}`}));
const DIAS=60*864e5, PRE="tphJoins:";
const clave=()=>PRE+(st.doc.fingerprints?.[0]||st.doc.fingerprint);
const idM=m=>norm(m.usuarioSmule||m.nombre);
function datos(){
  try{ const d=JSON.parse(localStorage.getItem(clave())); if(d&&d.exp>Date.now()) return d; }catch(e){}
  return {por:{}};
}
function limpiarViejos(){
  try{ for(const k of Object.keys(localStorage)) if(k.startsWith(PRE)&&!(JSON.parse(localStorage.getItem(k)).exp>Date.now())) localStorage.removeItem(k); }catch(e){}
}
const marcaJoin=(n,adlib)=>{ const e=el("span","j","Join "+n); e.style.setProperty("--hl",adlib?"166,232,184":"255,224,61"); return e; };   // amarillo: join normal, verde: adlib
const azar=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
/* todos los registros locales del miembro, incluidos los borrados (marca "del") */
function registros(){
  if(!st.m) return [];
  return (datos().por[idM(st.m)]||[]).map(j=>({...j,id:j.id||"v-"+idM(st.m)+"-"+j.n,mio:j.mio!==false,l:j.l.map(x=>x.replace(/^(\d+):[12]:/,"$1:"))}));
}
const conSesion=()=>typeof sessionToken!=="undefined"&&!!sessionToken;
const miId=()=>(typeof leerPerfil_==="function"&&leerPerfil_().id)||"";
const puedeEditar=()=>conSesion()&&!!st.m&&(!!staffPin||String(st.m.id)===String(miId()));
const joins=()=>!conSesion()?[]:registros().filter(j=>!j.del).sort((a,b)=>a.n-b.n);
function escribir(id,lista){
  const d=datos(); d.por[id]=lista; d.ultimo=id; d.exp=Date.now()+DIAS;
  try{ localStorage.setItem(clave(),JSON.stringify(d)); return true; }catch(e){ return false; }
}
function guardarJoins(lista){
  if(!puedeEditar()){ toast(conSesion()?"Solo puedes modificar tus joins":"Inicia sesión para usar los joins"); return false; }
  const ahora=new Set(lista.map(j=>j.id));
  const borrados=registros().filter(j=>j.del||!ahora.has(j.id)).map(j=>({...j,del:true,pend:j.pend||!j.del}));
  const ok=escribir(idM(st.m),[...lista,...borrados]); if(ok) sincronizar(); return ok;
}
/* Copia compartida (hoja "Joins"). La copia local manda en lo creado en este dispositivo;
   lo creado en otros se toma del servidor. Sin conexión, todo sigue funcionando en local. */
async function api(cuerpo){
  if(typeof APPS_SCRIPT_URL==="undefined") return null;
  const r=await fetch(APPS_SCRIPT_URL,{method:"POST",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify({...cuerpo,token:sessionToken||"",notrack:true})});
  const d=await r.json(); return d.ok?d:null;
}
let cola=Promise.resolve();
const firma=j=>JSON.stringify([j.n,j.vol,j.l,j.a||[],!!j.del]);
function sincronizar(){
  const s=st, m=s&&s.m; if(!m||!conSesion()) return;
  cola=cola.then(async()=>{
    if(st!==s||s.m!==m) return;
    const base={pdf:clave().slice(PRE.length),usuario:idM(m)};
    const r=await api({action:"leerJoins",...base}); if(!r||st!==s||s.m!==m) return;
    const remoto=new Map(r.joins.map(j=>[j.id,j])), local=registros(), antes=local.map(firma).join(), final=[], subir=[];
    for(const j of local){
      const x=remoto.get(j.id); remoto.delete(j.id);
      const v=x&&!x.del&&(x.mv||0)>(j.mv||0)?{...j,a:x.a,mv:x.mv}:j;
      if(!j.mio&&!j.del&&x&&!x.del&&(j.mv||0)>(x.mv||0)){ final.push(j); subir.push(j); }
      else if(j.mio){ final.push(v); if(v.del?x&&!x.del:!x||firma(x)!==firma(v)) subir.push(v); }
      else if(j.del&&j.pend){ final.push(j); subir.push(j); }
      else if(x&&!x.del) final.push({...x,mio:false});
    }
    for(const x of remoto.values()) if(!x.del) final.push({...x,mio:false});
    escribir(base.usuario,final);
    if(final.map(firma).join()!==antes){ botones(); repintar(); }
    if(subir.length&&puedeEditar()&&await api({action:"guardarJoins",...base,actividad:s.actividad,joins:subir}))
      escribir(base.usuario,(datos().por[base.usuario]||[]).map(j=>subir.some(k=>k.id===j.id)?{...j,pend:false}:j));
  }).catch(e=>console.warn("joins",e));
}
/* tus líneas de una página (las casillas de letra resaltadas) */
function filas(p,n){
  const res=[], solapa=(f,[,y0,,y1])=>Math.min(f.c.r[3],y1)-Math.max(f.c.r[1],y0)>.5*Math.min(f.c.r[3]-f.c.r[1],y1-y0);
  const marcas=marcar(p,st.m,st.g,st.G.x2).sort((a,b)=>b.si-a.si||a.c.r[0]-b.c.r[0]);
  for(const {c,si,nota} of marcas){
    if(!si&&/^\s*(ID|Letra|Segundas)\b/i.test(c.t)) continue;
    const [x0,y0,x1,y1]=c.r; let f=res.find(f=>solapa(f,c.r));
    if(f&&f.mia&&!si) continue;
    if(!f) res.push(f={mia:si,pr:false,seg:false,c:{r:[...c.r],t:c.t,color:[...c.color]}});
    else { const r=f.c.r; f.c.r=[Math.min(r[0],x0),Math.min(r[1],y0),Math.max(r[2],x1),Math.max(r[3],y1)]; if(st.G.x2==null||x0<st.G.x2-3) f.c.t=c.t; f.c.color.push(...c.color); }
    if(nota===1) f.pr=true; if(nota===2) f.seg=true;
  }
  // la etiqueta va al lado contrario de la nota
  return res.map(f=>({...f,es2:f.seg&&!f.pr,id:n+":"+Math.round(f.c.r[1])})).sort((a,b)=>a.c.r[1]-b.c.r[1]);
}
const lineasMias=(p,n)=>filas(p,n).filter(f=>f.mia);
function tocable(e,j,desde){
  e.classList.add("toca"); e.tabIndex=0; e.setAttribute("role","button"); e.setAttribute("aria-label","Ver todo el Join "+j.n);
  e.onclick=ev=>{ if(st.sel||st.adl) return; ev.stopPropagation(); if(e.dataset.movido) return; verLineas(j,desde); };
  e.onkeydown=ev=>{ if(ev.key==="Enter"||ev.key===" "){ ev.preventDefault(); e.click(); } };
}
function arrastrable(d,a,caja,soltar){
  d.onpointerdown=e=>{
    if(e.target.closest("input,button")||e.button>0) return;
    const r=caja.getBoundingClientRect(), x0=e.clientX, y0=e.clientY, dx=a.x*r.width-(x0-r.left), dy=a.y*r.height-(y0-r.top);
    let nuevo=null; delete d.dataset.movido; d.setPointerCapture(e.pointerId);
    d.onpointermove=m=>{
      if(!nuevo&&Math.hypot(m.clientX-x0,m.clientY-y0)<6) return;
      const lim=v=>Math.min(.98,Math.max(.02,v));
      nuevo={x:lim((m.clientX-r.left+dx)/r.width),y:lim((m.clientY-r.top+dy)/r.height)};
      d.dataset.movido=1; d.style.left=nuevo.x*100+"%"; d.style.top=nuevo.y*100+"%";
    };
    d.onpointerup=d.onpointercancel=()=>{ d.onpointermove=d.onpointerup=d.onpointercancel=null; if(nuevo) setTimeout(()=>soltar(nuevo)); };
  };
}
function moverPost(id,i,pos){
  st.foco=null; navegador();
  guardarJoins(joins().map(j=>j.id===id?{...j,mv:Date.now(),a:j.a.map((q,k)=>k===i?{...q,...pos}:q)}:j)); repintar();
}
/* la letra más usada del script: el post-it usa esa misma, en proporción a la hoja */
function letraScript(){
  const t={}; for(const p of st.pags) for(const [k,v] of Object.entries(p.altos)) t[k]=(t[k]||0)+v;
  return +(Object.entries(t).sort((a,b)=>b[1]-a[1])[0]?.[0]||11);
}
function pintarExtras(caja,p,n,js,fs){
  const letra=letraScript()/p.w*caja.clientWidth;
  const post=(a,titulo,vol,borrar,j,idx)=>{
    if(a.pag!==n) return;
    const d=el("div","rl rl-post"); d.style.left=a.x*100+"%"; d.style.top=a.y*100+"%"; d.style.fontSize=letra+"px"; const tit=el("div",j?"t":"",titulo); if(j) tit.style.setProperty("--hl","22,110,82"); d.append(tit);
    if(borrar){ const i=el("input"), x=el("button"); x.innerHTML='<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>'; x.setAttribute("aria-label","Quitar adlib"); i.value=a.txt; i.maxLength=30; i.placeholder="¿Qué adlib?"; /* con menos de 16px el iPhone hace zoom solo al escribir: el campo va en 16px y se encoge a la medida */
      const real=Math.max(16,letra), k=letra/real; i.style.fontSize=real+"px"; i.style.transform=`scale(${k})`;
      const ajustar=()=>{ const c=Math.max(11,i.value.length+2); i.style.width=c+"ch"; i.style.margin=`0 calc(${c*(k-1)}ch) ${1.4*real*(k-1)}px 0`; }; ajustar(); i.oninput=()=>{ a.txt=i.value; ajustar(); };
      i.onkeydown=e=>{ if(e.key==="Enter"){ e.preventDefault(); e.stopPropagation(); i.blur(); } }; x.type="button"; x.setAttribute("aria-label","Quitar post-it"); x.onclick=borrar; d.append(i,x); }
    else { if(a.txt) d.append(el("div","",a.txt)); d.append(el("div","","Vol "+vol)); tocable(d,j,q=>q.pag===a.pag&&q.x===a.x&&q.y===a.y); }
    arrastrable(d,a,caja,pos=>{ if(borrar){ Object.assign(a,pos); repintar(); } else moverPost(j.id,idx,pos); });
    caja.appendChild(d);
  };
  for(const j of js) (j.a||[]).forEach((a,i)=>post(a,"Join "+j.n,j.vol,null,j,i));
  st.adl?.forEach(a=>post(a,"Adlib",null,()=>{ st.adl.splice(st.adl.indexOf(a),1); barra(); repintar(); }));
  const f=st.foco?.p[st.foco.i]; if(!f||f.pag!==n) return;
  const d=el("div","rl rl-foco"), l=f.id&&fs.find(x=>x.id===f.id);
  if(l){ const [x0,y0,x1,y1]=l.c.r; d.style.cssText=`left:${x0/p.w*100}%;top:${y0/p.h*100}%;width:${(x1-x0)/p.w*100}%;height:${(y1-y0)/p.h*100}%`; }
  else d.style.cssText=`left:calc(${f.x*100}% - 75px);top:calc(${f.y*100}% - 40px);width:150px;height:80px`;
  caja.appendChild(d);
}
function ir(i){
  const f=st.foco; f.i=(i+f.p.length)%f.p.length; const q=f.p[f.i], caja=st.cont.children[q.pag-1], sc=st.cont.closest(".va-scroll");
  sc.scrollTop+=caja.getBoundingClientRect().top-sc.getBoundingClientRect().top+caja.clientHeight*q.y-sc.clientHeight/2;
  repintar(); navegador();
}
function navegador(){
  const d=st.nav, f=st.foco; d.hidden=!f||!!st.sel||!!st.adl; if(d.hidden) return;
  const b=(t,fn,a)=>{ const e=el("button"); e.innerHTML=t; e.type="button"; e.setAttribute("aria-label",a); e.onclick=fn; return e; };
  d.replaceChildren(el("small","","Join "+f.n),b('<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',()=>ir(f.i-1),"Anterior"),el("span","",(f.p[0].id?"Línea ":"Post-it ")+(f.i+1)),b('<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>',()=>ir(f.i+1),"Siguiente"));
  const r=st.boton.getBoundingClientRect(), o=d.parentElement.getBoundingClientRect(); d.style.left=r.left-o.left+r.width/2+"px";
}
function verLineas(j,desde){
  const p=j.a?.length?j.a.map(a=>({pag:a.pag,x:a.x,y:a.y})):j.l.map(id=>{ const [pag,y]=id.split(":").map(Number); return {id,pag,y:y/st.pags[pag-1].h}; });
  p.sort((a,b)=>a.pag-b.pag||a.y-b.y); st.foco={n:j.n,p,i:0}; ir(desde?Math.max(0,p.findIndex(desde)):0);
}
function terminado(){
  const hechas=new Set(joins().flatMap(j=>j.l)), mias=st.pags.flatMap((p,i)=>lineasMias(p,i+1));
  return mias.length>0&&mias.every(l=>hechas.has(l.id));
}
function festejar(){
  const d=el("div","rl-fin","¡Awebo, ya terminaste de grabar!"); d.setAttribute("role","status"); d.prepend(el("b","","🎉"));
  st.cont.closest(".va-body").appendChild(d); setTimeout(()=>d.remove(),3500);
}
function pintarJoins(caja){
  if(!st||!st.m) return; const n=+caja.dataset.n, p=st.pags[n-1]; if(!p||!caja.querySelector("canvas")) return;
  const mias=filas(p,n), js=joins(), bloques=[];
  pintarExtras(caja,p,n,js,mias);
  const pos=(e,[x0,y0,x1,y1])=>{ e.style.left=x0/p.w*100+"%"; e.style.top=y0/p.h*100+"%"; e.style.width=(x1-x0)/p.w*100+"%"; e.style.height=(y1-y0)/p.h*100+"%"; };
  for(const l of mias){
    if(st.sel){ const b=el("button","rl rl-sel"+(l.mia?"":" otra")); b.type="button"; pos(b,l.c.r); b.setAttribute("aria-label",l.c.t); b.setAttribute("aria-pressed",st.sel.has(l.id));
      b.onclick=ev=>{ ev.stopPropagation(); st.sel.has(l.id)?st.sel.delete(l.id):st.sel.set(l.id,{t:l.c.t,color:l.c.color,pag:n}); b.setAttribute("aria-pressed",st.sel.has(l.id)); barra(); };
      caja.appendChild(b); }
    const en=js.filter(j=>j.l.includes(l.id)); if(!en.length) continue;
    const t="Join "+en.map(j=>j.n).join(", "), v="vol "+en.map(j=>j.vol).join(", "), u=bloques[bloques.length-1];
    if(u&&u.t===t&&u.v===v&&u.es2===l.es2&&l.c.r[1]-u.y1<4) u.y1=l.c.r[3]; else bloques.push({en,id:l.id,t,v,color:volumen(st.G,l.c.color)?.c,es2:l.es2,y0:l.c.r[1],y1:l.c.r[3]});
  }
  if(!bloques.length) return;
  const W=caja.clientWidth, izq=Math.min(...p.celdas.map(c=>c.r[0])), der=Math.max(...p.celdas.map(c=>c.r[2]));
  const vista=caja.closest(".va-scroll"), aire=Math.max(0,((vista?vista.clientWidth:W)-W)/2);
  for(const q of bloques){
    const d=el("div","rl rl-join"+(q.es2?" izq":"")), [r,g,b]=caja.querySelector("canvas").getContext("2d").getImageData(4,4,1,1).data;
    if(r+g+b>=380) d.classList.add("claro");
    d.append(...q.en.map(j=>{ const e=marcaJoin(j.n); tocable(e,j,x=>x.id===q.id); return e; }),el("div","","Vol "+q.v.slice(4).replace(/, vol /g,", ")));
    const fs=Math.max(11,Math.min(16,W*.016)); d.style.fontSize=fs+"px";
    d.style.top=(q.y0+q.y1)/2/p.h*100+"%";
    // del lado contrario a la nota lateral
    if(q.es2) d.style.right=`calc(${100-izq/p.w*100}% + 4px)`; else d.style.left=`calc(${der/p.w*100}% + 4px)`;
    caja.appendChild(d);
    const libre=(q.es2?izq:p.w-der)/p.w*W+aire-6;
    if(d.offsetWidth>libre) d.style.fontSize=Math.max(8,fs*libre/d.offsetWidth)+"px";
    for(const nota of caja.querySelectorAll(".rl-nota")){   // nunca encima de una nota
      const A=d.getBoundingClientRect(), B=nota.getBoundingClientRect();
      if(A.left<B.right&&A.right>B.left&&A.top<B.bottom&&A.bottom>B.top) d.style.top=(B.bottom-caja.getBoundingClientRect().top+4+A.height/2)+"px";
    }
  }
}
function pintarMarcas(caja){ pintarBase(caja); pintarJoins(caja); }
const repintar=()=>st.cont.querySelectorAll(".va-pg").forEach(pintarMarcas);
const boton=(txt,f,cls)=>{ const b=el("button","rl-btn"+(cls?" "+cls:""),txt); b.type="button"; b.onclick=f; return b; };
function botones(){
  const libre=!st.sel&&!st.adl, n=st.m?joins().length:0;
  st.boton.disabled=!libre; st.flot.hidden=!st.m||!libre;
  st.flot.textContent=n?"Joins ("+n+")":"Joins";
}
function barra(){
  st.barra?.remove(); st.barra=null; if(!st.sel&&!st.adl) return;
  const k=st.sel?st.sel.size:st.adl.length, d=st.barra=el("div","rl-barra"), ok=boton("Siguiente",pedirVolumen,"ok");
  const t=el("span","",st.sel?(k?k+(k===1?" línea elegida":" líneas elegidas"):"Toca las líneas que grabaste"):(k?k+(k===1?" post-it":" post-its"):"Toca cualquier lugar del script para pegar un post-it"));
  t.prepend(el("small","",st.sel?"Paso 1 de 2":"Adlib, paso 1 de 2: todos tus post-its forman un join")); ok.disabled=!k;
  d.append(t,boton("Cancelar",()=>modo(null),"rl-mas"),ok); st.cont.closest(".va-body").appendChild(d);
}
function modo(cual){ st.sel=cual==="sel"?new Map():null; st.adl=cual==="adl"?[]:null; st.foco=null; botones(); barra(); navegador(); repintar(); }
/* al empezar un join: si en lo visible no hay líneas tuyas, va a la primera página que tenga */
function nuevoJoin(){
  modo("sel");
  const v=st.cont.closest(".va-scroll").getBoundingClientRect();
  if([...st.cont.querySelectorAll(".rl-sel:not(.otra)")].some(e=>{ const r=e.getBoundingClientRect(); return r.bottom>v.top&&r.top<v.bottom; })) return;
  const i=st.pags.findIndex((p,i)=>lineasMias(p,i+1).length); if(i>=0) st.cont.children[i].scrollIntoView();
}
function pegar(e){
  const caja=e.target.closest(".va-pg"); if(!caja||e.target.closest(".rl-post")) return;
  const r=caja.getBoundingClientRect();
  st.adl.push({pag:+caja.dataset.n,x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height,txt:""});
  pintarMarcas(caja); barra(); [...caja.querySelectorAll(".rl-post input")].pop()?.focus();
}
function avisar(t){
  const d=el("div","rl-barra",t); d.setAttribute("role","status"); st.cont.closest(".va-body").appendChild(d);
  st.flot.hidden=true; setTimeout(()=>{ d.remove(); botones(); },1800);
}
function dialogo(titulo){
  document.getElementById("rlSel")?.remove();
  const o=el("div"), c=el("div"); o.id="rlSel"; c.setAttribute("role","dialog"); c.setAttribute("aria-label",titulo);
  c.append(el("strong","",titulo)); o.append(c); o.onclick=e=>{ if(e.target===o) o.remove(); };
  st.cont.closest("#vaOverlay").appendChild(o); return {o,c};
}
function pedirVolumen(){
  if(!puedeEditar()){ toast(conSesion()?"Solo puedes modificar tus joins":"Inicia sesión para usar los joins"); return; }
  const n=Math.max(0,...joins().map(j=>j.n))+1, {o,c}=dialogo("Guardar Join "+n), adl=st.adl;
  const colores=adl?st.pags.flatMap((p,i)=>lineasMias(p,i+1)).map(l=>l.c.color):[...st.sel.values()].map(x=>x.color);
  const rangos=[...new Set(colores.map(x=>volumen(st.G,x)?.v).filter(Boolean))];
  const i=el("input"), aviso=el("p"), ok=boton("Guardar Join "+n,()=>{
    const vol=i.value.trim(); if(!vol){ aviso.textContent="Escribe el volumen que usaste."; i.focus(); return; }
    const marcas=adl?adl:[...st.sel.values()], pags=[...new Set(marcas.map(x=>x.pag))].sort((a,b)=>a-b);
    const t=adl?"Adlib: "+(adl.map(a=>a.txt).filter(Boolean).join(" / ")||"sin texto"):marcas.map(x=>x.t).join(" / ");
    const antes=terminado();
    if(!guardarJoins([...joins(),{id:azar(),mio:true,n,vol,l:adl?[]:[...st.sel.keys()],a:adl?adl.map(a=>({...a})):[],t,pag:pags[0],pags:pags.join(", ")}])){ aviso.textContent="Este navegador no dejó guardar (¿modo privado?)."; return; }
    o.remove(); modo(null); if(!antes&&terminado()) festejar(); else avisar("Join "+n+" guardado");
  },"ok");
  i.placeholder="Ej. -8"; i.enterKeyHint="done"; i.onkeydown=e=>{ if(e.key==="Enter"){ e.preventDefault(); ok.click(); } }; i.inputMode="text"; i.maxLength=12; i.setAttribute("aria-label","Volumen que usaste");
  i.oninput=()=>{ const v=parseFloat(i.value), fuera=!isNaN(v)&&rangos.length&&!rangos.some(r=>{ const x=r.match(/-?\d+/g).map(Number); return v>=Math.min(...x)&&v<=Math.max(...x); });
    aviso.textContent=fuera?"Está fuera del rango. Igual puedes guardarlo.":""; };
  const barraVol=el("div","rl-vol"), sl=el("input"), marcas=el("small"), avisarRango=i.oninput;
  sl.type="range"; sl.min=-12; sl.max=6; sl.step=1; sl.value=rangos.length?parseInt(rangos[0],10):0; sl.setAttribute("aria-label","Volumen en dB");
  sl.oninput=()=>{ i.value=sl.value; avisarRango(); };
  sl.onkeydown=e=>{ if(e.key==="Enter"){ e.preventDefault(); if(!i.value) i.value=sl.value; ok.click(); } };
  i.oninput=()=>{ const v=parseFloat(i.value); if(!isNaN(v)) sl.value=v; avisarRango(); };
  marcas.append(el("span","","-12 dB"),el("span","","+6 dB")); barraVol.append(sl,marcas);
  c.append(el("p","",rangos.length?"Paso 2 de 2: ¿qué volumen usaste? Tu rango: "+rangos.join(" / "):"Paso 2 de 2: ¿qué volumen usaste?"),barraVol,i,aviso,ok); i.focus();
}
function verJoins(){
  const {o,c}=dialogo("Mis joins"), caja=el("div","rl-lista"), js=joins();
  if(!js.length) caja.append(el("p","","Aún no tienes joins. Toca «+ Nuevo Join» y elige las líneas que grabaste."));
  for(const j of js){
    const fila=el("div","rl-j"), ver=el("button"), x=el("button","","Borrar"), k=j.a?.length||j.l.length, u=j.a?.length?(k===1?"post-it":"post-its"):(k===1?"línea":"líneas");
    ver.append(marcaJoin(j.n,j.a?.length),el("b","","Vol "+j.vol),el("small","",`Pág. ${j.pag}, ${k} ${u}: ${j.t.slice(0,40)}`));
    ver.type=x.type="button"; ver.onclick=()=>{ o.remove(); verLineas(j); };
    x.onclick=()=>{ if(x.textContent==="Borrar"){ x.textContent="¿Seguro?"; return; } guardarJoins(joins().filter(k=>k.id!==j.id)); o.remove(); botones(); repintar(); verJoins(); };
    fila.append(ver,x); caja.append(fila);
  }
  const dos=el("div","rl-dos"); dos.append(boton("+ Adlib",()=>{ o.remove(); modo("adl"); },"adl"),boton("+ Nuevo Join",()=>{ o.remove(); nuevoJoin(); },"ok"));
  c.append(caja,el("p","","Se guardan en este navegador y en la base del equipo."),dos,boton("Cerrar",()=>o.remove(),"rl-mas"));
}
/* Descarga: el PDF original más una capa con tus resaltados, notas y joins */
function capa(caja,W,H){
  const cv=document.createElement("canvas"), S=2, x=cv.getContext("2d"), o=caja.getBoundingClientRect(); cv.width=W*S; cv.height=H*S; x.scale(S,S);
  const [r,g,b]=caja.querySelector("canvas").getContext("2d").getImageData(4,4,1,1).data, claro=r+g+b>=380;
  const fondo=(e,q)=>{ const c=getComputedStyle(e).backgroundColor; if(c!=="rgba(0, 0, 0, 0)"){ x.fillStyle=c; x.fillRect(q.left-o.left,q.top-o.top,q.width,q.height); } };
  for(const e of caja.querySelectorAll(".rl")){
    fondo(e,e.getBoundingClientRect());
    const textos=e.matches(".rl-nota,.rl-join,.rl-post")?[...e.children]:[];
    for(const t of textos){
      const q=t.getBoundingClientRect(), s=getComputedStyle(t), X=q.left-o.left, Y=q.top-o.top, marca=t.matches(".t,.j");
      if(marca){ x.fillStyle=`rgba(${t.style.getPropertyValue("--hl")},${t.matches(".j")?1:.68})`; x.beginPath(); x.moveTo(X-3,Y+4); x.lineTo(X+q.width*.4,Y+1); x.lineTo(X+q.width+4,Y+3); x.lineTo(X+q.width+1,Y+q.height-2); x.lineTo(X+q.width*.5,Y+q.height); x.lineTo(X-5,Y+q.height-3); x.fill(); }
      x.fillStyle=claro&&!marca?"#241431":s.color; x.font=`${s.fontWeight} ${s.fontSize} ${s.fontFamily}`; x.textBaseline="middle";
      x.fillText(t.textContent,X+(marca?parseFloat(s.paddingLeft):0),Y+q.height/2);
    }
  }
  return cv.toDataURL("image/png");
}
let libPdf=null;
const cargarPdfLib=()=>libPdf=libPdf||new Promise((ok,no)=>{ const e=document.createElement("script"); e.src="https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js"; e.onload=()=>ok(window.PDFLib); e.onerror=()=>{ libPdf=null; no(new Error("pdf-lib")); }; document.head.appendChild(e); });
async function exportar(blob){
  const s=st; if(!s||!s.m) return blob;
  await analizar(); await s.lecturaFX;   // que el FX alcance a salir en las notas
  const L=await cargarPdfLib(), pdf=await L.PDFDocument.load(await blob.arrayBuffer()), W=900, {sel,adl,foco}=s; s.sel=s.adl=s.foco=null;
  try{
    for(let n=1;n<=s.doc.numPages;n++){
      const pg=await s.doc.getPage(n), v=pg.getViewport({scale:1}), vp=pg.getViewport({scale:W/v.width});
      const caja=el("div","va-pg"), cv=document.createElement("canvas"); caja.dataset.n=n; cv.width=vp.width; cv.height=vp.height;
      caja.style.cssText=`position:absolute;left:-20000px;top:0;width:${W}px;height:${vp.height}px;display:block`; caja.append(cv);
      await pg.render({canvasContext:cv.getContext("2d"),viewport:vp}).promise;
      s.cont.closest(".va-body").appendChild(caja);
      try{
        pintarMarcas(caja);
        const hoja=pdf.getPage(n-1); hoja.drawImage(await pdf.embedPng(capa(caja,W,vp.height)),hoja.getCropBox());
      }finally{ caja.remove(); }
    }
  }finally{ Object.assign(s,{sel,adl,foco}); }
  return new Blob([await pdf.save()],{type:"application/pdf"});
}
/* Versión imprimible: los scripts están hechos para fondo negro. Se invierte la luminosidad de cada píxel (el tono se conserva:
   rosa sigue siendo rosa) para que quede fondo blanco y letra oscura, sin marcas personales y sin gastar tinta en fondos. */
function aBlanco(d){
  const f=(p,q,t)=>{ t<0&&(t+=1); t>1&&(t-=1); return t<1/6?p+(q-p)*6*t:t<1/2?q:t<2/3?p+(q-p)*(2/3-t)*6:p; };
  for(let i=0;i<d.length;i+=4){
    const r=d[i]/255,g=d[i+1]/255,b=d[i+2]/255, mx=Math.max(r,g,b), mn=Math.min(r,g,b), l=(mx+mn)/2, c=mx-mn;
    let L=1-l; if(L>.9) L=1;                        // los negros/casi negros del fondo pasan a blanco puro
    if(c<.03){ d[i]=d[i+1]=d[i+2]=Math.round(L*255); continue; }   // grises
    const sat=c/(1-Math.abs(2*l-1)); let h;
    h=mx===r?((g-b)/c+(g<b?6:0)):mx===g?(b-r)/c+2:(r-g)/c+4; h/=6;
    if(sat>.35) L*=.85;                              // colores vivos: un poco más oscuros para leerse sobre blanco (curva suave: no aplasta los bordes del texto)
    const q=L<.5?L*(1+sat):L+sat-L*sat, p=2*L-q;
    d[i]=Math.round(f(p,q,h+1/3)*255); d[i+1]=Math.round(f(p,q,h)*255); d[i+2]=Math.round(f(p,q,h-1/3)*255);
  }
}
async function imprimible(blob,progreso){
  if(!window.pdfjsLib) throw new Error("pdfjs");
  const L=await cargarPdfLib(), src=await window.pdfjsLib.getDocument({data:new Uint8Array(await blob.arrayBuffer()), isEvalSupported:false}).promise, out=await L.PDFDocument.create();
  try{
    for(let n=1;n<=src.numPages;n++){
      progreso&&progreso(n,src.numPages);
      const pg=await src.getPage(n), v=pg.getViewport({scale:1}), vp=pg.getViewport({scale:Math.min(2.5,2600/Math.max(v.width,v.height))});
      const cv=document.createElement("canvas"); cv.width=Math.round(vp.width); cv.height=Math.round(vp.height);
      const x=cv.getContext("2d",{willReadFrequently:true}); x.fillStyle="#000"; x.fillRect(0,0,cv.width,cv.height);
      await pg.render({canvasContext:x,viewport:vp}).promise;
      const im=x.getImageData(0,0,cv.width,cv.height); aBlanco(im.data); x.putImageData(im,0,0);
      const png=await new Promise(ok=>cv.toBlob(ok,"image/png"));   // PNG: el JPEG dejaba ruido alrededor de las letras
      out.addPage([v.width,v.height]).drawImage(await out.embedPng(await png.arrayBuffer()),{x:0,y:0,width:v.width,height:v.height});
      cv.width=cv.height=0;
    }
  }finally{ src.destroy&&src.destroy(); }
  return new Blob([await out.save()],{type:"application/pdf"});
}
window.TPHLineas={
  exportar,
  imprimible,
  quien:()=>st?.m?.nombre||"",
  iniciar(doc,cont,pie,actividad){
    const b=document.createElement("button"); b.type="button"; b.className="rl-btn"; b.textContent="Resaltar mis líneas";
    pie.insertBefore(b,pie.querySelector(".va-zoom")); st={actividad:actividad||"",doc,cont,boton:b,m:null,pags:[],g:{}}; b.onclick=lista;
    const body=cont.closest(".va-body"), pill=(t,cls,fn)=>{ const e=el("button",cls,t); e.type="button"; e.onclick=fn; return e; };
    st.flot=boton("Joins",verJoins,"rl-flot");
    st.nav=el("div","rl-nav"); body.append(st.flot,st.nav); st.flot.hidden=st.nav.hidden=true;
    cont.closest("#vaOverlay").addEventListener("keydown",e=>{ if(e.key==="Enter"&&(st.sel?.size||st.adl?.length)&&!document.getElementById("rlSel")&&!e.target.closest(".rl-barra,.rl-post")){ e.preventDefault(); pedirVolumen(); } });
    limpiarViejos();
    const previo=miembros().find(m=>conSesion()&&String(m.id)===String(miId()))||miembros().find(m=>idM(m)===datos().ultimo); if(previo) elegir(previo);
    cont.addEventListener("click",e=>{
      if(st.adl){ pegar(e); return; }
      if(st.foco){ st.foco=null; navegador(); repintar(); return; }
      if(st.sel||!e.target.matches(".tl span")) return;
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
