/* Validación de mediciones del Test de rango vocal (Team Peaches Hub) — v4.94. Sin interfaz, probado con tests/validar.test.js.
 *
 * Objetivo: el test NO termina mientras haya una medición dudosa. Todo lo que aquí se marca como «problema» bloquea el paso;
 * cada texto dice qué repetir y cómo. Los umbrales salen de las 16 pruebas reales del equipo (hoja «RangosVocales»):
 *   · todas las notas bien medidas tenían claridad ≥ 0.81; las malas bajaban de 0.6 o tenían estabilidad < 0.5 (0.27, 0.37, 0.47);
 *   · la voz hablada de las mujeres medidas era 195–247 Hz y la de los hombres 139–195 Hz; una «femenina» con 116 Hz era una octava de más abajo;
 *   · la nota cómoda más aguda de una persona que SÍ cantaba bien quedaba ≥ 3 st sobre su quiebre; la de Fell quedaba por debajo (65.5 vs 66.4).
 * Funciones puras: entran datos (MIDI, Do4 = 60), salen listas de problemas [{ grupo, slot, texto }]. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./voz-sirena.js'));
  else root.VozValidar = factory(root.VozSirena);
})(typeof self !== 'undefined' ? self : this, function (Sirena) {
  'use strict';
  const LIM = {
    claridadMin: 0.6,            // claridad media de la nota (ya se avisaba, ahora bloquea)
    estabilidadMin: 0.55,        // fracción de cuadros a ±50 cents de la nota cómoda: bajo esto fue un deslizamiento, ruido o un error de detección
    estabilidadAbsMin: 0.35,     // las notas absolutas son extremas y tiemblan más: umbral más bajo
    deltaMax: 12.5,              // habla − nota cómoda más grave (st). Lo normal es 1–10; sobre esto solo vale si la nota salió limpia
    deltaMaxLimpia: 19,          // v5.02: una grave limpia (no fry) se acepta hasta aquí
    limpiaClaridad: 0.85, limpiaEstabilidad: 0.9,
    comfSpanMin: 12,             // el rango cómodo abarca al menos una octava
    hablaSegundosMin: 4,         // segundos de voz reales en el párrafo
    hablaHz: { masculino: [65, 235], femenino: [135, 450], otro: [65, 450] },   // F0 hablada plausible por sexo elegido (normas: Sydney Voice Lab 2025; Cantor-Cutiva 2024)
    techoAgudo: { masculino: 88, femenino: 100, otro: 100 },   // sobre esto (Mi6 / Mi7) la nota solo vale si otra toma la confirma
    confirmaSt: 1.5,             // la toma de confirmación debe caer a ±1.5 st
    quiebreSobreComodaSt: 2      // el primo passaggio debe quedar al menos 2 st bajo la nota cómoda más aguda
  };
  const NOMBRES = { comfHigh: 'Nota más alta (cómoda)', comfLow: 'Nota más baja (cómoda)', absHigh: 'Nota más alta (absoluta)', absLow: 'Nota más baja (absoluta)', speech: 'Leer en voz alta' };
  const GRUPO = { comfHigh: 'comf', comfLow: 'comf', absHigh: 'abs', absLow: 'abs', speech: 'speech' };
  const num = v => typeof v === 'number' && isFinite(v);
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  const pct = v => Math.round(v * 100) + '%';
  const sexoDe = s => (s === 'masculino' || s === 'femenino') ? s : 'otro';
  const P = (slot, texto) => ({ grupo: GRUPO[slot] || 'pg', slot, texto });

  /* Una nota de los pasos 1 y 2. n = { midi, claridad, estabilidad, tomas?: [{midi, claridad, estabilidad}] } (tomas = las otras tomas de esa misma casilla).
     verificable=false: copia guardada sin las demás tomas → lo que exige confirmación no se puede comprobar y solo se avisa. */
  function nota(slot, n, sexo, verificable) {
    const out = [];
    if (!n || !num(n.midi)) { out.push(P(slot, 'Falta esta nota.')); return out; }
    const nom = NOMBRES[slot];
    if (num(n.claridad) && n.claridad < LIM.claridadMin) out.push(P(slot, `Repite ${nom}: salió poco clara (${pct(n.claridad)}). Acércate al micrófono y busca un lugar más silencioso.`));
    if (num(n.estabilidad) && n.estabilidad < (/^abs/.test(slot) ? LIM.estabilidadAbsMin : LIM.estabilidadMin)) out.push(P(slot, `Repite ${nom}: la nota se movió (estabilidad ${pct(n.estabilidad)}). Sostén una «a» con volumen parejo, sin deslizar.`));
    const techo = LIM.techoAgudo[sexoDe(sexo)];
    if (/High$/.test(slot) && n.midi > techo) {
      const conf = (n.tomas || []).some(t => t && num(t.midi) && Math.abs(t.midi - n.midi) <= LIM.confirmaSt && (!num(t.claridad) || t.claridad >= LIM.claridadMin) && (!num(t.estabilidad) || t.estabilidad >= LIM.estabilidadMin));
      if (!conf && verificable !== false) out.push(P(slot, `Repite ${nom}: es una nota muy aguda para este tipo de voz. Hace falta una segunda toma en la misma nota (±1.5 semitonos) para confirmarla.`));
    }
    return out;
  }

  /* Voz hablada: segundos de voz y plausibilidad contra el sexo elegido. */
  function habla(sp, sexo) {
    const out = [];
    if (!sp || !num(sp.avg)) { out.push(P('speech', 'Falta la lectura en voz alta.')); return out; }
    const med = num(sp.med) ? sp.med : sp.avg, f = hz(med), lim = LIM.hablaHz[sexoDe(sexo)];
    if (num(sp.seconds) && sp.seconds < LIM.hablaSegundosMin) out.push(P('speech', `Repite la lectura: se oyeron solo ${sp.seconds.toFixed(1)} s de voz. Lee unos 10 segundos, cerca del micrófono.`));
    if (f < lim[0] || f > lim[1]) {
      const baja = f < lim[0];
      out.push(P('speech', `Repite la lectura con tu tono natural: salió en ${Math.round(f)} Hz, ${baja ? 'muy grave' : 'muy aguda'} para el género elegido (lo normal es ${lim[0]}–${lim[1]} Hz). ${baja ? 'Suele ser vocal fry o una octava captada de menos.' : 'Suele ser un armónico captado por el micrófono.'}`));
    }
    return out;
  }

  /* Coherencia entre las notas: orden, rango cómodo mínimo, absolutas que envuelven a las cómodas y habla dentro de lo cómodo. */
  /* v5.02: cuánto puede quedar la grave cómoda bajo el habla: más si la nota salió clara y estable (la lectura puede salir aguda). */
  function limiteGrave(n) {
    return n && num(n.claridad) && num(n.estabilidad) && n.claridad >= LIM.limpiaClaridad && n.estabilidad >= LIM.limpiaEstabilidad ? LIM.deltaMaxLimpia : LIM.deltaMax;
  }

  function rango(R, sexo, notas) {
    const out = [], c = R && R.comf, a = R && R.abs, sp = R && R.speech;
    if (c && num(c.low) && num(c.high)) {
      if (c.low >= c.high) out.push(P('comfHigh', 'Revisa «Cómodas»: la nota alta debe ser más aguda que la baja.'));
      else if (c.high - c.low < LIM.comfSpanMin) out.push(P('comfHigh', `Repite «Nota más alta» en Cómodas: tu rango mide solo ${(c.high - c.low).toFixed(1)} semitonos (lo normal es una octava o más). Sube hasta donde aún suena suelto, con voz de cabeza suave si hace falta.`));
    }
    // v5.00: voz femenina con la cómoda bajo Si♭4 pero absoluta aguda 7 st o más arriba → se quedó en voz de pecho; así sale contralto por error
    if (sexo === 'femenino' && !out.some(p => p.slot === 'comfHigh') && c && a && num(c.high) && num(a.high) && c.high < 70 && a.high >= 79 && a.high - c.high >= 7) out.push(P('comfHigh', 'Repite «Nota más alta» en Cómodas: quedó muy por debajo de tu nota absoluta. Sigue subiendo con voz de cabeza suave hasta donde aún sea fácil.'));
    if (a && num(a.low) && num(a.high) && a.low >= a.high) out.push(P('absHigh', 'Revisa «Absolutas»: la nota alta debe ser más aguda que la baja.'));
    if (a && c && num(a.high) && num(c.high) && a.high < c.high - 0.5) out.push(P('absHigh', 'Repite la absoluta aguda: no puede quedar más grave que la cómoda.'));
    if (a && c && num(a.low) && num(c.low) && a.low > c.low + 0.5) out.push(P('absLow', 'Repite la absoluta grave: no puede quedar más aguda que la cómoda.'));
    if (sp && c && num(c.low) && (num(sp.med) || num(sp.avg)) && (num(sp.med) ? sp.med : sp.avg) - c.low > limiteGrave(notas && notas.comfLow)) out.push(P('comfLow', `Repite «Nota más baja» en Cómodas: quedó ${((num(sp.med) ? sp.med : sp.avg) - c.low).toFixed(0)} semitonos bajo tu voz hablada, lo que suele ser vocal fry o ruido. Usa una «a» sonora, a volumen normal.`));
    if (sp && c && num(c.low) && num(c.high) && (num(sp.med) || num(sp.avg))) {
      const m = num(sp.med) ? sp.med : sp.avg;
      if (m < c.low - 2 || m > c.high) out.push(P('speech', 'Repite la lectura: tu voz hablada cae fuera de tu rango cómodo (alguna grabación salió una octava distinta). Si sigue igual, repite las cómodas.'));
    }
    return out;
  }

  /* Sirenas (Paso 4). attempts = resultados de VozSirena.detectar (o copia guardada); R da la voz hablada y la nota cómoda aguda. */
  const TXT_SIRENA = {
    'poca-voz': 'casi no se oyó voz',
    'sin-recorrido': 'casi no subió (desliza de forma continua de tu nota grave a la aguda)',
    'error': 'no se pudo leer el audio'
  };
  function sirenas(attempts, vowels, R) {
    const sp = R && R.speech, ctx = { speech: sp ? (num(sp.med) ? sp.med : sp.avg) : null, comfHigh: R && R.comf ? R.comf.high : null };
    const v = Sirena.evaluar(attempts, vowels, ctx), out = [], n = i => `Sirena ${i + 1} (/${(vowels && vowels[i]) || 'a'}/)`;
    const lista = is => is.map(i => i + 1).join(' y ');
    if (v.estado === 'faltan') out.push({ grupo: 'pg', slot: 'pg', texto: `Faltan sirenas: graba la ${lista(v.repetir)}.` });
    else if (v.estado === 'repetir') v.repetir.forEach(i => out.push({ grupo: 'pg', slot: 'pg' + i, texto: `${n(i)}: ${TXT_SIRENA[v.detalle[i].motivo] || 'no se pudo interpretar'}. Repítela.` }));
    else if (v.estado === 'inconsistente') out.push({ grupo: 'pg', slot: 'pg', texto: `Tus sirenas marcan el quiebre en notas distintas. Repite la ${lista(v.repetir)}: desliza parejo, sin parar. Con dos que coincidan basta.` });
    else if (v.estado === 'ok' && v.comoda === 'corta') out.push({ grupo: 'comf', slot: 'comfHigh', texto: `Repite «Nota más alta» en Cómodas: quedó por debajo del quiebre de tus sirenas. Sube pasando el quiebre con voz suave y luego repite las sirenas.` });
    return { estado: v.estado, resumen: v.resumen, problemas: out, evaluacion: v };
  }

  /* Todo junto. d = { R, sexo, notas: { comfHigh:{midi,claridad,estabilidad,tomas?}, … }, sirenas: [..], vocales, verificable }.
     Devuelve { ok, problemas, porGrupo, sirenas } (sirenas = resultado de sirenas()). */
  function todo(d) {
    const R = d.R || {}, problemas = [];
    // exigirTodo=false: solo se juzga lo que ya se grabó (mientras la persona avanza no se le acusa de «faltas»)
    ['comfHigh', 'comfLow', 'absHigh', 'absLow'].forEach(id => { if (d.exigirTodo || (d.notas && d.notas[id])) nota(id, d.notas && d.notas[id], d.sexo, d.verificable).forEach(p => problemas.push(p)); });
    if (d.exigirTodo || R.speech) habla(R.speech, d.sexo).forEach(p => problemas.push(p));
    rango(R, d.sexo, d.notas).forEach(p => problemas.push(p));
    let sir = null;
    if (d.sirenas) { sir = sirenas(d.sirenas, d.vocales || ['a', 'a', 'u'], R); sir.problemas.forEach(p => problemas.push(p)); }
    const porGrupo = { comf: [], abs: [], speech: [], pg: [] };
    problemas.forEach(p => { (porGrupo[p.grupo] = porGrupo[p.grupo] || []).push(p); });
    return { ok: problemas.length === 0, problemas, porGrupo, sirenas: sir };
  }

  /* v5.01 · Cómoda y absoluta al revés (la cómoda llegó más lejos que la absoluta): se intercambian, porque las dos son notas cantadas de verdad.
     Sirve para R (comf/abs) y para las notas con su calidad ({comfHigh, absHigh, …}). Devuelve copias. */
  function ordenar(R, notas) {
    const c = Object.assign({}, R && R.comf), a = Object.assign({}, R && R.abs), n = Object.assign({}, notas);
    const cambiar = (lado, alReves, ck, ak) => {
      if (!num(c[lado]) || !num(a[lado]) || !alReves(c[lado], a[lado])) return;
      const t = c[lado]; c[lado] = a[lado]; a[lado] = t;
      if (n[ck] && n[ak]) { const q = n[ck]; n[ck] = n[ak]; n[ak] = q; }
    };
    // Si la fila ya se guardó intercambiada (las notas grabadas dicen lo contrario que R), se vuelve a lo grabado antes de decidir.
    const g = k => n[k] && num(n[k].midi) ? n[k].midi : null, igual = (x, y) => x != null && num(y) && Math.abs(x - y) < 0.05;
    if (igual(g('comfLow'), a.low) && igual(g('absLow'), c.low) && !igual(g('comfLow'), c.low)) { const t = c.low; c.low = a.low; a.low = t; }
    cambiar('high', (x, y) => x > y, 'comfHigh', 'absHigh');
    // v5.05 · grave al revés: si al intercambiar la «cómoda» quedaría a la altura de la voz hablada o encima, no se intercambia:
    // la nota que cantó cómodo vale, y también cuenta como su absoluta.
    const sp = R && R.speech, habla = sp ? (num(sp.med) ? sp.med : sp.avg) : null;
    if (num(c.low) && num(a.low) && c.low < a.low && num(habla) && a.low > habla - 1) { a.low = c.low; if (n.comfLow) n.absLow = Object.assign({}, n.comfLow); }
    else cambiar('low', (x, y) => x < y, 'comfLow', 'absLow');
    return { R: Object.assign({}, R, { comf: c, abs: a }), notas: n };
  }

  return { ordenar, LIM, NOMBRES, nota, habla, rango, sirenas, todo };
});
