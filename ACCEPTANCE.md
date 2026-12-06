# Intelligence Studio 2.0 RC9 — Candidata final

## Puerta de calidad

Quality debe completar Windows y Linux, Chromium Web, actualización PWA y Desktop. Pages debe superar build y navegador antes de desplegar. La suite incluye simulador, almacenamiento, auditoría de GitHub con fixtures, parsers locales reales, flujos, memoria, gateway simulado, navegación enfocada e instalación por inventario. Revisar resultados en GitHub Actions, incluidas omisiones de Poppler. No confundir scripts superados con cantidad de casos individuales.

## Límites no resueltos mediante CI

- Windows 11 y Linux Mint físicos: instalador, accesos directos, recuperación y actualización; no hay EXE firmado nuevo.
- Navegadores físicos, iOS Safari, accesibilidad completa y rendimiento de interfaz.
- Ollama real (chat, extracción, embeddings) y modelos comerciales reales, cuotas, compatibilidad y tratamiento de datos. Los sufijos cloud conocidos se rechazan, pero el administrador debe configurar Ollama para operación local.
- API pública de GitHub desde el navegador del usuario (cuotas/CORS), integración física Game Studio y paquetes reales. El EXE RC29 anterior de Game Studio no contiene el puente.
- Seguridad externa, licencia del titular, privacidad de datos, límites de análisis léxico y cobertura. Los parsers no son sandbox general; no se ejecuta código de terceros.
- No se garantiza ausencia de errores ni certificación GOLD. Los scripts de CI no sustituyen estas comprobaciones.

# Complete Web Edition 1.0 — alcance del lanzamiento

La edición web es estable para el alcance validado en CI. No se certifica Desktop GOLD; los criterios manuales de RC18 siguen vigentes. No se afirma traducción íntegra ni auditoría externa. Las pruebas de navegador y Pages deben pasar antes de publicar cada revisión.

# RC18 — Aceptación final

## Puerta de calidad automatizada
- Quality: batería Python/Node en Linux y Windows; Chromium nativo web, actualización PWA y servidor Desktop.
- Pages: compilación estática, prueba web y prueba de actualización PWA antes del despliegue.
- Rechazo de partidas inválidas, determinismo, escenarios, proyectos, recuperación y conflictos entre pestañas, informes, navegación y asistente.
- Rendimiento del motor sin DOM ni LLM: registrar población, turnos, tiempo y tamaño de estado. Los límites de importación y cuota siguen vigentes.
- Las pruebas de Poppler requieren que el ejecutable esté disponible; registrar omisiones.

## Pendiente de aceptación manual
- Windows 11 físico: instalación por usuario, acceso directo COM, actualización, desinstalación manual y recuperación. Linux Mint: menú real y permisos.
- iOS Safari y otros navegadores físicos: instalación PWA, rendimiento, pantalla táctil, accesibilidad y guardado.
- Ollama real (chat, embeddings y extracción) con modelos y tiempos documentados. Poppler real: PDF de texto y escaneado, sin prometer OCR.
- Three.js real e integración en un videojuego externo. El SDK no proporciona por sí mismo un motor gráfico.
- Revisión visual de las 18 combinaciones, PDF impreso, lectores de pantalla y traducción completa.
- Auditoría externa de seguridad y decisión de licencia del titular si se pretende distribuir.
- Portada, carátula y Portal de Apps 404: tareas de publicación separadas.

No se declara GOLD ni se afirma ausencia absoluta de bugs basándose únicamente en CI. Registrar versiones, resultados, omisiones y evidencias antes de la etiqueta final.

## Historial de aceptación RC11 y anteriores

# RC11 — Aceptación Web Edition

1. Publicar mediante workflow `Publish Web Edition` y comprobar el resultado de la prueba nativa.
2. Abrir la URL de Pages con barra final, crear una población, guardar, recargar y cargar.
3. Esperar confirmación de caché, desconectar red, recargar y abrir demo. Guardar y restaurar la partida.
4. Comprobar la instalación PWA desde navegador de escritorio y Safari iOS. Exportar antes de borrar datos.
5. Verificar consola sin errores y ausencia de peticiones API. Comprobar que funciones Desktop siguen disponibles al iniciar servidor local.

## Aceptación RC10 (pendiente de validaciones manuales)

# Acceptance checklist — RC10

Run before tagging v1.0.0. Record OS, versions, pass/fail and screenshots/logs. Stop on errors; do not silently reset state.

1. Windows 11: extract to a path containing spaces, install as standard user, confirm desktop shortcut opens Studio, run `COMPROBAR.bat`, update with the same installer and verify previous version/data remain. Verify normal shutdown. Linux Mint: analogous check with `instalar.sh` and application menu.
2. Browser: install Playwright + Chromium; with app closed run `python check.py --browser`. Verify native navigation, SDK pull/push, automatic sync, conflict behavior, game save/load and responsive layout. Confirm browser local storage survives restart.
3. Ollama real: install a small chat model and embeddings model; detect both, converse with an agent, request goal advice, retrieve relevant memories, import a prose document. Confirm output stays within allowed commands; stop Ollama and verify fallback. Record model names, RAM and response times. No automated test claims real inference.
4. PDF: import a small text PDF and a scanned PDF. The former should produce text; the latter should show the missing-OCR message. Review extracted entities before creating a world.
5. Save/restore: export Studio and demo separately, stop/restart server, restore checkpoint, verify revision and backup with maintenance CLI. Never use real user data in test suites.
6. Three.js: integrate `syncThree` into a real scene with NPC meshes and check transforms after movement; navigation, collision and animation belong to the game renderer.
7. Release: review third-party licenses and select project license; publish to a repository only with owner authorization. Run Quality on Linux and Windows; review external security if intended for distribution. Keep loopback-only unless a separate deployment architecture is audited.

Gold Master criteria: mandatory tests above pass with evidence, no unresolved blocking issues, documented license and successful CI. Native HTTP Chromium blocked in the current test environment; offline DOM/API adapter is useful but not equivalent.
