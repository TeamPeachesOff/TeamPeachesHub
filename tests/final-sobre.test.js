/* Sobre de la final. Ejecutar:  node tests/final-sobre.test.js */
const assert=require('assert'),zlib=require('zlib'),path=require('path');
const S=require(path.join(__dirname,'../modulos/competencia/final/sobre.js'));

const chunk=(t,d)=>{const b=Buffer.alloc(12+d.length);b.writeUInt32BE(d.length);b.write(t,4);d.copy(b,8);b.writeUInt32BE(S.crc32(b.subarray(4,8+d.length)),8+d.length);return b};
const ihdr=Buffer.from([0,0,0,1,0,0,0,1,8,6,0,0,0]);
const base=new Uint8Array(Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ihdr),chunk('IDAT',zlib.deflateSync(Buffer.alloc(5))),chunk('IEND',Buffer.alloc(0))]));

const torneo={id:'final26',nombre:'Final'};
const ganador={id:'b2',nombre:'Begoña Núñez 🎤 & José',img:'x.webp',actividad9:10,notas:[9,8],total:9.7};
const limpio={v:1,torneo:'final26',id:'b2',ganador:ganador.nombre};
const png=S.inyectar(base,S.carga(ganador,torneo));
const rechaza=(b,re)=>assert.rejects(S.leer(new Blob([b])),re);

(async()=>{
  assert.strictEqual(S.crc32(Buffer.from('123456789')),0xcbf43926);
  assert.deepStrictEqual(await S.leer(new Blob([png])),limpio);
  assert.deepStrictEqual(await S.leer(S.planB(ganador,torneo)),limpio);
  assert.deepStrictEqual(await S.leer(new Blob(['\ufeff'+JSON.stringify(limpio)])),limpio);

  /* chunk justo antes de IEND, con CRC correcto */
  const b=Buffer.from(png),ini=base.length-12,len=b.readUInt32BE(ini);
  assert.strictEqual(b.toString('latin1',ini+4,ini+8),'tEXt');
  assert.strictEqual(b.readUInt32BE(ini+8+len),zlib.crc32?zlib.crc32(b.subarray(ini+4,ini+8+len)):S.crc32(b.subarray(ini+4,ini+8+len)));
  assert.strictEqual(b.toString('latin1',ini+12+len+4,ini+12+len+8),'IEND');

  /* no viaja ninguna nota y el peso no depende del ganador */
  assert.deepStrictEqual(Object.keys(JSON.parse(S.extraer(png))),['v','torneo','id','ganador']);
  assert.strictEqual(S.inyectar(base,S.carga({id:'a',nombre:'Al'},torneo)).length,png.length);

  await rechaza(base,/recomprimió/);
  await rechaza('{"v":1,"id":',/roto/);
  await rechaza('{"v":1,"torneo":"final26"}',/ni id/);
  await rechaza('null',/no es PNG ni JSON/);
  await rechaza(Buffer.from([255,216,255,224,0,16]),/no es PNG ni JSON/);
  await rechaza(png.subarray(0,png.length-20),/dañado/);
  const roto=Uint8Array.from(png);roto[ini+30]^=1;
  await rechaza(roto,/dañado/);
  assert.throws(()=>S.carga({nombre:'sin id'},torneo),/Faltan datos/);
  console.log('final-sobre ok');
})().catch(e=>{console.error(e);process.exit(1)});
