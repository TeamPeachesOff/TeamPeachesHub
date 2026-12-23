// Arranque de la app: va al final, cuando ya cargó todo lo demás.
(async function restaurarSesion(){
  // 1) ROL PRIMERO (síncrono, sin red ni IndexedDB): se leen las credenciales guardadas y la insignia/botones del rol
  //    aparecen al instante. El servidor lo confirma (o lo corrige) cuando llega la respuesta real.
  // Sesión de miembro: si el navegador vació localStorage, se recupera de la cookie de respaldo.
  const respaldo = leerCookie_("tph_sesion_bak");
  if (respaldo && !localStorage.getItem("tph_session_token")) { localStorage.setItem("tph_session_token", respaldo); localStorage.setItem("tph_session_rol", "miembro"); }
  const tokenGuardado = localStorage.getItem("tph_session_token");
  const rolGuardado = localStorage.getItem("tph_session_rol");
  if (tokenGuardado && (rolGuardado==="staff" || rolGuardado==="miembro")) {
    sessionToken = tokenGuardado;
    if (rolGuardado==="staff") staffPin = tokenGuardado;
  }
  restaurarMemberClave_();
  aplicarUIRol_(rolGuardadoOptimista_());
  // Si localStorage fue vaciado, recupera los datos desde IndexedDB (solo hace trabajo en ese caso).
  await restaurarCacheDesdeIDB_();
  // Enlace de acceso (ver tomarClaveDeEnlace_): si la URL trae #k=..., se valida y se guarda la clave
  // ANTES de la carga inicial, así la persona entra ya como Miembro sin ver ninguna pantalla de clave.
  // Si ya tenía guardada esa misma clave no se hace nada extra (no hay segundo viaje al servidor), y si
  // el enlace es viejo (clave cambiada) NO se toca la clave que ya tuviera guardada.
  const claveEnlace = tomarClaveDeEnlace_();
  let entroPorEnlace = false;
  if (claveEnlace && claveEnlace !== memberPin && !staffPin) {
    const r = await activarModoMiembro(claveEnlace, "Entrando...");
    entroPorEnlace = !!r.ok; // si salió bien, activarModoMiembro ya hizo la carga completa de datos
    if (!r.ok) toast("⚠️ El enlace de acceso no funcionó: " + (r.error || "clave inválida") + " Pide a Staff el enlace actualizado.");
  }
  // 2) VISTA: caché al instante + datos frescos (el rol real queda aplicado por aplicarDatosCargados_).
  if (!entroPorEnlace) await cargarDatos();
  aplicarUIRol_(nivel);
  // 3) ENLACES AL FINAL, en segundo plano y sin pantalla de carga encima de la vista.
  if (nivel === "staff") {
    programarEnlacesStaff_();
    asegurarClaveMiembroDeStaff_();
  } else if (nivel === "publico") {
    // nivel==="publico": nadie tiene sesión de Staff ni clave de Miembro activa -- probablemente
    // porque nunca se enteraron de que existe el Modo Miembro. Aviso pequeño, ver más arriba.
    openModal("avisoMiembroModal");
  }
})();
