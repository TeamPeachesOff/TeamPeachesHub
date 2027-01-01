// La lista SHELL de sw.js debe coincidir (ruta y ?v=) con los scripts que carga la app y el torneo.
const fs=require("fs"), path=require("path"), R=path.join(__dirname,"..");
const lee=f=>fs.readFileSync(path.join(R,f),"utf8");
const shell=JSON.parse("["+lee("sw.js").match(/const SHELL = \[([\s\S]*?)\];/)[1]+"]");
const faltan=[];
const exige=(u)=>{ if(!shell.includes(u)) faltan.push(u); };
const scripts=(html)=>[...lee(html).replace(/<!--[\s\S]*?-->/g,"").matchAll(/<script src="([^"]+)"/g)].map(m=>m[1]).filter(u=>!/^https?:/.test(u));
scripts("modulos/competencia/competencia.html").forEach(u=>exige("./"+path.posix.join("modulos/competencia",u)));
shell.forEach(u=>{ const f=u.split("?")[0]; if(f!=="./" && !fs.existsSync(path.join(R,f))) faltan.push("no existe: "+u); });
if(faltan.length){ console.error("SHELL incompleta:\n"+faltan.join("\n")); process.exit(1); }
console.log("SHELL ok");
