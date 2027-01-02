/* node tests/final-carta.test.js — geometría y texto de la revelación de la carta (la animación se prueba en navegador) */
const assert = require('assert'), fs = require('fs'), path = require('path'), vm = require('vm');
const win = { TPFinal: {} };
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../modulos/competencia/final/carta.js'), 'utf8'),
  { window: win, TPFinal: win.TPFinal, document: { currentScript: null }, Intl });
const { distribuir, partirNombre, RATIO, DENTRO } = win.TPFinal.carta._;
const t = (n, fn) => { try { fn(); console.log('✔ ' + n); } catch (e) { console.log('✘ ' + n + ': ' + e.message); process.exitCode = 1; } };

for (const [W, H] of [[360, 640], [390, 844], [780, 390], [1920, 1080], [320, 480]]) {
  t(`carta y nombre caben sin solaparse en ${W}×${H}`, () => {
    const g = distribuir(W, H);
    assert(g.izq >= 0 && g.arriba >= 0 && g.izq + g.ancho <= W);
    assert(g.nombreArriba >= g.arriba + g.alto, 'el nombre tapa la carta');
    assert(g.nombreArriba + g.nombreAlto <= H, 'el nombre se sale');
    assert(Math.abs(g.ancho / g.alto - RATIO) < 1e-9);
  });
}
t('acostada en el sobre queda entera bajo la V del frente y dentro del sobre', () => {
  const ancho = DENTRO.ancho / RATIO, alto = DENTRO.ancho, H = 844 / 1082, centro = DENTRO.centroY * H;
  assert(centro - alto / 2 >= 386 / 1082, 'asoma por la V');
  assert(centro + alto / 2 <= H + 0.001, 'asoma por abajo');
  assert(ancho < 1);
  assert(centro + alto / 2 - DENTRO.subida < 0, 'al subir no termina de salir');
});
t('el nombre se parte por palabras y grafemas', () => {
  const j = v => JSON.parse(JSON.stringify(v));
  assert.deepStrictEqual(j(partirNombre('  Bruno  y Carla ')), [['B', 'r', 'u', 'n', 'o'], ['y'], ['C', 'a', 'r', 'l', 'a']]);
  assert.deepStrictEqual(j(partirNombre('Jose\u0301 👩‍🎤🇨🇷')), [['J', 'o', 's', 'é'], ['👩‍🎤', '🇨🇷']]);
  assert.deepStrictEqual(j(partirNombre(undefined)), []);
});
