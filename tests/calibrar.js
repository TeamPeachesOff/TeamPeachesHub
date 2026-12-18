/* Herramienta de calibración (no es un test): corre el motor sobre las voces confirmadas de tests/data/confirmadas.json
 * y muestra aciertos y calidad de las probabilidades. Uso: node tests/calibrar.js [K]
 * Pesos por fuente de la etiqueta: profesor 1 · persona 0.6 · probable 0.3 · dudosa 0 (solo se muestra). */
const path = require('path'), fs = require('fs');
const M = require('../herramientas/rango-vocal/voz-motor.js');
const DATA = JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'confirmadas.json'), 'utf8'));
const PESO = { profesor: 1, profesional: 1, persona: 0.6, probable: 0.3, dudosa: 0 };
const RAMA = { masculino: ['tenor', 'baritono', 'bajobar', 'bajo'], femenino: ['soprano', 'mezzo', 'contralto'], otro: null };
function evaluar(motor, opciones) {
  const filas = DATA.map(d => {
    const C = motor.classify(Object.assign(JSON.parse(JSON.stringify(d.R)), d.cg ? { cg: d.cg } : {}), RAMA[d.sexo], opciones);
    const p = C.rank.find(r => r.id === d.etiqueta), w = d.valida === false ? 0 : (PESO[d.fuente] || 0);   // una prueba que la app pediría repetir no cuenta
    return { d, C, acierto: C.best.id === d.etiqueta, pEtq: p ? p.total : 0, w };
  });
  const W = filas.reduce((s, f) => s + f.w, 0) || 1;
  const acc = filas.reduce((s, f) => s + f.w * (f.acierto ? 1 : 0), 0) / W;
  const logloss = -filas.reduce((s, f) => s + f.w * Math.log(Math.max(f.pEtq, 1e-4)), 0) / W;
  const brier = filas.reduce((s, f) => s + f.w * f.C.rank.reduce((a, r) => a + Math.pow(r.total - (r.id === f.d.etiqueta ? 1 : 0), 2), 0), 0) / W;
  return { filas, acc, logloss, brier };
}
module.exports = { evaluar, DATA, PESO, RAMA };
if (require.main === module) {
  const r = evaluar(M);
  r.filas.forEach(f => console.log(f.d.persona, f.d.sexo.slice(0, 3), f.d.fuente.padEnd(10), f.d.valida === false ? 'inválida' : 'válida  ', (f.acierto ? 'OK  ' : 'FALLA'), 'etiqueta', f.d.etiqueta.padEnd(9), '→', f.C.best.id.padEnd(9), Math.round(f.C.afinidad * 100) + '%', ' p(etiqueta)=' + Math.round(f.pEtq * 100) + '%'));
  console.log(`\naciertos (ponderados) ${(r.acc * 100).toFixed(0)} % · logloss ${r.logloss.toFixed(3)} · Brier ${r.brier.toFixed(3)}`);
}
