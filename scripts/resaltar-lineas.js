/* Visor de PDF: texto seleccionable y "Resaltar mis líneas" por casillas. */
(()=>{
const css=`.va-pg{container-type:normal}.tl{position:absolute;inset:0;overflow:hidden;line-height:1;z-index:2}
.tl span,.tl br{color:transparent;position:absolute;white-space:pre;transform-origin:0 0;cursor:text}.tl ::selection{background:rgba(80,190,255,.45)}
.rl{position:absolute;pointer-events:none;z-index:1}.rl.si{background:rgba(70,200,255,.26);box-shadow:inset 0 0 0 2px #5fd0ff}
#vaOverlay .rl-btn{background:#EF0870;color:#fff;border:0;border-radius:999px;padding:8px 14px;font:700 13px inherit;cursor:pointer;display:flex;gap:8px;align-items:center}
.rl-btn img{width:22px;height:22px;border-radius:50%;object-fit:cover}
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
  const celdas=new Map(), lineas=[]; let ly=null;
  for(const it of tc.items){
    if(!it.str.trim()) continue;
    const t=U.transform(vp.transform,it.transform), x=t[4], y=t[5], alto=Math.hypot(t[2],t[3]);
    if(ly===null||Math.abs(y-ly)>3) lineas.push(it.str); else lineas[lineas.length-1]+=it.str; ly=y;
    const cx=x+Math.min(it.width/2,5), cy=y-alto/3;
    const hs=H.filter(l=>cx>=l.a-2&&cx<=l.b+2).map(l=>l.y), vs=V.filter(l=>cy>=l.a-2&&cy<=l.b+2).map(l=>l.x);
    const r=[Math.max(...vs.filter(v=>v<cx)),Math.max(...hs.filter(v=>v<cy)),Math.min(...vs.filter(v=>v>cx)),Math.min(...hs.filter(v=>v>cy))];
    if(!r.every(Number.isFinite)) continue;
    const key=r.map(v=>Math.round(v/4)).join(); const c=celdas.get(key)||{r,t:"",y};
    c.t+=(c.t?(Math.abs(y-c.y)>3?" ":""):"")+it.str; c.y=y; celdas.set(key,c);
  }
  return {w:vp.width,h:vp.height,celdas:[...celdas.values()],lineas};
}
// "(S) Sopranos (G1): a, b" -> S:[a,b]
function grupos(pags){
  const g={};
  for(const p of pags) for(const t of [...p.lineas,...p.celdas.map(c=>c.t)]){
    const m=t.match(/^\W*\(([A-Z])\)[^:]*:(.+)/); if(m) g[m[1]]=(g[m[1]]||"")+","+m[2];
  }
  return g;
}
function letras(t){
  const out=[]; const suelta=/^\s*[A-Z](\s*[&,\/+ ]\s*[A-Z])*\s*$/.test(t)?[t]:[];
  for(const x of [...(t.match(/[(\[][A-Z](\s*(&|,|\/|\+|y)?\s*[A-Z])*\s*[)\]]/g)||[]),...suelta]) out.push(...x.match(/[A-Z]/g));
  return out;
}
function marcar(p,m,g){
  const mios=Object.keys(g).filter(k=>tiene(m,g[k]));
  const mia=c=>/\b(all|todos)\b/i.test(c.t)||tiene(m,c.t)||letras(c.t).some(l=>mios.includes(l));
  const lista=c=>Object.values(g).some(v=>nombres(v).some(n=>norm(c.t).includes(n)));
  const misma=(a,b)=>Math.min(a.r[3],b.r[3])-Math.max(a.r[1],b.r[1])>.5*Math.min(a.r[3]-a.r[1],b.r[3]-b.r[1]);
  const propias=p.celdas.filter(mia);
  return p.celdas.map(c=>({c,si:propias.includes(c)||(!lista(c)&&propias.some(o=>misma(o,c)))}));
}

let st=null;
function pintarMarcas(caja){
  caja.querySelectorAll(".rl").forEach(e=>e.remove());
  if(!st||!st.m) return; const p=st.pags[caja.dataset.n-1]; if(!p) return;
  const cv=caja.querySelector("canvas"); if(!cv) return;
  const [r,gg,b]=cv.getContext("2d").getImageData(4,4,1,1).data, oscuro=r+gg+b<380;
  for(const {c,si} of marcar(p,st.m,st.g)){
    const d=document.createElement("div"); d.className="rl"+(si?" si":""); if(!si) d.style.background=oscuro?"rgba(0,0,0,.62)":"rgba(255,255,255,.7)";
    const [x0,y0,x1,y1]=c.r; d.style.cssText+=`;left:${x0/p.w*100}%;top:${y0/p.h*100}%;width:${(x1-x0)/p.w*100}%;height:${(y1-y0)/p.h*100}%`;
    caja.appendChild(d);
  }
}
async function analizar(){
  const s=st; s.lectura=s.lectura||Promise.all(Array.from({length:s.doc.numPages},(_,i)=>leer(s.doc,i+1)));
  s.pags=await s.lectura; s.g=grupos(s.pags);
}
async function elegir(m){
  const s=st; s.m=m;
  const b=s.boton; b.textContent=m?m.nombre:"Resaltar mis líneas";
  if(m){ const i=new Image(); i.src=m.avatarUrl||LOGO_DEFAULT; i.alt=""; b.prepend(i); await analizar(); }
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
      if(!e.target.closest(".tl")) return;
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
  _prueba:{leer,grupos,marcar,buscar}
};
})();
