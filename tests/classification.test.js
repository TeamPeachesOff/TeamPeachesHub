/* Pruebas de regresión del clasificador. Ejecutar:  node tests/classification.test.js
 * Solo identificadores técnicos anónimos. Notas en MIDI (Do4 = 60). */
const path = require('path');
const { classify } = require(path.join(__dirname, '../herramientas/rango-vocal/voz-motor.js'));
const N = { 'C2': 36, 'D#2': 39, 'E2': 40, 'F#2': 42, 'A2': 45, 'A#2': 46, 'C3': 48, 'C#3': 49, 'D#3': 51, 'A3': 57, 'A#3': 58, 'F#3': 54, 'G#3': 56, 'C#4': 61, 'D5': 74, 'F5': 77, 'A5': 81, 'A#5': 82, 'G5': 79, 'G#6': 92, 'A4': 69, 'C5': 72 };
const mid = (...a) => a.reduce((s, x) => s + x, 0) / a.length;
const R = (cl, ch, al, ah, sp, pas) => ({ comf: { low: cl, high: ch }, abs: { low: al == null ? cl : al, high: ah == null ? ch : ah }, speech: { avg: sp, med: sp }, passaggio: pas == null ? undefined : { midi: pas, conf: 0.6 } });
let fallos = 0, total = 0;
function prueba(nombre, fn) {
  total++;
  try { fn(); console.log('✔', nombre); } catch (e) { fallos++; console.log('✘', nombre, '→', e.message); }
}
const ok = (c, m) => { if (!c) throw new Error(m); };
const resumen = C => `${C.best.es} ${Math.round(C.afinidad * 100)}% | 2.º ${C.secundaria ? C.secundaria.T.es + ' ' + Math.round(C.secundaria.afinidad * 100) + '%' : '-'} | frontera=${C.frontera ? C.frontera.etiqueta : 'no'}`;

// 1) Barítono estándar (varios valores dentro de cada rango dado)
[[N['D#2'], N['E2']], [N['D#2'], N['D#2']], [N['E2'], N['E2']]].forEach(([a, b], k) => [N['C5'], mid(N['C5'], N['D5']), N['D5']].forEach(h => [mid(N['A#2'], 49), 46, 49].forEach(sp => prueba(`TEST_CASE_BARITONE_STANDARD (piso ${a}/${b}, alta ${h}, habla ${sp})`, () => {
  const C = classify(R((a + b) / 2, h, null, null, sp, N['C#4']), ['tenor', 'baritono', 'bajobar', 'bajo']);
  ok(C.best.id === 'baritono', 'esperaba Barítono, salió ' + resumen(C)); ok(C.afinidad > 0.70, 'afinidad ' + Math.round(C.afinidad * 100) + '% (≤70%) ' + resumen(C));
}))));

// 2) Barítono con M2 alto y género «Tal vez» (sin ids)
prueba('TEST_CASE_BARITONE_HIGH_M2_UNSPECIFIED_GENDER', () => {
  const C = classify(R(N['E2'], N['G5'], null, null, N['A2']), null);
  ok(C.rama === 'm', 'debía elegir rama masculina, salió ' + C.rama); ok(C.best.id === 'baritono', 'esperaba Barítono, salió ' + resumen(C));
  ok(C.extM2 === N['G5'], 'debía reportar G5 como extensión M2');
});

// 3A) Tenor ligero vocalizado
[N['F5'], N['A#5'], mid(N['F5'], N['A#5'])].forEach(h => [mid(48, 51), 48, 51].forEach(sp => prueba(`TEST_CASE_LIGHT_TENOR_A (alta ${h}, habla ${sp})`, () => {
  const C = classify(R(N['A#2'], h, null, null, sp), ['tenor', 'baritono', 'bajobar', 'bajo']);
  ok(C.best.id === 'tenor', 'esperaba Tenor, salió ' + resumen(C));
  ok(!C.sub, 'v5.06: el subtipo no se asigna solo por nota aguda'); ok(C.capacidadContratenor, 'esperaba capacidad M2/contratenor');
})));
// 3B) Tenor sin calentar: desde v5.00 no hay zona fronteriza; Tenor y Barítono quedan como principal y secundaria
prueba('TEST_CASE_LIGHT_TENOR_B (sin calentar)', () => {
  const C = classify(R(N['A2'], N['A4'], null, null, N['A#2']), ['tenor', 'baritono', 'bajobar', 'bajo']);
  const pair = [C.rank[0].id, C.rank[1].id];
  ok(!C.frontera, 'no debía marcar zona fronteriza, ' + resumen(C)); ok(pair.includes('tenor') && pair.includes('baritono'), 'los dos primeros debían ser Tenor/Barítono: ' + resumen(C));
});

// 4A) Soprano lírica con agudo abierto
[N['F#3'], N['G#3'], mid(N['F#3'], N['G#3'])].forEach(b => [mid(N['A#3']), N['A#3']].forEach(sp => prueba(`TEST_CASE_LYRIC_SOPRANO_A (piso ${b})`, () => {
  const C = classify(R(b, N['A5'], null, N['G#6'], sp), ['soprano', 'mezzo', 'contralto']);
  ok(C.best.id === 'soprano', 'esperaba Soprano, salió ' + resumen(C));
  ok(C.rank.findIndex(r => r.id === 'contralto') === 2, 'Contralto no debía quedar sobre Mezzo');
})));
// 4B) Soprano detenida en D5 antes del secondo passaggio
[N['A3'], N['A#3'], mid(N['A3'], N['A#3'])].forEach(sp => prueba(`TEST_CASE_LYRIC_SOPRANO_B (habla ${sp})`, () => {
  const C = classify(R(N['F#3'], N['D5'], null, N['G#6'], sp), ['soprano', 'mezzo', 'contralto']);
  ok(C.best.id === 'soprano' || C.best.id === 'mezzo', 'esperaba Soprano/Mezzo, salió ' + resumen(C)); ok(C.incongruente, 'debía detectar la incongruencia');
  ok(C.sugerencias.some(s => /Fa♯5/.test(s)), 'debía sugerir calentar sobre Fa♯5');
}));

// 5) Falsete: sin salto brusco entre pisos vecinos (antes Re2 → Barítono 83 %, Re♯2 → Tenor 73 %)
prueba('FALSETE_SIN_SALTO: la afinidad de Tenor sube de forma gradual con el piso', () => {
  const tn = low => classify({ abs: { low: low - 3, high: 84 }, comf: { low, high: 80 }, speech: { avg: 47, med: 47 } }, ['tenor', 'baritono', 'bajobar', 'bajo']).rank.find(r => r.id === 'tenor').total;
  const v = [42, 42.5, 43, 44].map(tn);
  ok(v.every((x, i) => i === 0 || x >= v[i - 1] - 1e-9), 'no sube de forma monótona: ' + v.map(x => Math.round(x * 100)));
  ok(v[2] - v[1] < 0.4 && v[1] - v[0] < 0.4, 'salto brusco entre pisos vecinos: ' + v.map(x => Math.round(x * 100)));
});
// 6) Un quiebre dentro de la zona típica del barítono no empuja a Bajo-barítono
prueba('QUIEBRE_EN_ZONA_BARITONO: 57–59 y 62–64 no favorecen a Bajo-barítono', () => {
  [57, 58, 59, 62, 63, 64].forEach(p => {
    const C = classify({ abs: { low: 40, high: 69 }, comf: { low: 43, high: 64 }, speech: { avg: 47, med: 47 }, passaggio: { midi: p, conf: 1 } }, ['tenor', 'baritono', 'bajobar', 'bajo']);
    const b = C.rank.find(r => r.id === 'baritono').total, bb = C.rank.find(r => r.id === 'bajobar').total;
    ok(b >= bb - 1e-9, `quiebre ${p}: Barítono ${Math.round(b * 100)}% < Bajo-barítono ${Math.round(bb * 100)}%`);
  });
});

// 7) v5.09 · Robustez: una sola medida atípica no puede «vetar» un tipo (verosimilitud t, no gaussiana)
prueba('ROBUSTEZ_TECHO_ATIPICO: techo cómodo muy alto no deja a contralto en ~0 % ni cambia el tipo principal', () => {
  const C = classify(R(51, 81, 49, 85, 53.5, 63.5), ['soprano', 'mezzo', 'contralto']);
  const con = C.rank.find(r => r.id === 'contralto').total;
  ok(C.best.id === 'mezzo', 'el tipo principal debía seguir siendo mezzo: ' + resumen(C));
  ok(con >= 0.05, 'contralto no debería quedar casi descartado por un solo dato: ' + Math.round(con * 1000) / 10 + ' %');
  // el modelo anterior (gaussiano + techo contralto duplicado) sí lo dejaba en ~0 %: se conserva solo como opción de calibración
  const viejo = classify(R(51, 81, 49, 85, 53.5, 63.5), ['soprano', 'mezzo', 'contralto'], { nu: null, dobleTecho: 2 }).rank.find(r => r.id === 'contralto').total;
  ok(viejo < con, 'la verosimilitud t debía dar más margen que la gaussiana: ' + viejo + ' vs ' + con);
});
// 8) Entradas raras: nunca NaN, siempre un reparto que suma 1, y `opts` vacío no cambia nada
prueba('ENTRADAS_ALEATORIAS: 400 perfiles plausibles → totales finitos, suman 1, ordenados, sin excepciones', () => {
  let s = 12345; const rnd = () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296;
  const ramas = [['soprano', 'mezzo', 'contralto'], ['tenor', 'baritono', 'bajobar', 'bajo']];
  for (let i = 0; i < 400; i++) {
    const f = i % 2, base = f ? 40 : 48;
    const lo = base + rnd() * 12, hi = lo + 14 + rnd() * 22, cl = lo + rnd() * 3, ch = hi - rnd() * 6;
    const r = R(cl, ch, lo, hi, base + 8 + rnd() * 10, rnd() < 0.7 ? base + 12 + rnd() * 12 : undefined);
    const C = classify(r, ramas[f]), D = classify(r, ramas[f], {});
    const suma = C.rank.reduce((a, x) => a + x.total, 0);
    ok(C.rank.every(x => Number.isFinite(x.total) && x.total >= 0), 'total no finito en ' + JSON.stringify(r));
    ok(Math.abs(suma - 1) < 1e-9, 'los totales no suman 1: ' + suma);
    ok(C.rank.every((x, j) => j === 0 || C.rank[j - 1].total >= x.total - 1e-12), 'el ranking no está ordenado');
    ok(C.best.id === C.rank[0].id && C.afinidad >= 0 && C.afinidad <= 1, 'best/afinidad incoherentes');
    ok(D.best.id === C.best.id && Math.abs(D.afinidad - C.afinidad) < 1e-12, 'opts vacío cambió el resultado');
  }
});

prueba('GRUPO_MEZZO_CONTRALTO: si el otro tipo llega al 5 % se informa el grupo; una soprano clara no lo lleva', () => {
  const C = classify(R(51, 81, 49, 85, 53.5, 63.5), ['soprano', 'mezzo', 'contralto']);
  ok(C.grupo && C.grupo.id === 'grave-fem', 'faltó el grupo mezzo–contralto');
  const S = classify(R(55, 80, 54, 88, 58, 65), ['soprano', 'mezzo', 'contralto']);
  ok(S.best.id === 'soprano' && !S.grupo, 'una soprano no debe llevar grupo grave');
});

console.log(`\n${total - fallos}/${total} pruebas pasan`); process.exit(fallos ? 1 : 0);
