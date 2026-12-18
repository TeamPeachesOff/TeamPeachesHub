/* node tests/copia.test.js — la copia guardada («Datos completos») vuelve a dar exactamente el mismo resultado */
const assert = require('assert');
const C = require('../herramientas/rango-vocal/voz-copia.js');
let ok = 0, total = 0;
const t = (n, fn) => { total++; try { fn(); ok++; console.log('✔ ' + n); } catch (e) { console.log('✘ ' + n + ': ' + e.message); process.exitCode = 1; } };
const ida = o => JSON.parse(JSON.stringify(o));   // lo que pasa por la hoja: texto

const semis = Array.from({ length: 40 }, (_, i) => [40 + i, i % 7 === 0 ? null : 60 + (i % 35)]);
const base = () => ({
  R: { abs: { low: 38.2, high: 79.1, m0: { midi: 31.5 } }, comf: { low: 45.3, high: 70.4 }, speech: { avg: 49.2, med: 49, p10: 46.8, p90: 52.1, n: 480, seconds: 11.2 },
    passaggio: { midi: 58.4, conf: 1 }, timbre: { valido: true, motivos: [], f0: 220, f1: 640, f2: 1300, f3: 2500, sfcf: 2900, sfcfProm: 9.4, alpha: -14.2, alphaCal: { cal: -16.1, correccion: -1.9 }, fiab: { formantes: 1, sfcf: 1, alpha: 1 }, tramos: [[0.2, 1.1], [1.5, 2.4]] } },
  pg: { midi: 58.4, exact: 58.4, peso: 1, conf: 'alta', valid: 3, used: 3, usedMidis: [58, 58.5, 58.7], detalle: { midi: 58.4, intentos: [58, 58.5, 58.7] } },
  fino: { v: 1, motivo: null, tes: [47, 62], cg: { midi: 55.2 }, eff: 78, semis, p1: { midi: 53.1, conf: 'media', vocal: 'u' }, p2: { midi: 62.4, conf: 'baja', vocal: 'a' }, alphaCal: -16.1, alphaCorr: -1.9,
    sub: { nombre: 'Tenor lírico', afinidad: 41, segundo: 'Tenor ligero', razones: ['tu timbre brillante', 'tu passaggio alto'], peso: 0.8, altura: 0.5 }, reg: { pecho: { efic: 80, hnr: 18.2, jitter: 0.4, shimmer: 2.1 } } },
  calentamiento: 'completo', nombre: 'Ana', genero: 'Femenino', sexo: 'femenino',
  resultado: { tipo: 'Mezzosoprano', afinidad: 52, secundaria: 'Soprano', frontera: null, subtipo: 'Tenor lírico', versionMotor: 'v7' },
  grabaciones: { comfLow: { midi: 45.3, claridad: 0.9, estabilidad: 0.8, octavaCorregida: 0, segundos: 2.1, microfono: true, tomas: 2 } },
  sirenas: [{ ok: true, midi: 58, motivo: null, confianza: 'alta', marcadores: ['salto'] }, null, null]
});

t('ida y vuelta: lo que se lee es idéntico a lo que se guardó', () => {
  const d = base(), txt = JSON.stringify(C.construir(d)), r = C.leer(txt);
  assert.deepStrictEqual(ida(r.R), ida(d.R)); assert.deepStrictEqual(ida(r.fino), ida(d.fino)); assert.deepStrictEqual(ida(r.pg), ida(d.pg));
  assert.strictEqual(r.sexo, 'femenino'); assert.deepStrictEqual(r.resultado, d.resultado); assert.strictEqual(r.nombre, 'Ana'); assert.strictEqual(r.calentamiento, 'completo');
});
t('el timbre completo (incluido alphaCal y tramos) sobrevive', () => {
  const r = C.leer(JSON.stringify(C.construir(base()))); assert.deepStrictEqual(r.R.timbre.alphaCal, { cal: -16.1, correccion: -1.9 }); assert.strictEqual(r.R.timbre.tramos.length, 2);
});
t('cabe en la celda con una prueba normal', () => { const n = JSON.stringify(C.construir(base())).length; assert(n < 8000, 'tamaño ' + n); assert(C.cabe(C.construir(base()))); });
t('sin sirenas ni timbre (prueba parcial) también vuelve igual', () => {
  const d = base(); d.pg = null; d.fino = null; d.R.passaggio = null; d.R.timbre = null; d.sirenas = [null, null, null];
  const r = C.leer(JSON.stringify(C.construir(d))); assert.strictEqual(r.pg, null); assert.strictEqual(r.fino, null); assert.strictEqual(r.R.timbre, null); assert.deepStrictEqual(ida(r.R.speech), ida(d.R.speech));
});
t('si es muy grande, se quita primero lo que la pantalla no usa y nunca el resultado', () => {
  const d = base(); d.grabaciones = { x: 'a'.repeat(30000) }; d.sirenas = [{ x: 'b'.repeat(30000) }];
  const c = C.construir(d); assert(c.recortado); assert(C.cabe(c)); assert.strictEqual(c.grabaciones, null);
  const r = C.leer(JSON.stringify(c)); assert.deepStrictEqual(ida(r.fino), ida(d.fino)); assert.deepStrictEqual(ida(r.R), ida(d.R));
});
t('si el timbre trae demasiados tramos, se recortan esos y se avisa', () => {
  const d = base(); d.R.timbre.tramos = Array.from({ length: 6000 }, (_, i) => [i, i + 1]);
  const c = C.construir(d); assert(c.recortado); assert(C.cabe(c)); assert.strictEqual(c.R.timbre.tramos, null); assert.strictEqual(c.R.timbre.f1, 640);
});
t('copias viejas (formato 1, sin sexo ni resultado) se siguen leyendo', () => {
  const v1 = { formato: 1, fino: null, R: base().R, pg: null, calentamiento: '', id: 'abc' }, r = C.leer(JSON.stringify(v1));
  assert(r); assert.strictEqual(r.sexo, null); assert.strictEqual(r.resultado, null); assert.strictEqual(r.formato, 1);
});
t('copias dañadas o incompletas se rechazan (no se muestra algo a medias)', () => {
  assert.strictEqual(C.leer(''), null); assert.strictEqual(C.leer('{"R":{}}'), null); assert.strictEqual(C.leer('no json'), null);
  const d = base(); delete d.R.speech.p90; assert.strictEqual(C.leer(JSON.stringify(C.construir(d))), null);
  const e = base(); e.R.abs.low = null; assert.strictEqual(C.leer(JSON.stringify(C.construir(e))), null);
});
t('el id que agrega el servidor no estorba', () => { const o = Object.assign({}, C.construir(base()), { id: 'k3j2' }); assert(C.leer(JSON.stringify(o))); });
t('leer conserva las notas y sirenas guardadas (sirven para recalcular un resultado ajeno)', () => {
  const R = { abs: { low: 40, high: 80 }, comf: { low: 45, high: 70 }, speech: { avg: 50, p10: 48, p90: 53 }, passaggio: null };
  const txt = JSON.stringify(C.construir({ R, nombre: 'x', sexo: 'masculino', grabaciones: { comfLow: { midi: 45, claridad: 0.9, estabilidad: 0.8 } }, sirenas: [{ ok: true, midi: 61, confianza: 'alta', marcadores: { salto: true }, eventos: [{ midi: 61, hits: 3, conf: 'alta' }] }, null, null] }));
  const l = C.leer(txt); assert.ok(l && l.grabaciones.comfLow.midi === 45 && l.sirenas[0].eventos[0].midi === 61 && l.sirenas[1] === null, 'no conservó grabaciones/sirenas');
});
t('la etiqueta confirmada (personal) se guarda y se lee; una etiqueta inválida se ignora', () => {
  const d = base(); d.confirmado = { tipo: 'contralto', fuente: 'profesor' };
  const r = C.leer(JSON.stringify(C.construir(d))); assert.deepStrictEqual(r.confirmado, { tipo: 'contralto', fuente: 'profesor' });
  const e = base(); e.confirmado = { tipo: 'mezzo', fuente: 'un amigo' }; assert.strictEqual(C.leer(JSON.stringify(C.construir(e))).confirmado, null);
  assert.strictEqual(C.leer(JSON.stringify(C.construir(base()))).confirmado, null);
  assert(!('confirmado' in C.construir(base())), 'sin etiqueta no debe agregar el campo');
});
t('v5.10: la tesitura (paso opcional) se guarda y se lee; sin ella no se agrega el campo', () => {
  const d = base(); d.ts = { tomas: [{ inicio: 53, comodidad: 4, mediana: 57, p10: 55, p90: 61.3, seg: 5.5 }, null, null], centro: 56.5 };
  assert.deepStrictEqual(C.leer(JSON.stringify(C.construir(d))).ts, d.ts);
  assert.strictEqual(C.leer(JSON.stringify(C.construir(base()))).ts, null);
});
console.log(`\n${ok}/${total} pruebas pasan`);
