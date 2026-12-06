# Intelligence Studio 2.0 RC9 — Matriz de aceptación

- Windows/Linux: `python check.py`, incluye instalador con manifiesto y exclusión de archivos extra, validación de endpoints, parsers, orquestación, auditoría y regresión del simulador.
- Chromium web: navegación por secciones y conservación del borrador, evidencia, importación/exportación, persistencia, móvil y funcionamiento offline.
- Actualización PWA: identidad del worker anterior/pendiente/activo y cabecera de versión de la respuesta, hashes, retirada de caché anterior y recuperación de proyecto offline.
- Chromium Desktop: parsers reales sin ejecución, gateway y transporte Ollama con fixtures; no hay inferencia ni facturación real.
- Resultados verificables en Actions; Poppler es opcional, contabilizar omisiones. Los criterios manuales de ACCEPTANCE.md siguen pendientes.

# RC18 — Alcance de aceptación automatizada

- Prueba adversarial de restauración en motor, Studio, demo y proyectos.
- Seis escenarios durante 240 turnos, continuidad determinista, informes y exportaciones; pruebas prolongadas con 100, 500 y 1.000 agentes. El benchmark excluye renderizado y LLM.
- Chromium web nativo: proyectos, búsqueda, mapa, informes, asistente, persistencia y offline. Nueva prueba específica de actualización PWA y conservación de datos y cachés ajenas.
- Chromium Desktop nativo: integración con API y demo. Ollama proxy con servicio simulado y rechazo de redirección; PDF real cuando Poppler está instalado.
- Las ejecuciones y mediciones verificables se encuentran en [GitHub Actions](https://github.com/ivan7800/SWARM-404-ENGINE/actions). No se sustituyen por resultados inventados.
- No se certifican equipos físicos, Ollama real, Three.js real, traducción integral ni seguridad externa. Los resultados históricos siguientes se refieren a sus respectivas versiones.

## Historial RC11

# RC11 — Informe de verificación

- `python check.py`: 19/19 scripts (14 suites JS, 4 scripts Python de instalación/API/recuperación/proxy, 1 compilación web). Se ejecutaron las pruebas de RC10 y nuevas pruebas de seis plantillas, creación determinista de 1.000 agentes e integridad de dependencias del artefacto estático.
- `test-web-offline.py`: Chromium con módulos blob, almacenamiento simulado y captura de todas las solicitudes fetch. Pasó: modo web, botones de servidor desactivados, creación de 35 agentes, plantilla espacial, avance, investigación, chat heurístico, memoria léxica, guardado/carga en memoria, demo, vista de 390 px y cero solicitudes fetch. No prueba la persistencia nativa ni el service worker.
- `test-web-browser.py`: ejecución local bloqueada antes de cargar HTML por `net::ERR_BLOCKED_BY_ADMINISTRATOR`. No se afirma que PWA, instalación, navegación nativa, persistencia real ni publicación estén certificadas. El workflow de Pages incluye la prueba nativa como condición del despliegue.
- GitHub: consulta a `ivan7800/SWARM-404-ENGINE` devuelve 404. No se ha creado ni publicado el repositorio.
- Pendientes heredados: Windows físico, Ollama real, Three.js real, licencia y auditoría externa. No se ha incorporado traducción integral al inglés ni tutorial interactivo completo.
- Las plantillas temáticas comparten profesiones, reglas y topología del modelo anterior. No es una predicción de conductas reales.

## Historial QA RC10 y anteriores

# v1.0.0-rc.1 — QA
Linux, Node 22.16.0, Python 3.13.5. Passed: test.mjs (6 groups), test-studio.mjs, test-professional.mjs, test-sdk.py (2 tests), test-release.mjs (6 invalid saves and 3 population sizes).
Benchmark: 24 hourly steps, deterministic heuristic engine only, families of four, one event, no DOM or LLM.
100 agentes × 24 turnos: 29 ms; guardado 96305 caracteres
500 agentes × 24 turnos: 152 ms; guardado 483439 caracteres
1000 agentes × 24 turnos: 470 ms; guardado 966065 caracteres
Browser test attempted with Chromium/Playwright: blocked by environment administrator at localhost navigation. No visual or interactive browser certification. Windows and real Ollama untested. Import validation strengthened but not exhaustive; no external security audit. Manual SDK synchronization remains. Long-term storage limits (5 MB imports, 1000 events) remain. Heuristic scenarios are not real-world forecasts. No GitHub publication.

## RC2
Ejecutados: test.mjs, test-studio.mjs, test-professional.mjs, test-release.mjs, test-autonomy.mjs, test-sdk.py (2 tests), comprobación sintáctica del módulo HTML y server.py. Benchmark 24 turnos: 100 agentes 25 ms, 500 104 ms, 1000 378 ms (sin LLM ni interfaz). Ollama real, navegador y Windows pendientes. La sincronización automática, embeddings y planificación multietapa no forman parte de RC2.

## RC3
Ejecutados: test.mjs, test-studio.mjs, test-professional.mjs, test-release.mjs, test-autonomy.mjs, test-deep-memory.mjs y test-sdk.py (2 tests), compilación Python y sintaxis JS de la interfaz. 100/500/1000 agentes × 24 turnos: 30/134/391 ms en esta ejecución. Embeddings simulados; no se ha probado el endpoint contra Ollama real ni la interfaz visual ni Windows. No se modifica la versión de esquema de guardado.

## RC4
Siete archivos de pruebas JS ejecutados correctamente, incluida extracción por etiquetas, creación y simulación de mundo, rechazo de relaciones inválidas y documentos vacíos. Sintaxis Python y JS de interfaz comprobadas. Ollama real, navegador y Windows pendientes.

## RC5
Linux Node 22.16.0, Python 3.13.5. Ocho suites JS y dos pruebas HTTP superadas. Prueba específica: búsqueda de acciones, compra, emergencia, peligro, cooperación, persistencia determinista 48 turnos y rechazo de estrategia inválida. Benchmark sin estrategias asignadas: 100/500/1000 agentes x 24 turnos: 33/146/406 ms. Sin QA visual, Windows ni Ollama real.

## RC6
Linux, Node 22.16.0, Python 3.13.5. Ejecutadas nueve suites JS (test.mjs y ocho adicionales), tres pruebas HTTP y compilación Python/sintaxis del módulo HTML. Multisemilla: determinismo, aislamiento, estadísticas, límites, CSV; sincronización: cuatro decisiones (idle/push/pull/conflict); checkpoints: persistencia tras reinicio, restauración, revisión obsoleta, eliminación, revisión inalterada por investigación. Benchmark heurístico de 24 turnos: 100/500/1000 agentes = 41/162/405 ms (sin DOM, LLM ni lotes). Chromium real intentado: ERR_BLOCKED_BY_ADMINISTRATOR al navegar a localhost; prueba ampliada incluida en CI pero no ejecutada con éxito aquí. Windows, Ollama real, seguridad externa y pruebas largas pendientes. No publicación en GitHub. Sincronización conservadora, sin fusión automática; historial de experimentos limitado al navegador.

## RC7
Linux, Node 22.16.0, Python 3.13.5. Diez suites JS, tres pruebas HTTP y prueba offline DOM en Chromium superadas. Se conservan todos los ID de controles RC6. Prueba UI: módulos reales importados como blobs temporales en documento vacío, sin red ni almacenamiento persistente; avance, tema, búsqueda/edición, mapa y teclado, zoom, grafo, estrategia, investigación y ancho móvil 390 px. Inspección de capturas a 1440 y 390 px. Prueba navegador HTTP real: ERR_BLOCKED_BY_ADMINISTRATOR al navegar a localhost. Pendientes: sincronización desde navegador real, almacenamiento persistente, Ollama real, Windows 11, integración videojuegos y auditoría externa. Benchmark de regresión heurística RC7: 42/172/412 ms en 100/500/1000 agentes x 24 turnos (sin UI ni LLM). No publicación GitHub.

## RC8
Linux, Node 22.16.0. Ejecutadas 11 suites JS, tres pruebas HTTP (incluidos cuatro nuevos recursos de demo), ejemplo game-local.mjs y dos pruebas Chromium offline (Studio y demo). GameSession: movimiento conectado, reloj, localización de NPC, indicios duplicados rechazados, resolución modifica confianza, transferencia de provisiones, alerta local, diálogo heurístico, guardado/restauración determinista, proyección sin campo secrets, rechazo de jugador inválido y adaptador 3D con objetos simulados. Chromium offline: hablar, donar, dos testimonios, conciliar, viajar, esperar, reiniciar y ancho 390 px sin errores JS; captura real a 1440 px revisada. Benchmark 24 turnos 100/500/1000 agentes: 37/158/442 ms, sin UI ni LLM. HTTP Chromium real: ERR_BLOCKED_BY_ADMINISTRATOR en navegación inicial; prueba de persistencia incluida en CI pero no verificada en ese modo. Pendientes: Three.js real, Windows, Ollama real, seguridad externa, integración en videojuegos existentes y publicación. La demo es una partida independiente por turnos y no una campaña comercial.

## RC9 — Final Engineering
Linux / Node.js 22.16.0 / Python 3.13.5. Ejecutadas 12 suites JS (incluida test-final.mjs), 4 pruebas HTTP SDK, 1 prueba HTTP de reinicio con persistencia y 2 pruebas del instalador en directorios temporales Linux (sin creación de acceso directo). Chromium offline Studio y demo: 2/2. Chromium HTTP real: ERR_BLOCKED_BY_ADMINISTRATOR en navegación inicial.
Estabilidad heurística con un evento diario, familias de cuatro y restauración: 100 agentes x 720 turnos, 1103 ms, 984894 bytes; 1000 agentes x 168 turnos, 3881 ms, 3626801 bytes. Tiempo incluye comprobación y restauración; no incluye DOM, LLM ni persistencia en cada turno. No certifica estabilidad indefinida.
Adversarial: campos de métodos del motor, claves reservadas en creencias, checkpoint corrupto, rechazo de restauración inválida, backup sin sobrescribir, recuperación de revisión previa, HTTP Content-Length duplicado, Transfer-Encoding y HEAD no permitido. No auditoría externa.
Pendientes: Windows físico y acceso directo COM, menú de escritorio Linux real, Ollama con modelo real, Three.js real, navegador HTTP completo, integración en repositorios externos, licencia y publicación. La CI Windows está configurada, no ejecutada en GitHub. No se incluyen binarios de Python, Node.js, Ollama ni Poppler.

## RC10 — Acceptance Candidate
Linux / Node.js 22.16.0 / Python 3.13.5. All 12 RC9 JavaScript suites and new acceptance suite passed. New test: seven malformed snapshots rejected at three entry points; invalid event/secret rejection; inherited job keys cannot select prototype functions; corrupt state cannot overwrite the previous backup. Four SDK HTTP tests, one HTTP recovery test, two installer tests and three proxy tests passed (including a real one-page text PDF via Poppler, fake Ollama chat, embeddings, structured extraction, invalid input and origin rejection). Both offline Chromium DOM tests passed. Additional Chromium DOM test uses a **test-only Python HTTP transport** to the real SDK: manual pull/push, checkpoint, automatic push/pull, restore and conflicting revisions passed. It does not validate native browser HTTP or persistent browser storage. Native HTTP Chromium retry: `ERR_BLOCKED_BY_ADMINISTRATOR` at localhost. No policy changes made.
Stability in this run: 100 agents × 720 turns = 1128 ms / 984894 bytes; 1000 × 168 = 3763 ms / 3626801 bytes, deterministic restore. No rendering or LLM in benchmark. These are measurements, not guaranteed performance.
Pending: Windows desktop shortcut and Linux menu on physical systems, native browser HTTP/storage, real Ollama inference, real Three.js scene, external security review, license and GitHub publication. No Gold Master certification.
El lanzador check.py --browser-offline se ejecutó adicionalmente: 19 scripts completados sin error; el último script de integración fue interrumpido por un cierre de la conexión interna Playwright (EPIPE) al agotarse el tiempo de ejecución de esta repetición. Ese mismo script pasó en una ejecución independiente anterior. No se afirma que la batería completa haya terminado en una sola ejecución ni que la prueba sea estable en todas las repeticiones.

RC11 regresión adicional: `test-offline-ui.py` y `test-game-ui.py` superadas individualmente en Chromium con módulos blob; sintaxis JS del service worker comprobada con Node.
