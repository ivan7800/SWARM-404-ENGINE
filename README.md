# SWARM-404 Intelligence Studio — 2.0 RC9 — Final Acceptance

Herramienta de análisis asistido, con el simulador 1.0 preservado. Abre **Intelligence Studio** desde el Command Center o `council.html`.

## Inicio rápido

Abre Intelligence Studio. En la navegación de trabajo puedes elegir una sección enfocada o la vista completa; los datos del borrador se conservan al cambiar de sección. Para auditar un repositorio: prepara el objetivo, introduce su URL pública, lee y audita, revisa las evidencias, prepara el equipo y exporta o archiva los resultados. Para incidencias IT, adjunta registros autorizados y evita incluir credenciales o datos personales. No es necesario usar un proveedor de IA para las comprobaciones estáticas y de parser.

El instalador de código fuente utiliza ahora `install-files.txt` como inventario explícito, incluyendo herramientas QA y ejemplos SDK. No copia archivos adicionales del usuario, y conserva la copia anterior gestionada. Ejecuta las pruebas desde una extracción limpia; los datos centrales y los del navegador son independientes del directorio instalado. No se publica un EXE firmado ni se garantiza la compatibilidad física. Consulta ACCEPTANCE.md para los límites pendientes.

## Uso práctico

- Elige Sistemas IT, Programación, Videojuegos, Escritura o General. Escribe una tarea e importa hasta 12 evidencias de texto (16.000 caracteres en total). Los PDF de texto requieren Desktop y Poppler; no se incluye OCR.
- Selecciona investigadores, arquitectos o creativos. Auditor, verificador y coordinador OMEGA revisan las respuestas anteriores. Pueden compartir modelo o utilizar modelos distintos, pero no son verificadores independientes. Las citas E1, E2 son etiquetas de las evidencias aportadas; el modelo puede equivocarse.
- En GitHub Pages: modo manual, copia cada prompt a la IA que elijas y pega su respuesta; la web no llama a modelos ni envía documentos. Exporta JSON o Markdown y guarda copias locales opcionales.
- En Desktop: instala Python 3.10+ y Ollama, descarga un modelo local (p. ej. `ollama pull qwen2.5:3b`), ejecuta `python server.py --open-browser` desde el repositorio y abre `http://127.0.0.1:8040/council.html`. Detecta modelos, prepara el equipo y ejecuta los agentes. El tiempo depende de hardware y modelo. Cada solicitud tiene un límite de 120 segundos; si falla, conserva resultados parciales. Detener finaliza después del agente activo.
- Auditoría GitHub: introduce una URL pública, examina el árbol fijado a un commit de la rama predeterminada, selecciona archivos de texto y añade rangos de líneas a las evidencias. El navegador consulta exclusivamente la API pública de GitHub sin token; requiere conexión y está sujeto a cuota y CORS. No se descargan ni ejecutan repositorios completos, no se consultan repositorios privados, y no se escriben cambios. Los candidatos excluyen archivos binarios, grandes, enlaces simbólicos y nombres habituales de secretos; esto no detecta secretos dentro del código. El inventario ofrece observaciones por nombre, no una auditoría de seguridad completa. Revisa cada fragmento antes de incorporarlo. Exporta informes para usar en Game Studio; existe intercambio manual mediante JSON con Game Studio; no hay sincronización automática. Los proveedores externos se configuran solo en Desktop.
- No subas secretos, credenciales ni datos corporativos no autorizados. Las copias locales incluyen evidencia y resultados; el almacenamiento del navegador no está cifrado por la aplicación. Revisa la configuración de Ollama antes de enviar datos. El servidor escucha solo en 127.0.0.1 y no admite redirecciones ni modelos con sufijos cloud conocidos; la configuración de Ollama sigue siendo responsabilidad del usuario. Los documentos se tratan como datos no confiables, pero eso no garantiza inmunidad a prompt injection.

## Workflow Automation (RC8)

Selecciona una plantilla: auditoría de videojuego, revisión de código, revisión de seguridad, diagnóstico de incidencia IT o preparación de publicación. Preparar objetivo rellena título, modo y tarea; revisa el contenido antes de empezar. Las evidencias existentes se conservan.

Para los flujos de repositorio, introduce una URL pública (o importa una solicitud de Game Studio) y pulsa Leer y auditar repositorio. Con una confirmación, se lee el inventario fijado a un commit y el lote prioritario seleccionado en Auditoría estática. Se respetan los límites anteriores, la cuota de GitHub y la interrupción después del archivo actual. No se envían fuentes a la IA ni se ejecutan pruebas o scripts. El diagnóstico IT usa evidencias aportadas por el usuario.

Los indicadores muestran artefactos disponibles, alcance parcial, pasos pendientes u opcionales, y revisión manual. Exporta un manifiesto JSON de estado (sin fuentes ni claves); no equivale a certificar calidad. Los informes detallados se exportan en sus respectivos módulos. Selecciona y revisa las evidencias antes de preparar el equipo IA; siguen siendo necesarias las autorizaciones locales/cloud correspondientes. La aprobación, memoria y publicación permanecen bajo control humano. No hay programación desatendida, sincronización automática ni ejecución autónoma de comandos.

## Real Verification Engine (RC7)

En Verificación técnica, selecciona un archivo local UTF-8 o usa un blob completo de GitHub ya leído. Comprueba JSON mediante JSON.parse y consistencia de las declaraciones de dependencias de raíz entre package.json y package-lock v2/v3. En Desktop, Python AST + compile verifica sintaxis y compilación sin ejecutar; Node.js --check valida JavaScript en modo ESM o CommonJS seleccionado explícitamente; tomllib valida TOML con Python 3.11+. Los parsers locales se ejecutan en un proceso separado, directorio temporal, entorno reducido, entrada de hasta 64 KiB y timeout de 8 segundos. No son un sandbox de seguridad general ni se ejecutan scripts, importan módulos de los proyectos, instalan dependencias o resuelven CVE. Un parser aceptado no implica que el programa funcione.

Importa informes JUnit XML y SARIF 2.1.0 JSON (máximo 512 KiB). JUnit cuenta elementos testcase, no confía en los totales de cabecera; sin casos no se infiere aprobación. Se rechazan DTD y entidades. SARIF resume niveles y localizaciones declarados sin reproducir mensajes originales. No se ejecutan analizadores externos ni se autentica el productor o el commit declarado. Los recuentos se limitan a 20.000 elementos y se conservan hasta 200 detalles por informe.

El borrador guarda hasta 20 verificaciones en memoria de sesión de la página. Exporta JSON antes de limpiar o salir; incorpora voluntariamente el resumen a las evidencias del equipo (y guarda la sesión para persistirlo). Cada registro incluye SHA-256 del texto UTF-8 procesado, no una firma ni una prueba de origen; las rutas, notas y nombres pueden contener datos sensibles. Los resultados de parsers, candidatos léxicos RC4, informes externos e hipótesis IA deben mantenerse diferenciados.

## 404 Ecosystem — intercambio con GAME-STUDIO-404 (RC6)

El código fuente de [Game Studio](https://github.com/ivan7800/Game-studio-404) posterior a RC29 permite exportar solicitudes de revisión JSON desde un proyecto local clonado y limpio (Agent Engine → Intercambio SWARM-404). El EXE RC29 publicado previamente no contiene el módulo nuevo.

En Intelligence Studio importa la solicitud en 404 Ecosystem: se prepara un borrador de trabajo y se fija la URL y el commit exacto. Pulsa Examinar repositorio y Auditar lote prioritario; solo se consulta el commit indicado si es públicamente accesible. Puedes desvincular la solicitud con confirmación, conservando evidencias históricas. Exporta el paquete de auditoría con cobertura, hasta 25 candidatos con regla/ruta/línea/propuesta y una nota opcional revisada de 3000 caracteres. No incluye fuentes ni claves; las rutas y notas aún pueden contener datos sensibles. El JSON no está firmado.

En Game Studio importa el paquete desde el mismo proyecto. El programa comprueba el catálogo, remoto, checkout limpio y HEAD exacto, permite revisar el objetivo y crea solamente una tarea QA pendiente. La aprobación, preparación de prompt, ejecución y publicación permanecen separadas en el flujo existente. No existe sincronización automática, intercambio de credenciales, ejecución de repositorios ni acceso a proyectos privados. Si cambió HEAD, vuelve a solicitar una revisión.

Contrato v1 compartido: `404-ecosystem-v1`, ejemplo `examples/swarm-bridge-handoff.json`. Las pruebas usan el mismo fixture y la suite de Game Studio usa repositorios Git temporales reales. Consulta el [manual de intercambio](https://github.com/ivan7800/Game-studio-404/blob/main/MANUAL-SWARM-BRIDGE.md).

## Memoria de proyectos (RC5)

En Intelligence Studio, crea un proyecto de memoria y archiva explícitamente auditorías, sesiones completas, notas documentales o decisiones. Cada proyecto vive en una biblioteca IndexedDB independiente de las copias de sesión anteriores y de los mundos simulados. Hasta 20 proyectos, 60 registros por proyecto, 500.000 bytes por registro y 5 MB por proyecto; el navegador puede imponer cuotas inferiores. La exportación JSON incluye los datos archivados; la importación crea una copia independiente y valida el formato. No hay sincronización cloud ni cifrado de aplicación. Exporta copias antes de limpiar datos del navegador.

Busca texto localmente (sin IA) o, en Desktop, selecciona un modelo Ollama de embeddings instalado y autoriza el envío de la consulta y hasta 20 fragmentos candidatos. Es una reordenación semántica acotada, no un índice vectorial persistente ni una búsqueda exhaustiva. GitHub Pages mantiene la búsqueda textual sin API. Selecciona un registro para revisar el fragmento y añadirlo como evidencia histórica de una tarea nueva; no se agrega memoria automáticamente a los prompts. Puedes restaurar una sesión archivada con confirmación.

Las auditorías archivadas conservan recuentos, ubicaciones, cobertura y errores, pero no el código fuente ni el grafo de dependencias del informe completo. Compara dos auditorías del mismo repositorio y conjunto de reglas, agrupadas por ruta y regla. Solo compara archivos leídos en ambas y sin truncamiento de hallazgos; las diferencias son recuentos de candidatos, no pruebas de corrección o regresión. Exporta la comparación o adjunta un resumen al equipo. Las pruebas semánticas utilizan vectores controlados; la inferencia con Ollama real depende del modelo instalado.

## Auditoría estática automática (RC4)

En Intelligence Studio, examina un repositorio público y pulsa Auditar lote prioritario. Selecciona 6, 12 o 24 archivos, hasta 1 MiB en total y 64 KiB por blob. El lote se fija al commit del inventario y se detiene ante un fallo de lectura o a petición del usuario después del archivo actual. No se envía código a la IA ni se ejecutan archivos. Las solicitudes consumen la cuota pública de GitHub.

Las reglas léxicas generan candidatos con gravedad orientativa y ubicación, no vulnerabilidades verificadas: posibles secretos literales (sin reproducir el valor en el hallazgo), evaluación dinámica, HTML dinámico, shell/TLS, CORS, deserialización, permisos CI, referencias mutables, dependencias, marcadores de trabajo y captura vacía de errores. Se detectan referencias relativas JS por patrones y bloques similares de seis líneas normalizadas entre archivos. No es un parser AST, análisis de flujo de datos, escáner CVE o prueba dinámica. Puede producir falsos positivos y negativos, no detecta secretos de forma exhaustiva; revisa rutas e informes antes de compartir.

El informe muestra cobertura respecto a los candidatos visibles, archivos intentados/leídos, errores, árbol parcial, límites de hallazgos y referencias. Exporta JSON o Markdown con plan de revisión para Codex. Puedes añadir un resumen limitado como evidencia del equipo IA, respetando los 16.000 caracteres de sesión. Las propuestas deben verificarse manualmente en contexto. No se ejecutan comandos ni se aplican cambios automáticamente.

## Multi-Model Gateway (Desktop)

El modo Multi-Model asigna un modelo diferente a cada especialista (Ollama, OpenAI, Claude o Gemini). Los proveedores cloud están desactivados por defecto. Se habilitan explícitamente en el entorno del servidor local, con una clave de API y una lista de modelos de texto compatibles (nombres exactos de tu cuenta):

| Proveedor | Variable de clave | Variable de modelos permitidos |
|---|---|---|
| OpenAI Responses API | OPENAI_API_KEY | SWARM_OPENAI_MODELS |
| Claude Messages API | ANTHROPIC_API_KEY | SWARM_ANTHROPIC_MODELS |
| Gemini generateContent | GEMINI_API_KEY | SWARM_GEMINI_MODELS |

Establece SWARM_ENABLE_CLOUD=1 y, opcionalmente, SWARM_CLOUD_CALL_LIMIT (1–100, por defecto 12). Las listas de modelos se separan por comas. Usa variables de entorno de sesión configuradas de forma segura fuera del repositorio. No guardes las claves en archivos del proyecto, en GitHub ni en el navegador. No se requieren claves para Ollama o modo manual.

Inicia el servidor desde ese entorno, abre council.html local, elige Multi-Model y usa el token SDK mostrado en la terminal. Consulta los proveedores habilitados, asigna modelos y prepara el equipo. Antes de ejecutar cualquier modelo remoto, revisa y autoriza el envío de tarea, documentos y respuestas anteriores a los proveedores elegidos. Un proveedor puede recibir resultados de otro. Las API tienen facturación propia, independiente de suscripciones de chat; configura límites de gasto en las cuentas correspondientes. SWARM cuenta intentos cloud por proceso (reiniciar el servidor restablece el contador), solicita hasta 1.400 tokens de salida por agente y no reintenta automáticamente. No garantiza un máximo monetario. El consumo informado se guarda por agente; las categorías de tokens varían y no sustituyen la factura. Las solicitudes fallidas pueden cobrar. No se implementa una prueba A/B con prompts idénticos.

Solo el servidor local realiza llamadas cloud a endpoints HTTPS fijos; requiere autorización y consentimiento por solicitud. Las claves y el token SDK no se exportan ni persisten en la biblioteca. GitHub Pages continúa en modo manual. Las pruebas utilizan respuestas controladas, no cuentas comerciales reales; comprueba compatibilidad de cada modelo y revisa las políticas de tratamiento de datos del proveedor.

## Simulador de mundos 1.0 (documentación anterior)

# SWARM-404 ENGINE · v1.0.0 Complete Web Edition
**Autonomous Intelligence & Living Worlds — Universal Web Edition**

Motor independiente de simulación multiagente, con inteligencia heurística y Ollama opcional. Diseñado para explorar mundos ficticios, videojuegos y escenarios experimentales. No predice con garantías mercados ni conductas humanas reales. Sin servicios de pago obligatorios.

## Web Edition (GitHub Pages)

La aplicación estática funciona en JavaScript puro, sin instalar dependencias en el dispositivo del usuario. La edición Desktop conserva Python, API y Ollama. Las plantillas temáticas RC15 comparten el motor base y añaden reglas propias, recursos e intervenciones; Comunidad y los mundos anteriores conservan las reglas clásicas.

**Publicación:** sube todos los archivos del proyecto, incluidos `.github/workflows/`, a `main`. En Settings → Pages → Build and deployment → Source, elige **GitHub Actions**. Ejecuta `Publish Web Edition` en Actions si no se ha disparado al subir el código. El workflow Pages comprueba el artefacto estático, la navegación y la actualización PWA en Chromium antes de desplegar. El workflow Quality comprueba también la navegación bajo un subdirectorio, la persistencia, la PWA offline y la biblioteca de proyectos en Chromium. La URL prevista es `https://ivan7800.github.io/SWARM-404-ENGINE/`, si se crea ese repositorio. No actives Pages sobre la raíz del código fuente: el build marca explícitamente la edición web.

**Alternativa:** el ZIP Web Edition contiene únicamente los recursos estáticos compilados. Puedes subirlos a la raíz de un repositorio web separado o a una rama específica y configurar Pages para publicar desde esa rama. No mezcles estos archivos compilados con la raíz del repositorio de código fuente.

**Vista previa en tu PC**, desde el proyecto completo:

```sh
python build_web.py
python -m http.server 8080 --bind 127.0.0.1 --directory dist/web
```

Abre `http://127.0.0.1:8080/`. No abras `index.html` con doble clic: los módulos necesitan HTTP(S). Primera visita online; tras instalarse el service worker los recursos pueden abrirse offline. Si hay una actualización de caché, cierra las pestañas de SWARM antes de volver a abrir. La disponibilidad offline y el almacenamiento dependen del navegador. La instalación PWA usa el menú del navegador (en iOS, Safari → Compartir → Añadir a pantalla de inicio). El botón de instalación solo aparece cuando el navegador ofrece ese evento.

Los guardados web se separan por ruta del proyecto, dentro del almacenamiento del origen. No se sincronizan entre equipos; exporta JSON con frecuencia y antes de borrar datos del navegador. No guardes información confidencial: el almacenamiento del mismo origen no es una frontera de seguridad entre aplicaciones. Web no envía datos a Ollama ni a API remotas; admite chat heurístico, búsqueda léxica, TXT/MD/JSON etiquetados. Ollama, PDF, embeddings y sincronización central quedan en Desktop. La navegación, el asistente de mundos, la ayuda y los controles principales permiten español/inglés. Los paneles y mensajes avanzados siguen en español; no es una traducción integral.

## 1.0 — Complete Web Edition

Consulta [ACCEPTANCE.md](ACCEPTANCE.md) para criterios de aceptación y [QA.md](QA.md) para el alcance de las pruebas. Quality verifica Windows y Linux, navegador nativo web y Desktop y actualización PWA; las pruebas adicionales cubren restauraciones narrativas, conectividad del mapa y estabilidad prolongada. El proxy Ollama rechaza redirecciones HTTP.

La aceptación automatizada no equivale a certificar todos los dispositivos, una auditoría externa ni inferencia Ollama real. La interfaz inglesa sigue siendo parcial. No se asigna una licencia de distribución sin decisión del titular.

## User Experience — primeros pasos

Pulsa Nuevo mundo y sigue tres pasos: nombre, plantilla (o población personalizada con semilla y prefijo), revisión y creación. Se usa la biblioteca IndexedDB y se guarda primero el proyecto activo; si vas a sustituir una sesión libre, exporta una copia. Ctrl+K o Cmd+K busca áreas, habitantes y proyectos por nombre o palabras clave. Seleccionar un proyecto en la búsqueda no lo abre automáticamente. La vista Enfoque presenta una sola sección; Completa conserva todas las áreas. Ayuda contiene un recorrido de cinco pasos con enlaces a las herramientas y recuerda tu posición. Avisos reúne hasta 40 mensajes de la sesión, sin persistirlos. Los ajustes de navegación, vista y ayuda se conservan localmente.

English traduce la navegación, las ventanas de búsqueda, creación y ayuda, los botones principales de simulación, proyectos e informes y algunos encabezados. Los controles avanzados y mensajes del motor permanecen en español. La traducción completa, el lector de pantalla en dispositivos físicos y la aceptación manual quedan pendientes.

## Intelligence Reports — análisis de simulaciones

En Informes, analiza el mundo actual (instantánea) o el lote seleccionado en Research Lab. El diagnóstico incluye índices de riesgo, confianza positiva recibida, pares con desconfianza fuerte, ubicaciones peligrosas y casos próximos al vencimiento. El informe comparativo muestra diferencias finales por semilla, medias, desviación estándar muestral y rangos observados. No son probabilidades, predicciones ni inferencias causales del mundo real.

Exporta Markdown o JSON resumido, o utiliza Imprimir / PDF y el diálogo de impresión del navegador. Los informes no contienen el estado completo, secretos ni recuerdos, pero sí nombres y ubicaciones; revisa antes de compartir. Si el mundo cambia, vuelve a generar el informe. Los informes no alteran el motor ni se guardan automáticamente en los proyectos.

## Scenario Engine — reglas diferenciadas

Crea un mundo temático nuevo desde Simulación o Proyectos. Terror cósmico añade cordura e influencia del culto; Medieval, tesoro y legitimidad; Ciencia ficción, oxígeno y energía; Ciudad, servicios y empleo efectivo; Supervivencia, reservas y refugios; Creación literaria, tensión y cohesión. Cada turno calcula recursos y efectos sobre el miedo, hambre, energía o remuneración según el escenario. Dos intervenciones por escenario consumen puntos de un presupuesto limitado y se registran en la cronología. Los índices son internos (0–100), no cantidades físicas ni predicciones empíricas. Las profesiones, rutas y sistema narrativo de base siguen siendo comunes. No se simulan reinos independientes, tecnología física ni psicología clínica. Los mundos guardados antes de RC15 siguen con reglas clásicas; no se modifican automáticamente. Exporta una copia antes de probar una plantilla nueva.

## Project Studio — biblioteca local

En Proyectos puedes crear un mundo desde la sesión actual o una plantilla, abrirlo, guardar, renombrar, duplicar, recuperar la última revisión distinta, importar/exportar y eliminar fichas. Se admite un máximo de 30 proyectos, sujeto a la cuota de almacenamiento del navegador. Los mundos guardados usan IndexedDB; cada revisión se escribe de manera transaccional y rechaza escrituras obsoletas de otras pestañas.

El autoguardado opcional comprueba cambios cada 3 segundos; al cambiar de proyecto se guarda antes de abrir otro. Para salir con seguridad pulsa Guardar ahora o Cerrar proyecto. Si hay conflicto, exporta la versión abierta, o cierra sin sobrescribir: el mundo sigue en sesión libre. La copia anterior no sustituye un historial completo ni una copia externa. Al iniciar Studio se abre la sesión libre; abre tu proyecto desde la biblioteca. Los guardados anteriores no se migran ni sobrescriben automáticamente: cárgalos en sesión libre y crea un proyecto desde el mundo actual. No se guarda la demo, el historial de experimentos, las conversaciones ni el historial visual de la sesión en el proyecto. El archivo JSON exportado contiene el mundo, nombre y descripción, pero no la revisión anterior.

Los proyectos quedan en ese navegador y origen, no en GitHub ni en la nube. El servidor central se mantiene independiente: cierra el proyecto activo para sincronizar. El límite de importación del estado sigue siendo 5 millones de caracteres. Borra proyectos solo después de exportar si los necesitas. El cierre abrupto, la cuota, la limpieza del navegador o el modo privado pueden provocar pérdida de datos: guarda manualmente y exporta copias externas.

## Inicio rápido

| Plataforma | Instalación por usuario | Uso portátil | Comprobación |
|---|---|---|---|
| Windows 11 | `INSTALAR.bat` | `INICIAR.bat` | `COMPROBAR.bat` |
| Linux Mint | `sh instalar.sh` | `sh iniciar.sh` | `sh comprobar.sh` |

Requisitos: Python 3.10+; Node.js 22 recomendado (necesario para SDK, mantenimiento y pruebas); Ollama opcional; Poppler (`pdftotext`) opcional para PDFs con texto. No incluye binarios ni instala dependencias automáticamente. Descomprime primero; cierra el programa antes de instalar/actualizar o ejecutar las pruebas. No requiere permisos de administrador para instalar el programa. Windows usa `%LOCALAPPDATA%\SWARM-404`; Linux `~/.local/share/SWARM-404`. La versión previa se conserva como `.previous`. La interfaz se abre en http://127.0.0.1:8040. Cierra la consola o pulsa Ctrl+C para terminar.

## Qué contiene

- Studio: 13 áreas de trabajo, temas, mapas esquemáticos, editores, memoria, planificación, investigación, sincronización y documentos.
- Motor determinista: agentes, economía, necesidades, relaciones, rumores, facciones, rutas, clima, investigaciones y planificación por utilidad y GOAP.
- Ollama: conversaciones, sugerencias de objetivos, embeddings y extracción documental. Los modelos no controlan directamente el motor. Sin Ollama se mantiene el modo heurístico; la extracción de prosa libre requiere modelo.
- Research Lab: hasta 8 semillas, 72 turnos y 300.000 agente-turnos por lote. Exportaciones JSON/CSV; resultados descriptivos del modelo, no predicciones validadas.
- Game SDK embebido y demo 2D «La aldea que escucha» (`/game.html`); adaptador de coordenadas 3D para objetos compatibles. No es un motor gráfico 3D ni una campaña completa.
- API REST administrativa y clientes JavaScript/Python. El servidor escucha solo en loopback. No exponer a Internet.

## Ollama opcional

Instala Ollama por separado. Ejemplos: `ollama pull qwen2.5:3b` y `ollama pull nomic-embed-text`. Arranca el servicio, abre Studio y detecta/selecciona los modelos. El nombre del modelo debe coincidir con uno instalado. La inferencia real no está certificada en esta entrega; las pruebas cubren respuestas simuladas y el transporte HTTP local.

## SDK y sincronización

Copia el token de la consola (se regenera en cada arranque). No lo publiques. En Studio, introduce el token, descarga el estado API y activa la sincronización si deseas mantener ambos estados alineados. Si cambian las dos partes, se detiene sin fusionar ni sobrescribir. Exporta el mundo local antes de resolver un conflicto.

```powershell
$env:SWARM_TOKEN = 'TOKEN_DE_LA_CONSOLA'
node examples/game.mjs
python examples/simulation.py
```

En Linux usa `export SWARM_TOKEN='TOKEN_DE_LA_CONSOLA'` y `python3`. `node examples/game-local.mjs` utiliza el motor embebido sin servidor. Los endpoints y clientes se describen en `HISTORY.md` (RC6 y RC8 complementan las versiones anteriores). La demo tiene guardados independientes. El API y los guardados son administrativos; pueden contener recuerdos y secretos ficticios, no son una frontera de privacidad entre agentes.

## Copias y recuperación

Estado central en `~/.swarm404/state.json` (o `SWARM_STATE_FILE`), revisión anterior en `.bak`. No ejecutar dos servidores sobre el mismo archivo. Exporta también los guardados del navegador desde Studio y la demo. Las copias no están cifradas. Con servidor detenido:

```sh
node maintenance.mjs verify
node maintenance.mjs backup copia.json
node maintenance.mjs verify copia.json
node maintenance.mjs restore copia.json
```

Si el estado está corrupto, no se reinicia automáticamente ni se destruye la copia anterior. Restaura explícitamente una copia validada. Importación Studio: máximo 5 millones de caracteres; petición API replace: 5 MB en bytes incluyendo envoltorio JSON. Estos límites pueden restringir guardados de poblaciones grandes.

## Pruebas y publicación

Ejecuta `python check.py` con la aplicación cerrada. Los tests usan directorios temporales; no modifican tu estado central. Para navegador instala las herramientas de pruebas: `python -m pip install playwright` y `python -m playwright install chromium` (Linux puede necesitar dependencias de sistema). Después `python check.py --browser`. Opción `--browser-offline` verifica DOM y transporte de prueba sin navegación HTTP nativa. No ejecuta Ollama real.

Consulta `QA.md` y `ACCEPTANCE.md`. GitHub Actions ha validado Windows, Linux y Chromium nativo web y Desktop en RC18. La edición web está publicada como Complete Edition; Desktop sigue en RC18, pendiente de aceptación física, Ollama y Three.js reales. El programa no es un EXE autónomo. No se ha asignado licencia de distribución. La evolución histórica se conserva en `HISTORY.md` y `CHANGELOG.md`.
