# SWARM-404 ENGINE v1.0.0-rc.9
Prototipo independiente, sin código copiado de MiroFish ni dependencias externas. Simulación heurística, con Ollama opcional; no es una herramienta de predicción.

## Inicio rápido — RC9 (versión actual)

**Windows 11:** descomprime el ZIP y ejecuta `INSTALAR.bat` (por usuario, sin administrador). Se copia a `%LOCALAPPDATA%\SWARM-404` y se crea un acceso directo en el escritorio mediante PowerShell. Para utilizarlo sin instalación, ejecuta `INICIAR.bat` directamente.

**Linux Mint:** `sh instalar.sh` instala en `~/.local/share/SWARM-404` y crea una entrada de menú. Para uso portátil, `sh iniciar.sh`. Cierra el programa antes de actualizar. El instalador conserva la versión anterior del código en `SWARM-404.previous`; no borra el estado del usuario.

Requisitos: Python 3.10+; Node.js 22 recomendado para SDK y recuperación; Ollama y Poppler opcionales. No se descargan dependencias automáticamente. Abre http://127.0.0.1:8040; el lanzador abre el navegador después de enlazar el puerto. Cierra la consola o Ctrl+C para terminar. Si el puerto está ocupado, cierra la instancia previa. Nunca expongas el servidor a Internet.

**Datos:** el SDK almacena el estado en `~/.swarm404/state.json` (o `SWARM_STATE_FILE`) y mantiene la revisión anterior en `state.json.bak`. El navegador y la demo conservan sus propios guardados locales: exporta JSON desde sus interfaces y guarda los ficheros aparte. El token administrativo se regenera al arrancar. La copia central incluye secretos de los agentes; no la compartas sin revisar. No ejecutes dos servidores contra el mismo archivo.

**Recuperación:** con el servidor detenido, desde el directorio instalado:

```sh
node maintenance.mjs verify
node maintenance.mjs backup copia-manual.json
node maintenance.mjs verify copia-manual.json
node maintenance.mjs restore copia-manual.json
```

Para recuperar la revisión anterior, usa `node maintenance.mjs restore RUTA_A_STATE_JSON_BAK`. La herramienta valida la copia antes de reemplazar el estado y conserva el original en un archivo `.pre-restore-*`. No reinicia automáticamente un estado corrupto. Las copias no están cifradas. Conserva copias fuera del equipo. Las revisiones que superan el límite de importación de 5 millones de caracteres no pueden persistirse mediante SDK; el error conserva el estado anterior en memoria y disco.

**Estado de entrega:** Release Candidate, no Gold Master. Consulta QA.md para resultados y pendientes. El instalador no es un EXE, requiere Python instalado. Windows físico, Ollama real y navegación Chromium HTTP local siguen pendientes. Las secciones siguientes documentan la evolución histórica; las limitaciones de versiones anteriores pueden haber sido resueltas.

## API JavaScript
Importar `Swarm` desde `engine.mjs`. Crear `new Swarm(404)`, añadir agentes con `add(nombre,{faction,courage,sociability})`, introducir sucesos con `event(texto,intensidad)`, avanzar con `step()`, exportar con `snapshot()` y restaurar con `Swarm.restore(datos)` (solo estados de confianza). El estado incluye semilla reproducible, memoria, relaciones y ubicaciones abstractas.

## Pruebas
`node test.mjs` (Node.js 18+). No se ha realizado QA visual en navegador ni integración con juegos. No hay todavía SQLite; navegación espacial y API local disponibles. El panel permite guardar/cargar localmente y exportar JSON.

## Living Society
Cada turno equivale a una hora. Seis profesiones, ingresos por hora laboral, producción agrícola, mercado de alimentos, hambre, energía, descanso y grupos familiares. La economía es simplificada: los salarios se generan sin presupuesto empresarial y no existe todavía contabilidad cerrada. Los vínculos familiares influyen en la confianza. Los guardados v0.1 se migran al cargar. Pruebas: 240 turnos adicionales y continuidad tras restauración. Sin QA visual de navegador.

## Memory & Intelligence
Memoria reciente (72 horas desde último registro, máximo 100), persistente (máximo 100, decaimiento gradual), creencias con confianza y origen (máximo 200), honestidad configurable con `add(nombre,{honesty:0.8})`, rumores alterados, secretos privados `secret(id,texto)` y clasificación de relaciones `relationship(a,b)`. Los secretos no se transmiten automáticamente; son visibles para el administrador y en los guardados JSON. Las mentiras son versiones marcadas, no generación semántica. Los recuerdos persistentes influyen en el miedo. QA visual pendiente. Guardados v1/v2 migrados al cargar.

## Ollama Intelligence (v0.4)
Arranca con INICIAR.bat o `python server.py` (Python 3). La simulación funciona sin Ollama. Opcionalmente instala Ollama desde https://ollama.com y descarga un modelo con `ollama pull qwen2.5:3b`. Con Ollama activo, pulsa Detectar modelos y elige uno. El servidor escucha exclusivamente en 127.0.0.1:8040 y consulta Ollama en 127.0.0.1:11434. El panel mantiene conversaciones separadas por agente durante la sesión. Los secretos explícitos no se incluyen en el contexto; otros recuerdos podrían contener información sensible. El texto generado no altera la simulación ni ejecuta órdenes. Si falla la consulta, se muestra una respuesta heurística y un aviso. No se implementan aún decisiones generativas autónomas. Los modelos pueden alucinar. No exponer el servidor a Internet. Pruebas con respuesta simulada y servidor HTTP; pendiente prueba con modelo real y QA visual.

## World Simulation (v0.5)
Mapa SVG de ocho lugares públicos y viviendas por familia (o individuales). Rutas no dirigidas de un tramo por hora, búsqueda BFS, retrasos probabilísticos por lluvia/niebla, clima cada seis horas, peligros locales con decaimiento, vista día/noche y seguimiento de habitantes. `event(text,severity,place)` permite limitar testigos a una ubicación; sin lugar conserva el comportamiento global. `position` es el nodo físico, `destination` el objetivo y `location` conserva compatibilidad con el contexto anterior. La actividad productiva, descanso y comida requieren llegada. Los encuentros requieren compartir nodo. El mapa no tiene geometría continua ni distancias métricas; las facciones tienen presencia visual, no fronteras ni control territorial. El peligro local también aumenta la amenaza global. Guardados antiguos de confianza se migran. QA visual y Ollama real pendientes. Pruebas: `node test.mjs`.

## v0.6.0 — Narrative Engine
Abre casos de paradero incierto o disputa desde el panel narrativo. Los habitantes presentes con valor suficiente aportan indicios automáticamente; también puedes registrar testimonios manualmente. Dos indicios distintos con confianza acumulada de 1,2 permiten cooperar o acusar, modificando la confianza hacia el protagonista. Abandonar es siempre posible; los casos caducan después de 72 horas. Exporta la crónica en Markdown. Las relaciones que cruzan los umbrales de confianza se registran diariamente. Los casos se conservan en el guardado; los guardados v0.5 reciben un estado narrativo vacío.
Limitaciones: el paradero incierto es un caso narrativo, no retira al personaje del mapa; los indicios son abstractos, no pruebas de culpabilidad. Los finales son decisiones del administrador, no historias generadas por LLM. No se ha comprobado el navegador ni Ollama real. Ejecuta `node test.mjs` para las pruebas de regresión.

## v0.7.0 — SWARM Studio

El centro de creación añade edición de nombre, profesión, facción y rasgos; edición de coordenadas y etiquetas, creación de nodos conectados, grafo de hasta 16 vínculos, inspector, métricas, simulación automática a 1/4/10 turnos por segundo, tres plantillas e importación JSON local (máximo 5 MB y 500 habitantes). Exporta antes de reemplazar el mundo. Los nuevos nodos admiten eventos e investigaciones, pero no cambian las rutinas laborales predefinidas. Importa únicamente archivos de confianza; la validación no constituye un esquema exhaustivo. El grafo se selecciona mediante el editor de habitantes.

Pruebas: `node test.mjs && node test-studio.mjs`. La interfaz se ha comprobado sintácticamente, no mediante navegador real; Ollama real sigue pendiente.

## v0.8.0 — Universal SDK

Instala Node.js 18+ (preferiblemente una versión LTS soportada) además de Python 3 para usar la API. El Studio sigue sin necesitar Node. Ejecuta el lanzador habitual y copia el token `SDK token` de la consola. El token cambia al reiniciar. No lo compartas ni lo incluyas en código público.

La API está en `http://127.0.0.1:8040/api/v1/`, requiere `Authorization: Bearer TOKEN` y no acepta orígenes web. El mundo del SDK es una instancia independiente en memoria; NO comparte estado con el Studio del navegador, ni persiste al reiniciar. Para juegos web puedes importar directamente `engine.mjs` desde el mismo origen, o integrar el SDK Node en un backend de confianza. No expongas el servidor en Internet.

| Método | Ruta | Datos |
|---|---|---|
| GET | status | turno y métricas |
| GET | agents | lista de agentes |
| GET | agents/0 | perfil y recuerdos, sin campo secrets |
| GET | world | mapa |
| POST | step | `{"count":3}` (1–24) |
| POST | event | `{"text":"Alarma","severity":0.7,"place":"bosque"}` |

Respuestas: `{"ok":true,"data":...}`; errores HTTP 400, 403, 404, 503. El API es administrativa: los recuerdos pueden contener información sensible; no es una frontera de privacidad entre agentes.

PowerShell, desde la carpeta descomprimida, en otra consola:

```powershell
$env:SWARM_TOKEN = 'TOKEN_DE_LA_CONSOLA'
node examples/game.mjs
python examples/simulation.py
```

Linux: `export SWARM_TOKEN='TOKEN_DE_LA_CONSOLA'` y los mismos comandos (python3 en vez de python).

Pruebas: `node test.mjs`, `node test-studio.mjs`, `python test-sdk.py` (puerto 8040 libre). Pendientes: sincronización Studio/API, persistencia SDK, límites de memoria a largo plazo, validación navegador y Ollama real. No hay soporte multiusuario ni despliegue público.

Corrección: se añadió studio.mjs a la lista de recursos permitidos del servidor (faltaba en v0.7).

## v0.9.0 — Professional Edition
Seis presets de experimentación sobre el mismo motor heurístico. En Professional Studio, selecciona un modo y 1–72 horas; compara el mundo actual con una copia perturbada, usando semilla 404. Exporta la serie temporal CSV. No son predicciones reales ni modelos sectoriales calibrados.

Estado SDK persistente en `~/.swarm404/state.json` (configurable mediante `SWARM_STATE_FILE`). Necesita Node.js. El token cambia al reiniciar. En Studio introduce el token de consola, descarga el estado y, tras editar, guarda en API. La revisión evita sobrescribir cambios externos; no hay sincronización automática. El guardado del navegador sigue siendo independiente. No ejecutes dos servidores sobre el mismo archivo. El archivo contiene información administrativa, incluidos secretos ficticios.

API adicional: GET `/api/v1/snapshot`; POST `/api/v1/replace` con `{revision,state}`; POST `/api/v1/compare` con `{kind,hours,seed}`. Todas requieren Bearer token. La API sigue siendo local, administrativa y de usuario único.

QA: `node test.mjs`, `node test-studio.mjs`, `node test-professional.mjs`, `SWARM_STATE_FILE=/tmp/swarm-test.json python test-sdk.py` (usa un archivo de pruebas nuevo). Pendiente navegador real, Windows, Ollama real, validación exhaustiva de importaciones y estrés.

## v1.0.0-rc.1
See QA.md and CHANGELOG.md for verified results and limitations. Python 3 and Node.js 22 recommended. Run `python server.py` (or `python3 server.py`) then open http://127.0.0.1:8040. Ollama optional. SDK token printed in terminal; never expose it publicly. Keep server on loopback. Run `node test.mjs`, `node test-studio.mjs`, `node test-professional.mjs`, `node test-release.mjs`, and `python test-sdk.py` with an isolated SWARM_STATE_FILE. Optional browser check: install Playwright and Chromium then run `python test-browser.py`. No license has been assigned by the author yet; do not assume permission to redistribute.

## RC2 — Autonomous Intelligence
El motor usa planificación por utilidad contextual: seis objetivos, prioridades críticas, penalización por peligro y continuidad durante desplazamientos. `autonomous=false` recupera las reglas previas. En Studio, selecciona un modelo Ollama y un personaje y pulsa «Solicitar objetivo a Ollama». El consejo caduca tras seis turnos, no ejecuta código y no sustituye necesidades críticas. No se consulta automáticamente al LLM por agente ni por turno. El plan es reactivo de un objetivo, no un planificador multietapa. Ejecuta `node test-autonomy.mjs` para verificar el módulo.

### RC3 — Deep Memory
En Studio, selecciona un agente y usa Buscar recuerdos o Ver conocimiento. Sin modelo, la búsqueda usa coincidencia léxica, confianza y antigüedad. Para reranking semántico opcional, instala un modelo de embeddings en Ollama (por ejemplo `ollama pull nomic-embed-text`), escribe su nombre en el campo correspondiente y busca. El proxy local restringe tamaño, origen y concurrencia. Si falla, se utiliza la búsqueda léxica. Se reordenan hasta 20 candidatos, no todos los recuerdos. Las conversaciones recuperan contexto léxico relevante. El grafo es una estructura JSON de observaciones, rumores, lugares y fuentes; no representa hechos verificados. Las contradicciones son candidatos por negación explícita, no inferencias lógicas. La consolidación elimina duplicados en la vista sin modificar los guardados. No se crean embeddings persistentes. Los secretos explícitos no se incluyen en la búsqueda; esto no garantiza que textos introducidos manualmente estén libres de información sensible.

## RC4 — Document Intelligence
En Studio, importa TXT/MD o pega texto. Sin Ollama, usa etiquetas `Personaje: Elena | agricultor`, `Personaje: Mateo`, `Lugar: Bosque`, `Organización: Consejo`, `Suceso: Ruido`, `Relación: Elena | Mateo | 0.6`. Cada línea genera una entidad o relación con referencia a su número de línea. JSON permite importar una propuesta con las cinco listas `agents`, `places`, `organizations`, `events`, `relations`. Revisa y edita el JSON antes de crear el mundo; la operación sustituye el mundo activo tras confirmación. Exporta antes para conservarlo.
PDF de texto: requiere Poppler (`pdftotext` en PATH; Linux Mint: `sudo apt install poppler-utils`). Máximo 2 MB, primeras 50 páginas y 200000 caracteres; sin OCR. Ollama opcional extrae propuestas de prosa de hasta 12000 caracteres; revisa fuentes y posibles invenciones. La extracción offline es por etiquetas, no NLP general. Organizaciones y sucesos quedan como notas de origen persistentes, no facciones ni hechos conocidos automáticamente. Las relaciones son dirigidas. No se asignan perfiles psicológicos desde la prosa todavía.

## RC5 — Advanced Planning
En Studio, selecciona un habitante y asigna una estrategia: reunir tres provisiones, ahorrar 30 monedas o ayudar a un aliado hambriento con confianza >= 0.3. Consulta o cancela el plan desde los botones. El motor busca acciones de coste mínimo sobre condiciones abstractas y reevalúa cada turno; los desplazamientos y compras se ejecutan en el mundo real simulado. Las necesidades críticas y el miedo prevalecen. Los objetivos se guardan y migran sin cambiar el esquema. API JS: `assignStrategy(s,id,objective)` desde `planning.mjs`. Los objetivos se asignan manualmente; no hay búsqueda de rutas alternativas por peligro, planificación temporal exacta, negociación ni GOAP generativo. El coste abstracto no equivale al número real de turnos.

## RC6 — Synchronization & Research

### Estado compartido y recuperación
Requiere Python y Node.js 22 recomendado. Ejecuta `INICIAR.bat` o `sh iniciar.sh` y copia el token de la consola al campo Estado compartido SDK. Descarga primero el estado API (confirma la sustitución del mundo local; exporta tu mundo antes). Activa sincronización para consultar la revisión del servidor cada 2 segundos. Los cambios locales se suben con control de revisión; si solo cambia la API se descarga el estado nuevo. Si ambos mundos cambian, se pausa la sincronización y la simulación sin fusionar ni sobrescribir cambios. Exporta el mundo local, descarga la versión remota y decide qué conservar. El botón Desactivar evita nuevos ciclos; una solicitud ya enviada puede terminar. Los borradores de formularios no aplicados y las conversaciones de sesión no se sincronizan. No es un sistema multiusuario en tiempo real.

El servidor conserva hasta cinco puntos de restauración en su archivo de estado (`~/.swarm404/state.json`, configurable mediante `SWARM_STATE_FILE`). Para crearlos, guarda primero los cambios locales; pon un nombre y pulsa Crear punto. Restaurar requiere confirmar y una revisión vigente. La restauración incrementa la revisión; no retrocede el contador. Exporta una copia independiente si quieres conservar más puntos. No comparte archivos entre equipos ni sustituye un backup externo. El estado contiene secretos ficticios, no lo publiques sin revisar. La persistencia usa escritura temporal y renombrado; no garantiza recuperación frente a todos los fallos de disco.

### Research Lab
Selecciona modalidad, horas (1–72) y semillas únicas (1–8, enteros de 32 bits sin signo). Cada semilla compara un par control/intervención desde el mismo estado inicial. El lote tiene un límite de 300.000 agente-turnos totales. El gráfico muestra la media por hora; el resumen contiene media, desviación estándar muestral (0 con una semilla), mínimo y máximo de cada escenario y diferencias emparejadas. No es inferencia estadística, validación empírica ni predicción. Se conserva el mundo inicial para repetir exactamente el experimento con esta versión del motor. El historial local retiene hasta cinco experimentos, sujeto a cuota y tamaño; si falla el almacenamiento se conserva en memoria. Exporta CSV con una fila por semilla/hora/métrica o JSON completo con estado inicial y resultados. El JSON incluye secretos de los agentes. Los lotes se ejecutan sin LLM y pueden bloquear brevemente la interfaz; no se modifican los agentes del mundo activo.

### API adicional (Bearer token, localhost)
- `GET /api/v1/revision`, `GET /api/v1/checkpoints`.
- `POST /api/v1/checkpoint` con `{revision,label}`.
- `POST /api/v1/restore` y `POST /api/v1/deleteCheckpoint` con `{revision,id}`.
- `POST /api/v1/research` con `{kind,hours,seeds}`; devuelve estado inicial, series, estadísticas y resultados de cada semilla; no cambia revisión ni partida.
- Los clientes `sdk/client.mjs` y `sdk/client.py` incluyen métodos correspondientes. Conflictos devuelven HTTP 400 para conservar compatibilidad con RC anteriores.

Pruebas: `node test-research.mjs`, todas las suites `test*.mjs`, `python test-sdk.py`. El workflow incluye prueba de navegador con sincronización y restauración. En este entorno, Chromium bloquea localhost; Windows, Ollama real y QA visual siguen pendientes.

## RC7 — Premium Studio
Command Center con 13 áreas enlazadas; tema claro/oscuro con preferencia local; diseño adaptable. Habitantes: filtro por nombre/profesión/facción e ID, paginación de 24 tarjetas y acceso al editor. Mapa: nodos interactivos accesibles por teclado, agrupación por ubicación, inspector de riesgo y ocupantes, seguimiento y zoom. El mapa es esquemático, no un motor 3D. Grafo de conocimiento de la selección (captura al pulsar Ver conocimiento), inspector de objetivos y estrategias, y tarjetas de diferencias/DE de investigación. El editor conserva las capacidades de RC6; no se modificó el esquema de estado ni el motor. Los guardados locales se cargan mediante validación.
Pruebas: `node test-premium.mjs`; `python test-offline-ui.py` (Playwright/Chromium; prueba DOM offline, sin HTTP ni almacenamiento persistente); `python test-browser.py` (HTTP real). La API local, autenticación, SDK y persistencia se prueban por separado mediante `python test-sdk.py`. El entorno bloqueó navegación Chromium a localhost; no certificamos integración completa navegador/API, Windows, Ollama real ni seguridad externa.

## RC8 — Game Integration
Arranca `INICIAR.bat` (Windows) o `sh iniciar.sh` (Linux); en Studio pulsa «Abrir demo jugable» o abre `http://127.0.0.1:8040/game.html`. **La aldea que escucha** es una demostración 2D de investigación por turnos sobre el motor real. El viajero empieza en Plaza con tres provisiones. Habla con habitantes presentes, reúne dos indicios de personas distintas, concilia/acusa cuando la confianza acumulada es >= 1.2 o abandona. La resolución cambia las relaciones entre habitantes. Viajar por una conexión o esperar avanza el motor; hablar, donar e investigar no avanzan el reloj. El mundo sigue procesando economía, miedo, rumores, rutas, planificación y casos al avanzar turnos. Alertar del peligro afecta al lugar y a los testigos. Los casos caducan según el motor. La demo tiene guardado local independiente, no comparte automáticamente la partida con Studio ni el servidor SDK. El mapa es esquemático, no un videojuego 3D completo. Ollama opcional mediante el mismo proxy local; sin modelo utiliza respuesta heurística. No se asigna automáticamente una estrategia narrativa nueva a cada agente.

### SDK embebido JavaScript
`game-sdk.mjs` exporta `GameSession`, `mysteryDemo`, `positions3D`, `syncThree`. Se utiliza directamente desde un juego web o Node.js (no necesita el servidor REST). Ejemplo ejecutable: `node examples/game-local.mjs`. `view()` devuelve una copia del estado de presentación, sin incluir el campo secrets ni memoria administrativa. No constituye una frontera de seguridad: el motor y los guardados completos están en el cliente, y textos libres pueden contener información sensible. Para integraciones con Studio/API usa los clientes administrativos de RC6 o implementa un intercambio explícito de snapshots con revisión. `GameSession` acepta una instancia `Swarm` válida y una posición/inventario de jugador; `save()` y `restore()` conservan el estado del juego y del motor con validación existente. Los guardados del juego no son guardados directos de Studio.

```js
import {mysteryDemo,syncThree} from './game-sdk.mjs';
const game=mysteryDemo();
game.travel('mercado');
game.wait(2);
const state=game.view(); // agentes, mapa, peligros, casos, eventos y jugador
// Adaptador para Three.js: npcMeshes es Map<number, THREE.Object3D> creado por tu juego.
// Cada objeto debe ofrecer position.set(x,y,z). Llama después de cada turno:
// syncThree(state,npcMeshes,{scale:0.1});
```

El adaptador no carga Three.js ni construye geometría, animaciones, navegación continua o colisiones; transforma los nodos del mundo a coordenadas X/Z. Prueba con objetos compatibles simulados, no con el renderer real de Three.js. No se modifica el código de videojuegos existentes ni se publica en GitHub. Las facciones y alianzas siguen siendo gestionadas por el motor; la demo no revela facciones secretas en sus tarjetas. La demo incluye un caso inicial y permite abrir nuevas disputas, no una campaña completa. Pruebas: `node test-game.mjs`, `python test-game-ui.py` (Chromium offline), `python test-sdk.py` y `python test-browser.py` (HTTP real). La última sigue bloqueada en el entorno de ejecución; el workflow contiene el recorrido de guardado y restauración en navegador para CI.
