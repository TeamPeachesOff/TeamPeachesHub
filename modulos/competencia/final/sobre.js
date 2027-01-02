/* El sobre como archivo: PNG con chunk tEXt (o JSON de Plan B) que lleva SOLO al ganador. Nunca notas.
   No es cifrado: quien abra el archivo y decodifique el Base64 puede leer el nombre. */
(g=>{
const T=g.TPFinal=g.TPFinal||{};
const CLAVE="TeamPeachesData",FIRMA=[137,80,78,71,13,10,26,10];
const NOMBRE_PNG="SobreFinal_TeamPeaches.png",NOMBRE_JSON="PlanB_TeamPeaches.json";
const BLOQUE=512;                 /* carga rellenada: el peso del archivo no delata quién ganó */
const MAXIMO=20*1024*1024;
const enc=new TextEncoder(),dec=new TextDecoder();

const TABLA=new Uint32Array(256).map((_,n)=>{for(let k=0;k<8;k++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n});
const crc32=b=>{let c=0xffffffff;for(const x of b)c=TABLA[(c^x)&255]^(c>>>8);return(c^0xffffffff)>>>0};
const u32=(b,o)=>new DataView(b.buffer,b.byteOffset+o,4).getUint32(0);
const esPNG=b=>b.length>=8&&FIRMA.every((x,i)=>b[i]===x);
const tipo=(b,o)=>String.fromCharCode(...b.subarray(o+4,o+8));

/* Se construye campo a campo: nada más del objeto recibido puede viajar. */
function carga(ganador,torneo){
  if(!ganador||!ganador.id||!ganador.nombre||!torneo||!torneo.id)throw new Error("Faltan datos del ganador o del torneo.");
  const j=JSON.stringify({v:1,torneo:String(torneo.id),id:String(ganador.id),ganador:String(ganador.nombre)});
  const n=enc.encode(j).length;
  return j+" ".repeat(Math.ceil(n/BLOQUE)*BLOQUE-n);
}

function inyectar(png,json){
  if(!esPNG(png))throw new Error("La imagen generada no es un PNG válido.");
  let o=8;
  while(o+12<=png.length&&tipo(png,o)!=="IEND")o+=12+u32(png,o);
  if(o+12>png.length)throw new Error("La imagen generada está incompleta.");
  let bin="";for(const x of enc.encode(json))bin+=String.fromCharCode(x);
  const datos=enc.encode(CLAVE+"\0"+btoa(bin));
  const ch=new Uint8Array(12+datos.length),v=new DataView(ch.buffer);
  v.setUint32(0,datos.length);ch.set(enc.encode("tEXt"),4);ch.set(datos,8);
  v.setUint32(8+datos.length,crc32(ch.subarray(4,8+datos.length)));
  const out=new Uint8Array(png.length+ch.length);
  out.set(png.subarray(0,o));out.set(ch,o);out.set(png.subarray(o),o+ch.length);
  return out;
}

/* Devuelve el JSON escondido, o null si el PNG no lo trae. */
function extraer(png){
  const danado="El PNG está dañado o incompleto. Pide que lo envíen de nuevo.";
  for(let o=8;o+12<=png.length;){
    const len=u32(png,o);
    if(o+12+len>png.length)throw new Error(danado);
    if(tipo(png,o)==="tEXt"){
      const d=png.subarray(o+8,o+8+len),cero=d.indexOf(0);
      if(dec.decode(d.subarray(0,cero))===CLAVE){
        if(crc32(png.subarray(o+4,o+8+len))!==u32(png,o+8+len))throw new Error(danado);
        try{return dec.decode(Uint8Array.from(atob(dec.decode(d.subarray(cero+1))),c=>c.charCodeAt(0)))}
        catch(e){throw new Error(danado)}
      }
    }
    if(tipo(png,o)==="IEND")return null;
    o+=12+len;
  }
  throw new Error(danado);
}

function validar(texto){
  let d;
  try{d=JSON.parse(texto)}catch(e){throw new Error("El JSON está roto o incompleto. Pide el archivo de nuevo.")}
  const s=x=>typeof x==="string"||typeof x==="number"?String(x):"";
  const r={v:d&&d.v,torneo:s(d&&d.torneo),id:s(d&&d.id),ganador:s(d&&d.ganador)};
  if(!r.id.trim()&&!r.ganador.trim())throw new Error("El archivo no trae ganador ni id.");
  if(r.v!==1)throw new Error("El archivo es de una versión que esta pantalla no reconoce.");
  return r;
}

async function leer(file){
  if(!file)throw new Error("No se recibió ningún archivo.");
  if(file.size>MAXIMO)throw new Error("El archivo es demasiado grande para ser un sobre.");
  let b;
  try{b=new Uint8Array(await file.arrayBuffer())}catch(e){throw new Error("No se pudo leer el archivo.")}
  if(esPNG(b)){
    const j=extraer(b);
    if(j===null)throw new Error("Este PNG no trae datos. ¿Se envió como foto y se recomprimió?");
    return validar(j);
  }
  const t=dec.decode(b).trim();   /* TextDecoder ya quita el BOM */
  if(t.startsWith("{"))return validar(t);
  throw new Error("El archivo no es PNG ni JSON. Si llegó como foto, pide que lo envíen como archivo.");
}

function generarPNG(ganador,torneo){
  return new Promise((ok,mal)=>{
    const json=carga(ganador,torneo),im=new Image();
    im.onerror=()=>mal(new Error("No se pudo cargar la imagen del sobre."));
    im.onload=()=>{
      try{
        const c=document.createElement("canvas");
        c.width=im.naturalWidth;c.height=im.naturalHeight;
        c.getContext("2d").drawImage(im,0,0);
        c.toBlob(async blob=>{
          try{
            if(!blob)throw new Error("No se pudo crear el PNG.");
            ok(new Blob([inyectar(new Uint8Array(await blob.arrayBuffer()),json)],{type:"image/png"}));
          }catch(e){mal(e)}
        },"image/png");
      }catch(e){mal(new Error("El navegador no permitió crear el PNG. Abre la app desde un servidor web."))}
    };
    im.src=(T.base||"final/")+"carta-sobre.webp";
  });
}

const planB=(ganador,torneo)=>new Blob([carga(ganador,torneo)],{type:"application/json"});

function descargar(blob,nombre){
  const a=document.createElement("a"),url=URL.createObjectURL(blob);
  a.href=url;a.download=nombre||(blob.type==="image/png"?NOMBRE_PNG:NOMBRE_JSON);
  document.body.appendChild(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),60000);
}

T.sobre={generarPNG,planB,descargar,leer,NOMBRE_PNG,NOMBRE_JSON};
if(typeof module!=="undefined")module.exports={...T.sobre,carga,inyectar,extraer,crc32};
})(typeof window!=="undefined"?window:globalThis);
