/* Análisis fino (Team Peaches Hub) — capa ADICIONAL, sin interfaz, probado con tests/fino.test.js.
 * No cambia el tipo de voz ni nada de voz-motor.js / voz-sirena.js / voz-timbre.js: solo lee sus datos.
 *   · Eficiencia por semitono (0–100) con las 3 sirenas  → tesitura real y centro de gravedad
 *   · 1.º passaggio (sobre todo en /u/) y 2.º passaggio (en /a/)
 *   · Alpha ratio compensando el efecto de proximidad
 *   · Subtipo (Fach) como tendencia
 * Las perturbaciones se miden ciclo a ciclo con RAP y APQ3 (comparan cada ciclo con sus dos vecinos): un deslizamiento
 * parejo no cuenta como temblor, cosa que sí pasaría con el jitter/shimmer «local» de una vocal sostenida.
 * TODOS los umbrales son criterio de ingeniería (nivel C): faltan casos reales confirmados para calibrarlos. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./voz-timbre.js'));
  else root.VozFino = factory(root.VozTimbre);
})(typeof self !== 'undefined' ? self : this, function (Timbre) {
  'use strict';
  const P = {
    paso: 0.04, borde: 0.2, ciclos: 9, busca: 0.12, minConf: 0.45,
    umbral: 75, minVentanas: 3, minSirenas: 2, minCobertura: 0.6, minBloque: 3,
    rap: [1.0, 3.0], salto: [0.5, 1.5], apq: [4, 15], escalon: [2, 6], hnrCaida: [4, 14], hnrPiso: 5,   // [bien, mal]
    peso: { tono: 0.35, dinamica: 0.30, aire: 0.35 },
    proxF0: 150, proxH1H2: 10, proxMax: 6
  };
  const hzToMidi = f => 69 + 12 * Math.log2(f / 440);
  const midiToHz = m => 440 * Math.pow(2, (m - 69) / 12);
  const nn = v => v != null && isFinite(v);
  const avg = a => a.reduce((s, v) => s + v, 0) / a.length;
  const pct = (a, p) => { const s = a.slice().sort((x, y) => x - y), i = (s.length - 1) * p, f = Math.floor(i); return s[f] + (s[Math.min(s.length - 1, f + 1)] - s[f]) * (i - f); };
  const med = a => pct(a, 0.5);
  const lim = (v, a, b) => Math.max(a, Math.min(b, v));
  const rampa = (v, r) => lim((r[1] - v) / (r[1] - r[0]), 0, 1);
  const r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100;

  /* ---------- 1. Medidas por ventana ---------- */
  function pasaAltos(x, sr, fc) {
    const a = Math.exp(-2 * Math.PI * fc / sr), y = new Float32Array(x.length); let px = 0, py = 0;
    for (let i = 0; i < x.length; i++) { py = a * (py + x[i] - px); px = x[i]; y[i] = py; }
    return y;
  }
  function corr(x, i, j, n) {
    let ab = 0, aa = 0, bb = 0;
    for (let k = 0; k < n; k++) { const a = x[i + k], b = x[j + k]; ab += a * b; aa += a * a; bb += b * b; }
    return aa > 0 && bb > 0 ? ab / Math.sqrt(aa * bb) : 0;
  }
  /* Sigue ~9 ciclos seguidos alrededor de «centro»: periodo, amplitud y parecido de cada uno con el siguiente. */
  function ciclos(x, centro, T0) {
    const L = Math.round(T0), lo = Math.max(2, Math.floor(T0 * (1 - P.busca))), hi = Math.ceil(T0 * (1 + P.busca));
    let p = Math.round(centro - T0 * P.ciclos / 2); if (p < 0) return null;
    const T = [], A = [], R = [];
    for (let c = 0; c < P.ciclos; c++) {
      if (p + hi + L + 1 >= x.length) break;
      let best = -2, bt = L; const r = new Float64Array(hi - lo + 1);
      for (let t = lo; t <= hi; t++) { const v = corr(x, p, p + t, L); r[t - lo] = v; if (v > best) { best = v; bt = t; } }
      let d = 0; const k = bt - lo;
      if (k > 0 && k < r.length - 1) { const den = r[k - 1] - 2 * r[k] + r[k + 1]; if (den < 0) d = lim(0.5 * (r[k - 1] - r[k + 1]) / den, -0.5, 0.5); }
      let e = 0; for (let i = 0; i < bt; i++) e += x[p + i] * x[p + i];
      T.push(bt + d); A.push(Math.sqrt(e / bt)); R.push(best); p += bt;
    }
    return T.length >= 5 ? { T, A, R } : null;
  }
  const perturbacion = v => {   // RAP / APQ3 en %: desviación de cada valor respecto al promedio de él y sus 2 vecinos
    let s = 0; for (let i = 1; i < v.length - 1; i++) s += Math.abs(v[i] - (v[i - 1] + v[i] + v[i + 1]) / 3);
    return 100 * s / (v.length - 2) / (avg(v) || 1);
  };
  /* Escalón brusco en una serie por cuadro (volumen o altura). Bloques de 0,18 s ≈ un ciclo de vibrato, así el vibrato se
     cancela; la pendiente normal de la sirena se descuenta. */
  function escalon(v, k, hop) {
    const n = Math.max(3, Math.round(0.18 / hop)), media = (a, b) => { let s = 0, c = 0; for (let i = Math.max(0, a); i < Math.min(v.length, b); i++) if (v[i] === v[i]) { s += v[i]; c++; } return c >= n / 2 ? s / c : NaN; };
    const d = media(k, k + n) - media(k - n, k); if (d !== d) return 0;
    const pend = [], W = n * 4;
    for (let i = Math.max(0, k - W); i + n < Math.min(v.length, k + W); i++) if (v[i] === v[i] && v[i + n] === v[i + n]) pend.push(v[i + n] - v[i]);
    return Math.abs(d - (pend.length ? med(pend) : 0));
  }
  /* x, sr: audio de una sirena; frames: salida de analyzePitch [{t, rms, f0, conf}]. Devuelve una lista de ventanas. */
  function ventanas(x, sr, frames) {
    if (!x || !x.length || !frames || frames.length < 20) return [];
    const y = pasaAltos(x, sr, 50), hop = frames[1].t - frames[0].t;
    const con = f => f.f0 > 0 && f.conf >= P.minConf;
    const m = frames.map(f => (con(f) ? hzToMidi(f.f0) : NaN)), db = frames.map(f => (con(f) ? 20 * Math.log10((f.rms || 0) + 1e-7) : NaN));
    const idx = []; frames.forEach((f, k) => { if (con(f)) idx.push(k); });
    if (!idx.length) return [];
    const t0 = frames[idx[0]].t + P.borde, t1 = frames[idx[idx.length - 1]].t - P.borde, cada = Math.max(1, Math.round(P.paso / hop)), out = [];
    for (let k = 0; k < frames.length; k += cada) {
      const f = frames[k]; if (!con(f) || f.t < t0 || f.t > t1) continue;
      const c = ciclos(y, f.t * sr, sr / f.f0); if (!c) continue;
      const r = lim(avg(c.R), 0.01, 0.9999);
      out.push({ t: f.t, m: hzToMidi(sr / avg(c.T)), rap: perturbacion(c.T), apq: perturbacion(c.A), hnr: 10 * Math.log10(r / (1 - r)),
        salto: escalon(m, k, hop), escalon: escalon(db, k, hop) });
    }
    return out;
  }

  /* ---------- 2. Eficiencia por semitono, centro de gravedad y tesitura real ---------- */
  // El aire se juzga contra el HNR bueno DE ESA sirena (así no castiga el micrófono, el cuarto ni la vocal).
  function puntuar(vs) {
    if (!vs.length) return [];
    const ref = pct(vs.map(v => v.hnr), 0.8);
    return vs.map(v => {
      const tono = Math.min(rampa(v.rap, P.rap), rampa(v.salto, P.salto)), din = Math.min(rampa(v.apq, P.apq), rampa(v.escalon, P.escalon));
      const aire = Math.min(rampa(ref - v.hnr, P.hnrCaida), lim(v.hnr / P.hnrPiso, 0, 1));
      return Object.assign({ e: 100 * (P.peso.tono * tono + P.peso.dinamica * din + P.peso.aire * aire) }, v);
    });
  }
  function medianaPesada(lista, p) {
    const tot = lista.reduce((s, o) => s + o.w, 0); let ac = 0;
    for (const o of lista) { ac += o.w; if (ac >= tot * p) return o.m; }
    return lista[lista.length - 1].m;
  }
  function tesitura(sirenas, comfLow, comfHigh, techoCentro) {
    const nada = motivo => ({ ok: false, motivo, semis: [], cg: null, tes: null, eff: null });
    if (!nn(comfLow) || !nn(comfHigh) || comfHigh - comfLow < 4) return nada('sin-rango');
    const usadas = (sirenas || []).map(s => (s && s.length >= 10 ? puntuar(s) : null));
    if (usadas.filter(Boolean).length < P.minSirenas) return nada('faltan-sirenas');
    const lo = Math.round(comfLow), hi = Math.round(comfHigh), semis = [];
    for (let m = lo; m <= hi; m++) {
      const v = []; usadas.forEach(s => s && s.forEach(w => { if (Math.round(w.m) === m) v.push(w); }));
      semis.push(v.length >= P.minVentanas ? { m, e: avg(v.map(w => w.e)), n: v.length, rap: med(v.map(w => w.rap)), apq: med(v.map(w => w.apq)), hnr: med(v.map(w => w.hnr)) } : { m, e: null, n: v.length });
    }
    const con = semis.filter(s => s.e != null);
    if (con.length < Math.max(P.minBloque, P.minCobertura * semis.length)) return Object.assign(nada('poca-cobertura'), { semis });
    // Voces masculinas: igual que la regla M2 del motor, el falsete por encima de Do5 no arrastra el centro hacia arriba.
    const paraCentro = con.filter(s => !nn(techoCentro) || s.m <= techoCentro);
    const pesos = (paraCentro.length ? paraCentro : con).map(s => ({ m: s.m, w: Math.pow(s.e / 100, 2) + 1e-6 }));
    const cg = { midi: medianaPesada(pesos, 0.5), p25: medianaPesada(pesos, 0.25), p75: medianaPesada(pesos, 0.75) };
    // Bloques continuos ≥ umbral; gana el que contiene el centro de gravedad y, si no, el más ancho (o el más cercano).
    const bloques = []; let a = null;
    semis.concat([{ m: hi + 1, e: null }]).forEach(s => {
      if (s.e != null && s.e >= P.umbral) { if (a == null) a = s.m; }
      else if (a != null) { if (s.m - a >= P.minBloque) bloques.push([a, s.m - 1]); a = null; }
    });
    const dist = b => (cg.midi < b[0] ? b[0] - cg.midi : cg.midi > b[1] ? cg.midi - b[1] : 0);
    bloques.sort((p, q) => (dist(p) === 0 ? -1 : 0) - (dist(q) === 0 ? -1 : 0) || (q[1] - q[0]) - (p[1] - p[0]) || dist(p) - dist(q));
    return { ok: true, motivo: bloques.length ? null : 'sin-bloque', semis, cg, tes: bloques[0] || null, eff: avg(con.map(s => s.e)) };
  }

  /* ---------- 3. Passaggi ---------- */
  // resultados: salidas de VozSirena.detectar ([a, a, u]); T: tipo de voz (p1/p2 = zonas típicas).
  function passaggi(resultados, vocales, T) {
    const ev = [];
    (resultados || []).forEach((r, i) => { const l = r && r.debug && r.debug.events; if (l) l.forEach(e => ev.push({ midi: e.midi, peso: e.hits * 10 + e.score, i, v: (vocales && vocales[i]) || 'a' })); });
    const mejorPorSirena = lista => { const o = {}; lista.forEach(e => { if (!o[e.i] || e.peso > o[e.i].peso) o[e.i] = e; }); return Object.values(o); };
    const armar = lista => {
      if (!lista.length) return null;
      const ms = lista.map(e => e.midi), c = med(ms), cerca = lista.filter(e => Math.abs(e.midi - c) <= 1.5);
      const g = cerca.length ? cerca : [lista.slice().sort((a, b) => b.peso - a.peso)[0]];
      return { midi: med(g.map(e => e.midi)), conf: g.length >= 2 ? 'media' : 'baja', vocal: g[0].v };
    };
    const en = (z, antes, despues) => e => e.midi >= z[0] - antes && e.midi <= z[1] + despues;
    const p2 = armar(mejorPorSirena(ev.filter(e => e.v === 'a').filter(en(T.p2, 2, 3))));
    const bajoP2 = e => !p2 || e.midi <= p2.midi - 2.5;
    const cand1 = ev.filter(en(T.p1, 3, 2)).filter(bajoP2);
    const enU = cand1.filter(e => e.v === 'u');
    const p1 = armar(mejorPorSirena(enU.length ? enU : cand1));
    return { p1, p2 };
  }

  /* ---------- 4. Alpha ratio sin el efecto de proximidad ---------- */
  function alphaCalibrado(x, sr, midi) {
    if (!x || !x.length || !(sr >= 16000)) return null;
    const tr = Timbre.tramoEstable(x, sr, Timbre.PARAMS.segundos); if (!tr) return null;
    const L = Timbre.ltas(tr.x, sr, 4096); if (!L) return null;
    const alpha = Timbre.alphaRatio(L); if (alpha == null) return null;
    const f0 = midiToHz(midi), res = { alpha, cal: alpha, correccion: 0, h1h2: null };
    if (f0 >= P.proxF0) return res;
    const bins = f => { const k = Math.round(f / L.df), o = []; for (let j = Math.max(1, k - 2); j <= k + 2 && j < L.P.length; j++) o.push(j); return o; };
    const e1 = bins(f0).reduce((s, k) => s + L.P[k], 0), e2 = bins(2 * f0).reduce((s, k) => s + L.P[k], 0);
    if (!(e1 > 0 && e2 > 0)) return res;
    res.h1h2 = 10 * Math.log10(e1 / e2);
    const exceso = lim(res.h1h2 - P.proxH1H2, 0, P.proxMax); if (!exceso) return res;
    let bajo = 0; for (let k = Math.ceil(50 / L.df); k <= Math.floor(1000 / L.df); k++) bajo += L.P[k];
    const nuevo = bajo - e1 * (1 - Math.pow(10, -exceso / 10));
    if (nuevo > 0) { res.cal = alpha + 10 * Math.log10(bajo / nuevo); res.correccion = res.cal - alpha; }
    return res;
  }

  /* ---------- 5. Subtipo (Fach): solo tendencia ---------- */
  // [peso: −1 ligera/clara … +1 pesada/oscura, altura: −1 grave … +1 aguda dentro del tipo].
  // Quedan fuera los que dependen de agilidad o actuación (coloratura dramática, carácter, buffo): no se pueden medir aquí.
  const PERFILES = {
    soprano: { 'Soubrette': [-0.8, 0.1], 'Coloratura ligera': [-0.8, 1], 'Lírica': [0, 0], 'Spinto': [0.5, 0], 'Dramática': [1, -0.2], 'Falcon': [0.9, -1] },
    mezzo: { 'Lírica (Spielmezzo)': [-0.4, 0], 'Dramática': [0.8, -0.1], 'Zwischenfach': [0, 0.9] },
    contralto: { 'Contralto lírica / ágil (Spiel-Alt)': [-0.5, 0.3], 'Contralto profunda (Kontra-Alt)': [0.7, -0.6] },
    tenor: { 'Ligero (Tenorino)': [-0.9, 0.8], 'Lírico': [-0.2, 0.2], 'Spinto': [0.5, 0], 'Dramático (Heldentenor)': [1, -0.7] },
    baritono: { 'Alto (Baryton-Martin)': [-0.7, 0.9], 'Lírico ligero': [-0.5, 0.2], 'Lírico pleno (Kavalierbariton)': [0.2, 0], 'Dramático / Verdi': [0.9, 0.1] },
    bajobar: { 'Bajo-barítono lírico': [-0.5, 0.3], 'Bajo-barítono dramático': [0.6, -0.3] },
    bajo: { 'Ligero (Basso cantante)': [-0.6, 0.7], 'Lírico': [0, 0.1], 'Dramático / profundo': [0.7, -0.3], 'Basso profondo / Oktavista': [0.8, -1] }
  };
  const SFCF_REF = { tenor: 2800, baritono: 2600, bajobar: 2500, bajo: 2400 };
  // v5.11 · siempre se da un subtipo (el que mejor encaja), pero solo estos tienen respaldo acústico; el resto va marcado como orientativo.
  // v5.06 · antes solo se asignaban subtipos con respaldo en las fuentes: lírico/spinto/dramático (Kloiber, Miller; Müller 2022 para el color).
  // Mezzo, contralto, bajo-barítono y bajo no tienen medida acústica publicada; soubrette/coloratura/Falcon dependen de agilidad o carácter y no se miden aquí.
  const ASIGNABLES = {
    soprano: ['Lírica', 'Spinto', 'Dramática'],
    tenor: ['Lírico', 'Spinto', 'Dramático (Heldentenor)'],
    baritono: ['Lírico pleno (Kavalierbariton)', 'Dramático / Verdi']
  };
  // Müller et al. 2022, centroide espectral medio (Hz) en [lírico, dramático]; banda 'f' para sopranos, 'm' para voces masculinas.
  // Se añaden las desviaciones (Tabla 1): el peso del centroide es la separación lírico/dramático en desviaciones (d' ≈ .8 soprano, .75 tenor, 1.5 barítono): donde las dos clases se solapan más, el color cuenta menos.
  const SC_REF = { soprano: { b: 'f', l: 3271, d: 3153, sl: 159, sd: 128 }, tenor: { b: 'm', l: 2789, d: 2688, sl: 129, sd: 139 }, baritono: { b: 'm', l: 2625, d: 2453, sl: 135, sd: 97 } };
  const sepSC = r => (r.l - r.d) / Math.sqrt((r.sl * r.sl + r.sd * r.sd) / 2);
  const combinar = l => { const w = l.reduce((s, o) => s + o.w, 0); return w ? lim(l.reduce((s, o) => s + o.w * lim(o.v, -1, 1), 0) / w, -1, 1) : null; };
  // d = { T, tes:[lo,hi], p1, p2, alpha, timbre, effGrave, effAgudo }. Sin tesitura real o sin ninguna medida de color no se asigna nada.
  function subtipo(d) {
    const T = d.T, perfiles = T && PERFILES[T.id], respaldo = T && ASIGNABLES[T.id] || [], ok = perfiles && (respaldo.length ? respaldo : Object.keys(perfiles)), t = d.timbre || {};   // v5.11: si el tipo tiene subtipos con respaldo se elige entre ellos (soubrette, coloratura, ligero… dependen de agilidad o carácter y no se deducen de lo agudo que cantas); si no tiene ninguno (mezzo, contralto, bajo-barítono, bajo) se elige entre todos y sale «orientativo»
    const ref = T && SC_REF[T.id], esp = ref && t.esp && t.esp[ref.b] && nn(t.esp[ref.b].sc) ? t.esp[ref.b] : null;
    if (!perfiles || !ok || !d.tes || (!nn(d.alpha) && !esp)) return null;
    const alt = [], pes = [], razones = [];
    const dc = (d.tes[0] + d.tes[1]) / 2 - T.centro; alt.push({ w: 1, v: dc / 4 });
    razones.push(Math.abs(dc) < 1.5 ? 'tu tesitura real está en el centro de lo típico' : `tu tesitura real está más ${dc > 0 ? 'aguda' : 'grave'} que lo típico`);
    const pas = [[d.p1, T.p1], [d.p2, T.p2]].filter(a => a[0]).map(a => a[0].midi - (a[1][0] + a[1][1]) / 2);
    if (pas.length) { const dp = avg(pas); alt.push({ w: 0.8, v: dp / 2.5 }); if (Math.abs(dp) >= 1) razones.push(`tu cambio de voz llega ${dp > 0 ? 'más arriba' : 'antes'} de lo habitual`); }
    if (nn(d.effGrave) && nn(d.effAgudo)) { const de = d.effAgudo - d.effGrave; alt.push({ w: 0.5, v: de / 20 }); if (Math.abs(de) >= 6) razones.push(`rindes mejor en la parte ${de > 0 ? 'aguda' : 'grave'}`); }
    let base = 'alpha';
    if (esp) {   // medida con respaldo: lírico = centroide alto, dramático = bajo (Müller 2022)
      base = 'espectro'; const v = (ref.l - esp.sc) / (ref.l - ref.d); pes.push({ w: sepSC(ref), v });
      razones.push(Math.abs(v - 0.5) < 0.35 ? 'tu color está entre lírico y dramático' : v < 0.15 ? 'tu color es claro y brillante' : 'tu color es oscuro y de mucho cuerpo');
    }
    if (nn(d.alpha)) { const bri = -(d.alpha + 17.5) / 6; pes.push({ w: esp ? 0.3 : 1, v: bri }); if (!esp) razones.push(Math.abs(bri) < 0.4 ? 'tu color es equilibrado' : `tu color es más ${bri > 0 ? 'oscuro' : 'brillante'}`); }
    if (!esp && t.fiab && t.fiab.sfcf > 0 && SFCF_REF[T.id]) pes.push({ w: 0.6, v: -(t.sfcf - SFCF_REF[T.id]) / 200 });
    if (t.fiab && t.fiab.formantes > 0 && nn(t.f3)) pes.push({ w: 0.3, v: -((t.f3 - t.f1) / 2 - (T.rama === 'f' ? 1000 : 900)) / 150 });
    const a = combinar(alt), p = combinar(pes);
    const lista = ok.map(n => ({ nombre: n, s: Math.exp(-(Math.pow(p - perfiles[n][0], 2) + Math.pow(a - perfiles[n][1], 2)) / 1.5) }));   // curva ancha a propósito: sin calibrar, no conviene sonar seguro
    const tot = lista.reduce((s, o) => s + o.s, 0);
    lista.sort((x, y) => y.s - x.s);
    const af = Math.round(100 * lista[0].s / tot);
    const resp = respaldo.includes(lista[0].nombre);
    return { nombre: lista[0].nombre, afinidad: af, tendencia: af < 50 || !resp, respaldo: resp, base, segundo: lista[1] ? lista[1].nombre : null, razones, peso: r2(p), altura: r2(a) };
  }

  /* ---------- 6. Todo junto ---------- */
  // d = { T, comf:{low,high}, sirenas:[ventanas|null ×3], resultados:[detectar|null ×3], vocales, timbre, regOf }
  function analizar(d) {
    const T = d.T, tz = tesitura(d.sirenas, d.comf.low, d.comf.high, T.rama === 'm' ? 72 : null), pg = passaggi(d.resultados, d.vocales, T);
    const timbre = d.timbre || null, al = timbre && timbre.alphaCal && nn(timbre.alphaCal.cal) ? timbre.alphaCal : null;
    const con = tz.semis.filter(s => s.e != null), mitad = (d.comf.low + d.comf.high) / 2;
    const effDe = l => (l.length ? avg(l.map(s => s.e)) : null);
    const reg = {};
    if (d.regOf) con.forEach(s => { const k = d.regOf(T, s.m); (reg[k] = reg[k] || []).push(s); });
    Object.keys(reg).forEach(k => { const l = reg[k]; reg[k] = { efic: Math.round(effDe(l)), hnr: r1(avg(l.map(s => s.hnr))), jitter: r2(avg(l.map(s => s.rap))), shimmer: r2(avg(l.map(s => s.apq))) }; });
    const sub = subtipo({ T, tes: tz.tes, p1: pg.p1, p2: pg.p2, alpha: al ? al.cal : null, timbre, effGrave: effDe(con.filter(s => s.m < mitad)), effAgudo: effDe(con.filter(s => s.m > mitad)) });
    if (!tz.ok && !pg.p1 && !pg.p2 && !al) return null;
    return { v: 1, motivo: tz.motivo, tes: tz.tes, cg: tz.cg, eff: tz.eff == null ? null : Math.round(tz.eff), semis: tz.semis.map(s => [s.m, s.e == null ? null : Math.round(s.e)]),
      p1: pg.p1, p2: pg.p2, alphaCal: al ? r1(al.cal) : null, alphaCorr: al ? r1(al.correccion) : null, sub, reg };
  }

  return { PARAMS: P, PERFILES, ventanas, puntuar, tesitura, passaggi, alphaCalibrado, subtipo, ASIGNABLES, SC_REF, analizar };
});
