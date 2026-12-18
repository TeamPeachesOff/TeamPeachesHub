/* Pruebas de la validación que bloquea el test y del veredicto de sirenas. Ejecutar:  node tests/validar.test.js
 * Los casos salen de pruebas reales del equipo, pero solo con identificadores técnicos anónimos (Do4 = 60). */
const path = require('path');
const V = require(path.join(__dirname, '../herramientas/rango-vocal/voz-validar.js'));
const S = require(path.join(__dirname, '../herramientas/rango-vocal/voz-sirena.js'));
const M = require(path.join(__dirname, '../herramientas/rango-vocal/voz-motor.js'));
let fallos = 0, total = 0; const ok = (c, m) => { if (!c) throw new Error(m); };
function prueba(n, f) { total++; try { f(); console.log('✔', n); } catch (e) { fallos++; console.log('✘', n, '→', e.message); } }
const sir = (m, hits = 3, conf = 'alta') => ({ ok: true, midi: m, confianza: conf, marcadores: { salto: hits > 0, caidaRms: hits > 1, inversionEspectral: hits > 2 } });
const sin = { ok: false, motivo: 'sin-quiebre' };
const nota = (m, c = 0.95, e = 0.9) => ({ midi: m, claridad: c, estabilidad: e });
const base = { sexo: 'femenino', R: { comf: { low: 52, high: 78 }, abs: { low: 50, high: 84 }, speech: { avg: 55, med: 55, seconds: 12 } },
  notas: { comfLow: nota(52), comfHigh: nota(78), absLow: nota(50), absHigh: nota(84) }, vocales: ['a', 'a', 'u'], verificable: true };
const con = (o) => Object.assign({}, base, o);
const ctxDe = R => ({ speech: R.speech.med, comfHigh: R.comf.high });

prueba('prueba sana: sin problemas', () => { const r = V.todo(con({ sirenas: [sir(66), sir(66.8), sir(67)] })); ok(r.ok, JSON.stringify(r.problemas)); });
prueba('claridad baja en una nota (< 60 %) bloquea y dice qué repetir', () => { const r = V.todo(con({ notas: Object.assign({}, base.notas, { comfHigh: nota(78, 0.45) }) })); ok(!r.ok && r.problemas[0].slot === 'comfHigh' && /poco clara/.test(r.problemas[0].texto), JSON.stringify(r.problemas)); });
prueba('nota inestable (< 55 %) bloquea; en absolutas el umbral es más bajo (35 %)', () => {
  ok(!V.todo(con({ notas: Object.assign({}, base.notas, { comfLow: nota(52, 0.95, 0.47) }) })).ok, 'cómoda 47 % debía bloquear');
  ok(V.todo(con({ notas: Object.assign({}, base.notas, { absHigh: nota(84, 0.95, 0.4) }) })).ok, 'absoluta 40 % no debía bloquear');
  ok(!V.todo(con({ notas: Object.assign({}, base.notas, { absHigh: nota(84, 0.95, 0.27) }) })).ok, 'absoluta 27 % debía bloquear');
});
prueba('rango cómodo menor a una octava bloquea (agudo cortado)', () => { const R = { comf: { low: 53.8, high: 65.5 }, abs: { low: 53.8, high: 81.6 }, speech: { avg: 56, med: 56, seconds: 12 } }; const r = V.todo(con({ R, notas: {} })); ok(r.problemas.some(p => /solo 11\.7 semitonos/.test(p.texto)), JSON.stringify(r.problemas)); });
prueba('voz hablada una octava baja para el género (115 Hz en femenino) bloquea', () => { const R = Object.assign({}, base.R, { speech: { avg: 45.9, med: 45.9, seconds: 12 } }); const r = V.todo(con({ R, notas: {} })); ok(r.problemas.some(p => p.slot === 'speech' && /muy grave/.test(p.texto)), JSON.stringify(r.problemas)); });
prueba('habla con pocos segundos de voz bloquea', () => { const R = Object.assign({}, base.R, { speech: { avg: 55, med: 55, seconds: 2.5 } }); ok(V.todo(con({ R, notas: {} })).problemas.some(p => /solo 2\.5 s/.test(p.texto)), 'debía avisar'); });
prueba('absoluta más grave que la cómoda (o al revés) bloquea', () => {
  const R = { comf: { low: 52, high: 78 }, abs: { low: 50, high: 74 }, speech: base.R.speech };
  ok(V.todo(con({ R, notas: {} })).problemas.some(p => p.slot === 'absHigh'), 'absoluta aguda bajo la cómoda');
});
prueba('piso cómodo 13 st bajo la voz hablada (fry/ruido) bloquea', () => { const R = { comf: { low: 41.9, high: 79 }, abs: { low: 42, high: 96 }, speech: { avg: 54.9, med: 54.9, seconds: 12 } }; ok(V.todo({ sexo: 'masculino', R, notas: {}, vocales: [] }).problemas.some(p => p.slot === 'comfLow' && /fry|ruido/.test(p.texto)), 'debía avisar'); });
prueba('nota aguda extrema (sobre Mi6 en hombre / Mi7 en mujer) necesita una toma que la confirme', () => {
  const n1 = { midi: 90, claridad: 0.9, estabilidad: 0.8 };
  ok(V.nota('comfHigh', n1, 'masculino', true).length > 0, 'sin confirmación debía bloquear');
  ok(V.nota('comfHigh', Object.assign({ tomas: [{ midi: 90.5, claridad: 0.9, estabilidad: 0.8 }] }, n1), 'masculino', true).length === 0, 'con confirmación debía pasar');
});

// Sirenas
const R1 = base.R, c1 = ctxDe(R1);
prueba('sirenas: 2 coinciden → ok, y la tercera discordante se ignora', () => { const e = S.evaluar([sir(66), sir(66.8), sir(75)], ['a', 'a', 'u'], c1); ok(e.estado === 'ok' && e.resumen.used === 2 && Math.abs(e.resumen.exact - 66.4) < 0.5, JSON.stringify([e.estado, e.resumen && e.resumen.exact])); });
prueba('sirenas: gana el grupo que coincide, NO «la primera» (la 1.ª discordante no cuenta)', () => { const e = S.evaluar([sir(80.7, 1, 'baja'), sir(64, 3), sir(64.5, 3)], ['a', 'a', 'u'], { speech: 54.9, comfHigh: 79 }); ok(e.estado === 'ok' && Math.abs(e.resumen.exact - 64.25) < 0.6, JSON.stringify([e.estado, e.resumen && e.resumen.exact])); });
prueba('sirenas: tres quiebres que no coinciden → inconsistente, se repiten las peores', () => { const e = S.evaluar([sir(71.2), sir(67.7), sir(79.7)], ['a', 'a', 'u'], { speech: 54.9, comfHigh: 77.6 }); ok(e.estado === 'inconsistente' && e.repetir.length === 2, JSON.stringify([e.estado, e.repetir])); });
prueba('sirenas: quiebre pegado a la voz hablada (arranque) no cuenta', () => { const e = S.evaluar([sir(57.7), sir(59.1), sir(67.4)], ['a', 'a', 'u'], { speech: 56.9, comfHigh: 86.8 }); ok(e.estado === 'sin-passaggio', e.estado); });
prueba('sirenas: 2 sin quiebre → sin-passaggio (resultado válido, passaggio no se usa)', () => { const e = S.evaluar([sin, sin, sir(70)], ['a', 'a', 'u'], c1); ok(e.estado === 'sin-passaggio' && e.resumen === null, e.estado); });
prueba('sirenas: grabación inservible → repetir ESA; sirena sin grabar → faltan', () => {
  ok(S.evaluar([sir(66), { ok: false, motivo: 'poca-voz' }, sir(66.5)], ['a', 'a', 'u'], c1).estado === 'repetir', 'poca-voz');
  const f = S.evaluar([sir(66), null, sir(66.5)], ['a', 'a', 'u'], c1); ok(f.estado === 'faltan' && f.repetir[0] === 1, JSON.stringify(f.repetir));
});
prueba('sirenas: quiebre sobre la cómoda aguda → avisa que la nota cómoda quedó corta', () => { const r = V.todo(con({ R: { comf: { low: 53.8, high: 66.5 }, abs: { low: 53.8, high: 81.6 }, speech: { avg: 56.2, med: 56.2, seconds: 12 } }, notas: {}, sirenas: [sir(66.4), sir(68), sir(66.4)] })); ok(r.problemas.some(p => p.slot === 'comfHigh'), JSON.stringify(r.problemas)); });
prueba('copia guardada de sirenas (formato {motivo, confianza, marcadores}) se evalúa igual que la en vivo', () => { const e = S.evaluar([sir(66), sir(66.8), sin], ['a', 'a', 'u'], c1); ok(e.estado === 'ok', e.estado); });

// Calibración del clasificador
const clas = (R, ids) => M.classify(R, ids).rank.map(x => x.id + ':' + Math.round(x.total * 100)).join(' ');
prueba('contralto no gana con cómoda aguda a Fa5 y sin quiebre (perfil mezzo/contralto en frontera)', () => {
  const C = M.classify({ comf: { low: 51.6, high: 77.6 }, abs: { low: 50.3, high: 83.9 }, speech: { avg: 54.9, med: 54.9 } }, ['soprano', 'mezzo', 'contralto']);
  ok(C.best.id === 'mezzo', clas({ comf: { low: 51.6, high: 77.6 }, abs: { low: 50.3, high: 83.9 }, speech: { avg: 54.9, med: 54.9 } }, ['soprano', 'mezzo', 'contralto']));
});
prueba('contralto sigue saliendo cuando el perfil es de contralto (cómoda corta, habla y piso graves)', () => {
  const C = M.classify({ comf: { low: 50, high: 70 }, abs: { low: 48, high: 76 }, speech: { avg: 53, med: 53 } }, ['soprano', 'mezzo', 'contralto']);
  ok(C.best.id === 'contralto', 'salió ' + C.best.id);
});
prueba('cómoda bajo Si♭4 con absoluta mucho más aguda (voz femenina): no decide contralto y pide repetir', () => {
  const R = { comf: { low: 55.6, high: 67.7 }, abs: { low: 53.5, high: 82.3 }, speech: { avg: 58, med: 58, seconds: 16 } };
  const C = M.classify(R, ['soprano', 'mezzo', 'contralto']);
  ok(C.best.id === 'mezzo', clas(R, ['soprano', 'mezzo', 'contralto']));
  ok(V.todo(con({ R, notas: {} })).problemas.some(p => p.slot === 'comfHigh' && /muy por debajo/.test(p.texto)), 'debía pedir repetir la cómoda aguda');
});
prueba('empate soprano/mezzo se desempata: sin zona fronteriza y la secundaria nunca supera a la principal', () => {
  const R = { comf: { low: 59.3, high: 77.8 }, abs: { low: 57, high: 84.2 }, speech: { avg: 59.1, med: 59.1 }, passaggio: { midi: 68.6, conf: 0.35 }, timbre: { f1: 724, fiab: { formantes: 1 } } };
  const C = M.classify(R, ['soprano', 'mezzo', 'contralto']);
  ok(C.best.id === 'soprano' && !C.frontera && C.afinidad >= C.secundaria.afinidad, clas(R, ['soprano', 'mezzo', 'contralto']));
});
prueba('cómoda y absoluta al revés se intercambian (notas y calidad); en orden no se tocan', () => {
  const o = V.ordenar({ comf: { low: 48, high: 82 }, abs: { low: 50, high: 78 } }, { comfHigh: nota(82), absHigh: nota(78) });
  ok(o.R.comf.high === 78 && o.R.abs.high === 82 && o.R.comf.low === 50 && o.R.abs.low === 48 && o.notas.absHigh.midi === 82, JSON.stringify(o));
  const s = V.ordenar(base.R, base.notas); ok(s.R.comf.high === 78 && s.R.abs.high === 84 && s.R.comf.low === 52 && s.R.abs.low === 50, 'no debía cambiar');
});
prueba('tenor con una nota grave de fry y sin passaggio sigue saliendo tenor', () => {
  const R = { comf: { low: 42, high: 79 }, abs: { low: 42, high: 97 }, speech: { avg: 55, med: 55 } }, C = M.classify(R, ['tenor', 'baritono', 'bajobar', 'bajo']);
  ok(C.best.id === 'tenor', clas(R, ['tenor', 'baritono', 'bajobar', 'bajo']));
});
prueba('grave limpia muy por debajo del habla se acepta; con poca claridad bloquea', () => {
  const R = { comf: { low: 41, high: 72 }, abs: { low: 40, high: 80 }, speech: { avg: 57, med: 57, seconds: 9 } };
  const pide = n => V.todo({ R, sexo: 'masculino', notas: { comfLow: n }, verificable: false }).problemas.some(p => p.slot === 'comfLow');
  ok(!pide({ midi: 41, claridad: 0.95, estabilidad: 1 }), 'la nota limpia no debía bloquear'); ok(pide({ midi: 41, claridad: 0.7, estabilidad: 1 }), 'la nota sucia debía bloquear');
});
prueba('grave al revés: no se intercambia si la «cómoda» quedaría sobre la voz hablada; una fila ya intercambiada se recupera', () => {
  const R = { comf: { low: 41.8, high: 74 }, abs: { low: 44.7, high: 82 }, speech: { avg: 44.2, med: 44.3 } };
  const notas = { comfLow: nota(41.8), absLow: nota(44.7) };
  const o = V.ordenar(R, notas); ok(o.R.comf.low === 41.8 && o.R.abs.low === 41.8 && o.notas.absLow.midi === 41.8, JSON.stringify(o.R));
  const s = V.ordenar(Object.assign({}, R, { comf: { low: 44.7, high: 74 }, abs: { low: 41.8, high: 82 } }), notas); ok(s.R.comf.low === 41.8, 'fila ya intercambiada: ' + JSON.stringify(s.R));
});
console.log(`\n${total - fallos}/${total} pruebas pasan`); process.exit(fallos ? 1 : 0);
