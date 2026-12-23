/* Rango vocal · informe en PDF (v5.03)
   Siempre sale igual: se arma en un marco oculto de ancho A4 (no depende del teléfono o la computadora), con la portada y el resumen
   primero. Van juntas en la misma página las secciones que caben enteras; si la siguiente no cabe completa, pasa a la página siguiente.
   Nada se parte: una sección más alta que una página va sola y se reduce hasta que quepa.
   No lleva referencias ni fuentes, ni avisos en rojo, ni nada que solo ve el staff.
   Usa html2canvas + jsPDF (en lib/, se cargan solo al tocar «Documento completo»).
   Uso: VOZ_PDF.crear({ res: <#res>, nombre, onProgreso }) → Promise<Blob PDF> */
(function () {
  'use strict';
  const PW = 794, PH = 1123;                 // A4 a 96 dpi
  const PAD_X = 54, TOP_HDR = 84, TOP_1 = 56, BOT = 74;
  const CW = PW - PAD_X * 2;                 // ancho del contenido
  const CAP_1 = PH - TOP_1 - BOT, CAP_N = PH - TOP_HDR - BOT;
  const FUERA = '.svw,#shareMsg,#mapTog,.foot-logo,script,.rnav,.warn,.solo-staff,.solo-pantalla,.sin-dato,[data-pg],button.btn';   // nada de esto va al papel
  const SCALE = 2;

  const CSS = `
.pdfx-stage{position:fixed;left:-12000px;top:0;width:${PW}px;pointer-events:none}
.pdfx-page{position:relative;width:${PW}px;height:${PH}px;overflow:hidden;color:var(--ink);font:16px/1.55 var(--f-body);
  background:radial-gradient(760px 360px at 50% -70px,#3a1836 0%,rgba(58,24,54,0) 72%) #180e1d;-webkit-user-select:none;user-select:none}
.pdfx-page *{box-sizing:border-box;animation:none!important;transition:none!important;caret-color:transparent}
.pdfx-hdr{position:absolute;left:${PAD_X}px;right:${PAD_X}px;top:30px;height:34px;display:flex;align-items:flex-start;justify-content:space-between;border-bottom:1px solid var(--line);font:600 10.5px/1 var(--f-body);letter-spacing:.2em;text-transform:uppercase}
.pdfx-hdr b{color:var(--accent);font-weight:700}.pdfx-hdr span{color:var(--muted);letter-spacing:.08em;text-transform:none;font-weight:500;font-size:12px}
.pdfx-ftr{position:absolute;left:${PAD_X}px;right:${PAD_X}px;bottom:30px;display:flex;justify-content:space-between;align-items:center;border-top:1px solid var(--line);padding-top:12px;font:500 11.5px/1 var(--f-body);color:var(--muted)}
.pdfx-ftr b{color:var(--ink);font-weight:600}
.pdfx-view{position:absolute;left:${PAD_X}px;width:${CW}px;overflow:hidden}
.pdfx-flow{position:relative;display:flow-root;width:${CW}px;transform-origin:top center}
.pdfx-blk{display:flow-root;width:${CW}px}
.pdfx-blk:first-child>.sec{margin-top:0!important;border-top:0!important;padding-top:0!important}
/* contenido del resultado, ya sin animaciones ni botones */
.pdfx-flow .rv,.pdfx-flow .rv.in,.pdfx-flow .rv .sumt>div,.pdfx-flow .rv .step,.pdfx-flow .rv .subs li,.pdfx-flow .rv .rtab tbody tr{opacity:1!important;transform:none!important}
.pdfx-flow .chart-scroll{overflow:visible!important}
.pdfx-flow .chart-scroll svg{min-width:0!important;width:100%!important;height:auto!important;display:block}
.pdfx-flow summary{list-style:none;cursor:default}.pdfx-flow summary::-webkit-details-marker{display:none}.pdfx-flow summary svg{display:none}
.pdfx-flow details.ex{margin-top:14px}
.pdfx-flow .vname{font-size:76px}
.pdfx-flow .ipdf{font:inherit;color:inherit}.pdfx-flow .lead2 .ipdf{font-weight:700;color:var(--accent)}.pdfx-flow .vsub .ipdf{display:inline-block;padding:4px 0}
.pdfx-flow .legend button{cursor:default}
.pdfx-flow .bar{position:relative}.pdfx-flow .bar i{position:absolute;left:0;top:0;bottom:0;height:auto;display:block}
.pdfx-flow table{width:100%!important;min-width:0!important;max-width:100%}
.pdfx-flow .reft{font-size:11px}.pdfx-flow .reft th,.pdfx-flow .reft td{padding:6px 6px;white-space:normal!important}
.pdfx-flow .reft thead th{font-size:9.5px;letter-spacing:.04em}
.pdfx-flow .rtab th,.pdfx-flow .rtab td{white-space:normal}
.pdfx-flow .foot-logo,.pdfx-flow #shareMsg,.pdfx-flow .svw,.pdfx-flow #mapTog{display:none!important}
.pdfx-cover{display:flex;align-items:center;gap:20px;padding:6px 0 26px;margin-bottom:6px;border-bottom:2px solid var(--accent)}
.pdfx-cover img{width:64px;height:64px;border-radius:50%;object-fit:cover;box-shadow:0 0 0 2px rgba(255,143,177,.5);flex:none}
.pdfx-cover .k{font:600 11px/1 var(--f-body);letter-spacing:.24em;text-transform:uppercase;color:var(--accent)}
.pdfx-cover .t{font:700 36px/1.1 var(--f-display);letter-spacing:-.02em;margin-top:9px}
.pdfx-cover .m{font:500 14px/1.3 var(--f-body);color:var(--muted);margin-top:9px}
`;

  const loadScript = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('No se pudo cargar ' + src)); document.head.appendChild(s); });
  async function libs() {
    if (!window.html2canvas) await loadScript('lib/html2canvas.min.js?v=1');
    if (!(window.jspdf && window.jspdf.jsPDF)) await loadScript('lib/jspdf.umd.min.js?v=1');
  }

  /* Los dibujos SVG se pintan como imagen aparte, donde ya no valen las clases ni las variables de la página:
     se escriben sus estilos finales dentro de cada elemento. */
  const SVG_PROPS = ['fill', 'stroke', 'stroke-width', 'stroke-dasharray', 'stroke-linecap', 'stroke-linejoin', 'opacity', 'fill-opacity', 'stroke-opacity',
    'font-family', 'font-size', 'font-weight', 'font-style', 'letter-spacing', 'text-anchor', 'dominant-baseline', 'display', 'visibility',
    'transform', 'transform-origin', 'transform-box', 'paint-order', 'stop-color', 'stop-opacity'];
  function inlineSvg(svg) {
    const els = [svg, ...svg.querySelectorAll('*')];
    const css = els.map(el => {
      const cs = getComputedStyle(el); let s = '';
      for (const p of SVG_PROPS) { const v = cs.getPropertyValue(p); if (!v || (p === 'transform' && v === 'none')) continue; s += p + ':' + v + ';'; }
      return s;
    });
    els.forEach((el, i) => el.setAttribute('style', css[i]));
    svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    if (!svg.getAttribute('viewBox')) { const b = svg.getBoundingClientRect(); if (b.width && b.height) svg.setAttribute('viewBox', `0 0 ${Math.round(b.width)} ${Math.round(b.height)}`); }
  }

  /* Bloques que no se parten: la portada con el resumen, y cada sección. */
  function bloques(flow) {
    const primera = document.createElement('div'); primera.className = 'pdfx-blk';
    const out = [primera];
    for (const k of [...flow.children]) {
      if (k.querySelector('.refsbox')) continue;                       // sin referencias ni fuentes
      if (!k.classList.contains('sec')) { primera.appendChild(k); continue; }
      const b = document.createElement('div'); b.className = 'pdfx-blk'; b.appendChild(k); out.push(b);
    }
    return out;
  }
  /* Junta en una página los bloques que caben enteros, en orden. */
  function paginar(flow, blks) {
    const paginas = [];
    let cur = null;
    for (const b of blks) {
      flow.replaceChildren(...(cur ? cur.blks : []), b);
      const cap = (cur ? paginas.length - 1 : 0) === 0 ? CAP_1 : CAP_N;
      if (cur && flow.offsetHeight <= cap) { cur.blks.push(b); continue; }
      cur = { blks: [b] }; paginas.push(cur);
    }
    return paginas.map(x => x.blks);
  }

  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fechaTxt = () => new Date().toLocaleDateString('es', { day: 'numeric', month: 'long', year: 'numeric' });
  const wait = ms => new Promise(r => setTimeout(r, ms));

  async function crear(o) {
    const prog = o.onProgreso || (() => { });
    prog('Preparando el documento…');
    await libs();
    const style = document.createElement('style'); style.textContent = CSS;
    const stage = document.createElement('div'); stage.className = 'pdfx-stage';
    const page = document.createElement('div'); page.className = 'pdfx-page';
    const hdr = document.createElement('div'); hdr.className = 'pdfx-hdr';
    const view = document.createElement('div'); view.className = 'pdfx-view';

    const flow = document.createElement('div'); flow.className = 'pdfx-flow';
    const ftr = document.createElement('div'); ftr.className = 'pdfx-ftr';
    view.appendChild(flow); page.append(hdr, view, ftr); stage.appendChild(page);
    /* marco oculto de ancho fijo: así las reglas de pantalla angosta del teléfono no cambian el informe */
    const marco = document.createElement('iframe'); marco.setAttribute('aria-hidden', 'true'); marco.tabIndex = -1;
    marco.style.cssText = `position:fixed;left:-12000px;top:0;width:${PW}px;height:${PH}px;border:0;pointer-events:none`;
    document.body.appendChild(marco);

    try {
      const doc = marco.contentDocument;
      doc.open(); doc.write('<!doctype html><html lang="es"><head><meta charset="utf-8"><base href="' + esc(document.baseURI) + '"></head><body style="margin:0;padding:0"></body></html>'); doc.close();
      for (const a of document.documentElement.attributes) doc.documentElement.setAttribute(a.name, a.value);
      const hojas = [...document.querySelectorAll('style,link[rel="stylesheet"]')].map(n => doc.importNode(n, true));
      const listas = hojas.filter(n => n.tagName === 'LINK').map(n => new Promise(r => { n.onload = n.onerror = r; setTimeout(r, 6000); }));
      hojas.concat(style).forEach(n => doc.head.appendChild(n)); doc.body.appendChild(stage);
      await Promise.all(listas);
      try { await Promise.all(['700 40px "Space Grotesk"', '500 20px "Space Grotesk"', '400 16px Inter', '600 16px Inter'].map(f => doc.fonts.load(f))); } catch (e) { }

      /* copia del resultado, lista para papel: todo abierto, sin botones, sin animaciones */
      const nombre = (o.nombre || '').trim(), fecha = fechaTxt();
      flow.innerHTML = o.res.innerHTML;
      flow.querySelectorAll(FUERA).forEach(n => n.remove());
      flow.querySelectorAll('details').forEach(d => d.setAttribute('open', ''));
      flow.querySelectorAll('.rv').forEach(n => n.classList.add('in'));
      flow.querySelectorAll('button.ibtn').forEach(b => { const s = document.createElement('span'); s.className = 'ipdf'; s.innerHTML = b.innerHTML; b.replaceWith(s); });
      flow.querySelectorAll('[id]').forEach(n => { if (n.id !== 'mapBox') n.removeAttribute('id'); });
      const cover = document.createElement('div'); cover.className = 'pdfx-cover';
      cover.innerHTML = `<img src="../../media/marca/Logos/PeachesLogo.jpeg" alt="" onerror="this.remove()"><div><div class="k">Team Peaches · Rango vocal</div><div class="t">Informe de tu voz</div><div class="m">${nombre ? esc(nombre) + ' · ' : ''}${esc(fecha)}</div></div>`;
      flow.insertBefore(cover, flow.firstChild);
      await Promise.all([...flow.querySelectorAll('img')].map(im => im.complete ? 0 : new Promise(r => { im.onload = im.onerror = r; })));
      flow.querySelectorAll('svg').forEach(inlineSvg);
      await wait(60);

      const pages = paginar(flow, bloques(flow)), N = pages.length;
      if (!N) throw new Error('No hay resultado para guardar.');
      const { jsPDF } = window.jspdf, W = 595.28, H = 841.89;
      const pdf = new jsPDF({ unit: 'pt', format: 'a4', orientation: 'portrait', compress: true });
      pdf.setProperties({ title: 'Rango vocal' + (nombre ? ' · ' + nombre : '') + ' · Team Peaches', subject: 'Resultado de la prueba de voz', author: 'Team Peaches', creator: 'Team Peaches Hub' });

      for (let i = 0; i < N; i++) {
        prog(`Creando página ${i + 1} de ${N}…`);
        const top = i === 0 ? TOP_1 : TOP_HDR, cap = i === 0 ? CAP_1 : CAP_N;
        hdr.style.display = i === 0 ? 'none' : 'flex';
        hdr.innerHTML = `<b>Team Peaches · Rango vocal</b><span>${nombre ? esc(nombre) + ' · ' : ''}${esc(fecha)}</span>`;
        ftr.innerHTML = `<span>Resultado orientativo, no es un diagnóstico.</span><b>Página ${i + 1} de ${N}</b>`;
        flow.replaceChildren(...pages[i]);
        const alto = flow.offsetHeight, k = Math.min(1, cap / alto);
        flow.style.transform = k < 1 ? `scale(${k})` : 'none';
        view.style.top = top + 'px'; view.style.height = Math.min(cap, Math.ceil(alto * k)) + 'px';
        await wait(30);
        const cv = await window.html2canvas(page, { scale: SCALE, backgroundColor: '#180e1d', useCORS: true, logging: false, width: PW, height: PH, windowWidth: PW, windowHeight: PH, scrollX: 0, scrollY: 0 });
        pdf.addImage(cv.toDataURL('image/jpeg', 0.95), 'JPEG', 0, 0, W, H, undefined, 'FAST');
        if (i < N - 1) pdf.addPage('a4', 'portrait');
        cv.width = cv.height = 0;
      }
      prog('Guardando…');
      return pdf.output('blob');
    } finally { marco.remove(); }
  }

  window.VOZ_PDF = { crear };
})();
