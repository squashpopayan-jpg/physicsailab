# Torneos Squash Popayán · v15

Archivo final: `dist/torneos-squash-popayan-v15.html` (copia en el Escritorio).
Usa la misma base de Firebase que la v14 (`torneo_v12`): el torneo que ya está en línea se conserva.

## Accesos
- **Administrador:** PIN `Anto` (no distingue mayúsculas). Tras 5 intentos fallidos se bloquea 30 s.
- **Jueces:** código `juez2026` por defecto. El admin lo ve en «Jugadores» y lo cambia en ⚙ Config
  (botón 🎲 genera uno aleatorio, o puede desactivar el acceso de jueces). Al cambiarlo, los jueces
  conectados pierden el acceso al instante. El juez escribe su nombre y queda registrado en cada partido.
- La sesión de admin/juez se recuerda en el dispositivo (recargar la página no saca al juez).

## Fallos corregidos de la v14
- El marcador en vivo solo se guardaba al pulsar «Guardar»: «← Volver», recargar o un celular apagado
  perdían el partido. Ahora se guarda punto a punto y se retoma exacto.
- Playoffs: los datos del cuadro estaban duplicados; cerrar una llave podía borrar el marcador en juego
  de otra, y corregir un resultado dejaba ganadores imposibles en la ronda siguiente. Ahora hay una sola
  fuente de verdad y las rondas dependientes se reinician (con aviso).
- Cada acción del admin reescribía el torneo completo y podía pisar lo que guardaba un juez.
  Ahora solo se envían las rutas que cambiaron.
- Cada actualización remota hacía saltar la pantalla arriba y borraba lo escrito en formularios.
- «🟢 EN VIVO» aparecía siempre, aun sin conexión.
- Siembra: los sembrados 1 y 2 podían cruzarse en semifinal. Ahora siembra estándar y se evita repetir
  rival de grupo en la primera ronda.
- Se aceptaban marcadores imposibles (13-10). Se podían crear grupos de 1 jugador (bloqueaba los playoffs).
- `confirm()` del navegador (bloqueado en algunos navegadores integrados) → confirmaciones dentro de la app.
- IDs de jugador por milisegundo (podían repetirse) y nombres duplicados.

## Novedades
- Bloqueo por partido: si otro juez lo está llevando, se ve en vivo en solo lectura (con «Tomar control»).
  Si alguien modifica el partido desde otro dispositivo, el juez elige qué versión conservar.
- Modo sin conexión: los puntos quedan en cola y se envían al reconectar (indicador en pantalla).
- Doble toque accidental ignorado, pantalla siempre encendida al arbitrar, vibración, atajos de teclado
  (1/2 punto, L let, Retroceso deshacer), «Corregir sacador», W.O. con confirmación (conserva games jugados).
- Clasificación con desempate oficial: enfrentamiento directo entre 2; mini-tabla entre 3 o más.
- Formato «Eliminación directa» (sembrado por nivel), playoffs programados con hora y cancha.
- Horarios: duración por partido y descanso mínimo configurables; evita cruces de cancha y de jugadores
  inscritos en dos categorías; «Recalcular desde ahora»; editar hora/cancha de un partido (con aviso
  de choques y opción de fijarlo).
- Jugadores: crear evento con enlace compartible para inscripción en línea (nombre y nivel 1–10 con guía explicativa de cada rango) y sincronización automática con la lista de inscritos, manteniendo el registro manual y por lista.
- Jugadores: agregar lista pegada, corregir nombre (se propaga a partidos), cambiar nivel, retirar
  jugador (W.O. automático en sus pendientes), «Deshacer grupos» conservando inscritos.
- Categorías: añadir (hasta 8) y eliminar vacías. Puntos por game 11 o 15.
- Modalidad «1 solo game» (además de mejor de 3 y mejor de 5), a 11 o 15 puntos. Los partidos ya
  jugados o en curso conservan su modalidad: se puede jugar la fase de grupos a 1 game y cambiar a
  mejor de 3 antes de los playoffs.
- Pantalla del marcador: el tablero ya no se aplasta cuando falta espacio (la pantalla se desplaza).
- PDF de cronograma y de resultados rediseñados: logo Manu Squash nítido (en `src/logo-pdf.txt`),
  franjas y rellenos con los colores de la marca y de cada categoría, letra más grande, siempre
  texto negro sobre fondo blanco, cuadro de campeón y «Página X de N».
- Respaldo: descargar/importar JSON y copias automáticas antes de cada acción importante.
- Vista General con «En juego ahora», buscador de jugador y filtros (sin perder foco del teclado). Campeón y subcampeón en Playoffs.
- Fluidez de teclado (v15.2): habilitada entrada nativa Android/IME en el APK (`captureInput: false`), preservación del foco en búsquedas y bloqueo de re-renderizados remotos mientras se escribe.
- Mejoras v16.0: múltiples eventos simultáneos, rol de Dueño permanente + Creadores de evento delegados (revocables), buscador por jugador en eventos/partidos, WhatsApp opcional y cuadro individual (texto + imagen PNG), foto grupal y pre-partido con exportación de marcador estilo PSA Oficial y logo Manu Squash, y cierre por falta de tiempo (sin sumar puntos) para generar playoffs y PDF final.
- Mejoras v16.1: botón directo «👤 Mi Cuadro» para espectadores con buscador y descarga PNG en 1 toque, recuerdo automático del jugador inscrito en el dispositivo con aviso en vivo al publicarse los horarios, panel de «💬 Envíos WA» para el organizador (filtros, estado ✓ Enviado persistente y edición rápida de número) y ajustes móviles (toasts arriba sin tapar botones y modales adaptados a pantalla).
- Mejoras v16.2: botón «🏁 Finalizar evento» que bloquea todo el torneo en modo solo lectura (sin permitir cambios de jugadores, horarios, fotos ni marcadores), cierra cualquier pendiente como No jugado (0 pts), genera el modal de «Resumen final del evento» con estadísticas totales, campeones, posiciones, partidos y exportación completa en PDF y WhatsApp (reapertura protegida solo para el Dueño).
- PDF de cronograma (incluye playoffs) y nuevo PDF de clasificación, resultados y resumen final.

## Pruebas
- `node torneos/test/logic.test.js` → 26 pruebas de lógica (marcador, cuadros, horarios, desempates,
  migración de datos v14, escrituras mínimas, eventos, WhatsApp, perfil de jugador, cierre definitivo, resumen y permisos de creadores).
- `python torneos/serve.py 8797` + `test/app-test.html` → la app con Firebase simulado (varios dispositivos,
  modo sin conexión). `test/v14-test.html` es la v14 original contra el simulador, para probar la migración.
- `python torneos/build.py` regenera `dist/` y `test/app-test.html` desde `src/torneos.html`.
