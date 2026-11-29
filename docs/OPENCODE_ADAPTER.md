# Primer incremento del adaptador OpenCode V2

Estado: renderizador puro registrado internamente, probado con fixtures. Un [servicio interno](INSTALLATION_PLANNING.md#servicio-inicial-opencode) conecta generación con instalación inicial y manifiesto usando Core suministrado y raíces explícitas. La CLI instala el catálogo mínimo OpenCode por proyecto con confirmación (D23), no el catálogo completo. No hay certificación de runtime ni compatibilidad V1.

## Generación y destinos

`createDefaultAdapterRegistry().get('opencode')` devuelve el adaptador. `generate(core, scope)` devuelve archivos y advertencias sin I/O, red ni acceso al entorno. Los destinos son relativos a una raíz OpenCode explícita:

- Proyecto: `openCodeRoot('project', { project })` devuelve `<project>/.opencode`.
- Global: `openCodeRoot('global', { globalConfig })` usa el directorio OpenCode que le proporciona el llamador, no el home ni el directorio padre de configuración.

Por ejemplo, el destino completo de `agents/koard-orchestrator.md` en proyecto es `<project>/.opencode/agents/koard-orchestrator.md`. La futura instalación debe resolver HOME/XDG/overrides con evidencia, comprobar que la raíz sea válida y pasar los archivos al planificador. No se adivinan estas variables ni se crean directorios. No se toca `AGENTS.md`, `opencode.json`, built-ins o configuración existente.

## Agentes y delegación

Los nombres del Core admitidos son `orchestrator`, `architect`, `developer`, `qa`, `reviewer`; se convierten a IDs `koard-*`. Todos declaran `mode` explícitamente: `primary` para el orquestador y `subagent` para los especialistas. No se emite `model` ni `default_agent`.

Cada agente declara primero `permissions: [{ action: subagent, resource: '*', effect: deny }]`. Solo el orquestador añade permisos `allow` para los especialistas nombrados en sus referencias `agents`; un orquestador sin esas referencias no recibe permisos de delegación. Los especialistas permanecen sin excepciones. La política del prompt pide trabajo inline por defecto y delegación justificada por tarea/reglas, no una cadena obligatoria de roles.

Esto regula la herramienta nativa, no constituye un sandbox de procesos o scripts, ni prueba que el modelo cumpla condiciones semánticas. Las reglas se fusionan con configuración externa y otras reglas posteriores pueden cambiar el resultado. No se impide que agentes externos invoquen agentes del kit. El enforcement efectivo sigue **no verificado**.

## Skills y límites del incremento

Skills en `skills/koard-<name>/SKILL.md`, con nombre/ID prefijado, descripción, cuerpo, licencia, compatibilidad y metadatos portables. Los metadatos `opencode/*` se rechazan para no activar controles nativos implícitos. El límite de 64 caracteres corresponde al nombre original del Core; el prefijo puede superarlo en el destino V2, cuya documentación no impone ese límite portable.

Referencias a agentes y skills se expresan por sus IDs nativos, sin expandir ni precargar sus cuerpos. Las skills se solicitan por la herramienta nativa cuando son necesarias. Orden de archivos, referencias, permisos y metadatos estable; contenido/procedencia reproducibles.

## Reglas en el prompt

Un agente con `rules: [authorization, test-discipline]` recibe los cuerpos de esas reglas después de su cuerpo propio, política de delegación y referencias. Se incluyen una sola vez, ordenados por nombre, entre marcadores `<!-- koard-kit:rule:<name>:start -->` y `<!-- koard-kit:rule:<name>:end -->`. Se preservan los encabezados y contenido literal; los marcadores son límites editoriales, no controles de seguridad ni bloques compartidos de instalación.

No se emiten archivos de reglas ni se modifica `AGENTS.md`. Las reglas no referenciadas no aparecen en ningún prompt. `sources` contiene primero el agente y luego las reglas incluidas, en el mismo orden. El cambio de una regla se refleja en todos los agentes que la referencian al regenerarlos.

La composición adapta el enfoque explícito de una pasada de [Gentle AI v5.0.0](https://github.com/Gentleman-Programming/gentle-ai/blob/4716b3cbca158c35c3b316dbd517f54e5f240f97/internal/components/agentguidance/orchestrator.go), no su motor de plantillas. No evalúa placeholders, instrucciones o inclusiones dentro del texto. Las fixtures de autorización y test-first siguen su estilo de condiciones, acciones y evidencia; procedencia y MIT en [avisos](../THIRD_PARTY_NOTICES.md). No importan RDD, Engram, CodeGraph, modelos ni autorización automática de commits.

Este incremento admite reglas autónomas: cualquier referencia dentro de una regla falla con `OpenCode rule bodies must be standalone.`. Reglas referenciadas desde skills fallan con `Rule references are only supported on agents.`. No hay expansión transitiva ni fallback silencioso. Las referencias inexistentes y nombres duplicados se rechazan antes de devolver archivos.

## Harnesses como skills bajo demanda

Un harness `feature-development` genera `skills/koard-harness-feature-development/SKILL.md`. Conserva cuerpo y metadatos portables con las mismas reglas de serialización que las skills; `sources` identifica su documento Core. El prefijo separa nombres habituales, pero una skill llamada `harness-feature-development` colisionaría: se rechaza toda la generación con `Duplicate OpenCode skill destination.`, nunca se sobrescribe.

El orquestador puede declarar `harnesses: [feature-development]`: su prompt recibe únicamente el ID y la indicación de cargarlo con la herramienta nativa cuando la tarea lo requiera, no el cuerpo del workflow. Los harnesses se anuncian como skills con nombre y descripción; el consumo real y la carga bajo demanda siguen sin prueba nativa.

Los harnesses pueden referenciar agentes y skills existentes, sin incluir sus cuerpos ni conceder permisos. Relaciones recíprocas orquestador/harness no se recorren ni ejecutan. Referencias a harnesses desde especialistas, skills u otros harnesses se rechazan con `Harness references are only supported on the orchestrator.`. Las reglas autónomas mantienen su restricción; reglas dentro de harnesses se rechazan como en skills.

La indicación de uso por el orquestador es un contrato de prompt, no una restricción nativa de lectura: no se agregan permisos `skill` ni se garantiza ocultación a otros agentes. Cargar un harness no autoriza cambios ni obliga a recorrer todos los roles. No hay motor de ejecución, precarga permanente del cuerpo, selección de modelos ni nueva configuración.

La fixture original `feature-development` demuestra objetivos, pasos, verificaciones y aprobaciones sin reintentos. El [catálogo real inicial](CORE_CATALOG.md) incorpora por separado el límite aprobado en D21/Q06. El catálogo completo de tres harnesses corresponde a la etapa 7. No se modifica `AGENTS.md` ni el registro de skills de este repositorio para registrar fixtures o assets distribuibles como skills activas de este checkout.

Instalación y hooks se declaran no soportados por el renderizador puro. El servicio separado implementa instalación inicial y la CLI lo usa para OpenCode por proyecto. Agentes, skills, reglas, subagentes, delegación y permisos se declaran no verificados en runtime: los tests de bytes no sustituyen descubrimiento, cumplimiento del prompt ni enforcement real.

## Evidencia

Fuentes consultadas el 2026-11-28: [agentes y modos](https://opencode.ai/docs/agents), [permisos](https://opencode.ai/docs/permissions), [skills](https://opencode.ai/docs/skills) y [configuración](https://opencode.ai/docs/config). Se usan campos V2, no aliases legacy.

Las pruebas comparan archivos golden para ambos alcances, el orden deny/allow y la prohibición de delegación de especialistas. También comprueban raíces explícitas, ausencia de modelos, entradas no soportadas, determinismo y registro. Smoke nativo, versión mínima e instalación repetida: pendientes; la etapa 4 no está completa.
