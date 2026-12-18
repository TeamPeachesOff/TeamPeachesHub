/* Motor de clasificación vocal (Team Peaches Hub) — sin interfaz, probado con tests/classification.test.js.
 * Entrada R (notas en MIDI, Do4 = 60):
 *   { abs:{low,high}, comf:{low,high}, speech:{avg, med?, p10?, p90?}, passaggio?:{midi, conf?} }
 * Reemplaza el promedio simple (grave+agudo)/2 por verosimilitud por categoría (gaussiana hasta v5.08; t de Student ν=12 desde v5.09, ver NU) + reglas fisiológicas.
 * Pesos por defecto: tesitura 50 % · voz hablada 10 % · passaggio 30 % × confianza (0 si no hay) · extensión aguda femenina 15 %.
 * El timbre (voz-timbre.js) se mide y se guarda, pero su peso es 0 hasta calibrarlo con datos propios. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./voz-datos.js'));
  else root.VozMotor = factory(root.VOZ_DATOS);
})(typeof self !== 'undefined' ? self : this, function (D) {
  'use strict';
  const TIPOS = D.TIPOS;
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  const gl = z => -0.5 * z * z;                        // log-verosimilitud gaussiana (sin constante)
  // v5.09 · verosimilitud t de Student (ν = 12) igualada a la gaussiana en el centro: cerca de lo típico puntúa casi igual, pero una sola medida atípica ya no descarta un tipo
  // (con la gaussiana, una nota alta cómoda 5,8 σ por encima del contralto típico le daba 0 % a una contralto confirmada por una profesora). Las voces reales y las mediciones tienen colas.
  const NU = 12;
  const K = 7;                                         // nitidez del softmax (nivel C: se calibra con casos reales)
  const SIG = { centro: 4, piso: 3.5, techo: 4, habla: 4, delta: 2.5, pas: 2.5, ext: 5 };
  const W = { centro: 0.25, piso: 0.15, techo: 0.10, habla: 0.10, delta: 0.08, ext: 0.15, pas: 0.30 };
  // v4.94 · prior de rareza: el contralto es muy poco frecuente (ver «tracto» en voz-datos), así que a evidencia parecida gana mezzo/soprano. Se mide en unidades de ll (× K en el softmax).
  const PRIOR = { contralto: -0.12 };
  const EXT = { soprano: 88, mezzo: 83, contralto: 79 };           // techo absoluto típico femenino (Mi6, Si5, Sol5)
  const DELTA = { tenor: 3, baritono: 7, bajobar: 7, bajo: 7, soprano: 3, mezzo: 3, contralto: 3 };   // habla − piso cómodo (semitonos)
  const nn = v => v != null && isFinite(v);

  function regOf(T, v) {
    if (v < T.lo - 0.75) return 'bajo-cuadro';
    if (v > T.hi + 0.75) return 'sobre-cuadro';
    let i = 0; while (i < T.bnd.length && v >= T.bnd[i]) i++;
    return T.regs[i][0];
  }
  function rangeFit(T, a, b) {
    a = Math.round(a); b = Math.round(b); if (a > b) [a, b] = [b, a];
    let inside = 0; for (let m = a; m <= b; m++) if (m >= T.lo && m <= T.hi) inside++;
    return { cont: inside / (b - a + 1), cover: inside / (T.hi - T.lo + 1) };
  }
  const PASS_EXPECT = {};
  TIPOS.forEach(T => { PASS_EXPECT[T.id] = [(T.p1[0] + T.p2[1]) / 2, T.p1[0] - 1, T.p2[1] + 1]; });

  // Rama vocal: la elige la persona (ids) o, si no, la lectura (mediana < 140 Hz → masculina, > 175 Hz → femenina).
  function rama(R, ids, low, speechHz) {
    if (ids && ids.length) {
      const rs = new Set(TIPOS.filter(T => ids.includes(T.id)).map(T => T.rama));
      return { tipos: TIPOS.filter(T => ids.includes(T.id)), rama: rs.size === 1 ? [...rs][0] : null, motivo: 'elegida' };
    }
    let r = null, motivo = null;
    if (speechHz != null) {
      if (speechHz < D.HABLA.bajaHz) { r = 'm'; motivo = `voz hablada ${Math.round(speechHz)} Hz (< ${D.HABLA.bajaHz} Hz)`; }
      else if (speechHz > D.HABLA.altaHz) { r = 'f'; motivo = `voz hablada ${Math.round(speechHz)} Hz (> ${D.HABLA.altaHz} Hz)`; }
    } else if (low != null) {
      if (low <= 45) { r = 'm'; motivo = 'nota cómoda grave muy baja'; } else if (low >= 55) { r = 'f'; motivo = 'nota cómoda grave alta'; }
    }
    return { tipos: r ? TIPOS.filter(T => T.rama === r) : TIPOS.slice(), rama: r, motivo };
  }

  // opts (solo para calibrar con tests/calibrar.js): { K, W, SIG, EXT, PRIOR, ... } sobrescribe los valores por defecto.
  function classify(R, ids, opts) {
    const o = opts || {}, Kc = o.K || K, Wc = Object.assign({}, W, o.W), SIGc = Object.assign({}, SIG, o.SIG), EXTc = Object.assign({}, EXT, o.EXT), PRIORc = Object.assign({}, PRIOR, o.PRIOR);
    const nu = o.nu === undefined ? NU : o.nu, glc = nu ? (z => -(nu + 1) / 2 * Math.log(1 + z * z / (nu + 1))) : gl;   // v5.09: colas pesadas (ver NU); opts.nu = null vuelve a la gaussiana
    const comfLow = nn(R.comf.low) ? R.comf.low : null, comfHigh = nn(R.comf.high) ? R.comf.high : null;
    const low = comfLow != null ? comfLow : (nn(R.abs.low) ? R.abs.low : null);
    const high = comfHigh != null ? comfHigh : (nn(R.abs.high) ? R.abs.high : null);
    const basis = comfLow != null && comfHigh != null ? 'cómodo' : 'absoluto';
    const sp = R.speech || null, spMed = sp ? (nn(sp.med) ? sp.med : sp.avg) : null, spHz = nn(spMed) ? hz(spMed) : null;
    const absTops = [R.abs.high, R.comf.high].filter(nn), top = absTops.length ? Math.max(...absTops) : null;
    const ram = rama(R, ids, low, spHz), masc = ram.rama === 'm', fem = ram.rama === 'f';
    const notas = [], sugerencias = [];

    // Techo efectivo. Regla anti-sesgo M2 (perfil masculino): el falsete cómodo no puede arrastrar a un barítono hacia tenor.
    let effHigh = high, reglaM2 = false;
    if (masc && high != null) {
      const suave = high > 72 ? 72 + 0.25 * (high - 72) : high;
      if (low != null && spHz != null && spHz < 135 && low < 45) {   // voz grave al hablar: el falsete no la lleva a tenor; la protección se desvanece entre Re2 y Fa♯2 (sin salto brusco)
        const t = Math.min(1, (45 - low) / 3);
        effHigh = t * Math.min(high, 72) + (1 - t) * suave; reglaM2 = high > 72 && t >= 1;
      } else effHigh = suave;
    }
    const m2Ext = masc && comfHigh != null && comfHigh > 74 ? comfHigh : null;   // pasado D5: se informa, no clasifica
    if (m2Ext != null) notas.push({ k: 'm2', texto: 'Falsete: ¡llegaste cómodo hasta {n}!', midi: m2Ext });
    if (R.abs && R.abs.m0 && nn(R.abs.m0.midi)) notas.push({ k: 'm0', texto: 'Vocal fry: ¡llegaste hasta {n}!', midi: R.abs.m0.midi });
    const capContratenor = masc && comfHigh != null && comfHigh >= 77;
    if (capContratenor) notas.push({ k: 'contratenor', texto: 'Capacidad de Contratenor (M2): tu voz cómoda llega a la zona de soprano en falsete. No cambia tu tipo de voz de pecho.' });
    const delta = low != null && spMed != null ? spMed - low : null;

    // Regla anti-sesgo grave (perfil femenino): un piso grave en M1 no hace contralto; si se detuvo en D5–E5 pero habla y absoluta son agudas, no es contralto.
    const incongruente = !masc && comfHigh != null && comfHigh >= 74 && comfHigh <= 76 && ((spHz != null && spHz >= 205) || (R.abs.high != null && R.abs.high >= 84));
    if (incongruente) sugerencias.push('Tu voz hablada y tu nota absoluta son agudas, pero tu cómoda se detuvo en Re5–Mi5 (justo antes del secondo passaggio). Calienta y explora voz de cabeza suave por encima de Fa♯5; después repite la prueba.');

    // v5.00 · cómoda aguda no representativa (perfil femenino): quedó bajo Si♭4 (todas las tablas femeninas llegan cómodas a Do5 o más) pero la persona SÍ subió a Sol5 o más.
    // Eso mide hasta dónde se quedó en voz de pecho, no su tipo: «centro» y «techo» no se usan (si no, sale contralto aunque el habla y la extensión digan otra cosa).
    const comodaCorta = fem && comfHigh != null && comfHigh < 70 && R.abs.high != null && R.abs.high >= 79 && R.abs.high - comfHigh >= 7;
    if (comodaCorta) sugerencias.push('Tu nota más alta cómoda quedó muy por debajo de tu nota absoluta, así que no se usó para decidir el tipo. Repite la prueba subiendo con voz de cabeza suave.');

    // v5.01 · cómoda grave más de 12.5 st bajo la voz hablada (mismo límite que la validación): suele ser vocal fry o ruido; no decide el tipo.
    const graveDudosa = comfLow != null && spMed != null && spMed - comfLow > 12.5;

    const rows = ram.tipos.map(T0 => {
      const T = o.T && o.T[T0.id] ? Object.assign({}, T0, o.T[T0.id]) : T0;   // opts.T: ajustes por tipo (solo calibración)
      const parts = {}; let s = 0, w = 0;
      const add = (k, wt, z) => { parts[k] = { w: wt, z, ll: glc(z) }; s += wt * glc(z); w += wt; };
      if (low != null && effHigh != null && !comodaCorta && !graveDudosa) add('centro', Wc.centro, ((low + effHigh) / 2 - T.centro) / SIGc.centro);
      if (low != null && !graveDudosa) { let z = (low - T.piso) / SIGc.piso; if (T.rama === 'f' && z < 0) z *= 0.4; add('piso', Wc.piso, z); }   // exceso grave femenino: penalización suave
      if (effHigh != null && !comodaCorta) { let z = (effHigh - T.techo) / SIGc.techo; if (T.id === 'contralto' && z > 0.5) z *= (o.dobleTecho != null ? o.dobleTecho : 1); add('techo', Wc.techo, z); }   // v5.09: se quitó el doble peso del exceso agudo en contralto (v4.94): Lamarche et al. 2010 no halló diferencia significativa de nota aguda entre contralto y mezzo, y una contralto confirmada por profesora llega cómoda a Si5
      if (spMed != null) add('habla', Wc.habla, (spMed - T.habla) / SIGc.habla);
      if (delta != null && !graveDudosa) add('delta', Wc.delta, (delta - DELTA[T.id]) / SIGc.delta);
      if (T.rama === 'f' && top != null && EXTc[T.id] != null) {
        const sat = (T.id === 'soprano' && top >= EXTc.soprano) || (T.id === 'contralto' && top <= EXTc.contralto);
        add('ext', Wc.ext, sat ? 0 : (top - EXTc[T.id]) / SIGc.ext);
      }
      const pas = R.passaggio && nn(R.passaggio.midi) ? R.passaggio : null;
      if (pas) {
        const dz = (z, v) => v < z[0] ? z[0] - v : v > z[1] ? v - z[1] : 0;   // un quiebre dentro de la zona típica del tipo cuenta como acierto pleno
        add('pas', Wc.pas * (nn(pas.conf) ? pas.conf : 0.6), Math.min(dz(T.p1, pas.midi), dz(T.p2, pas.midi)) / SIGc.pas);
      }
      let ll = w ? s / w : 0;
      if (incongruente && T.id === 'contralto') ll -= 1.2;
      ll += PRIORc[T.id] || 0;
      const f = low != null && high != null ? rangeFit(T, Math.min(low, high), Math.max(low, high)) : null;
      const spf = spMed != null ? Math.exp(gl((spMed - T.habla) / SIGc.habla)) : null;
      return { T: T0, id: T.id, ll, parts, cont: f ? f.cont : null, sp: spf, total: 0 };
    });
    const repartir = () => {
      const mx = Math.max(...rows.map(r => r.ll)), ex = rows.map(r => Math.exp(Kc * (r.ll - mx))), sum = ex.reduce((a, b) => a + b, 0);
      rows.forEach((r, i) => { r.total = ex[i] / sum; });
      rows.sort((a, b) => b.total - a.total);
    };
    repartir();
    // v5.00 · sin zona fronteriza: siempre se entrega un tipo (el segundo se sigue mostrando como tendencia secundaria).
    // Empate soprano/mezzo (< 10 puntos): deciden las señales que menos dependen de cuánto se empujó ese día (voz hablada, nota grave, passaggio y F1 si es claro).
    const par = rows.slice(0, 2).map(r => r.id);
    if (rows.length > 1 && rows[0].total - rows[1].total < 0.10 && par.includes('soprano') && par.includes('mezzo')) {
      const f1 = R.timbre && R.timbre.fiab && R.timbre.fiab.formantes > 0 ? R.timbre.f1 : null;
      const voto = r => ['habla', 'piso', 'pas'].reduce((a, k) => a + (r.parts[k] ? r.parts[k].w * r.parts[k].ll : 0), 0) + (f1 >= 700 && r.id === 'soprano' ? 0.05 : 0);
      (voto(rows[0]) >= voto(rows[1]) ? rows[0] : rows[1]).ll += 0.03;
      repartir();
    }
    const best = rows[0].T, af = rows[0].total, sec = rows[1] || null, frontera = null;
    // v5.10 · mezzosoprano y contralto no se separan por rango (Lamarche 2010; Roers 2009): si el otro tipo llega al 5 %, se informa como grupo y no como veredicto único.
    const parMC = rows.find(r => r.id === (rows[0].id === 'mezzo' ? 'contralto' : rows[0].id === 'contralto' ? 'mezzo' : ''));
    const grupo = parMC && parMC.total >= 0.05 ? { id: 'grave-fem', es: 'Mezzosoprano–contralto', ids: ['mezzo', 'contralto'], pct: rows.filter(r => r.id === 'mezzo' || r.id === 'contralto').map(r => [r.id, r.total]) } : null;

    // Subtipo: solo una tendencia débil (el Fach real depende de peso, timbre y passaggi; el timbre entra más adelante).
    let sub = null;
    // v5.06: ya no se asigna «Tenorino» por llegar a notas agudas (las fuentes dicen que la nota más alta no define el subtipo, Miller / Voice Science).

    return {
      rank: rows, best, afinidad: af, grupo, secundaria: sec ? { T: sec.T, afinidad: sec.total } : null, frontera,
      span: low != null && high != null ? [Math.min(low, high), Math.max(low, high)] : null, basis,
      sub, subBasis: 'tendencia', subOther: null,
      rama: ram.rama, ramaMotivo: ram.motivo, notas, sugerencias, extM2: m2Ext, capacidadContratenor: capContratenor, reglaM2, incongruente,
      deltaHablaPiso: delta, versionMotor: D.VERSION_MOTOR
    };
  }
  // Palabra para una afinidad (reparto entre tipos). Nivel C: umbrales por calibrar.
  const nivelDe = p => p >= 0.5 ? 'alta' : p >= 0.25 ? 'media' : p >= 0.08 ? 'baja' : 'muy baja';
  return { classify, regOf, rangeFit, PASS_EXPECT, hz, nivelDe };
});
