/**
 * TeamPeachesHub - Backend (Google Apps Script) v19
 *
 * NOVEDAD v19.1 (v4.86): resolverMedia_ ahora saca el CÓDIGO DE LA CANCIÓN de BandLab a partir de enlaces /post/ y /track/
 *   (el código del /post/ NO es el de la canción) y lo devuelve como embedId para que el Hub use el reproductor oficial.
 *   Nueva función de diagnóstico: probarBandlab(). Después de pegar este archivo: Implementar > Gestionar implementaciones > Editar > Nueva versión.
 *
 * NOVEDAD v19 (Test Vocal v4.71):
 *   - RangosVocales: 9 columnas nuevas que se agregan SOLAS al final (tesitura_real, centro_gravedad_hz, centro_gravedad_nota,
 *     passaggio_1, passaggio_2, subtipo_probable, alpha_ratio_calibrado, eficiencia_promedio, metricas_detalle_json).
 *     Las columnas y los datos anteriores no cambian.
 *   - Analítica: clave nueva "rv_info_tesitura".
 *   - Después de pegar este archivo: Implementar > Gestionar implementaciones > Editar > Nueva versión.
 *
 * NOVEDAD v18:
 *   - Sincronización de formularios: la hoja se elige entre las 4 definidas (CFG_HOJA_*; config.hojaClave) o un link nuevo; la
 *     conexión se puede APAGAR/ENCENDER desde la tarjeta (config.activo; apagada = no se sincroniza); el texto de la columna B
 *     se compara con ≥90 % de parecido (y cada fila solo se asigna a la actividad cuyo texto se parece MÁS, para no mezclar
 *     «Junio» con «Julio»).
 *   - resolverMedia (BandLab): consulta las 3 rutas de su API a la vez y devuelve {existe:true|false} cuando no hay archivo, para
 *     que el reproductor decida entre cargar su reproductor o mostrar «Abrir». Smule ya no se intenta desde la página.
 *   - Se conservan descargarMedia y el resolverMedia_ de la versión que ya tenías funcionando.
 *
 * NOVEDAD v17 (sesión del reproductor móvil + sincronización de formularios):
 *   - CONFIG_ENLACES: 4 claves nuevas CFG_HOJA_ENTREGA_{OFICIAL|SEMANAL}_{CANTO|DOBLAJE}_LINK = hoja de respuestas ligada a cada
 *     formulario ancla (editables desde Staff > Editar Enlaces). Después de pegar este archivo: Implementar > Nueva versión.
 *   - resolverMedia_: ahora también acepta bandlab.link, prueba primero la API pública de BandLab y reconoce el stream
 *     twitter:player:stream de Smule (incluido su tipo MIME). Solo guarda medios encontrados y usa una caché corta.
 *   - Acción protegida "sincronizarEntregasForm" ({idActividad?, hoja?, texto?}): lee la hoja de respuestas del formulario, toma las
 *     filas cuya COLUMNA B sea el texto de la actividad y AGREGA a Entregas solo las que aún no existen (nunca borra ni edita).
 *     La configuración (hoja + texto) vive en Actividades.botonesPersonalizados como {"sync":true,"hoja":"...","texto":"..."}.
 *     Si no hay hoja propia, usa la ligada al formulario (linkForms) vía CFG_HOJA_*. Funciona aunque la hoja NO sea pública
 *     (el script entra con tu cuenta).
 *   - Para que se actualice solo sin que nadie de Staff tenga la página abierta: ejecuta UNA vez instalarSincronizacionEntregas()
 *     (crea un disparador cada 10 min). Autoriza los permisos de hojas de cálculo si te los pide.
 * Propiedades del script necesarias: GITHUB_TOKEN, WEBHOOK_CUMPLEANOS, WEBHOOK_RECORDATORIOS, WEBHOOK_SEGURIDAD
 * Si ves errores de UrlFetchApp sin permiso: corre autorizarTodo() UNA VEZ manualmente.
 *
 * NOVEDAD (Actualizar VIP de Smule): nueva acción protegida "importarVip" ({perfiles:[{handle,account_id,is_vip,pic_url}],
 *   actualizarFoto}). Cruza cada perfil con Miembros.usuarioSmule (sin distinguir mayúsculas) y escribe en Miembros las
 *   columnas esVip (TRUE/FALSE), smuleId y vipRevisado. Las columnas se CREAN SOLAS si no existen. Nunca marca "no VIP"
 *   si el perfil no trae is_vip. Con actualizarFoto=true también guarda pic_url (solo https) en avatarUrl.
 *
 * NOVEDAD (Historial de castigos): hoja nueva "HistorialCastigos" (se crea SOLA la primera vez que se
 * necesita: carga de Staff, registrar/borrar un castigo o correr la migración). Columnas:
 * id | idMiembro | tipo (falta|strike|permanente) | motivo | fecha | auto | registradoPor.
 * - addFalta / addFaltasMultiples / addStrike / addStrikePermanente reciben "motivo" y escriben una
 *   fila por castigo, además de actualizar los contadores igual que siempre. Cuando se llega a
 *   FALTAS_PARA_STRIKE_ faltas se escribe además un strike automático (auto=TRUE).
 * - doGet manda "historialCastigos" SOLO a Staff. Nueva acción protegida "deleteHistorialCastigos"
 *   ({ids}): borra los registros, resta 1 al contador según el tipo (sin bajar de 0) y guarda copia en Papelera.
 *   Si se borra una falta y el miembro tenía las faltas convertidas en un strike automático (faltas=0), se
 *   revierte: strike -1, se borra la fila del strike automático y faltas queda en 3.
 * - migrarCastigosExistentes(): EJECUTAR A MANO UNA VEZ desde el editor (idempotente, no toca Miembros).
 *
 * NOVEDAD (modo "sin registro"): el front-end puede mandar notrack=1 (en el GET de doGet) o
 * notrack:true (en el body de doPost) cuando la persona activó el modo "sin registro" en su
 * dispositivo (5 toques al logo). Con ese aviso, doGet NO anota la carga de página (ni en la
 * analítica anónima ni en el log de Staff) y doPost NO anota la acción en la analítica anónima.
 * Las acciones de escritura de Staff SÍ se siguen anotando en AnalyticsStaff (es un log de
 * auditoría: sirve para saber quién hizo qué). No cambia nada de seguridad ni de permisos.
 *
 * NOVEDAD v24 (Chambeadores por periodos, reemplaza la temporada única de v22/v23):
 * - Se elimina la property TEMPORADA_CHAMBEADORES_INICIO y la acción "reiniciarTemporadaChambeadores"
 *   (un solo corte manual que se movía hacia adelante). En su lugar, Staff define tantos periodos
 *   como quiera (nombre + fecha inicio + fecha fin) en la hoja nueva "Periodos" (se crea sola).
 * - Nuevas acciones protegidas "agregarPeriodo" ({data:{id,nombre,fechaInicio,fechaFin}}) y
 *   "eliminarPeriodo" ({id}) — no borran ninguna Entrega, solo el periodo.
 * - doGet manda ahora "periodos" (array) en vez de "temporadaChambeadoresInicio". El front-end
 *   arma el Top de cada periodo contando las Entregas cuya Actividad (idActividad) tenga su
 *   fechaFin (fecha de entrega de esa actividad) dentro del rango del periodo elegido -- si la
 *   actividad ya no existe o no tiene fechaFin, se usa la "fecha" de la Entrega (fecha de envío)
 *   como respaldo. "General" (fijo, no es un periodo real) cuenta todo el historial.
 *
 * NOVEDAD v22 (Entregas ligadas a un miembro real + Pasar Lista + Chambeadores del año):
 * - Entregas gana 3 columnas nuevas en la hoja (encabezados EXACTOS, agregalos vos a mano en la
 *   hoja "Entregas" antes de usar esto — igual que se pidió para "strikesPermanentes" en v12):
 *     · idMiembro  -> texto con 0, 1 o varios ids de Miembros separados por coma (soporta
 *                     solo/dúo/trío/grupal sin límite). Vacío = todavía sin asignar.
 *     · categoria  -> "canto" o "doblaje", copiada de la actividad al momento de guardar la
 *                     entrega (así el Top de Chambeadores no depende de que la actividad siga
 *                     existiendo).
 *     · fecha      -> se llena SOLA al crear la entrega (addEntrega/importarEntregas), nunca la
 *                     manda el cliente. Es la que usa "Chambeadores del año" para contar solo
 *                     desde el último reinicio de temporada.
 *   sheetToObjects() ya manda cualquier columna que exista (igual que pasó con Mundo Peaches en
 *   v13), así que en cuanto agregues las 3 columnas, viajan solas en el array "entregas" del
 *   doGet de siempre — no hace falta tocar esa parte.
 * - Nueva acción protegida "asignarEntregas": guarda de una sola pasada el idMiembro de una o
 *   varias entregas (se usa tanto para el botón "👤 Asignar" manual del front, como para
 *   "⚡ Asignar automáticamente", que puede mandar decenas de filas juntas).
 * - Nueva acción protegida "reiniciarTemporadaChambeadores": mueve hacia adelante la fecha de
 *   corte que usa el Top de Chambeadores (ScriptProperty TEMPORADA_CHAMBEADORES_INICIO). Es un
 *   botón manual (vos decidís cuándo), y NO borra ninguna entrega — el historial completo sigue
 *   intacto en Sheets, solo cambia desde cuándo se cuenta el top.
 * - doGet manda ahora "temporadaChambeadoresInicio" (la fecha de corte actual, o "" si nunca se
 *   reinició) para que el front pueda calcular el top sin pedir nada aparte.
 * NOTA: antes de desplegar esta versión, agregá a mano en la hoja "Entregas" las 3 columnas
 * nuevas descritas arriba (idMiembro | categoria | fecha), con esos encabezados EXACTOS.
 *
 * NOVEDAD v21 (Miembro vuelve a ser PIN compartido; Staff se queda 100% en Google):
 * - v20 había migrado TAMBIÉN el nivel "miembro" a Google. Se revierte solo esa parte: "miembro"
 *   no entrega ningún dato sensible (nada que Staff sí entrega: teléfonos, links privados,
 *   escritura), así que no se justifica exigir cuenta de Google ahí. Vuelve PIN_MIEMBROS
 *   ("Pricha", la clave de siempre), validado por la acción "validarClaveMiembro" y mandado en
 *   cada doGet como ?clave= — con el mismo bloqueo real por fuerza bruta que ya tenía desde v17
 *   (ver estaBloqueadoMiembro_/registrarIntentoMiembroFallido_), porque acá SÍ es un secreto
 *   adivinable. Staff sigue exactamente igual que en v20: 100% Google, sin PIN, ver abajo.
 *
 * NOVEDAD v20 (Login con Google para Staff, reemplaza el PIN de Staff):
 * - Se elimina PIN_STAFF (secreto fijo compartido, sin trazabilidad). Ahora cada persona de staff
 *   inicia sesión con su cuenta real de Google (Google Identity Services en el front-end). El
 *   backend valida el token contra los servidores de Google (verificarTokenGoogle_), busca el
 *   email en la hoja nueva "AccesoAutorizado" para confirmar que es staff (obtenerRolPorEmail_),
 *   y emite un token de sesión propio (crearSesion_/validarSesion_, vía CacheService, 6h de vida)
 *   que el front-end manda en cada request en vez de cualquier PIN.
 * - Administrar accesos de Staff ahora es editar filas en "AccesoAutorizado" (email/rol/nombre/
 *   activo), sin tocar código ni avisarle una clave nueva a todo el equipo. Para el primer
 *   acceso, correr manualmente agregarAccesoInicial("tu-correo@gmail.com", "staff") una vez desde
 *   el editor.
 * - La acción vieja "validarPin" (de Staff) y su bloqueo por fuerza bruta (LIMITE_INTENTOS_STAFF)
 *   se eliminan: ya no aplican para Staff, un token de Google no se puede adivinar. Se deja un
 *   bloqueo liviano nuevo (LIMITE_INTENTOS_LOGIN) solo contra abuso del endpoint, no contra
 *   fuerza bruta de credenciales.
 * - IntentosFallidos ahora registra intentos de login de Staff rechazados (token inválido o
 *   cuenta no autorizada) con el EMAIL REAL verificado por Google, en vez del IP/ubicación que
 *   mandaba el cliente (ese dato siempre fue autoreportado por el navegador y, por lo tanto,
 *   falsificable). Los intentos fallidos del PIN de Miembro (v21) se registran aparte, ver arriba.
 *
 * NOVEDAD v18 (Historial completo de intentos fallidos):
 * - Analytics solo guardaba el ÚLTIMO intento fallido por tipo (se sobreescribía cada vez), así
 *   que no se podía ver el PATRÓN de un ataque (ráfagas, valores repetidos, etc.). Ahora hay una
 *   hoja nueva "IntentosFallidos" (se crea sola) que guarda UNA FILA POR CADA intento fallido:
 *   Timestamp, Tipo (staff/miembros), ValorIntentado, IP, Ubicacion.
 * - Nueva acción protegida "obtenerIntentosFallidos": devuelve los últimos N (por defecto 200,
 *   tope 500) intentos, más reciente primero, para el botón "🕵️ Ver Intentos Fallidos" del Panel de
 *   Staff.
 *
 * NOVEDAD v17 (Seguridad de acceso — bloqueo real + rastreo de intentos):
 * - FIX CRÍTICO: doGet aceptaba ?clave= directo sin contar ni bloquear NADA (el único candado
 *   real vivía en doPost/"validarPin"). Eso dejaba un atajo para saltarse por completo el
 *   límite de intentos con requests directos a la URL. Ahora doGet comparte el mismo bloqueo
 *   que doPost.
 * - Se reemplaza el viejo contador "avisa a los 20 y se resetea" (que NUNCA rechazaba nada) por
 *   un bloqueo real con CacheService: a los LIMITE_INTENTOS_STAFF/MIEMBROS intentos fallidos en
 *   una ventana de 15 min, se activa un bloqueo de DURACION_BLOQUEO_SEGUNDOS donde NINGÚN intento
 *   pasa, ni siquiera uno con la clave correcta.
 * - "validarClaveMiembro" (acceso Miembros) no tenía NINGÚN límite del lado del servidor antes de
 *   esto — solo el candado (saltable) del front-end. Ahora tiene el mismo bloqueo que Staff.
 * - La hoja Analytics gana 3 columnas nuevas (se migran solas, sin tocar datos viejos):
 *   UltimaIP, UltimaUbicacion, UltimoValorIntentado — SOLO se llenan en las filas
 *   "validarPin_invalido" y "validarClaveMiembro_invalido" (intentos fallidos). El resto de la
 *   analítica sigue 100% anónima, sin cambios. La IP/ubicación las manda el front-end (ver
 *   obtenerIPUbicacion() en index.html), Apps Script no la expone directamente en doGet/doPost.
 *
 * NOVEDAD v16 (Analítica de interacciones de UI):
 * - Nueva acción pública "trackUI" (no exige PIN): recibe {clave}, y si esa clave está en la lista
 *   blanca CLAVES_INTERACCION_UI, le suma 1 en la hoja Analytics — igual de anónimo que v15, solo
 *   que ahora también cubre interacciones puramente de front-end que antes no pasaban por el
 *   backend (abrir una tarjeta de miembro, tocar Smule/BandLab/Discord/WhatsApp, abrir el globo,
 *   usar la búsqueda, tocar Entregar/Unirse/Script/botón personalizado, ver el Anuario, tocar una
 *   red social). Cualquier clave que NO esté en la lista blanca se ignora en silencio.
 *
 * NOVEDAD v15 (Analítica de uso, 100% anónima):
 * - Nueva hoja "Analytics" (se crea sola si no existe): UNA fila por acción, con su contador total
 *   y la fecha/hora del último uso. No guarda quién la usó, ni PIN, ni IP, ni dispositivo — nada
 *   identificable, a propósito.
 * - registrarUso_(accion) se llama en cada doGet (como "cargarPagina_staff/miembro/publico") y en
 *   cada doPost ya validado (nunca en un intento de PIN fallido), así el contador refleja uso real.
 * - Nueva acción protegida "obtenerAnalitica": devuelve la tabla completa ordenada de más a menos
 *   usada, para el botón "📊 Ver Analítica" del Panel de Staff.
 * - Si registrarUso_ falla por lo que sea (cuota, hoja protegida, etc.) nunca rompe la acción real:
 *   el error se traga silenciosamente y la app sigue funcionando normal.
 *
 * NOVEDAD (este parche): Analítica de Staff separada y NO anónima.
 * - "Analytics" (la de siempre) ahora SOLO cuenta acciones de gente que NO tiene sesión de Staff
 *   activa (miembro/público) — sigue 100% anónima, igual que antes, pero ya no se mezcla con lo
 *   que hace el equipo de Staff administrando la app.
 * - Nueva hoja "AnalyticsStaff" (se crea sola): UNA FILA POR CADA acción hecha por alguien con
 *   sesión de Staff válida, con su email real (verificado por Google) y el momento exacto — a
 *   propósito NO es anónima, es justo lo contrario: sirve para ver el detalle de qué hizo cada
 *   persona de Staff. Nueva acción protegida "obtenerAnaliticaStaff" (con filtro opcional por
 *   email) para el botón nuevo "👤 Analítica de Staff" del Panel de Staff.
 * - Esto aplica tanto a las acciones normales de escritura (que ya eran staff-only en la
 *   práctica) como a "cargarPagina" (doGet) y "trackUI" (clics de UI): antes SIEMPRE se anotaban
 *   en la hoja anónima general sin importar quién las hiciera, así que el uso diario de Staff
 *   administrando la app "manchaba" (inflaba) las estadísticas pensadas para reflejar el uso del
 *   resto del equipo. Ahora se detecta la sesión de Staff (si existe, vía el token que el
 *   front-end ya manda en CADA request) y se separa automáticamente.
 *
 * NOVEDAD v13 (Mundo Peaches):
 * - Nuevo módulo de geolocalización por prefijo telefónico (PREFIJOS_TELEFONO + resolverUbicacionPorTelefono).
 *   Empareja el número de cada miembro contra prefijos de 1 a 5 dígitos (de más específico a menos
 *   específico: primero código de área/ciudad, y si no hay coincidencia, cae al código de país) y
 *   devuelve {ciudad, lat, lng}.
 * - Nueva acción "actualizarMapaMundo": recorre Miembros, resuelve ubicación de cada quien tenga
 *   teléfono, y GUARDA el resultado cacheado en las columnas ciudadResuelta/lat/lng de la hoja
 *   (así la PWA nunca tiene que volver a calcular esto en el navegador). Si dos o más miembros caen
 *   en el mismo punto exacto, se les aplica un jitter aleatorio de ±0.05 en lat/lng para que sus
 *   fotos no se sobrepongan en el globo.
 * - doGet NO necesitó cambios: sheetToObjects() ya manda cualquier columna que exista en la hoja,
 *   así que ciudadResuelta/lat/lng viajan solas en cuanto existan y tengan datos, dentro del mismo
 *   array "miembros" de siempre (que ya solo se manda completo con nivel staff/miembro, igual que
 *   el teléfono — Mundo Peaches no abre ninguna puerta de privacidad nueva, usa la misma que ya
 *   protege el teléfono hoy).
 *
 * NOVEDAD v12:
 * - El Anuario ya NO vive mezclado dentro de la hoja Actividades (columna esAnuario, que se elimina).
 *   Ahora tiene su propia hoja "Anuario" (columnas: id, titulo, imagenUrl, categoria, fechaInicio,
 *   fechaFin, ganadorCanto, ganadorDoblaje, mencionesHonorificas). addToAnuario() escribe ahí, y
 *   doGet manda un array nuevo "anuario" (igual que "entregas": completo, sin PIN). Se agregan las
 *   acciones "editAnuario" y "deleteAnuario" para editar/borrar tarjetas ya no vía editActividad/
 *   deleteActividad, sino directo sobre la hoja nueva.
 * - Fix del bug "la columna inicial del intervalo es muy pequeña" en Strikes Permanentes:
 *   addStrikePermanente() ahora valida que exista la columna "strikesPermanentes" en Miembros antes
 *   de usar getRange(); si no existe, devuelve un error claro en vez de tronar.
 * - limpiarNombresBD() ahora también limpia usuarioSmule/usuarioBandlab en Miembros (quita @ y
 *   enlaces completos que hayan quedado pegados, dejando solo el username puro), igual que ya
 *   hacía el front-end al guardar. Así, esas columnas quedan siempre solo con el username limpio,
 *   y los enlaces (https://www.smule.com/... o https://www.bandlab.com/...) se siguen armando al
 *   vuelo en la página, nunca se guardan armados en la base de datos.
 * NOVEDAD v11:
 * - Se agrega el módulo de Enlaces Configurables (CONFIG_ENLACES): 7 enlaces del sitio (Regalito,
 *   Anuario público, Cronograma, Editar Anuario, Editar Info, Sheets, GitHub) ahora viven en
 *   ScriptProperties en vez de estar escritos fijos en el HTML. Los 2 marcados "publica:true"
 *   (Regalito y Anuario público) se mandan en CADA doGet, sin PIN. Los otros 5 (privados) solo
 *   se entregan mediante la acción "obtenerEnlacesStaff", que exige el PIN de Staff igual que
 *   cualquier otra acción no listada en ACCIONES_PUBLICAS. Se agrega también "guardarEnlacesStaff"
 *   para editarlos desde el panel de staff sin tocar código.
 * NOVEDAD v10 (correcciones):
 * - Entregas ahora guarda también "tituloActividad" (además de idActividad), para identificarlas
 *   fácil desde Sheets sin tener que buscar el id en Actividades.
 * - Corregido el link de los adjuntos del Buzón: "imagenes/Archivos Adjuntos" tiene un espacio, y
 *   el link no se estaba codificando, así que se cortaba ahí apenas se pegaba en cualquier lado.
 * NOVEDAD v9 (Fase 3 y 4 + correcciones):
 * - Modo Miembros: clave "Pricha" (PIN_MIEMBROS) da acceso de LECTURA completa (actividades sin filtrar +
 *   tab Miembros completa), sin poder editar/borrar nada (eso lo sigue filtrando el front-end).
 * - doGet ahora manda un campo "nivel" ("staff" | "miembro" | "publico") para que el front sepa qué mostrar.
 * - Papelera: antes de borrar una actividad, miembro o entrega, se guarda una copia en la hoja Papelera.
 * - Buzón de Quejas/Recomendaciones y Reportar Error: acciones públicas (sin PIN), guardan en sus propias
 *   hojas y avisan por WEBHOOK_SEGURIDAD.
 * - Los adjuntos del Buzón se suben a GitHub en la carpeta imagenes/Archivos Adjuntos.
 * - Se corrige streamHora: ahora sheetToObjects la devuelve siempre como texto "HH:mm" limpio (usando el
 *   timezone real del proyecto), en vez de mandar un Date crudo que el front tenía que adivinar cómo revertir.
 */

// ============ LOGIN CON GOOGLE (v20) — reemplaza el sistema de PIN ============
const GOOGLE_CLIENT_ID = "978178675063-4f3t729ih4rp832ka4vmf41bmv4vorhc.apps.googleusercontent.com"; // Google Cloud Console > Credenciales
const SHEET_ACCESO = "AccesoAutorizado"; // columnas: email | rol | nombre | activo. Solo rol "staff" tiene efecto (ver obtenerRolPorEmail_)
const DURACION_SESION_SEGUNDOS = 21600; // 6 horas — tope real de CacheService en Apps Script

// ============ ACCESO DE MIEMBRO — CONTRASEÑA COMPARTIDA (v21) ============
const PIN_MIEMBROS = "Pricha";

// ============ ENLACE DE ACCESO PARA MIEMBROS: TOKEN APARTE DEL PIN ============
// El enlace que se comparte en el canal privado (https://tu-pagina/#k=TOKEN) ya NO lleva el PIN
// "Pricha", sino un TOKEN largo y aleatorio que solo existe en las Propiedades del script (nunca en
// este archivo ni en GitHub). doGet y validarClaveMiembro aceptan cualquiera de los dos:
//   - el PIN, para quien prefiera escribirlo a mano (sigue funcionando igual que siempre), o
//   - el token, que es el que viaja en el enlace (impredecible: no se puede adivinar).
// Ventajas: el enlace no revela el PIN; el token se puede cambiar o anular cuando quieras SIN tocar el
// PIN (ver generarTokenEnlaceMiembros y revocarTokenEnlaceMiembros, se ejecutan a mano desde el editor).
// OJO: los comentarios de v21 arriba mencionan un bloqueo por fuerza bruta (estaBloqueadoMiembro_),
// pero esa función NO existe en este archivo: los intentos fallidos solo se registran en la hoja, nunca
// se bloquea a nadie. Un PIN corto como "Pricha" se puede adivinar sin límite; el token largo no.
const LARGO_MIN_TOKEN_ENLACE = 32; // por seguridad, un token más corto que esto se ignora
function tokenEnlaceMiembros_() {
  return configProps_().TOKEN_ENLACE_MIEMBROS || "";
}
function claveMiembroValida_(clave) {
  if (!clave) return false;
  if (clave === PIN_MIEMBROS) return !pinFrenado_();
  const token = tokenEnlaceMiembros_();
  return token.length >= LARGO_MIN_TOKEN_ENLACE && clave === token;
}
// Apps Script no conoce la IP, así que el freno es general: 20 fallos en 10 minutos pausan SOLO la clave corta.
const PIN_MAX_FALLOS = 20;
function pinFrenado_() { return Number(CacheService.getScriptCache().get("pin_fallos") || 0) >= PIN_MAX_FALLOS; }
function contarFalloPin_() {
  const c = CacheService.getScriptCache();
  c.put("pin_fallos", String(Number(c.get("pin_fallos") || 0) + 1), 600);
}
// EJECUTAR A MANO desde el editor de Apps Script (elegir esta función arriba y darle a "Ejecutar").
// Crea un token nuevo, lo guarda y deja el enlace listo en el registro de ejecución. Si ya había uno,
// lo reemplaza: los enlaces anteriores dejan de funcionar (y quien haya entrado con el token viejo
// tendrá que volver a abrir el enlace nuevo una vez).
function generarTokenEnlaceMiembros() {
  const token = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ""); // 64 caracteres, sin símbolos raros
  PropertiesService.getScriptProperties().setProperty("TOKEN_ENLACE_MIEMBROS", token);
  Logger.log("✅ Token guardado. Enlace para miembros (cambia TU-PAGINA por la URL de tu página):\n\nhttps://TU-PAGINA/#k=" + token + "\n\nCompártelo SOLO en un canal privado de miembros. Los enlaces anteriores ya no funcionan.");
}
// EJECUTAR A MANO: anula el token actual (todos los enlaces con token dejan de funcionar; el PIN sigue igual).
function revocarTokenEnlaceMiembros() {
  PropertiesService.getScriptProperties().deleteProperty("TOKEN_ENLACE_MIEMBROS");
  Logger.log("✅ Token anulado. Los enlaces con token ya no funcionan. El PIN sigue funcionando.");
}
const SHEET_ACTIVIDADES = "Actividades";
const SHEET_ENTREGAS = "Entregas";
const SHEET_MIEMBROS = "Miembros";
const SHEET_BOTE = "Bote"; // papelera de miembros: mismas columnas que Miembros + fechaBote. Se crea SOLA al mandar al primer miembro
const SHEET_IMPORTAR = "Importar";
const SHEET_PAPELERA = "Papelera";
const SHEET_REPORTES = "Reportes";
const SHEET_QUEJAS = "Quejas";
const SHEET_ANUARIO = "Anuario";
const SHEET_PERIODOS = "Periodos"; // columnas: id | nombre | fechaInicio | fechaFin -- periodos de Chambeadores (v24), reemplaza la temporada única manual de v22/v23
const SHEET_HISTORIAL = "HistorialCastigos"; // columnas: id | idMiembro | tipo | motivo | fecha | auto | registradoPor -- se crea SOLA
const SHEET_ANALYTICS = "Analytics";
const SHEET_ANALYTICS_STAFF = "AnalyticsStaff";
const SHEET_INTENTOS_FALLIDOS = "IntentosFallidos";
const SHEET_RANGOS_VOCALES = "RangosVocales"; // Herramientas > Rango vocal: una fila por prueba terminada. Se crea SOLA con el primer registro
const GITHUB_OWNER = "TeamPeachesOff";
const GITHUB_REPO = "TeamPeachesHub";
const GITHUB_BRANCH = "main";
// ============ SEGURIDAD DE ACCESO (v20) ============
const LIMITE_INTENTOS_LOGIN = 15;
const DURACION_BLOQUEO_LOGIN_SEGUNDOS = 300; // 5 minutos
// ============ OPTIMIZACIÓN: CACHE DE LECTURA (v14) ============
const CACHE_TTL_SEGUNDOS = 60; // antes 20. Las escrituras de la app invalidan solo la hoja que tocan (ver invalidarHojas_)
// Acciones que cualquiera puede llamar sin sesión de staff (login con Google, la clave de
// Miembro, envíos del Buzón de Quejas, Reportes de error, la subida de sus adjuntos, y
// analítica anónima de UI).
const ACCIONES_PUBLICAS = ["loginGoogle", "logout", "validarClaveMiembro", "addQueja", "addReporte", "registrarRangoVocal", "uploadAdjunto", "trackUI", "resolverMedia", "descargarMedia", "leerJoins", "guardarJoins", "editarMisRedes", "miRangoVocal", "pendientes"];

// Lista blanca de interacciones de UI que se pueden loguear vía la acción pública "trackUI".
const CLAVES_INTERACCION_UI = [
  "abrirTarjetaMiembro", "irASmule", "irABandlab", "copiarDiscord", "irAWhatsapp",
  "abrirGlobo", "interaccionMapa",
  "buscarMiembros", "buscarMundo",
  "irAEntregar", "irAUnirse", "irAScript", "botonPersonalizado",
  "verAnuario",
  "redSocial_web", "redSocial_youtube", "redSocial_instagram", "redSocial_tiktok", "redSocial_smuleGrupo",
  "irAInstagram", "redSocial_minecraft", "minecraft_bedrock", "minecraft_java",
  "drawer_herramientas", "modulo_competencia",
  "herr_rango_vocal", "herr_medidor_nota", "herr_piano_vocal", "herr_analizar_notas", "herr_y2mate", "herr_smule_downloader",
  "herr_sownloader", "herr_vocal_remover", "herr_x_minus", "herr_artcraft", "herr_file_converter", "herr_audio_texto",
  "comp_nuevo", "comp_siguiente", "comp_cerrar", "comp_reabrir", "comp_llave", "comp_posiciones", "comp_actividad", "comp_temas",
  "comp_admin", "comp_ayuda", "comp_respaldo", "comp_restaurar", "comp_sorteo",
  // Rango vocal (v4.48)
  "rv_empezar_prueba", "rv_analizar_cancion", "rv_cancion_ejemplo", "rv_cancion_posicion", "rv_cancion_importar",
  "rv_genero", "rv_cambiar_genero", "rv_grabar", "rv_sirena_grabar", "rv_cancelar_grabacion",
  "rv_subir_audio", "rv_elegir_toma", "rv_historial", "rv_otro_parrafo", "rv_listo_paso",
  "rv_abrir_paso", "rv_continuar", "rv_borrar", "rv_voz_ejemplo", "rv_ver_resultado_ajeno",
  "rv_ejemplo_tenor", "rv_ejemplo_tenor_frio", "rv_ejemplo_baritono", "rv_ejemplo_bar_m2", "rv_ejemplo_bajobar", "rv_ejemplo_bajo", "rv_ejemplo_soprano", "rv_ejemplo_sop_frio", "rv_ejemplo_mezzo", "rv_ejemplo_contralto",
  "rv_notacion", "rv_ayuda", "rv_mapa_registro", "rv_mapa_todas", "rv_compartir",
  "rv_info_tesitura", "rv_info_pecho", "rv_info_mixta", "rv_info_cabeza", "rv_info_silbido", "rv_info_fry", "rv_info_falsete", "rv_info_cerrar",
  "rv_mic_reintentar", "mn_mic_reintentar", "rv_info_subtipo", "rv_info_passaggio", "rv_ver_referencias",
  "rv_ver_tabla_ref", "rv_ver_fach", "rv_reproducir", "rv_buscar_audio", "rv_volumen", "rv_descargar_mp3",
  "rv_velocidad", "rv_menu_audio", "rv_volver", "rv_cerrar", "rv_exportar_depuracion",
  // Calentamiento guiado (v4.51)
  "rv_calentamiento_empezar", "rv_calentamiento_completo", "rv_calentamiento_saltar", "rv_calentamiento_saltar_resto", "rv_calentamiento_pausar", "rv_calentamiento_continuar"
];
// ============ ANALÍTICA DE USO (v15) — 100% ANÓNIMA (solo miembro/público, ver nota arriba) ============
// PERF: antes CADA carga de página y CADA acción leía la hoja y escribía celdas sueltas (cientos de ms por request).
// Ahora los contadores se acumulan en CacheService y se vuelcan a la hoja de una sola vez (1 lectura + 1-2 escrituras)
// cada USO_VOLCAR_CADA eventos o USO_VOLCAR_SEG segundos. Se vuelca también al abrir "Ver Analítica".
// Si el caché se pierde (muy raro) se pierden solo los últimos contadores pendientes; nada más.
// (candado de DOCUMENTO: independiente del candado de script del torneo, así un guardado del torneo no frena un guardado de admin)
const USO_VOLCAR_CADA = 15, USO_VOLCAR_SEG = 120;
function registrarUso_(accion, extra) {
  try {
    if (extra) { registrarUsoDirecto_(accion, extra); return; }
    const cache = CacheService.getScriptCache();
    const lock = (LockService.getDocumentLock() || LockService.getScriptLock());
    if (!lock.tryLock(1500)) { registrarUsoDirecto_(accion, null); return; }
    try {
      const m = cache.getAll(["uso_buf", "uso_t0"]);
      let buf = {}; try { buf = m.uso_buf ? JSON.parse(m.uso_buf) : {}; } catch (e) { buf = {}; }
      buf[accion] = (buf[accion] || 0) + 1;
      const t0 = Number(m.uso_t0) || Date.now();
      const total = Object.keys(buf).reduce((n, k) => n + buf[k], 0);
      if (total >= USO_VOLCAR_CADA || Date.now() - t0 > USO_VOLCAR_SEG * 1000) {
        cache.removeAll(["uso_buf", "uso_t0"]);
        volcarUsoLote_(buf);
      } else {
        cache.putAll({ uso_buf: JSON.stringify(buf), uso_t0: String(t0) }, 21600);
      }
    } finally { lock.releaseLock(); }
  } catch (e) { /* el log de analítica NUNCA debe romper la app real. */ }
}
function vaciarUsoPendiente_() {
  try {
    const cache = CacheService.getScriptCache();
    const lock = (LockService.getDocumentLock() || LockService.getScriptLock());
    lock.waitLock(5000);
    try {
      const raw = cache.get("uso_buf");
      cache.removeAll(["uso_buf", "uso_t0"]);
      if (raw) volcarUsoLote_(JSON.parse(raw));
    } finally { lock.releaseLock(); }
  } catch (e) {}
}
function hojaAnalytics_() {
  const ss = ss_();
  let sheet = ss.getSheetByName(SHEET_ANALYTICS);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_ANALYTICS);
    sheet.appendRow(["Accion", "Total", "UltimoUso", "UltimaIP", "UltimaUbicacion", "UltimoValorIntentado"]);
    sheet.setFrozenRows(1);
  } else if (sheet.getLastColumn() < 6) {
    sheet.getRange(1, 4, 1, 3).setValues([["UltimaIP", "UltimaUbicacion", "UltimoValorIntentado"]]);
  }
  return sheet;
}
function volcarUsoLote_(contadores) {
  const acciones = Object.keys(contadores);
  if (!acciones.length) return;
  const sheet = hojaAnalytics_();
  const ahora = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "dd/MM/yyyy HH:mm");
  const lastRow = sheet.getLastRow();
  const pendientes = Object.assign({}, contadores);
  if (lastRow >= 2) {
    const rango = sheet.getRange(2, 1, lastRow - 1, 3);
    const vals = rango.getValues();
    let toco = false;
    for (let i = 0; i < vals.length; i++) {
      const a = vals[i][0];
      if (pendientes[a] !== undefined) {
        vals[i][1] = (Number(vals[i][1]) || 0) + pendientes[a];
        vals[i][2] = ahora;
        delete pendientes[a];
        toco = true;
      }
    }
    if (toco) rango.setValues(vals);
  }
  const nuevas = Object.keys(pendientes).map(a => [a, pendientes[a], ahora, "", "", ""]);
  if (nuevas.length) sheet.getRange(sheet.getLastRow() + 1, 1, nuevas.length, 6).setValues(nuevas);
}
// Camino directo (con IP/valor intentado, o si no se pudo tomar el candado): igual que antes pero con menos llamadas.
function registrarUsoDirecto_(accion, extra) {
  try {
    const sheet = hojaAnalytics_();
    const lastRow = sheet.getLastRow();
    const ahora = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "dd/MM/yyyy HH:mm");
    const colsExtra = [extra ? (extra.ip || "") : "", extra ? (extra.ubicacion || "") : "", extra ? (extra.valorIntentado || "") : ""];
    if (lastRow >= 2) {
      const vals = sheet.getRange(2, 1, lastRow - 1, 2).getValues();
      for (let i = 0; i < vals.length; i++) {
        if (vals[i][0] === accion) {
          const total = (Number(vals[i][1]) || 0) + 1;
          if (extra) sheet.getRange(i + 2, 2, 1, 5).setValues([[total, ahora, colsExtra[0], colsExtra[1], colsExtra[2]]]);
          else sheet.getRange(i + 2, 2, 1, 2).setValues([[total, ahora]]);
          return;
        }
      }
    }
    sheet.appendRow([accion, 1, ahora].concat(extra ? colsExtra : []));
  } catch (e) {}
}
function obtenerAnalitica() {
  vaciarUsoPendiente_();
  const sheet = ss_().getSheetByName(SHEET_ANALYTICS);
  if (!sheet || sheet.getLastRow() < 2) return { ok: true, datos: [] };
  const cols = Math.min(6, Math.max(3, sheet.getLastColumn()));
  const valores = sheet.getRange(2, 1, sheet.getLastRow() - 1, cols).getValues();
  const datos = valores
    .filter(fila => fila[0])
    .map(fila => ({
      accion: fila[0], total: Number(fila[1]) || 0, ultimoUso: fila[2],
      ultimaIP: fila[3] || "", ultimaUbicacion: fila[4] || "", ultimoValorIntentado: fila[5] || ""
    }))
    .sort((a, b) => b.total - a.total);
  return { ok: true, datos: datos };
}

// ============ ANALÍTICA DE STAFF (identificada, NO anónima) — NUEVO ============
// A diferencia de registrarUso_/obtenerAnalitica (100% anónimo, pensado para medir el uso real
// de miembros/público), esto es un LOG completo: una fila por CADA acción de alguien con sesión
// de Staff válida, con su email real (verificado por Google) y el momento exacto. Así un admin
// puede ver exactamente qué hizo cada persona de Staff, sin ensuciar las estadísticas anónimas
// del resto del equipo con el trabajo diario de administración.
// PERF: antes era un appendRow por CADA acción de Staff (getSheetByName + appendRow = lo más caro de cada guardado).
// Ahora las filas se acumulan en CacheService y se escriben juntas (UN setValues) cada LOG_STAFF_CADA acciones o
// LOG_STAFF_SEG segundos, y siempre al abrir "Analítica de Staff". El login se escribe directo (importa que quede).
const LOG_STAFF_CADA = 10, LOG_STAFF_SEG = 90;
function hojaLogStaff_() {
  const ss = ss_();
  let sheet = ss.getSheetByName(SHEET_ANALYTICS_STAFF);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_ANALYTICS_STAFF);
    sheet.appendRow(["Timestamp", "Email", "Accion"]);
    sheet.setFrozenRows(1);
  }
  return sheet;
}
function escribirLogStaff_(filas) {
  if (!filas.length) return;
  const sheet = hojaLogStaff_();
  sheet.getRange(sheet.getLastRow() + 1, 1, filas.length, 3).setValues(filas);
}
function registrarUsoStaff_(accion, email) {
  try {
    const ahora = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "dd/MM/yyyy HH:mm:ss");
    const fila = [ahora, email || "", accion];
    if (accion === "loginGoogle") { escribirLogStaff_([fila]); return; }
    const cache = CacheService.getScriptCache();
    const lock = (LockService.getDocumentLock() || LockService.getScriptLock());
    if (!lock.tryLock(1500)) { escribirLogStaff_([fila]); return; }
    try {
      const m = cache.getAll(["logst_buf", "logst_t0"]);
      let buf = []; try { buf = m.logst_buf ? JSON.parse(m.logst_buf) : []; } catch (e) { buf = []; }
      buf.push(fila);
      const t0 = Number(m.logst_t0) || Date.now();
      if (buf.length >= LOG_STAFF_CADA || Date.now() - t0 > LOG_STAFF_SEG * 1000) {
        cache.removeAll(["logst_buf", "logst_t0"]);
        escribirLogStaff_(buf);
      } else {
        cache.putAll({ logst_buf: JSON.stringify(buf), logst_t0: String(t0) }, 21600);
      }
    } finally { lock.releaseLock(); }
  } catch (e) { /* este log nunca debe romper el flujo real de la acción. */ }
}
function vaciarLogStaffPendiente_() {
  try {
    const cache = CacheService.getScriptCache();
    const lock = (LockService.getDocumentLock() || LockService.getScriptLock());
    lock.waitLock(5000);
    try {
      const raw = cache.get("logst_buf");
      cache.removeAll(["logst_buf", "logst_t0"]);
      if (raw) escribirLogStaff_(JSON.parse(raw));
    } finally { lock.releaseLock(); }
  } catch (e) {}
}
// Devuelve el log completo (o filtrado por un texto dentro del email), más reciente primero.
// Protegida por sesión de Staff igual que obtenerAnalitica/obtenerIntentosFallidos.
function obtenerAnaliticaStaff(limite, emailFiltro) {
  vaciarLogStaffPendiente_();
  const tope = Math.min(Number(limite) || 300, 2000);
  const sheet = ss_().getSheetByName(SHEET_ANALYTICS_STAFF);
  if (!sheet || sheet.getLastRow() < 2) return { ok: true, datos: [], total: 0 };
  const valores = sheet.getRange(2, 1, sheet.getLastRow() - 1, 3).getValues();
  let datos = valores.map(f => ({ timestamp: f[0], email: f[1], accion: f[2] }));
  if (emailFiltro) {
    const filtro = String(emailFiltro).toLowerCase().trim();
    datos = datos.filter(d => String(d.email).toLowerCase().indexOf(filtro) !== -1);
  }
  const total = datos.length;
  datos = datos.slice(Math.max(0, datos.length - tope)).reverse(); // más reciente primero
  return { ok: true, datos: datos, total: total };
}

// ============ ENLACES CONFIGURABLES (v11) ============
const CONFIG_ENLACES = {
  CFG_REGALITO_LINK:        { publica: true,  valor: "https://forms.gle/FgSeqD33wE1R8Y8r6" },
  CFG_ANUARIO_PUBLICO_LINK: { publica: true,  valor: "https://youtu.be/dQw4w9WgXcQ" },
  CFG_CRONOGRAMA_LINK:      { publica: false, valor: "https://canva.link/5dq4x7j1oyqcvmd" },
  CFG_EDITAR_ANUARIO_LINK:  { publica: false, valor: "https://canva.link/ng8biz2i64ccepn" },
  CFG_EDITAR_INFO_LINK:     { publica: false, valor: "https://www.canva.com/design/DAHPUZAC2vQ/WynLMf7-ey5ht3S3ehSlDA/edit" },
  CFG_SHEETS_LINK:          { publica: false, valor: "https://docs.google.com/spreadsheets/d/13Mca1Xlt9XUWgHLBqLn5HJ8YrgTTeSX1tU25LqWC-Mc/edit?gid=1284989132#gid=1284989132" },
  CFG_GITHUB_LINK:          { publica: false, valor: "https://github.com/TeamPeachesOff/TeamPeachesHub" },
  CFG_PAGINA_OFICIAL_LINK:  { publica: true,  valor: "https://teampeachesoff.github.io/TeamPeachesHub/" },
  CFG_ENTREGA_SEMANAL_CANTO_LINK:    { publica: false, valor: "" },
  CFG_ENTREGA_SEMANAL_DOBLAJE_LINK:  { publica: false, valor: "" },
  CFG_ENTREGA_OFICIAL_CANTO_LINK:    { publica: false, valor: "" },
  CFG_ENTREGA_OFICIAL_DOBLAJE_LINK:  { publica: false, valor: "" },
  CFG_FORM_ENTREGA_OFICIAL_CANTO_LINK:   { publica: false, valor: "" },
  CFG_FORM_ENTREGA_SEMANAL_CANTO_LINK:   { publica: false, valor: "" },
  CFG_FORM_ENTREGA_OFICIAL_DOBLAJE_LINK: { publica: false, valor: "" },
  CFG_FORM_ENTREGA_SEMANAL_DOBLAJE_LINK: { publica: false, valor: "" },
  // Hoja de respuestas (Google Sheets) de cada formulario ancla: de aquí se sincronizan las entregas nuevas (columna B = texto de la actividad)
  CFG_HOJA_ENTREGA_OFICIAL_CANTO_LINK:   { publica: false, valor: "" },
  CFG_HOJA_ENTREGA_SEMANAL_CANTO_LINK:   { publica: false, valor: "" },
  CFG_HOJA_ENTREGA_OFICIAL_DOBLAJE_LINK: { publica: false, valor: "" },
  CFG_HOJA_ENTREGA_SEMANAL_DOBLAJE_LINK: { publica: false, valor: "" }
};

function obtenerEnlace(clave) {
  const guardado = configProps_()[clave];
  if (guardado !== null && guardado !== undefined && guardado !== "") return guardado;
  return (CONFIG_ENLACES[clave] && CONFIG_ENLACES[clave].valor) || "";
}
function obtenerEnlacesPublicos() {
  const out = {};
  Object.keys(CONFIG_ENLACES).forEach(clave => { if (CONFIG_ENLACES[clave].publica) out[clave] = obtenerEnlace(clave); });
  return out;
}
function obtenerTodosLosEnlaces() {
  const out = {};
  Object.keys(CONFIG_ENLACES).forEach(clave => { out[clave] = obtenerEnlace(clave); });
  return out;
}
function guardarEnlacesStaff(enlacesNuevos) {
  if (!enlacesNuevos || typeof enlacesNuevos !== "object") return jsonResponse({ ok: false, error: "No se recibieron enlaces" });
  const props = PropertiesService.getScriptProperties();
  Object.keys(CONFIG_ENLACES).forEach(clave => {
    if (Object.prototype.hasOwnProperty.call(enlacesNuevos, clave)) {
      const valor = String(enlacesNuevos[clave] || "").trim();
      if (valor) props.setProperty(clave, valor);
    }
  });
  _propsMemo_ = null;
  return jsonResponse({ ok: true, enlaces: obtenerTodosLosEnlaces() });
}

// ============ MÓDULOS (carpeta modulos/ del repo) — ACTIVADOS/DESACTIVADOS DESDE EL PANEL DE STAFF ============
// Cada módulo vive en GitHub: modulos/<id>/index.html + modulo.json. Aquí solo se guarda QUÉ módulos están
// ACTIVOS (Propiedades del script, clave CFG_MODULOS, ej. {"competencia":true}). Por defecto TODOS están
// DESACTIVADOS: mientras un módulo no esté en true, nadie ve su botón y el servidor rechaza sus peticiones.
const MODULO_ID_REGEX = /^[a-z0-9_-]{1,40}$/;
function modulosEstado_() {
  try {
    const raw = configProps_().CFG_MODULOS;
    const o = raw ? JSON.parse(raw) : {};
    return (o && typeof o === "object") ? o : {};
  } catch (e) { return {}; }
}
// PERF: PropertiesService es LENTO (~50-150 ms por lectura). Se guarda una copia del estado de módulos en
// CacheService (60 s) y se invalida al guardar. Así moduloActivo_ casi nunca toca Properties.
function moduloActivo_(id) {
  try {
    const cache = CacheService.getScriptCache();
    const c = cache.get("cfg_modulos");
    if (c !== null) return JSON.parse(c)[id] === true;
    const e = modulosEstado_();
    cache.put("cfg_modulos", JSON.stringify(e), 60);
    return e[id] === true;
  } catch (e) { return modulosEstado_()[id] === true; }
}
function obtenerModulosActivos_() {
  const e = modulosEstado_(), out = {};
  Object.keys(e).forEach(k => { if (e[k] === true && MODULO_ID_REGEX.test(k)) out[k] = true; });
  return out;
}
function guardarModulosStaff(nuevos) {
  if (!nuevos || typeof nuevos !== "object") return jsonResponse({ ok: false, error: "No se recibieron módulos" });
  const estado = modulosEstado_();
  Object.keys(nuevos).forEach(id => { if (MODULO_ID_REGEX.test(id)) estado[id] = nuevos[id] === true; });
  PropertiesService.getScriptProperties().setProperty("CFG_MODULOS", JSON.stringify(estado));
  _propsMemo_ = null;
  try { CacheService.getScriptCache().remove("cfg_modulos"); } catch (e) {}
  return jsonResponse({ ok: true, modulos: estado });
}

// ============ CONTADOR "DÍAS SIN…" ============
// Un solo contador compartido. Se guarda como JSON en Propiedades del script (clave CFG_DIAS_SIN).
// Forma: {modo:"actividad"|"libre", prefijo, actividadId, nombre, imagenUrl, inicio:"YYYY-MM-DDTHH:mm" (GMT-6), frase}
// Config vacía ({}) = quitar el contador. Solo Staff puede guardar (no está en ACCIONES_PUBLICAS).
function obtenerDiasSin_() {
  try {
    const raw = configProps_().CFG_DIAS_SIN;
    const o = raw ? JSON.parse(raw) : {};
    return (o && typeof o === "object") ? o : {};
  } catch (e) { return {}; }
}
function guardarDiasSin_(c) {
  if (!c || typeof c !== "object") return jsonResponse({ ok: false, error: "No se recibió la configuración" });
  const props = PropertiesService.getScriptProperties();
  if (!c.inicio) { // vacío = quitar
    props.deleteProperty("CFG_DIAS_SIN");
    _propsMemo_ = null;
    return jsonResponse({ ok: true, diasSin: {} });
  }
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(String(c.inicio))) return jsonResponse({ ok: false, error: "Fecha de inicio inválida" });
  const limpio = {
    modo: c.modo === "libre" ? "libre" : "actividad",
    prefijo: String(c.prefijo || "").trim().slice(0, 120),
    actividadId: String(c.actividadId || "").slice(0, 60),
    nombre: String(c.nombre || "").trim().slice(0, 200),
    imagenUrl: String(c.imagenUrl || "").trim().slice(0, 500),
    inicio: String(c.inicio).slice(0, 16),
    frase: String(c.frase || "").trim().slice(0, 200)
  };
  props.setProperty("CFG_DIAS_SIN", JSON.stringify(limpio));
  _propsMemo_ = null;
  return jsonResponse({ ok: true, diasSin: limpio });
}

// ============ STREAM AGENDADO ("Próximo stream") ============
// LISTA de streams compartida: [{inicio:"YYYY-MM-DDTHH:mm" (GMT-6), actividades:[idActividad, ...]}, ...]
// - Los que tienen la MISMA fecha y hora se UNIFICAN (se juntan sus actividades, sin repetir).
// - Los pasados se conservan tal cual (nunca se borran solos). Se ordenan por fecha.
// - También se entiende el formato anterior (un solo objeto {inicio, actividades}).
// Una propiedad del script admite ~9 KB y la lista crece con el tiempo, así que se guarda troceada en
// CFG_STREAM_AGENDA_0, _1, _2... (se lee también la clave antigua CFG_STREAM_AGENDA sin número).
// Lista vacía / {} = quitar todo. Solo Staff puede guardar (no está en ACCIONES_PUBLICAS).
const STREAM_PROP_ = "CFG_STREAM_AGENDA";
const STREAM_CHUNK_ = 8000;
function normalizarStreams_(raw) {
  const arr = Array.isArray(raw) ? raw : (raw && typeof raw === "object" ? [raw] : []);
  const porInicio = {};
  arr.forEach(st => {
    if (!st || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(String(st.inicio))) return;
    const k = String(st.inicio).slice(0, 16);
    if (!porInicio[k]) porInicio[k] = [];
    (Array.isArray(st.actividades) ? st.actividades : []).forEach(x => {
      const id = String(x).slice(0, 60);
      if (id && porInicio[k].indexOf(id) === -1 && porInicio[k].length < 200) porInicio[k].push(id);
    });
  });
  return Object.keys(porInicio).sort()
    .map(k => ({ inicio: k, actividades: porInicio[k] }))
    .filter(st => st.actividades.length)
    .slice(-1000);
}
function obtenerStreamAgenda_() {
  try {
    const p = configProps_();
    let txt = "", i = 0;
    while (p[STREAM_PROP_ + "_" + i] !== undefined) { txt += p[STREAM_PROP_ + "_" + i]; i++; }
    if (!i) txt = p[STREAM_PROP_] || ""; // formato anterior (una sola propiedad)
    return normalizarStreams_(txt ? JSON.parse(txt) : []);
  } catch (e) { return []; }
}
function guardarStreamAgenda_(c) {
  if (c === undefined || c === null || typeof c !== "object") return jsonResponse({ ok: false, error: "No se recibió la configuración" });
  const lista = normalizarStreams_(c);
  const props = PropertiesService.getScriptProperties();
  Object.keys(props.getProperties()).forEach(k => { // borra lo guardado antes (trozos y clave antigua)
    if (k === STREAM_PROP_ || k.indexOf(STREAM_PROP_ + "_") === 0) props.deleteProperty(k);
  });
  if (lista.length) {
    const txt = JSON.stringify(lista), nuevos = {};
    for (let i = 0, n = 0; i < txt.length; i += STREAM_CHUNK_, n++) nuevos[STREAM_PROP_ + "_" + n] = txt.slice(i, i + STREAM_CHUNK_);
    props.setProperties(nuevos);
  }
  _propsMemo_ = null;
  return jsonResponse({ ok: true, streamAgenda: lista });
}

// ============ COMPETENCIA (módulo) ============
// Hoja nueva "Competencia" (se crea sola la primera vez; NO toca ninguna hoja existente).
// Una fila por versión: [rev | fecha | staff (email) | estado JSON | tipo]. La última fila válida es el torneo actual.
// Las anteriores son el HISTORIAL. Reglas de seguridad (v3.66):
//  - Guardados seguidos del mismo staff y del MISMO torneo se funden en una sola fila (la hoja no crece), PERO si el cambio
//    es "estructural" (torneo nuevo/eliminado/reiniciado, ronda nueva, llave nueva, menos duelos que antes) se AÑADE una fila
//    nueva y la versión anterior queda marcada como "hito": un hito jamás se sobrescribe y se poda al final (COMP_MAX_HITOS).
//  - Cada guardado se VERIFICA leyendo la fila de vuelta; si no coincide se avisa (el cliente reintenta) en vez de decir "ok".
//  - Para recuperar algo: ejecutar a mano listarVersionesCompetencia() y luego restaurarVersionCompetencia(rev). NO editar la hoja a mano.
const SHEET_COMPETENCIA = "Competencia";
const COMP_MAX_FILAS = 40;      // versiones recientes que se conservan (la poda corre en lotes de 20)
const COMP_MAX_HITOS = 60;      // además, hasta 60 "hitos" (estados anteriores a un reinicio/borrado/cambio de ronda) se conservan siempre
const COMP_VENTANA_MS = 60000;  // guardados seguidos del mismo staff dentro de este lapso REEMPLAZAN la última fila (solo si no es cambio estructural)
const COMP_MAX_CHARS = 45000;   // límite de una celda de Sheets: 50.000
const COMP_COL_TIPO = 5;        // columna E: "" (normal) | "hito" (nunca se sobrescribe)
const COMP_LEER_ULTIMAS = 6;    // al leer se miran las últimas filas por si la última está dañada/vacía

function competenciaHoja_() {
  const ss = ss_();
  let sh = ss.getSheetByName(SHEET_COMPETENCIA);
  if (!sh) {
    sh = ss.insertSheet(SHEET_COMPETENCIA);
    sh.getRange(1, 1, 1, 5).setValues([["rev", "fecha", "staff", "estado (JSON)", "tipo"]]);
    sh.setFrozenRows(1);
    try { sh.getRange("D:D").setNumberFormat("@"); } catch (e) {} // texto plano: Sheets nunca reinterpreta el JSON
  }
  return sh;
}
// Lectura rápida: el torneo actual también vive en CacheService (se actualiza en cada guardado), así los
// miembros que consultan cada pocos segundos no esperan a leer la hoja. La hoja sigue siendo la fuente de verdad.
function competenciaCacheLeer_() {
  try {
    const m = CacheService.getScriptCache().getAll(["comp_rev", "comp_estado"]);
    if (m.comp_rev && m.comp_estado) return { rev: Number(m.comp_rev), estado: m.comp_estado };
  } catch (e) {}
  return null;
}
function competenciaCacheBorrar_() {
  try { CacheService.getScriptCache().removeAll(["comp_rev", "comp_estado"]); } catch (e) {}
}
function competenciaCachePoner_(rev, estado) {
  try { CacheService.getScriptCache().putAll({ comp_rev: String(rev), comp_estado: estado }, 3600); }
  catch (e) {
    // Si el put falla (valor demasiado grande, etc.) NO se puede dejar la versión vieja en caché: los clientes
    // verían "sin cambios" para siempre. Se borra y la próxima lectura va a la hoja.
    competenciaCacheBorrar_();
  }
}
// Una fila es válida si tiene rev numérico >= 1 y un estado que es JSON. Una fila rara (celda vacía, texto suelto, nota manual)
// NUNCA debe dejar al torneo bloqueado: se salta y se usa la última fila buena.
function competenciaFilaValida_(f) {
  if (!f || f[0] === "" || f[0] == null) return null;
  const rev = Number(f[0]);
  if (!isFinite(rev) || rev < 1) return null;
  const estado = (f[3] == null) ? "" : String(f[3]);
  if (!estado) return null;
  try { JSON.parse(estado); } catch (e) { return null; }
  return { rev: rev, estado: estado, fecha: f[1], staff: String(f[2] || ""), tipo: String(f[4] || "") };
}
// Lee la última fila VÁLIDA de la hoja (fuente de verdad). cachear=true repuebla el caché: SOLO debe hacerse con el candado tomado,
// si no una lectura lenta que empezó ANTES de un guardado podía pisar el caché con la versión vieja y los demás clientes
// se quedaban sin ver los cambios (y la ruta rápida decía "sin cambios" para siempre).
function competenciaLeerHoja_(cachear) {
  const sh = competenciaHoja_();
  const n = sh.getLastRow();
  if (n < 2) return null;
  let hasta = n;
  while (hasta >= 2) {
    const desde = Math.max(2, hasta - (hasta === n ? COMP_LEER_ULTIMAS : 20) + 1);
    const vals = sh.getRange(desde, 1, hasta - desde + 1, 5).getValues();
    for (let i = vals.length - 1; i >= 0; i--) {
      const u = competenciaFilaValida_(vals[i]);
      if (u) {
        u.fila = desde + i;
        if (cachear) competenciaCachePoner_(u.rev, u.estado);
        return u;
      }
    }
    hasta = desde - 1;
  }
  return null;
}
function competenciaUltimo_(fresco) {
  if (fresco) return competenciaLeerHoja_(true); // lo llama competenciaGuardar_, que YA tiene el candado
  const c = competenciaCacheLeer_();
  if (c) return c;
  const lock = LockService.getScriptLock();
  if (lock.tryLock(3000)) {
    try { return competenciaCacheLeer_() || competenciaLeerHoja_(true); }
    finally { lock.releaseLock(); }
  }
  return competenciaLeerHoja_(false); // hay un guardado en curso: se lee la hoja pero NO se toca el caché
}
// LECTURA (doGet ?accion=obtenerTorneo): staff (token) y miembros (clave). `nivel` ya viene resuelto por doGet.
function competenciaObtener_(params, nivel) {
  if (nivel !== "staff" && nivel !== "miembro") return { ok: false, error: "Sin acceso" };
  if (!moduloActivo_("competencia")) return { ok: false, error: "Módulo desactivado" };
  const u = competenciaUltimo_();
  if (!u) return { ok: true, rev: 0, estado: null };
  if (params && params.desdeRev && Number(params.desdeRev) === u.rev) return { ok: true, rev: u.rev, sinCambios: true };
  return { ok: true, rev: u.rev, estado: u.estado };
}
// Resumen barato de un estado: sirve para decidir si un guardado es "avance normal" o "cambio estructural" y para listar versiones.
// Devuelve null si no es JSON ni "null"; {valido:false} si es JSON pero no parece un torneo (así un cliente con un bug no puede pisar todo con "{}").
function competenciaResumen_(estadoStr) {
  try {
    const o = JSON.parse(estadoStr);
    if (o === null) return { valido: true, id: null, nombre: "", rondas: 0, hechos: 0, llave: false };       // "null" = torneo eliminado
    if (typeof o !== "object" || Array.isArray(o)) return { valido: false };
    if (!o.id || !Array.isArray(o.rounds) || !Array.isArray(o.pl)) return { valido: false };
    let hechos = 0;
    o.rounds.forEach(r => ((r && r.matches) || []).forEach(m => { if (m && m.w) hechos++; }));
    let llave = false;
    if (o.br && Array.isArray(o.br.rounds)) { llave = true; o.br.rounds.forEach(r => (r || []).forEach(w => { if (w) hechos++; })); }
    return { valido: true, id: String(o.id), nombre: String(o.name || ""), rondas: o.rounds.length, hechos: hechos, llave: llave };
  } catch (e) { return null; }
}
// ¿El cambio de `prev` a `nuevo` es algo más que "se anotó otro duelo"? Si sí, la versión anterior se conserva como hito.
function competenciaEsEstructural_(prev, nuevo) {
  if (!prev || !prev.valido || !nuevo || !nuevo.valido) return true; // ante la duda, se conserva todo
  return prev.id !== nuevo.id || prev.rondas !== nuevo.rondas || prev.llave !== nuevo.llave || nuevo.hechos < prev.hechos;
}
// ESCRITURA (doPost guardarTorneo): doPost ya exigió sesión de Staff válida antes de llegar aquí.
// baseRev = la revisión sobre la que trabajó el cliente; si otro staff guardó antes, se devuelve "conflict"
// (con la versión nueva) en vez de pisar su trabajo.
function competenciaGuardar_(body, emailStaff) {
  if (!moduloActivo_("competencia")) return { ok: false, error: "Módulo desactivado" };
  if (!body || typeof body.estado !== "string" || !body.estado) return { ok: false, error: "Estado inválido" };
  if (body.estado.length > COMP_MAX_CHARS) return { ok: false, grande: true, error: "El torneo es demasiado grande para guardarse (" + body.estado.length + " de " + COMP_MAX_CHARS + " caracteres)" };
  const nuevo = competenciaResumen_(body.estado);
  if (!nuevo || !nuevo.valido) return { ok: false, error: "Estado inválido (formato de torneo inesperado)" };
  const lock = LockService.getScriptLock();
  try { lock.waitLock(20000); }
  catch (e) { return { ok: false, busy: true, error: "El servidor está ocupado, se reintenta solo" }; }
  try {
    const u = competenciaUltimo_(true); // al escribir se lee SIEMPRE la hoja (fuente de verdad), no el caché
    const actual = u ? u.rev : 0;
    if (Number(body.baseRev) !== actual) return { ok: false, conflict: true, rev: actual, estado: u ? u.estado : null };
    if (u && body.estado === u.estado) return { ok: true, rev: actual }; // sin cambios reales: no se escribe nada
    competenciaCacheBorrar_(); // mientras se escribe, el caché NO puede quedar con la versión vieja si algo falla a medias
    const sh = competenciaHoja_();
    const rev = actual + 1;
    const quien = emailStaff || "staff";
    const ahora = new Date();
    const previo = u ? competenciaResumen_(u.estado) : null;
    const estructural = !u || competenciaEsEstructural_(previo, nuevo);
    // PERF: antes CADA guardado (un clic por duelo) añadía una fila de hasta 45 KB. Ahora, si el mismo staff guarda otra vez
    // dentro de COMP_VENTANA_MS y es el mismo torneo (sin cambio estructural), se REEMPLAZA la última fila (la hoja no crece).
    const fechaFila = (u && Object.prototype.toString.call(u.fecha) === "[object Date]") ? u.fecha.getTime() : 0;
    const reemplazar = !!(u && u.fila > 1 && !estructural && u.tipo !== "hito" && u.staff === quien && fechaFila && (ahora.getTime() - fechaFila) < COMP_VENTANA_MS);
    let fila;
    if (reemplazar) {
      fila = u.fila;
      sh.getRange(fila, 1, 1, 4).setValues([[rev, u.fecha, quien, body.estado]]);
    } else {
      // La versión que está por quedar atrás se pinea como hito si tenía un torneo real (así un reinicio/borrado accidental es recuperable).
      if (u && estructural && u.tipo !== "hito" && previo && previo.valido && previo.id) sh.getRange(u.fila, COMP_COL_TIPO).setValue("hito");
      sh.appendRow([rev, ahora, quien, body.estado]);
      fila = sh.getLastRow();
    }
    SpreadsheetApp.flush(); // OBLIGATORIO antes de soltar el candado: si no, el siguiente guardado podía leer la hoja ANTES de que se aplicara este y pisarlo sin conflicto
    // Verificación: se lee la fila de vuelta. Si algo no cuadra se dice la verdad (el cliente conserva sus cambios y reintenta).
    const v = sh.getRange(fila, 1, 1, 4).getValues()[0];
    if (Number(v[0]) !== rev || String(v[3]) !== body.estado) {
      competenciaCacheBorrar_();
      return { ok: false, error: "No se pudo verificar el guardado en la hoja, se reintenta" };
    }
    competenciaCachePoner_(rev, body.estado);
    try { // la poda es mantenimiento: si falla, el guardado ya está hecho y NO se le reporta error al cliente
      if (sh.getLastRow() > COMP_MAX_FILAS + 20) competenciaPodar_(sh, COMP_MAX_FILAS, COMP_MAX_HITOS);
    } catch (e) { console.error("[competencia] poda fallida: " + e.message); }
    return { ok: true, rev: rev };
  } finally {
    lock.releaseLock();
  }
}
// Deja las últimas `mantener` filas + los últimos `mantenerHitos` hitos. Borra de abajo hacia arriba en tramos (deleteRows es lento).
function competenciaPodar_(sh, mantener, mantenerHitos) {
  mantener = Math.max(2, Number(mantener) || COMP_MAX_FILAS);
  const n = sh.getLastRow();
  const total = n - 1;
  if (total <= mantener) return 0;
  const tipos = sh.getRange(2, COMP_COL_TIPO, total, 1).getValues();
  const conservar = new Array(total).fill(false);
  for (let i = total - mantener; i < total; i++) conservar[i] = true;
  let h = 0;
  for (let i = total - 1; i >= 0 && h < (mantenerHitos || 0); i--) if (String(tipos[i][0]) === "hito") { conservar[i] = true; h++; }
  let borradas = 0, i = total - 1;
  while (i >= 0) {
    if (conservar[i]) { i--; continue; }
    let j = i;
    while (j > 0 && !conservar[j - 1]) j--;
    sh.deleteRows(2 + j, i - j + 1);
    borradas += i - j + 1;
    i = j - 1;
  }
  return borradas;
}

// ---------- HERRAMIENTAS PARA EJECUTAR A MANO desde el editor de Apps Script (elegir la función arriba y "Ejecutar") ----------
// 1) Crea la hoja "Competencia" de antemano y la deja con el formato correcto (no modifica ninguna otra hoja).
function prepararCompetencia() {
  const sh = competenciaHoja_();
  if (!sh.getRange(1, COMP_COL_TIPO).getValue()) sh.getRange(1, COMP_COL_TIPO).setValue("tipo");
  try { sh.getRange("D:D").setNumberFormat("@"); } catch (e) {}
  Logger.log("✅ Hoja 'Competencia' lista. No se modificó ninguna otra hoja.");
}
// 2) Lista TODAS las versiones guardadas (rev, fecha, quién, torneo, rondas, duelos hechos, tamaño). Úsala para elegir cuál restaurar.
function listarVersionesCompetencia() {
  const sh = competenciaHoja_();
  const n = sh.getLastRow();
  if (n < 2) { Logger.log("La hoja Competencia está vacía."); return; }
  const vals = sh.getRange(2, 1, n - 1, 5).getValues();
  const tz = Session.getScriptTimeZone();
  vals.forEach((f, i) => {
    const u = competenciaFilaValida_(f);
    if (!u) { Logger.log("fila " + (i + 2) + " | ⚠️ fila vacía o dañada (se ignora)"); return; }
    const r = competenciaResumen_(u.estado) || {};
    const fecha = (Object.prototype.toString.call(u.fecha) === "[object Date]") ? Utilities.formatDate(u.fecha, tz, "yyyy-MM-dd HH:mm:ss") : String(u.fecha);
    Logger.log("rev " + u.rev + " | fila " + (i + 2) + " | " + fecha + " | " + u.staff + " | " + (u.tipo === "hito" ? "HITO" : "    ") + " | " +
      (r.id ? "«" + r.nombre + "» rondas " + r.rondas + ", duelos hechos " + r.hechos + (r.llave ? ", con llave" : "") : "(sin torneo)") + " | " + u.estado.length + " car.");
  });
}
// 3) Restaura una versión: NO borra nada; copia esa versión como la más reciente (con rev nueva) y deja la actual marcada como hito.
//    Todos los dispositivos la reciben solos en unos segundos. Cambia el número y ejecuta restaurarCompetenciaDesdeConstante.
const COMP_REV_A_RESTAURAR = 0;
function restaurarCompetenciaDesdeConstante() { restaurarVersionCompetencia(COMP_REV_A_RESTAURAR); }
function restaurarVersionCompetencia(rev) {
  rev = Number(rev);
  if (!rev) { Logger.log("Indica el número de versión (rev). Mira la lista con listarVersionesCompetencia()."); return; }
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const sh = competenciaHoja_();
    const n = sh.getLastRow();
    let origen = null;
    if (n >= 2) sh.getRange(2, 1, n - 1, 5).getValues().forEach(f => { const u = competenciaFilaValida_(f); if (u && u.rev === rev) origen = u; });
    if (!origen) { Logger.log("No existe una versión válida con rev " + rev + "."); return; }
    const ultimo = competenciaLeerHoja_(false);
    if (ultimo) sh.getRange(ultimo.fila, COMP_COL_TIPO).setValue("hito");
    const nueva = (ultimo ? ultimo.rev : 0) + 1;
    sh.appendRow([nueva, new Date(), "restauración manual de rev " + rev, origen.estado, "hito"]);
    SpreadsheetApp.flush();
    competenciaCacheBorrar_();
    Logger.log("✅ Versión " + rev + " restaurada como rev " + nueva + ". La versión que estaba antes quedó guardada como hito.");
  } finally {
    lock.releaseLock();
  }
}
// 4) Revisa que todo esté sano SIN escribir nada: hoja, filas dañadas, margen de tamaño, caché vs hoja, módulo activo y candado.
function diagnosticoCompetencia() {
  const out = [];
  const ok = (t) => out.push("✅ " + t), mal = (t) => out.push("⚠️ " + t);
  try {
    moduloActivo_("competencia") ? ok("El módulo 'competencia' está ACTIVO") : mal("El módulo 'competencia' está DESACTIVADO (nadie podrá guardar ni leer)");
    const sh = ss_().getSheetByName(SHEET_COMPETENCIA);
    if (!sh) { mal("No existe la hoja 'Competencia' (se crea sola al primer guardado, o ejecuta prepararCompetencia)"); }
    else {
      const n = sh.getLastRow();
      ok("Hoja 'Competencia' existe con " + Math.max(0, n - 1) + " filas");
      if (n >= 2) {
        const vals = sh.getRange(2, 1, n - 1, 5).getValues();
        let malas = 0, hitos = 0, maxLen = 0;
        vals.forEach(f => { const u = competenciaFilaValida_(f); if (!u) malas++; else { if (u.tipo === "hito") hitos++; if (u.estado.length > maxLen) maxLen = u.estado.length; } });
        malas ? mal(malas + " fila(s) vacías o dañadas (el sistema las ignora, pero conviene revisarlas)") : ok("Todas las filas son válidas");
        ok(hitos + " hito(s) protegidos");
        maxLen > COMP_MAX_CHARS * 0.8 ? mal("El torneo más grande ocupa " + maxLen + " de " + COMP_MAX_CHARS + " caracteres: cerca del límite") : ok("Margen de tamaño sano (máximo usado: " + maxLen + " de " + COMP_MAX_CHARS + ")");
        const u = competenciaLeerHoja_(false);
        const c = competenciaCacheLeer_();
        if (!u) mal("No hay ninguna versión válida");
        else {
          ok("Versión actual: rev " + u.rev + " guardada por " + (u.staff || "?"));
          if (c && c.rev !== u.rev) mal("El caché dice rev " + c.rev + " pero la hoja dice rev " + u.rev + " (se corrige solo en el próximo guardado; o ejecuta limpiarCacheCompetencia)");
          else ok(c ? "Caché al día" : "Caché vacío (normal: se llena en la próxima lectura)");
        }
      }
    }
    const lock = LockService.getScriptLock();
    if (lock.tryLock(2000)) { lock.releaseLock(); ok("El candado de escritura está libre"); } else mal("El candado está ocupado por otro proceso");
  } catch (e) { mal("El diagnóstico falló: " + e.message); }
  Logger.log(out.join("\n"));
}
// 5) Borra solo el caché del torneo (la hoja no se toca). Úsala si ves datos viejos tras editar algo a mano.
function limpiarCacheCompetencia() { competenciaCacheBorrar_(); Logger.log("✅ Caché de Competencia limpio. La siguiente lectura va a la hoja."); }
// 6) Deja solo las últimas `mantener` versiones (por defecto 20) MÁS los hitos protegidos. El torneo actual (última fila) no se toca.
function limpiarHistorialCompetencia(mantener) {
  const sh = competenciaHoja_();
  const borradas = competenciaPodar_(sh, Math.max(2, Number(mantener) || 20), COMP_MAX_HITOS);
  competenciaCacheBorrar_();
  Logger.log("✅ Historial reducido (se borraron " + borradas + " filas; los hitos se conservaron).");
}

function autorizarTodo() {
  UrlFetchApp.fetch("https://raw.githubusercontent.com/TeamPeachesOff/TeamPeachesHub/main/media/marca/Logos/PeachesLogo.jpeg", { muteHttpExceptions: true });
  Logger.log("Permiso concedido correctamente ✅");
}

// PERF: se resuelve UNA vez por ejecución (antes se llamaba ~37 veces en el código).
let _propsMemo_ = null;
// PERF: PropertiesService.getProperty cuesta ~100 ms CADA vez. doGet hacía ~5 (3 enlaces públicos + módulos + token).
// Ahora getProperties() se lee UNA vez por ejecución y todo sale de ahí. Tras escribir una property se invalida (_propsMemo_=null).
function configProps_() {
  if (!_propsMemo_) { try { _propsMemo_ = PropertiesService.getScriptProperties().getProperties() || {}; } catch (e) { _propsMemo_ = {}; } }
  return _propsMemo_;
}
let _ssMemo_ = null;
function ss_() { return _ssMemo_ || (_ssMemo_ = SpreadsheetApp.getActiveSpreadsheet()); }

// ============ LECTURA (doGet) ============
// PERF: ruta rápida del refresco del torneo (la llama cada persona con el módulo abierto, cada pocos segundos).
// UNA sola lectura de CacheService (getAll) trae sesión + rev + flag de módulo; si el torneo no cambió responde
// al instante sin tocar Properties ni leer/parsear el estado (hasta 45 KB). Si falta algo en caché devuelve null
// y doGet sigue por el camino normal (que deja todo cacheado para la próxima vez).
function torneoRapido_(p) {
  try {
    if (!p.desdeRev || Number(p.desdeRev) < 1) return null;
    const token = p.token || "";
    const claves = ["comp_rev", "cfg_modulos"];
    if (token) claves.push("sesion_" + token);
    const m = CacheService.getScriptCache().getAll(claves);
    if (!m.comp_rev || !m.cfg_modulos) return null;
    if (Number(m.comp_rev) !== Number(p.desdeRev)) return null; // hay cambios: camino normal
    let ok = false;
    if (token && m["sesion_" + token]) ok = JSON.parse(m["sesion_" + token]).rol === "staff";
    else if (p.clave) ok = claveMiembroValida_(p.clave);
    if (!ok) return null;
    if (JSON.parse(m.cfg_modulos).competencia !== true) return null;
    return { ok: true, rev: Number(m.comp_rev), sinCambios: true };
  } catch (err) { return null; }
}

function doGet(e) {
  const _tg0 = Date.now();
  try {
    if (e && e.parameter && e.parameter.accion === "obtenerTorneo") {
      const rapido = torneoRapido_(e.parameter);
      if (rapido) return jsonResponse(rapido);
    }
    const token = (e && e.parameter && e.parameter.token) || "";
    const sesion = validarSesion_(token);
    let nivel = "publico"; // "staff" | "miembro" | "publico"
    let claveMiembroProblema = "";
    if (sesion && sesion.rol === "staff") {
      nivel = "staff";
    } else if (sesion && sesion.rol === "miembro") {
      nivel = "miembro";
    } else {
      const claveMiembro = (e && e.parameter && e.parameter.clave) || "";
      if (claveMiembro) {
        if (claveMiembroValida_(claveMiembro)) {
          nivel = "miembro";
        } else {
          if (pinFrenado_()) claveMiembroProblema = "bloqueado";
          else { claveMiembroProblema = "incorrecta"; contarFalloPin_(); }
        }
      }
    }
    // Módulos (Competencia): lectura ligera del torneo. Va ANTES de la analítica para que el refresco
    // automático (cada ~25 s) no infle los contadores de uso.
    if (e && e.parameter && e.parameter.accion === "obtenerTorneo") {
      return jsonResponse(competenciaObtener_(e.parameter, nivel));
    }
    // Analítica: si es Staff, se anota IDENTIFICADA en AnalyticsStaff (con su email); si no,
    // sigue siendo 100% anónima en Analytics como siempre — así una carga de página de Staff
    // administrando la app ya no infla el contador anónimo pensado para medir al resto del equipo.
    // NUEVO: si el dispositivo tiene activado el modo "sin registro" (notrack=1), la carga de
    // página no se anota en ninguna de las dos hojas.
    const noTrack = !!(e && e.parameter && e.parameter.notrack === "1");
    if (!noTrack) {
      if (nivel === "staff") {
        registrarUsoStaff_("cargarPagina", sesion.email);
      } else {
        registrarUso_("cargarPagina_" + nivel);
      }
    }
    const esCompleto = nivel === "staff" || nivel === "miembro";
    const data = {
      ok: true,
      nivel: nivel,
      sesion: sesion ? perfilSesion_(sesion) : null, // nombre y foto de quien inició sesión con Google
      claveMiembroProblema: claveMiembroProblema,
      googleClientId: GOOGLE_CLIENT_ID,
      actividades: sheetToObjects(SHEET_ACTIVIDADES).map(a => esCompleto ? a : filtrarActividadPublica(a)),
      entregas: sheetToObjects(SHEET_ENTREGAS),
      anuario: sheetToObjects(SHEET_ANUARIO),
      miembros: esCompleto ? sinCorreos_(sheetToObjects(SHEET_MIEMBROS)) : [],
      // El Bote: Staff recibe las fichas completas; Miembro solo id/nombre/foto (para ver el nombre en entregas); público nada.
      bote: nivel === "staff" ? sinCorreos_(sheetToObjects(SHEET_BOTE))
          : nivel === "miembro" ? sheetToObjects(SHEET_BOTE).map(o => ({ id: o.id, nombre: o.nombre, avatarUrl: o.avatarUrl }))
          : [],
      enlacesPublicos: obtenerEnlacesPublicos(),
      periodos: sheetToObjects(SHEET_PERIODOS),
      historialCastigos: nivel === "staff" ? historialCastigosParaDoGet_() : [], // SOLO staff (crea la hoja si no existe)
      modulos: esCompleto ? obtenerModulosActivos_() : {}, // módulos ACTIVOS (por defecto ninguno)
      anuarioModo: obtenerAnuarioModo_(), // "enlace" (default) | "hub": a qué abre el botón principal de Anuario
      diasSin: obtenerDiasSin_(), // contador "Días sin…" (público; {} si no hay ninguno configurado)
      streamAgenda: obtenerStreamAgenda_() // lista de streams agendados "Próximo stream" (público; [] si no hay ninguno)
    };
    // AnuarioHub: a quien no es Staff ni siquiera se le mandan las tarjetas de años apagados.
    data.anuarioAnios = obtenerAnuarioAnios_();
    if (data.anuarioAnios && nivel !== "staff") data.anuario = filtrarAnuarioPorAnios_(data.anuario, data.anuarioAnios);
    const _salida = jsonResponse(data);
    console.log("[TIEMPOS] doGet nivel=" + nivel + " total=" + (Date.now() - _tg0));
    return _salida;
  } catch (err) {
    return jsonResponse({ ok: false, error: "Error temporal del servidor: " + (err && err.message ? err.message : String(err)) });
  }
}

function filtrarActividadPublica(a) {
  const copia = Object.assign({}, a);
  delete copia.linkForms;
  delete copia.linkUnirse;
  delete copia.linkScript;
  delete copia.descripcion;
  delete copia.wishlist;
  delete copia.streamNombre;
  delete copia.streamFecha;
  delete copia.streamHora;
  return copia;
}

function cacheScript_() {
  try { return CacheService.getScriptCache(); } catch (e) { return null; }
}
function claveCacheHoja_(sheetName) { return "hoja_" + sheetName; }
// Invalida TODAS las hojas cacheadas (o solo las indicadas). Lee primero cuántos trozos tiene cada una.
function invalidarCacheSheets_(hojas) {
  const cache = cacheScript_();
  if (!cache) return;
  try {
    const lista = (hojas && hojas.length) ? hojas : [SHEET_ACTIVIDADES, SHEET_ENTREGAS, SHEET_ANUARIO, SHEET_MIEMBROS, SHEET_PERIODOS, SHEET_HISTORIAL, SHEET_BOTE];
    const metas = cache.getAll(lista.map(claveCacheHoja_));
    const borrar = [];
    lista.forEach(h => {
      const k = claveCacheHoja_(h);
      borrar.push(k);
      const meta = metas[k];
      if (meta) { const p = String(meta).split(":"); for (let i = 0; i < Number(p[0]); i++) borrar.push(k + "_" + p[1] + "_" + i); }
    });
    cache.removeAll(borrar);
  } catch (e) { /* nunca romper nada */ }
}
// Hojas que toca cada acción de escritura. Las que no aparezcan (y no sean de solo lectura) invalidan todo, por seguridad.
const HOJAS_POR_ACCION = {
  addActividad: [SHEET_ACTIVIDADES], editActividad: [SHEET_ACTIVIDADES],
  deleteActividad: [SHEET_ACTIVIDADES, SHEET_ENTREGAS],
  addEntrega: [SHEET_ENTREGAS], sincronizarEntregasForm: [SHEET_ENTREGAS], deleteEntregas: [SHEET_ENTREGAS], importarEntregas: [SHEET_ENTREGAS], asignarEntregas: [SHEET_ENTREGAS], editEntrega: [SHEET_ENTREGAS],
  agregarPeriodo: [SHEET_PERIODOS], eliminarPeriodo: [SHEET_PERIODOS],
  editarMisRedes: [SHEET_MIEMBROS], asignarRangoVocal: [SHEET_MIEMBROS], addMiembro: [SHEET_MIEMBROS], editMiembro: [SHEET_MIEMBROS], deleteMiembro: [SHEET_MIEMBROS],
  moverMiembroAlBote: [SHEET_MIEMBROS, SHEET_BOTE], restaurarDelBote: [SHEET_MIEMBROS, SHEET_BOTE], eliminarDelBote: [SHEET_BOTE],
  addFalta: [SHEET_MIEMBROS, SHEET_HISTORIAL], addFaltasMultiples: [SHEET_MIEMBROS, SHEET_HISTORIAL], addStrike: [SHEET_MIEMBROS, SHEET_HISTORIAL], addStrikePermanente: [SHEET_MIEMBROS, SHEET_HISTORIAL],
  deleteHistorialCastigos: [SHEET_MIEMBROS, SHEET_HISTORIAL],
  resetCastigos: [SHEET_MIEMBROS], resetStrikesGlobal: [SHEET_MIEMBROS],
  actualizarTodasLasFotos: [SHEET_MIEMBROS], actualizarMapaMundo: [SHEET_MIEMBROS], importarVip: [SHEET_MIEMBROS],
  addToAnuario: [SHEET_ANUARIO], addToAnuarioLote: [SHEET_ANUARIO], fusionarAnuario: [SHEET_ANUARIO], editAnuario: [SHEET_ANUARIO], deleteAnuario: [SHEET_ANUARIO],
  limpiarNombresBD: [SHEET_ENTREGAS, SHEET_ACTIVIDADES, SHEET_MIEMBROS]
};
function cachePonerGrande_(cache, clave, texto, ttl) {
  // CacheService rechaza valores de más de ~100 KB: antes Entregas/Miembros grandes NUNCA se cacheaban (put fallaba en
  // silencio) y cada carga releía todas las hojas. Ahora se parte en trozos de 30.000 caracteres.
  const TAM = 30000, n = Math.max(1, Math.ceil(texto.length / TAM)), tok = Math.random().toString(36).slice(2, 8);
  const obj = {};
  for (let i = 0; i < n; i++) obj[clave + "_" + tok + "_" + i] = texto.substr(i * TAM, TAM);
  obj[clave] = n + ":" + tok;
  cache.putAll(obj, ttl);
}
function cacheLeerGrande_(cache, clave) {
  const meta = cache.get(clave);
  if (meta === null) return null;
  const p = String(meta).split(":"), n = Number(p[0]);
  const keys = []; for (let i = 0; i < n; i++) keys.push(clave + "_" + p[1] + "_" + i);
  const m = cache.getAll(keys);
  let out = "";
  for (let i = 0; i < n; i++) { if (m[keys[i]] === undefined) return null; out += m[keys[i]]; }
  return out;
}

function sheetToObjects(sheetName) {
  const cache = cacheScript_();
  const claveCache = claveCacheHoja_(sheetName);
  if (cache) {
    try {
      const cacheado = cacheLeerGrande_(cache, claveCache);
      if (cacheado !== null) return JSON.parse(cacheado);
    } catch (e) { /* cache corrupto o inaccesible */ }
  }
  const datos = sheetToObjectsSinCache_(sheetName);
  if (cache) {
    try { cachePonerGrande_(cache, claveCache, JSON.stringify(datos), CACHE_TTL_SEGUNDOS); }
    catch (e) { /* no se cachea, pero se sigue devolviendo el dato real */ }
  }
  return datos;
}
function sheetToObjectsSinCache_(sheetName) {
  const sheet = ss_().getSheetByName(sheetName);
  if (!sheet) return [];
  const values = sheet.getDataRange().getValues();
  const headers = values[0];
  const rows = values.slice(1);
  return rows
    .filter(row => row.some(cell => cell !== "" && cell !== null))
    .map(row => {
      const obj = {};
      headers.forEach((h, i) => {
        if (sheetName === SHEET_ACTIVIDADES && h === "streamHora" && Object.prototype.toString.call(row[i]) === "[object Date]" && !isNaN(row[i])) {
          obj[h] = Utilities.formatDate(row[i], Session.getScriptTimeZone(), "HH:mm");
        } else {
          obj[h] = row[i];
        }
      });
      return obj;
    });
}

// ============ ESCRITURA (doPost) ============
function doPost(e) {
  try {
    const T = { t0: Date.now() };
    const body = JSON.parse(e.postData.contents);
    const action = body.action;

    let sesionActual = null;
    if (ACCIONES_PUBLICAS.indexOf(action) === -1) {
      sesionActual = validarSesion_(body.token);
      if (!sesionActual || sesionActual.rol !== "staff") {
        return jsonResponse({ ok: false, error: "Sesión inválida o vencida. Iniciá sesión de nuevo con Google." });
      }
    }

    // NUEVO: para decidir a dónde va la analítica (anónima general vs log identificado de
    // Staff) necesitamos saber si quien llama tiene sesión de Staff — incluso en acciones
    // públicas como "trackUI" (cualquiera puede llamarla, staff incluido). El front-end YA manda
    // el token de sesión en cada request (ver payload.token en index.html), así que esto no
    // cambia nada de seguridad ni de permisos: solo clasifica de dónde viene el registro.
    const sesionParaAnalitica = sesionActual || validarSesion_(body.token);
    const esStaff = !!(sesionParaAnalitica && sesionParaAnalitica.rol === "staff");
    const emailStaff = esStaff ? sesionParaAnalitica.email : "";

    // PERF: antes se invalidaban TODAS las hojas ANTES de escribir (y la recarga posterior releía las 5). Ahora solo se
    // invalida lo que la acción toca, y DESPUÉS de escribir (si no, otra petición podía recachear datos viejos).
    const ACCIONES_SIN_INVALIDACION_CACHE = ["leerJoins", "guardarJoins", "resolverMedia", "loginGoogle", "logout", "obtenerEnlacesStaff", "obtenerClaveMiembro", "guardarEnlacesStaff", "testRecordatorio", "testCumpleanos", "testSeguridad", "addQueja", "addReporte", "registrarRangoVocal", "listarRangosVocales", "uploadImage", "uploadScript", "uploadAdjunto", "fetchSmulePhoto", "obtenerAnalitica", "obtenerAnaliticaStaff", "obtenerIntentosFallidos", "trackUI", "pendientes", "guardarTorneo", "obtenerModulos", "guardarModulos", "guardarDiasSin", "guardarAnuarioModo", "validarClaveMiembro"];
    const invalidarAlTerminar = ACCIONES_SIN_INVALIDACION_CACHE.indexOf(action) === -1;

    // Analítica: "trackUI" y "loginGoogle" se registran aparte más abajo (con su propia clave/
    // detalle). El resto de acciones ya validadas se reparten entre el log identificado de Staff
    // (si esStaff) o la analítica anónima general (si no).
    // NUEVO: si el front-end avisa notrack:true (modo "sin registro" del dispositivo), la acción
    // NO se anota en la analítica anónima. El log identificado de Staff se mantiene siempre
    // (es auditoría: quién hizo qué).
    const noTrack = body.notrack === true;
    if (action !== "trackUI" && action !== "loginGoogle" && action !== "guardarTorneo" && !(action === "addQueja" && esStaff)) { // el buzón no anota quién fue // guardarTorneo no se anota: cada guardado ya queda con su email en la hoja Competencia
      if (esStaff) registrarUsoStaff_(action, emailStaff);
      else if (!noTrack) registrarUso_(action);
    }

    T.previo = Date.now();
    try {
    switch (action) {
      // ============ LOGIN CON GOOGLE (v20) ============
      case "loginGoogle": {
        if (loginBloqueado_()) {
          return jsonResponse({ ok: false, error: "Demasiados intentos de login. Esperá unos minutos e intentá de nuevo." });
        }
        const verif = verificarTokenGoogle_(body.credential);
        if (!verif.ok) {
          registrarIntentoLoginFallido_(verif.error || "token_invalido");
          return jsonResponse({ ok: false, error: "No se pudo verificar tu cuenta de Google. Probá de nuevo." });
        }
        const email = verif.email.toLowerCase().trim();
        // Staff (hoja AccesoAutorizado) tiene prioridad; si no, miembro por correo1/correo2.
        const rol = obtenerRolPorEmail_(email) || (miembroPorCorreo_(email) ? "miembro" : null);
        if (!rol) {
          // Se anota, pero NO cuenta para el bloqueo: es una cuenta real de Google, y varios correos equivocados dejarían a todos sin entrar.
          registrarIntentoDetallado_("loginGoogle", "cuenta_no_autorizada: " + email, "", "");
          const webhook = PropertiesService.getScriptProperties().getProperty("WEBHOOK_SEGURIDAD");
          if (webhook) enviarWebhook(webhook, "🚨 **Intento de acceso de cuenta NO autorizada**\nCuenta de Google: " + email);
          return jsonResponse({ ok: false, error: "Tu cuenta (" + email + ") no está autorizada. Usa el correo que le diste al team o avisa a un admin." });
        }
        const token = rol === "staff" ? crearSesion_(email, rol) : crearSesionMiembro_(email);
        // Login siempre es un evento de Staff (obtenerRolPorEmail_ solo devuelve "staff" o null):
        // se registra en el log identificado, nunca en la analítica anónima.
        if (rol === "staff") registrarUsoStaff_("loginGoogle", email);
        else registrarUso_("loginGoogle_miembro");
        return jsonResponse({ ok: true, token: token, rol: rol, perfil: perfilSesion_({ email: email, rol: rol }) });
      }
      case "leerJoins": return jsonResponse(sesionParaAnalitica ? leerJoins_(body) : { ok: false, error: "Inicia sesión" });
      case "guardarJoins": return jsonResponse(puedeGuardarJoins_(sesionParaAnalitica, body.usuario) ? guardarJoins_(body) : { ok: false, error: "Solo puedes modificar tus joins" });
      case "editarMisRedes": return editarMisRedes_(sesionParaAnalitica, body.data);
      case "logout": cerrarSesion_(body.token); return jsonResponse({ ok: true });

      // ============ ACCESO DE MIEMBRO — CONTRASEÑA COMPARTIDA (v21) ============
      case "validarClaveMiembro": {
        if (claveMiembroValida_(body.clave)) {
          return jsonResponse({ ok: true });
        }
        if (pinFrenado_()) return jsonResponse({ ok: false, error: "Demasiados intentos. Espera 10 minutos o usa el enlace de miembros." });
        contarFalloPin_();
        registrarIntentoMiembroFallido_(body.clave);
        return jsonResponse({ ok: false, error: "Clave incorrecta." });
      }

      // Analítica de interacciones de UI (v16): si quien clickeó tiene sesión de Staff, se anota
      // identificado en AnalyticsStaff; si no, sigue siendo 100% anónimo en Analytics, igual que
      // siempre, y solo si la clave está en la lista blanca CLAVES_INTERACCION_UI.
      // (Con el modo "sin registro" activo el front-end ni siquiera la manda; si llegara con
      // notrack:true, se ignora igual.)
      case "trackUI":
        if (!noTrack && CLAVES_INTERACCION_UI.indexOf(body.clave) !== -1) {
          if (esStaff) registrarUsoStaff_(body.clave, emailStaff);
          else registrarUso_(body.clave);
        }
        return jsonResponse({ ok: true });

      case "proximas": return jsonResponse(proximas_(body)); // solo Staff (no está en ACCIONES_PUBLICAS)
      case "addActividad": return guardarActividadYAnunciar_(body.data, false);
      case "editActividad": return guardarActividadYAnunciar_(body.data, true);
      case "deleteActividad": return conCandadoEntregas_(() => deleteActividad(body.id));

      case "addEntrega": { body.data.fecha = new Date(); return conCandadoEntregas_(() => appendRow(SHEET_ENTREGAS, body.data)); }
      case "editEntrega": return conCandadoEntregas_(() => jsonResponse(editEntrega_(body.data)));
      case "deleteEntregas": return conCandadoEntregas_(() => deleteEntregas(body.ids));
      case "importarEntregas": return conCandadoEntregas_(() => jsonResponse(importarEntregas(body.idActividad)));
      case "asignarEntregas": return conCandadoEntregas_(() => jsonResponse(asignarEntregas(body.asignaciones)));
      case "agregarPeriodo": return agregarPeriodo(body.data);
      case "eliminarPeriodo": return eliminarPeriodo(body.id);

      case "addMiembro": return appendRow(SHEET_MIEMBROS, body.data);
      case "editMiembro": return updateRow(SHEET_MIEMBROS, "id", body.data.id, body.data);
      case "deleteMiembro": return deleteMiembro(body.id);
      case "moverMiembroAlBote": return moverMiembroAlBote_(body.id, body.motivo);
      case "restaurarDelBote": return restaurarDelBote_(body.id);
      case "eliminarDelBote": return eliminarDelBote_(body.id);
      case "addFalta": return addFalta(body.idMiembro, body.motivo, emailStaff);
      case "addFaltasMultiples": return addFaltasMultiples(body.ids, body.motivo, emailStaff);
      case "addStrike": return addStrike(body.idMiembro, body.motivo, emailStaff);
      case "addStrikePermanente": return addStrikePermanente(body.idMiembro, body.motivo, emailStaff);
      case "deleteHistorialCastigos": return deleteHistorialCastigos(body.ids);
      case "resetCastigos": return resetCastigos(body.idMiembro);
      case "resetStrikesGlobal": return resetStrikesGlobal();
      case "limpiarNombresBD": return jsonResponse(limpiarNombresBD());

      case "addToAnuario": return addToAnuario(body.idActividad, body.categoriaCorregida, body.destino, body.nombreUsuario, body.detalle, body.link);
      case "addToAnuarioLote": return addToAnuarioLote(body.idActividad, body.items, body.nombre, body.idAnuario);
      case "fusionarAnuario": return jsonResponse(fusionarAnuario_(body.idDestino, body.idsOrigen));
      case "guardarAnuarioModo": return guardarAnuarioModo_(body.modo);
      case "guardarAnuarioAnios": return guardarAnuarioAnios_(body.anios); // solo Staff
      case "editAnuario": return editAnuario_(body.data);
      case "deleteAnuario": return deleteAnuario(body.id);

      case "uploadImage": return jsonResponse(uploadToGithub(body.filename, body.base64Data, "imagenes"));
      case "uploadScript": return jsonResponse(uploadToGithub(body.filename, body.base64Data, "documentos"));
      case "uploadAdjunto": return jsonResponse(subirAdjunto_(body.filename, body.base64Data, esStaff));

      case "fetchSmulePhoto": return jsonResponse(extraerFotoSmule(body.smuleUrl));
      // Reproductor / descarga: saca el archivo de audio o video de un enlace de Smule o BandLab. Acción "pública" para que
      // la use cualquier Miembro, pero aquí adentro se exige sesión de Staff o la clave de Miembro (si no, cualquiera podría usar el servidor como proxy).
      case "resolverMedia": {
        if (!esStaff && !(sesionParaAnalitica && sesionParaAnalitica.rol === "miembro") && !claveMiembroValida_(body.clave)) return jsonResponse({ ok: false, error: "Sin acceso" });
        return jsonResponse(resolverMedia_(body.url));
      }
      // Descarga binaria protegida: la página recibe base64 y la guarda como Blob, sin CORS ni proxies públicos.
      case "descargarMedia": {
        if (!esStaff && !(sesionParaAnalitica && sesionParaAnalitica.rol === "miembro") && !claveMiembroValida_(body.clave)) return jsonResponse({ ok: false, error: "Sin acceso" });
        return jsonResponse(descargarMedia_(body.url));
      }
      // Sincroniza entregas desde la hoja de respuestas del formulario (solo agrega). Protegida: exige sesión de Staff (no está en ACCIONES_PUBLICAS).
      case "sincronizarEntregasForm": {
        if (body.idActividad) {
          const act = sheetToObjectsSinCache_(SHEET_ACTIVIDADES).filter(a => String(a.id) === String(body.idActividad))[0];
          if (!act) return jsonResponse({ ok: false, error: "No encontré la actividad" });
          return jsonResponse(sincronizarEntregasActividad_(act, { hoja: body.hoja, texto: body.texto }));
        }
        return jsonResponse(sincronizarEntregasFormularios_());
      }
      case "actualizarTodasLasFotos": return jsonResponse(actualizarTodasLasFotos());
      case "actualizarMapaMundo": return jsonResponse(actualizarMapaMundo());
      case "importarVip": return jsonResponse(importarVip_(body.perfiles, body.actualizarFoto === true));

      case "testRecordatorio": return testRecordatorio(body.idActividad);
      case "testCumpleanos": return testCumpleanos();
      case "testSeguridad": return testSeguridad();

      case "addQueja": return addQueja(body.data);
      case "addReporte": return addReporte(body.data);
      case "registrarRangoVocal": return registrarRangoVocal_(body.data, sesionParaAnalitica);
      case "pendientes": return jsonResponse(pendientes_(sesionParaAnalitica, body.op, body.data));
      case "miRangoVocal": return miRangoVocal_(sesionParaAnalitica);
      case "asignarRangoVocal": return asignarRangoVocal_(body.data); // solo Staff
      case "listarRangosVocales": return listarRangosVocales_();   // SOLO STAFF (no está en ACCIONES_PUBLICAS): herramienta oculta «Ver resultado de otra persona»

      case "obtenerEnlacesStaff": return jsonResponse({ ok: true, enlaces: obtenerTodosLosEnlaces() });
      case "guardarEnlacesStaff": return guardarEnlacesStaff(body.enlaces);

      // NUEVO: entrega la clave de Miembro a quien tenga sesión de Staff, para que Staff incluya
      // Miembro y, al salir de Staff, la persona siga como Miembro. No está en ACCIONES_PUBLICAS,
      // así que el chequeo del principio de doPost ya exige sesión de Staff válida.
      case "obtenerClaveMiembro": return jsonResponse({ ok: true, clave: PIN_MIEMBROS });

      // ============ MÓDULOS / COMPETENCIA (solo Staff: no están en ACCIONES_PUBLICAS) ============
      case "obtenerModulos": return jsonResponse({ ok: true, modulos: modulosEstado_() });
      case "guardarModulos": return guardarModulosStaff(body.modulos);
      case "guardarDiasSin": return guardarDiasSin_(body.config);
      case "guardarStreamAgenda": return guardarStreamAgenda_(body.config);
      case "guardarTorneo": return jsonResponse(competenciaGuardar_(body, emailStaff));

      case "obtenerAnalitica": return jsonResponse(obtenerAnalitica());
      case "obtenerAnaliticaStaff": return jsonResponse(obtenerAnaliticaStaff(body.limite, body.emailFiltro));
      case "obtenerIntentosFallidos": return jsonResponse(obtenerIntentosFallidos(body.limite));

      default: return jsonResponse({ ok: false, error: "Acción desconocida: " + action });
    }
    } finally {
      T.accion = Date.now();
      if (invalidarAlTerminar) invalidarCacheSheets_(HOJAS_POR_ACCION[action]);
      T.fin = Date.now();
      // Tiempos (ms) por fase: previo = sesión + analítica; accion = la escritura en sí; invalidar = limpiar caché.
      console.log("[TIEMPOS] " + action + " previo=" + (T.previo - T.t0) + " accion=" + (T.accion - T.previo) + " invalidar=" + (T.fin - T.accion) + " total=" + (T.fin - T.t0));
    }
  } catch (err) {
    return jsonResponse({ ok: false, error: err.message });
  }
}

// ============ VERIFICACIÓN DE TOKEN DE GOOGLE (v20) ============
function verificarTokenGoogle_(idToken) {
  if (!idToken) return { ok: false, error: "sin_token" };
  try {
    const resp = UrlFetchApp.fetch(
      "https://oauth2.googleapis.com/tokeninfo?id_token=" + encodeURIComponent(idToken),
      { muteHttpExceptions: true }
    );
    if (resp.getResponseCode() !== 200) return { ok: false, error: "token_rechazado_por_google" };
    const payload = JSON.parse(resp.getContentText());
    if (payload.aud !== GOOGLE_CLIENT_ID) return { ok: false, error: "token_de_otra_app" };
    if (payload.email_verified !== "true" && payload.email_verified !== true) return { ok: false, error: "email_no_verificado" };
    if (!payload.email) return { ok: false, error: "sin_email" };
    return { ok: true, email: payload.email };
  } catch (e) {
    return { ok: false, error: "error_verificando_token" };
  }
}

// ============ ROL DE STAFF POR EMAIL (v20, ajustado en v21) ============
function obtenerRolPorEmail_(email) {
  const ss = ss_();
  let sheet = ss.getSheetByName(SHEET_ACCESO);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_ACCESO);
    sheet.appendRow(["email", "rol", "nombre", "activo"]);
    sheet.setFrozenRows(1);
    return null;
  }
  if (sheet.getLastRow() < 2) return null;
  const valores = sheet.getRange(2, 1, sheet.getLastRow() - 1, Math.max(4, sheet.getLastColumn())).getValues();
  for (let i = 0; i < valores.length; i++) {
    const fila = valores[i];
    const filaEmail = String(fila[0] || "").toLowerCase().trim();
    if (filaEmail === email) {
      const activo = fila[3];
      if (activo === false || String(activo).toUpperCase() === "FALSE") return null;
      const rol = String(fila[1] || "").toLowerCase().trim();
      return (rol === "staff") ? rol : null;
    }
  }
  return null;
}
function agregarAccesoInicial(email, rol) {
  if (!email || rol !== "staff") {
    Logger.log('Uso: agregarAccesoInicial("correo@gmail.com", "staff")  -- el acceso de Miembro es el PIN compartido, no va acá');
    return;
  }
  const ss = ss_();
  let sheet = ss.getSheetByName(SHEET_ACCESO);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_ACCESO);
    sheet.appendRow(["email", "rol", "nombre", "activo"]);
    sheet.setFrozenRows(1);
  }
  sheet.appendRow([email.toLowerCase().trim(), rol, "", true]);
  Logger.log("Acceso agregado: " + email + " -> " + rol);
}

// ============ SESIONES (v20) ============
function crearSesion_(email, rol) {
  const token = Utilities.getUuid();
  CacheService.getScriptCache().put("sesion_" + token, JSON.stringify({ email: email, rol: rol }), DURACION_SESION_SEGUNDOS);
  return token;
}
function validarSesion_(token) {
  if (!token) return null;
  if (String(token).indexOf("m.") === 0) return validarSesionMiembro_(String(token));
  try {
    const raw = CacheService.getScriptCache().get("sesion_" + token);
    return raw ? JSON.parse(raw) : null;
  } catch (e) { return null; }
}
function cerrarSesion_(token) {
  if (!token) return;
  try { CacheService.getScriptCache().remove("sesion_" + token); } catch (e) { /* nunca romper el logout */ }
}

// ============ INICIO DE SESIÓN DE MIEMBROS (correo1 / correo2 de la hoja Miembros) ============
// El token va firmado y no vence. Quitar el correo de la hoja le quita el acceso (tarda hasta 1 minuto).
function esColumnaCorreo_(h) { return /^correo[ _]?\d*$/i.test(String(h).trim()); }
function sinCorreos_(lista) { // los correos NUNCA salen del servidor
  return lista.map(function (m) {
    const copia = {};
    Object.keys(m).forEach(function (k) { if (!esColumnaCorreo_(k)) copia[k] = m[k]; });
    return copia;
  });
}
function miembroPorCorreo_(email) {
  const buscado = String(email || "").toLowerCase().trim();
  if (!buscado) return null;
  return sheetToObjects(SHEET_MIEMBROS).find(function (m) {
    return Object.keys(m).some(function (k) { return esColumnaCorreo_(k) && String(m[k]).toLowerCase().trim() === buscado; });
  }) || null;
}
function perfilSesion_(sesion) {
  const m = miembroPorCorreo_(sesion.email);
  return { rol: sesion.rol, id: m ? m.id : "", nombre: m ? String(m.nombre || "") : "", avatarUrl: m ? String(m.avatarUrl || "") : "" };
}
function firmarSesion_(datos) {
  const props = PropertiesService.getScriptProperties();
  let secreto = props.getProperty("SECRETO_SESION");
  if (!secreto) { secreto = Utilities.getUuid() + Utilities.getUuid(); props.setProperty("SECRETO_SESION", secreto); }
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(datos, secreto));
}
function crearSesionMiembro_(email) {
  const datos = Utilities.base64EncodeWebSafe(JSON.stringify({ e: email }), Utilities.Charset.UTF_8);
  return "m." + datos + "." + firmarSesion_(datos);
}
function validarSesionMiembro_(token) {
  const p = token.split(".");
  if (p.length !== 3 || firmarSesion_(p[1]) !== p[2]) return null;
  const d = JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(p[1])).getDataAsString());
  // Si falla la lectura de la hoja se lanza el error (no se cierra la sesión por un fallo temporal).
  return miembroPorCorreo_(d.e) ? { email: d.e, rol: "miembro" } : null;
}

// Cada quien edita SOLO sus redes (la fila se busca por el correo de la sesión, nunca por lo que mande la app).
const REDES_EDITABLES = ["usuarioDiscord", "usuarioBandlab", "usuarioInstagram", "usuarioYoutube", "telefono"];
function editarMisRedes_(sesion, datos) {
  const m = sesion && miembroPorCorreo_(sesion.email);
  if (!m) return jsonResponse({ ok: false, error: "Inicia sesión para editar tu tarjeta" });
  const limpio = {};
  REDES_EDITABLES.forEach(function (k) {
    if (!datos || datos[k] === undefined) return;
    const v = String(datos[k]).trim().slice(0, 100);
    limpio[k] = k === "telefono" ? v.replace(/\D/g, "") : v.replace(/^[=+\-@\s]+/, "");
  });
  return updateRow(SHEET_MIEMBROS, "id", m.id, limpio);
}

// Mis pendientes: hoja "Pendientes" (idMiembro | id | datos). Cada quien ve y cambia SOLO lo suyo.
function pendientes_(sesion, op, data) {
  const yo = sesion && miembroPorCorreo_(sesion.email);
  if (!yo) return { ok: false, error: "Inicia sesión para ver tus pendientes" };
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    let h = ss_().getSheetByName("Pendientes");
    if (!h) { h = ss_().insertSheet("Pendientes"); h.appendRow(["idMiembro", "id", "datos"]); h.setFrozenRows(1); }
    const vals = h.getDataRange().getValues();
    const mias = [];
    for (let r = 1; r < vals.length; r++) if (String(vals[r][0]) === String(yo.id)) mias.push({ fila: r + 1, id: String(vals[r][1]), json: vals[r][2] });
    if (op === "guardar" || op === "borrar") {
      const id = String((data && data.id) || "").replace(/[^a-z0-9]/gi, "").slice(0, 30);
      if (!id) return { ok: false, error: "Falta el id" };
      const i = mias.findIndex(function (m) { return m.id === id; });
      if (op === "borrar") {
        if (i !== -1) { h.deleteRow(mias[i].fila); mias.splice(i, 1); }
      } else {
        const json = JSON.stringify(Object.assign({}, data, { id: id }));
        if (json.length > 45000) return { ok: false, error: "La tarea es demasiado larga" };
        if (i === -1 && mias.length >= 200) return { ok: false, error: "Llegaste a 200 tareas; borra algunas" };
        const fila = i === -1 ? h.getLastRow() + 1 : mias[i].fila;
        h.getRange(fila, 1, 1, 3).setNumberFormat("@").setValues([[String(yo.id), id, json]]);
        if (i === -1) mias.push({ id: id, json: json }); else mias[i].json = json;
      }
    }
    const lista = [];
    mias.forEach(function (m) { try { lista.push(JSON.parse(m.json)); } catch (e) {} });
    return { ok: true, lista: lista };
  } finally { lock.releaseLock(); }
}

// Joins: hace falta sesión; un miembro solo modifica los suyos, Staff los de todos.
function puedeGuardarJoins_(sesion, usuario) {
  if (!sesion) return false;
  if (sesion.rol === "staff") return true;
  const m = miembroPorCorreo_(sesion.email);
  return !!m && normJoin_(m.usuarioSmule || m.nombre) === normJoin_(usuario);
}

// ============ BLOQUEO LIVIANO CONTRA ABUSO DE loginGoogle (v20) ============
function loginBloqueado_() {
  return CacheService.getScriptCache().get("bloqueo_login") === "1";
}
function registrarIntentoLoginFallido_(detalle) {
  registrarIntentoDetallado_("loginGoogle", detalle, "", "");
  const cache = CacheService.getScriptCache();
  const intentos = (Number(cache.get("intentos_login")) || 0) + 1;
  cache.put("intentos_login", String(intentos), 300);
  if (intentos >= LIMITE_INTENTOS_LOGIN) {
    cache.put("bloqueo_login", "1", DURACION_BLOQUEO_LOGIN_SEGUNDOS);
    cache.remove("intentos_login");
  }
}
function resetBloqueos() {
  CacheService.getScriptCache().removeAll(["bloqueo_login", "intentos_login", "bloqueo_miembro", "intentos_miembro"]);
  Logger.log("Bloqueos reseteados ✅");
}

// ============ REGISTRO DE INTENTOS FALLIDOS DEL PIN DE MIEMBRO (v43) ============
function registrarIntentoMiembroFallido_(valorIntentado) {
  registrarIntentoDetallado_("miembro_invalido", valorIntentado, "", "");
}

// ============ HISTORIAL COMPLETO DE INTENTOS (v18, adaptado a v20) ============
function registrarIntentoDetallado_(tipo, valorIntentado, ip, ubicacion) {
  try {
    const ss = ss_();
    let sheet = ss.getSheetByName(SHEET_INTENTOS_FALLIDOS);
    if (!sheet) {
      sheet = ss.insertSheet(SHEET_INTENTOS_FALLIDOS);
      sheet.appendRow(["Timestamp", "Tipo", "Detalle"]);
      sheet.setFrozenRows(1);
    }
    const ahora = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "dd/MM/yyyy HH:mm:ss");
    sheet.appendRow([ahora, tipo, String(valorIntentado || "")]);
  } catch (e) {
    // nunca romper el flujo real de login/rechazo.
  }
}
function obtenerIntentosFallidos(limite) {
  const tope = Math.min(Number(limite) || 200, 500);
  const sheet = ss_().getSheetByName(SHEET_INTENTOS_FALLIDOS);
  if (!sheet || sheet.getLastRow() < 2) return { ok: true, datos: [], total: 0 };
  const totalFilas = sheet.getLastRow() - 1;
  const desde = Math.max(2, sheet.getLastRow() - tope + 1);
  const valores = sheet.getRange(desde, 1, sheet.getLastRow() - desde + 1, 3).getValues();
  const datos = valores
    .map(f => ({ timestamp: f[0], tipo: f[1], detalle: f[2] }))
    .reverse();
  return { ok: true, datos: datos, total: totalFilas };
}

// ============ HELPERS DE FILAS ============
function appendRow(sheetName, dataObj) {
  asegurarColumnaInstagram_(sheetName, dataObj);
  const sheet = ss_().getSheetByName(sheetName);
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  dataObj = normalizarDatosAntesDeGuardar(sheetName, dataObj);
  const row = headers.map(h => (dataObj[h] !== undefined ? dataObj[h] : ""));
  sheet.appendRow(row);
  guardarHoraComoTexto(sheet, sheet.getLastRow(), headers, dataObj);
  return jsonResponse({ ok: true });
}
function updateRow(sheetName, keyColumn, keyValue, dataObj) {
  asegurarColumnaInstagram_(sheetName, dataObj);
  const sheet = ss_().getSheetByName(sheetName);
  dataObj = normalizarDatosAntesDeGuardar(sheetName, dataObj);
  // PERF: updateRow solo se usa en hojas chicas (Actividades, Miembros, Anuario): una sola lectura de la hoja y una
  // sola escritura de la fila (antes: 1 setValue por columna). Las celdas que no cambian conservan su fórmula si tenían.
  const values = sheet.getDataRange().getValues();
  const headers = values[0];
  const keyIndex = headers.indexOf(keyColumn);
  let fila = -1;
  if (keyIndex > -1) for (let r = 1; r < values.length; r++) if (String(values[r][keyIndex]) === String(keyValue)) { fila = r + 1; break; }
  if (fila === -1) return jsonResponse({ ok: false, error: "No se encontró la fila con " + keyColumn + " = " + keyValue });
  const rango = sheet.getRange(fila, 1, 1, headers.length);
  const vals = values[fila - 1].slice(), forms = rango.getFormulas()[0];
  headers.forEach((h, c) => {
    if (dataObj[h] !== undefined) vals[c] = dataObj[h];
    else if (forms[c]) vals[c] = forms[c];
  });
  rango.setValues([vals]);
  guardarHoraComoTexto(sheet, fila, headers, dataObj);
  return jsonResponse({ ok: true });
}

function limpiarNombre(valor) {
  return String(valor || "").replace(/@/g, "").replace(/\s{2,}/g, " ").trim();
}
function limpiarUsuarioSmuleGS(raw) {
  if (!raw) return "";
  let v = String(raw).trim();
  v = v.replace(/^https?:\/\/(www\.)?smule\.com\//i, "");
  v = v.replace(/^@/, "");
  v = v.split(/[?#/]/)[0];
  return v.trim();
}
function limpiarUsuarioBandlabGS(raw) {
  if (!raw) return "";
  let v = String(raw).trim();
  v = v.replace(/^https?:\/\/(www\.)?bandlab\.com\//i, "");
  v = v.replace(/^@/, "");
  v = v.split(/[?#/]/)[0];
  return v.trim();
}
function limpiarUsuarioInstagramGS(raw) {
  if (!raw) return "";
  let v = String(raw).trim();
  v = v.replace(/^https?:\/\/(www\.)?instagram\.com\//i, "");
  v = v.replace(/^@/, "");
  v = v.split(/[?#/]/)[0];
  return v.trim();
}
// Columnas opcionales de Miembros que se CREAN SOLAS al guardar un miembro que las trae:
//  - usuarioInstagram (perfiles)
//  - notaBaja / notaAlta (notas exactas del rango vocal para el piano, ej: "C3" y "A5"; opcionales)
const COLUMNAS_OPCIONALES_MIEMBROS_ = ["usuarioInstagram", "notaBaja", "notaAlta"];
function asegurarColumnaInstagram_(sheetName, dataObj) {
  if (sheetName !== SHEET_MIEMBROS || !dataObj) return;
  const faltantes = COLUMNAS_OPCIONALES_MIEMBROS_.filter(c => dataObj[c] !== undefined);
  if (!faltantes.length) return;
  const sheet = ss_().getSheetByName(sheetName);
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(String);
  faltantes.forEach(nombre => {
    if (headers.indexOf(nombre) !== -1) return;
    const nueva = headers.length + 1;
    if (sheet.getMaxColumns() < nueva) sheet.insertColumnsAfter(sheet.getMaxColumns(), nueva - sheet.getMaxColumns());
    sheet.getRange(1, nueva).setValue(nombre);
    headers.push(nombre);
  });
}
// Nota musical válida en formato inglés ("C3", "F#4", "Bb2"); cualquier otra cosa se guarda vacía (= sin nota registrada).
function limpiarNotaGS_(raw) {
  const v = String(raw == null ? "" : raw).trim();
  const m = v.match(/^([A-Ga-g])([#b]?)(-?\d{1,2})$/);
  return m ? m[1].toUpperCase() + m[2] + m[3] : "";
}
function normalizarHoraStream(valor) {
  const texto = String(valor || "").trim();
  const m = texto.match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return texto;
  return String(Math.min(23, Number(m[1]))).padStart(2, "0") + ":" + m[2];
}
function normalizarDatosAntesDeGuardar(sheetName, dataObj) {
  const copia = Object.assign({}, dataObj);
  if (sheetName === SHEET_ACTIVIDADES && copia.streamHora !== undefined) copia.streamHora = normalizarHoraStream(copia.streamHora);
  if (sheetName === SHEET_ENTREGAS && copia.nombreUsuario !== undefined) copia.nombreUsuario = limpiarNombre(copia.nombreUsuario);
  if (sheetName === SHEET_MIEMBROS && copia.usuarioSmule !== undefined) copia.usuarioSmule = limpiarUsuarioSmuleGS(copia.usuarioSmule);
  if (sheetName === SHEET_MIEMBROS && copia.usuarioBandlab !== undefined) copia.usuarioBandlab = limpiarUsuarioBandlabGS(copia.usuarioBandlab);
  if (sheetName === SHEET_MIEMBROS && copia.usuarioInstagram !== undefined) copia.usuarioInstagram = limpiarUsuarioInstagramGS(copia.usuarioInstagram);
  if (sheetName === SHEET_MIEMBROS && copia.notaBaja !== undefined) copia.notaBaja = limpiarNotaGS_(copia.notaBaja);
  if (sheetName === SHEET_MIEMBROS && copia.notaAlta !== undefined) copia.notaAlta = limpiarNotaGS_(copia.notaAlta);
  return copia;
}
function guardarHoraComoTexto(sheet, fila, headers, dataObj) {
  if (dataObj.streamHora === undefined) return;
  const columna = headers.indexOf("streamHora");
  if (columna > -1) sheet.getRange(fila, columna + 1).setNumberFormat("@").setValue(String(dataObj.streamHora || ""));
}
function findRowIndexByKey(sheet, keyColumn, keyValue) {
  // PERF: lee SOLO la columna clave (antes getDataRange().getValues() de toda la hoja).
  const lastCol = sheet.getLastColumn(), lastRow = sheet.getLastRow();
  if (lastRow < 2 || lastCol < 1) return -1;
  const keyIndex = sheet.getRange(1, 1, 1, lastCol).getValues()[0].indexOf(keyColumn);
  if (keyIndex === -1) return -1;
  const col = sheet.getRange(2, keyIndex + 1, lastRow - 1, 1).getValues();
  const buscado = String(keyValue);
  for (let r = 0; r < col.length; r++) if (String(col[r][0]) === buscado) return r + 2;
  return -1;
}
// Borra filas (números 1-based) agrupando las contiguas: 1 llamada por bloque en vez de 1 por fila.
function borrarFilasAgrupado_(sheet, filas) {
  const orden = filas.slice().sort((x, y) => y - x);
  let i = 0;
  while (i < orden.length) {
    let j = i;
    while (j + 1 < orden.length && orden[j + 1] === orden[j] - 1) j++;
    sheet.deleteRows(orden[j], j - i + 1);
    i = j + 1;
  }
}

function deleteActividad(id) {
  const ss = ss_();
  const actSheet = ss.getSheetByName(SHEET_ACTIVIDADES);
  const rowIdx = findRowIndexByKey(actSheet, "id", id);
  if (rowIdx === -1) return jsonResponse({ ok: false, error: "Actividad no encontrada" });
  guardarEnPapelera("actividad", filaAObjeto(actSheet, rowIdx));
  actSheet.deleteRow(rowIdx);
  const entSheet = ss.getSheetByName(SHEET_ENTREGAS);
  if (entSheet && entSheet.getLastRow() > 1) {
    const headers = entSheet.getRange(1, 1, 1, entSheet.getLastColumn()).getValues()[0];
    const idActIdx = headers.indexOf("idActividad");
    if (idActIdx > -1) {
      const col = entSheet.getRange(2, idActIdx + 1, entSheet.getLastRow() - 1, 1).getValues();
      const filas = [];
      for (let r = 0; r < col.length; r++) if (String(col[r][0]) === String(id)) filas.push(r + 2);
      if (filas.length) borrarFilasAgrupado_(entSheet, filas);
    }
  }
  return jsonResponse({ ok: true });
}

function deleteAnuario(id) {
  const sheet = ss_().getSheetByName(SHEET_ANUARIO);
  if (!sheet) return jsonResponse({ ok: false, error: "No existe la hoja 'Anuario'" });
  const rowIdx = findRowIndexByKey(sheet, "id", id);
  if (rowIdx === -1) return jsonResponse({ ok: false, error: "Tarjeta de Anuario no encontrada" });
  guardarEnPapelera("anuario", filaAObjeto(sheet, rowIdx));
  sheet.deleteRow(rowIdx);
  return jsonResponse({ ok: true });
}

function deleteEntregas(ids) {
  if (!ids || !ids.length) return jsonResponse({ ok: false, error: "No se recibieron ids" });
  const sheet = ss_().getSheetByName(SHEET_ENTREGAS);
  const values = sheet.getDataRange().getValues();
  const headers = values[0];
  const idIdx = headers.indexOf("id");
  const idsSet = new Set(ids.map(String));
  const filas = [], copias = [];
  for (let r = 1; r < values.length; r++) {
    if (idsSet.has(String(values[r][idIdx]))) {
      filas.push(r + 1);
      const o = {}; headers.forEach((h, i) => { o[h] = values[r][i]; }); // ya leído: sin releer cada fila
      copias.push(o);
    }
  }
  if (filas.length) { guardarEnPapeleraLote_("entrega", copias); borrarFilasAgrupado_(sheet, filas); }
  return jsonResponse({ ok: true });
}

// Guarda de una sola pasada el idMiembro de una o varias entregas. "asignaciones" es un array
// de {id, idMiembro} — idMiembro puede venir vacío ("") para dejar la entrega sin asignar, o con
// varios ids separados por coma para entregas grupales. Una sola lectura/escritura de la hoja,
// sin importar cuántas asignaciones vengan juntas (así "Asignar automáticamente" no hace decenas
// de requests sueltas).
// Edita una entrega en su misma fila: la fecha, el id y la actividad no se tocan.
function editEntrega_(data) {
  if (!data || !data.id) return { ok: false, error: "Falta el id de la entrega" };
  const sheet = ss_().getSheetByName(SHEET_ENTREGAS);
  if (!sheet) return { ok: false, error: "No existe la hoja 'Entregas'" };
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  const fila = findRowIndexByKey(sheet, "id", data.id);
  if (fila === -1) return { ok: false, error: "No se encontró la entrega (puede que ya la hayan borrado)" };
  const limpio = normalizarDatosAntesDeGuardar(SHEET_ENTREGAS, data);
  ["nombreUsuario", "detalleEntrega", "linkGrabacion", "idMiembro"].forEach(campo => {
    const col = headers.indexOf(campo);
    if (col === -1 || limpio[campo] === undefined) return;
    let v = String(limpio[campo] == null ? "" : limpio[campo]);
    if (/^[=+\-@]/.test(v)) v = "'" + v; // que no se ejecute como fórmula
    sheet.getRange(fila, col + 1).setValue(v);
  });
  invalidarCacheSheets_([SHEET_ENTREGAS]);
  return { ok: true };
}

function asignarEntregas(asignaciones) {
  if (!asignaciones || !asignaciones.length) return { ok: false, error: "No se recibieron asignaciones" };
  const sheet = ss_().getSheetByName(SHEET_ENTREGAS);
  if (!sheet) return { ok: false, error: "No existe la hoja 'Entregas'" };
  const lastCol = sheet.getLastColumn(), lastRow = sheet.getLastRow();
  const headers = sheet.getRange(1, 1, 1, lastCol).getValues()[0];
  const idIdx = headers.indexOf("id");
  const idMiembroIdx = headers.indexOf("idMiembro");
  if (idIdx === -1) return { ok: false, error: "Falta la columna 'id' en la hoja Entregas" };
  if (idMiembroIdx === -1) return { ok: false, error: "Falta la columna 'idMiembro' en la hoja Entregas (agregala en el encabezado, ver PASO 1 del parche v22)" };
  // v23: .trim() tolera espacios invisibles; si un id no matchea se contesta ok:false con el/los id(s) en vez de fingir.
  // PERF: se leen solo las 2 columnas necesarias y se escribe la columna idMiembro de UNA vez (antes: un setValue por fila).
  const mapa = {};
  asignaciones.forEach(a => { mapa[String(a.id).trim()] = String(a.idMiembro || ""); });
  const idsSinEncontrar = new Set(Object.keys(mapa));
  let actualizados = 0;
  if (lastRow >= 2) {
    const n = lastRow - 1;
    const ids = sheet.getRange(2, idIdx + 1, n, 1).getValues();
    const rangoMiembro = sheet.getRange(2, idMiembroIdx + 1, n, 1);
    const actual = rangoMiembro.getValues();
    for (let r = 0; r < n; r++) {
      const idFila = String(ids[r][0]).trim();
      if (Object.prototype.hasOwnProperty.call(mapa, idFila)) {
        actual[r][0] = mapa[idFila];
        idsSinEncontrar.delete(idFila);
        actualizados++;
      }
    }
    if (actualizados) rangoMiembro.setValues(actual);
  }
  invalidarCacheSheets_([SHEET_ENTREGAS]);
  if (idsSinEncontrar.size) {
    return {
      ok: false,
      error: "Se guardaron " + actualizados + " de " + asignaciones.length + ", pero no se encontró en la hoja el id: " + Array.from(idsSinEncontrar).join(", ") + " (revisá que no tenga espacios de más o que la fila no se haya borrado)"
    };
  }
  return { ok: true, actualizados: actualizados };
}

// ---------- Periodos de Chambeadores (v24) ----------
// Reemplaza la "temporada única" manual de v22/v23 (un solo corte que se movía hacia adelante)
// por periodos con nombre y rango de fechas propios (ej: "2026", del 1 ene al 31 dic), definidos
// a mano por Staff. El front-end arma el top de cada periodo contando las Entregas cuya Actividad
// tenga fechaFin (fecha de entrega de la actividad) dentro de ese rango, con la "fecha" de la
// Entrega (fecha de envío, se llena sola al crearse — ver addEntrega) como respaldo. La hoja se
// crea sola la primera vez que se agrega un periodo, no hace falta prepararla a mano.
function ensureSheetPeriodos_() {
  const ss = ss_();
  let sheet = ss.getSheetByName(SHEET_PERIODOS);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_PERIODOS);
    sheet.appendRow(["id", "nombre", "fechaInicio", "fechaFin"]);
  }
  return sheet;
}
function agregarPeriodo(data) {
  if (!data || !String(data.nombre || "").trim() || !data.fechaInicio || !data.fechaFin) {
    return jsonResponse({ ok: false, error: "Faltan datos del periodo (nombre, fecha inicio, fecha fin)" });
  }
  const sheet = ensureSheetPeriodos_();
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  const row = headers.map(h => (data[h] !== undefined ? data[h] : ""));
  sheet.appendRow(row);
  return jsonResponse({ ok: true });
}
function eliminarPeriodo(id) {
  const sheet = ss_().getSheetByName(SHEET_PERIODOS);
  if (!sheet) return jsonResponse({ ok: false, error: "No existe la hoja 'Periodos'" });
  const rowIdx = findRowIndexByKey(sheet, "id", id);
  if (rowIdx === -1) return jsonResponse({ ok: false, error: "Periodo no encontrado" });
  sheet.deleteRow(rowIdx);
  return jsonResponse({ ok: true });
}

function importarEntregas(idActividad) {
  const impSheet = ss_().getSheetByName(SHEET_IMPORTAR);
  if (!impSheet) return { ok: false, error: "No existe la hoja 'Importar'" };
  const values = impSheet.getDataRange().getValues();
  if (values.length < 2) return { ok: false, error: "La hoja Importar está vacía" };
  const headers = values[0];
  const rows = values.slice(1).filter(r => r.some(c => c !== "" && c !== null));
  if (rows.length === 0) return { ok: false, error: "La hoja Importar está vacía" };

  const nombreIdx = headers.indexOf("nombreUsuario");
  const detalleIdx = headers.indexOf("detalleEntrega");
  const linkIdx = headers.indexOf("linkGrabacion");

  const actSheet = ss_().getSheetByName(SHEET_ACTIVIDADES);
  const actRowIdx = findRowIndexByKey(actSheet, "id", idActividad);
  const actividadOrigen = actRowIdx === -1 ? {} : filaAObjeto(actSheet, actRowIdx);
  const tituloActividad = actividadOrigen.titulo || "";
  const categoriaActividad = actividadOrigen.categoria || "";

  const entSheet = ss_().getSheetByName(SHEET_ENTREGAS);
  const entHeaders = entSheet.getRange(1, 1, 1, entSheet.getLastColumn()).getValues()[0];
  const marca = new Date().getTime();

  let creadas = 0;
  const nuevasFilas = [];
  rows.forEach((r, i) => {
    separarNombresEntrega(r[nombreIdx]).forEach((nombre, j) => {
      const newRow = {
        id: "ENT-" + marca + "-" + i + "-" + j, idActividad: idActividad, tituloActividad: tituloActividad,
        categoria: categoriaActividad, fecha: new Date(),
        nombreUsuario: nombre, detalleEntrega: r[detalleIdx], linkGrabacion: r[linkIdx]
      };
      nuevasFilas.push(entHeaders.map(h => (newRow[h] !== undefined ? newRow[h] : "")));
      creadas++;
    });
  });
  // PERF: todas las entregas importadas se escriben de una sola vez (antes un appendRow por entrega).
  if (nuevasFilas.length) entSheet.getRange(entSheet.getLastRow() + 1, 1, nuevasFilas.length, entHeaders.length).setValues(nuevasFilas);

  if (impSheet.getLastRow() > 1) impSheet.getRange(2, 1, impSheet.getLastRow() - 1, impSheet.getLastColumn()).clearContent();
  return { ok: true, count: creadas };
}

function separarNombresEntrega(valor) {
  const limpio = limpiarNombre(valor);
  return limpio ? limpio.split(/\s*(?:,|\s+y\s+|\s+-\s+)\s*/i).map(limpiarNombre).filter(Boolean) : [];
}

function limpiarNombresBD() {
  let actualizados = 0;
  const entregas = ss_().getSheetByName(SHEET_ENTREGAS);
  if (entregas) {
    const datos = entregas.getDataRange().getValues(), encabezados = datos[0], columna = encabezados.indexOf("nombreUsuario");
    if (columna > -1) for (let r = 1; r < datos.length; r++) {
      const limpio = limpiarNombre(datos[r][columna]);
      if (limpio !== datos[r][columna]) { entregas.getRange(r + 1, columna + 1).setValue(limpio); actualizados++; }
    }
  }
  const actividades = ss_().getSheetByName(SHEET_ACTIVIDADES);
  if (actividades) {
    const datos = actividades.getDataRange().getValues(), encabezados = datos[0];
    ["ganadorCanto", "ganadorDoblaje", "mencionesHonorificas"].forEach(campo => {
      const columna = encabezados.indexOf(campo);
      if (columna > -1) for (let r = 1; r < datos.length; r++) {
        const limpio = String(datos[r][columna] || "").replace(/@/g, "");
        if (limpio !== datos[r][columna]) { actividades.getRange(r + 1, columna + 1).setValue(limpio); actualizados++; }
      }
    });
  }
  const miembros = ss_().getSheetByName(SHEET_MIEMBROS);
  if (miembros) {
    const datos = miembros.getDataRange().getValues(), encabezados = datos[0];
    const colSmule = encabezados.indexOf("usuarioSmule"), colBandlab = encabezados.indexOf("usuarioBandlab");
    for (let r = 1; r < datos.length; r++) {
      if (colSmule > -1) {
        const limpio = limpiarUsuarioSmuleGS(datos[r][colSmule]);
        if (limpio !== datos[r][colSmule]) { miembros.getRange(r + 1, colSmule + 1).setValue(limpio); actualizados++; }
      }
      if (colBandlab > -1) {
        const limpio = limpiarUsuarioBandlabGS(datos[r][colBandlab]);
        if (limpio !== datos[r][colBandlab]) { miembros.getRange(r + 1, colBandlab + 1).setValue(limpio); actualizados++; }
      }
    }
  }
  return { ok: true, actualizados: actualizados };
}

function deleteMiembro(id) {
  const sheet = ss_().getSheetByName(SHEET_MIEMBROS);
  const rowIdx = findRowIndexByKey(sheet, "id", id);
  if (rowIdx === -1) return jsonResponse({ ok: false, error: "Miembro no encontrado" });
  guardarEnPapelera("miembro", filaAObjeto(sheet, rowIdx));
  sheet.deleteRow(rowIdx);
  return jsonResponse({ ok: true });
}

// ============ EL BOTE (papelera de miembros) ============
// «Eliminar» un miembro desde la app lo MUEVE a la hoja "Bote" conservando su id: ese id nunca se reutiliza y las
// entregas / medallas / HistorialCastigos siguen ligados a la misma persona. Desde el Bote se restaura o se borra para siempre.
// Las filas se copian emparejando por NOMBRE de columna (no por posición), así que Miembros y Bote pueden tener orden distinto.
function asegurarHojaBote_() {
  const ss = ss_();
  const miembros = ss.getSheetByName(SHEET_MIEMBROS);
  const deseadas = [];
  miembros.getRange(1, 1, 1, miembros.getLastColumn()).getValues()[0].forEach(h => { h = String(h).trim(); if (h && deseadas.indexOf(h) === -1) deseadas.push(h); });
  ["fechaBote", "motivoBote"].forEach(c => { if (deseadas.indexOf(c) === -1) deseadas.push(c); });
  let bote = ss.getSheetByName(SHEET_BOTE);
  if (!bote) {
    bote = ss.insertSheet(SHEET_BOTE);
    bote.getRange(1, 1, 1, deseadas.length).setValues([deseadas]).setFontWeight("bold");
    bote.setFrozenRows(1);
    return bote;
  }
  // Si después se agregan columnas a Miembros, se agregan también al Bote (sin tocar las existentes).
  const actuales = bote.getRange(1, 1, 1, Math.max(1, bote.getLastColumn())).getValues()[0].map(h => String(h).trim());
  deseadas.forEach(h => {
    if (actuales.indexOf(h) === -1) { bote.getRange(1, actuales.length + 1).setValue(h).setFontWeight("bold"); actuales.push(h); }
  });
  return bote;
}
// Copia la fila `filaOrigen` de `origen` al final de `destino`, emparejando columnas por nombre.
function copiarFilaPorEncabezado_(origen, filaOrigen, destino, extras) {
  const encO = origen.getRange(1, 1, 1, origen.getLastColumn()).getValues()[0].map(h => String(h).trim());
  const encD = destino.getRange(1, 1, 1, destino.getLastColumn()).getValues()[0].map(h => String(h).trim());
  const vals = origen.getRange(filaOrigen, 1, 1, encO.length).getValues()[0];
  const porNombre = {};
  encO.forEach((h, i) => { if (h) porNombre[h] = vals[i]; });
  Object.keys(extras || {}).forEach(k => { porNombre[k] = extras[k]; });
  const fila = encD.map(h => (h && porNombre[h] !== undefined ? porNombre[h] : ""));
  const nueva = destino.getLastRow() + 1;
  // fechaBote se guarda como TEXTO (Sheets la convertiría en fecha y el día podría correrse por la zona horaria).
  encD.forEach((h, i) => { if (h === "fechaBote") destino.getRange(nueva, i + 1).setNumberFormat("@"); });
  destino.getRange(nueva, 1, 1, fila.length).setValues([fila]);
}
function conCandadoBote_(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try { return fn(); } finally { lock.releaseLock(); }
}
// Todo lo que agrega, borra o asigna Entregas pasa de a uno: si dos Staff actúan a la vez, las filas no se corren a mitad de guardado.
function conCandadoEntregas_(fn) {
  return conCandadoBote_(() => { const r = fn(); SpreadsheetApp.flush(); return r; });
}
// Miembros -> Bote. Primero se copia y recién después se borra la fila, así nunca se pierde un registro a medias.
function moverMiembroAlBote_(id, motivo) {
  if (!id) return jsonResponse({ ok: false, error: "Falta el id" });
  return conCandadoBote_(() => {
    const miembros = ss_().getSheetByName(SHEET_MIEMBROS);
    const fila = findRowIndexByKey(miembros, "id", id);
    if (fila === -1) return jsonResponse({ ok: false, error: "Miembro no encontrado" });
    const bote = asegurarHojaBote_();
    if (findRowIndexByKey(bote, "id", id) !== -1) return jsonResponse({ ok: false, error: "Ese id ya está en El Bote" });
    copiarFilaPorEncabezado_(miembros, fila, bote, { fechaBote: Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd'T'HH:mm:ss"), motivoBote: String(motivo || "").trim().slice(0, 300) });
    miembros.deleteRow(fila);
    return jsonResponse({ ok: true });
  });
}
// Bote -> Miembros, con todos sus datos originales.
function restaurarDelBote_(id) {
  if (!id) return jsonResponse({ ok: false, error: "Falta el id" });
  return conCandadoBote_(() => {
    const miembros = ss_().getSheetByName(SHEET_MIEMBROS);
    const bote = ss_().getSheetByName(SHEET_BOTE);
    const fila = bote ? findRowIndexByKey(bote, "id", id) : -1;
    if (fila === -1) return jsonResponse({ ok: false, error: "No está en El Bote" });
    if (findRowIndexByKey(miembros, "id", id) !== -1) return jsonResponse({ ok: false, error: "Ya existe un miembro activo con ese id" });
    copiarFilaPorEncabezado_(bote, fila, miembros, {});
    bote.deleteRow(fila);
    return jsonResponse({ ok: true });
  });
}
// Borra el registro del Bote para siempre (queda un respaldo técnico en la hoja Papelera, como todo lo que se borra en la app).
function eliminarDelBote_(id) {
  if (!id) return jsonResponse({ ok: false, error: "Falta el id" });
  return conCandadoBote_(() => {
    const bote = ss_().getSheetByName(SHEET_BOTE);
    const fila = bote ? findRowIndexByKey(bote, "id", id) : -1;
    if (fila === -1) return jsonResponse({ ok: false, error: "No está en El Bote" });
    guardarEnPapelera("miembro-bote", filaAObjeto(bote, fila));
    bote.deleteRow(fila);
    return jsonResponse({ ok: true });
  });
}

// ============ PAPELERA (respaldo de lo borrado) ============
function filaAObjeto(sheet, rowIdx) {
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  const row = sheet.getRange(rowIdx, 1, 1, sheet.getLastColumn()).getValues()[0];
  const obj = {};
  headers.forEach((h, i) => { obj[h] = row[i]; });
  return obj;
}
function guardarEnPapelera(tipo, datosObj) { guardarEnPapeleraLote_(tipo, [datosObj]); }
// PERF: varias filas a la Papelera en UNA escritura (antes un appendRow completo por cada una).
function guardarEnPapeleraLote_(tipo, lista) {
  const sheet = ss_().getSheetByName(SHEET_PAPELERA);
  if (!sheet || !lista.length) return;
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  const marca = new Date().getTime(), ahora = new Date();
  const filas = lista.map((d, i) => {
    const o = { id: "PAP-" + marca + "-" + i, tipo: tipo, datos: JSON.stringify(d), fechaBorrado: ahora, borradoPor: "Staff" };
    return headers.map(h => (o[h] !== undefined ? o[h] : ""));
  });
  sheet.getRange(sheet.getLastRow() + 1, 1, filas.length, headers.length).setValues(filas);
}

// ============ AVISO AUTOMÁTICO POR STRIKE (webhook de Seguridad) ============
// Cada vez que el STRIKE de alguien (columna "strikes" -- no faltas, no strikesPermanentes) sube
// a 1, 2 o 3, se manda un aviso al mismo WEBHOOK_SEGURIDAD que ya se usa para otras alertas, así
// el equipo se entera al toque sin tener que estar revisando la hoja de Miembros a mano. Al
// llegar a 3 el mensaje avisa que es el límite de expulsión (ver banner "EXPULSADO" del front,
// que se prende con strikes+strikesPermanentes>=3). Si nunca se configuró WEBHOOK_SEGURIDAD, o
// el envío falla por lo que sea, esto NUNCA debe romper el registro real del strike -- se traga
// el error en silencio, igual que el resto de los avisos de esta app.
function avisarStrikeAlcanzado_(nombre, strikesNuevos) {
  if (strikesNuevos < 1 || strikesNuevos > 3) return;
  try {
    const webhook = PropertiesService.getScriptProperties().getProperty("WEBHOOK_SEGURIDAD");
    if (!webhook) return;
    const nombreSeguro = nombre || "Un miembro";
    const msg = (strikesNuevos === 3)
      ? "🛑 **" + nombreSeguro + " llegó a 3 strikes** — alcanzó el límite y queda marcado como expulsado/fuera del team."
      : "⚠️ **" + nombreSeguro + " alcanzó " + strikesNuevos + " strike" + (strikesNuevos > 1 ? "s" : "") + "**";
    enviarWebhook(webhook, msg);
  } catch (e) { /* un aviso que falla nunca debe romper el registro real del strike */ }
}

// ============ HISTORIAL DE CASTIGOS (hoja "HistorialCastigos", se crea SOLA) ============
// Columnas: id | idMiembro | tipo (falta|strike|permanente) | motivo | fecha (ISO, o "Sepa la bola" en los migrados) | auto (TRUE/FALSE) | registradoPor
const HC_COLUMNAS_ = ["id", "idMiembro", "tipo", "motivo", "fecha", "auto", "registradoPor"];
const HC_TIPOS_VALIDOS_ = ["falta", "strike", "permanente"];
const FALTAS_PARA_STRIKE_ = 4; // con 3 faltas acumuladas, la siguiente (4ª) las pone en 0 y suma 1 strike (lógica de siempre)
let _hcSeq_ = 0;

// Crea la hoja si no existe y la devuelve.
function hojaHistorialCastigos_() {
  const ss = ss_();
  let sheet = ss.getSheetByName(SHEET_HISTORIAL);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_HISTORIAL);
    sheet.getRange(1, 1, 1, HC_COLUMNAS_.length).setValues([HC_COLUMNAS_]);
    sheet.setFrozenRows(1);
    // id, idMiembro, tipo, motivo y fecha como TEXTO: así Sheets no convierte la fecha ISO en fecha real ni "Sepa la bola" en otra cosa.
    sheet.getRange("A:E").setNumberFormat("@");
  }
  return sheet;
}
// Para doGet (solo staff): devuelve el historial completo; si la hoja aún no existe/está vacía, la crea.
function historialCastigosParaDoGet_() {
  const datos = sheetToObjects(SHEET_HISTORIAL);
  if (datos.length) return datos;
  try { hojaHistorialCastigos_(); } catch (e) { /* nunca romper la carga de la app */ }
  return datos;
}
function hcNuevoId_() {
  _hcSeq_++;
  return "HC-" + new Date().getTime() + "-" + _hcSeq_ + "-" + Math.random().toString(36).slice(2, 6);
}
function hcFila_(idMiembro, tipo, motivo, auto, quien, fecha) {
  const m = String(motivo || "").trim().slice(0, 1000);
  return {
    id: hcNuevoId_(), idMiembro: String(idMiembro), tipo: tipo,
    motivo: m || "Sin justificación",
    fecha: (typeof fecha === "string") ? fecha : (fecha || new Date()).toISOString(),
    auto: auto === true, registradoPor: quien || ""
  };
}
// Escribe varias filas de una sola vez, respetando el orden real de los encabezados de la hoja.
function hcEscribirFilas_(filas) {
  if (!filas.length) return;
  const sheet = hojaHistorialCastigos_();
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  const valores = filas.map(f => headers.map(h => (f[h] !== undefined ? f[h] : "")));
  sheet.getRange(sheet.getLastRow() + 1, 1, valores.length, headers.length).setValues(valores);
}

// ============ STRIKES / FALTAS (4 faltas = 1 strike) ============
// Los contadores se actualizan EXACTAMENTE igual que antes; además se escribe una fila por castigo en el historial.
// "motivo" y "quien" (email del staff) son opcionales: si no llegan, se registra "Sin justificación" / vacío.
function addFalta(idMiembro, motivo, quien) {
  hojaHistorialCastigos_(); // asegura la hoja ANTES de tocar contadores
  const sheet = ss_().getSheetByName(SHEET_MIEMBROS);
  const values = sheet.getDataRange().getValues();
  const headers = values[0];
  const idIdx = headers.indexOf("id"), faltasIdx = headers.indexOf("faltas"), strikesIdx = headers.indexOf("strikes"), nombreIdx = headers.indexOf("nombre");
  for (let r = 1; r < values.length; r++) {
    if (String(values[r][idIdx]) === String(idMiembro)) {
      let faltas = Number(values[r][faltasIdx]) || 0, strikes = Number(values[r][strikesIdx]) || 0;
      let subioStrike = false;
      if (faltas === FALTAS_PARA_STRIKE_ - 1) { faltas = 0; strikes += 1; subioStrike = true; } else { faltas += 1; }
      sheet.getRange(r + 1, faltasIdx + 1).setValue(faltas);
      sheet.getRange(r + 1, strikesIdx + 1).setValue(strikes);
      const ahora = new Date();
      const filas = [hcFila_(idMiembro, "falta", motivo, false, quien, ahora)];
      if (subioStrike) filas.push(hcFila_(idMiembro, "strike", "Se alcanzó " + FALTAS_PARA_STRIKE_ + " cantidad de faltas", true, quien, new Date(ahora.getTime() + 1)));
      hcEscribirFilas_(filas);
      if (subioStrike) avisarStrikeAlcanzado_(values[r][nombreIdx], strikes);
      return jsonResponse({ ok: true, faltas, strikes });
    }
  }
  return jsonResponse({ ok: false, error: "Miembro no encontrado" });
}
// v23: versión en lote de addFalta, usada por el botón manual "Poner falta a los que faltan"
// de Pasar Lista. Lee y escribe la hoja UNA sola vez (no una vuelta por cada id) y le suma
// exactamente UNA falta a cada miembro de la lista recibida.
function addFaltasMultiples(ids, motivo, quien) {
  if (!ids || !ids.length) return jsonResponse({ ok: false, error: "No se recibió ningún miembro" });
  hojaHistorialCastigos_();
  const sheet = ss_().getSheetByName(SHEET_MIEMBROS);
  const values = sheet.getDataRange().getValues();
  const headers = values[0];
  const idIdx = headers.indexOf("id"), faltasIdx = headers.indexOf("faltas"), strikesIdx = headers.indexOf("strikes"), nombreIdx = headers.indexOf("nombre");
  const idsSet = new Set(ids.map(id => String(id)));
  // PERF: se calculan las columnas faltas/strikes en memoria y se escriben 2 veces en total (antes 2 setValue por miembro).
  const colF = values.map(r => [r[faltasIdx]]), colS = values.map(r => [r[strikesIdx]]);
  const avisos = [], filas = [];
  const ahora = new Date();
  // Si la falta del lote (p. ej. "Sin entrega en: <actividad>") es la que completa las 4, el motivo del strike lo deja claro.
  const motivoStrike = "Se alcanzó " + FALTAS_PARA_STRIKE_ + " cantidad de faltas" + (motivo ? " (la última falta fue: " + String(motivo).trim() + ")" : "");
  let afectados = 0;
  for (let r = 1; r < values.length; r++) {
    if (idsSet.has(String(values[r][idIdx]))) {
      let faltas = Number(values[r][faltasIdx]) || 0, strikes = Number(values[r][strikesIdx]) || 0;
      filas.push(hcFila_(values[r][idIdx], "falta", motivo, false, quien, ahora));
      if (faltas === FALTAS_PARA_STRIKE_ - 1) {
        faltas = 0; strikes += 1;
        avisos.push([values[r][nombreIdx], strikes]);
        filas.push(hcFila_(values[r][idIdx], "strike", motivoStrike, true, quien, new Date(ahora.getTime() + 1)));
      } else { faltas += 1; }
      colF[r][0] = faltas; colS[r][0] = strikes;
      afectados++;
    }
  }
  if (afectados) {
    sheet.getRange(2, faltasIdx + 1, values.length - 1, 1).setValues(colF.slice(1));
    sheet.getRange(2, strikesIdx + 1, values.length - 1, 1).setValues(colS.slice(1));
    hcEscribirFilas_(filas);
    avisos.forEach(a => avisarStrikeAlcanzado_(a[0], a[1]));
  }
  return jsonResponse({ ok: true, afectados });
}
function addStrike(idMiembro, motivo, quien) {
  hojaHistorialCastigos_();
  const sheet = ss_().getSheetByName(SHEET_MIEMBROS);
  const values = sheet.getDataRange().getValues();
  const headers = values[0];
  const idIdx = headers.indexOf("id"), strikesIdx = headers.indexOf("strikes"), nombreIdx = headers.indexOf("nombre");
  for (let r = 1; r < values.length; r++) {
    if (String(values[r][idIdx]) === String(idMiembro)) {
      let strikes = (Number(values[r][strikesIdx]) || 0) + 1;
      sheet.getRange(r + 1, strikesIdx + 1).setValue(strikes);
      hcEscribirFilas_([hcFila_(idMiembro, "strike", motivo, false, quien)]);
      avisarStrikeAlcanzado_(values[r][nombreIdx], strikes);
      return jsonResponse({ ok: true, strikes });
    }
  }
  return jsonResponse({ ok: false, error: "Miembro no encontrado" });
}
function addStrikePermanente(idMiembro, motivo, quien) {
  hojaHistorialCastigos_();
  const sheet = ss_().getSheetByName(SHEET_MIEMBROS);
  const values = sheet.getDataRange().getValues();
  const headers = values[0];
  const idIdx = headers.indexOf("id"), spIdx = headers.indexOf("strikesPermanentes");
  if (spIdx === -1) return jsonResponse({ ok: false, error: "Falta la columna 'strikesPermanentes' en la hoja Miembros" });
  for (let r = 1; r < values.length; r++) {
    if (String(values[r][idIdx]) === String(idMiembro)) {
      let strikesPermanentes = (Number(values[r][spIdx]) || 0) + 1;
      sheet.getRange(r + 1, spIdx + 1).setValue(strikesPermanentes);
      hcEscribirFilas_([hcFila_(idMiembro, "permanente", motivo, false, quien)]);
      return jsonResponse({ ok: true, strikesPermanentes });
    }
  }
  return jsonResponse({ ok: false, error: "Miembro no encontrado" });
}
function resetCastigos(idMiembro) {
  const sheet = ss_().getSheetByName(SHEET_MIEMBROS);
  const values = sheet.getDataRange().getValues();
  const headers = values[0];
  const idIdx = headers.indexOf("id"), faltasIdx = headers.indexOf("faltas"), strikesIdx = headers.indexOf("strikes"), spIdx = headers.indexOf("strikesPermanentes");
  for (let r = 1; r < values.length; r++) {
    if (String(values[r][idIdx]) === String(idMiembro)) {
      sheet.getRange(r + 1, faltasIdx + 1).setValue(0);
      sheet.getRange(r + 1, strikesIdx + 1).setValue(0);
      if (spIdx > -1) sheet.getRange(r + 1, spIdx + 1).setValue(0);
      return jsonResponse({ ok: true });
    }
  }
  return jsonResponse({ ok: false, error: "Miembro no encontrado" });
}
function resetStrikesGlobal() {
  const sheet = ss_().getSheetByName(SHEET_MIEMBROS);
  const values = sheet.getDataRange().getValues();
  const headers = values[0];
  const faltasIdx = headers.indexOf("faltas"), strikesIdx = headers.indexOf("strikes");
  const colF = values.map(r => [r[faltasIdx]]), colS = values.map(r => [r[strikesIdx]]);
  let afectados = 0;
  for (let r = 1; r < values.length; r++) {
    if (values[r].some(c => c !== "" && c !== null)) { colF[r][0] = 0; colS[r][0] = 0; afectados++; }
  }
  if (afectados) {
    sheet.getRange(2, faltasIdx + 1, values.length - 1, 1).setValues(colF.slice(1));
    sheet.getRange(2, strikesIdx + 1, values.length - 1, 1).setValues(colS.slice(1));
  }
  return jsonResponse({ ok: true, afectados: afectados });
}

// ============ BORRADO DE REGISTROS DEL HISTORIAL ============
// Borrar un registro AJUSTA el contador del miembro (nunca baja de 0) y guarda copia en Papelera ("historialCastigo"):
//  - falta:      si faltas > 0 -> faltas - 1.
//                Si faltas == 0 porque las 4 faltas se convirtieron en un strike AUTOMÁTICO, se REVIERTE esa conversión:
//                se quita 1 strike, se borra también la fila del strike automático más reciente y faltas queda en 3
//                (4 faltas - la que se borró). Si se borran varias faltas a la vez, sigue restando de ahí (3, 2, 1...).
//  - strike:     strikes - 1 (si es el automático, las faltas que lo originaron NO se devuelven; para eso se borra una falta).
//  - permanente: strikesPermanentes - 1.
// Solo staff: la acción no está en ACCIONES_PUBLICAS, doPost ya exige sesión de Staff válida.
function deleteHistorialCastigos(ids) {
  if (!ids || !ids.length) return jsonResponse({ ok: false, error: "No se recibieron ids" });
  const sheet = hojaHistorialCastigos_();
  const ultima = sheet.getLastRow();
  if (ultima < 2) return jsonResponse({ ok: true, eliminados: 0 });
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  const valores = sheet.getRange(2, 1, ultima - 1, headers.length).getValues();
  const iId = headers.indexOf("id"), iMiembro = headers.indexOf("idMiembro"), iTipo = headers.indexOf("tipo"), iAuto = headers.indexOf("auto");
  const idsSet = new Set(ids.map(String));
  const filasBorrar = new Set();   // índices (0-based) dentro de "valores"
  const seleccion = {};            // idMiembro -> {falta, strike, permanente} (lo que se está borrando)
  const autoDisp = {};             // idMiembro -> índices de strikes automáticos NO seleccionados (orden de la hoja)
  for (let r = 0; r < valores.length; r++) {
    const m = String(valores[r][iMiembro]), t = String(valores[r][iTipo]);
    if (idsSet.has(String(valores[r][iId]))) {
      filasBorrar.add(r);
      if (HC_TIPOS_VALIDOS_.indexOf(t) > -1) { seleccion[m] = seleccion[m] || {}; seleccion[m][t] = (seleccion[m][t] || 0) + 1; }
    } else if (t === "strike" && (valores[r][iAuto] === true || String(valores[r][iAuto]).toUpperCase() === "TRUE")) {
      (autoDisp[m] = autoDisp[m] || []).push(r);
    }
  }
  if (!filasBorrar.size) return jsonResponse({ ok: false, error: "No se encontró ninguno de los registros (¿ya se borraron?)" });

  // 1) contadores: se calcula el valor final de cada miembro afectado y se escribe por columna
  const ms = ss_().getSheetByName(SHEET_MIEMBROS);
  const mv = ms.getDataRange().getValues();
  const mh = mv[0];
  const mId = mh.indexOf("id");
  const cF = mh.indexOf("faltas"), cS = mh.indexOf("strikes"), cP = mh.indexOf("strikesPermanentes");
  const nuevos = {}; // índice de fila en mv -> {f, s, p}
  let strikesRevertidos = 0;
  for (let rr = 1; rr < mv.length; rr++) {
    const m = String(mv[rr][mId]);
    const sel = seleccion[m];
    if (!sel) continue;
    let f = cF > -1 ? (Number(mv[rr][cF]) || 0) : 0;
    let s = cS > -1 ? (Number(mv[rr][cS]) || 0) : 0;
    let p = cP > -1 ? (Number(mv[rr][cP]) || 0) : 0;
    for (let i = 0; i < (sel.falta || 0); i++) {
      if (f > 0) {
        f--;
      } else if (s > 0 && autoDisp[m] && autoDisp[m].length) {
        // las faltas ya se habían convertido en un strike automático: se revierte (strike -1, faltas = 3)
        filasBorrar.add(autoDisp[m].pop());
        s--; f = FALTAS_PARA_STRIKE_ - 1; strikesRevertidos++;
      }
    }
    s = Math.max(0, s - (sel.strike || 0));
    p = Math.max(0, p - (sel.permanente || 0));
    nuevos[rr] = { f: f, s: s, p: p };
  }
  [["f", cF], ["s", cS], ["p", cP]].forEach(par => {
    const k = par[0], c = par[1];
    if (c === -1) return;
    const col = mv.slice(1).map(row => [row[c]]);
    let toco = false;
    Object.keys(nuevos).forEach(rr => {
      if ((Number(mv[rr][c]) || 0) !== nuevos[rr][k]) { col[rr - 1][0] = nuevos[rr][k]; toco = true; }
    });
    if (toco) ms.getRange(2, c + 1, col.length, 1).setValues(col);
  });

  // 2) respaldo en Papelera y borrado de las filas (incluye los strikes automáticos revertidos)
  const indices = Array.from(filasBorrar);
  guardarEnPapeleraLote_("historialCastigo", indices.map(r => { const o = {}; headers.forEach((h, c) => { o[h] = valores[r][c]; }); return o; }));
  borrarFilasAgrupado_(sheet, indices.map(r => r + 2));
  return jsonResponse({ ok: true, eliminados: indices.length, strikesRevertidos: strikesRevertidos });
}

// ============ MIGRACIÓN ÚNICA (EJECUTAR A MANO desde el editor de Apps Script) ============
// Por cada miembro con faltas/strikes/strikesPermanentes > 0 y SIN ninguna fila en el historial, crea N filas
// por tipo con motivo "Antes del cambio" y fecha "Sepa la bola". NO modifica la hoja Miembros ni los contadores.
// Idempotente: los miembros que ya tienen filas se saltan, así que correrla dos veces no duplica.
// IMPORTANTE: correrla ANTES de empezar a registrar castigos nuevos (si un miembro ya tiene filas nuevas, se salta).
function migrarCastigosExistentes() {
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const hist = hojaHistorialCastigos_();
    const hh = hist.getRange(1, 1, 1, hist.getLastColumn()).getValues()[0];
    const iMiembroH = hh.indexOf("idMiembro");
    const conHistorial = new Set();
    if (hist.getLastRow() >= 2) {
      hist.getRange(2, iMiembroH + 1, hist.getLastRow() - 1, 1).getValues().forEach(f => { if (f[0] !== "") conHistorial.add(String(f[0])); });
    }
    const ms = ss_().getSheetByName(SHEET_MIEMBROS);
    if (!ms) { Logger.log("❌ No existe la hoja Miembros."); return { ok: false }; }
    const mv = ms.getDataRange().getValues();
    const mh = mv[0];
    const iId = mh.indexOf("id"), iF = mh.indexOf("faltas"), iS = mh.indexOf("strikes"), iP = mh.indexOf("strikesPermanentes");
    const nuevas = [];
    let miembrosMigrados = 0, saltados = 0;
    for (let r = 1; r < mv.length; r++) {
      const id = String(mv[r][iId] || "");
      if (!id) continue;
      const n = { falta: iF > -1 ? (Number(mv[r][iF]) || 0) : 0, strike: iS > -1 ? (Number(mv[r][iS]) || 0) : 0, permanente: iP > -1 ? (Number(mv[r][iP]) || 0) : 0 };
      if (n.falta + n.strike + n.permanente <= 0) continue;
      if (conHistorial.has(id)) { saltados++; continue; }
      HC_TIPOS_VALIDOS_.forEach(t => { for (let i = 0; i < n[t]; i++) nuevas.push(hcFila_(id, t, "Antes del cambio", false, "Migración", "Sepa la bola")); });
      miembrosMigrados++;
    }
    hcEscribirFilas_(nuevas);
    invalidarCacheSheets_([SHEET_HISTORIAL]);
    Logger.log("✅ Migración lista: " + miembrosMigrados + " miembro(s) migrados, " + nuevas.length + " registro(s) creados, " + saltados + " saltado(s) por ya tener historial. No se tocó la hoja Miembros.");
    return { ok: true, miembrosMigrados: miembrosMigrados, registros: nuevas.length, saltados: saltados };
  } finally {
    lock.releaseLock();
  }
}

// ============ ANUARIO ============
// Columnas que se pueden editar desde la app en la hoja Anuario. Editar una tarjeta del Anuario NUNCA toca la hoja Actividades.
const ANUARIO_COLUMNAS_EDITABLES_ = ["titulo", "imagenUrl", "categoria", "fechaInicio", "fechaFin", "ganadorCanto", "ganadorDoblaje", "mencionesHonorificas"];
function editAnuario_(data) {
  if (!data || !data.id) return jsonResponse({ ok: false, error: "Falta el id de la tarjeta" });
  const limpio = { id: data.id };
  ANUARIO_COLUMNAS_EDITABLES_.forEach(k => { if (data[k] !== undefined) limpio[k] = data[k]; });
  return updateRow(SHEET_ANUARIO, "id", data.id, limpio);
}

// Núcleo compartido: agrega UNA O VARIAS canciones a la tarjeta del Anuario de la actividad ancla.
// Lee Actividades una sola vez (solo lectura, jamás la modifica) y escribe en Anuario una sola vez.
// items = [{destino:"cancion"|"doblaje"|"mencion", nombreUsuario, detalle, link}]
function anuarioAgregar_(idActividad, items, nombre, idAnuario) {
  items = (items || []).filter(it => it && (it.nombreUsuario || it.detalle));
  if (!items.length && !nombre) return { ok: false, error: "No hay canciones para agregar" };
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const actSheet = ss_().getSheetByName(SHEET_ACTIVIDADES);
    const actValues = actSheet.getDataRange().getValues();
    const ah = actValues[0];
    const iId = ah.indexOf("id"), iTit = ah.indexOf("titulo"), iImg = ah.indexOf("imagenUrl"), iFi = ah.indexOf("fechaInicio"), iFf = ah.indexOf("fechaFin"), iCat = ah.indexOf("categoria");
    let origen = null;
    for (let r = 1; r < actValues.length; r++) if (String(actValues[r][iId]) === String(idActividad)) { origen = actValues[r]; break; }
    if (!origen && !idAnuario) return { ok: false, error: "Actividad de origen no encontrada" };

    const anuSheet = ss_().getSheetByName(SHEET_ANUARIO);
    if (!anuSheet) return { ok: false, error: "No existe la hoja 'Anuario'" };
    const av = anuSheet.getDataRange().getValues();
    const hh = av[0];
    const col = { canto: hh.indexOf("ganadorCanto"), doblaje: hh.indexOf("ganadorDoblaje"), mencion: hh.indexOf("mencionesHonorificas"), titulo: hh.indexOf("titulo"), id: hh.indexOf("id"), ff: hh.indexOf("fechaFin") };
    const colDe = d => d === "cancion" ? col.canto : d === "doblaje" ? col.doblaje : col.mencion;
    const nomCol = d => d === "cancion" ? "ganadorCanto" : d === "doblaje" ? "ganadorDoblaje" : "mencionesHonorificas";
    for (const it of items) if (colDe(it.destino) === -1) return { ok: false, error: "Falta la columna '" + nomCol(it.destino) + "' en la hoja Anuario" };

    let fila = -1;
    // Si se indica la tarjeta (idAnuario) se agrega EXACTAMENTE a esa; si no, se busca por la fecha de fin de la actividad.
    if (idAnuario) {
      for (let r = 1; r < av.length; r++) if (String(av[r][col.id]) === String(idAnuario)) { fila = r; break; }
      if (fila === -1) return { ok: false, error: "Tarjeta de Anuario no encontrada" };
    } else {
      const fechaFinOrigen = origen[iFf];
      for (let r = 1; r < av.length; r++) if (String(av[r][col.ff]) === String(fechaFinOrigen)) { fila = r; break; }
    }

    let creada = false, valores;
    if (fila === -1) {
      creada = true;
      const base = { id: "ANU-" + new Date().getTime(), titulo: origen[iTit], imagenUrl: origen[iImg], categoria: iCat > -1 ? origen[iCat] : "", fechaInicio: origen[iFi], fechaFin: origen[iFf] };
      valores = hh.map(h => base[h] !== undefined ? base[h] : "");
    } else valores = av[fila].slice();

    let agregados = 0, omitidos = 0;
    items.forEach(it => {
      const c = colDe(it.destino);
      const linea = limpiarNombre(it.nombreUsuario) + " - " + (it.detalle || "") + (it.link ? "::" + it.link : "");
      const actuales = String(valores[c] || "").split("\n").map(x => x.trim()).filter(Boolean);
      if (actuales.indexOf(linea.trim()) !== -1) { omitidos++; return; }
      actuales.push(linea);
      valores[c] = actuales.join("\n");
      agregados++;
    });
    if (nombre && col.titulo > -1 && String(nombre).trim()) valores[col.titulo] = String(nombre).trim();

    if (creada) anuSheet.appendRow(valores);
    else anuSheet.getRange(fila + 1, 1, 1, hh.length).setValues([valores]);
    return { ok: true, mode: creada ? "created" : "merged", id: valores[col.id], agregados: agregados, omitidos: omitidos };
  } finally {
    lock.releaseLock();
  }
}
function addToAnuario(idActividad, categoriaCorregida, destino, nombreUsuario, detalle, link) {
  // categoriaCorregida se ignora a propósito: agregar al Anuario ya no modifica la actividad original.
  return jsonResponse(anuarioAgregar_(idActividad, [{ destino: destino, nombreUsuario: nombreUsuario, detalle: detalle, link: link }], ""));
}
function addToAnuarioLote(idActividad, items, nombre, idAnuario) {
  return jsonResponse(anuarioAgregar_(idActividad, items, nombre, idAnuario));
}

// Fusiona varias tarjetas del Anuario en una sola (idDestino). Junta las 3 columnas de ganadores sin repetir líneas
// y borra las tarjetas de origen (quedan en la papelera). NO toca la hoja Actividades.
function fusionarAnuario_(idDestino, idsOrigen) {
  idsOrigen = (idsOrigen || []).map(String).filter(x => x && x !== String(idDestino));
  if (!idDestino || !idsOrigen.length) return { ok: false, error: "Elige al menos otra tarjeta para fusionar" };
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const sheet = ss_().getSheetByName(SHEET_ANUARIO);
    if (!sheet) return { ok: false, error: "No existe la hoja 'Anuario'" };
    const av = sheet.getDataRange().getValues(), hh = av[0], iId = hh.indexOf("id");
    const cols = ["ganadorCanto", "ganadorDoblaje", "mencionesHonorificas"].map(n => hh.indexOf(n));
    if (cols.some(c => c === -1)) return { ok: false, error: "Faltan columnas de ganadores en la hoja Anuario" };
    let filaDest = -1; const filasOrigen = [];
    for (let r = 1; r < av.length; r++) {
      const id = String(av[r][iId]);
      if (id === String(idDestino)) filaDest = r; else if (idsOrigen.indexOf(id) !== -1) filasOrigen.push(r);
    }
    if (filaDest === -1) return { ok: false, error: "Tarjeta de destino no encontrada" };
    if (!filasOrigen.length) return { ok: false, error: "No se encontraron las tarjetas a fusionar" };
    const vals = av[filaDest].slice();
    let movidas = 0;
    cols.forEach(c => {
      const lineas = String(vals[c] || "").split("\n").map(x => x.trim()).filter(Boolean);
      filasOrigen.forEach(r => String(av[r][c] || "").split("\n").map(x => x.trim()).filter(Boolean).forEach(l => { if (lineas.indexOf(l) === -1) { lineas.push(l); movidas++; } }));
      vals[c] = lineas.join("\n");
    });
    sheet.getRange(filaDest + 1, 1, 1, hh.length).setValues([vals]);
    guardarEnPapeleraLote_("anuario", filasOrigen.map(r => filaAObjeto(sheet, r + 1)));
    filasOrigen.sort((a, b) => b - a).forEach(r => sheet.deleteRow(r + 1));
    return { ok: true, fusionadas: filasOrigen.length, lineas: movidas };
  } finally {
    lock.releaseLock();
  }
}

// Modo del botón principal de Anuario: "enlace" (por defecto) o "hub". Público (va en cada doGet); solo Staff lo cambia.
function obtenerAnuarioModo_() { return configProps_().CFG_ANUARIO_MODO === "hub" ? "hub" : "enlace"; }
function guardarAnuarioModo_(modo) {
  const m = modo === "hub" ? "hub" : "enlace";
  PropertiesService.getScriptProperties().setProperty("CFG_ANUARIO_MODO", m);
  _propsMemo_ = null;
  return jsonResponse({ ok: true, anuarioModo: m });
}

// ============ AÑOS VISIBLES DEL ANUARIOHUB ============
// Sin configurar (null) se ven todos. Ya configurado, un año nuevo queda oculto hasta que Staff lo prenda.
function obtenerAnuarioAnios_() {
  const v = configProps_().CFG_ANUARIO_ANIOS;
  return v ? String(v).split(",").map(Number).filter(Boolean) : null;
}
function guardarAnuarioAnios_(anios) {
  const lista = (Array.isArray(anios) ? anios : []).map(Number).filter(a => a >= 2000 && a <= 2100);
  if (!lista.length) return jsonResponse({ ok: false, error: "Deja al menos un año visible" });
  PropertiesService.getScriptProperties().setProperty("CFG_ANUARIO_ANIOS", lista.join(","));
  _propsMemo_ = null;
  return jsonResponse({ ok: true, anuarioAnios: lista });
}
function anioDe_(v) {
  if (!v) return 0;
  const m = String(v).match(/^\s*\d{1,2}[\/\-]\d{1,2}[\/\-](\d{4})/);
  if (m) return Number(m[1]);
  const d = new Date(v);
  return isNaN(d.getTime()) ? 0 : d.getFullYear();
}
// Año de una tarjeta, igual que en la app: su fechaInicio y, si no tiene, la de su actividad
// (por título o por las entregas ganadoras). Las que no se pueden fechar no se mandan.
function filtrarAnuarioPorAnios_(tarjetas, anios) {
  const clave = t => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
  const actividades = sheetToObjects(SHEET_ACTIVIDADES), entregas = sheetToObjects(SHEET_ENTREGAS);
  return tarjetas.filter(t => {
    let anio = anioDe_(t.fechaInicio);
    if (!anio) {
      const ids = {};
      ["ganadorCanto", "ganadorDoblaje", "mencionesHonorificas", "grupales"].forEach(campo => {
        String(t[campo] || "").split("\n").forEach(linea => {
          const partes = linea.split("::"), k = clave(partes[0]);
          if (!k) return;
          const e = entregas.find(x => clave(x.nombreUsuario) === k || clave(x.nombreUsuario + x.detalleEntrega) === clave(partes[0] + (partes[1] || "")));
          if (e) ids[String(e.idActividad)] = true;
        });
      });
      const suyas = actividades.filter(a => ids[String(a.id)] || (clave(t.titulo) && clave(a.titulo) === clave(t.titulo)))
        .map(a => anioDe_(a.fechaInicio)).filter(Boolean).sort();
      anio = suyas[0] || 0;
    }
    return anios.indexOf(anio) !== -1;
  });
}

// ============ SUBIDA DE ARCHIVOS A GITHUB ============
function uploadToGithub(filename, base64Data, folder) {
  const token = PropertiesService.getScriptProperties().getProperty("GITHUB_TOKEN");
  if (!token) return { ok: false, error: "Falta configurar GITHUB_TOKEN en Propiedades del Script" };
  const safeName = String(filename).replace(/[^a-zA-Z0-9.\-_]/g, "_");
  const path = folder + "/" + new Date().getTime() + "-" + safeName;
  const encodedPath = path.split("/").map(encodeURIComponent).join("/");
  const url = "https://api.github.com/repos/" + GITHUB_OWNER + "/" + GITHUB_REPO + "/contents/" + encodedPath;
  const options = {
    method: "put", contentType: "application/json",
    headers: { "Authorization": "token " + token },
    payload: JSON.stringify({ message: "Subida automática TeamPeachesHub: " + safeName, content: base64Data, branch: GITHUB_BRANCH }),
    muteHttpExceptions: true
  };
  const res = UrlFetchApp.fetch(url, options);
  const code = res.getResponseCode();
  if (code !== 201 && code !== 200) return { ok: false, error: "GitHub respondió " + code + ": " + res.getContentText() };
  return { ok: true, url: "https://raw.githubusercontent.com/" + GITHUB_OWNER + "/" + GITHUB_REPO + "/" + GITHUB_BRANCH + "/" + encodedPath };
}

// ============ ADJUNTOS: qué se puede subir ============
// uploadAdjunto es pública: nunca acepta archivos que el navegador pueda ejecutar.
const ADJUNTOS_PUBLICOS = "png,jpg,jpeg,gif,webp,heic,mp3,m4a,wav,ogg,opus,aac,flac,mp4,mov,webm,pdf,txt,md,doc,docx".split(",");
const ADJUNTOS_SOLO_STAFF = "zip,rar,7z,xlsx,xls,pptx,ppt,csv,json,srt,ass,mid,midi".split(",");
const ADJUNTO_MAX_BASE64 = 35 * 1024 * 1024; // unos 25 MB de archivo
function subirAdjunto_(filename, base64Data, esStaff) {
  const ext = String(filename || "").split(".").pop().toLowerCase();
  if (ADJUNTOS_PUBLICOS.indexOf(ext) === -1 && !(esStaff && ADJUNTOS_SOLO_STAFF.indexOf(ext) !== -1))
    return { ok: false, error: "Ese tipo de archivo no se permite (" + ext + ")" };
  if (!base64Data || String(base64Data).length > ADJUNTO_MAX_BASE64) return { ok: false, error: "El archivo pesa más de 25 MB" };
  return uploadToGithub(filename, base64Data, "imagenes/Archivos Adjuntos");
}

// ============ PAPELERA DE ARCHIVOS SUBIDOS QUE NADIE GUARDÓ ============
// Huérfano = subido por la app (nombre «1234567890123-…»), con más de 48 h y sin mención en ninguna hoja,
// propiedad del script ni archivo de la app. Se MUEVE a papelera/ en un solo commit (no se borra).
const CARPETAS_SUBIDAS = ["imagenes", "imagenes/Archivos Adjuntos", "documentos"];
const HORAS_GRACIA_SUBIDAS = 48;
function gh_(metodo, ruta, datos) {
  const res = UrlFetchApp.fetch("https://api.github.com/repos/" + GITHUB_OWNER + "/" + GITHUB_REPO + ruta, {
    method: metodo, contentType: "application/json", muteHttpExceptions: true,
    headers: { "Authorization": "token " + PropertiesService.getScriptProperties().getProperty("GITHUB_TOKEN") },
    payload: datos ? JSON.stringify(datos) : undefined
  });
  if (res.getResponseCode() >= 300) throw new Error("GitHub " + res.getResponseCode() + " en " + ruta);
  return JSON.parse(res.getContentText());
}
function buscarHuerfanos_() {
  const base = gh_("get", "/git/ref/heads/" + GITHUB_BRANCH).object.sha;
  const arbolBase = gh_("get", "/git/commits/" + base).tree.sha;
  const arbol = gh_("get", "/git/trees/" + arbolBase + "?recursive=1");
  if (arbol.truncated) throw new Error("La lista de la repo llegó incompleta: no se mueve nada");
  let usado = JSON.stringify(PropertiesService.getScriptProperties().getProperties());
  ss_().getSheets().forEach(h => {
    const r = h.getDataRange();
    usado += JSON.stringify(r.getValues()) + JSON.stringify(r.getFormulas());
    r.getRichTextValues().forEach(f => f.forEach(c => { if (c) c.getRuns().forEach(t => { usado += t.getLinkUrl() || ""; }); }));
  });
  arbol.tree.filter(f => f.type === "blob" && /\.(html|js|css|json)$/.test(f.path) && !/^(docs|tests|papelera|imagenes|documentos)\//.test(f.path))
    .forEach(f => { usado += Utilities.newBlob(Utilities.base64Decode(gh_("get", "/git/blobs/" + f.sha).content.replace(/\n/g, ""))).getDataAsString(); });
  const limite = Date.now() - HORAS_GRACIA_SUBIDAS * 3600000;
  const huerfanos = arbol.tree.filter(f => {
    if (f.type !== "blob") return false;
    const corte = f.path.lastIndexOf("/"), nombre = f.path.slice(corte + 1), m = nombre.match(/^(\d{13})-/);
    return !!m && CARPETAS_SUBIDAS.indexOf(f.path.slice(0, corte)) !== -1 && Number(m[1]) < limite && usado.indexOf(m[1]) === -1;
  });
  return { base: base, arbolBase: arbolBase, huerfanos: huerfanos };
}
// 1) Ejecuta esta para VER qué se movería (no toca nada).
function verArchivosHuerfanos() {
  const h = buscarHuerfanos_().huerfanos;
  console.log(h.length + " huérfano(s):\n" + h.map(f => f.path).join("\n"));
}
// 2) Ejecuta esta para moverlos a papelera/.
function moverHuerfanosAPapelera() {
  const r = buscarHuerfanos_();
  if (!r.huerfanos.length) return console.log("No hay huérfanos");
  const cambios = [];
  r.huerfanos.forEach(f => {
    // lo ejecutable se guarda como .txt para que no corra desde la papelera
    const destino = "papelera/" + f.path.slice(f.path.lastIndexOf("/") + 1) + (/\.(html?|xhtml|svg|js|mjs|xml)$/i.test(f.path) ? ".txt" : "");
    cambios.push({ path: destino, mode: "100644", type: "blob", sha: f.sha });
    cambios.push({ path: f.path, mode: "100644", type: "blob", sha: null });
  });
  const arbol = gh_("post", "/git/trees", { base_tree: r.arbolBase, tree: cambios }).sha;
  const commit = gh_("post", "/git/commits", { message: "Papelera: " + r.huerfanos.length + " archivo(s) sin usar", tree: arbol, parents: [r.base] }).sha;
  gh_("patch", "/git/refs/heads/" + GITHUB_BRANCH, { sha: commit });
  console.log("Movidos a papelera/: " + r.huerfanos.length);
}
// 3) Opcional: ejecútala una vez para limpiar sola cada día.
function instalarLimpiezaDiaria() {
  ScriptApp.getProjectTriggers().forEach(t => { if (t.getHandlerFunction() === "moverHuerfanosAPapelera") ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger("moverHuerfanosAPapelera").timeBased().everyDays(1).atHour(3).create();
}

// ============ BUZÓN DE QUEJAS / RECOMENDACIONES (público, sin PIN) ============
function sinFormulas_(obj) { // un texto que empieza con = + - @ se guarda como texto, no como fórmula
  const limpio = {};
  Object.keys(obj).forEach(k => { const v = obj[k]; limpio[k] = typeof v === "string" && /^\s*[=+\-@]/.test(v) ? "'" + v : v; });
  return limpio;
}
function addQueja(data) {
  if (!data || !data.detalle) return jsonResponse({ ok: false, error: "Faltan los detalles" });
  const tipo = data.tipo === "Recomendación" ? "Recomendación" : "Queja";
  const nombre = (data.nombre || "").trim();
  const id = "QUE-" + new Date().getTime();
  appendRow(SHEET_QUEJAS, sinFormulas_({
    id: id, fecha: new Date(), tipo: tipo, nombre: nombre, detalle: data.detalle, adjuntoUrl: data.adjuntoUrl || ""
  }));
  const webhook = PropertiesService.getScriptProperties().getProperty("WEBHOOK_SEGURIDAD");
  if (webhook) {
    let msg = "📮 **Se ha recibido una " + tipo + " en el buzón**\n";
    if (nombre) msg += "👤 De: " + nombre + "\n";
    msg += "📝 Detalles: " + data.detalle;
    if (data.adjuntoUrl) msg += "\n📎 Archivos Adjuntos: " + data.adjuntoUrl;
    enviarWebhook(webhook, msg, true);
  }
  return jsonResponse({ ok: true, id: id });
}

// ============ REPORTAR ERROR (público, sin PIN) ============
function addReporte(data) {
  if (!data || !data.descripcion) return jsonResponse({ ok: false, error: "Falta la descripción del error" });
  const id = "REP-" + new Date().getTime();
  appendRow(SHEET_REPORTES, sinFormulas_({
    id: id, fecha: new Date(), titulo: data.titulo || "", seccion: data.seccion || "", descripcion: data.descripcion, adjuntoUrl: data.adjuntoUrl || ""
  }));
  const webhook = PropertiesService.getScriptProperties().getProperty("WEBHOOK_SEGURIDAD");
  if (webhook) {
    let msg = "🐞 **Se ha recibido un reporte de error**\n";
    if (data.titulo) msg += "🏷️ Título: " + data.titulo + "\n";
    if (data.seccion) msg += "📍 Sección: " + data.seccion + "\n";
    msg += "📝 Detalles: " + data.descripcion;
    if (data.adjuntoUrl) msg += "\n📎 Archivos Adjuntos: " + data.adjuntoUrl;
    enviarWebhook(webhook, msg, true);
  }
  return jsonResponse({ ok: true, id: id });
}

// ============ RANGO VOCAL (Herramientas) — público, sin PIN ============
// La página herramientas/rango-vocal/ manda el resultado apenas la persona llega a la pantalla de resultado (solo si grabó
// las 5: cómoda alta/baja, absoluta alta/baja y voz hablada). Se guarda en la hoja «RangosVocales» (se crea sola).
// Las notas llegan como número MIDI (60 = Do4) y acá se convierten a nombre (ej. "Fa#3"). «Passaggio» (Paso 4) es opcional.
const RANGOS_COLUMNAS_ = ["Nombre", "Género", "Tesitura", "Baja cómoda", "Alta cómoda", "Baja absoluta", "Alta absoluta", "Bajo hablado", "Alto hablado", "Promedio", "Passaggio", "Fecha"];   // baja a la izquierda y alta a la derecha, como en un piano
// Columnas OPCIONALES (v4.49): se agregan solas al final de la hoja si faltan; las filas viejas quedan en blanco.
// «Tipo real (confirmado)» NO la llena la página: la escribe una persona a mano para medir el acierto del motor y calibrarlo.
const RANGOS_COLUMNAS_EXTRA_ = ["Versión motor", "Afinidad (%)", "Tendencia secundaria", "Zona fronteriza", "Extensión M2", "Zona M0", "Mediana hablada", "idMiembro", "Tipo real (confirmado)", "Confianza passaggio", "Calentamiento", "Timbre válido", "Timbre F1", "Timbre F2", "Timbre F3", "SFcf", "Alpha ratio", "Timbre nota", "SFcf prominencia (dB)", "Passaggio sirena 1", "Passaggio sirena 2", "Passaggio sirena 3 (u)", "Origen audio", "Claridad media (%)", "Estabilidad media (%)", "Tomas", "Datos completos",
  "tesitura_real", "centro_gravedad_hz", "centro_gravedad_nota", "passaggio_1", "passaggio_2", "subtipo_probable", "alpha_ratio_calibrado", "eficiencia_promedio", "metricas_detalle_json"];   // timbre (v4.54): informativo, no decide el tipo de voz
const NOTAS_ES_ = ["Do", "Do#", "Re", "Re#", "Mi", "Fa", "Fa#", "Sol", "Sol#", "La", "La#", "Si"];
function notaDeMidi_(m) { const r = Math.round(m); return NOTAS_ES_[((r % 12) + 12) % 12] + (Math.floor(r / 12) - 1); }
function textoSeguro_(v, max) { // evita que "=algo" se ejecute como fórmula en la hoja
  let t = String(v == null ? "" : v).replace(/[\r\n\t]+/g, " ").trim().slice(0, max);
  if (/^[=+\-@]/.test(t)) t = "'" + t;
  return t;
}
function hojaRangosVocales_() {
  const ss = ss_();
  let sh = ss.getSheetByName(SHEET_RANGOS_VOCALES);
  if (!sh) {
    sh = ss.insertSheet(SHEET_RANGOS_VOCALES);
    sh.appendRow(RANGOS_COLUMNAS_);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, RANGOS_COLUMNAS_.length).setFontWeight("bold");
    sh.getRange(2, 4, sh.getMaxRows() - 1, 8).setNumberFormat("@"); // notas (y passaggio) como texto: que "Do4" no se interprete como otra cosa
  } else if (columnaRangos_(sh, "Tesitura") === -1) {
    // Hoja creada antes de «Tesitura»: se inserta después de «Género». Los datos que ya estaban se corren con su columna.
    const despuesDe = columnaRangos_(sh, "Género") + 1 || 2;
    sh.insertColumnAfter(despuesDe);
    sh.getRange(1, despuesDe + 1).setValue("Tesitura").setFontWeight("bold");
  }
  if (columnaRangos_(sh, "Passaggio") === -1) {
    // Hoja creada antes del Paso 4: «Passaggio» se inserta después de «Promedio» (o al final). Las filas anteriores quedan en blanco.
    const despuesDe = columnaRangos_(sh, "Promedio") + 1 || sh.getLastColumn();
    sh.insertColumnAfter(despuesDe);
    sh.getRange(1, despuesDe + 1).setValue("Passaggio").setFontWeight("bold");
    sh.getRange(2, despuesDe + 1, Math.max(1, sh.getMaxRows() - 1), 1).setNumberFormat("@");
  }
  RANGOS_COLUMNAS_EXTRA_.forEach(function (c) {
    if (columnaRangos_(sh, c) !== -1) return;
    const col = sh.getLastColumn() + 1;
    sh.getRange(1, col).setValue(c).setFontWeight("bold");
    if (c === "Extensión M2" || c === "Zona M0" || c === "Mediana hablada" || c === "Timbre nota" || /^Passaggio sirena/.test(c) || /^(tesitura_real|centro_gravedad_nota|passaggio_[12])$/.test(c)) sh.getRange(2, col, Math.max(1, sh.getMaxRows() - 1), 1).setNumberFormat("@");
  });
  return sh;
}
// Posición (desde 0) de una columna de «RangosVocales» por su encabezado, sin importar mayúsculas ni tildes. -1 si no está.
function columnaRangos_(sh, nombre) {
  const limpio = function (t) { return String(t).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim(); };
  return sh.getRange(1, 1, 1, Math.max(1, sh.getLastColumn())).getValues()[0].map(limpio).indexOf(limpio(nombre));
}
// Número dentro de [min, max] redondeado a «dec» decimales; si no es número válido, "" (celda en blanco).
function numEntre_(v, min, max, dec) {
  if (typeof v !== "number" || !isFinite(v) || v < min || v > max) return "";
  const k = Math.pow(10, dec || 0); return Math.round(v * k) / k;
}
// Copia completa del resultado (JSON sin audio) para volver a mostrarlo igual en «Ver resultado de otra persona».
// Empieza con «{», así que la hoja nunca la toma como fórmula. Si excede el límite de una celda se deja en blanco (no se corta).
function copiaRango_(c, id) {
  if (!c || typeof c !== "object" || Array.isArray(c)) return "";
  const t = JSON.stringify(Object.assign({}, c, { id: id }));
  return t.length <= 45000 ? t : "";
}
function registrarRangoVocal_(d, sesion) {
  if (!d || typeof d !== "object") return jsonResponse({ ok: false, error: "Faltan datos" });
  // Se liga al perfil solo si la prueba se hizo con esa misma sesión (propio = id del miembro).
  const yo = d.propio && sesion ? miembroPorCorreo_(sesion.email) : null;
  const esMio = !!yo && String(yo.id) === String(d.propio);
  const nombre = textoSeguro_(d.nombre, 40);
  if (!nombre) return jsonResponse({ ok: false, error: "Falta el nombre" });
  // Las 5 grabaciones son obligatorias (en la página ya no se puede pasar sin ellas; esto lo vuelve a exigir el servidor)
  const campos = [d.bajaComoda, d.altaComoda, d.bajaAbsoluta, d.altaAbsoluta, d.bajoHablado, d.altoHablado, d.promedioHablado];   // mismo orden que RANGOS_COLUMNAS_
  const nums = campos.map(function (v) { return (typeof v === "number" && isFinite(v) && v >= 12 && v <= 120) ? v : null; });
  if (nums.some(function (v) { return v === null; })) return jsonResponse({ ok: false, error: "Faltan grabaciones o hay valores inválidos" });
  // Passaggio (Paso 4): opcional. Número MIDI; si no viene o es inválido, la celda queda en blanco.
  const pasMidi = (typeof d.passaggio === "number" && isFinite(d.passaggio) && d.passaggio >= 12 && d.passaggio <= 120) ? d.passaggio : null;
  // Evita duplicados si el teléfono reintenta el mismo envío (mismo id)
  const idReg = textoSeguro_(d.id, 40);
  const cache = CacheService.getScriptCache();
  if (idReg && cache.get("rv_" + idReg)) return jsonResponse({ ok: true, duplicado: true });
  const lock = (LockService.getDocumentLock() || LockService.getScriptLock());
  lock.waitLock(20000);
  try {
    const sh = hojaRangosVocales_();
    // Reintento tardío (pasado el caché): si ese id ya está en la hoja, no se duplica la fila.
    const colCopia = columnaRangos_(sh, "Datos completos");
    if (idReg && colCopia !== -1 && sh.getLastRow() > 1 &&
        sh.getRange(2, colCopia + 1, sh.getLastRow() - 1, 1).createTextFinder('"id":' + JSON.stringify(idReg)).findNext()) {
      return jsonResponse({ ok: true, duplicado: true });
    }
    const valores = [nombre, textoSeguro_(d.genero, 60), textoSeguro_(d.tesitura, 40)].concat(nums.map(notaDeMidi_)).concat([pasMidi === null ? "" : notaDeMidi_(pasMidi), new Date()]);
    // Cada dato se coloca bajo su encabezado, aunque en la hoja se hayan movido o agregado columnas.
    const posiciones = RANGOS_COLUMNAS_.map(function (c) { return columnaRangos_(sh, c); });
    const faltan = RANGOS_COLUMNAS_.filter(function (c, i) { return posiciones[i] === -1; });
    if (faltan.length) return jsonResponse({ ok: false, error: "Faltan columnas en RangosVocales: " + faltan.join(", ") });
    const fila = [];
    for (let c = 0; c < sh.getLastColumn(); c++) fila.push("");
    posiciones.forEach(function (p, i) { fila[p] = valores[i]; });
    // Datos del motor nuevo (opcionales): cada uno bajo su encabezado; si no vienen, quedan en blanco.
    const nota = function (v) { return (typeof v === "number" && isFinite(v) && v >= 12 && v <= 120) ? notaDeMidi_(v) : ""; };
    const afin = (typeof d.afinidad === "number" && isFinite(d.afinidad) && d.afinidad >= 0 && d.afinidad <= 100) ? Math.round(d.afinidad) : "";
    const extra = { "Versión motor": textoSeguro_(d.versionMotor, 30), "Afinidad (%)": afin, "Tendencia secundaria": textoSeguro_(d.secundaria, 40), "Zona fronteriza": textoSeguro_(d.frontera, 60),
      "Extensión M2": nota(d.extM2), "Zona M0": nota(d.zonaM0), "Mediana hablada": nota(d.medianaHablada), "Confianza passaggio": textoSeguro_(d.confPassaggio, 20), "Calentamiento": textoSeguro_(d.calentamiento, 20),
      "Timbre válido": (d.timbreValido === "sí" || d.timbreValido === "no") ? d.timbreValido : "",
      "Timbre F1": numEntre_(d.timbreF1, 100, 1500, 0), "Timbre F2": numEntre_(d.timbreF2, 300, 3500, 0), "Timbre F3": numEntre_(d.timbreF3, 1000, 5500, 0),
      "SFcf": numEntre_(d.sfcf, 2000, 3300, 0), "Alpha ratio": numEntre_(d.alphaRatio, -60, 40, 1),
      "Timbre nota": nota(d.timbreNota), "SFcf prominencia (dB)": numEntre_(d.sfcfProm, 0, 80, 1),
      "Passaggio sirena 1": nota(d.pasSirena1), "Passaggio sirena 2": nota(d.pasSirena2), "Passaggio sirena 3 (u)": nota(d.pasSirena3),
      "Origen audio": ["micrófono", "mixto", "archivo"].indexOf(d.origenAudio) !== -1 ? d.origenAudio : "",
      "Claridad media (%)": numEntre_(d.claridadMedia, 0, 100, 0), "Estabilidad media (%)": numEntre_(d.estabilidadMedia, 0, 100, 0), "Tomas": numEntre_(d.tomas, 0, 200, 0) };
    extra["Datos completos"] = copiaRango_(d.completo, idReg);
    if (esMio) extra["idMiembro"] = String(yo.id);
    // Análisis fino (v19): opcional; sin dato, la celda queda en blanco.
    const tr = Array.isArray(d.tesitura_real) && d.tesitura_real.length === 2 ? d.tesitura_real.map(nota) : [];
    extra["tesitura_real"] = tr[0] && tr[1] ? tr[0] + " - " + tr[1] : "";
    extra["centro_gravedad_hz"] = numEntre_(d.centro_gravedad_hz, 20, 2000, 1);
    extra["centro_gravedad_nota"] = nota(d.centro_gravedad_nota);
    extra["passaggio_1"] = nota(d.passaggio_1);
    extra["passaggio_2"] = nota(d.passaggio_2);
    extra["subtipo_probable"] = textoSeguro_(d.subtipo_probable, 60);
    extra["alpha_ratio_calibrado"] = numEntre_(d.alpha_ratio_calibrado, -60, 40, 1);
    extra["eficiencia_promedio"] = numEntre_(d.eficiencia_promedio, 0, 100, 0);
    const det = d.metricas_detalle_json && typeof d.metricas_detalle_json === "object" ? JSON.stringify(d.metricas_detalle_json) : "";
    extra["metricas_detalle_json"] = det.charAt(0) === "{" && det.length <= 5000 ? det : "";
    Object.keys(extra).forEach(function (c) { const p = columnaRangos_(sh, c); if (p !== -1) fila[p] = extra[c]; });
    const r = sh.getLastRow() + 1;
    for (let i = 3; i <= 10; i++) sh.getRange(r, posiciones[i] + 1).setNumberFormat("@"); // las notas y el passaggio, como texto
    sh.getRange(r, 1, 1, fila.length).setValues([fila]);
    SpreadsheetApp.flush();
  } finally { lock.releaseLock(); }
  if (idReg) cache.put("rv_" + idReg, "1", 600);
  if (esMio) ponerRangoEnPerfil_(yo.id, d.tesitura, d.subtipo_probable);
  return jsonResponse({ ok: true });
}
function ponerRangoEnPerfil_(id, tesitura, subtipo) {
  updateRow(SHEET_MIEMBROS, "id", id, { rangoVocal: textoSeguro_(tesitura, 40), subtipoVocal: textoSeguro_(String(subtipo || "").replace(/\s*\(.*$/, ""), 60) });
  invalidarCacheSheets_([SHEET_MIEMBROS]);
}
function miRangoVocal_(sesion) {
  const yo = sesion && miembroPorCorreo_(sesion.email);
  if (!yo) return jsonResponse({ ok: false, error: "Inicia sesión en el Hub" });
  const sh = ss_().getSheetByName(SHEET_RANGOS_VOCALES);
  const col = sh ? columnaRangos_(sh, "idMiembro") : -1;
  if (col !== -1) {
    const vals = sh.getDataRange().getDisplayValues();
    for (let r = vals.length - 1; r >= 1; r--) {
      if (vals[r][col] !== String(yo.id)) continue;
      const o = {};
      vals[0].forEach(function (h, i) { if (h) o[h] = vals[r][i]; });
      return jsonResponse({ ok: true, filas: [o] });
    }
  }
  return jsonResponse({ ok: true, filas: [] });
}
// Staff: liga a una persona una prueba ya hecha (idMiembro vacío = quitar). Deja una sola prueba por persona.
function asignarRangoVocal_(d) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = hojaRangosVocales_();
    const vals = sh.getDataRange().getDisplayValues();
    const col = columnaRangos_(sh, "idMiembro"), iN = columnaRangos_(sh, "Nombre");
    const fila = Number(d && d.fila), id = String((d && d.idMiembro) || "");
    if (col === -1 || !(fila >= 2 && fila <= vals.length) || vals[fila - 1][iN] !== String(d.nombre)) return jsonResponse({ ok: false, error: "La lista cambió, ábrela de nuevo" });
    if (id && !sheetToObjects(SHEET_MIEMBROS).some(function (m) { return String(m.id) === id; })) return jsonResponse({ ok: false, error: "Miembro no encontrado" });
    if (id) for (let r = 1; r < vals.length; r++) if (vals[r][col] === id) sh.getRange(r + 1, col + 1).setValue("");
    sh.getRange(fila, col + 1).setValue(id);
    const iT = columnaRangos_(sh, "Tesitura"), iS = columnaRangos_(sh, "subtipo_probable");
    if (id) ponerRangoEnPerfil_(id, vals[fila - 1][iT], iS === -1 ? "" : vals[fila - 1][iS]);
    return jsonResponse({ ok: true });
  } finally { lock.releaseLock(); }
}
// ---- Ver resultado de otra persona (herramienta oculta de la página de rango vocal) ----
// Devuelve las últimas 300 filas de «RangosVocales» (la más nueva primero), cada una como { encabezado: texto }. Las columnas se
// identifican por su encabezado, así que da igual su orden o que haya columnas nuevas. SOLO STAFF: no está en ACCIONES_PUBLICAS,
// por eso doPost exige un token de sesión de staff (contiene nombres y notas de otras personas). Solo lee: no escribe nada.
function listarRangosVocales_() {
  const sh = ss_().getSheetByName(SHEET_RANGOS_VOCALES);
  if (!sh || sh.getLastRow() < 2) return jsonResponse({ ok: true, filas: [] });
  const vals = sh.getRange(1, 1, sh.getLastRow(), Math.max(1, sh.getLastColumn())).getDisplayValues();   // texto tal cual se ve (las fechas no se vuelven objetos)
  const enc = vals[0].map(String), filas = [];
  for (let r = vals.length - 1; r >= 1 && filas.length < 300; r--) {
    if (vals[r].every(function (c) { return c === ""; })) continue;
    const o = {};
    enc.forEach(function (h, i) { if (h) o[h] = vals[r][i]; });
    o._fila = r + 1;
    filas.push(o);
  }
  return jsonResponse({ ok: true, filas: filas });
}
// ---- Tesitura de los registros que ya existen ----
// Córrela UNA vez desde el editor (elegir «recalcularTesituras» y «Ejecutar»). Vuelve a analizar las notas guardadas con el
// mismo cálculo de la página y llena solo las celdas de «Tesitura» que estén vacías.
// Por tipo de voz: [nombre, nota más grave, más aguda, pecho desde, pecho hasta, centro] en números MIDI (60 = Do4).
const TIPOS_VOZ_ = [["Soprano", 57, 91, 57, 65, 72], ["Mezzosoprano", 55, 84, 55, 64, 69], ["Contralto", 52, 83, 52, 62, 65],
  ["Tenor", 47, 79, 47, 55, 60], ["Barítono", 43, 71, 43, 52, 57], ["Bajo", 36, 67, 41, 48, 52]];
function midiDeNota_(t) { // "Fa#3" -> 54. null si no es una nota.
  const m = String(t || "").trim().replace("♯", "#").match(/^(Do|Re|Mi|Fa|Sol|La|Si)(#?)(-?\d+)$/);
  return m ? (Number(m[3]) + 1) * 12 + NOTAS_ES_.indexOf(m[1] + m[2]) : null;
}
function tesituraDe_(genero, altaComoda, bajaComoda, altoHablado, bajoHablado, promedio) {
  const g = String(genero || "").trim().toLowerCase();
  const tipos = g === "femenino" ? TIPOS_VOZ_.slice(0, 3) : g === "masculino" ? TIPOS_VOZ_.slice(3) : TIPOS_VOZ_;
  const a = Math.min(altaComoda, bajaComoda), b = Math.max(altaComoda, bajaComoda);
  const p10 = Math.round(bajoHablado), p90 = Math.round(altoHablado);
  const filas = tipos.map(function (T) {
    let dentro = 0; for (let m = a; m <= b; m++) if (m >= T[1] && m <= T[2]) dentro++;
    const cabe = dentro / (b - a + 1);
    const lejos = promedio < T[3] ? T[3] - promedio : promedio > T[4] ? promedio - T[4] : 0;
    let hablada = 0; for (let k = p10; k <= p90; k++) if (k >= T[3] - 1 && k <= T[4] + 1) hablada++;
    const voz = 0.6 * Math.exp(-Math.pow(lejos / 3, 2)) + 0.4 * hablada / Math.max(1, p90 - p10 + 1);
    return { nombre: T[0], cabe: cabe, total: 0.55 * Math.exp(-Math.pow(((a + b) / 2 - T[5]) / 5, 2)) + 0.3 * cabe + 0.15 * voz };
  });
  filas.sort(function (x, y) { return y.total - x.total || y.cabe - x.cabe; });
  return filas[0].nombre;
}
function recalcularTesituras() {
  const sh = hojaRangosVocales_(); // crea la columna «Tesitura» si todavía no existe
  const datos = sh.getDataRange().getValues();
  const col = function (n) { return columnaRangos_(sh, n); };
  const iT = col("Tesitura"), iG = col("Género");
  const iNotas = ["Alta cómoda", "Baja cómoda", "Alto hablado", "Bajo hablado", "Promedio"].map(col);
  if (iT < 0 || iG < 0 || iNotas.indexOf(-1) !== -1) { Logger.log("❌ Faltan columnas en «" + SHEET_RANGOS_VOCALES + "»."); return; }
  let hechos = 0;
  for (let r = 1; r < datos.length; r++) {
    if (String(datos[r][iT]).trim() !== "" || String(datos[r][0]).trim() === "") continue;
    const n = iNotas.map(function (i) { return midiDeNota_(datos[r][i]); });
    if (n.indexOf(null) !== -1) { Logger.log("⚠️ Fila " + (r + 1) + " (" + datos[r][0] + "): hay una nota que no se pudo leer."); continue; }
    const tesitura = tesituraDe_(datos[r][iG], n[0], n[1], n[2], n[3], n[4]);
    sh.getRange(r + 1, iT + 1).setValue(tesitura);
    Logger.log("Fila " + (r + 1) + " · " + datos[r][0] + " → " + tesitura);
    hechos++;
  }
  Logger.log("✅ Tesituras escritas: " + hechos);
}
// Opcional: córrelo una vez desde el editor si quieres que la hoja exista antes del primer registro.
function prepararRangosVocales() { hojaRangosVocales_(); Logger.log("✅ Hoja «" + SHEET_RANGOS_VOCALES + "» lista."); }

// ============ FOTO AUTOMÁTICA DESDE SMULE ============
function extraerFotoSmule(smuleUrl) {
  if (!smuleUrl) return { ok: false, error: "Falta el link de Smule" };
  try {
    const res = UrlFetchApp.fetch(smuleUrl, { muteHttpExceptions: true, followRedirects: true });
    const html = res.getContentText();
    let match = html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i);
    if (!match) match = html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i);
    if (!match) return { ok: false, error: "No se encontró foto en ese perfil de Smule" };
    return { ok: true, url: match[1] };
  } catch (err) {
    return { ok: false, error: "No se pudo leer esa página: " + err.message };
  }
}

// ============ RESOLVER MEDIA (Smule / BandLab) ============
// Lee la página pública del enlace y busca la URL directa del archivo (audio/video). Así el Hub puede reproducirlo con su propio
// reproductor y ofrecer descarga. Funciona SOLO si la página abre sin iniciar sesión (Apps Script entra como visitante).
// Si Smule/BandLab cambian su página y deja de encontrar el archivo, solo hay que ajustar extraerMediaDeHtml_.
const MEDIA_HOSTS_RE_ = /^https:\/\/([a-z0-9-]+\.)*(smule\.com|bandlab\.com|bandlab\.link)(\/|\?|#|$)/i;
function resolverMedia_(url) {
  url = normalizarUrlEntradaMedia_(url);
  if (!url) return { ok: false, error: "Usá un enlace HTTPS válido de una grabación pública de Smule o BandLab" };
  const cache = CacheService.getScriptCache();
  // v3 invalida medios previos obtenidos desde /frame/box o candidatos secundarios.
  const key = "media_v3_" + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, url)).slice(0, 40);
  try { const c = cache.get(key); if (c) return JSON.parse(c); } catch (e) { /* sin caché: se sigue */ }
  const host = hostDeUrlMedia_(url), sitio = /(^|\.)bandlab\.(com|link)$/i.test(host) ? "bandlab" : "smule";
  const idBandlab = (url.match(/bandlab\.com\/(?:post|track|revisions?)\/([\w-]+)/i) || [])[1];

  // BandLab: el código del /post/ NO es el de la canción. Se busca el de la canción (el que usa su reproductor oficial para
  // incrustar). Si se encuentra, el Hub lo reproduce con ese reproductor; si no, todo sigue como antes (API/HTML/«Abrir»).
  if (sitio === "bandlab" && idBandlab) {
    try {
      const idCancion = bandlabIdCancion_(url);
      if (idCancion) return { ok: false, existe: true, embedId: idCancion, fuente: "embed" };
    } catch (eEmb) { /* se sigue con el flujo de siempre */ }
  }

  // BandLab: las 3 rutas del API público se piden a la vez (más rápido). Además de buscar el archivo, se averigua si la pista
  // EXISTE (existe:true|false) para que el reproductor decida entre cargar su reproductor o mostrar «Abrir».
  let bandlabExiste;   // true = alguna ruta respondió 200; false = todas 404/410; undefined = no se pudo saber
  if (sitio === "bandlab" && idBandlab) {
    try {
      const reqs = ["posts", "revisions", "tracks"].map(function (ep) {
        return { url: "https://www.bandlab.com/api/v1.3/" + ep + "/" + encodeURIComponent(idBandlab), muteHttpExceptions: true, followRedirects: true, headers: { "Accept": "application/json", "User-Agent": "Mozilla/5.0" } };
      });
      const resp = UrlFetchApp.fetchAll(reqs);
      let n404 = 0;
      for (let i = 0; i < resp.length; i++) {
        const code = resp[i].getResponseCode();
        if (code === 404 || code === 410) { n404++; continue; }
        if (code !== 200) continue;
        bandlabExiste = true;
        try {
          const media = mediaEnJson_(JSON.parse(resp[i].getContentText()), 0);
          if (media) return guardarMediaResuelta_(cache, key, { ok: true, url: media, tipo: tipoMediaUrlGS_(media), fuente: "api", existe: true });
        } catch (eJ) { /* sin JSON útil: se prueba la siguiente ruta o el HTML */ }
      }
      if (bandlabExiste === undefined && n404 === resp.length) {
        const no = { ok: false, existe: false, error: "Esa pista no existe o es privada" };
        try { cache.put(key, JSON.stringify(no), 1800); } catch (eC) { /* sin caché */ }
        return no;
      }
    } catch (eApi) { /* el HTML todavía puede funcionar */ }
  }

  // Smule se consulta en su URL canónica; el stream se encuentra en la página de la grabación, no en el frame.
  const paginas = variantesUrlPaginaMedia_(url);
  let ultimoCodigo = 0, ultimoError = "";
  for (let i = 0; i < paginas.length; i++) {
    try {
      const res = UrlFetchApp.fetch(paginas[i], {
        muteHttpExceptions: true, followRedirects: true, timeoutSeconds: 10,
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
          "Accept": "text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8",
          "Accept-Language": "en-US,en;q=0.9"
        }
      });
      const code = res.getResponseCode(); ultimoCodigo = code;
      if (code >= 200 && code < 400) {
        const r = extraerMediaDeHtml_(res.getContentText(), sitio);
        if (r && r.ok) return guardarMediaResuelta_(cache, key, r);
        ultimoError = r && r.error || "No se encontró una URL de audio/video directa";
      } else ultimoError = "La página respondió " + code;
    } catch (e) { ultimoError = e && e.message ? e.message : String(e); }
  }
  if (ultimoCodigo >= 400) return { ok: false, existe: bandlabExiste, error: "La página respondió " + ultimoCodigo + " (puede ser privada o haber sido borrada)" };
  return { ok: false, existe: bandlabExiste, error: ultimoError || "No se encontró un archivo multimedia público" };
}
// ============ BandLab: código de la CANCIÓN a partir de /post/ y /track/ ============
// El enlace de una publicación (/post/ID) lleva el código de la publicación, no el de la canción. La página pública de BandLab
// trae el de la canción en <meta twitter:player> (…/embed/?id=CODIGO) y en el enlace canónico (…?revId=CODIGO).
// Las canciones privadas compartidas (…?sharedKey=…) NO se resuelven a propósito: BandLab pide iniciar sesión.
const BL_UUID_ = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
function bandlabIdDeHtml_(html, idUrl) {
  const etiquetas = String(html || "").match(/<(?:meta|link)\b[^>]*>/gi) || [];
  const reEmbed = new RegExp("bandlab\\.com/embed/\\?id=(" + BL_UUID_ + ")", "i");
  const reRev = new RegExp("revId=(" + BL_UUID_ + ")", "i");
  let deCanonico = "";
  for (let i = 0; i < etiquetas.length; i++) {
    const t = etiquetas[i];
    if (/twitter:player["']/i.test(t)) {                       // el reproductor oficial que BandLab publica para su página
      const m = t.match(reEmbed);
      if (m) return m[1].toLowerCase();
    }
    if (!deCanonico && /(og:url|rel=["']?canonical)/i.test(t)) {
      // solo se acepta si ese enlace es de la misma publicación/pista que se pidió (evita agarrar la de otra recomendada)
      const m = t.match(reRev);
      if (m && (!idUrl || t.toLowerCase().indexOf(String(idUrl).toLowerCase()) >= 0)) deCanonico = m[1].toLowerCase();
    }
  }
  return deCanonico;
}
// Devuelve el código de la canción (o "" si no se pudo). traza (opcional) recibe lo que pasó en cada intento.
function bandlabIdCancion_(url, traza) {
  const log = function (x) { if (traza) traza.push(x); };
  url = String(url || "");
  if (/[?&]sharedKey=/i.test(url)) { log("enlace compartido con clave: no se resuelve"); return ""; }
  let m = url.match(new RegExp("bandlab\\.com/embed/?\\?(?:[^#]*&)?id=(" + BL_UUID_ + ")", "i"));
  if (m) { log("ya era un enlace embed"); return m[1].toLowerCase(); }
  m = url.match(new RegExp("[?&]revId=(" + BL_UUID_ + ")", "i"));
  if (m) { log("el enlace ya trae revId"); return m[1].toLowerCase(); }
  const mp = url.match(/bandlab\.com\/(post|track)\/([\w-]+)/i);
  if (!mp) { log("no es /post/ ni /track/"); return ""; }
  const idUrl = mp[2];

  const cache = CacheService.getScriptCache();
  const key = "bl_emb_v1_" + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, "https://www.bandlab.com/" + mp[1].toLowerCase() + "/" + idUrl.toLowerCase())).slice(0, 40);
  try { const c = cache.get(key); if (c) { log("caché: " + c); return c === "-" ? "" : c; } } catch (eC) {}

  let id = "";
  const pagina = "https://www.bandlab.com/" + mp[1].toLowerCase() + "/" + encodeURIComponent(idUrl);
  const agentes = [
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
    "Twitterbot/1.0"   // la misma vista previa pública que BandLab entrega a Twitter/X; se usa solo si la primera no trae el código
  ];
  for (let i = 0; i < agentes.length && !id; i++) {
    try {
      const res = UrlFetchApp.fetch(pagina, { muteHttpExceptions: true, followRedirects: true, timeoutSeconds: 8,
        headers: { "User-Agent": agentes[i], "Accept": "text/html,application/xhtml+xml;q=0.9,*/*;q=0.8", "Accept-Language": "en-US,en;q=0.9" } });
      const code = res.getResponseCode();
      if (code === 200) {
        id = bandlabIdDeHtml_(res.getContentText(), idUrl);
        log("página con agente " + (i + 1) + ": HTTP 200, " + (id ? "código encontrado" : "sin código en la página"));
      } else log("página con agente " + (i + 1) + ": HTTP " + code);
    } catch (e) { log("página con agente " + (i + 1) + ": error " + (e && e.message)); }
  }
  // Respaldo: el API público de BandLab (busca un revisionId/revId dentro del JSON)
  if (!id) {
    try {
      const ep = mp[1].toLowerCase() === "post" ? "posts" : "tracks";
      const res = UrlFetchApp.fetch("https://www.bandlab.com/api/v1.3/" + ep + "/" + encodeURIComponent(idUrl), { muteHttpExceptions: true, followRedirects: true, timeoutSeconds: 8,
        headers: { "Accept": "application/json", "User-Agent": agentes[0] } });
      const code = res.getResponseCode();
      if (code === 200) {
        id = bandlabIdDeJson_(JSON.parse(res.getContentText()), 0);
        log("API: HTTP 200, " + (id ? "código encontrado" : "sin código en el JSON"));
      } else log("API: HTTP " + code);
    } catch (e) { log("API: error " + (e && e.message)); }
  }
  try { cache.put(key, id || "-", id ? 21600 : 600); } catch (eP) {}
  return id;
}
function bandlabIdDeJson_(obj, prof) {
  if (!obj || typeof obj !== "object" || prof > 6) return "";
  const re = new RegExp("^" + BL_UUID_ + "$", "i");
  const claves = ["revisionId", "revId", "lastRevisionId"];
  for (let i = 0; i < claves.length; i++) { const v = obj[claves[i]]; if (typeof v === "string" && re.test(v)) return v.toLowerCase(); }
  if (obj.revision && typeof obj.revision.id === "string" && re.test(obj.revision.id)) return obj.revision.id.toLowerCase();
  const ks = Object.keys(obj);
  for (let j = 0; j < ks.length; j++) { const r = bandlabIdDeJson_(obj[ks[j]], prof + 1); if (r) return r; }
  return "";
}
// DIAGNÓSTICO: ejecútala a mano (Ejecutar > probarBandlab) y mira el Registro de ejecución. Debe dar el código a34ada53-… para el /post/.
function probarBandlab() {
  const casos = [
    "https://www.bandlab.com/post/82f5ab73-5cf4-433c-974e-077a8595ab32",
    "https://www.bandlab.com/track/82f5ab73-5cf4-433c-974e-077a8595ab32?revId=a34ada53-4968-4e8a-ae50-ae4e3b8c50e7",
    "https://www.bandlab.com/revisions/c24ec8eb-33d6-4182-8424-c640713aec2e?sharedKey=PRUEBA"
  ];
  casos.forEach(function (u) {
    const traza = [];
    const id = bandlabIdCancion_(u, traza);
    Logger.log(u.slice(0, 70) + "\n   → " + (id || "(nada)") + "\n   " + traza.join("\n   "));
  });
  Logger.log("ESPERADO para el /post/ y el /track/: a34ada53-4968-4e8a-ae50-ae4e3b8c50e7. Para el compartido con clave: (nada).");
}
function hostDeUrlMedia_(url) {
  const m = String(url || "").match(/^https:\/\/([^\/?#]+)(?:[\/?#]|$)/i);
  return m ? m[1].toLowerCase().replace(/:\d+$/, "") : "";
}
function normalizarUrlEntradaMedia_(raw) {
  let url = String(raw || "").trim();
  if (/^http:\/\//i.test(url)) url = url.replace(/^http:/i, "https:");
  const autoridad = (url.match(/^https:\/\/([^\/?#]+)/i) || [])[1] || "";
  if (autoridad.indexOf("@") >= 0 || /:\d+$/.test(autoridad)) return "";
  const host = hostDeUrlMedia_(url);
  if (!host || !MEDIA_HOSTS_RE_.test(url)) return "";
  // Smule comparte a veces el frame del reproductor; la página que contiene los metadatos del stream
  // es la grabación base, sin /frame/box.
  url = url.replace(/#.*$/, "").replace(/\/frame\/box\/?$/i, "");
  if (/\.smule\.com$/i.test(host) || host === "smule.com") {
    if (!/\/(?:recording|sing-recording)\//i.test(url)) return "";
  }
  if (host === "smule.com") url = url.replace(/^https:\/\/smule\.com/i, "https://www.smule.com");
  return url;
}
function variantesUrlPaginaMedia_(url) {
  // Una sola URL canónica evita esperar una segunda petición de 18 s a un host alterno.
  return [url];
}
function guardarMediaResuelta_(cache, key, media) {
  if (!media || !media.ok || !/^https:\/\//i.test(media.url || "") || !/^(audio|video)$/.test(media.tipo || "")) return media || { ok: false, error: "No se encontró un archivo multimedia válido" };
  // 10 min evita conservar URLs firmadas/CDN vencidas; los errores nunca se cachean.
  try { cache.put(key, JSON.stringify(media), 600); } catch (e) { /* el caché es opcional */ }
  return media;
}
const MEDIA_DOWNLOAD_MAX_BYTES_ = 25 * 1024 * 1024;
function descargarMedia_(url) {
  const media = resolverMedia_(url);
  if (!media || !media.ok || !media.url) return media || { ok: false, error: "No se pudo resolver el archivo de audio/video" };
  try {
    const res = UrlFetchApp.fetch(media.url, {
      method: "get", muteHttpExceptions: true, followRedirects: true, timeoutSeconds: 25,
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36",
        "Accept": "audio/*,video/*,application/octet-stream,*/*;q=0.8",
        "Referer": /bandlab/i.test(hostDeUrlMedia_(url)) ? "https://www.bandlab.com/" : "https://www.smule.com/"
      }
    });
    const code = res.getResponseCode();
    if (code < 200 || code >= 300) return { ok: false, error: "El servidor del medio respondió " + code + ". Puede ser privado o el enlace pudo vencer." };
    const headers = res.getHeaders() || {};
    let mime = "application/octet-stream";
    Object.keys(headers).some(function (k) { if (k.toLowerCase() === "content-type") { mime = String(headers[k]).split(";")[0].trim().toLowerCase(); return true; } return false; });
    if (/^(text\/html|application\/json)/i.test(mime)) return { ok: false, error: "Smule/BandLab devolvió una página, no el archivo multimedia." };
    const bytes = res.getContent();
    if (!bytes || !bytes.length) return { ok: false, error: "El archivo llegó vacío." };
    if (bytes.length > MEDIA_DOWNLOAD_MAX_BYTES_) return { ok: false, error: "El archivo supera el límite seguro de 25 MB para esta descarga. No se abrió ninguna página." };
    return { ok: true, base64: Utilities.base64Encode(bytes), mimeType: mime, tipo: media.tipo, extension: extensionMediaDescarga_(media.url, mime, media.tipo), bytes: bytes.length };
  } catch (e) {
    const msg = e && e.message ? e.message : String(e);
    return { ok: false, error: /50 MB|response size|tamaño de respuesta/i.test(msg) ? "El archivo es demasiado grande para Apps Script." : "No se pudo traer el archivo desde el servidor: " + msg };
  }
}
function extensionMediaDescarga_(url, mime, tipo) {
  const m = String(mime || "").toLowerCase();
  if (m.indexOf("audio/mpeg") === 0) return "mp3";
  if (m.indexOf("audio/mp4") === 0) return "m4a";
  if (m.indexOf("video/mp4") === 0) return "mp4";
  const ext = (String(url || "").split(/[?#]/)[0].match(/\.(mp3|m4a|aac|wav|ogg|oga|opus|flac|mp4|m4v|webm|mov)$/i) || [])[1];
  if (ext) return ext.toLowerCase();
  return tipo === "video" ? "mp4" : "m4a";
}
function tipoMediaUrlGS_(url, pista) {
  const mime = String(pista || "").toLowerCase(), path = String(url || "").split(/[?#]/)[0].toLowerCase();
  if (/^audio\//.test(mime)) return "audio";
  if (/^video\//.test(mime) || /\.(mp4|m4v|webm|mov)$/.test(path) || /\/video\//.test(path)) return "video";
  return "audio";
}
function mediaEnJson_(o, d) {
  if (!o || typeof o !== "object" || d > 8) return null;
  const ks = ["audioUrl", "audio_url", "mp3Url", "m4aUrl", "downloadUrl", "download_url", "videoUrl", "video_url", "mediaUrl", "media_url", "streamUrl", "playUrl", "url", "src"];
  for (let i = 0; i < ks.length; i++) {
    const v = o[ks[i]];
    if (typeof v === "string" && /^https:\/\//i.test(v) && /\.(m4a|mp3|aac|mp4|m4v|webm|ogg|oga|opus|wav|flac)(\?|#|$)/i.test(v) && !/\.(m3u8|mpd)(\?|#|$)/i.test(v)) return v;
  }
  for (const k in o) { const r = mediaEnJson_(o[k], d + 1); if (r) return r; }
  return null;
}
function extraerMediaDeHtml_(html, sitio) {
  const limpiar = function (s) {
    return String(s || "").replace(/\\u002f/gi, "/").replace(/\\u003a/gi, ":").replace(/\\u0026/gi, "&").replace(/\\x26/gi, "&").replace(/\\\//g, "/")
      .replace(/&amp;/gi, "&").replace(/&#0*38;/g, "&").replace(/&#x0*26;/gi, "&").replace(/&quot;/gi, '"').replace(/&#39;|&apos;/gi, "'").trim();
  };
  const cand = [];
  const tipoDe = function (u, pista) {
    return tipoMediaUrlGS_(limpiar(u), pista);
  };
  const add = function (u, fuente, pista, prioridad) {
    u = limpiar(u).trim();
    if (!/^https:\/\/[^\s"'<>]+$/i.test(u) || /\.(jpe?g|png|gif|webp|svg|m3u8|mpd)(\?|$)/i.test(u)) return;
    if (cand.some(function (c) { return c.url === u; })) return;
    cand.push({ url: u, fuente: fuente, tipo: tipoDe(u, pista), prioridad: prioridad || 0 });
  };
  const tags = html.match(/<meta\b[^>]*>/ig) || [];
  const attr = function (tag, name) {
    const m = tag.match(new RegExp("\\b" + name + "\\s*=\\s*(?:\"([^\"]*)\"|'([^']*)'|([^\\s>]+))", "i"));
    return m ? (m[1] || m[2] || m[3] || "") : "";
  };
  let streamType = "", fallbackType = "";
  tags.forEach(function (tag) {
    const key = (attr(tag, "property") || attr(tag, "name") || attr(tag, "itemprop")).toLowerCase();
    const val = attr(tag, "content");
    if (key === "twitter:player:stream:content_type") streamType = limpiar(val);
    else if (key === "og:video:type" || key === "og:audio:type") fallbackType = fallbackType || limpiar(val);
  });
  streamType = streamType || fallbackType;
  // El extractor Smule de CodeDotJS usa twitter:player:stream y su content_type; esa es la fuente prioritaria.
  tags.forEach(function (tag) {
    const key = (attr(tag, "property") || attr(tag, "name") || attr(tag, "itemprop")).toLowerCase(), val = attr(tag, "content");
    if (key === "twitter:player:stream") add(val, "twitter-stream", streamType, 100);
    else if (/^og:audio(?::secure_url)?$/.test(key)) add(val, "og-audio", "audio/mp4", 80);
    else if (/^og:video(?::secure_url)?$/.test(key)) add(val, "og-video", "video/mp4", 80);
    else if (key === "twitter:player:stream:content_type" && val) streamType = limpiar(val);
  });
  // 2) JSON embebido (BandLab suele exponer audioUrl dentro de track.sample).
  const h = limpiar(html), reJson = /"(?:audioUrl|audio_url|videoUrl|video_url|mixdown|mediaUrl|media_url|mp4Url|m4aUrl|downloadUrl|streamUrl)"\s*:\s*"(https?:[^"\\]+)"/ig;
  let m;
  while ((m = reJson.exec(h)) !== null) add(m[1], "json", "", 70);
  // 3) enlaces a archivos que aparecen en scripts/HTML aunque cambien los nombres JSON.
  const reFile = /https:\/\/[^"'\s<>\\)]+?\.(?:m4a|mp3|mp4|aac|ogg|oga|opus|wav|flac|mov|webm)(?:\?[^"'\s<>\\)]*)?/ig;
  while ((m = reFile.exec(h)) !== null) add(m[0], "archivo", "", 50);
  if (!cand.length) return { ok: false, error: "No se encontró el archivo en la página de " + sitio + " (¿es privada?)" };
  cand.sort(function (a, b) { return b.prioridad - a.prioridad; });
  return { ok: true, url: cand[0].url, tipo: cand[0].tipo, fuente: cand[0].fuente };
}

// ============ SINCRONIZAR ENTREGAS DESDE FORMULARIOS (solo agrega, nunca borra ni edita) ============
// Config por actividad: entrada {"sync":true,"hoja":"<link Sheets>","texto":"<texto de la columna B>"} dentro de Actividades.botonesPersonalizados
// (el front la oculta como botón). Si "hoja" está vacía se usa la ligada al formulario de la actividad (CFG_HOJA_ENTREGA_* ↔ CFG_FORM_ENTREGA_*).
const HOJA_DE_FORM_ = {
  CFG_FORM_ENTREGA_OFICIAL_CANTO_LINK: "CFG_HOJA_ENTREGA_OFICIAL_CANTO_LINK",
  CFG_FORM_ENTREGA_SEMANAL_CANTO_LINK: "CFG_HOJA_ENTREGA_SEMANAL_CANTO_LINK",
  CFG_FORM_ENTREGA_OFICIAL_DOBLAJE_LINK: "CFG_HOJA_ENTREGA_OFICIAL_DOBLAJE_LINK",
  CFG_FORM_ENTREGA_SEMANAL_DOBLAJE_LINK: "CFG_HOJA_ENTREGA_SEMANAL_DOBLAJE_LINK"
};
function normTxtSync_(s) { return String(s == null ? "" : s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]/g, ""); }
function normUrlSync_(u) { return String(u || "").trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/[?#].*$/, "").replace(/\/+$/, ""); }
function syncConfigDeActividad_(a) {
  try {
    const b = JSON.parse(a.botonesPersonalizados || "[]");
    const x = Array.isArray(b) ? b.filter(function (v) { return v && v.sync; })[0] : null;
    return x ? { hoja: String(x.hoja || "").trim(), hojaClave: String(x.hojaClave || "").trim(), texto: String(x.texto || "").trim(), activo: x.activo !== false } : null;
  } catch (e) { return null; }
}
function similitudSync_(x, y) {
  x = normTxtSync_(x); y = normTxtSync_(y);
  if (!x || !y) return 0;
  if (x === y) return 1;
  const m = x.length, n = y.length;
  if (Math.abs(m - n) / Math.max(m, n) > 0.1) return 0;
  let prev = []; for (let j = 0; j <= n; j++) prev.push(j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (x.charAt(i - 1) === y.charAt(j - 1) ? 0 : 1));
    prev = cur;
  }
  return 1 - prev[n] / Math.max(m, n);
}
function hojaAncladaDeActividad_(act) {
  const link = normUrlSync_(act.linkForms); if (!link) return "";
  const claves = Object.keys(HOJA_DE_FORM_);
  for (let i = 0; i < claves.length; i++) {
    const f = obtenerEnlace(claves[i]);
    if (f && normUrlSync_(f) === link) { const h = obtenerEnlace(HOJA_DE_FORM_[claves[i]]); if (h) return h; }
  }
  return "";
}
function sincronizarEntregasActividad_(act, override) {
  const base = syncConfigDeActividad_(act) || { hoja: "", hojaClave: "", texto: "", activo: true };
  if (base.activo === false && !(override && override.forzar)) return { ok: true, nuevas: 0, total: 0, apagada: true };   // conexión apagada desde la tarjeta
  const cfg = {
    hoja: String((override && override.hoja) || base.hoja || "").trim(),
    hojaClave: String((override && override.hojaClave) || base.hojaClave || "").trim(),
    texto: String((override && override.texto) || base.texto || "").trim()
  };
  if (!cfg.texto) return { ok: false, error: "Falta el texto de la columna B" };
  const hoja = cfg.hoja || (cfg.hojaClave && HOJA_DE_FORM_ && Object.keys(HOJA_DE_FORM_).some(function (k) { return HOJA_DE_FORM_[k] === cfg.hojaClave; }) ? obtenerEnlace(cfg.hojaClave) : "") || hojaAncladaDeActividad_(act);
  if (!hoja) return { ok: false, error: "Falta la hoja de respuestas (ponla en la actividad o en Editar Enlaces)" };
  const m = hoja.match(/\/d\/([\w-]+)/); if (!m) return { ok: false, error: "El link de la hoja no es válido" };
  const gid = (hoja.match(/[#&?]gid=(\d+)/) || [])[1];
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(25000)) return { ok: false, error: "Hay otra sincronización en curso" };
  try {
    let libro;
    try { libro = SpreadsheetApp.openById(m[1]); } catch (e) { return { ok: false, error: "No pude abrir la hoja (la cuenta del script necesita acceso): " + e.message }; }
    const hojas = libro.getSheets();
    const sh = gid ? hojas.filter(function (x) { return String(x.getSheetId()) === gid; })[0] : hojas[0];
    if (!sh) return { ok: false, error: "No encontré esa pestaña en la hoja" };
    const vals = sh.getDataRange().getValues();
    if (vals.length < 2) return { ok: true, nuevas: 0, total: 0 };
    const enc = vals[0].map(normTxtSync_);
    const col = function (excl) {
      const pats = Array.prototype.slice.call(arguments, 1);
      for (let i = 2; i < enc.length; i++) if (excl.indexOf(i) === -1 && pats.some(function (p) { return enc[i].indexOf(p) > -1; })) return i;
      return -1;
    };
    const cEnl = col([], "enlace", "link", "grabaci", "url");
    const cUsu = col([cEnl], "usuario", "nombre", "user", "smule");
    const cDet = col([cEnl, cUsu], "escena", "cancion", "detalle", "titulo", "tema");
    // Texto «parecido» (≥ 90 %): cada fila se asigna solo a la actividad cuyo texto se parece MÁS (evita mezclar «Junio» con «Julio»)
    const otros = [];
    sheetToObjectsSinCache_(SHEET_ACTIVIDADES).forEach(function (o) {
      if (String(o.id) === String(act.id)) return;
      const oc = syncConfigDeActividad_(o); if (oc && oc.texto) otros.push(oc.texto);
    });
    const filas = vals.slice(1).filter(function (f) {
      const sm = similitudSync_(f[1], cfg.texto);
      return sm >= 0.9 && otros.every(function (t) { return similitudSync_(f[1], t) <= sm; });
    });
    const ya = {};
    sheetToObjectsSinCache_(SHEET_ENTREGAS).filter(function (e) { return String(e.idActividad) === String(act.id); })
      .forEach(function (e) { ya[normTxtSync_(e.nombreUsuario) + "|" + normTxtSync_(e.linkGrabacion || e.detalleEntrega)] = true; });
    const esUrl = function (x) { return /^https?:\/\//i.test(String(x || "").trim()); };
    const nuevas = [];
    filas.forEach(function (f) {
      let enlace = cEnl > -1 ? String(f[cEnl] || "").trim() : "";
      if (!enlace) { const u = f.slice(2).filter(esUrl)[0]; enlace = u ? String(u).trim() : ""; }
      const usuario = cUsu > -1 ? String(f[cUsu] || "").trim() : String(f.slice(2).filter(function (x) { return x && !esUrl(x); })[0] || "").trim();
      const detalle = cDet > -1 ? String(f[cDet] || "").trim() : "";
      if (!usuario && !enlace) return;
      const k = normTxtSync_(usuario) + "|" + normTxtSync_(enlace || detalle);
      if (ya[k]) return;
      ya[k] = true;
      nuevas.push({ usuario: usuario, detalle: detalle, enlace: enlace });
    });
    if (nuevas.length) {
      const hojaEnt = ss_().getSheetByName(SHEET_ENTREGAS);
      const headers = hojaEnt.getRange(1, 1, 1, hojaEnt.getLastColumn()).getValues()[0];
      const ahora = new Date(), base = Date.now();
      const filasNuevas = nuevas.map(function (n, i) {
        const obj = normalizarDatosAntesDeGuardar(SHEET_ENTREGAS, {
          id: "ENT-" + (base + i) + "-" + i, idActividad: String(act.id), tituloActividad: act.titulo || "", categoria: act.categoria || "",
          nombreUsuario: n.usuario, detalleEntrega: n.detalle, linkGrabacion: n.enlace, fecha: ahora
        });
        return headers.map(function (h) { return obj[h] !== undefined ? obj[h] : ""; });
      });
      hojaEnt.getRange(hojaEnt.getLastRow() + 1, 1, filasNuevas.length, headers.length).setValues(filasNuevas);
      invalidarCacheSheets_([SHEET_ENTREGAS]);
    }
    return { ok: true, nuevas: nuevas.length, total: filas.length };
  } finally {
    lock.releaseLock();
  }
}
function sincronizarEntregasFormularios_() {
  let nuevas = 0, actividades = 0; const errores = [];
  sheetToObjectsSinCache_(SHEET_ACTIVIDADES).forEach(function (a) {
    const c = syncConfigDeActividad_(a); if (!c || !c.texto || !c.activo) return;   // apagada: se salta
    actividades++;
    try {
      const r = sincronizarEntregasActividad_(a, null);
      if (r.ok) nuevas += r.nuevas || 0; else errores.push((a.titulo || a.id) + ": " + r.error);
    } catch (e) { errores.push((a.titulo || a.id) + ": " + e.message); }
  });
  return { ok: true, actividades: actividades, nuevas: nuevas, errores: errores };
}
// Disparador automático: ejecuta esta función UNA vez a mano. Crea un disparador cada 10 min.
function sincronizarEntregasFormulariosAuto() { sincronizarEntregasFormularios_(); }
function instalarSincronizacionEntregas() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === "sincronizarEntregasFormulariosAuto") ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger("sincronizarEntregasFormulariosAuto").timeBased().everyMinutes(10).create();
  Logger.log("Disparador creado: sincroniza entregas desde los formularios cada 10 min.");
}

function actualizarTodasLasFotos() {
  const TIEMPO_MAXIMO_MS = 4.5 * 60 * 1000;
  const inicio = Date.now();
  const sheet = ss_().getSheetByName(SHEET_MIEMBROS);
  const values = sheet.getDataRange().getValues();
  const headers = values[0];
  const smuleIdx = headers.indexOf("usuarioSmule"), avatarIdx = headers.indexOf("avatarUrl");
  const columnaAvatar = values.map(fila => fila[avatarIdx]);
  let actualizados = 0, revisados = 0, parcial = false;
  for (let r = 1; r < values.length; r++) {
    if (Date.now() - inicio > TIEMPO_MAXIMO_MS) { parcial = true; break; }
    const smuleRaw = values[r][smuleIdx];
    if (!smuleRaw) continue;
    revisados++;
    let url = String(smuleRaw).trim();
    if (!url.startsWith("http")) url = "https://www.smule.com/" + url.replace(/^@/, "");
    const resultado = extraerFotoSmule(url);
    if (resultado.ok) { columnaAvatar[r] = resultado.url; actualizados++; }
  }
  if (actualizados > 0) {
    sheet.getRange(2, avatarIdx + 1, columnaAvatar.length - 1, 1).setValues(columnaAvatar.slice(1).map(v => [v]));
  }
  return { ok: true, actualizados: actualizados, revisados: revisados, parcial: parcial };
}

// ============ VIP DE SMULE ============
function importarVip_(perfiles, actualizarFoto) {
  if (!Array.isArray(perfiles) || !perfiles.length) return { ok: false, error: "No llegaron perfiles" };
  const sheet = ss_().getSheetByName(SHEET_MIEMBROS);
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(String);
  const smuleIdx = headers.indexOf("usuarioSmule");
  if (smuleIdx === -1) return { ok: false, error: "Falta la columna 'usuarioSmule' en la hoja Miembros" };
  ["esVip", "smuleId", "vipRevisado"].forEach(function (nombre) {
    if (headers.indexOf(nombre) === -1) {
      headers.push(nombre);
      if (sheet.getMaxColumns() < headers.length) sheet.insertColumnsAfter(sheet.getMaxColumns(), headers.length - sheet.getMaxColumns());
      sheet.getRange(1, headers.length).setValue(nombre);
    }
  });
  const iVip = headers.indexOf("esVip"), iId = headers.indexOf("smuleId"), iRev = headers.indexOf("vipRevisado");
  let iAvatar = headers.indexOf("avatarUrl");
  const nFilas = sheet.getLastRow() - 1;
  if (nFilas < 1) return { ok: true, coincidencias: 0, vip: 0, sinDato: 0, fotos: 0, sinCoincidencia: [] };
  const col = function (i) { return sheet.getRange(2, i + 1, nFilas, 1).getValues(); };
  const colUsuario = col(smuleIdx), colVip = col(iVip), colId = col(iId), colRev = col(iRev);
  const colAvatar = (actualizarFoto && iAvatar > -1) ? col(iAvatar) : null;

  const porHandle = {};
  perfiles.forEach(function (p) {
    const h = limpiarUsuarioSmuleGS(p && p.handle).toLowerCase();
    if (h) porHandle[h] = p;
  });
  const ahora = new Date().toISOString();
  const usados = {};
  let coincidencias = 0, vip = 0, sinDato = 0, fotos = 0;
  for (let r = 0; r < nFilas; r++) {
    const h = limpiarUsuarioSmuleGS(colUsuario[r][0]).toLowerCase();
    const p = h ? porHandle[h] : null;
    if (!p) continue;
    usados[h] = true;
    coincidencias++;
    if (typeof p.is_vip === "boolean") { colVip[r][0] = p.is_vip; if (p.is_vip) vip++; } else { sinDato++; }
    if (p.account_id) colId[r][0] = String(p.account_id);
    colRev[r][0] = ahora;
    if (colAvatar && typeof p.pic_url === "string" && /^https:\/\//i.test(p.pic_url)) { colAvatar[r][0] = p.pic_url; fotos++; }
  }
  if (coincidencias > 0) {
    const put = function (i, datos) { sheet.getRange(2, i + 1, nFilas, 1).setValues(datos); };
    put(iVip, colVip); put(iId, colId); put(iRev, colRev);
    if (colAvatar && fotos > 0) put(iAvatar, colAvatar);
  }
  const sinCoincidencia = Object.keys(porHandle).filter(function (h) { return !usados[h]; });
  return { ok: true, coincidencias: coincidencias, vip: vip, sinDato: sinDato, fotos: fotos, sinCoincidencia: sinCoincidencia.slice(0, 20) };
}

// ============ MUNDO PEACHES: GEOLOCALIZACIÓN POR PREFIJO TELEFÓNICO (v13) ============
const PREFIJOS_TELEFONO = {
  "5255": { ciudad: "Ciudad de México", lat: 19.4326, lng: -99.1332 },
  "5256": { ciudad: "Ciudad de México (área metropolitana)", lat: 19.5, lng: -99.2 },
  "5233": { ciudad: "Guadalajara, Jalisco", lat: 20.6597, lng: -103.3496 },
  "5281": { ciudad: "Monterrey, Nuevo León", lat: 25.6866, lng: -100.3161 },
  "52222": { ciudad: "Puebla, Puebla", lat: 19.0414, lng: -98.2063 },
  "52664": { ciudad: "Tijuana, Baja California", lat: 32.5149, lng: -117.0382 },
  "52686": { ciudad: "Mexicali, Baja California", lat: 32.6245, lng: -115.4523 },
  "52612": { ciudad: "La Paz, Baja California Sur", lat: 24.1426, lng: -110.3128 },
  "52624": { ciudad: "Los Cabos, Baja California Sur", lat: 22.8905, lng: -109.9167 },
  "52644": { ciudad: "Nogales, Sonora", lat: 31.3167, lng: -110.9333 },
  "52662": { ciudad: "Hermosillo, Sonora", lat: 29.0729, lng: -110.9559 },
  "52614": { ciudad: "Chihuahua, Chihuahua", lat: 28.6353, lng: -106.0889 },
  "52656": { ciudad: "Ciudad Juárez, Chihuahua", lat: 31.6904, lng: -106.4245 },
  "52871": { ciudad: "Torreón, Coahuila", lat: 25.5428, lng: -103.4068 },
  "52844": { ciudad: "Saltillo, Coahuila", lat: 25.4383, lng: -100.9737 },
  "52618": { ciudad: "Durango, Durango", lat: 24.0277, lng: -104.6532 },
  "52449": { ciudad: "Aguascalientes, Aguascalientes", lat: 21.8853, lng: -102.2916 },
  "52415": { ciudad: "San Miguel de Allende, Guanajuato", lat: 20.9153, lng: -100.7436 },
  "52473": { ciudad: "León, Guanajuato", lat: 21.1250, lng: -101.6860 },
  "52442": { ciudad: "Querétaro, Querétaro", lat: 20.5888, lng: -100.3899 },
  "52771": { ciudad: "Pachuca, Hidalgo", lat: 20.1011, lng: -98.7591 },
  "52722": { ciudad: "Toluca, Estado de México", lat: 19.2926, lng: -99.6557 },
  "52443": { ciudad: "Morelia, Michoacán", lat: 19.7008, lng: -101.1844 },
  "52777": { ciudad: "Cuernavaca, Morelos", lat: 18.9186, lng: -99.2342 },
  "52311": { ciudad: "Tepic, Nayarit", lat: 21.5041, lng: -104.8942 },
  "52951": { ciudad: "Oaxaca, Oaxaca", lat: 17.0732, lng: -96.7266 },
  "52961": { ciudad: "Salina Cruz, Oaxaca", lat: 16.1667, lng: -95.2 },
  "52998": { ciudad: "Cancún, Quintana Roo", lat: 21.1619, lng: -86.8515 },
  "52984": { ciudad: "Playa del Carmen, Quintana Roo", lat: 20.6296, lng: -87.0739 },
  "52444": { ciudad: "San Luis Potosí, San Luis Potosí", lat: 22.1565, lng: -100.9855 },
  "52669": { ciudad: "Culiacán, Sinaloa", lat: 24.8091, lng: -107.394 },
  "52667": { ciudad: "Mazatlán, Sinaloa", lat: 23.2494, lng: -106.411 },
  "52993": { ciudad: "Villahermosa, Tabasco", lat: 17.9895, lng: -92.9475 },
  "52834": { ciudad: "Ciudad Victoria, Tamaulipas", lat: 23.7369, lng: -99.1411 },
  "52833": { ciudad: "Nuevo Laredo, Tamaulipas", lat: 27.4767, lng: -99.5164 },
  "52246": { ciudad: "Tlaxcala, Tlaxcala", lat: 19.3183, lng: -98.2374 },
  "52229": { ciudad: "Veracruz, Veracruz", lat: 19.1738, lng: -96.1342 },
  "52228": { ciudad: "Xalapa, Veracruz", lat: 19.5438, lng: -96.9102 },
  "52999": { ciudad: "Mérida, Yucatán", lat: 20.967, lng: -89.5926 },
  "52492": { ciudad: "Zacatecas, Zacatecas", lat: 22.7709, lng: -102.5832 },
  "52493": { ciudad: "Fresnillo, Zacatecas", lat: 23.1743, lng: -102.5388 },
  "52499": { ciudad: "Villanueva, Zacatecas", lat: 22.3564, lng: -102.8869 },
  "52663": { ciudad: "Tecate, Baja California", lat: 32.5730, lng: -116.6285 },
  "52747": { ciudad: "Chilpancingo, Guerrero", lat: 17.5514, lng: -99.5006 },
  "52744": { ciudad: "Acapulco, Guerrero", lat: 16.8531, lng: -99.8237 },
  "52981": { ciudad: "Campeche, Campeche", lat: 19.8301, lng: -90.5349 },
  "52": { ciudad: "México (ciudad sin identificar)", lat: 23.6345, lng: -102.5528 },
  "1206": { ciudad: "Seattle, Washington", lat: 47.6062, lng: -122.3321 },
  "1253": { ciudad: "Tacoma, Washington", lat: 47.2529, lng: -122.4443 },
  "1360": { ciudad: "Washington (norte)", lat: 48.0, lng: -122.3 },
  "1503": { ciudad: "Portland, Oregón", lat: 45.5152, lng: -122.6784 },
  "1971": { ciudad: "Portland, Oregón", lat: 45.5152, lng: -122.6784 },
  "1208": { ciudad: "Boise, Idaho", lat: 43.615, lng: -116.2023 },
  "1406": { ciudad: "Montana", lat: 46.8797, lng: -110.3626 },
  "1701": { ciudad: "Dakota del Norte", lat: 47.5515, lng: -101.002 },
  "1605": { ciudad: "Dakota del Sur", lat: 44.3683, lng: -100.3509 },
  "1612": { ciudad: "Minneapolis, Minnesota", lat: 44.9778, lng: -93.265 },
  "1414": { ciudad: "Milwaukee, Wisconsin", lat: 43.0389, lng: -87.9065 },
  "1312": { ciudad: "Chicago, Illinois", lat: 41.8781, lng: -87.6298 },
  "1773": { ciudad: "Chicago, Illinois", lat: 41.8781, lng: -87.6298 },
  "1313": { ciudad: "Detroit, Míchigan", lat: 42.3314, lng: -83.0458 },
  "1216": { ciudad: "Cleveland, Ohio", lat: 41.4993, lng: -81.6944 },
  "1412": { ciudad: "Pittsburgh, Pensilvania", lat: 40.4406, lng: -79.9959 },
  "1212": { ciudad: "Nueva York, Nueva York", lat: 40.7128, lng: -74.006 },
  "1718": { ciudad: "Nueva York (Brooklyn/Queens)", lat: 40.6782, lng: -73.9442 },
  "1917": { ciudad: "Nueva York (móvil)", lat: 40.7128, lng: -74.006 },
  "1201": { ciudad: "Nueva Jersey (norte)", lat: 40.85, lng: -74.06 },
  "1617": { ciudad: "Boston, Massachusetts", lat: 42.3601, lng: -71.0589 },
  "1801": { ciudad: "Salt Lake City, Utah", lat: 40.7608, lng: -111.891 },
  "1702": { ciudad: "Las Vegas, Nevada", lat: 36.1699, lng: -115.1398 },
  "1725": { ciudad: "Las Vegas, Nevada", lat: 36.1699, lng: -115.1398 },
  "1775": { ciudad: "Reno, Nevada", lat: 39.5296, lng: -119.8138 },
  "1213": { ciudad: "Los Ángeles, California", lat: 34.0522, lng: -118.2437 },
  "1323": { ciudad: "Los Ángeles, California", lat: 34.0522, lng: -118.2437 },
  "1310": { ciudad: "Los Ángeles (oeste), California", lat: 34.0195, lng: -118.4912 },
  "1818": { ciudad: "Los Ángeles (San Fernando Valley), California", lat: 34.1808, lng: -118.309 },
  "1626": { ciudad: "Los Ángeles (Pasadena), California", lat: 34.1478, lng: -118.1445 },
  "1714": { ciudad: "Orange County, California", lat: 33.7455, lng: -117.8677 },
  "1657": { ciudad: "Orange County, California", lat: 33.7455, lng: -117.8677 },
  "1619": { ciudad: "San Diego, California", lat: 32.7157, lng: -117.1611 },
  "1858": { ciudad: "San Diego, California", lat: 32.7157, lng: -117.1611 },
  "1408": { ciudad: "San José, California", lat: 37.3382, lng: -121.8863 },
  "1415": { ciudad: "San Francisco, California", lat: 37.7749, lng: -122.4194 },
  "1510": { ciudad: "Oakland, California", lat: 37.8044, lng: -122.2712 },
  "1916": { ciudad: "Sacramento, California", lat: 38.5816, lng: -121.4944 },
  "1559": { ciudad: "Fresno, California", lat: 36.7378, lng: -119.7871 },
  "1925": { ciudad: "California (Contra Costa)", lat: 37.9, lng: -121.9 },
  "1214": { ciudad: "Dallas, Texas", lat: 32.7767, lng: -96.797 },
  "1972": { ciudad: "Dallas (área), Texas", lat: 32.9, lng: -96.9 },
  "1713": { ciudad: "Houston, Texas", lat: 29.7604, lng: -95.3698 },
  "1281": { ciudad: "Houston (área), Texas", lat: 29.8, lng: -95.4 },
  "1210": { ciudad: "San Antonio, Texas", lat: 29.4241, lng: -98.4936 },
  "1512": { ciudad: "Austin, Texas", lat: 30.2672, lng: -97.7431 },
  "1915": { ciudad: "El Paso, Texas", lat: 31.7619, lng: -106.485 },
  "1956": { ciudad: "McAllen, Texas", lat: 26.2034, lng: -98.2300 },
  "1602": { ciudad: "Phoenix, Arizona", lat: 33.4484, lng: -112.074 },
  "1520": { ciudad: "Tucson, Arizona", lat: 32.2226, lng: -110.9747 },
  "1303": { ciudad: "Denver, Colorado", lat: 39.7392, lng: -104.9903 },
  "1305": { ciudad: "Miami, Florida", lat: 25.7617, lng: -80.1918 },
  "1786": { ciudad: "Miami (área), Florida", lat: 25.7617, lng: -80.1918 },
  "1407": { ciudad: "Orlando, Florida", lat: 28.5383, lng: -81.3792 },
  "1": { ciudad: "Estados Unidos (ciudad sin identificar)", lat: 39.8283, lng: -98.5795 },
  "34928": { ciudad: "Las Palmas de Gran Canaria, Canarias", lat: 28.1235, lng: -15.4363 },
  "34922": { ciudad: "Santa Cruz de Tenerife, Canarias", lat: 28.4636, lng: -16.2518 },
  "34828": { ciudad: "Tenerife, Canarias", lat: 28.2916, lng: -16.6291 },
  "3491": { ciudad: "Madrid, España", lat: 40.4168, lng: -3.7038 },
  "3493": { ciudad: "Barcelona, España", lat: 41.3851, lng: 2.1734 },
  "34": { ciudad: "Madrid, España", lat: 40.4168, lng: -3.7038 },
  "4420": { ciudad: "Londres, Reino Unido", lat: 51.5074, lng: -0.1278 },
  "44121": { ciudad: "Birmingham, Reino Unido", lat: 52.4862, lng: -1.8904 },
  "44131": { ciudad: "Edimburgo, Reino Unido", lat: 55.9533, lng: -3.1883 },
  "44141": { ciudad: "Glasgow, Reino Unido", lat: 55.8642, lng: -4.2518 },
  "44151": { ciudad: "Liverpool, Reino Unido", lat: 53.4084, lng: -2.9916 },
  "44161": { ciudad: "Mánchester, Reino Unido", lat: 53.4808, lng: -2.2426 },
  "4429": { ciudad: "Cardiff, Reino Unido", lat: 51.4816, lng: -3.1791 },
  "44": { ciudad: "Reino Unido (ciudad sin identificar)", lat: 52.8, lng: -1.6 },
  "502": { ciudad: "Ciudad de Guatemala, Guatemala", lat: 14.6349, lng: -90.5069 },
  "501": { ciudad: "Belmopán, Belice", lat: 17.2510, lng: -88.7590 },
  "503": { ciudad: "San Salvador, El Salvador", lat: 13.6929, lng: -89.2182 },
  "504": { ciudad: "Tegucigalpa, Honduras", lat: 14.0723, lng: -87.1921 },
  "505": { ciudad: "Managua, Nicaragua", lat: 12.1364, lng: -86.2514 },
  "506": { ciudad: "San José, Costa Rica", lat: 9.9281, lng: -84.0907 },
  "507": { ciudad: "Ciudad de Panamá, Panamá", lat: 8.9824, lng: -79.5199 },
  "58212": { ciudad: "Caracas, Venezuela", lat: 10.4806, lng: -66.9036 },
  "58261": { ciudad: "Maracaibo, Venezuela", lat: 10.6666, lng: -71.6124 },
  "58241": { ciudad: "Valencia, Venezuela", lat: 10.162, lng: -68.004 },
  "58251": { ciudad: "Barquisimeto, Venezuela", lat: 10.0678, lng: -69.3467 },
  "58281": { ciudad: "Puerto La Cruz, Venezuela", lat: 10.2137, lng: -64.6335 },
  "58274": { ciudad: "Mérida, Venezuela", lat: 8.5922, lng: -71.1548 },
  "58": { ciudad: "Venezuela (ciudad sin identificar)", lat: 8.0, lng: -66.0 },
  "57601": { ciudad: "Bogotá, Colombia", lat: 4.711, lng: -74.0721 },
  "571": { ciudad: "Bogotá, Colombia", lat: 4.711, lng: -74.0721 },
  "57604": { ciudad: "Medellín, Colombia", lat: 6.2442, lng: -75.5812 },
  "574": { ciudad: "Medellín, Colombia", lat: 6.2442, lng: -75.5812 },
  "57602": { ciudad: "Cali, Colombia", lat: 3.4516, lng: -76.532 },
  "572": { ciudad: "Cali, Colombia", lat: 3.4516, lng: -76.532 },
  "57605": { ciudad: "Barranquilla, Colombia", lat: 10.9639, lng: -74.7964 },
  "575": { ciudad: "Barranquilla, Colombia", lat: 10.9639, lng: -74.7964 },
  "57606": { ciudad: "Pereira, Colombia", lat: 4.8143, lng: -75.6946 },
  "576": { ciudad: "Pereira, Colombia", lat: 4.8143, lng: -75.6946 },
  "57": { ciudad: "Bogotá, Colombia", lat: 4.711, lng: -74.0721 },
  "511": { ciudad: "Lima, Perú", lat: -12.0464, lng: -77.0428 },
  "5154": { ciudad: "Arequipa, Perú", lat: -16.409, lng: -71.5375 },
  "5144": { ciudad: "Trujillo, Perú", lat: -8.1116, lng: -79.0288 },
  "5174": { ciudad: "Chiclayo, Perú", lat: -6.7714, lng: -79.8409 },
  "5184": { ciudad: "Cusco, Perú", lat: -13.5319, lng: -71.9675 },
  "51": { ciudad: "Lima, Perú", lat: -12.0464, lng: -77.0428 },
  "593": { ciudad: "Quito, Ecuador", lat: -0.1807, lng: -78.4678 },
  "591": { ciudad: "La Paz, Bolivia", lat: -16.5, lng: -68.15 },
  "56": { ciudad: "Santiago, Chile", lat: -33.4489, lng: -70.6693 },
  "54": { ciudad: "Buenos Aires, Argentina", lat: -34.6037, lng: -58.3816 },
  "598": { ciudad: "Montevideo, Uruguay", lat: -34.9011, lng: -56.1645 },
  "595": { ciudad: "Asunción, Paraguay", lat: -25.2637, lng: -57.5759 },
  "55": { ciudad: "Brasilia, Brasil", lat: -15.7939, lng: -47.8828 },
  "592": { ciudad: "Georgetown, Guyana", lat: 6.8013, lng: -58.1551 },
  "597": { ciudad: "Paramaribo, Surinam", lat: 5.852, lng: -55.2038 }
};

function resolverUbicacionPorTelefono(telefonoRaw) {
  let digitos = String(telefonoRaw || "").replace(/\D/g, "");
  if (!digitos) return null;
  if (digitos.startsWith("00")) digitos = digitos.substring(2);

  const candidatos = [digitos];
  if (digitos.startsWith("521") && digitos.length > 3) candidatos.push("52" + digitos.substring(3));

  const empiezaConCodigoDePaisConocido = Object.keys(PREFIJOS_TELEFONO).some(function (p) {
    // "44" (Reino Unido): un número de 10 dígitos que empieza con 44 es local de México (Morelia, Querétaro, SLP), no del Reino Unido
    if (p === "44" && digitos.length === 10) return false;
    return p.length <= 3 && digitos.indexOf(p) === 0;
  });
  if (!empiezaConCodigoDePaisConocido && digitos.length === 10) {
    candidatos.push("52" + digitos, "1" + digitos);
  }

  for (let len = 6; len >= 1; len--) {
    for (let c = 0; c < candidatos.length; c++) {
      const prefijo = candidatos[c].substring(0, len);
      if (prefijo.length === len && PREFIJOS_TELEFONO[prefijo]) return PREFIJOS_TELEFONO[prefijo];
    }
  }
  return null;
}

function normalizarTextoCiudad_(s) {
  return String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}
let _indiceCiudadesCache_ = null;
function indiceCiudadesConocidas_() {
  if (_indiceCiudadesCache_) return _indiceCiudadesCache_;
  const idx = {};
  Object.keys(PREFIJOS_TELEFONO).forEach(k => {
    const v = PREFIJOS_TELEFONO[k];
    const nombre = normalizarTextoCiudad_(String(v.ciudad).split(",")[0].split("(")[0]);
    if (nombre && !idx[nombre]) idx[nombre] = { ciudad: v.ciudad, lat: v.lat, lng: v.lng };
  });
  _indiceCiudadesCache_ = idx;
  return idx;
}
function resolverCiudadManual_(texto) {
  if (!texto) return null;
  return indiceCiudadesConocidas_()[normalizarTextoCiudad_(texto)] || null;
}

function actualizarMapaMundo() {
  const sheet = ss_().getSheetByName(SHEET_MIEMBROS);
  if (!sheet) return { ok: false, error: "No existe la hoja 'Miembros'" };
  const values = sheet.getDataRange().getValues();
  const displayValues = sheet.getDataRange().getDisplayValues();
  const headers = values[0];
  const telIdx = headers.indexOf("telefono");
  const ciudadIdx = headers.indexOf("ciudadResuelta");
  const latIdx = headers.indexOf("lat");
  const lngIdx = headers.indexOf("lng");
  const ciudadManualIdx = headers.indexOf("ciudadManual");
  if (telIdx === -1) return { ok: false, error: "Falta la columna 'telefono' en la hoja Miembros" };
  if (ciudadIdx === -1 || latIdx === -1 || lngIdx === -1) {
    return { ok: false, error: "Faltan columnas en Miembros: agrega 'ciudadResuelta', 'lat' y 'lng' (encabezados exactos) antes de usar Mundo Peaches" };
  }

  const puntosUsados = {};
  const colCiudad = values.map(r => [r[ciudadIdx]]), colLat = values.map(r => [r[latIdx]]), colLng = values.map(r => [r[lngIdx]]);
  let actualizados = 0, revisados = 0, sinCiudadConocida = 0;

  for (let r = 1; r < values.length; r++) {
    const telefono = displayValues[r][telIdx];
    const ciudadManualTxt = ciudadManualIdx !== -1 ? displayValues[r][ciudadManualIdx] : "";
    if (!telefono && !ciudadManualTxt) continue;
    revisados++;
    let resuelto = ciudadManualTxt ? resolverCiudadManual_(ciudadManualTxt) : null;
    if (!resuelto && ciudadManualTxt) sinCiudadConocida++;
    if (!resuelto) resuelto = resolverUbicacionPorTelefono(telefono);
    if (!resuelto) continue;

    let lat = resuelto.lat, lng = resuelto.lng;
    const clave = lat.toFixed(3) + "," + lng.toFixed(3);
    const vecesUsado = puntosUsados[clave] || 0;
    if (vecesUsado > 0) {
      lat += (Math.random() - 0.5) * 0.1;
      lng += (Math.random() - 0.5) * 0.1;
    }
    puntosUsados[clave] = vecesUsado + 1;

    colCiudad[r][0] = resuelto.ciudad; colLat[r][0] = lat; colLng[r][0] = lng;
    actualizados++;
  }
  // PERF: 3 escrituras en total (antes 3 setValue por miembro).
  if (actualizados > 0) {
    sheet.getRange(2, ciudadIdx + 1, values.length - 1, 1).setValues(colCiudad.slice(1));
    sheet.getRange(2, latIdx + 1, values.length - 1, 1).setValues(colLat.slice(1));
    sheet.getRange(2, lngIdx + 1, values.length - 1, 1).setValues(colLng.slice(1));
  }
  return { ok: true, actualizados: actualizados, revisados: revisados, sinCiudadConocida: sinCiudadConocida };
}

// ============ ANUNCIOS AUTOMÁTICOS A DISCORD (Canto/Doblaje) ============
// ⚠️ ANTES DE USAR ESTO: agrega 1 columna nueva a la hoja "Actividades" con este nombre EXACTO
// de encabezado: anuncioDiscordEnviado. También hace falta configurar 2 Propiedades del Script
// nuevas con las URLs de los webhooks de cada canal: WEBHOOK_ANUNCIO_CANTO y
// WEBHOOK_ANUNCIO_DOBLAJE. Si "canto" no anuncia pero "doblaje" sí, lo primero a revisar es que
// WEBHOOK_ANUNCIO_CANTO exista y esté bien escrita en las Propiedades del Script.
function guardarActividadYAnunciar_(data, esEdicion) {
  const enviarDiscord = !!data.enviarDiscordAnuncio;
  delete data.enviarDiscordAnuncio;
  const resultadoGuardado = esEdicion
    ? updateRow(SHEET_ACTIVIDADES, "id", data.id, data)
    : appendRow(SHEET_ACTIVIDADES, data);
  let guardadoOk = false;
  try { guardadoOk = JSON.parse(resultadoGuardado.getContent()).ok === true; } catch (e) { /* si esto falla, guardadoOk queda false */ }
  if (!guardadoOk || !enviarDiscord) return resultadoGuardado;

  const envio = enviarAnuncioDiscord_(data);
  if (envio.ok) {
    try {
      updateRow(SHEET_ACTIVIDADES, "id", data.id, { anuncioDiscordEnviado: true });
      invalidarCacheSheets_([SHEET_ACTIVIDADES]);
    } catch (e) { /* no vuelve a fallar el guardado por esto */ }
  }
  return jsonResponse({ ok: true, discordEnviado: envio.ok, discordError: envio.ok ? "" : envio.error });
}

function resaltarIndicacionParaDiscord_(descripcion) {
  const texto = String(descripcion || "");
  return texto.replace(/(Indicaci[oó]n\s*:[^\n]*)/i, "> $1");
}

// FIX (429 / "error code: 1015" intermitente): ese error es de CLOUDFLARE (no de Discord),
// y aparece cuando la petición al webhook tarda/pesa más de lo normal o se hacen varias
// seguidas — cosa que se volvió más común al agregar la descarga+re-subida del PDF. Antes,
// una sola respuesta no-200 hacía fallar todo el anuncio. Ahora:
//   1) Si Discord/Cloudflare responde 429 (o 502/503/504), se reintenta con espera en vez de
//      rendirse al toque (postAWebhookConReintentos_).
//   2) Si aun así no se puede mandar CON los adjuntos, se reintenta el mismo mensaje SIN
//      adjuntos: mismo embed, pero mostrando la imagen por su URL directa (en vez de
//      "attachment://", que solo sirve si el archivo va en esa misma petición) y con los
//      links de texto (Script/Letra, Formulario, etc.) que ya iban como respaldo. Así el
//      anuncio prácticamente siempre sale, aunque sea sin los archivos adjuntos.
function enviarAnuncioDiscord_(a) {
  try {
    const categoria = String(a.categoria || "").toLowerCase().trim();
    let claveWebhook;
    if (categoria === "canto") claveWebhook = "WEBHOOK_ANUNCIO_CANTO";
    else if (categoria === "doblaje") claveWebhook = "WEBHOOK_ANUNCIO_DOBLAJE";
    else return { ok: false, error: "Categoría desconocida ('" + a.categoria + "'), no se sabe a qué canal mandarlo." };

    const webhookUrl = PropertiesService.getScriptProperties().getProperty(claveWebhook);
    if (!webhookUrl) return { ok: false, error: "Falta configurar " + claveWebhook + " en las Propiedades del Script." };

    const paginaOficial = obtenerEnlace("CFG_PAGINA_OFICIAL_LINK");
    // FIX (fecha -1 día): ya no se pasa el valor por new Date()+formatDate (eso corría la
    // fecha un día para atrás con strings tipo "yyyy-MM-dd"). Ahora se arma el texto directo
    // desde año/mes/día, sin ninguna conversión de zona horaria de por medio.
    const fmtFecha = function (v) {
      if (!v) return "Por definir";
      const ymd = extraerYMD_(v);
      return ymd ? formatearYMD_(ymd) : String(v);
    };

    const campos = [
      { name: "📅 Fecha de envío", value: fmtFecha(a.fechaInicio), inline: true },
      { name: "🏁 Fecha de entrega", value: fmtFecha(a.fechaFin), inline: true }
    ];
    if (paginaOficial) campos.push({ name: "🌐 Página Oficial", value: paginaOficial, inline: false });
    if (a.linkForms) campos.push({ name: "📋 Formulario de entrega", value: a.linkForms, inline: false });
    // Link de respaldo del script/letra, por si no se puede adjuntar el PDF (descarga fallida,
    // pasa del límite de tamaño, o el envío con adjuntos sigue fallando tras reintentar).
    if (a.linkScript) campos.push({ name: "📄 Script / Letra", value: a.linkScript, inline: false });

    // Embed base SIN campo "image" todavía: se arma aparte para cada intento (con adjuntos usa
    // "attachment://...", sin adjuntos usa la URL directa), porque "attachment://" solo es
    // válido si el archivo de verdad viaja en esa misma petición.
    const embedBase = {
      title: String(a.titulo || "Nueva actividad").slice(0, 250),
      description: resaltarIndicacionParaDiscord_(a.descripcion).slice(0, 4000),
      color: categoria === "canto" ? 0xB300FE : 0xFF006C,
      fields: campos
    };

    // Todos los archivos (imagen + PDF, si existen) se acumulan acá y se mandan JUNTOS en el
    // mismo request multipart, así llegan en el MISMO mensaje que el embed, no en uno aparte.
    const archivosAdjuntos = {};
    let indiceArchivo = 0;
    let nombreArchivoImagen = null;

    // PERF: imagen y PDF se descargan EN PARALELO (fetchAll) en vez de uno tras otro. Si fetchAll falla, se cae a uno por uno.
    const reqs = [], tipos = [];
    if (a.imagenUrl) { reqs.push({ url: a.imagenUrl, muteHttpExceptions: true }); tipos.push("img"); }
    if (a.linkScript) { reqs.push({ url: a.linkScript, muteHttpExceptions: true }); tipos.push("pdf"); }
    let resps = [];
    try { resps = reqs.length ? UrlFetchApp.fetchAll(reqs) : []; }
    catch (eAll) { resps = reqs.map(rq => { try { return UrlFetchApp.fetch(rq.url, rq); } catch (e1) { return null; } }); }

    let blobImagen = null;
    const iImg = tipos.indexOf("img");
    if (iImg > -1 && resps[iImg] && resps[iImg].getResponseCode() === 200) {
      try {
        blobImagen = resps[iImg].getBlob();
        nombreArchivoImagen = "imagen.jpg";
        const ct = (blobImagen.getContentType() || "").toLowerCase();
        if (ct.indexOf("png") > -1) nombreArchivoImagen = "imagen.png";
        else if (ct.indexOf("webp") > -1) nombreArchivoImagen = "imagen.webp";
        else if (ct.indexOf("gif") > -1) nombreArchivoImagen = "imagen.gif";
        blobImagen.setName(nombreArchivoImagen);
        archivosAdjuntos["files[" + indiceArchivo + "]"] = blobImagen;
        indiceArchivo++;
      } catch (e) { blobImagen = null; nombreArchivoImagen = null; }
    }

    // El PDF (subido antes a GitHub por uploadScript) se re-sube como archivo real del mensaje. Si no se puede (link no
    // descargable, o pasaría el límite de 8MB de Discord) queda solo el link de respaldo del embed.
    const iPdf = tipos.indexOf("pdf");
    if (iPdf > -1 && resps[iPdf] && resps[iPdf].getResponseCode() === 200) {
      try {
        const blobScript = resps[iPdf].getBlob();
        const LIMITE_BYTES = 7.5 * 1024 * 1024;
        let pesoImagen = 0;
        try { pesoImagen = blobImagen ? blobImagen.getBytes().length : 0; } catch (eSize) { /* se asume 0 */ }
        if (pesoImagen + blobScript.getBytes().length <= LIMITE_BYTES) {
          let nombreScript = "Script.pdf";
          try {
            const partesLink = String(a.linkScript).split("/");
            const ultimaParte = decodeURIComponent(partesLink[partesLink.length - 1] || "");
            if (/\.pdf$/i.test(ultimaParte)) nombreScript = ultimaParte;
          } catch (e2) { /* nombre por defecto */ }
          blobScript.setName(nombreScript);
          archivosAdjuntos["files[" + indiceArchivo + "]"] = blobScript;
          indiceArchivo++;
        }
      } catch (e) { /* se manda sin el adjunto */ }
    }

    const urlConWait = webhookUrl + (webhookUrl.indexOf("?") > -1 ? "&" : "?") + "wait=true";

    // Intento 1: con adjuntos (si logramos descargar imagen y/o PDF).
    if (indiceArchivo > 0) {
      const embedConAdjuntos = JSON.parse(JSON.stringify(embedBase));
      if (nombreArchivoImagen) embedConAdjuntos.image = { url: "attachment://" + nombreArchivoImagen };
      const payloadConAdjuntos = { content: "@everyone", allowed_mentions: { parse: ["everyone"] }, embeds: [embedConAdjuntos] };

      const intento1 = postAWebhookConReintentos_(urlConWait, {
        payload: Object.assign({ payload_json: JSON.stringify(payloadConAdjuntos) }, archivosAdjuntos)
      });
      if (intento1.ok) return { ok: true };
      Logger.log("Discord: falló el envío con adjuntos tras reintentar (" + intento1.error + "). Reintentando solo con embed + links.");
    }

    // Intento 2 (o único, si no había archivos que adjuntar): sin adjuntos. La imagen se
    // muestra por su URL directa y el resto de archivos quedan solo como link de texto (ya
    // agregado arriba en "campos"), así el anuncio igual llega con toda la info.
    const embedSinAdjuntos = JSON.parse(JSON.stringify(embedBase));
    if (a.imagenUrl) embedSinAdjuntos.image = { url: a.imagenUrl };
    const payloadSinAdjuntos = { content: "@everyone", allowed_mentions: { parse: ["everyone"] }, embeds: [embedSinAdjuntos] };

    const intento2 = postAWebhookConReintentos_(urlConWait, {
      contentType: "application/json",
      payload: JSON.stringify(payloadSinAdjuntos)
    });
    if (intento2.ok) return { ok: true };
    return { ok: false, error: intento2.error };
  } catch (e) {
    return { ok: false, error: "Error inesperado mandando el anuncio: " + (e && e.message ? e.message : String(e)) };
  }
}

// Manda una petición a un webhook de Discord reintentando cuando la respuesta es un 429 (rate
// limit real de Discord, que trae "retry_after" en JSON) o el 429 "error code: 1015" de
// Cloudflare (texto plano, sin JSON, que aparece cuando el mismo IP de Apps Script hace
// varias peticiones seguidas a Discord). También reintenta en 502/503/504 (caídas cortas).
// Cualquier otro código (400, 404, etc.) es un error real de la petición y no vale la pena
// reintentar. opcionesBase debe traer "payload" y, si aplica, "contentType".
function postAWebhookConReintentos_(url, opcionesBase) {
  const INTENTOS = 3;
  let ultimoError = "Sin detalle";
  for (let i = 0; i < INTENTOS; i++) {
    const opciones = Object.assign({ method: "post", muteHttpExceptions: true }, opcionesBase);
    let res;
    try {
      res = UrlFetchApp.fetch(url, opciones);
    } catch (e) {
      ultimoError = "Error de red: " + (e && e.message ? e.message : String(e));
      if (i < INTENTOS - 1) Utilities.sleep(1500 * (i + 1));
      continue;
    }
    const codigo = res.getResponseCode();
    if (codigo === 200 || codigo === 204) return { ok: true };

    const texto = res.getContentText().slice(0, 300);
    ultimoError = "Discord respondió " + codigo + ": " + texto;

    if (codigo === 429 || codigo === 502 || codigo === 503 || codigo === 504) {
      let esperaMs = 1500 * (i + 1); // 1.5s, 3s, 4.5s por defecto
      try {
        const cuerpo = JSON.parse(texto);
        if (cuerpo && cuerpo.retry_after) esperaMs = Math.ceil(Number(cuerpo.retry_after) * 1000) + 200;
      } catch (eJson) { /* el 1015 de Cloudflare viene en texto plano, no JSON: usamos el backoff por defecto */ }
      if (i < INTENTOS - 1) { Utilities.sleep(esperaMs); continue; }
    }
    break; // error no reintentable (o se acabaron los intentos)
  }
  return { ok: false, error: ultimoError };
}

// ============ WEBHOOKS Y DISPARADORES AUTOMÁTICOS ============
function instalarTriggers() {
  ScriptApp.getProjectTriggers().forEach(t => {
    const fn = t.getHandlerFunction();
    if (fn === "avisoCumpleanos" || fn === "avisoRecordatorios" || fn === "actualizarFotosAutomatico") ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger("avisoCumpleanos").timeBased().everyDays(1).atHour(21).create();
  ScriptApp.newTrigger("avisoRecordatorios").timeBased().everyDays(1).atHour(9).create();
  ScriptApp.newTrigger("actualizarFotosAutomatico").timeBased().everyDays(7).atHour(4).create();
}
// OPCIONAL (ejecutar a mano UNA vez): crea un disparador cada 5 min que toca el script para reducir los arranques en frío
// de Apps Script (la primera petición tras un rato sin uso, que puede tardar varios segundos). El beneficio no está
// garantizado por Google; si no notas diferencia, borra el disparador "calentar_" desde el panel de Disparadores.
function calentar_() { SpreadsheetApp.getActiveSpreadsheet().getName(); CacheService.getScriptCache().get("calentar"); }
function instalarCalentamiento() {
  ScriptApp.getProjectTriggers().forEach(t => { if (t.getHandlerFunction() === "calentar_") ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger("calentar_").timeBased().everyMinutes(5).create();
  Logger.log("Disparador de calentamiento creado (cada 5 min).");
}
function actualizarFotosAutomatico() { actualizarTodasLasFotos(); }

// FIX (fechas corridas -1 día): antes esto pasaba fechas string tipo "yyyy-MM-dd" por
// new Date(...) (interpretado como medianoche UTC) y luego las reformateaba en ZONA_CR
// (UTC-6), lo que las corría un día para atrás. Ahora se extraen año/mes/día como texto,
// sin pasar NUNCA por new Date()/UTC de por medio, así no hay corrimiento posible.
function extraerYMD_(valor) {
  if (!valor) return null;
  if (Object.prototype.toString.call(valor) === "[object Date]" && !isNaN(valor)) {
    return {
      anio: Number(Utilities.formatDate(valor, ZONA_CR, "yyyy")),
      mes: Number(Utilities.formatDate(valor, ZONA_CR, "M")),
      dia: Number(Utilities.formatDate(valor, ZONA_CR, "d"))
    };
  }
  const s = String(valor).trim();
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/); // yyyy-MM-dd (input type="date")
  if (m) return { anio: +m[1], mes: +m[2], dia: +m[3] };
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);    // dd/MM/yyyy
  if (m) return { anio: +m[3], mes: +m[2], dia: +m[1] };
  return null;
}
function extraerDiaMes(valor) {
  const ymd = extraerYMD_(valor);
  return ymd ? { dia: ymd.dia, mes: ymd.mes } : null;
}
// Días de diferencia entre dos fechas, comparando SOLO año/mes/día (sin horas ni zonas).
// Al construir ambos lados con Date.UTC() de la misma forma, la resta da el número exacto
// de días de calendario sin importar en qué zona horaria corra el servidor.
function diferenciaDias_(ymdDesde, ymdHasta) {
  const a = Date.UTC(ymdDesde.anio, ymdDesde.mes - 1, ymdDesde.dia);
  const b = Date.UTC(ymdHasta.anio, ymdHasta.mes - 1, ymdHasta.dia);
  return Math.round((b - a) / (1000 * 60 * 60 * 24));
}
function formatearYMD_(ymd) {
  if (!ymd) return null;
  const pad = n => String(n).padStart(2, "0");
  return pad(ymd.dia) + "/" + pad(ymd.mes) + "/" + ymd.anio;
}
// AJUSTE FIJO (+24 h): los avisos salían 24 horas antes de lo real. En vez de seguir corrigiendo la lectura de la fecha,
// a TODA fecha que se compara para un aviso (cumpleaños y fin de actividad) se le suman AJUSTE_AVISOS_HORAS. Si algún día
// el aviso queda un día tarde, ponelo en 0; si queda un día temprano, en 24.
const AJUSTE_AVISOS_HORAS = 24;
function sumarHorasYMD_(ymd, horas) {
  const d = new Date(Date.UTC(ymd.anio, ymd.mes - 1, ymd.dia) + horas * 3600000);
  return { anio: d.getUTCFullYear(), mes: d.getUTCMonth() + 1, dia: d.getUTCDate() };
}
// Solo hay aviso de cumpleaños de quienes están en la hoja Miembros: quien está en El Bote no se lee acá, así que nunca dispara.
function avisoCumpleanos() {
  const webhook = PropertiesService.getScriptProperties().getProperty("WEBHOOK_CUMPLEANOS");
  if (!webhook) return;
  const manana = new Date(); manana.setDate(manana.getDate() + 1);
  const diaManana = Number(Utilities.formatDate(manana, ZONA_CR, "d"));
  const mesManana = Number(Utilities.formatDate(manana, ZONA_CR, "M"));
  sheetToObjectsSinCache_(SHEET_MIEMBROS).forEach(m => {
    const dm = extraerDiaMes(m.cumpleanos);
    if (!dm) return;
    const aj = sumarHorasYMD_({ anio: 2024, mes: dm.mes, dia: dm.dia }, AJUSTE_AVISOS_HORAS); // 2024 = año bisiesto, para no romper el 29/feb
    if (aj.dia === diaManana && aj.mes === mesManana) enviarWebhook(webhook, mensajeCumple(m.nombre));
  });
}
function mensajeCumple(nombre) {
  const primerNombre = String(nombre || "").trim().split(" ")[0];
  return "🎉 **MAÑANA ES EL CUM DE " + nombre + "**\n¡FELIZ " + primerNombre.toUpperCase() + " FEST! 🎂🎉\n¡AVISEN PARA FELICITARLE MAÑANA! 🗣️🔥";
}
function testCumpleanos() {
  const webhook = PropertiesService.getScriptProperties().getProperty("WEBHOOK_CUMPLEANOS");
  if (!webhook) return jsonResponse({ ok: false, error: "Falta configurar WEBHOOK_CUMPLEANOS" });
  enviarWebhook(webhook, "🔔 *(Mensaje de prueba)*\n" + mensajeCumple("Miembro de Ejemplo"));
  return jsonResponse({ ok: true });
}

function testSeguridad() {
  const webhook = PropertiesService.getScriptProperties().getProperty("WEBHOOK_SEGURIDAD");
  if (!webhook) return jsonResponse({ ok: false, error: "Falta configurar WEBHOOK_SEGURIDAD" });
  enviarWebhook(webhook, "🔒 *(Mensaje de prueba)* Esta es una alerta de seguridad de prueba, todo en orden 👍");
  return jsonResponse({ ok: true });
}

function mensajeRecordatorio(titulo, dias) {
  let segundaLinea;
  if (dias <= 0) segundaLinea = "¡HOY se entrega la actividad **" + titulo + "**!";
  else if (dias === 1) segundaLinea = "Mañana se entrega la actividad **" + titulo + "**";
  else segundaLinea = "En " + dias + " días se entrega la actividad **" + titulo + "**";
  return "Hola, graben 🥰\n" + segundaLinea;
}
function avisoRecordatorios() {
  const webhook = PropertiesService.getScriptProperties().getProperty("WEBHOOK_RECORDATORIOS");
  if (!webhook) return;
  const hoyYMD = extraerYMD_(new Date());
  sheetToObjectsSinCache_(SHEET_ACTIVIDADES).forEach(a => {
    if (!a.fechaFin) return;
    const finYMD0 = extraerYMD_(a.fechaFin);
    if (!finYMD0) return;
    const finYMD = sumarHorasYMD_(finYMD0, AJUSTE_AVISOS_HORAS); // +24 h (ver AJUSTE_AVISOS_HORAS)
    const dias = diferenciaDias_(hoyYMD, finYMD);
    // Un solo aviso por actividad: el día que se entrega (antes avisaba a 7, 3 y 1 día).
    if (dias === 0) enviarWebhook(webhook, mensajeRecordatorio(a.titulo, 0));
  });
}
function testRecordatorio(idActividad) {
  const webhook = PropertiesService.getScriptProperties().getProperty("WEBHOOK_RECORDATORIOS");
  if (!webhook) return jsonResponse({ ok: false, error: "Falta configurar WEBHOOK_RECORDATORIOS" });
  const act = sheetToObjects(SHEET_ACTIVIDADES).find(a => String(a.id) === String(idActividad));
  if (!act) return jsonResponse({ ok: false, error: "Actividad no encontrada" });
  const hoyYMD = extraerYMD_(new Date());
  let dias = 0;
  if (act.fechaFin) {
    const finYMD0 = extraerYMD_(act.fechaFin);
    if (finYMD0) dias = Math.max(0, diferenciaDias_(hoyYMD, sumarHorasYMD_(finYMD0, AJUSTE_AVISOS_HORAS)));
  }
  enviarWebhook(webhook, "🔔 *(Mensaje de prueba)*\n" + mensajeRecordatorio(act.titulo, dias));
  return jsonResponse({ ok: true });
}
// sinMenciones: para texto escrito por el público o miembros (no puede avisar a @everyone, @here ni roles).
function enviarWebhook(url, contenido, sinMenciones) {
  const datos = { content: contenido };
  if (sinMenciones) datos.allowed_mentions = { parse: [] };
  UrlFetchApp.fetch(url, { method: "post", contentType: "application/json", payload: JSON.stringify(datos), muteHttpExceptions: true });
}

const ZONA_CR = "America/Costa_Rica";

// ============ UTILIDAD ============
function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// ============ JOINS (visor de scripts) ============
// Una fila por join, legible para Staff. "Borrar" solo cambia Estado a "borrado" (nunca elimina la fila).
// La columna Datos es la que usa la app: no editarla.
const SHEET_JOINS = "Joins";
const ENC_JOINS = ["Actividad", "Usuario Smule", "Nombre", "Join", "Volumen", "Líneas", "Páginas", "Estado", "Actualizado", "PDF", "Usuario", "ID", "Datos"];
function hojaJoins_() {
  let h = ss_().getSheetByName(SHEET_JOINS);
  if (!h) {
    h = ss_().insertSheet(SHEET_JOINS);
    h.getRange(1, 1, 1, ENC_JOINS.length).setValues([ENC_JOINS]).setFontWeight("bold");
    h.setFrozenRows(1);
  }
  return h;
}
function normJoin_(s) { return String(s || "").normalize("NFD").replace(/[^a-z0-9]/gi, "").toLowerCase(); }
function textoJoin_(v, max) {
  const t = String(v == null ? "" : v).slice(0, max);
  return /^[=+]/.test(t) ? "'" + t : t; // que nada se interprete como fórmula
}
function leerJoins_(body) {
  const datos = hojaJoins_().getDataRange().getValues().slice(1);
  const joins = [];
  datos.forEach(f => {
    if (String(f[9]) !== String(body.pdf) || String(f[10]) !== String(body.usuario)) return;
    try { joins.push(Object.assign(JSON.parse(f[12]), { del: f[7] === "borrado" })); } catch (e) {}
  });
  return { ok: true, joins: joins };
}
function guardarJoins_(body) {
  const lista = Array.isArray(body.joins) ? body.joins.slice(0, 50) : [];
  const usuario = normJoin_(body.usuario), pdf = String(body.pdf || "").slice(0, 80);
  const m = ss_().getSheetByName(SHEET_MIEMBROS).getDataRange().getValues();
  const iS = m[0].indexOf("usuarioSmule"), iN = m[0].indexOf("nombre");
  const miembro = m.slice(1).find(f => normJoin_(f[iS] || f[iN]) === usuario);
  if (!pdf || !usuario || !miembro) return { ok: false, error: "Miembro o PDF no válido" };
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const h = hojaJoins_();
    const ids = h.getDataRange().getValues().map(f => f[9] + "|" + f[10] + "|" + f[11]);
    lista.forEach(j => {
      const id = String(j.id || "").slice(0, 80);
      if (!id || !Array.isArray(j.l)) return;
      const limpio = { id: id, n: Number(j.n) || 1, vol: String(j.vol || "").slice(0, 12), l: j.l.slice(0, 200).map(x => String(x).slice(0, 20)),
        t: String(j.t || "").slice(0, 1500), c: Array.isArray(j.c) ? j.c.slice(0, 3).map(Number) : null, a: (Array.isArray(j.a) ? j.a : []).slice(0, 40).map(a => ({ pag: Number(a.pag) || 1, x: Number(a.x) || 0, y: Number(a.y) || 0, txt: String(a.txt || "").slice(0, 30) })), mv: Number(j.mv) || 0, pag: Number(j.pag) || 1, pags: String(j.pags || j.pag || 1).slice(0, 60) };
      let fila = ids.indexOf(pdf + "|" + usuario + "|" + id) + 1;
      if (!fila) { fila = h.getLastRow() + 1; ids[fila - 1] = pdf + "|" + usuario + "|" + id; }
      const rango = h.getRange(fila, 1, 1, ENC_JOINS.length);
      rango.setNumberFormat("@");
      rango.setValues([[textoJoin_(body.actividad, 120), textoJoin_(miembro[iS], 80), textoJoin_(miembro[iN], 80), limpio.n, textoJoin_(limpio.vol, 12),
        textoJoin_(limpio.t, 1500), limpio.pags, j.del ? "borrado" : "activo",
        Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd HH:mm"), pdf, usuario, id, JSON.stringify(limpio)]]);
    });
  } finally { lock.releaseLock(); }
  return { ok: true };
}

// ============ PRÓXIMAS ACTIVIDADES (secretas, solo Staff) ============
function hojaProximas_() {
  let h = ss_().getSheetByName("Proximas actividades");
  if (!h) {
    h = ss_().insertSheet("Proximas actividades");
    h.getRange("A:D").setNumberFormat("@");
    h.appendRow(["id", "titulo", "publicarEn", "datos"]);
  }
  return h;
}
function leerProximas_() {
  return hojaProximas_().getDataRange().getValues().slice(1).map((f, i) => {
    let d = {}; try { d = JSON.parse(f[3]); } catch (e) {}
    return { fila: i + 2, id: String(f[0]), publicarEn: String(f[2]), datos: d };
  }).filter(x => x.id);
}
function proximas_(body) {
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    if (body.op === "listar") return { ok: true, items: leerProximas_().map(x => Object.assign({}, x.datos, { id: x.id, publicarEn: x.publicarEn })) };
    const x = leerProximas_().filter(y => y.id === String(body.id))[0];
    if (body.op === "guardar") {
      const d = Object.assign(x ? x.datos : {}, body.data);
      d.id = x ? x.id : "ACT-" + Date.now();
      const fila = [d.id, d.titulo || "", body.publicarEn || "", JSON.stringify(d)];
      const h = hojaProximas_();
      h.getRange(x ? x.fila : h.getLastRow() + 1, 1, 1, 4).setNumberFormat("@").setValues([fila]);
      return { ok: true, id: d.id };
    }
    if (!x) return { ok: false, error: "Ya no está en Próximas actividades (quizá ya se publicó)" };
    if (body.op === "borrar") { hojaProximas_().deleteRow(x.fila); return { ok: true }; }
    if (body.op === "publicar") return publicarProxima_(x);
    return { ok: false, error: "Operación desconocida" };
  } finally { lock.releaseLock(); }
}
function publicarProxima_(x) {
  const yaEsta = sheetToObjectsSinCache_(SHEET_ACTIVIDADES).some(a => String(a.id) === x.id);
  if (!yaEsta) {
    const r = JSON.parse(guardarActividadYAnunciar_(Object.assign({}, x.datos, { id: x.id }), false).getContent());
    if (!r.ok) return r;
  }
  hojaProximas_().deleteRow(x.fila);
  invalidarCacheSheets_([SHEET_ACTIVIDADES]);
  return { ok: true };
}
function publicarProgramadas() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) return;
  try {
    const ahora = Date.now();
    leerProximas_().filter(x => x.publicarEn && new Date(x.publicarEn + ":00-06:00").getTime() <= ahora)
      .reverse().forEach(publicarProxima_); // de abajo hacia arriba: borrar no mueve las pendientes
  } finally { lock.releaseLock(); }
}
// Ejecutar UNA vez desde el editor de Apps Script.
function instalarPublicacionProgramada() {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === "publicarProgramadas").forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger("publicarProgramadas").timeBased().everyMinutes(1).create();
  hojaProximas_();
}
