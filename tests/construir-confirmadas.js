/* Arma tests/data/confirmadas.json (anónimo, sin nombres ni fechas) a partir de exportaciones de la hoja.
 *   node tests/construir-confirmadas.js exportacion1.tsv [exportacion2.tsv …] [--etiquetas etiquetas.json] [--salida ruta.json]
 * Las etiquetas salen de dos sitios: la columna «Datos completos» (campo `confirmado`, lo pone el personal en la pantalla de resultados)
 * y, para filas viejas, un archivo etiquetas.json local con { "Nombre": { "tipo": "mezzo", "fuente": "profesor" } } (NO se sube al repositorio).
 * fuente: profesor (peso 1) · persona (0.6) · probable (0.3) · dudosa (0: solo se muestra). */
const fs = require('fs'), path = require('path');
const V = require('../herramientas/rango-vocal/voz-validar.js');
const args = process.argv.slice(2), archivos = [];
let etiquetasRuta = null, salida = path.join(__dirname, 'data', 'confirmadas.json');
for (let i = 0; i < args.length; i++) { if (args[i] === '--etiquetas') etiquetasRuta = args[++i]; else if (args[i] === '--salida') salida = args[++i]; else archivos.push(args[i]); }
if (!archivos.length) { console.error('Uso: node tests/construir-confirmadas.js export.tsv [...] [--etiquetas etiquetas.json] [--salida ruta]'); process.exit(1); }
const norm = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
const manual = etiquetasRuta ? JSON.parse(fs.readFileSync(etiquetasRuta, 'utf8')) : {};
const manualDe = nombre => { const n = norm(nombre); const k = Object.keys(manual).find(x => n.startsWith(norm(x))); return k ? manual[k] : null; };
const r = x => typeof x === 'number' ? Math.round(x * 100) / 100 : x;
const lim = o => o && Object.fromEntries(Object.entries(o).filter(([, v]) => v != null && typeof v !== 'object').map(([a, v]) => [a, r(v)]));
const vistos = new Set(), ids = {}, out = []; let n = 0;
for (const f of archivos) for (const linea of fs.readFileSync(f, 'utf8').split(/\r?\n/)) {
  const celdas = linea.split('\t'); let txt = celdas.find(x => x[0] === '{' && x.includes('"formato"')); if (!txt) continue;
  let j; try { j = JSON.parse(txt); } catch (e) { continue; }
  if (!j.R || !j.R.abs || !j.R.comf || !j.R.speech) continue;
  const nombre = j.nombre || celdas[1] || '', clave = celdas[0] + '|' + nombre + '|' + JSON.stringify(j.R.comf); if (vistos.has(clave)) continue; vistos.add(clave);
  const et = j.confirmado || manualDe(nombre); if (!et || !et.tipo) continue;
  const persona = norm(nombre).slice(0, 12) || 'x'; if (!ids[persona]) ids[persona] = 'V' + String(++n).padStart(2, '0');
  // ¿La aceptaría hoy la app? Una prueba que pediría repetir (nota inestable, rango corto…) no sirve para calibrar; se guarda marcada y pesa 0.
  const notas = {}; Object.entries(j.grabaciones || {}).forEach(([k, g]) => { if (k !== 'speech' && g && typeof g.midi === 'number') notas[k] = { midi: g.midi, claridad: g.claridad, estabilidad: g.estabilidad }; });
  const ord = V.ordenar(j.R, notas), R = ord.R, sexoV = /^masc/i.test(j.sexo || '') ? 'masculino' : /^fem/i.test(j.sexo || '') ? 'femenino' : null;
  const val = V.todo({ R, sexo: sexoV, notas: ord.notas, exigirTodo: true, verificable: !!j.grabaciones });
  const F = j.fino || {}, cg = F.cg && F.cg.midi != null ? { midi: r(F.cg.midi), p25: r(F.cg.p25), p75: r(F.cg.p75), eff: F.eff == null ? null : F.eff } : null;
  out.push({
    persona: ids[persona], sexo: /^masc/i.test(j.sexo || '') ? 'masculino' : /^fem/i.test(j.sexo || '') ? 'femenino' : 'otro', etiqueta: et.tipo, fuente: et.fuente || 'persona', valida: val.ok, problemas: val.problemas.map(p => p.texto.slice(0, 90)), cg,
    R: { abs: { low: r(R.abs.low), high: r(R.abs.high), m0: R.abs.m0 ? { midi: r(R.abs.m0.midi) } : null }, comf: lim(R.comf), speech: lim(R.speech), passaggio: R.passaggio ? lim(R.passaggio) : null,
      timbre: R.timbre ? { valido: R.timbre.valido, fiab: R.timbre.fiab, f1: r(R.timbre.f1), alpha: r(R.timbre.alpha) } : null }
  });
}
fs.mkdirSync(path.dirname(salida), { recursive: true });
fs.writeFileSync(salida, JSON.stringify(out, null, 1));
console.log(`${out.length} pruebas de ${Object.keys(ids).length} personas → ${salida}`);
