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
