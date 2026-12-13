/* Detección del passaggio en sirenas — multi-señal (Team Peaches Hub).
 * Ventanas de ~25–30 ms con paso de 10 ms y SIN suavizado Viterbi fuerte (solo mediana de 3 cuadros). Busca coincidencia temporal
 * (±80 ms) de al menos 2 de 3 marcadores:
 *   1) salto abrupto de F0 (≥ 0.8 st respecto a la tendencia),
 *   2) caída súbita de RMS (≥ 3 dB) mientras la altura sube,
 *   3) inversión espectral: salto positivo de H1−H2 (≥ 3 dB) y caída de los parciales 3–5 (≥ 3 dB respecto a H1).
 * Sirenas 1 y 2 en /a/, sirena 3 en /u/: si el quiebre solo aparece en /a/ y no en /u/, puede ser un cruce armónico–formante (Herbst, 2020).
 * Entrada: x (Float32Array), sr, frames [{t, rms, f0, conf}] (analyzePitch con hop 0.01 y raw:true). Funciones puras, sin DOM. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.VozSirena = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const P = {
    winSec: 0.03, minConf: 0.45, minVoicedSec: 0.8, minRiseSt: 4,
    jumpSt: 0.8, rmsDropDb: 3, h1h2Db: 3, partialsDb: 3, tolFrames: 8,   // ±80 ms a 10 ms por cuadro
    minRise: 0.004,                                                      // tendencia previa mínima (st por cuadro): la sirena debe venir subiendo
    agreeSt: 2.5, pesoUnico: 0.35, pesoCruce: 0.7,                      // pesos del passaggio (× 30 % en el motor)
    // Zona creíble del quiebre (v4.94). Con 16 pruebas reales: los quiebres válidos quedaban ≥ 4.9 st sobre la voz hablada;
    // los falsos (arranque de la sirena, fry→modal) quedaban a ≤ 2.5 st o por debajo. Y un passaggio no puede ir sobre la nota cómoda más aguda.
    sobreHablaSt: 3.5, sobreComodaSt: 1.0,
    invalidas: ['poca-voz', 'sin-recorrido', 'error']                  // grabaciones que NO se pueden interpretar: hay que repetirlas
  };
  const hzToMidi = f => 69 + 12 * Math.log2(f / 440);
  const avg = a => a.reduce((s, v) => s + v, 0) / a.length;
  const med = a => { const s = [...a].sort((p, q) => p - q), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
  const ok = v => v === v && v !== undefined && v !== null;
  const num = v => typeof v === 'number' && isFinite(v);
  /* ctx = { speech: mediana hablada (MIDI), comfHigh: nota cómoda más aguda (MIDI) } → ventana [min, max] donde un quiebre es creíble. */
  function zona(ctx) {
    if (!ctx) return null;
    const lo = num(ctx.speech) ? ctx.speech + P.sobreHablaSt : -Infinity, hi = num(ctx.comfHigh) ? ctx.comfHigh + P.sobreComodaSt : Infinity;
    return lo === -Infinity && hi === Infinity ? null : { min: lo, max: hi };
  }
  const dentro = (z, m) => !z || (m >= z.min && m <= z.max);

  function goertzelPow(x, i0, n, sr, f, win) {
    const w = 2 * Math.PI * f / sr, c = 2 * Math.cos(w); let s1 = 0, s2 = 0;
    for (let i = 0; i < n; i++) { const s0 = x[i0 + i] * win[i] + c * s1 - s2; s2 = s1; s1 = s0; }
    return (s1 * s1 + s2 * s2 - c * s1 * s2) / (n * n);
  }
  // Nivel (dB) de los armónicos 1, 2 y del promedio 3–5 alrededor del tiempo t (±3 % de tolerancia por vibrato/deslizamiento).
  function armonicos(x, sr, t, f0, win) {
    const n = win.length, i0 = Math.round(t * sr) - (n >> 1); if (i0 < 0 || i0 + n > x.length || !(f0 > 0)) return null;
    const lvl = h => {
      const f = f0 * h; if (f > 0.45 * sr) return null; let m = 0;
      for (const d of [-0.04, -0.02, 0, 0.02, 0.04]) m = Math.max(m, goertzelPow(x, i0, n, sr, f * (1 + d), win));
      return m;
    };
    const p = [1, 2, 3, 4, 5].map(lvl); if (p[0] == null || p[1] == null) return null;
    const hi = p.slice(2).filter(v => v != null); if (!hi.length) return null;
    const db = v => 10 * Math.log10(v + 1e-14);
    return { h1: db(p[0]), h2: db(p[1]), p345: db(avg(hi)) };
  }

  function detectar(x, sr, frames, opt) {
    opt = Object.assign({}, opt || {});
    const n = frames.length, hop = n > 1 ? frames[1].t - frames[0].t : 0.01, tol = Math.round(0.08 / hop);
    const m = new Float64Array(n).fill(NaN);
    frames.forEach((f, k) => { if (f.f0 > 0 && f.conf >= P.minConf) m[k] = hzToMidi(f.f0); });
    for (let k = 1; k < n - 1; k++) {   // único suavizado: errores de UN cuadro (mediana de 3, respetando escalones reales)
      if (ok(m[k - 1]) && ok(m[k]) && ok(m[k + 1])) { const md = med([m[k - 1], m[k], m[k + 1]]); if (Math.abs(m[k] - md) > 1.5 && Math.abs(m[k - 1] - m[k + 1]) < 1) m[k] = md; }
    }
    const series = Array.from(m, (v, k) => (ok(v) ? { t: frames[k].t, m: v } : null));
    let voiced = 0; for (let k = 0; k < n; k++) if (ok(m[k])) voiced++;
    if (voiced * hop < P.minVoicedSec) return { ok: false, reason: 'poca-voz', series, flags: [] };
    const vs = Array.from(m).filter(ok).sort((a, b) => a - b);
    if (vs[Math.floor(vs.length * 0.95)] - vs[Math.floor(vs.length * 0.05)] < P.minRiseSt) return { ok: false, reason: 'sin-recorrido', series, flags: [] };

    // Series por cuadro: RMS en dB y armónicos (solo donde hay F0)
    const wn = Math.max(64, Math.round(P.winSec * sr)), win = new Float64Array(wn);
    for (let i = 0; i < wn; i++) win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (wn - 1));
    const rdb = new Float64Array(n), h1h2 = new Float64Array(n).fill(NaN), rel = new Float64Array(n).fill(NaN);
    for (let k = 0; k < n; k++) {
      rdb[k] = 20 * Math.log10((frames[k].rms || 0) + 1e-7);
      if (ok(m[k])) { const a = armonicos(x, sr, frames[k].t, Math.pow(2, (m[k] - 69) / 12) * 440, win); if (a) { h1h2[k] = a.h1 - a.h2; rel[k] = a.p345 - a.h1; } }
    }
    // Bloques «antes» y «después» alrededor del cuadro k (los 4 cuadros válidos más cercanos de cada lado, sin saltar más de 0.2 s)
    const maxGap = Math.round(0.2 / hop);
    const take = (arr, k, dir, cnt, lim) => { const o = []; for (let j = k, s = 0; j >= 0 && j < n && s <= lim && o.length < cnt; j += dir, s++) if (ok(arr[j])) o.push(arr[j]); return o; };
    const slope = k => {   // pendiente previa (st por cuadro), mínimos cuadrados sobre hasta 12 cuadros con F0
      const xs = [], ys = []; for (let j = k - 1; j >= 0 && k - j <= 14 && xs.length < 12; j--) if (ok(m[j])) { xs.push(j); ys.push(m[j]); }
      if (xs.length < 6) return null; const mx = avg(xs), my = avg(ys); let sxy = 0, sxx = 0; xs.forEach((v, i) => { sxy += (v - mx) * (ys[i] - my); sxx += (v - mx) * (v - mx); });
      return sxx ? sxy / sxx : 0;
    };
    const s1 = new Float64Array(n), s2 = new Float64Array(n), s3 = new Float64Array(n), info = new Array(n);
    for (let k = 4; k < n - 4; k++) {
      const sl = slope(k); if (sl == null || sl < P.minRise) continue;               // tiene que venir subiendo
      const before = take(m, k - 1, -1, 4, 8), after = take(m, k, 1, 4, maxGap);
      if (before.length < 3 || after.length < 3) continue;
      const gap = Math.max(0, (() => { let j = k; while (j < n && !ok(m[j])) j++; return j - k; })());
      // 1) salto de F0
      const jump = med(after) - med(before) - sl * (gap + 3);
      if (Math.abs(jump) >= P.jumpSt) s1[k] = Math.min(3, Math.abs(jump) / P.jumpSt) * (jump > 0 ? 1 : 0.6);
      // 2) caída de RMS
      const dr = avg(take(rdb, k - 1, -1, 4, 6)) - avg(take(rdb, k, 1, 3, 6));
      if (dr >= P.rmsDropDb) s2[k] = Math.min(3, dr / P.rmsDropDb);
      // 3) inversión espectral: H1−H2 sube y los parciales 3–5 (relativos a H1) bajan
      const hb = take(h1h2, k - 1, -1, 4, 8), ha = take(h1h2, k, 1, 4, maxGap), rb = take(rel, k - 1, -1, 4, 8), ra = take(rel, k, 1, 4, maxGap);
      if (hb.length >= 2 && ha.length >= 2 && rb.length >= 2 && ra.length >= 2) {
        const d12 = avg(ha) - avg(hb), dr3 = avg(ra) - avg(rb);
        if (d12 >= P.h1h2Db && dr3 <= -P.partialsDb) s3[k] = Math.min(3, Math.min(d12 / P.h1h2Db, -dr3 / P.partialsDb));
      }
      info[k] = { jump, dropDb: dr, mid: med(before) };
    }
    // Coincidencia temporal (±80 ms) de al menos 2 de 3 marcadores
    const near = (arr, k) => { let b = 0, bj = -1; for (let j = Math.max(0, k - tol); j <= Math.min(n - 1, k + tol); j++) if (arr[j] > b) { b = arr[j]; bj = j; } return { v: b, j: bj }; };
    const cand = [];
    for (let k = 4; k < n - 4; k++) {
      const a = near(s1, k), b = near(s2, k), c = near(s3, k), hits = [a, b, c].filter(o => o.v > 0).length;
      if (hits >= 2) cand.push({ k, hits, score: a.v + b.v + c.v, a, b, c });
    }
    const events = []; let g = [];
    const flush = () => {
      if (!g.length) return;
      const best = g.slice().sort((p, q) => q.hits - p.hits || q.score - p.score || p.k - q.k)[0];
      const kb = best.a.j >= 0 ? best.a.j : (best.b.j >= 0 ? best.b.j : best.c.j), inf = info[kb] || info[best.k];
      if (inf) events.push({ k: kb, t: frames[kb].t, hits: best.hits, score: best.score, jump: inf.jump, dropDb: inf.dropDb, midi: inf.mid,
        markers: { salto: best.a.v > 0, caidaRms: best.b.v > 0, inversionEspectral: best.c.v > 0 } });
      g = [];
    };
    cand.forEach(c => { if (g.length && c.k - g[g.length - 1].k > tol) flush(); g.push(c); }); flush();
    const dbg = { hop, frames: n, params: P, s1: Array.from(s1), s2: Array.from(s2), s3: Array.from(s3), events };
    if (!events.length) return { ok: false, reason: 'sin-quiebre', series, flags: [], debug: dbg };
    events.sort((p, q) => q.hits - p.hits || q.score - p.score || p.k - q.k);
    // v4.94: de todos los quiebres de la sirena se elige el mejor DENTRO de la zona creíble (antes ganaba el más fuerte aunque fuera el arranque de la sirena).
    // Aquí solo se aplica la cota inferior (sobre la voz hablada): la superior (nota cómoda aguda) la juzga evaluar(), que ve las 3 sirenas juntas.
    const z = zona({ speech: opt && opt.ctx && opt.ctx.speech }), creibles = events.filter(ev => dentro(z, ev.midi));
    if (!creibles.length) return { ok: false, reason: 'quiebre-fuera-de-zona', series, flags: [], debug: dbg, zona: z, fuera: events.map(ev => ev.midi) };
    const e = creibles[0], names = [];
    if (e.markers.salto) names.push('salto de tono'); if (e.markers.caidaRms) names.push('caída de volumen'); if (e.markers.inversionEspectral) names.push('inversión espectral (H1−H2)');
    return { ok: true, midi: e.midi, t: e.t, tAfter: e.t + 0.08, kind: 'multi', jump: e.jump, score: e.score, hits: e.hits, markers: e.markers,
      conf: e.hits >= 3 ? 'alta' : e.score >= 2.5 ? 'media' : 'baja', flags: names, series, debug: dbg, descartados: events.filter(ev => !dentro(z, ev.midi)).map(ev => ev.midi),
      // todos los quiebres creíbles (en mujeres suele haber primo y secondo passaggio en la misma sirena): así dos sirenas pueden coincidir aunque «el mejor» de cada una sea otro
      eventos: creibles.map(ev => ({ midi: ev.midi, hits: ev.hits, score: ev.score, conf: ev.hits >= 3 ? 'alta' : ev.score >= 2.5 ? 'media' : 'baja' })) };
  }

  /* Normaliza un intento: sirve tanto para el resultado en vivo de detectar() como para la copia guardada en la hoja
     ({ok, midi, motivo, confianza, marcadores, eventos?}). */
  const normal = r => {
    if (!r) return null;
    const mk = r.markers || r.marcadores || {}, hits = [mk.salto, mk.caidaRms, mk.inversionEspectral].filter(Boolean).length;
    return { ok: !!r.ok, midi: r.midi, reason: r.reason || r.motivo || null, conf: r.conf || r.confianza || null, hits: r.hits != null ? r.hits : hits, eventos: Array.isArray(r.eventos) ? r.eventos : null };
  };
  const calidad = d => (d.hits || 0) * 2 + ({ alta: 2, media: 1 }[d.conf] || 0);   // más señales coincidentes y más confianza = mejor sirena

  // Todas las detecciones de cada sirena [{midi, v, i, q}] dentro de la zona z (una por quiebre; si la copia no trae la lista, solo el mejor).
  function detecciones(attempts, vowels, z) {
    const out = [];
    (attempts || []).forEach((r0, i) => {
      const r = normal(r0); if (!r || !r.ok || !num(r.midi)) return;
      const lista = r.eventos && r.eventos.length ? r.eventos : [{ midi: r.midi, hits: r.hits, conf: r.conf }];
      lista.forEach(e => { if (num(e.midi) && dentro(z, e.midi)) out.push({ midi: e.midi, v: (vowels && vowels[i]) || 'a', i, q: calidad(e) }); });
    });
    return out;
  }
  // Grupo de detecciones que coinciden (±agreeSt) con MÁS sirenas distintas; a igualdad, mejor calidad; a igualdad, el más grave (primo passaggio).
  function mejorGrupo(dets) {
    let cl = [], clQ = -1, clS = 0;
    dets.forEach(d => {
      const c = dets.filter(o => Math.abs(o.midi - d.midi) <= P.agreeSt), porSirena = {};
      c.forEach(o => { if (!porSirena[o.i] || o.q > porSirena[o.i].q) porSirena[o.i] = o; });   // una sirena cuenta una vez
      const g = Object.values(porSirena), q = g.reduce((a, o) => a + o.q, 0);
      if (g.length > clS || (g.length === clS && (q > clQ || (q === clQ && cl.length && med(g.map(o => o.midi)) < med(cl.map(o => o.midi)))))) { cl = g; clQ = q; clS = g.length; }
    });
    return cl;
  }
  function armar(cl, dets, todasFuera) {
    const final = med(cl.map(d => d.midi)), spread = Math.max(...cl.map(d => d.midi)) - Math.min(...cl.map(d => d.midi));
    const fuera = dets.filter(d => !cl.includes(d) && !cl.some(c => c.i === d.i)), tieneU = cl.some(d => d.v === 'u'), tieneA = cl.some(d => d.v === 'a');
    let peso, conf, posibleCruce = false;
    if (cl.length >= 2) {
      conf = spread <= 1.5 ? 'alta' : 'media'; peso = 1;
      if (!tieneU && fuera.some(d => d.v === 'u')) { posibleCruce = true; peso = P.pesoCruce; conf = 'media'; }   // /a/ sí, /u/ en otra zona: ¿cruce armónico–formante?
    } else { conf = 'baja'; peso = P.pesoUnico; }
    const validas = new Set(dets.map(d => d.i)).size;
    return { midi: Math.round(final), exact: final, used: cl.length, valid: validas, dropped: validas - cl.length, spread, conf, all: dets.map(d => d.midi), usedMidis: cl.map(d => d.midi), droppedMidis: fuera.map(d => d.midi),
      peso, confirmaU: tieneU && tieneA && cl.length >= 2, posibleCruce, fueraDeZona: todasFuera || [], usados: cl.map(d => d.i) };
  }

  // Resume las sirenas. attempts = [res|null, …]; vowels = ['a','a','u']; ctx (opcional) = { speech, comfHigh } → descarta quiebres fuera de la zona creíble.
  // Peso dinámico: ≥ 2 sirenas coinciden (±2.5 st) → peso completo; una sola → 0.35; ninguna fiable → sin passaggio (peso 0).
  // v4.94: si ninguna coincide, gana la de mejor calidad (antes ganaba la PRIMERA aunque fuera la más débil).
  function resumir(attempts, vowels, ctx) {
    const z = zona(ctx), dets = detecciones(attempts, vowels, z);
    if (!dets.length) return null;
    const fueraZona = detecciones(attempts, vowels, null).filter(d => !dentro(z, d.midi)).map(d => d.midi);
    return armar(mejorGrupo(dets), dets, fueraZona);
  }

  /* Veredicto de las 3 sirenas para dejar (o no) terminar el test. Devuelve { estado, resumen, repetir[], detalle[], comoda }:
       'faltan'         alguna sirena no se grabó todavía
       'repetir'        alguna grabación no se pudo interpretar (casi sin voz, sin recorrido, error): hay que repetir ESA
       'ok'             ≥ 2 sirenas coinciden en el mismo quiebre (±2.5 st) → passaggio confiable
       'sin-passaggio'  ≥ 2 sirenas sin ningún quiebre creíble: mezcla pareja, el passaggio simplemente no se usa (resultado honesto, no «a medias»)
       'inconsistente'  hay quiebres pero no coinciden entre sí: se repiten las que no encajan hasta que dos coincidan
     comoda = 'corta' si el quiebre (primo, < Do5) queda por encima de la nota cómoda más aguda: esa nota no llegó a la zona cómoda real. */
  function evaluar(attempts, vowels, ctx) {
    const n = (attempts || []).length || 3, base = { speech: ctx && ctx.speech };
    const detalle = Array.from({ length: n }, (_, i) => {
      const r = normal((attempts || [])[i]);
      if (!r) return { i, estado: 'falta' };
      if (!r.ok) return { i, estado: P.invalidas.indexOf(r.reason) >= 0 ? 'invalida' : 'sin', motivo: r.reason };
      return { i, estado: 'evento', midi: r.midi };
    });
    const faltan = detalle.filter(d => d.estado === 'falta').map(d => d.i);
    if (faltan.length) return { estado: 'faltan', resumen: null, repetir: faltan, detalle };
    const inval = detalle.filter(d => d.estado === 'invalida').map(d => d.i);
    if (inval.length) return { estado: 'repetir', resumen: null, repetir: inval, detalle };

    // 1.ª pasada: solo cota inferior (sobre la voz hablada). Si ≥ 2 sirenas coinciden, hay passaggio confiable.
    const zLow = zona(base), dLow = detecciones(attempts, vowels, zLow), gLow = mejorGrupo(dLow);
    if (gLow.length >= 2) {
      const sum = armar(gLow, dLow, []);
      const corta = ctx && num(ctx.comfHigh) && sum.exact < 72 && ctx.comfHigh < sum.exact + 2;
      return { estado: 'ok', resumen: sum, repetir: [], comoda: corta ? 'corta' : null, aviso: dLow.map(d => d.i).filter((v, k, a) => a.indexOf(v) === k && gLow.every(g => g.i !== v)), detalle };
    }
    // 2.ª pasada: sin coincidencia. Se descartan además los quiebres sobre la nota cómoda aguda y se mira qué sirenas aún tienen un quiebre creíble.
    const z = zona(ctx), dets = detecciones(attempts, vowels, z), conEvento = new Set(dets.map(d => d.i));
    detalle.forEach(d => { if (d.estado === 'evento' && !conEvento.has(d.i)) { d.estado = 'sin'; d.motivo = 'quiebre-fuera-de-zona'; } });
    const sin = detalle.filter(d => d.estado === 'sin').length;
    if (sin >= 2) return { estado: 'sin-passaggio', resumen: null, repetir: [], detalle };
    // Quiebres sueltos que no coinciden: se conserva la mejor sirena y se repiten las demás
    const mejor = dets.slice().sort((a, b) => b.q - a.q || a.midi - b.midi)[0];
    return { estado: 'inconsistente', resumen: null, repetir: detalle.filter(d => !mejor || d.i !== mejor.i).map(d => d.i), mejor: mejor ? mejor.i : null, detalle };
  }
  return { detectar, resumir, evaluar, zona, PARAMS: P };
});
