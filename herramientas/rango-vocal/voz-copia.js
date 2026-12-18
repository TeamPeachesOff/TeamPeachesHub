/* voz-copia.js — copia exacta del resultado para guardarla en la hoja («Datos completos») y volver a mostrarla igual en
   «Ver resultado de otra persona». Solo datos, sin audio. Es puro (sin pantalla): se prueba con node tests/copia.test.js */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(); else root.VozCopia = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  const FORMATO = 2;        // 1 = primeras copias (sin sexo ni resultado guardado); se siguen leyendo
  const MAX = 44000;        // una celda de la hoja aguanta 50 000 caracteres; el servidor deja en blanco lo que pase de 45 000
  const num = v => typeof v === 'number' && isFinite(v);

  /* v5.09 · etiqueta confirmada (solo la pone el personal): { tipo:'mezzo', fuente:'profesor'|'persona'|'probable' }. Sirve para calibrar el motor (tests/calibrar.js). */
  const FUENTES = ['profesor', 'persona', 'probable'];
  const etiqueta = e => e && typeof e.tipo === 'string' && e.tipo && FUENTES.indexOf(e.fuente) >= 0 ? { tipo: e.tipo, fuente: e.fuente } : null;

  /* d = { R:{abs,comf,speech,passaggio,timbre}, pg, fino, calentamiento, sexo, nombre, genero, resultado, grabaciones, sirenas, confirmado } */
  function construir(d) {
    const c = {
      formato: FORMATO, nombre: d.nombre || '', genero: d.genero || '', sexo: d.sexo || null,
      resultado: d.resultado || null,   // lo que se mostró al guardar (tipo, afinidad, subtipo, motor): sirve para detectar si el motor cambió
      fino: d.fino || null,
      R: { abs: d.R.abs, comf: d.R.comf, speech: d.R.speech, passaggio: d.R.passaggio || null, timbre: d.R.timbre || null },
      pg: d.pg || null, calentamiento: d.calentamiento || '',
      ts: d.ts || null,   // v5.10 · paso opcional «Tesitura» (solo datos)
      grabaciones: d.grabaciones || null, sirenas: d.sirenas || null
    };
    const e = etiqueta(d.confirmado); if (e) c.confirmado = e;
    return ajustar(c);
  }

  /* Si no cabe en la celda, se quita primero lo que la pantalla NO usa (grabaciones y sirenas), nunca lo que sí. */
  function ajustar(c, max) {
    max = max || MAX;
    if (JSON.stringify(c).length <= max) return c;
    const q = Object.assign({}, c, { recortado: true });
    for (const k of ['grabaciones', 'sirenas']) { q[k] = null; if (JSON.stringify(q).length <= max) return q; }
    if (q.R && q.R.timbre) { q.R = Object.assign({}, q.R, { timbre: Object.assign({}, q.R.timbre, { tramos: null }) }); if (JSON.stringify(q).length <= max) return q; }
    return q;   // sigue grande: el servidor no lo guardaría; mejor avisarlo (ver esValida)
  }
  const cabe = c => JSON.stringify(c).length <= 45000;

  /* Lee el texto de la celda. Devuelve null si falta algo que la pantalla de resultados necesita. */
  function leer(txt) {
    let c; try { c = JSON.parse(txt); } catch (e) { return null; }
    const R = c && c.R;
    if (!R || !R.comf || !R.abs || !R.speech) return null;
    if (![R.comf.low, R.comf.high, R.abs.low, R.abs.high, R.speech.avg, R.speech.p10, R.speech.p90].every(num)) return null;
    return { R, ts: c.ts || null, fino: c.fino || null, pg: c.pg || null, sexo: c.sexo || null, resultado: c.resultado || null, nombre: c.nombre || '', genero: c.genero || '', calentamiento: c.calentamiento || '', formato: c.formato || 1, grabaciones: c.grabaciones || null, sirenas: c.sirenas || null, confirmado: etiqueta(c.confirmado) };
  }
  return { FORMATO, MAX, FUENTES, construir, ajustar, cabe, leer };
});
