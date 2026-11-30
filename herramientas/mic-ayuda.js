/* Explica por qué no se pudo usar el micrófono. Lo usan Rango vocal y Medidor de nota.
 * MicAyuda.diagnosticar(error) → Promise<{ titulo, pasos }> */
(function (root) {
  'use strict';
  const ua = navigator.userAgent;
  const IOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const MOVIL = IOS || /Android/i.test(ua);
  const DENTRO_DE_APP = /Instagram|FBAN|FBAV|FB_IAB|TikTok|musical_ly|Bytedance|Discord|Snapchat|Line\/|; wv\)/i.test(ua);   // navegador interno de otra app
  const AFUERA = 'Estás en el navegador de otra app. Abre la página en ' + (IOS ? 'Safari' : 'Chrome') + '.';
  const disponible = () => !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
  function bloqueadoPorPagina() {
    try { const p = document.permissionsPolicy || document.featurePolicy; return !!(p && p.allowsFeature && !p.allowsFeature('microphone')); } catch (e) { return false; }
  }
  async function permiso() {
    try { return (await navigator.permissions.query({ name: 'microphone' })).state; } catch (e) { return ''; }   // no todos los navegadores lo dicen
  }
  async function diagnosticar(err) {
    const nombre = (err && err.name) || '', msg = String((err && err.message) || '');
    const r = (titulo, pasos) => ({ titulo, pasos: DENTRO_DE_APP && pasos !== AFUERA ? pasos + ' ' + AFUERA : pasos });
    if (window.isSecureContext === false) return r('La conexión no es segura.', 'El micrófono solo funciona si la dirección empieza con https://.');
    if (bloqueadoPorPagina()) return r('El lugar donde abriste la página bloquea el micrófono.', 'Ábrela directamente en ' + (IOS ? 'Safari' : 'Chrome') + '.');
    if (!disponible() || nombre === 'sin-grabadora') return r('Este navegador no puede grabar.', DENTRO_DE_APP ? AFUERA : 'Actualízalo o abre la página en ' + (IOS ? 'Safari.' : 'Chrome.'));
    if (nombre === 'NotAllowedError' || nombre === 'PermissionDeniedError' || nombre === 'SecurityError') {
      if (/system/i.test(msg)) return r('Tu equipo no deja que el navegador use el micrófono.', 'En los ajustes de privacidad del ' + (MOVIL ? 'teléfono' : 'equipo') + ', activa el micrófono para tu navegador y toca «Reintentar».');
      if (/dismiss/i.test(msg) || await permiso() === 'prompt') return r('No se dio permiso para usar el micrófono.', 'Toca «Reintentar» y, cuando el navegador pregunte, elige «Permitir».');
      return r('El permiso del micrófono está bloqueado.', (IOS
        ? 'Toca el botón «aA» o el menú junto a la dirección, entra a los ajustes del sitio web y permite el micrófono. Si no aparece, revísalo en Ajustes del iPhone, en tu navegador.'
        : 'Toca el candado o el icono que está junto a la dirección, entra a «Permisos» y permite el micrófono.') + ' Después toca «Reintentar».');
    }
    if (nombre === 'NotFoundError' || nombre === 'DevicesNotFoundError') return r('No se encontró ningún micrófono.', 'Conecta uno (o revisa tus audífonos) y toca «Reintentar».');
    if (nombre === 'NotReadableError' || nombre === 'TrackStartError' || nombre === 'AbortError') return r('El micrófono no responde.', 'Puede que otra app lo esté usando (una llamada, Discord, Zoom o la grabadora). Ciérrala y toca «Reintentar». Revisa también que el micrófono esté activado en tu ' + (MOVIL ? 'teléfono.' : 'equipo.'));
    return r('No se pudo abrir el micrófono.', 'Toca «Reintentar».' + (nombre ? ' (Detalle: ' + nombre.replace(/[^\w-]/g, '') + ')' : ''));
  }
  root.MicAyuda = { diagnosticar, disponible, bloqueadoPorPagina };
})(window);
