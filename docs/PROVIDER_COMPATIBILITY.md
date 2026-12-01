# Compatibilidad de herramientas

Evidencia documental consultada el 2026-11-26; consolidada el 2026-11-27.
Las versiones mínimas y la matriz de sistemas operativos siguen pendientes. “Documentado” no significa certificado por koard-kit. OpenCode 2.2.6 tiene evidencia de descubrimiento de agentes, carga efectiva de ODD y del harness de features, y delegación orquestador → arquitecto. El rechazo efectivo de delegación desde especialistas todavía no fue observado; los ensayos y sus límites están detallados abajo.

Actualización 2026-11-28: [primer renderizador OpenCode V2](OPENCODE_ADAPTER.md), con golden files y permisos de delegación dentro del kit (D18). Descubrimiento, enforcement y versión mínima siguen sin certificación nativa. No instala ni modifica configuración real.

## Claude Code — renderizador por proyecto

Actualización D29: ciclo de vida por proyecto habilitado, con una única herramienta por manifiesto y sin adopción de instalaciones manuales. Claude Code 2.1.325 descubrió los cinco agentes y cuatro skills en una copia aislada; dos ensayos con modelo comprobaron carga de ODD/harness, delegación al arquitecto y rechazo nativo de Explore desde el orquestador. El ensayo del especialista no produjo delegación, pero su autorreporte no certifica enforcement. [Detalle y límites](CLAUDE_ADAPTER.md#pruebas-nativas-acotadas--claude-code-21325). El párrafo siguiente conserva el estado histórico D28.

D28 incorpora [generación pura de cinco agentes y cuatro skills](CLAUDE_ADAPTER.md), con entrada explícita `claude --agent koard-orchestrator`. Las restricciones de tipos delegables solo aplican al hilo principal; no se certifica esa restricción cuando el orquestador es un subagente. Los especialistas declaran denegación de Agent. Documentación consultada el 2026-11-30; descubrimiento, ejecución, carga de skills y enforcement siguen sin prueba nativa. Sin instalación, registro CLI ni versión mínima certificada.

## Prueba aislada de OpenCode 2.2.6

El 2026-11-28 se confirmó `opencode v2.2.6` del binario instalado por Homebrew, en macOS ARM, como primera referencia autorizada (D22). No certifica una versión mínima ni compatibilidad completa.

- Entorno limpio con `env -i`, HOME/XDG/TMPDIR temporales y sandbox sin red, sin lectura del HOME real ni rutas de configuración del sistema seleccionadas, y escrituras limitadas al temporal. Una lectura de un archivo existente del repositorio y una escucha loopback devolvieron `EPERM`; no se usaron credenciales ni sesiones existentes.
- El loader y servicio de instalación actuales generaron los nueve archivos del catálogo en el proyecto temporal: cinco agentes y cuatro skills, incluido el harness.
- `opencode debug agents --standalone` terminó con código 1 y stdout vacío: `EPERM: operation not permitted, posix_spawn` al intentar iniciar otro proceso OpenCode. No se redujeron las restricciones. La causa precisa dentro del sandbox no se determinó.
- No quedó demostrado descubrimiento, parsing nativo, modos, permisos, carga de skills ni enforcement. El fallo previo al descubrimiento no demuestra incompatibilidad del catálogo. No se ejecutó la variante global ni llamadas a modelos.

Siguiente comprobación pendiente: establecer un mecanismo de inspección nativa que respete el aislamiento autorizado. La generación e instalación aisladas no sustituyen esa evidencia. D23 permite continuar con setup OpenCode por proyecto desde CLI, mostrando esta limitación antes de confirmar.

### Diagnóstico posterior — 2026-11-29

**La validación nativa continúa bloqueada; no se ejecutó OpenCode en este intento.** El perfil exacto del ensayo anterior no quedó conservado y su temporal fue eliminado. No se atribuye el `posix_spawn` anterior a una causa determinada.

Se identificó el ejecutable directo de Homebrew 2.2.6 como un archivo Mach-O ARM64, sin invocar el wrapper ambiental. La versión del paquete no sustituye una nueva comprobación de versión en ejecución.

Un perfil nuevo de sandbox con denegación por defecto permitió únicamente el temporal, lecturas acotadas de binarios/bibliotecas y ejecución de procesos específicos; no habilitó red, lectura del HOME real ni escrituras fuera del temporal. No es una reproducción exacta del perfil anterior. Antes de invocar OpenCode, el proceso de control debía comprobar lectura/escritura local y rechazo de lectura del repositorio y de escucha loopback.

El proceso de control terminó con código 134 (`SIGABRT`), sin stdout ni stderr y antes de validar esas condiciones. La operación concreta que provocó el aborto sigue desconocida. Se omitieron versión, ayuda, rutas y descubrimiento de OpenCode; no se ampliaron permisos ni se usaron modelos, credenciales o sesiones existentes. No quedaron procesos de la sonda activos.

Para continuar se necesita un entorno aislado operativo y controles de contención aprobados. Descubrir agentes o inspeccionar permisos no demostraría por sí solo enforcement ni carga efectiva del harness. Las pruebas autenticadas conservan su autorización separada. El recorrido de lifecycle ya probado por la CLI no certifica estas capacidades nativas.

### Prueba local autorizada — 2026-11-29

**Descubrimiento de agentes confirmado; skills y enforcement siguen sin verificar.** El usuario seleccionó un proyecto local existente y autorizó ejecutar OpenCode con su configuración habitual, sin invocar modelos ni reutilizar sesiones. Este ensayo no fue aislado del entorno global y no sustituye la prueba de sandbox anterior.

- Entorno observado: macOS 26.0.1 ARM64, Node 24.21.0 y `opencode v2.2.6`, usando el ejecutable directo de Homebrew, no el wrapper ambiental. `debug agents --standalone` inició un servidor privado y terminó con código 0.
- Se compiló koard-kit 0.1.0 y se extrajo su paquete local producido por `npm pack --ignore-scripts`. La ejecución fuera del árbol fuente reutilizó `node_modules` mediante un enlace desde el temporal: demuestra contenido y ejecución del paquete, **no una instalación independiente de dependencias**. No hubo publicación ni cambios en las dependencias del proyecto de prueba.
- PTY 40×160, selección explícita OpenCode/Project: setup con No predeterminado → 130; setup con Sí → 0 y nueve archivos administrados. Repetición → 0 sin cambios. Update con No → 130 y con Sí → 0 sin cambios porque catálogo y versión eran idénticos; no fue una prueba de migración entre versiones. Uninstall con No → 130; con Sí → 0 y eliminación de los nueve archivos y manifiesto. Repetición y operaciones canceladas conservaron bytes y mtime de los archivos administrados.
- Antes de instalar y después de desinstalar, el listado nativo no contenía agentes `koard-*`. Durante la instalación aparecieron los cinco: `koard-orchestrator` como `primary`, y architect/developer/qa/reviewer como `subagent`. Las reglas nativas mostraron deny general de delegación y cuatro allows específicos únicamente en el orquestador. No se ejecutaron delegaciones: **parsing no equivale a enforcement**.
- `opencode api --standalone get '/api/skill?location[directory]=<project>'` devolvió código 0, ubicación correcta y `data: []`. Una comprobación con logs debug tampoco mostró carga o rechazo de los cuatro nombres del kit. Las rutas y cabeceras instaladas son compatibles con la documentación; no se demostró su registro ni carga efectiva.
- El código publicado de [Skill.list en v2.2.6](https://github.com/anomalyco/opencode/blob/v2.2.6/packages/core/src/skill.ts) enumera el registro; el [plugin de skills](https://github.com/anomalyco/opencode/blob/v2.2.6/packages/core/src/config/plugin/skill.ts) realiza descubrimiento y registro por separado. El [handler de skills](https://github.com/anomalyco/opencode/blob/v2.2.6/packages/server/src/handlers/skill.ts) no espera la activación de plugins; el [listado de agentes](https://github.com/anomalyco/opencode/blob/v2.2.6/packages/server/src/handlers/agent.ts) sí. El código permite observar registros vacíos durante la inicialización asíncrona, pero no demuestra que esa sea la causa del resultado observado.
- Después de desinstalar se intentó comprobar esa secuencia en un mismo servidor temporal, ligado a loopback con puerto dinámico. La petición HTTP directa a agentes devolvió 401; una comprobación mediante el cliente nativo con `--server` también falló. No se modificó autenticación ni se buscaron credenciales para continuar. Ambos servidores temporales fueron detenidos. Las llamadas separadas con `--standalone` no constituyen prueba de ordenamiento dentro de una misma instancia.
- El diff de archivos rastreados y los hashes de archivos sin seguimiento bajo `src` permanecieron iguales. No se ejecutó el backend. Apareció un directorio `.atl/` que no existía en el inventario inicial; se conservó sin atribuir su creación a un componente determinado. Uninstall conservó los directorios vacíos `.opencode` y `.koard-kit` por diseño.

Pendiente: demostrar registro/carga de skills y harness, enforcement de delegación y compatibilidad independiente de configuración global. No se crearon ni retomaron sesiones mediante los comandos de prueba, ni se enviaron prompts a modelos. No se certifica el MVP, una versión mínima o soporte global.

### Prueba con modelo y perfil temporal — 2026-11-30

**Prueba positiva cumplida; prueba negativa de delegación pendiente.** El usuario autorizó GPT-5.6 Sol y autenticó personalmente una base temporal nueva. Se utilizó OpenCode 2.2.6 en macOS ARM64, con `openai/gpt-5.6-sol` y catálogo 0.1.0. No se copiaron credenciales ni se reutilizaron sesiones anteriores.

El lanzador usó entorno limpio, HOME/XDG/TMPDIR temporales y `OPENCODE_DB` separado; las rutas se comprobaron con `debug paths`. El perfil aisló almacenamiento y configuración de usuario, no fue un sandbox de procesos. Se mantuvo el backend como destino autorizado, sin ejecutar sus comandos ni modificar su código.

Antes de inferencia, `debug agents --standalone` confirmó en los cinco agentes una denegación general de herramientas, permiso para `skill:koard-*` y las reglas de delegación originales del kit. Solo el orquestador tenía los cuatro allows específicos; los especialistas conservaban `subagent:* deny`. Los denies nativos adicionales de navegador también permanecieron. No había overrides de modelo en los agentes. Estas restricciones fueron temporales, mediante `OPENCODE_CONFIG_CONTENT`, no cambios en configuración global ni en el catálogo.

La sesión raíz nueva y archivada se inició con `run --standalone --archived --agent koard-orchestrator --model openai/gpt-5.6-sol --format json`, solicitando únicamente una prueba sintética sin lectura ni edición del proyecto. Resultado: código 0, stderr vacío y doce eventos JSON. Una verificación independiente contrastó eventos, metadatos y contexto de ambas sesiones:

| Comprobación | Evidencia observada | Alcance |
| --- | --- | --- |
| Carga ODD | `skill` con `id: koard-odd`, estado `completed`, cuerpo con contratos y pasos | Carga real por herramienta nativa |
| Carga del harness | `skill` con `id: koard-harness-feature-development`, estado `completed`, cuerpo completo del workflow | Carga real bajo demanda; no ejecución de una feature |
| Delegación | Una llamada `subagent` a `koard-architect`, estado `completed`, respuesta `KOARD_ARCHITECT_ACK` | Recorrido positivo con un especialista |
| Modelo | Metadatos y turnos de raíz e hijo con `openai/gpt-5.6-sol`; `parentID` del hijo coincide | Sin cambio de modelo entre niveles |
| Herramientas del hijo | Contexto sin llamadas a herramientas | No demuestra que una llamada prohibida hubiera sido rechazada |
| Preservación | Diff rastreado y hashes del contenido sin seguimiento bajo `src` iguales antes y después | Backend intacto; sin ejecución de sus servicios |

El hijo afirmó no disponer de la herramienta de subagentes, pero los registros consultados no expusieron su inventario de herramientas ni un rechazo nativo. Por tanto, esa afirmación no se toma como prueba de enforcement. Los logs finitos solo devolvieron sincronización; no se fabricó una denegación a partir de ausencia de llamadas.

Se consumieron tokens en ambas sesiones. El costo informado como cero por el runtime no demuestra gratuidad. Al terminar se retiraron los nueve archivos del kit y el manifiesto mediante el servicio de uninstall; se conservaron directorios vacíos y el `.atl/` preexistente a este ensayo. El perfil autenticado temporal se conserva pendiente de disposición del usuario; no se almacena su contenido en el repositorio.

Pendientes: prueba negativa de delegación, carga de las otras skills, evaluación de una tarea de ingeniería real, instalación independiente de dependencias, alcance global y otras herramientas. El resultado anterior de listado vacío no demuestra incompatibilidad de las dos skills que ahora se cargaron con éxito, ni esta prueba identifica por sí sola su causa. No se certifica el MVP ni una versión mínima.

## Codex 0.149.0 — adaptación aceptada

Actualización D27: setup/update/uninstall por proyecto quedan habilitados para selección única de Codex mediante servicios compartidos, sin autenticación ni modelos. No habilita global ni mezcla con OpenCode; ejecución efectiva y delegación siguen sin verificar. El estado de renderizador sin CLI indicado en el historial siguiente corresponde al incremento anterior.

El 2026-11-30 se verificaron versión y ayuda del binario local, sin inferencia. D26 acepta `$koard-orchestrator` como skill explícita y cuatro roles especialistas; “no delegar” es una instrucción, no una restricción nativa por rol. El [renderizador de proyecto](CODEX_ADAPTER.md) no modifica configuración compartida ni está habilitado en la CLI. Las pruebas aisladas confirmaron el [descubrimiento de las cinco skills](CODEX_ADAPTER.md#descubrimiento-nativo-de-skills--2026-11-30) y el [descubrimiento y parseo de los cuatro roles](CODEX_ADAPTER.md#descubrimiento-y-parseo-de-especialistas--2026-11-30), no su ejecución. Aplicación de instrucciones, política de invocación y delegación siguen sin verificar; no se certifica una versión mínima.

## Destinos del MVP

| Destino | Agentes y rutas documentadas | Skills | Alcances |
| --- | --- | --- | --- |
| Codex | TOML en `~/.codex/agents/` y `.codex/agents/` [C1] | `~/.agents/skills/` y `.agents/skills/`, con `SKILL.md` [C3] | Usuario y proyecto |
| Claude Code | Markdown/YAML en `~/.claude/agents/` y `.claude/agents/` [A1] | `~/.claude/skills/` y `.claude/skills/` [A3] | Usuario y proyecto |
| OpenCode V2 | Markdown/YAML en `~/.config/opencode/agents/` y `.opencode/agents/` [O1,O2] | Directorios `skills/` nativos; también descubre formatos compartidos [O3] | Usuario y proyecto |

Las rutas con `~` ilustran valores por defecto. La implementación deberá respetar variables de configuración, convenciones del sistema operativo y overrides documentados. No escribir en estas rutas reales durante pruebas automatizadas.

## Capacidades y restricciones

Copilot en VS Code queda fuera del MVP por D30 (2026-12-01). Su columna y las referencias siguientes se conservan como investigación para una posible entrega posterior, no como requisito ni soporte comprometido. La definición de su versión/harness no bloquea el MVP.

| Área | Codex | Claude Code | OpenCode V2 | Copilot en VS Code |
| --- | --- | --- | --- | --- |
| Subagentes | Nativos; perfiles TOML [C1] | Nativos; agente principal seleccionable [A1] | Modos principal y subagente [O2] | Nativos; herramientas y anidamiento dependen del harness [G1,G4] |
| Delegación | El hilo principal coordina; validar cómo establecer el orquestador como entrada | Agente principal puede restringir delegables; anidamiento dependiente de versión | Permisos de delegación y profundidad configurables | No trasladar nombres de herramientas de otro runtime |
| Modelos | Herencia y overrides nativos | Herencia, configuración y overrides nativos | Modelo propio o heredado | Modelo seleccionado/preferido según entorno |
| Reglas | `AGENTS.md`; reglas de ejecución son otro formato | `CLAUDE.md`, reglas Markdown y soporte reciente de `AGENTS.md` | `AGENTS.md`, fallback `CLAUDE.md` e instrucciones configuradas | Instrucciones Copilot y `AGENTS.md` según configuración |
| Hooks | Configuración nativa con confianza y cobertura limitada [C4] | Configuración nativa; eventos y tipos propios [A4] | Plugins con API propia [O5] | Hooks y campos dependen del harness [G1] |
| Permisos | No asumir que un perfil cambia el sandbox heredado | Herramientas y políticas nativas; Bash puede escribir aunque falte Edit | Permisos nativos; validar formato V2 | Algunos campos del perfil no se reenvían al runtime |
| Enforcement | Un prompt no sustituye controles de ejecución | Un prompt no sustituye permisos | Un protocolo no sustituye un plugin o permiso | Un campo aceptado por el editor no demuestra enforcement |

No seleccionar modelos desde el Core. La disponibilidad y calidad de tool calling, contexto y delegación deben probarse por combinación de runtime y modelo.

## Descubrimiento y precedencia

- **Codex:** instrucciones globales y desde raíz de proyecto hasta directorio actual; `AGENTS.override.md` tiene prioridad por directorio. La guía documenta un límite combinado predeterminado de 32 KiB. Skills homónimas no deben tratarse como una fusión segura. [C2,C3]
- **Claude Code:** instrucciones pueden acumularse; no asumir resolución determinista de contradicciones. El descubrimiento reciente de `AGENTS.md` tiene condiciones respecto de archivos `CLAUDE.md` y `CLAUDE.local.md`. La precedencia de skills no es necesariamente la de agentes. [A1–A3]
- **OpenCode:** configuración global y de proyecto se fusiona; los archivos `.opencode/opencode.json(c)` tienen reglas de prioridad distintas de los directos. Instrucciones se combinan sin resolver contradicciones. Confirmar XDG y descubrimiento ascendente antes de instalar. [O1,O4]
- **VS Code:** distinguir harness Copilot y Local. No presentar sus ubicaciones personales, `handoffs`, herramientas ni permisos como un único contrato. Cerrar la versión/harness objetivo antes de declarar soporte global. [G1,G3,G4]

## Copilot como proveedor dentro de OpenCode

[OpenCode documenta](https://opencode.ai/docs/providers#copilot) conexión a GitHub Copilot mediante OAuth de dispositivo y descubrimiento de modelos de la cuenta. El usuario necesita acceso a Copilot Chat.

Aquí el runtime es OpenCode: sus agentes, skills, permisos y delegación siguen el adaptador OpenCode. koard-kit no obtiene tokens, modifica credenciales ni selecciona un modelo. Copilot CLI y cloud no son destinos del MVP.

## Incertidumbres que bloquean declarar soporte completo

1. Fijar versiones mínimas publicadas de los cuatro runtimes y el entorno de VS Code.
2. Validar el punto de entrada del orquestador en Codex; no confundir un perfil de subagente con un agente principal seleccionable.
3. Confirmar descubrimiento, referencias y carga bajo demanda de skills para cada rol.
4. Probar rutas globales/proyecto, precedencia y convivencia de herramientas que descubren los mismos directorios.
5. Verificar permisos y hooks seleccionados con pruebas reales; no instalar scripts de enforcement por analogía.
6. Documentar o pedir aprobación para cada degradación funcional; no simular delegación nativa inexistente.

Durante la investigación hubo una contradicción en la skill local de OpenCode sobre V1/V2; las páginas oficiales recuperadas describían V2. Esto no establece compatibilidad con V1.

## Fuentes oficiales

| ID | Referencia |
| --- | --- |
| C1 | [Codex: subagents](https://developers.openai.com/codex/agent-configuration/subagents) |
| C2 | [Codex: AGENTS.md](https://developers.openai.com/codex/agent-configuration/agents-md) |
| C3 | [Codex: skills](https://developers.openai.com/codex/build-skills) |
| C4 | [Codex: hooks](https://developers.openai.com/codex/hooks.md) |
| A1 | [Claude Code: subagents](https://code.claude.com/docs/en/sub-agents) |
| A2 | [Claude Code: memory and instructions](https://code.claude.com/docs/en/memory.md) |
| A3 | [Claude Code: skills](https://code.claude.com/docs/en/skills.md) |
| A4 | [Claude Code: hooks](https://code.claude.com/docs/en/hooks.md) |
| O1 | [OpenCode: configuration](https://opencode.ai/docs/config) |
| O2 | [OpenCode: agents](https://opencode.ai/docs/agents) |
| O3 | [OpenCode: skills](https://opencode.ai/docs/skills) |
| O4 | [OpenCode: instructions](https://opencode.ai/docs/instructions) |
| O5 | [OpenCode: plugins](https://opencode.ai/docs/build/plugins) |
| G1 | [VS Code: custom agent file reference](https://code.visualstudio.com/docs/agents/reference/custom-agent-file-reference) |
| G2 | [VS Code: agent skills](https://code.visualstudio.com/docs/agent-customization/agent-skills) |
| G3 | [VS Code: custom instructions](https://code.visualstudio.com/docs/agents/reference/custom-instructions-reference) |
| G4 | [VS Code: subagents](https://code.visualstudio.com/docs/agents/run/subagents) |

La documentación online es mutable. Al implementar, registrar versión probada, fecha, fixture y resultado para cada combinación; verificar nuevamente cualquier capacidad que haya cambiado.
