"""Prueba de la tarea D. Requiere Playwright con Chromium. Uso: python3 tests/test_sello.py"""
import functools, http.server, pathlib, threading
from playwright.sync_api import sync_playwright

RAIZ = pathlib.Path(__file__).resolve().parents[1] / "modulos" / "competencia"

class Silencio(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Silencio, directory=str(RAIZ)))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f"http://127.0.0.1:{srv.server_port}/demo.html"
ABRIR = "window.ok=false;window.e=TPFinal.escena.crear(lienzo);TPFinal.sello.abrir(e).then(()=>ok=true);1"

with sync_playwright() as p:
    nav = p.chromium.launch()
    for ancho, alto, modo in [(360,640,"no-preference"),(390,844,"no-preference"),(780,390,"no-preference"),
                              (1920,1080,"no-preference"),(390,844,"reduce")]:
        pg = nav.new_page(viewport={"width":ancho,"height":alto}, reduced_motion=modo)
        errores = []
        pg.on("pageerror", lambda e: errores.append(str(e)))
        pg.goto(URL)
        pg.add_style_tag(url="final/sello.css"); pg.add_script_tag(url="final/sello.js")
        pg.evaluate(ABRIR); pg.wait_for_timeout(600)
        for i in range(5):
            # dos clics seguidos: el segundo se ignora
            pg.evaluate("{const b=document.querySelector('.tpf-d-boton');b.click();b.click()}")
            if i < 4:
                assert f"faltan {4-i} " in pg.locator(".tpf-d-boton").get_attribute("aria-label")
                pg.wait_for_timeout(420)
        pg.wait_for_function("ok", timeout=5000)
        assert pg.evaluate("e.sobre.classList.contains('abierto') && e.capas.tapa.style.transform=='rotateX(180deg)' && e.capas.tapa.style.zIndex=='2'")
        # teclado
        pg.evaluate("e.destruir();" + ABRIR); pg.wait_for_timeout(600)
        pg.keyboard.press("Enter"); pg.wait_for_timeout(420); pg.keyboard.press("Space")
        assert "faltan 3 " in pg.locator(".tpf-d-boton").get_attribute("aria-label")
        # cancelación
        pg.evaluate("e.destruir()"); pg.wait_for_timeout(1500)
        assert pg.evaluate("!ok && lienzo.children.length==0")
        assert not errores, errores
        print("OK", ancho, alto, modo)
        pg.close()
    nav.close()
srv.shutdown()
