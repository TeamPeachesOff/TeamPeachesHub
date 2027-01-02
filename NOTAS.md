# v7.31: repaso de las portadas y anti-spoilers (sobre v7.30)

## Corregido
- Las portadas de fase sonaban la primera vez (`portada-fase-suiza`, `portada-llave`). Ahora salen en silencio.
  «Ver presentación», el sorteo y el resto de sonidos quedan como en v7.30.
- En teléfono acostado, «Continuar» quedaba cortado en la portada suiza (780x390, 844x390, 667x375).
- Versiones: `portada.js?v=731`, `ronda1.js?v=731`, `sw.js` v7.31.

## Revisado en v7.30 y cumple (staff y miembro, torneo de prueba)
Portada al entrar y al volver a entrar; portada al tocar Suiza y Llave; «Continuar» lleva a donde va el torneo;
bolita Llave; cartas no reveladas con dorso; no apareció ningún título secreto en la vista, el Cronograma ni en
`alt`/`title`; Cronograma y «Ver presentación» se pueden tocar (390x844, 360x640, 780x390, 1920x1080). 10 tests pasan.

## Pendiente (no cambiado)
- La llave en teléfono acostado (780x390) sale amontonada: nombres encimados y «Final» sobre la línea de fases.
  Ya pasaba en 7.28.
- El menú de staff (Actividades secretas y asignación de temas) sí muestra los títulos secretos: no abrirlo en transmisión.
- La regla de v7.30 «cada sonido una vez por torneo» difiere de la tarea («solo suena con Ver presentación»): se dejó.

## No probado
Teléfono físico, iPhone/Safari, servidor y datos reales, y escuchar el audio (solo se registró qué se reproducía).
