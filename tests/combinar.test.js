/* Pruebas de la combinación de varias pruebas de una misma persona. Ejecutar:  node tests/combinar.test.js */
const path = require('path');
const K = require(path.join(__dirname, '../herramientas/rango-vocal/voz-combinar.js'));
const S = require(path.join(__dirname, '../herramientas/rango-vocal/voz-sirena.js'));
let fallos = 0, total = 0; const ok = (c, m) => { if (!c) throw new Error(m); };
function prueba(n, f) { total++; try { f(); console.log('✔', n); } catch (e) { fallos++; console.log('✘', n, '→', e.message); } }
const g = (midi, c = 0.95, e = 0.9) => ({ midi, claridad: c, estabilidad: e });
const sir = m => m == null ? { ok: false, motivo: 'sin-quiebre' } : { ok: true, midi: m, confianza: 'alta', marcadores: { salto: true, caidaRms: true, inversionEspectral: true } };
const R = (o) => Object.assign({ comf: { low: 52, high: 78 }, abs: { low: 50, high: 84 }, speech: { avg: 55, med: 55, seconds: 12 }, grabaciones: { comfLow: g(52), comfHigh: g(78), absLow: g(50), absHigh: g(84) }, sirenasCopia: [sir(66), sir(66.4), sir(66.2)], sexoId: 'femenino' }, o);
const E = (r, nombre = 'X') => ({ R: r, nombre });

prueba('menos de 2 pruebas: no hay nada que combinar', () => ok(K.combinar([E(R())], { sexo: 'femenino' }) === null, 'debía ser null'));
prueba('la nota cómoda alta sale de la prueba donde se midió bien (no de la inestable)', () => {
  const a = R({ comf: { low: 52, high: 74 }, grabaciones: { comfLow: g(52), comfHigh: g(74, 0.99, 0.47), absLow: g(50), absHigh: g(84) } });
  const b = R({ comf: { low: 52, high: 70 }, grabaciones: { comfLow: g(52), comfHigh: g(70, 0.99, 0.85), absLow: g(50), absHigh: g(84) } });
  const c = K.combinar([E(a), E(b)], { sexo: 'femenino' });
  ok(c.R.comf.high === 70, 'cómoda alta ' + c.R.comf.high); ok(c.usos.find(u => u.slot === 'comfHigh').prueba === 2, 'prueba 2');
});
prueba('la absoluta aguda es la más alta entre las bien medidas', () => {
  const a = R({ grabaciones: { comfLow: g(52), comfHigh: g(78), absLow: g(50), absHigh: g(84) } });
  const b = R({ grabaciones: { comfLow: g(52), comfHigh: g(78), absLow: g(48), absHigh: g(88, 0.97, 0.8) }, abs: { low: 48, high: 88 } });
  const c = K.combinar([E(a), E(b)], { sexo: 'femenino' });
  ok(c.R.abs.high === 88 && c.R.abs.low === 48, `abs ${c.R.abs.low}-${c.R.abs.high}`);
});
prueba('una nota extrema (sobre el techo) sola no gana; confirmada por otra prueba sí', () => {
  const a = R({ grabaciones: { comfLow: g(52), comfHigh: g(78), absLow: g(50), absHigh: g(101) }, abs: { low: 50, high: 101 } });
  const b = R({ grabaciones: { comfLow: g(52), comfHigh: g(78), absLow: g(50), absHigh: g(84) } });
  ok(K.combinar([E(a), E(b)], { sexo: 'femenino' }).R.abs.high === 84, 'sin confirmar debía quedar 84');
  const c = R({ grabaciones: { comfLow: g(52), comfHigh: g(78), absLow: g(50), absHigh: g(101.5) }, abs: { low: 50, high: 101.5 } });
  ok(K.combinar([E(a), E(c)], { sexo: 'femenino' }).R.abs.high === 101.5, 'confirmada debía quedar 101.5');
});
prueba('la absoluta nunca queda dentro de la cómoda', () => {
  const a = R({ grabaciones: { comfLow: g(52), comfHigh: g(78), absLow: g(50), absHigh: g(70, 0.99, 0.2) }, abs: { low: 50, high: 70 } });
  const c = K.combinar([E(a), E(a)], { sexo: 'femenino' });
  ok(c.R.abs.high >= c.R.comf.high, 'abs ≥ cómoda');
});
prueba('la voz hablada de una octava de menos (género femenino) no se usa si otra es plausible', () => {
  const a = R({ speech: { avg: 45.9, med: 45.9, seconds: 20 } }), b = R({ speech: { avg: 57, med: 57, seconds: 9 } });
  ok(K.combinar([E(a), E(b)], { sexo: 'femenino' }).R.speech.avg === 57, 'habla 57');
});
prueba('las sirenas de dos pruebas se juntan: dos que coinciden dan passaggio aunque cada prueba sola no', () => {
  const a = R({ sirenasCopia: [sir(66), sir(null), sir(null)] }), b = R({ sirenasCopia: [sir(66.5), sir(null), sir(null)] });
  const c = K.combinar([E(a), E(b)], { sexo: 'femenino' });
  ok(c.R.sirenasCopia.length === 6 && c.R.vocalesCopia.length === 6, 'seis sirenas');
  const ev = S.evaluar(c.R.sirenasCopia, c.R.vocalesCopia, { speech: 55 });
  ok(ev.estado === 'ok' && Math.abs(ev.resumen.exact - 66.2) < 1, 'estado ' + ev.estado);
});
prueba('las sirenas inválidas (casi sin voz) no entran al grupo', () => {
  const a = R({ sirenasCopia: [{ ok: false, motivo: 'poca-voz' }, sir(66), sir(66.3)] }), b = R();
  ok(K.combinar([E(a), E(b)], { sexo: 'femenino' }).R.sirenasCopia.length === 5, 'cinco');
});
prueba('pruebas viejas sin calidad guardada también se combinan', () => {
  const a = { comf: { low: 50, high: 76 }, abs: { low: 48, high: 82 }, speech: { avg: 55, med: 55, seconds: 15 }, sexoId: 'femenino' };
  const c = K.combinar([E(a), E(R())], { sexo: 'femenino' });
  ok(c && c.R.comf.high != null && c.R.abs.low != null, 'combina');
});
prueba('clave de nombre: ignora mayúsculas, tildes y espacios', () => ok(K.clave('  Kat ') === K.clave('KAT') && K.clave('Ángel') === K.clave('angel'), 'claves'));
console.log(`\n${total - fallos}/${total} pruebas pasan`); process.exit(fallos ? 1 : 0);
