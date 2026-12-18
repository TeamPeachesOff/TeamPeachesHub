/* node tests/fino.test.js — capa de análisis fino (voz-fino.js) con sirenas sintéticas */
const assert = require('assert');
const F = require('../herramientas/rango-vocal/voz-fino.js');
const D = require('../herramientas/rango-vocal/voz-datos.js');
const sr = 44100, hz = m => 440 * Math.pow(2, (m - 69) / 12), midi = f => 69 + 12 * Math.log2(f / 440);
let ok = 0, total = 0;
const t = (n, fn) => { total++; try { fn(); ok++; console.log('✔ ' + n); } catch (e) { console.log('✘ ' + n + ': ' + e.message); process.exitCode = 1; } };
let seed = 1; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647 - 0.5;

// Sirena de m0 a m1. mal = {desde, hasta (midi), tipo: 'aire'|'temblor'|'golpes'}; vib = vibrato en semitonos
function sirena(m0, m1, dur, mal, vib, real) {
  const n = Math.round(dur * sr), x = new Float32Array(n), frames = []; let ph = 0, jit = 0, amp = 1, last = 0;
  const nota = i => m0 + (m1 - m0) * i / n;
  for (let i = 0; i < n; i++) {
    const m = nota(i), zona = mal && m >= mal.desde && m <= mal.hasta ? mal.tipo : null;
    const f = hz(m + (vib || 0) * Math.sin(2 * Math.PI * 5.5 * i / sr)) * (1 + jit);
    ph += 2 * Math.PI * f / sr;
    if (Math.floor(ph / (2 * Math.PI)) !== last) { last = Math.floor(ph / (2 * Math.PI)); jit = zona === 'temblor' ? rnd() * 0.12 : real ? rnd() * 0.012 : 0; amp = zona === 'golpes' ? 1 + rnd() * 0.8 : 1; }
    let v = 0; for (let h = 1; h <= 6; h++) v += Math.sin(h * ph) / (h * h);
    x[i] = 0.25 * amp * v + (zona === 'aire' ? rnd() * 0.35 : rnd() * (real ? 0.04 : 0.004));
  }
  for (let k = 0; k < Math.floor(dur / 0.01); k++) {
    const i = Math.min(n - 1, Math.round(k * 0.01 * sr)); let e = 0, c = 0;
    for (let j = Math.max(0, i - 660); j < Math.min(n, i + 660); j++) { e += x[j] * x[j]; c++; }
    frames.push({ t: k * 0.01, f0: hz(nota(i) + (vib || 0) * Math.sin(2 * Math.PI * 5.5 * i / sr)), conf: 0.9, rms: Math.sqrt(e / c) });
  }
  return F.ventanas(x, sr, frames);
}
const media = (l, k) => l.reduce((s, v) => s + v[k], 0) / l.length;
const tres = (mal, vib) => [0, 1, 2].map(() => sirena(45, 64, 6, mal, vib));

t('sirena limpia: casi sin jitter ni shimmer aunque el tono se deslice', () => {
  const v = sirena(45, 64, 5);
  assert(v.length > 60); assert(media(v, 'rap') < 0.5, 'rap ' + media(v, 'rap')); assert(media(v, 'apq') < 2, 'apq ' + media(v, 'apq')); assert(media(v, 'hnr') > 20);
});
t('la altura medida sigue a la sirena', () => { sirena(50, 74, 5).forEach(v => assert(Math.abs(v.m - (50 + 24 * v.t / 5)) < 0.6)); });
t('limpia: tesitura = todo el rango cómodo', () => {
  const r = F.tesitura(tres(), 45, 64); assert(r.ok); assert(r.tes[0] <= 47 && r.tes[1] >= 62, JSON.stringify(r.tes)); assert(r.eff > 90);
});
t('el vibrato normal no baja la eficiencia', () => { const r = F.tesitura(tres(null, 0.4), 45, 64); assert(r.eff > 85, 'eff ' + r.eff); });
['aire', 'temblor', 'golpes'].forEach(tipo => t(`${tipo} en los agudos: la tesitura se corta antes`, () => {
  const r = F.tesitura(tres({ desde: 58, hasta: 70, tipo }), 45, 64);
  assert(r.tes && r.tes[1] <= 59 && r.tes[1] >= 54, JSON.stringify(r.tes));
}));
t('aire en los graves: la tesitura empieza más arriba', () => { const r = F.tesitura(tres({ desde: 40, hasta: 50, tipo: 'aire' }), 45, 64); assert(r.tes[0] >= 49, JSON.stringify(r.tes)); });
t('voz humana con ruido de fondo (jitter normal, ~23 dB de señal/ruido) no se castiga', () => {
  const r = F.tesitura([0, 1, 2].map(() => sirena(45, 64, 6, null, 0.3, true)), 45, 64);
  assert(r.eff > 85, 'eff ' + r.eff); assert(r.tes && r.tes[1] - r.tes[0] >= 15, JSON.stringify(r.tes));
});
t('el falsete no sube el centro de gravedad en voces masculinas', () => {
  const s = [0, 1, 2].map(() => sirena(48, 79, 8));
  assert(F.tesitura(s, 48, 79, 72).cg.midi < F.tesitura(s, 48, 79).cg.midi);
});
t('con una sola sirena no se inventa nada', () => { const r = F.tesitura([tres()[0], null, null], 45, 64); assert(!r.ok && r.tes === null && r.motivo === 'faltan-sirenas'); });

const T = D.TIPOS.find(x => x.id === 'tenor');
const res = m => ({ debug: { events: m.map(v => ({ midi: v, hits: 2, score: 3 })) } });
t('passaggi: 1.º de /u/ y 2.º de /a/', () => {
  const p = F.passaggi([res([66]), res([66.5]), res([60])], ['a', 'a', 'u'], T);
  assert.strictEqual(p.p1.midi, 60); assert.strictEqual(p.p1.vocal, 'u'); assert(Math.abs(p.p2.midi - 66.25) < 0.01); assert.strictEqual(p.p2.conf, 'media');
});
t('passaggi: un solo cambio no se duplica', () => { const p = F.passaggi([res([66]), res([66]), res([66])], ['a', 'a', 'u'], T); assert(p.p2 && !p.p1); });
t('passaggi: sin cambios, ambos vacíos', () => { const p = F.passaggi([res([]), null, res([])], ['a', 'a', 'u'], T); assert(!p.p1 && !p.p2); });

const vocal = (f0, h1) => { const x = new Float32Array(sr * 2); for (let i = 0; i < x.length; i++) { const p = 2 * Math.PI * f0 * i / sr; let v = h1 * Math.sin(p); for (let h = 2; h <= 30; h++) v += Math.sin(h * p) / h; x[i] = 0.5 * v / (h1 + 3); } return x; };
t('proximidad: grave muy dominante se corrige hacia arriba y poco', () => {
  const r = F.alphaCalibrado(vocal(110, 6), sr, midi(110)); assert(r.correccion > 0.5 && r.correccion <= 6.1, JSON.stringify(r));
});
t('proximidad: voz normal o f0 ≥ 150 Hz quedan igual', () => {
  assert.strictEqual(F.alphaCalibrado(vocal(110, 1), sr, midi(110)).correccion, 0);
  assert.strictEqual(F.alphaCalibrado(vocal(220, 6), sr, midi(220)).correccion, 0);
});

const base = { T, p1: null, p2: null, timbre: null, effGrave: 90, effAgudo: 90 };
t('subtipo (alpha): siempre da uno; si el tipo tiene subtipos con respaldo, elige solo entre ellos', () => {
  const claro = F.subtipo({ ...base, tes: [60, 68], alpha: -11 }), oscuro = F.subtipo({ ...base, tes: [50, 62], alpha: -25 });
  assert.strictEqual(claro.nombre, 'Lírico'); assert.strictEqual(oscuro.nombre, 'Dramático (Heldentenor)');
  [claro, oscuro].forEach(r => assert.strictEqual(r.respaldo, true));
  Object.keys(F.ASIGNABLES).forEach(id => F.ASIGNABLES[id].forEach(n => assert(F.PERFILES[id][n], n)));
  assert(!F.ASIGNABLES.mezzo && !F.ASIGNABLES.contralto && !F.ASIGNABLES.bajo && !F.ASIGNABLES.bajobar);
});
t('subtipo: una soprano muy aguda no pasa a «coloratura» solo por lo aguda que canta', () => {
  const S = D.TIPOS.find(x => x.id === 'soprano'), r = F.subtipo({ T: S, p1: null, p2: null, timbre: null, tes: [66, 82], alpha: -17.5, effGrave: 80, effAgudo: 95 });
  assert(F.ASIGNABLES.soprano.includes(r.nombre), r.nombre);
});
t('subtipo: sin tesitura o sin ninguna medida de color no se asigna', () => { assert.strictEqual(F.subtipo({ ...base, tes: null, alpha: -15 }), null); assert.strictEqual(F.subtipo({ ...base, tes: [55, 65], alpha: null }), null); });
t('subtipo: mezzo, contralto, bajo y bajo-barítono también reciben uno, siempre orientativo', () => {
  ['mezzo', 'contralto', 'bajobar', 'bajo'].forEach(id => {
    const X = D.TIPOS.find(x => x.id === id), r = F.subtipo({ T: X, p1: null, p2: null, timbre: null, tes: [X.centro - 6, X.centro + 6], alpha: -15, effGrave: 90, effAgudo: 90 });
    assert(r && X.fach.some(f => f[0] === r.nombre), id + ': ' + JSON.stringify(r));
    assert.strictEqual(r.respaldo, false); assert.strictEqual(r.tendencia, true);
  });
});
t('subtipo: el mismo dato da subtipos distintos según el tipo supuesto (mezzo vs contralto)', () => {
  const dat = { p1: null, p2: null, timbre: null, tes: [50, 66], alpha: -22, effGrave: 90, effAgudo: 90 };
  const m = F.subtipo({ T: D.TIPOS.find(x => x.id === 'mezzo'), ...dat }), c = F.subtipo({ T: D.TIPOS.find(x => x.id === 'contralto'), ...dat });
  assert(m.nombre !== c.nombre, m.nombre + ' vs ' + c.nombre);
});
t('subtipo (espectro): centroide alto → más lírico, bajo → más dramático; marca tendencia', () => {
  const tim = sc => ({ esp: { m: { fhe: sc, sc } }, fiab: {} });
  const claro = F.subtipo({ ...base, tes: [55, 65], alpha: null, timbre: tim(2850) }), oscuro = F.subtipo({ ...base, tes: [55, 65], alpha: null, timbre: tim(2600) });
  assert.strictEqual(claro.base, 'espectro'); assert(claro.peso < oscuro.peso);
  assert.strictEqual(claro.nombre, 'Lírico'); assert(oscuro.nombre !== 'Lírico');
  assert.strictEqual(claro.tendencia, claro.afinidad < 50);
});
t('espectral (Müller 2022): FHE y centroide de una banda plana', () => {
  const TM = require('../herramientas/rango-vocal/voz-timbre.js'), df = 10, P = new Float64Array(1000).fill(1);
  const e = TM.espectral({ P, df });
  assert(Math.abs(e.m.fhe - 2800) <= 20 && Math.abs(e.m.sc - 2800) <= 20, JSON.stringify(e));
  assert(Math.abs(e.f.fhe - 3400) <= 20 && Math.abs(e.f.sc - 3400) <= 20, JSON.stringify(e));
  const P2 = new Float64Array(1000).fill(1); for (let k = 200; k < 280; k++) P2[k] = 50;   // energía concentrada en 2000–2800
  assert(TM.espectral({ P: P2, df }).m.sc < e.m.sc);
});
t('todos los subtipos existen en voz-datos', () => { D.TIPOS.forEach(x => Object.keys(F.PERFILES[x.id]).forEach(n => assert(x.fach.some(f => f[0] === n), x.id + ': ' + n))); });
console.log(`\n${ok}/${total} pruebas pasan`);
