# Plan incremental de implementación

Estado: **aprobado explícitamente el 2026-11-27**. Se autoriza implementación dentro del plan y ajustes necesarios de `.gitignore`. Resolver las decisiones que bloqueen cada etapa antes de comenzarla; nuevas dependencias, operaciones destructivas y publicación conservan su aprobación separada. Desde el 2026-11-28 se autorizan commits locales por unidad coherente en `develop`, sin push ni cambios de rama (D16). Q04 y Q05 quedaron resueltas en D15 y D17.

## Secuencia y criterios de aceptación

| Etapa | Entrega | Criterios de aceptación | Requisitos |
| --- | --- | --- | --- |
| 0 | Cierre de discovery | Plan aprobado; resolver bloqueos de DECISIONS.md antes de la etapa afectada | P1–P12 |
| 1 | Fundamentos CLI | Help/version y comandos probados por interfaz pública; wizard extensible con prompts sustituibles; cancelación sin escribir | P1,P2,P4 |
| 2 | Core y contratos mínimos | Definiciones validadas, errores por referencias inexistentes, registro de adaptadores, generación determinista sin I/O de escritura | P3,P9 |
| 3 | Planificador y manifiesto | Tests de rutas, conflictos, ownership, esquemas desconocidos y estado de recuperación; home real intacto | P5,P11 |
| 4 | Primer adaptador OpenCode | Fixtures global/proyecto; instalación repetida sin duplicados; smoke test nativo con versión registrada | P2,P3,P5,P8,P9 |
| 5 | Ciclo de vida completo | Update/uninstall preservan cambios ajenos; obsoletos seguros; fallos parciales y cancelación probados; manifiesto consistente | P6,P7,P11 |
| 6 | Adaptadores restantes | Codex y Claude incrementalmente; golden files, conflictos entre herramientas y advertencias de limitaciones. Copilot en VS Code diferido fuera del MVP (D30) | P2,P3,P8,P9 |
| 7 | Core de ingeniería completo | Cinco roles, doce skills y tres harnesses; ODD/TDD, referencias y puntos humanos validados sin dependencias Gentle AI | P8,P9,P10 |
| 8 | Distribución y documentación | CI con tipos/tests/build; paquete instalable en entorno aislado; receta Homebrew y publicación autorizadas antes de certificar distribución | P1,P11,P12 |
| 9 | Evaluación real | Evidencia comparable con/sin kit y diferentes modelos; límites documentados; decisión humana sobre adopción en equipo | P12 |

Las etapas 2–4 utilizan un subconjunto mínimo de definiciones para validar el recorrido completo antes de redactar todo el Core. El orden detallado de los adaptadores restantes puede ajustarse por evidencia, sin ampliar alcance.

D30 (2026-12-01) reduce los destinos del MVP a OpenCode, Codex y Claude Code. No se implementará ni validará el adaptador Copilot en VS Code como parte de esta entrega; su investigación previa se conserva como referencia futura. Los demás requisitos y las validaciones nativas pendientes siguen vigentes.

## Disciplina de pruebas

Para cada comportamiento implementable con una prueba determinista: observar RED por la causa esperada, GREEN y REFACTOR. Incluir regresión del comportamiento existente que comparta código modificado. No exigir una prueba artificial para documentación pasiva; comprobar estructura y consistencia.

| Categoría | Evidencia esperada |
| --- | --- |
| Unitarias | Contratos, referencias, capacidades, checksums, validación de manifiesto y pasos |
| Adaptadores/golden | Bytes estables por herramienta y alcance; archivos y advertencias esperados |
| Integración CLI | stdout, stderr, código de salida y efectos en disco |
| Ciclo de vida | Setup → repetición → modificación manual → update → uninstall |
| Seguridad | Escapes, symlinks, manifiestos manipulados, conflictos y cambios posteriores al plan |
| Recuperación | Fallos inyectados por operación e interrupciones; nada ajeno eliminado |
| Combinaciones | Todas las herramientas/alcances soportados y sus selecciones múltiples, incluyendo destinos compartidos |
| Distribución | Compilación, contenido del paquete y ejecución fuera del árbol fuente |
| Manuales | Descubrimiento de agentes/skills, delegación y permisos en runtimes reales |

Las pruebas de filesystem usan raíces temporales y home/configuración aislados; no heredan credenciales reales. Los tests de renderizado no necesitan red ni modelos. Las pruebas manuales autenticadas requieren autorización del usuario y nunca se declaran aprobadas por inferencia.

## Quality gates previstos

Chequeo de tipos separado de Vitest, suite pertinente, compilación y revisión de cambios. Comandos actuales: `npm run typecheck`, `npm test` (compila y ejecuta la suite), `npm run test:unit` y `npm run test:integration`. Los resultados observados de la etapa 1 están en `odd/tasks/cli-foundations.md`.

Los gates automáticos detectan errores comprobables; no garantizan que un modelo siga una instrucción Markdown. Si falta evidencia, la entrega queda explícitamente pendiente.

## Aprobaciones

- Etapa 1: plan, versiones y dependencias concretas aprobados; requisitos Q01 y Q09 resueltos.
- Durante ejecución: cambios de alcance, nuevas dependencias y operaciones destructivas requieren autorización.
- Commits locales por unidad coherente autorizados en `develop` (D16); sin push ni cambios de rama. Releases y publicación requieren autorización explícita independiente.
- Si una herramienta no soporta el comportamiento necesario, presentar la limitación y alternativa antes de implementarla.

## Estado inicial

La etapa 1 tiene dependencias instaladas y CLI implementada: ayuda/versión, comandos, wizard extensible y cancelación. Chequeo de tipos, build y 25 tests pasan; una verificación independiente probó el wizard en PTY y confirmó la corrección de opciones desconocidas. Instalación/update/uninstall todavía no escriben configuraciones y devuelven una limitación explícita. El empaquetado solo se comprobó con `npm pack --dry-run`, no mediante publicación o instalación del paquete.

La revisión nativa adicional de la etapa 1, consentida por el usuario, cerró sin hallazgos en sus cuatro perspectivas y con confirmación nativa de cierre; las actualizaciones documentales posteriores no forman parte de ese candidato. El asistente no realizó commits ni publicación. La licencia MIT (D13) y la referencia fija v5.0.0 (D14) cerraron Q03.

## Etapa 2: comprobaciones funcionales

Se implementaron `parseCore`, el contrato `ProviderAdapter` y `createAdapterRegistry`. El [formato del Core](CORE_FORMAT.md) documenta el esquema mínimo, las referencias sin expansión y los límites. Los fixtures y el adaptador de prueba son propios; no se distribuyen agentes incompletos ni se afirma soporte de runtimes.

Pasan chequeo de tipos, compilación y 54 tests (25 existentes y 29 nuevos). RED observado: 22 fallos del parser y 6 fallos del registro antes de implementar sus comportamientos. No se modificó la CLI ni se agregaron dependencias. No hay instalación real ni generación nativa todavía. Q04/Q05, inicialmente bloqueantes para la etapa 3, quedaron aprobadas posteriormente (D15/D17).

La evaluación nativa devolvió `medium`, `review_due=false` (`under_budget`): no requirió iniciar otra revisión. No equivale a un review aprobado ni a autorización para publicar. Los límites de la matriz de compatibilidad siguen pendientes de pruebas en runtimes reales.

## Etapa 3: comprobaciones funcionales

Primer incremento (`0a09814`): [plan puro de instrucciones compartidas](INSTALLATION_PLANNING.md), con consentimiento ligado al archivo, ownership por checksum y preservación literal del texto ajeno. RED observado: 23 fallos y un caso sin cambios ya satisfecho; GREEN: 24 pruebas nuevas. Verificación independiente sin bloqueadores: seis pruebas adicionales incorporadas, 84 tests totales. La revisión adicional de claridad quedó incompleta tras un reintento; el usuario autorizó avanzar dejándola pendiente, sin declararla aprobada.

Segundo incremento (`6d4a8dc`): esquema de manifiesto, raíces explícitas, selección de herramientas, ownership y colisiones léxicas. RED 38 → GREEN 38; 48 sondas independientes añadidas, 170 tests totales/tipos/build pasan. Evaluación nativa `medium`, `under_budget`, sin nueva revisión.

Tercer incremento: planificador de solo lectura para destinos, symlinks, conflictos y snapshots. RED 12 → GREEN 12 pruebas de integración aisladas; 15 sondas independientes adicionales incorporadas, sin bloqueadores. Pasan 197 tests, tipos y build en Node 24/macOS. No hay escrituras de instalación ni persistencia de manifiestos; estas corresponden a etapas posteriores. No se certificaron Linux/Windows ni runtimes de proveedores. La siguiente etapa es el primer adaptador OpenCode y su recorrido de instalación; sus pruebas nativas y versiones objetivo siguen sujetas a Q02.

## Etapa 4: primer incremento, no completada

Se implementó el [renderizador OpenCode V2](OPENCODE_ADAPTER.md) para agentes y skills, con IDs `koard-*`, modos explícitos y delegación limitada dentro del kit según D18. Registro interno y raíces explícitas; sin cambios en la CLI ni configuración ajena. RED 9 → GREEN 9; cinco sondas independientes incorporadas, sin bloqueadores. Pasan 211 tests, tipos y build en Node 24/macOS.

Segundo incremento: reglas autónomas referenciadas directamente por agentes incorporadas al prompt (D19), con cuerpos literales, orden estable y procedencia. Sin cambios en instrucciones compartidas ni carga anticipada de skills. Fixtures de autorización y test-first adaptadas de la referencia fija Gentle AI; no son el catálogo completo. RED 5 → GREEN 5; verificación independiente sin bloqueadores y diferencial contra `3e4aa16`: agentes/skills sin reglas conservan bytes, procedencia y advertencias. Sonda de saltos de línea y contenido literal incorporada como regresión.

Tercer incremento: representación de harnesses como skills bajo demanda (D20), con referencias del orquestador, nombres separados y rechazo de colisiones. Fixture de feature-development con objetivo, pasos, checks y aprobaciones; sin catálogo completo, cambios de permisos ni resolución implícita de Q06. RED 5 → GREEN 5; verificación independiente sin bloqueadores, cinco sondas exitosas y diferencial frente a `45b35c0`: agentes, skills y reglas sin harnesses conservan bytes, procedencia y advertencias. Regresión de múltiples harnesses y texto literal incorporada.

Cuarto incremento: servicio interno de instalación inicial OpenCode con Core y raíces explícitos, manifiesto persistido y repetición idéntica sin escrituras. Reserva exclusiva, publicación sin sobrescritura y rollback de creaciones verificables; estados inciertos bloqueados con journal pendiente. No instala fixtures desde CLI ni habilita update/uninstall. Ver [contrato y límites](INSTALLATION_PLANNING.md#servicio-inicial-opencode).

Evidencia: RED 8 → GREEN 8, regresión de reemplazo externo RED → GREEN y fallo de publicación del manifiesto RED → GREEN. Verificación independiente detectó ese último bloqueo: el temporal de control usaba el lector de archivos administrados; se corrigió con allowlist de temporales y recheck limitado exitoso. Sin bloqueadores pendientes dentro del alcance inicial; recuperación automática y prueba nativa siguen pendientes.

Quinto incremento: [catálogo mínimo real](CORE_CATALOG.md) para el flujo de features: cinco roles, tres skills, tres reglas y un harness. Loader de assets del paquete reutiliza el parser; integración aislada con generación e instalación. Q06 resuelta en D21: una corrección y una nueva comprobación, luego bloqueo si vuelve a fallar. Las fixtures anteriores conservan sus casos de prueba y no son el catálogo.

Sexto incremento (D23): setup interactivo OpenCode por proyecto con catálogo real, vista previa, advertencias y confirmación negativa por defecto. Rechaza global, otras herramientas y selecciones mixtas antes de escribir. Reutiliza el servicio para conflictos, revalidación, manifiesto y repetición idéntica; no cambia el instalador.

Evidencia: RED 9 → GREEN 18 en pruebas focalizadas; 243 tests, tipos y build pasan. Verificación independiente: 24 sondas, nueve diferenciales de comandos y cuatro comparaciones de ayuda frente a `dbf39dc`. PTY aislado con dimensiones explícitas confirma No por defecto → 130 sin archivos, Sí → instalación 0 y repetición → sin cambios 0. Los fallos iniciales de preparación de probes/PTY se corrigieron sin cambios funcionales; no son evidencia de fallos del producto. Esta prueba CLI no certifica el runtime OpenCode.

Pendientes: completar el catálogo aprobado, resolución global automática, demás herramientas desde CLI, recuperación automática tras reiniciar y smoke nativo con versión registrada. Las capacidades de runtime siguen no verificadas. Estos incrementos no completan la etapa 4 ni el MVP.

## Etapa 5: uninstall inicial

D24 incorpora desinstalación OpenCode por proyecto con selección explícita, plan, confirmación negativa por defecto, manifiesto y journal de recuperación. Los conflictos bloquean toda la operación; archivos ajenos y directorios se conservan. Update, global y recuperación automática siguen pendientes. Pruebas iniciales: RED 8 → GREEN 8 del servicio y RED 4 → GREEN 4 de CLI; suite de 255 tests, tipos y build pasan antes de verificación independiente.

Verificación independiente: 34 sondas, tres escenarios PTY y nueve diferenciales. Detectó un cambio de permisos durante aplicación que no se contrastaba antes del borrado; regresión RED → GREEN, comparación de permisos añadida y recheck limitado aprobado. Resultado final: 256 tests, tipos y build pasan; S1–S4 verificados sin bloqueos pendientes. Sin instalación ni desinstalación en configuraciones reales.

## Etapa 5: update inicial

D25 conecta actualización OpenCode por proyecto desde el catálogo empaquetado: selección explícita, plan de cambios y confirmación negativa por defecto. Reutiliza generación, planificación y validación; comparte el guard de ownership con uninstall. Reserva journal con backups y restaura cambios propios verificables ante error, conservando evidencia si la recuperación es incierta. Global, descarga del ejecutable y recuperación automática quedan fuera. RED 8 → GREEN 8; 264 tests, tipos y build pasan antes de verificación independiente.

Verificación independiente: 35 sondas y nueve diferenciales; se completaron las comprobaciones pendientes de PTY y fallos sin correcciones de producto. Trece pruebas focalizadas cubren rollback tras crear/reemplazar/retirar, escritura parcial, limpieza posterior al commit y reserva concurrente. PTY desde 0.0.9: No → 130 sin cambios, Sí → 0 y manifiesto 0.1.0, repetición → 0 sin cambios. Resultado final: 269 tests, tipos y build pasan, S1–S4 verificados. Los errores iniciales de fixtures/harness fueron de preparación de las sondas, no defectos del producto.

## Comprobación nativa parcial — 2026-11-29

En un proyecto local elegido por el usuario, con autorización expresa para leer la configuración habitual y sin modelos ni reutilización de sesiones, OpenCode 2.2.6 descubrió los cinco agentes instalados desde el paquete local y sus reglas de delegación. PTY confirmó setup, repetición, update sin cambios, cancelaciones y uninstall; después de retirar el kit desaparecieron sus agentes del listado. Los archivos previos rastreados y el contenido sin seguimiento bajo `src` se conservaron. El paquete reutilizó dependencias existentes: todavía no certifica una instalación independiente.

El listado nativo de skills devolvió cero entradas aun con ubicación explícita; registro/carga del harness y enforcement siguen pendientes. Se conservó un `.atl/` nuevo de origen no determinado y los directorios vacíos que uninstall retiene por contrato. Evidencia y límites en [compatibilidad](PROVIDER_COMPATIBILITY.md#prueba-local-autorizada--2026-11-29). No se cierra la etapa 4 ni el MVP.

## Prueba positiva con modelo — 2026-11-30

Con autorización de GPT-5.6 Sol y autenticación humana en un perfil temporal separado, OpenCode 2.2.6 cargó realmente `koard-odd` y `koard-harness-feature-development`, y el orquestador delegó una única tarea sintética al arquitecto. Una verificación independiente confirmó modelo, parentesco y resultados nativos: raíz e hijo usaron `openai/gpt-5.6-sol`. No hubo llamadas del hijo a herramientas ni cambios en el código del backend. Se retiró el kit al terminar.

La prueba fue acotada mediante permisos temporales, sin shell, edición ni herramientas externas. No se observó una delegación prohibida rechazada: la respuesta del modelo sobre su inventario no reemplaza esa evidencia. Permanecen pendientes el caso negativo, las otras skills, una tarea real y la instalación independiente del paquete. [Detalle de evidencia y límites](PROVIDER_COMPATIBILITY.md#prueba-con-modelo-y-perfil-temporal--2026-11-30). No se cierra el MVP.

## Adaptador Codex: generación inicial — 2026-11-30

Actualización D27: se habilita el ciclo de vida por proyecto para una única herramienta, con servicios transaccionales compartidos y wrappers OpenCode preservados. Pruebas y progreso en `odd/tasks/codex-project-lifecycle.md`; no habilita combinaciones, alcance global ni certificación nativa. El historial de generación y pruebas parciales sigue abajo.

D26 autoriza la entrada mediante skill explícita y límites de delegación por instrucciones. El [renderizador por proyecto](CODEX_ADAPTER.md) produce cuatro roles, la skill de orquestación y skills/harnesses del Core sin escritura ni cambios en servicios o CLI. La validación nativa y el alcance global siguen pendientes; no se cierra la etapa 6. CI permanece diferida por decisión del usuario.

El intento nativo aislado posterior quedó bloqueado antes del descubrimiento: tanto el ejecutable con `--version` como un control `/usr/bin/true` terminaron con señal 6 bajo Seatbelt estricto. No se inició el servidor, no se usaron credenciales ni inferencia y no se ampliaron permisos. [Evidencia y límites](CODEX_ADAPTER.md#intento-aislado--2026-11-30).

El diagnóstico posterior resolvió el arranque de `--version` permitiendo lectura del directorio raíz literal y metadatos de los ancestros del temporal, sin lectura de sus descendientes. App-server ahora informa un bloqueo explícito al consultar `/etc/codex/requirements.toml`; no se concedió acceso a configuración de sistema. Hace falta resolver ese límite de autorización antes de continuar. [Diagnóstico](CODEX_ADAPTER.md#diagnóstico-del-arranque-aislado--2026-11-30).

Tras autorizar únicamente la lectura del archivo de requisitos, Codex 0.149.0 descubrió las cinco skills del kit en el proyecto temporal, sin errores. Una repetición con confianza limitada al proyecto descartable terminó con código 0 y stderr vacío. No hubo inferencia ni instalación real. Roles, política de invocación y delegación siguen sin prueba nativa: `config/read` no expuso un registro de roles. [Evidencia](CODEX_ADAPTER.md#descubrimiento-nativo-de-skills--2026-11-30).

La prueba posterior con duplicados controlados produjo cuatro diagnósticos nativos de colisión, demostrando descubrimiento y parseo de los originales de los cuatro especialistas. Se retiraron las copias, se preservaron los originales y el nuevo arranque terminó sin advertencias. No demuestra aplicación efectiva de instrucciones ni delegación; tampoco se usó inferencia. [Evidencia y límite](CODEX_ADAPTER.md#descubrimiento-y-parseo-de-especialistas--2026-11-30).

## Adaptador Claude: generación inicial — 2026-11-30

Actualización D29: ciclo de vida por proyecto integrado en CLI/servicios para selección única, sin adoptar instalaciones manuales. La evidencia nativa acotada y sus límites se registran en [Claude Code](CLAUDE_ADAPTER.md#pruebas-nativas-acotadas--claude-code-21325). La restricción de especialistas requiere evidencia independiente; no se da por certificada con su autorreporte.

D28 acepta el [renderizador puro por proyecto](CLAUDE_ADAPTER.md), la entrada principal explícita y el límite de delegación cuando se invoca como subagente. Se generan nueve archivos sin tocar configuración real, sin registro en CLI ni servicios. Las pruebas verifican generación, no runtime. Continúan pendientes instalación, validación nativa, alcance global y certificación de la etapa 6; CI permanece diferida.

## Etapa 7: skills y harnesses — 2026-12-01

Se amplía el catálogo a doce skills y tres harnesses, con carga bajo demanda y referencias desde los roles. Se agregan los workflows `bug-fixing` y `refactoring`, conservando autorización, trabajo inline por defecto y una corrección acotada. Un incremento posterior autorizado con “agregmosla” añade las cinco reglas restantes: arquitectura, testing, dependencias, errores y mantenibilidad. El contenido previsto queda en cinco roles, doce skills, ocho reglas y tres harnesses. La evaluación nativa sigue pendiente; no se certifica la etapa completa ni se modifican instalaciones reales. Ver [catálogo actual](CORE_CATALOG.md).

## Instalación independiente del paquete — 2026-11-30 (evidencia del catálogo mínimo)

**Paquete local 0.1.0 comprobado fuera del árbol fuente, con dependencias propias.** En macOS ARM64, Node 24.21.0 y npm 11.19.0, se compiló el proyecto y se generó un tarball con `npm pack --ignore-scripts`. Se instaló en un consumidor temporal vacío con `npm install <tarball> --ignore-scripts --omit=dev --no-audit --no-fund`, usando HOME, configuración de npm, caché y TMPDIR temporales, entorno limpio y registro público explícito. No se usaron credenciales de npm, enlaces al `node_modules` de desarrollo, instalaciones globales ni publicación.

- El tarball incluyó 41 archivos: 25.835 bytes comprimidos y 95.616 bytes descomprimidos. Se comprobaron ejecutable, catálogo, README, licencia y avisos de terceros.
- npm instaló nueve paquetes contando koard-kit. Se verificaron las versiones directas `@clack/prompts` 1.9.0, `commander` 15.1.0 y `yaml` 2.9.1; sus módulos resuelven dentro del consumidor. Los enlaces del árbol instalado también apuntan dentro de él. TypeScript, Vitest y `@types/node` no estaban instalados.
- El ejecutable `node_modules/.bin/koard-kit` pasó versión, ayuda y rechazo no interactivo de setup/update/uninstall. El loader y renderizador del paquete instalado produjeron nueve archivos desde cinco agentes, tres skills, tres reglas y un harness.
- Ocho escenarios PTY pasaron: setup cancelado, setup aceptado, repetición, update cancelado, update sin cambios, update bloqueado por edición manual, uninstall cancelado y uninstall aceptado. Se contrastaron los nueve outputs con el catálogo empaquetado y los checksums del manifiesto. Las operaciones sin cambios conservaron bytes y mtime; el conflicto bloqueó antes de confirmar; los archivos ajenos sobrevivieron al ciclo completo.
- El único fallo de preparación fue una ruta temporal mal escrita al lanzar el ensayo, corregida antes de ejecutar las comprobaciones. No hubo fallos de producto ni correcciones de código. Build y revisión estructural documental pasaron; no se repitió la suite del repositorio porque no cambió código. El temporal de este ensayo se eliminó al terminar.

Este resultado cierra la comprobación local de dependencias independientes, no la etapa 8: quedan CI, otras plataformas, receta Homebrew y decisiones/autorización de publicación. No se ejecutó OpenCode ni se consumieron tokens de modelos en este ensayo; el backend y el perfil autenticado temporal de la prueba anterior no se utilizaron. No se certifica el MVP ni una release.
