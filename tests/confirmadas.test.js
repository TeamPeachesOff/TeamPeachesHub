/* Regresión contra voces confirmadas (tests/data/confirmadas.json, anónimo).  Ejecutar:  node tests/confirmadas.test.js
 *
 * Qué se vigila:
 *  1) Toda prueba VÁLIDA cuya etiqueta venga de profesor/a, de la propia persona o sea «probable» debe clasificarse como su etiqueta.
 *  2) Excepciones documentadas (PENDIENTES): casos donde la etiqueta es creíble pero lo que mide el test no la separa de otro tipo.
 *     No se «arreglan» tocando el motor sin una fuente: solo exigimos que el motor no la descarte (≥ 5 %).
 *     Si un pendiente empieza a acertar, la prueba avisa para sacarlo de la lista (así la lista no miente).
 *  3) Alarmas de calidad global (acierto ponderado y logloss) para detectar retrocesos al tocar el motor.
 *  4) El conjunto de datos es anónimo: identificadores V01…, sin nombres ni fechas.
 *
 * Calibrar NO es forzar resultados: si una voz nueva falla, primero se revisa la fuente y la medición, y después el motor. */
const path = require('path');
const { evaluar, DATA, PESO } = require('./calibrar.js');
const M = require(path.join(__dirname, '../herramientas/rango-vocal/voz-motor.js'));

// Etiquetas creíbles que el rango + el habla + el quiebre no separan (documentado en REFERENCIAS: Lamarche 2010, Roers 2009).
const PENDIENTES = {
  V13: 'Contralto confirmada por profesora; su perfil (techo cómodo B5, quiebre ≈ E4) cae en mezzosoprano. Mezzo vs contralto no se separa por rango (Lamarche 2010).'
};

let fallos = 0, total = 0;
function prueba(nombre, fn) {
  total++;
  try { fn(); console.log('✔', nombre); } catch (e) { fallos++; console.log('✘', nombre, '→', e.message); }
}
const ok = (c, m) => { if (!c) throw new Error(m); };

const ev = evaluar(M);
const validas = ev.filas.filter(f => f.d.valida !== false && (PESO[f.d.fuente] || 0) > 0);

prueba('DATOS: hay voces confirmadas válidas de cada sexo y de más de una fuente', () => {
  ok(validas.length >= 6, 'muy pocas pruebas válidas: ' + validas.length);
  ok(new Set(validas.map(f => f.d.sexo)).size >= 2, 'faltan sexos');
  ok(new Set(validas.map(f => f.d.fuente)).size >= 2, 'falta variedad de fuentes');
});

prueba('ANONIMATO: identificadores V##, sin nombres, fechas ni correos', () => {
  const permitido = ['persona', 'sexo', 'etiqueta', 'fuente', 'valida', 'problemas', 'cg', 'R'];
  DATA.forEach(d => {
    ok(/^V\d{2}$/.test(d.persona), 'identificador no anónimo: ' + d.persona);
    ok(Object.keys(d).every(k => permitido.includes(k)), 'campo no previsto en ' + d.persona + ': ' + Object.keys(d).join(','));
    ok(['femenino', 'masculino', 'otro'].includes(d.sexo), 'sexo raro en ' + d.persona);
    ok(['profesor', 'profesional', 'persona', 'probable', 'dudosa'].includes(d.fuente), 'fuente rara en ' + d.persona);
    const txt = JSON.stringify(d);
    ok(!/\d{4}-\d{2}-\d{2}|\d{1,2}\/\d{1,2}\/\d{2,4}|@/.test(txt), 'parece haber una fecha o un correo en ' + d.persona);
    ok(!/"(nombre|name|fecha|hora|userAgent|email)"/i.test(txt), 'campo identificable en ' + d.persona);
  });
});

validas.forEach(f => {
  const pend = PENDIENTES[f.d.persona];
  if (pend && f.d.fuente === 'profesor') return;
  prueba(`CONFIRMADA ${f.d.persona} (${f.d.fuente}): ${f.d.etiqueta} → ${f.C.best.id} ${Math.round(f.C.afinidad * 100)} %`, () => {
    ok(f.acierto, `el motor dice ${f.C.best.id} (${Math.round(f.C.afinidad * 100)} %) y la etiqueta es ${f.d.etiqueta} (${Math.round(f.pEtq * 100)} %)`);
  });
});

Object.keys(PENDIENTES).forEach(id => {
  const f = validas.find(x => x.d.persona === id);
  if (!f) return;
  prueba(`PENDIENTE ${id}: la etiqueta ${f.d.etiqueta} no se descarta (≥ 5 %) y el pendiente sigue vigente`, () => {
    ok(!f.acierto, `ahora el motor sí acierta (${f.C.best.id}): quita ${id} de PENDIENTES`);
    ok(f.pEtq >= 0.05, `la etiqueta ${f.d.etiqueta} quedó en ${(f.pEtq * 100).toFixed(1)} % (se esperaba ≥ 5 %: ${PENDIENTES[id]})`);
  });
});

prueba(`CALIDAD GLOBAL: acierto ponderado ${(ev.acc * 100).toFixed(0)} % (≥ 75 %) y logloss ${ev.logloss.toFixed(2)} (≤ 1.05)`, () => {
  ok(ev.acc >= 0.75, 'el acierto ponderado bajó de 75 %: ' + (ev.acc * 100).toFixed(1) + ' %');
  ok(ev.logloss <= 1.05, 'el logloss subió de 1.05: ' + ev.logloss.toFixed(3));
});

console.log(`\n${total - fallos}/${total} pruebas pasan`); process.exit(fallos ? 1 : 0);
