/* Combinar varias pruebas de la MISMA persona en un solo resultado (Team Peaches Hub, staff) — v4.99. Sin interfaz; probado con tests/combinar.test.js.
 *
 * Idea: cada medición (nota cómoda alta/baja, absoluta alta/baja, voz hablada) se toma de la prueba donde salió mejor, y las sirenas de todas
 * las pruebas se juntan en un solo grupo: con dos que coincidan ya hay passaggio confiable, aunque venga de pruebas distintas.
 * Nada se inventa ni se promedia: cada valor es una medición real de una de las pruebas y el resultado dice de cuál salió.
 * Entra: [{ R, nombre, fecha, tesitura }] (R = resultado guardado: comf, abs, speech, grabaciones, sirenasCopia, fino, timbre…).
 * Sale:  { R, usos:[{ slot, etiqueta, prueba, nota }], n, vocales }  (R listo para reevaluarReplay). Funciones puras, MIDI con Do4 = 60. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./voz-validar.js'));
  else root.VozCombinar = factory(root.VozValidar);
})(typeof self !== 'undefined' ? self : this, function (V) {
  'use strict';
  const num = v => typeof v === 'number' && isFinite(v);
  const ETIQ = { comfHigh: 'Nota cómoda más alta', comfLow: 'Nota cómoda más baja', absHigh: 'Nota absoluta más alta', absLow: 'Nota absoluta más baja', speech: 'Voz hablada', sirenas: 'Sirenas', fino: 'Timbre y detalle' };
  const VOC_BASE = ['a', 'a', 'u'];
  const plano = { comfHigh: R => R.comf && R.comf.high, comfLow: R => R.comf && R.comf.low, absHigh: R => R.abs && R.abs.high, absLow: R => R.abs && R.abs.low };

  // candidatos de una casilla: {prueba, midi, claridad, estabilidad, q, valida}. q = calidad 0–1 (0.5 si la prueba no guardó calidad)
  function candidatos(slot, entradas, sexo) {
    const out = [];
    entradas.forEach((e, i) => {
      const g = e.R.grabaciones && e.R.grabaciones[slot], midi = g && num(g.midi) ? g.midi : plano[slot](e.R);
      if (!num(midi)) return;
      const c = g && num(g.claridad) ? g.claridad : null, s = g && num(g.estabilidad) ? g.estabilidad : null;
      const q = c != null && s != null ? c * s : c != null ? c * 0.7 : 0.5;
      const valida = V.nota(slot, { midi, claridad: c, estabilidad: s }, sexo, false).length === 0;
      out.push({ prueba: i, midi, claridad: c, estabilidad: s, q, valida, g: g || null });
    });
    return out;
  }
  const mejor = (l, f) => l.slice().sort((a, b) => f(b) - f(a) || b.prueba - a.prueba)[0];

  function elegir(slot, cand, sexo, prin) {
    if (!cand.length) return null;
    const val = cand.filter(c => c.valida);
    if ((slot === 'comfHigh' || slot === 'comfLow') && val.length) {   // las cómodas van de la prueba base (la mejor en conjunto) para no mezclar dos días o dos octavas distintas; solo si la base falló se usa otra
      const b = val.find(c => c.prueba === prin); if (b) return b;
    }
    if (!val.length) return Object.assign({ aviso: 'ninguna salió bien medida' }, mejor(cand, c => c.q));
    if (slot === 'absHigh') {   // la más aguda; una nota extrema solo cuenta si otra prueba la confirma (±1.5 st) o no pasa el techo del género
      const techo = V.LIM.techoAgudo[sexo === 'masculino' || sexo === 'femenino' ? sexo : 'otro'];
      const ok = val.filter(c => c.midi <= techo || val.some(o => o !== c && Math.abs(o.midi - c.midi) <= V.LIM.confirmaSt));
      if (ok.length) return mejor(ok, c => c.midi);
      return Object.assign({ aviso: 'nota extrema sin confirmar' }, mejor(val, c => c.q));
    }
    if (slot === 'absLow') return mejor(val, c => -c.midi);
    return mejor(val, c => c.q);
  }

  function combinar(entradas, opts) {
    entradas = (entradas || []).filter(e => e && e.R);
    if (entradas.length < 2) return null;
    const sexo = (opts && opts.sexo) || null, usos = [], R0 = entradas[entradas.length - 1].R;
    const pick = {}, cnt = entradas.map(() => 0), SL = ['comfHigh', 'comfLow', 'absHigh', 'absLow'], todos = {};
    SL.forEach(slot => { todos[slot] = candidatos(slot, entradas, sexo); });
    // prueba base: la que más mediciones bien hechas tiene (notas y voz hablada); empate: mejor calidad media, luego la más reciente
    const pts = entradas.map((e, i) => {
      const cs = SL.map(sl => todos[sl].find(c => c.prueba === i)).filter(Boolean), sp = e.R.speech;
      const buenas = cs.filter(c => c.valida).length + (sp && num(sp.avg) && V.habla(sp, sexo).length === 0 ? 1 : 0);
      return { i, buenas, q: cs.length ? cs.reduce((a, c) => a + c.q, 0) / cs.length : 0 };
    }).sort((a, b) => b.buenas - a.buenas || b.q - a.q || b.i - a.i), base = pts[0].i;
    SL.forEach(slot => {
      const p = elegir(slot, todos[slot], sexo, base); if (!p) return;
      pick[slot] = p; cnt[p.prueba]++;
    });
    // la absoluta nunca queda dentro de la cómoda: si otra prueba aportó un extremo más allá, se usa
    if (pick.absHigh && pick.comfHigh && pick.absHigh.midi < pick.comfHigh.midi) pick.absHigh = Object.assign({}, pick.comfHigh, { aviso: 'igual a la cómoda: no hubo una absoluta más aguda bien medida' });
    if (pick.absLow && pick.comfLow && pick.absLow.midi > pick.comfLow.midi) pick.absLow = Object.assign({}, pick.comfLow, { aviso: 'igual a la cómoda: no hubo una absoluta más grave bien medida' });

    // voz hablada: la prueba con más segundos de voz que sea plausible para el género
    const hab = entradas.map((e, i) => ({ prueba: i, sp: e.R.speech })).filter(h => h.sp && num(h.sp.avg));
    const habOk = hab.filter(h => V.habla(h.sp, sexo).length === 0), pool = habOk.length ? habOk : hab;
    const hp = pool.length ? (pool.find(h => h.prueba === base) || pool.slice().sort((a, b) => (b.sp.seconds || 15) - (a.sp.seconds || 15) || b.prueba - a.prueba)[0]) : null;   // la voz hablada también va con la base si es plausible
    if (hp) cnt[hp.prueba]++;

    // sirenas: todas las que se pudieron leer, de todas las pruebas, en un solo grupo
    const sirenas = [], vocales = [], invalidas = ['poca-voz', 'sin-recorrido', 'error'];
    entradas.forEach((e, i) => (e.R.sirenasCopia || []).forEach((s, k) => {
      if (!s || (!s.ok && invalidas.indexOf(s.motivo) >= 0)) return;
      sirenas.push(s); vocales.push(VOC_BASE[k % 3]);
    }));

    // timbre y detalle fino: de la prueba base
    const prin = base, P = entradas[prin].R;

    const R = {
      comf: { low: pick.comfLow ? pick.comfLow.midi : (R0.comf || {}).low, high: pick.comfHigh ? pick.comfHigh.midi : (R0.comf || {}).high },
      abs: { low: pick.absLow ? pick.absLow.midi : (R0.abs || {}).low, high: pick.absHigh ? pick.absHigh.midi : (R0.abs || {}).high },
      speech: hp ? hp.sp : R0.speech,
      timbre: P.timbre || null, fino: P.fino || null, calentamiento: P.calentamiento || '', sexoId: entradas.map(e => e.R.sexoId).filter(Boolean).pop() || null, count: 5,
      grabaciones: {}, sirenasCopia: sirenas, vocalesCopia: vocales, guardado: null
    };
    const m0 = entradas.map(e => e.R.abs && e.R.abs.m0).filter(Boolean).sort((a, b) => a.midi - b.midi)[0]; if (m0) R.abs.m0 = m0;
    Object.keys(pick).forEach(slot => {
      const p = pick[slot];
      R.grabaciones[slot] = Object.assign({}, p.g || {}, { midi: p.midi, claridad: p.claridad, estabilidad: p.estabilidad, prueba: p.prueba + 1 });
      usos.push({ slot, etiqueta: ETIQ[slot], prueba: p.prueba + 1, nota: p.aviso || '' });
    });
    if (hp) usos.push({ slot: 'speech', etiqueta: ETIQ.speech, prueba: hp.prueba + 1, nota: habOk.length ? '' : 'ninguna salió bien medida' });
    usos.push({ slot: 'sirenas', etiqueta: ETIQ.sirenas, prueba: 0, nota: `${sirenas.length} sirena${sirenas.length === 1 ? '' : 's'} de ${entradas.length} pruebas juntas` });
    usos.push({ slot: 'fino', etiqueta: ETIQ.fino, prueba: prin + 1, nota: '' });
    return { R, usos, n: entradas.length, vocales };
  }
  const clave = nombre => String(nombre || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  return { combinar, clave, ETIQ };
});
